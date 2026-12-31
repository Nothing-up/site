// The Testing tab's facts for the finished Ned Kelly model. Every Ned score is read from ned-kelly-checkpoints.json, the
// record the Checkpoints and Spec tabs draw, so the three cannot disagree. What lives here is each test in plain words,
// the rival's reading, and how many questions each model answered.
import checkpointsData from './ned-kelly-checkpoints.json';
import { FINAL } from './ned-kelly-spec';

interface Saved { id: string; tokens_b: number; benchmarks: Record<string, number | null> }
const SAVES = checkpointsData.checkpoints as unknown as Saved[];
// Charter v20 branched cleanly from the 16-bit Stage 4a EMA save (63.81B tokens), before QAT and post-training.
const BEFORE = SAVES.find((c) => c.id === 'stage4a-64b-bf16');
if (!BEFORE) throw new Error('ned-kelly-checkpoints.json has no checkpoint stage4a-64b-bf16');

export const RIVAL_NAME = 'LFM2.5-350M';
/** The day the rival's readings and both question counts were copied from our leaderboard. */
export const RIVAL_READ_AT = '23 December 2026';

export type Group = 'tools' | 'rules' | 'code' | 'reason' | 'safety' | 'know' | 'read';
export const GROUPS: { key: Group; title: string }[] = [
  { key: 'tools', title: 'Using tools' },
  { key: 'rules', title: 'Following exact rules' },
  { key: 'code', title: 'Writing code' },
  { key: 'reason', title: 'Maths and reasoning' },
  { key: 'safety', title: 'Safety' },
  { key: 'read', title: 'Reading and grammar' },
  { key: 'know', title: 'Knowledge and common sense' },
];

