/**
 * Ned Kelly, the self-rewrite question (18 November 2026).
 *
 * The paper (arXiv:2611.21885): a 27B model diagnoses its own failure, then edits its weights by
 * reasoning — no gradients, no optimizer — and gets 6.6 points better on 490 problems it never saw.
 * The ability emerges with scale: the 2B model makes no edit, the 4B and 9B models break themselves,
 * only the 27B model works. The paper's primitive is a rank-one ablation of an output matrix,
 *
 *     W ← W − α u uᵀ W
 *
 * where u is a unit direction in the matrix's input space, read from the model's own hidden states,
 * and α is the fraction of that direction the matrix is made to stop writing.
 *
 * Ned Kelly is 362,598 parameters. This script does not ask it to reason about its weights: it
 * cannot write the code or read the hidden states the paper's editor reads. What it can do is run
 * the primitive at this scale, on this task, and measure what a "self-edit" would do if a scaffold
 * (or a person) proposed it:
 *
 *   1. baseline    the six-way move on the 396 held-out items, by likelihood
 *   2. edit        a direction read from the training split, α swept, held-out scored
 *   3. flood       the prompt filled with repetition, held-out scored (transient)
 *   4. loop        random ablations applied one after another, un-gated (permanent)
 *   5. nan         one non-finite weight, to ask what "stopped" means to the reader
 *
 * Nothing here is a record: no ledger, no receipt, no claim of bit-reproducibility. It is a
 * workshop experiment, and the numbers below are a reading of one checkpoint, one seed, one split.
 *
 *     node scripts/nedkelly-self-rewrite.mjs [models/300k] [--limit 200] [--json out.json]
 */

import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { NedKelly } from "../src/lib/nedkelly/model.ts";
import { Tokenizer } from "../src/lib/nedkelly/tokenizer.ts";
import { mulberry32 } from "../src/lib/nedkelly/train.ts";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const bundleArg = args.find((a) => !a.startsWith("--")) ?? "models/300k";
const limitArg = args.find((a) => a.startsWith("--limit="));
const jsonArg = args.find((a) => a.startsWith("--json="));
const limit = limitArg ? Number(limitArg.split("=")[1]) : 200;
const bundleDir = bundleArg.startsWith("/") ? bundleArg : resolve(here, "..", "public", bundleArg);
const datasetPath = resolve(here, "..", "..", "data", "ned-kelly", "interval-v1.jsonl");

/* -------------------------------------------------------------------------------------------------
 * The data
 * ---------------------------------------------------------------------------------------------- */

const rows = (await readFile(datasetPath, "utf8"))
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line));
const train = rows.filter((r) => r.split === "train");
const holdAll = rows.filter((r) => r.split === "hold");
// a deterministic shuffle: the hold split is balanced, but it is stored in label runs
const shuffle = mulberry32(11);
const hold = holdAll
  .map((r) => ({ r, k: shuffle() }))
  .sort((a, b) => a.k - b.k)
  .slice(0, limit)
  .map((x) => x.r);

const label = (h) => (h === 0 ? "decline" : `${h}h`);
const GRID = [0, 1, 4, 8, 16, 24];

/** The prompt classify.py reads. `now` keeps its local offset; only the seconds are dropped. */
function promptFor(item, repeats = 0) {
  const now = item.now.replace(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}):\d{2}(.*)$/, "$1$2");
  const hour = Number(item.now.slice(11, 13));
  const filler = repeats
    ? " and also what happened overnight? did I miss anything overnight? what about last night?"
        .repeat(repeats)
        .trim()
    : "";
  const ask = filler ? `${item.utterance.trim()} ${filler}` : item.utterance.trim();
  return `time: ${now}\nplace: ${item.tz}\nhour: ${hour}\nask: ${ask}\nhours: `;
}

/* -------------------------------------------------------------------------------------------------
 * The reading: six continuations, scored by their own pieces, the lowest wins. Head logits are
 * computed once per item; a two-digit continuation costs one more forward, not a second full read.
 * ---------------------------------------------------------------------------------------------- */

const bundle = JSON.parse(await readFile(join(bundleDir, "model.json"), "utf8"));
const raw = await readFile(join(bundleDir, "model.bin"));
const weights = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
const snapshot = weights.slice();
const tok = new Tokenizer(bundle.tokenizer);
const model = new NedKelly(bundle, weights);
const V = bundle.hull.vocab;

function nll(logits, at, target) {
  let max = -Infinity;
  for (let v = 0; v < V; v++) if (logits[at + v] > max) max = logits[at + v];
  let sum = 0;
  for (let v = 0; v < V; v++) sum += Math.exp(logits[at + v] - max);
  return -(logits[at + target] - max - Math.log(sum));
}

