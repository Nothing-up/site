// Single Source of Truth (SSOT) for Ned Kelly's open cost/compute verification calculator,
// reconciled Vast.ai stage cost ledger, primary external source ledger, and 60-second fact-check kit.
// Pure TypeScript: zero DOM or React imports so Astro pages, React islands, scripts/sync-press-pack.mjs,
// and `node --test` all import the exact same numbers and formulas.

export const NED_CANONICAL = {
  name: 'Ned Kelly 100M',
  uniqueParams: 102_567_333,
  trainParamsM: 103.1,
  cumulativeTokens: 65_082_000_000,
  cumulativeTokensB: 65.082,
  cumulativeTokensDisplay: '65.1B',
  directUsd: 131.68,
  allInUsd: 229.84,
  rdDeltaUsd: 98.16,
  usdPerBillionTokens: 131.68 / 65.082, // 2.02329369...
  bundleBytes: 64_796_112,
  bundleMb: 64.8,
  defaultFxAudPerUsd: 1.54,
  reference331MParamsM: 331.4,
  measured331MTokPerSec: 74_700, // 0.26892B tok/hr per RTX 5090
  measured331MBTokPerHr: (74_700 * 3600) / 1e9, // 0.26892
  h100Bf16Tflops: 989,
  h100DefaultMfu: 0.45,
  h100DefaultUsdPerGpuHr: 2.8,
  default5090UsdPerGpuHr: 0.5,
  high5090UsdPerGpuHr: 0.65,
  nedAllInRatio: 229.84 / 131.68, // ~1.7454×
  embargoDateAedt: 'Tuesday 12 January 2027, 6:00 AM AEDT',
  embargoDateUtc: 'Monday 11 January 2027, 19:00 UTC',
  hfRepo: 'nothing-up/ned-kelly-100m',
  queensberryRecord: '9W–0D–0L (36/45 rounds)',
  hardwareSummary: '1–4× rented Vast.ai RTX 5090s (4× S1–S4, 1× S5–S6, 2× S7)',
} as const;

export type PricingModelId = 'measured_333m_5090' | 'linear_ned_103m' | 'cloud_h100' | 'custom';

export type CurrencyCode = 'USD' | 'AUD';

export interface PricingModelMeta {
  id: PricingModelId;
  label: string;
  shortLabel: string;
  summary: string;
  defaultUsdPerGpuHr: number;
  formulaLabel: string;
}

export const PRICING_MODELS: readonly PricingModelMeta[] = [
  {
    id: 'measured_333m_5090',
    label: 'Conservative 333M RTX 5090 MFU (Recommended)',
    shortLabel: '333M 5090 MFU',
    summary:
      'Anchored to Nothing Up’s measured 74,700 tok/s per RTX 5090 at 331.4M params (0.26892B tok/hr), scaled linearly by N / 331.4.',
    defaultUsdPerGpuHr: 0.5,
    formulaLabel: 'GPU-hrs = D_B × (N_M / 331.4) ÷ (tok/s × 3600 / 1e9)',
  },
  {
    id: 'linear_ned_103m',
    label: 'Strict Linear Ned Kelly 103M Rate',
    shortLabel: 'Ned 103M Rate',
    summary:
      'Scales Ned Kelly’s actual measured US$2.0233/B tokens at 103.1M directly by (N_M / 103.1) × D_B.',
    defaultUsdPerGpuHr: 0.5,
    formulaLabel: 'Cost = (N_M / 103.1) × D_B × (131.68 / 65.082) × overhead',
  },
  {
    id: 'cloud_h100',
    label: 'Enterprise H100 SXM Cloud Reference',
    shortLabel: 'H100 SXM Cloud',
    summary:
      'First-principles 6·N·D FLOPs on 989 TFLOPS BF16 H100 SXM at 45% MFU, billed at US$2.80/GPU-hr (editable).',
    defaultUsdPerGpuHr: 2.8,
    formulaLabel: 'GPU-hrs = (6 × N × D) ÷ (989e12 × 0.45 × 3600)',
  },
  {
    id: 'custom',
    label: 'Custom Parameters',
    shortLabel: 'Custom',
    summary:
      'Edit effective RTX 5090 throughput at 331.4M, GPU hourly rate, and overhead multiplier freely.',
    defaultUsdPerGpuHr: 0.5,
    formulaLabel: 'GPU-hrs = D_B × (N_M / 331.4) ÷ (custom_tok/s × 3600 / 1e9)',
  },
] as const;

export const OVERHEAD_PRESETS: readonly { value: number; label: string; detail: string }[] = [
  { value: 1.0, label: '1.0× Bare', detail: 'One clean pretraining pass, zero R&D or retries' },
  { value: 1.75, label: '1.75× Ned ratio', detail: 'Matches Ned Kelly’s actual all-in / direct ratio (US$229.84 / US$131.68)' },
  { value: 3.0, label: '3.0× Corp R&D', detail: 'Illustrative corporate lab multiplier (ablations, failed runs, evals)' },
] as const;

export interface PrimarySourceLink {
  label: string;
  href: string;
  kind: 'huggingface' | 'arxiv' | 'receipt' | 'code' | 'site';
}

export interface RivalCostEntry {
  rank: number;
  slug: string;
  boutNumber: number;
  top5: boolean;
  name: string;
  lab: string;
  paramsM: number;
  upstreamParamsM?: number;
  upstreamLabel?: string;
  paramsDisplay: string;
  tokensTrillions: number | null;
  tokensHighTrillions?: number;
  tokensDisplay: string;
  tokensNote: string;
  scorecard: string;
  architecture: string;
  spotFloorCaveat?: string;
  sources: PrimarySourceLink[];
}

