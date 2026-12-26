// One language of the Library (15 November, Justin: "the library should have cards for the languages we support ...
// and then from there the user can navigate into the language and see all the books by type and year").
//
// The landing's language cards count what the library actually holds, and this page opens one. It is a statistics
// page, not a book list (16 November, Justin: "the books shouldn't be a list, it should just show stats on source,
// content type etc"): the cards, the date slider and the tables count the library by source, type, voice and decade,
// and Source × type is the cross-tab. The books themselves, and the reader, stay on the Library page.
//
// It also shows where the text came from (15 November, Justin: "I'd like that page to showcase all the sources where
// the content comes from"): a Sources card row that narrows the statistics, and a table of every collection the
// library fetches from with what it holds, its licence and how much of it is in this language.

import { useEffect, useMemo, useState } from 'react';
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from '@ui-sdk/react/slider';
import { big, safeHref } from '@/lib/format';
import { REGIONS, SOURCE_ORDER, isFetchedSource, regionName, regionOf, sourceInfo, sourceName } from '@/lib/sources';
import { emptyCls } from '@/lib/ui';
// the counts are pure and shared with the build's digest (lib/libraryStats.ts, integrations/library-digest.mjs)
import { languageStages, languageStats, stageOf, type LanguageStat, type ShelfBook, type Stage, type StageCount } from '@/lib/libraryStats';
import { Tip } from '@/components/ui/tooltip';

export { languageStages, languageStats, stageOf };
export type { LanguageStat, ShelfBook, Stage, StageCount };

export interface BrowseShape {
  books: ShelfBook[];
  kinds: Record<string, string>;
  voices?: Record<string, string>;
  languages: Record<string, string>;
  collections: { path: string; name: string; kind: string; about?: string; books: number }[];
}

