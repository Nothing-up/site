// Collapsible 4-Pillar Pretraining vs. Post-Training & Backfire Guide.
// Keeps the main leaderboard clean and calm while giving 1-click access to the full rubric
// explaining why English, Knowledge, Skills, and Character are judged differently on Base vs Post-Trained models.

import { EVAL_LENSES, PILLARS, type EvalLens } from '@/lib/pillarFramework';

export interface PillarFrameworkDrawerProps {
  open: boolean;
  activeLens: EvalLens;
  onSelectLens: (lens: EvalLens) => void;
  onClose: () => void;
}

export default function PillarFrameworkDrawer({
  open,
  activeLens,
  onSelectLens,
  onClose,
}: PillarFrameworkDrawerProps) {
  if (!open) return null;

  return (
    <section className="pguide" aria-label="4-Pillar Pretraining vs Post-Training Evaluation Guide">
      <div className="pguide-head">
        <div>
          <span className="pguide-kicker">How to Read Base vs. Post-Trained Models</span>
          <h3 className="pguide-title">The 4-Pillar Pretraining vs. Post-Training Rubric</h3>
        </div>
        <div className="pguide-actions">
          <div className="pguide-lens-row" role="group" aria-label="Switch evaluation lens">
            {EVAL_LENSES.map((l) => (
              <button
                key={l.key}
                type="button"
                className={`fleetlb-pill${activeLens === l.key ? ' active' : ''}`}
                aria-pressed={activeLens === l.key}
                onClick={() => onSelectLens(l.key)}
              >
                {l.shortLabel}
              </button>
            ))}
          </div>
          <button type="button" className="fleetlb-pill" onClick={onClose} aria-label="Close evaluation guide">
            Hide guide ×
          </button>
        </div>
      </div>

      <div className="pguide-table-wrap" role="region" aria-label="Four pillar pretraining matrix" tabIndex={0}>
        <table className="pguide-table" data-nosort>
          <thead>
            <tr>
              <th>Pillar</th>
              <th>Must Come From Pretraining (Judge Base Here)</th>
              <th>Seeded in Pretraining, Amplified in Post-Training</th>
              <th>Leave Mostly for Post-Training (Ignore on Base)</th>
              <th className="is-danger">Post-Training Backfire Zone (Danger!)</th>
            </tr>
          </thead>
          <tbody>
            {PILLARS.map((p) => (
              <tr key={p.key}>
                <th scope="row">{p.label}</th>
                <td>{p.mustPretrain}</td>
                <td>{p.seededAmplified}</td>
                <td>{p.leavePosttrain}</td>
                <td className="is-danger">{p.backfireZone}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
