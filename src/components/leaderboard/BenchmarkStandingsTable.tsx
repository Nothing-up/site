// Reusable, accessible, sortable & filterable benchmark standings table.
// Powers every /leaderboard/evals/[slug] page, FleetLeaderboard's "By Benchmark" view,
// LeaderboardCategory cards, and CategoryCards with a consistent brass-and-vellum carved table.

import { useMemo, useState } from 'react';
import {
  flagshipVariantPriority,
  fmtBenchScore,
  fmtParamsM,
  isFlagship,
  type FleetBenchmark,
  type FleetLeaderboardEntry,
} from '@/lib/fleetBoard';
import { bandOfParamsM, type SizeBand } from '@/scripts/views/bands';
import { modelHrefFor, rememberLeaderboardOrigin } from '@/lib/modelSlug';
import { emptyCls } from '@/lib/ui';
import '@/styles/bench-table.css';

export type BenchSizeFilter = 'all' | 'sub-400m' | 'sub-1b' | '400m-1b' | SizeBand;

type SortKey = 'rank' | 'model' | 'variant' | 'maker' | 'params' | 'score' | 'delta' | 'se' | 'n';
type ViewScope = 'best' | 'all';

export interface BenchmarkStandingsTableProps {
  benchmark: FleetBenchmark;
  entries: FleetLeaderboardEntry[];
  sizeFilter?: BenchSizeFilter;
  onSizeFilterChange?: (next: BenchSizeFilter) => void;
  showSizeControls?: boolean;
  /** Initial row cap when unfiltered (0 or undefined shows all rows). */
  defaultLimit?: number;
  /** Plain-English baseline/chance hint displayed in the summary bar (e.g. "Random guessing: 25%"). */
  baselineHint?: string;
}

const SIZE_PILLS: readonly { key: BenchSizeFilter; label: string }[] = [
  { key: 'sub-1b', label: 'Sub-1B (≤ 1B)' },
  { key: 'sub-400m', label: 'Sub-400M (≤ 400M)' },
  { key: '400m-1b', label: '400M – 1B' },
  { key: 'all', label: 'All Sizes' },
];

function matchesBenchSize(paramsM: number | null | undefined, size: BenchSizeFilter): boolean {
  if (size === 'all') return true;
  if (paramsM == null || !Number.isFinite(paramsM)) return false;
  if (size === 'sub-400m') return paramsM <= 400;
  if (size === 'sub-1b') return paramsM <= 1000;
  if (size === '400m-1b') return paramsM > 400 && paramsM <= 1000;
  return bandOfParamsM(paramsM) === size;
}

function rawVariantTag(e: Pick<FleetLeaderboardEntry, 'base' | 'tuning'>): string {
  const parts = [e.base, e.tuning].filter(Boolean);
  return parts.join(' · ') || 'base';
}

function tuningCategory(e: Pick<FleetLeaderboardEntry, 'base' | 'tuning' | 'variant_key'>): string {
  const hay = `${e.base} ${e.tuning} ${e.variant_key}`.toLowerCase();
  if (/tool[-_\s]?call/.test(hay)) return 'Tool-calling';
  if (/rlvr|op70|soup|simpo|dpo/.test(hay)) return 'Post-trained (RL)';
  if (/reason|think/.test(hay)) return 'Reasoning';
  if (/instruct|chat|it\b|sft/.test(hay)) return 'Instruct / Chat';
  if (/base|pretrain/.test(hay)) return 'Base';
  return 'Other';
}

function isPctBenchmark(b: Pick<FleetBenchmark, 'key' | 'primary_metric' | 'better'>, sampleVal: number): boolean {
  const formatted = fmtBenchScore(sampleVal, b);
  return formatted.endsWith('%');
}

function fmtSe(se: number | null | undefined, b: Pick<FleetBenchmark, 'key' | 'primary_metric' | 'better'>, sampleVal: number): string {
  if (se == null || !Number.isFinite(se)) return '–';
  if (isPctBenchmark(b, sampleVal)) {
    const pctSe = se * 100;
    return `±${pctSe >= 10 ? pctSe.toFixed(0) : pctSe.toFixed(1)}%`;
  }
  return `±${se.toFixed(3)}`;
}

