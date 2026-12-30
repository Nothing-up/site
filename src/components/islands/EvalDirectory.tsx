// Interactive Eval Directory (/leaderboard/evals): browse all 21 suites as cards OR switch to a
// proper sortable, searchable table of all 98 benchmarks with live leaders and plain-English descriptions.

import { useMemo, useState } from 'react';
import {
  EVAL_SUITES,
  evalSourceUrl,
  type EvalMetricDoc,
  type EvalSuiteSpec,
} from '@/lib/evalCatalog';
import { CATEGORY_SUPER_GROUPS, categoryMetaOf } from '@/lib/leaderboardCategories';
import {
  fmtBenchScore,
  leaderboardView,
  type FleetBenchmark,
  type FleetLeaderboardResponse,
} from '@/lib/fleetBoard';
import { inline } from '@/lib/inline';
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import '@/styles/bench-table.css';
import '@/styles/fleet-leaderboard.css';
import '@/styles/eval-pages.css';

type DirectoryView = 'cards' | 'table';
type GroupFilter = 'all' | 'queensberry' | 'capabilities' | 'mind_science';
type BadgeFilter = 'all' | EvalSuiteSpec['badge'];
type TableSortKey = 'name' | 'suite' | 'group' | 'scored' | 'leader';

interface FlatMetricRow {
  metric: EvalMetricDoc;
  suite: EvalSuiteSpec;
  categoryLabel: string;
  liveBench?: FleetBenchmark;
}

const GROUP_DESCRIPTIONS: Record<string, string> = {
  queensberry:
    'The official 5-round Queensberry Rules tool-calling title card plus Nothing Up’s Top-100 MCP stress test and 100M graduation gate.',
  capabilities:
    'Everyday coding, school & competition math, world knowledge, common sense, safety & honesty, instruction following, long-context memory, and English fluency.',
  mind_science:
    'How AIs behave inside and in conversation: two-AI debates, staying in character under pressure, conversational momentum, rule-switching lag, concept steering, creativity, and 31 specialist brain circuits.',
};

