// Ned Kelly 100M — Charter v12 Final (`stage7-rlvr-v6`, step 1,625) Fight Card & Career Record.
// Every Ned score comes directly from ned-kelly-checkpoints.json via ned-kelly-testing.ts so the
// Fight Card, Spec tab, Checkpoints tab, and Testing tab can never disagree.
import { FINAL } from './ned-kelly-spec';
import { TALLY, TESTS } from './ned-kelly-testing';

export interface BoutPunch {
  benchmark: string;
  category: string;
  ned: string;
  nedPct: number;
  opp: string;
  oppPct: number;
  verdict: 'win' | 'tie' | 'loss';
  delta: string;
}

export type BoutResult = 'WIN' | 'LOSS' | 'DRAW' | 'PENDING';

export interface HarbourBout {
  slug: string;
  boutNumber: number;
  cardTier: 'MAIN EVENT' | 'CO-MAIN EVENT' | 'FEATURED BOUT' | 'TITLE ELIMINATOR';
  title: string;
  subtitle: string;
  opponentName: string;
  opponentModelId: string;
  opponentLab: string;
  opponentParams: string;
  opponentBudget: string;
  opponentTokens: string;
  opponentTuning: string;
  /** Substrings matched against lower-cased fleet `model_key` or `name` to pull live scores. */
  matchPatterns: string[];
  /** Optional secondary variant matcher (e.g. Meta MobileLLM-R1 140M). */
  secondaryMatchPatterns?: string[];
  /** Verified fallback result when the live leaderboard API is unavailable. */
  fallbackResult: BoutResult;
  /** Verified fallback scorecard summary when the live leaderboard API is unavailable. */
  fallbackScorecard: string;
  /** Short, honest 1-line fight ledger summary for the finished Charter v12 model. */
  summary: string;
  heroImage: string;
  heroAlt: string;
  secondaryImages?: { src: string; caption: string }[];
  lede: string;
  roundsNarrative: { heading: string; body: string }[];
  honestCorner: string;
  /** Verified fallback punch bars (zero invented numbers or placeholder strings). */
  punches: BoutPunch[];
}

export const NED_CORNER = {
  name: 'Ned Kelly 100M',
  checkpoint: 'Charter v12 Final (stage7-rlvr-v6 · step 1,625)',
  params: '103.1M',
  division: 'Sub-400M / Mobile',
  reach: '8,192 ctx',
  stance: '4:1 Hybrid (20 DeltaNet + 5 NoPE)',
  browserWeight: '96.8 MB (INT4 + FP16 emb)',
  tokens: '65.2B tokens · SFT + SimPO + RLVR',
  budget: '~$300 rented RTX 5090',
  tuning: 'SFT v8 + SimPO v7 + Dr. GRPO RLVR v6',
  corner: 'Gold Coast, QLD · Nothing Up',
};

/** Ned's finished Charter v12 (`stage7-rlvr-v6`) scores keyed by leaderboard `boardKey`. */
export const NED_FINAL_SCORES: Record<string, { value: number; name: string; group: string; n: number }> =
  Object.fromEntries(
    TESTS.map((t) => [t.boardKey, { value: t.final, name: t.name, group: t.group, n: t.n }]),
  );

/** Convenience formatter for Ned's finished score by checkpoint key. */
function nedPctStr(key: string): string {
  const v = FINAL.benchmarks[key];
  if (v == null) return '—';
  return `${(v * 100).toFixed(1)}%`;
}

function nedPctNum(key: string): number {
  const v = FINAL.benchmarks[key];
  return v == null ? 0 : Math.round(v * 1000) / 10;
}

const fmtDelta = (nedVal: number, oppVal: number): { verdict: 'win' | 'tie' | 'loss'; delta: string } => {
  const diff = (nedVal - oppVal) * 100;
  if (Math.abs(diff) < 0.05) return { verdict: 'tie', delta: 'DRAW' };
  if (diff > 0) return { verdict: 'win', delta: `NED +${diff.toFixed(1)}` };
  return { verdict: 'loss', delta: `OPP +${Math.abs(diff).toFixed(1)}` };
};

