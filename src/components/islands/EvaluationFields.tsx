// The Marks → Evaluation settings: held-out sets, full and light readings, and checkpoints. These are measurement
// settings, not model interventions, so they add no training voyage.

import { fieldCls } from '@/lib/ui';
import HelpTip from './HelpTip';

export type EvaluationValue = {
  sets: string[];
  every_steps: number;
  evaluators: string[];
  light: { every_steps?: number; evaluators?: string[] } | null;
  options: unknown;
  targets: unknown;
  offline: unknown;
  checkpoint_every_steps: number;
};

const EVALUATORS = ['ce_bpb', 'discovery', 'logic', 'stars', 'nevermore', 'cards', 'shapes', 'pips', 'soundings'];

export default function EvaluationFields({ value, onChange }: {
  value: EvaluationValue; onChange: (param: string, value: unknown) => void;
}) {
  const full = value.evaluators || [];
  const light = value.light?.evaluators || [];
  const toggle = (kind: 'full' | 'light', name: string) => {
    const list = kind === 'full' ? full : light;
    const next = list.includes(name) ? list.filter((x) => x !== name) : [...list, name];
    if (kind === 'full') onChange('eval.evaluators', next);
    else onChange('eval.light', { ...(value.light || {}), evaluators: next });
  };
  return (
    <div className="grid gap-2">
      <div style={{ display: 'grid', gap: '0.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))' }}>
        <label className="s grid gap-1"><span>held-out sets
          <HelpTip label="What the held-out sets are">
            <b>The books the ship never reads</b><br />
            The hole-card lists are evaluation material; they are excluded from the recipe so the books cannot contaminate
            the measurement. There is no voyage for a measurement set.
          </HelpTip>
        </span>
          <input className={fieldCls('w-full')} value={(value.sets || []).join(', ')} onChange={(e) => onChange('eval.sets', e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} />
        </label>
        <label className="s grid gap-1"><span>full reading every
          <HelpTip label="What the full reading cadence is">
            <b>Steps between full evaluations</b><br />
            640 at the 300k. The full set reads all nine evaluators; the light set runs more often. This is a measurement
            cost, not a model choice.
          </HelpTip>
        </span>
          <input className={fieldCls('w-full')} type="number" min={1} value={value.every_steps ?? 640} onChange={(e) => onChange('eval.every_steps', Math.max(1, Math.round(Number(e.target.value) || 640)))} />
        </label>
        <label className="s grid gap-1"><span>checkpoint every
          <HelpTip label="What checkpoints are for">
            <b>Saved weights for later readings</b><br />
            640 at the 300k. An evaluator in <b>offline</b> is scored from these saved weights rather than during the run.
          </HelpTip>
        </span>
          <input className={fieldCls('w-full')} type="number" min={1} value={value.checkpoint_every_steps ?? 640} onChange={(e) => onChange('checkpoint.every_steps', Math.max(1, Math.round(Number(e.target.value) || 640)))} />
        </label>
        <label className="s grid gap-1"><span>light reading every
          <HelpTip label="What the light reading is">
            <b>The quick readings between full ones</b><br />
            64 at the 300k: stars, Nevermore, cards, logic, shapes and pips. It is the cheap check that a card is forming,
            not the full verdict.
          </HelpTip>
        </span>
          <input className={fieldCls('w-full')} type="number" min={1} value={value.light?.every_steps ?? 64} onChange={(e) => onChange('eval.light', { ...(value.light || {}), every_steps: Math.max(1, Math.round(Number(e.target.value) || 64)) })} />
        </label>
      </div>
      <div className="s mt-1"><b>Full evaluators</b></div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {EVALUATORS.map((v) => <label key={v} className="s flex items-center gap-1"><input type="checkbox" checked={full.includes(v)} onChange={() => toggle('full', v)} />{v}</label>)}
      </div>
      <div className="s mt-1"><b>Light evaluators</b></div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {EVALUATORS.map((v) => <label key={v} className="s flex items-center gap-1"><input type="checkbox" checked={light.includes(v)} onChange={() => toggle('light', v)} />{v}</label>)}
      </div>
      <details className="s">
        <summary className="cursor-pointer">advanced evaluation — options, targets, offline</summary>
        <div className="text-muted-foreground mt-1">All unwritten in the base. Options configure individual evaluators; targets are the marks a ship is judged against; offline lists evaluators scored later from saved weights. None changes the model, so none is a training voyage.</div>
      </details>
    </div>
  );
}
