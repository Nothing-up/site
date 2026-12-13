// Configure the draft's Depth tools. The values save like the Shape's; signing remains Shape-only for now.

import DraftSection from './DraftSection';
import DepthFields, { type DepthValue } from './DepthFields';

const PARAMS = ['loop', 'value_residual', 'unet_skips', 'share'] as const;

export default function DraftDepth({ size, version, value, onSaved }: {
  size: string; version: number; value: DepthValue; onSaved: () => void;
}) {
  return <DraftSection size={size} version={version} value={value} onSaved={onSaved} params={PARAMS} prefix="model" noun="depth"
    intro="Choose the depth tools. Saving validates the model; the values remain unsigned here."
    Fields={DepthFields} />;
}
