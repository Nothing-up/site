// Content coverage: language, date/word filters and content types, against the size's token target.
// It is a planner: it reads the library totals; it does not write a training list.

import { useMemo, useState } from 'react';
import { useApi } from '@/lib/useApi';
import { fieldCls, selectCls } from '@/lib/ui';
import { Select } from '@/components/ui/select';

interface PlanLanguage {
  language: string;
  words: number;
}

interface PlanType {
  type: string;
  words: number;
}

interface LibraryPlanData {
  languages?: PlanLanguage[];
  types?: PlanType[];
  target_words?: number;
  target_tokens?: number;
  total_words?: number;
}

const fmt = (n: number) => n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n).toLocaleString()}`;

export default function ContentPlanner({ preset }: { preset: string }) {
  const [language, setLanguage] = useState('en');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [minWords, setMinWords] = useState('');
  const [types, setTypes] = useState<Set<string>>(new Set());
  const qs = new URLSearchParams({ language, preset });
  if (from) qs.set('from', from); if (to) qs.set('to', to); if (minWords) qs.set('min_words', minWords);
  const api = useApi<LibraryPlanData>(`/api/library/plan?${qs}`, 60000, true);
  const d = api.data;
  const all = useMemo<PlanType[]>(() => d?.types || [], [d]);
  const chosen = all.filter((t) => !types.size || types.has(t.type));
  const selected = chosen.reduce((a, t) => a + Number(t.words || 0), 0);
  const target = Number(d?.target_words || 0);
  const pct = target ? Math.min(100, (selected / target) * 100) : 0;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-end gap-2">
        <label className="s grid gap-1">language
          <Select className={selectCls('w-40')} value={language} onChange={(e) => setLanguage(e.target.value)}>
            {(d?.languages || []).map((l) => <option key={l.language} value={l.language}>{l.language} · {fmt(l.words)} words</option>)}
          </Select>
        </label>
        <label className="s grid gap-1">from <input className={fieldCls('w-24')} type="number" placeholder="year" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="s grid gap-1">to <input className={fieldCls('w-24')} type="number" placeholder="year" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <label className="s grid gap-1">min words <input className={fieldCls('w-28')} type="number" placeholder="0" value={minWords} onChange={(e) => setMinWords(e.target.value)} /></label>
      </div>
      <div className="flex flex-wrap gap-2">
        {all.map((t) => (
          <label key={t.type} className="s flex items-center gap-1">
            <input type="checkbox" checked={!types.size || types.has(t.type)} onChange={(e) => {
              const next = new Set(types.size ? types : all.map((x) => x.type));
              if (e.target.checked) next.add(t.type); else next.delete(t.type);
              setTypes(next);
            }} />
            {t.type} <span className="text-muted-foreground">· {fmt(t.words)}</span>
          </label>
        ))}
      </div>
      <div className="rounded-lg border border-border/60 p-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <b>{fmt(selected)} words selected</b>
          <span className="note">target {fmt(target)} words / {fmt(Number(d?.target_tokens || 0))} tokens · library {fmt(Number(d?.total_words || 0))} words</span>
        </div>
        <div className="mt-2 h-2 w-full rounded bg-muted/60" title={`${pct.toFixed(1)}% of the target`}>
          <div className={`h-2 rounded ${pct >= 100 ? 'bg-good' : pct >= 60 ? 'bg-accent' : 'bg-bad/70'}`} style={{ width: `${pct}%` }} />
        </div>
        <div className="s mt-1 text-muted-foreground">
          {pct.toFixed(1)}% of the {preset} target. {selected > target ? `${fmt(selected - target)} words above target.` : `${fmt(target - selected)} words short.`}
          {' '}This is a planner; saving a selection as a training list is a separate step.
        </div>
      </div>
    </div>
  );
}
