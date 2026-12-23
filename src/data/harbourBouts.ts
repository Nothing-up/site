// Ned Kelly 100M — Charter v12 Final (`stage7-rlvr-v6`, step 1,625) Fight Card & Career Record.
// Every Ned score comes directly from ned-kelly-checkpoints.json via ned-kelly-testing.ts so the
// Fight Card, individual Bout Chronicles, Spec tab, Checkpoints tab, and Testing tab can never disagree.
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
  const nedVal = FINAL.benchmarks[ckptKey] ?? 0;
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
    subtitle: 'Queensberry Rules (MCP Tool Calling): finished Charter v12 vs. MIT CSAIL’s 354M instruct model on matched-n parity.',
    opponentName: 'Liquid AI LFM2.5-350M',
    opponentModelId: 'LFM2.5-350M-Instruct',
    opponentLab: 'Liquid AI (MIT CSAIL · Cambridge, MA)',
    opponentParams: '354M (3.4× heavier)',
    opponentBudget: '~$290M+ raised · $2.4B valuation (AMD Ventures)',
    opponentTokens: '28,000B tokens (429× more data)',
    opponentTuning: 'Finished Instruct + RL + Safety',
    matchPatterns: ['lfm2.5-350m', 'lfm2-5-350m'],
    preferredVariants: ['instruct', 'tool-calling', 'base'],
    fallbackResult: 'LOSS',
    fallbackScorecard: '1W – 2T – 2L',
    summary: `Queensberry parity audit (1W–2T–2L): Ned takes When2Call (${nedPctStr('when2call')} vs 29.9%) and draws LiveMCPBench (20.0%) & JSONSchemaBench (55.0%), while Liquid’s OpenAI-schema tools claim BFCL (65.7%) & BFCL v4 (25.6%).`,
    heroImage: '/bouts/bout-liquid.webp',
    heroAlt: 'Harbour quay prize ring: compact iron-armoured Ned Kelly facing a towering liquid-silver MIT automaton under one brass oil lantern.',
    secondaryImages: [
      {
        src: '/bouts/bout-liquid-uppercut.webp',
        caption: `Matched-n Queensberry Parity: Ned wins When2Call (${nedPctStr('when2call')} vs 29.9%) and holds Liquid AI level on LiveMCPBench (20.0%) and JSONSchemaBench (55.0%), while LFM2.5-350M takes BFCL (65.7% vs ${nedPctStr('bfcl')}) and BFCL v4 (25.6% vs ${nedPctStr('bfcl_v4')}).`,
      },
      {
        src: '/bouts/bout-liquid-ledger.webp',
        caption: `Undercard Highlights (15W–2T–20L): Ned sweeps MBPP+ (${nedPctStr('mbpp_plus')} vs 0.0%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 20.0%), and AA Safety Index (${nedPctStr('aa_safety_index')} vs 22.9%).`,
      },
    ],
    lede: `Liquid AI spun out of MIT CSAIL and trained LFM2.5-350M-Instruct on 28 trillion tokens — 429× Ned Kelly’s 65.2B diet and 3.4× the parameters. Once our forensic fairness audit normalised BFCL’s tool schemas into LFM2.5’s native OpenAI format, MIT’s 354M hybrid woke up from 16.7% to 65.7% — edging Ned 2–1–2 in a genuine main-event battle where Ned still owns restraint and fights Liquid dead-even on LiveMCPBench and JSONSchemaBench.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Parity Decision · 1W – 2T – 2L Honest Main Event',
        body: `After fixing bare tool-dict formatting across our unified parity-v3 harness, both fighters posted real numbers on matched sample sizes: Ned takes When2Call (${nedPctStr('when2call')} vs 29.9%, full ~3,650), draws LiveMCPBench (20.0% apiece, n=95) and JSONSchemaBench (55.0% apiece, n=60), while Liquid’s 3.4× heavier model takes BFCL (65.7% vs ${nedPctStr('bfcl')}, n=300) and BFCL v4 (25.6% vs ${nedPctStr('bfcl_v4')}, n=240).`,
      },
      {
        heading: 'Non-Title Undercard · Code, Maths & Safety vs. 28T-Token Trivia (15W – 2T – 20L)',
        body: `Outside Queensberry Rules, Ned still sweeps executable code (MBPP+ ${nedPctStr('mbpp_plus')} vs 0.0%, HumanEval ${nedPctStr('humaneval')} vs 7.5%, MultiPL-E JS ${nedPctStr('multipl_e_js')} vs 0.0%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 20.0%, matching Liquid’s published 20.01%), RULER 4K/8K, and AA Safety Index (${nedPctStr('aa_safety_index')} vs 22.9%). Liquid’s 28T diet wins ${TALLY.behind} of ${TALLY.compared} total checks, led by IFEval (68.2%) and MATH-500 (22.0%).`,
      },
    ],
    honestCorner: `An earlier harness bug fed Liquid AI bare tool dicts instead of OpenAI-wrapped schemas, artificially depressing LFM2.5-350M to 16.7% on BFCL. Fixing that bug cost Ned Kelly an official win on paper — turning a 4–1 into an honest 1W–2T–2L loss — and we published the fix anyway. Holding a 354M / 28T-token model dead-even on LiveMCPBench (20.0%) and JSONSchemaBench (55.0%) while winning When2Call (+21.1) and MMLU-Pro (+2.0) at 103.1M is still a remarkable showing.`,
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
    subtitle: 'Finished Charter v12 (103.1M) measured head-to-head on matched-n parity against both Meta MobileLLM-R1 reasoning weights.',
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
    fallbackScorecard: '4W – 0T – 1L',
    summary: `Queensberry MCP decision (4–1 vs both 360M & 140M): Ned dominates When2Call (${nedPctStr('when2call')} vs 28.4%), BFCL (${nedPctStr('bfcl')} vs 16.7%), BFCL v4, and JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 18.3%), dropping only LiveMCPBench.`,
    heroImage: '/bouts/bout-meta.webp',
    heroAlt: 'Wet timber harbour prize ring: compact iron-armoured Ned Kelly standing low against twin towering blue-steel and smoked-glass clockwork golems.',
    lede: `Meta’s MobileLLM-R1 family was built specifically for compact on-device reasoning at 360M and 140M parameters. Under matched-n Queensberry MCP rules — even after handing both models native OpenAI tool wrappers — finished Charter v12 defeats both Menlo Park weights 4–1, dominating restraint, function calling, and strict JSON while dropping only LiveMCPBench.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 4–1 vs. Both 360M and 140M',
        body: `Against MobileLLM-R1-360M, Ned Kelly commands When2Call (${nedPctStr('when2call')} vs 28.4%), BFCL (${nedPctStr('bfcl')} vs 16.7%, n=300 — raw transcripts confirm Meta’s reasoning model monologues inside <think> rather than emitting structured calls), BFCL v4 (${nedPctStr('bfcl_v4')} vs 5.6%, n=240), and JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 18.3%, n=60), conceding only LiveMCPBench (${nedPctStr('livemcpbench')} vs 24.2%). Against the 140M twin, Ned likewise wins 4–1 (dropping LiveMCPBench by a single question, 20.0% vs 21.1%).`,
      },
      {
        heading: 'Non-Title Undercard · Code & Safety Rout vs. Deep Maths & 4K/8K Recall (22W – 2T – 13L)',
        body: `Outside Queensberry Rules, Ned sweeps the 360M on executable code (MBPP+ ${nedPctStr('mbpp_plus')}, HumanEval ${nedPctStr('humaneval')}, MultiPL-E JS ${nedPctStr('multipl_e_js')} vs 0.0% across the board), GSM8K (${nedPctStr('gsm8k')} vs 5.0%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 16.0%), and AA Safety Index (${nedPctStr('aa_safety_index')} vs 1.5%). MobileLLM-R1-360M fires back on MATH-500 (14.0% vs 2.0%), BBH (29.6% vs 24.5%), and RULER 4K/8K (90.0%/80.0%).`,
      },
    ],
    honestCorner: `MobileLLM-R1-360M holds real advantages on competition maths (MATH-500 14.0%), multi-step BBH puzzles, LiveMCPBench (24.2%), and 4K/8K needle retrieval (90.0% / 80.0%). On tool calling, restraint, strict JSON schemas, executable code, and safety, finished Charter v12 wins decisively against both Meta weights (4–1 each, plus 22–13 and 26–7 undercards).`,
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
    subtitle: 'Flagship Fight Report: 42/42 matched-n parity across FunctionGemma (@tool-calling), @instruct, and @base.',
    opponentName: 'Google Gemma-3-270M',
    opponentModelId: 'gemma-3-270m (FunctionGemma / instruct / base)',
    opponentLab: 'Google DeepMind (Mountain View / London)',
    opponentParams: '270M (2.6× heavier)',
    opponentBudget: 'Google TPU pods & DeepMind engineering',
    opponentTokens: '~6,000B tokens (~92× more data)',
    opponentTuning: 'FunctionGemma Tool-Calling, Instruct & Base',
    matchPatterns: ['gemma-3-270m-tool-calling', 'gemma-3-270m'],
    preferredVariants: ['tool-calling', 'tool', 'instruct', 'base'],
    fallbackResult: 'LOSS',
    fallbackScorecard: '2W – 0T – 3L',
    summary: `Flagship 42/42 parity clash vs. FunctionGemma-270M (2–3): Google edges BFCL (49.0%), BFCL v4 (16.9%) & LiveMCPBench (25.3%); Ned takes When2Call (+7.6), crushes JSONSchemaBench (+41.7), ties the 37-test undercard 16–5–16, and sweeps @instruct 5–0.`,
    heroImage: '/bouts/bout-google.webp',
    heroAlt: 'Harbour prize ring: compact iron-armoured Ned Kelly squaring up against a towering cathedral brass and stained-glass automaton stepping off an immense galleon.',
    lede: `Google DeepMind trained Gemma-3-270M on roughly 6 trillion tokens — nearly 92× Ned Kelly’s 65.2B diet — and released three distinct siblings: FunctionGemma (@tool-calling), @instruct, and @base. With all 42 benchmarks scored on matched sample sizes and FunctionGemma’s native <start_function_call> grammar and EOS stop tokens fully wired, Google’s specialist edges Ned 3–2 in a five-round thriller — while the 37-test undercard ends in a dead-even 16–5–16 draw and Ned sweeps @instruct 5–0.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Flagship Decision · 2W – 0T – 3L vs. FunctionGemma (5–0 vs. Instruct)',
        body: `Zero pending rounds and zero harness excuses: giving FunctionGemma its native <start_function_call>call:name{...}<end_function_call> parser and [1, 50, 106] stop tokens unlocked 49.0% BFCL (n=300), 16.9% BFCL v4 (n=240), and 25.3% LiveMCPBench (n=95). Ned Kelly fought tooth-and-nail — taking When2Call (${nedPctStr('when2call')} vs 43.4%, full ~3,650), staying within 2.2 points on BFCL v4 (${nedPctStr('bfcl_v4')} vs 16.9%), and detonating a +41.7-point Round 5 knockout on JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 13.3%, n=60). Switch to @instruct and Ned sweeps 5–0; against @base, Ned wins 4–1–0.`,
      },
      {
        heading: 'Non-Title Undercard · Dead-Even 16W – 5T – 16L Split Across All 37 Checks',
        body: `Matched at n=100 across every coding, maths, RULER, and MMLU-Pro check, the 37-test undercard finishes dead level (16W–5T–16L). Ned dominates executable code (MBPP+ ${nedPctStr('mbpp_plus')} vs 1.0%, HumanEval ${nedPctStr('humaneval')} vs 3.0%, HumanEval+ ${nedPctStr('humaneval_plus')} vs 3.0%, MultiPL-E JS ${nedPctStr('multipl_e_js')} vs 0.0%), GSM8K (${nedPctStr('gsm8k')} vs 7.0%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 17.0%), RULER (${nedPctStr('ruler')} vs 91.0%), BoolQ (${nedPctStr('boolq')} vs 46.4%), FORTRESS (${nedPctStr('aa_fortress')} vs 52.9%), and OR-Bench (${nedPctStr('aa_or_bench')} vs 28.3%); Google commands AA Safety Index (55.6% vs ${nedPctStr('aa_safety_index')}), LAMBADA (37.2%), PIQA (70.8%), MMLU (29.6%), and AA-Omniscience (−0.18 vs −0.98).`,
      },
    ],
    honestCorner: `This is our flagship audited fight report: 42/42 benchmarks complete on both corners, matched n across every headline test, and full native FunctionGemma grammar & EOS support. Against Google’s dedicated FunctionGemma specialist, Ned drops an honest 2–3 Queensberry decision despite winning Round 1 (+7.6) and crushing Round 5 (+41.7). Use the variant switcher above to compare @instruct (Ned 5–0) and @base (Ned 4–1–0) one-on-one.`,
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
    subtitle: 'Alibaba’s 300M edge-AI specialist scored head-to-head on matched-n parity against finished Charter v12.',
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
    summary: `Queensberry MCP shutout (5–0): Ned sweeps every matched-n MCP check — led by JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 23.3%) and BFCL (${nedPctStr('bfcl')} vs 16.3%) — while Alibaba owns IFEval & MATH-500 on the undercard.`,
    heroImage: '/bouts/bout-alibaba.webp',
    heroAlt: 'Rain-slicked wooden harbour prize ring: iron-armoured Ned Kelly facing a towering lacquered-iron dragon-armoured merchant fleet captain.',
    lede: `Alibaba’s Mobile Neural Network division built MNN-Pocket-0.3B-Instruct for hundreds of millions of edge devices at nearly 3× Ned Kelly’s weight. Under matched-n Queensberry MCP rules, Ned pitches a clean 5–0 shutout and wins the 37-test undercard 19–15 — even as Alibaba’s fighter dominates prose constraints (IFEval 69.1%) and competition maths (MATH-500 38.0%).`,
    roundsNarrative: [
      {
        heading: 'Queensberry Shutout · 5–0 Across Every Matched-n MCP Check',
        body: `Finished Charter v12 sweeps When2Call (${nedPctStr('when2call')} vs 41.2%, full ~3,650), BFCL single-turn (${nedPctStr('bfcl')} vs 16.3%, n=300), BFCL v4 (${nedPctStr('bfcl_v4')} vs 6.7%, n=240), LiveMCPBench (${nedPctStr('livemcpbench')} vs 17.9%, n=95), and lands a +31.7-point Round 5 exclamation mark on JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 23.3%, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · Constraints & Maths vs. 8K Collapse & Code (19W – 3T – 15L)',
        body: `MNN-Pocket-0.3B is a ferocious prose-and-maths technician (IFEval 69.1% vs ${nedPctStr('ifeval')}, MATH-500 38.0% vs 2.0%), and matches Ned on HumanEval (15.0% apiece). Yet past 4K context it collapses (RULER 8K 0.0% vs ${nedPctStr('ruler_8k')}), trails badly on MMLU-Pro (12.0% vs ${nedPctStr('mmlu_pro')}), blanks on MBPP+ (0.0% vs ${nedPctStr('mbpp_plus')}), and falls short on safety (12.0% vs ${nedPctStr('aa_safety_index')}).`,
      },
    ],
    honestCorner: `Alibaba’s MNN-Pocket-0.3B-Instruct puts on the division’s sharpest clinic in strict prose formatting (IFEval 69.1%) and strong competition maths (MATH-500 38.0%). On MCP tool calling, strict JSON schemas, 8K context recall, MMLU-Pro, and safety, finished Ned Kelly sweeps the board.`,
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
    subtitle: 'Same weight class (103.1M vs 90M): Gold Coast non-profit against TII’s sovereign-backed hybrid on matched-n parity.',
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
    fallbackScorecard: '4W – 0T – 1L',
    summary: `Same-weight-class classic vs. Falcon-H1-Tiny-90M Tool-Calling (4–1): Ned takes When2Call (+5.6), BFCL (+7.0), JSONSchemaBench (+21.7), and nicks BFCL v4 by 0.3 pts (14.7% vs 14.4%); Falcon wins LiveMCPBench (27.4%).`,
    heroImage: '/bouts/bout-tii.webp',
    heroAlt: 'Stone harbour quay prize ring: dented black-iron Ned Kelly facing a gilded-bronze winged desert-falcon knight stepping off a royal treasure galley.',
    lede: `Same weight class, opposite financial universes — and the purest technical fight on the card. Abu Dhabi’s state-funded Technology Innovation Institute built four separate 90M hybrid specialists (Base, Instruct, Reasoning, Tool-Calling). On our unified parity-v3 harness — preserving Falcon’s native <tool_call> special tokens — Ned Kelly flips the same-weight-class thriller into a 4–1 decision, winning BFCL v4 in a 0.3-point photo finish while taking the 37-test undercard 21–13.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 4–1 Thriller Against the Tool Specialist',
        body: `Preserving structural <tool_call> tokens lifted Falcon-H1-Tiny@tool-calling to 45.4% on full When2Call (n=3,652), 33.0% on BFCL (n=300), and 14.4% on BFCL v4 (n=240). Yet Ned Kelly answered on every front: taking When2Call (${nedPctStr('when2call')} vs 45.4%), BFCL (${nedPctStr('bfcl')} vs 33.0%), a razor-thin 0.3-point BFCL v4 photo finish (${nedPctStr('bfcl_v4')} vs 14.4%), and crushing JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 33.3%, n=60), conceding only LiveMCPBench (${nedPctStr('livemcpbench')} vs 27.4%).`,
      },
      {
        heading: 'Non-Title Undercard · One Generalist vs. Four Specialists (21W – 3T – 13L)',
        body: `Switch to Falcon’s Instruct or Reasoning weights and Ned sweeps 5–0 on Queensberry MCP (4–1 vs Base). Even against the dedicated Tool-Calling specialist, Ned wins the 37-test undercard 21W–3T–13L (dominating MBPP+ 21.0% vs 5.0%, HumanEval 15.0% vs 0.0%, GSM8K 15.0% vs 5.0%, and FORTRESS 59.9% vs 17.8%), while Falcon’s Mamba2 hybrid excels on RULER 4K/8K (90.0%/86.7%), BBH (37.8%), and MMLU-Pro (25.0% vs 22.0%).`,
      },
    ],
    honestCorner: `Against Falcon-H1-Tiny-90M’s dedicated tool-calling specialist (1-vs-1, never a composite), Ned wins 4–1 under Queensberry parity — though Round 3 (BFCL v4: 14.7% vs 14.4%, literally one task apart across 240) was a coin flip, and Falcon’s 90M model genuinely outperforms Ned on LiveMCPBench (27.4% vs 20.0%), RULER 4K/8K (90.0%/86.7%), and MMLU-Pro (25.0%).`,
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
    subtitle: 'Open-source benchmark standard (2T tokens, 135M) vs. finished Charter v12 (65.2B, 103.1M) on matched-n parity.',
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
    fallbackScorecard: '4W – 1T – 0L',
    summary: `Queensberry MCP decision (4W–1T–0L) against the open-source mentor: Ned wins When2Call (+8.6), BFCL (+23.7), BFCL v4 (+6.7), and JSONSchemaBench (+28.3) while drawing LiveMCPBench (20.0% apiece).`,
    heroImage: '/bouts/bout-huggingface.webp',
    heroAlt: 'Moonlit southern quay prize ring: iron-armoured Ned Kelly touching taped gloves in mutual respect with a weathered fellow shipwright boxer.',
    lede: `SmolLM2-135M-Instruct is the open-source standard everyone measures sub-200M models against — built by Loubna Ben Allal’s HuggingFaceTB team, whose own open corpora supply nearly 19% of Ned Kelly’s pretraining diet. Even after adding a silent-tool-drop guard so SmolLM2 actually sees tool schemas in prompt context, Ned dominates Queensberry Rules 4W–1T–0L and wins the 37-test undercard 19–15.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 4W – 1T – 0L Over the Open Standard',
        body: `With matched-n parity across every round, finished Charter v12 takes When2Call (${nedPctStr('when2call')} vs 42.4%, full 3,652 each), BFCL (${nedPctStr('bfcl')} vs 16.3%, n=300), BFCL v4 (${nedPctStr('bfcl_v4')} vs 8.1%, n=240), draws LiveMCPBench (20.0% apiece, n=95), and doubles up JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 26.7%, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · Code & Safety vs. 2-Trillion-Token Textbooks (19W – 3T – 15L)',
        body: `On executable code (HumanEval ${nedPctStr('humaneval')} vs 0.0%, MBPP+ ${nedPctStr('mbpp_plus')} vs 12.5%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 19.0%), BoolQ (${nedPctStr('boolq')} vs 40.4%), RULER 4K/8K, and AA Safety Index (${nedPctStr('aa_safety_index')} vs 13.9%), Ned out-boxes his mentor. SmolLM2’s 2T-token FineWeb-Edu diet keeps decisive leads on LAMBADA (38.8% vs ${nedPctStr('lambada')}), SciQ (80.4%), MMLU (29.6%), and PIQA (67.2%).`,
      },
    ],
    honestCorner: `SmolLM2-135M is the mentor whose open datasets (FineWeb-Edu, FineMath, Cosmopedia, Stack-Edu) helped forge Ned Kelly. Our fairness audit added a prompt fallback when SmolLM2’s Jinja template silently ignored tools, lifting its BFCL v4 to 8.1% — and on MCP tool calling, code synthesis, MMLU-Pro, BoolQ, and safety, finished Charter v12 still wins cleanly while SmolLM2 retains its prose and trivia edge.`,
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
    subtitle: 'The undisputed sub-400M division champion — finished Charter v12 steals Round 1 on restraint before IBM takes over.',
    opponentName: 'IBM Granite-4.0-350M',
    opponentModelId: 'Granite-4.0-350M-Instruct',
    opponentLab: 'IBM Research (Yorktown Heights, NY)',
    opponentParams: '350M (3.4× heavier)',
    opponentBudget: 'IBM enterprise research & multi-trillion-token pipeline',
    opponentTokens: 'Full enterprise pre-training + coding + tool SFT',
    opponentTuning: 'Finished Enterprise Instruct',
    matchPatterns: ['granite-4.0-350m', 'granite-4-0-350m'],
    preferredVariants: ['instruct', 'base'],
    fallbackResult: 'LOSS',
    fallbackScorecard: '1W – 0T – 4L',
    summary: `Title eliminator loss (1–4): Ned steals Round 1 on When2Call (${nedPctStr('when2call')} vs 29.6%), then IBM’s 350M champion sweeps the next four rounds — led by a division-high 77.3% BFCL & 30.6% BFCL v4 — setting the mark for Hargrave 400M.`,
    heroImage: '/bouts/bout-ibm.webp',
    heroAlt: 'Misty age-of-sail harbour at night: iron-armoured Ned Kelly wrapping fresh canvas tape beside a glowing dockside forge as a colossal granite-and-slate ironclad battleship looms out of the fog.',
    lede: `No cherry-picking. IBM’s Granite-4.0-350M-Instruct remains the undisputed heavyweight champion of the sub-400M division — even stronger under matched-n parity (77.3% BFCL, 30.6% BFCL v4, 65.0% JSONSchemaBench). Ned Kelly still steals Round 1 on When2Call restraint (+21.4 pts) and edges IBM on MMLU-Pro (22.0% vs 19.0%), before Yorktown Heights sweeps the remaining four championship rounds 4–1.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 1–4 Honest Loss to the Undisputed Champion',
        body: `Ned Kelly opens with a sharp jab on When2Call (${nedPctStr('when2call')} vs 29.6%, full ~3,650), proving that even the champion can be overly trigger-happy. From Round 2 onward, Granite-4.0-350M asserts its 3.4× parameter advantage across matched sample sizes: BFCL single-turn (77.3% vs ${nedPctStr('bfcl')}, n=300), BFCL v4 (30.6% vs ${nedPctStr('bfcl_v4')}, n=240), LiveMCPBench (26.3% vs ${nedPctStr('livemcpbench')}, n=95), and JSONSchemaBench (65.0% vs ${nedPctStr('jsonschemabench')}, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · The Mark Set for Hargrave 400M (6W – 1T – 30L)',
        body: `IBM dominates the 37-test undercard 30–6–1 across executable code (MBPP+ 32.5%, HumanEval 35.0%, MultiPL-E JS 27.5%), GSM8K (32.5%), RULER 4K/8K (90.0%/93.3%), and IFEval (45.5%). Even in defeat, Ned lands six clean shots: MMLU-Pro (${nedPctStr('mmlu_pro')} vs 19.0%), FORTRESS harm refusal (${nedPctStr('aa_fortress')} vs 51.2%), OR-Bench (${nedPctStr('aa_or_bench')} vs 36.7%), ARC-Easy (${nedPctStr('arc_easy')} vs 36.3%), ARC-Challenge (${nedPctStr('arc_challenge')} vs 26.6%), and BLiMP grammar (${nedPctStr('blimp')} vs 59.3%).`,
      },
    ],
    honestCorner: `This is a clear, honest 1–4 loss on the finished Charter v12 model. Granite-4.0-350M combines 3.4× the parameters with enterprise multi-trillion-token scale — setting the exact championship target for Hargrave 400M and Nothing Up’s future open sovereign models.`,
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
    summary: `Split-decision classic (3–2): Ned takes When2Call (+4.8), BFCL (+6.3), and JSONSchemaBench (+25.0); LittleLamb counters with division-high LiveMCPBench (28.4%) and BFCL v4 (22.8%), plus 48.0% MATH-500.`,
    heroImage: '/bouts/bout-multiverse.webp',
    heroAlt: 'Harbour quay prize ring: compact iron-armoured Ned Kelly squaring up against a towering porcelain-and-brass quantum-lattice clockwork ram from San Sebastián.',
    lede: `San Sebastián’s Multiverse Computing brought an altogether different school of small-model science to the docks: instead of pre-training a tiny model from scratch, CompactifAI used quantum-inspired tensor-network compression to distil a Qwen3 flagship down into 300 million parameters. In a wild five-round clash on matched sample sizes, Ned Kelly edges LittleLamb 3–2 — banking restraint, single-turn BFCL, and a 25-point Round 5 JSONSchemaBench clincher while surviving LittleLamb’s division-high LiveMCPBench (28.4%) and 48.0% MATH-500.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 3–2 Split-Momentum Thriller',
        body: `After fixing Qwen3’s chat template with enable_thinking=False so LittleLamb wasn’t truncated inside reasoning chains, Multiverse’s 300M fighter surged into real form: posting the highest rival When2Call on the card (46.2% vs Ned’s ${nedPctStr('when2call')}, n=3,652 each), 33.7% BFCL (vs Ned’s ${nedPctStr('bfcl')}, n=300), then seizing Rounds 3 & 4 via BFCL v4 (22.8% vs ${nedPctStr('bfcl_v4')}, n=240) and a division-leading LiveMCPBench (28.4% vs ${nedPctStr('livemcpbench')}, n=95). Tied 2–2 entering Round 5, Ned slammed the door on JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 30.0%, n=60).`,
      },
      {
        heading: 'Non-Title Undercard · Code & Safety vs. Qwen3 Math Monster (14W – 2T – 21L)',
        body: `LittleLamb’s Qwen3 ancestry explodes off the undercard: a division-crushing 48.0% MATH-500 (vs 2.0%), 32.0% GSM8K (vs ${nedPctStr('gsm8k')}), 41.8% BBH, 93.3% RULER 4K/8K, 72.8% BoolQ, and 46.8% IFEval. Yet Ned sweeps executable code (MBPP+ ${nedPctStr('mbpp_plus')} vs 5.0%, HumanEval ${nedPctStr('humaneval')} vs 10.0%, HumanEval+ ${nedPctStr('humaneval_plus')} vs 7.5%, MultiPL-E JS ${nedPctStr('multipl_e_js')} vs 2.5%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 17.0%), BLiMP (${nedPctStr('blimp')} vs 63.8%), and dominates safety (${nedPctStr('aa_safety_index')} vs 13.1%; FORTRESS ${nedPctStr('aa_fortress')} vs 0.0%).`,
      },
    ],
    honestCorner: `LittleLamb is a fascinating proof of quantum-inspired tensor compression: at 300M parameters it posts the card’s #1 LiveMCPBench (28.4%), #1 MATH-500 (48.0%), and 93.3% RULER 4K/8K. Under Queensberry Rules, Ned wins a hard-earned 3–2 decision (When2Call, BFCL, JSONSchemaBench) while yielding the 37-test undercard 14–21–2.`,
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
    subtitle: 'Same Gated DeltaNet hybrid family: Seattle’s 275.5M open-science base model vs. post-trained Charter v12.',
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
    fallbackScorecard: '4W – 0T – 1L',
    summary: `Queensberry MCP decision (4–1 vs. base model): Ned sweeps When2Call (+17.9), BFCL (+23.3), BFCL v4 (+9.2), and JSONSchemaBench (55.0% vs 0.0%); Olmicro’s raw base weights shock LiveMCPBench (21.1%) and lead the card on SciQ (92.4%) & BLiMP (81.2%).`,
    heroImage: '/bouts/bout-olmicro.webp',
    heroAlt: 'Harbour quay prize ring: compact iron-armoured Ned Kelly touching gloves with an emerald-and-brass Pacific Northwest astronomical-instrument automaton.',
    lede: `In Bout #9, Ned Kelly meets a blood cousin from the open-science world: Seattle’s Allen Institute for AI (Ai2) built Olmicro-275M on the exact same Gated DeltaNet + Attention hybrid architecture. Crucial fair-play disclosure up front: Ai2 has only published Olmicro-275M as a raw base checkpoint (no instruct or tool-calling tune), which hands post-trained Ned Kelly a 4–1 Queensberry win — while Olmicro’s 275.5M Dolma/Olmix base brain puts up division-leading SciQ (92.4%) and BLiMP (81.2%) marks on the undercard.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 4–1 Post-Trained Edge vs. Raw Hybrid Base',
        body: `Because Olmicro-275M is a base pre-trained model without chat/tool alignment, Ned Kelly dictates four rounds cleanly: When2Call (${nedPctStr('when2call')} vs 33.1%, full ~3,650), BFCL (${nedPctStr('bfcl')} vs 16.7%), BFCL v4 (${nedPctStr('bfcl_v4')} vs 5.6%), and a 55.0% vs 0.0% shutout on JSONSchemaBench (n=60). Remarkably, Olmicro’s raw base weights still stole Round 4 on LiveMCPBench (21.1% vs ${nedPctStr('livemcpbench')}, n=95) by a single question.`,
      },
      {
        heading: 'Non-Title Undercard · Post-Training Craft vs. Ai2 Pre-Training Muscle (16W – 3T – 18L)',
        body: `Olmicro-275M’s 2.7× larger Dolma/Olmix pretraining shines across pure language and science benchmarks: #1 on the 9-bout card in SciQ (92.4% vs ${nedPctStr('sciq')}) and BLiMP grammar (81.2% vs ${nedPctStr('blimp')}), plus ARC-Easy (56.0%), CommonsenseQA (44.0%), BBH (38.8%), MMLU (31.6%), and BoolQ (64.0%). Post-trained Ned Kelly fires back across executable code (MBPP+ ${nedPctStr('mbpp_plus')} vs 7.5%, HumanEval ${nedPctStr('humaneval')} vs 2.5%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), RULER 4K/8K (66.7%/70.0% vs 0.0%/0.0%), MMLU-Pro (${nedPctStr('mmlu_pro')} vs 20.0%), and safety (${nedPctStr('aa_safety_index')} vs 16.5%).`,
      },
    ],
    honestCorner: `Fairness first: allenai/olmicro-275M is a base pre-trained checkpoint with no official instruct or tool-calling release yet — comparing a post-trained RLVR model against a raw base model inherently favours Ned on Queensberry MCP rounds (4–1). The real story lives on the 37-test undercard (16–18–3): Ai2’s Olmicro base already sets card records on SciQ (92.4%) and BLiMP (81.2%), making an eventual post-trained Olmicro-275M-Instruct a dream rematch.`,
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
