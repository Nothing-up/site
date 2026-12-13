// The schedule: cosine, constant or warm-up-stable-decay, plus warmup, the floor and WSD's cooldown.

import { fieldCls, selectCls } from '@/lib/ui';
import HelpTip from './HelpTip';
import { Select } from '@/components/ui/select';

export type ScheduleValue = {
  schedule: string;
  warmup_steps: number;
  min_lr_ratio: number;
  cooldown: number | null;
};

export default function ScheduleFields({ value, onChange }: {
  value: ScheduleValue; onChange: (param: string, value: unknown) => void;
}) {
  const wsd = value.schedule === 'wsd';
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))' }}>
      <label className="s grid gap-1"><span>schedule
        <HelpTip label="What the schedules do">
          <b>The rate's course</b><br />
          <b>cosine</b> is signed. <b>wsd</b> warms up, holds, then cools; <span className="mono">juice-wsd@c2</span> read
          1.8020 (+0.0204) on one seed, so its second seed is queued (positions 64–65). <b>constant</b> has no 300k arm.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.schedule || 'cosine'} onChange={(e) => onChange('optim.schedule', e.target.value)}>
          <option value="cosine">cosine</option><option value="wsd">warm-up, hold, cool (wsd)</option><option value="constant">constant</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>warmup steps
        <HelpTip label="What warmup does">
          <b>Steps the rate climbs for</b><br />
          100 is the base; the content ships also use 100. No 300k voyage has read another warmup, so this is a tuning choice,
          not a queued base arm.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0} max={100000} value={value.warmup_steps ?? 100} onChange={(e) => onChange('optim.warmup_steps', Math.max(0, Math.round(Number(e.target.value) || 0)))} />
      </label>
      <label className="s grid gap-1"><span>minimum rate
        <HelpTip label="What the minimum rate is">
          <b>The rate it settles at, as a share of the peak</b><br />
          0.1 is signed. Cosine runs down to it; WSD holds the peak and spends its cooldown reaching the floor. No new arm.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0} max={1} step={0.01} value={value.min_lr_ratio ?? 0.1} onChange={(e) => onChange('optim.min_lr_ratio', Number(e.target.value))} />
      </label>
      <label className="s grid gap-1"><span>cooldown share
        <HelpTip label="What cooldown does">
          <b>WSD's last share of the voyage</b><br />
          Only WSD uses it: the cooldown arm spends 0.2 of the run bringing the rate down. It has no meaning under cosine
          or constant; the base leaves it unwritten.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0} max={1} step={0.05} placeholder="unwritten" disabled={!wsd} value={value.cooldown ?? ''} onChange={(e) => onChange('optim.cooldown', e.target.value === '' ? null : Number(e.target.value))} />
      </label>
    </div>
  );
}
