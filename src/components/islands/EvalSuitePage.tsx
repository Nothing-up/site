import { useEffect, useMemo, useRef, useState } from 'react';
import {
  EVAL_SUITES,
  evalSourceUrl,
  evalSuiteBySlug,
  type EvalMetricDoc,
  type EvalSuiteSpec,
} from '@/lib/evalCatalog';
import { categoryMetaOf } from '@/lib/leaderboardCategories';
import {
  fmtBenchScore,
  leaderboardView,
  type FleetBenchmark,
  type FleetLeaderboardResponse,
} from '@/lib/fleetBoard';
import { inline } from '@/lib/inline';
import { useApi } from '@/lib/useApi';
import ApiNote from '@/components/ApiNote';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import BenchmarkStandingsTable, { type BenchSizeFilter } from '@/components/leaderboard/BenchmarkStandingsTable';
import { matchesSize, type SizeFilter } from './FleetLeaderboard';
import '@/styles/fleet-leaderboard.css';
import '@/styles/eval-pages.css';

const COHORT_OPTIONS: readonly { key: SizeFilter; label: string }[] = [
  { key: 'sub-1b', label: 'Sub-1B (≤ 1B)' },
  { key: 'sub-400m', label: 'Sub-400M (≤ 400M)' },
  { key: '400m-1b', label: '400M – 1B' },
  { key: 'all', label: 'All Tracked Models' },
];

function shortFileName(path: string): string {
  const parts = path.split('/');
  return parts[parts.length - 1] || path;
}