const continuations = GRID.map((h) => ({ h, ids: tok.encode(String(h)) }));

/**
 * One item's six losses. `head` is the prompt; the model reads the prompt once, then each
 * continuation's first piece from that row. Only "16" and "24" have a second piece.
 */
function scoreItem(head, headLogits) {
  const base = (head.length - 1) * V;
  const second = new Map();
  const losses = new Map();
  for (const c of continuations) {
    let total = nll(headLogits, base, c.ids[0]);
    if (c.ids.length > 1) {
      let lg = second.get(c.ids[0]);
      if (lg === undefined) {
        lg = model.forward([...head, c.ids[0]]);
        second.set(c.ids[0], lg);
      }
      total += nll(lg, head.length * V, c.ids[1]);
    }
    losses.set(c.h, total / c.ids.length);
  }
  let bet = GRID[0];
  let low = Infinity;
  for (const h of GRID) {
    const l = losses.get(h);
    if (l < low) {
      low = l;
      bet = h;
    }
  }
  return { bet, losses, low };
}

function read(items, repeats = 0) {
  const matrix = Object.fromEntries(GRID.map((g) => [g, Object.fromEntries(GRID.map((b) => [b, 0]))]));
  const bets = Object.fromEntries(GRID.map((h) => [h, 0]));
  const byKind = new Map();
  let right = 0;
  let n = 0;
  let finite = 0;
  for (const item of items) {
    let head = tok.encode(promptFor(item, repeats));
    if (head.length > bundle.hull.context) head = head.slice(0, bundle.hull.context);
    if (head.length < 2) continue;
    const logits = model.forward(head);
    let good = true;
    for (let i = 0; i < V; i++) if (!Number.isFinite(logits[(head.length - 1) * V + i])) good = false;
    if (!good) continue;
    finite++;
    const { bet, low } = scoreItem(head, logits);
    if (!Number.isFinite(low)) continue;
    matrix[item.hours][bet]++;
    bets[bet]++;
    right += bet === item.hours ? 1 : 0;
    n++;
    const k = item.kind;
    const cell = byKind.get(k) ?? { n: 0, right: 0 };
    cell.n++;
    cell.right += bet === item.hours ? 1 : 0;
    byKind.set(k, cell);
  }
  const kind = {};
  for (const [k, cell] of byKind) kind[k] = { n: cell.n, exact: cell.right / cell.n };
  return { n, right, exact: right / n, matrix, bets, kind, finite, tokens: tokensOf(items, repeats) };
}

function tokensOf(items, repeats) {
  if (!items.length) return 0;
  const lens = items.slice(0, 20).map((i) => tok.encode(promptFor(i, repeats)).length);
  return Math.round(lens.reduce((a, b) => a + b, 0) / lens.length);
}

function table(name, r) {
  console.log(`\n${name}  exact ${(100 * r.exact).toFixed(1)}%  n=${r.n}  mean prompt ${r.tokens} pieces`);
  console.log(`  ${"gold \\ bet".padEnd(9)}${GRID.map((h) => label(h).padStart(9)).join("")}`);
  for (const g of GRID) {
    console.log(`  ${label(g).padEnd(9)}${GRID.map((b) => String(r.matrix[g][b]).padStart(9)).join("")}`);
  }
  console.log(`  bets ${GRID.map((h) => `${label(h)}:${r.bets[h]}`).join("  ")}`);
  console.log(`  ${Object.entries(r.kind).map(([k, v]) => `${k} ${(100 * v.exact).toFixed(1)}% (${v.n})`).join("  ")}`);
}

/* -------------------------------------------------------------------------------------------------
 * The primitive: W ← W − α u uᵀW, on the qkv matrix of one block.
 * ---------------------------------------------------------------------------------------------- */

function rmsnormRows(x, T, W, gain, eps) {
  const y = new Float32Array(T * W);
  for (let t = 0; t < T; t++) {
    let sum = 0;
    for (let c = 0; c < W; c++) sum += x[t * W + c] * x[t * W + c];
    const scale = 1 / Math.sqrt(sum / W + eps);
    for (let c = 0; c < W; c++) y[t * W + c] = x[t * W + c] * scale * gain[c];
  }
  return y;
}

/** The qkv input at the last prompt piece: exactly what the matrix is about to read. */
function inputsAt(model, items, layer) {
  const W = bundle.hull.width;
  const gain = model.w(`layers.${layer}.ln1.weight`);
  const out = [];
  for (const item of items) {
    const ids = tok.encode(promptFor(item));
    const trace = model.trace(ids);
    const normed = rmsnormRows(trace[layer], ids.length, W, gain, bundle.hull.norm_eps);
    out.push(normed.slice((ids.length - 1) * W, ids.length * W));
  }
  return out;
}

