// One wing of the Library in detail (26 November, Justin: "a wing should allow clicking to open a more detailed page
// for each wing"): what it is read for, how each ship size's reading of it splits across its collections, and each
// collection's land of origin, language, sources and what each size reads of it. It reads the same document as the
// wings page (/api/wings/library, thorp/library_doc.py), so the two cannot disagree.
//
// 27 November, the five changes: the bars come first and their key is the page's index; a collection is one line
// until opened; the ship table keeps its numbers and puts the list files behind a toggle; the book count is a
// button that says what it opens; a source opens its own page here, and the other wings are a tap away.
import { useEffect, useState } from 'react';
import { useApi } from '@/lib/useApi';
import BooksModal, { type BooksTarget } from './BooksModal';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { ProposalCollections, type Proposal, type ProposalRow } from './LibraryProposal';
import {
  buildWingQuery,
  computeSelectionStageStats,
  fourBandShares,
  parseContextParam,
  parseModeParam,
  STAGE_LABELS,
  type ContextBins,
  type ContextFilterKey,
  type ContextFilterMode,
  type PackingKind,
} from '@/lib/contextStages';
// the wings' own styles (28 November: the page lost them when Wings by question, which imported them, left it)
import '@/styles/wings.css';
import { Tip } from '@/components/ui/tooltip';
import { scrollMotion } from '@/lib/pageScroll';

interface Selection {
  lists: string[]; passes: number; status: string; books?: number | null; tokens?: number | null;
  sailed_passes?: number | null; voyage?: string | null; tokeniser?: string | null;
  /** what the size's latest charter reads of it (28 November), book by book */
  charter_books?: number; charter_tokens?: number; charter_read?: number;
  by_context?: ContextBins | null; spans_estimated?: boolean;
}
/** where text comes from (26 November): a source's share of the characters, named from the catalogue */
interface SourceRow {
  key: string; share: number; name: string; publisher?: string | null; licence?: string | null; url?: string | null;
  holds?: string | null; page?: string | null;
}
interface Collection {
  key: string; name: string; about: string; origin: string; language: string; sources?: Record<string, number>; source_rows?: SourceRow[];
  /** its characters in the register, where the API counts them (weights its sources on a room's page) */
  chars?: number | null;
  was_wing?: string; note?: string; above_4x?: { max_passes: number; why: string; said: string };
  edition: number; editions: number; made: string; by_size: Record<string, Selection | null>;
  /** the room of its wing it sits in (28 November, decision 577) */
  room?: string;
  packing?: PackingKind;
}
interface Room { key: string; name: string; about: string }
interface WingRow { key: string; name: string; aim: string; language: string; cap: number; collections: Collection[]; source_rows?: SourceRow[]; rooms?: Room[] }
interface Plan {
  as_of: string; sizes: Record<string, { key: string; params?: number | null; note?: string }>;
  origins: Record<string, string>; languages: Record<string, string>; wings: WingRow[];
  reading: Record<string, { tokens_read: number; by_wing: Record<string, { tokens_read: number; share: number | null }> }>;
  /** a size's proposed corpus (28 November), shown on each wing's page */
  proposals?: Record<string, Proposal>;
}

const tok = (n?: number | null): string =>
  n == null ? '—' : n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : `${n}`;
const pct = (v?: number | null): string => (v == null ? '—' : `${v < 0.01 ? (100 * v).toFixed(2) : (100 * v).toFixed(1)}%`);
const LANG: Record<string, string> = { 'en-AU': 'Australian English', 'en-GB': 'British English', 'en-US': 'American English', en: 'English', code: 'code', xh: 'isiXhosa' };
const ORIGIN: Record<string, string> = {
  australia: 'Australia', 'britain-ireland': 'Britain & Ireland', 'north-america': 'North America',
  'commonwealth-other': 'the Commonwealth', elsewhere: 'elsewhere', mixed: 'mixed', 'code-written': 'written by code',
  'teacher-written': 'written by a teacher model', unknown: 'unknown',
};
const read = (s?: Selection | null): number =>
  s?.charter_read != null ? s.charter_read : s?.tokens ? s.tokens * s.passes : 0;
