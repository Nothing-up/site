/**
 * Parity: the browser 7m (model.ts) against the Python model (22 November).
 *
 *     node frontend/src/lib/tiny/parity.mjs            # from the repository root, or anywhere
 *
 * Reads parity-reference.json (backend/scripts/tiny_parity_reference.py) and the bundle in
 * frontend/public/models/7m/, and checks for every case:
 *   - the ids model.ts's encode gives are exactly tok.encode's, and decode gives the text back;
 *   - the logits after the last id: within TOL_BUNDLE of the MLX model run in float32 on the bundle's own weights
 *     (the implementation check: any gap is a bug), within TOL_FP32 of the checkpoint's float32 master weights (the
 *     export's float16 rounding), and the gap to the bfloat16 model thorp.chat.load serves, reported only;
 *   - a 40-piece greedy continuation (the case's stop, ban and repeat settings) is samples.greedy's on the bundle's
 *     weights and on the float32 master weights (bf16's reported only: its rounding parts it on two prompts).
 * Then it times prefill and decode, cold and through the prefix cache. Exit status 1 on a failure.
 */

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

import { loadTiny } from "./model.ts";

const here = dirname(fileURLToPath(import.meta.url));
const bundle = resolve(here, "../../../public/models/7m");
const TOL_BUNDLE = 1e-3;
const TOL_FP32 = 3e-2;

// fetch for the bundle's files, from disk
globalThis.fetch = async (url) => {
  const path = join(bundle, String(url).replace(/^.*\/models\/7m\//, ""));
  const buf = await readFile(path);
  return {
    ok: true,
    status: 200,
    json: async () => JSON.parse(buf.toString("utf8")),
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
  };
};

const ref = JSON.parse(await readFile(join(here, "parity-reference.json"), "utf8"));
const f32 = (b64) => {
  const b = Buffer.from(b64, "base64");
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const maxDiff = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

let t0 = performance.now();
const tiny = await loadTiny("/models/7m/");
console.log(`loaded in ${(performance.now() - t0).toFixed(0)} ms; context ${tiny.context}, eos ${tiny.eosId}`);

let failed = 0;
const fail = (msg) => {
  failed++;
  console.log("FAIL " + msg);
};

console.log("case            ids    logits Δ bundle   Δ fp32    Δ bf16    greedy bundle fp32  bf16");
for (const c of ref.cases) {
  const ids = tiny.encode(c.text);
  const idsOk = same(ids, c.ids);
  if (!idsOk) {
    const at = ids.findIndex((v, i) => v !== c.ids[i]);
    fail(`${c.name}: ids differ at ${at}: got ${ids.slice(at, at + 6)} want ${c.ids.slice(at, at + 6)}`);
  }
  if (tiny.decode(c.ids) !== c.decoded) fail(`${c.name}: decode gives ${JSON.stringify(tiny.decode(c.ids))}`);
  const full = [tiny.eosId, ...c.ids];
  const lg = await tiny.lastLogits(full);
  const dB = maxDiff(lg, f32(c.bundle.logits));
  const d32 = maxDiff(lg, f32(c.fp32.logits));
  const d16 = maxDiff(lg, f32(c.bf16.logits));
  if (dB > TOL_BUNDLE) fail(`${c.name}: logits differ from the bundle's MLX reading by ${dB.toExponential(2)}`);
  if (d32 > TOL_FP32) fail(`${c.name}: logits differ from fp32 by ${d32.toExponential(2)}`);
  const g = await tiny.greedy(full, ref.n, c.opts);
  const match = (r) => same(g.ids, r.greedy) && g.stopped === r.stopped;
  const [gB, g32, g16] = [match(c.bundle), match(c.fp32), match(c.bf16)];
  for (const [tag, ok, r] of [["bundle", gB, c.bundle], ["fp32", g32, c.fp32]]) {
    if (ok) continue;
    const at = g.ids.findIndex((v, i) => v !== r.greedy[i]);
    fail(`${c.name}: greedy parts from ${tag} at piece ${at}: ${JSON.stringify(tiny.decode(g.ids))} vs ${JSON.stringify(r.text)}`);
  }
  const e = (v) => v.toExponential(2).padStart(9);
  const y = (ok) => (ok ? "same" : "DIFF");
  console.log(`${c.name.padEnd(15)} ${y(idsOk)}   ${e(dB)}    ${e(d32)} ${e(d16)}    ${y(gB).padEnd(13)} ${y(g32).padEnd(5)} ${g16 ? "same" : "differs"}`);
}

// a fresh read must equal one through the cache: grow a sequence, then rewind into the middle of it
{
  const long = [tiny.eosId, ...tiny.encode("<question>" + "Tell me about the Murray River and the towns along it. ".repeat(12) + "<answer>")];
  const a = Float32Array.from(await tiny.lastLogits(long.slice(0, 150)));
  await tiny.lastLogits(long); // past it
  const b = await tiny.lastLogits(long.slice(0, 150)); // rewound to the state kept at 128
  const d = maxDiff(a, b);
  if (d > 1e-5) fail(`rewind: logits after a rewind differ by ${d}`);
  console.log(`rewind through a kept state: Δ ${d.toExponential(2)} over ${long.length} ids`);
}

// speed: a cold prefill, then decode through the cache
{
  const prompt = [tiny.eosId, ...tiny.encode("<question>" + "The Murray is the longest river in Australia. ".repeat(20) + "What is it?<answer>")];
  await tiny.lastLogits([tiny.eosId, 6]); // a different prefix, so the next read is cold
  t0 = performance.now();
  await tiny.lastLogits(prompt);
  const pre = performance.now() - t0;
  t0 = performance.now();
  const g = await tiny.greedy(prompt, 64, {});
  const dec = performance.now() - t0;
  console.log(
    `speed (node ${process.version}): prefill ${prompt.length} ids in ${pre.toFixed(0)} ms = ${(pre / prompt.length).toFixed(2)} ms/id; ` +
      `decode ${g.ids.length} ids in ${dec.toFixed(0)} ms = ${(dec / Math.max(1, g.ids.length)).toFixed(2)} ms/id`,
  );
  const short = [tiny.eosId, ...tiny.encode("<question>Who are you?<answer>")];
  await tiny.lastLogits([tiny.eosId, 6, 7]);
  t0 = performance.now();
  const g2 = await tiny.greedy(short, 64, {});
  const dec2 = performance.now() - t0;
  console.log(`short prompt (${short.length} ids) + ${g2.ids.length} written: ${(dec2 / Math.max(1, g2.ids.length)).toFixed(2)} ms/id all in`);
}

console.log(failed ? `${failed} FAILED` : "all parity checks passed");
process.exit(failed ? 1 : 0);
