// Ned Kelly — Official Sub-400M Flagship Fight Card & Career Record.
// Audited Queensberry (MCP) scores come from OP70_QUEENSBERRY_FALLBACK (matching live Postgres `fleet.scores`).
// Non-MCP undercard readings come from ned-kelly-testing.ts.
import { FINAL } from './ned-kelly-spec';
import { TESTS } from './ned-kelly-testing';

export interface BoutPunch {
  /** Leaderboard benchmark key (e.g. 'when2call', 'bfcl', 'bfcl-v4', 'livemcpbench', 'jsonschemabench'). */
  benchKey?: string;
  benchmark: string;
  category: string;
  ned: string;
  nedPct: number;
  nedN?: number | null;
  opp: string;
  oppPct: number;
  oppN?: number | null;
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
  /** Preferred single variant tags (ordered) so multi-variant models never become a composite opponent. */
  preferredVariants: string[];
  /** Verified fallback Queensberry (MCP) result when the live leaderboard API is unavailable. */
  fallbackResult: BoutResult;
  /** Verified fallback Queensberry (MCP) scorecard summary when the live leaderboard API is unavailable. */
  fallbackScorecard: string;
  /** Short, honest 1-line Queensberry Rules (MCP) fight ledger summary for Ned Kelly. */
  summary: string;
  heroImage: string;
  heroAlt: string;
  secondaryImages?: { src: string; caption: string }[];
  lede: string;
  roundsNarrative: { heading: string; body: string }[];
  honestCorner: string;
  /** Bare single-pass RTX 5090 spot-GPU pretraining floor summary (matching /press/verify). */
  spotFloorSummary?: string;
  /** Primary external source URLs (Hugging Face model cards & arXiv tech reports). */
  sourceUrls?: { label: string; href: string }[];
  /** Verified fallback Queensberry (MCP) punch bars (zero invented numbers or placeholder strings). */
  punches: BoutPunch[];
}

export const NED_CORNER = {
  name: 'Ned Kelly',
  checkpoint: 'Ned Kelly · Official Sub-400M Flagship',
  params: '103.1M',
  division: 'Sub-400M / Mobile',
  reach: '8,192 ctx',
  stance: '4:1 Hybrid (20 DeltaNet + 5 NoPE)',
  browserWeight: '64.8 MB offline download (Q4)',
  tokens: '65.1B tokens · SFT + KL-DPO + Dr. GRPO RLVR',
  budget: '~$132 direct RTX 5090 (~$230 all-in R&D)',
  tuning: 'SFT + KL-DPO + Dr. GRPO RLVR + WiSE-FT',
  corner: 'Gold Coast, QLD · Nothing Up',
};

/** Ned Kelly undercard scores keyed by leaderboard `boardKey`. */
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

/** Audited matched-n Queensberry MCP scores for Ned Kelly. */
export const OP70_QUEENSBERRY_FALLBACK: Record<string, number> = {
  when2call: 0.4825,
  bfcl: 0.26,
  bfcl_v4: 0.1111,
  livemcpbench: 0.3684,
  jsonschemabench: 0.6667,
};

const BOARD_KEY_BY_CKPT: Record<string, string> = {
  when2call: 'when2call',
  bfcl: 'bfcl',
  bfcl_v4: 'bfcl-v4',
  livemcpbench: 'livemcpbench',
  jsonschemabench: 'jsonschemabench',
};

const NED_QB_N: Record<string, number> = {
  when2call: 3652,
  bfcl: 300,
  bfcl_v4: 240,
  livemcpbench: 95,
  jsonschemabench: 60,
};

function staticPunch(
  ckptKey: string,
  label: string,
  category: string,
  oppVal: number,
  opts?: { scale?: number; oppN?: number | null },
): BoutPunch {
  const nedVal = OP70_QUEENSBERRY_FALLBACK[ckptKey] ?? FINAL.benchmarks[ckptKey] ?? 0;
  const scale = opts?.scale ?? 1;
  const { verdict, delta } = fmtDelta(nedVal, oppVal);
  return {
    benchKey: BOARD_KEY_BY_CKPT[ckptKey] ?? ckptKey.replace(/_/g, '-'),
    benchmark: label,
    category,
    ned: `${(nedVal * 100).toFixed(1)}%`,
    nedPct: Math.min(100, Math.max(2, nedVal * 100 * scale)),
    nedN: NED_QB_N[ckptKey] ?? null,
    opp: `${(oppVal * 100).toFixed(1)}%`,
    oppPct: Math.min(100, Math.max(2, oppVal * 100 * scale)),
    oppN: opts?.oppN ?? null,
    verdict,
    delta,
  };
}

