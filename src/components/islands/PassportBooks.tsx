// The books a passport includes (20 November, Justin: "i should be able to click the books and then it opens a view in the
// library showing all the books/content included in the passport"). /library/passport?run=<run>&stage=<stage>: the passport's
// cargo stage by stage, each stage's list read as the voyage read it (`/api/passport_books`), filled in from the Library's own
// catalogue of books (`/api/library_browse`), so a book opens in the reader as it does anywhere else in the Library.

import { useEffect, useMemo, useState } from 'react';
import { big, sizeName } from '@/lib/format';
import { cardCls, emptyCls, selectCls } from '@/lib/ui';
import { sourceName } from '@/lib/sources';
import { useApi } from '@/lib/useApi';
import type { BrowseShape, ShelfBook } from './LibraryLanguage';
import { Select } from '@/components/ui/select';

interface StageBooks { name: string; recipe: string | null; passes: number | null; declared_books: number | null; ids: string[] }
interface PassportBooksData { run_id: string; name: string; ship: string | null; corpus_version: string | null; stages: StageBooks[] }

const cut = (s: string | null | undefined, n: number): string => {
  const v = String(s ?? '');
  return v.length > n ? v.slice(0, n - 1) + '…' : v;
};
const openInReader = async (id: string): Promise<void> => {
  const { openBook } = await import('@/lib/reader');
  await openBook(id);
};
const tally = (rows: ShelfBook[], at: 3 | 4 | 5): [string, number][] => {
  const m = new Map<string, number>();
  for (const b of rows) { const k = b[at] || '—'; m.set(k, (m.get(k) || 0) + 1); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

export default function PassportBooks({ br, error }: { br: BrowseShape | null; error: string | null }) {
  // the address is read in the browser, and again when the reader goes back through the stages
  const [search, setSearch] = useState(typeof window === 'undefined' ? '' : window.location.search);
  useEffect(() => {
    const read = (): void => setSearch(window.location.search);
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);
  const q = useMemo(() => new URLSearchParams(search), [search]);
  const run = q.get('run') || '';
  const api = useApi<PassportBooksData>(run ? `/api/passport_books?run=${encodeURIComponent(run)}` : null, 0);
  const [find, setFind] = useState('');
  const [sort, setSort] = useState<'words' | 'title' | 'year'>('words');
  const [more, setMore] = useState(200);

  const byId = useMemo(() => new Map((br?.books || []).map((b) => [b[0], b] as const)), [br]);
  const stages = api.data?.stages || [];
  const stage = stages.find((s) => s.name === q.get('stage')) || stages[0] || null;
  const pick = (name: string): void => {
    const next = new URLSearchParams(search);
    next.set('stage', name);
    history.replaceState(null, '', `${location.pathname}?${next}`);
    setSearch(`?${next}`);
    setMore(200);
  };

  const { rows, missing } = useMemo(() => {
    const got: ShelfBook[] = [];
    let gone = 0;
    for (const id of stage?.ids || []) { const b = byId.get(id); if (b) got.push(b); else gone += 1; }
    return { rows: got, missing: gone };
  }, [stage, byId]);
  const words = useMemo(() => rows.reduce((n, b) => n + (b[10] || 0), 0), [rows]);
  const shown = useMemo(() => {
    const f = find.trim().toLowerCase();
    const xs = f ? rows.filter((b) => `${b[1]} ${b[2]}`.toLowerCase().includes(f)) : [...rows];
    xs.sort((a, b) => sort === 'words' ? (b[10] || 0) - (a[10] || 0) : sort === 'year' ? (a[7] ?? 9999) - (b[7] ?? 9999) : a[1].localeCompare(b[1]));
    return xs;
  }, [rows, find, sort]);

  const preset = (api.data?.name || '').split('@')[0];
  const why = error || api.error;
  return (
    <section className={cardCls(false, 'panel')} id="passport-books">
      {!run ? <div className={emptyCls()}>no passport named: open a passport’s books from the passport on a ship page.</div>
        : why ? <div className={emptyCls()}>the passport’s books could not be read: {why}</div>
        : !api.data || !br ? <div className={emptyCls()}>reading the passport…</div>
        : (
          <>
            <h2>Passport of {api.data.name} <span className="note">every book its cargo names, stage by stage, as the voyage read each list{api.data.corpus_version ? ` (register ${api.data.corpus_version})` : ''}</span></h2>
            <div className="bhand">
              {stages.map((s) => (
                <button key={s.name} type="button" className={`selchip${stage && s.name === stage.name ? ' on' : ''}`} aria-pressed={!!stage && s.name === stage.name} onClick={() => pick(s.name)}>
                  {s.name} · {(s.ids.length || s.declared_books || 0).toLocaleString()} books{s.passes ? ` · read ${s.passes}×` : ''}
                </button>
              ))}{' '}
              {preset ? <a className="selchip" href={`/ships/${encodeURIComponent(sizeName(preset))}`}>← the passport on the {sizeName(preset)} page</a> : null}
            </div>
            {!stage ? <div className={emptyCls()}>this passport records no stage.</div>
              : !stage.ids.length ? (
                <div className={emptyCls()}>the record cannot name this stage’s books: its list <span className="mono">{stage.recipe || '—'}</span> does not resolve{stage.declared_books ? `, and the passport declares ${stage.declared_books.toLocaleString()} books` : ''}.</div>
              ) : (
                <>
                  <div className="bsummary"><b>{rows.length.toLocaleString()}</b> books · <b>{big(words)}</b> words a pass{stage.passes ? <> · read {stage.passes}× = <b>{big(words * stage.passes)}</b> words</> : null}
                    {missing ? <> · <span className="s">{missing.toLocaleString()} not in the library now</span></> : null}
                    <span className="s"> · list <span className="mono">{stage.recipe}</span></span>
                  </div>
                  <div className="selchips">
                    {tally(rows, 4).slice(0, 8).map(([k, n]) => <span key={`s${k}`} className="selchip" title="source">{sourceName(k)} · {n.toLocaleString()}</span>)}
                    {tally(rows, 5).slice(0, 6).map(([k, n]) => <span key={`k${k}`} className="selchip" title="kind">{k} · {n.toLocaleString()}</span>)}
                    {tally(rows, 3).slice(0, 4).map(([k, n]) => <span key={`l${k}`} className="selchip" title="language">{br.languages?.[k] || k} · {n.toLocaleString()}</span>)}
                  </div>
                  <div className="k mt">
                    The books <span className="s">sorted by <Select className={selectCls('')} value={sort} onChange={(e) => { setSort(e.target.value as typeof sort); setMore(200); }}><option value="words">length</option><option value="year">year</option><option value="title">title</option></Select> · </span>
                    <input type="search" placeholder="find a title or writer" value={find} onChange={(e) => { setFind(e.target.value); setMore(200); }} aria-label="find a book in this stage" />
                  </div>
                  <div className="scroll">
                    <table className="selbooks">
                      <thead><tr><th>book</th><th>writer</th><th>lang</th><th>year</th><th>kind</th><th>source</th><th>words</th></tr></thead>
                      <tbody>
                        {shown.slice(0, more).map((b) => (
                          <tr key={b[0]}>
                            <td title={b[1]}><a href="#" onClick={(e) => { e.preventDefault(); void openInReader(b[0]); }}>{cut(b[1], 60)}</a> <span className="s mono">{b[0]}</span></td>
                            <td>{cut(b[2], 28)}</td><td>{b[3]}</td><td title={b[8]}>{b[7] ?? '–'}</td><td title={b[12]}>{b[5]}</td><td>{sourceName(b[4])}</td><td>{big(b[10])}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {shown.length > more ? <button type="button" className="selchip bmore" onClick={() => setMore(more + 200)}>show 200 more ({(shown.length - more).toLocaleString()} left)</button> : null}
                </>
              )}
          </>
        )}
    </section>
  );
}
