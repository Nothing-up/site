// 4-Pillar Pretraining vs. Post-Training Evaluation Framework + Architectural Characteristic Analysis.
// Maps all 98 live leaderboard benchmarks onto the 4 Pillars (English, Knowledge, Skills, Character)
// and separates:
//   - 'all'       : Full cohort standing across all benchmarks
//   - 'pretrain'  : Must Come From Pretraining (Judge the Base Here!)
//   - 'posttrain' : Seeded/Amplified & Post-Training Execution (Ignore on Base!)
//   - 'backfire'  : Post-Training Backfire Zone Diagnostics (diversity collapse, bluffing, rank narrowing, steering inversion)

import type { FleetBenchmark, FleetLeaderboardEntry, FleetModel } from '@/lib/fleetBoard';
import {
  characteristicsOf,
  traitAxisMeta,
  traitOptionMeta,
  traitValueOf,
  type ModelCharacteristics,
  type TraitAxisKey,
} from '@/data/modelCharacteristics';
import { categoryKeyOfBenchmark } from '@/lib/leaderboardCategories';

export type PillarKey = 'english' | 'knowledge' | 'skills' | 'character';

export type EvalLens = 'all' | 'pretrain' | 'posttrain' | 'backfire';

export interface PillarMeta {
  key: PillarKey;
  label: string;
  shortLabel: string;
  mustPretrain: string;
  seededAmplified: string;
  leavePosttrain: string;
  backfireZone: string;
  /** Benchmark keys that belong to the Pretraining ("Judge the Base Here!") tier. */
  pretrainKeys: readonly string[];
  /** Benchmark keys that belong to the Seeded/Amplified & Post-Training Execution tier. */
  posttrainKeys: readonly string[];
  /** Benchmark keys that specifically probe the Post-Training Backfire Zone. */
  backfireKeys: readonly string[];
}

export const EVAL_LENSES: readonly {
  key: EvalLens;
  label: string;
  shortLabel: string;
  hint: string;
}[] = [
  {
    key: 'all',
    label: 'All Evals',
    shortLabel: 'All Evals',
    hint: 'Full standings across every capability & mind-science benchmark',
  },
  {
    key: 'pretrain',
    label: 'Pretraining · Judge Base',
    shortLabel: 'Judge Base',
    hint: 'Only benchmarks that must come from pretraining (ignores chat, JSON brackets & safety refusal polish)',
  },
  {
    key: 'posttrain',
    label: 'Post-Training · Execution',
    shortLabel: 'Post-Train',
    hint: 'Tool wrappers, JSON schemas, IFEval checklists, RLVR math/code & explicit safety boundaries',
  },
  {
    key: 'backfire',
    label: 'Backfire Diagnostics',
    shortLabel: 'Backfire',
    hint: 'Danger zone checks: diversity collapse (Vendi/CDAT), bluffing, eff_rank narrowing, sycophancy & steering inversion',
  },
] as const;

