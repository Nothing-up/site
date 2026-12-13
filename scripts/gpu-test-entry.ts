/**
 * A WebGPU parity reading for the GPU kernels (18 November 2026).
 *
 * Loads a browser bundle, runs the CPU `NedKelly` forward and the WebGPU `GPUNedKelly.forwardLast`
 * on the same prompt, and compares the last row's logits. The 300k bundle is rewritten to an
 * attention-only plan so its block matches the 250m hull (rmsnorm, qk-norm, SwiGLU, attention); the
 * 1m bundle exercises the other branch (layernorm, no qk-norm, GELU).
 *
 * This is a test page, not a record: it writes the reading into the DOM so headless Chrome can
 * print it, and into the console for a person.
 */

import { NedKelly, type Bundle } from "../src/lib/nedkelly/model";
import { Tokenizer } from "../src/lib/nedkelly/tokenizer";
import { GPUNedKelly } from "../src/lib/nedkelly/gpu/webgpu";

interface Reading {
  bundle: string;
  tokens: number;
  exact: boolean;
  maxAbs: number;
  cpuArgmax: number;
  gpuArgmax: number;
  gpuMs: number;
  cpuMs: number;
  scoreMaxAbs: number;
}

const out = document.getElementById("out");
const write = (text: string): void => {
  if (out) out.textContent = text;
  console.log(text);
};

async function load(size: string): Promise<{ bundle: Bundle; weights: Float32Array }> {
  const bundle: Bundle = await fetch(`/models/${size}/model.json`).then((r) => {
    if (!r.ok) throw new Error(`no bundle at /models/${size}/model.json`);
    return r.json();
  });
  const buffer = await fetch(`/models/${size}/model.bin`).then((r) => {
    if (!r.ok) throw new Error(`no weights at /models/${size}/model.bin`);
    return r.arrayBuffer();
  });
  return { bundle, weights: new Float32Array(buffer) };
}

function argmax(a: Float32Array): number {
  let best = 0;
  for (let i = 1; i < a.length; i++) if (a[i] > a[best]) best = i;
  return best;
}

async function check(size: string, attentionOnly: boolean): Promise<Reading> {
  const { bundle, weights } = await load(size);
  const testBundle: Bundle = attentionOnly
    ? {
        ...bundle,
        hull: { ...bundle.hull, plan: bundle.hull.plan.map(() => "attn"), mamba: null },
      }
    : bundle;
  const tok = new Tokenizer(bundle.tokenizer);
  const ids = tok.encode(bundle.reference[0].prompt);
  const V = bundle.hull.vocab;

  const cpu = new NedKelly(testBundle, weights);
  const t0 = performance.now();
  const logits = cpu.forward(ids);
  const cpuMs = performance.now() - t0;
  const cpuLast = logits.subarray((ids.length - 1) * V, ids.length * V);

  const gpu = await GPUNedKelly.create(testBundle, weights);
  const t1 = performance.now();
  const gpuLast = await gpu.forwardLast(ids);
  const gpuMs = performance.now() - t1;

  let maxAbs = 0;
  for (let i = 0; i < V; i++) maxAbs = Math.max(maxAbs, Math.abs(cpuLast[i] - gpuLast[i]));
  const conts = [0, 1, 4, 8, 16, 24].map((h) => tok.encode(String(h)));
  const cpuLosses = cpu.score(ids, conts);
  const gpuLosses = await gpu.score(ids, conts);
  let scoreMaxAbs = 0;
  for (let i = 0; i < conts.length; i++) scoreMaxAbs = Math.max(scoreMaxAbs, Math.abs(cpuLosses[i] - gpuLosses[i]));

  const reading: Reading = {
    bundle: bundle.name,
    tokens: ids.length,
    exact: argmax(cpuLast) === argmax(gpuLast),
    maxAbs,
    cpuArgmax: argmax(cpuLast),
    gpuArgmax: argmax(gpuLast),
    gpuMs,
    cpuMs,
    scoreMaxAbs,
  };
  gpu.dispose();
  return reading;
}


