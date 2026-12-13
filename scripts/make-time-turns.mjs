/**
 * The time-language turns (18 November): the stage between pretraining and the tool call.
 *
 *     node scripts/make-time-turns.mjs
 *
 * Justin's A/B/C: A is language, B is the policy — cue and hour in, one window out — and C is the
 * envelope, the call that carries it. This file makes B. The answer is the window as it is written:
 * `1`, `4`, `8`, `16`, `24`, or `0` for a decline. Two of those are two pieces in this vocabulary
 * (`16` is `1`,`6`), so the target is one or two tokens — still an order of magnitude shorter than
 * the `<tool_call>…</tool_call><end>` envelope that C has to learn.
 *
 * The split is the dataset's, not ours: `split: train` for the turns, `split: hold` for the reading.
 * The prompt is the lesson format with the move left off, so B and C read exactly the same input.
 */

import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..", "..");
const trainSize = 2000;

const rows = (await readFile(join(root, "data", "ned-kelly", "interval-v1.jsonl"), "utf8"))
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));

const hourOf = (row) => Number(row.now.slice(11, 13));
const stampOf = (row) => row.now.slice(0, 16) + row.now.slice(19);
const promptOf = (row) => `<question>time: ${stampOf(row)}\nplace: ${row.tz}\nhour: ${hourOf(row)}\nask: ${row.utterance}`;
const labelOf = (row) => String(row.hours);

/** balanced across the six answers, because an unbalanced shelf teaches one of them */
function takeByAnswer(list, n) {
  const by = new Map();
  for (const row of list) {
    const at = by.get(row.hours) ?? [];
    at.push(row);
    by.set(row.hours, at);
  }
  const keys = [...by.keys()].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; out.length < n; i++) {
    let took = false;
    for (const key of keys) {
      const pool = by.get(key);
      if (i < pool.length && out.length < n) {
        out.push(pool[i]);
        took = true;
      }
    }
    if (!took) break;
  }
  return out;
}

const train = takeByAnswer(rows.filter((r) => r.split === "train"), trainSize).map((r) => ({ prompt: promptOf(r), label: labelOf(r) }));
const hold = rows.filter((r) => r.split !== "train").map((r) => ({ prompt: promptOf(r), label: labelOf(r) }));

const path = join(root, "frontend", "public", "models", "300k", "time-turns.json");
await writeFile(
  path,
  JSON.stringify(
    {
      about:
        "Stage B: cue and hour in, the window out. The label is the answer as written (1, 4, 8, 16, 24, 0 for decline). Held out on the dataset's own hold split.",
      train,
      hold,
    },
    null,
    1,
  ) + "\n",
);

const count = (list) => Object.fromEntries([...new Set(list.map((r) => r.label))].sort((a, b) => Number(a) - Number(b)).map((k) => [k, list.filter((r) => r.label === k).length]));
console.log(`time-turns.json  train ${train.length} ${JSON.stringify(count(train))}  hold ${hold.length} ${JSON.stringify(count(hold))}`);
