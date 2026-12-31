// Streamlined, high-signal benchmark leaderboard across all 4 Pillars (English, Knowledge, Skills, Character),
// 11 canonical categories, and 98 live evaluations — with an integrated Model Characteristics Lab
// (Sequence Mixer, Attention Layers, Residual Stream, QK-Norm, Positions, Stage, Depth Shape)
// and Pretraining vs. Post-Training / Backfire diagnostic lenses.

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
import {
  characteristicsOf,
  compactArchCaption,
  TRAIT_AXES,
  traitAxisMeta,
  traitOptionMeta,
  traitValueOf,
  type TraitAxisKey,
} from '@/data/modelCharacteristics';
import {
  benchmarksForLens,
  benchmarksForPillarAndLens,
  computePillarScorecard,
  EVAL_LENSES,
  PILLARS,
  pillarMetaOf,
  stageTagOfBenchmark,
  type EvalLens,
  type PillarKey,
} from '@/lib/pillarFramework';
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
import BenchmarkStandingsTable, { type BenchmarkStandingsTableProps } from '@/components/leaderboard/BenchmarkStandingsTable';
import CharacteristicsExplorer from '@/components/leaderboard/CharacteristicsExplorer';
import PillarFrameworkDrawer from '@/components/leaderboard/PillarFrameworkDrawer';

export { flagshipVariantPriority, fmtBenchScore, fmtParamsM, QUEENSBERRY_BENCH_KEYS };
export type { FleetBenchmark, FleetLeaderboardEntry, FleetLeaderboardResponse, FleetModel };

type ViewMode = 'matrix' | 'characteristics' | 'benchmarks' | 'compare';
export type SuiteFilter =
  | 'pillars'
  | 'overview'
  | 'all'
  | 'industry'
  | 'house'
  | `pillar:${PillarKey}`
  | LeaderboardCategoryKey;
export type SizeFilter = 'all' | 'sub-400m' | 'sub-1b' | '400m-1b' | SizeBand;
export type LeaderboardCohort = 'sub-400m' | 'sub-1b';

const CATEGORY_KEY_SET = new Set<string>(LEADERBOARD_CATEGORIES.map((c) => c.key));

const SIZE_FILTERS: { key: SizeFilter; label: string }[] = [
  { key: 'all', label: 'All Tracked Models' },
  { key: 'sub-1b', label: 'Sub-1B (≤ 1B)' },
  { key: 'sub-400m', label: 'Sub-400M (≤ 400M)' },
  { key: '400m-1b', label: '400M – 1B' },
  ...BANDS.map((b) => ({ key: b.key as SizeFilter, label: `${b.name} · ${b.target}` })),
];

function isCategorySuite(suite: SuiteFilter): suite is LeaderboardCategoryKey {
  return CATEGORY_KEY_SET.has(suite);
}

function isPillarSuite(suite: SuiteFilter): PillarKey | null {
  if (suite.startsWith('pillar:')) return suite.slice(7) as PillarKey;
  return null;
}

