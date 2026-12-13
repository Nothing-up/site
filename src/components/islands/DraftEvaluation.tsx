// Configure the draft's evaluation settings. Saves/validates; signing remains Shape-only.

import { useMemo } from 'react';
import DraftSection, { type DraftExtra } from './DraftSection';
import EvaluationFields, { type EvaluationValue } from './EvaluationFields';

const PARAMS = ['sets', 'every_steps', 'evaluators', 'light'] as const;

// The checkpoint cadence is not an `eval.*` key: it is the row `checkpoint.every_steps`, read from the value's
// `checkpoint_every_steps`.
function useCheckpointRow({ draft, base }: { draft: EvaluationValue; base: EvaluationValue }): DraftExtra {
  const delta = useMemo(
    () => (draft.checkpoint_every_steps !== base.checkpoint_every_steps ? { 'checkpoint.every_steps': draft.checkpoint_every_steps } : undefined),
    [draft, base],
  );
  return { delta };
}

export default function DraftEvaluation({ size, version, value, onSaved }: {
  size: string; version: number; value: EvaluationValue; onSaved: () => void;
}) {
  return <DraftSection size={size} version={version} value={value} onSaved={onSaved} params={PARAMS} prefix="eval" noun="evaluation"
    intro="Choose the evaluation. Saving validates the model; the values remain unsigned here. This adds no training voyage."
    statusField useExtra={useCheckpointRow}
    // 18 November: the checkpoint field's change landed on `every_steps` (the segment after the dot), the
    // evaluation cadence, and the checkpoint input never moved; it now edits `checkpoint_every_steps`.
    keyOfParam={(param) => (param === 'checkpoint.every_steps' ? 'checkpoint_every_steps' : param.split('.')[1])}
    Fields={EvaluationFields} />;
}
