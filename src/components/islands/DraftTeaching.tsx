// Configure the draft's scaffold strength/timing. Saves/validates; signing remains Shape-only.

import DraftSection from './DraftSection';
import TeachingFields, { type TeachingValue } from './TeachingFields';

const PARAMS = ['weight', 'hold', 'fade', 'release', 'floor'] as const;

export default function DraftTeaching({ size, version, value, onSaved }: {
  size: string; version: number; value: TeachingValue; onSaved: () => void;
}) {
  return <DraftSection size={size} version={version} value={value} onSaved={onSaved} params={PARAMS} prefix="optim.scaffold" noun="teaching"
    intro="Choose the pull's strength and timing. Saving validates the model; the values remain unsigned here."
    statusField
    Fields={TeachingFields} />;
}