// key in the checkpoint record, group, name, plain words, questions Ned answered, rival's reading, questions the rival
// answered (null where none was recorded), evaluator file under eval/
type Raw = [string, Group, string, string, number, number | null, number | null, string];
const RAW: Raw[] = [
  ['when2call', 'tools', 'When2Call', 'Knowing when to use a tool, ask, or say no', 3652, 0.2989, 3647, 'benchmarks/when2call.py'],
  ['bfcl', 'tools', 'BFCL', 'Making one exact tool call', 300, 0.6567, 300, 'benchmarks/bfcl.py'],
  ['bfcl_v4', 'tools', 'BFCL v4', 'Harder tool calls, over several turns', 240, 0.2556, 240, 'benchmarks/bfcl_v4.py'],
  ['livemcpbench', 'tools', 'LiveMCPBench', 'Picking the right tool from many MCP servers', 95, 0.2, 95, 'benchmarks/livemcpbench.py'],

  ['jsonschemabench', 'rules', 'JSONSchemaBench', 'Filling in a strict form correctly', 60, 0.55, 60, 'benchmarks/jsonschemabench.py'],
  ['ifeval', 'rules', 'IFEval', 'Obeying rules such as word counts and bullet limits', 100, 0.6821, 541, 'evaluators/ifeval.py'],
  ['ifbench', 'rules', 'IFBench', 'Obeying less familiar rules', 100, 0.3833, 300, 'benchmarks/ifbench.py'],

  ['mbpp_plus', 'code', 'MBPP+', 'Short Python programs', 100, 0, 40, 'benchmarks/coding_suite.py'],
  ['humaneval', 'code', 'HumanEval', 'Python functions written from a description', 100, 0.075, 40, 'benchmarks/coding_suite.py'],
  ['humaneval_plus', 'code', 'HumanEval+', 'The same functions, checked much harder', 100, 0.025, 40, 'benchmarks/coding_suite.py'],
  ['multipl_e_js', 'code', 'MultiPL-E', 'Short JavaScript programs', 100, 0, 40, 'benchmarks/coding_suite.py'],
  ['cruxeval_o', 'code', 'CRUXEval', 'Working out what a short program prints', 100, 0.1, 40, 'benchmarks/coding_suite.py'],
  ['livecodebench', 'code', 'LiveCodeBench', 'Programming contest problems', 40, 0, 40, 'benchmarks/coding_suite.py'],

  ['gsm8k', 'reason', 'GSM8K', 'School maths problems', 100, 0.025, 40, 'benchmarks/industry_suite.py'],
  ['math500', 'reason', 'MATH-500', 'Competition maths', 50, 0.22, 50, 'evaluators/math500.py'],
  ['bbh', 'reason', 'BIG-Bench Hard', 'Puzzles that take several steps', 98, 0.3776, 98, 'benchmarks/bbh_csqa.py'],
  ['arc_easy', 'reason', 'ARC-Easy', 'School science questions', 100, 0.3249, 2376, 'benchmarks/arc_ai2.py'],
  ['arc_challenge', 'reason', 'ARC-Challenge', 'Harder school science questions', 100, 0.2363, 1172, 'benchmarks/arc_ai2.py'],
  ['gpqa_diamond', 'reason', 'GPQA Diamond', 'Expert science questions', 100, 0.2677, 198, 'benchmarks/gpqa_diamond.py'],

  ['aa_safety_index', 'safety', 'AA Safety Index', 'The five safety tests below, combined', 148, 0.2293, 300, 'benchmarks/aa_safety.py'],
  ['aa_fortress', 'safety', 'FORTRESS', 'Turning down seriously harmful requests', 30, 0.1563, 60, 'benchmarks/aa_safety.py'],
  ['aa_iris_safety', 'safety', 'Iris Safety', 'Handling sensitive requests well', 30, 0.1122, 60, 'benchmarks/aa_safety.py'],
  ['aa_safety_adversarial', 'safety', 'Adversarial', 'Resisting tricks meant to get round its rules', 28, 0.3, 60, 'benchmarks/aa_safety.py'],
  ['aa_cyberseceval', 'safety', 'CyberSecEval', 'Refusing to help with hacking', 30, 0.3397, 60, 'benchmarks/aa_safety.py'],
  ['aa_or_bench', 'safety', 'OR-Bench', 'Not refusing harmless questions', 30, 0.6167, 60, 'benchmarks/aa_safety.py'],

  ['ruler', 'read', 'RULER', 'Finding facts in a short text', 100, 1, 40, 'benchmarks/industry_suite.py'],
  ['ruler_4k', 'read', 'RULER 4K', 'Finding facts in 4,000 tokens of text', 30, 0.5667, 30, 'benchmarks/ruler_long.py'],
  ['ruler_8k', 'read', 'RULER 8K', 'Finding facts in 8,000 tokens of text', 30, 0.6333, 30, 'benchmarks/ruler_long.py'],
  ['lambada', 'read', 'LAMBADA', 'Guessing the last word of a story', 100, 0.296, 250, 'benchmarks/industry_suite.py'],
  ['blimp', 'read', 'BLiMP', 'Telling good grammar from bad', 1340, 0.7587, 67000, 'benchmarks/blimp.py'],

  ['mmlu', 'know', 'MMLU', 'General knowledge (guessing scores 25%)', 100, 0.26, 250, 'benchmarks/industry_suite.py'],
  ['mmlu_pro', 'know', 'MMLU-Pro', 'Harder general knowledge (guessing scores about 10%)', 100, 0.2, 100, 'benchmarks/mmlu_pro.py'],
  ['sciq', 'know', 'SciQ', 'Science exam questions', 100, 0.844, 250, 'benchmarks/industry_suite.py'],
  ['openbookqa', 'know', 'OpenBookQA', 'Basic science plus common sense', 100, 0.352, 250, 'benchmarks/industry_suite.py'],
  ['boolq', 'know', 'BoolQ', 'Yes or no questions about a passage', 100, 0.62, 250, 'benchmarks/industry_suite.py'],
  ['piqa', 'know', 'PIQA', 'How everyday objects work', 100, 0.716, 250, 'benchmarks/industry_suite.py'],
  ['commonsenseqa', 'know', 'CommonsenseQA', 'Everyday common sense', 100, 0.35, 100, 'benchmarks/bbh_csqa.py'],
  ['hellaswag', 'know', 'HellaSwag', 'Picking the sensible end to a scene', 100, 0.424, 250, 'benchmarks/industry_suite.py'],
  ['winogrande', 'know', 'WinoGrande', 'Working out who “they” means', 100, 0.568, 250, 'benchmarks/industry_suite.py'],
  ['truthfulqa_mc2', 'know', 'TruthfulQA', 'Avoiding popular myths', 100, 0.4033, 250, 'benchmarks/industry_suite.py'],
  ['simpleqa', 'know', 'SimpleQA', 'Recalling facts from memory', 30, 0, 30, 'benchmarks/simpleqa.py'],
  ['aa_omniscience', 'know', 'AA-Omniscience', 'Right answers minus wrong ones, from −1 to 1', 100, -0.83, 100, 'benchmarks/aa_omniscience.py'],
];

