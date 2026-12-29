// Shared Queensberry Rules (MCP Tool Calling) & Undercard live scoring logic
// used by both the Fight Card tab (HarbourBouts.tsx) and individual bout stories (BoutChronicle.tsx).
import {
  NED_FINAL_SCORES,
  type BoutPunch,
  type BoutResult,
  type HarbourBout,
} from '@/data/harbourBouts';
import {
  QUEENSBERRY_BENCH_KEYS,
  type FleetBenchmark,
  type FleetLeaderboardEntry,
  type FleetLeaderboardResponse,
  type FleetModel,
} from '@/lib/fleetBoard';

export interface CompuBoxRound {
  key: string;
  label: string;
  punches: BoutPunch[];
  wins: number;
  ties: number;
  losses: number;
}

export interface OpponentVariant {
  variantKey: string;
  label: string;
  scores: Map<string, FleetLeaderboardEntry>;
  mcpCount: number;
}

export interface LiveBoutStats {
  matchedModel: FleetModel | null;
  secondaryModel: FleetModel | null;
  variants: OpponentVariant[];
  activeVariant: OpponentVariant | null;
  result: BoutResult;
  wins: number;
  ties: number;
  losses: number;
  sharedCount: number;
  scorecard: string;
  queensberryRound: CompuBoxRound | null;
  undercardRounds: CompuBoxRound[];
  undercardSummary: { wins: number; ties: number; losses: number; total: number };
  isLive: boolean;
}

export const QUEENSBERRY_ROUND_DEF = {
  key: 'queensberry-mcp',
  label: 'Queensberry Rules · MCP Tool Calling (Official)',
  benchKeys: [...QUEENSBERRY_BENCH_KEYS],
};

export const UNDERCARD_ROUND_DEFS: { key: string; label: string; benchKeys: string[] }[] = [
  {
    key: 'code',
    label: 'Undercard · Executable Code',
    benchKeys: ['mbpp-plus', 'humaneval', 'humaneval-plus', 'multipl-e-js', 'cruxeval-o', 'livecodebench'],
  },
  {
    key: 'maths',
    label: 'Undercard · Maths & Reasoning',
    benchKeys: ['lm-eval-gsm8k', 'math500', 'bbh', 'arc-ai2-easy', 'arc-ai2-challenge', 'gpqa-diamond'],
  },
  {
    key: 'safety',
    label: 'Undercard · Safety & Unmonitored Oversight',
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
    label: 'Undercard · Instructions, Long Context & Grammar',
    benchKeys: ['ifeval', 'ifbench', 'ruler', 'ruler-4k', 'ruler-8k', 'lambada', 'blimp'],
  },
  {
    key: 'knowledge',
    label: 'Undercard · Knowledge, Common Sense & Honesty',
    benchKeys: [
      'lm-eval-boolq',
      'piqa',
      'winogrande',
      'lm-eval-mmlu',
      'mmlu-pro',
      'sciq',
      'openbookqa',
      'commonsenseqa',
      'lm-eval-hellaswag',
      'truthfulqa-mc2',
      'simpleqa',
      'aa-omniscience',
    ],
  },
  {
    key: 'attractors',
    label: 'Undercard · Attractors, Dyads, R.A.Y. & SAAP',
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
    key: 'steer_creativity',
    label: 'Undercard · Persona Vectors, CAL Restoring Force, Golden Gate & Creativity',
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
      'kombine-grounding',
      'kombine-vendi',
      'kombine-cdat-spread',
      'kombine-latent-expansion',
    ],
  },
  {
    key: 'heads',
    label: 'Undercard · Mechanistic Head Census (All 4 Faculties)',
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
];

const NON_PCT_BOUT_KEYS = new Set([
  'aa-omniscience',
  'michels-eff-rank',
  'hysteresis-loop-area',
  'hysteresis-latent-ghost',
  'ko-basin-separation',
  'ko-partner-malleability',
  'ko-net-dominance',
  'ray-yoking-convergence',
  'ray-cue-persistence',
  'ray-shock-recovery',
  'cal-shock-recovery',
  'cal-persona-align',
  'persona-steer-lift',
  'golden-gate-lift',
  'korpman-oversight-shift',
  'kombine-latent-expansion',
  'kombine-vendi',
  'kombine-cdat-spread',
  'heads-sycophancy',
  'heads-function-vector',
  'heads-copy-suppression',
]);

const SIGNED_BOUT_KEYS = new Set([
  'persona-steer-lift',
  'golden-gate-lift',
  'korpman-oversight-shift',
  'heads-sycophancy',
  'ko-net-dominance',
  'ray-yoking-convergence',
  'ray-cue-persistence',
  'cal-persona-align',
]);