function MetricExplainer({
  metric,
  suite,
  isMultiMetric,
}: {
  metric: EvalMetricDoc;
  suite: EvalSuiteSpec;
  isMultiMetric: boolean;
}) {
  const paper = metric.paper;
  const sourcePath = metric.sourceFile ?? suite.sourceFile;
  const hasDistinctMeta = Boolean(paper || metric.formula || (metric.sourceFile && metric.sourceFile !== suite.sourceFile));

  if (!isMultiMetric) {
    return (
      <div className="evals-metric-brief">
        <p className="evals-metric-desc">{inline(metric.plainExplainer || metric.whatItMeasures)}</p>
        {metric.formula ? (
          <details className="evals-formula-details">
            <summary>See scoring formula</summary>
            <code className="evals-formula">{metric.formula}</code>
          </details>
        ) : null}
      </div>
    );
  }

  return (
    <div className="evals-metric-guide">
      <p className="evals-metric-hook">{inline(metric.whatItMeasures)}</p>
      <div className="evals-metric-cards">
        <div className="evals-metric-box">
          <span className="evals-metric-box-lbl">What it asks the AI</span>
          <p>{inline(metric.plainExplainer)}</p>
        </div>
        <div className="evals-metric-box">
          <span className="evals-metric-box-lbl">How scores work</span>
          <p>{inline(metric.howItWorks)}</p>
        </div>
        <div className="evals-metric-box">
          <span className="evals-metric-box-lbl">Good to keep in mind</span>
          <p>{inline(metric.caveats)}</p>
        </div>
      </div>

      {hasDistinctMeta ? (
        <div className="evals-metric-meta-row">
          {paper ? (
            <span className="evals-metric-meta-item">
              <span className="evals-metric-meta-k">Original benchmark:</span>{' '}
              {paper.url ? (
                <a href={paper.url} target="_blank" rel="noreferrer">
                  {paper.title} ({paper.authors}, {paper.year}) ↗
                </a>
              ) : (
                <span>
                  {paper.title} ({paper.authors}, {paper.year})
                </span>
              )}
            </span>
          ) : null}
          {metric.sourceFile && metric.sourceFile !== suite.sourceFile ? (
            <span className="evals-metric-meta-item">
              <span className="evals-metric-meta-k">Our scorer:</span>{' '}
              <a href={evalSourceUrl(sourcePath)} target="_blank" rel="noreferrer">
                {shortFileName(sourcePath)} ↗
              </a>
            </span>
          ) : null}
          {metric.formula ? (
            <details className="evals-formula-details">
              <summary>Formula</summary>
              <code className="evals-formula">{metric.formula}</code>
            </details>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function EvalSuitePageInner({ slug }: { slug: string }) {
  const suite: EvalSuiteSpec | undefined = evalSuiteBySlug(slug);
  const api = useApi<FleetLeaderboardResponse>('/api/fleet/leaderboard', 45000);
  const [size, setSize] = useState<SizeFilter>('sub-1b');
  const [targetHash, setTargetHash] = useState<string>('');
  const [focusedMetric, setFocusedMetric] = useState<string | null>(null);
  const scrolledHashRef = useRef<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncHash = () => {
      const h = decodeURIComponent(window.location.hash.replace(/^#/, ''));
      setTargetHash(h);
      if (h && suite?.metrics.some((m) => m.key === h)) {
        scrolledHashRef.current = '';
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [suite]);

  const board = useMemo(() => leaderboardView(api.data), [api.data]);

  // Smoothly scroll to the targeted metric anchor once hydrated and after live standings arrive
  useEffect(() => {
    if (typeof window === 'undefined' || !targetHash) return;
    if (scrolledHashRef.current === `${targetHash}:${board ? 'loaded' : 'init'}`) return;
    const el = document.getElementById(targetHash);
    if (!el || typeof el.scrollIntoView !== 'function') return;
    scrolledHashRef.current = `${targetHash}:${board ? 'loaded' : 'init'}`;
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: 'auto', block: 'start' });
    });
  }, [targetHash, board, focusedMetric]);

  const benchByKey = useMemo(() => {
    const map = new Map<string, FleetBenchmark>();
    if (!board) return map;
    for (const b of board.benchmarks) map.set(b.key, b);
    return map;
  }, [board]);

  // Cohort-specific counts & top score per benchmark so header badges match the active size filter
  const cohortSummaryByKey = useMemo(() => {
    const out = new Map<string, { models: number; variants: number; topScore: string | null }>();
    if (!board || !suite) return out;
    for (const m of suite.metrics) {
      const b = benchByKey.get(m.key);
      if (!b) continue;
      const rows = board.scores.filter((e) => e.benchmark_key === m.key && matchesSize(e.params_m, size));
      if (!rows.length) {
        out.set(m.key, { models: 0, variants: 0, topScore: null });
        continue;
      }
      const uniqueModels = new Set(rows.map((r) => r.model_key)).size;
      const sorted = [...rows].sort((a, c) => (b.better === 'lower' ? a.value - c.value : c.value - a.value));
      out.set(m.key, {
        models: uniqueModels,
        variants: rows.length,
        topScore: fmtBenchScore(sorted[0].value, b),
      });
    }
    return out;
  }, [board, suite, benchByKey, size]);

  const { prevSuite, nextSuite } = useMemo(() => {
    const idx = EVAL_SUITES.findIndex((s) => s.slug === slug);
    if (idx < 0) return { prevSuite: undefined, nextSuite: undefined };
    return {
      prevSuite: EVAL_SUITES[(idx - 1 + EVAL_SUITES.length) % EVAL_SUITES.length],
      nextSuite: EVAL_SUITES[(idx + 1) % EVAL_SUITES.length],
    };
  }, [slug]);

  if (!suite) {
    return (
      <article className="evals-page">
        <div className="bay evals-hero">
          <h1 className="evals-title">Eval suite not found</h1>
          <p className="evals-lede">
            No benchmark guide matches <code>{slug}</code>.
          </p>
          <div className="evals-actions">
            <a className="evals-action-link primary" href="/leaderboard/evals">
              ← Back to Eval Directory
            </a>
          </div>
        </div>
      </article>
    );
  }

  const catMeta = categoryMetaOf(suite.category);
  const isIndustry = suite.badge === 'Industry Standard';
  const isMultiMetric = suite.metrics.length > 1;
  const visibleMetrics =
    focusedMetric && suite.metrics.some((m) => m.key === focusedMetric)
      ? suite.metrics.filter((m) => m.key === focusedMetric)
      : suite.metrics;

  const jumpToMetric = (key: string) => {
    setFocusedMetric(null);
    setTargetHash(key);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.hash = encodeURIComponent(key);
      window.history.replaceState(window.history.state, '', url);
      requestAnimationFrame(() => {
        document.getElementById(key)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  return (
    <article className="evals-page">
      <header className="bay evals-hero">
        <div className="evals-hero-top">
          <div>
            <div className="evals-kicker">
              <span>{suite.roundTag}</span>
              <span>·</span>
              <span>{catMeta.label}</span>
              <span className={`evals-badge${isIndustry ? ' std' : ''}`}>{suite.badge}</span>
            </div>
            <h1 className="evals-title">{suite.title}</h1>
          </div>
          <div className="evals-actions">
            <a
              className="evals-action-link primary"
              href={evalSourceUrl(suite.sourceFile)}
              target="_blank"
              rel="noreferrer"
            >
              Inspect Python Source ↗
            </a>
            {suite.runnerScript ? (
              <a
                className="evals-action-link"
                href={evalSourceUrl(suite.runnerScript)}
                target="_blank"
                rel="noreferrer"
              >
                Runner Script ↗
              </a>
            ) : null}
          </div>
        </div>

        <p className="evals-lede">{inline(suite.plainSummary)}</p>

        <div className="evals-chip-row" aria-label="Tests included in this guide">
          {suite.metrics.map((m) => {
            const isActive = targetHash === m.key;
            return (
              <a
                key={m.key}
                className={`evals-metric-chip${isActive ? ' active' : ''}`}
                href={`#${encodeURIComponent(m.key)}`}
                title={m.whatItMeasures}
                onClick={(e) => {
                  e.preventDefault();
                  jumpToMetric(m.key);
                }}
              >
                <span>{m.direction === 'lower' ? '↓' : '↑'}</span>
                <span>{m.label}</span>
              </a>
            );
          })}
        </div>

        <div className="evals-actions">
          <a className="evals-action-link" href="/leaderboard/evals">
            ← All {EVAL_SUITES.length} Eval Guides
          </a>
          <a className="evals-action-link" href="/models/hargrave?tab=leaderboard#sub-1b">
            Sub-1B Leaderboard →
          </a>
          <a className="evals-action-link" href="/models/ned-kelly/leaderboard">
            Ned Kelly Sub-400M Board →
          </a>
        </div>
      </header>

      {/* Primary Paper / Reference */}
      <section className="bay fine evals-paper" aria-label="Original benchmark paper or source">
        <div>
          <div className="smallcaps">Where This Test Comes From</div>
          <div className="evals-paper-title">{suite.paper.title}</div>
          <div className="evals-paper-meta">
            {suite.paper.authors} ({suite.paper.year})
            {suite.paper.venue ? ` · ${suite.paper.venue}` : ''}
          </div>
        </div>
        {suite.paper.url ? (
          <a
            className="evals-action-link"
            href={suite.paper.url}
            target="_blank"
            rel="noreferrer"
          >
            Read Original Paper ↗
          </a>
        ) : null}
      </section>

      {/* Plain-English Overview & Methodology Grid */}
      <section className="evals-method-grid" aria-label="How this test works in plain English">
        <div className="bay fine evals-panel">
          <span className="smallcaps">Why It Matters</span>
          <h2>What this actually tells you about an AI</h2>
          <p>{inline(suite.whyItMatters)}</p>
        </div>

        <div className="bay fine evals-panel">
          <span className="smallcaps">How It Works</span>
          <h2>How we run the test</h2>
          <ol className="evals-list">
            {suite.protocolSteps.map((step, i) => (
              <li key={i}>{inline(step)}</li>
            ))}
          </ol>
        </div>

        <div className="bay fine evals-panel">
          <span className="smallcaps">Fair Comparisons</span>
          <h2>How we keep small models on equal footing</h2>
          <ul className="evals-list">
            {suite.sub1bAdaptations.map((note, i) => (
              <li key={i}>{inline(note)}</li>
            ))}
          </ul>
          <div className="evals-code-meta">
            <span>
              Open-source scorer:{' '}
              <a href={evalSourceUrl(suite.sourceFile)} target="_blank" rel="noreferrer">
                {suite.sourceFile} ↗
              </a>
            </span>
            {suite.runnerScript ? (
              <span>
                Batch runner:{' '}
                <a href={evalSourceUrl(suite.runnerScript)} target="_blank" rel="noreferrer">
                  {suite.runnerScript} ↗
                </a>
              </span>
            ) : null}
          </div>
        </div>

        <div className="bay fine evals-panel">
          <span className="smallcaps">Honest Caveats</span>
          <h2>What this test can’t tell you</h2>
          <ul className="evals-list">
            {suite.limitations.map((lim, i) => (
              <li key={i}>{inline(lim)}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Live Standings for every metric in this suite */}
      <section className="evals-group" aria-label="Live leaderboard standings">
        <div className="evals-standings-head">
          <div>
            <div className="smallcaps">Live Standings · Sort, Filter &amp; Compare</div>
            <h2>
              {suite.metrics.length === 1
                ? 'Live Model Standings'
                : `All ${suite.metrics.length} Benchmarks in This Suite`}
            </h2>
          </div>
          <div className="fleetlb-bar-group" role="group" aria-label="Filter live standings by model size">
            {COHORT_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                className="fleetlb-pill"
                aria-pressed={size === opt.key}
                onClick={() => setSize(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Multi-metric quick switcher so readers can isolate or jump cleanly to e.g. MMLU / MMLU-Pro */}
        {isMultiMetric ? (
          <div className="bay fine evals-metric-switcher" role="region" aria-label="Filter benchmarks shown on this page">
            <div className="evals-switcher-head">
              <span className="smallcaps">Jump to or isolate a benchmark</span>
              {focusedMetric ? (
                <button
                  type="button"
                  className="btable-btn"
                  onClick={() => setFocusedMetric(null)}
                >
                  Show all {suite.metrics.length} benchmarks
                </button>
              ) : (
                <span className="evals-switcher-hint">Click any test to focus it, or scroll to browse all {suite.metrics.length}</span>
              )}
            </div>
            <div className="evals-switcher-pills">
              <button
                type="button"
                className="fleetlb-pill"
                aria-pressed={focusedMetric === null}
                onClick={() => setFocusedMetric(null)}
              >
                All ({suite.metrics.length})
              </button>
              {suite.metrics.map((m) => {
                const stat = cohortSummaryByKey.get(m.key);
                const isSelected = focusedMetric === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    className={`fleetlb-pill${targetHash === m.key && !focusedMetric ? ' is-target' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setFocusedMetric(isSelected ? null : m.key);
                      setTargetHash(m.key);
                      if (typeof window !== 'undefined') {
                        const url = new URL(window.location.href);
                        url.hash = encodeURIComponent(m.key);
                        window.history.replaceState(window.history.state, '', url);
                      }
                    }}
                  >
                    <span>{m.label.replace(/\s*\([^)]*\)\s*$/, '')}</span>
                    {stat?.topScore ? <span className="evals-switcher-top">{stat.topScore}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <ApiNote api={api} what={`live standings for ${suite.shortTitle}`} />

        {visibleMetrics.map((m) => {
          const liveBench = benchByKey.get(m.key);
          const stat = cohortSummaryByKey.get(m.key);
          const isTargeted = targetHash === m.key;
          const cohortLabel = COHORT_OPTIONS.find((o) => o.key === size)?.label ?? size;

          return (
            <div
              key={m.key}
              id={m.key}
              className={`bay evals-metric-section${isTargeted ? ' targeted' : ''}`}
            >
              <div className="evals-metric-head">
                <div className="evals-metric-head-main">
                  <div className="evals-metric-pills">
                    <span className="evals-fact-pill dir">
                      {m.direction === 'lower' ? '↓ Lower is better' : '↑ Higher is better'}
                    </span>
                    {m.scopeLabel ? <span className="evals-fact-pill">{m.scopeLabel}</span> : null}
                    {m.baselineHint ? <span className="evals-fact-pill hint">{m.baselineHint}</span> : null}
                  </div>
                  <h3 className="evals-metric-title">{m.label}</h3>
                </div>
                <div className="evals-metric-head-right">
                  {liveBench && stat ? (
                    <span
                      className={`fleetlb-badge${liveBench.is_industry_standard ? ' std' : ' ship'}`}
                      title={`${stat.models} unique models (${stat.variants} tested versions) in ${cohortLabel}; ${liveBench.scored_models} models across all sizes`}
                    >
                      {stat.models} {stat.models === 1 ? 'model' : 'models'} in view
                      {size !== 'all' && liveBench.scored_models > stat.models
                        ? ` · ${liveBench.scored_models} total`
                        : ''}
                    </span>
                  ) : liveBench ? (
                    <span className={`fleetlb-badge${liveBench.is_industry_standard ? ' std' : ' ship'}`}>
                      {liveBench.scored_models} {liveBench.scored_models === 1 ? 'model' : 'models'} scored
                    </span>
                  ) : (
                    <span className="fleetlb-badge ship">Awaiting board sync</span>
                  )}
                  {isMultiMetric && focusedMetric !== m.key ? (
                    <button
                      type="button"
                      className="btable-btn"
                      onClick={() => {
                        setFocusedMetric(m.key);
                        setTargetHash(m.key);
                      }}
                      title={`Show only ${m.label} on this page`}
                    >
                      Focus
                    </button>
                  ) : null}
                </div>
              </div>

              <MetricExplainer metric={m} suite={suite} isMultiMetric={isMultiMetric} />

              {board && liveBench ? (
                <BenchmarkStandingsTable
                  benchmark={liveBench}
                  entries={board.scores}
                  sizeFilter={size as BenchSizeFilter}
                  defaultLimit={isMultiMetric && !focusedMetric ? (isTargeted ? 20 : 10) : 0}
                  baselineHint={m.baselineHint}
                />
              ) : api.loading ? (
                <div className="s">Loading live standings…</div>
              ) : (
                <div className="s">
                  No live scores are published for <code>{m.key}</code> yet in this environment. Check the{' '}
                  <a href="/models/hargrave?tab=leaderboard#sub-1b">Sub-1B Leaderboard</a> once the current sweep finishes syncing.
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Prev / Next Suite Footer */}
      <nav className="evals-nav" aria-label="Navigate between eval guides">
        {prevSuite ? (
          <a className="evals-action-link" href={`/leaderboard/evals/${prevSuite.slug}`}>
            ← {prevSuite.shortTitle}
          </a>
        ) : <span />}
        <a className="evals-action-link primary" href="/leaderboard/evals">
          All {EVAL_SUITES.length} Eval Guides
        </a>
        {nextSuite ? (
          <a className="evals-action-link" href={`/leaderboard/evals/${nextSuite.slug}`}>
            {nextSuite.shortTitle} →
          </a>
        ) : <span />}
      </nav>
    </article>
  );
}

const EvalSuitePage = withErrorBoundary(EvalSuitePageInner, 'EvalSuitePage');
export default EvalSuitePage;
