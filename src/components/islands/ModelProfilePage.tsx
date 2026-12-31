import { useEffect, useMemo, useState } from 'react';
import ApiNote from '@/components/ApiNote';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import {
  characteristicsOf,
  TRAIT_AXES,
  traitOptionMeta,
  traitValueOf,
} from '@/data/modelCharacteristics';
import { evalHrefForBenchmark } from '@/lib/evalCatalog';
import {
  flagshipVariantPriority,
  fmtBenchScore,
  fmtParamsM,
  isFlagship,
  leaderboardView,
  type FleetBenchmark,
  type FleetLeaderboardEntry,
  type FleetLeaderboardResponse,
  type FleetModel,
} from '@/lib/fleetBoard';
import { categoryLabelOfBenchmark, sortBenchmarksByCategory } from '@/lib/leaderboardCategories';
import { getModelPortrait } from '@/lib/modelPortrait';
import {
  defaultLeaderboardHrefFor,
  modelHrefFor,
  modelSlugFor,
  readLeaderboardOrigin,
  type LeaderboardOrigin,
  type ScoredModelCatalogEntry,
} from '@/lib/modelSlug';
import {
  benchmarksForLens,
  computePillarScorecard,
  EVAL_LENSES,
  PILLARS,
  stageTagOfBenchmark,
  type EvalLens,
} from '@/lib/pillarFramework';
import { emptyCls } from '@/lib/ui';
import { useApi } from '@/lib/useApi';
import '@/styles/fleet-leaderboard.css';
import '@/styles/eval-pages.css';

function variantTag(e: Pick<FleetLeaderboardEntry, 'base' | 'tuning'>): string {
  const parts = [e.base, e.tuning].filter(Boolean);
  return parts.join(' · ') || 'base';
}

function buildBestByModelBench(
  benchmarks: FleetBenchmark[],
  scores: FleetLeaderboardEntry[],
): Map<string, Map<string, FleetLeaderboardEntry>> {
  const map = new Map<string, Map<string, FleetLeaderboardEntry>>();
  const benchDir = new Map(benchmarks.map((b) => [b.key, b.better]));
  for (const s of scores) {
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
      if (sPrio > curPrio) inner.set(s.benchmark_key, s);
      else if (sPrio === curPrio) {
        const lower = benchDir.get(s.benchmark_key) === 'lower';
        if ((lower && s.value < cur.value) || (!lower && s.value > cur.value)) inner.set(s.benchmark_key, s);
      }
    } else {
      const lower = benchDir.get(s.benchmark_key) === 'lower';
      if ((lower && s.value < cur.value) || (!lower && s.value > cur.value)) inner.set(s.benchmark_key, s);
    }
  }
  return map;
}

export interface ModelProfilePageProps {
  slug: string;
  initialModel?: ScoredModelCatalogEntry;
  initialPortrait?: string | null;
}

