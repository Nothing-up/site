import { useEffect, useMemo, useState } from 'react';
import {
  EVAL_SUITES,
  evalSourceUrl,
  evalSuiteBySlug,
  type EvalSuiteSpec,
} from '@/lib/evalCatalog';
import { categoryMetaOf } from '@/lib/leaderboardCategories';
import {
  leaderboardView,
  type FleetBenchmark,
  type FleetLeaderboardResponse,
} from '@/lib/fleetBoard';
import { useApi } from '@/lib/useApi';
import ApiNote from '@/components/ApiNote';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { SingleBenchmarkBoard, type SizeFilter } from './FleetLeaderboard';
import '@/styles/fleet-leaderboard.css';
import '@/styles/eval-pages.css';

const COHORT_OPTIONS: readonly { key: SizeFilter; label: string }[] = [
  { key: 'sub-1b', label: 'Sub-1B (≤ 1B)' },
  { key: 'sub-400m', label: 'Sub-400M (≤ 400M)' },
  { key: '400m-1b', label: '400M – 1B' },
  { key: 'all', label: 'All Tracked Models' },
];

function EvalSuitePageInner({ slug }: { slug: string }) {
  const suite: EvalSuiteSpec | undefined = evalSuiteBySlug(slug);
  const api = useApi<FleetLeaderboardResponse>('/api/fleet/leaderboard', 45000);
  const [size, setSize] = useState<SizeFilter>('sub-1b');
  const [targetHash, setTargetHash] = useState<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncHash = () => setTargetHash(decodeURIComponent(window.location.hash.replace(/^#/, '')));
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const board = useMemo(() => leaderboardView(api.data), [api.data]);

  const benchByKey = useMemo(() => {
    const map = new Map<string, FleetBenchmark>();
    if (!board) return map;
    for (const b of board.benchmarks) map.set(b.key, b);
    return map;
  }, [board]);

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
            No benchmark specification matches <code>{slug}</code>.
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

        <p className="evals-lede">{suite.plainSummary}</p>

        <div className="evals-chip-row" aria-label="Metrics recorded by this eval suite">
          {suite.metrics.map((m) => (
            <a
              key={m.key}
              className="evals-metric-chip"
              href={`#${encodeURIComponent(m.key)}`}
              title={m.whatItMeasures}
            >
              <span>{m.direction === 'lower' ? '↓' : '↑'}</span>
              <span>{m.label}</span>
              <span style={{ opacity: 0.65 }}>({m.unit})</span>
            </a>
          ))}
        </div>

        <div className="evals-actions">
          <a className="evals-action-link" href="/leaderboard/evals">
            ← All {EVAL_SUITES.length} Eval Suites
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
      <section className="bay fine evals-paper" aria-label="Reference paper or benchmark specification">
        <div>
          <div className="smallcaps">Primary Paper &amp; Provenance</div>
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
            Read Paper / Reference ↗
          </a>
        ) : null}
      </section>

      {/* Methodology & Implementation Grid */}
      <section className="evals-method-grid" aria-label="Methodology and implementation details">
        <div className="bay fine evals-panel">
          <span className="smallcaps">Why It Matters</span>
          <h2>What this test actually tells you</h2>
          <p>{suite.whyItMatters}</p>
        </div>

        <div className="bay fine evals-panel">
          <span className="smallcaps">Execution Protocol</span>
          <h2>How we run it</h2>
          <ol className="evals-list">
            {suite.protocolSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="bay fine evals-panel">
          <span className="smallcaps">Nothing Up Implementation</span>
          <h2>Sub-1B adaptations &amp; code</h2>
          <ul className="evals-list">
            {suite.sub1bAdaptations.map((note, i) => (
              <li key={i}>{note}</li>
            ))}
          </ul>
          <div className="evals-code-meta">
            <span>
              Benchmark module:{' '}
              <a href={evalSourceUrl(suite.sourceFile)} target="_blank" rel="noreferrer">
                {suite.sourceFile} ↗
              </a>
            </span>
            {suite.runnerScript ? (
              <span>
                Orchestrator:{' '}
                <a href={evalSourceUrl(suite.runnerScript)} target="_blank" rel="noreferrer">
                  {suite.runnerScript} ↗
                </a>
              </span>
            ) : null}
          </div>
        </div>

        <div className="bay fine evals-panel">
          <span className="smallcaps">Honest Caveats</span>
          <h2>What this eval can’t tell you</h2>
          <ul className="evals-list">
            {suite.limitations.map((lim, i) => (
              <li key={i}>{lim}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Live Standings for every metric in this suite */}
      <section className="evals-group" aria-label="Live leaderboard standings">
        <div className="evals-standings-head">
          <div>
            <div className="smallcaps">Live Board Readings · /api/fleet/leaderboard</div>
            <h2>
              {suite.metrics.length === 1
                ? 'Live Metric Standings'
                : `All ${suite.metrics.length} Metrics in This Suite`}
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

        <ApiNote api={api} what={`live standings for ${suite.shortTitle}`} />

        {suite.metrics.map((m) => {
          const liveBench = benchByKey.get(m.key);
          const isTargeted = targetHash === m.key;
          return (
            <div
              key={m.key}
              id={m.key}
              className={`bay evals-metric-section${isTargeted ? ' targeted' : ''}`}
            >
              <div className="evals-metric-head">
                <div>
                  <div className="smallcaps">
                    <code>{m.key}</code> · {m.direction === 'lower' ? 'Lower is better (↓)' : 'Higher is better (↑)'} · unit: {m.unit}
                  </div>
                  <h3 className="evals-metric-title">{m.label}</h3>
                  <p className="evals-metric-desc">{m.whatItMeasures}</p>
                  {m.formula ? <code className="evals-formula">{m.formula}</code> : null}
                </div>
                {liveBench ? (
                  <span className={`fleetlb-badge${liveBench.is_industry_standard ? ' std' : ' ship'}`}>
                    {liveBench.scored_models} {liveBench.scored_models === 1 ? 'model' : 'models'} scored
                  </span>
                ) : (
                  <span className="fleetlb-badge ship">Awaiting board sync</span>
                )}
              </div>

              {board && liveBench ? (
                <SingleBenchmarkBoard benchmark={liveBench} entries={board.scores} sizeFilter={size} />
              ) : api.loading ? (
                <div className="s">Loading live readings from `/api/fleet/leaderboard`…</div>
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
      <nav className="evals-nav" aria-label="Navigate between eval suites">
        {prevSuite ? (
          <a className="evals-action-link" href={`/leaderboard/evals/${prevSuite.slug}`}>
            ← {prevSuite.shortTitle}
          </a>
        ) : <span />}
        <a className="evals-action-link primary" href="/leaderboard/evals">
          All {EVAL_SUITES.length} Eval Suites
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
