// The scaffold's strength and timing, plus the teaching switches that stay off in the base.

import { fieldCls } from '@/lib/ui';
import HelpTip from './HelpTip';

export type TeachingValue = {
  weight: number;
  hold: number;
  fade: number;
  release: number | null;
  floor: number | null;
  heads: unknown;
  riddles: unknown;
  sample: unknown;
  probes: unknown;
  teacher: unknown;
  align: unknown;
  copy_weight: unknown;
  seeded_from: string | null;
  transplant: unknown;
};

export default function TeachingFields({ value, onChange }: {
  value: TeachingValue; onChange: (param: string, value: unknown) => void;
}) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))' }}>
      <label className="s grid gap-1"><span>pull weight
        <HelpTip label="What the pull weight does">
          <b>How hard the scaffold pulls</b><br />
          1.0 is signed. The no-pull arm read 0.025 better on the books but formed no Nevermore (0.036 against 0.166)
          and lost the comparator; the base keeps the pull. No new arm.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0} max={10} step={0.1} value={value.weight ?? 1} onChange={(e) => onChange('optim.scaffold.weight', Number(e.target.value))} />
      </label>
      <label className="s grid gap-1"><span>hold
        <HelpTip label="What hold means">
          <b>The share of the voyage held at full weight</b><br />
          0.1 is the base: the pull is held for the first tenth, then fades. No 300k arm has read another hold; it is a
          timing choice, not a queued base arm.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0} max={1} step={0.05} value={value.hold ?? 0.1} onChange={(e) => onChange('optim.scaffold.hold', Number(e.target.value))} />
      </label>
      <label className="s grid gap-1"><span>fade
        <HelpTip label="What fade means">
          <b>The share over which the pull fades</b><br />
          0.6 is the base: after the hold, the pull falls over 60% of the voyage. No 300k arm has read another fade; it is a
          timing choice.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0} max={1} step={0.05} value={value.fade ?? 0.6} onChange={(e) => onChange('optim.scaffold.fade', Number(e.target.value))} />
      </label>
      <label className="s grid gap-1"><span>release
        <HelpTip label="What release means">
          <b>When the pins are released</b><br />
          The base leaves it unwritten: the pins are never released. The release pair and the held-pull arm both lost the
          comparator; leave it unwritten.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0} max={1} step={0.05} placeholder="never" value={value.release ?? ''} onChange={(e) => onChange('optim.scaffold.release', e.target.value === '' ? null : Number(e.target.value))} />
      </label>
      <label className="s grid gap-1"><span>floor
        <HelpTip label="What the floor means">
          <b>A floor under the pull</b><br />
          The standard has none; the pull can fade to zero. No arm has read a floor.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0} max={1} step={0.05} placeholder="none" value={value.floor ?? ''} onChange={(e) => onChange('optim.scaffold.floor', e.target.value === '' ? null : Number(e.target.value))} />
      </label>
      <div className="s col-span-full mt-1"><b>The four pins and the riddle</b></div>
      <div className="s col-span-full rounded border border-border p-2 text-muted-foreground">
        previous-word L0H0 · delimiter L0H1 · induction L2H0 · duplicate-word L2H1; comparator riddle at L1H1.
        <HelpTip label="What the pins and riddle do">
          <b>The hand-built pull</b><br />
          The four pins are the only thing that forms the Nevermore at this size; Falcon alignment and adaptive matching
          both fail to replace them. HM2, CD1 and CD2 are queued as their one test (positions 66–68); the base keeps the four
          pins and the comparator riddle.
        </HelpTip>
      </div>
      <details className="col-span-full">
        <summary className="s cursor-pointer">advanced teaching — teacher, alignment, copy pull, seeding, transplant</summary>
        <div className="s text-muted-foreground mt-1">
          All off in the base: no teacher, no alignment, no copy pull, seeded from nothing, no transplant. The alignment
          family lost the books and destroyed the Nevermore at this size; HM2/CD1/CD2 are the remaining circuit tests.
        </div>
      </details>
    </div>
  );
}
