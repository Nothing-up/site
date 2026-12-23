// The Library (UI.md "Shelves"), as a typed client island: the library's branches and faceted
// browser, then every list of books Nothing Up reads, keeps or drafts, with the detail drawer and the
// reader. Converted from dashboard.ts (loadShelves / drawShelves / drawShelfDetail / loadBrowse /
// drawBrowse / drawSelection).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { TabNav } from '../TabNav';
import { big, periodOf } from '@/lib/format';
import { libraryBranchOf } from '@/lib/nav';
import { cardCls, emptyCls, fieldCls, pillCls, selectCls } from '@/lib/ui';
import { familyBar } from '@/scripts/views/helpers';
import { selCounts, selDeclared } from '@/scripts/views/fitouts';
import { api } from '@/lib/api';
import { sectionProps, useApi } from '@/lib/useApi';
import type { BooksPayload, RoomBook } from '@/lib/libraryRooms';
import { PUBLIC_EDITION } from '@/lib/edition';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import HeldOut from '../HeldOut';
import LanguageCards from './LanguageCards';
import LibraryReadingNow from './LibraryReadingNow';
import { libraryTabs } from '@/lib/libraryTabs';
import { PublisherCards, SourcePage } from './SourceCards';
import { DISCOVERIES, KINDS, slugOf } from '@/lib/fieldMap';
import { SLEEPER_DISCOVERIES } from '@/lib/discoveryPaths';
import PassportBooks from './PassportBooks';
import LibraryLanguage, { languageOf, type BrowseShape } from './LibraryLanguage';
import { sourceCounts, type LibraryDigestCounts } from '@/lib/libraryStats';
import { Select } from '@/components/ui/select';
import { Tip } from '@/components/ui/tooltip';
import { scrollMotion } from '@/lib/pageScroll';

/** Open a book in the reader. The import is deferred: `lib/reader.ts` wires the reader's DOM at
 *  module load, which would touch `document` during Astro's server render. */
const openInReader = async (id: string): Promise<void> => {
  const { openBook } = await import('@/lib/reader');
  await openBook(id);
};

/** A left click follows the branch without a page load (the address still changes); a modified click
 *  keeps the browser's own behaviour, so a branch can be opened in a new tab. */
const plainClick = (e: ReactMouseEvent<HTMLAnchorElement>, run: () => void): void => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  run();
};

type Dim = 'kind' | 'language' | 'voice' | 'source' | 'period' | 'collection';

interface Variation {
  key: string;
  name: string;
  about?: string;
  draft?: boolean;
  derived_from?: string | null;
  kind?: string;
  spec?: unknown;
  list?: string;
  fitouts?: string[];
  sizes?: string[];
  books: number[];
}
interface Branch {
  key: string;
  name: string;
  purpose: string;
  variations: Variation[];
  sizes?: string[];
  attributes?: string[];
}
interface Size { preset: string; name: string }
interface Collection { path: string; name: string; kind: string; about?: string; books: number }
interface BrowseData {
  branches: Branch[];
  languages: Record<string, string>;
  branches_stored: boolean;
  sizes: Size[];
  books: Book[];
  fields: string[];
  collections: Collection[];
  kinds: Record<string, string>;
  voices: Record<string, string>;
  year: Record<string, unknown>;
  fingerprint: string;
  selection_keys: string[];
}
/** The browse payload without its 361,069 rows (lib/libraryStats.ts `libraryDigest`, written at build time to
 *  /data/library_browse_digest.json): a variation and a branch carry their book count `n` and words `w` in place of
 *  their index lists. Everything the front page and the Sources tab show comes from this. */
interface DigestVariation extends Omit<Variation, 'books'> { n: number; w: number }
interface DigestBranch extends Omit<Branch, 'variations'> { n: number; w: number; variations: DigestVariation[] }
type LibraryDigest = Omit<BrowseData, 'books' | 'branches'> & LibraryDigestCounts & { branches: DigestBranch[] };
// [id, title, author, language, source, kind, voice, year, year_basis, ogden, words, collections, kind_rule, voice_rule]
type Book =[string, string, string, string, string, string, string, number | null, string, number | null, number, number[], string, string];
interface ShelfUse { run: string; role: string; status?: string }
interface Shelf {
  name: string; path: string; kind: string; about?: string; books: number; rows: number;
  tokens_est: number; families: Record<string, number> | null; runs: number; queued: number; uses: ShelfUse[];
}
interface LibraryData { shelves: Shelf[] | null; computing?: boolean; error?: string | null }

/** One row of the Library's catalogue of sources (thorp.library_sources, `/api/library_sources`): where a book's
 *  text came from, who published the collection, and whether the library has gathered it. ROOTS is catalogued
 *  with BigScience as its publisher and no books: the house page links here. */
interface LibrarySource {
  key: string; name: string; holds: string; licence: string; url: string;
  status: string; publisher: string; publisher_key: string; publisher_href: string; wing?: string;
}
interface SourcesData { sources: LibrarySource[] }

interface KnownBook { book_id?: string; title: string; author: string; family?: string }

const SHELF_KINDS: [string, string, string][] = [
  ['training', 'Training lists', 'the lists voyages have read; what the ships read now is drawn from the wings, above'],
  ['deck', 'Decks', 'the books the ships are scored on, never read'],
  ['probe', 'Probes', 'small lists the instruments read'],
  ['other', 'Other', 'lists kept for a purpose of their own'],
  ['draft', 'Drafts', 'lists being drawn up, not yet used'],
];
const BDIMS: [Dim, string, string][] = [
  ['kind', 'Kind', 'what the book is: the first rule that matches (hover for the rule)'],
  ['period', 'Date', "the writer's year: published, else birth + 40, else death - 25 (hover a card)"],
  ['language', 'Language', 'the language of the text'],
  ['collection', 'Collection', 'the named shelves and decks a book belongs to; a book may be in several'],
  ['voice', 'Voice', 'who speaks: read from the credit, so the Church is undercounted'],
  ['source', 'Source', 'the collection the text was fetched from'],
];

const blankFilters = () => ({
  kind: new Set<string>(), language: new Set<string>(), voice: new Set<string>(),
  source: new Set<string>(), period: new Set<string>(), collection: new Set<string>(),
  start: '', end: '', ogden: '', sort: 'words' as 'words' | 'year' | 'title' | 'ogden', more: 200,
});
type Filters = ReturnType<typeof blankFilters>;

const cut = (s: string | null | undefined, n = 160): string => {
  const v = String(s ?? '');
  return v.length > n ? v.slice(0, n - 1) + '…' : v;
};
const bSum = (bs: Book[]) => ({ n: bs.length, w: bs.reduce((a, b) => a + b[10], 0) });
const bVals = (b: Book, dim: Dim, br: BrowseData): string[] =>
  dim === 'kind' ? [b[5]] : dim === 'language' ? [b[3]] : dim === 'voice' ? [b[6]] : dim === 'source' ? [b[4]]
    : dim === 'period' ? [periodOf(b[7])] : b[11].length ? b[11].map((i) => br.collections[i].name) : [];

