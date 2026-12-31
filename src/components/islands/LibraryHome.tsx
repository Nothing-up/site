// The Library's front page (12 December 2026, Justin: "see all the wings, then be able to expand what the rooms are
// within those wings"): the wings, each with its plate, its rooms, what it holds and the licences it holds it under, in
// words and numbers (23 December). Nothing here is about what a ship reads.
// The wing page (LibraryWingRooms) is the same cards one level down: a wing's five rooms and their bookcases.
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { TabNav } from '@/components/TabNav';
import { libraryTabs } from '@/lib/libraryTabs';
import {
  BOOK_NOTE, emptyPlaces, holdings, LICENCE_NOTE, LICENCE_ORDER, licenceShares, num, roomHref, saysShe, SHE_NOTE, WING_ART, wordCount, words,
  type LicenceGroup, type SearchBook, type SearchPayload, type Tree, type TreeCopy, type TreeWing,
} from '@/lib/libraryRooms';
import { LibraryTrouble, withRetry } from './LibraryTrouble';
import { artSrc } from '@/scripts/views/helpers';
import '@/styles/library-rooms.css';

export function LicenceBar({ mix, labels }: { mix: Record<LicenceGroup, number>; labels: Record<LicenceGroup, string> }) {
  const total = LICENCE_ORDER.reduce((n, k) => n + (mix[k] || 0), 0);
  if (!total) return null;
  return (
    <div className="lr-licbar" role="img" aria-label={LICENCE_ORDER.map((k) => `${labels[k]} ${Math.round((100 * (mix[k] || 0)) / total)}%`).join(', ')}>
      {LICENCE_ORDER.map((k) => (mix[k] ? <span key={k} className={`lr-lic lr-lic-${k}`} style={{ flexGrow: mix[k] }} title={`${labels[k]}: ${num(mix[k])}`} /> : null))}
    </div>
  );
}

/** The licence mix in full, by books and by words. Both are shown because they can disagree badly: a one-paragraph
    decision and a novel each count as one book. The bars are decoration, since the table under them says it in words. */
