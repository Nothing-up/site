// What the leaderboard shows (18 December 2026): the outside models and Ned Kelly 100M.
// and Ned Kelly 100M. The engine applies the same rule (public_pg_queries.py `_board_rows`); the site applies it again so
// the page is right whichever engine answers. It also takes off the tests built for the retired models, says whose
// scores the BFCL ones are, and works the ranks, leaders and counts out again over what is left.
import type { components } from '@/types/publicApi';
import { NED_KELLY, NED_KELLY_KEY, NED_KELLY_PARAMS } from '@/lib/records';

export type FleetLeaderboardResponse = components['schemas']['FleetLeaderboardResponse'];
export type FleetModel = components['schemas']['FleetModel'];
export type FleetBenchmark = components['schemas']['FleetBenchmark'];
export type FleetLeaderboardEntry = components['schemas']['FleetLeaderboardEntry'];

type Board = FleetLeaderboardResponse;
type Model = FleetModel;
type Bench = FleetBenchmark;
type Entry = FleetLeaderboardEntry;

/** The two-tool and five-tool frames were built for the 7m, and 45 of the ontology deck's 47 readings are one score. */
const RETIRED_TESTS = new Set(['tools-legacy', 'browser-tools', 'ontology-v2']);

const TEST_LABELS: Record<string, Pick<Bench, 'name' | 'description'>> = {
  bfcl: {
    name: 'BFCL single-turn (our version)',
    description:
      "Single-turn tool calls on UC Berkeley's BFCL questions, scored with our own checker. Not an official BFCL score. A model that never calls a tool gets 16.7%.",
  },
  'bfcl-v4': {
    name: 'BFCL v4 (our version)',
    description:
      "Single-turn, multi-turn, web-search and memory questions from UC Berkeley's BFCL v4, scored with our own checker on a sample of the questions. Not an official BFCL score.",
  },
};

/** Tests whose questions are the publisher's and whose scorer is ours. */
export const OUR_VERSION: ReadonlySet<string> = new Set(Object.keys(TEST_LABELS));

/** Whether a test's scores come from runs that recorded how many questions they used and runs that didn't. On 18 December
 *  2026 BFCL single-turn did: 90 questions from 15 December on, an unrecorded and different number before. */
export function mixedRuns(d: Board, key: string): boolean {
  const rows = d.scores.filter((s) => s.benchmark_key === key);
  return rows.some((s) => s.n != null) && rows.some((s) => s.n == null);
}

export const isFlagship = (m: { model_key: string }): boolean => m.model_key === NED_KELLY_KEY;
const shown = (x: { kind?: string; model_key: string }): boolean => x.kind !== 'ship' || isFlagship(x);

const FLAGSHIP: Model = {
  model_key: NED_KELLY_KEY,
  kind: 'ship',
  name: NED_KELLY,
  org: 'Nothing Up',
  params_m: Number((NED_KELLY_PARAMS / 1e6).toFixed(1)),
  variants: [],
  benchmarks_scored: 0,
  industry_scored: 0,
};

export function leaderboardView(d: Board | null | undefined): Board | null {
  if (!d) return null;
  const tests = d.benchmarks.filter((b) => !RETIRED_TESTS.has(b.key));
  const outside = d.models.filter((m) => shown(m) && !isFlagship(m));
  const flagship = d.models.find(isFlagship) ?? FLAGSHIP;
  const listed = new Set([flagship, ...outside].map((m) => m.model_key));

  const scores: Entry[] = [];
  const benchmarks = tests.map((b): Bench => {
    const rows = d.scores
      .filter((s) => s.benchmark_key === b.key && listed.has(s.model_key))
      .sort((x, y) => (b.better === 'lower' ? x.value - y.value : y.value - x.value));
    let rank = 0;
    rows.forEach((s, i) => {
      if (i === 0 || s.value !== rows[i - 1].value) rank = i + 1;
      scores.push({ ...s, rank });
    });
    return {
      ...b,
      ...TEST_LABELS[b.key],
      scored_models: new Set(rows.map((s) => s.model_key)).size,
      leader_model: rows[0]?.model_name ?? null,
      leader_org: rows[0]?.org ?? null,
      leader_kind: rows[0]?.kind ?? null,
      leader_value: rows[0]?.value ?? null,
    };
  });

  const industry = new Set(benchmarks.filter((b) => b.is_industry_standard).map((b) => b.key));
  const models = [flagship, ...outside].map((m): Model => {
    const read = new Set(scores.filter((s) => s.model_key === m.model_key).map((s) => s.benchmark_key));
    return { ...m, benchmarks_scored: read.size, industry_scored: [...read].filter((k) => industry.has(k)).length };
  });
  return {
    ...d,
    benchmarks,
    models,
    scores,
    summary: {
      ...d.summary,
      total_benchmarks: benchmarks.length,
      industry_benchmarks: industry.size,
      house_benchmarks: benchmarks.length - industry.size,
      total_models: models.length,
      ship_models: 1,
      outside_models: outside.length,
      sub_300m_models: models.filter((m) => m.params_m != null && m.params_m <= 300).length,
      total_scores: scores.length,
    },
  };
}

