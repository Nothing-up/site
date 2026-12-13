// Configure the values of a draft (15 November): the same Shape controls as the arm designer, written to the draft
// itself instead of an arm delta. Saving runs the server's validation first; every changed value loses its signature,
// and the values are signed one by one below.

import { useEffect, useState } from 'react';
import DraftSection, { type DraftExtra } from './DraftSection';
import ShapeFields, { type ShapeValue } from './ShapeFields';

const PARAMS = ['layers', 'width', 'heads', 'kv_heads', 'head_dim', 'context', 'stretch', 'backend', 'layout', 'ffn_layout'] as const;

// the values edited since the last save: they are unsigned until saved and signed
function useDirty({ value, version }: { value: ShapeValue; version: number }): DraftExtra {
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  useEffect(() => { setDirty(new Set()); }, [value, version]);
  return {
    onEdit: (param) => setDirty((prev) => new Set(prev).add(param)),
    onSaved: () => setDirty(new Set()),
    below: dirty.size ? <div className="s text-muted-foreground">Unsigned until saved and signed: {[...dirty].join(', ')}</div> : null,
  };
}

// 18 November: this part read `draft['model.layers']` (a key ShapeValue does not have), so no edit ever showed as a
// change and Save stayed disabled; it reads the plain keys like every other part now.
export default function DraftShape({ size, version, shape, onSaved }: {
  size: string; version: number; shape: ShapeValue; onSaved: () => void;
}) {
  return <DraftSection size={size} version={version} value={shape} onSaved={onSaved} params={PARAMS} prefix="model" noun="shape"
    intro="Change the draft's shape. Saving validates the whole model first; a changed value loses its signature, then you sign each value below."
    useExtra={useDirty} problemsInFields
    fieldProps={({ problems }) => ({ errors: problems, showLayout: false })}
    savedMsg={(n) => `saved ${n} value${n === 1 ? '' : 's'}; they are unsigned until you sign them below`}
    Fields={ShapeFields} />;
}