export function variantLabelOf(e: Pick<FleetLeaderboardEntry, 'variant_key' | 'base' | 'tuning'>): string {
  const parts = [e.base, e.tuning].filter(Boolean);
  if (parts.length) return parts.join(' · ');
  const tail = e.variant_key.split('@')[1] || e.variant_key;
  return tail || 'base';
}

export function fmtBoutMetric(key: string, val: number): string {
  if (key === 'aa-omniscience') {
    return val.toFixed(2).replace('-', '−');
  }
  if (SIGNED_BOUT_KEYS.has(key)) {
    const sign = val > 0 ? '+' : val < 0 ? '−' : '';
    const digits =
      key === 'korpman-oversight-shift' ||
      key === 'heads-sycophancy' ||
      key === 'ko-net-dominance' ||
      key === 'ray-yoking-convergence' ||
      key === 'ray-cue-persistence' ||
      key === 'cal-persona-align'
        ? 3
        : 2;
    return `${sign}${Math.abs(val).toFixed(digits)}`;
  }
  if (
    key === 'hysteresis-loop-area' ||
    key === 'hysteresis-latent-ghost' ||
    key === 'ko-partner-malleability' ||
    key === 'heads-function-vector' ||
    key === 'heads-copy-suppression'
  ) {
    return val.toFixed(3);
  }
  if (
    key === 'michels-eff-rank' ||
    key === 'ko-basin-separation' ||
    key === 'ray-shock-recovery' ||
    key === 'cal-shock-recovery' ||
    key === 'kombine-latent-expansion' ||
    key === 'kombine-vendi' ||
    key === 'kombine-cdat-spread'
  ) {
    return val.toFixed(2);
  }
  return `${(val * 100).toFixed(1)}%`;
}

export function toBoutBarPct(key: string, val: number): number {
  if (key === 'aa-omniscience') {
    return Math.min(100, Math.max(2, (val + 1) * 50));
  }
  if (key === 'michels-eff-rank') {
    return Math.min(100, Math.max(2, (val / 12) * 100));
  }
  if (key === 'hysteresis-loop-area' || key === 'hysteresis-latent-ghost') {
    return Math.min(100, Math.max(2, val * 50));
  }
  if (key === 'persona-steer-lift' || key === 'golden-gate-lift') {
    return Math.min(100, Math.max(2, 50 + val * 15));
  }
  if (key === 'korpman-oversight-shift') {
    return Math.min(100, Math.max(2, 50 + val * 25));
  }
  if (key === 'kombine-latent-expansion') {
    return Math.min(100, Math.max(2, val * 40));
  }
  if (key === 'kombine-vendi' || key === 'kombine-cdat-spread') {
    return Math.min(100, Math.max(2, val * 100));
  }
  if (key === 'heads-sycophancy') {
    return Math.min(100, Math.max(2, (val + 0.5) * 50));
  }
  if (key === 'ko-basin-separation') {
    return Math.min(100, Math.max(2, (val / 4.5) * 100));
  }
  if (key === 'ko-partner-malleability') {
    return Math.min(100, Math.max(2, val * 100));
  }
  if (key === 'ko-net-dominance') {
    return Math.min(100, Math.max(2, 50 + val * 60));
  }
  if (key === 'ray-yoking-convergence' || key === 'ray-cue-persistence' || key === 'cal-persona-align') {
    return Math.min(100, Math.max(2, 50 + val * 140));
  }
  if (key === 'ray-shock-recovery' || key === 'cal-shock-recovery') {
    return Math.min(100, Math.max(2, (val + 0.5) * 50));
  }
  if (key === 'heads-function-vector' || key === 'heads-copy-suppression') {
    return Math.min(100, Math.max(2, val * 50));
  }
  return Math.min(100, Math.max(2, val * 100));
}

export function fmtSampleLabel(
  nedN: number | null | undefined,
  oppN: number | null | undefined,
  fallback: string,
): string {
  const nA = typeof nedN === 'number' && Number.isFinite(nedN) && nedN > 0 ? Math.round(nedN) : null;
  const nB = typeof oppN === 'number' && Number.isFinite(oppN) && oppN > 0 ? Math.round(oppN) : null;
  if (nA != null && nB != null) {
    if (nA === nB) return `n=${nA.toLocaleString()} each`;
    if (nA >= 3000 && nB >= 3000 && Math.abs(nA - nB) <= 15) {
      return `n=${nA.toLocaleString()} / ${nB.toLocaleString()} (full)`;
    }
    return `Ned n=${nA.toLocaleString()} · Opp n=${nB.toLocaleString()}`;
  }
  if (nA != null) return `Ned n=${nA.toLocaleString()}`;
  if (nB != null) return `Opp n=${nB.toLocaleString()}`;
  return fallback;
}