/** A tiny attention-only hull with head_dim 64, the shape the 250m block uses. */
function synthetic(): { bundle: Bundle; weights: Float32Array } {
  const W = 128, H = 2, hd = 64, V = 256, F = 256, L = 2;
  const D = H * hd;
  const tensors: Array<{ name: string; shape: number[]; offset: number; count: number }> = [];
  let offset = 0;
  const add = (name: string, shape: number[]): void => {
    const count = shape.reduce((a, b) => a * b, 1);
    tensors.push({ name, shape, offset, count });
    offset += count * 4;
  };
  add("tok.weight", [V, W]);
  add("ln_f.weight", [W]);
  for (let l = 0; l < L; l++) {
    add(`layers.${l}.attn.qkv.weight`, [3 * D, W]);
    add(`layers.${l}.attn.proj.weight`, [W, D]);
    add(`layers.${l}.attn.q_norm.weight`, [hd]);
    add(`layers.${l}.attn.k_norm.weight`, [hd]);
    add(`layers.${l}.ln1.weight`, [W]);
    add(`layers.${l}.ln2.weight`, [W]);
    add(`layers.${l}.mlp.gate.weight`, [F, W]);
    add(`layers.${l}.mlp.up.weight`, [F, W]);
    add(`layers.${l}.mlp.down.weight`, [W, F]);
  }
  const weights = new Float32Array(offset / 4);
  let seed = 123456789;
  const rnd = (): number => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296 - 0.5;
  };
  for (let i = 0; i < weights.length; i++) weights[i] = rnd() * 0.08;
  const hull = {
    layers: L, width: W, heads: H, head_dim: hd, kv_heads: H, vocab: V, context: 64,
    norm: "rmsnorm", norm_eps: 1e-5, qk_norm: true, tied: true, positions: "rope",
    rope_base: 10000, feed_forward: "swiglu", ffn_hidden: F, block: "attention",
    mamba: null, plan: ["attn", "attn"],
  };
  const bundle = {
    name: "synthetic-64", params: weights.length, hull, tensors,
    tokenizer: {} as never, reference: [], source: {},
  } as unknown as Bundle;
  return { bundle, weights };
}

async function checkSynthetic(): Promise<Reading> {
  const { bundle, weights } = synthetic();
  const ids = [3, 7, 11, 19, 23, 29, 31, 37, 41, 43];
  const V = bundle.hull.vocab;
  const cpu = new NedKelly(bundle, weights);
  const t0 = performance.now();
  const logits = cpu.forward(ids);
  const cpuMs = performance.now() - t0;
  const cpuLast = logits.subarray((ids.length - 1) * V, ids.length * V);
  const gpu = await GPUNedKelly.create(bundle, weights);
  const t1 = performance.now();
  const gpuLast = await gpu.forwardLast(ids);
  const gpuMs = performance.now() - t1;
  let maxAbs = 0;
  for (let i = 0; i < V; i++) maxAbs = Math.max(maxAbs, Math.abs(cpuLast[i] - gpuLast[i]));
  const reading: Reading = {
    bundle: bundle.name,
    tokens: ids.length,
    exact: argmax(cpuLast) === argmax(gpuLast),
    maxAbs,
    cpuArgmax: argmax(cpuLast),
    gpuArgmax: argmax(gpuLast),
    gpuMs,
    cpuMs,
    scoreMaxAbs: 0,
  };
  gpu.dispose();
  return reading;
}

async function main(): Promise<void> {
  if (!(navigator as any).gpu) throw new Error("this browser has no navigator.gpu");
  write("running");
  const readings: Reading[] = [];
  readings.push(await check("300k", true));
  write(JSON.stringify({ partial: readings }, null, 2));
  readings.push(await check("1m", false));
  write(JSON.stringify({ readings }, null, 2));
  readings.push(await checkSynthetic());
  write(JSON.stringify({ readings }, null, 2));
}

main().catch((e) => write(`ERR ${e?.message ?? e}`));
