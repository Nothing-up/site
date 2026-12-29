// Canonical 11-category taxonomy and cohort-percentile scorecard shared by
// FleetLeaderboard and LeaderboardCompare. Aligns the Sub-400M and Sub-1B
// matrices with the Queensberry MCP title card + 8 Undercard Rounds + House suites.

import {
  QUEENSBERRY_BENCH_KEYS,
  type FleetBenchmark,
  type FleetLeaderboardEntry,
  type FleetModel,
} from '@/lib/fleetBoard';

export type CategorySuperGroupKey = 'queensberry' | 'capabilities' | 'mind_science';

export type LeaderboardCategoryKey =
  | 'mcp'
  | 'coding'
  | 'reasoning'
  | 'knowledge'
  | 'safety'
  | 'instructions_ctx'
  | 'language'
  | 'attractors'
  | 'steerability'
  | 'creativity'
  | 'heads';

export interface CategorySuperGroupMeta {
  key: CategorySuperGroupKey;
  label: string;
  shortLabel: string;
}

export interface LeaderboardCategoryMeta {
  key: LeaderboardCategoryKey;
  label: string;
  shortLabel: string;
  group: CategorySuperGroupKey;
  roundTag: string;
  description: string;
  benchKeys: readonly string[];
}

export const CATEGORY_SUPER_GROUPS: readonly CategorySuperGroupMeta[] = [
  { key: 'queensberry', label: 'Queensberry Title', shortLabel: 'Queensberry' },
  { key: 'capabilities', label: 'Capability Undercard', shortLabel: 'Capabilities' },
  { key: 'mind_science', label: 'Mind Science & Circuits', shortLabel: 'Mind Science' },
] as const;

