// Configure the remaining pretraining knobs: context, batch, checkpoints and readings.

import { useEffect, useMemo, useState } from 'react';
import { btnCls, fieldCls } from '@/lib/ui';
import { useApi } from '@/lib/useApi';
import { useDraftSave } from './DraftSection';

type V = { context: number; batch: number; checkpoint: number; readings: string[] };

interface EvaluatorRow {
  key: string;
  group: string;
  label: string;
}

type EvaluatorsResponse = EvaluatorRow[] | { tests?: EvaluatorRow[] };

export default function DraftTraining({ size, version, value, onSaved }: {
  size: string; version: number; value: V; onSaved: () => void;
}) {
  const base = useMemo(() => value, [value]);
  const [draft, setDraft] = useState<V>(value);
  const { msg, busy, save: saveValues } = useDraftSave(size, version, onSaved);
  const tests = useApi<EvaluatorsResponse>('/api/evaluators', 60000, true);
  const rows: EvaluatorRow[] = Array.isArray(tests.data) ? tests.data : (tests.data?.tests || []);
  useEffect(() => { setDraft(value); }, [base, version]);
  const changed = JSON.stringify(draft) !== JSON.stringify(base);
  const save = () => {
    if (!changed) return;
    void saveValues({
      'model.context': draft.context, 'optim.batch_tokens': draft.batch,
      'checkpoint.every_steps': draft.checkpoint, 'eval.evaluators': draft.readings,
    }, 'saved the training changes; signing is Shape-only for now');
  };
  return (
    <div className="grid gap-2">
      <div className="s text-muted-foreground">Context, batch, checkpoints and the readings. Data stages are edited under Text.</div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="s grid gap-1">context <input className={fieldCls('w-28')} type="number" min={256} value={draft.context} onChange={(e) => setDraft({ ...draft, context: Number(e.target.value) })} /></label>
        <label className="s grid gap-1">batch tokens <input className={fieldCls('w-32')} type="number" min={1024} value={draft.batch} onChange={(e) => setDraft({ ...draft, batch: Number(e.target.value) })} /></label>
        <label className="s grid gap-1">checkpoint every <input className={fieldCls('w-28')} type="number" min={1} value={draft.checkpoint} onChange={(e) => setDraft({ ...draft, checkpoint: Number(e.target.value) })} /></label>
      </div>
      <div className="rounded-lg border border-border/60 p-2">
        <div className="s text-muted-foreground">readings — from the Postgres test catalogue</div>
        <div className="grid gap-2 md:grid-cols-3 mt-1">
          {[...new Set(rows.map((r) => r.group))].map((g) => (
            <div key={g}>
              <div className="s text-muted-foreground">{g}</div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {rows.filter((r) => r.group === g).map((r) => {
                  const on = draft.readings.includes(r.key);
                  return <button key={r.key} type="button" aria-pressed={on} className={`text-xs rounded border px-1.5 py-0.5 ${on ? 'border-primary text-primary' : 'border-border text-muted-foreground'}`} onClick={() => setDraft({ ...draft, readings: on ? draft.readings.filter((x) => x !== r.key) : [...draft.readings, r.key] })}>{r.label}</button>;
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2">
          <button className={btnCls()} disabled={busy || !changed} onClick={save}>{busy ? 'saving…' : 'save training'}</button>
          <span className={fieldCls('ml-2')}>{msg || (changed ? 'unsaved training changes' : 'no change from the draft')}</span>
        </div>
        <button className={btnCls()} disabled={busy || !changed} onClick={save}>{busy ? 'saving…' : 'save training'}</button>
        <span className={fieldCls('flex-1')}>{msg || (changed ? 'unsaved training changes' : 'no change from the draft')}</span>
      </div>
    </div>
  );
}
