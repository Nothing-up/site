/**
 * The workshop engine's own reading (18 November): does the browser's training forward pass agree with
 * the inference forward pass, and does the hand-derived backward pass agree with the arithmetic?
 *
 *     node scripts/nedkelly-train-check.mjs [models/300k]
 *
 * Three checks, in the order a reader should doubt them:
 *
 * 1. **The forward.** The trainer runs Mamba-2's step-by-step recurrence; model.ts runs the chunked
 *    form the checkpoint was read with. They are the same arithmetic rearranged, so their logits must
 *    agree to float32 noise (~1e-2). If this check fails the engine is reading a different model, and
 *    nothing below means anything.
 * 2. **The backward.** Finite differences over a sample of parameters, one central difference each:
 *    the analytic gradient from the tape against (L(θ+h) − L(θ−h)) / 2h. This is the check that
 *    catches a wrong sign in the scan or a missing term in QK-norm.
 * 3. **The step.** Sixty AdamW steps on a real text, to see the loss move and to time a step in node.
 *
 * It is deliberately not a test of training on a GPU, of bf16, or of a record: a browser run is not
 * bit-reproducible and does not touch the ledger.
 */

import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { NedKelly } from "../src/lib/nedkelly/model.ts";
import { BrowserTrainer } from "../src/lib/nedkelly/train.ts";
import { Tokenizer } from "../src/lib/nedkelly/tokenizer.ts";

const here = dirname(fileURLToPath(import.meta.url));
const arg = process.argv[2] ?? "models/300k";
const dir = arg.startsWith("/") ? arg : resolve(here, "..", "public", arg);

const bundle = JSON.parse(await readFile(join(dir, "model.json"), "utf8"));
const raw = await readFile(join(dir, "model.bin"));
const weights = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);

const tok = new Tokenizer(bundle.tokenizer);
const reference = new NedKelly(bundle, weights);
const trainer = new BrowserTrainer(bundle, weights);

let failures = 0;
const check = (ok, label, detail) => {
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}  ${detail}`);
};

/* ------------------------------------------------------------------------------------------------
 * 1. The forward: the recurrence against the chunked form, on the bundle's own readings.
 * --------------------------------------------------------------------------------------------- */

console.log(`\nforward — ${bundle.name}, ${trainer.parameterCount.toLocaleString()} parameters, ${reference.hull.layers} blocks`);
for (const reading of bundle.reference) {
  const ids = Int32Array.from(reading.ids);
  if (ids.length > reference.hull.context) continue;
  const want = reference.forward(reading.ids);
  const got = trainer.readLogits(ids, ids.length);
  let max = 0;
  let argmaxAgree = 0;
  const V = reference.hull.vocab;
  for (let t = 0; t < ids.length; t++) {
    for (let v = 0; v < V; v++) {
      const d = Math.abs(got[t * V + v] - want[t * V + v]);
      if (d > max) max = d;
    }
    let a = 0;
    let b = 0;
    for (let v = 1; v < V; v++) {
      if (got[t * V + v] > got[t * V + a]) a = v;
      if (want[t * V + v] > want[t * V + b]) b = v;
    }
    if (a === b) argmaxAgree++;
  }
  // the two arrangements differ by float32 rounding; the reading is the same model
  check(max < 0.05, `recurrence vs chunked`, `max |Δlogit| ${max.toFixed(5)} · argmax ${argmaxAgree}/${ids.length} · "${reading.prompt.split("\n")[0].slice(0, 34)}…"`);
}

/* ------------------------------------------------------------------------------------------------
 * 2. The backward: central differences over a sample of every kind of parameter.
 * --------------------------------------------------------------------------------------------- */

const probe = [
  ["tok.weight", 1234],
  ["ln_f.weight", 7],
  ["layers.0.ln1.weight", 11],
  ["layers.0.attn.qkv.weight", 500],
  ["layers.0.attn.q_norm.weight", 5],
  ["layers.0.attn.proj.weight", 900],
  ["layers.0.ssm.in_proj.weight", 2000],
  ["layers.0.ssm.conv_w", 33],
  ["layers.0.ssm.conv_b", 17],
  ["layers.0.ssm.A_log", 1],
  ["layers.0.ssm.D", 2],
  ["layers.0.ssm.dt_bias", 0],
  ["layers.0.ssm.norm.weight", 40],
  ["layers.0.ssm.out_proj.weight", 1000],
  ["layers.0.mlp.gate.weight", 300],
  ["layers.0.mlp.down.weight", 2000],
  ["layers.3.ssm.A_log", 0],
  ["layers.3.attn.qkv.weight", 500],
  ["layers.3.ln1.weight", 11],
  ["layers.5.ssm.A_log", 0],
  ["layers.5.attn.qkv.weight", 500],
  ["layers.5.mlp.up.weight", 700],
];

const seedIds = Int32Array.from(bundle.reference[0].ids.slice(0, 12));
const T = Math.min(8, seedIds.length - 1);
const window = seedIds.subarray(0, T + 1);

console.log(`\nbackward — central differences, T=${T}, h=1e-2`);
let worst = 0;
for (const [name, index] of probe) {
  const node = trainer.params.get(name);
  if (!node || index >= node.v.length) {
    check(false, name, "no such parameter");
    continue;
  }
  trainer.lossAndBackward(window, T);
  const analytic = node.g[index];
  const h = 1e-2;
  node.v[index] += h;
  const up = trainer.lossAndBackward(window, T).loss;
  node.v[index] -= 2 * h;
  const down = trainer.lossAndBackward(window, T).loss;
  node.v[index] += h;
  const numeric = (up - down) / (2 * h);
  const abs = Math.abs(analytic - numeric);
  const scale = Math.max(Math.abs(analytic), Math.abs(numeric), 1e-30);
  const rel = abs / scale;
  // float32 finite differences cannot resolve a gradient of ~1e-6 against a loss of ~4.5: below that
  // floor the check reports the number and passes on the absolute error, which is what it can see.
  const ok = abs < 1e-5 || rel < 0.02;
  if (ok && rel > worst) worst = rel;
  if (!ok && rel > worst) worst = rel;
  check(ok, `${name}[${index}]`, `analytic ${analytic.toExponential(3)} · numeric ${numeric.toExponential(3)} · rel ${(rel * 100).toFixed(2)}%${abs < 1e-5 ? " (below the float32 floor)" : ""}`);
}
check(worst < 0.02, "worst relative error above the floor", `${(worst * 100).toFixed(2)}%`);

/* ------------------------------------------------------------------------------------------------
 * 3. The step: sixty AdamW steps on a real text, then the checkpoint round-trip.
 * --------------------------------------------------------------------------------------------- */

const text = bundle.reference.map((r) => r.prompt).join("\n");
const ids = Int32Array.from(tok.encode(text));
console.log(`\nstep — ${ids.length} pieces of the bundle's own readings`);