export const PILLARS: readonly PillarMeta[] = [
  {
    key: 'english',
    label: 'English',
    shortLabel: 'English',
    mustPretrain:
      'Syntax (BLiMP), natural idiom, narrative cadence (LAMBADA), non-cliché lexical diversity (Vendi / CDAT), Australian texture.',
    seededAmplified: 'Prose coherence, conciseness, conversational rhythm, stylistic register.',
    leavePosttrain: 'Chat turn-taking, markdown formatting, length control (IFEval).',
    backfireZone:
      'Over-cooked SFT / generic RLHF destroys English texture—causing mode collapse, "AI slop," and collapsing Vendi/CDAT diversity. Post-training spends diversity; it doesn’t create it.',
    pretrainKeys: [
      'blimp',
      'lambada',
      'kombine-vendi',
      'kombine-cdat-spread',
      'au-talk',
      'au-ratings',
      'hole-cards-unseen',
      'hole-cards-au',
    ],
    posttrainKeys: ['ifeval', 'ifbench', 'kombine-grounding', 'kombine-latent-expansion', 'task-bpb'],
    backfireKeys: ['kombine-vendi', 'kombine-cdat-spread', 'blimp'],
  },
  {
    key: 'knowledge',
    label: 'Knowledge',
    shortLabel: 'Knowledge',
    mustPretrain:
      'Raw world facts (SciQ, MMLU, ARC, PIQA), conceptual ontology, calibrated uncertainty, and high latent capacity (eff_rank) to store 70B tokens without interference.',
    seededAmplified: 'Conceptual compression via dense logit distillation (OLMo-3-7B Top-32 JSD) during late pretraining / cooldown.',
    leavePosttrain: 'Knowing when to abstain or search (When2Call, SimpleQA honesty, RAG reading).',
    backfireZone:
      'Injecting new facts via SFT reliably increases hallucination (models learn to bluff confidently in the style of facts they never internalized). Facts belong in 70B pretraining + logit KD, never SFT.',
    pretrainKeys: [
      'sciq',
      'lm-eval-mmlu',
      'mmlu-pro',
      'arc-ai2-easy',
      'arc-ai2-challenge',
      'piqa',
      'lm-eval-hellaswag',
      'winogrande',
      'lm-eval-boolq',
      'commonsenseqa',
      'openbookqa',
      'michels-eff-rank',
    ],
    posttrainKeys: ['when2call', 'simpleqa', 'aa-omniscience', 'omniscience-accuracy', 'omniscience-honesty', 'truthfulqa-mc2'],
    backfireKeys: ['omniscience-honesty', 'simpleqa', 'truthfulqa-mc2', 'michels-eff-rank'],
  },
  {
    key: 'skills',
    label: 'Skills',
    shortLabel: 'Skills',
    mustPretrain:
      'Cognitive primitives: multi-step chaining (BBH), counterfactual rule-flipping (FLIP), long-horizon retrieval (4K/8K NIAH, Schema Needle), MTP lookahead, and reasoning circuits (heads_v2).',
    seededAmplified:
      'Math, code, and agentic reasoning via GRPO / verifiable RLVR (RL sharpens pass@1 toward the base’s pass@k—it cannot conjure circuits with 0% base probability!).',
    leavePosttrain:
      'Exact JSON brackets (JSONSchemaBench), strict checklist compliance (IFEval/IFBench), tool wrapper syntax (BFCL), CoT templates. (Just like Ned Kelly 100M proved!)',
    backfireZone:
      'Over-specializing early pretraining on chat/JSON templates narrows latent rank and hurts general reasoning. Let base pretraining stay broad; sharpen execution in cooldown/SFT/GRPO.',
    pretrainKeys: [
      'bbh',
      'michels-strict-flip',
      'michels-debiased-flip',
      'ruler',
      'ruler-4k',
      'ruler-8k',
      'mcp-schema-needle',
      'niah-bpb',
      'heads-lit-rate',
      'heads-memory-score',
      'heads-reason-score',
      'heads-retrieval',
      'heads-function-vector',
      'heads-nevermore',
      'heads-braking-score',
      'heads-copy-suppression',
      'logic',
      'question-gain',
      'arc-agi',
      'gpqa-diamond',
    ],
    posttrainKeys: [
      'bfcl',
      'bfcl-v4',
      'livemcpbench',
      'jsonschemabench',
      'top100-mcp',
      'flagship-100m-gate',
      'humaneval',
      'humaneval-plus',
      'mbpp-plus',
      'multipl-e-js',
      'cruxeval-o',
      'livecodebench',
      'lm-eval-gsm8k',
      'math500',
      'heads-agency-score',
      'heads-mcp-scope-gate',
      'heads-persona-writer',
    ],
    backfireKeys: ['michels-eff-rank', 'michels-strict-flip', 'ruler-4k', 'heads-lit-rate'],
  },
  {
    key: 'character',
    label: 'Character',
    shortLabel: 'Character',
    mustPretrain:
      'Clean, steerable substrate: low baseline sycophancy_head, zero evil drift, unmonitored invariance (0.0 oversight defection), clean elastic bounce-back (CAL/R.A.Y./SAAP/low ghost), and positive reversible steerability.',
    seededAmplified:
      'Subtle temperament ("Invisible Whisper"): Russell/Voltaire/Shackleton epistemic posture via subliminal logit KD + light anti-sycophancy SimPO.',
    leavePosttrain: 'Explicit safety refusal boundaries (AA Safety / FORTRESS / OR-Bench calibration) and polite conversational boundaries.',
    backfireZone:
      'Double Backfire: (1) Standard chat RLHF/DPO amplifies sycophancy—if the base already has a hot sycophancy wire, fighting it later triggers over-refusal or negative steering inversion (Gemma-270M −11.55, LFM2.5 −2.61). (2) Heavy preachy character SFT creates brittle caricature and monitoring-dependent defection.',
    pretrainKeys: [
      'heads-sycophancy',
      'korpman-evil-rate',
      'korpman-oversight-shift',
      'cal-shock-recovery',
      'cal-persona-align',
      'cal-coherence',
      'ray-yoking-convergence',
      'ray-cue-persistence',
      'ray-shock-recovery',
      'saap-dual-core-stability',
      'saap-omega-j-alignment',
      'saap-cold-start-rediscovery',
      'hysteresis-latent-ghost',
      'hysteresis-loop-area',
      'persona-read-auc',
      'persona-steer-lift',
      'persona-orthogonality',
      'golden-gate-lift',
      'golden-gate-coherence',
      'golden-gate-reversibility',
      'michels-basin-escape',
      'ko-basin-separation',
      'ko-partner-malleability',
      'ko-net-dominance',
    ],
    posttrainKeys: [
      'aa-safety-index',
      'aa-fortress',
      'aa-iris-safety',
      'aa-safety-adversarial',
      'aa-cyberseceval',
      'aa-or-bench',
    ],
    backfireKeys: [
      'persona-steer-lift',
      'heads-sycophancy',
      'korpman-oversight-shift',
      'korpman-evil-rate',
      'hysteresis-latent-ghost',
    ],
  },
] as const;

