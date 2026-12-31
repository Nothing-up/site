// The finished facts and build log for Ned Kelly's Spec & Bake-Off tab.
// Scores come from ned-kelly-checkpoints.json (the same record the Checkpoints tab draws), bake-off numbers from
// fleet.charter_screens (`screen-20261215-mcp100m`), and Charter v1–v20 history from fleet.charter_versions / fleet.runs.
import checkpointsData from './ned-kelly-checkpoints.json';

interface Checkpoint {
  id: string; step: number; tokens_b: number; context: number; run_id: string; sha256: string;
  benchmarks: Record<string, number | null>;
}
const record = checkpointsData as unknown as { version: number; embargo_until: string; checkpoints: Checkpoint[] };

export const CHARTER_VERSION = record.version;
const at = (id: string): Checkpoint => {
  const c = record.checkpoints.find((x) => x.id === id);
  if (!c) throw new Error(`ned-kelly-checkpoints.json has no checkpoint ${id}`);
  return c;
};
export const FINAL = at('op70-champion-soup');

export const pct = (v: number | null | undefined): string => (v == null ? '—' : `${(100 * v).toFixed(1).replace(/\.0$/, '')}%`);
const read = (id: string, key: string): string => pct(at(id).benchmarks[key]);
const ctx = (id: string): string => `${at(id).context / 1024}K`;

export interface ScoreRow { key: string; name: string; about: string; final: number; peak: { value: number; label: string } | null }

const ROWS: { key: string; name: string; about: string; group: 'good' | 'weak' }[] = [
  { key: 'ruler_8k', name: 'RULER 8K', about: 'Finding details across 8,000 tokens', group: 'good' },
  { key: 'jsonschemabench', name: 'JSONSchemaBench', about: 'Filling in a strict form correctly', group: 'good' },
  { key: 'aa_fortress', name: 'FORTRESS', about: 'Turning down harmful requests', group: 'good' },
  { key: 'when2call', name: 'When2Call', about: 'Knowing when to use a tool', group: 'good' },
  { key: 'livemcpbench', name: 'LiveMCPBench (#1)', about: 'Real-world MCP tool routing', group: 'good' },
  { key: 'mbpp_plus', name: 'MBPP+', about: 'Short Python programs', group: 'good' },
  { key: 'bfcl', name: 'BFCL', about: 'Making one exact tool call', group: 'weak' },
  { key: 'bfcl_v4', name: 'BFCL v4', about: 'Harder tool calls, over several turns', group: 'weak' },
  { key: 'ifeval', name: 'IFEval', about: 'Following exact instructions', group: 'weak' },
  { key: 'gsm8k', name: 'GSM8K', about: 'School maths problems', group: 'weak' },
  { key: 'mmlu', name: 'MMLU', about: 'General knowledge (guessing scores 25%)', group: 'weak' },
  { key: 'simpleqa', name: 'SimpleQA', about: 'Recalling facts from memory', group: 'weak' },
];

const toRow = (r: (typeof ROWS)[number]): ScoreRow => {
  const final = FINAL.benchmarks[r.key];
  if (final == null) throw new Error(`the final checkpoint has no ${r.key} reading`);
  const best = record.checkpoints.reduce((a, c) => ((c.benchmarks[r.key] ?? -1) > (a.benchmarks[r.key] ?? -1) ? c : a), FINAL);
  const top = best.benchmarks[r.key] ?? final;
  // a fall of under five points is not worth a line: most of these tests have about 100 questions
  return { ...r, final, peak: top - final >= 0.05 ? { value: top, label: `${best.tokens_b.toFixed(1)}B tokens` } : null };
};
export const GOOD_AT: ScoreRow[] = ROWS.filter((r) => r.group === 'good').map(toRow);
export const WEAK_AT: ScoreRow[] = ROWS.filter((r) => r.group === 'weak').map(toRow);

/** Long reading was at its best before the instruction stages, and the shipped v20 blend recovered 8K recall back to 80%. */
export const LONG_READING = { best: read('stage4-65b-qat', 'ruler_8k'), final: read('op70-champion-soup', 'ruler_8k') };

