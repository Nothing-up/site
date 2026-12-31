// Interactive Model Characteristics Explorer ("By Architecture & Traits"):
// Lets researchers slice and compare scores across Sequence Mixer, Residual Stream, Attention Layers,
// QK-Norm, Positional Encoding, Training Stage, and Depth Shape — respecting the active
// Pretraining / Post-Training / Backfire lens and surfacing same-lab controlled natural ablations.

import { useMemo, useState } from 'react';
import { fmtParamsM, type FleetModel } from '@/lib/fleetBoard';
import { modelHrefFor, rememberLeaderboardOrigin } from '@/lib/modelSlug';
import {
  compactArchCaption,
  NATURAL_ABLATIONS,
  TRAIT_AXES,
  traitAxisMeta,
  type TraitAxisKey,
} from '@/data/modelCharacteristics';
import {
  computeTraitBreakdown,
  EVAL_LENSES,
  PILLARS,
  type EvalLens,
  type PillarKey,
  type PillarScorecard,
} from '@/lib/pillarFramework';

export interface CharacteristicsExplorerProps {
  models: FleetModel[];
  pillarScorecard: PillarScorecard;
  lens: EvalLens;
  onFilterByTrait: (axis: TraitAxisKey, value: string) => void;
  onComparePair: (modelKeyA: string, modelKeyB: string) => void;
  onOpenModel?: (modelKey: string) => void;
}

