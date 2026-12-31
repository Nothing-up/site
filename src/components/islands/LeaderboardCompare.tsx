// The leaderboard's compare view (?compare=a,b,c): the models a person picked, side by side,
// one column each, with an Architectural DNA diff strip at top and benchmarks grouped cleanly
// across all 11 canonical capability & mind-science categories.
// The best reading among the picked models leads each row, and every other reading shows how far behind it sits.

import { useMemo, useState, type ReactNode } from 'react';
import type { FleetBenchmark, FleetLeaderboardEntry, FleetModel } from '@/lib/fleetBoard';
import { fmtBenchScore, fmtParamsM } from '@/lib/fleetBoard';
import {
  categoryKeyOfBenchmark,
  categoryMetaOf,
  sortBenchmarksByCategory,
  type LeaderboardCategoryKey,
} from '@/lib/leaderboardCategories';
import { characteristicsOf, traitOptionMeta } from '@/data/modelCharacteristics';
import { stageTagOfBenchmark } from '@/lib/pillarFramework';
import { evalHrefForBenchmark } from '@/lib/evalCatalog';
import { modelHrefFor, rememberLeaderboardOrigin } from '@/lib/modelSlug';

export const COMPARE_MAX = 8;

const EPS = 1e-9;

/** Whether a reading is shown as a percentage (so a gap reads in points). */
function isPercent(val: number, b: FleetBenchmark): boolean {
  if (b.better === 'lower' || b.primary_metric === 'bpb') return false;
  if (b.key === 'aa-omniscience' || b.primary_metric === 'gain' || b.primary_metric === 'question') return true;
  if (
    b.primary_metric === 'logp_lift' ||
    b.primary_metric === 'logp_shift' ||
    b.primary_metric === 'signed_delta' ||
    b.primary_metric === 'eff_rank' ||
    b.primary_metric === 'loop_area' ||
    b.primary_metric === 'ghost_ratio' ||
    b.primary_metric === 'dla' ||
    b.primary_metric === 'ratio' ||
    b.primary_metric === 'vendi' ||
    b.primary_metric === 'spread'
  ) {
    return false;
  }
  return val >= 0 && val <= 1.0001;
}

/** How far a reading sits behind the row's best, in the reading's own units. */
export function fmtGap(val: number, best: number, b: FleetBenchmark): string {
  const behind = Math.abs(best - val);
  if (behind <= EPS) return '';
  return isPercent(best, b) ? `−${(behind * 100).toFixed(1)} pts` : `${b.better === 'lower' ? '+' : '−'}${behind.toFixed(3)}`;
}

function variantTag(e: Pick<FleetLeaderboardEntry, 'base' | 'tuning'>): string {
  return [e.base, e.tuning].filter(Boolean).join(' · ') || 'base';
}

