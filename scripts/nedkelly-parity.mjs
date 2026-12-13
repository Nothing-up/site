/**
 * Parity: the browser reader against the model that wrote the checkpoint (16 November).
 *
 *     node scripts/nedkelly-parity.mjs [models/300k]
 *
 * It reads the bundle's own reference readings — the pieces sentencepiece produced and the logits
 * the MLX model produced — and checks the TypeScript tokeniser and forward pass against them. A
 * bundle that passes this is a bundle the browser can be trusted with; no browser needed.
 */

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

import { Tokenizer } from "../src/lib/nedkelly/tokenizer.ts";
import { NedKelly } from "../src/lib/nedkelly/model.ts";

const here = dirname(fileURLToPath(import.meta.url));
const arg = process.argv[2] ?? "models/300k";
const dir = arg.startsWith("/") ? arg : resolve(here, "..", "public", arg);

const bundle = JSON.parse(await readFile(join(dir, "model.json"), "utf8"));
const raw = await readFile(join(dir, "model.bin"));
const weights = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);

const tok = new Tokenizer(bundle.tokenizer);
const model = new NedKelly(bundle, weights);

let failed = 0;

// 1. the tokeniser must produce exactly the pieces the source produced
for (const reading of bundle.reference) {
  const got = tok.encode(reading.prompt);
  const same = got.length === reading.ids.length && got.every((id, i) => id === reading.ids[i]);
  if (!same) {
    failed++;
    const at = got.findIndex((id, i) => id !== reading.ids[i]);
    console.log(
      `FAIL tokeniser  ${JSON.stringify(reading.prompt).slice(0, 40)}…  ` +
        `first difference at ${at}: got ${got.slice(at, at + 6)} want ${reading.ids.slice(at, at + 6)}`,
    );
  } else {
    console.log(`ok   tokeniser  ${got.length} pieces  ${JSON.stringify(reading.prompt).slice(0, 48)}…`);
  }
}

// 2. the forward pass must land on the same logits, and the same next piece
for (const reading of bundle.reference) {
  const t0 = performance.now();
  const logits = model.forward(reading.ids);
  const ms = performance.now() - t0;
  const V = bundle.hull.vocab;
  const last = logits.subarray((reading.ids.length - 1) * V, reading.ids.length * V);
  let maxAbs = 0;
  let argmax = 0;
  for (let v = 0; v < V; v++) {
    maxAbs = Math.max(maxAbs, Math.abs(last[v] - reading.last[v]));
    if (last[v] > last[argmax]) argmax = v;
  }
  const want = reading.argmax[reading.ids.length - 1];
  const spread = Math.max(...reading.last) - Math.min(...reading.last);
  const ok = maxAbs < 1e-3 && argmax === want;
  if (!ok) failed++;
  console.log(
    `${ok ? "ok  " : "FAIL"} forward    max |Δ| ${maxAbs.toExponential(2)} of spread ${spread.toFixed(2)}  ` +
      `argmax ${argmax}${argmax === want ? "" : ` (want ${want})`}  ${ms.toFixed(1)} ms`,
  );
}

// 3. the same sequence is deterministic
const a = model.forward(bundle.reference[0].ids);
const b = model.forward(bundle.reference[0].ids);
let drift = 0;
for (let i = 0; i < a.length; i++) drift = Math.max(drift, Math.abs(a[i] - b[i]));
console.log(`${drift === 0 ? "ok  " : "FAIL"} determinism  max |Δ| ${drift}`);

console.log(failed === 0 ? `\n${bundle.name}: parity holds` : `\n${bundle.name}: ${failed} failure(s)`);
process.exit(failed === 0 ? 0 : 1);
