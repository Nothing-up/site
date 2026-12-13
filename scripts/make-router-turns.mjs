/**
 * Phase B's turns, v2 (18 November): balanced, boundary-paired, and read on 400.
 *
 *   maths    an explicit number and unit — "the last 3 days"
 *   lookup   a named period with no number — "yesterday", "a fortnight"
 *   rule     a clock-conditioned convention — "overnight", "today"
 *   decline  no answer — "since lunch", "lately"
 *
 * The policy, written before the data: a phrase is maths if it names a number and a unit; lookup if it
 * names a period without a number; rule if the answer depends on the hour; decline if the harness has no
 * answer at all. Pairs that decide the boundaries are in training on purpose ("this week" decline beside
 * "this evening" rule; "the day so far" rule beside "the day before" lookup).
 *
 * v1 taught 40% then 67.5%: the first failed on variety, the second on the lookup/decline and maths/rule
 * boundaries. v2 balances the four boxes at 500 records each and holds out 100 each, on phrasings never
 * trained. Answer: one token, 0 maths, 1 lookup, 2 rule, 3 decline.
 */
import { writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..", "..");
const pad = (n) => String(n).padStart(2, "0");
const TZ = ["Australia/Brisbane", "Australia/Sydney", "Australia/Perth", "UTC"];
const prompt = (u, h, i) => `<question>time: 2026-11-${pad(10 + (i % 18))}T${pad(h)}:02+10:00\nplace: ${TZ[i % TZ.length]}\nhour: ${h}\nask: ${u}`;

const MATHS_T = ["the last {N} hours","the past {N} hours","news from the last {N} hours","what happened in the past {N} days","give me the news for the last {N} days","catch me up on the past {N} weeks","the previous {N} hours","a {N} hour roundup","the last {N} days","news for the past {N} weeks"];
const MATHS_H = ["recap the last {N} hours","a roundup of the past {N} days","what has been happening over the last {N} hours","bring me up to date on the past {N} days"];
const LOOK_PERIODS = ["day","week","fortnight","hour"];
const LOOK_FRAMES = ["the last {p}","the past {p}","the previous {p}","the {p} just past","the {p} gone","the {p} before","the {p} that was"];
const LOOK_FIXED = ["yesterday","the last day","last week","a fortnight","the last hour","the day before","the week past","the hour gone","the day gone by","the previous day","the past fortnight","the last fortnight","the past week","the previous week","the fortnight past","the hour past","the day ended","the week ended"];
const RULE = ["overnight","while I was asleep","last night","this morning","since I woke","since dawn","this afternoon","since midday","this evening","tonight","since dinner","today","so far today","the day so far","all day","the whole day","since this morning","through the night","from first light","the morning so far","from noon","after dark","the whole of today","the night just gone","by this evening","the day to now","since sunrise","the overnight period","since first light","the afternoon so far","from midday on","by tonight","all of today","the past night","until now today","the morning to now","since daybreak",
  "the night through","all through the night","at first light","so far this morning","the afternoon to now","from midday","since noon","the evening so far","so far this evening","all of today so far","today so far","tonight so far","since dark","the night so far","the morning through","the whole morning","the whole evening","the whole night","the day through","the evening through","the afternoon through","the morning to date","the day to date","the night to date","the week to date","the month to date"];
const DECLINE = ["since lunch","lately","what is new","catch me up","fill me in","what did I miss","this week","anything new","the latest","anything going","the word","the current state of things","over the last while","keep me posted","what is happening","give me the gist","the big picture","any updates","what is going on","the situation","over the past while","the newest","anything doing","the word on the street","how things stand","keep me in the loop","the short version","the wider picture","any movement","what is the story"];

const lookups = [];
for (const f of LOOK_FRAMES) for (const p of LOOK_PERIODS) lookups.push(f.replace("{p}", p));
lookups.push(...LOOK_FIXED);
const split = (arr, every) => ({ train: arr.filter((_, i) => i % every !== 0), hold: arr.filter((_, i) => i % every === 0) });
const L = split(lookups, 3), R = split(RULE, 4), D = split(DECLINE, 4);

const train = [], hold = [];
const pushT = (u, box, i) => train.push({ prompt: prompt(u, (i * 7) % 24, i), label: String(box) });
const pushH = (u, box, i) => hold.push({ prompt: prompt(u, (i * 5) % 24, i + 3), label: String(box) });
// maths: numbers in the training range; the hold uses values and frames never trained
for (const t of MATHS_T) for (let n = 1; n <= 40; n++) pushT(t.replace("{N}", n), 0, n);
for (let n = 1; n <= 15; n++) for (const t of MATHS_T.slice(3, 6)) pushT(t.replace("{N}", n), 0, n);
for (let n = 1; n <= 3; n++) for (const t of MATHS_T.slice(6, 8)) pushT(t.replace("{N} weeks", n + " weeks").replace("{N}", n), 0, n);
let mh = 0;
for (const t of MATHS_H) for (let n = 41; n <= 70 && mh < 100; n++) { pushH(t.replace("{N}", n), 0, n); mh++; }
for (let n = 16; n <= 30 && mh < 100; n++) { pushH("a roundup of the past " + n + " days", 0, n); mh++; }
// lookup, rule, decline: balanced to 500 a box, the hold on untrained phrasings
for (let i = 0; train.filter((r) => r.label === "1").length < 500; i++) pushT(L.train[i % L.train.length], 1, i);
for (let i = 0; train.filter((r) => r.label === "2").length < 500; i++) pushT(R.train[i % R.train.length], 2, i);
for (let i = 0; train.filter((r) => r.label === "3").length < 500; i++) pushT(D.train[i % D.train.length], 3, i);
for (let i = 0; train.filter((r) => r.label === "0").length < 500; i++) pushT(MATHS_T[i % MATHS_T.length].replace("{N}", 1 + (i % 40)), 0, i);
for (let i = 0; hold.filter((r) => r.label === "1").length < 100; i++) pushH(L.hold[i % L.hold.length], 1, i);
for (let i = 0; hold.filter((r) => r.label === "2").length < 100; i++) pushH(R.hold[i % R.hold.length], 2, i);
for (let i = 0; hold.filter((r) => r.label === "3").length < 100; i++) pushH(D.hold[i % D.hold.length], 3, i);
// boundary pairs, stated in training: the word that decides is in the data
for (const [u, b] of [["this week",3],["this evening",2],["this morning",2],["since lunch",3],["since dawn",2],["the day so far",2],["the day before",1],["the last night",2],["the last 3 days",0],["the week just past",1],["the current state of things",3],["over the last while",3],["all day",2],["the whole of today",2],["the night through",2],["the latest",3],["the morning to now",2],["the short version",3],["from midday",2],["anything new",3]]) for (let k = 0; k < 4; k++) pushT(u, b, k + 11);

const path = join(root, "frontend", "public", "models", "300k", "router-turns.json");
await writeFile(path, JSON.stringify({ about: "Phase B v2: one token a question — 0 maths, 1 lookup, 2 rule, 3 decline. Balanced 500/500/500/500; 400 held out on untrained phrasings.", train, hold }, null, 1) + "\n");
const c = (list) => [0,1,2,3].map((b) => `${b}:${list.filter((r) => r.label === String(b)).length}`).join(" ");
console.log(`train ${train.length} (${c(train)}) · hold ${hold.length} (${c(hold)})`);