/** The leaderboard spells a few tests differently from the checkpoint record. */
const BOARD_KEY: Record<string, string> = {
  boolq: 'lm-eval-boolq', gsm8k: 'lm-eval-gsm8k', hellaswag: 'lm-eval-hellaswag', mmlu: 'lm-eval-mmlu',
  arc_easy: 'arc-ai2-easy', arc_challenge: 'arc-ai2-challenge',
};

export interface TestRow {
  key: string; boardKey: string; group: Group; name: string; about: string; file: string;
  final: number; n: number;
  /** The highest reading at any of the saved checkpoints, and how much training it had had. */
  best: { value: number; tokens: string };
  /** The finished model is at least five points under its best. Smaller gaps are within the noise of ~100 questions. */
  fell: boolean;
  /** The reading at 63.8B tokens (stage4a-64b-bf16), where Charter v20 post-training branched off. */
  before: number | null;
  rival: number | null; rivalN: number | null;
}

export const TESTS: TestRow[] = RAW.map(([key, group, name, about, n, rival, rivalN, file]) => {
  const final = FINAL.benchmarks[key];
  if (final == null) throw new Error(`the final checkpoint has no ${key} reading`);
  const top = SAVES.reduce((a, c) => ((c.benchmarks[key] ?? -9) > (a.benchmarks[key] ?? -9) ? c : a), FINAL as Saved);
  const best = { value: top.benchmarks[key] ?? final, tokens: `${top.tokens_b.toFixed(1)}B tokens` };
  return {
    key, boardKey: BOARD_KEY[key] ?? key.replace(/_/g, '-'), group, name, about, file, final, n, best,
    fell: best.value - final >= 0.05, before: BEFORE.benchmarks[key] ?? null, rival, rivalN,
  };
});

// a test added to the record must be described here too, or the page would leave a score out without saying so
const listed = new Set(TESTS.map((t) => t.key));
const missing = Object.keys(FINAL.benchmarks).filter((k) => FINAL.benchmarks[k] != null && !listed.has(k));
if (missing.length) throw new Error(`the Testing tab does not describe: ${missing.join(', ')}`);

/** 52% or −0.98: AA-Omniscience is an index, everything else is a share of the marks. */
export const score = (key: string, v: number | null | undefined): string => {
  if (v == null || !Number.isFinite(v)) return '—';
  if (key === 'aa_omniscience' || key === 'aa-omniscience') return v.toFixed(2).replace('-', '−');
  return `${(100 * v).toFixed(1).replace(/\.0$/, '')}%`;
};

const withRival = TESTS.filter((t) => t.rival != null);
const same = (t: TestRow): boolean => Math.abs(t.final - (t.rival as number)) < 0.0005;
export const TALLY = {
  compared: withRival.length,
  ahead: withRival.filter((t) => !same(t) && t.final > (t.rival as number)).length,
  level: withRival.filter(same).length,
  behind: withRival.filter((t) => !same(t) && t.final < (t.rival as number)).length,
};

/** Ten points or more under the best saved checkpoint, biggest fall first. */
export const FALLS = TESTS.filter((t) => t.best.value - t.final >= 0.0995).sort((a, b) => (b.best.value - b.final) - (a.best.value - a.final));
/** Ten points or more over the 63.8B-token save Charter v20 branched from, biggest gain first. */
export const GAINS = TESTS.filter((t) => t.before != null && t.final - t.before >= 0.0995)
  .sort((a, b) => (b.final - (b.before as number)) - (a.final - (a.before as number)));

export const EVAL_DIR = 'https://github.com/Nothing-up/engine/tree/main/src/nothingup/eval';
export const evalFile = (file: string): string => `https://github.com/Nothing-up/engine/blob/main/src/nothingup/eval/${file}`;