/** Queensberry Rules (Sub-400M Division): the 5 MCP tool-calling & strict-schema benchmarks that decide the division. */
export const QUEENSBERRY_BENCH_KEYS: readonly string[] = [
  'when2call',
  'bfcl',
  'bfcl-v4',
  'livemcpbench',
  'jsonschemabench',
];

export function fmtParamsM(paramsM: number | null | undefined): string {
  if (paramsM == null || !Number.isFinite(paramsM)) return '–';
  if (paramsM < 1) return `${Math.round(paramsM * 1000)}k`;
  if (paramsM >= 1000) {
    const b = paramsM / 1000;
    return `${b >= 10 ? b.toFixed(1).replace(/\.0$/, '') : b.toFixed(2).replace(/\.?0+$/, '')}B`;
  }
  return `${paramsM >= 10 ? Math.round(paramsM) : Number(paramsM.toFixed(1))}M`;
}

const SIGNED_LIFT_METRICS = new Set(['logp_lift', 'logp_shift', 'signed_delta']);
const RAW_NUMERIC_METRICS = new Set([
  'eff_rank',
  'loop_area',
  'ghost_ratio',
  'dla',
  'ratio',
  'vendi',
  'spread',
]);

export function fmtBenchScore(val: number | null | undefined, b: Pick<FleetBenchmark, 'key' | 'primary_metric' | 'better'>): string {
  if (val == null || !Number.isFinite(val)) return '–';
  if (SIGNED_LIFT_METRICS.has(b.primary_metric) || b.key === 'heads-sycophancy') {
    const sign = val > 0 ? '+' : val < 0 ? '−' : '';
    const digits =
      b.primary_metric === 'logp_shift' || b.primary_metric === 'signed_delta' || b.key === 'heads-sycophancy'
        ? 3
        : 2;
    return `${sign}${Math.abs(val).toFixed(digits)}`;
  }
  if (RAW_NUMERIC_METRICS.has(b.primary_metric)) {
    return b.primary_metric === 'eff_rank' || b.primary_metric === 'vendi' || b.primary_metric === 'ratio' || b.primary_metric === 'spread'
      ? val.toFixed(2)
      : val.toFixed(3);
  }
  if (b.better === 'lower' || b.primary_metric === 'bpb') {
    return val.toFixed(3);
  }
  if (b.key === 'aa-omniscience' || b.primary_metric === 'gain' || b.primary_metric === 'question') {
    const sign = val > 0 ? '+' : '';
    return `${sign}${(val * 100).toFixed(1)}`;
  }
  if (val >= 0 && val <= 1.0001) {
    return `${(val * 100).toFixed(1)}%`;
  }
  return val.toFixed(3);
}

const NED_OP70_VARIANT_KEY = 'nothing-up/ned-kelly-100m@c20:op70-soup';

/**
 * Ranked variant priority for Ned Kelly 100M:
 *   2 = Current Operation 7–0 flagship (`c20:op70-soup` / `op70` / `c20`)
 *   1 = Finished Charter v12 (`stage7` / `rlvr` / `final` / `main` / `v12`)
 *   0 = Older/other variants
 */
export function flagshipVariantPriority(e: Pick<FleetLeaderboardEntry, 'variant_key' | 'base' | 'tuning'>): number {
  if (e.variant_key === NED_OP70_VARIANT_KEY) return 2;
  const hay = `${e.variant_key} ${e.base} ${e.tuning}`.toLowerCase();
  if (/\b(op70|c20)\b/.test(hay)) return 2;
  if (/\b(stage7|rlvr|final|main|v12)\b/.test(hay)) return 1;
  return 0;
}