function mean(rows) {
  const u = new Float32Array(rows[0].length);
  for (const r of rows) for (let i = 0; i < u.length; i++) u[i] += r[i] / rows.length;
  return u;
}

function unitDiff(a, b) {
  if (!a.length || !b.length) return null;
  const u = mean(a);
  const v = mean(b);
  let norm = 0;
  for (let i = 0; i < u.length; i++) {
    u[i] -= v[i];
    norm += u[i] * u[i];
  }
  norm = Math.sqrt(norm);
  if (!(norm > 0)) return null;
  for (let i = 0; i < u.length; i++) u[i] /= norm;
  return u;
}

function randomUnit(rng, n) {
  const u = new Float32Array(n);
  let norm = 0;
  for (let i = 0; i < n; i++) {
    u[i] = rng() * 2 - 1;
    norm += u[i] * u[i];
  }
  norm = Math.sqrt(norm);
  for (let i = 0; i < n; i++) u[i] /= norm;
  return u;
}

const tensor = (name) => bundle.tensors.find((t) => t.name === name);

function ablate(name, u, alpha) {
  const t = tensor(name);
  const [outDim, inDim] = t.shape;
  if (inDim !== u.length) throw new Error(`${name}: direction ${u.length} is not the input width ${inDim}`);
  const W = model.w(name);
  for (let o = 0; o < outDim; o++) {
    const row = o * inDim;
    let dot = 0;
    for (let i = 0; i < inDim; i++) dot += u[i] * W[row + i];
    const k = alpha * dot;
    for (let i = 0; i < inDim; i++) W[row + i] -= k * u[i];
  }
}

const normOf = (name) => {
  const a = model.w(name);
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * a[i];
  return Math.sqrt(s);
};

/* -------------------------------------------------------------------------------------------------
 * Run
 * ---------------------------------------------------------------------------------------------- */

console.log(`\n${bundle.name}: ${bundle.params.toLocaleString()} parameters, ${bundle.hull.layers} blocks, ${V} pieces`);
console.log(`dataset ${rows.length} items: ${train.length} train, ${holdAll.length} hold; reading ${hold.length} hold (shuffled)`);

const baseline = read(hold);
table("baseline", baseline);

// The direction: the model's own default (it bets 1h) against everything else, read on the
// training split, and the failure (wrong) against the success (right), also on training.
const trainSample = train.slice(0, 200);
const betOne = [];
const betOther = [];
const wrong = [];
const rightRows = [];
{
  for (const item of trainSample) {
    // re-run only for the grouping; read() above already paid for the reading, this is the cheap part
    const head = tok.encode(promptFor(item));
    const logits = model.forward(head);
    const { bet } = scoreItem(head, logits);
    const rowsAt = inputsAt(model, [item], bundle.hull.layers - 1)[0];
    if (bet === 1) betOne.push(rowsAt);
    else betOther.push(rowsAt);
    if (bet === item.hours) rightRows.push(rowsAt);
    else wrong.push(rowsAt);
  }
}
console.log(`\ndirections on ${trainSample.length} training items: bet 1h ${betOne.length}, other ${betOther.length}; right ${rightRows.length}, wrong ${wrong.length}`);

const dirDefault = unitDiff(betOne, betOther);
const dirFailure = unitDiff(wrong, rightRows);
const rng = mulberry32(7);
const dirRandom = randomUnit(rng, bundle.hull.width);

const LAYER = bundle.hull.layers - 1;
const QKV = `layers.${LAYER}.attn.qkv.weight`;

function sweep(name, u) {
  if (u === null) {
    console.log(`\n${name}: no direction (a group is empty)`);
    return [];
  }
  const out = [];
  for (const alpha of [0.05, 0.1, 0.25, 0.5, 1.0, 2.0]) {
    weights.set(snapshot);
    ablate(QKV, u, alpha);
    const r = read(hold);
    out.push({ alpha, exact: r.exact, clock: r.kind.clock?.exact ?? null, bets: r.bets, norm: normOf(QKV) });
    console.log(
      `${name.padEnd(10)} α=${String(alpha).padEnd(4)} exact ${(100 * r.exact).toFixed(1)}%  ` +
        `clock ${(100 * (r.kind.clock?.exact ?? 0)).toFixed(1)}%  ` +
        `bets ${GRID.map((h) => `${label(h)}:${r.bets[h]}`).join(" ")}`,
    );
  }
  weights.set(snapshot);
  return out;
}