export default function CharacteristicsExplorer({
  models,
  pillarScorecard,
  lens,
  onFilterByTrait,
  onComparePair,
}: CharacteristicsExplorerProps) {
  const [axis, setAxis] = useState<TraitAxisKey>('mixer');
  const [metric, setMetric] = useState<PillarKey | 'overall'>('overall');
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);

  const axisMeta = traitAxisMeta(axis);
  const lensMeta = EVAL_LENSES.find((l) => l.key === lens) ?? EVAL_LENSES[0];

  const groups = useMemo(
    () => computeTraitBreakdown(axis, models, pillarScorecard, metric),
    [axis, models, pillarScorecard, metric],
  );

  // Resolve natural ablation pairs where both models exist in the current cohort
  const liveAblations = useMemo(() => {
    const findModel = (token: string) =>
      models.find((m) => `${m.model_key} ${m.name}`.toLowerCase().includes(token));

    return NATURAL_ABLATIONS.map((pair) => {
      const a = findModel(pair.modelA);
      const b = findModel(pair.modelB);
      if (!a || !b) return null;
      const sumA = pillarScorecard.summaryByModel.get(a.model_key);
      const sumB = pillarScorecard.summaryByModel.get(b.model_key);
      const scoreA =
        metric === 'overall'
          ? (sumA?.avgIndex ?? null)
          : (pillarScorecard.cells.get(a.model_key)?.get(metric)?.index ?? null);
      const scoreB =
        metric === 'overall'
          ? (sumB?.avgIndex ?? null)
          : (pillarScorecard.cells.get(b.model_key)?.get(metric)?.index ?? null);
      return { pair, a, b, scoreA, scoreB, sumA, sumB };
    }).filter((x): x is NonNullable<typeof x> => x !== null);
  }, [models, pillarScorecard, metric]);

  const topMedian = useMemo(() => {
    const vals = groups.map((g) => g.medianScore).filter((v): v is number => v != null);
    return vals.length ? Math.max(...vals) : null;
  }, [groups]);

  return (
    <section className="clab" aria-label="Model characteristics score explorer">
      {/* Compact Axis & Metric Selector Bar */}
      <div className="clab-head">
        <div className="clab-axes" role="tablist" aria-label="Architectural characteristic axis">
          {TRAIT_AXES.map((ax) => (
            <button
              key={ax.key}
              type="button"
              role="tab"
              aria-selected={axis === ax.key}
              className={`clab-axis-btn${axis === ax.key ? ' active' : ''}`}
              onClick={() => {
                setAxis(ax.key);
                setExpandedGroup(null);
              }}
            >
              {ax.shortLabel}
            </button>
          ))}
        </div>

        <div className="clab-metric-pills" role="group" aria-label="Score dimension">
          <button
            type="button"
            className={`fleetlb-pill${metric === 'overall' ? ' active' : ''}`}
            aria-pressed={metric === 'overall'}
            onClick={() => setMetric('overall')}
          >
            Overall
          </button>
          {PILLARS.map((p) => (
            <button
              key={p.key}
              type="button"
              className={`fleetlb-pill${metric === p.key ? ' active' : ''}`}
              aria-pressed={metric === p.key}
              onClick={() => setMetric(p.key)}
            >
              {p.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Research Question Banner */}
      <div className="clab-question">
        <div>
          <span className="clab-q-kicker">
            {axisMeta.label} · {lensMeta.label} · {metric === 'overall' ? 'Overall Index' : `${metric} Pillar`}
          </span>
          <p className="clab-q-text">{axisMeta.question}</p>
        </div>
        <span className="clab-q-note">
          Bars show <b>group median</b> (filled) &amp; <b>top model</b> (marker) on a 0–100 cohort percentile (not raw accuracy %). Check median size beside each group; <code>*</code> marks partial test coverage.
        </span>
      </div>

      {/* Characteristic Comparison Bars */}
      {groups.length === 0 ? (
        <div className="clab-empty">No scored models in this cohort for {axisMeta.label}.</div>
      ) : (
        <div className="clab-bars" role="list" aria-label={`${axisMeta.label} score breakdown`}>
          {groups.map((g) => {
            const isOpen = expandedGroup === g.value;
            const isTop = topMedian != null && g.medianScore != null && Math.abs(g.medianScore - topMedian) < 0.05;
            const medPct = g.medianScore != null ? Math.max(2, Math.min(100, g.medianScore)) : 0;
            const bestPct = g.bestScore != null ? Math.max(2, Math.min(100, g.bestScore)) : 0;

            return (
              <div key={g.value} role="listitem" className={`clab-row${isTop ? ' is-lead' : ''}${isOpen ? ' is-open' : ''}`}>
                <div className="clab-row-main">
                  <button
                    type="button"
                    className="clab-row-toggle"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedGroup(isOpen ? null : g.value)}
                  >
                    <div className="clab-row-info">
                      <div className="clab-row-title-line">
                        <span className="clab-row-name">{g.label}</span>
                        <span className="clab-row-meta">
                          n={g.count}
                          {g.medianParamsM != null ? ` · med ${fmtParamsM(g.medianParamsM)}` : ''}
                        </span>
                      </div>
                      <span className="clab-row-hint">{g.hint}</span>
                    </div>

                    <div className="clab-bar-col">
                      <div className="clab-bar-track" aria-hidden="true">
                        <div className="clab-bar-fill" style={{ width: `${medPct}%` }} />
                        {g.bestScore != null && g.count > 1 ? (
                          <span
                            className="clab-bar-best-pip"
                            style={{ left: `${bestPct}%` }}
                            title={`Top in group: ${g.bestModel?.name ?? ''} (${Math.round(g.bestScore)})`}
                          />
                        ) : null}
                      </div>
                      <div className="clab-bar-sub">
                        {g.bestModel && g.bestScore != null ? (
                          <span>
                            Top: <b>{g.bestModel.name}</b> ({Math.round(g.bestScore)})
                          </span>
                        ) : (
                          <span>No scores under this lens</span>
                        )}
                      </div>
                    </div>

                    <div className="clab-score-col">
                      <span className={`clab-med-val${isTop ? ' is-lead' : ''}`}>
                        {g.medianScore != null ? Math.round(g.medianScore) : '–'}
                      </span>
                      <span className="clab-med-lbl">median</span>
                    </div>

                    <div className="clab-pillars-mini" aria-label="4-pillar group medians">
                      {PILLARS.map((p) => {
                        const v = g.pillarMedians[p.key];
                        const shortName =
                          p.key === 'english' ? 'Eng.' : p.key === 'knowledge' ? 'Know.' : p.key === 'skills' ? 'Skills' : 'Char.';
                        return (
                          <span key={p.key} className="clab-mini-pill" title={`${p.label} median: ${v != null ? Math.round(v) : 'n/a'} (0–100 percentile)`}>
                            <span className="clab-mini-k">{shortName}</span>
                            <b>{v != null ? Math.round(v) : '–'}</b>
                          </span>
                        );
                      })}
                    </div>
                  </button>

                  <button
                    type="button"
                    className="clab-filter-btn"
                    title={`Filter Standings table to ${g.label}`}
                    onClick={() => onFilterByTrait(axis, g.value)}
                  >
                    Filter →
                  </button>
                </div>

                {isOpen ? (
                  <div className="clab-members">
                    <div className="clab-members-grid">
                      {g.models.map(({ model, spec, score, fullCoverage }) => (
                        <a
                          key={model.model_key}
                          className="clab-member-chip"
                          href={modelHrefFor(model.model_key)}
                          onClick={rememberLeaderboardOrigin}
                        >
                          <span className="clab-member-top">
                            <b>{model.name}</b>
                            <span className="clab-member-size">{fmtParamsM(model.params_m)}</span>
                            <span className="clab-member-score">
                              {score != null ? Math.round(score) : '–'}
                              {!fullCoverage && score != null ? '*' : ''}
                            </span>
                          </span>
                          <span className="clab-member-dna">{compactArchCaption(spec)}</span>
                        </a>
                      ))}
                    </div>
                    <p className="s" style={{ margin: '8px 0 0', fontSize: '0.78rem', opacity: 0.78 }}>
                      <code>*</code> Partial coverage — fewer than half of the benchmarks in at least one pillar have been scored for this model.
                    </p>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {/* Controlled Natural Ablations ("Same Lab / Same Scale Reality Checks") */}
      {liveAblations.length > 0 ? (
        <div className="clab-ablations">
          <div className="clab-ab-head">
            <span className="clab-q-kicker">Controlled Comparisons in the Live Cohort</span>
            <span className="clab-ab-sub">
              Same-lab &amp; same-scale pairs that isolate architecture (Mamba-2 vs Dense, GDN vs Dense, μP residuals, Base vs RLVR)
            </span>
          </div>
          <div className="clab-ab-grid">
            {liveAblations.map(({ pair, a, b, scoreA, scoreB, sumA, sumB }) => {
              const aLeads = scoreA != null && scoreB != null && scoreA > scoreB + 0.05;
              const bLeads = scoreA != null && scoreB != null && scoreB > scoreA + 0.05;
              return (
                <article key={pair.id} className="clab-ab-card">
                  <div className="clab-ab-top">
                    <h4 className="clab-ab-title">{pair.title}</h4>
                    <button
                      type="button"
                      className="fleetlb-pill"
                      onClick={() => onComparePair(a.model_key, b.model_key)}
                    >
                      Compare Pair →
                    </button>
                  </div>
                  <p className="clab-ab-q">{pair.question}</p>
                  <div className="clab-ab-scores">
                    <a
                      className={`clab-ab-side${aLeads ? ' is-lead' : ''}`}
                      href={modelHrefFor(a.model_key)}
                      onClick={rememberLeaderboardOrigin}
                    >
                      <span className="clab-ab-lbl">{pair.labelA}</span>
                      <span className="clab-ab-num">
                        {scoreA != null ? Math.round(scoreA) : '–'}
                        {sumA ? <small> ({sumA.readTotal}/{sumA.benchTotal})</small> : null}
                      </span>
                    </a>
                    <span className="clab-ab-vs" aria-hidden="true">vs</span>
                    <a
                      className={`clab-ab-side${bLeads ? ' is-lead' : ''}`}
                      href={modelHrefFor(b.model_key)}
                      onClick={rememberLeaderboardOrigin}
                    >
                      <span className="clab-ab-lbl">{pair.labelB}</span>
                      <span className="clab-ab-num">
                        {scoreB != null ? Math.round(scoreB) : '–'}
                        {sumB ? <small> ({sumB.readTotal}/{sumB.benchTotal})</small> : null}
                      </span>
                    </a>
                  </div>
                  <p className="clab-ab-hint">{pair.takeawayHint}</p>
                </article>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