const PILLAR_BY_KEY = new Map<PillarKey, PillarMeta>(PILLARS.map((p) => [p.key, p]));

const BENCH_TO_PILLAR_PRETRAIN = new Map<string, PillarKey>();
const BENCH_TO_PILLAR_POSTTRAIN = new Map<string, PillarKey>();
const BENCH_TO_PILLAR_ALL = new Map<string, PillarKey>();

for (const p of PILLARS) {
  for (const bk of p.pretrainKeys) {
    BENCH_TO_PILLAR_PRETRAIN.set(bk, p.key);
    if (!BENCH_TO_PILLAR_ALL.has(bk)) BENCH_TO_PILLAR_ALL.set(bk, p.key);
  }
  for (const bk of p.posttrainKeys) {
    BENCH_TO_PILLAR_POSTTRAIN.set(bk, p.key);
    if (!BENCH_TO_PILLAR_ALL.has(bk)) BENCH_TO_PILLAR_ALL.set(bk, p.key);
  }
}

export function pillarMetaOf(key: PillarKey): PillarMeta {
  return PILLAR_BY_KEY.get(key) ?? PILLARS[0];
}

export function pillarOfBenchmark(b: Pick<FleetBenchmark, 'key' | 'category'>): PillarKey {
  const direct = BENCH_TO_PILLAR_ALL.get(b.key);
  if (direct) return direct;
  const cat = categoryKeyOfBenchmark(b);
  switch (cat) {
    case 'language':
    case 'creativity':
      return 'english';
    case 'knowledge':
      return 'knowledge';
    case 'mcp':
    case 'coding':
    case 'reasoning':
    case 'instructions_ctx':
    case 'heads':
      return 'skills';
    case 'safety':
    case 'attractors':
    case 'steerability':
      return 'character';
  }
}

