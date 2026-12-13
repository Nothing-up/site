// Configure the draft's schedule. Saves/validates like the other parts; signing remains Shape-only.

import DraftSection from './DraftSection';
import ScheduleFields, { type ScheduleValue } from './ScheduleFields';

const PARAMS = ['schedule', 'warmup_steps', 'min_lr_ratio', 'cooldown'] as const;

export default function DraftSchedule({ size, version, value, onSaved }: {
  size: string; version: number; value: ScheduleValue; onSaved: () => void;
}) {
  return <DraftSection size={size} version={version} value={value} onSaved={onSaved} params={PARAMS} prefix="optim" noun="schedule"
    intro="Choose the schedule. Saving validates the model; the values remain unsigned here."
    statusField
    Fields={ScheduleFields} />;
}
