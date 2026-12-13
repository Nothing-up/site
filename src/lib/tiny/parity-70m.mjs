/**
 * Parity: the browser 70m (attn.ts, through loadTiny) against the torch model (28 November).
 *
 *     node frontend/src/lib/tiny/parity-70m.mjs [bundle dir] [reference json]
 *
 * Defaults: frontend/public/models/70m and parity-reference-70m.json beside this file
 * (backend/scripts/tiny_parity_reference_70m.py writes it). For every case:
 *   - the ids attn.ts's tokeniser gives are exactly tok.encode's, and decode gives the text back;
 *   - the logits after the last id are within TOL_BUNDLE of torch run in float32 on the bundle's own int8 weights (the
 *     implementation check: any gap is a bug); the gap to the float32 master weights is the int8 rounding, reported;
 *   - a 40-piece greedy continuation is the bundle reference's exactly (fp32's is reported only).
 * Then a rewind through the cache and the speed. Exit status 1 on a failure.
 */

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

import { loadTiny } from "./model.ts";

const here = dirname(fileURLToPath(import.meta.url));
const bundle = resolve(process.argv[2] ?? resolve(here, "../../../public/models/70m"));
const refPath = resolve(process.argv[3] ?? join(here, "parity-reference-70m.json"));
const TOL_BUNDLE = 2e-3;

globalThis.fetch = async (url) => {
  const buf = await readFile(join(bundle, String(url).replace(/^.*\/models\/70m\//, "")));
  return {
    ok: true,
    status: 200,
    json: async () => JSON.parse(buf.toString("utf8")),
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
  };
};

const ref = JSON.parse(await readFile(refPath, "utf8"));
const f32 = (b64) => {
  const b = Buffer.from(b64, "base64");
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const maxDiff = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

let t0 = performance.now();
const tiny = await loadTiny("/models/70m/");
console.log(`loaded in ${(performance.now() - t0).toFixed(0)} ms; context ${tiny.context}, eos ${tiny.eosId}`);

let failed = 0;
const fail = (msg) => {
  failed++;
  console.log("FAIL " + msg);
};

console.log("case            ids    logits Δ bundle   Δ fp32     greedy bundle fp32");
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
  if (dB > TOL_BUNDLE) fail(`${c.name}: logits differ from torch on the bundle's weights by ${dB.toExponential(2)}`);
  const g = await tiny.greedy(full, ref.n, c.opts);
  const match = (r) => same(g.ids, r.greedy) && g.stopped === r.stopped;
  const [gB, g32] = [match(c.bundle), match(c.fp32)];
  if (!gB) {
    const at = g.ids.findIndex((v, i) => v !== c.bundle.greedy[i]);
    fail(`${c.name}: greedy parts from the bundle's at piece ${at}: ${JSON.stringify(tiny.decode(g.ids))} vs ${JSON.stringify(c.bundle.text)}`);
  }
  const e = (v) => v.toExponential(2).padStart(9);
  const y = (ok) => (ok ? "same" : "DIFF");
  console.log(`${c.name.padEnd(15)} ${y(idsOk)}   ${e(dB)}    ${e(d32)}    ${y(gB).padEnd(13)} ${g32 ? "same" : "differs"}`);
}

{
  const long = [tiny.eosId, ...tiny.encode("<question>" + "Tell me about the Murray River and the towns along it. ".repeat(12) + "<answer>")];
  const a = Float32Array.from(await tiny.lastLogits(long.slice(0, 150)));
  await tiny.lastLogits(long);
  const b = await tiny.lastLogits(long.slice(0, 150));
  const d = maxDiff(a, b);
  if (d > 1e-5) fail(`rewind: logits after a rewind differ by ${d}`);
  console.log(`rewind through the cache: Δ ${d.toExponential(2)} over ${long.length} ids`);
}

{
  const prompt = [tiny.eosId, ...tiny.encode("<question>" + "The Murray is the longest river in Australia. ".repeat(20) + "What is it?<answer>")];
  await tiny.lastLogits([tiny.eosId, 6]);
  t0 = performance.now();
  await tiny.lastLogits(prompt);
  const pre = performance.now() - t0;
  t0 = performance.now();
  const g = await tiny.greedy(prompt, 32, {});
  const dec = performance.now() - t0;
  console.log(
    `speed (node ${process.version}): prefill ${prompt.length} ids in ${pre.toFixed(0)} ms = ${(pre / prompt.length).toFixed(2)} ms/id; ` +
      `decode ${g.ids.length} ids in ${dec.toFixed(0)} ms = ${(dec / Math.max(1, g.ids.length)).toFixed(2)} ms/id`,
  );
}

console.log(failed ? `${failed} FAILED` : "all parity checks passed");
process.exit(failed ? 1 : 0);
