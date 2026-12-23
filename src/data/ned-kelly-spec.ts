// The finished facts for Ned Kelly 100M's Spec & Bake-Off tab. Scores are read from ned-kelly-checkpoints.json, the same
// record the Checkpoints tab draws, so the two tabs cannot disagree; only the words and the rival's readings live here.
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
export const FINAL = at('stage7-rlvr-v6');

export const pct = (v: number | null | undefined): string => (v == null ? '—' : `${(100 * v).toFixed(1).replace(/\.0$/, '')}%`);
const read = (id: string, key: string): string => pct(at(id).benchmarks[key]);
const ctx = (id: string): string => `${at(id).context / 1024}K`;

export interface ScoreRow { key: string; name: string; about: string; final: number; peak: { value: number; label: string } | null; rival: number | null }

/** LFM2.5-350M-Instruct on our own bench, as the Testing tab gives it. null = no reading there. */
const ROWS: { key: string; name: string; about: string; rival: number | null; group: 'good' | 'weak' }[] = [
  { key: 'when2call', name: 'When2Call', about: 'Knowing when to use a tool', rival: 0.2989, group: 'good' },
  { key: 'jsonschemabench', name: 'JSONSchemaBench', about: 'Filling in a strict form correctly', rival: null, group: 'good' },
  { key: 'aa_fortress', name: 'FORTRESS', about: 'Turning down harmful requests', rival: 0.1563, group: 'good' },
  { key: 'mbpp_plus', name: 'MBPP+', about: 'Short Python programs', rival: 0, group: 'good' },
  { key: 'gsm8k', name: 'GSM8K', about: 'School maths problems', rival: 0.025, group: 'good' },
  { key: 'bfcl', name: 'BFCL', about: 'Making one exact tool call', rival: 0.1667, group: 'weak' },
  { key: 'bfcl_v4', name: 'BFCL v4', about: 'Harder tool calls, over several turns', rival: 0.0556, group: 'weak' },
  { key: 'ifeval', name: 'IFEval', about: 'Following exact instructions', rival: 0.6821, group: 'weak' },
  { key: 'mmlu', name: 'MMLU', about: 'General knowledge (guessing scores 25%)', rival: 0.26, group: 'weak' },
  { key: 'simpleqa', name: 'SimpleQA', about: 'Recalling facts from memory', rival: null, group: 'weak' },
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

/** Long reading was at its best before the instruction stages, and the finished model gave some of it back. */
export const LONG_READING = { best: read('stage4-65b-qat', 'ruler_8k'), final: read('stage7-rlvr-v6', 'ruler_8k') };

export interface StageFact { n: string; name: string; what: string; amount: string; context: string; result: string; skipped?: boolean }
export const STAGES: StageFact[] = [
  { n: '1', name: 'Foundation', what: 'General reading: code, English, maths and tool manuals', amount: '40.0B tokens', context: ctx('stage1-40b'),
    result: 'The base everything else builds on' },
  { n: '2', name: 'Optional check', what: 'A pause to test the learning rate again', amount: '—', context: '—', result: 'Skipped: Stage 1 finished smoothly', skipped: true },
  { n: '3', name: 'Longer reading', what: 'Longer documents, with more tools and code', amount: '16.8B tokens', context: ctx('stage3-57b-final'),
    result: `Finding facts in 4K text: ${read('stage1-40b', 'ruler_4k')} → ${read('stage3-57b-final', 'ruler_4k')}` },
  { n: '4', name: 'Cooldown and 4-bit practice', what: 'Longest documents, then 1B tokens rehearsing the smaller 4-bit format', amount: '8.0B tokens', context: ctx('stage4-65b-qat'),
    result: `Finding facts in 8K text: ${read('stage3-57b-final', 'ruler_8k')} → ${read('stage4-65b-qat', 'ruler_8k')}` },
  { n: '5', name: 'Worked examples', what: 'Instruction training (SFT v8), then a short polish', amount: '316,617 + 117,637 examples', context: ctx('stage5b-polish-v8'),
    result: `Python (MBPP+): ${read('stage4-65b-qat', 'mbpp_plus')} → ${read('stage5b-polish-v8', 'mbpp_plus')}` },
  { n: '6', name: 'Good answer, bad answer', what: 'Preference training (SimPO v7)', amount: '36,000 pairs', context: ctx('stage6-simpo-v7'),
    result: `When2Call: ${read('stage5b-polish-v8', 'when2call')} → ${read('stage6-simpo-v7', 'when2call')}, but FORTRESS fell to ${read('stage6-simpo-v7', 'aa_fortress')}` },
  { n: '7', name: 'Marked practice', what: 'Reinforcement learning (RLVR v6), marked by 10 automatic checkers', amount: '26,000 tasks', context: ctx('stage7-rlvr-v6'),
    result: `JSONSchemaBench: ${read('stage6-simpo-v7', 'jsonschemabench')} → ${read('stage7-rlvr-v6', 'jsonschemabench')}; FORTRESS back to ${read('stage7-rlvr-v6', 'aa_fortress')}` },
];

export interface HullRow { name: string; layers: string; memory: string; id: string; facts: string; won?: boolean }
export const HULLS: HullRow[] = [
  { name: '4:1 hybrid', layers: '20 running-summary + 5 full-attention', memory: '42.7 MB', id: '6 of 6', facts: '62.5%', won: true },
  { name: '3:1 hybrid', layers: '18 running-summary + 6 full-attention', memory: '50.5 MB', id: '0 of 6', facts: '32.8%' },
  { name: 'Standard transformer', layers: '25 full-attention', memory: '200.0 MB', id: '0 of 6', facts: '0%' },
];

export const GLOSSARY: { term: string; meaning: string }[] = [
  { term: 'Token', meaning: 'A word or piece of a word, about three-quarters of an English word.' },
  { term: 'Context', meaning: 'How much text the model can keep in view at once. 8K is about 6,000 words.' },
  { term: 'MCP', meaning: 'Model Context Protocol, a common way for a model to use outside tools such as a calendar or a database.' },
  { term: 'Hybrid (Gated DeltaNet)', meaning: 'Most layers keep a fixed-size running summary instead of re-reading everything, so long chats use far less memory.' },
  { term: 'Full attention (NoPE GQA)', meaning: 'The layers that do look back at the whole text, for copying exact details such as an ID.' },
  { term: 'Weight averaging (EMA)', meaning: 'Blending recent saves of the model into one, which removes the wobble between them.' },
  { term: '4-bit (INT4 QAT)', meaning: 'Storing most weights in 4 bits instead of 16, after practising in that format so less quality is lost.' },
  { term: 'Release checks', meaning: 'Ten tests with a pass mark set before training finished.' },
];