function ModelProfilePageInner({ slug, initialModel, initialPortrait }: ModelProfilePageProps) {
  const api = useApi<FleetLeaderboardResponse>('/api/fleet/leaderboard', 45000);
  const data = useMemo(() => leaderboardView(api.data), [api.data]);

  const [lens, setLens] = useState<EvalLens>('all');
  const [cohortMode, setCohortMode] = useState<'all' | 'sub-1b'>(() =>
    initialModel && initialModel.paramsM <= 1000 ? 'sub-1b' : 'all',
  );
  const [scoresOpen, setScoresOpen] = useState(false);
  const [showPending, setShowPending] = useState(false);
  const [origin, setOrigin] = useState<LeaderboardOrigin>(() => ({
    href: defaultLeaderboardHrefFor(initialModel?.paramsM),
    label: initialModel && initialModel.paramsM > 1000 ? 'Back to All-Models Leaderboard' : 'Back to Sub-1B Leaderboard',
  }));

  const orderedAllBenches = useMemo(
    () => (data ? sortBenchmarksByCategory(data.benchmarks) : []),
    [data],
  );

  const bestByModelBench = useMemo(
    () => (data ? buildBestByModelBench(data.benchmarks, data.scores) : new Map<string, Map<string, FleetLeaderboardEntry>>()),
    [data],
  );

  const cleanSlug = decodeURIComponent(slug).trim().toLowerCase();

  const liveModel = useMemo<FleetModel | null>(() => {
    if (!data) return null;
    if (initialModel) {
      const exact = data.models.find((m) => m.model_key.toLowerCase() === initialModel.modelKey.toLowerCase());
      if (exact) return exact;
    }
    return (
      data.models.find((m) => modelSlugFor(m.model_key) === cleanSlug) ||
      data.models.find((m) => m.model_key.toLowerCase() === cleanSlug) ||
      data.models.find((m) => m.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') === cleanSlug) ||
      null
    );
  }, [data, initialModel, cleanSlug]);

  const resolvedModel: FleetModel | null = liveModel ?? (initialModel
    ? {
        model_key: initialModel.modelKey,
        kind: initialModel.modelKey === 'nothing-up/ned-kelly-100m' ? 'ship' : 'outside',
        name: initialModel.name,
        org: initialModel.org,
        params_m: initialModel.paramsM,
        variants: [],
        benchmarks_scored: 0,
        industry_scored: 0,
      }
    : null);

  const isSub1b = resolvedModel?.params_m != null && resolvedModel.params_m <= 1000;
  const effectiveCohort: 'all' | 'sub-1b' = isSub1b ? cohortMode : 'all';

  useEffect(() => {
    setOrigin(readLeaderboardOrigin(resolvedModel?.params_m));
  }, [resolvedModel?.params_m]);

  useEffect(() => {
    if (resolvedModel && typeof document !== 'undefined') {
      document.title = `${resolvedModel.name} — Model Portrait & Scores — Nothing Up`;
    }
  }, [resolvedModel?.name]);

  const allScoredModels = useMemo(() => {
    if (!data) return [];
    return data.models.filter((m) => (bestByModelBench.get(m.model_key)?.size ?? 0) > 0);
  }, [data, bestByModelBench]);

  const cohortModels = useMemo(() => {
    if (effectiveCohort === 'sub-1b') {
      return allScoredModels.filter((m) => m.params_m != null && m.params_m <= 1000);
    }
    return allScoredModels;
  }, [allScoredModels, effectiveCohort]);

  const allCohortScorecard = useMemo(
    () => computePillarScorecard(orderedAllBenches, allScoredModels, bestByModelBench, 'all'),
    [orderedAllBenches, allScoredModels, bestByModelBench],
  );

  const activeScorecard = useMemo(
    () => computePillarScorecard(orderedAllBenches, cohortModels, bestByModelBench, lens),
    [orderedAllBenches, cohortModels, bestByModelBench, lens],
  );

  const lensBenches = useMemo(
    () => benchmarksForLens(orderedAllBenches, lens),
    [orderedAllBenches, lens],
  );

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

  const nearbyModels = useMemo(() => {
    if (!resolvedModel || !allScoredModels.length) return [];
    const targetParams = resolvedModel.params_m ?? 500;
    return allScoredModels
      .filter((m) => m.model_key !== resolvedModel.model_key)
      .sort(
        (a, b) =>
          Math.abs((a.params_m ?? 500) - targetParams) - Math.abs((b.params_m ?? 500) - targetParams) ||
          a.name.localeCompare(b.name),
      )
      .slice(0, 6);
  }, [allScoredModels, resolvedModel]);

  if (!resolvedModel && api.loading) {
    return (
      <section className="mprof-page">
        <div className="lull">
          <i className="rose" aria-hidden="true" />
          <b>Reading model portrait and standings</b>
          <span className="seam" role="status" aria-label="Loading model portrait" />
        </div>
      </section>
    );
  }

  if (!resolvedModel) {
    return (
      <section className="mprof-page">
        <div className="bay fleetlb-detail">
          <div className="fleetlb-detail-head">
            <div>
              <div className="smallcaps">Scored Model Not Found</div>
              <h1 className="fleetlb-detail-title">{slug}</h1>
              <p className="s" style={{ margin: '6px 0 0' }}>
                No model matching <code>{slug}</code> appears on the live leaderboard yet.
              </p>
            </div>
            <div className="fleetlb-compare-actions">
              <a className="fleetlb-pill" href="/leaderboard/models">
                Browse all scored models →
              </a>
              <a className="fleetlb-pill" href="/models/ostrom?tab=leaderboard#all">
                ← Back to Leaderboard
              </a>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const spec = characteristicsOf(resolvedModel);
  const modelScoresMap = bestByModelBench.get(resolvedModel.model_key);
  const livePortrait = data ? getModelPortrait(resolvedModel, modelScoresMap, allCohortScorecard) : null;
  const portraitText = livePortrait?.text ?? initialPortrait ?? null;
  const pSum = activeScorecard.summaryByModel.get(resolvedModel.model_key);
  const mPillarCells = activeScorecard.cells.get(resolvedModel.model_key);
  const scoredLensBenches = lensBenches.filter((b) => modelScoresMap?.has(b.key));
  const pendingLensCount = lensBenches.length - scoredLensBenches.length;
  const detailBenches = showPending ? lensBenches : scoredLensBenches;
  const activeLensMeta = EVAL_LENSES.find((l) => l.key === lens) ?? EVAL_LENSES[0];
  const cohortHash = isSub1b ? '#sub-1b' : '#all';
  const compareHref = `/models/ostrom?tab=leaderboard&compare=${encodeURIComponent(resolvedModel.model_key)}${cohortHash}`;

  return (
    <section className="mprof-page" aria-labelledby="mprof-title">
      <ApiNote api={api} what="live model standings" />

      <div className="mprof-nav">
        <a className="fleetlb-pill mprof-back-btn" href={origin.href}>
          ← {origin.label}
        </a>
        <div className="mprof-nav-right">
          {isFlagship(resolvedModel) ? (
            <a className="fleetlb-pill" href="/models/ned-kelly">
              Ned Kelly Overview →
            </a>
          ) : null}
          <a className="fleetlb-pill" href={compareHref}>
            Compare on Leaderboard →
          </a>
          <a className="fleetlb-pill" href="/leaderboard/models">
            All Scored Models
          </a>
        </div>
      </div>

      <article className="bay fleetlb-detail" id="fleetlb-detail">
        <header className="fleetlb-detail-head">
          <div>
            <div className="smallcaps">
              {resolvedModel.org || 'Model'} · {fmtParamsM(resolvedModel.params_m)}
              {spec.layers && spec.width ? ` · ${spec.layers}L × ${spec.width}w` : ''}
            </div>
            <h1 className="fleetlb-detail-title mprof-h1" id="mprof-title">
              {resolvedModel.name}
            </h1>
            <p className="s" style={{ margin: '4px 0 0', maxWidth: '80ch' }}>
              {spec.note}
            </p>
          </div>
          <div className="mprof-key-meta">
            <code className="mprof-code">{resolvedModel.model_key.replace(/^outside:/, '')}</code>
          </div>
        </header>

        {/* Voltaire/Swift Field Portrait (SSR-ready for all 54 known models, dynamically generated for new ones) */}
        {portraitText ? (
          <figure className="fleetlb-portrait" aria-label={`Field portrait of ${resolvedModel.name}`}>
            <div className="fleetlb-portrait-head">
              <span className="fleetlb-portrait-kicker">
                Field Portrait · English · Knowledge · Skills · Character
              </span>
              {data ? (
                <span className="fleetlb-portrait-meta">
                  {modelScoresMap?.size ?? 0} of {orderedAllBenches.length} evals read
                </span>
              ) : null}
            </div>
            <p className="fleetlb-portrait-prose">{portraitText}</p>
          </figure>
        ) : data ? (
          <p className="fleetlb-portrait-empty">
            No examination papers have come back for {resolvedModel.name} yet; its English, knowledge, skills, and character remain unread.
          </p>
        ) : null}

        {/* Cohort & Lens Bar for 4-Pillar Standings */}
        {data ? (
          <>
            <div className="mprof-pillar-controls">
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
              {isSub1b ? (
                <div className="fleetlb-seg is-subtle" role="group" aria-label="Percentile comparison cohort">
                  <button
                    type="button"
                    className="fleetlb-seg-btn"
                    aria-pressed={effectiveCohort === 'sub-1b'}
                    onClick={() => setCohortMode('sub-1b')}
                  >
                    vs. Sub-1B
                  </button>
                  <button
                    type="button"
                    className="fleetlb-seg-btn"
                    aria-pressed={effectiveCohort === 'all'}
                    onClick={() => setCohortMode('all')}
                  >
                    vs. All Scored ({allScoredModels.length})
                  </button>
                </div>
              ) : (
                <span className="fleetlb-scores-meta">
                  Ranked vs. All Scored ({allScoredModels.length})
                </span>
              )}
            </div>

            {/* 4-Pillar Summary Cards */}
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
          </>
        ) : api.loading ? (
          <div className="mprof-loading-note">Loading live 4-pillar percentiles and raw eval readings…</div>
        ) : null}

        {/* Architectural DNA Pills — real links filtering the leaderboard by that trait */}
        <ul className="fleetlb-dna-strip" aria-label="Model architectural traits">
          {TRAIT_AXES.map((ax) => {
            const val = traitValueOf(spec, ax.key);
            const opt = traitOptionMeta(ax.key, val);
            const traitHref = `/models/ostrom?tab=leaderboard&trait=${encodeURIComponent(`${ax.key}:${val}`)}${cohortHash}`;
            return (
              <li key={ax.key}>
                <a
                  className="fleetlb-dna-pill"
                  href={traitHref}
                  title={`Filter leaderboard to ${ax.label}: ${opt.label}`}
                >
                  <span className="fleetlb-dna-k">{ax.shortLabel}</span>{' '}
                  <b>{opt.shortLabel}</b>
                </a>
              </li>
            );
          })}
        </ul>

        {/* Expandable Raw Eval Scorecard */}
        {data ? (
          <>
            <div className="fleetlb-scores-bar">
              <div className="fleetlb-scores-bar-left">
                <button
                  type="button"
                  className={`fleetlb-pill${scoresOpen ? ' active' : ''}`}
                  aria-expanded={scoresOpen}
                  aria-controls="fleetlb-detail-scores-table"
                  onClick={() => setScoresOpen((o) => !o)}
                >
                  {scoresOpen
                    ? 'Hide eval scores ▴'
                    : scoredLensBenches.length > 0
                      ? `Inspect all ${scoredLensBenches.length} scored evals ▾`
                      : `Inspect eval list (${lensBenches.length}) ▾`}
                </button>
                {scoresOpen && pendingLensCount > 0 ? (
                  <label className="fleetlb-check">
                    <input
                      type="checkbox"
                      checked={showPending}
                      onChange={(e) => setShowPending(e.target.checked)}
                    />
                    Show pending ({pendingLensCount})
                  </label>
                ) : null}
              </div>
              <span className="fleetlb-scores-meta">
                {scoredLensBenches.length} scored
                {pendingLensCount > 0 ? ` · ${pendingLensCount} pending` : ''} in {activeLensMeta.label}
              </span>
            </div>

            {scoresOpen ? (
              <div className="scroll" id="fleetlb-detail-scores-table">
                {detailBenches.length === 0 ? (
                  <div className={emptyCls()}>
                    No scored evaluations in {activeLensMeta.label} yet.
                    {pendingLensCount > 0 ? ' Tick "Show pending" to inspect unread benchmarks.' : ''}
                  </div>
                ) : (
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
                      {detailBenches.map((b) => {
                        const e = modelScoresMap?.get(b.key);
                        const rankInfo = modelRankByBench.get(b.key);
                        const modelRank = rankInfo?.ranks.get(resolvedModel.model_key);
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
                )}
              </div>
            ) : null}
          </>
        ) : null}
      </article>

      {/* Nearby-size Models for Effortless Navigation */}
      {nearbyModels.length > 0 ? (
        <aside className="mprof-nearby" aria-label="Models of similar size">
          <div className="mprof-nearby-head">
            <span className="fleetlb-portrait-kicker">Similar Size · Compare Portraits</span>
            <a className="fleetlb-eval-link" href="/leaderboard/models">
              View all {allScoredModels.length} scored models →
            </a>
          </div>
          <div className="mprof-nearby-grid">
            {nearbyModels.map((m) => (
              <a key={m.model_key} className="mprof-nearby-card" href={modelHrefFor(m.model_key)}>
                <div className="mprof-nearby-top">
                  <b>{m.name}</b>
                  <span className={`fleetlb-badge${m.kind === 'ship' ? ' ship' : ''}`}>
                    {fmtParamsM(m.params_m)}
                  </span>
                </div>
                <span className="s">{m.org} · {m.benchmarks_scored} evals</span>
              </a>
            ))}
          </div>
        </aside>
      ) : null}
    </section>
  );
}

export const ModelProfilePage = withErrorBoundary(ModelProfilePageInner, 'ModelProfilePage');
export default ModelProfilePage;