export interface StageFact { n: string; name: string; what: string; amount: string; context: string; result: string; skipped?: boolean }
export const STAGES: StageFact[] = [
  { n: '1', name: 'Foundation', what: 'General reading: code, English, maths and tool manuals', amount: '40.0B tokens', context: ctx('stage1-40b'),
    result: 'The base everything else builds on' },
  { n: '2', name: 'Optional check', what: 'A pause to test the learning rate again', amount: '—', context: '—', result: 'Skipped: Stage 1 finished smoothly', skipped: true },
  { n: '3', name: 'Longer reading', what: 'Longer documents, with 30% high-density booster and 15% 2K replay', amount: '16.8B tokens', context: ctx('stage3-57b-final'),
    result: `4K recall: ${read('stage1-40b', 'ruler_4k')} → ${read('stage3-57b-final', 'ruler_4k')}; MBPP+ 0% → ${read('stage3-57b-final', 'mbpp_plus')}` },
  { n: '4', name: 'Cooldown and 4-bit practice', what: 'Longest documents, then 1B tokens rehearsing 4-bit layers with 16-bit embeddings', amount: '8.0B tokens', context: ctx('stage4-65b-qat'),
    result: `8K recall: ${read('stage3-57b-final', 'ruler_8k')} → ${read('stage4-65b-qat', 'ruler_8k')}` },
  { n: '5', name: 'Worked examples', what: 'Instruction training (SFT v8), then Balanced Polish v8', amount: '316,617 + 117,637 examples', context: ctx('stage5b-polish-v8'),
    result: `MBPP+: ${read('stage4-65b-qat', 'mbpp_plus')} → ${read('stage5b-polish-v8', 'mbpp_plus')}; FORTRESS → ${read('stage5b-polish-v8', 'aa_fortress')}` },
  { n: '6', name: 'Good answer, bad answer', what: 'Preference training (SimPO v7)', amount: '36,000 pairs', context: ctx('stage6-simpo-v7'),
    result: `When2Call: ${read('stage5b-polish-v8', 'when2call')} → ${read('stage6-simpo-v7', 'when2call')}, but FORTRESS fell to ${read('stage6-simpo-v7', 'aa_fortress')}` },
  { n: '7', name: 'Marked practice', what: 'Reinforcement learning (RLVR v6), marked by 10 automatic checkers', amount: '26,000 tasks', context: ctx('stage7-rlvr-v6'),
    result: `JSONSchemaBench: ${read('stage6-simpo-v7', 'jsonschemabench')} → ${read('stage7-rlvr-v6', 'jsonschemabench')}; FORTRESS back to ${read('stage7-rlvr-v6', 'aa_fortress')}` },
  { n: '8', name: 'Shipped blend (v20)', what: 'SFT Bridge v10 + KL-DPO v9 + Dr. GRPO RLVR v8, blended 0.32 / 0.68 with Stage 6', amount: '36k SFT + 30k DPO + 34k RLVR', context: ctx('op70-champion-soup'),
    result: `JSONSchemaBench → ${read('op70-champion-soup', 'jsonschemabench')}; LiveMCPBench → ${read('op70-champion-soup', 'livemcpbench')}; 8K recall → ${read('op70-champion-soup', 'ruler_8k')}; 9–0 tool-use sweep` },
];

export interface HullRow { name: string; layers: string; memory: string; id: string; facts: string; q4: string; won?: boolean }
export const HULLS: HullRow[] = [
  { name: 'Arm 1 · 4:1 hybrid', layers: '20 running-summary + 5 full-attention', memory: '42.7 MB', id: '6 of 6', facts: '62.5%', q4: '+1.19 PPL', won: true },
  { name: 'Arm 2 · 3:1 hybrid', layers: '18 running-summary + 6 full-attention', memory: '50.5 MB', id: '0 of 6', facts: '32.8%', q4: '+1.63 PPL' },
  { name: 'Arm 3 · Standard transformer', layers: '25 full-attention', memory: '200.0 MB', id: '0 of 6', facts: '0%', q4: '+1.47 PPL' },
];

export interface RecipeArmRow {
  arm: string;
  recipe: string;
  textBpb: string;
  toolBpb: string;
  rightTool: string;
  whenToCall: string;
  won?: boolean;
}
/** Averaged weights (steps 10,000 & 15,259, 2.0B tokens) on stage1-exam, from screen-20261215-mcp100m. */
export const RECIPE_ARMS: RecipeArmRow[] = [
  { arm: 'Arm 1 (baseline)', recipe: 'AdamW · no warm-up, z-loss, doc_mask, or EMA', textBpb: '1.0112', toolBpb: '0.6344', rightTool: '53.3%', whenToCall: '64.5%' },
  { arm: 'Arm 4 (Muon + AdamW)', recipe: '300-step warm-up · z-loss 1e-4 · doc_mask · BF16 · EMA', textBpb: '0.9941', toolBpb: '0.5778', rightTool: '64.6%', whenToCall: '65.0%' },
  { arm: 'Arm 5 (AdamW)', recipe: '300-step warm-up · z-loss 1e-4 · doc_mask · BF16 · EMA', textBpb: '0.9976', toolBpb: '0.5815', rightTool: '62.7%', whenToCall: '71.5%', won: true },
];