function bPass(b: Book, f: Filters, br: BrowseData, skip?: Dim): boolean {
  for (const dim of ['kind', 'language', 'voice', 'source', 'period', 'collection'] as Dim[]) {
    if (dim === skip || !f[dim].size) continue;
    if (!bVals(b, dim, br).some((v) => f[dim].has(v))) return false;
  }
  if (skip !== 'period') {
    const s = f.start === '' ? null : +f.start;
    const e = f.end === '' ? null : +f.end;
    if (s != null || e != null) {
      if (b[7] == null || (s != null && b[7] < s) || (e != null && b[7] > e)) return false;
    }
  }
  if (f.ogden !== '' && !(b[9] != null && b[9] >= +f.ogden / 100)) return false;
  return true;
}

const FamilyBar = ({ fam }: { fam: Record<string, number> | null }) => (
  <span dangerouslySetInnerHTML={{ __html: familyBar(fam) }} />
);

/** How often, and how many times, a cold Library summary is asked for again: four minutes in all. */
const DIGEST_EVERY_MS = 10_000;
const DIGEST_TRIES = 24;

function Library({ initialPath = '/library' }: { initialPath?: string }) {
  // The counts come from /api/library/summary, a few hundred kB; the full catalogue is only fetched when
  // a sub-page that lists books is opened (Stage D.2.1: retired 85 MB static library_browse.json).
  // A cold summary answers {computing: true} and is computed behind it (2 December): ask again, a fresh address each
  // time so no cache hands back the same "computing", and give up in the end rather than wait for ever. The API scales
  // to zero and its first count takes two to three minutes (measured 3 December), so thirty seconds gave up too soon.
  const [digestTry, setDigestTry] = useState(0);
  const digest = useApi<LibraryDigest>(`/api/library/summary${digestTry ? `?try=${digestTry}` : ''}`, 0);
  const digestComputing = !!(digest.data as { computing?: boolean } | null)?.computing;
  const digestGaveUp = digestComputing && digestTry >= DIGEST_TRIES;
  useEffect(() => {
    if (!digestComputing || digestTry >= DIGEST_TRIES) return;
    const t = window.setTimeout(() => setDigestTry((n) => n + 1), DIGEST_EVERY_MS);
    return () => window.clearTimeout(t);
  }, [digestComputing, digestTry]);
  const [wantBooks, setWantBooks] = useState(false);
  const browse = useApi<BrowseData>('/api/library_browse', 0, wantBooks);
  const library = useApi<LibraryData>('/api/library', 15000);
  // the catalogue of sources: where the books come from and who published each collection (16 November)
  const sources = useApi<SourcesData>('/api/library_sources', 300000);

  // One address a branch: /library is the branches' page, /library/<key> is a branch's own page.
  // The path is read after mount (the island is server-rendered too) and kept current through
  // pushState and the browser's back/forward.
  const [path, setPath] = useState(initialPath);
  useEffect(() => {
    const read = (): void => {
      let next = location.hash && location.hash.startsWith('#/') ? location.hash.slice(1) : location.pathname;
      // the Library under the yard (20 November): /ends-of-invention/library is the branches' page
      next = next.replace(/^\/ends-of-invention\/library(?=\/|$)/, '/library');
      // An address that double-prefixed itself (an old language card wrote /library/%2Flibrary/language/en):
      // read the inner address and keep the bar on it, so a link shared before the fix still lands on its page.
      if (/^\/(?:library|shelves)\/(?:%2F|\/)/i.test(next)) {
        try {
          const inner = decodeURIComponent(next.replace(/^\/(?:library|shelves)\//i, ''));
          if (/^\/(?:library|shelves)\//.test(inner)) {
            next = inner;
            history.replaceState(null, '', next + location.search);
          }
        } catch { /* leave the address as it came */ }
      }
      setPath(next);
    };
    read();
    window.addEventListener('popstate', read);
    window.addEventListener('hashchange', read);
    return () => { window.removeEventListener('popstate', read); window.removeEventListener('hashchange', read); };
  }, []);
  const go = useCallback((next: string) => {
    history.pushState(null, '', next);
    setPath(next);
  }, []);
  // A source has a row of its own (a house page links /library/sources#source-roots), but the rows are drawn only after
  // the catalogue and the books arrive: scroll to the anchor once they are here. The branch panel above grows
  // when the books arrive, so scrolling before that would leave the row below the fold; and the browse payload
  // polls every 30 s, so it is once only or the reader is pulled back. The old hash routes (#/library) are not
  // fragments and are left alone.
  const anchored = useRef(false);
  const booksReady = !!digest.data && !!digest.data.source_counts;
  useEffect(() => {
    if (anchored.current || !booksReady || !sources.data) return;
    if (!/^\/(?:library|shelves)\/sources\/?$/.test(path.split(/[?#]/)[0])) return;
    const h = location.hash;
    if (!h || h.startsWith('#/')) return;
    const id = decodeURIComponent(h.slice(1));
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: 'center' });
    anchored.current = true;
  }, [booksReady, sources.data, path]);
  // The Images tab came out on 9 December (Justin: "we aren't training image models yet"); /library/images
  // now redirects to /library in public/_redirects, and the gathered images stay behind /api/images.
  // a language's books (15 November): /library/language/<code>, its own page under the landing's cards
  const langCode = languageOf(path);
  // the third section (13 November): every held-out set, at /library/held-out; 'held-out' is no branch's address
  const heldView = /^\/(?:library|shelves)\/held-out\/?$/.test(path.split(/[?#]/)[0]);
  // the fourth (16 November): every collection and its publisher, at /library/sources; 'sources' is no branch's address
  const sourcesView = /^\/(?:library|shelves)\/sources\/?$/.test(path.split(/[?#]/)[0]);
  // one source's own page (20 November): /library/sources/<key>
  const sourceKey = (() => {
    const m = /^\/(?:library|shelves)\/sources\/([^/?#]+)\/?$/.exec(path.split(/[?#]/)[0]);
    if (!m) return null;
    try { return decodeURIComponent(m[1]); } catch { return m[1]; }
  })();
  // the books a passport includes (20 November): /library/passport?run=<run>&stage=<stage>, opened from a passport's cargo
  const passportView = /^\/(?:library|shelves)\/passport\/?$/.test(path.split(/[?#]/)[0]);
  const branchKey = heldView || sourcesView || sourceKey || passportView || langCode ? null : libraryBranchOf(path);
  // the pages that list or filter legacy browse rows (OneSource queries /api/library/room_books directly)
  const needBooks = !!(branchKey || langCode || passportView);
  useEffect(() => { if (needBooks) setWantBooks(true); }, [needBooks]);

  return (
    <div {...sectionProps('shelves')}>
      <h1>Library <span className="q">{passportView
        ? 'the books a voyage’s passport says it read: each stage’s list, book by book'
        : heldView
        ? 'everything a ship is scored on and never trains on: the held-out questions, the decks of books and the field’s own tests'
        : langCode
        ? 'the library in this language: its books and words by source, type, voice and decade'
        : sourceKey
        ? 'one source of the library’s books: what it holds, its terms, and every book it gave'
        : sourcesView
        ? 'where the library’s text comes from: every collection it can draw on, who published it, under what licence, and what is catalogued but not fetched yet'
        : 'what the ships read now, what the library holds in each language, and the working lists voyages have read or are scored on'}</span></h1>
      <TabNav
        id="librarynav"
        ariaLabel="Library sections"
        items={libraryTabs(heldView ? 'held-out' : sourcesView || sourceKey ? 'sources' : null)}
      />
      {passportView ? <PassportBooks br={browse.data as unknown as BrowseShape | null} error={browse.error} />
        : heldView ? <HeldOut />
        : sourcesView ? <SourcesView digest={digest} sources={sources} />
        : sourceKey ? <OneSource sourceKey={sourceKey} digest={digest} browse={browse} sources={sources} />
        : <Books browse={browse} digest={digest} library={library} branchKey={branchKey} langCode={langCode} go={go} digestGaveUp={digestGaveUp} digestWaiting={digestTry > 0 || digestComputing} />}
    </div>
  );
}

function Books({ browse, digest, library, branchKey, langCode, go, digestGaveUp = false, digestWaiting = false }: {
  browse: { data: BrowseData | null; error: string | null };
  digest: { data: LibraryDigest | null; error: string | null };
  library: { data: LibraryData | null; error: string | null };
  branchKey: string | null;
  langCode: string | null;
  go: (p: string) => void;
  digestGaveUp?: boolean;
  /** the summary is cold and being computed: say how long that takes, not "reading" for minutes */
  digestWaiting?: boolean;
}) {
  const b = browse.data as unknown as (BrowseShape & { error?: string }) | null;
  const ready = !!b && Array.isArray(b.books) && Array.isArray(b.collections);
  if (langCode) {
    return (
      <section className={cardCls(false, 'panel')} id="browsepanel">
        {browse.error || b?.error ? <div className={emptyCls()}>the library could not be read: {browse.error || b?.error}</div>
          : !ready ? <div className={emptyCls()}>reading the library…</div>
          : <LibraryLanguage br={b!} code={langCode} go={go} />}
      </section>
    );
  }
  return (
    <>
      {PUBLIC_EDITION && !branchKey ? (
        // the curated shelves before the working lists (2 December, the UI audit's second round: a visitor met
        // `lists/britannica-11.csv` and "Drafts 9" first). Justin's rule stands: the wings are the first tab.
        <a className="libwingslead bay pad" href="/library/wings">
          <b>Start with the wings</b>
          <span>the Library’s curated shelves: five wings and their rooms, and what each ship reads from them</span>
          <span aria-hidden="true">→</span>
        </a>
      ) : null}
      {branchKey ? null : <LibraryReadingNow />}
      <section className={cardCls(false, 'panel')} id="browsepanel">
        <h2>The library <span className="note">what it holds, by language, and the working lists a ship has read, is scored on or is drafting</span></h2>
        <LibraryIndex digest={digest.data} library={library.data} />
        <div id="browse">
          {(() => {
            const d = digest.data as (LibraryDigest & { error?: string; computing?: boolean }) | null;
            const dwhy = digest.error || (d && d.error);
            // the public site never shows the server's own error (a path inside the container, 2 December) and never
            // waits for ever: the counts are said to be rebuilding, and the wings and the lists below stand on their own
            if (dwhy || (d?.computing && digestGaveUp)) return <div className={emptyCls()}>{PUBLIC_EDITION
              ? 'The library’s counts by language and branch are being rebuilt; the wings and the lists below are ready.'
              : `the library could not be read: ${dwhy || 'still computing'}`}</div>;
            if (!d || !Array.isArray(d.branches) || !Array.isArray(d.sizes)) return <div className={emptyCls()}>{digestWaiting
              ? 'Counting the library: the first count after a quiet spell takes a few minutes. The wings and the lists below are ready.'
              : 'reading the library…'}</div>;
            // a branch lists its books, so it waits for the whole catalogue; the branches' page does not
            if (branchKey) {
              const bd = browse.data as (BrowseData & { error?: string; computing?: boolean }) | null;
              const why = browse.error || (bd && bd.error);
              if (why) return <div className={emptyCls()}>the library could not be read: {why}</div>;
              const ready = !!bd && Array.isArray(bd.branches) && Array.isArray(bd.books) && Array.isArray(bd.sizes) && Array.isArray(bd.collections);
              if (!ready) return <div className={emptyCls()}>{bd && bd.computing ? 'reading the library (a few seconds)…' : `reading the branch’s ${d.book_count ? d.book_count.toLocaleString() + ' ' : ''}books…`}</div>;
            }
            return <Browser br={branchKey ? browse.data : null} digest={d} branchKey={branchKey} go={go} />;
          })()}
        </div>
      </section>
      <Shelves data={library.data} error={library.error} />
    </>
  );
}

/** The page's index (27 November): a link to each part of the Library's front page with what it holds, so a reader
 *  need not scroll past twelve languages to find a list. A list group's link opens its fold (Shelves reads the
 *  address's #lists-<kind>). */
function LibraryIndex({ digest, library }: { digest: LibraryDigest | null; library: LibraryData | null }) {
  const langs = Array.isArray(digest?.language_stats) ? digest!.language_stats.length : null;
  // the languages a wing plans and nothing is held in yet (isiXhosa) have a card of their own too, so the count says so
  // (9 December: "Languages 11" over twelve cards); the branches were retired for the wings, so the index names those
  const wingsApi = useApi<{ wings: { key: string; language?: string }[] }>('/api/wings', 300000);
  const held = new Set((digest?.language_stats || []).map((l) => l.code));
  const planned = new Set((wingsApi.data?.wings || []).map((w) => w.language).filter((c): c is string => !!c && !held.has(c))).size;
  const wings = wingsApi.data?.wings?.length ?? null;
  const shelves = shownShelves(library?.shelves) || [];
  const groups = SHELF_KINDS.map(([k, name]) => [k, name, shelves.filter((x) => x.kind === k && !quietShelf(x)).length] as const).filter(([, , n]) => n);
  return (
    <nav className="libindex" aria-label="On this page">
      <a href="#lib-reading">What the ships read</a>
      <a href="#lib-languages">Languages{langs != null ? <b>{langs}{planned ? ` + ${planned} planned` : ''}</b> : null}</a>
      <a href="#lib-wings">Wings{wings ? <b>{wings}</b> : null}</a>
      {/* the site's router takes a same-page link without a hashchange, so a list's link says so itself: Shelves
          hears it, opens the group and brings it into view */}
      {groups.map(([k, name, n]) => (
        <a key={k} href={`#lists-${k}`} onClick={(e) => {
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          history.replaceState(null, '', `#lists-${k}`);
          window.dispatchEvent(new HashChangeEvent('hashchange'));
        }}>{name}<b>{n}</b></a>
      ))}
    </nav>
  );
}

/** The Library's Sources tab: every collection it can draw on, the publisher behind it, and what is here. The
 *  counts are the books' own (`source` in the browse payload); the catalogue and its publishers are
 *  `/api/library_sources` (thorp/library_sources.py). A source with no books is still listed and says so:
 *  ROOTS is BigScience's, gated on the Hub, and its house page links to the row. */
function SourcesView({ digest, sources }: {
  digest: { data: LibraryDigest | null; error: string | null };
  sources: { data: SourcesData | null; error: string | null };
}) {
  const ready = !!digest.data?.source_counts;
  const counts = useMemo(() => new Map(Object.entries(digest.data?.source_counts || {})), [digest.data]);
  // the states need the counts, so the table waits for them: an empty count would say "not gathered" of
  // a source the library holds thousands of books from
  return <SourcesPanel rows={ready ? sources.data?.sources : undefined} counts={counts} error={sources.error || (ready ? null : digest.error)} />;
}

const VALID_WINGS = ['skills', 'knowledge', 'english', 'conversation', 'character'] as const;
const SOURCE_PAGE_LIMIT = 100;

const roomBookToRow = (b: RoomBook): (string | number | null)[] => [
  b.id,
  b.title,
  b.author,
  b.language,
  b.source,
  null,
  null,
  b.year,
  null,
  null,
  Math.round((b.chars || 0) / 5.7),
];

/** One source's own page: the catalogue row, instant counts from digest, its placed books from
 *  `/api/library/room_books` (paginated, largest first), and any linked discovery finding. */
function OneSource({ sourceKey, digest, browse, sources }: {
  sourceKey: string;
  digest: { data: LibraryDigest | null; error: string | null };
  browse: { data: BrowseData | null; error: string | null };
  sources: { data: SourcesData | null; error: string | null };
}) {
  const legacyBooks = (browse.data as BrowseShape | null)?.books || [];
  const counts = useMemo(() => {
    if (digest.data?.source_counts) {
      return new Map(Object.entries(digest.data.source_counts));
    }
    return sourceCounts(legacyBooks);
  }, [digest.data, legacyBooks]);
  const countsLoading = !digest.data?.source_counts && !browse.data && !digest.error && !browse.error;

  const sourceRow = sources.data?.sources?.find((x) => x.key === sourceKey);
  const digestCount = digest.data?.source_counts?.[sourceKey]?.books;

  const [fetchedBooks, setFetchedBooks] = useState<(string | number | null)[][]>([]);
  const [totalBooks, setTotalBooks] = useState<number | undefined>(undefined);
  const [resolvedWing, setResolvedWing] = useState<string | null>(null);
  const [booksLoading, setBooksLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  const queryWing = useCallback(async (wing: string, offset: number): Promise<BooksPayload | null> => {
    const qs = new URLSearchParams({
      wing,
      source: sourceKey,
      sort: 'size',
      order: 'desc',
      limit: String(SOURCE_PAGE_LIMIT),
      offset: String(offset),
    });
    try {
      return await api.get<BooksPayload>(`/api/library/room_books?${qs}`);
    } catch {
      return null;
    }
  }, [sourceKey]);

  useEffect(() => {
    let cancelled = false;
    setFetchedBooks([]);
    setTotalBooks(undefined);
    setResolvedWing(null);

    if (!sources.data) {
      setBooksLoading(true);
      return () => { cancelled = true; };
    }
    if (!sourceRow || digestCount === 0) {
      setBooksLoading(false);
      return () => { cancelled = true; };
    }

    const preferred = sourceRow.wing && (VALID_WINGS as readonly string[]).includes(sourceRow.wing)
      ? sourceRow.wing
      : null;

    setBooksLoading(true);
    void (async () => {
      if (preferred) {
        const first = await queryWing(preferred, 0);
        if (cancelled) return;
        if (first && first.total > 0) {
          setResolvedWing(preferred);
          setTotalBooks(first.total);
          setFetchedBooks(first.books.map(roomBookToRow));
          setBooksLoading(false);
          return;
        }
      }
      // If wing wasn't a tree wing (e.g. null / 'verticals') or docs were placed in another wing, probe the remaining wings.
      const others = VALID_WINGS.filter((w) => w !== preferred);
      const probed = await Promise.all(others.map(async (w) => ({ w, res: await queryWing(w, 0) })));
      if (cancelled) return;
      const hit = probed
        .filter((x) => x.res && x.res.total > 0)
        .sort((a, b) => (b.res?.total || 0) - (a.res?.total || 0))[0];
      if (hit && hit.res) {
        setResolvedWing(hit.w);
        setTotalBooks(hit.res.total);
        setFetchedBooks(hit.res.books.map(roomBookToRow));
      } else {
        setTotalBooks(0);
      }
      setBooksLoading(false);
    })();

    return () => { cancelled = true; };
  }, [sourceKey, sources.data, sourceRow, digestCount, queryWing]);

  const loadMore = useCallback(() => {
    if (!resolvedWing || loadingMore) return;
    setLoadingMore(true);
    void (async () => {
      const next = await queryWing(resolvedWing, fetchedBooks.length);
      if (next && next.books.length) {
        setFetchedBooks((prev) => {
          const seen = new Set(prev.map((r) => String(r[0])));
          const added = next.books.filter((b) => !seen.has(b.id)).map(roomBookToRow);
          return [...prev, ...added];
        });
        setTotalBooks(next.total);
      }
      setLoadingMore(false);
    })();
  }, [resolvedWing, loadingMore, queryWing, fetchedBooks.length]);

  const books = fetchedBooks.length ? fetchedBooks : (legacyBooks as (string | number | null)[][]);
  const d = DISCOVERIES.find((x) => x.key === sourceKey);
  const kind = d ? KINDS.find((k) => k.key === d.kind) : undefined;
  const discovery = d ? {
    title: d.title, finding: d.finding, source: d.source,
    href: `${SLEEPER_DISCOVERIES}/kind-of-claim/${kind ? slugOf(kind) : d.kind}#${d.key}`,
  } : undefined;
  return (
    <SourcePage
      sourceKey={sourceKey}
      rows={sources.data?.sources}
      books={books}
      counts={counts}
      countsLoading={countsLoading}
      booksLoading={booksLoading}
      totalBooks={fetchedBooks.length ? totalBooks : undefined}
      loadingMore={loadingMore}
      onLoadMore={resolvedWing ? loadMore : undefined}
      error={sources.error}
      discovery={discovery}
      onRead={(id) => { void openInReader(id); }}
    />
  );
}

function SourcesPanel({ rows, counts, error }: {
  rows?: LibrarySource[];
  counts: Map<string, { books: number; words: number }>;
  error?: string | null;
}) {
  const visible = (rows || []).filter((s) => (counts.get(s.key)?.books || 0) > 0 || s.status === 'admitted' || s.status === 'gated');
  return (
    <section className={cardCls(false, 'panel')} id="library-sources">
      <h2>The publishers <span className="note">every house whose collections the library draws on, ranked by words held; filter by licence, origin or status</span></h2>
      {error ? <div className={emptyCls()}>the sources could not be read: {error}</div>
        : !rows ? (
          <div className="pubskeleton" role="status" aria-label="Loading sources">
            <div className="lull"><b>Loading library sources</b><span className="seam" /></div>
          </div>
        ) : (
          <>
            <PublisherCards rows={visible} counts={counts} />
            <p className="s mt pubnote">
              Walled or restricted collections — including HathiTrust, Google Books, EEBO, Trove, and the direct loc.gov API — cannot be gathered into the open library. Gated datasets remain catalogued without being fetched until their terms are accepted.
            </p>
          </>
        )}
    </section>
  );
}

/** The lists a visitor is shown (2 December, the UI audit's second round): on the public site, the training libraries
 *  and the decks; the probes, the lists kept for a purpose of their own and the drafts are the dashboard's working files. */
const PUBLIC_KINDS = new Set(['training', 'deck']);
const shownShelves = <T extends { kind: string }>(shelves: T[] | null | undefined): T[] | null =>
  !shelves ? null : PUBLIC_EDITION ? shelves.filter((x) => PUBLIC_KINDS.has(x.kind)) : shelves;

/** a list nothing has been fetched for and no voyage has read: "0 of 20 · no voyage yet" */
const emptyShelf = (x: Shelf): boolean => !x.books && !x.runs && !x.queued;
/** a list kept out of the way until asked for: one with nothing fetched, and on the public site a training list no
 *  voyage has read or queued (9 December, the audit's item 2: "content random 1", the probes and the levers led the tab) */
const quietShelf = (x: Shelf): boolean => emptyShelf(x) || (PUBLIC_EDITION && x.kind === 'training' && !x.runs && !x.queued);

function Shelves({ data, error }: { data: LibraryData | null; error: string | null }) {
  const [kind, setKind] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  // the groups folded open (27 November): the training libraries to start with; a search opens every group it finds in
  // on the public site the groups start folded: what the ships read now leads the tab, above them
  const [unfolded, setUnfolded] = useState<Set<string>>(() => new Set(PUBLIC_EDITION ? [] : ['training']));
  const [empties, setEmpties] = useState(false);
  const shelves = shownShelves(data?.shelves);
  const matched = (shelves || []).filter((x) => (!kind || x.kind === kind) && (!q || `${x.name} ${x.path} ${x.about || ''}`.toLowerCase().includes(q.toLowerCase())));
  const hidden = empties || q ? 0 : matched.filter(quietShelf).length;
  const rows = empties || q ? matched : matched.filter((x) => !quietShelf(x));
  const kinds = SHELF_KINDS.filter(([k]) => (shelves || []).some((x) => x.kind === k));
  const known = SHELF_KINDS.map((k) => k[0]);
  const groups: [string, string, string][] = [...SHELF_KINDS, ...[...new Set(rows.map((x) => x.kind))].filter((k) => !known.includes(k)).map((k) => [k, k, ''] as [string, string, string])];
  const isOpen = (k: string) => !!q || kind === k || unfolded.has(k) || rows.some((x) => x.kind === k && x.path === open);
  const fold = (k: string, to: boolean) => setUnfolded((u) => { if (u.has(k) === to) return u; const n = new Set(u); if (to) n.add(k); else n.delete(k); return n; });

  // a link to #lists-<kind> (the page's index) opens that group and brings it into view
  const ready = !!shelves;
  useEffect(() => {
    if (!ready) return;
    const go = () => {
      const m = /^#lists-([\w-]+)$/.exec(location.hash);
      if (!m) return;
      fold(m[1], true);
      requestAnimationFrame(() => document.getElementById(`lists-${m[1]}`)?.scrollIntoView({ block: 'start', behavior: scrollMotion() }));
    };
    go();
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const found = q ? groups.map(([k, title]) => [title, rows.filter((x) => x.kind === k).length] as const).filter(([, n]) => n) : [];
  return (
    <>
      <div className="handtools libtools" data-filters>
        <input className={fieldCls('')} id="shelfsearch" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="find a list" aria-label="find a list" />
        <label className="note" htmlFor="shelfkind">show</label>
        <Select className={selectCls('')} id="shelfkind" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">every kind</option>
          {kinds.map(([k, name]) => <option key={k} value={k}>{name.toLowerCase()}</option>)}
        </Select>
        <label className="note libempties">
          <input type="checkbox" checked={empties} onChange={(e) => setEmpties(e.target.checked)} />
          {PUBLIC_EDITION ? 'show the lists no voyage has read' : 'show the lists with nothing fetched'}{shelves && !empties && !q ? ` (${matched.filter(quietShelf).length})` : ''}
        </label>
        <span className="note" id="shelfcount" aria-live="polite">
          {!shelves ? '' : q
            ? (found.length ? `${rows.length} found: ${found.map(([t, n]) => `${n} in ${t.toLowerCase()}`).join(', ')}` : 'none found')
            : `${rows.length} list${rows.length === 1 ? '' : 's'}${hidden ? `, ${hidden} ${PUBLIC_EDITION ? 'unread' : 'with nothing fetched'} hidden` : ''}`}
        </span>
      </div>
      <div id="shelfgroups">
        {error ? <div className={emptyCls()}>the libraries could not be read: {error}</div>
          : !shelves ? <div className={emptyCls()}>{data?.error ? `the libraries could not be read: ${data.error}` : 'reading the libraries (a few seconds)…'}</div>
          : rows.length === 0 ? <div className={emptyCls()}>no list matches</div>
          : groups.map(([k, title, note]) => {
            const g = rows.filter((x) => x.kind === k);
            if (!g.length) return null;
            const quiet = matched.filter((x) => x.kind === k).length - g.length;
            return (
              <section key={k} id={`lists-${k}`} className={cardCls(false, 'panel') + ' libgroup'}>
                <details open={isOpen(k)} onToggle={(e) => { if (!q) fold(k, (e.currentTarget as HTMLDetailsElement).open); }}>
                  <summary>
                    <h2>{title} <span className="note">{g.length}{quiet > 0 ? ` (+${quiet} ${PUBLIC_EDITION ? 'unread' : 'with nothing fetched'})` : ''} · {note}</span></h2>
                  </summary>
                  <ShelfTable shelves={g} open={open} onOpen={(p) => setOpen(open === p ? null : p)} />
                </details>
              </section>
            );
          })}
      </div>
    </>
  );
}

function ShelfTable({ shelves, open, onOpen }: { shelves: Shelf[]; open: string | null; onOpen: (p: string) => void }) {
  return (
    <div className="scroll">
      <table className="shelftable clickable">
        <thead><tr><th>library</th><th>books</th><th>~tokens</th><th>families</th><th>read by</th></tr></thead>
        <tbody>
          {shelves.map((x) => (
            <ShelfRow key={x.path} x={x} open={open === x.path} onOpen={onOpen} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ShelfRow({ x, open, onOpen }: { x: Shelf; open: boolean; onOpen: (p: string) => void }) {
  return (
    <>
      <tr data-shelf={x.path} className={open ? 'open' : undefined} onClick={(e) => { if (!(e.target as HTMLElement).closest('a, button')) onOpen(x.path); }}>
        <td>
          <button type="button" className="shelfname" aria-expanded={open} onClick={() => onOpen(x.path)}>
            <span className="shelfchev" aria-hidden="true" />{x.name}
          </button>
          <span className="mono s shelfpath">{x.path}</span>
          {x.about ? <div className="s">{x.about}</div> : null}
        </td>
        <td data-sort={x.books}>{x.books}{x.books < x.rows ? <span className="s"> of {x.rows}</span> : null}</td>
        <td data-sort={x.tokens_est}>{big(x.tokens_est)}</td>
        <td><FamilyBar fam={x.families} /></td>
        <td data-sort={x.runs + x.queued}>
          {[x.runs ? `read by ${x.runs} run${x.runs === 1 ? '' : 's'}` : '', x.queued ? `${x.queued} queued` : ''].filter(Boolean).join(' · ') || <span className="s">no voyage yet</span>}
        </td>
      </tr>
      {open ? <tr className="shelfdetail"><td colSpan={5}><ShelfDetail x={x} /></td></tr> : null}
    </>
  );
}

function ShelfDetail({ x }: { x: Shelf }) {
  const cache = useRef(new Map<string, KnownBook[] | null>());
  const [books, setBooks] = useState<KnownBook[] | null | undefined>(cache.current.get(x.path));
  useEffect(() => {
    if (cache.current.has(x.path)) { setBooks(cache.current.get(x.path)); return; }
    let live = true;
    api.get<KnownBook[]>('/api/library_books?path=' + encodeURIComponent(x.path))
      .then((d) => { cache.current.set(x.path, d); if (live) setBooks(d); })
      .catch(() => { cache.current.set(x.path, null); if (live) setBooks(null); });
    return () => { live = false; };
  }, [x.path]);

  const roleOrder = (r: string) => ['reads', 'reads first', 'tokeniser', 'scored on', 'refuses'].indexOf(r);
  const uses = [...x.uses].sort((a, b) => (a.status === 'queued' ? 1 : 0) - (b.status === 'queued' ? 1 : 0) || roleOrder(a.role) - roleOrder(b.role) || a.run.localeCompare(b.run));

  return (
    <>
      <div className="k">used by</div>
      {uses.length ? (
        <div className="shelfuses">
          {uses.map((u) => (
            <span key={u.run + u.role} className={`use${u.status === 'queued' ? ' queued' : ''}`}>
              {u.status === 'queued' ? u.run : <a href={`/ships/${encodeURIComponent(u.run)}`}>{u.run}</a>} <i>{u.role}</i>{u.status === 'queued' ? <i> queued</i> : null}
            </span>
          ))}
        </div>
      ) : <div className="s">no voyage reads it yet</div>}
      <div className="k mt">the books</div>
      {books === undefined ? <div id="shelfbooks" className="s">reading the list…</div>
        : books === null ? <div className="s">the list could not be read</div>
        : books.length === 0 ? <div className="s">the list is empty</div>
        : (
          <div className="shelfbooks">
            {books.map((b) => b.book_id ? (
              <Tip key={b.book_id} label="open in the reader"><button type="button" className={['bookbtn', 'outline'].join(' ')} data-book={b.book_id} onClick={() => { void openInReader(b.book_id!); }}>
                {b.title}<span>{b.author}{b.family ? ` · ${b.family}` : ''}</span>
              </button></Tip>
            ) : (
              <span key={b.title} className="bookbtn off" title="not fetched yet">{b.title}<span>{b.author} · not fetched</span></span>
            ))}
          </div>
        )}
    </>
  );
}

function Browser({ br, digest, branchKey, go }: { br: BrowseData | null; digest: LibraryDigest; branchKey: string | null; go: (p: string) => void }) {
  const [vars, setVars] = useState<Set<string>>(new Set());
  const [sizes, setSizes] = useState<Set<string>>(new Set());
  const [f, setF] = useState<Filters>(blankFilters);
  const branch = branchKey && br ? (br.branches || []).find((b) => b.key === branchKey) || null : null;

  useEffect(() => {
    // a new branch (or the branches' own page) resets the facet filters and the variation picks
    setF(blankFilters());
    setVars(new Set());
  }, [branchKey]);

  if (!branchKey || !br) {
    return (
      <Branches br={digest} sizes={sizes} setSizes={setSizes} onOpen={go} />
    );
  }
  if (!branch) {
    return <MissingBranch branchKey={branchKey} go={go} />;
  }
  return (
    <BranchView
      br={br} branch={branch} vars={vars} sizes={sizes} f={f}
      setVars={setVars} setF={setF}
      onBack={() => go('/library')}
    />
  );
}

/** A branch address the payload does not name: a typo, or a branch saved in the store after this
 *  build. It says so and offers the branches rather than pretending the address is /library. */
function MissingBranch({ branchKey, go }: { branchKey: string; go: (p: string) => void }) {
  return (
    <>
      <div className="bcrumb">
        <a className="selchip" href="/library" onClick={(e) => plainClick(e, () => go('/library'))}>Library</a>
        <span className="s">›</span> <b>{branchKey}</b>
      </div>
      <div className={emptyCls()}>
        no branch is called “{branchKey}”. <a href="/library" onClick={(e) => plainClick(e, () => go('/library'))}>see every branch</a>
      </div>
    </>
  );
}

function Branches({ br, onOpen }: { br: LibraryDigest; sizes: Set<string>; setSizes: (s: Set<string>) => void; onOpen: (href: string) => void }) {
  return (
    <>
      <div className="k" id="lib-languages">Languages <span className="s">the languages the library holds; each card counts what it has for pretraining, reasoning, tool calling and chat. Open one for its statistics by source, type and year</span></div>
      <LanguageCards br={br} onOpen={onOpen} />

      <div className="k mt" id="lib-wings">Wings <span className="s">what the ships read is drawn from five wings: English, Knowledge, Skills, Conversation and Character, each a set of rooms and collections</span></div>
      <div className="s mt"><a className="selchip" href="/library/wings">Open the Library Wings →</a></div>
      {/* one total and its unit (9 December, the audit's item 4): the counts on this tab and on Sources are documents and
          words held; the wings count tokens a ship reads, each pass counted, so the two are not shares of each other */}
      <div className="s mt">
        The library holds <b>{br.book_count.toLocaleString()}</b> documents, <b>{big(br.book_words ?? 0)}</b> words: a document is a book, a web page,
        a day of a parliament or a set of lessons, as its source gives it. The wings and “what the ships read” count tokens read, each pass counted.
        {PUBLIC_EDITION ? null : <span className="mono"> · facts {br.fingerprint}</span>}
      </div>
    </>
  );
}

function BranchView({ br, branch, vars, sizes, f, setVars, setF, onBack }: {
  br: BrowseData; branch: Branch; vars: Set<string>; sizes: Set<string>; f: Filters;
  setVars: (s: Set<string>) => void; setF: (fn: Filters | ((p: Filters) => Filters)) => void; onBack: () => void;
}) {
  const sizeName = (p: string) => ((br.sizes || []).find((s) => s.preset === p) || { name: p }).name;
  const byKey = useMemo(() => Object.fromEntries(branch.variations.map((v) => [v.key, v])), [branch]);
  const touched = useRef(false);
  useEffect(() => { touched.current = false; }, [branch.key]);

  const toggleVar = (key: string) => {
    const n = new Set(vars); n.has(key) ? n.delete(key) : n.add(key);
    setVars(n);
    setF((p) => ({ ...blankFilters(), sort: p.sort }));
  };

  const scope = useMemo(() => {
    const vs = branch.variations.filter((v) => !vars.size || vars.has(v.key));
    const ix = new Set(vs.flatMap((v) => v.books));
    return [...ix].sort((a, b) => a - b).map((i) => br.books[i]);
  }, [branch, vars, br]);

  const now = scope.filter((b) => bPass(b, f, br));
  const tot = bSum(scope);
  const cur = bSum(now);
  const periodOrder = (k: string) => (k === 'undated' ? 9999 : k === 'before 1500' ? 0 : parseInt(k));
  const order: Partial<Record<Dim, string[]>> = { kind: Object.keys(br.kinds), voice: Object.keys(br.voices) };

  const facets = BDIMS.map(([dim, label, note]) => {
    const c: Record<string, { n: number; w: number }> = {};
    for (const b of scope) if (bPass(b, f, br, dim)) for (const v of bVals(b, dim, br)) { const x = c[v] || (c[v] = { n: 0, w: 0 }); x.n++; x.w += b[10]; }
    if (dim === 'collection') for (const col of br.collections) c[col.name] = c[col.name] || { n: 0, w: 0 };
    for (const v of f[dim]) c[v] = c[v] || { n: 0, w: 0 };
    let ks = Object.keys(c);
    ks = dim === 'period' ? ks.sort((a, b) => periodOrder(a) - periodOrder(b))
      : dim === 'collection' ? ks.sort((a, b) => c[b].n - c[a].n)
      : order[dim] ? ks.sort((a, b) => order[dim]!.indexOf(a) - order[dim]!.indexOf(b))
      : ks.sort((a, b) => c[b].w - c[a].w);
    const max = Math.max(...ks.map((k) => c[k].w), 1);
    const tip = (k: string) => dim === 'kind' ? br.kinds[k] : dim === 'voice' ? br.voices[k] : dim === 'collection' ? (br.collections.find((x) => x.name === k) || {}).about : dim === 'period' ? (k === 'undated' ? 'no writer years in the catalogue' : '') : '';
    return (
      <div key={dim} className="bfacet" data-dim={dim}>
        <div className="k">{label} <span className="s">{note}</span></div>
        <div className="bcards">
          {ks.map((k) => (
            <Tip key={k} label={tip(k) || ''}><button type="button" className={`bcard${f[dim].has(k) ? ' on' : ''}${c[k].n ? '' : ' none'}`} data-dim={dim} data-val={k}
              onClick={() => { const n = new Set(f[dim]); n.has(k) ? n.delete(k) : n.add(k); setF({ ...f, [dim]: n, more: 200 }); }}>
              <span className="bname">{k}</span>
              <span className="bnum">{c[k].n}<span className="s"> · {big(c[k].w)}</span></span>
              <span className="bbar"><i style={{ width: `${(100 * c[k].w / max).toFixed(0)}%` }} /></span>
            </button></Tip>
          ))}
        </div>
        {dim === 'period' ? (
          <div className="bshow">
            <label className="s">from <input className="bnum-in" type="number" placeholder="year" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value, more: 200 })} /></label>{' '}
            <label className="s">to <input className="bnum-in" type="number" placeholder="year" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value, more: 200 })} /></label>{' '}
            <span className="s">undated books fall outside any bounds</span>
          </div>
        ) : null}
        {dim === 'source' ? (
          <div className="bshow">
            <label className="s">Ogden-ness at least <input className="bnum-in" type="number" min={0} max={100} placeholder="%" value={f.ogden} onChange={(e) => setF({ ...f, ogden: e.target.value, more: 200 })} />%</label>{' '}
            <span className="s">unscored books fall short of a bar</span>
          </div>
        ) : null}
      </div>
    );
  });

  const chips = BDIMS.flatMap(([dim, label]) => [...f[dim]].map((v) => (
    <button key={dim + v} type="button" className="selchip bchip" onClick={() => { const n = new Set(f[dim]); n.delete(v); setF({ ...f, [dim]: n, more: 200 }); }}>{label}: {v} ×</button>
  )));
  if (f.start !== '' || f.end !== '') chips.push(<button key="years" type="button" className="selchip bchip" onClick={() => setF({ ...f, start: '', end: '', more: 200 })}>years {f.start || '…'} to {f.end || '…'} ×</button>);
  if (f.ogden !== '') chips.push(<button key="ogden" type="button" className="selchip bchip" onClick={() => setF({ ...f, ogden: '', more: 200 })}>Ogden-ness ≥ {f.ogden}% ×</button>);

  const sort = f.sort;
  const rows = now.slice().sort(sort === 'year' ? (a, b) => (a[7] ?? 9999) - (b[7] ?? 9999) : sort === 'title' ? (a, b) => a[1].localeCompare(b[1]) : sort === 'ogden' ? (a, b) => (b[9] ?? -1) - (a[9] ?? -1) : (a, b) => b[10] - a[10]);

  const spec = {
    languages: Object.fromEntries([...(f.language.size ? f.language : new Set(now.map((b) => b[3])))].sort().map((l) => [l, +(bSum(now.filter((b) => b[3] === l)).w / (cur.w || 1)).toFixed(3)])),
    ...(f.ogden !== '' ? { ogden: { min: +f.ogden / 100 } } : {}),
    ...((f.start !== '' || f.end !== '') ? { period: { start: f.start === '' ? null : +f.start, end: f.end === '' ? null : +f.end, undated: 'exclude' } } : {}),
    ...(f.kind.size ? { kinds: { include: [...f.kind] } } : {}),
    ...(f.voice.size ? { voices: { include: [...f.voice] } } : {}),
    ...(f.source.size ? { sources: { include: [...f.source] } } : {}),
  };

  const one = vars.size === 1 ? branch.variations.find((v) => vars.has(v.key)) || null : null;
  const delta = (v: Variation) => {
    const p = v.derived_from ? byKey[v.derived_from] : null;
    if (!p) return null;
    const a = new Set(p.books), b = new Set(v.books);
    return <span className="s">from {p.name}: +{v.books.filter((i) => !a.has(i)).length} −{p.books.filter((i) => !b.has(i)).length}</span>;
  };

  return (
    <>
      <div className="bcrumb">
        <a className="selchip" href="/library" onClick={(e) => plainClick(e, onBack)}>Library</a> <span className="s">›</span> <b>{branch.name}</b>
      </div>
      <p className="foaim">{branch.purpose}</p>
      <div className="k mt">Sailed configurations <span className="s">the named lists this branch has already sailed, locked: pick one or more to look at just those, or none for all of them together{sizes.size ? `; dimmed: not read at ${[...sizes].map(sizeName).join(' or ')}` : ''}</span></div>
      <div className="bcards bvars">
        {branch.variations.map((v) => {
          const t = bSum(v.books.map((i) => br.books[i]));
          const worked = !sizes.size || (v.sizes || []).some((p) => sizes.has(p));
          const sz = (v.sizes || []).map(sizeName).join(', ') || 'not sailed yet';
          return (
            <Tip key={v.key} label={v.about || ''}><button type="button" className={`bcard bvar${vars.has(v.key) ? ' on' : ''}${worked ? '' : ' none'}`} onClick={() => toggleVar(v.key)}>
              <span className="bname">{v.name}<span className="s"> locked</span>{v.draft ? <span className="s"> draft</span> : null}</span>
              <span className="bnum">{t.n.toLocaleString()}<span className="s"> books · {big(t.w)}</span></span>
              <span className="s">{v.kind === 'selection' ? 'a selection, not a list' : v.kind === 'all' ? 'the whole library' : v.list}</span>
              <span className="s">ships: {sz}</span>
              {delta(v)}
            </button></Tip>
          );
        })}
      </div>
      <div className="k mt">What is in the sailed {vars.size ? [...vars].map((k) => byKey[k].name).join(' + ') : 'branch'}</div>
      <div className="bsummary"><b>{cur.n.toLocaleString()}</b> of {tot.n.toLocaleString()} books · <b>{big(cur.w)}</b> of {big(tot.w)} words{chips.length ? <button type="button" className="selchip bclear" onClick={() => setF(blankFilters())}>clear all</button> : null}</div>
      <div className="selchips">{chips}</div>
      <div className="bfacets">{facets}</div>
      <div className="k mt">The books in this sailed view <span className="s">sorted by <Select className={selectCls('')} value={sort} onChange={(e) => setF({ ...f, sort: e.target.value as Filters['sort'], more: 200 })}><option value="words">length</option><option value="year">year</option><option value="title">title</option><option value="ogden">Ogden-ness</option></Select> · hover a kind or voice for the rule that placed it</span></div>
      <div className="scroll">
        <table className="selbooks">
          <thead><tr><th>book</th><th>writer</th><th>lang</th><th>year</th><th>kind</th><th>voice</th><th>source</th><th>Ogden</th><th>words</th><th>collections</th></tr></thead>
          <tbody>
            {rows.slice(0, f.more).map((b) => (
              <tr key={b[0]}>
                <td title={b[1]}><a href="#" onClick={(e) => { e.preventDefault(); void openInReader(b[0]); }}>{cut(b[1], 56)}</a> <span className="s mono">{b[0]}</span></td>
                <td>{cut(b[2], 26)}</td><td>{b[3]}</td>
                <td title={b[8]}>{b[7] ?? '–'} <span className="s">{b[8]}</span></td>
                <td title={b[12]}>{b[5]}</td><td title={b[13]}>{b[6]}</td><td>{b[4]}</td>
                <td>{b[9] == null ? '–' : Math.round(100 * b[9]) + '%'}</td>
                <td>{big(b[10])}</td>
                <td className="s">{cut(b[11].map((i) => br.collections[i].name).join(', '), 60)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > f.more ? <button type="button" className="selchip bmore" onClick={() => setF({ ...f, more: f.more + 200 })}>show 200 more ({rows.length - f.more} left)</button> : null}
      <details className="mt">
        <summary>This sailed view as a fitout's selection <span className="s">the same filters as declared weights and filters (thorp/selection.py); the shares are this view's, to be set by hand</span></summary>
        <pre className="bspec">{JSON.stringify(spec, null, 1)}</pre>
      </details>
      <div className="s mt">{PUBLIC_EDITION ? 'The' : <>Library facts {br.fingerprint}; the</>} year is an estimate (no catalogue we hold gives a publication date), the kind and voice are read from subjects, bookshelves and credits; each carries its rule.</div>
      {!PUBLIC_EDITION && one && one.fitouts && one.fitouts.length ? <Selection fitout={one.fitouts[0]} /> : null}
    </>
  );
}

function Selection({ fitout }: { fitout: string }) {
  const { data, error } = useApi<SelectionData | null>(`/api/selection?fitout=${encodeURIComponent(fitout)}`, 0);
  if (error) return <div className={emptyCls()}>the selection could not be read: {error}</div>;
  if (!data) return <div className={emptyCls()}>reading the selection…</div>;
  const rules = data.rules || {};
  return (
    <div className="mt">
      <div className="k">Selection <span className="s">the fitout's books as declared weights and filters (thorp/selection.py), over the library's facts ({data.facts.books} books, build {data.facts.fingerprint || 'not stored'})</span></div>
      {data.stages.map((st) => {
        const c = st.composition;
        return (
          <div key={st.ordinal} className="selstage">
            <div className="k">Stage {st.ordinal}: {st.name} <span className="s">{st.books} books, {big(st.words)} words by the library's count ({st.found} found in the facts), {st.passes || 1} pass{(st.passes || 1) === 1 ? '' : 'es'}</span></div>
            <div className="selchips" dangerouslySetInnerHTML={{ __html: selDeclared(st.compose) }} />
            {c ? (
              <>
                <div className="k mt">The rules, in order <span className="s">books left after each; composed {String(c.composed_at).slice(0, 16).replace('T', ' ')} from facts {c.facts_fingerprint}, selection {c.spec_hash}, list {c.list_path} (sha1 {String(c.list_sha1).slice(0, 10)})</span></div>
                <div className="scroll">
                  <table className="selfunnel"><tbody>{(c.funnel || []).map(([rule, n, what]) => <tr key={rule}><td className="num">{n}</td><td><b>{rule}</b> <span className="s">{what}</span></td></tr>)}</tbody></table>
                </div>
                <div className="selchecks">
                  {(c.prechecks || []).map((k) => <span key={k.name} className={pillCls(k.passed ? 'green' : 'red')} title={JSON.stringify(k.evidence)}>{k.passed ? 'pass' : 'FAIL'} {k.name}</span>)}
                  {c.diff ? <span className={pillCls(c.diff.same_books ? 'green' : 'amber')}>{c.against}: {c.diff.same_books ? 'the same books' : `${c.diff.only_composed.length} only composed, ${c.diff.only_list.length} only listed`}{c.diff.same_order ? ', same order' : ''}</span> : null}
                </div>
                {(c.notes || []).map((n) => <div key={n} className="s">note: {n}</div>)}
              </>
            ) : st.compose ? <div className="s mt">declared, not composed yet: <span className="mono">thorp select compose</span></div> : null}
            <div className="selgrid">
              <div dangerouslySetInnerHTML={{ __html: selCounts('By language', 'share of the words', st.by_language) }} />
              <div dangerouslySetInnerHTML={{ __html: selCounts('By kind', 'share of the words; a kind is the first rule that matches (below)', st.by_kind) }} />
              <div dangerouslySetInnerHTML={{ __html: selCounts('By voice', 'who speaks: the Church, the press, a body, Nothing Up itself, any other writer', st.by_voice) }} />
              <div dangerouslySetInnerHTML={{ __html: selCounts('By source', 'the collection the text came from', st.by_source) }} />
              <div dangerouslySetInnerHTML={{ __html: selCounts('By period', "the writer's year (floruit); undated has none", st.by_period) }} />
              <div dangerouslySetInnerHTML={{ __html: selCounts('How the year was found', 'published: recorded when fetched; floruit: birth + 40; late: death - 25', st.by_year_basis) }} />
            </div>
          </div>
        );
      })}
      <details className="mt"><summary>What the words mean: kind, voice and the year</summary>
        <div className="selrules">
          <div><div className="k">Kinds <span className="s">one to a book, the first rule that matches</span></div><ul>{Object.entries(rules.kinds || {}).map(([k, v]) => <li key={k}><b>{k}</b> {v as string}</li>)}</ul></div>
          <div><div className="k">Voices <span className="s">read from the catalogue's credit and subjects</span></div><ul>{Object.entries(rules.voices || {}).map(([k, v]) => <li key={k}><b>{k}</b> {v as string}</li>)}</ul></div>
        </div>
      </details>
    </div>
  );
}

interface SelectionStage {
  ordinal: number; name: string; books: number; words: number; found: number; passes?: number;
  compose: unknown; by_language: Record<string, { share: number; books: number; words: number }>;
  by_kind: Record<string, { share: number; books: number; words: number }>;
  by_voice: Record<string, { share: number; books: number; words: number }>;
  by_source: Record<string, { share: number; books: number; words: number }>;
  by_period: Record<string, { share: number; books: number; words: number }>;
  by_year_basis: Record<string, { share: number; books: number; words: number }>;
  composition: {
    composed_at: string; facts_fingerprint: string; spec_hash: string; list_path: string; list_sha1: string;
    funnel?: [string, number, string][]; prechecks?: { name: string; passed: boolean; evidence: unknown }[];
    diff?: { same_books: boolean; same_order: boolean; only_composed: unknown[]; only_list: unknown[] } | null;
    against?: string; notes?: string[];
  } | null;
}
interface SelectionData {
  stages: SelectionStage[];
  rules: { kinds?: Record<string, string>; voices?: Record<string, string>; year?: Record<string, number> };
  facts: { books: number; fingerprint?: string };
}

export default withErrorBoundary(Library, 'Library');