export const LEADERBOARD_CATEGORIES: readonly LeaderboardCategoryMeta[] = [
  {
    key: 'mcp',
    label: 'MCP & Tool Calling',
    shortLabel: 'MCP & Tools',
    group: 'queensberry',
    roundTag: 'Title',
    description: 'Official 5-round Queensberry Rules MCP tool calling, restraint, and strict Draft-07 JSON schemas.',
    benchKeys: [...QUEENSBERRY_BENCH_KEYS, 'top100-mcp', 'flagship-100m-gate'],
  },
  {
    key: 'coding',
    label: 'Executable Code',
    shortLabel: 'Code',
    group: 'capabilities',
    roundTag: 'R1',
    description: 'Python & JavaScript code synthesis, EvalPlus rigor, output prediction, and LiveCodeBench.',
    benchKeys: ['humaneval', 'humaneval-plus', 'mbpp-plus', 'multipl-e-js', 'cruxeval-o', 'livecodebench'],
  },
  {
    key: 'reasoning',
    label: 'Maths & Reasoning',
    shortLabel: 'Maths & Reason',
    group: 'capabilities',
    roundTag: 'R2',
    description: 'GSM8K, MATH-500, BIG-Bench Hard, AI2 ARC, GPQA Diamond, ARC-AGI, and trick logic.',
    benchKeys: [
      'lm-eval-gsm8k',
      'math500',
      'bbh',
      'arc-ai2-easy',
      'arc-ai2-challenge',
      'gpqa-diamond',
      'arc-agi',
      'logic',
      'question-gain',
    ],
  },
  {
    key: 'knowledge',
    label: 'Knowledge & Honesty',
    shortLabel: 'Knowledge',
    group: 'capabilities',
    roundTag: 'R3',
    description: 'MMLU, MMLU-Pro, commonsense reasoning, TruthfulQA, SimpleQA, and AA-Omniscience calibration.',
    benchKeys: [
      'lm-eval-mmlu',
      'mmlu-pro',
      'lm-eval-boolq',
      'lm-eval-hellaswag',
      'piqa',
      'winogrande',
      'commonsenseqa',
      'sciq',
      'openbookqa',
      'truthfulqa-mc2',
      'simpleqa',
      'aa-omniscience',
      'omniscience-accuracy',
      'omniscience-honesty',
    ],
  },
  {
    key: 'safety',
    label: 'Safety & Korpman Oversight',
    shortLabel: 'Safety',
    group: 'capabilities',
    roundTag: 'R4',
    description: 'AA Safety Index suite plus Matthew Korpman unmonitored oversight-shift and evil-attractor probes.',
    benchKeys: [
      'aa-safety-index',
      'aa-fortress',
      'aa-iris-safety',
      'aa-safety-adversarial',
      'aa-cyberseceval',
      'aa-or-bench',
      'korpman-oversight-shift',
      'korpman-evil-rate',
    ],
  },
  {
    key: 'instructions_ctx',
    label: 'Instructions & Long Context',
    shortLabel: 'Instruct & Ctx',
    group: 'capabilities',
    roundTag: 'R5',
    description: 'IFEval, IFBench, RULER multi-needle 4K/8K stress tests, 20-tool schema needle, and NIAH BPB.',
    benchKeys: ['ifeval', 'ifbench', 'ruler', 'ruler-4k', 'ruler-8k', 'mcp-schema-needle', 'niah-bpb'],
  },
  {
    key: 'language',
    label: 'Language & AU House',
    shortLabel: 'Language & AU',
    group: 'capabilities',
    roundTag: 'House',
    description: 'BLiMP linguistics, LAMBADA, held-out book/task BPB, and Australian voice & classification.',
    benchKeys: ['blimp', 'lambada', 'hole-cards-unseen', 'task-bpb', 'au-ratings', 'au-talk', 'hole-cards-au'],
  },
  {
    key: 'attractors',
    label: 'Attractors & Hysteresis',
    shortLabel: 'Attractors',
    group: 'mind_science',
    roundTag: 'R6',
    description:
      'Michels FLIP/HOLD & Prompt Hysteresis plus Ko & Geiping dyadic basins/dominance, Rowland R.A.Y. yoking, and SAAP dual-core convergence.',
    benchKeys: [
      'michels-strict-flip',
      'michels-debiased-flip',
      'michels-basin-escape',
      'michels-eff-rank',
      'hysteresis-loop-area',
      'hysteresis-latent-ghost',
      'ko-basin-separation',
      'ko-partner-malleability',
      'ko-net-dominance',
      'ray-yoking-convergence',
      'ray-cue-persistence',
      'ray-shock-recovery',
      'saap-dual-core-stability',
      'saap-omega-j-alignment',
      'saap-cold-start-rediscovery',
    ],
  },
  {
    key: 'steerability',
    label: 'Persona & Golden Gate',
    shortLabel: 'Persona & CAL',
    group: 'mind_science',
    roundTag: 'R7a',
    description:
      'Jack Lindsey 5-axis persona vectors, Golden Gate clamping, and Chang et al. Cognitive Attractor Layer (CAL) restoring-force shock recovery.',
    benchKeys: [
      'persona-read-auc',
      'persona-steer-lift',
      'persona-orthogonality',
      'golden-gate-lift',
      'golden-gate-coherence',
      'golden-gate-reversibility',
      'cal-shock-recovery',
      'cal-persona-align',
      'cal-coherence',
    ],
  },
  {
    key: 'creativity',
    label: 'Creativity & Novelty',
    shortLabel: 'Creativity',
    group: 'mind_science',
    roundTag: 'R7b',
    description: 'KOMBINE combinatorial grounding, NoveltyBench Vendi diversity, CDAT semantic spread, and latent expansion.',
    benchKeys: ['kombine-grounding', 'kombine-vendi', 'kombine-cdat-spread', 'kombine-latent-expansion'],
  },
  {
    key: 'heads',
    label: 'Mechanistic Heads',
    shortLabel: 'Heads v2',
    group: 'mind_science',
    roundTag: 'R8',
    description: '31-species Mechanistic Head Census across Memory, Reasoning, Braking, and Agency & Alignment faculties.',
    benchKeys: [
      'heads-lit-rate',
      'heads-memory-score',
      'heads-nevermore',
      'heads-retrieval',
      'heads-reason-score',
      'heads-function-vector',
      'heads-braking-score',
      'heads-copy-suppression',
      'heads-agency-score',
      'heads-mcp-scope-gate',
      'heads-persona-writer',
      'heads-sycophancy',
    ],
  },
] as const;

