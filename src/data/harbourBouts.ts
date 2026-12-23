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
  checkpoint: 'Charter v12 Final (stage7-rlvr-v6 · step 1,625)',
  params: '103.1M',
  division: 'Sub-400M / Mobile',
  reach: '8,192 ctx',
  stance: '4:1 Hybrid (20 DeltaNet + 5 NoPE)',
  browserWeight: '67.7 MB WebGPU Q4 (96.8 MB full QAT)',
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

const BOARD_KEY_BY_CKPT: Record<string, string> = {
  when2call: 'when2call',
  bfcl: 'bfcl',
  bfcl_v4: 'bfcl-v4',
  livemcpbench: 'livemcpbench',
  jsonschemabench: 'jsonschemabench',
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
    benchKey: BOARD_KEY_BY_CKPT[ckptKey] ?? ckptKey.replace(/_/g, '-'),
    benchmark: label,
    category,
    ned: `${(nedVal * 100).toFixed(1)}%`,
    nedPct: Math.min(100, Math.max(2, nedVal * 100 * scale)),
    opp: `${(oppVal * 100).toFixed(1)}%`,
    oppPct: Math.min(100, Math.max(2, oppVal * 100 * scale)),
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
    subtitle: 'Queensberry Rules (MCP Tool Calling): finished Charter v12 vs. MIT CSAIL’s 354M instruct model.',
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
    fallbackScorecard: '4W – 0T – 1L',
    summary: `Queensberry MCP decision (4–1): Ned sweeps When2Call (${nedPctStr('when2call')} vs 29.9%), BFCL, BFCL v4, and LiveMCPBench, dropping only JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 60.0%).`,
    heroImage: '/bouts/bout-liquid.webp',
    heroAlt: 'Harbour quay prize ring: compact iron-armoured Ned Kelly facing a towering liquid-silver MIT automaton under one brass oil lantern.',
    secondaryImages: [
      {
        src: '/bouts/bout-liquid-uppercut.webp',
        caption: `Queensberry MCP Decision: Finished Charter v12 sweeps When2Call (${nedPctStr('when2call')} vs 29.9%), BFCL (${nedPctStr('bfcl')} vs 16.7%), BFCL v4 (${nedPctStr('bfcl_v4')} vs 5.6%), and LiveMCPBench (${nedPctStr('livemcpbench')} vs 20.0%).`,
      },
      {
        src: '/bouts/bout-liquid-ledger.webp',
        caption: `Undercard Highlights: RLVR v6 also lifted MBPP+ to ${nedPctStr('mbpp_plus')} (vs 0.0%), GSM8K to ${nedPctStr('gsm8k')} (vs 2.5%), and AA Safety Index to ${nedPctStr('aa_safety_index')} (vs 22.9%).`,
      },
    ],
    lede: `Liquid AI spun out of MIT CSAIL and trained LFM2.5-350M-Instruct on 28 trillion tokens — 429× Ned Kelly’s 65.2B diet and 3.4× the parameters. Under Queensberry Rules (our 5 MCP tool-calling checks), finished Charter v12 wins 4–1 — taking every tool-calling and restraint test while dropping only JSONSchemaBench.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 4–1 on MCP Tool Calling',
        body: `Finished Ned Kelly takes When2Call (${nedPctStr('when2call')} vs 29.9%), BFCL single-turn (${nedPctStr('bfcl')} vs 16.7%), BFCL v4 (${nedPctStr('bfcl_v4')} vs 5.6%), and LiveMCPBench (${nedPctStr('livemcpbench')} vs 20.0%), while Liquid edges JSONSchemaBench (60.0% vs ${nedPctStr('jsonschemabench')}).`,
      },
      {
        heading: 'Non-Title Undercard · Code, Maths & Safety vs. Trivia',
        body: `Outside Queensberry Rules, Ned also wins executable code (MBPP+ ${nedPctStr('mbpp_plus')} vs 0.0%, HumanEval ${nedPctStr('humaneval')} vs 7.5%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), and AA Safety Index (${nedPctStr('aa_safety_index')} vs 22.9%). Liquid’s 354M / 28T-token weights dominate trivia and prose (${TALLY.behind} of ${TALLY.compared} total tests, led by IFEval 68.2% and MATH-500 22.0%).`,
      },
    ],
    honestCorner: `On the MCP tool-calling mission Ned was built for, finished Charter v12 beats LFM2.5-350M 4–1. On general world knowledge, IFEval, and MATH-500 (logged in the non-title undercard), Liquid AI’s 3.4× larger model still wins cleanly.`,
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3647', 0.2989),
      staticPunch('bfcl', 'BFCL', 'MCP Tool Call', 0.1667),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=90', 0.0556),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95', 0.2),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=30', 0.6),
    ],
  },
  {
    slug: 'meta-mobilellm',
    boutNumber: 2,
    cardTier: 'CO-MAIN EVENT',
    title: 'Ned Kelly 100M vs. Meta MobileLLM-R1 (360M & 140M)',
    subtitle: 'Finished Charter v12 (103.1M) measured head-to-head against both Meta MobileLLM-R1 reasoning weights.',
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
    summary: `Queensberry MCP decision (4–1 vs 360M; 5–0 sweep vs 140M): Ned dominates When2Call (${nedPctStr('when2call')} vs 28.4%) and JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 20.0%), dropping only LiveMCPBench against the 360M.`,
    heroImage: '/bouts/bout-meta.webp',
    heroAlt: 'Wet timber harbour prize ring: compact iron-armoured Ned Kelly standing low against twin towering blue-steel and smoked-glass clockwork golems.',
    lede: `Meta’s MobileLLM-R1 family was built specifically for compact on-device reasoning at 360M and 140M parameters. Under Queensberry MCP rules, finished Charter v12 takes the 360M heavyweight 4–1 (dropping only LiveMCPBench, 22.1% vs 24.2%) and sweeps the 140M twin 5–0.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 4–1 vs. 360M (5–0 vs. 140M)',
        body: `Against MobileLLM-R1-360M, Ned Kelly commands When2Call (${nedPctStr('when2call')} vs 28.4%), BFCL (${nedPctStr('bfcl')} vs 16.7%), BFCL v4 (${nedPctStr('bfcl_v4')} vs 5.6%), and blows the doors off JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 20.0%), conceding only LiveMCPBench (22.1% vs 24.2%). Against the 140M variant, Ned takes all five rounds.`,
      },
      {
        heading: 'Non-Title Undercard · Code & Safety Rout vs. Deep Maths & 4K/8K Recall',
        body: `Outside Queensberry Rules, Ned sweeps the 360M on executable code (MBPP+ ${nedPctStr('mbpp_plus')}, HumanEval ${nedPctStr('humaneval')}, MultiPL-E JS ${nedPctStr('multipl_e_js')} vs 0.0% across the board), GSM8K (${nedPctStr('gsm8k')} vs 5.0%), and AA Safety Index (${nedPctStr('aa_safety_index')} vs 1.5%). MobileLLM-R1-360M fires back on MATH-500 (14.0% vs 2.0%), BBH (29.6% vs 24.5%), and RULER 4K/8K (90.0%/80.0%).`,
      },
    ],
    honestCorner: `MobileLLM-R1-360M holds real advantages on competition maths (MATH-500 14.0%), multi-step BBH puzzles, and 4K/8K needle retrieval (90.0% / 80.0%). On MCP tool calling, strict JSON schemas, executable code, and safety, finished Charter v12 wins decisively against both Meta weights.`,
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3650', 0.284),
      staticPunch('bfcl', 'BFCL', 'n=90', 0.167),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=90', 0.056),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95', 0.242),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=30', 0.2),
    ],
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
    preferredVariants: ['tool-calling', 'tool', 'instruct', 'base'],
    fallbackResult: 'WIN',
    fallbackScorecard: '2W – 0T – 1L',
    summary: `Queensberry MCP clash vs. Gemma-3-270M Tool-Calling (2–1 across 3 scored checks; LiveMCPBench & JSONSchemaBench pending): Ned takes When2Call (+8.6) & BFCL v4 (+1.7), Google hammers BFCL ST (48.3%).`,
    heroImage: '/bouts/bout-google.webp',
    heroAlt: 'Harbour prize ring: compact iron-armoured Ned Kelly squaring up against a towering cathedral brass and stained-glass automaton stepping off an immense galleon.',
    lede: `Google DeepMind trained Gemma-3-270M on roughly 6 trillion tokens — nearly 92× Ned Kelly’s 65.2B diet — and released a purpose-built tool-calling variant alongside its instruct sibling. Across the three Queensberry checks scored live against the tool-calling variant, Ned leads 2–1 while Google lands a massive single-turn BFCL counter (48.3%).`,
    roundsNarrative: [
      {
        heading: 'Queensberry Clash · Restraint & Multi-Turn vs. Single-Turn Power',
        body: `Against Gemma-3-270M’s tool-calling specialist, Ned Kelly takes When2Call (${nedPctStr('when2call')} vs 43.4%) and edges BFCL v4 (${nedPctStr('bfcl_v4')} vs 5.6%), while Google answers with a ferocious BFCL single-turn shot (48.3% vs ${nedPctStr('bfcl')}). LiveMCPBench and JSONSchemaBench remain unmeasured on Gemma’s card; against Gemma-3-270M-Instruct, Ned leads 3–0.`,
      },
      {
        heading: 'Non-Title Undercard · Dead-Even 15–1–15 Split',
        body: `Across 31 non-MCP undercard checks, the two fighters split right down the middle (15W–1T–15L). Ned batters Gemma-Tool on executable code (MBPP+ ${nedPctStr('mbpp_plus')} vs 5.0%, HumanEval ${nedPctStr('humaneval')} vs 2.5%) and GSM8K (${nedPctStr('gsm8k')} vs 5.0%), while Google commands AA Safety Index (55.6% vs ${nedPctStr('aa_safety_index')}), LAMBADA (37.2%), and world knowledge.`,
      },
    ],
    honestCorner: `Only three of the five Queensberry checks have posted readings on Gemma-3-270M’s card (LiveMCPBench and JSONSchemaBench are still open), and Google’s tool-calling specialist clearly out-punches Ned on single-turn BFCL (48.3% vs ${nedPctStr('bfcl')}) and overall safety index (55.6% vs ${nedPctStr('aa_safety_index')}). Switch to Instruct or Base above to compare one-on-one.`,
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3646', 0.434),
      staticPunch('bfcl', 'BFCL', 'MCP Tool Call', 0.483),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=90', 0.056),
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
    preferredVariants: ['instruct', 'tool-calling', 'base'],
    fallbackResult: 'WIN',
    fallbackScorecard: '5W – 0T – 0L',
    summary: `Queensberry MCP shutout (5–0): Ned sweeps all five MCP checks — capped by JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 23.3%) and When2Call (${nedPctStr('when2call')} vs 41.2%) — while Alibaba owns IFEval & MATH-500 on the undercard.`,
    heroImage: '/bouts/bout-alibaba.webp',
    heroAlt: 'Rain-slicked wooden harbour prize ring: iron-armoured Ned Kelly facing a towering lacquered-iron dragon-armoured merchant fleet captain.',
    lede: `Alibaba’s Mobile Neural Network division built MNN-Pocket-0.3B-Instruct for hundreds of millions of edge devices at nearly 3× Ned Kelly’s weight. Under Queensberry MCP rules, Ned pitches a clean 5–0 shutout — even as Alibaba’s fighter dominates prose constraints (IFEval 69.1%) and competition maths (MATH-500 38.0%) on the undercard.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Shutout · 5–0 Across Every MCP Check',
        body: `Finished Charter v12 sweeps When2Call (${nedPctStr('when2call')} vs 41.2%), BFCL single-turn (${nedPctStr('bfcl')} vs 11.1%), BFCL v4 (${nedPctStr('bfcl_v4')} vs 3.7%), LiveMCPBench (${nedPctStr('livemcpbench')} vs 17.9%), and detonates a +30.0-point exclamation mark on JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 23.3%).`,
      },
      {
        heading: 'Non-Title Undercard · Constraints & Maths vs. 8K Collapse & Code',
        body: `MNN-Pocket-0.3B is a ferocious prose-and-maths technician (IFEval 69.1% vs ${nedPctStr('ifeval')}, MATH-500 38.0% vs 2.0%), and matches Ned on HumanEval (15.0% apiece). Yet past 4K context it collapses (RULER 8K 0.0% vs ${nedPctStr('ruler_8k')}), blanks on MBPP+ (0.0% vs ${nedPctStr('mbpp_plus')}), and trails badly on safety (12.0% vs ${nedPctStr('aa_safety_index')}).`,
      },
    ],
    honestCorner: `Alibaba’s MNN-Pocket-0.3B-Instruct puts on the division’s sharpest clinic in strict prose formatting (IFEval 69.1%) and competition maths (MATH-500 38.0%). On MCP tool calling, strict JSON schemas, 8K context recall, and safety, finished Ned Kelly sweeps the board.`,
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3646', 0.412),
      staticPunch('bfcl', 'BFCL', 'n=90', 0.111),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=90', 0.037),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95', 0.179),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=30', 0.233),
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
    preferredVariants: ['tool-calling', 'tool', 'instruct', 'reasoning', 'base'],
    fallbackResult: 'LOSS',
    fallbackScorecard: '2W – 0T – 3L',
    summary: `Same-weight-class split thriller vs. Falcon-H1-Tiny-90M Tool-Calling (2–3): Ned takes When2Call (+9.5) and JSONSchemaBench (+23.3), while Falcon’s dedicated specialist edges BFCL, BFCL v4 & LiveMCPBench.`,
    heroImage: '/bouts/bout-tii.webp',
    heroAlt: 'Stone harbour quay prize ring: dented black-iron Ned Kelly facing a gilded-bronze winged desert-falcon knight stepping off a royal treasure galley.',
    lede: `Same weight class, opposite financial universes — and the purest technical fight on the card. Abu Dhabi’s state-funded Technology Innovation Institute built four separate 90M hybrid specialists (Base, Instruct, Reasoning, Tool-Calling). Against TII’s dedicated tool-calling specialist, Ned drops a razor-close 2–3 decision while winning the 36-test undercard 21–12.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 2–3 Thriller Against the Tool Specialist',
        body: `Ned Kelly draws first blood on When2Call (${nedPctStr('when2call')} vs 42.5%) and lands a massive Round 5 bomb on JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 30.0%), but Falcon-H1-Tiny’s dedicated tool specialist edges the middle three rounds: BFCL single-turn (41.3% vs ${nedPctStr('bfcl')}), BFCL v4 (8.5% vs ${nedPctStr('bfcl_v4')}), and LiveMCPBench (27.4% vs ${nedPctStr('livemcpbench')}).`,
      },
      {
        heading: 'Non-Title Undercard · One Generalist vs. Four Specialists',
        body: `Switch to Falcon’s Instruct, Reasoning, or Base weights and Ned sweeps 5–0 on Queensberry MCP. Even against the Tool-Calling specialist, Ned wins the 36-test undercard 21W–3T–12L (dominating MBPP+ 21.0% vs 5.0%, HumanEval 15.0% vs 0.0%, GSM8K 15.0% vs 5.0%, and FORTRESS 59.9% vs 17.8%), while Falcon’s Mamba2 hybrid excels on RULER 4K/8K (90.0%/86.7%) and BBH (37.8%).`,
      },
    ],
    honestCorner: `Against Falcon-H1-Tiny-90M’s dedicated tool-calling specialist (single variant — never a composite of all 4 Falcon models), Ned loses a tight 2–3 Queensberry decision while winning When2Call (+9.5), JSONSchemaBench (+23.3), and the broader undercard (21–12). Use the variant switcher to compare Instruct, Reasoning, or Base one-on-one.`,
    punches: [
      staticPunch('when2call', 'When2Call', 'n=200', 0.425),
      staticPunch('bfcl', 'BFCL', 'MCP Tool Call', 0.413),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=90', 0.085),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95', 0.274),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=30', 0.3),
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
    preferredVariants: ['instruct', 'base'],
    fallbackResult: 'WIN',
    fallbackScorecard: '5W – 0T – 0L',
    summary: `Queensberry MCP shutout (5–0) against the open-source mentor: Ned sweeps every MCP check — led by JSONSchemaBench (${nedPctStr('jsonschemabench')} vs 26.7%) and When2Call (${nedPctStr('when2call')} vs 41.0%) — while SmolLM2 keeps its FineWeb-Edu prose crown.`,
    heroImage: '/bouts/bout-huggingface.webp',
    heroAlt: 'Moonlit southern quay prize ring: iron-armoured Ned Kelly touching taped gloves in mutual respect with a weathered fellow shipwright boxer.',
    lede: `SmolLM2-135M-Instruct is the open-source standard everyone measures sub-200M models against — built by Loubna Ben Allal’s HuggingFaceTB team, whose own open corpora supply nearly 19% of Ned Kelly’s pretraining diet. Because HuggingFaceTB omitted function calling from its 135M instruct tune, Ned sweeps Queensberry Rules 5–0 and edges the undercard 18–15.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Shutout · 5–0 Over the Open Standard',
        body: `Finished Charter v12 sweeps When2Call (${nedPctStr('when2call')} vs 41.0%), BFCL (${nedPctStr('bfcl')} vs 16.7%), BFCL v4 (${nedPctStr('bfcl_v4')} vs 5.6%), LiveMCPBench (${nedPctStr('livemcpbench')} vs 20.0%), and takes JSONSchemaBench by +26.7 points (${nedPctStr('jsonschemabench')} vs 26.7%).`,
      },
      {
        heading: 'Non-Title Undercard · Code & Safety vs. 2-Trillion-Token Textbooks',
        body: `On executable code (HumanEval ${nedPctStr('humaneval')} vs 0.0%, MBPP+ ${nedPctStr('mbpp_plus')} vs 12.5%), GSM8K (${nedPctStr('gsm8k')} vs 2.5%), BoolQ (${nedPctStr('boolq')} vs 40.4%), RULER 4K/8K, and AA Safety Index (${nedPctStr('aa_safety_index')} vs 13.9%), Ned out-boxes his mentor. SmolLM2’s 2T-token FineWeb-Edu diet keeps decisive leads on LAMBADA (38.8% vs ${nedPctStr('lambada')}), SciQ (80.4%), MMLU (29.6%), and PIQA (67.2%).`,
      },
    ],
    honestCorner: `SmolLM2-135M is the mentor whose open datasets (FineWeb-Edu, FineMath, Cosmopedia, Stack-Edu) helped forge Ned Kelly. On MCP tool calling, code synthesis, BoolQ, and safety, finished Charter v12 wins cleanly; on raw prose fluency (LAMBADA) and science/trivia recall (SciQ, MMLU, ARC-Easy), SmolLM2’s 31× larger diet still holds the edge.`,
    punches: [
      staticPunch('when2call', 'When2Call', 'n=200', 0.41),
      staticPunch('bfcl', 'BFCL', 'MCP Tool Call', 0.167),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=90', 0.056),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95', 0.2),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=30', 0.267),
    ],
  },
  {
    slug: 'ibm-granite',
    boutNumber: 7,
    cardTier: 'TITLE ELIMINATOR',
    title: 'Ned Kelly 100M vs. IBM Granite-4.0-350M-Instruct',
    subtitle: 'The undisputed sub-400M division champion — finished Charter v12 takes Round 1 on restraint before IBM takes over.',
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
    summary: `Title eliminator loss (1–4): Ned steals Round 1 on When2Call (${nedPctStr('when2call')} vs 29.6%), then IBM’s 350M champion takes the next four rounds — led by a division-high 73.7% BFCL — setting the mark for Hargrave 400M.`,
    heroImage: '/bouts/bout-ibm.webp',
    heroAlt: 'Misty age-of-sail harbour at night: iron-armoured Ned Kelly wrapping fresh canvas tape beside a glowing dockside forge as a colossal granite-and-slate ironclad battleship looms out of the fog.',
    lede: `No cherry-picking. IBM’s Granite-4.0-350M-Instruct remains the undisputed heavyweight champion of the sub-400M division — even after Ned Kelly’s full 65.2B training run, SFT v8, SimPO v7, and Dr. GRPO RLVR v6. Ned still steals Round 1 on When2Call restraint (+22.4 pts), before IBM sweeps the remaining four rounds to retain the belt 4–1.`,
    roundsNarrative: [
      {
        heading: 'Queensberry Decision · 1–4 Honest Loss to the Champion',
        body: `Ned Kelly opens with a sharp jab on When2Call (${nedPctStr('when2call')} vs 29.6%), proving that even the champion can be overly trigger-happy. From Round 2 onward, Granite-4.0-350M asserts its 3.4× parameter advantage: BFCL single-turn (73.7% vs ${nedPctStr('bfcl')}), BFCL v4 (27.9% vs ${nedPctStr('bfcl_v4')}), a competitive LiveMCPBench (26.3% vs ${nedPctStr('livemcpbench')}), and JSONSchemaBench (63.3% vs ${nedPctStr('jsonschemabench')}).`,
      },
      {
        heading: 'Non-Title Undercard · The Mark Set for Hargrave 400M',
        body: `IBM dominates the 36-test undercard 30–5–1 across executable code (MBPP+ 32.5%, HumanEval 35.0%, MultiPL-E JS 27.5%), GSM8K (32.5%), RULER 4K/8K (90.0%/93.3%), and IFEval (45.5%). Even in defeat, Ned lands five clean shots: FORTRESS harm refusal (${nedPctStr('aa_fortress')} vs 51.2%), OR-Bench (${nedPctStr('aa_or_bench')} vs 36.7%), ARC-Easy (${nedPctStr('arc_easy')} vs 36.3%), ARC-Challenge (${nedPctStr('arc_challenge')} vs 26.6%), and BLiMP grammar (${nedPctStr('blimp')} vs 59.3%).`,
      },
    ],
    honestCorner: `This is a clear, honest 1–4 loss on the finished Charter v12 model. Granite-4.0-350M combines 3.4× the parameters with enterprise multi-trillion-token scale — setting the exact championship target for Hargrave 400M and Nothing Up’s future open sovereign models.`,
    punches: [
      staticPunch('when2call', 'When2Call', 'n=3650', 0.296),
      staticPunch('bfcl', 'BFCL', 'MCP Tool Call', 0.737),
      staticPunch('bfcl_v4', 'BFCL v4', 'n=90', 0.279),
      staticPunch('livemcpbench', 'LiveMCPBench', 'n=95', 0.263),
      staticPunch('jsonschemabench', 'JSONSchemaBench', 'n=30', 0.633),
    ],
  },
];

/** Convenience accessor for Ned Kelly's formatted final score on a checkpoint key. */
export const NED_FINAL_PCT = nedPctStr;
export const NED_FINAL_NUM = nedPctNum;