function fmtDeltaToLeader(
  val: number,
  leaderVal: number,
  b: Pick<FleetBenchmark, 'key' | 'primary_metric' | 'better'>,
): string {
  const diff = val - leaderVal;
  if (Math.abs(diff) <= 1e-9) return 'Lead';
  if (isPctBenchmark(b, leaderVal)) {
    const pts = diff * 100;
    const sign = pts > 0 ? '+' : '−';
    return `${sign}${Math.abs(pts).toFixed(1)} pts`;
  }
  if (b.key === 'aa-omniscience' || b.primary_metric === 'gain' || b.primary_metric === 'question') {
    const pts = diff * 100;
    const sign = pts > 0 ? '+' : '−';
    return `${sign}${Math.abs(pts).toFixed(1)}`;
  }
  const sign = diff > 0 ? '+' : '−';
  return `${sign}${Math.abs(diff).toFixed(3)}`;
}

function scoreBarPercent(
  val: number,
  b: Pick<FleetBenchmark, 'key' | 'primary_metric' | 'better'>,
  minVal: number,
  maxVal: number,
): number {
  if (!Number.isFinite(val)) return 0;
  if (isPctBenchmark(b, val) && b.better !== 'lower' && val >= 0 && val <= 1.0001) {
    return Math.max(2, Math.min(100, val * 100));
  }
  const span = maxVal - minVal;
  if (span <= 1e-9) return 50;
  const norm = b.better === 'lower' ? (maxVal - val) / span : (val - minVal) / span;
  return Math.max(4, Math.min(100, norm * 100));
}

function isBetterEntry(
  candidate: FleetLeaderboardEntry,
  current: FleetLeaderboardEntry,
  better: string,
): boolean {
  if (isFlagship(candidate) && isFlagship(current)) {
    const cp = flagshipVariantPriority(candidate);
    const curp = flagshipVariantPriority(current);
    if (cp !== curp) return cp > curp;
  }
  const lower = better === 'lower';
  if (Math.abs(candidate.value - current.value) > 1e-9) {
    return lower ? candidate.value < current.value : candidate.value > current.value;
  }
  return (candidate.n ?? 0) > (current.n ?? 0);
}