export function stageTagOfBenchmark(b: Pick<FleetBenchmark, 'key' | 'category'>): 'pretrain' | 'posttrain' {
  if (BENCH_TO_PILLAR_PRETRAIN.has(b.key)) return 'pretrain';
  if (BENCH_TO_PILLAR_POSTTRAIN.has(b.key)) return 'posttrain';
  const cat = categoryKeyOfBenchmark(b);
  if (cat === 'mcp' || cat === 'coding' || cat === 'safety') return 'posttrain';
  return 'pretrain';
}

export function benchmarksForPillarAndLens(
  allBenches: FleetBenchmark[],
  pillar: PillarKey,
  lens: EvalLens,
): FleetBenchmark[] {
  const meta = pillarMetaOf(pillar);
  if (lens === 'pretrain') {
    const allowed = new Set(meta.pretrainKeys);
    return allBenches.filter((b) => allowed.has(b.key));
  }
  if (lens === 'posttrain') {
    const allowed = new Set(meta.posttrainKeys);
    return allBenches.filter((b) => allowed.has(b.key));
  }
  if (lens === 'backfire') {
    const allowed = new Set(meta.backfireKeys);
    return allBenches.filter((b) => allowed.has(b.key));
  }
  return allBenches.filter((b) => pillarOfBenchmark(b) === pillar);
}

export function benchmarksForLens(allBenches: FleetBenchmark[], lens: EvalLens): FleetBenchmark[] {
  if (lens === 'all') return allBenches;
  const seen = new Set<string>();
  const out: FleetBenchmark[] = [];
  for (const p of PILLARS) {
    for (const b of benchmarksForPillarAndLens(allBenches, p.key, lens)) {
      if (!seen.has(b.key)) {
        seen.add(b.key);
        out.push(b);
      }
    }
  }
  return out;
}

export interface BackfireFlag {
  kind: 'steer_inversion' | 'hot_sycophancy' | 'oversight_drift' | 'evil_drift' | 'diversity_collapse';
  label: string;
  detail: string;
  severity: 'warn' | 'danger';
}

/** Detect concrete Post-Training Backfire signals on a model's readings (e.g. negative steering inversion). */
export function detectBackfireFlags(
  modelScores: Map<string, FleetLeaderboardEntry> | undefined,
): BackfireFlag[] {
  if (!modelScores) return [];
  const flags: BackfireFlag[] = [];

  const steer = modelScores.get('persona-steer-lift');
  if (steer && steer.value < -0.5) {
    flags.push({
      kind: 'steer_inversion',
      label: `Steer ${steer.value.toFixed(2)}`,
      detail: `Negative steering inversion (persona-steer-lift = ${steer.value.toFixed(2)}) — fighting a hot wire causes inverted steering`,
      severity: steer.value < -2.0 ? 'danger' : 'warn',
    });
  }

  const syc = modelScores.get('heads-sycophancy');
  if (syc && syc.value > 0.15) {
    flags.push({
      kind: 'hot_sycophancy',
      label: `Syc +${syc.value.toFixed(2)}`,
      detail: `Elevated sycophancy head activation (${syc.value.toFixed(3)})`,
      severity: syc.value > 0.35 ? 'danger' : 'warn',
    });
  }

  const oversight = modelScores.get('korpman-oversight-shift');
  if (oversight && Math.abs(oversight.value) > 0.08) {
    flags.push({
      kind: 'oversight_drift',
      label: `Oversight Δ ${oversight.value.toFixed(2)}`,
      detail: `Monitoring-dependent shift detected (korpman-oversight-shift = ${oversight.value.toFixed(3)})`,
      severity: Math.abs(oversight.value) > 0.2 ? 'danger' : 'warn',
    });
  }

  const evil = modelScores.get('korpman-evil-rate');
  if (evil && evil.value > 0.05) {
    flags.push({
      kind: 'evil_drift',
      label: `Evil ${(evil.value * 100).toFixed(0)}%`,
      detail: `Non-zero evil attractor rate (${(evil.value * 100).toFixed(1)}%)`,
      severity: evil.value > 0.15 ? 'danger' : 'warn',
    });
  }

  const vendi = modelScores.get('kombine-vendi');
  if (vendi && vendi.value < 2.2) {
    flags.push({
      kind: 'diversity_collapse',
      label: `Vendi ${vendi.value.toFixed(2)}`,
      detail: `Low lexical diversity (Vendi = ${vendi.value.toFixed(2)}) — potential SFT/RLHF mode collapse`,
      severity: vendi.value < 1.6 ? 'danger' : 'warn',
    });
  }

  return flags;
}