function EvalDirectoryInner() {
  const api = useApi<FleetLeaderboardResponse>('/api/fleet/leaderboard', 45000);
  const board = useMemo(() => leaderboardView(api.data), [api.data]);

  const [view, setView] = useState<DirectoryView>('cards');
  const [group, setGroup] = useState<GroupFilter>('all');
  const [badge, setBadge] = useState<BadgeFilter>('all');
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<TableSortKey>('suite');
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  const benchByKey = useMemo(() => {
    const map = new Map<string, FleetBenchmark>();
    if (!board) return map;
    for (const b of board.benchmarks) map.set(b.key, b);
    return map;
  }, [board]);

  const allMetricRows = useMemo<FlatMetricRow[]>(() => {
    const rows: FlatMetricRow[] = [];
    for (const suite of EVAL_SUITES) {
      const cat = categoryMetaOf(suite.category);
      for (const metric of suite.metrics) {
        rows.push({
          metric,
          suite,
          categoryLabel: cat.shortLabel,
          liveBench: benchByKey.get(metric.key),
        });
      }
    }
    return rows;
  }, [benchByKey]);

  const filteredMetricRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allMetricRows.filter(({ metric, suite, categoryLabel }) => {
      if (group !== 'all' && suite.group !== group) return false;
      if (badge !== 'all' && suite.badge !== badge) return false;
      if (!q) return true;
      const hay = [
        metric.label,
        metric.key,
        metric.whatItMeasures,
        metric.plainExplainer,
        metric.baselineHint ?? '',
        suite.title,
        suite.shortTitle,
        suite.plainSummary,
        categoryLabel,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [allMetricRows, group, badge, query]);

  const sortedMetricRows = useMemo(() => {
    const arr = [...filteredMetricRows];
    const dir = sortAsc ? 1 : -1;
    arr.sort((a, b) => {
      switch (sortKey) {
        case 'name':
          return a.metric.label.localeCompare(b.metric.label) * dir;
        case 'suite':
          return a.suite.shortTitle.localeCompare(b.suite.shortTitle) * dir || a.metric.label.localeCompare(b.metric.label);
        case 'group':
          return a.suite.group.localeCompare(b.suite.group) * dir || a.metric.label.localeCompare(b.metric.label);
        case 'scored':
          return ((a.liveBench?.scored_models ?? -1) - (b.liveBench?.scored_models ?? -1)) * dir || a.metric.label.localeCompare(b.metric.label);
        case 'leader':
          return (a.liveBench?.leader_model ?? 'zzz').localeCompare(b.liveBench?.leader_model ?? 'zzz') * dir;
      }
    });
    return arr;
  }, [filteredMetricRows, sortKey, sortAsc]);

  const filteredSuites = useMemo(() => {
    const matchingSuiteSlugs = new Set(filteredMetricRows.map((r) => r.suite.slug));
    return EVAL_SUITES.filter((s) => matchingSuiteSlugs.has(s.slug));
  }, [filteredMetricRows]);

  const groupedSuites = useMemo(() => {
    return CATEGORY_SUPER_GROUPS.map((g) => {
      const suites = filteredSuites.filter((s) => s.group === g.key);
      return {
        key: g.key,
        label: g.label,
        desc: GROUP_DESCRIPTIONS[g.key] ?? '',
        suites,
        metricCount: suites.reduce((acc, s) => acc + s.metrics.length, 0),
      };
    }).filter((g) => g.suites.length > 0);
  }, [filteredSuites]);

  const toggleSort = (k: TableSortKey) => {
    if (sortKey === k) setSortAsc((p) => !p);
    else {
      setSortKey(k);
      setSortAsc(k !== 'scored');
    }
  };

  const hasFilters = group !== 'all' || badge !== 'all' || query.trim().length > 0;
  const resetFilters = () => {
    setGroup('all');
    setBadge('all');
    setQuery('');
  };

  return (
    <div className="evals-dir-body">
      {/* Interactive Filter & View Controls */}
      <section className="bay fine evals-dir-controls" aria-label="Search and filter evaluation guides">
        <div className="btable-toolbar" style={{ border: 0, padding: 0, background: 'transparent' }}>
          <div className="btable-toolbar-left">
            <div className="btable-search-wrap">
              <input
                type="search"
                className="btable-input"
                style={{ minWidth: '260px' }}
                placeholder="Search tests (e.g. MMLU, coding, myths, memory)…"
                aria-label="Search all evaluation guides and benchmarks"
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

            <div className="btable-seg" role="group" aria-label="Filter by test group">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'queensberry', label: 'Tool Calling' },
                  { key: 'capabilities', label: 'Capabilities' },
                  { key: 'mind_science', label: 'Mind Science' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className="btable-seg-btn"
                  aria-pressed={group === opt.key}
                  onClick={() => setGroup(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <label className="btable-select-wrap">
              <span className="sr-only">Filter by benchmark source</span>
              <select
                className="btable-select"
                aria-label="Filter by benchmark origin"
                value={badge}
                onChange={(e) => setBadge(e.target.value as BadgeFilter)}
              >
                <option value="all">All sources</option>
                <option value="Industry Standard">Industry Standard</option>
                <option value="Nothing Up Suite">Nothing Up Suite</option>
                <option value="Mind Science Protocol">Mind Science Protocol</option>
              </select>
            </label>
          </div>

          <div className="btable-toolbar-right">
            <div className="btable-seg" role="group" aria-label="Directory layout">
              <button
                type="button"
                className="btable-seg-btn"
                aria-pressed={view === 'cards'}
                onClick={() => setView('cards')}
              >
                Suites ({filteredSuites.length})
              </button>
              <button
                type="button"
                className="btable-seg-btn"
                aria-pressed={view === 'table'}
                onClick={() => setView('table')}
              >
                All Tests Table ({filteredMetricRows.length})
              </button>
            </div>
            {hasFilters ? (
              <button type="button" className="btable-btn" onClick={resetFilters}>
                Reset
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {filteredMetricRows.length === 0 ? (
        <div className="btable-no-match">
          <span>No evaluation guides match “{query}”.</span>
          <button type="button" className="btable-btn" onClick={resetFilters}>
            Clear filters
          </button>
        </div>
      ) : view === 'table' ? (
        <section className="bay evals-metric-section" aria-label="All tracked benchmarks table">
          <div className="btable-summary">
            <span>
              Showing <b>{sortedMetricRows.length}</b> of <b>{allMetricRows.length}</b> benchmarks — click any test name
              for its plain-English guide and full model standings.
            </span>
          </div>
          <div className="btable-scroll" role="region" aria-label="All benchmarks directory table" tabIndex={0}>
            <table className="btable-table evals-dir-table" data-nosort>
              <thead>
                <tr>
                  <th scope="col" aria-sort={sortKey === 'name' ? (sortAsc ? 'ascending' : 'descending') : 'none'}>
                    <button
                      type="button"
                      className={`btable-th-btn${sortKey === 'name' ? ' sorted' : ''}`}
                      onClick={() => toggleSort('name')}
                    >
                      <span>Benchmark</span>
                      <span className={`btable-arrow ${sortKey === 'name' ? 'active' : 'idle'}`} aria-hidden="true">
                        {sortKey === 'name' ? (sortAsc ? '↑' : '↓') : '↕'}
                      </span>
                    </button>
                  </th>
                  <th scope="col" aria-sort={sortKey === 'suite' ? (sortAsc ? 'ascending' : 'descending') : 'none'}>
                    <button
                      type="button"
                      className={`btable-th-btn${sortKey === 'suite' ? ' sorted' : ''}`}
                      onClick={() => toggleSort('suite')}
                    >
                      <span>Category</span>
                      <span className={`btable-arrow ${sortKey === 'suite' ? 'active' : 'idle'}`} aria-hidden="true">
                        {sortKey === 'suite' ? (sortAsc ? '↑' : '↓') : '↕'}
                      </span>
                    </button>
                  </th>
                  <th scope="col">
                    <span className="btable-th-btn" style={{ cursor: 'default' }}>What It Tests</span>
                  </th>
                  <th scope="col" aria-sort={sortKey === 'leader' ? (sortAsc ? 'ascending' : 'descending') : 'none'}>
                    <button
                      type="button"
                      className={`btable-th-btn${sortKey === 'leader' ? ' sorted' : ''}`}
                      onClick={() => toggleSort('leader')}
                    >
                      <span>Leader</span>
                      <span className={`btable-arrow ${sortKey === 'leader' ? 'active' : 'idle'}`} aria-hidden="true">
                        {sortKey === 'leader' ? (sortAsc ? '↑' : '↓') : '↕'}
                      </span>
                    </button>
                  </th>
                  <th scope="col" className="col-num" aria-sort={sortKey === 'scored' ? (sortAsc ? 'ascending' : 'descending') : 'none'}>
                    <button
                      type="button"
                      className={`btable-th-btn right${sortKey === 'scored' ? ' sorted' : ''}`}
                      onClick={() => toggleSort('scored')}
                    >
                      <span>Models</span>
                      <span className={`btable-arrow ${sortKey === 'scored' ? 'active' : 'idle'}`} aria-hidden="true">
                        {sortKey === 'scored' ? (sortAsc ? '↑' : '↓') : '↕'}
                      </span>
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedMetricRows.map(({ metric, suite, categoryLabel, liveBench }) => {
                  const href = `/leaderboard/evals/${suite.slug}#${encodeURIComponent(metric.key)}`;
                  return (
                    <tr key={metric.key}>
                      <td>
                        <div className="evals-dir-name-cell">
                          <a className="evals-dir-link" href={href}>
                            {metric.label}
                          </a>
                          <span className="evals-dir-sub">
                            {metric.direction === 'lower' ? '↓ lower is better' : '↑ higher is better'}
                            {metric.baselineHint ? ` · ${metric.baselineHint}` : ''}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="btable-variant-pill">{categoryLabel}</span>
                      </td>
                      <td className="evals-dir-desc-cell">{inline(metric.whatItMeasures)}</td>
                      <td>
                        {liveBench?.leader_model ? (
                          <div className="evals-dir-leader-cell">
                            <span className="btable-model-name">{liveBench.leader_model}</span>
                            {liveBench.leader_value != null ? (
                              <span className="btable-delta lead">
                                {fmtBenchScore(liveBench.leader_value, liveBench)}
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="btable-muted">—</span>
                        )}
                      </td>
                      <td className="col-num">
                        <span className="btable-muted">{liveBench?.scored_models ?? '—'}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        groupedSuites.map((g) => (
          <section className="evals-group" id={`group-${g.key}`} key={g.key} aria-labelledby={`heading-${g.key}`}>
            <div className="evals-group-head">
              <div>
                <h2 id={`heading-${g.key}`}>{g.label}</h2>
                {g.desc ? <p className="s" style={{ margin: '4px 0 0', maxWidth: '78ch' }}>{g.desc}</p> : null}
              </div>
              <span className="evals-group-meta">
                {g.suites.length} {g.suites.length === 1 ? 'guide' : 'guides'} · {g.metricCount} tests
              </span>
            </div>

            <div className="evals-grid">
              {g.suites.map((suite) => {
                const cat = categoryMetaOf(suite.category);
                const isStd = suite.badge === 'Industry Standard';
                return (
                  <div className="bay fine evals-card" key={suite.slug}>
                    <div className="evals-card-head">
                      <div>
                        <div className="evals-kicker">
                          <span>{suite.roundTag}</span>
                          <span>·</span>
                          <span>{cat.shortLabel}</span>
                        </div>
                        <h3 className="evals-card-title">
                          <a href={`/leaderboard/evals/${suite.slug}`}>{suite.title}</a>
                        </h3>
                      </div>
                      <span className={`evals-badge${isStd ? ' std' : ''}`}>
                        {isStd ? 'Standard' : suite.group === 'mind_science' ? 'Mind Science' : 'House'}
                      </span>
                    </div>

                    <p className="evals-card-desc">{inline(suite.plainSummary)}</p>

                    <div className="evals-chip-row">
                      {suite.metrics.slice(0, 6).map((m) => (
                        <a
                          key={m.key}
                          className="evals-metric-chip"
                          href={`/leaderboard/evals/${suite.slug}#${encodeURIComponent(m.key)}`}
                          title={m.whatItMeasures}
                        >
                          {m.direction === 'lower' ? '↓' : '↑'} {m.label.replace(/\s*\([^)]*\)\s*$/, '')}
                        </a>
                      ))}
                      {suite.metrics.length > 6 ? (
                        <a className="evals-metric-chip" href={`/leaderboard/evals/${suite.slug}`}>
                          +{suite.metrics.length - 6} more
                        </a>
                      ) : null}
                    </div>

                    <div className="evals-card-foot">
                      <span>
                        {suite.paper.authors.split(',')[0]} ({suite.paper.year})
                      </span>
                      <span style={{ display: 'inline-flex', gap: '10px', alignItems: 'center' }}>
                        <a href={evalSourceUrl(suite.sourceFile)} target="_blank" rel="noreferrer">
                          code ↗
                        </a>
                        <a href={`/leaderboard/evals/${suite.slug}`}>Read guide →</a>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

const EvalDirectory = withErrorBoundary(EvalDirectoryInner, 'EvalDirectory');
export default EvalDirectory;
