// Configure the post-training (SFT) stage. Saves the post object; signing stays Shape-only for now.

import { useEffect, useMemo, useState } from 'react';
import { btnCls, fieldCls } from '@/lib/ui';
import { useDraftSave } from './DraftSection';

type Tool = { recipe: string; passes: number; lr: number };
type Post = { tool: Tool; general: Tool; instruction: Tool };

const DEFAULT: Post = {
  tool: { recipe: 'lists/50m-instruct-v2.csv', passes: 3, lr: 1e-4 },
  general: { recipe: 'lists/knowledge-topic-d2-v1.csv', passes: 2, lr: 1e-4 },
  instruction: { recipe: 'lists/50m-instruct-v2.csv', passes: 2, lr: 1e-4 },
};

const read = (v: unknown): Post => {
  const s = (v && typeof v === 'object' ? v : {}) as Partial<{ tool: Partial<Tool>; general: Partial<Tool>; instruction: Partial<Tool> }>;
  const t = s.tool || {}; const g = s.general || {}; const i = s.instruction || {};
  return {
    tool: { ...DEFAULT.tool, ...t },
    general: { ...DEFAULT.general, ...g },
    instruction: { ...DEFAULT.instruction, ...i },
  };
};

export default function DraftPostTraining({ size, version, value, onSaved }: {
  size: string; version: number; value: unknown; onSaved: () => void;
}) {
  const base = useMemo(() => read(value), [value]);
  const [draft, setDraft] = useState<Post>(base);
  const { msg, busy, save: saveValues } = useDraftSave(size, version, onSaved);
  useEffect(() => { setDraft(base); }, [base, version]);
  const changed = JSON.stringify(draft) !== JSON.stringify(base);
  const edit = <K extends keyof Tool>(which: keyof Post, k: K, v: Tool[K]) =>
    setDraft((s) => ({ ...s, [which]: { ...s[which], [k]: v } }));
  const save = () => { if (changed) void saveValues({ post: draft }, 'saved the post-training stage; signing is Shape-only for now'); };
  const row = (which: keyof Post, label: string) => (
    <div className="grid grid-cols-[6rem_1fr_5rem_5rem] gap-2 items-center text-sm" key={which}>
      <b>{label}</b>
      <input className={fieldCls('w-full')} value={draft[which].recipe} onChange={(e) => edit(which, 'recipe', e.target.value)} aria-label={`${label} recipe`} />
      <input className={fieldCls('w-full')} type="number" min={1} value={draft[which].passes} onChange={(e) => edit(which, 'passes', Number(e.target.value))} aria-label={`${label} passes`} />
      <input className={fieldCls('w-full')} type="number" step="0.0001" value={draft[which].lr} onChange={(e) => edit(which, 'lr', Number(e.target.value))} aria-label={`${label} learning rate`} />
    </div>
  );
  return (
    <div className="grid gap-2">
      <div className="s text-muted-foreground">Configure the SFT stage. Saving writes the post object; signing is Shape-only for now.</div>
      <div className="grid grid-cols-[6rem_1fr_5rem_5rem] gap-2 text-xs text-muted-foreground"><span>stage</span><span>data</span><span>passes</span><span>lr</span></div>
      {row('tool', 'Tool SFT')}
      {row('general', 'General SFT')}
      {row('instruction', 'Instruction')}
      <div className="flex flex-wrap items-center gap-2">
        <button className={btnCls()} disabled={busy || !changed} onClick={save}>{busy ? 'saving…' : 'save SFT changes'}</button>
        <span className={fieldCls('flex-1')}>{msg || (changed ? 'unsaved SFT changes' : 'no change from the draft')}</span>
      </div>
    </div>
  );
}