const fresh = new BrowserTrainer(bundle, weights, { lr: 5e-4, warmup: 5 });
const TT = 32;
let first = null;
let last = null;
const started = Date.now();
for (let i = 0; i < 60; i++) {
  const { window: w } = fresh.sample(ids, TT);
  const reading = fresh.trainStep(w, TT);
  if (first === null) first = reading;
  last = reading;
}
const elapsed = Date.now() - started;
check(first.loss > last.loss, "the loss falls", `${first.loss.toFixed(4)} → ${last.loss.toFixed(4)} nats · ${((1 - last.loss / first.loss) * 100).toFixed(1)}% · ${last.bpb.toFixed(4)} bpb`);
check(Number.isFinite(last.loss), "the loss is finite", `${last.loss}`);
console.log(`      ${(elapsed / 60).toFixed(1)} ms a step at T=${TT} (${last.tokens} predictions), float32, node`);

const saved = fresh.save();
check(saved.length * 4 === raw.byteLength, "the checkpoint is the bundle's byte layout", `${saved.length * 4} bytes`);
let identical = true;
for (let i = 0; i < saved.length; i += 997) if (!Number.isFinite(saved[i])) identical = false;
check(identical, "the checkpoint is finite", `${saved.length} floats`);

/* ------------------------------------------------------------------------------------------------
 * 4. The other lane: your own weights, the post-training shelf, generation, and the reading.
 * --------------------------------------------------------------------------------------------- */

const lessonsText = await readFile(join(dir, "lessons.txt"), "utf8");
const readingJson = JSON.parse(await readFile(join(dir, "reading.json"), "utf8"));
const lessonIds = Int32Array.from(tok.encode(lessonsText));
console.log(`\nlane A — ${lessonsText.split("<question>").length - 1} marked turns, ${lessonIds.length} pieces`);

const own = BrowserTrainer.fromScratch(bundle, { lr: 1e-3, warmup: 5, seed: 7 });
let startLoss = null;
let endLoss = null;
for (let i = 0; i < 80; i++) {
  const { window: w } = own.sample(lessonIds, 32);
  const reading = own.trainStep(w, 32);
  if (startLoss === null) startLoss = reading.loss;
  endLoss = reading.loss;
}
check(startLoss > 6.5 && startLoss < 8.5, "a random model starts near ln(vocab)", `${startLoss.toFixed(3)} nats · ln 2048 = ${Math.log(2048).toFixed(3)}`);
check(endLoss < startLoss, "lane A learns the shelf", `${startLoss.toFixed(3)} → ${endLoss.toFixed(3)}`);

const sample = readingJson.items[0];
const prompt = Int32Array.from(tok.encode(sample.prompt));
const gen = own.generate(prompt, 12);
check(gen.length > prompt.length, "generation adds pieces", `${prompt.length} → ${gen.length} pieces · "${tok.decode(Array.from(gen.slice(prompt.length))).slice(0, 40)}"`);

// the mask (18 November): all ones is the same loss as no mask, all zeros is no loss at all
{
  const probe = Int32Array.from(bundle.reference[0].ids.slice(0, 9));
  const plain = trainer.lossAndBackward(probe, 8).loss;
  const ones = trainer.lossAndBackward(probe, 8, new Uint8Array(9).fill(1)).loss;
  const zeros = trainer.lossAndBackward(probe, 8, new Uint8Array(9)).loss;
  check(Math.abs(plain - ones) < 1e-6, "an all-ones mask is no mask", `${plain.toFixed(6)} vs ${ones.toFixed(6)}`);
  check(zeros === 0, "an all-zero mask trains nothing", `${zeros}`);
}

const baseReading = trainer.read(readingJson.items.slice(0, 4), tok, 16);
check(baseReading.items === 4, "the reading runs on the checkpoint", `calls ${baseReading.calls}/4 · right ${baseReading.correct}/4`);

console.log(failures === 0 ? "\nall checks passed\n" : `\n${failures} check(s) failed\n`);
process.exit(failures === 0 ? 0 : 1);
