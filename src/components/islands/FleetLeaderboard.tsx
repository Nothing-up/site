// Every model we test, across all 11 capability & mind-science categories.
// Reads GET /api/fleet/leaderboard through lib/fleetBoard.ts (outside models + Ned Kelly 100M).
// Opens on the All-Categories Scorecard so models can be compared across every category at a glance,
// with 1-click drilldown into Queensberry MCP or any individual undercard / mind-science suite.

import {
  flagshipVariantPriority, fmtBenchScore, fmtParamsM, isFlagship, leaderboardView, mixedRuns, OUR_VERSION,
  QUEENSBERRY_BENCH_KEYS,
  type FleetBenchmark, type FleetLeaderboardEntry, type FleetLeaderboardResponse, type FleetModel,
} from '@/lib/fleetBoard';
import {
  CATEGORY_SUPER_GROUPS,
  categoryKeyOfBenchmark,
  categoryLabelOfBenchmark,
  categoryMetaOf,
  computeCategoryScorecard,
  LEADERBOARD_CATEGORIES,
  shortBenchTitle,
  sortBenchmarksByCategory,
  type ActiveCategoryColumn,
  type CategorySuperGroupKey,
  type LeaderboardCategoryKey,
} from '@/lib/leaderboardCategories';
import { useEffect, useMemo, useState } from 'react';
import '@/styles/fleet-leaderboard.css';
import '@/styles/eval-pages.css';
import { evalHrefForBenchmark } from '@/lib/evalCatalog';
import { emptyCls } from '@/lib/ui';
import { useApi } from '@/lib/useApi';
import { BANDS, bandOfParamsM, type SizeBand } from '@/scripts/views/bands';
import ApiNote from '@/components/ApiNote';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { scrollMotion } from '@/lib/pageScroll';
import { COMPARE_MAX, CompareTray, LeaderboardCompare } from './LeaderboardCompare';

export { flagshipVariantPriority, fmtBenchScore, fmtParamsM, QUEENSBERRY_BENCH_KEYS };
export type { FleetBenchmark, FleetLeaderboardEntry, FleetLeaderboardResponse, FleetModel };

type ViewMode = 'matrix' | 'benchmarks' | 'models' | 'compare';
export type SuiteFilter = 'overview' | 'all' | 'industry' | 'house' | LeaderboardCategoryKey;
export type SizeFilter = 'all' | 'sub-400m' | 'sub-1b' | '400m-1b' | SizeBand;
export type LeaderboardCohort = 'sub-400m' | 'sub-1b';

const CATEGORY_KEY_SET = new Set<string>(LEADERBOARD_CATEGORIES.map((c) => c.key));

const SIZE_FILTERS: { key: SizeFilter; label: string }[] = [
  { key: 'all', label: 'All Tracked Models' },
  ...BANDS.map((b) => ({ key: b.key as SizeFilter, label: `${b.name} · ${b.target}` })),
];

function isCategorySuite(suite: SuiteFilter): suite is LeaderboardCategoryKey {
  return CATEGORY_KEY_SET.has(suite);
}

function matchesSuite(b: FleetBenchmark, suite: SuiteFilter): boolean {
  switch (suite) {
    case 'overview':
    case 'all':
      return true;
    case 'industry':
      return b.is_industry_standard;
    case 'house':
      return !b.is_industry_standard;
    default:
      return categoryKeyOfBenchmark(b) === suite;
  }
}

export function matchesSize(paramsM: number | null | undefined, size: SizeFilter): boolean {
  if (size === 'all') return true;
  if (paramsM == null || !Number.isFinite(paramsM)) return false;
  if (size === 'sub-400m') return paramsM <= 400;
  if (size === 'sub-1b') return paramsM <= 1000;
  if (size === '400m-1b') return paramsM > 400 && paramsM <= 1000;
  return bandOfParamsM(paramsM) === size;
}

/** Retained for backwards compatibility with callers/tests; canonical ordering groups coding tests right after HumanEval. */
export function withCodingTogether(benches: FleetBenchmark[]): FleetBenchmark[] {
  return sortBenchmarksByCategory(benches);
}

function variantTag(e: Pick<FleetLeaderboardEntry, 'base' | 'tuning'>): string {
  const parts = [e.base, e.tuning].filter(Boolean);
  return parts.join(' · ') || 'base';
}