/** a segment this share of its bar or more prints its percentage on itself */
const LABEL_AT = 0.1;
/** sources shown before "all n sources" */
const SOURCES_SHOWN = 5;

/** where a selection was drawn from, said once: "drawn for the 70m's next voyage", or "drawn · from <voyage>" */
const drawnFrom = (s: Selection): string =>
  !s.voyage ? s.status : s.voyage.toLowerCase().startsWith(s.status.toLowerCase()) ? s.voyage : `${s.status} from ${s.voyage}`;

function Sources({ rows, label }: { rows: SourceRow[]; label: string }) {
  const [all, setAll] = useState(false);
  if (!rows.length) return <p className="lp-sub">No source recorded.</p>;
  const shown = all ? rows : rows.slice(0, SOURCES_SHOWN);
  return (
    <>
      <ul className="lw-sources" aria-label={label}>
        {shown.map((r) => {
          const by = [r.publisher && r.publisher !== r.name ? r.publisher : null, r.licence].filter(Boolean).join(' · ') || r.key;
          return (
            <li className="lw-src" key={r.key}>
              <span className="lw-srcname">
                <span className="lw-srcline">
                  {r.page ? <a href={`/library/sources/${encodeURIComponent(r.page)}`}>{r.name}</a> : <span>{r.name}</span>}
                  {r.url ? (
                    <Tip label="at its publisher"><a className="lw-out" href={r.url} target="_blank" rel="noopener noreferrer" aria-label={`${r.name} at its publisher (opens a new tab)`}>↗</a></Tip>
                  ) : null}
                </span>
                <span className="lp-sub">{by}</span>
              </span>
              <span className="lw-srcbar" aria-hidden="true"><span style={{ width: `${Math.max(1, 100 * r.share)}%` }} /></span>
              <span className="lp-sub lw-srcpct">{pct(r.share)}</span>
            </li>
          );
        })}
      </ul>
      {rows.length > SOURCES_SHOWN ? (
        <button type="button" className="lw-more" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? `the first ${SOURCES_SHOWN} only` : `all ${rows.length} sources`}
        </button>
      ) : null}
    </>
  );
}

