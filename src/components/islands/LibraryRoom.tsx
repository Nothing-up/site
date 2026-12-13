// One room of the Library, as a reader browses it (12 December 2026). The room has two jobs: a shelf of works a
// person can read, and a register of every record the corpus holds. This page leads with the works, keeps the
// records one tap away, and gives a phone a list it can actually use: the 12 December UX review found the page
// laying itself out at 691px inside a 390px viewport, with every Read button off-screen.
//
// Reads /api/library/tree, /api/library/room and /api/library/room_books (thorp/corpus/library_rooms.py). Filters,
// the shelf, the mode and the page live in the address, so a filtered room can be linked and reloaded.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { TabNav } from '@/components/TabNav';
import { Tip } from '@/components/ui/tooltip';
import { libraryTabs } from '@/lib/libraryTabs';
import {
  LICENCE_NOTE, bookMeta, bookcaseKind, num, readRecent, roomHref, roomMix, words, writerLabel,
  type BooksPayload, type Facet, type Facets, type LicenceGroup, type RecentBook, type RoomBook, type RoomPayload, type Tree, type TreeBookcase,
} from '@/lib/libraryRooms';
import '@/styles/library-rooms.css';

const PAGE = 50;
type SortKey = 'title' | 'author' | 'published' | 'source' | 'size';
type View = 'works' | 'all';
interface Filters {
  licence: string[]; by: string[]; land: string[]; language: string[]; source: string[]; q: string; ymin: string; ymax: string;
  bookcase: string; sort: SortKey; order: 'asc' | 'desc'; view: View;
}
const NONE: Filters = {
  licence: [], by: [], land: [], language: [], source: [], q: '', ymin: '', ymax: '', bookcase: '', sort: 'title', order: 'asc', view: 'works',
};
const list = (v: string | null): string[] => (v ? v.split(',').filter(Boolean) : []);

/** The general shelf is the room's whole stock, not one of its shelves. The API marks it (`staging`); the key is
 *  the fallback for an API process started before the marker (12 December). */
const isStaging = (b: { key: string; staging?: boolean }): boolean => b.staging === true || b.key === 'general-shelf';

/** the names of the shelves a book actually sits on: the general shelf is the room's stock, not one of them */
const shelfNames = (keys: string[], cases: TreeBookcase[]): string[] =>
  keys
    .map((k) => cases.find((c) => c.key === k))
    .filter((c): c is TreeBookcase => !!c && !isStaging(c))
    .map((c) => c.name);

const fromAddress = (): Filters => {
  const sp = new URLSearchParams(location.search);
  const sort = sp.get('sort') as SortKey | null;
  const bookcase = sp.get('bookcase') || '';
  const asked = sp.get('view');
  const view: View = asked === 'all' || (bookcase && bookcaseKind(bookcase) === 'record') ? 'all' : 'works';
  return {
    licence: list(sp.get('licence')), by: list(sp.get('by')), land: list(sp.get('land')), language: list(sp.get('language')),
    source: list(sp.get('source')), q: sp.get('q') || '', ymin: sp.get('from') || '', ymax: sp.get('to') || '', bookcase,
    sort: sort && ['title', 'author', 'published', 'source', 'size'].includes(sort) ? sort : 'title',
    order: sp.get('order') === 'desc' ? 'desc' : 'asc', view,
  };
};
const offsetFromAddress = (): number => Math.max(0, Number(new URLSearchParams(location.search).get('offset')) || 0);

const toParams = (f: Filters, offset: number): URLSearchParams => {
  const sp = new URLSearchParams();
  if (f.licence.length) sp.set('licence', f.licence.join(','));
  if (f.by.length) sp.set('by', f.by.join(','));
  if (f.land.length) sp.set('land', f.land.join(','));
  if (f.language.length) sp.set('language', f.language.join(','));
  if (f.source.length) sp.set('source', f.source.join(','));
  if (f.q.trim()) sp.set('q', f.q.trim());
  if (f.ymin) sp.set('from', f.ymin);
  if (f.ymax) sp.set('to', f.ymax);
  if (f.bookcase) sp.set('bookcase', f.bookcase);
  if (f.view === 'all') sp.set('view', 'all');
  if (f.sort !== 'title') sp.set('sort', f.sort);
  if (f.order !== 'asc') sp.set('order', f.order);
  if (offset) sp.set('offset', String(offset));
  return sp;
};