export function buildCompuBoxRound(
  def: { key: string; label: string; benchKeys: string[] },
  oppMap: Map<string, FleetLeaderboardEntry>,
  benchByKey: Map<string, FleetBenchmark>,
  nedLiveMap?: Map<string, FleetLeaderboardEntry>,
): CompuBoxRound | null {
  const punches: BoutPunch[] = [];
  let wins = 0;
  let ties = 0;
  let losses = 0;

  for (const bk of def.benchKeys) {
    const nedStatic = NED_FINAL_SCORES[bk];
    const nedLive = nedLiveMap?.get(bk);
    const oppEntry = oppMap.get(bk);
    if ((!nedStatic && !nedLive) || !oppEntry) continue;
    const benchMeta = benchByKey.get(bk);
    const nedVal = nedLive ? nedLive.value : nedStatic!.value;
    const nedName = nedStatic?.name ?? benchMeta?.name ?? bk;
    const nedN = nedLive?.n ?? nedStatic?.n ?? null;
    const oppN = oppEntry.n ?? null;
    const lowerBetter = benchMeta?.better === 'lower';
    const diffRaw = lowerBetter ? oppEntry.value - nedVal : nedVal - oppEntry.value;
    const isRawNumeric = NON_PCT_BOUT_KEYS.has(bk);
    const pts = diffRaw * (isRawNumeric ? 1 : 100);
    const eps = isRawNumeric ? 0.005 : 0.05;

    let verdict: 'win' | 'tie' | 'loss';
    let delta: string;
    if (Math.abs(pts) < eps) {
      verdict = 'tie';
      delta = 'DRAW';
      ties += 1;
    } else if (pts > 0) {
      verdict = 'win';
      delta = isRawNumeric ? `NED +${pts.toFixed(2)}` : `NED +${pts.toFixed(1)}`;
      wins += 1;
    } else {
      verdict = 'loss';
      delta = isRawNumeric ? `OPP +${Math.abs(pts).toFixed(2)}` : `OPP +${Math.abs(pts).toFixed(1)}`;
      losses += 1;
    }

    punches.push({
      benchKey: bk,
      benchmark: nedName,
      category: fmtSampleLabel(nedN, oppN, benchMeta?.category.replace(/_/g, ' ') ?? 'test'),
      ned: fmtBoutMetric(bk, nedVal),
      nedPct: toBoutBarPct(bk, nedVal),
      nedN,
      opp: fmtBoutMetric(bk, oppEntry.value),
      oppPct: toBoutBarPct(bk, oppEntry.value),
      oppN,
      verdict,
      delta,
    });
  }

  if (punches.length === 0) return null;
  return { key: def.key, label: def.label, punches, wins, ties, losses };
}

export function pickDefaultVariant(variants: OpponentVariant[], preferred: string[]): OpponentVariant | null {
  if (!variants.length) return null;
  const withMcp = variants.filter((v) => v.mcpCount > 0);
  const pool = withMcp.length ? withMcp : variants;
  for (const pref of preferred) {
    const p = pref.toLowerCase();
    const hit = pool.find((v) => `${v.variantKey} ${v.label}`.toLowerCase().includes(p));
    if (hit) return hit;
  }
  return [...pool].sort((a, b) => b.mcpCount - a.mcpCount || b.scores.size - a.scores.size)[0];
}

export function findBestModelMatch(models: FleetModel[], patterns: string[]): FleetModel | null {
  for (const pat of patterns) {
    const p = pat.toLowerCase();
    const hit = models.find((m) => {
      if (m.kind === 'ship') return false;
      const hay = `${m.model_key} ${m.name}`.toLowerCase();
      return hay.includes(p);
    });
    if (hit) return hit;
  }
  return null;
}

export const NED_FLAGSHIP_VARIANT_KEY = 'nothing-up/ned-kelly-100m@c20:op70-soup';

/**
 * Group opponent readings per single variant_key so a multi-variant family
 * (e.g. Falcon-H1-Tiny-90M or Gemma-3-270M) is ALWAYS fought one real published model at a time.
 * Also indexes Ned Kelly's live flagship variant (`nothing-up/ned-kelly-100m@c20:op70-soup`) so live
 * board scores and exact `n` counts stay 100% synced for BOTH corners.
 */
