// One part of a charter draft, configured and saved (18 November: eleven Draft*.tsx files were this component
// copied, one per part; they are thin wrappers over it now). The part's Fields component edits a copy of its
// value; each changed key becomes a charter row (`${prefix}.${key}`), the server validates the delta after a
// short pause, and Save writes the delta to the draft. Signing stays Shape-only for now.
//
// DraftPostTraining, DraftStretch and DraftTraining save a different object, with no validation, so they keep
// their own bodies and share only `useDraftSave`.

import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import { btnCls, fieldCls } from '@/lib/ui';
import { postJSON } from '@/lib/format';

/** busy and msg, and a save that posts `values` to the draft and says what happened. */
export function useDraftSave(size: string, version: number, onSaved: () => void) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (values: Record<string, unknown>, saved: string, then?: () => void) => {
    setBusy(true); setMsg(null);
    try {
      await postJSON('/api/charter/values', { size, version, values });
      setMsg(saved);
      then?.();
      onSaved();
    } catch (e: unknown) { setMsg(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return { msg, busy, save };
}

/** What a part adds to the plain "changed keys" model: rows that are not one of its own keys, a node between
 *  the controls and the save row (`above`) or after the status (`below`), and hooks for an edit and a save. */
export interface DraftExtra {
  delta?: Record<string, unknown>;
  above?: ReactNode;
  below?: ReactNode;
  onEdit?: (param: string) => void;
  onSaved?: () => void;
}

interface ValidateResponse {
  problems?: string[];
}

interface Props<V extends object, FP extends Record<string, unknown> = Record<string, unknown>> {
  size: string; version: number; value: V; onSaved: () => void;
  /** the keys of V this part owns */
  params: readonly string[];
  /** the charter prefix: key `k` is the row `${prefix}.${k}` ('model', 'optim', 'optim.scaffold', ...) */
  prefix: string;
  /** "block" in "save 2 block changes" */
  noun: string;
  intro: string;
  Fields: ComponentType<{ value: V; onChange: (param: string, v: unknown) => void } & FP>;
  fieldProps?: (ctx: { size: string; problems: string[] }) => FP;
  /** the key of V a Fields `onChange(param)` edits (default: the segment of `param` after the prefix) */
  keyOfParam?: (param: string) => string;
  /** a hook, called every render: the part's own state, extra rows, extra controls */
  useExtra?: (ctx: { draft: V; base: V; value: V; version: number }) => DraftExtra;
  savedMsg?: (n: number) => string;
  /** the problems are passed to the Fields (`errors`) and not listed under the save row (Shape) */
  problemsInFields?: boolean;
  /** the status line wears the input-field class (eight of the eleven parts did; Blocks, Depth and Shape did not) */
  statusField?: boolean;
}

export default function DraftSection<V extends object, FP extends Record<string, unknown> = Record<string, unknown>>({
  size, version, value, onSaved, params, prefix, noun, intro, Fields, fieldProps, keyOfParam, useExtra, savedMsg, statusField, problemsInFields,
}: Props<V, FP>) {
  const base = useMemo(() => value, [value]);
  const [draft, setDraft] = useState<V>(value);
  const [problems, setProblems] = useState<string[]>([]);
  const { msg, busy, save: saveValues } = useDraftSave(size, version, onSaved);
  useEffect(() => { setDraft(value); setProblems([]); }, [value, version]);
  const extra = useExtra?.({ draft, base, value, version }) ?? {};

  const delta = useMemo(() => {
    const out: Record<string, unknown> = {};
    const draftRec = draft as Record<string, unknown>;
    const baseRec = base as Record<string, unknown>;
    for (const k of params) if (JSON.stringify(draftRec[k] ?? null) !== JSON.stringify(baseRec[k] ?? null)) out[`${prefix}.${k}`] = draftRec[k] ?? null;
    return { ...out, ...extra.delta };
  }, [draft, base, params, prefix, extra.delta]);
  const changed = Object.keys(delta);
  // The one react-hooks/exhaustive-deps exception for every draft part: the effect depends on the delta's
  // contents (the stringified key below), not on its identity, which changes on every keystroke's render.
  useEffect(() => {
    if (!changed.length) { setProblems([]); return; }
    const t = window.setTimeout(() => {
      void postJSON('/api/charter/validate', { size, version, delta })
        .then((d) => setProblems((d as ValidateResponse)?.problems || []))
        .catch((e: unknown) => setProblems([e instanceof Error ? e.message : String(e)]));
    }, 250);
    return () => window.clearTimeout(t);
  }, [size, version, JSON.stringify(delta)]);  // eslint-disable-line react-hooks/exhaustive-deps

  const n = changed.length;
  const save = () => {
    if (!n) return;
    void saveValues(delta, savedMsg ? savedMsg(n) : `saved ${n} ${noun} change${n === 1 ? '' : 's'}; signing is Shape-only for now`, extra.onSaved);
  };
  const keyAt = prefix.split('.').length;
  const onChange = (param: string, v: unknown) => {
    const k = keyOfParam ? keyOfParam(param) : param.split('.')[keyAt];
    setDraft((s) => ({ ...s, [k]: v }));
    extra.onEdit?.(param);
  };

  const extraFieldProps = (fieldProps ? fieldProps({ size, problems }) : {}) as FP;
  return (
    <div className="grid gap-2">
      <div className="s text-muted-foreground">{intro}</div>
      <Fields value={draft} onChange={onChange} {...extraFieldProps} />
      {extra.above}
      <div className="flex flex-wrap items-center gap-2">
        <button className={btnCls()} disabled={busy || !n || problems.length > 0} onClick={save}>
          {busy ? 'saving…' : `save ${n || ''} ${noun} change${n === 1 ? '' : 's'}`}
        </button>
        <span className={statusField ? fieldCls('flex-1') : 's flex-1'}>{msg || (n ? `${n} unsaved change${n === 1 ? '' : 's'}` : 'no change from the draft')}</span>
      </div>
      {problems.length && !problemsInFields ? <div className="s text-bad">{problems.map((p) => <div key={p}>{p}</div>)}</div> : null}
      {extra.below}
    </div>
  );
}