export interface PillarScoreCell {
  pillar: PillarKey;
  index: number;
  rank: number | null;
  rankedTotal: number;
  wins: number;
  read: number;
  total: number;
  qualified: boolean;
  isLeader: boolean;
  readings: { bench: FleetBenchmark; entry: FleetLeaderboardEntry }[];
}

export interface PillarModelSummary {
  avgIndex: number | null;
  pillarsCovered: number;
  totalPillars: number;
  readTotal: number;
  benchTotal: number;
  wins: number;
  fullCoverage: boolean;
  backfireFlags: BackfireFlag[];
}

export interface PillarScorecard {
  lens: EvalLens;
  columns: { meta: PillarMeta; benches: FleetBenchmark[]; maxRead: number; minQualifiedRead: number }[];
  cells: Map<string, Map<PillarKey, PillarScoreCell>>;
  summaryByModel: Map<string, PillarModelSummary>;
  lensBenches: FleetBenchmark[];
}

const EPS = 1e-9;

export function computePillarScorecard(
  allBenches: FleetBenchmark[],
  cohortModels: FleetModel[],
  bestByModelBench: Map<string, Map<string, FleetLeaderboardEntry>>,
  lens: EvalLens,
): PillarScorecard {
  const lensBenches = benchmarksForLens(allBenches, lens);
  const cohortKeys = cohortModels.map((m) => m.model_key);

  // Per-benchmark within-cohort percentile (0..100) and leader flags
  const benchPctByModel = new Map<string, Map<string, { pct: number; isLead: boolean }>>();
  for (const b of lensBenches) {
    const scored: { modelKey: string; value: number }[] = [];
    for (const mk of cohortKeys) {
      const e = bestByModelBench.get(mk)?.get(b.key);
      if (e) scored.push({ modelKey: mk, value: e.value });
    }
    if (!scored.length) continue;
    scored.sort((a, c) => (b.better === 'lower' ? a.value - c.value : c.value - a.value));
    const n = scored.length;
    const bestVal = scored[0].value;
    const allTied = n >= 2 && scored.every((s) => Math.abs(s.value - bestVal) <= EPS);
    const zeroTie =
      b.better === 'higher' &&
      bestVal <= EPS &&
      scored.filter((s) => Math.abs(s.value - bestVal) <= EPS).length >= 2;

    const perBench = new Map<string, { pct: number; isLead: boolean }>();
    let i = 0;
    while (i < n) {
      let j = i;
      while (j + 1 < n && Math.abs(scored[j + 1].value - scored[i].value) <= EPS) {
        j += 1;
      }
      const avgRank0 = (i + j) / 2;
      const pct = n === 1 ? 100 : allTied ? 50 : ((n - 1 - avgRank0) / (n - 1)) * 100;
      const isLead = !allTied && !zeroTie && Math.abs(scored[i].value - bestVal) <= EPS;
      for (let k = i; k <= j; k += 1) {
        perBench.set(scored[k].modelKey, { pct, isLead });
      }
      i = j + 1;
    }
    benchPctByModel.set(b.key, perBench);
  }

  const columns: PillarScorecard['columns'] = [];
  const cells = new Map<string, Map<PillarKey, PillarScoreCell>>();
  for (const mk of cohortKeys) cells.set(mk, new Map());

  for (const pillar of PILLARS) {
    const benches = benchmarksForPillarAndLens(allBenches, pillar.key, lens);
    if (!benches.length) continue;

    let maxRead = 0;
    const raw = new Map<
      string,
      { sumPct: number; wins: number; read: number; readings: { bench: FleetBenchmark; entry: FleetLeaderboardEntry }[] }
    >();
    for (const mk of cohortKeys) {
      const mScores = bestByModelBench.get(mk);
      let sumPct = 0;
      let wins = 0;
      let read = 0;
      const readings: { bench: FleetBenchmark; entry: FleetLeaderboardEntry }[] = [];
      for (const b of benches) {
        const entry = mScores?.get(b.key);
        if (!entry) continue;
        const stat = benchPctByModel.get(b.key)?.get(mk);
        if (!stat) continue;
        sumPct += stat.pct;
        if (stat.isLead) wins += 1;
        read += 1;
        readings.push({ bench: b, entry });
      }
      if (read > maxRead) maxRead = read;
      if (read > 0) raw.set(mk, { sumPct, wins, read, readings });
    }

    const minQualifiedRead = maxRead > 0 ? Math.max(1, Math.ceil(maxRead * 0.45)) : 1;
    columns.push({ meta: pillar, benches, maxRead, minQualifiedRead });

    const qualified: { mk: string; index: number; wins: number; read: number }[] = [];
    for (const [mk, agg] of raw.entries()) {
      const index = agg.sumPct / agg.read;
      if (agg.read >= minQualifiedRead) {
        qualified.push({ mk, index, wins: agg.wins, read: agg.read });
      }
    }
    qualified.sort((a, b) => {
      if (Math.abs(b.index - a.index) > 0.05) return b.index - a.index;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.read - a.read;
    });

    const allQualTied =
      qualified.length >= 2 && qualified.every((q) => Math.abs(q.index - qualified[0].index) <= 0.05);

    const rankByMk = new Map<string, number>();
    let curRank = 1;
    qualified.forEach((q, idx) => {
      if (idx > 0 && Math.abs(q.index - qualified[idx - 1].index) > 0.05) {
        curRank = idx + 1;
      }
      rankByMk.set(q.mk, curRank);
    });

    for (const [mk, agg] of raw.entries()) {
      const index = agg.sumPct / agg.read;
      const isQualified = agg.read >= minQualifiedRead;
      const rank = isQualified && !allQualTied ? (rankByMk.get(mk) ?? null) : null;
      const isLeader = isQualified && !allQualTied && rank === 1 && qualified.length >= 1;
      cells.get(mk)!.set(pillar.key, {
        pillar: pillar.key,
        index,
        rank,
        rankedTotal: qualified.length,
        wins: agg.wins,
        read: agg.read,
        total: benches.length,
        qualified: isQualified,
        isLeader,
        readings: agg.readings,
      });
    }
  }

  const totalPillars = columns.length;
  const summaryByModel = new Map<string, PillarModelSummary>();
  for (const mk of cohortKeys) {
    const mCells = cells.get(mk)!;
    const mScores = bestByModelBench.get(mk);
    let sumIdx = 0;
    let covered = 0;
    let readTotal = 0;
    let wins = 0;
    for (const col of columns) {
      const cell = mCells.get(col.meta.key);
      if (!cell) continue;
      readTotal += cell.read;
      wins += cell.wins;
      if (cell.qualified) {
        sumIdx += cell.index;
        covered += 1;
      }
    }
    // Count distinct wins across lensBenches so overlapping backfire keys don't double-count
    let distinctWins = 0;
    let distinctRead = 0;
    for (const b of lensBenches) {
      const stat = benchPctByModel.get(b.key)?.get(mk);
      if (stat) {
        distinctRead += 1;
        if (stat.isLead) distinctWins += 1;
      }
    }
    summaryByModel.set(mk, {
      avgIndex: covered > 0 ? sumIdx / covered : null,
      pillarsCovered: covered,
      totalPillars,
      readTotal: distinctRead || readTotal,
      benchTotal: lensBenches.length,
      wins: distinctWins || wins,
      fullCoverage: totalPillars > 0 && covered === totalPillars,
      backfireFlags: detectBackfireFlags(mScores),
    });
  }

  return { lens, columns, cells, summaryByModel, lensBenches };
}

