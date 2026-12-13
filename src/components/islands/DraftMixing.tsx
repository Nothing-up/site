// Configure the draft's mixer and positions. A pure mixer needs the attention-only pins/riddle cleared; the checkbox adds
// those clears to the same save. Signing remains Shape-only for now.

import { useEffect, useMemo, useState } from 'react';
import DraftSection, { type DraftExtra } from './DraftSection';
import MixingFields, { type MixingValue } from './MixingFields';

const PARAMS = ['mixer', 'window', 'mamba', 'deltanet', 'positions', 'rope_base'] as const;
const PURE = ['mamba2', 'deltanet', 'kda'];

function useScaffoldClear({ draft, value, version }: { draft: MixingValue; value: MixingValue; version: number }): DraftExtra {
  const [clearScaffold, setClearScaffold] = useState(false);
  useEffect(() => { setClearScaffold(PURE.includes(value.mixer)); }, [value, version]);
  const pure = PURE.includes(draft.mixer);
  const delta = useMemo(
    () => (pure && clearScaffold ? { 'optim.scaffold.heads': [], 'optim.scaffold.riddles': {} } : undefined),
    [pure, clearScaffold],
  );
  return {
    delta,
    above: pure ? (
      <label className="s flex items-center gap-2"><input type="checkbox" checked={clearScaffold} onChange={(e) => setClearScaffold(e.target.checked)} /> clear the attention-only pins and comparator riddle with this change</label>
    ) : null,
  };
}

export default function DraftMixing({ size, version, value, onSaved }: {
  size: string; version: number; value: MixingValue; onSaved: () => void;
}) {
  return <DraftSection size={size} version={version} value={value} onSaved={onSaved} params={PARAMS} prefix="model" noun="mixing"
    intro="Choose the mixer and positions. Saving validates the model; the values remain unsigned here."
    statusField useExtra={useScaffoldClear}
    Fields={MixingFields} />;
}