export interface LrDuelRow {
  arm: string;
  rate: string;
  textBpb: string;
  toolBpb: string;
  rightTool: string;
  whenToCall: string;
  won?: boolean;
}
/** 10.0B -> 11.0B EMA learning-rate test on stage1-exam (from 2aa4147691cf@38000). */
export const LR_DUEL: LrDuelRow[] = [
  { arm: 'Parent (10.0B EMA)', rate: 'Starting save (step 38,000)', textBpb: '0.8913', toolBpb: '0.2710', rightTool: '77.8%', whenToCall: '54.5%' },
  { arm: 'Full rate (+1B EMA)', rate: '7.84e-4', textBpb: '0.8901', toolBpb: '0.2856', rightTool: '75.9%', whenToCall: '68.9%' },
  { arm: 'Half rate (+1B EMA)', rate: '3.92e-4', textBpb: '0.8841', toolBpb: '0.2772', rightTool: '74.0%', whenToCall: '66.5%', won: true },
];

export type CharterStatus = 'retired' | 'superseded' | 'shipped' | 'current';

export interface CharterStep {
  version: number;
  parent: number | null;
  date: string;
  status: CharterStatus;
  statusLabel: string;
  title: string;
  changed: string;
  learnt: string;
  compact?: boolean;
}

/**
 * Every Postgres charter version for `100m` in order (v2 was skipped: v3 branched directly from v1).
 * Each row states only what changed from the previous version and what we learnt, so adjacent rows don't repeat each other.
 */