/** Standalone per-benchmark standings table usable on /leaderboard and /leaderboard/<category>. */
export function SingleBenchmarkBoard({
  benchmark,
  entries,
  sizeFilter = 'all',
}: {
  benchmark: FleetBenchmark;
  entries: FleetLeaderboardEntry[];
  sizeFilter?: SizeFilter;
}) {
  const filtered = useMemo(() => {
    const rows = entries.filter((e) => e.benchmark_key === benchmark.key && matchesSize(e.params_m, sizeFilter));
    rows.sort((a, b) => (benchmark.better === 'lower' ? a.value - b.value : b.value - a.value));
    return rows;
  }, [benchmark, entries, sizeFilter]);

  if (!filtered.length) {
    return <div className={emptyCls()}>No readings recorded yet for {benchmark.name} in this size band.</div>;
  }

  const allTied =
    filtered.length >= 2 &&
    filtered.every((r) => Math.abs(r.value - filtered[0].value) <= 1e-9);
  const bestVal = filtered[0].value;
  let runningRank = 1;

  return (
    <div className="scroll">
      <table data-nosort>
        <thead>
          <tr>
            <th>#</th>
            <th>model</th>
            <th>variant</th>
            <th>maker</th>
            <th>parameters</th>
            <th>
              {benchmark.primary_metric}{' '}
              <span className="s">({benchmark.better} is better)</span>
            </th>
            <th>± SE</th>
            <th>n</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((r, idx) => {
            if (idx > 0 && Math.abs(r.value - filtered[idx - 1].value) > 1e-9) {
              runningRank = idx + 1;
            }
            const isLeader = !allTied && Math.abs(r.value - bestVal) <= 1e-9;
            return (
              <tr key={r.variant_key} className={r.kind === 'ship' ? 'lb-thorp' : 'lb-outside'}>
                <td>{allTied ? '–' : runningRank}</td>
                <td>
                  <b>{r.model_name}</b>
                </td>
                <td>
                  <span className="s">{variantTag(r)}</span>
                </td>
                <td>{r.org || '—'}</td>
                <td>{fmtParamsM(r.params_m)}</td>
                <td>
                  <b className={isLeader ? 'good' : ''}>{fmtBenchScore(r.value, benchmark)}</b>
                </td>
                <td>
                  <span className="s">{r.se != null ? `±${r.se.toFixed(3)}` : '–'}</span>
                </td>
                <td>
                  <span className="s">{r.n != null ? r.n.toLocaleString() : '–'}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function FleetLeaderboardInner({
  api: externalApi,
  cohort,
  onOpenFightCard,
  fightCardHref = '#fight-card',
}: {
  api?: ReturnType<typeof useApi<FleetLeaderboardResponse>>;
  cohort?: LeaderboardCohort;
  onOpenFightCard?: () => void;
  fightCardHref?: string;
}) {
  const internalApi = useApi<FleetLeaderboardResponse>(externalApi ? null : '/api/fleet/leaderboard', 45000);
  const api = externalApi ?? internalApi;
  const [view, setView] = useState<ViewMode>('matrix');
  const [suite, setSuite] = useState<SuiteFilter>('overview');
  const [size, setSize] = useState<SizeFilter>(cohort ?? 'all');
  const [query, setQuery] = useState('');
  const [scoredOnly, setScoredOnly] = useState(true);
  // 'avg_idx' | 'wins' | 'scored' | 'params' | `cat:${categoryKey}` | benchmark.key
  const [sortCol, setSortCol] = useState<string>('avg_idx');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [selectedBench, setSelectedBench] = useState<string>('when2call');
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  // the models picked to compare, kept in the address (?compare=a,b) so a comparison can be shared
  const [picked, setPicked] = useState<string[]>([]);
  const [picksReady, setPicksReady] = useState(false);

  useEffect(() => {
    const keys = (new URLSearchParams(window.location.search).get('compare') || '').split(',').map((k) => k.trim()).filter(Boolean);
    if (keys.length) {
      setPicked(keys.slice(0, COMPARE_MAX));
      if (keys.length >= 2) setView('compare');
    }
    setPicksReady(true);
  }, []);

  useEffect(() => {
    if (!picksReady) return;
    const url = new URL(window.location.href);
    if (picked.length) url.searchParams.set('compare', picked.join(','));
    else url.searchParams.delete('compare');
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url);
  }, [picked, picksReady]);

  const togglePick = (key: string) =>
    setPicked((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : prev.length >= COMPARE_MAX ? prev : [...prev, key]));
  const clearPicks = () => {
    setPicked([]);
    setView((v) => (v === 'compare' ? 'matrix' : v));
  };
  const removePick = (key: string) =>
    setPicked((prev) => {
      const next = prev.filter((k) => k !== key);
      if (next.length < 2) setView((v) => (v === 'compare' ? 'matrix' : v));
      return next;
    });

  const selectSuite = (next: SuiteFilter) => {
    setSuite(next);
    if (next === 'overview') {
      if (sortCol !== 'params' && sortCol !== 'wins' && !sortCol.startsWith('cat:')) {
        setSortCol('avg_idx');
        setSortAsc(false);
      }
    } else if (sortCol === 'avg_idx' || sortCol.startsWith('cat:')) {
      setSortCol('wins');
      setSortAsc(false);
    }
  };

  const data = useMemo(() => leaderboardView(api.data), [api.data]);

  const orderedAllBenches = useMemo(
    () => (data ? sortBenchmarksByCategory(data.benchmarks) : []),
    [data],
  );

  const benchCountByCategory = useMemo(() => {
    const counts = new Map<LeaderboardCategoryKey, number>();
    for (const b of orderedAllBenches) {
      const ck = categoryKeyOfBenchmark(b);
      counts.set(ck, (counts.get(ck) ?? 0) + 1);
    }
    return counts;
  }, [orderedAllBenches]);

  const visibleBenches = useMemo(
    () => orderedAllBenches.filter((b) => matchesSuite(b, suite)),
    [orderedAllBenches, suite],
  );

  // Best reading per (model_key, benchmark_key) across a model's variants.
  // For Ned Kelly 100M, prefer Operation 7–0 (`c20:op70-soup`) over Charter v12 (`stage7`/`rlvr`/`v12`) so the
  // five Queensberry MCP rounds always reflect the live flagship while Charter v12 backs non-MCP checks until swept.
  const bestByModelBench = useMemo(() => {
    const map = new Map<string, Map<string, FleetLeaderboardEntry>>();
    if (!data) return map;
    const benchDir = new Map(data.benchmarks.map((b) => [b.key, b.better]));
    for (const s of data.scores) {
      let inner = map.get(s.model_key);
      if (!inner) {
        inner = new Map();
        map.set(s.model_key, inner);
      }
      const cur = inner.get(s.benchmark_key);
      if (!cur) {
        inner.set(s.benchmark_key, s);
      } else if (isFlagship(s)) {
        const sPrio = flagshipVariantPriority(s);
        const curPrio = flagshipVariantPriority(cur);
        if (sPrio > curPrio) {
          inner.set(s.benchmark_key, s);
        } else if (sPrio === curPrio) {
          const lower = benchDir.get(s.benchmark_key) === 'lower';
          if ((lower && s.value < cur.value) || (!lower && s.value > cur.value)) {
            inner.set(s.benchmark_key, s);
          }
        }
      } else {
        const lower = benchDir.get(s.benchmark_key) === 'lower';
        if ((lower && s.value < cur.value) || (!lower && s.value > cur.value)) {
          inner.set(s.benchmark_key, s);
        }
      }
    }
    return map;
  }, [data]);

  const hasScoreInVisibleSuite = (m: FleetModel): boolean => {
    const mScores = bestByModelBench.get(m.model_key);
    if (!mScores) return false;
    return visibleBenches.some((b) => mScores.has(b.key));
  };

  // Count models in the active size filter that have zero scores in the currently visible suite (excluding Ned Kelly, always kept).
  const unscoredInSuite = useMemo(() => {
    if (!data) return 0;
    return data.models.filter((m) => {
      if (!matchesSize(m.params_m, size)) return false;
      if (isFlagship(m)) return false;
      const mScores = bestByModelBench.get(m.model_key);
      if (!mScores) return true;
      return !visibleBenches.some((b) => mScores.has(b.key));
    }).length;
  }, [data, size, visibleBenches, bestByModelBench]);

  // Models in the active size & scored cohort (excluding text search so #1 standings never inflate when searching)
  const cohortModels = useMemo(() => {
    if (!data) return [];
    return data.models.filter((m) => {
      if (!matchesSize(m.params_m, size)) return false;
      if (scoredOnly && !isFlagship(m) && !hasScoreInVisibleSuite(m)) return false;
      return true;
    });
  }, [data, size, scoredOnly, visibleBenches, bestByModelBench]);

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cohortModels;
    return cohortModels.filter((m) => {
      const hay = `${m.name} ${m.org} ${m.model_key} ${m.variants.map((v) => `${v.base} ${v.tuning} ${v.hf_repo || ''}`).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [cohortModels, query]);

  // Winning value per visible benchmark within the active size cohort (all-way ties award no leader)
  const leadByBench = useMemo(() => {
    const out = new Map<string, { val: number; modelKeys: Set<string>; allTied: boolean; scoredCount: number }>();
    const modelSet = new Set(cohortModels.map((m) => m.model_key));
    for (const b of visibleBenches) {
      let bestVal: number | null = null;
      let scoredCount = 0;
      const winners = new Set<string>();
      for (const mkey of modelSet) {
        const entry = bestByModelBench.get(mkey)?.get(b.key);
        if (!entry) continue;
        scoredCount += 1;
        if (bestVal === null) {
          bestVal = entry.value;
          winners.add(mkey);
        } else {
          const better = b.better === 'lower' ? entry.value < bestVal - 1e-9 : entry.value > bestVal + 1e-9;
          const tie = Math.abs(entry.value - bestVal) <= 1e-9;
          if (better) {
            bestVal = entry.value;
            winners.clear();
            winners.add(mkey);
          } else if (tie) {
            winners.add(mkey);
          }
        }
      }
      if (bestVal !== null) {
        const allTied =
          (scoredCount >= 2 && winners.size === scoredCount) ||
          (b.better === 'higher' && bestVal <= 1e-9 && winners.size >= 2);
        out.set(b.key, {
          val: bestVal,
          modelKeys: allTied ? new Set<string>() : winners,
          allTied,
          scoredCount,
        });
      }
    }
    return out;
  }, [visibleBenches, cohortModels, bestByModelBench]);

  // Category scorecard (used in 'overview' matrix mode and summary counts)
  const scorecard = useMemo(
    () => computeCategoryScorecard(orderedAllBenches, cohortModels, bestByModelBench),
    [orderedAllBenches, cohortModels, bestByModelBench],
  );

  // Super-group spans for the Category Scorecard Matrix header
  const overviewSuperSpans = useMemo(() => {
    const out: { group: CategorySuperGroupKey; label: string; cols: ActiveCategoryColumn[] }[] = [];
    for (const sg of CATEGORY_SUPER_GROUPS) {
      const cols = scorecard.columns.filter((c) => c.meta.group === sg.key);
      if (cols.length) out.push({ group: sg.key, label: sg.label, cols });
    }
    return out;
  }, [scorecard.columns]);

  // Category spans for flat multi-category benchmark matrices ('all' | 'industry' | 'house')
  const flatCategorySpans = useMemo(() => {
    const spans: { key: LeaderboardCategoryKey; label: string; shortLabel: string; group: CategorySuperGroupKey; benches: FleetBenchmark[] }[] = [];
    for (const b of visibleBenches) {
      const ck = categoryKeyOfBenchmark(b);
      const last = spans[spans.length - 1];
      if (last && last.key === ck) {
        last.benches.push(b);
      } else {
        const meta = categoryMetaOf(ck);
        spans.push({ key: ck, label: meta.label, shortLabel: meta.shortLabel, group: meta.group, benches: [b] });
      }
    }
    return spans;
  }, [visibleBenches]);

  const catStartBenchKeys = useMemo(() => {
    const set = new Set<string>();
    flatCategorySpans.forEach((sp, idx) => {
      if (idx > 0 && sp.benches[0]) set.add(sp.benches[0].key);
    });
    return set;
  }, [flatCategorySpans]);

  // Model-level (best variant per model) rank across all tracked models, so ranks never exceed total scored models
  const modelRankByBench = useMemo(() => {
    const out = new Map<string, { ranks: Map<string, number>; total: number; allTied: boolean }>();
    if (!data) return out;
    for (const b of data.benchmarks) {
      const scored: { modelKey: string; value: number }[] = [];
      for (const m of data.models) {
        const entry = bestByModelBench.get(m.model_key)?.get(b.key);
        if (entry) scored.push({ modelKey: m.model_key, value: entry.value });
      }
      if (!scored.length) continue;
      scored.sort((a, c) => (b.better === 'lower' ? a.value - c.value : c.value - a.value));
      const allTied =
        scored.length >= 2 && scored.every((s) => Math.abs(s.value - scored[0].value) <= 1e-9);
      const ranks = new Map<string, number>();
      let r = 1;
      for (let i = 0; i < scored.length; i += 1) {
        if (i > 0 && Math.abs(scored[i].value - scored[i - 1].value) > 1e-9) {
          r = i + 1;
        }
        ranks.set(scored[i].modelKey, r);
      }
      out.set(b.key, { ranks, total: scored.length, allTied });
    }
    return out;
  }, [data, bestByModelBench]);

  const openModel = (modelKey: string) => {
    setSelectedModel(modelKey);
    requestAnimationFrame(() => {
      document.getElementById('fleetlb-detail')?.scrollIntoView({ behavior: scrollMotion(), block: 'start' });
    });
  };

  const winsByModel = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { modelKeys } of leadByBench.values()) {
      for (const mk of modelKeys) counts.set(mk, (counts.get(mk) || 0) + 1);
    }
    return counts;
  }, [leadByBench]);

  const minOverallCategories = useMemo(() => {
    let maxCov = 0;
    for (const s of scorecard.summaryByModel.values()) {
      if (s.categoriesCovered > maxCov) maxCov = s.categoriesCovered;
    }
    return maxCov > 0 ? Math.max(1, Math.ceil(maxCov * 0.5)) : 1;
  }, [scorecard.summaryByModel]);

  const sortedModels = useMemo(() => {
    const arr = [...filteredModels];
    const isOverview = suite === 'overview';
    const benchObj = !isOverview ? visibleBenches.find((b) => b.key === sortCol) : undefined;
    const catSortKey = isOverview && sortCol.startsWith('cat:')
      ? (sortCol.slice(4) as LeaderboardCategoryKey)
      : null;

    arr.sort((a, b) => {
      // Ned Kelly 100M is pinned first while she has no readings, marked as unread; once read she takes her place
      const pinned = (m: FleetModel) => (isFlagship(m) && m.benchmarks_scored === 0 ? 0 : 1);
      if (pinned(a) !== pinned(b)) return pinned(a) - pinned(b);

      if (sortCol === 'params') {
        const pa = a.params_m ?? Infinity;
        const pb = b.params_m ?? Infinity;
        return sortAsc ? pa - pb : pb - pa;
      }

      if (catSortKey) {
        const ca = scorecard.cells.get(a.model_key)?.get(catSortKey);
        const cb = scorecard.cells.get(b.model_key)?.get(catSortKey);
        if (!ca && !cb) return (a.params_m ?? Infinity) - (b.params_m ?? Infinity);
        if (!ca) return 1;
        if (!cb) return -1;
        if (ca.qualified !== cb.qualified) return ca.qualified ? -1 : 1;
        if (Math.abs(cb.index - ca.index) > 0.05) {
          return sortAsc ? ca.index - cb.index : cb.index - ca.index;
        }
        if (cb.wins !== ca.wins) return sortAsc ? ca.wins - cb.wins : cb.wins - ca.wins;
        return cb.read - ca.read;
      }

      if (isOverview && sortCol === 'avg_idx') {
        const sa = scorecard.summaryByModel.get(a.model_key);
        const sb = scorecard.summaryByModel.get(b.model_key);
        const qa = (sa?.categoriesCovered ?? 0) >= minOverallCategories;
        const qb = (sb?.categoriesCovered ?? 0) >= minOverallCategories;
        if (qa !== qb) return qa ? -1 : 1;
        const ia = sa?.avgIndex ?? -1;
        const ib = sb?.avgIndex ?? -1;
        if (Math.abs(ib - ia) > 0.05) return sortAsc ? ia - ib : ib - ia;
        const wa = winsByModel.get(a.model_key) || 0;
        const wb = winsByModel.get(b.model_key) || 0;
        if (wa !== wb) return wb - wa;
        return (a.params_m ?? Infinity) - (b.params_m ?? Infinity);
      }

      if (sortCol === 'scored') {
        const sa = visibleBenches.reduce((acc, bn) => acc + (bestByModelBench.get(a.model_key)?.has(bn.key) ? 1 : 0), 0);
        const sb = visibleBenches.reduce((acc, bn) => acc + (bestByModelBench.get(b.model_key)?.has(bn.key) ? 1 : 0), 0);
        if (sa !== sb) return sortAsc ? sa - sb : sb - sa;
        return (a.params_m ?? Infinity) - (b.params_m ?? Infinity);
      }

      if (benchObj) {
        const ea = bestByModelBench.get(a.model_key)?.get(benchObj.key);
        const eb = bestByModelBench.get(b.model_key)?.get(benchObj.key);
        if (!ea && !eb) return (a.params_m ?? Infinity) - (b.params_m ?? Infinity);
        if (!ea) return 1;
        if (!eb) return -1;
        const diff = benchObj.better === 'lower' ? ea.value - eb.value : eb.value - ea.value;
        return sortAsc ? -diff : diff;
      }

      // Default: 'wins' descending, then scored count descending, then smaller params first!
      const wa = winsByModel.get(a.model_key) || 0;
      const wb = winsByModel.get(b.model_key) || 0;
      if (wa !== wb) return sortAsc ? wa - wb : wb - wa;
      if (a.benchmarks_scored !== b.benchmarks_scored) return b.benchmarks_scored - a.benchmarks_scored;
      if (a.kind !== b.kind) return a.kind === 'ship' ? -1 : 1;
      return (a.params_m ?? Infinity) - (b.params_m ?? Infinity);
    });
    return arr;
  }, [
    filteredModels,
    suite,
    visibleBenches,
    sortCol,
    sortAsc,
    bestByModelBench,
    winsByModel,
    scorecard,
    minOverallCategories,
  ]);

  const toggleSort = (col: string) => {
    if (sortCol === col) {
      setSortAsc((prev) => !prev);
    } else {
      setSortCol(col);
      setSortAsc(col === 'params');
    }
  };

  if (api.error && !data) {
    return (
      <section className="fleetlb" id="benchmarks">
        <div className="lull wreck" role="alert">
          <i className="rose" aria-hidden="true" />
          <b>The benchmark leaderboard could not be read</b>
          <span>{api.error}</span>
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="fleetlb" id="benchmarks">
        <div className="lull">
          <i className="rose" aria-hidden="true" />
          <b>Reading the benchmarks and tracked models</b>
          <span className="seam" role="status" aria-label="Loading benchmark leaderboard" />
        </div>
      </section>
    );
  }

  const activeBench = data.benchmarks.find((b) => b.key === selectedBench) || visibleBenches[0] || data.benchmarks[0];
  const flagship = data.models.find(isFlagship);
  const sizeAllModels = data.models.filter((m) => matchesSize(m.params_m, size));
  const sizeModelKeys = new Set(sizeAllModels.map((m) => m.model_key));
  const sizeOutsideCount = sizeAllModels.filter((m) => !isFlagship(m)).length;
  const visibleBenchKeys = new Set(visibleBenches.map((b) => b.key));
  const sizeReadingsCount = data.scores.filter(
    (s) => sizeModelKeys.has(s.model_key) && visibleBenchKeys.has(s.benchmark_key),
  ).length;
  const flagshipInView = flagship
    ? visibleBenches.filter((b) => bestByModelBench.get(flagship.model_key)?.has(b.key)).length
    : 0;
  const activeCatMeta = isCategorySuite(suite) ? categoryMetaOf(suite) : null;
  const activeCategoryCount = scorecard.columns.length;

  const headingTitle =
    cohort === 'sub-400m'
      ? activeCatMeta
        ? `Sub-400M · ${activeCatMeta.label}`
        : suite === 'overview'
          ? 'Sub-400M · All Categories'
          : 'Sub-400M · Full Benchmark Matrix'
      : cohort === 'sub-1b'
        ? size === '400m-1b'
          ? '400M – 1B models'
          : size === 'all'
            ? 'Every model we test'
            : activeCatMeta
              ? `Sub-1B · ${activeCatMeta.label}`
              : 'Sub-1B · All Categories'
        : 'Every model we test';

  const headingSub =
    cohort === 'sub-400m'
      ? activeCatMeta
        ? `${sizeAllModels.length} models ≤ 400M on ${visibleBenches.length} ${activeCatMeta.label.toLowerCase()} tests`
        : `${sizeAllModels.length} models ≤ 400M across ${activeCategoryCount} categories (${data.summary.total_benchmarks} tests)`
      : cohort === 'sub-1b' && size !== 'all'
        ? `${sizeAllModels.length} models ${size === '400m-1b' ? 'between 400M and 1B' : 'up to 1B'} parameters across ${activeCategoryCount} categories (${data.summary.total_benchmarks} tests)`
        : `${data.summary.total_models} models across ${activeCategoryCount} categories (${data.summary.total_benchmarks} tests)`;

  const statModelsTitle =
    cohort === 'sub-400m'
      ? 'Sub-400M Models'
      : cohort === 'sub-1b' && size === 'sub-1b'
        ? 'Sub-1B Models'
        : cohort === 'sub-1b' && size === '400m-1b'
          ? '400M – 1B Models'
          : 'Tracked Models';
  const statModelsSub =
    cohort === 'sub-400m'
      ? `Ned Kelly 100M and ${sizeOutsideCount} outside models ≤ 400M (${data.summary.total_models} tracked overall)`
      : cohort === 'sub-1b' && size === 'sub-1b'
        ? `Ned Kelly 100M and ${sizeOutsideCount} outside models ≤ 1B (${data.summary.total_models} tracked overall)`
        : cohort === 'sub-1b' && size === '400m-1b'
          ? `${sizeOutsideCount} outside models between 400M and 1B (${data.summary.total_models} tracked overall)`
          : `Ned Kelly 100M and ${data.summary.outside_models} outside models (${data.summary.sub_300m_models} at 300M or under)`;

  const inspectedModel = selectedModel ? data.models.find((m) => m.model_key === selectedModel) || null : null;
  const pickedModels = picked.map((k) => data.models.find((m) => m.model_key === k)).filter((m): m is FleetModel => !!m);
  // a shared link whose models aren't all tracked any more falls back to the matrix
  const shownView: ViewMode = view === 'compare' && pickedModels.length < 2 ? 'matrix' : view;
  const pickBox = (m: FleetModel) => {
    const on = picked.includes(m.model_key);
    const full = !on && picked.length >= COMPARE_MAX;
    return (
      <input
        type="checkbox"
        className="fleetlb-pick"
        checked={on}
        disabled={full}
        onChange={() => togglePick(m.model_key)}
        aria-label={on ? `Take ${m.name} out of the comparison` : `Pick ${m.name} to compare`}
        title={full ? `${COMPARE_MAX} models is the most to compare at once` : undefined}
      />
    );
  };

  const capabilityCategories = LEADERBOARD_CATEGORIES.filter(
    (c) => (c.group === 'queensberry' || c.group === 'capabilities') && (benchCountByCategory.get(c.key) ?? 0) > 0,
  );
  const mindScienceCategories = LEADERBOARD_CATEGORIES.filter(
    (c) => c.group === 'mind_science' && (benchCountByCategory.get(c.key) ?? 0) > 0,
  );

  return (
    <section className="fleetlb" id="benchmarks" aria-labelledby="fleetlb-heading">
      <ApiNote api={api} what="the benchmark leaderboard" />

      <div className="fleetlb-header">
        <h2 className="band" id="fleetlb-heading">
          {headingTitle}{' '}
          <span className="q">{headingSub}</span>
        </h2>
        <p className="fleetlb-basis">
          These are our own runs, many on a sample of the questions, so they won't match the scores model makers and
          benchmark publishers report. The small figure under a score is how many questions it used, where we recorded it.{' '}
          <a className="fleetlb-eval-link" href="/leaderboard/evals">
            Read how every eval works &amp; inspect the code →
          </a>
        </p>
      </div>

      {cohort === 'sub-400m' ? (
        <div className="fleetlb-queensberry" role="note">
          <div className="fleetlb-queensberry-body">
            <strong>Sub-400M Division · Queensberry Title &amp; All {activeCategoryCount} Categories:</strong> Official
            1-vs-1 Fight Card bouts are decided strictly on the <b>5 Queensberry MCP rounds</b> (When2Call, BFCL ST,
            BFCL v4, LiveMCPBench, JSONSchemaBench). Every capability and mind-science category sits side by side below
            so you can compare Sub-400M models cleanly across the entire suite.
          </div>
          {onOpenFightCard ? (
            <button type="button" className="fleetlb-qb-link" onClick={onOpenFightCard}>
              Read full Queensberry Rules &amp; 9 Fight Bouts →
            </button>
          ) : (
            <a className="fleetlb-qb-link" href={fightCardHref}>
              Read full Queensberry Rules &amp; 9 Fight Bouts →
            </a>
          )}
        </div>
      ) : null}

      <div className="fleetlb-stats">
        <div className="bay fine fleetlb-stat">
          <span className="smallcaps">{activeCatMeta ? activeCatMeta.shortLabel : 'Categories & Tests'}</span>
          <span className="fleetlb-stat-val">
            {activeCatMeta ? visibleBenches.length : `${activeCategoryCount} · ${data.summary.total_benchmarks}`}
          </span>
          <span className="fleetlb-stat-lbl">
            {activeCatMeta
              ? `${activeCatMeta.roundTag} · ${visibleBenches.length} ${visibleBenches.length === 1 ? 'benchmark' : 'benchmarks'} in view`
              : `${data.summary.industry_benchmarks} industry standards · ${data.summary.house_benchmarks} house suites`}
          </span>
        </div>
        <div className="bay fine fleetlb-stat">
          <span className="smallcaps">{statModelsTitle}</span>
          <span className="fleetlb-stat-val">{cohort ? sizeAllModels.length : data.summary.total_models}</span>
          <span className="fleetlb-stat-lbl">{statModelsSub}</span>
        </div>
        <div className="bay fine fleetlb-stat">
          <span className="smallcaps">{activeCatMeta ? 'Category Readings' : 'Primary Readings'}</span>
          <span className="fleetlb-stat-val">{(cohort ? sizeReadingsCount : data.summary.total_scores).toLocaleString()}</span>
          <span className="fleetlb-stat-lbl">
            {cohort === 'sub-400m'
              ? 'across Sub-400M base and tuned variants'
              : "across each model's base and tuned variants"}
          </span>
        </div>
        <div className="bay fine fleetlb-stat">
          <span className="smallcaps">Ned Kelly 100M</span>
          <span className="fleetlb-stat-val">
            {flagshipInView} / {visibleBenches.length}
          </span>
          <span className="fleetlb-stat-lbl">
            {activeCatMeta
              ? `${activeCatMeta.shortLabel} tests read`
              : flagship?.benchmarks_scored
                ? 'Tests read across all categories'
                : 'Flagship · ready'}
          </span>
        </div>
      </div>

      <div className="bay fleetlb-controls">
        <div className="fleetlb-bar">
          <div className="fleetlb-bar-group" role="group" aria-label="Leaderboard view">
            <span className="fleetlb-bar-label">View</span>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={view === 'matrix'}
              onClick={() => {
                setView('matrix');
                setSelectedModel(null);
              }}
            >
              Matrix (Models × {suite === 'overview' ? 'Categories' : 'Tests'})
            </button>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={view === 'benchmarks'}
              onClick={() => {
                setView('benchmarks');
                setSelectedModel(null);
              }}
            >
              By Benchmark ({visibleBenches.length})
            </button>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={view === 'models'}
              onClick={() => setView('models')}
            >
              Tracked Models ({filteredModels.length})
            </button>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={view === 'compare'}
              disabled={pickedModels.length < 2}
              title={pickedModels.length < 2 ? 'Tick two or more models to compare them' : undefined}
              onClick={() => {
                setView('compare');
                setSelectedModel(null);
              }}
            >
              Compare ({pickedModels.length})
            </button>
          </div>

          <div className="fleetlb-search">
            <label className="fleetlb-check">
              <input
                type="checkbox"
                checked={scoredOnly}
                onChange={(e) => setScoredOnly(e.target.checked)}
              />
              Hide unscored in suite ({unscoredInSuite})
            </label>
            <input
              type="search"
              className="fleetlb-input"
              placeholder="Filter models, labs, variants…"
              aria-label="Filter tracked models"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {cohort === 'sub-400m' ? null : cohort === 'sub-1b' ? (
          <div className="fleetlb-bar">
            <div className="fleetlb-bar-group" role="group" aria-label="Model size range">
              <span className="fleetlb-bar-label">Range</span>
              {(
                [
                  { key: 'sub-1b' as SizeFilter, label: 'All Sub-1B (≤ 1B)' },
                  { key: '400m-1b' as SizeFilter, label: '400M – 1B only' },
                  { key: 'all' as SizeFilter, label: `Include > 1B (All ${data.summary.total_models})` },
                ] as const
              ).map((sf) => (
                <button
                  key={sf.key}
                  type="button"
                  className="fleetlb-pill"
                  aria-pressed={size === sf.key}
                  onClick={() => setSize(sf.key)}
                >
                  {sf.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="fleetlb-bar">
            <div className="fleetlb-bar-group" role="group" aria-label="Model size band">
              <span className="fleetlb-bar-label">Size</span>
              {SIZE_FILTERS.map((sf) => (
                <button
                  key={sf.key}
                  type="button"
                  className="fleetlb-pill"
                  aria-pressed={size === sf.key}
                  onClick={() => setSize(sf.key)}
                >
                  {sf.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="fleetlb-bar">
          <div className="fleetlb-bar-group" role="group" aria-label="Overview and suite presets">
            <span className="fleetlb-bar-label">Scope</span>
            <button
              type="button"
              className="fleetlb-pill is-featured"
              aria-pressed={suite === 'overview'}
              onClick={() => selectSuite('overview')}
            >
              All Categories · Scorecard ({activeCategoryCount})
            </button>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={suite === 'all'}
              onClick={() => selectSuite('all')}
            >
              All Tests ({data.summary.total_benchmarks})
            </button>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={suite === 'industry'}
              onClick={() => selectSuite('industry')}
            >
              Industry Standards ({data.summary.industry_benchmarks})
            </button>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={suite === 'house'}
              onClick={() => selectSuite('house')}
            >
              Nothing Up Suites ({data.summary.house_benchmarks})
            </button>
          </div>
        </div>

        {capabilityCategories.length > 0 ? (
          <div className="fleetlb-bar">
            <div className="fleetlb-bar-group" role="group" aria-label="Capability categories">
              <span className="fleetlb-bar-label">Categories</span>
              {capabilityCategories.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  className={`fleetlb-pill${cat.group === 'queensberry' ? ' is-title' : ''}`}
                  aria-pressed={suite === cat.key}
                  onClick={() => selectSuite(cat.key)}
                  title={cat.description}
                >
                  <span className="fleetlb-pill-tag">{cat.roundTag}</span>
                  {cat.label} ({benchCountByCategory.get(cat.key) ?? 0})
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {mindScienceCategories.length > 0 ? (
          <div className="fleetlb-bar">
            <div className="fleetlb-bar-group" role="group" aria-label="Mind Science categories">
              <span className="fleetlb-bar-label">Mind Science</span>
              {mindScienceCategories.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  className="fleetlb-pill is-mind"
                  aria-pressed={suite === cat.key}
                  onClick={() => selectSuite(cat.key)}
                  title={cat.description}
                >
                  <span className="fleetlb-pill-tag">{cat.roundTag}</span>
                  {cat.label} ({benchCountByCategory.get(cat.key) ?? 0})
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {activeCatMeta ? (
        <div className="fleetlb-cat-banner">
          <div>
            <span className="fleetlb-cat-banner-tag">{activeCatMeta.roundTag}</span>
            <strong>{activeCatMeta.label}</strong>
            <span className="fleetlb-cat-banner-desc"> — {activeCatMeta.description}</span>
          </div>
          <button type="button" className="fleetlb-pill" onClick={() => selectSuite('overview')}>
            ← All {activeCategoryCount} Categories Scorecard
          </button>
        </div>
      ) : null}

      {(suite === 'mcp' || suite === 'all' || suite === 'industry') && mixedRuns(data, 'bfcl') ? (
        <p className="fleetlb-basis" role="note">
          <b>BFCL single-turn mixes two sets of runs.</b> Scores with a figure under them used that many questions; the
          rest are older runs on a different number. Compare scores within a set, not across, until every model is run
          again. A model that never calls a tool gets 16.7%.
        </p>
      ) : null}

      {inspectedModel ? (
        <div className="bay fleetlb-detail" id="fleetlb-detail">
          <div className="fleetlb-detail-head">
            <div>
              <div className="smallcaps">{inspectedModel.org || 'Model'} · {fmtParamsM(inspectedModel.params_m)}</div>
              <h3 className="fleetlb-detail-title">{inspectedModel.name}</h3>
              <p className="s" style={{ margin: '4px 0 0' }}>
                Variants tracked:{' '}
                {inspectedModel.variants.length
                  ? inspectedModel.variants.map((v) => `${[v.base, v.tuning].filter(Boolean).join(' · ') || 'base'}${v.hf_repo ? ` (${v.hf_repo})` : ''}`).join('  |  ')
                  : 'canonical entry'}
              </p>
            </div>
            <div className="fleetlb-compare-actions">
              <button
                type="button"
                className="fleetlb-pill"
                aria-pressed={picked.includes(inspectedModel.model_key)}
                disabled={!picked.includes(inspectedModel.model_key) && picked.length >= COMPARE_MAX}
                onClick={() => togglePick(inspectedModel.model_key)}
              >
                {picked.includes(inspectedModel.model_key) ? 'Picked to compare' : '+ Compare'}
              </button>
              <button type="button" className="fleetlb-pill" onClick={() => setSelectedModel(null)}>
                ← Back to {view === 'models' ? 'all tracked models' : view === 'compare' ? 'the comparison' : 'matrix'}
              </button>
            </div>
          </div>
          <div className="scroll">
            <table data-nosort>
              <thead>
                <tr>
                  <th>benchmark</th>
                  <th>publisher</th>
                  <th>category</th>
                  <th>best variant</th>
                  <th>score</th>
                  <th>rank (all sizes)</th>
                  <th>± SE</th>
                  <th>n</th>
                </tr>
              </thead>
              <tbody>
                {visibleBenches.map((b) => {
                  const e = bestByModelBench.get(inspectedModel.model_key)?.get(b.key);
                  const rankInfo = modelRankByBench.get(b.key);
                  const modelRank = rankInfo?.ranks.get(inspectedModel.model_key);
                  return (
                    <tr key={b.key}>
                      <td>
                        <a
                          className="fleetlb-eval-link"
                          href={evalHrefForBenchmark(b.key)}
                          title={`How ${b.name} is implemented & scored`}
                        >
                          <b>{b.name}</b>
                        </a>
                      </td>
                      <td>
                        <span className="s">{b.publisher}</span>
                      </td>
                      <td>
                        <span className="s">{categoryLabelOfBenchmark(b)}</span>
                      </td>
                      <td>
                        <span className="s">{e ? variantTag(e) : '—'}</span>
                      </td>
                      <td>{e ? <b>{fmtBenchScore(e.value, b)}</b> : <span className="s">pending</span>}</td>
                      <td>
                        {e && rankInfo ? (
                          rankInfo.allTied ? (
                            <span className="s">tied ({rankInfo.total} models)</span>
                          ) : modelRank != null ? (
                            `#${modelRank} / ${rankInfo.total}`
                          ) : (
                            <span className="s">–</span>
                          )
                        ) : (
                          <span className="s">–</span>
                        )}
                      </td>
                      <td>
                        <span className="s">{e?.se != null ? `±${e.se.toFixed(3)}` : '–'}</span>
                      </td>
                      <td>
                        <span className="s">{e?.n != null ? e.n.toLocaleString() : '–'}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {shownView === 'matrix' && !inspectedModel && suite === 'overview' ? (
        <>
          <div className="fleetlb-matrix-hint">
            <span>
              Cells show <b>cohort rank</b> &amp; <b>0–100 percentile index</b> across tests read (
              <code>wins · read/total</code>). Click any column header to sort, or click any category cell to open its tests.
            </span>
            {scorecard.columns.length > 7 ? (
              <span className="fleetlb-matrix-scrollcue">Scroll horizontally for all {scorecard.columns.length} categories →</span>
            ) : null}
          </div>
          <div className="fleetlb-matrix-wrap">
            <table className="fleetlb-matrix fleetlb-scorecard-table" data-nosort>
              <thead>
                <tr className="fleetlb-superhead">
                  <th colSpan={3} className="fleetlb-sg-lead">
                    Cohort Standings
                  </th>
                  {overviewSuperSpans.map((sg) => (
                    <th
                      key={sg.group}
                      colSpan={sg.cols.length}
                      className={`fleetlb-sg fleetlb-sg-${sg.group}`}
                    >
                      {sg.label}
                    </th>
                  ))}
                </tr>
                <tr>
                  <th>
                    <button
                      type="button"
                      className={`fleetlb-th-btn left${sortCol === 'params' ? ' sorted' : ''}`}
                      onClick={() => toggleSort('params')}
                      title="Sort by parameter count"
                    >
                      <span>Model ({sortedModels.length})</span>
                      <span className="fleetlb-th-sub">sort size</span>
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className={`fleetlb-th-btn${sortCol === 'avg_idx' ? ' sorted' : ''}`}
                      onClick={() => toggleSort('avg_idx')}
                      title="Mean within-cohort percentile index (0–100) across qualified categories"
                    >
                      <span>Overall</span>
                      <span className="fleetlb-th-sub">avg idx</span>
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className={`fleetlb-th-btn${sortCol === 'wins' ? ' sorted' : ''}`}
                      onClick={() => toggleSort('wins')}
                      title="Total individual benchmarks led in this cohort"
                    >
                      <span>#1s</span>
                      <span className="fleetlb-th-sub">of {orderedAllBenches.length}</span>
                    </button>
                  </th>
                  {scorecard.columns.map((col, idx) => {
                    const prevGroup = idx > 0 ? scorecard.columns[idx - 1].meta.group : null;
                    const groupStart = prevGroup !== null && prevGroup !== col.meta.group;
                    const colSortKey = `cat:${col.meta.key}`;
                    return (
                      <th
                        key={col.meta.key}
                        className={`fleetlb-cat-th fleetlb-cat-th-${col.meta.group}${groupStart ? ' cat-start' : ''}`}
                        title={`${col.meta.label}: ${col.meta.description}`}
                      >
                        <div className="fleetlb-cat-th-inner">
                          <button
                            type="button"
                            className={`fleetlb-th-btn${sortCol === colSortKey ? ' sorted' : ''}`}
                            onClick={() => toggleSort(colSortKey)}
                          >
                            <span>{col.meta.shortLabel}</span>
                            <span className="fleetlb-th-sub">
                              {col.meta.roundTag} · {col.benches.length}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="fleetlb-cat-drill"
                            onClick={() => selectSuite(col.meta.key)}
                            aria-label={`Open ${col.meta.label} benchmarks`}
                            title={`Open all ${col.benches.length} ${col.meta.label} benchmarks`}
                          >
                            ↗
                          </button>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {sortedModels.length === 0 ? (
                  <tr>
                    <td colSpan={3 + scorecard.columns.length} className={emptyCls(true)}>
                      No tracked models match this filter.
                    </td>
                  </tr>
                ) : (
                  sortedModels.map((m) => {
                    const mScores = bestByModelBench.get(m.model_key);
                    const mCatCells = scorecard.cells.get(m.model_key);
                    const summary = scorecard.summaryByModel.get(m.model_key);
                    const wins = winsByModel.get(m.model_key) || 0;
                    const variantCount = m.variants.length || 1;
                    const nedActiveVariant = isFlagship(m) && mScores ? [...mScores.values()][0] : null;
                    return (
                      <tr
                        key={m.model_key}
                        className={[m.kind === 'ship' ? 'is-ship' : '', picked.includes(m.model_key) ? 'is-picked' : ''].filter(Boolean).join(' ') || undefined}
                      >
                        <td>
                          <div className="fleetlb-model-cell">
                            <div className="fleetlb-model-top">
                              {pickBox(m)}
                              <button
                                type="button"
                                className="fleetlb-model-btn"
                                onClick={() => openModel(m.model_key)}
                              >
                                {m.name}
                              </button>
                              <span className={`fleetlb-badge${m.kind === 'ship' ? ' ship' : ''}`}>
                                {fmtParamsM(m.params_m)}
                              </span>
                            </div>
                            <div className="fleetlb-model-sub">
                              {isFlagship(m)
                                ? (nedActiveVariant ? `${variantTag(nedActiveVariant)}` : 'Flagship · ready')
                                : `${m.org} · ${variantCount} ${variantCount === 1 ? 'variant' : 'variants'}`}
                              <span className="fleetlb-mobile-meta">
                                {' '}· {summary?.avgIndex != null ? `${Math.round(summary.avgIndex)} idx` : '–'}
                                {wins > 0 ? ` · ${wins}× #1` : ''}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className={`num${summary?.avgIndex == null ? ' empty' : ''}`}>
                          {summary?.avgIndex != null ? (
                            <>
                              <b>{Math.round(summary.avgIndex)}</b>
                              <span className="fleetlb-n">
                                {summary.categoriesCovered}/{scorecard.columns.length} cats
                              </span>
                            </>
                          ) : (
                            '–'
                          )}
                        </td>
                        <td className={`num${wins > 0 ? ' lead' : ' empty'}`}>
                          {wins > 0 ? wins : '–'}
                          {summary && summary.categoryLeads > 0 ? (
                            <span className="fleetlb-n">{summary.categoryLeads} cat #1</span>
                          ) : null}
                        </td>
                        {scorecard.columns.map((col, idx) => {
                          const prevGroup = idx > 0 ? scorecard.columns[idx - 1].meta.group : null;
                          const groupStart = prevGroup !== null && prevGroup !== col.meta.group;
                          const cell = mCatCells?.get(col.meta.key);
                          if (!cell) {
                            return (
                              <td
                                key={col.meta.key}
                                className={`num empty${groupStart ? ' cat-start' : ''}`}
                                title={`${m.name}: no readings yet in ${col.meta.label}`}
                              >
                                –
                              </td>
                            );
                          }
                          const tipLines = [
                            `${m.name} · ${col.meta.label} (${cell.rank != null ? `#${cell.rank}/${cell.rankedTotal}` : 'partial coverage'} · idx ${Math.round(cell.index)}/100)`,
                            ...cell.readings.map((r) => `• ${shortBenchTitle(r.bench)}: ${fmtBenchScore(r.entry.value, r.bench)}`),
                            'Click to inspect individual benchmarks',
                          ];
                          const isTop3 = cell.rank != null && cell.rank <= 3 && !cell.isLeader;
                          return (
                            <td
                              key={col.meta.key}
                              className={`num fleetlb-cat-td${cell.isLeader ? ' lead' : ''}${groupStart ? ' cat-start' : ''}`}
                              title={tipLines.join('\n')}
                            >
                              <button
                                type="button"
                                className="fleetlb-cat-cell-btn"
                                onClick={() => selectSuite(col.meta.key)}
                                aria-label={`${m.name} in ${col.meta.label}: ${cell.rank != null ? `rank ${cell.rank}` : 'partial'}, index ${Math.round(cell.index)}, ${cell.read} of ${cell.total} read`}
                              >
                                <span className="fleetlb-cat-cell-top">
                                  <span
                                    className={`fleetlb-cat-rank${cell.isLeader ? ' is-lead' : isTop3 ? ' is-top3' : !cell.qualified ? ' is-partial' : ''}`}
                                  >
                                    {cell.rank != null ? `#${cell.rank}` : cell.qualified ? 'tied' : 'part'}
                                  </span>
                                  <span className="fleetlb-cat-idx">{Math.round(cell.index)}</span>
                                </span>
                                <span className="fleetlb-n">
                                  {cell.wins > 0 ? `${cell.wins}×#1 · ` : ''}
                                  {cell.read}/{cell.total}
                                </span>
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {shownView === 'matrix' && !inspectedModel && suite !== 'overview' ? (
        <>
          <div className="fleetlb-matrix-hint">
            <span>Tick models to compare · Click a model name for its card · Click any column to sort</span>
            {visibleBenches.length > 8 ? (
              <span className="fleetlb-matrix-scrollcue">Scroll horizontally for all {visibleBenches.length} benchmarks →</span>
            ) : null}
          </div>
          <div className="fleetlb-matrix-wrap">
            <table className="fleetlb-matrix" data-nosort>
              <thead>
                {flatCategorySpans.length > 1 ? (
                  <tr className="fleetlb-superhead">
                    <th colSpan={3} className="fleetlb-sg-lead">
                      Grouped by Category ({flatCategorySpans.length})
                    </th>
                    {flatCategorySpans.map((sp, idx) => (
                      <th
                        key={sp.key}
                        colSpan={sp.benches.length}
                        className={`fleetlb-sg fleetlb-sg-${sp.group}${idx > 0 ? ' cat-start' : ''}`}
                      >
                        <button
                          type="button"
                          className="fleetlb-sg-btn"
                          onClick={() => selectSuite(sp.key)}
                          title={`Filter matrix to ${sp.label}`}
                        >
                          {sp.shortLabel} ({sp.benches.length})
                        </button>
                      </th>
                    ))}
                  </tr>
                ) : null}
                <tr>
                  <th>
                    <button
                      type="button"
                      className={`fleetlb-th-btn left${sortCol === 'params' ? ' sorted' : ''}`}
                      onClick={() => toggleSort('params')}
                      title="Sort by parameter count"
                    >
                      <span>Model ({sortedModels.length})</span>
                      <span className="fleetlb-th-sub">sort size</span>
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className={`fleetlb-th-btn${sortCol === 'wins' ? ' sorted' : ''}`}
                      onClick={() => toggleSort('wins')}
                      title="Number of visible benchmarks where this model leads the filtered set"
                    >
                      <span>#1s</span>
                      <span className="fleetlb-th-sub">in view</span>
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className={`fleetlb-th-btn${sortCol === 'scored' ? ' sorted' : ''}`}
                      onClick={() => toggleSort('scored')}
                      title="Sort by number of benchmarks scored"
                    >
                      <span>Read</span>
                      <span className="fleetlb-th-sub">of {visibleBenches.length}</span>
                    </button>
                  </th>
                  {visibleBenches.map((b) => (
                    <th
                      key={b.key}
                      className={catStartBenchKeys.has(b.key) ? 'cat-start' : undefined}
                      title={`${b.name} (${b.publisher}) — ${b.description}`}
                    >
                      <div className="fleetlb-th-wrap">
                        <button
                          type="button"
                          className={`fleetlb-th-btn${sortCol === b.key ? ' sorted' : ''}`}
                          onClick={() => toggleSort(b.key)}
                        >
                          <span>{shortBenchTitle(b)}</span>
                          <span className="fleetlb-th-sub">
                            {b.better === 'lower' ? '↓ ' : '↑ '}
                            {OUR_VERSION.has(b.key) ? 'our version' : b.is_industry_standard ? b.publisher.split('/')[0].trim() : 'Nothing Up'}
                          </span>
                        </button>
                        <a
                          className="fleetlb-th-info"
                          href={evalHrefForBenchmark(b.key)}
                          title={`How ${b.name} works & Python implementation`}
                        >
                          guide ↗
                        </a>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedModels.length === 0 ? (
                  <tr>
                    <td colSpan={3 + visibleBenches.length} className={emptyCls(true)}>
                      No tracked models match this filter.
                    </td>
                  </tr>
                ) : (
                  sortedModels.map((m) => {
                    const mScores = bestByModelBench.get(m.model_key);
                    const wins = winsByModel.get(m.model_key) || 0;
                    const readInView = visibleBenches.reduce((acc, bn) => acc + (mScores?.has(bn.key) ? 1 : 0), 0);
                    const variantCount = m.variants.length || 1;
                    const nedActiveVariant = isFlagship(m) && mScores ? [...mScores.values()][0] : null;
                    return (
                      <tr
                        key={m.model_key}
                        className={[m.kind === 'ship' ? 'is-ship' : '', picked.includes(m.model_key) ? 'is-picked' : ''].filter(Boolean).join(' ') || undefined}
                      >
                        <td>
                          <div className="fleetlb-model-cell">
                            <div className="fleetlb-model-top">
                              {pickBox(m)}
                              <button
                                type="button"
                                className="fleetlb-model-btn"
                                onClick={() => openModel(m.model_key)}
                              >
                                {m.name}
                              </button>
                              <span className={`fleetlb-badge${m.kind === 'ship' ? ' ship' : ''}`}>
                                {fmtParamsM(m.params_m)}
                              </span>
                            </div>
                            <div className="fleetlb-model-sub">
                              {isFlagship(m)
                                ? (nedActiveVariant
                                  ? `${variantTag(nedActiveVariant)}`
                                  : 'Flagship · ready')
                                : `${m.org} · ${variantCount} ${variantCount === 1 ? 'variant' : 'variants'}`}
                              <span className="fleetlb-mobile-meta">
                                {' '}· {readInView}/{visibleBenches.length}{wins > 0 ? ` · ${wins}× #1` : ''}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className={`num${wins > 0 ? ' lead' : ' empty'}`}>{wins > 0 ? wins : '–'}</td>
                        <td className={`num${readInView === 0 ? ' empty' : ''}`}>
                          {readInView}/{visibleBenches.length}
                        </td>
                        {visibleBenches.map((b) => {
                          const entry = mScores?.get(b.key);
                          const sepCls = catStartBenchKeys.has(b.key) ? ' cat-start' : '';
                          if (!entry) {
                            return (
                              <td key={b.key} className={`num empty${sepCls}`} title={`${m.name}: not yet scored on ${b.name}`}>
                                –
                              </td>
                            );
                          }
                          const isLead = leadByBench.get(b.key)?.modelKeys.has(m.model_key) ?? false;
                          const tip = `${m.name} (${variantTag(entry)}) on ${b.name}: ${fmtBenchScore(entry.value, b)}${
                            entry.se != null ? ` ± ${entry.se.toFixed(3)}` : ''
                          }${entry.n != null ? ` (n=${entry.n})` : ''}`;
                          return (
                            <td key={b.key} className={`num${isLead ? ' lead' : ''}${sepCls}`} title={tip}>
                              {fmtBenchScore(entry.value, b)}
                              {entry.n != null ? <span className="fleetlb-n">{entry.n.toLocaleString('en-AU')}</span> : null}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {view === 'benchmarks' && !inspectedModel ? (
        <>
          {activeBench ? (() => {
            const benchEntries = data.scores.filter(
              (e) => e.benchmark_key === activeBench.key && matchesSize(e.params_m, size),
            );
            const benchModels = new Set(benchEntries.map((e) => e.model_key)).size;
            const benchVariants = benchEntries.length;
            return (
              <div className="bay fleetlb-detail" id="fleetlb-bench-detail">
                <div className="fleetlb-detail-head">
                  <div>
                    <div className="smallcaps">
                      {activeBench.is_industry_standard ? 'Industry Standard' : 'Nothing Up Suite'} · {activeBench.publisher} ·{' '}
                      {categoryLabelOfBenchmark(activeBench)}
                    </div>
                    <h3 className="fleetlb-detail-title">{activeBench.name}</h3>
                    <p className="s" style={{ margin: '4px 0 0', maxWidth: '80ch' }}>
                      {activeBench.description} Primary metric: <code>{activeBench.primary_metric}</code> ({activeBench.better} is better).
                    </p>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <a
                      className="fleetlb-eval-pill"
                      href={evalHrefForBenchmark(activeBench.key)}
                    >
                      How this eval works &amp; code →
                    </a>
                    <span className={`fleetlb-badge${activeBench.is_industry_standard ? ' std' : ' ship'}`}>
                      {benchModels} {benchModels === 1 ? 'model' : 'models'}
                      {benchVariants > benchModels ? ` · ${benchVariants} variants` : ''} scored
                    </span>
                  </div>
                </div>
                <SingleBenchmarkBoard benchmark={activeBench} entries={data.scores} sizeFilter={size} />
              </div>
            );
          })() : null}

          <div className="fleetlb-cat-sections">
            {flatCategorySpans.map((sp) => {
              const meta = categoryMetaOf(sp.key);
              return (
                <div key={sp.key} className="fleetlb-cat-section">
                  {flatCategorySpans.length > 1 ? (
                    <div className="fleetlb-cat-section-head">
                      <span className="fleetlb-cat-banner-tag">{meta.roundTag}</span>
                      <h4>{meta.label}</h4>
                      <span className="s">{sp.benches.length} tests</span>
                    </div>
                  ) : null}
                  <div className="fleetlb-cards" role="list">
                    {sp.benches.map((b) => {
                      const lead = leadByBench.get(b.key);
                      let leadLabel = 'No reading in band';
                      let hasLeader = false;
                      if (lead?.allTied) {
                        leadLabel = `All tied · ${fmtBenchScore(lead.val, b)}`;
                      } else if (lead && lead.modelKeys.size > 0) {
                        const firstKey = [...lead.modelKeys][0];
                        const mName = data.models.find((x) => x.model_key === firstKey)?.name || firstKey;
                        leadLabel =
                          lead.modelKeys.size > 1
                            ? `${mName} +${lead.modelKeys.size - 1} · ${fmtBenchScore(lead.val, b)}`
                            : `${mName} · ${fmtBenchScore(lead.val, b)}`;
                        hasLeader = true;
                      }
                      return (
                        <button
                          key={b.key}
                          type="button"
                          role="listitem"
                          className={`bay fine field fleetlb-bcard${activeBench?.key === b.key ? ' selected' : ''}`}
                          onClick={() => {
                            setSelectedBench(b.key);
                            requestAnimationFrame(() => {
                              document.getElementById('fleetlb-bench-detail')?.scrollIntoView({ behavior: scrollMotion(), block: 'start' });
                            });
                          }}
                        >
                          <div className="fleetlb-bcard-head">
                            <div>
                              <h4 className="fleetlb-bcard-title">{b.name}</h4>
                              <div className="fleetlb-bcard-pub">
                                {b.publisher} · {categoryLabelOfBenchmark(b)}
                              </div>
                            </div>
                            <span className={`fleetlb-badge${b.is_industry_standard ? ' std' : ' ship'}`}>
                              {b.is_industry_standard ? 'Standard' : 'House'}
                            </span>
                          </div>
                          <p className="fleetlb-bcard-desc">{b.description}</p>
                          <div className="fleetlb-bcard-foot">
                            <span className={hasLeader ? 'good' : 's'}>{leadLabel}</span>
                            <span className="s">{lead?.scoredCount ?? b.scored_models} models</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : null}

      {view === 'models' && !inspectedModel ? (
        <div className="bay fleetlb-detail">
          <div className="fleetlb-detail-head">
            <div>
              <div className="smallcaps">Models</div>
              <h3 className="fleetlb-detail-title">All Tracked Models ({sortedModels.length})</h3>
              <p className="s" style={{ margin: '4px 0 0' }}>
                Ned Kelly 100M and every open-weight model we test, one row for each family and size with its tuned variants beside it.
              </p>
            </div>
          </div>
          <div className="scroll">
            <table data-nosort>
              <thead>
                <tr>
                  <th>model</th>
                  <th>maker</th>
                  <th>kind</th>
                  <th>parameters</th>
                  <th>tracked variants (base / tuning)</th>
                  <th>industry standards read</th>
                  <th>total read</th>
                  <th>#1s in view</th>
                </tr>
              </thead>
              <tbody>
                {sortedModels.map((m) => {
                  const wins = winsByModel.get(m.model_key) || 0;
                  return (
                    <tr key={m.model_key} className={m.kind === 'ship' ? 'lb-thorp' : 'lb-outside'}>
                      <td>
                        <div className="fleetlb-model-top">
                          {pickBox(m)}
                          <button type="button" className="fleetlb-model-btn" onClick={() => openModel(m.model_key)}>
                            {m.name}
                          </button>
                        </div>
                      </td>
                      <td>{m.org || '—'}</td>
                      <td>
                        <span className={`fleetlb-badge${m.kind === 'ship' ? ' ship' : ''}`}>
                          {m.kind === 'ship' ? 'Nothing Up' : 'Outside'}
                        </span>
                      </td>
                      <td>{fmtParamsM(m.params_m)}</td>
                      <td>
                        <span className="s">
                          {m.variants.length
                            ? m.variants.map((v) => [v.base, v.tuning].filter(Boolean).join(':') || 'base').join(', ')
                            : 'base'}
                        </span>
                      </td>
                      <td>
                        <b>{m.industry_scored}</b> <span className="s">/ {data.summary.industry_benchmarks}</span>
                      </td>
                      <td>
                        <b>{m.benchmarks_scored}</b> <span className="s">/ {data.summary.total_benchmarks}</span>
                      </td>
                      <td>{wins > 0 ? <b className="good">{wins}</b> : <span className="s">–</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {view === 'compare' && !inspectedModel && pickedModels.length >= 2 ? (
        <LeaderboardCompare
          models={pickedModels}
          benches={visibleBenches}
          best={bestByModelBench}
          onRemove={removePick}
          onClear={clearPicks}
          onBack={() => setView('matrix')}
          onOpenModel={openModel}
        />
      ) : null}

      <CompareTray
        models={shownView === 'compare' && !inspectedModel ? [] : pickedModels}
        onRemove={removePick}
        onClear={clearPicks}
        onCompare={() => {
          setView('compare');
          setSelectedModel(null);
          document.getElementById('benchmarks')?.scrollIntoView({ block: 'start' });
        }}
        comparing={view === 'compare' && !inspectedModel}
      />
    </section>
  );
}

export const FleetLeaderboard = withErrorBoundary(FleetLeaderboardInner, 'FleetLeaderboard');
export default FleetLeaderboard;