export function LeaderboardCompare({
  models,
  benches,
  best,
  lensLabel,
  onRemove,
  onClear,
  onBack,
}: {
  models: FleetModel[];
  benches: FleetBenchmark[];
  best: Map<string, Map<string, FleetLeaderboardEntry>>;
  lensLabel?: string;
  onRemove: (modelKey: string) => void;
  onClear: () => void;
  onBack: () => void;
  onOpenModel?: (modelKey: string) => void;
}) {
  const [sharedOnly, setSharedOnly] = useState(false);

  const orderedBenches = useMemo(() => sortBenchmarksByCategory(benches), [benches]);
  const modelSpecs = useMemo(() => models.map((m) => characteristicsOf(m)), [models]);

  // per test: the leading value among the picked models and who holds it (ties share it)
  const rows = useMemo(() => {
    return orderedBenches
      .map((b) => {
        const cells = models.map((m) => best.get(m.model_key)?.get(b.key) ?? null);
        const read = cells.filter((c): c is FleetLeaderboardEntry => c != null);
        let lead: number | null = null;
        for (const c of read) {
          if (lead == null || (b.better === 'lower' ? c.value < lead - EPS : c.value > lead + EPS)) lead = c.value;
        }
        const tied = read.length >= 2 && read.every((c) => Math.abs(c.value - (lead as number)) <= EPS);
        return { b, cells, readCount: read.length, lead, tied };
      })
      .filter((r) => (sharedOnly ? r.readCount === models.length : r.readCount > 0));
  }, [orderedBenches, models, best, sharedOnly]);

  const wins = useMemo(() => {
    const out = models.map(() => 0);
    for (const r of rows) {
      if (r.lead == null || r.readCount < 2 || r.tied) continue;
      r.cells.forEach((c, i) => {
        if (c && Math.abs(c.value - (r.lead as number)) <= EPS) out[i] += 1;
      });
    }
    return out;
  }, [rows, models]);

  const contested = rows.filter((r) => r.readCount >= 2).length;
  const sharedCount = useMemo(
    () => orderedBenches.filter((b) => models.every((m) => best.get(m.model_key)?.has(b.key))).length,
    [orderedBenches, models, best],
  );

  // Rows grouped in canonical 11-category order with per-category lead tallies
  const groups = useMemo(() => {
    const out = new Map<LeaderboardCategoryKey, typeof rows>();
    for (const r of rows) {
      const ck = categoryKeyOfBenchmark(r.b);
      const list = out.get(ck);
      if (list) list.push(r);
      else out.set(ck, [r]);
    }
    return [...out].map(([category, list]) => {
      const catWins = models.map(() => 0);
      let catContested = 0;
      for (const r of list) {
        if (r.lead == null || r.readCount < 2 || r.tied) continue;
        catContested += 1;
        r.cells.forEach((c, i) => {
          if (c && Math.abs(c.value - (r.lead as number)) <= EPS) catWins[i] += 1;
        });
      }
      return {
        category,
        meta: categoryMetaOf(category),
        rows: list,
        catWins,
        catContested,
      };
    });
  }, [rows, models]);

  const topWins = Math.max(0, ...wins);

  const archSpecRows: { label: string; values: string[] }[] = [
    { label: 'Mixer', values: modelSpecs.map((s) => traitOptionMeta('mixer', s.mixer).shortLabel) },
    {
      label: 'Attention',
      values: modelSpecs.map((s) =>
        s.attnLayers != null && s.layers != null
          ? `${s.attnLayers}/${s.layers}L (${traitOptionMeta('attention', s.attention).shortLabel})`
          : traitOptionMeta('attention', s.attention).shortLabel,
      ),
    },
    { label: 'Residual', values: modelSpecs.map((s) => traitOptionMeta('residual', s.residual).shortLabel) },
    {
      label: 'QK-Norm / Pos',
      values: modelSpecs.map(
        (s) => `${traitOptionMeta('qkNorm', s.qkNorm).shortLabel} · ${traitOptionMeta('posEncoding', s.posEncoding).shortLabel}`,
      ),
    },
    {
      label: 'Stage / Shape',
      values: modelSpecs.map((s) => {
        const lw = s.layers != null && s.width != null ? `${s.layers}L×${s.width}w` : traitOptionMeta('shape', s.shape).shortLabel;
        return `${traitOptionMeta('stage', s.stage).shortLabel} · ${lw}`;
      }),
    },
  ];

  return (
    <div className="bay fleetlb-detail fleetlb-compare" aria-labelledby="fleetlb-compare-heading">
      <div className="fleetlb-detail-head">
        <div>
          <div className="smallcaps">
            Compare · {models.length} models · {contested} contested tests
            {lensLabel ? ` · ${lensLabel}` : ''}
          </div>
          <h3 className="fleetlb-detail-title" id="fleetlb-compare-heading">
            {models.map((m) => m.name).join(' vs ')}
          </h3>
          <p className="s" style={{ margin: '4px 0 0', maxWidth: '80ch' }}>
            Each model’s underlying design sits above its scores so you can tell whether a gap comes from the
            architecture or the training stage. {sharedCount} of {orderedBenches.length} tests in view have readings
            for all picked models.
          </p>
        </div>
        <div className="fleetlb-compare-actions">
          <label className="fleetlb-check">
            <input type="checkbox" checked={sharedOnly} onChange={(e) => setSharedOnly(e.target.checked)} />
            Shared tests only ({sharedCount})
          </label>
          <button type="button" className="fleetlb-pill" onClick={onClear}>
            Clear picks
          </button>
          <button type="button" className="fleetlb-pill" onClick={onBack}>
            ← Back to standings
          </button>
        </div>
      </div>

      {groups.length > 1 ? (
        <div className="fleetlb-compare-tally" role="list" aria-label="Category leads summary">
          {groups.map((g) => {
            const maxW = Math.max(0, ...g.catWins);
            const leaders = maxW > 0 ? models.filter((_, i) => g.catWins[i] === maxW) : [];
            return (
              <div key={g.category} role="listitem" className="fleetlb-compare-tally-chip">
                <span className="fleetlb-pill-tag">{g.meta.roundTag}</span>
                <b>{g.meta.shortLabel}</b>
                <span className="s">
                  {leaders.length === 1
                    ? `${leaders[0].name} (${maxW}/${g.catContested})`
                    : leaders.length > 1
                      ? `Tied (${maxW}/${g.catContested})`
                      : `${g.rows.length} tests`}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}

      <div className="fleetlb-matrix-wrap">
        <table className="fleetlb-matrix fleetlb-compare-table" data-nosort>
          <thead>
            <tr>
              <th scope="col">Test / Trait</th>
              {models.map((m, i) => (
                <th key={m.model_key} scope="col" className={m.kind === 'ship' ? 'is-ship' : undefined}>
                  <div className="fleetlb-compare-col">
                    <div className="fleetlb-model-top">
                      <a
                        className="fleetlb-model-btn"
                        href={modelHrefFor(m.model_key)}
                        onClick={rememberLeaderboardOrigin}
                      >
                        {m.name}
                      </a>
                      <button
                        type="button"
                        className="fleetlb-compare-x"
                        aria-label={`Take ${m.name} out of the comparison`}
                        onClick={() => onRemove(m.model_key)}
                      >
                        ×
                      </button>
                    </div>
                    <span className="fleetlb-th-sub">
                      {m.org || '—'} · {fmtParamsM(m.params_m)}
                    </span>
                    <span className={`fleetlb-compare-wins${wins[i] > 0 && wins[i] === topWins ? ' lead' : ''}`}>
                      {wins[i]} {wins[i] === 1 ? 'lead' : 'leads'} of {contested}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="fleetlb-compare-cat">
              <th scope="rowgroup" colSpan={1 + models.length}>
                <span className="fleetlb-compare-cat-bar">
                  <span>
                    <span className="fleetlb-pill-tag">DNA</span> Architecture &amp; Training Characteristics
                  </span>
                </span>
              </th>
            </tr>
            {archSpecRows.map((row) => {
              const differs = new Set(row.values).size > 1;
              return (
                <tr key={row.label} className={differs ? 'fleetlb-compare-diff' : undefined}>
                  <td>
                    <span className="fleetlb-compare-trait-lbl">{row.label}</span>
                    {differs ? <span className="fleetlb-diff-dot" title="Differs across compared models">diff</span> : null}
                  </td>
                  {row.values.map((val, idx) => (
                    <td key={models[idx].model_key} className="fleetlb-compare-trait-val">
                      {val}
                    </td>
                  ))}
                </tr>
              );
            })}

            {groups.length === 0 ? (
              <tr>
                <td colSpan={1 + models.length} className="empty">
                  {sharedOnly
                    ? 'No test in view has a reading for every model here. Untick "Shared tests only".'
                    : 'None of these models has a reading on the tests in view. Try another lens or category.'}
                </td>
              </tr>
            ) : (
              groups.map((g) => (
                <CategoryRows
                  key={g.category}
                  roundTag={g.meta.roundTag}
                  label={g.meta.label}
                  tally={
                    g.catContested > 0
                      ? models.map((m, i) => `${m.name}: ${g.catWins[i]}`).join(' · ')
                      : undefined
                  }
                  span={1 + models.length}
                >
                  {g.rows.map(({ b, cells, lead, readCount, tied }) => {
                    const stageTag = stageTagOfBenchmark(b);
                    return (
                      <tr key={b.key}>
                        <td>
                          <div className="fleetlb-model-cell">
                            <div className="fleetlb-model-top">
                              <a
                                className="fleetlb-eval-link"
                                href={evalHrefForBenchmark(b.key)}
                                title={`How ${b.name} works & source code`}
                              >
                                <b>{b.name}</b>
                              </a>
                              <span className={`fleetlb-stage-tag is-${stageTag}`}>
                                {stageTag === 'pretrain' ? 'Base' : 'Post'}
                              </span>
                            </div>
                            <span className="fleetlb-model-sub">
                              {b.better === 'lower' ? '↓ lower is better' : '↑ higher is better'} · {b.publisher}
                            </span>
                          </div>
                        </td>
                        {cells.map((c, i) => {
                          if (!c) {
                            return (
                              <td key={models[i].model_key} className="num empty">
                                not read
                              </td>
                            );
                          }
                          const isLead = lead != null && readCount >= 2 && !tied && Math.abs(c.value - lead) <= EPS;
                          const gap = lead != null && !isLead && !tied && readCount >= 2 ? fmtGap(c.value, lead, b) : '';
                          const mark = gap || (isLead ? 'leads' : tied ? 'tied' : '');
                          return (
                            <td key={models[i].model_key} className={`num${isLead ? ' lead' : ''}`}>
                              <div className="fleetlb-compare-cell">
                                <span>{fmtBenchScore(c.value, b)}</span>
                                <span className="fleetlb-th-sub">
                                  {mark}
                                  {mark ? ' · ' : ''}
                                  {variantTag(c)}
                                  {c.se != null ? ` · ±${c.se.toFixed(3)}` : ''}
                                </span>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </CategoryRows>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CategoryRows({
  roundTag,
  label,
  tally,
  span,
  children,
}: {
  roundTag: string;
  label: string;
  tally?: string;
  span: number;
  children: ReactNode;
}) {
  return (
    <>
      <tr className="fleetlb-compare-cat">
        <th scope="rowgroup" colSpan={span}>
          <span className="fleetlb-compare-cat-bar">
            <span>
              <span className="fleetlb-pill-tag">{roundTag}</span> {label}
            </span>
            {tally ? <span className="fleetlb-compare-cat-tally">{tally}</span> : null}
          </span>
        </th>
      </tr>
      {children}
    </>
  );
}

/** The picked models along the bottom of the board, with the button that opens the comparison. */
export function CompareTray({
  models,
  onRemove,
  onClear,
  onCompare,
  comparing,
}: {
  models: FleetModel[];
  onRemove: (modelKey: string) => void;
  onClear: () => void;
  onCompare: () => void;
  comparing: boolean;
}) {
  if (!models.length) return null;
  return (
    <div className="fleetlb-tray" role="region" aria-label="Models picked to compare">
      <span className="fleetlb-bar-label">Compare</span>
      <ul className="fleetlb-tray-list">
        {models.map((m) => (
          <li key={m.model_key} className="fleetlb-tray-chip">
            {m.name} <span className="s">{fmtParamsM(m.params_m)}</span>
            <button type="button" className="fleetlb-compare-x" aria-label={`Take ${m.name} out of the comparison`} onClick={() => onRemove(m.model_key)}>
              ×
            </button>
          </li>
        ))}
      </ul>
      <span className="s fleetlb-tray-note">
        {models.length < 2 ? 'Pick one more to compare' : models.length >= COMPARE_MAX ? `${COMPARE_MAX} is the maximum` : `Up to ${COMPARE_MAX} models`}
      </span>
      <button type="button" className="fleetlb-pill" onClick={onClear}>
        Clear
      </button>
      <button type="button" className="fleetlb-pill active" disabled={models.length < 2 || comparing} onClick={onCompare}>
        {comparing ? 'Comparing' : `Compare ${models.length}`}
      </button>
    </div>
  );
}
