// The leaderboard's compare view (/leaderboard?compare=a,b,c, 10 December): the models a person picked, side by side,
// one column each, with the tests down the side in their categories. The best reading among the picked models leads
// each row, and every other reading shows how far behind it sits. The suite filter above still narrows the tests.

import { useMemo, useState, type ReactNode } from 'react';
import type { FleetBenchmark, FleetLeaderboardEntry, FleetModel } from './FleetLeaderboard';
import { fmtBenchScore, fmtParamsM } from './FleetLeaderboard';

export const COMPARE_MAX = 8;

const CATEGORY_LABELS: Record<string, string> = {
  reasoning: 'Reasoning & Maths',
  knowledge: 'Knowledge',
  restraint: 'Calibration & Restraint',
  tool_calling: 'Tool Calling & Agents',
  instruction_following: 'Instruction Following',
  safety: 'Safety (AA Index)',
  coding: 'Coding',
  needle: 'Long Context',
  linguistics: 'Linguistics',
  language_modeling: 'Language Modelling',
  au_domain: 'Australian Domain',
};

const EPS = 1e-9;

/** Whether a reading is shown as a percentage (so a gap reads in points). */
function isPercent(val: number, b: FleetBenchmark): boolean {
  if (b.better === 'lower' || b.primary_metric === 'bpb') return false;
  if (b.key === 'aa-omniscience' || b.primary_metric === 'gain' || b.primary_metric === 'question') return true;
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
  onRemove,
  onClear,
  onBack,
  onOpenModel,
}: {
  models: FleetModel[];
  benches: FleetBenchmark[];
  best: Map<string, Map<string, FleetLeaderboardEntry>>;
  onRemove: (modelKey: string) => void;
  onClear: () => void;
  onBack: () => void;
  onOpenModel: (modelKey: string) => void;
}) {
  const [sharedOnly, setSharedOnly] = useState(false);

  // per test: the leading value among the picked models and who holds it (ties share it)
  const rows = useMemo(() => {
    return benches
      .map((b) => {
        const cells = models.map((m) => best.get(m.model_key)?.get(b.key) ?? null);
        const read = cells.filter((c): c is FleetLeaderboardEntry => c != null);
        let lead: number | null = null;
        for (const c of read) {
          if (lead == null || (b.better === 'lower' ? c.value < lead - EPS : c.value > lead + EPS)) lead = c.value;
        }
        // every reading level with the lead: nobody leads the row
        const tied = read.length >= 2 && read.every((c) => Math.abs(c.value - (lead as number)) <= EPS);
        return { b, cells, readCount: read.length, lead, tied };
      })
      .filter((r) => (sharedOnly ? r.readCount === models.length : r.readCount > 0));
  }, [benches, models, best, sharedOnly]);

  const wins = useMemo(() => {
    const out = models.map(() => 0);
    for (const r of rows) {
      // a row only counts as a win when at least two picked models were read on it
      if (r.lead == null || r.readCount < 2 || r.tied) continue;
      r.cells.forEach((c, i) => {
        if (c && Math.abs(c.value - (r.lead as number)) <= EPS) out[i] += 1;
      });
    }
    return out;
  }, [rows, models]);

  const contested = rows.filter((r) => r.readCount >= 2).length;
  const sharedCount = useMemo(
    () => benches.filter((b) => models.every((m) => best.get(m.model_key)?.has(b.key))).length,
    [benches, models, best],
  );

  // the rows in their categories, each category where its first test comes
  const groups = useMemo(() => {
    const out = new Map<string, typeof rows>();
    for (const r of rows) {
      const list = out.get(r.b.category);
      if (list) list.push(r);
      else out.set(r.b.category, [r]);
    }
    return [...out].map(([category, list]) => ({ category, rows: list }));
  }, [rows]);

  const topWins = Math.max(0, ...wins);

  return (
    <div className="bay fleetlb-detail fleetlb-compare" aria-labelledby="fleetlb-compare-heading">
      <div className="fleetlb-detail-head">
        <div>
          <div className="smallcaps">Compare · {models.length} models · {contested} tests with two or more readings</div>
          <h3 className="fleetlb-detail-title" id="fleetlb-compare-heading">
            {models.map((m) => m.name).join(' vs ')}
          </h3>
          <p className="s" style={{ margin: '4px 0 0', maxWidth: '80ch' }}>
            Each model's best variant on each test. The lead among these models is marked; the others show how far behind
            it they sit. {sharedCount} of {benches.length} tests in view have a reading for every model here.
          </p>
        </div>
        <div className="fleetlb-compare-actions">
          <label className="fleetlb-check">
            <input type="checkbox" checked={sharedOnly} onChange={(e) => setSharedOnly(e.target.checked)} />
            Only tests every model has read
          </label>
          <button type="button" className="fleetlb-pill" onClick={onClear}>
            Clear picks
          </button>
          <button type="button" className="fleetlb-pill" onClick={onBack}>
            ← Back to matrix
          </button>
        </div>
      </div>

      <div className="fleetlb-matrix-wrap">
        <table className="fleetlb-matrix fleetlb-compare-table" data-nosort>
          <thead>
            <tr>
              <th scope="col">Test</th>
              {models.map((m, i) => (
                <th key={m.model_key} scope="col" className={m.kind === 'ship' ? 'is-ship' : undefined}>
                  <div className="fleetlb-compare-col">
                    <div className="fleetlb-model-top">
                      <button type="button" className="fleetlb-model-btn" onClick={() => onOpenModel(m.model_key)}>
                        {m.name}
                      </button>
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
                      {m.kind === 'ship' && (m.org || '').trim().toLowerCase() !== 'nothing up' ? ' · Nothing Up' : ''}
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
            {groups.length === 0 ? (
              <tr>
                <td colSpan={1 + models.length} className="empty">
                  {sharedOnly
                    ? 'No test in view has a reading for every model here. Untick "Only tests every model has read".'
                    : 'None of these models has a reading on the tests in view. Try another suite.'}
                </td>
              </tr>
            ) : (
              groups.map((g) => (
                <CategoryRows key={g.category} label={CATEGORY_LABELS[g.category] || g.category} span={1 + models.length}>
                  {g.rows.map(({ b, cells, lead, readCount, tied }) => (
                    <tr key={b.key}>
                      <td>
                        <div className="fleetlb-model-cell">
                          <b>{b.name}</b>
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
                  ))}
                </CategoryRows>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CategoryRows({ label, span, children }: { label: string; span: number; children: ReactNode }) {
  return (
    <>
      <tr className="fleetlb-compare-cat">
        <th scope="rowgroup" colSpan={span}>
          {label}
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
        {models.length < 2 ? 'pick one more to compare' : models.length >= COMPARE_MAX ? `${COMPARE_MAX} is the most` : `up to ${COMPARE_MAX}`}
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