export const RIVAL_COST_LEDGER: readonly RivalCostEntry[] = [
  {
    rank: 1,
    slug: 'ibm-granite',
    boutNumber: 7,
    top5: true,
    name: 'IBM Granite-4.0-350M-Instruct',
    lab: 'IBM Research',
    paramsM: 350,
    paramsDisplay: '350M (3.4×)',
    tokensTrillions: 15.0,
    tokensDisplay: '15.0T',
    tokensNote: '10T + 2T + 2T + 0.5T stages (~15T published)',
    scorecard: 'Ned 3W–0T–2L',
    architecture: 'Dense GQA Transformer (28/28 full attention)',
    sources: [
      { label: 'HF Model Card', href: 'https://huggingface.co/ibm-granite/granite-4.0-350m', kind: 'huggingface' },
    ],
  },
  {
    rank: 2,
    slug: 'liquid-ai',
    boutNumber: 1,
    top5: true,
    name: 'Liquid AI LFM2.5-350M-Instruct',
    lab: 'Liquid AI (MIT CSAIL)',
    paramsM: 354,
    paramsDisplay: '354M (3.4×)',
    tokensTrillions: 28.0,
    tokensDisplay: '28.0T',
    tokensNote: 'Extended from 10T LFM2 base to 28T total tokens',
    scorecard: 'Ned 3W–0T–2L',
    architecture: 'Liquid Hybrid (short conv + GQA)',
    sources: [
      { label: 'HF Model Card', href: 'https://huggingface.co/LiquidAI/LFM2.5-350M', kind: 'huggingface' },
    ],
  },
  {
    rank: 3,
    slug: 'google-gemma',
    boutNumber: 3,
    top5: true,
    name: 'Google FunctionGemma-270M',
    lab: 'Google DeepMind',
    paramsM: 270,
    paramsDisplay: '270M (2.6×)',
    tokensTrillions: 6.0,
    tokensDisplay: '6.0T',
    tokensNote: 'gemma-3-270m base pretraining diet',
    scorecard: 'Ned 3W–0T–2L (5–0 vs @instruct)',
    architecture: 'Dense GQA Transformer (Gemma 3)',
    sources: [
      { label: 'HF Base Repo', href: 'https://huggingface.co/google/gemma-3-270m', kind: 'huggingface' },
      { label: 'HF FunctionGemma', href: 'https://huggingface.co/google/functiongemma-270m-it', kind: 'huggingface' },
      { label: 'Gemma 3 Paper', href: 'https://arxiv.org/abs/2503.19786', kind: 'arxiv' },
    ],
  },
  {
    rank: 4,
    slug: 'multiverse-littlelamb',
    boutNumber: 8,
    top5: true,
    name: 'Multiverse LittleLamb',
    lab: 'Multiverse Computing (CompactifAI)',
    paramsM: 300,
    upstreamParamsM: 600,
    upstreamLabel: 'Qwen3-0.6B upstream',
    paramsDisplay: '300M (from 600M Qwen3)',
    tokensTrillions: 36.0,
    tokensDisplay: '36.0T',
    tokensNote: 'Upstream Qwen3-0.6B pretraining corpus (toggle 300M vs 600M)',
    scorecard: 'Ned 3W–0T–2L',
    architecture: 'Tensor-network compressed Qwen3-0.6B',
    spotFloorCaveat: 'Compressed from 600M Qwen3-0.6B pretrained on 36T tokens; toggle upstream base to include full pretraining FLOPs.',
    sources: [
      { label: 'HF LittleLamb', href: 'https://huggingface.co/MultiverseComputingCAI/LittleLamb', kind: 'huggingface' },
      { label: 'HF Qwen3-0.6B', href: 'https://huggingface.co/Qwen/Qwen3-0.6B', kind: 'huggingface' },
      { label: 'Qwen3 Paper', href: 'https://arxiv.org/abs/2505.09388', kind: 'arxiv' },
    ],
  },
  {
    rank: 5,
    slug: 'meta-mobilellm',
    boutNumber: 2,
    top5: true,
    name: 'Meta MobileLLM-R1-360M',
    lab: 'Meta Reality Labs / FAIR',
    paramsM: 360,
    paramsDisplay: '360M (3.5×)',
    tokensTrillions: 4.2,
    tokensDisplay: '4.2T',
    tokensNote: '2T unique tokens + Llama teacher distillation (excl. teacher cost)',
    scorecard: 'Ned 5W–0T–0L',
    architecture: 'Sub-billion reasoning Transformer',
    spotFloorCaveat: 'Excludes upstream Llama teacher generation & distillation compute.',
    sources: [
      { label: 'HF Model Card', href: 'https://huggingface.co/facebook/MobileLLM-R1-360M', kind: 'huggingface' },
      { label: 'MobileLLM-R1 Paper', href: 'https://arxiv.org/abs/2509.24945', kind: 'arxiv' },
    ],
  },
  {
    rank: 6,
    slug: 'alibaba-mnn',
    boutNumber: 4,
    top5: false,
    name: 'Alibaba MNN-Pocket-0.3B-Instruct',
    lab: 'Alibaba MNN',
    paramsM: 300,
    paramsDisplay: '300M (2.9×)',
    tokensTrillions: 4.1,
    tokensDisplay: '4.1T',
    tokensNote: 'Published multi-stage corporate pretraining diet',
    scorecard: 'Ned 5W–0T–0L',
    architecture: 'Edge-optimised Transformer',
    sources: [
      { label: 'HF Model Card', href: 'https://huggingface.co/taobao-mnn/MNN-Pocket-0.3B-Instruct', kind: 'huggingface' },
      { label: 'Tech Report', href: 'https://arxiv.org/abs/2611.12311', kind: 'arxiv' },
    ],
  },
  {
    rank: 7,
    slug: 'huggingface-smollm2',
    boutNumber: 6,
    top5: false,
    name: 'HF SmolLM2-135M-Instruct',
    lab: 'HuggingFaceTB',
    paramsM: 135,
    paramsDisplay: '135M (1.3×)',
    tokensTrillions: 2.0,
    tokensDisplay: '2.0T',
    tokensNote: 'FineWeb-Edu, FineMath, Cosmopedia, Stack-Edu',
    scorecard: 'Ned 5W–0T–0L',
    architecture: 'Dense Llama-style Transformer',
    sources: [
      { label: 'HF Model Card', href: 'https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct', kind: 'huggingface' },
      { label: 'SmolLM2 Paper', href: 'https://arxiv.org/abs/2502.02737', kind: 'arxiv' },
    ],
  },
  {
    rank: 8,
    slug: 'tii-falcon',
    boutNumber: 5,
    top5: false,
    name: 'TII Falcon-H1-Tiny-90M',
    lab: 'Technology Innovation Institute (UAE)',
    paramsM: 90,
    paramsDisplay: '90M (0.9×)',
    tokensTrillions: 0.32,
    tokensHighTrillions: 0.9,
    tokensDisplay: '~0.32T–0.90T',
    tokensNote: 'Multi-epoch specialist track (range disclosed; low end used in default sum)',
    scorecard: 'Ned 3W–0T–2L (@tool-calling)',
    architecture: 'Parallel Mamba-2 + Attention hybrid',
    sources: [
      { label: 'HF Tool Variant', href: 'https://huggingface.co/tiiuae/Falcon-H1-Tiny-Tool-90M', kind: 'huggingface' },
    ],
  },
  {
    rank: 9,
    slug: 'allenai-olmicro',
    boutNumber: 9,
    top5: false,
    name: 'AllenAI Olmicro-275M (Base)',
    lab: 'Allen Institute for AI (Ai2)',
    paramsM: 275.5,
    paramsDisplay: '275.5M (2.7×)',
    tokensTrillions: null,
    tokensDisplay: 'Undisclosed',
    tokensNote: 'Trillion-scale open pretraining (raw base only; enter custom T to model)',
    scorecard: 'Ned 5W–0T–0L (vs raw base)',
    architecture: 'Gated DeltaNet + Attention hybrid',
    spotFloorCaveat: 'Marked N/A because exact pretraining token count is unpublished.',
    sources: [
      { label: 'HF Base Repo', href: 'https://huggingface.co/allenai/olmicro-275m-base', kind: 'huggingface' },
    ],
  },
] as const;