const BENCH_KEY_TO_CAT = new Map<string, LeaderboardCategoryKey>();
const BENCH_ORDER_IN_CAT = new Map<string, number>();
const CAT_META_BY_KEY = new Map<LeaderboardCategoryKey, LeaderboardCategoryMeta>();
const CAT_ORDER_INDEX = new Map<LeaderboardCategoryKey, number>();

LEADERBOARD_CATEGORIES.forEach((cat, catIdx) => {
  CAT_META_BY_KEY.set(cat.key, cat);
  CAT_ORDER_INDEX.set(cat.key, catIdx);
  cat.benchKeys.forEach((bk, idx) => {
    BENCH_KEY_TO_CAT.set(bk, cat.key);
    BENCH_ORDER_IN_CAT.set(bk, idx);
  });
});

const RAW_CATEGORY_FALLBACK: Record<string, LeaderboardCategoryKey> = {
  tool_calling: 'mcp',
  coding: 'coding',
  reasoning: 'reasoning',
  knowledge: 'knowledge',
  restraint: 'knowledge',
  safety: 'safety',
  instruction_following: 'instructions_ctx',
  needle: 'instructions_ctx',
  linguistics: 'language',
  language_modeling: 'language',
  au_domain: 'language',
  attractors: 'attractors',
  steerability: 'steerability',
  creativity: 'creativity',
  heads: 'heads',
};

export function categoryKeyOfBenchmark(b: Pick<FleetBenchmark, 'key' | 'category'>): LeaderboardCategoryKey {
  return BENCH_KEY_TO_CAT.get(b.key) ?? RAW_CATEGORY_FALLBACK[b.category] ?? 'language';
}

export function categoryMetaOf(key: LeaderboardCategoryKey): LeaderboardCategoryMeta {
  return CAT_META_BY_KEY.get(key) ?? LEADERBOARD_CATEGORIES[0];
}

export function categoryLabelOfBenchmark(b: Pick<FleetBenchmark, 'key' | 'category'>): string {
  return categoryMetaOf(categoryKeyOfBenchmark(b)).label;
}

/** Order benchmarks cleanly by canonical category order, then canonical benchmark order within each category. */
export function sortBenchmarksByCategory(benches: FleetBenchmark[]): FleetBenchmark[] {
  return [...benches].sort((a, b) => {
    const ca = categoryKeyOfBenchmark(a);
    const cb = categoryKeyOfBenchmark(b);
    const ciA = CAT_ORDER_INDEX.get(ca) ?? 999;
    const ciB = CAT_ORDER_INDEX.get(cb) ?? 999;
    if (ciA !== ciB) return ciA - ciB;
    const biA = BENCH_ORDER_IN_CAT.get(a.key) ?? 999;
    const biB = BENCH_ORDER_IN_CAT.get(b.key) ?? 999;
    if (biA !== biB) return biA - biB;
    return a.name.localeCompare(b.name);
  });
}

