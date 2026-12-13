// Edit the stages the ship reads: name, list, passes, content mix and unknown handling.

import { useApi } from '@/lib/useApi';
import { btnCls, fieldCls, selectCls } from '@/lib/ui';
import { Select } from '@/components/ui/select';

const TYPES = ['narrative', 'children', 'expository', 'dialogue', 'reference'] as const;

export type Stage = {
  name: string; passes: number; recipe: string; selection?: string;
  mix?: Record<string, number>; include_unknown_for?: string[];
};

const fresh = (): Stage => ({ name: 'stage', passes: 1, recipe: '', selection: '', mix: {}, include_unknown_for: [] });

interface LibrarySelectionParams {
  language?: string;
  date_from?: number | string;
  date_to?: number | string;
  vocab_min?: number | string;
  vocab_max?: number | string;
  books?: number | string;
  tokens?: number;
  by_type?: Record<string, number>;
}

interface LibrarySelection {
  name: string;
  list_path?: string;
  list_sha1?: string;
  params?: LibrarySelectionParams;
}

type LibrarySelectionsResponse = LibrarySelection[] | { selections?: LibrarySelection[] };

export default function StagesEditor({ value, onChange }: { value: Stage[]; onChange: (next: Stage[]) => void }) {
  const rows = Array.isArray(value) ? value : [];
  const sel = useApi<LibrarySelectionsResponse>('/api/library/selections', 60000, true);
  const selections: LibrarySelection[] = Array.isArray(sel.data) ? sel.data : (sel.data?.selections || []);
  const selectionOf = (s: Stage): LibrarySelection | null => selections.find((x) => x.name === s.selection) ||
    selections.find((x) => (x.list_path || '').split('/').pop() === String(s.recipe || '').split('/').pop()) || null;
  const pick = (i: number, name: string) => {
    const x = selections.find((y) => y.name === name);
    const base = x?.list_path ? String(x.list_path).split('/').pop() : '';
    edit(i, { selection: name, recipe: base ? `lists/${base}` : '' });
  };
  const summary = (x: LibrarySelection | null) => {
    const p = x?.params || {};
    const types = p.by_type ? Object.entries(p.by_type).map(([k, v]) => `${k} ${(Number(v) / 1e6).toFixed(1)}M`).join(' · ') : '';
    return `${p.language || '—'} · ${p.date_from ?? '—'}–${p.date_to ?? '—'} · vocab ${p.vocab_min ?? '—'}–${p.vocab_max ?? '—'} · ${p.books ?? '—'} books · ${(Number(p.tokens || 0) / 1e6).toFixed(1)}M tokens${types ? ` · ${types}` : ''}`;
  };
  const edit = (i: number, patch: Partial<Stage>) => onChange(rows.map((s, j) => j === i ? { ...s, ...patch } : s));
  const move = (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= rows.length) return;
    const next = [...rows]; [next[i], next[j]] = [next[j], next[i]]; onChange(next);
  };
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="s text-muted-foreground">Each stage is a list and a content mix; order is the curriculum.</div>
        <button className={btnCls('ghost')} onClick={() => onChange([...rows, fresh()])}>+ stage</button>
      </div>
      {rows.map((s, i) => (
        <div key={i} className="rounded-lg border border-border/60 p-2 grid gap-2">
          <div className="flex flex-wrap items-end gap-2">
            <label className="s grid gap-1">name <input className={fieldCls('w-28')} value={s.name} onChange={(e) => edit(i, { name: e.target.value })} /></label>
            <label className="s grid gap-1 flex-1 min-w-64">library selection
              <Select className={selectCls('w-full')} value={s.selection || ''} onChange={(e) => pick(i, e.target.value)}>
                {selections.map((x) => <option key={x.name} value={x.name}>{x.name}</option>)}
                {!selectionOf(s) ? <option value={s.selection || ''}>{s.selection || 'no named selection'}</option> : null}
              </Select>
            </label>
            <label className="s grid gap-1">passes <input className={fieldCls('w-20')} type="number" min={1} value={s.passes ?? 1} onChange={(e) => edit(i, { passes: Math.max(1, Number(e.target.value) || 1) })} /></label>
            <button className={btnCls('ghost')} onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
            <button className={btnCls('ghost')} onClick={() => move(i, 1)} disabled={i === rows.length - 1}>↓</button>
            <button className={btnCls('ghost')} onClick={() => onChange(rows.filter((_, j) => j !== i))} disabled={rows.length === 1}>remove</button>
          </div>
          <div className="s text-muted-foreground">{selectionOf(s) ? summary(selectionOf(s)) : 'no selection record; the generated list is the only description'}</div>
          <details><summary className="s cursor-pointer">advanced: generated list</summary><div className="s mono text-muted-foreground">{s.recipe || '—'}{(() => { const sha = selectionOf(s)?.list_sha1; return sha ? ` · sha ${sha.slice(0, 12)}` : ''; })()}</div></details>
          <div className="flex flex-wrap items-end gap-2">
            {TYPES.map((t) => (
              <label key={t} className="s grid gap-1">{t}
                <input className={fieldCls('w-20')} type="number" min={0} max={1} step={0.05}
                  value={s.mix?.[t] ?? 0}
                  onChange={(e) => edit(i, { mix: { ...(s.mix || {}), [t]: Math.max(0, Math.min(1, Number(e.target.value) || 0)) } })} />
              </label>
            ))}
            <label className="s flex items-center gap-1"><input type="checkbox" checked={(s.include_unknown_for || []).includes('children')}
              onChange={(e) => edit(i, { include_unknown_for: e.target.checked ? [...(s.include_unknown_for || []), 'children'] : (s.include_unknown_for || []).filter((x) => x !== 'children') })} /> include unknown children</label>
            <label className="s flex items-center gap-1"><input type="checkbox" checked={(s.include_unknown_for || []).includes('dialogue')}
              onChange={(e) => edit(i, { include_unknown_for: e.target.checked ? [...(s.include_unknown_for || []), 'dialogue'] : (s.include_unknown_for || []).filter((x) => x !== 'dialogue') })} /> dialogue</label>
          </div>
        </div>
      ))}
    </div>
  );
}