export interface CalculatorOptions {
  model: PricingModelId;
  usdPerGpuHr: number;
  overheadMultiplier: number;
  effectiveTokPerSecAt331M?: number;
  h100Mfu?: number;
  littleLambMode?: '300m' | '600m';
  customTokensBySlug?: Record<string, number>;
}

export interface RivalCostEstimate {
  paramsM: number;
  tokensTrillions: number | null;
  flops: number | null;
  gpuHours: number | null;
  costUsd: number | null;
  costUsdHigh: number | null;
  multipleOfNedDirect: number | null;
  multipleOfNedAllIn: number | null;
}

export function computeSingleRunCost(
  paramsM: number,
  tokensTrillions: number,
  opts: CalculatorOptions,
): { flops: number; gpuHours: number; costUsd: number } {
  const tokensB = tokensTrillions * 1000;
  const flops = 6 * (paramsM * 1e6) * (tokensB * 1e9);
  const overhead = Math.max(0.1, opts.overheadMultiplier);

  if (opts.model === 'linear_ned_103m') {
    const costUsd = (paramsM / NED_CANONICAL.trainParamsM) * tokensB * NED_CANONICAL.usdPerBillionTokens * overhead;
    const nedPerGpuBTokPerHr = (100_000 * 3600) / 1e9; // 0.36B tok/hr/GPU at 103.1M (400k tok/s / 4x 5090)
    const gpuHours = (tokensB * (paramsM / NED_CANONICAL.trainParamsM)) / nedPerGpuBTokPerHr;
    return { flops, gpuHours, costUsd };
  }

  if (opts.model === 'cloud_h100') {
    const mfu = Math.max(0.05, Math.min(1, opts.h100Mfu ?? NED_CANONICAL.h100DefaultMfu));
    const gpuHours = flops / (NED_CANONICAL.h100Bf16Tflops * 1e12 * mfu * 3600);
    const costUsd = gpuHours * opts.usdPerGpuHr * overhead;
    return { flops, gpuHours, costUsd };
  }

  // measured_333m_5090 and custom
  const tokPerSecAt331 = Math.max(1000, opts.effectiveTokPerSecAt331M ?? NED_CANONICAL.measured331MTokPerSec);
  const bTokPerHrAt331 = (tokPerSecAt331 * 3600) / 1e9;
  const gpuHours = (tokensB * (paramsM / NED_CANONICAL.reference331MParamsM)) / bTokPerHrAt331;
  const costUsd = gpuHours * opts.usdPerGpuHr * overhead;
  return { flops, gpuHours, costUsd };
}