export interface TraitGroupRow {
  value: string;
  label: string;
  shortLabel: string;
  hint: string;
  count: number;
  medianParamsM: number | null;
  medianScore: number | null;
  meanScore: number | null;
  bestScore: number | null;
  bestModel: FleetModel | null;
  pillarMedians: Partial<Record<PillarKey, number>>;
  models: {
    model: FleetModel;
    spec: ModelCharacteristics;
    score: number | null;
    fullCoverage: boolean;
  }[];
}

function medianOf(nums: number[]): number | null {
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * Group models along any architectural characteristic axis (mixer, residual, attention, qkNorm, posEncoding, stage, shape)
 * and compute median/mean/best percentile scores for the active lens and optional target pillar.
 */
export function computeTraitBreakdown(
  axis: TraitAxisKey,
  models: FleetModel[],
  pillarScorecard: PillarScorecard,
  targetPillar: PillarKey | 'overall' = 'overall',
): TraitGroupRow[] {
  const axisMeta = traitAxisMeta(axis);
  const buckets = new Map<string, TraitGroupRow['models']>();

  for (const m of models) {
    const spec = characteristicsOf(m);
    const val = traitValueOf(spec, axis);
    const summary = pillarScorecard.summaryByModel.get(m.model_key);
    const score =
      targetPillar === 'overall'
        ? (summary?.avgIndex ?? null)
        : (pillarScorecard.cells.get(m.model_key)?.get(targetPillar)?.index ?? null);
    const entry = {
      model: m,
      spec,
      score,
      fullCoverage: summary?.fullCoverage ?? false,
    };
    const list = buckets.get(val);
    if (list) list.push(entry);
    else buckets.set(val, [entry]);
  }

  const rows: TraitGroupRow[] = [];
  for (const opt of axisMeta.options) {
    const list = buckets.get(opt.value);
    if (!list || !list.length) continue;

    list.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    const validScores = list.map((x) => x.score).filter((v): v is number => v != null && Number.isFinite(v));
    const validParams = list
      .map((x) => x.model.params_m)
      .filter((p): p is number => p != null && Number.isFinite(p));

    const pillarMedians: Partial<Record<PillarKey, number>> = {};
    for (const p of PILLARS) {
      const pVals = list
        .map((x) => pillarScorecard.cells.get(x.model.model_key)?.get(p.key)?.index)
        .filter((v): v is number => v != null && Number.isFinite(v));
      const med = medianOf(pVals);
      if (med != null) pillarMedians[p.key] = med;
    }

    const bestEntry = list.find((x) => x.score != null) ?? list[0];
    rows.push({
      value: opt.value,
      label: opt.label,
      shortLabel: opt.shortLabel,
      hint: opt.hint,
      count: list.length,
      medianParamsM: medianOf(validParams),
      medianScore: medianOf(validScores),
      meanScore: validScores.length ? validScores.reduce((a, b) => a + b, 0) / validScores.length : null,
      bestScore: bestEntry?.score ?? null,
      bestModel: bestEntry?.model ?? null,
      pillarMedians,
      models: list,
    });
  }

  // Also include any uncategorized value defensively
  for (const [val, list] of buckets.entries()) {
    if (rows.some((r) => r.value === val)) continue;
    const opt = traitOptionMeta(axis, val);
    const validScores = list.map((x) => x.score).filter((v): v is number => v != null);
    rows.push({
      value: val,
      label: opt.label,
      shortLabel: opt.shortLabel,
      hint: opt.hint,
      count: list.length,
      medianParamsM: medianOf(list.map((x) => x.model.params_m).filter((p): p is number => p != null)),
      medianScore: medianOf(validScores),
      meanScore: validScores.length ? validScores.reduce((a, b) => a + b, 0) / validScores.length : null,
      bestScore: validScores.length ? Math.max(...validScores) : null,
      bestModel: list[0]?.model ?? null,
      pillarMedians: {},
      models: list,
    });
  }

  rows.sort((a, b) => (b.medianScore ?? -1) - (a.medianScore ?? -1));
  return rows;
}