function csvCell(v: string | number | null | undefined): string {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function BenchmarkStandingsTable({
  benchmark,
  entries,
  sizeFilter = 'all',
  onSizeFilterChange,
  showSizeControls = false,
  defaultLimit = 0,
  baselineHint,
}: BenchmarkStandingsTableProps) {
  const [localSize, setLocalSize] = useState<BenchSizeFilter>(sizeFilter);
  const activeSize = onSizeFilterChange ? sizeFilter : showSizeControls ? localSize : sizeFilter;

  const [scope, setScope] = useState<ViewScope>('best');
  const [query, setQuery] = useState('');
  const [maker, setMaker] = useState<string>('all');
  const [tuningFilter, setTuningFilter] = useState<string>('all');
  const [fullRunOnly, setFullRunOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('rank');
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [expanded, setExpanded] = useState<boolean>(false);

  const setSizeValue = (next: BenchSizeFilter) => {
    if (onSizeFilterChange) onSizeFilterChange(next);
    else setLocalSize(next);
  };

  // All entries for this benchmark within the active size cohort
  const cohortEntries = useMemo(
    () => entries.filter((e) => e.benchmark_key === benchmark.key && matchesBenchSize(e.params_m, activeSize)),
    [entries, benchmark.key, activeSize],
  );

  // Count how many variants each model has in this cohort
  const variantCountByModel = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of cohortEntries) {
      counts.set(e.model_key, (counts.get(e.model_key) ?? 0) + 1);
    }
    return counts;
  }, [cohortEntries]);

  const uniqueModelCount = variantCountByModel.size;
  const hasMultiVariants = cohortEntries.length > uniqueModelCount;
  const effectiveScope: ViewScope = hasMultiVariants ? scope : 'all';

  // Detect mixed sample sizes (e.g. n=100 pilot vs n=3,652 full run)
  const fullRunCutoff = useMemo(() => {
    const ns = cohortEntries.map((e) => e.n).filter((n): n is number => n != null && Number.isFinite(n) && n > 0);
    if (ns.length < 2) return null;
    const minN = Math.min(...ns);
    const maxN = Math.max(...ns);
    if (maxN >= 50 && maxN >= minN * 3) {
      return Math.floor(maxN * 0.5);
    }
    return null;
  }, [cohortEntries]);

  const smallSampleCount = useMemo(() => {
    if (fullRunCutoff == null) return 0;
    return cohortEntries.filter((e) => e.n != null && e.n < fullRunCutoff).length;
  }, [cohortEntries, fullRunCutoff]);

  // Apply full-run filter (before deduplication so flagship/models pick their best full run when toggled)
  const sampleFilteredEntries = useMemo(() => {
    if (!fullRunOnly || fullRunCutoff == null) return cohortEntries;
    return cohortEntries.filter((e) => e.n != null && e.n >= fullRunCutoff);
  }, [cohortEntries, fullRunOnly, fullRunCutoff]);

  // Deduplicate to best variant per model when scope === 'best'
  const scopedEntries = useMemo(() => {
    if (effectiveScope === 'all') return sampleFilteredEntries;
    const best = new Map<string, FleetLeaderboardEntry>();
    for (const e of sampleFilteredEntries) {
      const cur = best.get(e.model_key);
      if (!cur || isBetterEntry(e, cur, benchmark.better)) {
        best.set(e.model_key, e);
      }
    }
    return [...best.values()];
  }, [sampleFilteredEntries, effectiveScope, benchmark.better]);

  // Canonical ranking & cohort summary stats (before search/maker/type filter so ranks stay honest!)
  const cohortStats = useMemo(() => {
    const ordered = [...scopedEntries].sort((a, b) => {
      const diff = benchmark.better === 'lower' ? a.value - b.value : b.value - a.value;
      if (Math.abs(diff) > 1e-9) return diff;
      const pa = a.params_m ?? Infinity;
      const pb = b.params_m ?? Infinity;
      if (pa !== pb) return pa - pb;
      return (b.n ?? 0) - (a.n ?? 0);
    });

    const rankMap = new Map<string, number>();
    let rank = 1;
    for (let i = 0; i < ordered.length; i += 1) {
      if (i > 0 && Math.abs(ordered[i].value - ordered[i - 1].value) > 1e-9) {
        rank = i + 1;
      }
      rankMap.set(ordered[i].variant_key, rank);
    }

    const allTied =
      ordered.length >= 2 && ordered.every((r) => Math.abs(r.value - ordered[0].value) <= 1e-9);
    const vals = ordered.map((r) => r.value).filter((v) => Number.isFinite(v));
    const minVal = vals.length ? Math.min(...vals) : 0;
    const maxVal = vals.length ? Math.max(...vals) : 1;
    const sortedVals = [...vals].sort((a, b) => a - b);
    const mid = Math.floor(sortedVals.length / 2);
    const medianVal =
      sortedVals.length === 0
        ? null
        : sortedVals.length % 2 === 1
          ? sortedVals[mid]
          : (sortedVals[mid - 1] + sortedVals[mid]) / 2;

    return {
      ordered,
      rankMap,
      allTied,
      leader: ordered[0] ?? null,
      minVal,
      maxVal,
      medianVal,
    };
  }, [scopedEntries, benchmark.better]);

  // Dynamic maker & version-type filter options
  const makerOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of cohortStats.ordered) {
      const org = (r.org || 'Other').trim();
      counts.set(org, (counts.get(org) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [cohortStats.ordered]);

  const tuningOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of cohortStats.ordered) {
      const cat = tuningCategory(r);
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [cohortStats.ordered]);

  const safeMaker = maker === 'all' || makerOptions.some(([m]) => m === maker) ? maker : 'all';
  const safeTuning = tuningFilter === 'all' || tuningOptions.some(([t]) => t === tuningFilter) ? tuningFilter : 'all';

  // Apply search, maker, and version-type filters
  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cohortStats.ordered.filter((r) => {
      if (safeMaker !== 'all' && (r.org || 'Other').trim() !== safeMaker) return false;
      if (safeTuning !== 'all' && tuningCategory(r) !== safeTuning) return false;
      if (!q) return true;
      const hay = `${r.model_name} ${r.org || ''} ${rawVariantTag(r)} ${tuningCategory(r)} ${r.hf_repo || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [cohortStats.ordered, safeMaker, safeTuning, query]);

  // Sort filtered rows
  const sortedRows = useMemo(() => {
    const arr = [...filteredRows];
    const dir = sortAsc ? 1 : -1;
    const leaderVal = cohortStats.leader?.value ?? 0;

    arr.sort((a, b) => {
      const ra = cohortStats.rankMap.get(a.variant_key) ?? 9999;
      const rb = cohortStats.rankMap.get(b.variant_key) ?? 9999;
      switch (sortKey) {
        case 'rank':
          return (ra - rb) * dir || a.model_name.localeCompare(b.model_name);
        case 'model':
          return a.model_name.localeCompare(b.model_name) * dir || ra - rb;
        case 'variant':
          return rawVariantTag(a).localeCompare(rawVariantTag(b)) * dir || ra - rb;
        case 'maker':
          return (a.org || '—').localeCompare(b.org || '—') * dir || ra - rb;
        case 'params': {
          const pa = a.params_m;
          const pb = b.params_m;
          if (pa == null && pb == null) return ra - rb;
          if (pa == null) return 1;
          if (pb == null) return -1;
          return (pa - pb) * dir || ra - rb;
        }
        case 'score':
          return (a.value - b.value) * dir || ra - rb;
        case 'delta': {
          const da = benchmark.better === 'lower' ? a.value - leaderVal : leaderVal - a.value;
          const db = benchmark.better === 'lower' ? b.value - leaderVal : leaderVal - b.value;
          return (da - db) * dir || ra - rb;
        }
        case 'se': {
          const sa = a.se;
          const sb = b.se;
          if (sa == null && sb == null) return ra - rb;
          if (sa == null) return 1;
          if (sb == null) return -1;
          return (sa - sb) * dir || ra - rb;
        }
        case 'n': {
          const na = a.n;
          const nb = b.n;
          if (na == null && nb == null) return ra - rb;
          if (na == null) return 1;
          if (nb == null) return -1;
          return (na - nb) * dir || ra - rb;
        }
      }
    });
    return arr;
  }, [filteredRows, sortKey, sortAsc, cohortStats, benchmark.better]);

  const hasActiveFilter =
    query.trim().length > 0 ||
    safeMaker !== 'all' ||
    safeTuning !== 'all' ||
    fullRunOnly;

  const isNonDefaultSort = sortKey !== 'rank' || !sortAsc;

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
      return;
    }
    setSortKey(key);
    if (key === 'score') {
      setSortAsc(benchmark.better === 'lower');
    } else if (key === 'n') {
      setSortAsc(false);
    } else {
      setSortAsc(true);
    }
  };

  const resetAll = () => {
    setQuery('');
    setMaker('all');
    setTuningFilter('all');
    setFullRunOnly(false);
    setSortKey('rank');
    setSortAsc(true);
  };

  const exportCsv = () => {
    if (typeof window === 'undefined' || !sortedRows.length) return;
    const header = ['rank', 'model', 'version', 'type', 'maker', 'params_m', 'score', 'raw_value', 'margin_se', 'questions_tested'];
    const lines = [
      header.join(','),
      ...sortedRows.map((r) =>
        [
          cohortStats.allTied ? '' : cohortStats.rankMap.get(r.variant_key) ?? '',
          r.model_name,
          rawVariantTag(r),
          tuningCategory(r),
          r.org || '',
          r.params_m ?? '',
          fmtBenchScore(r.value, benchmark),
          r.value,
          r.se ?? '',
          r.n ?? '',
        ]
          .map(csvCell)
          .join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${benchmark.key}-standings.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!cohortEntries.length) {
    return (
      <div className="btable-empty-wrap">
        {showSizeControls ? (
          <div className="btable-toolbar">
            <div className="btable-seg" role="group" aria-label="Filter by model size">
              {SIZE_PILLS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  className="btable-seg-btn"
                  aria-pressed={activeSize === p.key}
                  onClick={() => setSizeValue(p.key)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className={emptyCls()}>No readings recorded yet for {benchmark.name} in this size band.</div>
      </div>
    );
  }

  // Collapse long tables only when defaultLimit is set and user hasn't searched/filtered/expanded
  const rowCap = defaultLimit > 0 && !expanded && !hasActiveFilter ? defaultLimit : sortedRows.length;
  const visibleRows = sortedRows.slice(0, rowCap);
  const hiddenCount = sortedRows.length - visibleRows.length;
  const leaderVal = cohortStats.leader?.value ?? 0;

  const ariaSort = (key: SortKey): 'ascending' | 'descending' | 'none' =>
    sortKey === key ? (sortAsc ? 'ascending' : 'descending') : 'none';

  const sortArrow = (key: SortKey) => {
    if (sortKey !== key) return <span className="btable-arrow idle" aria-hidden="true">↕</span>;
    return <span className="btable-arrow active" aria-hidden="true">{sortAsc ? '↑' : '↓'}</span>;
  };

  return (
    <div className="btable" data-benchmark={benchmark.key}>
      {/* Interactive Filter & View Toolbar */}
      <div className="btable-toolbar" role="region" aria-label={`Filter and sort ${benchmark.name} standings`}>
        <div className="btable-toolbar-left">
          <div className="btable-search-wrap">
            <input
              type="search"
              className="btable-input"
              placeholder="Search models, makers, versions…"
              aria-label={`Search ${benchmark.name} models`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query ? (
              <button
                type="button"
                className="btable-input-clear"
                aria-label="Clear search"
                onClick={() => setQuery('')}
              >
                ×
              </button>
            ) : null}
          </div>

          {makerOptions.length > 1 ? (
            <label className="btable-select-wrap">
              <span className="sr-only">Filter by maker</span>
              <select
                className="btable-select"
                aria-label={`Filter ${benchmark.name} by maker`}
                value={safeMaker}
                onChange={(e) => setMaker(e.target.value)}
              >
                <option value="all">All makers ({makerOptions.length})</option>
                {makerOptions.map(([org, count]) => (
                  <option key={org} value={org}>
                    {org} ({count})
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {tuningOptions.length > 1 ? (
            <label className="btable-select-wrap">
              <span className="sr-only">Filter by version type</span>
              <select
                className="btable-select"
                aria-label={`Filter ${benchmark.name} by version type`}
                value={safeTuning}
                onChange={(e) => setTuningFilter(e.target.value)}
              >
                <option value="all">All types</option>
                {tuningOptions.map(([cat, count]) => (
                  <option key={cat} value={cat}>
                    {cat} ({count})
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {fullRunCutoff != null && smallSampleCount > 0 ? (
            <label
              className="btable-check"
              title={`Hide ${smallSampleCount} smaller pilot sample runs tested on fewer than ${fullRunCutoff.toLocaleString()} questions`}
            >
              <input
                type="checkbox"
                checked={fullRunOnly}
                onChange={(e) => setFullRunOnly(e.target.checked)}
              />
              <span>Full test only (≥ {fullRunCutoff.toLocaleString()} Qs)</span>
            </label>
          ) : null}
        </div>

        <div className="btable-toolbar-right">
          {showSizeControls ? (
            <div className="btable-seg" role="group" aria-label="Filter by model size">
              {SIZE_PILLS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  className="btable-seg-btn"
                  aria-pressed={activeSize === p.key}
                  onClick={() => setSizeValue(p.key)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          ) : null}

          {hasMultiVariants ? (
            <div className="btable-seg" role="group" aria-label="Model grouping">
              <button
                type="button"
                className="btable-seg-btn"
                aria-pressed={effectiveScope === 'best'}
                onClick={() => setScope('best')}
                title="Show one headline row per model family so rankings are easy to read"
              >
                Best per model ({uniqueModelCount})
              </button>
              <button
                type="button"
                className="btable-seg-btn"
                aria-pressed={effectiveScope === 'all'}
                onClick={() => setScope('all')}
                title="Show every tested checkpoint and tuning variant separately"
              >
                All versions ({cohortEntries.length})
              </button>
            </div>
          ) : null}

          {hasActiveFilter || isNonDefaultSort ? (
            <button type="button" className="btable-btn" onClick={resetAll}>
              Reset
            </button>
          ) : null}

          <button
            type="button"
            className="btable-btn"
            onClick={exportCsv}
            disabled={!sortedRows.length}
            title="Download the current table view as a CSV spreadsheet"
          >
            CSV ↓
          </button>
        </div>
      </div>

      {/* Plain-English Summary Strip */}
      <div className="btable-summary">
        <span>
          Showing <b>{visibleRows.length}</b>
          {visibleRows.length !== sortedRows.length ? ` of ${sortedRows.length}` : ''}{' '}
          {effectiveScope === 'best' ? (sortedRows.length === 1 ? 'model' : 'models') : (sortedRows.length === 1 ? 'version' : 'versions')}
          {hasActiveFilter ? ` (filtered from ${cohortStats.ordered.length})` : ''}
        </span>
        {cohortStats.leader ? (
          <span>
            Top score:{' '}
            <b className="btable-summary-good">
              {cohortStats.leader.model_name} ({fmtBenchScore(cohortStats.leader.value, benchmark)})
            </b>
          </span>
        ) : null}
        {cohortStats.medianVal != null && cohortStats.ordered.length >= 3 ? (
          <span>
            Typical (median): <b>{fmtBenchScore(cohortStats.medianVal, benchmark)}</b>
          </span>
        ) : null}
        {baselineHint ? <span className="btable-summary-hint">{baselineHint}</span> : null}
      </div>

      {/* Proper Carved Data Table */}
      {sortedRows.length === 0 ? (
        <div className="btable-no-match">
          <span>No models match your current filter.</span>
          <button type="button" className="btable-btn" onClick={resetAll}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="btable-scroll" role="region" aria-label={`${benchmark.name} standings table`} tabIndex={0}>
          <table className="btable-table" data-nosort>
            <thead>
              <tr>
                <th scope="col" className="col-rank" aria-sort={ariaSort('rank')}>
                  <button
                    type="button"
                    className={`btable-th-btn${sortKey === 'rank' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('rank')}
                    title="Rank within the current size group"
                  >
                    <span>#</span>
                    {sortArrow('rank')}
                  </button>
                </th>
                <th scope="col" className="col-model" aria-sort={ariaSort('model')}>
                  <button
                    type="button"
                    className={`btable-th-btn${sortKey === 'model' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('model')}
                    title="Sort alphabetically by model name"
                  >
                    <span>Model</span>
                    {sortArrow('model')}
                  </button>
                </th>
                <th scope="col" className="col-variant" aria-sort={ariaSort('variant')}>
                  <button
                    type="button"
                    className={`btable-th-btn${sortKey === 'variant' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('variant')}
                    title="Which checkpoint or tuning style was tested (e.g. Base, Instruct, Tool-calling)"
                  >
                    <span>Version</span>
                    {sortArrow('variant')}
                  </button>
                </th>
                <th scope="col" className="col-maker" aria-sort={ariaSort('maker')}>
                  <button
                    type="button"
                    className={`btable-th-btn${sortKey === 'maker' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('maker')}
                    title="Team or lab that built the model"
                  >
                    <span>Maker</span>
                    {sortArrow('maker')}
                  </button>
                </th>
                <th scope="col" className="col-num" aria-sort={ariaSort('params')}>
                  <button
                    type="button"
                    className={`btable-th-btn right${sortKey === 'params' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('params')}
                    title="Parameter count — roughly the size of the model; smaller models run faster on laptops and phones"
                  >
                    <span>Size</span>
                    {sortArrow('params')}
                  </button>
                </th>
                <th scope="col" className="col-score" aria-sort={ariaSort('score')}>
                  <button
                    type="button"
                    className={`btable-th-btn right${sortKey === 'score' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('score')}
                    title={`Primary score (${benchmark.primary_metric}) — ${benchmark.better === 'lower' ? 'lower' : 'higher'} is better`}
                  >
                    <span>
                      Score{' '}
                      <span className="btable-th-dir">{benchmark.better === 'lower' ? '↓' : '↑'}</span>
                    </span>
                    {sortArrow('score')}
                  </button>
                </th>
                <th scope="col" className="col-num col-delta" aria-sort={ariaSort('delta')}>
                  <button
                    type="button"
                    className={`btable-th-btn right${sortKey === 'delta' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('delta')}
                    title="Difference compared to the #1 model in this view"
                  >
                    <span>vs #1</span>
                    {sortArrow('delta')}
                  </button>
                </th>
                <th scope="col" className="col-num col-se" aria-sort={ariaSort('se')}>
                  <button
                    type="button"
                    className={`btable-th-btn right${sortKey === 'se' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('se')}
                    title="Statistical uncertainty (± standard error) — smaller means a more reliable estimate"
                  >
                    <span>Margin</span>
                    {sortArrow('se')}
                  </button>
                </th>
                <th scope="col" className="col-num col-n" aria-sort={ariaSort('n')}>
                  <button
                    type="button"
                    className={`btable-th-btn right${sortKey === 'n' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('n')}
                    title="Number of questions or items evaluated for this score"
                  >
                    <span>Tested</span>
                    {sortArrow('n')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((r) => {
                const rank = cohortStats.rankMap.get(r.variant_key) ?? 0;
                const isLeader = !cohortStats.allTied && Math.abs(r.value - leaderVal) <= 1e-9;
                const isShip = r.kind === 'ship';
                const extraVersions = effectiveScope === 'best' ? (variantCountByModel.get(r.model_key) ?? 1) - 1 : 0;
                const isPilotSample = fullRunCutoff != null && r.n != null && r.n < fullRunCutoff;
                const barPct = scoreBarPercent(r.value, benchmark, cohortStats.minVal, cohortStats.maxVal);
                const deltaLabel = cohortStats.allTied ? 'Tied' : fmtDeltaToLeader(r.value, leaderVal, benchmark);

                return (
                  <tr
                    key={r.variant_key}
                    className={[
                      isShip ? 'is-ship' : 'is-outside',
                      isLeader ? 'is-leader' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <td className="col-rank">
                      <span
                        className={`btable-rank${
                          cohortStats.allTied
                            ? ''
                            : rank === 1
                              ? ' r1'
                              : rank <= 3
                                ? ' rtop'
                                : ''
                        }`}
                      >
                        {cohortStats.allTied ? '–' : `#${rank}`}
                      </span>
                    </td>
                    <td className="col-model">
                      <div className="btable-model-cell">
                        <a
                          className="btable-model-name btable-model-link"
                          href={modelHrefFor(r.model_key)}
                          onClick={rememberLeaderboardOrigin}
                        >
                          {r.model_name}
                        </a>
                        {isShip ? <span className="btable-tag ship">Flagship</span> : null}
                        {extraVersions > 0 ? (
                          <button
                            type="button"
                            className="btable-more-versions"
                            title={`Show all ${extraVersions + 1} tested versions of ${r.model_name}`}
                            onClick={() => {
                              setScope('all');
                              setQuery(r.model_name);
                            }}
                          >
                            +{extraVersions} {extraVersions === 1 ? 'version' : 'versions'}
                          </button>
                        ) : null}
                      </div>
                    </td>
                    <td className="col-variant">
                      <span className="btable-variant-pill" title={`Type: ${tuningCategory(r)}`}>
                        {rawVariantTag(r)}
                      </span>
                    </td>
                    <td className="col-maker">{r.org || '—'}</td>
                    <td className="col-num">{fmtParamsM(r.params_m)}</td>
                    <td className="col-score">
                      <div className="btable-score-cell">
                        <span className={`btable-score-val${isLeader ? ' is-lead' : ''}`}>
                          {fmtBenchScore(r.value, benchmark)}
                        </span>
                        <span className="btable-bar-track" aria-hidden="true">
                          <span
                            className={`btable-bar-fill${isShip ? ' is-ship' : isLeader ? ' is-lead' : ''}`}
                            style={{ width: `${barPct.toFixed(1)}%` }}
                          />
                        </span>
                      </div>
                    </td>
                    <td className="col-num col-delta">
                      <span className={deltaLabel === 'Lead' ? 'btable-delta lead' : 'btable-delta'}>
                        {deltaLabel}
                      </span>
                    </td>
                    <td className="col-num col-se">
                      <span className="btable-muted">{fmtSe(r.se, benchmark, r.value)}</span>
                    </td>
                    <td className="col-num col-n">
                      <span className="btable-n-wrap">
                        <span className="btable-muted">{r.n != null ? r.n.toLocaleString() : '–'}</span>
                        {isPilotSample ? (
                          <span
                            className="btable-sample-badge"
                            title="Smaller sample than the full benchmark run — expect a wider margin of error"
                          >
                            sample
                          </span>
                        ) : null}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Expand / Collapse Footer for Multi-Metric Pages */}
      {defaultLimit > 0 && sortedRows.length > defaultLimit && !hasActiveFilter ? (
        <div className="btable-footer">
          {hiddenCount > 0 ? (
            <button type="button" className="btable-btn primary" onClick={() => setExpanded(true)}>
              Show all {sortedRows.length} {effectiveScope === 'best' ? 'models' : 'versions'} (+{hiddenCount} more)
            </button>
          ) : (
            <button type="button" className="btable-btn" onClick={() => setExpanded(false)}>
              Show top {defaultLimit} only
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