export const languageOf = (path: string): string | null => {
  const m = /^\/(?:library|shelves)\/language\/([a-z]{2,3})\/?$/.exec(path.split(/[?#]/)[0]);
  return m ? m[1] : null;
};

export const languageHref = (code: string): string => `/library/language/${encodeURIComponent(code)}`;

export const languageName = (code: string, languages: Record<string, string> | undefined): string =>
  (languages && languages[code]) || code;

/** What a book is for (20 November, Justin: "break it down into pretraining vs posttraining, reasoning vs tool calling
 *  vs chat and instructions"). Pretraining is everything the ships read as text: the books, the news, the web and
 *  the maths pages. The rest is the procedure the 200m is taught, read from the book's source:
 *  - reasoning: worked solutions (OpenMathReasoning) and programs that solve problems (TinyGSM);
 *  - tool calling: Hermes function calling, and our five-tool traces (the ones that make a call);
 *  - chat and instructions: smol-smoltalk, and our traces that answer with no call (no-call, general-none).
 *  The corpora are mixed into late pretraining as well as the fine-tune (the 200m plan, section 4); the split here is
 *  what each is for, not when it is read. The rule itself is `stageOf` (lib/libraryStats.ts). */
export const STAGES: { key: Stage; name: string; about: string }[] = [
  { key: 'pretrain', name: 'Pretraining', about: 'books, news, web and maths pages: text the ship reads to learn the language' },
  { key: 'reasoning', name: 'Reasoning', about: 'worked solutions and programs that solve problems (OpenMathReasoning, TinyGSM)' },
  { key: 'tools', name: 'Tool calling', about: 'function-calling conversations (Hermes) and our five-tool traces that make a call' },
  { key: 'chat', name: 'Chat and instructions', about: 'short conversations (smol-smoltalk) and our traces that answer without a tool' },
];
type Bucket = { books: number; words: number; from: number | null; to: number | null };
type Stat = Bucket & { key: string; name: string };

function bucketize(books: ShelfBook[], keyOf: (b: ShelfBook) => string): Map<string, Bucket> {
  const out = new Map<string, Bucket>();
  for (const b of books) {
    const k = keyOf(b);
    const s = out.get(k) || { books: 0, words: 0, from: null, to: null };
    s.books += 1; s.words += b[10] || 0;
    if (b[7] != null) { s.from = s.from == null ? b[7] : Math.min(s.from, b[7]); s.to = s.to == null ? b[7] : Math.max(s.to, b[7]); }
    out.set(k, s);
  }
  return out;
}

const span = (b: Bucket): string => (b.from == null ? '–' : b.from === b.to ? String(b.from) : `${b.from}–${b.to}`);

export default function LibraryLanguage({ br, code, go }: {
  br: BrowseShape;
  code: string;
  go: (p: string) => void;
}) {
  const [kind, setKind] = useState('');
  const [src, setSrc] = useState('');
  const [range, setRange] = useState<[number, number] | null>(null);
  const [undated, setUndated] = useState(true);
  const name = languageName(code, br.languages);
  const mine = useMemo(() => (br.books || []).filter((b) => (b[3] || 'en') === code), [br.books, code]);
  const words = useMemo(() => mine.reduce((n, b) => n + (b[10] || 0), 0), [mine]);
  const years = useMemo(() => {
    const ys = mine.map((b) => b[7]).filter((y): y is number => y != null);
    return ys.length ? [Math.min(...ys), Math.max(...ys)] : null;
  }, [mine]);

  // The date slider (16 November, Justin: "add a date slider so that I can dynamically adjust the books based
  // upon their published date"). It opens on the language's whole span, so nothing is hidden until a handle
  // moves; undated books stay in unless the box is cleared. A new language starts from its own span again.
  useEffect(() => { setRange(null); setUndated(true); }, [code]);
  const lo = years ? years[0] : 0;
  const hi = years ? years[1] : 0;
  const from = range ? Math.max(lo, Math.min(range[0], hi)) : lo;
  const to = range ? Math.max(lo, Math.min(range[1], hi)) : hi;
  const undatedCount = useMemo(() => mine.filter((b) => b[7] == null).length, [mine]);
  const inRange = useMemo(() => mine.filter((b) => (b[7] == null ? undated : b[7] >= from && b[7] <= to)), [mine, from, to, undated]);

  // the kinds it holds, the library's own order, each with its count, words and years; the cards are the
  // whole language's, the tables below are what the cards and the dates leave
  const kindOrder = Object.keys(br.kinds || {});
  const kinds = useMemo(() => {
    const m = bucketize(mine, (b) => b[5] || 'other');
    return [...m.entries()].sort((a, b) => {
      const ia = kindOrder.indexOf(a[0]), ib = kindOrder.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || b[1].books - a[1].books;
    });
  }, [mine, kindOrder]);

  // the sources it holds, largest first: where the fetched text came from. The books made here are
  // not a source (they are the derived type), so they are counted apart and kept out of this list.
  const sources = useMemo(() => {
    const m = bucketize(mine, (b) => b[4] || 'local');
    return [...m.entries()].filter(([k]) => isFetchedSource(k))
      .sort((a, b) => b[1].books - a[1].books || sourceName(a[0]).localeCompare(sourceName(b[0])));
  }, [mine]);
  const madeHere = useMemo(() => mine.filter((b) => !isFetchedSource(b[4] || 'local')).length, [mine]);
  // every source the library knows of, for the "in full" table: the ones this language holds first, then the rest
  const allSources = useMemo(() => {
    const stat = new Map(sources);
    const keys = [...new Set([...SOURCE_ORDER, ...sources.map(([k]) => k)])];
    return keys.sort((a, b) => (stat.get(b)?.books ?? 0) - (stat.get(a)?.books ?? 0)
      || SOURCE_ORDER.indexOf(a) - SOURCE_ORDER.indexOf(b));
  }, [sources]);

  const shown = inRange.filter((b) => (!kind || (b[5] || 'other') === kind) && (!src || (b[4] || 'local') === src));
  const shownWords = useMemo(() => shown.reduce((n, b) => n + (b[10] || 0), 0), [shown]);
  const share = (w: number): string => `${(100 * w / Math.max(shownWords, 1)).toFixed(1)}%`;

  const bySource = useMemo<Stat[]>(() => {
    const m = bucketize(shown, (b) => b[4] || 'local');
    return [...m.entries()].filter(([k]) => isFetchedSource(k))
      .sort((a, b) => b[1].words - a[1].words || sourceName(a[0]).localeCompare(sourceName(b[0])))
      .map(([key, s]) => ({ key, name: sourceName(key), ...s }));
  }, [shown]);

  const byKind = useMemo<Stat[]>(() => {
    const m = bucketize(shown, (b) => b[5] || 'other');
    return [...m.entries()].sort((a, b) => {
      const ia = kindOrder.indexOf(a[0]), ib = kindOrder.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || b[1].books - a[1].books;
    }).map(([key, s]) => ({ key, name: key, ...s }));
  }, [shown, kindOrder]);

  const voiceOrder = useMemo(() => Object.keys(br.voices || {}), [br.voices]);
  const byVoice = useMemo<Stat[]>(() => {
    const m = bucketize(shown, (b) => b[6] || 'lay');
    return [...m.entries()].sort((a, b) => {
      const ia = voiceOrder.indexOf(a[0]), ib = voiceOrder.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || b[1].words - a[1].words;
    }).map(([key, s]) => ({ key, name: key, ...s }));
  }, [shown, voiceOrder]);

  const byRegion = useMemo<Stat[]>(() => {
    const m = bucketize(shown.filter((b) => isFetchedSource(b[4] || 'local')), (b) => regionOf(b[4] || 'local'));
    const named = ['United States', 'United Kingdom', 'Australia', 'Canada'];
    return REGIONS.filter((r) => m.has(r) || (code === 'en' && named.includes(r)))
      .map((key) => ({ key, name: regionName(key), ...(m.get(key) || { books: 0, words: 0, from: null, to: null }) }));
  }, [shown, code]);

  const decades = useMemo(() => {
    const m = bucketize(shown, (b) => (b[7] == null ? 'undated' : b[7] < 1900 ? 'before 1900' : `${Math.floor(b[7] / 10) * 10}s`));
    const order = ['before 1900', ...Array.from({ length: 13 }, (_, i) => `${1900 + i * 10}s`), 'undated'];
    return order.filter((k) => m.has(k)).map((key) => ({ key, ...m.get(key)! }));
  }, [shown]);
  const decadeMax = Math.max(...decades.map((d) => d.words), 1);

  const matrix = useMemo(() => {
    const cols = byKind.map((k) => k.key);
    const cells = new Map<string, number>();
    for (const b of shown) {
      if (!isFetchedSource(b[4] || 'local')) continue;
      const k = `${b[4]}\u0000${b[5] || 'other'}`;
      cells.set(k, (cells.get(k) || 0) + 1);
    }
    return { cols, cells };
  }, [shown, byKind]);
  const colTotals = matrix.cols.map((c) => bySource.reduce((n, r) => n + (matrix.cells.get(`${r.key}\u0000${c}`) || 0), 0));
  const matrixTotal = bySource.reduce((n, r) => n + r.books, 0);

  return (
    <>
      <div className="bcrumb">
        <a className="selchip" href="/library" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; e.preventDefault(); go('/library'); }}>Library</a>
        <span className="s">›</span> <b>{name}</b> <span className="s mono">{code}</span>
      </div>
      <h2 className="mt-2">{name} <span className="note">the library in this language: {mine.length.toLocaleString()} books, {big(words)} words{years ? `, ${years[0]}–${years[1]}` : ''}, in {kinds.length} kind{kinds.length === 1 ? '' : 's'}; {(mine.length - madeHere).toLocaleString()} fetched from {sources.length} source{sources.length === 1 ? '' : 's'}{madeHere ? `, ${madeHere.toLocaleString()} made here` : ''}</span></h2>

      <div className="k mt-2">Types <span className="s">click one to narrow the statistics; the years are the writers' (published, else birth + 40)</span></div>
      <div className="bcards">
        <button type="button" className={`bcard${kind ? '' : ' on'}`} onClick={() => setKind('')}>
          <span className="bname">every type</span>
          <span className="bnum">{mine.length.toLocaleString()}<span className="s"> · {big(words)}</span></span>
        </button>
        {kinds.map(([k, s]) => (
          <Tip key={k} label={br.kinds?.[k] || ''}><button type="button" className={`bcard${kind === k ? ' on' : ''}`} onClick={() => setKind(kind === k ? '' : k)}>
            <span className="bname">{k}</span>
            <span className="bnum">{s.books.toLocaleString()}<span className="s"> · {big(s.words)}{s.from != null ? ` · ${s.from}–${s.to}` : ''}</span></span>
          </button></Tip>
        ))}
      </div>

      <div className="k mt">Sources <span className="s">click one to narrow the statistics; where the fetched text came from{madeHere ? ` — the ${madeHere.toLocaleString()} books made here are the derived type above, not a source` : ''}</span></div>
      <div className="bcards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 210px), 1fr))' }}>
        <button type="button" className={`bcard${src ? '' : ' on'}`} onClick={() => setSrc('')}>
          <span className="bname">all books</span>
          <span className="bnum">{mine.length.toLocaleString()}<span className="s"> · {big(words)}</span></span>
        </button>
        {sources.map(([k, s]) => {
          const info = sourceInfo(k);
          return (
            <Tip key={k} label={`${info.name} — ${info.holds}${info.licence ? ` · ${info.licence}` : ''}${info.url ? ` · ${info.url}` : ''}`}><button type="button" className={`bcard${src === k ? ' on' : ''}`}
              onClick={() => setSrc(src === k ? '' : k)}>
              <span className="bname">{info.name}</span>
              <span className="bnum">{s.books.toLocaleString()} book{s.books === 1 ? '' : 's'}<span className="s"> · {big(s.words)}{s.from != null ? ` · ${s.from}–${s.to}` : ''}</span></span>
              <span className="bbar"><i style={{ width: `${(100 * s.words / Math.max(words, 1)).toFixed(0)}%` }} /></span>
            </button></Tip>
          );
        })}
      </div>
      <details className="mt">
        <summary className="s">The sources in full <span className="s">every collection the library draws on, what it holds and its licence; the ones this language holds first</span></summary>
        <div className="scroll">
          <table className="selbooks">
            <thead><tr><th>source</th><th>what it holds</th><th>licence</th><th>region</th><th>in {name}</th></tr></thead>
            <tbody>
              {allSources.map((k) => {
                const info = sourceInfo(k);
                const s = sources.find(([key]) => key === k)?.[1];
                return (
                  <tr key={k}>
                    <td>{info.url ? <a href={safeHref(info.url)} target="_blank" rel="noreferrer">{info.name} ↗</a> : <b>{info.name}</b>}</td>
                    <td className="s">{info.holds || '—'}</td>
                    <td className="s">{info.licence || '—'}</td>
                    <td className="s">{info.region}</td>
                    <td>{s ? <>{s.books.toLocaleString()} book{s.books === 1 ? '' : 's'} · {big(s.words)}</> : <span className="s">none</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
      {madeHere ? <div className="s mt">The {madeHere.toLocaleString()} books made here are not fetched from a source: they are the derived type above.</div> : null}

      {years ? (
        <>
          <div className="k mt">Dates <span className="s">the writers’ years (published, else birth + 40) — drag either handle to narrow the books; undated books stay in unless you clear the box</span></div>
          <div className="bdates">
            <Slider
              className="uislider bdaterange"
              aria-label="Writers' years"
              min={lo}
              max={hi}
              step={1}
              thumbAlignment="edge"
              value={[from, to]}
              onValueChange={(v) => {
                if (Array.isArray(v) && v.length >= 2) {
                  setRange([Math.min(v[0], v[1]), Math.max(v[0], v[1])]);
                }
              }}
            >
              <SliderControl className="uislider-control">
                <SliderTrack className="uislider-track">
                  <SliderIndicator className="uislider-fill" />
                  <SliderThumb index={0} className="uislider-thumb" aria-label="earliest year" />
                  <SliderThumb index={1} className="uislider-thumb" aria-label="latest year" />
                </SliderTrack>
              </SliderControl>
            </Slider>
            <div className="bdnum"><b>{from}</b> – <b>{to}</b>{from !== lo || to !== hi ? <span className="s"> of {lo}–{hi}</span> : null}</div>
            <div className="bdopts">
              <span className="s">{shown.length.toLocaleString()} of {mine.length.toLocaleString()} books · {big(shownWords)} words</span>
              {undatedCount ? (
                <label className="s" title="books with no writer year in the catalogue">
                  <input type="checkbox" checked={undated} onChange={(e) => setUndated(e.target.checked)} /> undated ({undatedCount.toLocaleString()})
                </label>
              ) : null}
              {from !== lo || to !== hi || !undated ? (
                <button type="button" className="selchip" onClick={() => { setRange(null); setUndated(true); }}>all years</button>
              ) : null}
            </div>
          </div>
        </>
      ) : null}

      <div className="k mt">Statistics <span className="s">what the cards and the dates leave: books and words by source, type, voice and decade, then the Source × type cross-tab</span></div>
      {shown.length ? (
        <>
          <div className="bsummary">{shown.length === mine.length && shownWords === words
            ? <><b>{shown.length.toLocaleString()}</b> books · <b>{big(shownWords)}</b> words</>
            : <><b>{shown.length.toLocaleString()}</b> of {mine.length.toLocaleString()} books · <b>{big(shownWords)}</b> of {big(words)} words</>}{kind ? ` · type ${kind}` : ''}{src ? ` · ${sourceName(src)}` : ''}{from !== lo || to !== hi ? ` · ${from}–${to}` : ''}{undated ? '' : ' · undated excluded'}</div>

          <div className="selgrid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))' }}>
            <div>
              <div className="k">By source <span className="s">fetched books; the made-here books are the derived type</span></div>
              <div className="scroll"><table className="selbooks">
                <thead><tr><th>source</th><th>books</th><th>words</th><th>share</th><th>years</th></tr></thead>
                <tbody>
                  {bySource.map((s) => {
                    const info = sourceInfo(s.key);
                    return (
                      <tr key={s.key}>
                        <td title={info.holds}>{info.url ? <a href={safeHref(info.url)} target="_blank" rel="noreferrer">{s.name} ↗</a> : s.name}</td>
                        <td>{s.books.toLocaleString()}</td><td>{big(s.words)}</td><td>{share(s.words)}</td><td className="s">{span(s)}</td>
                      </tr>
                    );
                  })}
                  {bySource.length ? null : <tr><td colSpan={5} className="s">no fetched source in this view</td></tr>}
                </tbody>
              </table></div>
            </div>

            <div>
              <div className="k">By type <span className="s">one kind to a book, the first rule that matched</span></div>
              <div className="scroll"><table className="selbooks">
                <thead><tr><th>type</th><th>books</th><th>words</th><th>share</th><th>years</th></tr></thead>
                <tbody>
                  {byKind.map((s) => (
                    <tr key={s.key} title={br.kinds?.[s.key] || ''}>
                      <td>{s.name}</td><td>{s.books.toLocaleString()}</td><td>{big(s.words)}</td><td>{share(s.words)}</td><td className="s">{span(s)}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </div>

            <div>
              <div className="k">By voice <span className="s">who speaks: the Church, the press, a body, this library itself, any other writer</span></div>
              <div className="scroll"><table className="selbooks">
                <thead><tr><th>voice</th><th>books</th><th>words</th><th>share</th></tr></thead>
                <tbody>
                  {byVoice.map((s) => (
                    <tr key={s.key} title={br.voices?.[s.key] || ''}>
                      <td>{s.name}</td><td>{s.books.toLocaleString()}</td><td>{big(s.words)}</td><td>{share(s.words)}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </div>

            <div>
              <div className="k">By region <span className="s">the collection’s home, not the writer’s nationality; Trove’s newspapers are still walled, the book affiliates are PGA and Faded Page</span></div>
              <div className="scroll"><table className="selbooks">
                <thead><tr><th>region</th><th>books</th><th>words</th><th>share</th><th>years</th></tr></thead>
                <tbody>
                  {byRegion.map((r) => (
                    <tr key={r.key}>
                      <td>{r.name}</td><td>{r.books.toLocaleString()}</td><td>{r.words ? big(r.words) : '–'}</td><td>{r.words ? share(r.words) : '–'}</td><td className="s">{r.books ? span(r) : '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <div className="k">By decade <span className="s">the writers' years; undated books have none</span></div>
              <div className="scroll"><table className="selbooks">
                <thead><tr><th>decade</th><th /><th>books</th><th>words</th></tr></thead>
                <tbody>
                  {decades.map((d) => (
                    <tr key={d.key}>
                      <td>{d.key}</td>
                      <td style={{ width: '45%' }}><div className="selbar" style={{ minWidth: 90 }}><i style={{ width: `${(100 * d.words / decadeMax).toFixed(0)}%` }} /></div></td>
                      <td>{d.books.toLocaleString()}</td><td>{big(d.words)}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </div>
          </div>

          <div className="k mt">Source × type <span className="s">books in each fetched source by type — the cross-tab behind the cards; the made-here books are not a source and stay out</span></div>
          <div className="scroll">
            <table className="selbooks statmatrix">
              <thead><tr><th>source</th>{matrix.cols.map((c) => <th key={c}>{c}</th>)}<th>all</th></tr></thead>
              <tbody>
                {bySource.map((r) => (
                  <tr key={r.key}>
                    <th scope="row">{r.name}</th>
                    {matrix.cols.map((c) => {
                      const n = matrix.cells.get(`${r.key}\u0000${c}`) || 0;
                      return <td key={c} className={n ? '' : 'zero'}>{n || '·'}</td>;
                    })}
                    <td><b>{r.books.toLocaleString()}</b></td>
                  </tr>
                ))}
                {bySource.length ? (
                  <tr className="govcat">
                    <th scope="row">all</th>
                    {matrix.cols.map((c, i) => <td key={c}><b>{colTotals[i].toLocaleString()}</b></td>)}
                    <td><b>{matrixTotal.toLocaleString()}</b></td>
                  </tr>
                ) : <tr><td colSpan={matrix.cols.length + 2} className="s">no fetched source in this view</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      ) : <div className={emptyCls()}>nothing in the library matches these filters</div>}

      <p className="s mt">The year is an estimate (no catalogue we hold gives a publication date); the type is the first rule that matches, and the words are the library's count. This page counts what is held, not what is translated; the books themselves and the reader are in the <a href="/library">Library</a>.</p>
    </>
  );
}