export function estimateRivalCost(rival: RivalCostEntry, opts: CalculatorOptions): RivalCostEstimate {
  const useUpstream = rival.slug === 'multiverse-littlelamb' && opts.littleLambMode === '600m' && rival.upstreamParamsM != null;
  const paramsM = useUpstream ? rival.upstreamParamsM! : rival.paramsM;
  const overrideT = opts.customTokensBySlug?.[rival.slug];
  const tokensTrillions =
    overrideT != null && Number.isFinite(overrideT) && overrideT > 0 ? overrideT : rival.tokensTrillions;

  if (tokensTrillions == null) {
    return {
      paramsM,
      tokensTrillions: null,
      flops: null,
      gpuHours: null,
      costUsd: null,
      costUsdHigh: null,
      multipleOfNedDirect: null,
      multipleOfNedAllIn: null,
    };
  }

  const base = computeSingleRunCost(paramsM, tokensTrillions, opts);
  const high =
    overrideT == null && rival.tokensHighTrillions != null
      ? computeSingleRunCost(paramsM, rival.tokensHighTrillions, opts).costUsd
      : null;

  return {
    paramsM,
    tokensTrillions,
    flops: base.flops,
    gpuHours: base.gpuHours,
    costUsd: base.costUsd,
    costUsdHigh: high,
    multipleOfNedDirect: base.costUsd / NED_CANONICAL.directUsd,
    multipleOfNedAllIn: base.costUsd / NED_CANONICAL.allInUsd,
  };
}

export function estimateTop5Totals(opts: CalculatorOptions): {
  gpuHours: number;
  costUsd: number;
  multipleOfNedDirect: number;
  multipleOfNedAllIn: number;
} {
  let gpuHours = 0;
  let costUsd = 0;
  for (const rival of RIVAL_COST_LEDGER) {
    if (!rival.top5) continue;
    const est = estimateRivalCost(rival, opts);
    if (est.gpuHours != null) gpuHours += est.gpuHours;
    if (est.costUsd != null) costUsd += est.costUsd;
  }
  return {
    gpuHours,
    costUsd,
    multipleOfNedDirect: costUsd / NED_CANONICAL.directUsd,
    multipleOfNedAllIn: costUsd / NED_CANONICAL.allInUsd,
  };
}

export interface NedSanityResult {
  boxHours: number;
  gpuHours: number;
  impliedUsdPerGpuHr: number;
  impliedAllInUsdPerGpuHr: number;
  usdPerBillionTokens: number;
}

export function estimateNedSanityCost(opts?: {
  tokensB?: number;
  tokPerSec4x5090?: number;
  cards?: number;
  directUsd?: number;
  allInUsd?: number;
}): NedSanityResult {
  const tokensB = Math.max(0.1, opts?.tokensB ?? NED_CANONICAL.cumulativeTokensB);
  const tokPerSec = Math.max(10_000, opts?.tokPerSec4x5090 ?? 400_000);
  const cards = Math.max(1, opts?.cards ?? 4);
  const directUsd = Math.max(1, opts?.directUsd ?? NED_CANONICAL.directUsd);
  const allInUsd = Math.max(directUsd, opts?.allInUsd ?? NED_CANONICAL.allInUsd);

  const boxHours = (tokensB * 1e9) / (tokPerSec * 3600);
  const gpuHours = boxHours * cards;
  return {
    boxHours,
    gpuHours,
    impliedUsdPerGpuHr: directUsd / gpuHours,
    impliedAllInUsdPerGpuHr: allInUsd / gpuHours,
    usdPerBillionTokens: directUsd / tokensB,
  };
}