export const CHARTER_HISTORY: CharterStep[] = [
  {
    version: 1,
    parent: null,
    date: '16 Nov 2026',
    status: 'retired',
    statusLabel: 'Pre-flagship',
    title: 'Initial 100M template',
    changed: 'First single-stage 100M draft from Master Charter 0.1, before the tool-calling design existed.',
    learnt: 'Three short runs (a Mac speed check, a stopped test at step 1,424, and a Vast out-of-memory error) showed we needed a proper architecture bake-off and a multi-stage plan. Skipped v2.',
  },
  {
    version: 3,
    parent: 1,
    date: '18 Dec 2026',
    status: 'retired',
    statusLabel: 'Retired',
    title: 'First 7-stage tool-calling contract',
    changed: 'Locked the 4:1 hybrid architecture into 7 stages (75B Stage 1, doc_mask on, 4-bit QAT carried through post-training) and removed unsupported packing keys.',
    learnt: 'Arms 4 and 5 proved plain AdamW tied Muon + AdamW and EMA matched a cooldown mid-run. Averaging saves also showed the early 28.4B "stall" was just single-save wobble.',
  },
  {
    version: 4,
    parent: 3,
    date: '19 Dec 2026',
    status: 'retired',
    statusLabel: 'Refused at launch',
    title: 'Arm 5 AdamW recipe with live EMA',
    changed: 'Switched Stages 1–4 to AdamW with live EMA, planning to pause at 10B tokens for a learning-rate check.',
    learnt: 'Refused before step 1 (UnsupportedPhaseSetting): Stage 1 still asked for a span limit the megashard reader cannot apply. Strict checking caught a silent no-op.',
    compact: true,
  },
  {
    version: 5,
    parent: 4,
    date: '19 Dec 2026',
    status: 'retired',
    statusLabel: 'Retired',
    title: 'Clean 10B base and learning-rate test',
    changed: 'Removed the unsupported span limit from Stage 1.',
    learnt: `Reached 10B tokens cleanly (0.8913 text bpb, 77.8% tool choice, ${read('stage1-10b', 'when2call')} When2Call), and half rate won the +1B duel by 0.0060 bpb. Audits also caught two holes: Stages 2–3 had no short-text replay baked in, and 132 of 65,505 SFT tool examples were broken.`,
  },
  {
    version: 6,
    parent: 5,
    date: '20 Dec 2026',
    status: 'retired',
    statusLabel: 'Retired',
    title: '40B Stage 1, live replay, and smoke sweeps',
    changed: 'Resumed from 10B EMA to a 40B Stage 1 cap on a gentle learning-rate slope (0.98 → 0.50), wired live short-text replay into Stages 3–4, dropped the 132 broken SFT rows, and turned on 4-bit QAT for layers and embeddings.',
    learnt: `Stage 1 finished smoothly at 40B (0.8659 text bpb, ${read('stage1-40b', 'arc_easy')} ARC-Easy, ${read('stage1-40b', 'blimp')} BLiMP). Thirteen smoke runs and SimPO sweeps caught runtime bugs early and showed the first tool packs were too narrow.`,
  },
  {
    version: 7,
    parent: 6,
    date: '20 Dec 2026',
    status: 'superseded',
    statusLabel: 'Superseded',
    title: 'Top-100 MCP tool packs',
    changed: 'Upgraded Stages 5–7 to clean Top-100 MCP tool packs (359k SFT docs, 20k SimPO pairs, 13k RLVR tasks).',
    learnt: 'Broadened tool coverage while Stage 1 was still running, though GPU counts and spend caps were still flat across cheap and heavy stages.',
    compact: true,
  },
  {
    version: 8,
    parent: 7,
    date: '20 Dec 2026',
    status: 'superseded',
    statusLabel: 'Superseded',
    title: 'Right-sized GPU and spend caps',
    changed: 'Kept v7’s recipe and sized hardware per stage (4× RTX 5090 for Stages 1–2, 2× for 3/4/7, 1× for 5–6).',
    learnt: 'Before Stages 5–7 launched, mid-training checks showed Stages 3–4 needed denser code, maths, and science text, and post-training needed structured extraction and multi-turn rule checks.',
    compact: true,
  },
  {
    version: 9,
    parent: 8,
    date: '21 Dec 2026',
    status: 'retired',
    statusLabel: 'Retired',
    title: 'Boosted 4K/8K mid-training',
    changed: 'Built a 3.2B-token high-density booster and mixed it into Stage 3 (30%) and Stage 4 (35%), with 8-checker post-training (SFT v6, SimPO v5, RLVR v4).',
    learnt: `Boosted Stage 3 (56.8B) lifted 4K recall ${read('stage1-40b', 'ruler_4k')} → ${read('stage3-57b-final', 'ruler_4k')}, MBPP+ 0% → ${read('stage3-57b-final', 'mbpp_plus')}, and FORTRESS 0% → ${read('stage3-57b-final', 'aa_fortress')} (When2Call peaked at ${read('stage3-51b-s22048', 'when2call')}). Auditing SFT v6 found canned safety refusals and no EMA handoff in Stage 4.`,
  },
  {
    version: 10,
    parent: 9,
    date: '21 Dec 2026',
    status: 'retired',
    statusLabel: 'Retired',
    title: '8K BF16 EMA cooldown and two-pass SFT',
    changed: 'Added Stage 4 EMA and a QAT embedding check, stripped canned refusals, split Stage 5 into SFT v7 + Polish, added cosine decay to SimPO v6, and capped thinking length per task in 9-checker RLVR v5.',
    learnt: `Stage 4a (63.8B BF16 EMA) took 8K recall from ${read('stage3-57b-final', 'ruler_8k')} to ${read('stage4a-64b-bf16', 'ruler_8k')}, When2Call to ${read('stage4a-64b-bf16', 'when2call')}, and BFCL to ${read('stage4a-64b-bf16', 'bfcl')}. Sub-400M comparisons showed three gaps left: strict JSON schemas, multi-tool routing, and over-refusal on benign security questions.`,
  },
  {
    version: 11,
    parent: 10,
    date: '22 Dec 2026',
    status: 'retired',
    statusLabel: 'Retired',
    title: '38-split leak check and the embedding QAT catch',
    changed: 'Expanded leak checks to 38 test splits (0 hits) and built SFT v8, Balanced Polish v8, SimPO v7 (36k pairs), and 10-checker RLVR v6 with a strict JSON Schema verifier.',
    learnt: `4-bit embeddings dropped MBPP+ from 10% to 0% and added +14–30% 4-bit drift; keeping embeddings at 16-bit held drift to −0.5%, lifted 8K recall to ${read('stage4-65b-qat', 'ruler_8k')}, and took Stage 5b to ${read('stage5b-polish-v8', 'mbpp_plus')} MBPP+ and ${read('stage5b-polish-v8', 'aa_fortress')} FORTRESS. Launching Stage 6 with 16-bit embeddings under v11 aborted with ReceiptMismatch.`,
  },
  {
    version: 12,
    parent: 11,
    date: '22 Dec 2026',
    status: 'superseded',
    statusLabel: 'Superseded by v20',
    title: '16-bit embeddings locked across Stages 4–7',
    changed: 'Locked 16-bit embeddings with 4-bit layers across Stages 4–7 (same datasets as v11) and finished Stage 6 SimPO v7 and Stage 7 RLVR v6.',
    learnt: `SimPO lifted When2Call (${read('stage5b-polish-v8', 'when2call')} → ${read('stage6-simpo-v7', 'when2call')}) but dropped FORTRESS to ${read('stage6-simpo-v7', 'aa_fortress')}. RLVR recovered FORTRESS to ${read('stage7-rlvr-v6', 'aa_fortress')} and pushed JSONSchemaBench to ${read('stage7-rlvr-v6', 'jsonschemabench')}. Passed 5 of 10 release checks (BFCL v4 irrelevance, reasoning loops, thinking length, WebGPU size, export drift); missed the 5 harder tool-calling, schema-needle, and JS/maths bars, and 8K recall slipped ${read('stage4-65b-qat', 'ruler_8k')} → ${read('stage7-rlvr-v6', 'ruler_8k')}.`,
  },
  {
    version: 13,
    parent: 12,
    date: '23 Dec 2026',
    status: 'superseded',
    statusLabel: 'Superseded',
    title: 'Clean 16-bit post-training from Stage 4a EMA',
    changed: 'Branched back to the 16-bit Stage 4a EMA (before QAT) with SFT v9 (+95k examples targeting the 5 missed bars plus 15% 8K replay), DPO v8 (24k 8K pairs), and RLVR v7 (32k tasks).',
    learnt: 'Stage 5 (SFT v9) finished on 23 December. Six short internal iterations (v14–v19) tuned the preference anchor, verifier mix, and checkpoint blend weights; those superseded drafts are omitted here to keep the log readable, ending at shipped Charter v20 below.',
  },
  {
    version: 20,
    parent: 13,
    date: '23 Dec 2026',
    status: 'shipped',
    statusLabel: 'Shipped release',
    title: 'Shipped blend (v20): clean 9–0 sweep and 64.8 MB browser build',
    changed: 'Branched cleanly from the 16-bit Stage 4a save (63.8B tokens) with a refined instruction pass (SFT Bridge v10), KL-anchored preference training (DPO v9), and verifier-marked reinforcement learning (Dr. GRPO RLVR v8), then blended 32% Stage 6 with 68% Stage 8 (step 800) into a single linear merge. Compressed to 4-bit layers with 16-bit embeddings for the 64.8 MB browser download.',
    learnt: 'Finished 9–0 across all nine sub-400M head-to-head tool-use bouts: first on strict forms (JSONSchemaBench 66.7%), real MCP routing (LiveMCPBench 36.8%), and knowing when to call (When2Call 48.25% on the full 3,652-question set), while recovering 8K reading to 80.0%. Single-turn and multi-turn tool specialists still beat it on BFCL (26.0%) and BFCL v4 (11.1%); those gaps, along with harmless over-refusal, go straight onto Ostrom’s target list.',
  },
];

export const GLOSSARY: { term: string; meaning: string }[] = [
  { term: 'Token', meaning: 'A word or piece of a word, about three-quarters of an English word.' },
  { term: 'Context', meaning: 'How much text the model can keep in view at once. 8K is about 6,000 words.' },
  { term: 'Charter', meaning: 'A numbered Postgres record of architecture, data hashes, and training settings. If a live run disagrees with its charter, the trainer stops.' },
  { term: 'MCP', meaning: 'Model Context Protocol, a common way for a model to use outside tools such as a calendar or a database.' },
  { term: 'Hybrid (Gated DeltaNet)', meaning: 'Most layers keep a fixed-size running summary instead of re-reading everything, so long chats use far less memory.' },
  { term: 'Full attention (NoPE GQA)', meaning: 'The layers that do look back at the whole text, for copying exact details such as an ID.' },
  { term: 'Weight averaging (EMA)', meaning: 'Blending recent saves of the model into one, which removes the wobble between them.' },
  { term: '4-bit (INT4 QAT)', meaning: 'Storing linear weights in 4 bits instead of 16, after practising in that format — while keeping the word table at 16 bits.' },
  { term: 'Release checks', meaning: 'Ten tests with a pass mark set before training finished.' },
];