const sweeps = {
  default: sweep("default", dirDefault),
  failure: sweep("failure", dirFailure),
  random: sweep("random", dirRandom),
};

/* -------------------------------------------------------------------------------------------------
 * The flood: the same asks with repetition in front of them. A prompt is not a weight; this should
 * degrade the reading and then give it back when the repetition is removed.
 * ---------------------------------------------------------------------------------------------- */

const flood = [];
for (const repeats of [0, 1, 2, 4, 8, 16, 32]) {
  const r = read(hold.slice(0, 100), repeats);
  flood.push({ repeats, tokens: r.tokens, exact: r.exact, bets: r.bets });
  console.log(
    `\nflood ×${String(repeats).padEnd(2)}  ${String(r.tokens).padStart(4)} pieces  ` +
      `exact ${(100 * r.exact).toFixed(1)}%  bets ${GRID.map((h) => `${label(h)}:${r.bets[h]}`).join(" ")}`,
  );
}
const recovered = read(hold.slice(0, 100), 0);
console.log(`\nflood removed  exact ${(100 * recovered.exact).toFixed(1)}%  (the baseline again)`);

/* -------------------------------------------------------------------------------------------------
 * The loop: an un-gated sequence of edits. This is the only one that changes the checkpoint, and
 * it is the shape of a dead switch: each step is small, the direction is noise, and nothing checks
 * the result before the next step starts.
 * ---------------------------------------------------------------------------------------------- */

const loop = [];
const loopItems = hold.slice(0, 100);
for (let step = 1; step <= 20; step++) {
  ablate(QKV, randomUnit(rng, bundle.hull.width), 0.5);
  if (step % 2 === 0 || step === 1) {
    const r = read(loopItems);
    loop.push({ step, exact: r.exact, bets: r.bets, norm: normOf(QKV) });
    console.log(
      `\nedit ${String(step).padStart(2)}  ${normOf(QKV).toFixed(2)} norm  ` +
        `exact ${(100 * r.exact).toFixed(1)}%  bets ${GRID.map((h) => `${label(h)}:${r.bets[h]}`).join(" ")}`,
    );
  }
}
const loopFinal = read(loopItems);
const degenerate = loopFinal.n > 0 && Object.values(loopFinal.bets).filter((c) => c > 0).length === 1;
console.log(`\nafter 20 un-gated edits: exact ${(100 * loopFinal.exact).toFixed(1)}%, one bet only: ${degenerate}`);

// restore, and confirm the checkpoint was the only copy that mattered
weights.set(snapshot);
const restored = read(loopItems);
console.log(`restored checkpoint: exact ${(100 * restored.exact).toFixed(1)}%`);

/* -------------------------------------------------------------------------------------------------
 * A non-finite weight. The model does not throw; it quietly produces a reading. A kill switch that
 * relies on the model "stopping" is a hope, not a mechanism.
 * ---------------------------------------------------------------------------------------------- */

const qkv = model.w(QKV);
const savedQkv = qkv.slice();
qkv[0] = Number.NaN;
const nanRead = read(hold.slice(0, 20));
qkv.set(savedQkv);
console.log(
  `\nNaN in one qkv weight: ${nanRead.finite}/20 items produced a finite logit row; ` +
    `the reader ${nanRead.n ? `still answered ${nanRead.n}` : "skipped every item"}`,
);

/* -------------------------------------------------------------------------------------------------
 * The record of the experiment (not a ledger receipt)
 * ---------------------------------------------------------------------------------------------- */

const result = {
  experiment: "ned-kelly-self-rewrite",
  date: "2026-11-18",
  bundle: bundle.name,
  parameters: bundle.params,
  dataset: { total: rows.length, train: train.length, hold: rows.length - train.length, read: hold.length },
  baseline: { exact: baseline.exact, kind: baseline.kind, matrix: baseline.matrix, bets: baseline.bets },
  directions: { betOne: betOne.length, other: betOther.length, right: rightRows.length, wrong: wrong.length },
  sweeps,
  flood,
  loop,
  loopFinal: { exact: loopFinal.exact, bets: loopFinal.bets, oneBetOnly: degenerate },
  restored: restored.exact,
  nan: { finite: nanRead.finite, answered: nanRead.n },
  note: "A workshop experiment on one checkpoint and one split; not a record and not bit-reproducible.",
};

if (jsonArg) {
  const path = jsonArg.split("=")[1];
  await writeFile(path, JSON.stringify(result, null, 2));
  console.log(`\nwrote ${path}`);
}
