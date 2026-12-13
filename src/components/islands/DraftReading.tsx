// Configure the draft's reading. Saves/validates like the other parts; signing remains Shape-only.

import DraftSection from './DraftSection';
import ReadingFields, { type ReadingValue } from './ReadingFields';

const PARAMS = ['recipe', 'passes', 'order', 'clean', 'refuse', 'opt_in', 'stages'] as const;

export default function DraftReading({ size, version, value, onSaved }: {
  size: string; version: number; value: ReadingValue; onSaved: () => void;
}) {
  return <DraftSection size={size} version={version} value={value} onSaved={onSaved} params={PARAMS} prefix="data" noun="reading"
    intro="Choose what the ship reads. Saving validates the model; the values remain unsigned here."
    statusField fieldProps={({ size: preset }) => ({ preset })}
    Fields={ReadingFields} />;
}