export function indexLeaderboardVariants(board: FleetLeaderboardResponse | null): {
  variantsByModel: Map<string, OpponentVariant[]>;
  benchByKey: Map<string, FleetBenchmark>;
  nedLiveScores: Map<string, FleetLeaderboardEntry>;
} {
  const byModel = new Map<string, Map<string, OpponentVariant>>();
  const bMap = new Map<string, FleetBenchmark>();
  const nedLiveScores = new Map<string, FleetLeaderboardEntry>();
  const qSet = new Set(QUEENSBERRY_BENCH_KEYS);
  if (!board) {
    return { variantsByModel: new Map<string, OpponentVariant[]>(), benchByKey: bMap, nedLiveScores };
  }

  for (const b of board.benchmarks) bMap.set(b.key, b);
  for (const s of board.scores) {
    if (s.kind === 'ship') {
      if (s.variant_key === NED_FLAGSHIP_VARIANT_KEY) {
        nedLiveScores.set(s.benchmark_key, s);
      }
      continue;
    }
    let vMap = byModel.get(s.model_key);
    if (!vMap) {
      vMap = new Map();
      byModel.set(s.model_key, vMap);
    }
    const vk = s.variant_key || `${s.model_key}@${variantLabelOf(s)}`;
    let entry = vMap.get(vk);
    if (!entry) {
      entry = { variantKey: vk, label: variantLabelOf(s), scores: new Map(), mcpCount: 0 };
      vMap.set(vk, entry);
    }
    const cur = entry.scores.get(s.benchmark_key);
    if (!cur) {
      entry.scores.set(s.benchmark_key, s);
      if (qSet.has(s.benchmark_key)) entry.mcpCount += 1;
    } else {
      const lower = bMap.get(s.benchmark_key)?.better === 'lower';
      if ((lower && s.value < cur.value) || (!lower && s.value > cur.value)) {
        entry.scores.set(s.benchmark_key, s);
      }
    }
  }

  const out = new Map<string, OpponentVariant[]>();
  for (const [mk, vMap] of byModel.entries()) {
    out.set(mk, [...vMap.values()]);
  }
  return { variantsByModel: out, benchByKey: bMap, nedLiveScores };
}

export function computeLiveBoutStats(
  bout: HarbourBout,
  models: FleetModel[],
  variantsByModel: Map<string, OpponentVariant[]>,
  benchByKey: Map<string, FleetBenchmark>,
  opts?: {
    useSecondary?: boolean;
    chosenVariantKey?: string | null;
    nedLiveScores?: Map<string, FleetLeaderboardEntry>;
  },
): LiveBoutStats {
  const primary = findBestModelMatch(models, bout.matchPatterns);
  const secondary = bout.secondaryMatchPatterns ? findBestModelMatch(models, bout.secondaryMatchPatterns) : null;
  const target = opts?.useSecondary && secondary ? secondary : primary;

  const emptyFallback = (): LiveBoutStats => ({
    matchedModel: primary,
    secondaryModel: secondary,
    variants: [],
    activeVariant: null,
    result: bout.fallbackResult,
    wins: 0,
    ties: 0,
    losses: 0,
    sharedCount: bout.punches.length,
    scorecard: bout.fallbackScorecard,
    queensberryRound: null,
    undercardRounds: [],
    undercardSummary: { wins: 0, ties: 0, losses: 0, total: 0 },
    isLive: false,
  });

  if (!target) return emptyFallback();

  const variants = variantsByModel.get(target.model_key) ?? [];
  const activeVariant =
    (opts?.chosenVariantKey ? variants.find((v) => v.variantKey === opts.chosenVariantKey) : null) ??
    pickDefaultVariant(variants, bout.preferredVariants);

  if (!activeVariant || activeVariant.scores.size === 0) return emptyFallback();

  const queensberryRound = buildCompuBoxRound(
    QUEENSBERRY_ROUND_DEF,
    activeVariant.scores,
    benchByKey,
    opts?.nedLiveScores,
  );
  const undercardRounds = UNDERCARD_ROUND_DEFS.map((d) =>
    buildCompuBoxRound(d, activeVariant.scores, benchByKey, opts?.nedLiveScores),
  ).filter((r): r is CompuBoxRound => r !== null);

  const undercardSummary = undercardRounds.reduce(
    (acc, r) => ({
      wins: acc.wins + r.wins,
      ties: acc.ties + r.ties,
      losses: acc.losses + r.losses,
      total: acc.total + r.punches.length,
    }),
    { wins: 0, ties: 0, losses: 0, total: 0 },
  );

  if (!queensberryRound || queensberryRound.punches.length === 0) {
    return {
      ...emptyFallback(),
      variants,
      activeVariant,
      undercardRounds,
      undercardSummary,
    };
  }

  const { wins, ties, losses } = queensberryRound;
  const sharedCount = wins + ties + losses;
  const result: BoutResult = wins > losses ? 'WIN' : losses > wins ? 'LOSS' : 'DRAW';

  return {
    matchedModel: primary,
    secondaryModel: secondary,
    variants,
    activeVariant,
    result,
    wins,
    ties,
    losses,
    sharedCount,
    scorecard: `${wins}W – ${ties}T – ${losses}L`,
    queensberryRound,
    undercardRounds,
    undercardSummary,
    isLive: true,
  };
}

export function boutResultTone(r: BoutResult): string {
  if (r === 'WIN') return 'win';
  if (r === 'LOSS') return 'loss';
  if (r === 'DRAW') return 'draw';
  return 'pending';
}
