/**
 * The router, measured (18 November): can the 300k put a question in the right one of four boxes?
 *
 *     node scripts/router-test.mjs
 *
 * The four: **maths** (an explicit number and unit — "the last 3 days"), **lookup** (a named period
 * with no number — "yesterday", "a fortnight"), **rule** (a clock-conditioned convention — "overnight",
 * "today"), and **decline** ("since lunch", "lately"). With the clock and the arithmetic in the
 * harness, this is the job the model would actually have.
 *
 * It trains on seen phrasings and reads on 200 held-out records built from *unseen* wordings — the
 * only honest question, because a router that has memorised "yesterday" is a lookup table, not a
 * router. The answer is a single token, 0–3, so one forward scores each record.
 *
 * Not a record: one seed, 540 training turns, the c4 checkpoint, float32.
 */

import { readFile } from "node:fs/promises";
import { BrowserTrainer } from "../src/lib/nedkelly/train.ts";
import { Tokenizer } from "../src/lib/nedkelly/tokenizer.ts";

const bundle = JSON.parse(await readFile("public/models/300k/model.json", "utf8"));
const raw = await readFile("public/models/300k/model.bin");
const base = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
const tok = new Tokenizer(bundle.tokenizer);
const pad = (n) => String(n).padStart(2, "0");
const prompt = (u, h) => `<question>time: 2026-11-18T${pad(h)}:02+10:00\nplace: Australia/Brisbane\nhour: ${h}\nask: ${u}`;

const MATHS = [
  "the last {N} hours", "the past {N} hours", "news from the last {N} hours",
  "what happened in the past {N} days", "give me the news for the last {N} days",
  "catch me up on the past {N} weeks", "the previous {N} hours", "a {N} hour roundup",
  "the last {N} days", "news for the past {N} weeks",
];
const MATHS_HOLD = [
  "recap the last {N} hours", "a roundup of the past {N} days",
  "what has been happening over the last {N} hours", "bring me up to date on the past {N} days",
  "the news for the previous {N} hours", "summarise the last {N} days",
  "give me a {N} hour catch up", "the past {N} days in brief",
  "everything from the last {N} hours", "a {N} day recap",
];
const LOOKUP = ["yesterday", "the last day", "the past day", "last week", "the last week", "a fortnight", "the last fortnight", "the last hour", "the past hour"];
const LOOKUP_HOLD = ["the week just past", "the day before today", "the fortnight gone", "the hour before this one", "the week that was"];
const RULE = ["overnight", "while I was asleep", "last night", "this morning", "since I woke", "since dawn", "this afternoon", "since midday", "this evening", "tonight", "since dinner", "today", "so far today", "the day so far", "all day", "the whole day", "since this morning"];
const RULE_HOLD = ["through the night", "from first light", "the morning so far", "from noon", "after dark", "the whole of today", "the night just gone", "by this evening", "the day to now", "since sunrise"];
const DECLINE = ["since lunch", "lately", "what is new", "catch me up", "fill me in", "what did I miss", "this week", "anything new"];
const DECLINE_HOLD = ["over the last while", "the latest", "anything going", "what is the word", "the current state of things"];

const T = [];
const H = { maths: [], lookup: [], rule: [], decline: [] };
const add = (list, u, v, h) => list.push({ u, v: String(v), h });

for (const t of MATHS) for (let n = 1; n <= 30; n++) add(T, t.replace("{N}", n), 0, (n * 7) % 24);
for (let n = 1; n <= 12; n++) for (const t of MATHS.slice(3, 6)) add(T, t.replace("{N}", n), 0, (n * 5) % 24);
for (const u of LOOKUP) for (const h of [2, 6, 10, 14, 18, 22]) add(T, u, 1, h);
for (const u of RULE) for (const h of [1, 5, 9, 13, 17, 21]) add(T, u, 2, h);
for (const u of DECLINE) for (const h of [3, 7, 11, 15, 19, 23]) add(T, u, 3, h);

for (const t of MATHS_HOLD) for (const n of [3, 8, 17, 26, 40]) add(H.maths, t.replace("{N}", n), 0, (n * 3) % 24);
for (const u of LOOKUP_HOLD) for (const h of [1, 4, 8, 12, 16, 20, 23, 2, 9, 15]) add(H.lookup, u, 1, h);
for (const u of RULE_HOLD) for (const h of [2, 6, 11, 14, 19]) add(H.rule, u, 2, h);
for (const u of DECLINE_HOLD) for (const h of [0, 3, 7, 11, 15, 18, 21, 23, 5, 13]) add(H.decline, u, 3, h);

const prep = (r) => {
  const p = Int32Array.from(tok.encode(prompt(r.u, r.h)));
  const l = Int32Array.from(tok.encode(r.v));
  const ids = new Int32Array(p.length + l.length);
  ids.set(p);
  ids.set(l, p.length);
  const mask = new Uint8Array(ids.length);
  mask.fill(1, p.length);
  return { ids, mask, p, l, want: Number(r.v) };
};

const train = T.map(prep);
const holds = Object.fromEntries(Object.entries(H).map(([k, v]) => [k, v.map(prep)]));

let state = 11;
const rand = () => ((state = (state * 1103515245 + 12345) % 2147483648) / 2147483648);

const model = new BrowserTrainer(bundle, base.slice(), { lr: 5e-4, warmup: 20, seed: 7 });
const started = Date.now();
const steps = 2500;
for (let s = 1; s <= steps; s++) {
  const ex = train[Math.floor(rand() * train.length)];
  model.trainStep(ex.ids, ex.ids.length, ex.mask);
  if (s % 500 === 0) console.log(`${s} steps · ${((Date.now() - started) / 1000).toFixed(0)}s`);
}

const V = bundle.hull.vocab;
const targetIds = [0, 1, 2, 3].map((c) => tok.encode(String(c))[0]);
const classOf = (id) => targetIds.indexOf(id);
const names = ["maths", "lookup", "rule", "decline"];

function predict(it) {
  const n = it.p.length;
  const logits = model.readLogits(it.p, n);
  let best = 0;
  let bv = -Infinity;
  for (let v = 0; v < V; v++) {
    const x = logits[(n - 1) * V + v];
    if (x > bv) {
      bv = x;
      best = v;
    }
  }
  return classOf(best); // -1 when the model says something that is not one of the four
}

const conf = Array.from({ length: 4 }, () => Array(5).fill(0)); // last column: other
let right = 0;
let total = 0;
for (const items of Object.values(holds)) {
  for (const it of items) {
    const got = predict(it);
    conf[it.want][got < 0 ? 4 : got]++;
    if (got === it.want) right++;
    total++;
  }
}

console.log(`\nheld-out ${total} · router accuracy ${right}/${total} = ${((right / total) * 100).toFixed(1)}%`);
console.log("confusion — rows want, columns got, then 'other':");
for (let i = 0; i < 4; i++) {
  const row = conf[i].reduce((a, b) => a + b, 0);
  console.log(`  ${names[i].padEnd(8)} ${conf[i].join("  ")}   recall ${((conf[i][i] / row) * 100).toFixed(0)}%`);
}