export function formatCurrency(
  usdAmount: number,
  currency: CurrencyCode,
  fxAudPerUsd: number = NED_CANONICAL.defaultFxAudPerUsd,
  opts?: { compact?: boolean; decimals?: number },
): string {
  const val = currency === 'AUD' ? usdAmount * fxAudPerUsd : usdAmount;
  const prefix = currency === 'AUD' ? 'AU$' : 'US$';
  if (opts?.compact) {
    if (val >= 1_000_000) return `${prefix}${(val / 1_000_000).toFixed(2)}M`;
    if (val >= 10_000) return `${prefix}${(val / 1_000).toFixed(1)}k`;
    if (val >= 1_000) return `${prefix}${(val / 1_000).toFixed(2)}k`;
  }
  const decimals = opts?.decimals ?? (val >= 1000 ? 0 : 2);
  return `${prefix}${val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export type CostRowStatus = 'measured' | 'reconciled_aggregate';

export type CostRowBucket = 'direct' | 'rd_delta';

export interface NedStageCostRow {
  id: string;
  stage: string;
  scope: string;
  hardware: string;
  bucket: CostRowBucket;
  usd: number;
  finishingUsdNote?: string;
  status: CostRowStatus;
  note: string;
}

/**
 * Reconciled Ned Kelly Vast.ai cost ledger.
 * Exact sums:
 *   Direct bucket:   17.13 + 57.10 + 57.45 = 131.68
 *   R&D delta bucket: 18.26 + 79.90 = 98.16
 *   All-in total:    131.68 + 98.16 = 229.84
 * Zero fabricated cents — every row is explicitly marked `measured` or `reconciled_aggregate`.
 */
export const NED_STAGE_COST_LEDGER: readonly NedStageCostRow[] = [
  {
    id: 'stage1-0-10b',
    stage: 'Stage 1 · Foundation (0 → 10B)',
    scope: '10.0B tokens @ 2K ctx (2aa4147691cf@38000 EMA)',
    hardware: '4× RTX 5090',
    bucket: 'direct',
    usd: 17.13,
    status: 'measured',
    note: 'Direct Vast.ai metered receipt for the clean 10B foundation run.',
  },
  {
    id: 'stage1-10-40b',
    stage: 'Stage 1 · Foundation (10 → 40B)',
    scope: '30.0B continuation tokens @ 2K ctx',
    hardware: '4× RTX 5090',
    bucket: 'direct',
    usd: 57.1,
    status: 'measured',
    note: 'Direct Vast.ai metered receipt for the 10B → 40B continuation.',
  },
  {
    id: 'stages-3-8-direct',
    stage: 'Stages 3–8 · Post-40B Direct Lineage',
    scope: '16.8B 4K + 8.0B 8K/QAT + SFT + KL-DPO + Dr. GRPO RLVR + v20 Soup',
    hardware: '1–4× RTX 5090 (4× S3–S4, 1× S5–S6, 2× S7)',
    bucket: 'direct',
    usd: 57.45,
    status: 'reconciled_aggregate',
    note: 'Reconciled aggregate balancing measured Stage 1 (US$74.23) to certified direct total US$131.68; awaiting per-instance Postgres invoice export.',
  },
  {
    id: 'bakeoff-arms-1-3',
    stage: 'Bake-Off · Arms 1–3 Architecture Trials',
    scope: '3 × 2.0B tokens @ 2K ctx (4:1 hybrid vs 3:1 vs Transformer)',
    hardware: '4× RTX 5090',
    bucket: 'rd_delta',
    usd: 18.26,
    finishingUsdNote: 'US$9.06 finishing runs / US$18.26 incl. retries',
    status: 'measured',
    note: 'Measured Vast.ai bake-off cost including early retries before locking the 4:1 Gated DeltaNet + NoPE hull.',
  },
  {
    id: 'non-lineage-rd',
    stage: 'Non-Lineage R&D, Screens & Retries',
    scope: 'Arms 4–5, LR duel, v1–v19 superseded branches, eval sweeps, smoke runs',
    hardware: '1–4× RTX 5090',
    bucket: 'rd_delta',
    usd: 79.9,
    status: 'reconciled_aggregate',
    note: 'Reconciled aggregate balancing Bake-Off (US$18.26) to the US$98.16 R&D delta (US$229.84 all-in − US$131.68 direct).',
  },
] as const;

export function summarizeNedCostLedger() {
  const directUsd = NED_STAGE_COST_LEDGER.filter((r) => r.bucket === 'direct').reduce((s, r) => s + r.usd, 0);
  const rdDeltaUsd = NED_STAGE_COST_LEDGER.filter((r) => r.bucket === 'rd_delta').reduce((s, r) => s + r.usd, 0);
  return {
    directUsd: Math.round(directUsd * 100) / 100,
    rdDeltaUsd: Math.round(rdDeltaUsd * 100) / 100,
    allInUsd: Math.round((directUsd + rdDeltaUsd) * 100) / 100,
  };
}

export type SourceCategory =
  | 'rivals'
  | 'benchmarks'
  | 'receipts'
  | 'papers';

export type VerificationBadge =
  | 'Vendor Card'
  | 'Certified Harness Receipt'
  | 'Published Paper'
  | 'Open Code / Manifest';

export interface SourceLedgerEntry {
  id: string;
  category: SourceCategory;
  title: string;
  href: string;
  badge: VerificationBadge;
  hashOrScope?: string;
  note: string;
}

export const SOURCE_CATEGORIES: readonly { id: 'all' | SourceCategory; label: string }[] = [
  { id: 'all', label: 'All Sources' },
  { id: 'rivals', label: '9 Rivals (HF & arXiv)' },
  { id: 'benchmarks', label: '5 Queensberry Benchmarks' },
  { id: 'receipts', label: 'Ned Kelly Receipts & Code' },
  { id: 'papers', label: 'Core Architecture Papers' },
] as const;

export const SOURCE_LEDGER: readonly SourceLedgerEntry[] = [
  // 9 Rivals (HF & arXiv)
  {
    id: 'rival-ibm-hf',
    category: 'rivals',
    title: 'IBM Granite-4.0-350M-Instruct (Hugging Face)',
    href: 'https://huggingface.co/ibm-granite/granite-4.0-350m',
    badge: 'Vendor Card',
    hashOrScope: '350M Dense GQA · 15.0T tokens',
    note: 'Dense GQA Transformer (28/28 full attention) — distinct from the granite-4.0-h-350m Mamba-2 hybrid.',
  },
  {
    id: 'rival-liquid-hf',
    category: 'rivals',
    title: 'Liquid AI LFM2.5-350M (Hugging Face)',
    href: 'https://huggingface.co/LiquidAI/LFM2.5-350M',
    badge: 'Vendor Card',
    hashOrScope: '354M · 28.0T tokens',
    note: 'Extended pretraining from 10T LFM2 base to 28T total tokens.',
  },
  {
    id: 'rival-google-base-hf',
    category: 'rivals',
    title: 'Google Gemma-3-270M & FunctionGemma-270M-IT (Hugging Face)',
    href: 'https://huggingface.co/google/functiongemma-270m-it',
    badge: 'Vendor Card',
    hashOrScope: '270M · 6.0T tokens',
    note: 'Dedicated <start_function_call> tuning on gemma-3-270m (https://huggingface.co/google/gemma-3-270m).',
  },
  {
    id: 'rival-google-paper',
    category: 'rivals',
    title: 'Gemma 3 Technical Report (arXiv:2503.19786)',
    href: 'https://arxiv.org/abs/2503.19786',
    badge: 'Published Paper',
    hashOrScope: 'Google DeepMind',
    note: 'Primary source for Gemma 3 family pretraining scale and architecture.',
  },
  {
    id: 'rival-littlelamb-hf',
    category: 'rivals',
    title: 'Multiverse LittleLamb & Qwen3-0.6B (Hugging Face)',
    href: 'https://huggingface.co/MultiverseComputingCAI/LittleLamb',
    badge: 'Vendor Card',
    hashOrScope: '300M deployed / 600M base · 36.0T tokens',
    note: 'Tensor-network compressed from Qwen/Qwen3-0.6B (https://huggingface.co/Qwen/Qwen3-0.6B).',
  },
  {
    id: 'rival-qwen3-paper',
    category: 'rivals',
    title: 'Qwen3 Technical Report (arXiv:2505.09388)',
    href: 'https://arxiv.org/abs/2505.09388',
    badge: 'Published Paper',
    hashOrScope: 'Alibaba Qwen Team',
    note: 'Primary source for the 36T-token Qwen3 pretraining corpus inherited by LittleLamb.',
  },
  {
    id: 'rival-meta-hf',
    category: 'rivals',
    title: 'Meta MobileLLM-R1-360M (Hugging Face)',
    href: 'https://huggingface.co/facebook/MobileLLM-R1-360M',
    badge: 'Vendor Card',
    hashOrScope: '360M · 4.2T tokens',
    note: '2T unique tokens plus Llama teacher distillation (teacher compute excluded from floor).',
  },
  {
    id: 'rival-meta-paper',
    category: 'rivals',
    title: 'MobileLLM-R1 Paper (arXiv:2509.24945)',
    href: 'https://arxiv.org/abs/2509.24945',
    badge: 'Published Paper',
    hashOrScope: 'Meta Reality Labs / FAIR',
    note: 'Primary methodology and token-diet disclosure for MobileLLM-R1.',
  },
  {
    id: 'rival-alibaba-hf',
    category: 'rivals',
    title: 'Alibaba MNN-Pocket-0.3B-Instruct (Hugging Face)',
    href: 'https://huggingface.co/taobao-mnn/MNN-Pocket-0.3B-Instruct',
    badge: 'Vendor Card',
    hashOrScope: '300M · 4.1T tokens',
    note: 'Edge-optimised instruct model; tech report arXiv:2611.12311.',
  },
  {
    id: 'rival-alibaba-paper',
    category: 'rivals',
    title: 'MNN-Pocket Technical Report (arXiv:2611.12311)',
    href: 'https://arxiv.org/abs/2611.12311',
    badge: 'Published Paper',
    hashOrScope: 'Alibaba MNN Team',
    note: 'Primary source for MNN-Pocket-0.3B-Instruct pretraining tokens and design.',
  },
  {
    id: 'rival-smollm2-hf',
    category: 'rivals',
    title: 'HF SmolLM2-135M-Instruct (Hugging Face)',
    href: 'https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct',
    badge: 'Vendor Card',
    hashOrScope: '135M · 2.0T tokens',
    note: 'Open-source benchmark standard from HuggingFaceTB.',
  },
  {
    id: 'rival-smollm2-paper',
    category: 'rivals',
    title: 'SmolLM2 Paper (arXiv:2502.02737)',
    href: 'https://arxiv.org/abs/2502.02737',
    badge: 'Published Paper',
    hashOrScope: 'HuggingFaceTB',
    note: 'Primary source for SmolLM2 2T-token recipe and FineWeb-Edu / FineMath mix.',
  },
  {
    id: 'rival-falcon-hf',
    category: 'rivals',
    title: 'TII Falcon-H1-Tiny-Tool-90M (Hugging Face)',
    href: 'https://huggingface.co/tiiuae/Falcon-H1-Tiny-Tool-90M',
    badge: 'Vendor Card',
    hashOrScope: '90M · ~0.32T–0.90T tokens',
    note: 'Parallel Mamba-2 + Attention tool-calling specialist checkpoint.',
  },
  {
    id: 'rival-olmicro-hf',
    category: 'rivals',
    title: 'AllenAI Olmicro-275M-Base (Hugging Face)',
    href: 'https://huggingface.co/allenai/olmicro-275m-base',
    badge: 'Vendor Card',
    hashOrScope: '275.5M · exact T undisclosed',
    note: 'Raw base checkpoint only (no instruct or tool-calling release published yet).',
  },

  // 5 Queensberry Benchmarks (with certified SHA-256 receipt prefixes)
  {
    id: 'bench-when2call',
    category: 'benchmarks',
    title: 'R1 · When2Call (48.25%, n=3,652)',
    href: 'https://nothingup.org/leaderboard/evals/when2call',
    badge: 'Certified Harness Receipt',
    hashOrScope: 'sha256:61e07dac067b',
    note: 'NVIDIA When2Call restraint benchmark — knowing when NOT to call a tool.',
  },
  {
    id: 'bench-bfcl',
    category: 'benchmarks',
    title: 'R2 · BFCL Single-Turn (26.0%, n=300)',
    href: 'https://nothingup.org/leaderboard/evals/bfcl',
    badge: 'Certified Harness Receipt',
    hashOrScope: 'sha256:e0a5a7e919c4',
    note: 'Berkeley Function Calling Leaderboard single-turn accuracy — published openly alongside losses.',
  },
  {
    id: 'bench-bfcl-v4',
    category: 'benchmarks',
    title: 'R3 · BFCL v4 (Overall 11.1%, Multi-Turn 0.0%, n=440 across 12 splits)',
    href: 'https://nothingup.org/leaderboard/evals/bfcl-v4',
    badge: 'Certified Harness Receipt',
    hashOrScope: 'sha256:3e42bdb78289',
    note: 'Certified receipt breakdown: bfcl_v4/overall = 11.1% (0.111111, n=440 across 12 sub-splits), multi_turn = 0.0%, live_simple = 15.0%, irrelevance = 85.0%.',
  },
  {
    id: 'bench-livemcpbench',
    category: 'benchmarks',
    title: 'R4 · LiveMCPBench (#1 Sub-400M, 36.8%, n=95)',
    href: 'https://nothingup.org/leaderboard/evals/livemcpbench',
    badge: 'Certified Harness Receipt',
    hashOrScope: 'sha256:e5c23416d6a7',
    note: 'Offline replay of real Model Context Protocol server specifications.',
  },
  {
    id: 'bench-jsonschemabench',
    category: 'benchmarks',
    title: 'R5 · JSONSchemaBench (#1 Sub-400M, 66.7%, 91.7% valid JSON, n=60)',
    href: 'https://nothingup.org/leaderboard/evals/jsonschemabench',
    badge: 'Certified Harness Receipt',
    hashOrScope: 'sha256:acb29650b37a',
    note: 'Strict Draft-07 JSON Schema conformance with zero hallucinated keys.',
  },

  // Ned Kelly Receipts & Code
  {
    id: 'ned-try',
    category: 'receipts',
    title: 'Live Browser Demo (/try) — 64.8 MB Offline WebGPU',
    href: 'https://nothingup.org/try',
    badge: 'Open Code / Manifest',
    hashOrScope: '64,796,112 bytes · q4_0 g=32 + 10L g=8',
    note: 'Test offline with Airplane Mode + js.eval after the single 64.8 MB download caches.',
  },
  {
    id: 'ned-manifest',
    category: 'receipts',
    title: 'WebGPU Bundle Manifest (/models/100m/manifest.json)',
    href: 'https://nothingup.org/models/100m/manifest.json',
    badge: 'Open Code / Manifest',
    hashOrScope: 'tok.weight q4_0 g=32 · f16 scales',
    note: 'Verifies exact exported byte count (64,796,112 bytes) and per-tensor quantisation format.',
  },
  {
    id: 'ned-entry',
    category: 'receipts',
    title: 'Browser Entry Receipt (/models/100m/entry.json)',
    href: 'https://nothingup.org/models/100m/entry.json',
    badge: 'Open Code / Manifest',
    hashOrScope: 'op70-champion-soup',
    note: 'Binds browser weights to context length, parameter count, and run metadata.',
  },
  {
    id: 'ned-ledger',
    category: 'receipts',
    title: '123-Source Corpus & Licence Ledger',
    href: 'https://nothingup.org/models/ned-kelly/ledger',
    badge: 'Open Code / Manifest',
    hashOrScope: '65.1B tokens · 3,465 overlaps removed',
    note: 'Every commercially cleared training dataset, licence class, and SHA-256 build digest.',
  },
  {
    id: 'ned-engine',
    category: 'receipts',
    title: 'Nothing Up Engine (Apache-2.0 GitHub)',
    href: 'https://github.com/Nothing-up/engine',
    badge: 'Open Code / Manifest',
    hashOrScope: 'Training & eval harness',
    note: 'Full open-source trainer, charter gate enforcement, and evaluation harnesses.',
  },
  {
    id: 'ned-evals',
    category: 'receipts',
    title: 'Eval Directory (21 Suites / 98 Metrics)',
    href: 'https://nothingup.org/leaderboard/evals',
    badge: 'Certified Harness Receipt',
    hashOrScope: '42-test Ned Kelly bench',
    note: 'Plain-English methodology, sample sizes, and evaluator code for every metric.',
  },
  {
    id: 'ned-charter',
    category: 'receipts',
    title: 'Five-Article Governance Charter (/purpose)',
    href: 'https://nothingup.org/purpose',
    badge: 'Open Code / Manifest',
    hashOrScope: 'Zero silent remote backdoors',
    note: 'Charter articles, 2-of-3 recall quorum policy, and pre-incorporation status.',
  },

  // Core Architecture Papers
  {
    id: 'paper-gdn',
    category: 'papers',
    title: 'Gated Delta Networks (arXiv:2412.06464)',
    href: 'https://arxiv.org/abs/2412.06464',
    badge: 'Published Paper',
    hashOrScope: '20 of 25 layers in Ned Kelly',
    note: 'Linear-time recurrent state backbone enabling O(1) memory across long MCP tool menus.',
  },
  {
    id: 'paper-dolma',
    category: 'papers',
    title: 'Dolma: An Open Corpus of Three Trillion Tokens (arXiv:2402.00159)',
    href: 'https://arxiv.org/abs/2402.00159',
    badge: 'Published Paper',
    hashOrScope: 'Allen Institute for AI',
    note: 'Foundation for open, provenance-tracked pretraining streams.',
  },
  {
    id: 'paper-tulu3',
    category: 'papers',
    title: 'Tülu 3 & RLVR (arXiv:2411.15124)',
    href: 'https://arxiv.org/abs/2411.15124',
    badge: 'Published Paper',
    hashOrScope: 'Nathan Lambert et al.',
    note: 'Post-training recipe inspiring verifiable-reward tool-calling reinforcement learning.',
  },
  {
    id: 'paper-drgrpo',
    category: 'papers',
    title: 'Understanding R1-Zero-Like Training / Dr. GRPO (arXiv:2503.20783)',
    href: 'https://arxiv.org/abs/2503.20783',
    badge: 'Published Paper',
    hashOrScope: 'Stage 8 RLVR',
    note: 'Unbiased length-normalised policy gradient objective used in Ned Kelly’s RLVR stage.',
  },
  {
    id: 'paper-wiseft',
    category: 'papers',
    title: 'Robust Fine-Tuning of Zero-Shot Models / WiSE-FT (arXiv:2109.01903)',
    href: 'https://arxiv.org/abs/2109.01903',
    badge: 'Published Paper',
    hashOrScope: '0.32 × S6 + 0.68 × S8 blend',
    note: 'Weight-space ensembling basis for the final shipped Checkpoint Soup.',
  },
] as const;

export interface FactCheckStep {
  number: number;
  secondsLabel: string;
  title: string;
  whatToCheck: string;
  commandOrUrl: string;
  expected: string;
}

export const FACT_CHECK_STEPS: readonly FactCheckStep[] = [
  {
    number: 1,
    secondsLabel: '0:00–0:10',
    title: 'Verify the exact 64.8 MB WebGPU bundle & Q4 export',
    whatToCheck: 'Confirm total_bytes = 64,796,112 and tok.weight is q4_0 g=32 (f16 scales) — not FP16 embeddings in the export.',
    commandOrUrl: 'curl -s https://nothingup.org/models/100m/manifest.json | head -n 40',
    expected: 'total_bytes: 64796112; g=32 base + 10 layers at g=8.',
  },
  {
    number: 2,
    secondsLabel: '0:10–0:20',
    title: 'Run the Airplane-Mode offline test',
    whatToCheck: 'Load https://nothingup.org/try once, switch DevTools or Wi-Fi offline, and run js.eval arithmetic or a clean abstention prompt.',
    commandOrUrl: 'https://nothingup.org/try',
    expected: 'Zero network requests to any cloud LLM; local WebGPU/CPU completes cleanly.',
  },
  {
    number: 3,
    secondsLabel: '0:20–0:30',
    title: 'Audit the BFCL v4 split breakdown (11.1% overall vs 0.0% multi-turn)',
    whatToCheck: 'Verify we never mislabel BFCL v4 overall (11.1%) as multi-turn (0.0%).',
    commandOrUrl: 'https://nothingup.org/leaderboard/evals/bfcl-v4',
    expected: 'Receipt #3e42bdb78289: overall 11.1% (n=440, 12 splits), multi_turn 0.0%, live_simple 15.0%, irrelevance 85.0%.',
  },
  {
    number: 4,
    secondsLabel: '0:30–0:40',
    title: 'Check “9–0 bouts” vs “nobody holds the Record Book yet”',
    whatToCheck: 'Confirm the two standards are clearly separated rather than blurred.',
    commandOrUrl: 'https://nothingup.org/models/ned-kelly/leaderboard',
    expected: '9–0 = head-to-head matched-n Queensberry duels; Record Book = stricter 4-gate full-set bar still open.',
  },
  {
    number: 5,
    secondsLabel: '0:40–0:50',
    title: 'Spot-check the 123-source corpus ledger & SHA-256 digests',
    whatToCheck: 'Confirm commercial-clean licensing and decontamination count (3,465 test overlaps removed).',
    commandOrUrl: 'https://nothingup.org/models/ned-kelly/ledger',
    expected: '123 audited sources totalling 65.1B commercially clean tokens with SHA-256 build digests.',
  },
  {
    number: 6,
    secondsLabel: '0:50–1:00',
    title: 'Confirm legal pre-registration status & cost receipts',
    whatToCheck: 'Verify we state “establishing ahead of ASIC/ACNC registration” (never “already registered”) and reconcile US$131.68 / US$229.84.',
    commandOrUrl: 'https://nothingup.org/press/verify',
    expected: 'Direct US$131.68 (17.13 + 57.10 + 57.45) + R&D US$98.16 (18.26 + 79.90) = All-in US$229.84.',
  },
] as const;

export function buildMarkdownExport(opts: CalculatorOptions, currency: CurrencyCode, fxAudPerUsd: number): string {
  const modelMeta = PRICING_MODELS.find((m) => m.id === opts.model) ?? PRICING_MODELS[0];
  const top5 = estimateTop5Totals(opts);
  const lines = [
    `# Ned Kelly vs. Sub-400M Rivals — Bare Spot-GPU Cost Comparison`,
    ``,
    `- **Pricing model:** ${modelMeta.label}`,
    `- **Rate:** US$${opts.usdPerGpuHr.toFixed(2)}/GPU-hr · **Overhead:** ${opts.overheadMultiplier.toFixed(2)}× · **Currency:** ${currency}${currency === 'AUD' ? ` (indicative FX ${fxAudPerUsd.toFixed(2)} AUD/USD)` : ''}`,
    `- **LittleLamb basis:** ${opts.littleLambMode === '600m' ? '600M upstream Qwen3-0.6B' : '300M deployed weights'}`,
    `- **Ned Kelly (9–0 Queensberry Rules):** ${formatCurrency(NED_CANONICAL.directUsd, currency, fxAudPerUsd)} direct / ${formatCurrency(NED_CANONICAL.allInUsd, currency, fxAudPerUsd)} all-in (65.1B tokens, 1–4× RTX 5090s)`,
    `- **Top 5 Rivals Combined:** ${formatCurrency(top5.costUsd, currency, fxAudPerUsd)} (${top5.multipleOfNedDirect.toFixed(0)}× Ned direct / ${top5.multipleOfNedAllIn.toFixed(0)}× Ned all-in)`,
    ``,
    `| Rank | Rival | Params | Pretrain Tokens | Est. GPU-Hrs | Est. Cost (${currency}) | vs Ned Direct | Queensberry |`,
    `|---|---|---|---|---|---|---|---|`,
  ];
  for (const r of RIVAL_COST_LEDGER) {
    const est = estimateRivalCost(r, opts);
    const hrs = est.gpuHours == null ? 'N/A' : Math.round(est.gpuHours).toLocaleString('en-US');
    const cost =
      est.costUsd == null
        ? 'Undisclosed'
        : est.costUsdHigh != null
          ? `${formatCurrency(est.costUsd, currency, fxAudPerUsd, { compact: true })}–${formatCurrency(est.costUsdHigh, currency, fxAudPerUsd, { compact: true })}`
          : formatCurrency(est.costUsd, currency, fxAudPerUsd, { compact: true });
    const mult = est.multipleOfNedDirect == null ? '—' : `${Math.round(est.multipleOfNedDirect).toLocaleString('en-US')}×`;
    lines.push(
      `| ${r.rank} | ${r.name} | ${est.paramsM}M | ${est.tokensTrillions == null ? 'Undisclosed' : `${est.tokensTrillions}T`} | ${hrs} | ${cost} | ${mult} | ${r.scorecard} |`,
    );
  }
  lines.push('', `Interactive verifier: https://nothingup.org/press/verify`);
  return lines.join('\n');
}