function matchesSuite(b: FleetBenchmark, suite: SuiteFilter, lens: EvalLens, allBenches: FleetBenchmark[]): boolean {
  const pillarDrill = isPillarSuite(suite);
  if (pillarDrill) {
    const allowed = new Set(benchmarksForPillarAndLens(allBenches, pillarDrill, lens).map((x) => x.key));
    return allowed.has(b.key);
  }
  switch (suite) {
    case 'pillars':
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

/** Standalone per-benchmark standings table usable on /leaderboard, /leaderboard/<category>, and /leaderboard/evals/[slug]. */
export function SingleBenchmarkBoard(props: BenchmarkStandingsTableProps) {
  return <BenchmarkStandingsTable {...props} />;
}

type TraitFilters = Partial<Record<TraitAxisKey, string>>;

function FleetLeaderboardInner({
  api: externalApi,
  cohort,
  externalSize,
  onExternalSizeChange,
  onOpenFightCard,
  fightCardHref = '#fight-card',
  compactHeader = false,
}: {
  api?: ReturnType<typeof useApi<FleetLeaderboardResponse>>;
  cohort?: LeaderboardCohort;
  externalSize?: SizeFilter;
  onExternalSizeChange?: (next: SizeFilter) => void;
  onOpenFightCard?: () => void;
  fightCardHref?: string;
  compactHeader?: boolean;
}) {
  const internalApi = useApi<FleetLeaderboardResponse>(externalApi ? null : '/api/fleet/leaderboard', 45000);
  const api = externalApi ?? internalApi;

  const [view, setView] = useState<ViewMode>('matrix');
  const [lens, setLens] = useState<EvalLens>('all');
  const [suite, setSuite] = useState<SuiteFilter>('pillars');
  const [localSize, setLocalSize] = useState<SizeFilter>(cohort ?? 'all');
  const [query, setQuery] = useState('');
  const [scoredOnly, setScoredOnly] = useState(true);
  const [fullCoverageOnly, setFullCoverageOnly] = useState(false);
  const [traitFilters, setTraitFilters] = useState<TraitFilters>({});
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  // 'avg_idx' | 'wins' | 'scored' | 'params' | `pillar:${PillarKey}` | `cat:${categoryKey}` | benchmark.key
  const [sortCol, setSortCol] = useState<string>('avg_idx');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [selectedBench, setSelectedBench] = useState<string>('when2call');
  const [benchQuery, setBenchQuery] = useState('');
  const [selectedModel, setSelectedModel] = useState<string | null>(null);

  // Picked models for side-by-side comparison, synced to ?compare=a,b
  const [picked, setPicked] = useState<string[]>([]);
  const [picksReady, setPicksReady] = useState(false);

  const size = externalSize ?? localSize;
  const setSize = (next: SizeFilter) => {
    if (onExternalSizeChange) onExternalSizeChange(next);
    else setLocalSize(next);
  };

  useEffect(() => {
    const keys = (new URLSearchParams(window.location.search).get('compare') || '')
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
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
    setPicked((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : prev.length >= COMPARE_MAX ? prev : [...prev, key],
    );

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

  const comparePair = (keyA: string, keyB: string) => {
    setPicked([keyA, keyB]);
    setSelectedModel(null);
    setView('compare');
    requestAnimationFrame(() => {
      document.getElementById('benchmarks')?.scrollIntoView({ behavior: scrollMotion(), block: 'start' });
    });
  };

  const setTraitFilter = (axis: TraitAxisKey, value: string) => {
    setTraitFilters((prev) => {
      const next = { ...prev };
      if (!value || value === 'all') delete next[axis];
      else next[axis] = value;
      return next;
    });
  };

  const filterByTraitAndShowStandings = (axis: TraitAxisKey, value: string) => {
    setTraitFilters({ [axis]: value });
    setSelectedModel(null);
    setView('matrix');
  };

  const clearTraitFilters = () => {
    setTraitFilters({});
    setFullCoverageOnly(false);
    setQuery('');
  };

  const selectSuite = (next: SuiteFilter) => {
    setSuite(next);
    if (next === 'pillars' || next === 'overview') {
      if (sortCol !== 'params' && sortCol !== 'wins' && !sortCol.startsWith('cat:') && !sortCol.startsWith('pillar:')) {
        setSortCol('avg_idx');
        setSortAsc(false);
      }
    } else if (sortCol === 'avg_idx' || sortCol.startsWith('cat:') || sortCol.startsWith('pillar:')) {
      setSortCol('wins');
      setSortAsc(false);
    }
  };

  const data = useMemo(() => leaderboardView(api.data), [api.data]);

  const orderedAllBenches = useMemo(
    () => (data ? sortBenchmarksByCategory(data.benchmarks) : []),
    [data],
  );

  // Benchmarks active under the selected Evaluation Lens (All / Pretraining Base / Post-Training / Backfire)
  const lensBenches = useMemo(
    () => benchmarksForLens(orderedAllBenches, lens),
    [orderedAllBenches, lens],
  );

  const benchCountByCategory = useMemo(() => {
    const counts = new Map<LeaderboardCategoryKey, number>();
    for (const b of lensBenches) {
      const ck = categoryKeyOfBenchmark(b);
      counts.set(ck, (counts.get(ck) ?? 0) + 1);
    }
    return counts;
  }, [lensBenches]);

  const visibleBenches = useMemo(
    () => lensBenches.filter((b) => matchesSuite(b, suite, lens, orderedAllBenches)),
    [lensBenches, suite, lens, orderedAllBenches],
  );

  // Best reading per (model_key, benchmark_key) across a model's variants.
  // For Ned Kelly 100M, prefer Operation 7–0 (`c20:op70-soup`) over Charter v12.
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

  // Count models in active size band with zero scores in current visible suite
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

  // Size + scored cohort (computed BEFORE search & characteristic filters so cohort percentiles remain honest!)
  const cohortModels = useMemo(() => {
    if (!data) return [];
    return data.models.filter((m) => {
      if (!matchesSize(m.params_m, size)) return false;
      if (scoredOnly && !isFlagship(m) && !hasScoreInVisibleSuite(m)) return false;
      return true;
    });
  }, [data, size, scoredOnly, visibleBenches, bestByModelBench]);

  // 4-Pillar Scorecard (computed on full active size cohort under active lens)
  const pillarScorecard = useMemo(
    () => computePillarScorecard(orderedAllBenches, cohortModels, bestByModelBench, lens),
    [orderedAllBenches, cohortModels, bestByModelBench, lens],
  );

  // 11-Category Scorecard (computed on full active size cohort under active lens)
  const scorecard = useMemo(
    () => computeCategoryScorecard(lensBenches, cohortModels, bestByModelBench),
    [lensBenches, cohortModels, bestByModelBench],
  );

  // Active characteristic filter count
  const activeTraitEntries = useMemo(
    () => Object.entries(traitFilters).filter(([, v]) => Boolean(v && v !== 'all')) as [TraitAxisKey, string][],
    [traitFilters],
  );

  const activeFilterCount =
    activeTraitEntries.length + (fullCoverageOnly ? 1 : 0) + (!scoredOnly && unscoredInSuite > 0 ? 1 : 0);

  // Apply text search, characteristic filters, and full-coverage toggle
  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cohortModels.filter((m) => {
      const spec = characteristicsOf(m);
      for (const [axis, val] of activeTraitEntries) {
        if (traitValueOf(spec, axis) !== val) return false;
      }
      if (fullCoverageOnly) {
        if (suite === 'overview') {
          const sum = scorecard.summaryByModel.get(m.model_key);
          if (!sum || sum.categoriesCovered < scorecard.columns.length) return false;
        } else {
          const pSum = pillarScorecard.summaryByModel.get(m.model_key);
          if (!pSum || !pSum.fullCoverage) return false;
        }
      }
      if (!q) return true;
      const archText = `${compactArchCaption(spec)} ${spec.note}`;
      const hay = `${m.name} ${m.org} ${m.model_key} ${archText} ${m.variants.map((v) => `${v.base} ${v.tuning} ${v.hf_repo || ''}`).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [cohortModels, activeTraitEntries, fullCoverageOnly, suite, scorecard, pillarScorecard, query]);

  // Winning value per visible benchmark within the active size cohort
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

  const overviewSuperSpans = useMemo(() => {
    const out: { group: CategorySuperGroupKey; label: string; cols: ActiveCategoryColumn[] }[] = [];
    for (const sg of CATEGORY_SUPER_GROUPS) {
      const cols = scorecard.columns.filter((c) => c.meta.group === sg.key);
      if (cols.length) out.push({ group: sg.key, label: sg.label, cols });
    }
    return out;
  }, [scorecard.columns]);

  const flatCategorySpans = useMemo(() => {
    const spans: {
      key: LeaderboardCategoryKey;
      label: string;
      shortLabel: string;
      group: CategorySuperGroupKey;
      benches: FleetBenchmark[];
    }[] = [];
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
      const allTied = scored.length >= 2 && scored.every((s) => Math.abs(s.value - scored[0].value) <= 1e-9);
      const ranks = new Map<string, number>();
      let r = 1;
      for (let i = 0; i < scored.length; i += 1) {
        if (i > 0 && Math.abs(scored[i].value - scored[i - 1].value) > 1e-9) r = i + 1;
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

  const minOverallPillars = useMemo(() => {
    let maxCov = 0;
    for (const s of pillarScorecard.summaryByModel.values()) {
      if (s.pillarsCovered > maxCov) maxCov = s.pillarsCovered;
    }
    return maxCov > 0 ? Math.max(1, Math.ceil(maxCov * 0.5)) : 1;
  }, [pillarScorecard.summaryByModel]);

  const sortedModels = useMemo(() => {
    const arr = [...filteredModels];
    const isPillars = suite === 'pillars';
    const isOverview = suite === 'overview';
    const benchObj = !isPillars && !isOverview ? visibleBenches.find((b) => b.key === sortCol) : undefined;
    const catSortKey = isOverview && sortCol.startsWith('cat:') ? (sortCol.slice(4) as LeaderboardCategoryKey) : null;
    const pillarSortKey = isPillars && sortCol.startsWith('pillar:') ? (sortCol.slice(7) as PillarKey) : null;

    arr.sort((a, b) => {
      const pinned = (m: FleetModel) => (isFlagship(m) && m.benchmarks_scored === 0 ? 0 : 1);
      if (pinned(a) !== pinned(b)) return pinned(a) - pinned(b);

      if (sortCol === 'params') {
        const pa = a.params_m ?? Infinity;
        const pb = b.params_m ?? Infinity;
        return sortAsc ? pa - pb : pb - pa;
      }

      if (pillarSortKey) {
        const ca = pillarScorecard.cells.get(a.model_key)?.get(pillarSortKey);
        const cb = pillarScorecard.cells.get(b.model_key)?.get(pillarSortKey);
        if (!ca && !cb) return (a.params_m ?? Infinity) - (b.params_m ?? Infinity);
        if (!ca) return 1;
        if (!cb) return -1;
        if (ca.qualified !== cb.qualified) return ca.qualified ? -1 : 1;
        if (Math.abs(cb.index - ca.index) > 0.05) return sortAsc ? ca.index - cb.index : cb.index - ca.index;
        return cb.wins - ca.wins || cb.read - ca.read;
      }

      if (isPillars && sortCol === 'avg_idx') {
        const sa = pillarScorecard.summaryByModel.get(a.model_key);
        const sb = pillarScorecard.summaryByModel.get(b.model_key);
        const qa = (sa?.pillarsCovered ?? 0) >= minOverallPillars;
        const qb = (sb?.pillarsCovered ?? 0) >= minOverallPillars;
        if (qa !== qb) return qa ? -1 : 1;
        const ia = sa?.avgIndex ?? -1;
        const ib = sb?.avgIndex ?? -1;
        if (Math.abs(ib - ia) > 0.05) return sortAsc ? ia - ib : ib - ia;
        const wa = sa?.wins ?? 0;
        const wb = sb?.wins ?? 0;
        if (wa !== wb) return wb - wa;
        return (a.params_m ?? Infinity) - (b.params_m ?? Infinity);
      }

      if (catSortKey) {
        const ca = scorecard.cells.get(a.model_key)?.get(catSortKey);
        const cb = scorecard.cells.get(b.model_key)?.get(catSortKey);
        if (!ca && !cb) return (a.params_m ?? Infinity) - (b.params_m ?? Infinity);
        if (!ca) return 1;
        if (!cb) return -1;
        if (ca.qualified !== cb.qualified) return ca.qualified ? -1 : 1;
        if (Math.abs(cb.index - ca.index) > 0.05) return sortAsc ? ca.index - cb.index : cb.index - ca.index;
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
    pillarScorecard,
    minOverallCategories,
    minOverallPillars,
  ]);

  const toggleSort = (col: string) => {
    if (sortCol === col) setSortAsc((prev) => !prev);
    else {
      setSortCol(col);
      setSortAsc(col === 'params');
    }
  };

  const filteredBenchList = useMemo(() => {
    const q = benchQuery.trim().toLowerCase();
    if (!q) return visibleBenches;
    return visibleBenches.filter((b) =>
      `${b.name} ${b.key} ${b.publisher} ${categoryLabelOfBenchmark(b)} ${b.description}`.toLowerCase().includes(q),
    );
  }, [visibleBenches, benchQuery]);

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

  const activeBench =
    visibleBenches.find((b) => b.key === selectedBench) ||
    data.benchmarks.find((b) => b.key === selectedBench) ||
    visibleBenches[0] ||
    data.benchmarks[0];

  const flagship = data.models.find(isFlagship);
  const sizeAllModels = data.models.filter((m) => matchesSize(m.params_m, size));
  const flagshipInView = flagship
    ? lensBenches.filter((b) => bestByModelBench.get(flagship.model_key)?.has(b.key)).length
    : 0;
  const activeCatMeta = isCategorySuite(suite) ? categoryMetaOf(suite) : null;
  const activePillarDrill = isPillarSuite(suite);
  const activePillarMeta = activePillarDrill ? pillarMetaOf(activePillarDrill) : null;
  const activeLensMeta = EVAL_LENSES.find((l) => l.key === lens) ?? EVAL_LENSES[0];

  const inspectedModel = selectedModel ? data.models.find((m) => m.model_key === selectedModel) || null : null;
  const pickedModels = picked
    .map((k) => data.models.find((m) => m.model_key === k))
    .filter((m): m is FleetModel => !!m);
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

  const drillDropdownValue =
    suite === 'pillars' || suite === 'overview' ? '' : suite;

  const suiteTitleLabel = activeCatMeta
    ? activeCatMeta.label
    : activePillarMeta
      ? `${activePillarMeta.label} Pillar`
      : suite === 'all'
        ? 'All Evals'
        : suite === 'industry'
          ? 'Industry Standards'
          : suite === 'house'
            ? 'Nothing Up Suites'
            : suite === 'overview'
              ? '11-Category Scorecard'
              : '4-Pillar Scorecard';

  return (
    <section className="fleetlb" id="benchmarks" aria-labelledby="fleetlb-heading">
      <ApiNote api={api} what="the benchmark leaderboard" />

      {/* Compact Single-Line Telemetry & Context Strip (Replaces heavy Header + 4 KPI cards!) */}
      <div className="fleetlb-strip">
        <div className="fleetlb-strip-left">
          {!compactHeader ? (
            <h2 className="fleetlb-strip-title" id="fleetlb-heading">
              {cohort === 'sub-400m' ? 'Sub-400M Matrix' : 'Benchmark Standings'}
            </h2>
          ) : (
            <span className="sr-only" id="fleetlb-heading">Sub-1B Benchmark Standings</span>
          )}
          <span className="fleetlb-strip-meta">
            <b>{cohortModels.length}</b> scored{size !== 'all' ? ` (${sizeAllModels.length} tracked)` : ''} ·{' '}
            <b>{lensBenches.length}</b> evals
            {flagship ? ` · Ned Kelly ${flagshipInView}/${lensBenches.length}` : ''}
          </span>
          <span className="fleetlb-strip-basis" title="Self-run matched-n scores: every model answered the same questions under the same scoring rules. Small n values show sample size.">
            Self-run · same questions
          </span>
        </div>

        <div className="fleetlb-strip-actions">
          <button
            type="button"
            className={`fleetlb-ghost-btn${guideOpen ? ' active' : ''}`}
            aria-expanded={guideOpen}
            onClick={() => setGuideOpen((o) => !o)}
          >
            {guideOpen ? 'Hide 4-Pillar Guide' : 'Pretraining vs. Post-Training Guide'}
          </button>
          {cohort === 'sub-400m' ? (
            onOpenFightCard ? (
              <button type="button" className="fleetlb-ghost-btn is-brass" onClick={onOpenFightCard}>
                Queensberry 9 Bouts →
              </button>
            ) : (
              <a className="fleetlb-ghost-btn is-brass" href={fightCardHref}>
                Queensberry 9 Bouts →
              </a>
            )
          ) : null}
          {!compactHeader ? (
            <a className="fleetlb-ghost-btn" href="/leaderboard/evals">
              Eval Guides ↗
            </a>
          ) : null}
        </div>
      </div>

      {/* Collapsible 4-Pillar Pretraining vs Post-Training Reference Rubric */}
      <PillarFrameworkDrawer
        open={guideOpen}
        activeLens={lens}
        onSelectLens={(next) => {
          setLens(next);
          setGuideOpen(false);
        }}
        onClose={() => setGuideOpen(false)}
      />

      {/* Streamlined Command Bar (2 clean rows instead of 5 stacked pill walls!) */}
      <div className="fleetlb-cmd" role="region" aria-label="Leaderboard controls">
        {/* Row 1: Primary View + Evaluation Lens + Search + Filters */}
        <div className="fleetlb-cmd-row">
          <div className="fleetlb-seg" role="group" aria-label="Leaderboard view">
            <button
              type="button"
              className="fleetlb-seg-btn"
              aria-pressed={shownView === 'matrix' && !inspectedModel}
              onClick={() => {
                setView('matrix');
                setSelectedModel(null);
              }}
            >
              Standings
            </button>
            <button
              type="button"
              className="fleetlb-seg-btn"
              aria-pressed={shownView === 'characteristics' && !inspectedModel}
              onClick={() => {
                setView('characteristics');
                setSelectedModel(null);
              }}
            >
              Characteristics
            </button>
            <button
              type="button"
              className="fleetlb-seg-btn"
              aria-pressed={shownView === 'benchmarks' && !inspectedModel}
              onClick={() => {
                setView('benchmarks');
                setSelectedModel(null);
              }}
            >
              By Eval ({lensBenches.length})
            </button>
            <button
              type="button"
              className="fleetlb-seg-btn"
              aria-pressed={shownView === 'compare' && !inspectedModel}
              disabled={pickedModels.length < 2}
              title={pickedModels.length < 2 ? 'Tick two or more models to compare side by side' : undefined}
              onClick={() => {
                setView('compare');
                setSelectedModel(null);
              }}
            >
              Compare ({pickedModels.length})
            </button>
          </div>

          <div className="fleetlb-seg is-lens" role="group" aria-label="Evaluation lens">
            {EVAL_LENSES.map((l) => (
              <button
                key={l.key}
                type="button"
                className={`fleetlb-seg-btn${l.key === 'backfire' ? ' is-warn-lens' : ''}`}
                aria-pressed={lens === l.key}
                title={l.hint}
                onClick={() => setLens(l.key)}
              >
                {l.shortLabel}
              </button>
            ))}
          </div>

          <div className="fleetlb-cmd-right">
            <input
              type="search"
              className="fleetlb-input"
              placeholder="Search models, labs, traits…"
              aria-label="Filter tracked models"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              type="button"
              className={`fleetlb-pill fleetlb-filter-toggle${filtersOpen || activeFilterCount > 0 ? ' active' : ''}`}
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((o) => !o)}
            >
              Traits &amp; Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </button>
          </div>
        </div>

        {/* Row 2: Contextual Standings Granularity & Active Chips (hidden in Model Detail / Compare / By Eval) */}
        {shownView === 'matrix' && !inspectedModel ? (
          <div className="fleetlb-cmd-row is-sub">
            <div className="fleetlb-sub-left">
              <div className="fleetlb-seg is-subtle" role="group" aria-label="Scorecard detail level">
                <button
                  type="button"
                  className="fleetlb-seg-btn"
                  aria-pressed={suite === 'pillars'}
                  onClick={() => selectSuite('pillars')}
                >
                  4 Pillars
                </button>
                <button
                  type="button"
                  className="fleetlb-seg-btn"
                  aria-pressed={suite === 'overview'}
                  onClick={() => selectSuite('overview')}
                >
                  11 Categories
                </button>
              </div>

              <label className="fleetlb-select-wrap">
                <span className="sr-only">Drill into a specific category or eval suite</span>
                <select
                  className="fleetlb-select"
                  aria-label="Drill into category or suite"
                  value={drillDropdownValue}
                  onChange={(e) => {
                    const v = e.target.value;
                    selectSuite((v || 'pillars') as SuiteFilter);
                  }}
                >
                  <option value="">Drill into category / tests…</option>
                  <optgroup label="By 4 Pillars">
                    {PILLARS.map((p) => (
                      <option key={p.key} value={`pillar:${p.key}`}>
                        {p.label} Pillar ({benchmarksForPillarAndLens(orderedAllBenches, p.key, lens).length})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Full Suites">
                    <option value="all">All Evals ({lensBenches.length})</option>
                    <option value="industry">Industry Standards ({lensBenches.filter((b) => b.is_industry_standard).length})</option>
                    <option value="house">Nothing Up Suites ({lensBenches.filter((b) => !b.is_industry_standard).length})</option>
                  </optgroup>
                  <optgroup label="Capability Categories">
                    {LEADERBOARD_CATEGORIES.filter((c) => c.group !== 'mind_science' && (benchCountByCategory.get(c.key) ?? 0) > 0).map((cat) => (
                      <option key={cat.key} value={cat.key}>
                        {cat.roundTag} · {cat.label} ({benchCountByCategory.get(cat.key) ?? 0})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Mind Science & Circuits">
                    {LEADERBOARD_CATEGORIES.filter((c) => c.group === 'mind_science' && (benchCountByCategory.get(c.key) ?? 0) > 0).map((cat) => (
                      <option key={cat.key} value={cat.key}>
                        {cat.roundTag} · {cat.label} ({benchCountByCategory.get(cat.key) ?? 0})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>

              {drillDropdownValue ? (
                <button
                  type="button"
                  className="fleetlb-pill"
                  onClick={() => selectSuite('pillars')}
                >
                  ← 4-Pillar View
                </button>
              ) : null}
            </div>

            <div className="fleetlb-sub-right">
              <label
                className="fleetlb-check"
                title="Hide partial-coverage models (e.g. models missing Mind Science rounds) for strict apples-to-apples rankings"
              >
                <input
                  type="checkbox"
                  checked={fullCoverageOnly}
                  onChange={(e) => setFullCoverageOnly(e.target.checked)}
                />
                Full coverage only
              </label>
              <span className="fleetlb-lens-caption">{activeLensMeta.hint}</span>
            </div>
          </div>
        ) : null}

        {/* Expandable Architectural Trait & Size Filter Drawer */}
        {filtersOpen ? (
          <div className="fleetlb-filter-drawer" role="region" aria-label="Architectural trait filters">
            <div className="fleetlb-trait-grid">
              {!externalSize && cohort !== 'sub-400m' ? (
                <label className="fleetlb-trait-field">
                  <span>Size Band</span>
                  <select
                    className="fleetlb-select"
                    aria-label="Filter by size band"
                    value={size}
                    onChange={(e) => setSize(e.target.value as SizeFilter)}
                  >
                    {SIZE_FILTERS.map((sf) => (
                      <option key={sf.key} value={sf.key}>
                        {sf.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              {TRAIT_AXES.map((ax) => (
                <label key={ax.key} className="fleetlb-trait-field">
                  <span>{ax.shortLabel}</span>
                  <select
                    className="fleetlb-select"
                    aria-label={`Filter by ${ax.label}`}
                    value={traitFilters[ax.key] ?? 'all'}
                    onChange={(e) => setTraitFilter(ax.key, e.target.value)}
                  >
                    <option value="all">Any {ax.shortLabel}</option>
                    {ax.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>

            <div className="fleetlb-drawer-foot">
              <label className="fleetlb-check">
                <input
                  type="checkbox"
                  checked={scoredOnly}
                  onChange={(e) => setScoredOnly(e.target.checked)}
                />
                Hide unscored in suite ({unscoredInSuite})
              </label>
              <div className="fleetlb-drawer-foot-right">
                <button
                  type="button"
                  className="fleetlb-pill"
                  onClick={() => {
                    setView('characteristics');
                    setFiltersOpen(false);
                  }}
                >
                  Open Characteristics Chart →
                </button>
                {activeFilterCount > 0 || query ? (
                  <button type="button" className="fleetlb-pill" onClick={clearTraitFilters}>
                    Reset filters
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {/* Active Characteristic Filter Chips (visible even when drawer is closed!) */}
        {activeTraitEntries.length > 0 ? (
          <div className="fleetlb-active-chips" role="list" aria-label="Active architectural filters">
            {activeTraitEntries.map(([axis, val]) => (
              <span key={axis} role="listitem" className="fleetlb-active-chip">
                <span className="fleetlb-chip-k">{traitAxisMeta(axis).shortLabel}:</span>{' '}
                <b>{traitOptionMeta(axis, val).shortLabel}</b>
                <button
                  type="button"
                  className="fleetlb-compare-x"
                  aria-label={`Clear ${traitAxisMeta(axis).label} filter`}
                  onClick={() => setTraitFilter(axis, 'all')}
                >
                  ×
                </button>
              </span>
            ))}
            <button type="button" className="fleetlb-chip-clear" onClick={clearTraitFilters}>
              Clear all
            </button>
          </div>
        ) : null}
      </div>

      {/* Category / Pillar drilldown context banner */}
      {shownView === 'matrix' && !inspectedModel && (activeCatMeta || activePillarMeta) ? (
        <div className="fleetlb-cat-banner">
          <div>
            {activeCatMeta ? (
              <>
                <span className="fleetlb-cat-banner-tag">{activeCatMeta.roundTag}</span>
                <strong>{activeCatMeta.label}</strong>
                <span className="fleetlb-cat-banner-desc"> — {activeCatMeta.description}</span>
              </>
            ) : activePillarMeta ? (
              <>
                <span className="fleetlb-cat-banner-tag">{activeLensMeta.shortLabel}</span>
                <strong>{activePillarMeta.label} Pillar</strong>
                <span className="fleetlb-cat-banner-desc">
                  {' '}
                  — {lens === 'pretrain'
                    ? activePillarMeta.mustPretrain
                    : lens === 'posttrain'
                      ? activePillarMeta.leavePosttrain
                      : lens === 'backfire'
                        ? activePillarMeta.backfireZone
                        : activePillarMeta.mustPretrain}
                </span>
              </>
            ) : null}
          </div>
          <button type="button" className="fleetlb-pill" onClick={() => selectSuite('pillars')}>
            ← 4-Pillar Scorecard
          </button>
        </div>
      ) : null}

      {shownView === 'matrix' && !inspectedModel && (suite === 'mcp' || suite === 'all' || suite === 'industry') && mixedRuns(data, 'bfcl') ? (
        <p className="fleetlb-basis" role="note">
          <b>BFCL single-turn note:</b> Scores with a sample count underneath used that exact <code>n</code>; compare within matched sample counts. A model that never calls a tool gets 16.7%.
        </p>
      ) : null}

      {/* INLINE MODEL DETAIL CARD (with Architectural DNA + 4-Pillar Summary + Backfire Diagnostics) */}
      {inspectedModel ? (() => {
        const spec = characteristicsOf(inspectedModel);
        const pSum = pillarScorecard.summaryByModel.get(inspectedModel.model_key);
        const mPillarCells = pillarScorecard.cells.get(inspectedModel.model_key);
        return (
          <div className="bay fleetlb-detail" id="fleetlb-detail">
            <div className="fleetlb-detail-head">
              <div>
                <div className="smallcaps">
                  {inspectedModel.org || 'Model'} · {fmtParamsM(inspectedModel.params_m)}
                  {spec.layers && spec.width ? ` · ${spec.layers}L × ${spec.width}w` : ''}
                </div>
                <h3 className="fleetlb-detail-title">{inspectedModel.name}</h3>
                <p className="s" style={{ margin: '4px 0 0', maxWidth: '80ch' }}>
                  {spec.note}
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
                  ← Back to {view === 'characteristics' ? 'characteristics' : view === 'compare' ? 'comparison' : 'standings'}
                </button>
              </div>
            </div>

            {/* Architectural DNA Pills (clickable to filter cohort by that trait!) */}
            <div className="fleetlb-dna-strip" role="list" aria-label="Model architectural traits">
              {TRAIT_AXES.map((ax) => {
                const val = traitValueOf(spec, ax.key);
                const opt = traitOptionMeta(ax.key, val);
                return (
                  <button
                    key={ax.key}
                    type="button"
                    role="listitem"
                    className="fleetlb-dna-pill"
                    title={`Click to filter leaderboard to ${ax.label}: ${opt.label}`}
                    onClick={() => filterByTraitAndShowStandings(ax.key, val)}
                  >
                    <span className="fleetlb-dna-k">{ax.shortLabel}</span>
                    <b>{opt.shortLabel}</b>
                  </button>
                );
              })}
            </div>

            {/* 4-Pillar Mini Summary + Backfire Flags */}
            <div className="fleetlb-detail-pillars">
              {PILLARS.map((p) => {
                const cell = mPillarCells?.get(p.key);
                return (
                  <div key={p.key} className="fleetlb-dp-card">
                    <span className="fleetlb-dp-lbl">{p.label}</span>
                    <span className="fleetlb-dp-val">
                      {cell ? Math.round(cell.index) : '–'}
                      {cell?.rank != null ? <small> #{cell.rank}</small> : null}
                    </span>
                    <span className="fleetlb-dp-sub">
                      {cell ? `${cell.read}/${cell.total} evals` : 'no readings'}
                    </span>
                  </div>
                );
              })}
            </div>

            {pSum && pSum.backfireFlags.length > 0 ? (
              <div className="fleetlb-bf-alert" role="note">
                <span className="fleetlb-bf-alert-lbl">Backfire signals detected:</span>
                {pSum.backfireFlags.map((f) => (
                  <span key={f.kind} className={`fleetlb-bf-chip is-${f.severity}`} title={f.detail}>
                    {f.label}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="scroll">
              <table data-nosort>
                <thead>
                  <tr>
                    <th>benchmark</th>
                    <th>stage</th>
                    <th>category</th>
                    <th>best variant</th>
                    <th>score</th>
                    <th>rank (all)</th>
                    <th>± SE</th>
                    <th>n</th>
                  </tr>
                </thead>
                <tbody>
                  {lensBenches.map((b) => {
                    const e = bestByModelBench.get(inspectedModel.model_key)?.get(b.key);
                    const rankInfo = modelRankByBench.get(b.key);
                    const modelRank = rankInfo?.ranks.get(inspectedModel.model_key);
                    const stg = stageTagOfBenchmark(b);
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
                          <span className={`fleetlb-stage-tag is-${stg}`}>
                            {stg === 'pretrain' ? 'Base' : 'Post'}
                          </span>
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
                              <span className="s">tied ({rankInfo.total})</span>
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
        );
      })() : null}

      {/* CHARACTERISTICS LAB VIEW */}
      {shownView === 'characteristics' && !inspectedModel ? (
        <CharacteristicsExplorer
          models={filteredModels}
          pillarScorecard={pillarScorecard}
          lens={lens}
          onFilterByTrait={filterByTraitAndShowStandings}
          onComparePair={comparePair}
          onOpenModel={openModel}
        />
      ) : null}

      {/* VIEW 1A: DEFAULT 4-PILLAR SCORECARD (Clean 7-Column Layout — ZERO Horizontal Scroll!) */}
      {shownView === 'matrix' && !inspectedModel && suite === 'pillars' ? (
        <div className="fleetlb-matrix-wrap is-clean">
          <table className="fleetlb-matrix fleetlb-pillar-table" data-nosort>
            <thead>
              <tr>
                <th>
                  <button
                    type="button"
                    className={`fleetlb-th-btn left${sortCol === 'params' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('params')}
                    title="Sort by parameter count"
                  >
                    <span>Model ({sortedModels.length})</span>
                    <span className="fleetlb-th-sub">arch dna · sort size</span>
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className={`fleetlb-th-btn${sortCol === 'avg_idx' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('avg_idx')}
                    title={`Mean within-cohort percentile (0–100, NOT raw accuracy %) across the 4 Pillars under "${activeLensMeta.label}"`}
                  >
                    <span>Overall</span>
                    <span className="fleetlb-th-sub">0–100 percentile</span>
                  </button>
                </th>
                {pillarScorecard.columns.map((col) => {
                  const colSortKey = `pillar:${col.meta.key}`;
                  return (
                    <th key={col.meta.key} title={`${col.meta.label}: ${col.meta.mustPretrain}`}>
                      <div className="fleetlb-cat-th-inner">
                        <button
                          type="button"
                          className={`fleetlb-th-btn${sortCol === colSortKey ? ' sorted' : ''}`}
                          onClick={() => toggleSort(colSortKey)}
                        >
                          <span>{col.meta.label}</span>
                          <span className="fleetlb-th-sub">{col.benches.length} evals</span>
                        </button>
                        <button
                          type="button"
                          className="fleetlb-cat-drill"
                          onClick={() => selectSuite(`pillar:${col.meta.key}`)}
                          aria-label={`Open ${col.meta.label} benchmarks`}
                          title={`Inspect all ${col.benches.length} ${col.meta.label} benchmarks`}
                        >
                          ↗
                        </button>
                      </div>
                    </th>
                  );
                })}
                <th>
                  <button
                    type="button"
                    className={`fleetlb-th-btn${sortCol === 'wins' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('wins')}
                    title={`Individual benchmarks led under ${activeLensMeta.label}`}
                  >
                    <span>#1s</span>
                    <span className="fleetlb-th-sub">of {lensBenches.length}</span>
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedModels.length === 0 ? (
                <tr>
                  <td colSpan={3 + pillarScorecard.columns.length} className={emptyCls(true)}>
                    No models match your current filter.{' '}
                    {activeFilterCount > 0 || query ? (
                      <button type="button" className="fleetlb-pill" onClick={clearTraitFilters}>
                        Clear filters
                      </button>
                    ) : null}
                  </td>
                </tr>
              ) : (
                sortedModels.map((m) => {
                  const spec = characteristicsOf(m);
                  const summary = pillarScorecard.summaryByModel.get(m.model_key);
                  const mCells = pillarScorecard.cells.get(m.model_key);
                  const wins = summary?.wins ?? 0;
                  const showFlags = lens === 'backfire' && summary && summary.backfireFlags.length > 0;
                  return (
                    <tr
                      key={m.model_key}
                      className={[
                        m.kind === 'ship' ? 'is-ship' : '',
                        picked.includes(m.model_key) ? 'is-picked' : '',
                      ]
                        .filter(Boolean)
                        .join(' ') || undefined}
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
                          <div className="fleetlb-model-sub" title={spec.note}>
                            {m.org} · {compactArchCaption(spec)}
                          </div>
                          {showFlags ? (
                            <div className="fleetlb-row-flags">
                              {summary.backfireFlags.slice(0, 3).map((f) => (
                                <span key={f.kind} className={`fleetlb-bf-chip is-${f.severity}`} title={f.detail}>
                                  {f.label}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </td>

                      <td className={`num${summary?.avgIndex == null ? ' empty' : ''}`}>
                        {summary?.avgIndex != null ? (
                          <div className="fleetlb-overall-cell">
                            <b>{Math.round(summary.avgIndex)}</b>
                            <span
                              className={`fleetlb-cov-pill${!summary.fullCoverage ? ' is-partial' : ''}`}
                              title={`${summary.pillarsCovered}/${summary.totalPillars} pillars qualified · ${summary.readTotal}/${summary.benchTotal} evals read`}
                            >
                              {summary.readTotal}/{summary.benchTotal}
                            </span>
                          </div>
                        ) : (
                          '–'
                        )}
                      </td>

                      {pillarScorecard.columns.map((col) => {
                        const cell = mCells?.get(col.meta.key);
                        if (!cell) {
                          return (
                            <td
                              key={col.meta.key}
                              className="num empty"
                              title={`${m.name}: no readings in ${col.meta.label} under ${activeLensMeta.label}`}
                            >
                              –
                            </td>
                          );
                        }
                        const tipLines = [
                          `${m.name} · ${col.meta.label} (${cell.rank != null ? `#${cell.rank}/${cell.rankedTotal}` : 'partial'} · ${Math.round(cell.index)}/100)`,
                          ...cell.readings.slice(0, 10).map((r) => `• ${shortBenchTitle(r.bench)}: ${fmtBenchScore(r.entry.value, r.bench)}`),
                          cell.readings.length > 10 ? `… +${cell.readings.length - 10} more` : '',
                          'Click to drill into these benchmarks',
                        ].filter(Boolean);
                        const pct = Math.max(3, Math.min(100, cell.index));
                        const isTop3 = cell.rank != null && cell.rank <= 3;

                        return (
                          <td
                            key={col.meta.key}
                            className={`num fleetlb-pillar-td${cell.isLeader ? ' lead' : ''}`}
                            title={tipLines.join('\n')}
                          >
                            <button
                              type="button"
                              className="fleetlb-pillar-btn"
                              onClick={() => selectSuite(`pillar:${col.meta.key}`)}
                              aria-label={`${m.name} ${col.meta.label}: ${Math.round(cell.index)} (${cell.read} of ${cell.total})`}
                            >
                              <span className="fleetlb-pillar-top">
                                {isTop3 ? (
                                  <span className={`fleetlb-cat-rank${cell.isLeader ? ' is-lead' : ' is-top3'}`}>
                                    #{cell.rank}
                                  </span>
                                ) : !cell.qualified ? (
                                  <span className="fleetlb-cat-rank is-partial">part</span>
                                ) : null}
                                <span className="fleetlb-cat-idx">{Math.round(cell.index)}</span>
                              </span>
                              <span className="fleetlb-pbar" aria-hidden="true">
                                <span
                                  className={`fleetlb-pbar-fill${cell.isLeader ? ' is-lead' : isTop3 ? ' is-top3' : ''}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </span>
                            </button>
                          </td>
                        );
                      })}

                      <td className={`num${wins > 0 ? ' lead' : ' empty'}`}>
                        {wins > 0 ? wins : '–'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : null}

      {/* VIEW 1B: 11-CATEGORY SCORECARD (Bounded vertical scroll + sticky thead + sticky Model & Overall!) */}
      {shownView === 'matrix' && !inspectedModel && suite === 'overview' ? (
        <>
          <div className="fleetlb-matrix-hint">
            <span>
              <b>11-Category Scorecard</b> ({activeLensMeta.label}) — click any column to sort, or click any cell to open its tests.
            </span>
            {scorecard.columns.length > 6 ? (
              <span className="fleetlb-matrix-scrollcue">Scroll → for all {scorecard.columns.length} categories</span>
            ) : null}
          </div>
          <div className="fleetlb-matrix-wrap is-bounded">
            <table className="fleetlb-matrix fleetlb-scorecard-table" data-nosort>
              <thead>
                <tr className="fleetlb-superhead">
                  <th colSpan={3} className="fleetlb-sg-lead">
                    Cohort Standings
                  </th>
                  {overviewSuperSpans.map((sg) => (
                    <th key={sg.group} colSpan={sg.cols.length} className={`fleetlb-sg fleetlb-sg-${sg.group}`}>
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
                  <th className="sticky-col-2">
                    <button
                      type="button"
                      className={`fleetlb-th-btn${sortCol === 'avg_idx' ? ' sorted' : ''}`}
                      onClick={() => toggleSort('avg_idx')}
                      title="Mean within-cohort percentile (0–100, NOT raw accuracy %) across qualified categories"
                    >
                      <span>Overall</span>
                      <span className="fleetlb-th-sub">0–100 pct</span>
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
                      <span className="fleetlb-th-sub">of {lensBenches.length}</span>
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
                    const spec = characteristicsOf(m);
                    const mCatCells = scorecard.cells.get(m.model_key);
                    const summary = scorecard.summaryByModel.get(m.model_key);
                    const wins = winsByModel.get(m.model_key) || 0;
                    return (
                      <tr
                        key={m.model_key}
                        className={[
                          m.kind === 'ship' ? 'is-ship' : '',
                          picked.includes(m.model_key) ? 'is-picked' : '',
                        ]
                          .filter(Boolean)
                          .join(' ') || undefined}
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
                            <div className="fleetlb-model-sub" title={spec.note}>
                              {m.org} · {compactArchCaption(spec)}
                            </div>
                          </div>
                        </td>
                        <td className={`num sticky-col-2${summary?.avgIndex == null ? ' empty' : ''}`}>
                          {summary?.avgIndex != null ? (
                            <>
                              <b>{Math.round(summary.avgIndex)}</b>
                              <span className="fleetlb-n">
                                {summary.categoriesCovered}/{scorecard.columns.length}
                              </span>
                            </>
                          ) : (
                            '–'
                          )}
                        </td>
                        <td className={`num${wins > 0 ? ' lead' : ' empty'}`}>{wins > 0 ? wins : '–'}</td>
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
                            `${m.name} · ${col.meta.label} (${cell.rank != null ? `#${cell.rank}/${cell.rankedTotal}` : 'partial'} · idx ${Math.round(cell.index)}/100)`,
                            ...cell.readings.map((r) => `• ${shortBenchTitle(r.bench)}: ${fmtBenchScore(r.entry.value, r.bench)}`),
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

      {/* VIEW 1C: INDIVIDUAL BENCHMARKS MATRIX (Category / Pillar / All Tests Drilldown) */}
      {shownView === 'matrix' && !inspectedModel && suite !== 'pillars' && suite !== 'overview' ? (
        <>
          <div className="fleetlb-matrix-hint">
            <span>
              <b>{suiteTitleLabel}</b> ({visibleBenches.length} evals) · Click a column header to sort or a model name for its full card
            </span>
            {visibleBenches.length > 7 ? (
              <span className="fleetlb-matrix-scrollcue">Scroll → for all {visibleBenches.length} evals</span>
            ) : null}
          </div>
          <div className="fleetlb-matrix-wrap is-bounded">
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
                  <th className="sticky-col-2">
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
                            {OUR_VERSION.has(b.key)
                              ? 'our version'
                              : b.is_industry_standard
                                ? b.publisher.split('/')[0].trim()
                                : 'Nothing Up'}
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
                    const spec = characteristicsOf(m);
                    const mScores = bestByModelBench.get(m.model_key);
                    const wins = winsByModel.get(m.model_key) || 0;
                    const readInView = visibleBenches.reduce((acc, bn) => acc + (mScores?.has(bn.key) ? 1 : 0), 0);
                    const nedActiveVariant = isFlagship(m) && mScores ? [...mScores.values()][0] : null;
                    return (
                      <tr
                        key={m.model_key}
                        className={[
                          m.kind === 'ship' ? 'is-ship' : '',
                          picked.includes(m.model_key) ? 'is-picked' : '',
                        ]
                          .filter(Boolean)
                          .join(' ') || undefined}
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
                            <div className="fleetlb-model-sub" title={spec.note}>
                              {isFlagship(m) && nedActiveVariant
                                ? `${variantTag(nedActiveVariant)} · ${compactArchCaption(spec)}`
                                : `${m.org} · ${compactArchCaption(spec)}`}
                            </div>
                          </div>
                        </td>
                        <td className={`num sticky-col-2${wins > 0 ? ' lead' : ' empty'}`}>{wins > 0 ? wins : '–'}</td>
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

      {/* VIEW 3: BY EVAL (Clean eval selector + SingleBenchmarkBoard without 5-row pill clutter) */}
      {shownView === 'benchmarks' && !inspectedModel ? (
        <div className="fleetlb-byeval">
          <div className="fleetlb-byeval-picker">
            <label className="fleetlb-select-wrap is-wide">
              <span className="sr-only">Choose benchmark</span>
              <select
                className="fleetlb-select"
                aria-label="Choose a benchmark to inspect"
                value={activeBench?.key ?? ''}
                onChange={(e) => setSelectedBench(e.target.value)}
              >
                {flatCategorySpans.map((sp) => (
                  <optgroup key={sp.key} label={`${sp.shortLabel} (${sp.benches.length})`}>
                    {sp.benches.map((b) => (
                      <option key={b.key} value={b.key}>
                        {b.name} — {b.publisher}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <input
              type="search"
              className="fleetlb-input"
              placeholder="Filter eval cards…"
              aria-label="Filter evaluation cards"
              value={benchQuery}
              onChange={(e) => setBenchQuery(e.target.value)}
            />
          </div>

          {activeBench ? (() => {
            const benchEntries = data.scores.filter(
              (e) => e.benchmark_key === activeBench.key && matchesSize(e.params_m, size),
            );
            const benchModels = new Set(benchEntries.map((e) => e.model_key)).size;
            const benchVariants = benchEntries.length;
            const stg = stageTagOfBenchmark(activeBench);
            return (
              <div className="bay fleetlb-detail" id="fleetlb-bench-detail">
                <div className="fleetlb-detail-head">
                  <div>
                    <div className="smallcaps">
                      {activeBench.is_industry_standard ? 'Industry Standard' : 'Nothing Up Suite'} · {activeBench.publisher} ·{' '}
                      {categoryLabelOfBenchmark(activeBench)} ·{' '}
                      {stg === 'pretrain' ? 'Pretraining (Judge Base)' : 'Post-Training'}
                    </div>
                    <h3 className="fleetlb-detail-title">{activeBench.name}</h3>
                    <p className="s" style={{ margin: '4px 0 0', maxWidth: '80ch' }}>
                      {activeBench.description} Metric: <code>{activeBench.primary_metric}</code> ({activeBench.better} is better).
                    </p>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <a className="fleetlb-eval-pill" href={evalHrefForBenchmark(activeBench.key)}>
                      Eval guide &amp; code →
                    </a>
                    <span className={`fleetlb-badge${activeBench.is_industry_standard ? ' std' : ' ship'}`}>
                      {benchModels} {benchModels === 1 ? 'model' : 'models'}
                      {benchVariants > benchModels ? ` · ${benchVariants} variants` : ''}
                    </span>
                  </div>
                </div>
                <SingleBenchmarkBoard benchmark={activeBench} entries={data.scores} sizeFilter={size} />
              </div>
            );
          })() : null}

          <div className="fleetlb-cards" role="list">
            {filteredBenchList.map((b) => {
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
                    <span className={`fleetlb-stage-tag is-${stageTagOfBenchmark(b)}`}>
                      {stageTagOfBenchmark(b) === 'pretrain' ? 'Base' : 'Post'}
                    </span>
                  </div>
                  <div className="fleetlb-bcard-foot">
                    <span className={hasLeader ? 'good' : 's'}>{leadLabel}</span>
                    <span className="s">{lead?.scoredCount ?? b.scored_models} models</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* VIEW 4: SIDE-BY-SIDE COMPARE */}
      {shownView === 'compare' && !inspectedModel && pickedModels.length >= 2 ? (
        <LeaderboardCompare
          models={pickedModels}
          benches={visibleBenches}
          best={bestByModelBench}
          lensLabel={activeLensMeta.label}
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
        comparing={shownView === 'compare' && !inspectedModel}
      />
    </section>
  );
}

export const FleetLeaderboard = withErrorBoundary(FleetLeaderboardInner, 'FleetLeaderboard');
export default FleetLeaderboard;