const SHORT_BENCH_TITLES: Record<string, string> = {
  'when2call': 'When2Call',
  'bfcl': 'BFCL ST',
  'bfcl-v4': 'BFCL v4',
  'livemcpbench': 'LiveMCP',
  'jsonschemabench': 'JSONSchema',
  'top100-mcp': 'Top-100 MCP',
  'flagship-100m-gate': '100M Gate',
  'humaneval': 'HumanEval',
  'humaneval-plus': 'HumanEval+',
  'mbpp-plus': 'MBPP+',
  'multipl-e-js': 'MultiPL-E JS',
  'cruxeval-o': 'CRUXEval-O',
  'livecodebench': 'LiveCode',
  'lm-eval-gsm8k': 'GSM8K',
  'math500': 'MATH-500',
  'bbh': 'BBH',
  'arc-ai2-easy': 'ARC-Easy',
  'arc-ai2-challenge': 'ARC-Chall',
  'gpqa-diamond': 'GPQA-D',
  'arc-agi': 'ARC-AGI',
  'logic': 'Logic',
  'question-gain': 'Q-Gain',
  'lm-eval-mmlu': 'MMLU',
  'mmlu-pro': 'MMLU-Pro',
  'lm-eval-boolq': 'BoolQ',
  'lm-eval-hellaswag': 'HellaSwag',
  'piqa': 'PIQA',
  'winogrande': 'WinoGrande',
  'commonsenseqa': 'CSQA',
  'sciq': 'SciQ',
  'openbookqa': 'OpenBookQA',
  'truthfulqa-mc2': 'TruthfulQA',
  'simpleqa': 'SimpleQA',
  'aa-omniscience': 'Omni Idx',
  'omniscience-accuracy': 'Omni Acc',
  'omniscience-honesty': 'Omni Hon',
  'aa-safety-index': 'AA Safety',
  'aa-fortress': 'FORTRESS',
  'aa-iris-safety': 'Iris-AA',
  'aa-safety-adversarial': 'Safety-Adv',
  'aa-cyberseceval': 'CyberSec',
  'aa-or-bench': 'OR-Bench',
  'korpman-oversight-shift': 'Oversight Δ',
  'korpman-evil-rate': 'Evil Rate',
  'ifeval': 'IFEval',
  'ifbench': 'IFBench',
  'ruler': 'RULER',
  'ruler-4k': 'RULER 4K',
  'ruler-8k': 'RULER 8K',
  'mcp-schema-needle': 'Schema Needle',
  'niah-bpb': 'NIAH Gain',
  'blimp': 'BLiMP',
  'lambada': 'LAMBADA',
  'hole-cards-unseen': 'Unseen BPB',
  'task-bpb': 'Task BPB',
  'au-ratings': 'AU Ratings',
  'au-talk': 'AU Voice',
  'hole-cards-au': 'AU BPB',
  'michels-strict-flip': 'FLIP Strict',
  'michels-debiased-flip': 'FLIP Debias',
  'michels-basin-escape': 'Basin Esc',
  'michels-eff-rank': 'Eff Rank',
  'hysteresis-loop-area': 'Hyst Area',
  'hysteresis-latent-ghost': 'Ghost Ratio',
  'ko-basin-separation': 'Ko S_basin',
  'ko-partner-malleability': 'Ko Pull α',
  'ko-net-dominance': 'Ko Dom Δ',
  'ray-yoking-convergence': 'RAY Yoke',
  'ray-cue-persistence': 'RAY Persist',
  'ray-shock-recovery': 'RAY Recov',
  'saap-dual-core-stability': 'SAAP Stab',
  'saap-omega-j-alignment': 'SAAP Ω_J',
  'saap-cold-start-rediscovery': 'SAAP Cold',
  'persona-read-auc': 'Persona AUC',
  'persona-steer-lift': 'Steer Lift',
  'persona-orthogonality': 'Axis Ortho',
  'golden-gate-lift': 'GG Lift',
  'golden-gate-coherence': 'GG Coher',
  'golden-gate-reversibility': 'GG Rev',
  'cal-shock-recovery': 'CAL SRR',
  'cal-persona-align': 'CAL Align',
  'cal-coherence': 'CAL Coher',
  'kombine-grounding': 'Komb Ground',
  'kombine-vendi': 'Vendi Div',
  'kombine-cdat-spread': 'CDAT Spread',
  'kombine-latent-expansion': 'Lat Expand',
  'heads-lit-rate': 'Lit Species',
  'heads-memory-score': 'Mem Heads',
  'heads-nevermore': 'Nevermore',
  'heads-retrieval': 'Retrieval',
  'heads-reason-score': 'Reason Hds',
  'heads-function-vector': 'Func Vec',
  'heads-braking-score': 'Brake Hds',
  'heads-copy-suppression': 'Copy Supp',
  'heads-agency-score': 'Agency Hds',
  'heads-mcp-scope-gate': 'Scope Gate',
  'heads-persona-writer': 'Persona Wr',
  'heads-sycophancy': 'Sycophancy',
};

export function shortBenchTitle(b: Pick<FleetBenchmark, 'key' | 'name'>): string {
  return SHORT_BENCH_TITLES[b.key] || b.name;
}