const BY_NOTE: Record<string, string> = {
  people: 'A published source. The catalogue warns a published set may hold some model-written text it does not mark.',
  model: 'Written by another model (a teacher), so not a person\'s own words.',
  ours: 'Lessons and records written by our own code.',
};
const LAND_NOTE = 'The land the text was written in, taken from its source as a whole. A source that spans many lands reads "More than one land" until its books are split by author.';

function FacetGroup({ title, facets, chosen, onToggle, notes, hideEmpty }: {
  title: string; facets: Facet[]; chosen: string[]; onToggle: (v: string) => void; notes?: Record<string, string>;
  /** leave out the choices that would match nothing here */
  hideEmpty?: boolean;
}) {
  return (
    <fieldset className="lr-facet">
      <legend className="smallcaps">{title}</legend>
      {facets.filter((f) => f.documents || chosen.includes(f.value)).map((f) => (
        <label key={f.value} className={f.documents || chosen.includes(f.value) ? undefined : 'lr-dim'} title={notes?.[f.value]}>
          <input type="checkbox" checked={chosen.includes(f.value)} onChange={() => onToggle(f.value)} />
          <span>{f.label}</span>
          <span className="lr-n">{num(f.documents)}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** the one-line reason the works are worth opening, shown above the Start here list */
const START_NOTE = 'The documents a person can read first: standards, documentation and almanacs. The traces and datasets are under All items.';

/** the six a reader should meet first, in this order; the rest follow by title. Only used for a short works list. */
const START = [
  /WHATWG HTML Living Standard/i,
  /WHATWG Fetch Living Standard/i,
  /WHATWG URL Living Standard/i,
  /The Web Almanac 2025/i,
  /The Svelte documentation/i,
  /The Vite documentation/i,
];
const startRank = (b: RoomBook): number => {
  const i = START.findIndex((re) => re.test(b.title));
  return i < 0 ? START.length : i;
};

function LibraryRoom({ wingKey, roomKey, wingName, roomName, roomAbout }: {
  wingKey: string; roomKey: string; wingName?: string; roomName?: string; roomAbout?: string;
}) {
  const tree = useApi<Tree>('/api/library/tree', 600_000);
  const room = useApi<RoomPayload>(`/api/library/room?wing=${encodeURIComponent(wingKey)}&room=${encodeURIComponent(roomKey)}`, 600_000);
  const [f, setF] = useState<Filters>(NONE);
  const [offset, setOffset] = useState(0);
  const [ready, setReady] = useState(false);
  const [books, setBooks] = useState<RoomBook[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [pageInput, setPageInput] = useState('');
  const [recent, setRecent] = useState<RecentBook[]>([]);
  const seq = useRef(0);
  const pushNext = useRef(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setF(fromAddress());
    setOffset(offsetFromAddress());
    setReady(true);
    setRecent(readRecent());
  }, []);

  // a book can be opened from a link in this room; the reader (lib/reader.ts) owns the URL from there
  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    const id = sp.get('book');
    if (!id) return;
    void import('@/lib/reader').then((m) => m.openBook(id, sp.get('at') ? Number(sp.get('at')) : null, { replace: true }));
  }, []);

  useEffect(() => {
    const refresh = () => setRecent(readRecent());
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('thorp:reading', refresh);
    return () => { window.removeEventListener('focus', refresh); window.removeEventListener('storage', refresh); window.removeEventListener('thorp:reading', refresh); };
  }, []);

  const r = room.data;
  const t = tree.data;
  const w = t?.wings.find((x) => x.key === wingKey);
  const mix = useMemo(() => roomMix(r?.bookcases ?? []), [r]);
  const workCase = mix.worksCases[0];
  // A room with no record shelves is one list: "works" and "all items" would be the same thing, but the old
  // default picked the largest shelf, so the room opened on one bookcase rather than its whole stock (12 December).
  const view: View = mix.recordCases.length ? f.view : 'all';
  const hasTraces = r?.sources.some((s) => s.by === 'model' && s.key === 'reasoning-traces') ?? false;
  const chosenCase = r?.bookcases.find((b) => b.key === f.bookcase);
  const effectiveCase = f.bookcase || (view === 'works' ? workCase?.key ?? '' : '');
  const active = f.licence.length + f.by.length + f.land.length + f.language.length + f.source.length + (f.q.trim() ? 1 : 0) + (f.ymin || f.ymax ? 1 : 0);

  const load = useCallback(async (filters: Filters, atOffset: number) => {
    if (!ready || !r) return;
    const my = ++seq.current;
    setLoading(true); setError(null);
    try {
      const bookcase = filters.bookcase || (view === 'works' ? workCase?.key ?? '' : '');
      const q = new URLSearchParams({ wing: wingKey, room: roomKey, limit: String(PAGE), offset: String(atOffset) });
      if (bookcase) q.set('bookcase', bookcase);
      if (filters.licence.length) q.set('licence', filters.licence.join(','));
      if (filters.by.length) q.set('by', filters.by.join(','));
      if (filters.land.length) q.set('land', filters.land.join(','));
      if (filters.language.length) q.set('language', filters.language.join(','));
      if (filters.source.length) q.set('source', filters.source.join(','));
      if (filters.q.trim()) q.set('q', filters.q.trim());
      if (filters.ymin) q.set('year_min', filters.ymin);
      if (filters.ymax) q.set('year_max', filters.ymax);
      if (filters.sort !== 'title') q.set('sort', filters.sort);
      if (filters.order !== 'asc') q.set('order', filters.order);
      const res = await fetch(`/api/library/room_books?${q}`);
      if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 160)}`);
      const p = (await res.json()) as BooksPayload;
      if (my !== seq.current) return; // a newer question has been asked
      setBooks(p.books);
      setTotal(p.total);
      setFacets(p.facets);
    } catch (e) {
      if (my === seq.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (my === seq.current) setLoading(false);
    }
  }, [ready, r, wingKey, roomKey, workCase?.key, view]);

  // the filters change the answer and the address; the search words wait a moment for the typing to stop
  useEffect(() => {
    if (!ready || !r) return;
    const sp = toParams({ ...f, view }, offset);
    // a book opened from a link owns ?book=&at= while the reader is over the room; do not write the filters over it
    const current = new URLSearchParams(location.search);
    for (const key of ['book', 'at']) {
      const value = current.get(key);
      if (value) sp.set(key, value);
    }
    const url = `${location.pathname}${sp.size ? `?${sp}` : ''}${location.hash}`;
    if (pushNext.current) {
      pushNext.current = false;
      history.pushState(null, '', url);
    } else {
      history.replaceState(null, '', url);
    }
    const timer = setTimeout(() => void load(f, offset), f.q ? 300 : 0);
    return () => clearTimeout(timer);
  }, [f, offset, ready, r, load, view]);

  // Back undoes the last deliberate filter change instead of leaving the room (the island writes pushState)
  useEffect(() => {
    const onPop = () => { setF(fromAddress()); setOffset(offsetFromAddress()); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const dialog = sheetRef.current;
    if (!dialog) return;
    if (sheet && !dialog.open) dialog.showModal();
    else if (!sheet && dialog.open) dialog.close();
  }, [sheet]);

  const commit = (change: () => void) => { pushNext.current = true; change(); };
  const toggle = (k: 'licence' | 'by' | 'land' | 'language' | 'source') => (v: string) => commit(() => {
    setOffset(0);
    setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  });
  const sortBy = (k: SortKey) => commit(() => {
    setOffset(0);
    setF((x) => (x.sort === k ? { ...x, order: x.order === 'asc' ? 'desc' : 'asc' } : { ...x, sort: k, order: 'asc' }));
  });
  const chooseMode = (view: View) => commit(() => {
    setOffset(0);
    setF((x) => ({ ...x, view, bookcase: '' }));
  });
  const chooseCase = (key: string) => commit(() => {
    setOffset(0);
    setF((x) => ({ ...x, bookcase: key, view: key ? (bookcaseKind(key) === 'record' ? 'all' : 'works') : x.view }));
  });
  const clearAll = () => commit(() => {
    setOffset(0);
    setF((x) => ({ ...NONE, view: x.view, bookcase: x.bookcase, sort: x.sort, order: x.order }));
  });
  const clearOne = (k: 'licence' | 'by' | 'land' | 'language' | 'source') => (v: string) => commit(() => {
    setOffset(0);
    setF((x) => ({ ...x, [k]: x[k].filter((y) => y !== v) }));
  });
  const open = (id: string, at: number | null = null) => { void import('@/lib/reader').then((m) => m.openBook(id, at)); };

  const t2 = tree.data;
  const w2 = t2?.wings.find((x) => x.key === wingKey);
  const label = (v: string, fs?: Facet[]) => fs?.find((x) => x.value === v)?.label || v;
  const pages = Math.max(1, Math.ceil((total ?? 0) / PAGE));
  const page = Math.floor(offset / PAGE) + 1;

  const byFacets = useMemo(() => (facets ? facets.by : []).map((x) => (
    x.value === 'model' && hasTraces ? { ...x, label: 'Thorp traces (code-captured)' } : x
  )), [facets, hasTraces]);
  const licenceFacets = (facets?.licence ?? []).filter((x) => x.documents > 0 || f.licence.includes(x.value));
  const landFacets = (facets?.land ?? []).filter((x) => x.documents > 0 || f.land.includes(x.value));
  const sourceFacets = (facets?.source ?? [])
    .filter((x) => x.documents > 0 || f.source.includes(x.value))
    .sort((a, b) => b.documents - a.documents || a.label.localeCompare(b.label));
  const showYear = (facets?.year.dated ?? 0) > 0;
  const showLand = landFacets.length > 1 || f.land.length > 0;
  const showLanguage = (facets?.language ?? []).filter((x) => x.documents || f.language.includes(x.value)).length > 1 || f.language.length > 0;

  const filterFields = facets ? (
    <>
      <label className="lr-search">
        <span className="smallcaps">Search</span>
        <input type="search" value={f.q} placeholder="a title or an author" onChange={(e) => { setOffset(0); setF((x) => ({ ...x, q: e.target.value })); }} />
        <span className="lp-sub">Search titles and authors here. To search the words inside a work, open it and use your browser's Find (⌘F / Ctrl+F).</span>
      </label>
      {sourceFacets.length > 1 || f.source.length ? (
        <div className="lr-facet-scroll">
          <FacetGroup title="Source" facets={sourceFacets} chosen={f.source} onToggle={toggle('source')} hideEmpty />
        </div>
      ) : null}
      {licenceFacets.length ? <FacetGroup title="Licence" facets={licenceFacets} chosen={f.licence} onToggle={toggle('licence')} notes={LICENCE_NOTE as Record<string, string>} /> : null}
      {byFacets.length ? <FacetGroup title="Written by" facets={byFacets} chosen={f.by} onToggle={toggle('by')} notes={BY_NOTE} /> : null}
      {showLanguage ? <FacetGroup title="Language" facets={facets.language} chosen={f.language} onToggle={toggle('language')} hideEmpty /> : null}
      {showLand ? <FacetGroup title="Land" facets={landFacets} chosen={f.land} onToggle={toggle('land')} notes={{ unrecorded: LAND_NOTE, mixed: LAND_NOTE }} hideEmpty /> : null}
      {showYear ? (
        <fieldset className="lr-facet lr-years">
          <legend className="smallcaps">Year published</legend>
          <div>
            <input type="number" inputMode="numeric" aria-label="From year" placeholder="from" value={f.ymin} onChange={(e) => { setOffset(0); setF((x) => ({ ...x, ymin: e.target.value })); }} />
            <span aria-hidden="true">–</span>
            <input type="number" inputMode="numeric" aria-label="To year" placeholder="to" value={f.ymax} onChange={(e) => { setOffset(0); setF((x) => ({ ...x, ymax: e.target.value })); }} />
          </div>
          <p className="lp-sub">The year is recorded for {num(facets.year.dated)} of {num(facets.year.documents)} books here; a year keeps only those.</p>
        </fieldset>
      ) : null}
    </>
  ) : <p className="lp-sub">Reading the filters…</p>;

  const sortHead = (k: SortKey, name: string) => (
    <th scope="col" aria-sort={f.sort === k ? (f.order === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="lr-sort" onClick={() => sortBy(k)}>{name}{f.sort === k ? (f.order === 'asc' ? ' ▲' : ' ▼') : ''}</button>
    </th>
  );

  /** a short works shelf opens on the six worth meeting first, then by title; other sorts and all items stay as asked */
  const curated = view === 'works' && f.sort === 'title' && !active && (total ?? 0) <= PAGE;
  const shown = useMemo(() => (
    curated ? [...books].sort((a, b) => startRank(a) - startRank(b) || a.title.localeCompare(b.title)) : books
  ), [books, curated]);

  if (room.error && !r) {
    return <section className="lr"><a className="record-back" href={`/library/${wingKey}`}>← {wingName || w?.name || wingKey}</a><div className="lull wreck" role="alert"><b>The room could not be read</b><span>{room.error}</span></div></section>;
  }

  const row = (b: RoomBook) => (
    <li key={b.id} className="lr-item">
      <button type="button" className="lr-item-main" onClick={() => open(b.id)} aria-label={`Open ${b.title}`}>
        <span className="lr-item-title">{b.title}</span>
        <span className="lr-item-meta">{bookMeta(b)} · {b.licence}</span>
      </button>
      <div className="lr-item-side">
        <span className={`lr-pill lr-pill-${b.licence_group}`} title={LICENCE_NOTE[b.licence_group as LicenceGroup]}>{b.licence}</span>
        {b.read ? <button type="button" className="lr-item-read" onClick={() => open(b.id)} aria-label={`Read ${b.title}`}>Read</button> : <span className="lp-sub">not readable</span>}
        {b.kindle ? <a className="lr-item-kindle" href={`/api/book/epub?id=${encodeURIComponent(b.id)}`} download aria-label={`Download ${b.title} as an EPUB`}>Kindle</a> : null}
      </div>
    </li>
  );

  return (
    <section className="lr lr-roompage" aria-labelledby="lr-h">
      <a className="record-back" href={`/library/${wingKey}`}>← {wingName || w2?.name || r?.wing.name || wingKey}</a>
      <TabNav id="librarynav" ariaLabel="Library sections" items={libraryTabs('wings')} />
      <header className="lr-head">
        <div className="lr-kicker smallcaps">The Library · a room of {wingName || r?.wing.name || w2?.name || wingKey}</div>
        <h1 id="lr-h" className="inscribed">{roomName || r?.room.name || roomKey}</h1>
        <p className="lr-line">{roomAbout || r?.room.about || ''}</p>
        {/* a work may sit in two shelves of the room, so the shelves' counts add up past the room: the room's
            distinct count is the facets', and it is the works' count too while the room has no record shelf */}
        {r ? <p className="lr-hold">{num(mix.records === 0 ? r.facets.documents : mix.works)} works · {num(r.facets.documents)} items · {r.sources.length} {r.sources.length === 1 ? 'source' : 'sources'}</p> : null}
      </header>
      {w2 ? (
        <>
          <nav className="lr-nav lr-nav-rooms" aria-label={`${w2.name}'s rooms`}>
            {w2.rooms.map((x) => (
              <a key={x.key} href={roomHref(w2.key, x.key)} aria-current={x.key === roomKey ? 'page' : undefined}>{x.name} <span className="lr-n">{num(x.documents)}</span></a>
            ))}
          </nav>
          <details className="lr-roomsmenu">
            <summary>Other rooms in {w2.name}</summary>
            <nav className="lr-nav" aria-label={`${w2.name}'s rooms`}>
              {w2.rooms.map((x) => (
                <a key={x.key} href={roomHref(w2.key, x.key)} aria-current={x.key === roomKey ? 'page' : undefined}>{x.name} <span className="lr-n">{num(x.documents)}</span></a>
              ))}
            </nav>
          </details>
        </>
      ) : null}

      {r && (mix.records > 0 && mix.works > 0) ? (
        <div className="lr-modes" role="tablist" aria-label="What to read">
          <button type="button" role="tab" aria-selected={f.view === 'works'} onClick={() => chooseMode('works')}>
            Readable works <span className="lr-n">{num(mix.works)}</span>
          </button>
          <button type="button" role="tab" aria-selected={f.view === 'all'} onClick={() => chooseMode('all')}>
            All items <span className="lr-n">{num(mix.all)}</span>
          </button>
        </div>
      ) : null}

      {recent.length ? (
        <div className="lr-recent">
          <span className="smallcaps">Continue reading</span>
          {recent.slice(0, 2).map((x) => (
            <button key={x.id} type="button" className="lr-recentbl" onClick={() => open(x.id, x.at)}>
              <b>{x.title}</b>
              {x.chars ? <span className="lp-sub"> · {x.at > 0 ? `${Math.min(99, Math.round((100 * x.at) / x.chars))}%` : 'just started'}</span> : null}
            </button>
          ))}
        </div>
      ) : null}

      {r && (view === 'all' || mix.worksCases.length > 1) ? (
        <>
          <div className="lr-cases-row">
            <span className="lp-ctxlbl smallcaps">Shelves</span>
            {[...r.bookcases].filter((b) => !isStaging(b) && b.documents > 0).sort((a, b) => (bookcaseKind(a.key) === 'work' ? 0 : 1) - (bookcaseKind(b.key) === 'work' ? 0 : 1) || b.documents - a.documents).map((b) => (
              <button key={b.key} type="button" className={`lr-case${bookcaseKind(b.key) === 'record' ? ' lr-case-record' : ''}`} aria-pressed={f.bookcase === b.key}
                onClick={() => chooseCase(f.bookcase === b.key ? '' : b.key)}>{b.name} <span className="lr-n">{num(b.documents)}</span></button>
            ))}
            {f.bookcase ? <button type="button" className="lr-case lr-case-clear" onClick={() => chooseCase('')}>All shelves ×</button> : null}
          </div>
          {r.bookcases.some((b) => isStaging(b) && b.documents > 0) ? (
            <p className="lr-staging">The general shelf is the room’s whole stock, not one of its shelves.</p>
          ) : null}
          {mix.emptyCases.length ? <p className="lr-stocked">Being stocked: {mix.emptyCases.map((b) => b.name).join(', ')}.</p> : null}
        </>
      ) : null}

      <div className="lr-body">
        <aside className="lr-filters" aria-label="Filters">{filterFields}</aside>

        <div className="lr-results" ref={resultsRef} aria-busy={loading || undefined}>
          <div className="lr-sticky">
            <div className="lr-resulthead" aria-live="polite">
              <b>
                {total == null ? 'Reading…' : (
                  <>
                    {curated ? <span className="lr-startlabel">Start here · </span> : null}
                    {`${num(total)} ${view === 'works' && total !== 1 ? 'works' : view === 'works' ? 'work' : 'items'}`}
                  </>
                )}
              </b>
              {total ? <span className="lp-sub"> · {num(offset + 1)}–{num(Math.min(offset + PAGE, total))} of {num(total)}</span> : null}
              {chosenCase ? <span className="lp-sub"> in {chosenCase.name}</span> : null}
              {facets?.volumes ? <span className="lp-sub"> · {num(facets.volumes)} packed {facets.volumes === 1 ? 'volume' : 'volumes'}</span> : null}
              {facets?.chars ? <span className="lp-sub"> · {words(facets.chars)}</span> : null}
            </div>
            <div className="lr-viewtools">
              <button type="button" className="lr-filterbtn" aria-expanded={sheet} onClick={() => setSheet(true)}>
                Filters{active ? ` · ${active}` : ''}
              </button>
              <label className="lr-sortpick">
                <span className="visually-hidden">Sort by</span>
                <select value={f.sort} onChange={(e) => { const v = e.target.value as SortKey; commit(() => { setOffset(0); setF((x) => ({ ...x, sort: v })); }); }}>
                  <option value="title">Title</option>
                  <option value="author">Author</option>
                  {showYear ? <option value="published">Year</option> : null}
                  <option value="source">Source</option>
                  <option value="size">Length</option>
                </select>
              </label>
            </div>
            <label className="lr-mobilesearch">
              <span className="visually-hidden">Search titles and authors</span>
              <input type="search" value={f.q} placeholder="Search titles and authors" onChange={(e) => { setOffset(0); setF((x) => ({ ...x, q: e.target.value })); }} />
            </label>
            {active ? (
              <p className="lr-active">
                {f.licence.map((v) => <button key={`l${v}`} type="button" onClick={() => toggle('licence')(v)}>{label(v, facets?.licence)} ×</button>)}
                {f.by.map((v) => <button key={`b${v}`} type="button" onClick={() => toggle('by')(v)}>{label(v, byFacets)} ×</button>)}
                {f.language.map((v) => <button key={`g${v}`} type="button" onClick={() => toggle('language')(v)}>{label(v, facets?.language)} ×</button>)}
                {f.land.map((v) => <button key={`a${v}`} type="button" onClick={() => toggle('land')(v)}>{label(v, facets?.land)} ×</button>)}
                {f.source.map((v) => <button key={`s${v}`} type="button" onClick={() => toggle('source')(v)}>{label(v, facets?.source)} ×</button>)}
                {f.ymin || f.ymax ? <button type="button" onClick={() => setF((x) => ({ ...x, ymin: '', ymax: '' }))}>{f.ymin || '…'}–{f.ymax || '…'} ×</button> : null}
                {f.q.trim() ? <button type="button" onClick={() => setF((x) => ({ ...x, q: '' }))}>“{f.q.trim()}” ×</button> : null}
                <button type="button" className="lr-clear" onClick={clearAll}>Clear all</button>
              </p>
            ) : null}
          </div>

          {view === 'works' && !active ? <p className="lr-start"><b>Start here.</b> {START_NOTE}</p> : null}
          {error ? <div className="lull wreck" role="alert"><b>The books could not be read</b><span>{error}</span></div> : null}

          <div className="lr-tablewrap">
            <table className="lr-table">
              <thead>
                <tr>
                  {sortHead('title', 'Title')}{sortHead('author', 'Author')}{showYear ? sortHead('published', 'Year') : null}
                  {sortHead('source', 'Source')}<th scope="col">Licence</th><th scope="col"><span className="visually-hidden">Read or Kindle</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((b) => (
                  <tr key={b.id}>
                    <td className="lr-title">
                      <button type="button" className="lr-titlelink" onClick={() => open(b.id)}>{b.title}</button>
                      <span className="lp-sub">
                        {words(b.chars)}{b.language && b.language !== 'en' ? ` · ${b.language_label}` : ''}{b.volume ? ' · a volume of pages' : ''}
                        {writerLabel(b) ? ` · ${writerLabel(b)}` : ''}
                        {(() => { const names = shelfNames(b.bookcases, r?.bookcases ?? []); return names.length ? ` · ${names.join(', ')}` : ''; })()}
                      </span>
                    </td>
                    <td>{b.author || <span className="lp-none">not recorded</span>}</td>
                    {showYear ? <td className="lr-year">{b.year ?? <span className="lp-none">—</span>}</td> : null}
                    <td className="lp-sub"><a href={`/library/sources/${b.source}`}>{b.source_name}</a></td>
                    <td><span className={`lr-pill lr-pill-${b.licence_group}`} title={LICENCE_NOTE[b.licence_group as LicenceGroup]}>{b.licence}</span></td>
                    <td className="lr-acts">
                      {b.read ? <button type="button" className="lr-act" onClick={() => open(b.id)} aria-label={`Read ${b.title}`}>Read</button> : <span className="lp-sub">not readable</span>}
                      {b.kindle ? <Tip label="An EPUB: email it to your Kindle's address, or open it in Amazon's Send to Kindle app"><a className="lr-act" href={`/api/book/epub?id=${encodeURIComponent(b.id)}`} download>Kindle</a></Tip> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className={`lr-list${loading && !books.length ? ' lr-loading' : ''}`}>
            {loading && !books.length ? Array.from({ length: 4 }).map((_, i) => (
              <li key={`sk${i}`} className="lr-item lr-skeleton" aria-hidden="true"><span /><span /></li>
            )) : null}
            {!loading || books.length ? shown.map(row) : null}
          </ul>

          {!books.length && !loading && total === 0 ? <p className="lr-none">Nothing matches. {active ? 'Try clearing a filter.' : 'This room holds nothing yet.'}</p> : null}

          {total != null && total > PAGE ? (
            <nav className="lr-pager" aria-label="Pages of the room">
              <button type="button" disabled={offset === 0 || loading} onClick={() => { commit(() => setOffset(Math.max(0, offset - PAGE))); resultsRef.current?.scrollIntoView({ block: 'start' }); }}>← Previous</button>
              <span className="lr-pages">Page {page} of {pages}</span>
              <button type="button" disabled={page >= pages || loading} onClick={() => { commit(() => setOffset(Math.min((pages - 1) * PAGE, offset + PAGE))); resultsRef.current?.scrollIntoView({ block: 'start' }); }}>Next →</button>
              <label className="lr-jump">Go to <input
                type="number" min={1} max={pages} inputMode="numeric" value={pageInput} placeholder={String(page)}
                onChange={(e) => setPageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  const n = Math.max(1, Math.min(pages, Number(pageInput) || 1));
                  commit(() => setOffset((n - 1) * PAGE)); setPageInput('');
                  resultsRef.current?.scrollIntoView({ block: 'start' });
                }}
              />
              </label>
            </nav>
          ) : null}

          {r && r.sources.length ? (
            <details className="lr-sources lr-sources-foot">
              <summary><b>Where it comes from</b> <span className="lp-sub">{r.sources.length} {r.sources.length === 1 ? 'source' : 'sources'}</span></summary>
              <ul>
                {r.sources.map((s) => (
                  <li key={s.key}>
                    <a href={`/library/sources/${s.key}`}>{s.name}</a>
                    {s.publisher ? <span className="lp-sub"> · {s.publisher}</span> : null}
                    <span className="lr-n">{num(s.documents)}</span>
                    {s.by !== 'people' ? <span className={`lr-by lr-by-${s.by}`}>{s.by === 'model' ? (s.key === 'reasoning-traces' ? 'Thorp traces' : 'model-written') : 'our own'}</span> : null}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}

          <p className="lp-sub lr-foot">
            Read opens the book in the reader. Kindle copies are EPUBs: email one to your Kindle's address, or open it in Amazon's Send to Kindle app.
            {' '}<a href={`/library/wings/${wingKey}/${roomKey}`}>What the ships read of this room</a>
          </p>
        </div>
      </div>

      <dialog ref={sheetRef} className="lr-sheet" aria-label="Filters" onClose={() => setSheet(false)} onCancel={() => setSheet(false)} onClick={(e) => { if (e.target === e.currentTarget) setSheet(false); }}>
        <div className="lr-sheet-head">
          <b>Filters</b>
          <button type="button" className="lr-sheet-close" aria-label="Close filters" onClick={() => setSheet(false)}>×</button>
        </div>
        <div className="lr-sheet-body">{filterFields}</div>
        <div className="lr-sheet-foot">
          <button type="button" className="lr-clear" onClick={clearAll}>Clear all</button>
          <button type="button" className="lr-apply" onClick={() => setSheet(false)}>Show {total == null ? 'items' : `${num(total)} ${view === 'works' ? 'works' : 'items'}`}</button>
        </div>
      </dialog>
    </section>
  );
}

export default withErrorBoundary(LibraryRoom, 'LibraryRoom');