/** one collection: a line that says who reads how much of it, opening to its facts, sources and table */
function CollectionCard({ c, i, w, sizes, origins, proposed, open, onToggle, onBooks, ctx, ctxMode }: {
  c: Collection; i: number; w: WingRow; sizes: string[]; origins: Record<string, string>;
  proposed: Record<string, ProposalRow>; open: boolean;
  onToggle: (key: string, open: boolean) => void; onBooks: (t: BooksTarget) => void;
  ctx: ContextFilterKey; ctxMode: ContextFilterMode;
}) {
  const packing: PackingKind = c.packing ?? 'chunkable';
  const readers = sizes.filter((s) => c.by_size[s]);
  const propSizes = sizes.filter((s) => !c.by_size[s] && proposed[s]?.read);
  const none = sizes.filter((s) => !c.by_size[s] && !proposed[s]?.read);
  const resailed = readers.some((s) => { const x = c.by_size[s]!; return x.sailed_passes != null && x.sailed_passes > x.passes; });
  const maxPasses = c.above_4x ? c.above_4x.max_passes : w.cap;
  const stageBySize = Object.fromEntries(
    readers.map((s) => [s, computeSelectionStageStats(c.by_size[s], ctx, ctxMode, packing)] as const),
  );
  const anyEligible = ctx === 'all' || readers.some((s) => stageBySize[s].read > 0 || !stageBySize[s].hasBins);
  const primarySel = c.by_size['70m'] || c.by_size['7m'] || readers.map((s) => c.by_size[s]).find(Boolean) || null;
  const bands = fourBandShares(primarySel?.by_context);
  const maxDeferred = readers.reduce((acc, s) => Math.max(acc, stageBySize[s]?.deferredRead ?? 0), 0);
  return (
    <article className={`bay pad lw-col${!anyEligible ? ' lw-col-empty' : ''}`} id={c.key} aria-labelledby={`lw-${c.key}`}>
      <details open={open} onToggle={(e) => onToggle(c.key, (e.currentTarget as HTMLDetailsElement).open)}>
        <summary className="lw-colsum">
          <h2 id={`lw-${c.key}`} className="inscribed lw-h2">
            <i className={`lw-dot lw-c${i % 8}`} aria-hidden="true" />
            {c.name}
            <span className={`lw-packtag lw-pack-${packing}`} title={packing === 'atomic' ? 'Atomic structured episodes: must fit whole inside context window' : 'Chunkable continuous prose/code: windows cleanly at any context; long spans needed for 8k+'}>
              {packing}
            </span>
          </h2>
          <span className="lw-colreads">
            {readers.length || propSizes.length ? (
              <>
                {readers.map((s) => {
                  const st = stageBySize[s];
                  const r = ctx !== 'all' && st?.hasBins ? st.read : read(c.by_size[s]);
                  const pr = proposed[s];
                  return <span key={s}><b>{s}</b> {r ? tok(r) : pr?.read && ctx === 'all' ? <>{tok(pr.read)} <i className="lp-sub">proposed</i></> : tok(r)}</span>;
                })}
                {ctx === 'all' ? propSizes.map((s) => (
                  <span key={s}><b>{s}</b> {tok(proposed[s].read)} <i className="lp-sub">proposed</i></span>
                )) : null}
              </>
            ) : <span>no ship reads it</span>}
          </span>
          <span className="lw-chev" aria-hidden="true" />
        </summary>
        <div className="lw-colbody">
          <p className="lp-aim">{c.about}</p>
          {bands.total > 0 ? (
            <div className="lw-ctxbox">
              <div className="lw-ctxstrip" aria-label={`Span length mix for ${c.name}`}>
                <span className="lw-ctx-2k" style={{ flexGrow: bands.le2k }} title={`≤2k: ${pct(bands.le2k)}`} />
                <span className="lw-ctx-4k" style={{ flexGrow: bands.b2k4k }} title={`2k–4k: ${pct(bands.b2k4k)}`} />
                <span className="lw-ctx-8k" style={{ flexGrow: bands.b4k8k }} title={`4k–8k: ${pct(bands.b4k8k)}`} />
                <span className="lw-ctx-16k" style={{ flexGrow: bands.ge8k }} title={`8k+: ${pct(bands.ge8k)}`} />
              </div>
              <div className="lw-ctxlegend lp-sub">
                <span><i className="lw-ctx-2k" />≤2k {pct(bands.le2k)}</span>
                <span><i className="lw-ctx-4k" />2k–4k {pct(bands.b2k4k)}</span>
                <span><i className="lw-ctx-8k" />4k–8k {pct(bands.b4k8k)}</span>
                <span><i className="lw-ctx-16k" />8k+ {pct(bands.ge8k)}</span>
              </div>
              {ctx !== 'all' && maxDeferred > 0 ? (
                <p className="lw-deferred">
                  Up to <b>{tok(maxDeferred)}</b> tokens in episodes longer than {ctx} are held back for a larger context stage so turns are never cut mid-episode.
                </p>
              ) : null}
            </div>
          ) : null}
          <dl className="lw-facts-list">
            <div><dt>land of origin</dt><dd>{ORIGIN[c.origin] || c.origin}<span className="lp-sub">{origins[c.origin]}</span></dd></div>
            <div><dt>language</dt><dd>{LANG[c.language] || c.language}</dd></div>
            <div>
              <dt>context packing</dt>
              <dd>
                {packing === 'atomic' ? 'Atomic episodes' : 'Chunkable text'}
                <span className="lp-sub">
                  {packing === 'atomic'
                    ? 'Structured turns/traces kept whole inside context (never sliced mid-episode)'
                    : 'Continuous prose/code windowed at 2k/4k; contiguous ≥4k spans used at 8k'}
                </span>
              </dd>
            </div>
            {c.above_4x ? (
              <div><dt>most passes</dt><dd>{c.above_4x.max_passes}× (named above 4×)<span className="lp-sub">{c.above_4x.why}</span></dd></div>
            ) : null}
          </dl>
          <h3 className="lw-h3 smallcaps">Where it comes from</h3>
          <Sources rows={c.source_rows || []} label={`Where ${c.name} comes from`} />
          {c.note ? <p className="lp-note">{c.note}</p> : null}
          {readers.length || propSizes.length ? (
            <div className="lp-scroll">
              <table className="lp-table lw-table">
                <thead>
                  <tr><th scope="col">ship</th><th scope="col">passes</th><th scope="col">books</th><th scope="col">{ctx !== 'all' ? `${ctx} unique` : 'unique tokens'}</th><th scope="col">{ctx !== 'all' ? `${ctx} read` : 'tokens read'}</th></tr>
                </thead>
                <tbody>
                  {readers.map((s) => {
                    const sel = c.by_size[s]!;
                    const st = stageBySize[s];
                    const pr = proposed[s];
                    const was = sel.sailed_passes != null && sel.sailed_passes > sel.passes;
                    const shownUnique = ctx !== 'all' && st?.hasBins ? st.unique : (sel.tokens ?? pr?.unique);
                    const shownRead = ctx !== 'all' && st?.hasBins ? st.read : (read(sel) || pr?.read);
                    return (
                      <tr key={s}>
                        <th scope="row">{s}{!sel.tokens && pr ? <span className="lp-sub"> proposed</span> : null}</th>
                        <td>
                          {sel.passes}×
                          {was ? <span className={`lp-sub${sel.sailed_passes! > maxPasses ? ' lp-was' : ''}`}>sailed {sel.sailed_passes}×</span> : null}
                        </td>
                        <td>
                          {sel.books ? (
                            <button type="button" className="lw-booksbtn" aria-haspopup="dialog"
                              aria-label={`${sel.books.toLocaleString()} books: the ${s}'s list of ${c.name}`}
                              onClick={() => onBooks({
                                collection: c.name, size: s, lists: sel.lists,
                                ctx: ctx !== 'all' ? ctx : undefined,
                                mode: ctx !== 'all' ? ctxMode : undefined,
                                packing,
                                tokeniser: sel.tokeniser || undefined,
                              })}>
                              {sel.books.toLocaleString()} books <span aria-hidden="true">›</span>
                            </button>
                          ) : '—'}
                        </td>
                        <td>{tok(shownUnique)}</td>
                        <td>
                          {tok(shownRead)}
                          {sel.charter_books === 0 ? <span className="lp-sub">not in its charter</span> : null}
                          {ctx !== 'all' && st?.deferredRead ? <span className="lp-sub">{tok(st.deferredRead)} deferred</span> : null}
                        </td>
                      </tr>
                    );
                  })}
                  {propSizes.map((s) => {
                    const pr = proposed[s];
                    return (
                      <tr key={s}>
                        <th scope="row">{s} <span className="lp-sub">proposed</span></th>
                        <td>{pr.passes}×</td>
                        <td>
                          {pr.lists?.length && pr.books ? (
                            <button type="button" className="lw-booksbtn" aria-haspopup="dialog"
                              aria-label={`${pr.books.toLocaleString()} books: the ${s}'s list of ${c.name}`}
                              onClick={() => onBooks({ collection: c.name, size: s, lists: pr.lists! })}>
                              {pr.books.toLocaleString()} books <span aria-hidden="true">›</span>
                            </button>
                          ) : '—'}
                        </td>
                        <td>{tok(pr.unique)}</td>
                        <td>{tok(pr.read)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
          {none.length ? <p className="lp-sub lw-none">{none.join(', ')} {none.length > 1 ? 'read' : 'reads'} none of it.</p> : null}
          {resailed ? (
            <p className="lp-sub lw-none">
              sailed n×: what the ship's last voyage read of it; the Library now draws it at the passes shown, never more than {maxPasses}×.
            </p>
          ) : null}
          {readers.length ? (
            <details className="lw-listsd">
              <summary>the list files</summary>
              <dl>
                {readers.map((s) => {
                  const sel = c.by_size[s]!;
                  return (
                    <div key={s}>
                      <dt>{s}</dt>
                      <dd>{sel.lists.map((l) => <code key={l}>{l}</code>)}<span className="lp-sub">{drawnFrom(sel)}</span></dd>
                    </div>
                  );
                })}
              </dl>
            </details>
          ) : null}
        </div>
      </details>
    </article>
  );
}

/** a room's sources: its collections' source rows merged, each weighted by its collection's characters (or equally) */
function roomSources(cols: Collection[]): SourceRow[] {
  const weights = cols.map((c) => c.chars || 0);
  const total = weights.reduce((a, b) => a + b, 0);
  const by = new Map<string, SourceRow>();
  cols.forEach((c, k) => {
    const wgt = total ? weights[k] / total : 1 / cols.length;
    for (const r of c.source_rows || []) {
      const had = by.get(r.key);
      by.set(r.key, had ? { ...had, share: had.share + r.share * wgt } : { ...r, share: r.share * wgt });
    }
  });
  return [...by.values()].sort((a, b) => b.share - a.share);
}

/** a room's own address (11 December, Justin: "in the UI we need to be able to navigate to rooms") */
export const roomHref = (wing: string, room: string, qs = ''): string => `/library/wings/${wing}/${room}${qs}`;

function LibraryWing({ wingKey, roomKey }: { wingKey: string; roomKey?: string }) {
  const api = useApi<Plan>('/api/wings/library', 300000);
  const [books, setBooks] = useState<BooksTarget | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [shipParam, setShipParam] = useState<string | null>(null);
  const [ctx, setCtx] = useState<ContextFilterKey>('all');
  const [ctxMode, setCtxMode] = useState<ContextFilterMode>('eligible');
  const [hideEmpty, setHideEmpty] = useState(false);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(location.search);
      setShipParam(sp.get('ship'));
      setCtx(parseContextParam(sp.get('ctx')));
      setCtxMode(parseModeParam(sp.get('mode')));
    } catch { /* no address */ }
  }, []);

  const syncUrl = (nextCtx: ContextFilterKey, nextMode: ContextFilterMode) => {
    try {
      const qs = buildWingQuery(shipParam, nextCtx, nextMode);
      history.replaceState(null, '', `${location.pathname}${qs}${location.hash}`);
    } catch { /* no history */ }
  };

  // a link into a collection (#australian-web, from the key or from elsewhere) opens it and brings it into view
  const openAt = (key: string, scroll: boolean) => {
    setOpen((o) => (o.has(key) ? o : new Set(o).add(key)));
    if (scroll) requestAnimationFrame(() => document.getElementById(key)?.scrollIntoView({ block: 'start', behavior: scrollMotion() }));
  };
  const ready = !!api.data;
  useEffect(() => {
    if (!ready) return;
    const fromHash = () => { const k = decodeURIComponent(location.hash.slice(1)); if (k && document.getElementById(k)) openAt(k, true); };
    fromHash();
    addEventListener('hashchange', fromHash);
    return () => removeEventListener('hashchange', fromHash);
  }, [ready]);

  if (api.error) return <section className="wings"><div className="lull wreck" role="alert"><b>The wing could not be read</b><span>{api.error}</span></div></section>;
  if (!api.data) return <section className="wings"><div className="lull"><b>Opening the wing</b><span className="seam" role="status" aria-label="Loading the wing" /></div></section>;
  const p = api.data;
  const w = p.wings.find((x) => x.key === wingKey);
  if (!w) return <section className="wings"><a className="record-back" href="/library/wings">← the wings</a><p>No wing named {wingKey}.</p></section>;
  const sizes = Object.keys(p.sizes);
  const toggle = (key: string, isOpen: boolean) => setOpen((o) => {
    if (o.has(key) === isOpen) return o;
    const n = new Set(o);
    if (isOpen) n.add(key); else n.delete(key);
    return n;
  });
  // a wing's rooms, and its holding shelf for collections not yet sorted into one (28 November, decision 580)
  const shelf = { key: 'unsorted', name: 'The holding shelf, to sort', about: 'Read whole until each article and page is labelled by subject and drawn into the rooms.' };
  const rooms = [...(w.rooms || []), ...(w.collections.some((c) => c.room === 'unsorted') ? [shelf] : [])];
  // one room's page (11 December): the wing's page cut to the collections in that room
  const room = roomKey ? rooms.find((r) => r.key === roomKey) : undefined;
  if (roomKey && !room) return <section className="wings"><a className="record-back" href={`/library/wings/${w.key}`}>← {w.name}</a><p>{w.name} has no room named {roomKey}.</p></section>;
  const cols = room ? w.collections.filter((c) => c.room === room.key) : w.collections;
  const allOpen = cols.length > 0 && cols.every((c) => open.has(c.key));
  const idle = sizes.filter((s) => !cols.some((c) => read(c.by_size[s])) && (room || !p.proposals?.[s]));
  const linkQs = buildWingQuery(shipParam, ctx, ctxMode);
  const ctxOpts: ContextFilterKey[] = ['all', '2k', '4k', '8k'];
  const colRead = (c: Collection, s: string): number => {
    const sel = c.by_size[s];
    if (!sel) return 0;
    if (ctx === 'all') return read(sel);
    const st = computeSelectionStageStats(sel, ctx, ctxMode, c.packing ?? 'chunkable');
    return st.hasBins ? st.read : read(sel);
  };
  const visibleCols = cols.filter((c) => {
    if (!hideEmpty || ctx === 'all') return true;
    return sizes.some((s) => colRead(c, s) > 0);
  });
  return (
    <section className="wings libplan lw" aria-labelledby="lw-h">
      {room
        ? <a className="record-back" href={`/library/wings/${w.key}${linkQs}`}>← {w.name}</a>
        : <a className="record-back" href={`/library/wings${linkQs}`}>← the wings</a>}
      <header className="wing-head">
        <div className="records-kicker smallcaps">Nothing Up · the Library · {room ? <>a room of <a href={`/library/wings/${w.key}${linkQs}`}>{w.name}</a></> : 'a wing'} · edition 1, {p.as_of}</div>
        <h1 id="lw-h" className="inscribed">{room ? room.name : w.name}</h1>
        <p className="wing-line">{room ? room.about : w.aim}</p>
        <p className="lp-sub lw-facts">
          {room ? null : <>aims at {LANG[w.language] || w.language} · no collection read more than {w.cap}× unless named above 4× ·{' '}</>}
          {!room && rooms.length ? `${rooms.length} rooms · ` : ''}{cols.length} {cols.length === 1 ? 'collection' : 'collections'}
        </p>
      </header>
      <nav className="lw-wings" aria-label="The Library's wings">
        {p.wings.map((x) => (
          <a key={x.key} href={`/library/wings/${x.key}${linkQs}`} aria-current={x.key === w.key && !room ? 'page' : undefined}>{x.name}</a>
        ))}
      </nav>
      {rooms.length ? (
        <nav className="lw-wings lw-rooms" aria-label={`${w.name}'s rooms`}>
          <span className="lp-ctxlbl smallcaps">Rooms</span>
          {rooms.map((r) => (
            <a key={r.key} href={roomHref(w.key, r.key, linkQs)} aria-current={r.key === room?.key ? 'page' : undefined}>
              {r.name} <span className="lp-sub">{w.collections.filter((c) => c.room === r.key).length}</span>
            </a>
          ))}
        </nav>
      ) : null}

      <div className="lp-ctxbar lw-ctxbar" aria-label="Filter wing by context size">
        <div className="lp-ctxgroup" role="radiogroup" aria-label="Context size">
          <span className="lp-ctxlbl smallcaps">Context</span>
          {ctxOpts.map((opt) => (
            <Tip key={opt} label={STAGE_LABELS[opt].hint}><button
              type="button"
              role="radio"
              aria-checked={ctx === opt}
              className={ctx === opt ? 'on' : ''}
              onClick={() => { setCtx(opt); syncUrl(opt, ctxMode); }}
            >
              {STAGE_LABELS[opt].label}
            </button></Tip>
          ))}
        </div>
        {ctx !== 'all' ? (
          <div className="lp-ctxmode" role="radiogroup" aria-label="Context filter mode">
            <button type="button" role="radio" aria-checked={ctxMode === 'eligible'} className={ctxMode === 'eligible' ? 'on' : ''}
              onClick={() => { setCtxMode('eligible'); syncUrl(ctx, 'eligible'); }}>Stage-eligible</button>
            <button type="button" role="radio" aria-checked={ctxMode === 'strict'} className={ctxMode === 'strict' ? 'on' : ''}
              onClick={() => { setCtxMode('strict'); syncUrl(ctx, 'strict'); }}>Strict bucket</button>
            <label className="lp-hideempty">
              <input type="checkbox" checked={hideEmpty} onChange={(e) => setHideEmpty(e.target.checked)} />
              <span>hide empty</span>
            </label>
          </div>
        ) : null}
      </div>

      <div className="bay pad lw-sizes">
        <h2 className="inscribed lw-h2">What each ship reads of it{ctx !== 'all' ? ` (${ctx} ${ctxMode === 'eligible' ? 'stage-eligible' : 'strict'})` : ''}</h2>
        {sizes.map((s) => {
          const total = cols.reduce((a, c) => a + colRead(c, s), 0);
          const share = room ? null : p.reading[s]?.by_wing[w.key]?.share;
          if (!total) return null;
          return (
            <div className="lw-size" key={s}>
              <div className="lw-sizehead">
                <b>{s}</b>
                <span className="lp-sub">{tok(total)} tokens read{ctx !== 'all' ? ` eligible at ${ctx}` : share != null ? ` · ${pct(share)} of all it reads` : ''}</span>
              </div>
              <div className="lw-bar" role="img" aria-label={`${s}: ${cols.filter((c) => colRead(c, s)).map((c) => `${c.name} ${pct(colRead(c, s) / total)}`).join(', ')}`}>
                {cols.map((c) => {
                  const i = w.collections.indexOf(c);
                  const r = colRead(c, s);
                  if (!r) return null;
                  const f = r / total;
                  return (
                    <span key={c.key} className={`lw-seg lw-c${i % 8}`} style={{ flexGrow: f }} title={`${c.name}: ${pct(f)}, ${tok(r)}`}>
                      {f >= LABEL_AT ? <span className="lw-seglabel">{Math.round(100 * f)}%</span> : null}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
        {(room ? [] : Object.values(p.proposals || {})).map((pr) => {
          // a proposed ship (28 November: "this page needs to include the 300m"): its proposed reading of the wing,
          // a segment a collection, in the collection's colour where the Library holds it, else its state's
          const pw = pr.wings.find((x) => x.key === w.key);
          if (!pw || !pw.read) return null;
          const at = new Map(w.collections.map((c, i) => [c.key, i]));
          return (
            <div className="lw-size" key={pr.size}>
              <div className="lw-sizehead">
                <b>{pr.size} <span className="lp-sub lw-proposedtag">proposed</span></b>
                <span className="lp-sub">
                  {tok(pw.read)} tokens to read · {pct(pw.share)} of all she reads (her aim) · {tok(pw.held_read + pw.gathering_read)} held or gathering
                  {pw.short_unique ? ` · short ${tok(pw.short_unique)} of text` : ''} · <a href="#proposed">her collections</a>
                </span>
              </div>
              <div className="lw-bar" role="img" aria-label={`${pr.size} proposed: ${pw.rows.filter((r) => r.read).map((r) => `${r.name} ${pct(r.read / pw.read)}`).join(', ')}`}>
                {pw.rows.map((r) => {
                  if (!r.read) return null;
                  const f = r.read / pw.read;
                  const i = at.get(r.key);
                  return (
                    <span key={r.key} className={`lw-seg ${i != null ? `lw-c${i % 8}` : `lw-st lw-st-${r.state}`}`} style={{ flexGrow: f }}
                      title={`${r.name}: ${pct(f)}, ${tok(r.read)} (${r.state.replace('-', ' ')})`}>
                      {f >= LABEL_AT ? <span className="lw-seglabel">{Math.round(100 * f)}%</span> : null}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
        {idle.length ? <p className="lp-sub lw-none">{idle.join(', ')} {idle.length > 1 ? 'read' : 'reads'} none of this {room ? 'room' : 'wing'}.</p> : null}
        {(room ? [room] : rooms.length ? rooms : [null]).map((rm) => {
          const inRoom = w.collections.map((c, i) => ({ c, i })).filter(({ c }) => !rm || c.room === rm.key);
          if (!inRoom.length) return null;
          return (
            <div key={rm?.key || 'all'} className="lw-keyroom">
              {rm && !room ? <a className="lw-keyroomname" href={roomHref(w.key, rm.key, linkQs)}><b>{rm.name}</b></a> : null}
              <ul className="lw-key" aria-label={rm ? `${rm.name}: open a collection` : 'The collections: open one'}>
                {inRoom.map(({ c, i }) => (
                  <li key={c.key}>
                    <a href={`#${c.key}`} onClick={(e) => { e.preventDefault(); history.replaceState(null, '', `#${c.key}`); openAt(c.key, true); }}>
                      <i className={`lw-c${i % 8}`} aria-hidden="true" />{c.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {(room ? [] : Object.values(p.proposals || {})).map((pr) => <ProposalCollections key={pr.size} p={pr} wingKey={w.key} onBooks={setBooks} />)}

      <div className="lw-colshead">
        <h2 className="inscribed lw-h2">The collections</h2>
        <button type="button" className="lw-more" onClick={() => setOpen(allOpen ? new Set() : new Set(cols.map((c) => c.key)))}>
          {allOpen ? 'close all' : 'open all'}
        </button>
      </div>
      {visibleCols.map((c, vi) => {
        const i = w.collections.indexOf(c);
        // a room's heading before its first collection (28 November: five wings with rooms beneath them), on the
        // wing's page only; its name opens the room's own page (11 December)
        const rm = room ? undefined : rooms.find((r) => r.key === c.room);
        const first = rm && (vi === 0 || visibleCols[vi - 1].room !== c.room);
        return (
          <div key={c.key}>
            {first ? (
              <div className="lw-room" id={`room-${rm!.key}`}>
                <h3 className="inscribed lw-roomname"><a href={roomHref(w.key, rm!.key, linkQs)}>{rm!.name}</a></h3>
                <p className="lp-sub">{rm!.about}</p>
              </div>
            ) : null}
            <CollectionCard
              c={c} i={i} w={w} sizes={sizes} origins={p.origins || {}}
              proposed={Object.fromEntries(
                Object.entries(p.proposals || {})
                  .map(([sz, pr]) => [sz, pr.wings.find((pw) => pw.key === w.key)?.rows.find((r) => r.key === c.key)] as const)
                  .filter((x): x is [string, ProposalRow] => !!x[1]),
              )}
              open={open.has(c.key)} onToggle={toggle} onBooks={setBooks}
              ctx={ctx} ctxMode={ctxMode}
            />
          </div>
        );
      })}
      {room && !cols.length ? <p className="lull">Nothing is shelved in this room yet.</p> : null}
      {/* where its text comes from, at the end (28 November, Justin: "this section should go at the end") */}
      <div className="bay pad lw-from lw-fromend">
        <h2 className="inscribed lw-h2">Where it comes from</h2>
        {room ? (
          <>
            <p className="lp-sub">The sources this room's collections are drawn from, weighted by each collection's characters. Open a source to read its books.</p>
            <Sources rows={roomSources(cols)} label={`Where ${room.name} comes from`} />
          </>
        ) : (
          <>
            <p className="lp-sub">Every book any ship reads of this wing, by its source in the register, as a share of their characters.</p>
            <Sources rows={w.source_rows || []} label={`Where ${w.name} comes from`} />
          </>
        )}
      </div>

      {books ? <BooksModal target={books} onClose={() => setBooks(null)} /> : null}
    </section>
  );
}

export default withErrorBoundary(LibraryWing, 'LibraryWing');
