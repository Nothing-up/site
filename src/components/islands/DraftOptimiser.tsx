// Configure the draft's optimiser. Saves/validates like the other parts; signing remains Shape-only.

import DraftSection from './DraftSection';
import OptimiserFields, { type OptimiserValue } from './OptimiserFields';

const PARAMS = ['name', 'lr', 'betas', 'weight_decay', 'grad_clip', 'precision', 'batch_tokens', 'muon', 'z_loss'] as const;

export default function DraftOptimiser({ size, version, value, onSaved }: {
  size: string; version: number; value: OptimiserValue; onSaved: () => void;
}) {
  return <DraftSection size={size} version={version} value={value} onSaved={onSaved} params={PARAMS} prefix="optim" noun="optimiser"
    intro="Choose the optimiser. Saving validates the model; the values remain unsigned here."
    statusField
    Fields={OptimiserFields} />;
}