export const HARBOUR_BOUTS: HarbourBout[] = [
  {
    slug: 'liquid-ai',
    boutNumber: 1,
    cardTier: 'MAIN EVENT',
    title: 'Ned Kelly vs. Liquid AI LFM2.5-350M',
    subtitle: 'Queensberry Rules (MCP Tool Calling): Ned Kelly vs. MIT CSAIL’s 354M instruct hybrid on matched-n parity.',
    opponentName: 'Liquid AI LFM2.5-350M',
    opponentModelId: 'LFM2.5-350M-Instruct',
    opponentLab: 'Liquid AI (MIT CSAIL · Cambridge, MA)',
    opponentParams: '354M (3.4× heavier)',
    opponentBudget: '~$290M+ raised · $2.4B valuation (AMD Ventures)',
    opponentTokens: '28,000B tokens (430× more data)',
    opponentTuning: 'Finished Instruct + RL + Safety',
    matchPatterns: ['lfm2.5-350m', 'lfm2-5-350m'],
    preferredVariants: ['instruct', 'tool-calling', 'base'],
    fallbackResult: 'WIN',
    fallbackScorecard: '3W – 0T – 2L',
    summary: `Queensberry decision (3W–0T–2L): Ned takes When2Call (48.3% vs 29.9%), LiveMCPBench (36.8% vs 20.0%), and JSONSchemaBench (66.7% vs 55.0%), while Liquid’s 354M model claims BFCL (65.7%) & BFCL v4 (25.6%).`,
    heroImage: '/bouts/bout-liquid.webp',
    heroAlt: '2036 coastal proving ring: compact iron-helmeted Ned Kelly facing a towering liquid-silver MIT automaton beneath warm overhead workshop lights.',
    secondaryImages: [
      {
        src: '/bouts/bout-liquid-uppercut.webp',
        caption: `Queensberry Parity (3W–0T–2L): Ned Kelly wins When2Call (48.3% vs 29.9%), LiveMCPBench (36.8% vs 20.0%), and JSONSchemaBench (66.7% vs 55.0%), while LFM2.5-350M takes BFCL (65.7% vs 26.0%) and BFCL v4 (25.6% vs 11.1%).`,
      },
      {
        src: '/bouts/bout-liquid-ledger.webp',
        caption: `Non-Title Undercard (16W–4T–17L): MBPP+ (${nedPctStr('mbpp_plus')} vs 0.0%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 20.0%), and AA Safety Index (${nedPctStr('aa_safety_index')} vs 22.9%).`,
      },
    ],
    lede: `Liquid AI spun out of MIT CSAIL and trained LFM2.5-350M-Instruct on 28 trillion tokens — 430× Ned Kelly’s 65.1B diet and 3.4× the parameters. On matched-n Queensberry Rules with Liquid’s native OpenAI tool wrappers enabled, Ned Kelly takes an audited 3W–0T–2L decision: sweeping When2Call (+18.4), LiveMCPBench (+16.8), and JSONSchemaBench (+11.7) while honestly conceding single-turn BFCL (26.0% vs 65.7%) and multi-turn BFCL v4 (11.1% vs 25.6%).`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 3W – 0T – 2L Over Cambridge',
        body: `Scored on matched sample sizes with Liquid’s native OpenAI tool wrappers fully enabled: Ned takes When2Call (48.3% vs 29.9%, full ~3,650), LiveMCPBench (36.8% vs 20.0%, n=95), and JSONSchemaBench (66.7% vs 55.0%, n=60), while LFM2.5-350M’s 3.4× heavier model takes BFCL (65.7% vs 26.0%, n=300) and BFCL v4 (25.6% vs 11.1%, n=240).`,
      },
      {
        heading: 'Non-Title Undercard · 16W – 4T – 17L',
        body: `Outside the five MCP rounds, Ned leads executable code (MBPP+ ${nedPctStr('mbpp_plus')} vs 0.0%, HumanEval ${nedPctStr('humaneval')} vs 7.5%, MultiPL-E JS ${nedPctStr('multipl_e_js')} vs 0.0%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 20.0%), RULER 8K (80.0% vs 63.3%), and AA Safety Index (${nedPctStr('aa_safety_index')} vs 22.9%). Liquid’s 28T diet wins 17 of 37 undercard checks, led by IFEval (68.2%) and MATH-500 (22.0%).`,
      },
    ],
    honestCorner: `Yes, Liquid AI’s 354M model (28T tokens; US$55.6k–$72.3k bare 5090 spot floor) scores higher on BFCL (65.7% vs 26.0%), BFCL v4 (25.6% vs 11.1%), and IFEval (68.2%). Yet judging a 65 MB edge model on pub trivia or prose exams misses its job: knowing when to stay silent, routing live tools cleanly, and emitting strict valid JSON. On those Queensberry Rules, ~AU$200 Ned Kelly takes it 3W–0T–2L (#1 LiveMCPBench 36.8%, #1 JSONSchemaBench 66.7%, When2Call 48.3%).`,
    spotFloorSummary: 'US$55.6k–$72.3k bare 5090 spot floor (28.0T tokens, ~111k GPU-hrs)',
    sourceUrls: [
      { label: 'HF Model Card', href: 'https://huggingface.co/LiquidAI/LFM2.5-350M' },
      { label: 'Open Calculator', href: '/press/verify' },
    ],
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3,652 / 3,647 (full)', 0.2989, { oppN: 3647 }),
      staticPunch('bfcl', 'BFCL', 'n=300 each', 0.6567, { oppN: 300 }),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=240 each', 0.2556, { oppN: 240 }),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95 each', 0.2, { oppN: 95 }),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=60 each', 0.55, { oppN: 60 }),
    ],
  },
  {
    slug: 'meta-mobilellm',
    boutNumber: 2,
    cardTier: 'CO-MAIN EVENT',
    title: 'Ned Kelly vs. Meta MobileLLM-R1 (360M & 140M)',
    subtitle: 'Ned Kelly (103.1M) measured head-to-head on matched-n parity against both Meta MobileLLM-R1 reasoning weights.',
    opponentName: 'Meta MobileLLM-R1 (360M & 140M)',
    opponentModelId: 'MobileLLM-R1-360M / 140M',
    opponentLab: 'Meta Reality Labs / FAIR (Menlo Park, CA)',
    opponentParams: '360M (3.5×) & 140M (1.4×)',
    opponentBudget: 'Meta multi-billion-dollar AI org & H100 clusters',
    opponentTokens: 'Trillions of tokens + dedicated reasoning RL',
    opponentTuning: 'Finished Reasoning Models',
    matchPatterns: ['mobilellm-r1-360m', 'mobilellm-360m'],
    secondaryMatchPatterns: ['mobilellm-r1-140m', 'mobilellm-140m'],
    preferredVariants: ['reasoning', 'instruct', 'base'],
    fallbackResult: 'WIN',
    fallbackScorecard: '5W – 0T – 0L',
    summary: `Queensberry shutout (5W–0T–0L vs both 360M & 140M): Ned sweeps When2Call (48.3% vs 28.4%), BFCL (26.0% vs 16.7%), BFCL v4 (11.1% vs 5.6%), LiveMCPBench (36.8% vs 24.2%), and JSONSchemaBench (66.7% vs 18.3%).`,
    heroImage: '/bouts/bout-meta.webp',
    heroAlt: '2036 rain-slicked testing arena: compact iron-helmeted Ned Kelly standing low against twin towering blue-steel and smoked-glass compute automatons.',
    lede: `Meta’s MobileLLM-R1 family was built specifically for compact on-device reasoning at 360M and 140M parameters. Under matched-n Queensberry MCP rules — even after handing both models native OpenAI tool wrappers — Ned Kelly pitches a clean 5W–0T–0L shutout against both Menlo Park weights, capped by 36.8% vs 24.2% on LiveMCPBench and 66.7% vs 18.3% on JSONSchemaBench.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Shutout · 5W – 0T – 0L vs. Both 360M and 140M',
        body: `Against MobileLLM-R1-360M, Ned Kelly sweeps When2Call (48.3% vs 28.4%), BFCL (26.0% vs 16.7%, n=300 — raw transcripts confirm Meta’s reasoning model monologues inside <think> rather than emitting structured calls), BFCL v4 (11.1% vs 5.6%, n=240), LiveMCPBench (36.8% vs 24.2%, n=95), and JSONSchemaBench (66.7% vs 18.3%, n=60). Against the 140M twin, Ned likewise pitches a 5W–0T–0L shutout.`,
      },
      {
        heading: 'Non-Title Undercard · 22W – 2T – 13L vs. 360M',
        body: `Across the 37 non-MCP checks, Ned sweeps the 360M on executable code (MBPP+ ${nedPctStr('mbpp_plus')}, HumanEval ${nedPctStr('humaneval')}, MultiPL-E JS ${nedPctStr('multipl_e_js')} vs 0.0% across the board), GSM8K (${nedPctStr('gsm8k')} vs 5.0%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 16.0%), and AA Safety Index (${nedPctStr('aa_safety_index')} vs 1.5%). MobileLLM-R1-360M counters on MATH-500 (14.0% vs ${nedPctStr('math500')}), BBH (29.6% vs ${nedPctStr('bbh')}), and RULER 4K (90.0% vs ${nedPctStr('ruler_4k')}), while Ned matches 80.0% on RULER 8K.`,
      },
    ],
    honestCorner: `MobileLLM-R1-360M (4.2T tokens; US$8.5k–$11.0k bare 5090 spot floor excl. Llama teacher) scores higher on MATH-500 (14.0%), BBH (29.6%), and RULER 4K (90.0%). Yet a 65 MB browser tool isn’t a competition-maths oracle — its job is reliable tool routing, restraint, and valid JSON. On Queensberry Rules, ~AU$200 Ned Kelly sweeps both Meta weights 5–0–0 and ties 80.0% RULER 8K.`,
    spotFloorSummary: 'US$8.5k–$11.0k bare 5090 spot floor (4.2T tokens, ~17k GPU-hrs, excl. teacher)',
    sourceUrls: [
      { label: 'HF Model Card', href: 'https://huggingface.co/facebook/MobileLLM-R1-360M' },
      { label: 'arXiv:2509.24945', href: 'https://arxiv.org/abs/2509.24945' },
      { label: 'Open Calculator', href: '/press/verify' },
    ],
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3,652 / 3,650 (full)', 0.284, { oppN: 3650 }),
      staticPunch('bfcl', 'BFCL', 'n=300 each', 0.1667, { oppN: 300 }),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=240 each', 0.0556, { oppN: 240 }),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95 each', 0.2421, { oppN: 95 }),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=60 each', 0.1833, { oppN: 60 }),
    ],
  },
  {
    slug: 'google-gemma',
    boutNumber: 3,
    cardTier: 'CO-MAIN EVENT',
    title: 'Ned Kelly vs. Google Gemma-3-270M',
    subtitle: 'Flagship Fight Report: matched-n Queensberry parity vs. FunctionGemma (@tool-calling), @instruct, and @base.',
    opponentName: 'Google Gemma-3-270M',
    opponentModelId: 'gemma-3-270m (FunctionGemma / instruct / base)',
    opponentLab: 'Google DeepMind (Mountain View / London)',
    opponentParams: '270M (2.6× heavier)',
    opponentBudget: 'Google TPU pods & DeepMind engineering',
    opponentTokens: '~6,000B tokens (~92× more data)',
    opponentTuning: 'FunctionGemma Tool-Calling, Instruct & Base',
    matchPatterns: ['gemma-3-270m-tool-calling', 'gemma-3-270m'],
    preferredVariants: ['tool-calling', 'tool', 'instruct', 'base'],
    fallbackResult: 'WIN',
    fallbackScorecard: '3W – 0T – 2L',
    summary: `Queensberry decision vs. FunctionGemma-270M (3W–0T–2L): Ned takes When2Call (48.3% vs 43.4%), LiveMCPBench (36.8% vs 25.3%), and crushes JSONSchemaBench (66.7% vs 13.3%), while Google claims BFCL (49.0%) & BFCL v4 (16.9%).`,
    heroImage: '/bouts/bout-google.webp',
    heroAlt: '2036 steel-and-timber testing arena: compact iron-helmeted Ned Kelly squaring up against a towering brass and glass automaton entering the proving ring.',
    lede: `Google DeepMind trained Gemma-3-270M on roughly 6 trillion tokens — nearly 92× Ned Kelly’s 65.1B diet — and released FunctionGemma (@tool-calling) with a dedicated <start_function_call> grammar. With Google’s native parser and stop tokens fully intact, Ned Kelly takes an audited 3W–0T–2L decision: winning When2Call (+4.8), LiveMCPBench (+11.6), and blasting JSONSchemaBench by +53.3 points (66.7% vs 13.3%).`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 3W – 0T – 2L Over FunctionGemma (5–0 vs. Instruct)',
        body: `With FunctionGemma’s native <start_function_call> parser and [1, 50, 106] stop tokens live, Google wins BFCL (49.0% vs 26.0%, n=300) and BFCL v4 (16.9% vs 11.1%, n=240). Yet Ned Kelly takes all three other rounds: When2Call (48.3% vs 43.4%, full ~3,650), LiveMCPBench (36.8% vs 25.3%, n=95), and a towering +53.3-point Round 5 knockout on JSONSchemaBench (66.7% vs 13.3%, n=60). Against @instruct and @base, Ned sweeps 5–0.`,
      },
      {
        heading: 'Non-Title Undercard · 16W – 5T – 16L',
        body: `Across the 37 non-MCP checks, Ned leads executable code (MBPP+ ${nedPctStr('mbpp_plus')} vs 1.0%, HumanEval ${nedPctStr('humaneval')} vs 3.0%, MultiPL-E JS ${nedPctStr('multipl_e_js')} vs 0.0%), GSM8K (${nedPctStr('gsm8k')} vs 7.0%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 17.0%), and RULER 8K (80.0% vs 70.0%), while Google leads AA Safety Index (55.6% vs ${nedPctStr('aa_safety_index')}, including Iris 61.5% and a narrow FORTRESS edge at 52.9% vs ${nedPctStr('aa_fortress')}) and LAMBADA (37.2%).`,
      },
    ],
    honestCorner: `FunctionGemma-270M (6.0T base diet; US$9.1k–$11.8k bare 5090 spot floor) scores higher on single-turn BFCL (49.0% vs 26.0%), BFCL v4 (16.9% vs 11.1%), and AA Safety Index (55.6% vs ${nedPctStr('aa_safety_index')}). What matters on a 65 MB edge tool is knowing when to stay quiet, routing live MCP schemas, and emitting strict valid JSON — where ~AU$200 Ned Kelly wins 3W–0T–2L (and sweeps @instruct 5–0).`,
    spotFloorSummary: 'US$9.1k–$11.8k bare 5090 spot floor (6.0T tokens, ~18k GPU-hrs)',
    sourceUrls: [
      { label: 'HF Base Repo', href: 'https://huggingface.co/google/gemma-3-270m' },
      { label: 'HF FunctionGemma', href: 'https://huggingface.co/google/functiongemma-270m-it' },
      { label: 'arXiv:2503.19786', href: 'https://arxiv.org/abs/2503.19786' },
      { label: 'Open Calculator', href: '/press/verify' },
    ],
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3,652 / 3,646 (full)', 0.4342, { oppN: 3646 }),
      staticPunch('bfcl', 'BFCL', 'n=300 each', 0.49, { oppN: 300 }),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=240 each', 0.1694, { oppN: 240 }),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95 each', 0.2526, { oppN: 95 }),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=60 each', 0.1333, { oppN: 60 }),
    ],
  },
  {
    slug: 'alibaba-mnn',
    boutNumber: 4,
    cardTier: 'FEATURED BOUT',
    title: 'Ned Kelly vs. Alibaba MNN-Pocket-0.3B-Instruct',
    subtitle: 'Alibaba’s 300M edge-AI specialist scored head-to-head on matched-n parity against Ned Kelly.',
    opponentName: 'Alibaba MNN-Pocket-0.3B',
    opponentModelId: 'MNN-Pocket-0.3B-Instruct',
    opponentLab: 'Alibaba Mobile Neural Network (Hangzhou)',
    opponentParams: '300M (2.9× heavier)',
    opponentBudget: 'Alibaba Group edge-AI division',
    opponentTokens: 'Full multi-stage corporate pre-train + SFT',
    opponentTuning: 'Finished Instruct',
    matchPatterns: ['mnn-pocket-0.3b', 'mnn-pocket'],
    preferredVariants: ['instruct', 'tool-calling', 'base'],
    fallbackResult: 'WIN',
    fallbackScorecard: '5W – 0T – 0L',
    summary: `Queensberry shutout (5W–0T–0L): Ned sweeps every matched-n MCP check — led by JSONSchemaBench (66.7% vs 23.3%) and LiveMCPBench (36.8% vs 17.9%) — while Alibaba owns IFEval & MATH-500 on the undercard.`,
    heroImage: '/bouts/bout-alibaba.webp',
    heroAlt: '2036 rain-slicked testing arena: iron-helmeted Ned Kelly facing a towering lacquered-iron dragon-armoured rival automaton.',
    lede: `Alibaba’s Mobile Neural Network division built MNN-Pocket-0.3B-Instruct for hundreds of millions of edge devices at nearly 3× Ned Kelly’s weight. Under matched-n Queensberry MCP rules, Ned Kelly pitches a clean 5W–0T–0L shutout — highlighted by +18.9 points on LiveMCPBench and +43.3 points on JSONSchemaBench — even as Alibaba dominates prose constraints (IFEval 69.1%) and competition maths (MATH-500 38.0%).`,
    roundsNarrative: [
      {
        heading: 'Queensberry Shutout · 5W – 0T – 0L Across Every MCP Check',
        body: `Ned Kelly sweeps When2Call (48.3% vs 41.2%, full ~3,650), BFCL single-turn (26.0% vs 16.3%, n=300), BFCL v4 (11.1% vs 6.7%, n=240), LiveMCPBench (36.8% vs 17.9%, n=95), and lands a +43.3-point Round 5 exclamation mark on JSONSchemaBench (66.7% vs 23.3%, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · 19W – 3T – 15L',
        body: `Across the 37 non-MCP checks, MNN-Pocket-0.3B dominates IFEval (69.1% vs ${nedPctStr('ifeval')}) and MATH-500 (38.0% vs ${nedPctStr('math500')}), edges Ned on HumanEval (15.0% vs ${nedPctStr('humaneval')}), then collapses past 4K context (RULER 8K 0.0% vs Ned’s audited 80.0%).`,
      },
    ],
    honestCorner: `Alibaba’s MNN-Pocket-0.3B-Instruct (4.1T tokens; US$6.9k–$9.0k bare 5090 spot floor) leads on IFEval prose rules (69.1%) and MATH-500 (38.0%), and collapses past 4K context (0.0% RULER 8K). A 65 MB edge model isn’t hired for competition algebra — its job is live tool routing, strict JSON, and 8K context stability, where ~AU$200 Ned Kelly sweeps 5–0–0 (80.0% vs 0.0% RULER 8K).`,
    spotFloorSummary: 'US$6.9k–$9.0k bare 5090 spot floor (4.1T tokens, ~14k GPU-hrs)',
    sourceUrls: [
      { label: 'HF Model Card', href: 'https://huggingface.co/taobao-mnn/MNN-Pocket-0.3B-Instruct' },
      { label: 'arXiv:2611.12311', href: 'https://arxiv.org/abs/2611.12311' },
      { label: 'Open Calculator', href: '/press/verify' },
    ],
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3,652 / 3,646 (full)', 0.412, { oppN: 3646 }),
      staticPunch('bfcl', 'BFCL', 'n=300 each', 0.1633, { oppN: 300 }),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=240 each', 0.0667, { oppN: 240 }),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95 each', 0.1789, { oppN: 95 }),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=60 each', 0.2333, { oppN: 60 }),
    ],
  },
  {
    slug: 'tii-falcon',
    boutNumber: 5,
    cardTier: 'FEATURED BOUT',
    title: 'Ned Kelly vs. Abu Dhabi TII Falcon-H1-Tiny-90M',
    subtitle: 'Same weight class (103.1M vs 90M): Ned Kelly against TII’s sovereign-backed hybrid on audited Queensberry parity.',
    opponentName: 'TII Falcon-H1-Tiny-90M',
    opponentModelId: 'Falcon-H1-Tiny-90M',
    opponentLab: 'Technology Innovation Institute (Abu Dhabi, UAE)',
    opponentParams: '90M (Same Weight Class)',
    opponentBudget: 'UAE sovereign wealth-backed national AI institute',
    opponentTokens: 'Full sovereign-scale pre-training + specialist tracks',
    opponentTuning: 'Finished Instruct, Reasoning & Tool-Calling',
    matchPatterns: ['falcon-h1-tiny-90m'],
    preferredVariants: ['tool-calling', 'tool', 'instruct', 'reasoning', 'base'],
    fallbackResult: 'WIN',
    fallbackScorecard: '3W – 0T – 2L',
    summary: `Same-weight-class decision vs. Falcon-H1-Tiny-90M (3W–0T–2L): Ned takes When2Call (48.3% vs 45.4%), LiveMCPBench (36.8% vs 27.4%), and JSONSchemaBench (66.7% vs 33.3%); Falcon’s tool specialist wins BFCL (33.0%) and BFCL v4 (14.4%).`,
    heroImage: '/bouts/bout-tii.webp',
    heroAlt: '2036 concrete-and-timber testing arena: dented black-iron Ned Kelly facing a gilded-bronze winged desert-falcon automaton inside the proving ring.',
    lede: `Same weight class, opposite financial universes — and the purest technical fight on the card. Abu Dhabi’s state-funded Technology Innovation Institute built four separate 90M hybrid specialists (Base, Instruct, Reasoning, Tool-Calling). On the audited Queensberry ledger, Ned Kelly takes a razor-sharp 3W–0T–2L decision — holding When2Call (48.3% vs 45.4%), out-routing LiveMCPBench (36.8% vs 27.4%), and doubling JSONSchemaBench (66.7% vs 33.3%) while conceding BFCL (26.0% vs 33.0%) and BFCL v4 (11.1% vs 14.4%).`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 3W – 0T – 2L Over Falcon-Tool',
        body: `On the audited Queensberry ledger, Ned wins When2Call (48.3% vs 45.4%, n=3,652 each), LiveMCPBench (36.8% vs 27.4%, n=95), and crushes JSONSchemaBench (66.7% vs 33.3%, n=60), while Falcon-H1-Tiny-90M@tool-calling takes single-turn BFCL (33.0% vs 26.0%, n=300) and BFCL v4 (14.4% vs 11.1%, n=240).`,
      },
      {
        heading: 'Non-Title Undercard · 21W – 3T – 13L',
        body: `Across the 37 non-MCP checks, Ned leads MBPP+ (${nedPctStr('mbpp_plus')} vs 5.0%), HumanEval (${nedPctStr('humaneval')} vs 0.0%), GSM8K (${nedPctStr('gsm8k')} vs 5.0%), and FORTRESS (${nedPctStr('aa_fortress')} vs 17.8%), while Falcon’s Mamba2 hybrid leads RULER 4K/8K (90.0%/86.7% vs Ned’s ${nedPctStr('ruler_4k')}/${nedPctStr('ruler_8k')}), BBH (37.8%), and MMLU-Pro (25.0% vs ${nedPctStr('mmlu_pro')}).`,
      },
    ],
    honestCorner: `Falcon-H1-Tiny-90M@tool-calling (~0.32T–0.90T tokens; US$0.2k–$0.6k bare 5090 spot floor) earns genuine respect in the same weight class — leading BFCL (33.0% vs 26.0%), BFCL v4 (14.4% vs 11.1%), and RULER 4K/8K (90.0%/86.7%). Yet an edge tool’s job starts with restraint, real MCP routing, and strict valid JSON — where ~AU$200 Ned Kelly takes the decision 3W–0T–2L.`,
    spotFloorSummary: 'US$0.2k–$0.6k bare 5090 spot floor (~0.32T–0.90T tokens, range disclosed)',
    sourceUrls: [
      { label: 'HF Tool Variant', href: 'https://huggingface.co/tiiuae/Falcon-H1-Tiny-Tool-90M' },
      { label: 'Open Calculator', href: '/press/verify' },
    ],
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3,652 each', 0.4543, { oppN: 3652 }),
      staticPunch('bfcl', 'BFCL', 'n=300 each', 0.33, { oppN: 300 }),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=240 each', 0.1444, { oppN: 240 }),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95 each', 0.2737, { oppN: 95 }),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=60 each', 0.3333, { oppN: 60 }),
    ],
  },
  {
    slug: 'huggingface-smollm2',
    boutNumber: 6,
    cardTier: 'FEATURED BOUT',
    title: 'Ned Kelly vs. Hugging Face SmolLM2-135M-Instruct',
    subtitle: 'Open-source benchmark standard (2T tokens, 135M) vs. Ned Kelly (65.1B, 103.1M) on matched-n parity.',
    opponentName: 'Hugging Face SmolLM2-135M',
    opponentModelId: 'SmolLM2-135M-Instruct',
    opponentLab: 'HuggingFaceTB (Open-Source Community)',
    opponentParams: '135M (1.3× heavier)',
    opponentBudget: 'Hugging Face research cluster',
    opponentTokens: '2,000B tokens (31× more data)',
    opponentTuning: 'Finished Instruct (SFT + DPO)',
    matchPatterns: ['smollm2-135m'],
    preferredVariants: ['instruct', 'base'],
    fallbackResult: 'WIN',
    fallbackScorecard: '5W – 0T – 0L',
    summary: `Queensberry shutout (5W–0T–0L) against the open-source mentor: Ned sweeps When2Call (48.3% vs 42.4%), BFCL (26.0% vs 16.3%), BFCL v4 (11.1% vs 8.1%), LiveMCPBench (36.8% vs 20.0%), and JSONSchemaBench (66.7% vs 26.7%).`,
    heroImage: '/bouts/bout-huggingface.webp',
    heroAlt: '2036 twilight testing arena: iron-helmeted Ned Kelly touching taped gloves in mutual respect with a weathered fellow open-source workshop boxer.',
    lede: `SmolLM2-135M-Instruct is the open-source standard everyone measures sub-200M models against — built by Loubna Ben Allal’s HuggingFaceTB team, whose own open corpora supply nearly 19% of Ned Kelly’s pretraining diet. On matched-n Queensberry MCP rules, Ned Kelly completes a spotless 5W–0T–0L shutout — led by +16.8 points on LiveMCPBench and +40.0 points on JSONSchemaBench.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Shutout · 5W – 0T – 0L Over the Open Standard',
        body: `With matched-n parity and a silent-tool-drop guard ensuring SmolLM2 sees tool schemas cleanly, Ned Kelly sweeps all five rounds: When2Call (48.3% vs 42.4%, full 3,652 each), BFCL (26.0% vs 16.3%, n=300), BFCL v4 (11.1% vs 8.1%, n=240), LiveMCPBench (36.8% vs 20.0%, n=95), and JSONSchemaBench (66.7% vs 26.7%, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · 19W – 3T – 15L',
        body: `Across the 37 non-MCP checks, Ned leads executable code (HumanEval ${nedPctStr('humaneval')} vs 0.0%, MBPP+ ${nedPctStr('mbpp_plus')} vs 12.5%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 19.0%), RULER 8K (80.0% vs 53.3%), and AA Safety Index (${nedPctStr('aa_safety_index')} vs 13.9%), while SmolLM2’s 2T-token FineWeb-Edu diet leads LAMBADA (38.8%), SciQ (80.4%), MMLU (29.6%), and PIQA (67.2%).`,
      },
    ],
    honestCorner: `SmolLM2-135M (2.0T tokens; US$1.5k–$2.0k bare 5090 spot floor) is the open-source mentor whose datasets helped forge Ned Kelly — and it scores higher on pub-trivia proxies (SciQ 80.4%, MMLU 29.6%, LAMBADA 38.8%). None of those make a 135M model a reliable oracle; the real job at this size is tool restraint, live MCP routing, and strict JSON, where ~AU$200 Ned Kelly sweeps 5–0–0.`,
    spotFloorSummary: 'US$1.5k–$2.0k bare 5090 spot floor (2.0T tokens, ~3k GPU-hrs)',
    sourceUrls: [
      { label: 'HF Model Card', href: 'https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct' },
      { label: 'arXiv:2502.02737', href: 'https://arxiv.org/abs/2502.02737' },
      { label: 'Open Calculator', href: '/press/verify' },
    ],
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3,652 each', 0.4239, { oppN: 3652 }),
      staticPunch('bfcl', 'BFCL', 'n=300 each', 0.1633, { oppN: 300 }),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=240 each', 0.0806, { oppN: 240 }),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95 each', 0.2, { oppN: 95 }),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=60 each', 0.2667, { oppN: 60 }),
    ],
  },
  {
    slug: 'ibm-granite',
    boutNumber: 7,
    cardTier: 'TITLE ELIMINATOR',
    title: 'Ned Kelly vs. IBM Granite-4.0-350M-Instruct',
    subtitle: 'Title eliminator upset: Ned Kelly (103.1M) edges IBM Granite-4.0-350M 3W–0T–2L and claims #1 JSONSchemaBench.',
    opponentName: 'IBM Granite-4.0-350M',
    opponentModelId: 'Granite-4.0-350M-Instruct',
    opponentLab: 'IBM Research (Yorktown Heights, NY)',
    opponentParams: '350M (3.4× heavier)',
    opponentBudget: 'IBM enterprise research & multi-trillion-token pipeline',
    opponentTokens: 'Full enterprise pre-training + coding + tool SFT',
    opponentTuning: 'Finished Enterprise Instruct',
    matchPatterns: ['granite-4.0-350m', 'granite-4-0-350m'],
    preferredVariants: ['instruct', 'base'],
    fallbackResult: 'WIN',
    fallbackScorecard: '3W – 0T – 2L',
    summary: `Queensberry upset (3W–0T–2L): Ned takes When2Call (48.3% vs 29.6%), LiveMCPBench (36.8% vs 26.3%), and steals #1 JSONSchemaBench (66.7% vs 65.0%), while IBM still dominates BFCL (77.3%) & BFCL v4 (30.6%).`,
    heroImage: '/bouts/bout-ibm.webp',
    heroAlt: '2036 misty coastal testing yard at night: iron-helmeted Ned Kelly wrapping fresh canvas tape beside a warm workshop forge as a colossal granite-and-slate industrial monolith looms out of the fog.',
    lede: `No cherry-picking. IBM’s Granite-4.0-350M-Instruct crushes the field on BFCL single-turn (77.3%) and multi-turn BFCL v4 (30.6%). Yet under five-round Queensberry MCP rules, Ned Kelly pulls off a historic 3W–0T–2L upset — winning When2Call (+18.6), LiveMCPBench (+10.5), and edging IBM’s crown jewel JSONSchemaBench (66.7% vs 65.0%) to claim #1 on the entire leaderboard.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Upset · 3W – 0T – 2L Over the 350M Champion',
        body: `Ned Kelly takes Round 1 on When2Call (48.3% vs 29.6%, full ~3,650), concedes IBM’s massive enterprise BFCL single-turn (26.0% vs 77.3%, n=300) and BFCL v4 (11.1% vs 30.6%, n=240) rounds, then storms back in Rounds 4 & 5: winning LiveMCPBench (36.8% vs 26.3%, n=95) and edging Granite-4.0-350M on JSONSchemaBench (66.7% vs 65.0%, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · 6W – 1T – 30L',
        body: `Across the 37 non-MCP checks, IBM dominates 30–6–1 across code, GSM8K (32.5%), RULER 4K/8K (90.0%/93.3% vs Ned’s ${nedPctStr('ruler_4k')}/${nedPctStr('ruler_8k')}), OR-Bench (36.7% vs ${nedPctStr('aa_or_bench')}), and IFEval (45.5%), while Ned takes MMLU-Pro (${nedPctStr('mmlu_pro')} vs 19.0%), FORTRESS (${nedPctStr('aa_fortress')} vs 51.2%), ARC-Easy/Challenge, and BLiMP (${nedPctStr('blimp')} vs 59.3%).`,
      },
    ],
    honestCorner: `IBM Granite-4.0-350M-Instruct (Dense GQA Transformer, 15.0T tokens; US$29.5k–$38.3k bare 5090 spot floor) crushes Ned on BFCL (77.3% vs 26.0%), BFCL v4 (30.6% vs 11.1%), and the 37-test undercard (30–6–1). Yet judging a 65 MB browser model on enterprise trivia misses the point: when the job is restraint, live MCP routing, and strict valid JSON at <1/3rd the weight and ~AU$200, Ned Kelly beats IBM 3W–0T–2L (#1 JSONSchemaBench 66.7% vs 65.0%).`,
    spotFloorSummary: 'US$29.5k–$38.3k bare 5090 spot floor (15.0T tokens, ~59k GPU-hrs)',
    sourceUrls: [
      { label: 'HF Model Card', href: 'https://huggingface.co/ibm-granite/granite-4.0-350m' },
      { label: 'Open Calculator', href: '/press/verify' },
    ],
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3,652 / 3,650 (full)', 0.296, { oppN: 3650 }),
      staticPunch('bfcl', 'BFCL', 'n=300 each', 0.7733, { oppN: 300 }),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=240 each', 0.3056, { oppN: 240 }),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95 each', 0.2632, { oppN: 95 }),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=60 each', 0.65, { oppN: 60 }),
    ],
  },
  {
    slug: 'multiverse-littlelamb',
    boutNumber: 8,
    cardTier: 'FEATURED BOUT',
    title: 'Ned Kelly vs. Multiverse Computing LittleLamb',
    subtitle: 'Quantum-inspired tensor-network compression (300M Qwen3) vs. native 4:1 hybrid (103.1M) on matched-n parity.',
    opponentName: 'Multiverse LittleLamb',
    opponentModelId: 'LittleLamb (300M · CompactifAI)',
    opponentLab: 'Multiverse Computing (San Sebastián, Spain)',
    opponentParams: '300M (2.9× heavier)',
    opponentBudget: 'Quantum-inspired CompactifAI tensor compression',
    opponentTokens: 'Compressed from Qwen3 multi-trillion corpus',
    opponentTuning: 'Finished Instruct (Qwen3 CompactifAI)',
    matchPatterns: ['littlelamb'],
    preferredVariants: ['instruct', 'tool-calling', 'base'],
    fallbackResult: 'WIN',
    fallbackScorecard: '3W – 0T – 2L',
    summary: `Queensberry decision (3W–0T–2L): Ned takes When2Call (48.3% vs 46.2%), steals #1 LiveMCPBench (36.8% vs 28.4%), and crushes JSONSchemaBench (66.7% vs 30.0%); LittleLamb counters on BFCL (33.7%) & BFCL v4 (22.8%).`,
    heroImage: '/bouts/bout-multiverse.webp',
    heroAlt: '2036 coastal proving ring: compact iron-helmeted Ned Kelly squaring up against a towering porcelain-and-brass tensor-lattice ram automaton from San Sebastián.',
    lede: `San Sebastián’s Multiverse Computing compressed a Qwen3 flagship down to 300 million parameters using quantum-inspired tensor networks. With Qwen3’s enable_thinking=False flag enabled, Ned Kelly earns an audited 3W–0T–2L Queensberry decision — conceding BFCL (26.0% vs 33.7%) and BFCL v4 (11.1% vs 22.8%), yet taking When2Call (+2.0), capturing #1 LiveMCPBench (36.8% vs 28.4%), and unleashing a +36.7-point Round 5 JSONSchemaBench blowout (66.7% vs 30.0%).`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 3W – 0T – 2L Over the Basque Lattice',
        body: `With Qwen3’s enable_thinking=False fix live, Ned Kelly edges When2Call (48.3% vs 46.2%, n=3,652 each), drops BFCL (26.0% vs 33.7%, n=300) and BFCL v4 (11.1% vs 22.8%, n=240), then captures both Rounds 4 & 5: dethroning LittleLamb on LiveMCPBench (36.8% vs 28.4%, n=95) and routing JSONSchemaBench (66.7% vs 30.0%, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · 14W – 2T – 21L',
        body: `Across the 37 non-MCP checks, LittleLamb’s Qwen3 ancestry dominates MATH-500 (48.0%), GSM8K (32.0%), BBH (41.8%), RULER 4K/8K (93.3% vs Ned’s ${nedPctStr('ruler_4k')}/${nedPctStr('ruler_8k')}), and BoolQ (72.8%), while Ned sweeps executable code (MBPP+ ${nedPctStr('mbpp_plus')} vs 5.0%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 17.0%), BLiMP (${nedPctStr('blimp')} vs 63.8%), and safety (FORTRESS ${nedPctStr('aa_fortress')} vs 0.0%).`,
      },
    ],
    honestCorner: `LittleLamb (compressed from 600M Qwen3-0.6B, 36.0T tokens; US$60.6k–$78.8k deployed / US$121.2k–$157.5k upstream bare 5090 spot floor) leads MATH-500 (48.0%), BFCL (33.7%), BFCL v4 (22.8%), and RULER 4K/8K (93.3%). Even after 36T tokens, no 300M model is a reliable general-knowledge oracle — and on the real edge job of restraint, live MCP routing, and strict JSON, ~AU$200 Ned Kelly wins 3W–0T–2L.`,
    spotFloorSummary: 'US$60.6k–$78.8k (300M) / US$121.2k–$157.5k (600M Qwen3 base) bare 5090 spot floor',
    sourceUrls: [
      { label: 'HF LittleLamb', href: 'https://huggingface.co/MultiverseComputingCAI/LittleLamb' },
      { label: 'HF Qwen3-0.6B', href: 'https://huggingface.co/Qwen/Qwen3-0.6B' },
      { label: 'arXiv:2505.09388', href: 'https://arxiv.org/abs/2505.09388' },
      { label: 'Open Calculator', href: '/press/verify' },
    ],
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3,652 each', 0.4622, { oppN: 3652 }),
      staticPunch('bfcl', 'BFCL', 'n=300 each', 0.3367, { oppN: 300 }),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=240 each', 0.2278, { oppN: 240 }),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95 each', 0.2842, { oppN: 95 }),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=60 each', 0.3, { oppN: 60 }),
    ],
  },
  {
    slug: 'allenai-olmicro',
    boutNumber: 9,
    cardTier: 'FEATURED BOUT',
    title: 'Ned Kelly vs. AllenAI Olmicro-275M (Base)',
    subtitle: 'Same Gated DeltaNet hybrid family: Seattle’s 275.5M open-science base model vs. Ned Kelly.',
    opponentName: 'AllenAI Olmicro-275M',
    opponentModelId: 'olmicro-275M (Base · no instruct release)',
    opponentLab: 'Allen Institute for AI (Seattle, WA)',
    opponentParams: '275.5M (2.7× heavier)',
    opponentBudget: 'Ai2 open-science research cluster (Dolma / Olmix)',
    opponentTokens: 'Trillion-scale open pre-training (Base only)',
    opponentTuning: 'Base Pre-Trained Only (no SFT / RL)',
    matchPatterns: ['olmicro-275m'],
    preferredVariants: ['base', 'instruct'],
    fallbackResult: 'WIN',
    fallbackScorecard: '5W – 0T – 0L',
    summary: `Queensberry shutout (5W–0T–0L vs. base model): Ned sweeps all 5 including LiveMCPBench (36.8% vs 21.1%) and JSONSchemaBench (66.7% vs 0.0%); Olmicro’s base weights still lead the card on SciQ (92.4%) & BLiMP (81.2%).`,
    heroImage: '/bouts/bout-olmicro.webp',
    heroAlt: '2036 coastal proving ring: compact iron-helmeted Ned Kelly touching gloves with an emerald-and-brass Pacific Northwest scientific-instrument automaton.',
    lede: `In Bout #9, Ned Kelly meets a blood cousin from the open-science world: Seattle’s Allen Institute for AI (Ai2) built Olmicro-275M on the exact same Gated DeltaNet + Attention hybrid architecture. Crucial fair-play disclosure up front: Ai2 has only published Olmicro-275M as a raw base checkpoint (no instruct or tool-calling tune). Ned Kelly closes out the 9–0 campaign with a 5W–0T–0L sweep — including 36.8% vs 21.1% on LiveMCPBench.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Shutout · 5W – 0T – 0L vs. Raw Hybrid Base',
        body: `Because Olmicro-275M is a base pre-trained model without chat/tool alignment, Ned Kelly sweeps all five rounds cleanly: When2Call (48.3% vs 33.1%, full ~3,650), BFCL (26.0% vs 16.7%), BFCL v4 (11.1% vs 5.6%), LiveMCPBench (36.8% vs 21.1%, n=95), and JSONSchemaBench (66.7% vs 0.0%, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · 16W – 3T – 18L',
        body: `Across the 37 non-MCP checks, Olmicro-275M’s 2.7× larger Dolma/Olmix base sets card records in SciQ (92.4%) and BLiMP grammar (81.2%), while post-trained Ned leads MBPP+ (${nedPctStr('mbpp_plus')} vs 7.5%), HumanEval (${nedPctStr('humaneval')} vs 2.5%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), RULER 4K/8K (0.0% for Olmicro; Ned audited 80.0% at 8K), and safety (${nedPctStr('aa_safety_index')} vs 16.5%).`,
      },
    ],
    honestCorner: `Fairness first: allenai/olmicro-275M-base is a raw base checkpoint with no official instruct or tool release yet — and exact pretraining token count is unpublished (marked N/A in /press/verify). It sets card records on SciQ (92.4%) and BLiMP (81.2%) trivia/grammar, proving how little pub trivia alone solves agent tool-use: ~AU$200 post-trained Ned Kelly sweeps Queensberry 5–0–0 and hits 80.0% vs 0.0% RULER 8K.`,
    spotFloorSummary: 'N/A — exact pretraining token count unpublished (custom input at /press/verify)',
    sourceUrls: [
      { label: 'HF Base Repo', href: 'https://huggingface.co/allenai/olmicro-275m-base' },
      { label: 'Open Calculator', href: '/press/verify' },
    ],
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3,652 / 3,650 (full)', 0.3307, { oppN: 3650 }),
      staticPunch('bfcl', 'BFCL', 'Ned n=300', 0.1667, { oppN: null }),
      staticPunch('bfcl_v4', 'BFCL v4', 'Ned n=240 · Opp n=90', 0.0556, { oppN: 90 }),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95 each', 0.2105, { oppN: 95 }),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=60 each', 0.0, { oppN: 60 }),
    ],
  },
];

/** Convenience accessor for Ned Kelly's formatted final score on a checkpoint key. */
export const NED_FINAL_PCT = nedPctStr;
export const NED_FINAL_NUM = nedPctNum;
