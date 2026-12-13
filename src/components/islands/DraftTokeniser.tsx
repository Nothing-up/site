// Configure the draft's tokeniser. Saves/validates like the other parts; signing remains Shape-only.

import DraftSection from './DraftSection';
import TokeniserFields, { type TokeniserValue } from './TokeniserFields';

const PARAMS = ['kind', 'vocab', 'byte_fallback', 'train_on', 'symbols'] as const;

export default function DraftTokeniser({ size, version, value, onSaved }: {
  size: string; version: number; value: TokeniserValue; onSaved: () => void;
}) {
  return <DraftSection size={size} version={version} value={value} onSaved={onSaved} params={PARAMS} prefix="tokeniser" noun="tokeniser"
    intro="Choose the tokeniser. Saving validates the model; the values remain unsigned here."
    statusField
    Fields={TokeniserFields} />;
}