function staticPunch(
  ckptKey: string,
  label: string,
  category: string,
  oppVal: number,
  opts?: { scale?: number },
): BoutPunch {
  const nedVal = FINAL.benchmarks[ckptKey] ?? 0;
  const scale = opts?.scale ?? 1;
  const { verdict, delta } = fmtDelta(nedVal, oppVal);
  return {
    benchmark: label,
    category,
    ned: `${(nedVal * 100).toFixed(1)}%`,
    nedPct: Math.min(100, nedVal * 100 * scale),
    opp: `${(oppVal * 100).toFixed(1)}%`,
    oppPct: Math.min(100, oppVal * 100 * scale),
    verdict,
    delta,
  };
}

const liquidFallbackResult: BoutResult =
  TALLY.ahead > TALLY.behind ? 'WIN' : TALLY.ahead < TALLY.behind ? 'LOSS' : 'DRAW';

export const HARBOUR_BOUTS: HarbourBout[] = [
  {
    slug: 'liquid-ai',
    boutNumber: 1,
    cardTier: 'MAIN EVENT',
    title: 'Ned Kelly 100M vs. Liquid AI LFM2.5-350M',
    subtitle: 'Finished Charter v12 (65.2B + RLVR) vs. a 3.4× larger MIT CSAIL instruct model on 28 trillion tokens.',
    opponentName: 'Liquid AI LFM2.5-350M',
    opponentModelId: 'LFM2.5-350M-Instruct',
    opponentLab: 'Liquid AI (MIT CSAIL · Cambridge, MA)',
    opponentParams: '354M (3.4× heavier)',
    opponentBudget: '~$290M+ raised · $2.4B valuation (AMD Ventures)',
    opponentTokens: '28,000B tokens (429× more data)',
    opponentTuning: 'Finished Instruct + RL + Safety',
    matchPatterns: ['lfm2.5-350m', 'lfm2-5-350m'],
    fallbackResult: liquidFallbackResult,
    fallbackScorecard: `${TALLY.ahead}W – ${TALLY.level}T – ${TALLY.behind}L (${TALLY.compared} tests)`,
    summary: `Finished Charter v12 splits the 41-test card with ${TALLY.ahead}W–${TALLY.level}T–${TALLY.behind}L — winning When2Call, coding, GSM8K, LiveMCPBench, and safety while trailing IFEval, MATH-500, and prose.`,
    heroImage: '/bouts/bout-liquid.webp',
    heroAlt: 'Harbour quay prize ring: compact iron-armoured Ned Kelly facing a towering liquid-silver MIT automaton under one brass oil lantern.',
    secondaryImages: [
      {
        src: '/bouts/bout-liquid-uppercut.webp',
        caption: `Tool Calling & Restraint: Finished Charter v12 leads When2Call (${nedPctStr('when2call')} vs 29.9%), BFCL (${nedPctStr('bfcl')} vs 16.7%), BFCL v4 (${nedPctStr('bfcl_v4')} vs 5.6%), and LiveMCPBench (${nedPctStr('livemcpbench')} vs 20.0%).`,
      },
      {
        src: '/bouts/bout-liquid-ledger.webp',
        caption: `Code, Maths & Safety: RLVR v6 pushed MBPP+ to ${nedPctStr('mbpp_plus')} (vs 0.0%), GSM8K to ${nedPctStr('gsm8k')} (vs 2.5%), and AA Safety Index to ${nedPctStr('aa_safety_index')} (vs 22.9%).`,
      },
    ],
    lede: `Liquid AI spun out of MIT CSAIL and trained LFM2.5-350M-Instruct on 28 trillion tokens — 429× Ned Kelly’s 65.2B diet and 3.4× the parameters. On our unified Charter v12 test bench across all ${TALLY.compared} shared benchmarks, finished Ned Kelly posts ${TALLY.ahead} wins, ${TALLY.level} ties, and ${TALLY.behind} losses.`,
    roundsNarrative: [
      {
        heading: 'Round 1 · Tool Calling & Restraint',
        body: `Finished Ned Kelly takes all four tool-calling tests head-to-head: When2Call (${nedPctStr('when2call')} vs 29.9%), BFCL single-turn (${nedPctStr('bfcl')} vs 16.7%), BFCL v4 (${nedPctStr('bfcl_v4')} vs 5.6%), and LiveMCPBench (${nedPctStr('livemcpbench')} vs 20.0%).`,
      },
      {
        heading: 'Round 2 · Code, School Maths & Safety',
        body: `Dr. GRPO RLVR v6 swung coding, maths, and safety decisively toward Ned: MBPP+ (${nedPctStr('mbpp_plus')} vs 0.0%), HumanEval (${nedPctStr('humaneval')} vs 7.5%), HumanEval+ (${nedPctStr('humaneval_plus')} vs 2.5%), MultiPL-E JS (${nedPctStr('multipl_e_js')} vs 0.0%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), FORTRESS (${nedPctStr('aa_fortress')} vs 15.6%), and AA Safety Index (${nedPctStr('aa_safety_index')} vs 22.9%).`,
      },
      {
        heading: 'Round 3 · Where Liquid Pulls Away',
        body: `LFM2.5-350M dominates strict instruction formatting (IFEval 68.2% vs ${nedPctStr('ifeval')}, IFBench 38.3% vs ${nedPctStr('ifbench')}), competition maths (MATH-500 22.0% vs ${nedPctStr('math500')}), JSONSchemaBench (60.0% vs ${nedPctStr('jsonschemabench')}), and everyday prose/knowledge (HellaSwag, PIQA, BoolQ, SciQ, BBH).`,
      },
    ],
    honestCorner: `This is the honest scorecard of finished Charter v12 — no "pre-SFT" asterisk left. Ned Kelly wins where RLVR targeted verifiable tools, Python/JS synthesis, GSM8K, and safety refusals, while Liquid AI clearly wins instruction following (IFEval/IFBench), MATH-500, and broad world knowledge with 3.4× more parameters and 429× more tokens.`,
    punches: [
      staticPunch('when2call', 'When2Call', 'Tool Restraint', 0.2989),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'Strict Schema', 0.6),
      staticPunch('mbpp_plus', 'MBPP+', 'Python Code', 0.0),
      staticPunch('humaneval', 'HumanEval', 'Python Code', 0.075),
      staticPunch('gsm8k', 'GSM8K', 'School Maths', 0.025),
      staticPunch('aa_safety_index', 'AA Safety Index', 'Safety', 0.2293),
      staticPunch('aa_fortress', 'FORTRESS', 'Refusal', 0.1563),
      staticPunch('ifeval', 'IFEval', 'Instructions', 0.6821),
    ],
  },
  {
    slug: 'meta-mobilellm',
    boutNumber: 2,
    cardTier: 'CO-MAIN EVENT',
    title: 'Ned Kelly 100M vs. Meta MobileLLM-R1 (360M & 140M)',
    subtitle: 'Finished Charter v12 (103.1M) measured live against both Meta MobileLLM-R1 reasoning models.',
    opponentName: 'Meta MobileLLM-R1 (360M & 140M)',
    opponentModelId: 'MobileLLM-R1-360M / 140M',
    opponentLab: 'Meta Reality Labs / FAIR (Menlo Park, CA)',
    opponentParams: '360M (3.5×) & 140M (1.4×)',
    opponentBudget: 'Meta multi-billion-dollar AI org & H100 clusters',
    opponentTokens: 'Trillions of tokens + dedicated reasoning RL',
    opponentTuning: 'Finished Reasoning Models',
    matchPatterns: ['mobilellm-r1-360m', 'mobilellm-360m'],
    secondaryMatchPatterns: ['mobilellm-r1-140m', 'mobilellm-140m'],
    fallbackResult: 'PENDING',
    fallbackScorecard: 'Live scorecard from board',
    summary: 'Live head-to-head against both MobileLLM-R1 weights on shared benchmarks — testing tools, JSON schemas, coding, maths, and reasoning.',
    heroImage: '/bouts/bout-meta.webp',
    heroAlt: 'Wet timber harbour prize ring: compact iron-armoured Ned Kelly standing low against twin towering blue-steel and smoked-glass clockwork golems.',
    lede: `Meta’s MobileLLM-R1 family was built specifically for compact on-device reasoning. We score finished Charter v12 (${NED_CORNER.tokens}) directly against both the 360M (3.5× larger) and 140M (1.4× larger) variants on every shared benchmark in the live leaderboard.`,
    roundsNarrative: [
      {
        heading: 'Round 1 · Live Head-to-Head Scorecard',
        body: 'The Tale of the Tape and CompuBox bars above populate straight from the live `/api/fleet/leaderboard` readings so every W–T–L tally matches the exact finished Charter v12 checkpoint (`stage7-rlvr-v6`).',
      },
      {
        heading: 'Round 2 · What Charter v12 Brings to the Ring',
        body: `Post-training added strict JSONSchemaBench (${nedPctStr('jsonschemabench')}), When2Call restraint (${nedPctStr('when2call')}), executable Python/JS (MBPP+ ${nedPctStr('mbpp_plus')}, HumanEval ${nedPctStr('humaneval')}), GSM8K (${nedPctStr('gsm8k')}), and safety alignment (AA Safety Index ${nedPctStr('aa_safety_index')}, FORTRESS ${nedPctStr('aa_fortress')}).`,
      },
    ],
    honestCorner: `MobileLLM-R1 remains strong on dedicated maths reasoning and general prose traces. Compare both models directly using the live CompuBox bars above — and click any test in the Leaderboard tab to inspect exact question counts (` + 'n' + `).`,
    punches: [],
  },
  {
    slug: 'google-gemma',
    boutNumber: 3,
    cardTier: 'CO-MAIN EVENT',
    title: 'Ned Kelly 100M vs. Google Gemma-3-270M',
    subtitle: '2.6× larger, ~6 trillion tokens on TPU pods, versus finished Charter v12 on the same live harness.',
    opponentName: 'Google Gemma-3-270M',
    opponentModelId: 'gemma-3-270m (tool-calling / instruct)',
    opponentLab: 'Google DeepMind (Mountain View / London)',
    opponentParams: '270M (2.6× heavier)',
    opponentBudget: 'Google TPU pods & DeepMind engineering',
    opponentTokens: '~6,000B tokens (~92× more data)',
    opponentTuning: 'Purpose-built Instruct & Tool-Calling Fine-Tune',
    matchPatterns: ['gemma-3-270m-tool-calling', 'gemma-3-270m'],
    fallbackResult: 'PENDING',
    fallbackScorecard: 'Live scorecard from board',
    summary: `Finished Ned Kelly leads When2Call (${nedPctStr('when2call')} vs 43.4%), BFCL v4 (${nedPctStr('bfcl_v4')} vs 5.6%), and WinoGrande while trailing Gemma’s safety index and prose.`,
    heroImage: '/bouts/bout-google.webp',
    heroAlt: 'Harbour prize ring: compact iron-armoured Ned Kelly squaring up against a towering cathedral brass and stained-glass automaton stepping off an immense galleon.',
    lede: `Google DeepMind trained Gemma-3-270M on roughly 6 trillion tokens — nearly 92× Ned Kelly’s 65.2B diet. On our unified Charter v12 benchmark harness, finished Ned Kelly goes toe-to-toe across tool calling, coding, reasoning, long context, and safety.`,
    roundsNarrative: [
      {
        heading: 'Round 1 · Tool Restraint & Long Context',
        body: `Ned Kelly edges Gemma-3-270M on When2Call (${nedPctStr('when2call')} vs 43.4%), BFCL v4 (${nedPctStr('bfcl_v4')} vs 5.6%), and CRUXEval-O (${nedPctStr('cruxeval_o')} vs 5.0%), while holding RULER at ${nedPctStr('ruler')} (vs 100.0%).`,
      },
      {
        heading: 'Round 2 · Safety & World Knowledge',
        body: `Gemma-3-270M-Instruct holds a clear edge on AA Safety Index (55.6% vs ${nedPctStr('aa_safety_index')}), LAMBADA (40.8% vs ${nedPctStr('lambada')}), and broad instruction following trained on 92× more tokens.`,
      },
    ],
    honestCorner: `Even after SFT + SimPO + RLVR, Gemma-3-270M-Instruct keeps a 2.6× parameter and 92× token advantage that shows up in safety index scores (55.6% vs ${nedPctStr('aa_safety_index')}), LAMBADA, and everyday knowledge. Live shared-test counts populate directly from the leaderboard above.`,
    punches: [
      staticPunch('when2call', 'When2Call', 'Tool Restraint', 0.434),
      staticPunch('bfcl_v4', 'BFCL v4', 'Tool Calling', 0.056, { scale: 2 }),
      staticPunch('cruxeval_o', 'CRUXEval-O', 'Code Execution', 0.05, { scale: 2 }),
      staticPunch('winogrande', 'WinoGrande', 'Reasoning', 0.548),
      staticPunch('lambada', 'LAMBADA', 'Language', 0.408),
      staticPunch('ruler', 'RULER', 'Long Context', 1.0),
      staticPunch('aa_safety_index', 'AA Safety Index', 'Safety', 0.556),
    ],
  },
  {
    slug: 'alibaba-mnn',
    boutNumber: 4,
    cardTier: 'FEATURED BOUT',
    title: 'Ned Kelly 100M vs. Alibaba MNN-Pocket-0.3B-Instruct',
    subtitle: 'Alibaba’s 300M edge-AI specialist scored head-to-head against finished Charter v12.',
    opponentName: 'Alibaba MNN-Pocket-0.3B',
    opponentModelId: 'MNN-Pocket-0.3B-Instruct',
    opponentLab: 'Alibaba Mobile Neural Network (Hangzhou)',
    opponentParams: '300M (2.9× heavier)',
    opponentBudget: 'Alibaba Group edge-AI division',
    opponentTokens: 'Full multi-stage corporate pre-train + SFT',
    opponentTuning: 'Finished Instruct',
    matchPatterns: ['mnn-pocket-0.3b', 'mnn-pocket'],
    fallbackResult: 'PENDING',
    fallbackScorecard: 'Live scorecard from board',
    summary: `Live board showdown against Alibaba’s 300M mobile specialist — Ned brings JSONSchemaBench (${nedPctStr('jsonschemabench')}) and When2Call (${nedPctStr('when2call')}), while Alibaba leads IFEval (69.1%).`,
    heroImage: '/bouts/bout-alibaba.webp',
    heroAlt: 'Rain-slicked wooden harbour prize ring: iron-armoured Ned Kelly facing a towering lacquered-iron dragon-armoured merchant fleet captain.',
    lede: `Alibaba built MNN-Pocket-0.3B-Instruct specifically for on-device mobile inference at nearly 3× Ned Kelly’s parameter count. With live leaderboard data loaded, the CompuBox above computes the exact W–T–L tally across every shared test against finished Charter v12.`,
    roundsNarrative: [
      {
        heading: 'Round 1 · Where Ned Kelly Competes',
        body: `Finished Charter v12 brings post-trained tool restraint (When2Call ${nedPctStr('when2call')}), strict schema output (JSONSchemaBench ${nedPctStr('jsonschemabench')}), executable Python/JS (MBPP+ ${nedPctStr('mbpp_plus')}, HumanEval ${nedPctStr('humaneval')}), and safety refusal (FORTRESS ${nedPctStr('aa_fortress')}).`,
      },
      {
        heading: 'Round 2 · Instruction Formatting Gap',
        body: `MNN-Pocket-0.3B-Instruct dominates IFEval (69.1% vs ${nedPctStr('ifeval')}), showing a decisive edge in constraint-following prose.`,
      },
    ],
    honestCorner: `Alibaba’s MNN-Pocket-0.3B-Instruct clearly wins strict prose instruction formatting (IFEval 69.1% vs ${nedPctStr('ifeval')}). Exact shared-benchmark wins and losses are calculated live from the leaderboard when online.`,
    punches: [
      staticPunch('ifeval', 'IFEval', 'Instructions', 0.691),
    ],
  },
  {
    slug: 'tii-falcon',
    boutNumber: 5,
    cardTier: 'FEATURED BOUT',
    title: 'Ned Kelly 100M vs. Abu Dhabi TII Falcon-H1-Tiny-90M',
    subtitle: 'Same weight class (103.1M vs 90M): Gold Coast non-profit against TII’s sovereign-backed hybrid.',
    opponentName: 'TII Falcon-H1-Tiny-90M',
    opponentModelId: 'Falcon-H1-Tiny-90M',
    opponentLab: 'Technology Innovation Institute (Abu Dhabi, UAE)',
    opponentParams: '90M (Same Weight Class)',
    opponentBudget: 'UAE sovereign wealth-backed national AI institute',
    opponentTokens: 'Full sovereign-scale pre-training + specialist tracks',
    opponentTuning: 'Finished Instruct, Reasoning & Tool-Calling',
    matchPatterns: ['falcon-h1-tiny-90m'],
    fallbackResult: 'PENDING',
    fallbackScorecard: 'Live scorecard from board',
    summary: `Same-weight-class clash vs. TII’s 90M hybrid — Ned edges WinoGrande (${nedPctStr('winogrande')} vs 51.6%) while trailing LAMBADA, RULER, SciQ, and OR-Bench.`,
    heroImage: '/bouts/bout-tii.webp',
    heroAlt: 'Stone harbour quay prize ring: dented black-iron Ned Kelly facing a gilded-bronze winged desert-falcon knight stepping off a royal treasure galley.',
    lede: `Same weight class, opposite financial universes. Abu Dhabi’s state-funded Technology Innovation Institute built three finished hybrid 90M specialists — Instruct, Reasoning, and Tool-Calling. Here is the honest finished Charter v12 matchup against TII’s best 90M readings.`,
    roundsNarrative: [
      {
        heading: 'Round 1 · Reasoning & Code Tracing',
        body: `Finished Ned Kelly leads Falcon-H1-Tiny-90M on WinoGrande (${nedPctStr('winogrande')} vs 51.6%) and narrowly edges CRUXEval-O (${nedPctStr('cruxeval_o')} vs 7.5%).`,
      },
      {
        heading: 'Round 2 · Language & Over-Refusal Trade-offs',
        body: `After RLVR, Ned traded some raw language fluency: Falcon leads on LAMBADA (33.2% vs ${nedPctStr('lambada')}), SciQ (77.2% vs ${nedPctStr('sciq')}), RULER (97.5% vs ${nedPctStr('ruler')}), and benign non-refusal OR-Bench (95.0% vs ${nedPctStr('aa_or_bench')}).`,
      },
    ],
    honestCorner: `Falcon-H1-Tiny-90M is genuinely sharp for 90M parameters — beating finished Charter v12 on LAMBADA, SciQ, and especially OR-Bench (95.0% vs ${nedPctStr('aa_or_bench')}), where Ned’s post-RLVR safety posture still over-refuses harmless prompts. Live variant-by-variant scores populate straight from the leaderboard above.`,
    punches: [
      staticPunch('winogrande', 'WinoGrande', 'Reasoning', 0.516),
      staticPunch('cruxeval_o', 'CRUXEval-O', 'Code Execution', 0.075, { scale: 2 }),
      staticPunch('ruler', 'RULER', 'Long Context', 0.975),
      staticPunch('sciq', 'SciQ', 'Science', 0.772),
      staticPunch('lambada', 'LAMBADA', 'Language', 0.332),
      staticPunch('aa_or_bench', 'OR-Bench', 'Non-Refusal', 0.95),
    ],
  },
  {
    slug: 'huggingface-smollm2',
    boutNumber: 6,
    cardTier: 'FEATURED BOUT',
    title: 'Ned Kelly 100M vs. Hugging Face SmolLM2-135M-Instruct',
    subtitle: 'Open-source benchmark standard (2T tokens, 135M) vs. finished Charter v12 (65.2B, 103.1M).',
    opponentName: 'Hugging Face SmolLM2-135M',
    opponentModelId: 'SmolLM2-135M-Instruct',
    opponentLab: 'HuggingFaceTB (Open-Source Community)',
    opponentParams: '135M (1.3× heavier)',
    opponentBudget: 'Hugging Face research cluster',
    opponentTokens: '2,000B tokens (31× more data)',
    opponentTuning: 'Finished Instruct (SFT + DPO)',
    matchPatterns: ['smollm2-135m'],
    fallbackResult: 'PENDING',
    fallbackScorecard: 'Live scorecard from board',
    summary: `Finished Ned Kelly out-scores SmolLM2-135M on BoolQ (+18.6), HumanEval (+15.0), WinoGrande (+3.8), CRUXEval-O (+3.0), and BFCL v4 — trailing LAMBADA and SciQ.`,
    heroImage: '/bouts/bout-huggingface.webp',
    heroAlt: 'Moonlit southern quay prize ring: iron-armoured Ned Kelly touching taped gloves in mutual respect with a weathered fellow shipwright boxer.',
    lede: `SmolLM2-135M-Instruct is the open-source standard everyone measures sub-200M models against, trained on 2 trillion tokens — 31× Ned Kelly’s 65.2B diet. Post-training flipped the code and reading matchups firmly in Ned’s favour while SmolLM2 kept its edge on raw prose.`,
    roundsNarrative: [
      {
        heading: 'Round 1 · Code, Reading & Tools',
        body: `Finished Charter v12 takes BoolQ (${nedPctStr('boolq')} vs 40.4%), HumanEval (${nedPctStr('humaneval')} vs 0.0%), WinoGrande (${nedPctStr('winogrande')} vs 51.2%), CRUXEval-O (${nedPctStr('cruxeval_o')} vs 5.0%), and BFCL v4 (${nedPctStr('bfcl_v4')} vs 5.6%).`,
      },
      {
        heading: 'Round 2 · Raw Prose & Textbook Recall',
        body: `SmolLM2-135M’s 2-trillion-token FineWeb-Edu diet holds clear leads on LAMBADA (38.8% vs ${nedPctStr('lambada')}) and SciQ (80.4% vs ${nedPctStr('sciq')}), and edges RULER (97.5% vs ${nedPctStr('ruler')}).`,
      },
    ],
    honestCorner: `On code synthesis, BoolQ, and tool calling, finished Charter v12 punches well above SmolLM2-135M with 31× fewer tokens. On prose completion (LAMBADA) and science trivia (SciQ), SmolLM2’s massive FineWeb-Edu diet still wins.`,
    punches: [
      staticPunch('boolq', 'BoolQ', 'Reading Comp', 0.404),
      staticPunch('humaneval', 'HumanEval', 'Python Code', 0.0, { scale: 2 }),
      staticPunch('winogrande', 'WinoGrande', 'Reasoning', 0.512),
      staticPunch('cruxeval_o', 'CRUXEval-O', 'Code Execution', 0.05, { scale: 2 }),
      staticPunch('bfcl_v4', 'BFCL v4', 'Tool Calling', 0.056, { scale: 2 }),
      staticPunch('ruler', 'RULER', 'Long Context', 0.975),
      staticPunch('sciq', 'SciQ', 'Science', 0.804),
      staticPunch('lambada', 'LAMBADA', 'Language', 0.388),
    ],
  },
  {
    slug: 'ibm-granite',
    boutNumber: 7,
    cardTier: 'TITLE ELIMINATOR',
    title: 'Ned Kelly 100M vs. IBM Granite-4.0-350M-Instruct',
    subtitle: 'The sub-400M division champion — finished Charter v12 still trails clearly across tools, code, and maths.',
    opponentName: 'IBM Granite-4.0-350M',
    opponentModelId: 'Granite-4.0-350M-Instruct',
    opponentLab: 'IBM Research (Yorktown Heights, NY)',
    opponentParams: '350M (3.4× heavier)',
    opponentBudget: 'IBM enterprise research & multi-trillion-token pipeline',
    opponentTokens: 'Full enterprise pre-training + coding + tool SFT',
    opponentTuning: 'Finished Enterprise Instruct',
    matchPatterns: ['granite-4.0-350m', 'granite-4-0-350m'],
    fallbackResult: 'LOSS',
    fallbackScorecard: 'IBM holds the belt',
    summary: `Finished Charter v12 closed part of the coding and GSM8K gap with RLVR, but IBM’s 350M champion still dominates BFCL (73.7% vs ${nedPctStr('bfcl')}), HumanEval (35.0%), and GSM8K (32.5%).`,
    heroImage: '/bouts/bout-ibm.webp',
    heroAlt: 'Misty age-of-sail harbour at night: iron-armoured Ned Kelly wrapping fresh canvas tape beside a glowing dockside forge as a colossal granite-and-slate ironclad battleship looms out of the fog.',
    lede: `No cherry-picking. IBM’s Granite-4.0-350M-Instruct remains the clear heavyweight champion of the sub-400M division — even after Ned Kelly’s full 65.2B training run, SFT v8, SimPO v7, and Dr. GRPO RLVR v6. Putting the fighter that beats us right on the card keeps the scoreboard honest.`,
    roundsNarrative: [
      {
        heading: 'Round 1 · Where RLVR Closed the Distance',
        body: `RLVR v6 lifted Ned Kelly to ${nedPctStr('mbpp_plus')} on MBPP+ (vs 32.5%), ${nedPctStr('humaneval')} on HumanEval (vs 35.0%), ${nedPctStr('gsm8k')} on GSM8K (vs 32.5%), and ${nedPctStr('multipl_e_js')} on MultiPL-E JS (vs 27.5%) — real progress over the base model, though still well behind IBM.`,
      },
      {
        heading: 'Round 2 · The Remaining Champion Gap',
        body: `IBM Granite-4.0-350M holds commanding leads on BFCL single-turn (73.7% vs ${nedPctStr('bfcl')}), code generation, and grade-school maths, and edges WinoGrande (59.2% vs ${nedPctStr('winogrande')}) and RULER (100.0% vs ${nedPctStr('ruler')}).`,
      },
    ],
    honestCorner: `This is a clear, honest loss on the finished Charter v12 model. Granite-4.0-350M has 3.4× the parameters and enterprise multi-trillion-token scale — setting the exact target for Nothing Up’s future 0.5B, 3B, and 7B+ open sovereign models.`,
    punches: [
      staticPunch('bfcl', 'BFCL Single-Turn', 'Tool Calling', 0.737),
      staticPunch('humaneval', 'HumanEval', 'Python Code', 0.35),
      staticPunch('mbpp_plus', 'MBPP+', 'Python Code', 0.325),
      staticPunch('multipl_e_js', 'MultiPL-E JS', 'JavaScript', 0.275),
      staticPunch('gsm8k', 'GSM8K', 'School Maths', 0.325),
      staticPunch('winogrande', 'WinoGrande', 'Reasoning', 0.592),
      staticPunch('ruler', 'RULER', 'Long Context', 1.0),
    ],
  },
];

/** Convenience accessor for Ned Kelly's formatted final score on a checkpoint key. */
export const NED_FINAL_PCT = nedPctStr;
export const NED_FINAL_NUM = nedPctNum;
