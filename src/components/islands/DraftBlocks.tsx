// Configure the draft's feed-forward and normalisation. Saves like the Shape/Depth controls; signing remains Shape-only.

import DraftSection from './DraftSection';
import BlocksFields, { type BlocksValue } from './BlocksFields';

const PARAMS = ['feed_forward', 'ffn_ratio', 'moe', 'norm', 'qk_norm', 'norm_place'] as const;

export default function DraftBlocks({ size, version, value, onSaved }: {
  size: string; version: number; value: BlocksValue; onSaved: () => void;
}) {
  return <DraftSection size={size} version={version} value={value} onSaved={onSaved} params={PARAMS} prefix="model" noun="block"
    intro="Choose the feed-forward and normalisation. Saving validates the model; the values remain unsigned here."
    Fields={BlocksFields} />;
}
