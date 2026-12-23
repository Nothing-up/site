// Ned Kelly 100M — Operation 7–0 Flagship (`c20:op70-soup`, WiSE-FT 0.32×S6 + 0.68×S8-800) Fight Card & Career Record.
// Certified Queensberry (MCP) scores come from OP70_QUEENSBERRY_FALLBACK (matching live Postgres `fleet.scores`).
// Non-MCP undercard readings continue to come from Charter v12 (`stage7-rlvr-v6`) via ned-kelly-testing.ts until the
// Operation 7–0 full 42-benchmark audit completes.
import { FINAL } from './ned-kelly-spec';
import { TALLY, TESTS } from './ned-kelly-testing';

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
  /** Short, honest 1-line Queensberry Rules (MCP) fight ledger summary for the finished Charter v12 model. */
  summary: string;
  heroImage: string;
  heroAlt: string;
  secondaryImages?: { src: string; caption: string }[];
  lede: string;
  roundsNarrative: { heading: string; body: string }[];
  honestCorner: string;
  /** Verified fallback Queensberry (MCP) punch bars (zero invented numbers or placeholder strings). */
  punches: BoutPunch[];
}

export const NED_CORNER = {
  name: 'Ned Kelly 100M',
  checkpoint: 'Operation 7–0 Flagship (WiSE-FT soup · 0.32 S6 + 0.68 S8-800)',
  params: '103.1M',
  division: 'Sub-400M / Mobile',
  reach: '8,192 ctx',
  stance: '4:1 Hybrid (20 DeltaNet + 5 NoPE)',
  browserWeight: '64.8 MB WebGPU Q4 (f16-scale mixed-group)',
  tokens: '65.2B tokens · SFT v10 + KL-DPO v9 + RLVR v8 + WiSE-FT',
  budget: '~$302 rented RTX 5090',
  tuning: 'SFT Bridge v10 + KL-DPO v9 + Dr. GRPO RLVR v8 + WiSE-FT',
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

/** Certified Operation 7–0 (`soup_s6_32_s8s800_68` / `c20:op70-soup`) matched-n Queensberry scores. */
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
    title: 'Ned Kelly 100M vs. Liquid AI LFM2.5-350M',
    subtitle: 'Queensberry Rules (MCP Tool Calling): Operation 7–0 flagship vs. MIT CSAIL’s 354M instruct model on matched-n parity.',
    opponentName: 'Liquid AI LFM2.5-350M',
    opponentModelId: 'LFM2.5-350M-Instruct',
    opponentLab: 'Liquid AI (MIT CSAIL · Cambridge, MA)',
    opponentParams: '354M (3.4× heavier)',
    opponentBudget: '~$290M+ raised · $2.4B valuation (AMD Ventures)',
    opponentTokens: '28,000B tokens (429× more data)',
    opponentTuning: 'Finished Instruct + RL + Safety',
    matchPatterns: ['lfm2.5-350m', 'lfm2-5-350m'],
    preferredVariants: ['instruct', 'tool-calling', 'base'],
    fallbackResult: 'WIN',
    fallbackScorecard: '3W – 0T – 2L',
    summary: `Operation 7–0 Queensberry decision (3W–0T–2L): Ned takes When2Call (48.25% vs 29.9%), LiveMCPBench (36.8% vs 20.0%), and JSONSchemaBench (66.7% vs 55.0%), while Liquid’s 354M tools claim BFCL (65.7%) & BFCL v4 (25.6%).`,
    heroImage: '/bouts/bout-liquid.webp',
    heroAlt: 'Harbour quay prize ring: compact iron-armoured Ned Kelly facing a towering liquid-silver MIT automaton under one brass oil lantern.',
    secondaryImages: [
      {
        src: '/bouts/bout-liquid-uppercut.webp',
        caption: `Operation 7–0 Queensberry Parity (3W–0T–2L): Ned wins When2Call (48.25% vs 29.9%), LiveMCPBench (36.8% vs 20.0%), and JSONSchemaBench (66.7% vs 55.0%), while LFM2.5-350M takes BFCL (65.7% vs 26.0%) and BFCL v4 (25.6% vs 11.1%).`,
      },
      {
        src: '/bouts/bout-liquid-ledger.webp',
        caption: `Undercard Baseline (Charter v12 42-bench audit · 15W–2T–20L; Op 7–0 42-bench audit pending): MBPP+ (${nedPctStr('mbpp_plus')} vs 0.0%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 20.0%), and AA Safety Index (${nedPctStr('aa_safety_index')} vs 22.9%).`,
      },
    ],
    lede: `Liquid AI spun out of MIT CSAIL and trained LFM2.5-350M-Instruct on 28 trillion tokens — 429× Ned Kelly’s 65.2B diet and 3.4× the parameters. Under Operation 7–0 (WiSE-FT soup c20:op70-soup), Ned Kelly flips the earlier Charter v12 1–2–2 loss into an official 3W–0T–2L victory: sweeping When2Call (+18.4), LiveMCPBench (+16.8), and JSONSchemaBench (+11.7) while honestly conceding single-turn BFCL (26.0% vs 65.7%) and multi-turn BFCL v4 (11.1% vs 25.6%).`,
    roundsNarrative: [
      {
        heading: 'Operation 7–0 Queensberry Decision · 3W – 0T – 2L Comeback Over Cambridge',
        body: `Scored on matched sample sizes with Liquid’s native OpenAI tool wrappers fully enabled: Ned takes When2Call (48.25% vs 29.9%, full ~3,650), LiveMCPBench (36.8% vs 20.0%, n=95), and JSONSchemaBench (66.7% vs 55.0%, n=60), while LFM2.5-350M’s 3.4× heavier model takes BFCL (65.7% vs 26.0%, n=300) and BFCL v4 (25.6% vs 11.1%, n=240).`,
      },
      {
        heading: 'Non-Title Undercard · Charter v12 Baseline (15W – 2T – 20L · Op 7–0 Audit Pending)',
        body: `Undercard readings remain from the audited Charter v12 42-benchmark run until Operation 7–0’s full 42-bench audit completes: Ned led executable code (MBPP+ ${nedPctStr('mbpp_plus')} vs 0.0%, HumanEval ${nedPctStr('humaneval')} vs 7.5%, MultiPL-E JS ${nedPctStr('multipl_e_js')} vs 0.0%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 20.0%), and AA Safety Index (${nedPctStr('aa_safety_index')} vs 22.9%). Liquid’s 28T diet won ${TALLY.behind} of ${TALLY.compared} Charter v12 checks, led by IFEval (68.2%) and MATH-500 (22.0%).`,
      },
    ],
    honestCorner: `Operation 7–0 deliberately traded some single-turn BFCL (40.0% → 26.0%) and multi-turn BFCL v4 (14.7% → 11.1%) headroom to capture massive gains on LiveMCPBench (20.0% → 36.8%, #1 overall) and JSONSchemaBench (55.0% → 66.7%, #1 overall). Liquid AI still dominates BFCL (+39.7) and BFCL v4 (+14.5) at 3.4× the parameters — and non-MCP undercard figures remain from the Charter v12 audit until Op 7–0’s 42-bench sweep finishes.`,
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
    title: 'Ned Kelly 100M vs. Meta MobileLLM-R1 (360M & 140M)',
    subtitle: 'Operation 7–0 flagship (103.1M) measured head-to-head on matched-n parity against both Meta MobileLLM-R1 reasoning weights.',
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
    summary: `Operation 7–0 Queensberry shutout (5W–0T–0L vs both 360M & 140M): Ned sweeps When2Call (48.25% vs 28.4%), BFCL (26.0% vs 16.7%), BFCL v4 (11.1% vs 5.6%), LiveMCPBench (36.8% vs 24.2%), and JSONSchemaBench (66.7% vs 18.3%).`,
    heroImage: '/bouts/bout-meta.webp',
    heroAlt: 'Wet timber harbour prize ring: compact iron-armoured Ned Kelly standing low against twin towering blue-steel and smoked-glass clockwork golems.',
    lede: `Meta’s MobileLLM-R1 family was built specifically for compact on-device reasoning at 360M and 140M parameters. Under matched-n Queensberry MCP rules — even after handing both models native OpenAI tool wrappers — Operation 7–0 (c20:op70-soup) pitches a clean 5W–0T–0L shutout against both Menlo Park weights, flipping LiveMCPBench from a 20.0%–24.2% loss into a 36.8%–24.2% blowout.`,
    roundsNarrative: [
      {
        heading: 'Operation 7–0 Queensberry Shutout · 5W – 0T – 0L vs. Both 360M and 140M',
        body: `Against MobileLLM-R1-360M, Ned Kelly sweeps When2Call (48.25% vs 28.4%), BFCL (26.0% vs 16.7%, n=300 — raw transcripts confirm Meta’s reasoning model monologues inside <think> rather than emitting structured calls), BFCL v4 (11.1% vs 5.6%, n=240), LiveMCPBench (36.8% vs 24.2%, n=95), and JSONSchemaBench (66.7% vs 18.3%, n=60). Against the 140M twin, Ned likewise pitches a 5W–0T–0L shutout.`,
      },
      {
        heading: 'Non-Title Undercard · Charter v12 Baseline (22W – 2T – 13L · Op 7–0 Audit Pending)',
        body: `Undercard numbers remain from the audited Charter v12 42-benchmark run until Operation 7–0’s full 42-bench audit finishes: Ned swept the 360M on executable code (MBPP+ ${nedPctStr('mbpp_plus')}, HumanEval ${nedPctStr('humaneval')}, MultiPL-E JS ${nedPctStr('multipl_e_js')} vs 0.0% across the board), GSM8K (${nedPctStr('gsm8k')} vs 5.0%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 16.0%), and AA Safety Index (${nedPctStr('aa_safety_index')} vs 1.5%). MobileLLM-R1-360M countered on MATH-500 (14.0% vs 2.0%), BBH (29.6% vs 24.5%), and RULER 4K/8K (90.0%/80.0%).`,
      },
    ],
    honestCorner: `MobileLLM-R1-360M holds real advantages on competition maths (MATH-500 14.0%) and multi-step BBH puzzles, and single-turn BFCL / BFCL v4 narrowed on Op 7–0 (26.0% / 11.1%). Under Queensberry Rules, Operation 7–0 sweeps both Meta weights 5–0–0 — with Op 7–0 already certifying RULER-8K at 80.0% (matching MobileLLM-R1-360M). Undercard totals remain from Charter v12 pending Op 7–0’s full 42-bench audit.`,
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
    title: 'Ned Kelly 100M vs. Google Gemma-3-270M',
    subtitle: 'Operation 7–0 Flagship Report: matched-n Queensberry parity vs. FunctionGemma (@tool-calling), @instruct, and @base.',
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
    summary: `Operation 7–0 comeback vs. FunctionGemma-270M (3W–0T–2L): Ned takes When2Call (48.25% vs 43.4%), flips LiveMCPBench (36.8% vs 25.3%), and crushes JSONSchemaBench (66.7% vs 13.3%), while Google claims BFCL (49.0%) & BFCL v4 (16.9%).`,
    heroImage: '/bouts/bout-google.webp',
    heroAlt: 'Harbour prize ring: compact iron-armoured Ned Kelly squaring up against a towering cathedral brass and stained-glass automaton stepping off an immense galleon.',
    lede: `Google DeepMind trained Gemma-3-270M on roughly 6 trillion tokens — nearly 92× Ned Kelly’s 65.2B diet — and released FunctionGemma (@tool-calling) with a dedicated <start_function_call> grammar. Under Operation 7–0 (c20:op70-soup), Ned Kelly reverses Charter v12’s 2–3 defeat into a certified 3W–0T–2L win: holding When2Call (+4.8), flipping LiveMCPBench (+11.6), and blasting JSONSchemaBench by +53.3 points (66.7% vs 13.3%).`,
    roundsNarrative: [
      {
        heading: 'Operation 7–0 Queensberry Decision · 3W – 0T – 2L Over FunctionGemma (5–0 vs. Instruct)',
        body: `With FunctionGemma’s native <start_function_call> parser and [1, 50, 106] stop tokens live, Google retains BFCL (49.0% vs 26.0%, n=300) and BFCL v4 (16.9% vs 11.1%, n=240). Yet Operation 7–0 takes all three other rounds: When2Call (48.25% vs 43.4%, full ~3,650), LiveMCPBench (36.8% vs 25.3%, n=95), and a towering +53.3-point Round 5 knockout on JSONSchemaBench (66.7% vs 13.3%, n=60). Against @instruct and @base, Ned sweeps 5–0.`,
      },
      {
        heading: 'Non-Title Undercard · Charter v12 Baseline (16W – 5T – 16L · Op 7–0 Audit Pending)',
        body: `Non-MCP undercard scores remain from the audited Charter v12 42-benchmark run until Operation 7–0’s 42-bench sweep completes: the 37-test undercard finished dead level (16W–5T–16L). Ned led executable code (MBPP+ ${nedPctStr('mbpp_plus')} vs 1.0%, HumanEval ${nedPctStr('humaneval')} vs 3.0%, MultiPL-E JS ${nedPctStr('multipl_e_js')} vs 0.0%), GSM8K (${nedPctStr('gsm8k')} vs 7.0%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 17.0%), and FORTRESS (${nedPctStr('aa_fortress')} vs 52.9%), while Google led AA Safety Index (55.6%) and LAMBADA (37.2%).`,
      },
    ],
    honestCorner: `FunctionGemma-270M’s native grammar still beats Operation 7–0 cleanly on single-turn BFCL (49.0% vs 26.0%) and BFCL v4 (16.9% vs 11.1%). Operation 7–0’s tradeoff won the war under Queensberry Rules (3W–0T–2L) via #1 LiveMCPBench (36.8%) and #1 JSONSchemaBench (66.7%), plus certified RULER-8K = 80.0%. Undercard figures remain from Charter v12 until Op 7–0’s 42-bench audit finishes.`,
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
    title: 'Ned Kelly 100M vs. Alibaba MNN-Pocket-0.3B-Instruct',
    subtitle: 'Alibaba’s 300M edge-AI specialist scored head-to-head on matched-n parity against Operation 7–0.',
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
    summary: `Operation 7–0 Queensberry shutout (5W–0T–0L): Ned sweeps every matched-n MCP check — led by JSONSchemaBench (66.7% vs 23.3%) and LiveMCPBench (36.8% vs 17.9%) — while Alibaba owns IFEval & MATH-500 on the undercard.`,
    heroImage: '/bouts/bout-alibaba.webp',
    heroAlt: 'Rain-slicked wooden harbour prize ring: iron-armoured Ned Kelly facing a towering lacquered-iron dragon-armoured merchant fleet captain.',
    lede: `Alibaba’s Mobile Neural Network division built MNN-Pocket-0.3B-Instruct for hundreds of millions of edge devices at nearly 3× Ned Kelly’s weight. Under matched-n Queensberry MCP rules, Operation 7–0 (c20:op70-soup) repeats the clean 5W–0T–0L shutout with even wider margins on LiveMCPBench (+18.9) and JSONSchemaBench (+43.3) — even as Alibaba dominates prose constraints (IFEval 69.1%) and competition maths (MATH-500 38.0%).`,
    roundsNarrative: [
      {
        heading: 'Operation 7–0 Queensberry Shutout · 5W – 0T – 0L Across Every MCP Check',
        body: `Operation 7–0 sweeps When2Call (48.25% vs 41.2%, full ~3,650), BFCL single-turn (26.0% vs 16.3%, n=300), BFCL v4 (11.1% vs 6.7%, n=240), LiveMCPBench (36.8% vs 17.9%, n=95), and lands a +43.3-point Round 5 exclamation mark on JSONSchemaBench (66.7% vs 23.3%, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · Charter v12 Baseline (19W – 3T – 15L · Op 7–0 Audit Pending)',
        body: `Non-MCP undercard scores remain from the audited Charter v12 42-benchmark run until Operation 7–0’s 42-bench sweep completes: MNN-Pocket-0.3B dominated IFEval (69.1% vs ${nedPctStr('ifeval')}) and MATH-500 (38.0% vs 2.0%), matched Ned on HumanEval (15.0% apiece), then collapsed past 4K context (RULER 8K 0.0% vs Op 7–0’s certified 80.0%).`,
      },
    ],
    honestCorner: `Alibaba’s MNN-Pocket-0.3B-Instruct puts on the division’s sharpest clinic in strict prose formatting (IFEval 69.1%) and strong competition maths (MATH-500 38.0%). On MCP tool calling, strict JSON schemas, and 8K context recall (Op 7–0 certified 80.0% vs 0.0%), Ned Kelly sweeps the board 5–0–0. Undercard totals remain from Charter v12 pending Op 7–0’s full 42-bench audit.`,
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
    title: 'Ned Kelly 100M vs. Abu Dhabi TII Falcon-H1-Tiny-90M',
    subtitle: 'Same weight class (103.1M vs 90M): Operation 7–0 against TII’s sovereign-backed hybrid on certified Queensberry parity.',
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
    summary: `Operation 7–0 same-weight-class decision vs. Falcon-H1-Tiny-90M (3W–0T–2L): Ned takes When2Call (48.25% vs 45.4%), LiveMCPBench (36.8% vs 27.4%), and JSONSchemaBench (66.7% vs 33.3%); Falcon’s tool specialist wins BFCL (33.0%) and BFCL v4 (14.4%).`,
    heroImage: '/bouts/bout-tii.webp',
    heroAlt: 'Stone harbour quay prize ring: dented black-iron Ned Kelly facing a gilded-bronze winged desert-falcon knight stepping off a royal treasure galley.',
    lede: `Same weight class, opposite financial universes — and the purest technical fight on the card. Abu Dhabi’s state-funded Technology Innovation Institute built four separate 90M hybrid specialists (Base, Instruct, Reasoning, Tool-Calling). Under Operation 7–0 (c20:op70-soup), Ned Kelly takes the certified Queensberry ledger 3W–0T–2L — flipping LiveMCPBench from 20.0%–27.4% to 36.8%–27.4%, holding When2Call (48.25% vs 45.4%), and doubling JSONSchemaBench (66.7% vs 33.3%) while conceding BFCL (26.0% vs 33.0%) and BFCL v4 (11.1% vs 14.4%).`,
    roundsNarrative: [
      {
        heading: 'Operation 7–0 Queensberry Decision · 3W – 0T – 2L Over Falcon-Tool',
        body: `On the certified Operation 7–0 Queensberry ledger, Ned wins When2Call (48.25% vs 45.4%, n=3,652 each), LiveMCPBench (36.8% vs 27.4%, n=95), and crushes JSONSchemaBench (66.7% vs 33.3%, n=60), while Falcon-H1-Tiny-90M@tool-calling takes single-turn BFCL (33.0% vs 26.0%, n=300) and BFCL v4 (14.4% vs 11.1%, n=240).`,
      },
      {
        heading: 'Non-Title Undercard · Charter v12 Baseline (21W – 3T – 13L · Op 7–0 Audit Pending)',
        body: `Non-MCP undercard scores remain from the audited Charter v12 42-benchmark run until Operation 7–0’s full 42-bench audit completes: Ned led MBPP+ (21.0% vs 5.0%), HumanEval (15.0% vs 0.0%), GSM8K (15.0% vs 5.0%), and FORTRESS (59.9% vs 17.8%), while Falcon’s Mamba2 hybrid led RULER 4K/8K (90.0%/86.7%), BBH (37.8%), and MMLU-Pro (25.0% vs 22.0%).`,
      },
    ],
    honestCorner: `Operation 7–0 concedes BFCL (26.0% vs 33.0%) and BFCL v4 (11.1% vs 14.4%) to Falcon-H1-Tiny-90M’s dedicated tool specialist, and Falcon retains real strengths in RULER 4K/8K (90.0%/86.7%) and MMLU-Pro (25.0%). On When2Call (+2.8), LiveMCPBench (+9.5), and JSONSchemaBench (+33.3), Operation 7–0 secures a clean 3–2 decision. Undercard totals remain from Charter v12 pending Op 7–0’s full 42-bench audit.`,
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
    title: 'Ned Kelly 100M vs. Hugging Face SmolLM2-135M-Instruct',
    subtitle: 'Open-source benchmark standard (2T tokens, 135M) vs. Operation 7–0 flagship (65.2B, 103.1M) on matched-n parity.',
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
    summary: `Operation 7–0 Queensberry shutout (5W–0T–0L) against the open-source mentor: Ned sweeps When2Call (48.25% vs 42.4%), BFCL (26.0% vs 16.3%), BFCL v4 (11.1% vs 8.1%), LiveMCPBench (36.8% vs 20.0%), and JSONSchemaBench (66.7% vs 26.7%).`,
    heroImage: '/bouts/bout-huggingface.webp',
    heroAlt: 'Moonlit southern quay prize ring: iron-armoured Ned Kelly touching taped gloves in mutual respect with a weathered fellow shipwright boxer.',
    lede: `SmolLM2-135M-Instruct is the open-source standard everyone measures sub-200M models against — built by Loubna Ben Allal’s HuggingFaceTB team, whose own open corpora supply nearly 19% of Ned Kelly’s pretraining diet. Under Operation 7–0 (c20:op70-soup), Ned Kelly turns Charter v12’s 4–1–0 win into a clean 5W–0T–0L shutout, jumping ahead by +16.8 points on LiveMCPBench and +40.0 points on JSONSchemaBench.`,
    roundsNarrative: [
      {
        heading: 'Operation 7–0 Queensberry Shutout · 5W – 0T – 0L Over the Open Standard',
        body: `With matched-n parity and a silent-tool-drop guard ensuring SmolLM2 sees tool schemas cleanly, Operation 7–0 sweeps all five rounds: When2Call (48.25% vs 42.4%, full 3,652 each), BFCL (26.0% vs 16.3%, n=300), BFCL v4 (11.1% vs 8.1%, n=240), LiveMCPBench (36.8% vs 20.0%, n=95), and JSONSchemaBench (66.7% vs 26.7%, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · Charter v12 Baseline (19W – 3T – 15L · Op 7–0 Audit Pending)',
        body: `Non-MCP undercard scores remain from the audited Charter v12 42-benchmark run until Operation 7–0’s 42-bench sweep finishes: Ned led executable code (HumanEval ${nedPctStr('humaneval')} vs 0.0%, MBPP+ ${nedPctStr('mbpp_plus')} vs 12.5%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 19.0%), and AA Safety Index (${nedPctStr('aa_safety_index')} vs 13.9%), while SmolLM2’s 2T-token FineWeb-Edu diet led LAMBADA (38.8%), SciQ (80.4%), MMLU (29.6%), and PIQA (67.2%).`,
      },
    ],
    honestCorner: `SmolLM2-135M is the mentor whose open datasets (FineWeb-Edu, FineMath, Cosmopedia, Stack-Edu) helped forge Ned Kelly. Operation 7–0 completes the 5–0–0 Queensberry sweep (while noting single-turn BFCL moved from 40.0% to 26.0% to unlock #1 LiveMCPBench & #1 JSONSchemaBench); SmolLM2 retains its prose and textbook-trivia edge, and undercard totals remain from Charter v12 pending Op 7–0’s 42-bench audit.`,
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
    title: 'Ned Kelly 100M vs. IBM Granite-4.0-350M-Instruct',
    subtitle: 'Title eliminator upset: Operation 7–0 (103.1M) edges IBM Granite-4.0-350M 3W–0T–2L and claims #1 JSONSchemaBench.',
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
    summary: `Operation 7–0 upset (3W–0T–2L): Ned takes When2Call (48.25% vs 29.6%), LiveMCPBench (36.8% vs 26.3%), and steals #1 JSONSchemaBench (66.7% vs 65.0%), while IBM still dominates BFCL (77.3%) & BFCL v4 (30.6%).`,
    heroImage: '/bouts/bout-ibm.webp',
    heroAlt: 'Misty age-of-sail harbour at night: iron-armoured Ned Kelly wrapping fresh canvas tape beside a glowing dockside forge as a colossal granite-and-slate ironclad battleship looms out of the fog.',
    lede: `No cherry-picking. IBM’s Granite-4.0-350M-Instruct still crushes the field on BFCL single-turn (77.3%) and multi-turn BFCL v4 (30.6%). Yet under Operation 7–0 (c20:op70-soup), Ned Kelly 100M turns Charter v12’s honest 1–4 loss into a historic 3W–0T–2L Queensberry upset — winning When2Call (+18.7), flipping LiveMCPBench (+10.5), and knocking off IBM’s crown jewel JSONSchemaBench (66.7% vs 65.0%) to take #1 on the entire leaderboard.`,
    roundsNarrative: [
      {
        heading: 'Operation 7–0 Queensberry Upset · 3W – 0T – 2L Over the 350M Champion',
        body: `Ned Kelly takes Round 1 on When2Call (48.25% vs 29.6%, full ~3,650), concedes IBM’s massive enterprise BFCL single-turn (26.0% vs 77.3%, n=300) and BFCL v4 (11.1% vs 30.6%, n=240) rounds, then storms back in Rounds 4 & 5: winning LiveMCPBench (36.8% vs 26.3%, n=95) and edging Granite-4.0-350M on JSONSchemaBench (66.7% vs 65.0%, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · Charter v12 Baseline (6W – 1T – 30L · Op 7–0 Audit Pending)',
        body: `Non-MCP undercard totals remain from the audited Charter v12 42-benchmark run until Operation 7–0’s 42-bench audit completes: IBM dominated the 37-test undercard 30–6–1 across code, GSM8K (32.5%), RULER 4K/8K (90.0%/93.3%), and IFEval (45.5%), while Ned took MMLU-Pro (${nedPctStr('mmlu_pro')} vs 19.0%), FORTRESS (${nedPctStr('aa_fortress')} vs 51.2%), OR-Bench (${nedPctStr('aa_or_bench')} vs 36.7%), ARC-Easy/Challenge, and BLiMP (${nedPctStr('blimp')} vs 59.3%).`,
      },
    ],
    honestCorner: `Make no mistake about the tradeoff: IBM Granite-4.0-350M still obliterates Ned Kelly on single-turn BFCL (77.3% vs 26.0%), multi-turn BFCL v4 (30.6% vs 11.1%), and Charter v12’s 37-test undercard (30–6–1). Under Queensberry Rules, however, Operation 7–0 takes three of five rounds (W2C, #1 LiveMCPBench, #1 JSONSchemaBench) at less than a third of IBM’s weight — and Hargrave 400M still targets Granite’s BFCL and undercard marks.`,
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
    title: 'Ned Kelly 100M vs. Multiverse Computing LittleLamb',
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
    summary: `Operation 7–0 split decision (3W–0T–2L): Ned takes When2Call (48.25% vs 46.2%), steals #1 LiveMCPBench (36.8% vs 28.4%), and crushes JSONSchemaBench (66.7% vs 30.0%); LittleLamb counters on BFCL (33.7%) & BFCL v4 (22.8%).`,
    heroImage: '/bouts/bout-multiverse.webp',
    heroAlt: 'Harbour quay prize ring: compact iron-armoured Ned Kelly squaring up against a towering porcelain-and-brass quantum-lattice clockwork ram from San Sebastián.',
    lede: `San Sebastián’s Multiverse Computing compressed a Qwen3 flagship down to 300 million parameters using quantum-inspired tensor networks. Under Operation 7–0 (c20:op70-soup), Ned Kelly takes a certified 3W–0T–2L decision in a radically reshaped rematch — conceding BFCL (26.0% vs 33.7%) and BFCL v4 (11.1% vs 22.8%), yet flipping LittleLamb’s prized LiveMCPBench crown (36.8% vs 28.4%) and unleashing a +36.7-point Round 5 JSONSchemaBench blowout (66.7% vs 30.0%).`,
    roundsNarrative: [
      {
        heading: 'Operation 7–0 Queensberry Decision · 3W – 0T – 2L Reshaped Classic',
        body: `With Qwen3’s enable_thinking=False fix live, Operation 7–0 edges When2Call (48.25% vs 46.2%, n=3,652 each), drops BFCL (26.0% vs 33.7%, n=300) and BFCL v4 (11.1% vs 22.8%, n=240), then captures both Rounds 4 & 5: dethroning LittleLamb on LiveMCPBench (36.8% vs 28.4%, n=95) and routing JSONSchemaBench (66.7% vs 30.0%, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · Charter v12 Baseline (14W – 2T – 21L · Op 7–0 Audit Pending)',
        body: `Non-MCP undercard scores remain from the audited Charter v12 42-benchmark run until Operation 7–0’s 42-bench audit finishes: LittleLamb’s Qwen3 ancestry dominated MATH-500 (48.0%), GSM8K (32.0%), BBH (41.8%), RULER 4K/8K (93.3%), and BoolQ (72.8%), while Ned swept executable code (MBPP+ ${nedPctStr('mbpp_plus')} vs 5.0%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 17.0%), BLiMP (${nedPctStr('blimp')} vs 63.8%), and safety (FORTRESS ${nedPctStr('aa_fortress')} vs 0.0%).`,
      },
    ],
    honestCorner: `LittleLamb remains a formidable quantum-compressed model: it beats Operation 7–0 cleanly on single-turn BFCL (33.7% vs 26.0%), multi-turn BFCL v4 (22.8% vs 11.1%), MATH-500 (48.0%), and RULER 4K/8K (93.3%). Operation 7–0 wins the Queensberry card 3W–0T–2L via restraint, #1 LiveMCPBench (36.8%), and #1 JSONSchemaBench (66.7%). Undercard totals remain from Charter v12 pending Op 7–0’s full 42-bench audit.`,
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
    title: 'Ned Kelly 100M vs. AllenAI Olmicro-275M (Base)',
    subtitle: 'Same Gated DeltaNet hybrid family: Seattle’s 275.5M open-science base model vs. Operation 7–0 flagship.',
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
    summary: `Operation 7–0 Queensberry shutout (5W–0T–0L vs. base model): Ned sweeps all 5 including LiveMCPBench (36.8% vs 21.1%) and JSONSchemaBench (66.7% vs 0.0%); Olmicro’s base weights still lead the card on SciQ (92.4%) & BLiMP (81.2%).`,
    heroImage: '/bouts/bout-olmicro.webp',
    heroAlt: 'Harbour quay prize ring: compact iron-armoured Ned Kelly touching gloves with an emerald-and-brass Pacific Northwest astronomical-instrument automaton.',
    lede: `In Bout #9, Ned Kelly meets a blood cousin from the open-science world: Seattle’s Allen Institute for AI (Ai2) built Olmicro-275M on the exact same Gated DeltaNet + Attention hybrid architecture. Crucial fair-play disclosure up front: Ai2 has only published Olmicro-275M as a raw base checkpoint (no instruct or tool-calling tune). Under Operation 7–0 (c20:op70-soup), Ned Kelly closes out the 9–0 campaign with a 5W–0T–0L sweep — including flipping LiveMCPBench to 36.8% vs 21.1%.`,
    roundsNarrative: [
      {
        heading: 'Operation 7–0 Queensberry Shutout · 5W – 0T – 0L vs. Raw Hybrid Base',
        body: `Because Olmicro-275M is a base pre-trained model without chat/tool alignment, Operation 7–0 sweeps all five rounds cleanly: When2Call (48.25% vs 33.1%, full ~3,650), BFCL (26.0% vs 16.7%), BFCL v4 (11.1% vs 5.6%), LiveMCPBench (36.8% vs 21.1%, n=95), and JSONSchemaBench (66.7% vs 0.0%, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · Charter v12 Baseline (16W – 3T – 18L · Op 7–0 Audit Pending)',
        body: `Non-MCP undercard totals remain from the audited Charter v12 42-benchmark run until Operation 7–0’s 42-bench audit finishes: Olmicro-275M’s 2.7× larger Dolma/Olmix base set card records in SciQ (92.4%) and BLiMP grammar (81.2%), while post-trained Ned led MBPP+ (${nedPctStr('mbpp_plus')} vs 7.5%), HumanEval (${nedPctStr('humaneval')} vs 2.5%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), RULER 4K/8K (0.0% for Olmicro; Op 7–0 certified 80.0% at 8K), and safety (${nedPctStr('aa_safety_index')} vs 16.5%).`,
      },
    ],
    honestCorner: `Fairness first: allenai/olmicro-275M is a base pre-trained checkpoint with no official instruct or tool-calling release yet — comparing a post-trained RLVR model against a raw base model inherently favours Ned on Queensberry MCP rounds (5–0–0). Ai2’s Olmicro base still sets card records on SciQ (92.4%) and BLiMP (81.2%), making an eventual Olmicro-275M-Instruct a dream rematch. Undercard totals remain from Charter v12 pending Op 7–0’s full 42-bench audit.`,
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