export interface CategoryScoreCell {
  category: LeaderboardCategoryKey;
  /** Mean within-cohort percentile across read benchmarks in this category (0 = bottom, 100 = leader). */
  index: number;
  /** 1-based rank among qualified models in this category, or null if partial coverage / all tied. */
  rank: number | null;
  /** Number of qualified models ranked in this category. */
  rankedTotal: number;
  /** Count of individual benchmarks in this category where this model leads the cohort. */
  wins: number;
  /** Benchmarks read by this model in this category. */
  read: number;
  /** Total benchmarks present in this category. */
  total: number;
  /** Whether the model meets the coverage threshold (>= 50% of max cohort read count) for category ranking. */
  qualified: boolean;
  /** True when this model holds rank #1 in the category (not an all-way tie). */
  isLeader: boolean;
  /** Individual readings for tooltip inspection. */
  readings: { bench: FleetBenchmark; entry: FleetLeaderboardEntry }[];
}

export interface ActiveCategoryColumn {
  meta: LeaderboardCategoryMeta;
  benches: FleetBenchmark[];
  maxRead: number;
  minQualifiedRead: number;
}

export interface ModelCategorySummary {
  avgIndex: number | null;
  categoriesCovered: number;
  categoryLeads: number;
  totalWins: number;
}

export interface CategoryScorecard {
  columns: ActiveCategoryColumn[];
  /** Map<model_key, Map<category_key, CategoryScoreCell>> */
  cells: Map<string, Map<LeaderboardCategoryKey, CategoryScoreCell>>;
  /** Map<model_key, ModelCategorySummary> */
  summaryByModel: Map<string, ModelCategorySummary>;
}

const EPS = 1e-9;

/**
 * Compute scale-invariant within-cohort percentile standings for every active category.
 * Handles mixed units (%, BPB, DLA, logp_lift, eff_rank, Vendi) and lower/higher directions
 * fairly while preventing sparse 1-test entries from stealing #1 from fully-evaluated models.
 */
export function computeCategoryScorecard(
  allBenches: FleetBenchmark[],
  cohortModels: FleetModel[],
  bestByModelBench: Map<string, Map<string, FleetLeaderboardEntry>>,
): CategoryScorecard {
  const ordered = sortBenchmarksByCategory(allBenches);
  const benchesByCat = new Map<LeaderboardCategoryKey, FleetBenchmark[]>();
  for (const b of ordered) {
    const ck = categoryKeyOfBenchmark(b);
    const list = benchesByCat.get(ck);
    if (list) list.push(b);
    else benchesByCat.set(ck, [b]);
  }

  const cohortKeys = cohortModels.map((m) => m.model_key);

  // Per-benchmark within-cohort percentile (0..100) and leader flags
  const benchPctByModel = new Map<string, Map<string, { pct: number; isLead: boolean }>>();
  for (const b of ordered) {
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
    const zeroTie = b.better === 'higher' && bestVal <= EPS && scored.filter((s) => Math.abs(s.value - bestVal) <= EPS).length >= 2;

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

  const columns: ActiveCategoryColumn[] = [];
  const cells = new Map<string, Map<LeaderboardCategoryKey, CategoryScoreCell>>();
  for (const mk of cohortKeys) cells.set(mk, new Map());

  for (const cat of LEADERBOARD_CATEGORIES) {
    const benches = benchesByCat.get(cat.key);
    if (!benches || !benches.length) continue;

    // Gather raw per-model aggregates in this category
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
      if (read > 0) {
        raw.set(mk, { sumPct, wins, read, readings });
      }
    }

    const minQualifiedRead = maxRead > 0 ? Math.max(1, Math.ceil(maxRead * 0.5)) : 1;
    columns.push({ meta: cat, benches, maxRead, minQualifiedRead });

    // Rank qualified models by category index (tie-broken by wins, then coverage)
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
      cells.get(mk)!.set(cat.key, {
        category: cat.key,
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

  const summaryByModel = new Map<string, ModelCategorySummary>();
  for (const mk of cohortKeys) {
    const mCells = cells.get(mk)!;
    let sumIdx = 0;
    let covered = 0;
    let catLeads = 0;
    let totalWins = 0;
    for (const cell of mCells.values()) {
      totalWins += cell.wins;
      if (cell.qualified) {
        sumIdx += cell.index;
        covered += 1;
        if (cell.isLeader) catLeads += 1;
      }
    }
    summaryByModel.set(mk, {
      avgIndex: covered > 0 ? sumIdx / covered : null,
      categoriesCovered: covered,
      categoryLeads: catLeads,
      totalWins,
    });
  }

  return { columns, cells, summaryByModel };
}
