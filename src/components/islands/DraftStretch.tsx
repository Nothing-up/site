// Configure the late context stretch. It is a training schedule, not a hull property; the key stays model.stretch.

import { useEffect, useMemo, useState } from 'react';
import { btnCls, fieldCls, selectCls } from '@/lib/ui';
import { useDraftSave } from './DraftSection';
import { Select } from '@/components/ui/select';

type Stretch = { to: number; at: number } | null;

export default function DraftStretch({ size, version, value, context, onSaved }: {
  size: string; version: number; value: unknown; context: number; onSaved: () => void;
}) {
  const base = useMemo<Stretch>(() => {
    if (!value || typeof value !== 'object') return null;
    const v = value as { to?: unknown; at?: unknown };
    return { to: Number(v.to), at: Number(v.at) };
  }, [value]);
  const [draft, setDraft] = useState<Stretch>(base);
  const { msg, busy, save: saveValues } = useDraftSave(size, version, onSaved);
  useEffect(() => { setDraft(base); }, [base, version]);
  const mode = !draft ? 'none' : draft.to === context * 2 && draft.at === 0.8 ? '2x'
    : draft.to === context * 4 && draft.at === 0.8 ? '4x' : 'custom';
  const changed = JSON.stringify(draft) !== JSON.stringify(base);
  const save = () => { if (changed) void saveValues({ 'model.stretch': draft }, 'saved the stretch; signing is Shape-only for now'); };
  return (
    <div className="grid gap-2">
      <div className="s text-muted-foreground">A late context stretch is a training schedule: train at the base window, lengthen it for the last part of the voyage.</div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="s grid gap-1">stretch
          <Select className={selectCls('w-44')} value={mode} onChange={(e) => {
            if (e.target.value === 'none') setDraft(null);
            else if (e.target.value === '2x') setDraft({ to: context * 2, at: 0.8 });
            else if (e.target.value === '4x') setDraft({ to: context * 4, at: 0.8 });
            else setDraft({ to: draft?.to ?? context * 2, at: draft?.at ?? 0.8 });
          }}>
            <option value="none">none</option><option value="2x">2× at 80%</option><option value="4x">4× at 80%</option><option value="custom">custom</option>
          </Select>
        </label>
        {mode === 'custom' ? <>
          <label className="s grid gap-1">to <input className={fieldCls('w-24')} type="number" min={context + 1} value={draft?.to ?? context * 2} onChange={(e) => setDraft({ to: Number(e.target.value), at: draft?.at ?? 0.8 })} /></label>
          <label className="s grid gap-1">at <input className={fieldCls('w-20')} type="number" min={0} max={0.99} step={0.05} value={draft?.at ?? 0.8} onChange={(e) => setDraft({ to: draft?.to ?? context * 2, at: Number(e.target.value) })} /></label>
          <span className="s text-muted-foreground">a fraction of the voyage, 0 to under 1</span>
        </> : null}
        <button className={btnCls()} disabled={busy || !changed} onClick={save}>{busy ? 'saving…' : 'save stretch'}</button>
        <span className={fieldCls('flex-1')}>{msg || (changed ? 'unsaved stretch change' : 'no change from the draft')}</span>
      </div>
    </div>
  );
}