export function LicenceBreakdown({ mix, chars, labels, of }: {
  mix: Record<LicenceGroup, number>; chars?: Record<LicenceGroup, number>; labels: Record<LicenceGroup, string>; of: string;
}) {
  const books = licenceShares(mix, labels);
  const text = chars ? licenceShares(chars, labels) : null;
  return (
    <div className="lr-licences">
      <h3 className="lr-licences-h">Licences</h3>
      <div className="lr-licbars" aria-hidden="true">
        <span>Books</span><LicenceBar mix={mix} labels={labels} />
        {chars ? <><span>Words</span><LicenceBar mix={chars} labels={labels} /></> : null}
      </div>
      <table className="lr-lictable">
        <caption className="visually-hidden">{of}: share of books{text ? ' and of words' : ''} under each licence</caption>
        <thead>
          <tr><th scope="col">Licence</th><th scope="col">Books</th>{text ? <th scope="col">Words</th> : null}</tr>
        </thead>
        <tbody>
          {books.map((l, i) => (
            <tr key={l.key} className={l.count ? undefined : 'lr-licnone'}>
              <th scope="row"><i className={`lr-lic lr-lic-${l.key}`} aria-hidden="true" />{l.label}</th>
              <td><b>{l.share}</b> <span>{num(l.count)}</span></td>
              {text ? <td><b>{text[i].share}</b> <span>{wordCount(text[i].count)}</span></td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One wing as a card. The name's link also covers the plate (library-rooms.css), so the picture opens the wing without a
    second tab stop. */
function WingCard({ wing: w, labels, eager }: { wing: TreeWing; labels: Record<LicenceGroup, string>; eager: boolean }) {
  const plate = WING_ART[w.key];
  const empty = emptyPlaces(w);
  return (
    <li className="lr-wing bay">
      {plate ? (
        <div className="lr-plate">
          <img
            src={artSrc(plate.art)} alt={plate.alt} width={plate.width} height={plate.height}
            loading={eager ? 'eager' : 'lazy'} decoding="async"
            onError={(e) => e.currentTarget.parentElement?.setAttribute('hidden', '')}
          />
        </div>
      ) : null}
      <div className="lr-wing-body">
        <h2 className="lr-wing-name"><a href={`/library/${w.key}`}>{w.name}</a></h2>
        <p className="lr-about">{w.about}</p>
        <p className="lr-hold">{w.rooms.length} rooms · {holdings(w.documents, w.chars)}</p>
        <LicenceBreakdown mix={w.licence} chars={w.licence_chars} labels={labels} of={w.name} />
        <ul className="lr-rooms" aria-label={`Rooms in ${w.name}`}>
          {w.rooms.map((r) => (
            <li key={r.key} className={r.documents ? undefined : 'lr-roomempty'}>
              <a href={roomHref(w.key, r.key)} title={r.about}>{r.name}{r.documents ? null : <span> · empty</span>}</a>
            </li>
          ))}
        </ul>
        {empty.length ? <p className="lr-notyet">Nothing held yet: {empty.join('; ')}.</p> : null}
        <a className="lr-open" href={`/library/${w.key}`}>Open {w.name} →</a>
      </div>
    </li>
  );
}

const SEARCH_PAGE = 50;
const SEARCH_DEBOUNCE_MS = 350;

const searchBookHref = (b: SearchBook): string =>
  b.read
    ? roomHref(b.wing.key, b.room.key, `?book=${encodeURIComponent(b.id)}`)
    : roomHref(b.wing.key, b.room.key, `?q=${encodeURIComponent(b.title)}`);

function readSearchError(e: unknown): { message: string; canRetry: boolean } {
  if (e instanceof ApiError) {
    const detail =
      e.data && typeof e.data === 'object' && 'detail' in e.data && typeof (e.data as { detail?: unknown }).detail === 'string'
        ? (e.data as { detail: string }).detail.trim()
        : '';
    return { message: detail || e.message, canRetry: e.status >= 500 || e.status === 0 };
  }
  return { message: e instanceof Error ? e.message : String(e), canRetry: true };
}

function readAddressSearch(): { q: string; offset: number } {
  if (typeof window === 'undefined' || typeof location === 'undefined') return { q: '', offset: 0 };
  const sp = new URLSearchParams(location.search);
  const q = (sp.get('q') || '').trim();
  const offset = Math.max(0, Math.floor(Number(sp.get('offset')) || 0));
  return { q, offset: q ? offset : 0 };
}

function syncAddressSearch(q: string, offset: number): void {
  if (typeof window === 'undefined' || typeof location === 'undefined' || typeof history === 'undefined') return;
  const sp = new URLSearchParams(location.search);
  if (q) {
    sp.set('q', q);
    if (offset > 0) sp.set('offset', String(offset));
    else sp.delete('offset');
  } else {
    sp.delete('q');
    sp.delete('offset');
  }
  const next = `${location.pathname}${sp.size ? `?${sp}` : ''}${location.hash}`;
  const current = `${location.pathname}${location.search}${location.hash}`;
  if (next !== current) history.replaceState(null, '', next);
}

/** Live whole-Library search across every wing via GET /api/library/search. */
function LibrarySearch() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<SearchPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; canRetry: boolean; q: string; offset: number } | null>(null);
  const seq = useRef(0);
  const timer = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const resultsRef = useRef<HTMLElement>(null);

  const cancelPending = useCallback(() => {
    if (timer.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const clearSearch = useCallback((updateUrl = true) => {
    cancelPending();
    seq.current += 1;
    setQuery('');
    setResult(null);
    setError(null);
    setLoading(false);
    if (updateUrl) syncAddressSearch('', 0);
  }, [cancelPending]);

  const runSearch = useCallback(async (rawQ: string, atOffset: number, updateUrl = true) => {
    const q = rawQ.trim();
    if (!q) {
      clearSearch(updateUrl);
      return;
    }
    cancelPending();
    const my = ++seq.current;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);
    if (updateUrl) syncAddressSearch(q, atOffset);
    try {
      const sp = new URLSearchParams({ q, limit: String(SEARCH_PAGE), offset: String(atOffset) });
      const data = await api.get<SearchPayload>(`/api/library/search?${sp}`, { signal: ctrl.signal });
      if (my !== seq.current) return;
      setResult(data);
    } catch (e) {
      if (my !== seq.current) return;
      if (e instanceof Error && e.name === 'AbortError') return;
      const { message, canRetry } = readSearchError(e);
      setResult(null);
      setError({ message, canRetry, q, offset: atOffset });
    } finally {
      if (my === seq.current) {
        abortRef.current = null;
        setLoading(false);
      }
    }
  }, [cancelPending, clearSearch]);

  useEffect(() => {
    const initial = readAddressSearch();
    if (initial.q) {
      setQuery(initial.q);
      void runSearch(initial.q, initial.offset, false);
    }
    const onPop = () => {
      const next = readAddressSearch();
      setQuery(next.q);
      if (next.q) void runSearch(next.q, next.offset, false);
      else clearSearch(false);
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      cancelPending();
    };
  }, [cancelPending, clearSearch, runSearch]);

  const handleChange = (value: string) => {
    setQuery(value);
    if (timer.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    const trimmed = value.trim();
    if (!trimmed) {
      clearSearch(true);
      return;
    }
    if (typeof window !== 'undefined') {
      timer.current = window.setTimeout(() => {
        timer.current = null;
        void runSearch(trimmed, 0, true);
      }, SEARCH_DEBOUNCE_MS);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (timer.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    const trimmed = query.trim();
    if (!trimmed) {
      clearSearch(true);
      return;
    }
    void runSearch(trimmed, 0, true);
  };

  const goPage = (nextOffset: number) => {
    if (!result) return;
    void runSearch(result.q, Math.max(0, nextOffset), true);
    resultsRef.current?.scrollIntoView({ block: 'start' });
  };

  const hasActive = query.trim().length > 0 || result !== null || error !== null || loading;
  const showPanel = loading || error !== null || result !== null;
  const countText = result
    ? `${num(result.total)}${result.total_capped ? '+' : ''} ${result.total === 1 && !result.total_capped ? 'book' : 'books'}`
    : '';
  const page = result ? Math.floor(result.offset / result.limit) + 1 : 1;
  const pages = result ? Math.max(1, Math.ceil(result.total / result.limit)) : 1;

  return (
    <>
      <form className="lr-find" role="search" aria-label="Search the Library" method="get" action="/library" onSubmit={handleSubmit}>
        <label className="lr-find-q">
          <span>Title or author</span>
          <input
            type="search"
            name="q"
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            placeholder="Title or author across every wing"
            autoComplete="off"
          />
        </label>
        <div className="lr-find-actions">
          <button type="submit" className="lr-find-go">Search</button>
          {hasActive ? <button type="button" className="lr-find-clear" onClick={() => clearSearch(true)}>Clear</button> : null}
        </div>
      </form>

      {showPanel ? (
        <section className="lr-find-results" aria-label="Search results" aria-busy={loading || undefined} ref={resultsRef}>
          <div className="lr-find-status" aria-live="polite">
            {loading && !result ? <b>Searching…</b> : null}
            {result ? (
              <>
                <b>{countText}</b>
                {result.total > 0 && result.books.length > 0 ? (
                  <span className="lp-sub">
                    {num(result.offset + 1)}–{num(Math.min(result.offset + result.books.length, result.total))} of {num(result.total)}{result.total_capped ? '+' : ''}
                  </span>
                ) : null}
                {result.total_capped ? (
                  <span className="lr-find-cap">Showing the first matches; add another word to narrow it down.</span>
                ) : null}
                {loading ? <span className="lp-sub">Updating…</span> : null}
              </>
            ) : null}
          </div>

          {error ? (
            <div className="lr-find-error" role="alert">
              <p>{error.message}</p>
              {error.canRetry ? (
                <button type="button" className="lr-act" onClick={() => void runSearch(error.q, error.offset, true)}>Retry</button>
              ) : null}
            </div>
          ) : null}

          {!error && result && result.total === 0 ? (
            <p className="lr-none">Nothing matches “{result.q}”.</p>
          ) : null}

          {!error && result && result.total > 0 && result.books.length === 0 ? (
            <p className="lr-none">No matches at this page offset.</p>
          ) : null}

          {!error && result && result.books.length > 0 ? (
            <>
              <div className="lr-tablewrap">
                <table className="lr-table">
                  <thead>
                    <tr>
                      <th scope="col">Title</th>
                      <th scope="col">Author</th>
                      <th scope="col">Wing &amp; room</th>
                      <th scope="col">Source</th>
                      <th scope="col">Licence</th>
                      <th scope="col"><span className="visually-hidden">Read</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.books.map((b) => {
                      const href = searchBookHref(b);
                      return (
                        <tr key={`${b.wing.key}:${b.room.key}:${b.id}`}>
                          <td className="lr-title">
                            <a className="lr-titlelink" href={href}>{b.title}</a>
                          </td>
                          <td>{b.author || <span className="lp-none">not recorded</span>}</td>
                          <td className="lp-sub">
                            <a href={roomHref(b.wing.key, b.room.key)}>{b.wing.name} · {b.room.name}</a>
                          </td>
                          <td className="lp-sub">
                            <a href={`/library/sources/${b.source}`}>{b.source_name}</a>
                          </td>
                          <td>
                            <span className={`lr-pill lr-pill-${b.licence_group}`} title={LICENCE_NOTE[b.licence_group]}>
                              {b.licence}
                            </span>
                          </td>
                          <td className="lr-acts">
                            {b.read ? (
                              <a className="lr-act" href={href} aria-label={`Read ${b.title}`}>Read</a>
                            ) : (
                              <span className="lp-sub">not readable</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="lr-list">
                {result.books.map((b) => {
                  const href = searchBookHref(b);
                  return (
                    <li key={`${b.wing.key}:${b.room.key}:${b.id}`} className="lr-item">
                      <div className="lr-item-main">
                        <a className="lr-item-title" href={href}>{b.title}</a>
                        <span className="lr-item-meta">
                          {b.author || 'not recorded'}
                          {' · '}
                          <a href={roomHref(b.wing.key, b.room.key)}>{b.wing.name} · {b.room.name}</a>
                          {' · '}
                          <a href={`/library/sources/${b.source}`}>{b.source_name}</a>
                          {' · '}
                          {b.licence}
                        </span>
                      </div>
                      <div className="lr-item-side">
                        <span className={`lr-pill lr-pill-${b.licence_group}`} title={LICENCE_NOTE[b.licence_group]}>
                          {b.licence}
                        </span>
                        {b.read ? (
                          <a className="lr-item-read" href={href} aria-label={`Read ${b.title}`}>Read</a>
                        ) : (
                          <span className="lp-sub">not readable</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : null}

          {!error && result && result.total > result.limit ? (
            <nav className="lr-pager" aria-label="Search result pages">
              <button type="button" disabled={result.offset === 0 || loading} onClick={() => goPage(result.offset - result.limit)}>
                ← Previous
              </button>
              <span className="lr-pages">Page {page} of {pages}{result.total_capped ? '+' : ''}</span>
              <button type="button" disabled={result.offset + result.limit >= result.total || loading} onClick={() => goPage(result.offset + result.limit)}>
                Next →
              </button>
            </nav>
          ) : null}
        </section>
      ) : null}
    </>
  );
}

/** how much is held and how much of it has a place; only what is true today is said, so a nought is left out */
function HoldingsLine({ tree: t }: { tree: Tree }) {
  const { documents, placed_documents: placed, awaiting_documents: waiting } = t.library;
  const unplaced = t.unsorted?.length ? <a href="#unsorted">not in a room</a> : 'waiting to be sorted into one';
  return (
    <>
      {placed >= documents ? `${num(documents)} books are held, every one of them in a bookcase.` : `${num(documents)} books are held; ${num(placed)} are in a bookcase.`}
      {waiting > 0 ? <> {num(waiting)} {waiting === 1 ? 'is' : 'are'} {unplaced}.</> : null}
    </>
  );
}

function LibraryHome({ initial, onRetry }: { initial?: TreeCopy; onRetry: () => void }) {
  const api = useApi<Tree>('/api/library/tree', 600_000);
  // the build's copy is what the server drew, so it is also the first thing the browser draws; the live answer replaces it
  const t = api.data ?? initial?.tree ?? null;
  const unsorted = t?.unsorted ?? [];
  return (
    <section className="lr" aria-labelledby="lr-h">
      <header className="lr-head">
        <h1 id="lr-h" className="inscribed">The Library</h1>
        <p className="lr-line">
          Every book Ned Kelly, Hargrave, and the open-source Factory train on comes from these shelves, with its
          licence auditable down to the title.{' '}
          {t ? `${t.wings.length} wings, ${t.wings.reduce((n, w) => n + w.rooms.length, 0)} rooms. ` : ''}Open a wing for its rooms, a room for its books.
        </p>
        <p className="lr-line lr-explain">{BOOK_NOTE}{t && saysShe(...t.wings.flatMap((w) => [w.about, ...w.rooms.map((r) => r.name)])) ? ` ${SHE_NOTE}` : ''}</p>
      </header>
      <TabNav id="librarynav" ariaLabel="Library sections" items={libraryTabs('wings')} />
      {api.error ? <LibraryTrouble what="The Library" error={api.error} asOf={api.data ? undefined : initial?.as_of} onRetry={onRetry} /> : null}
      {!t && !api.error ? <div className="lull"><b>Opening the Library</b><span className="seam" role="status" aria-label="Loading the Library" /></div> : null}
      {t ? (
        <>
          <LibrarySearch />
          <ol className="lr-wings">
            {t.wings.map((w, i) => <WingCard key={w.key} wing={w} labels={t.licence_labels} eager={i < 2} />)}
          </ol>
          <p className="lp-sub lr-foot">
            <HoldingsLine tree={t} /> A book can sit in more than one room, and a short
            decision counts as one book just as a novel does, so shares by books and by words can differ a lot.
            {' '}<a href="/library/sources">Browse by publisher</a>
          </p>
          {unsorted.length ? (
            <details id="unsorted" className="lr-unsorted">
              <summary><b>Not in a room</b> <span className="lp-sub">{unsorted.length} sources · {num(unsorted.reduce((n, u) => n + u.documents, 0))} volumes</span></summary>
              <p className="lp-sub">
                These are packed volumes of web pages, textbooks or lessons on every subject. A volume holds hundreds of pages
                from many subjects, so it cannot sit in one room, and they are left out of the rooms until each page can be
                sorted. Each source's own page lists its volumes and opens them in the reader.
              </p>
              <ul>
                {unsorted.map((u) => (
                  <li key={u.key}>
                    <a href={`/library/sources/${u.key}`}>{u.name}</a>
                    <span className="lp-sub"> · {u.reason}</span>
                    <span className="lr-n">{num(u.documents)} · {words(u.chars)}</span>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

export default withErrorBoundary(withRetry(LibraryHome), 'LibraryHome');
