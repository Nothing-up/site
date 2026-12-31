// The Library by wing, room and bookcase (12 December 2026): the shapes of /api/library/tree, /api/library/room and
// /api/library/room_books (thorp/corpus/library_rooms.py), and the small helpers the three pages share.

export type LicenceGroup = 'free' | 'credit' | 'noncommercial' | 'unrecorded';
export type Writer = 'people' | 'model' | 'ours';
export type Land = string; // australia, britain-ireland, north-america, commonwealth-other, elsewhere, mixed, unrecorded

export interface TreeBookcase { key: string; name: string; documents: number; chars: number; staging?: boolean }
export interface TreeRoom {
  key: string; name: string; about: string; documents: number; chars: number;
  licence: Record<LicenceGroup, number>;
  /** the same mix by characters of text; an older copy of the tree may lack it */
  licence_chars?: Record<LicenceGroup, number>;
  bookcases: TreeBookcase[];
}
export interface TreeWing {
  key: string; name: string; about: string; documents: number; chars: number;
  licence: Record<LicenceGroup, number>;
  /** the same mix by characters of text; an older copy of the tree may lack it */
  licence_chars?: Record<LicenceGroup, number>;
  rooms: TreeRoom[];
}
export interface Tree {
  wings: TreeWing[];
  library: { documents: number; placed_documents: number; awaiting_documents: number };
  /** sources left out of every room on purpose: packed volumes on every subject (Justin, 12 December: "Leave them unsorted") */
  unsorted?: { key: string; name: string; reason: string; documents: number; chars: number }[];
  licence_labels: Record<LicenceGroup, string>;
}
/** the tree as a build saw it, and when (lib/libraryTreeCopy.ts) */
export interface TreeCopy { as_of: string; tree: Tree }

/** the tree with only what the pages draw. Throws on an answer that is not a tree, so a bad read is never published. */
export function slimTree(t: Tree): Tree {
  if (!Array.isArray(t?.wings) || !t.wings.length || !t.library || !t.licence_labels) throw new Error('not a library tree');
  return {
    wings: t.wings.map((w) => ({
      key: w.key, name: w.name, about: w.about, documents: w.documents, chars: w.chars, licence: w.licence, licence_chars: w.licence_chars,
      rooms: w.rooms.map((r) => ({
        key: r.key, name: r.name, about: r.about, documents: r.documents, chars: r.chars, licence: r.licence, licence_chars: r.licence_chars,
        bookcases: r.bookcases.map((b) => ({ key: b.key, name: b.name, documents: b.documents, chars: b.chars })),
      })),
    })),
    library: { documents: t.library.documents, placed_documents: t.library.placed_documents, awaiting_documents: t.library.awaiting_documents },
    unsorted: t.unsorted,
    licence_labels: t.licence_labels,
  };
}

/** a copy cut to one wing's page: that wing whole, and the others by name for the switcher */
export const oneWing = (copy: TreeCopy, key: string): TreeCopy => ({
  ...copy,
  tree: { ...copy.tree, unsorted: [], wings: copy.tree.wings.map((w) => (w.key === key ? w : { ...w, rooms: [] })) },
});

export interface Facet { value: string; label: string; documents: number; chars: number; on: boolean }
export interface Facets {
  licence: Facet[]; by: Facet[]; land: Facet[]; language: Facet[]; source: Facet[];
  year: { dated: number; documents: number; min: number | null; max: number | null; note: string };
  documents: number; chars: number; volumes: number;
}
export interface RoomSource { key: string; name: string; publisher: string | null; documents: number; chars: number; by: Writer }
export interface RoomPayload {
  wing: { key: string; name: string; about: string };
  room: { key: string; name: string; about: string };
  bookcases: TreeBookcase[];
  sources: RoomSource[];
  facets: Facets;
}
export interface RoomBook {
  id: string; title: string; author: string; source: string; source_name: string; chars: number | null;
  year: number | null; licence: string; licence_group: LicenceGroup; by: Writer; teacher: string | null;
  land: Land; language: string; language_label: string; read: boolean; kindle: boolean; volume: boolean; bookcases: string[];
}
export interface BooksPayload {
  total: number; offset: number; limit: number; sort: string; order: 'asc' | 'desc'; books: RoomBook[]; facets: Facets;
}
/** a row from GET /api/library/search */
export interface SearchBook {
  id: string;
  title: string;
  author: string;
  source: string;
  source_name: string;
  licence: string;
  licence_group: LicenceGroup;
  read: boolean;
  wing: { key: string; name: string };
  room: { key: string; name: string };
}
export interface SearchPayload {
  q: string;
  total: number;
  total_capped: boolean;
  offset: number;
  limit: number;
  books: SearchBook[];
}

export const LICENCE_ORDER: LicenceGroup[] = ['free', 'credit', 'noncommercial', 'unrecorded'];
export const LICENCE_NOTE: Record<LicenceGroup, string> = {
  free: 'Public domain, CC0 or a permissive licence: no conditions on use.',
  credit: 'Free to use commercially with credit (CC BY, share-alike and similar).',
  noncommercial: 'Open for research and study; not for a commercial product.',
  unrecorded: 'The register has no licence recorded for these.',
};

export const num = (n: number): string => n.toLocaleString('en-AU');

export interface LicenceShare { key: LicenceGroup; label: string; count: number; share: string }
/** a licence mix as counts and shares, every group named even at nought, so "none unrecorded" is said and not implied */
export function licenceShares(mix: Record<LicenceGroup, number>, labels: Record<LicenceGroup, string>): LicenceShare[] {
  const total = LICENCE_ORDER.reduce((n, k) => n + (mix[k] || 0), 0);
  return LICENCE_ORDER.map((key) => {
    const count = mix[key] || 0;
    const pct = total ? (100 * count) / total : 0;
    // one decimal place; a real holding never rounds away to 0%, nor a mixed wing up to 100%
    const share = !count ? '0%' : count === total ? '100%' : pct < 0.1 ? '<0.1%' : pct > 99.9 ? '>99.9%' : `${pct.toFixed(1)}%`;
    return { key, label: labels[key], count, share };
  });
}

/** each wing's plate in public/art (2036 Commons civic archive/workshop scenes); a wing not listed shows no picture */
export const WING_ART: Record<string, { art: string; width: number; height: number; alt: string }> = {
  english: { art: 'wing-australian', width: 1024, height: 576, alt: 'Readers gathered under warm amber lamps inside a sunlit Australian timber-and-stone public library lined with shelves.' },
  knowledge: { art: 'library-wing-knowledge', width: 1024, height: 576, alt: 'A bright domed civic observatory library with researchers, brass astronomical instruments, a globe, and glass archive cabinets.' },
  skills: { art: 'library-wing-skills', width: 1024, height: 576, alt: 'A builder at a modular timber workshop bench with drafting tools, circuit boards, and precision calipers in warm dawn light.' },
  conversation: { art: 'library-wing-conversation', width: 1024, height: 576, alt: 'Two people talking over tea on a lamp-lit community verandah overlooking solar arrays and a quiet coastal town.' },
  character: { art: 'library-wing-character', width: 1024, height: 576, alt: 'A writer seated at a calm study desk beside an open ledger and warm brass lamp, with twilight hills visible beyond the window.' },
  irish: { art: 'library-wing-irish', width: 1024, height: 576, alt: 'A luminous archival reading table displaying geometric manuscript plates beside warm stone arches overlooking green coastal cliffs.' },
};
/** a count of characters as words, the way the book list says it (about 5.7 characters a word) */
export const words = (chars?: number | null): string => {
  if (!chars) return '';
  const w = chars / 5.7;
  return w >= 1e9 ? `${(w / 1e9).toFixed(1)}B words` : w >= 1e6 ? `${(w / 1e6).toFixed(1)}M words` : w >= 1e3 ? `${Math.round(w / 1e3)}k words` : `${Math.round(w)} words`;
};
/** the same count without the unit, for a column headed Words; nought is said, not left blank */
export const wordCount = (chars: number): string => words(chars).replace(' words', '') || '0';
/** what a wing names but does not hold yet: whole rooms by name, and bare shelves grouped by the room they stand in */
export const emptyPlaces = (w: Pick<TreeWing, 'rooms'>): string[] =>
  w.rooms.flatMap((r) => {
    if (!r.documents) return [r.name];
    const bare = r.bookcases.filter((b) => !b.documents).map((b) => b.name);
    return bare.length ? [`${bare.join(', ')} (${r.name})`] : [];
  });
export const holdings = (documents: number, chars: number): string =>
  documents ? `${num(documents)} ${documents === 1 ? 'book' : 'books'} · ${words(chars)}` : 'nothing placed here yet';

/** said once on the front page, because a novel and a one-paragraph decision both count as one */
export const BOOK_NOTE = 'A book here is any one item we hold: a novel, a lesson, a short decision or a packed volume of web pages.';
/** who "she" is, for a page whose descriptions say it (Character and Conversation do) */
export const SHE_NOTE = '“She” is the language model that learns from these books. We call our models Minds.';
export const saysShe = (...text: (string | undefined)[]): boolean => text.some((x) => /\b(she|her)\b/i.test(x || ''));

/** the room's own address */
export const roomHref = (wing: string, room: string, qs = ''): string => `/library/${wing}/${room}${qs}`;

/* ---- reading first (12 December 2026) ------------------------------------------------------------------------
   A room can hold two different kinds of thing: works a person can read (standards, documentation, books) and
   records a model consumes (tool traces, function-calling sets). The API counts bookcases, not kinds, so the
   kinds live here as one small map. A room with no record shelf behaves exactly as before: one list of books. */

export type BookcaseKind = 'work' | 'record';

/** bookcases whose items are records, not reading. Everything else is a work shelf. */
const RECORD_BOOKCASES = new Set(['tool-traces', 'function-calling', 'reasoning-traces', 'traces', 'datasets']);

export const bookcaseKind = (key: string): BookcaseKind => (RECORD_BOOKCASES.has(key) ? 'record' : 'work');

export interface RoomMix {
  works: number;
  records: number;
  all: number;
  worksCases: TreeBookcase[];
  recordCases: TreeBookcase[];
  emptyCases: TreeBookcase[];
}

/** a room's shelves split into works and records, biggest first */
export function roomMix(cases: TreeBookcase[]): RoomMix {
  const worksCases = cases.filter((c) => bookcaseKind(c.key) === 'work' && c.documents > 0).sort((a, b) => b.documents - a.documents);
  const recordCases = cases.filter((c) => bookcaseKind(c.key) === 'record' && c.documents > 0).sort((a, b) => b.documents - a.documents);
  return {
    works: worksCases.reduce((n, c) => n + c.documents, 0),
    records: recordCases.reduce((n, c) => n + c.documents, 0),
    all: cases.reduce((n, c) => n + c.documents, 0),
    worksCases,
    recordCases,
    emptyCases: cases.filter((c) => !c.documents),
  };
}

/** a trace from Thorp's own runs: the register files it under `model`, but its byline says "Thorp (written by code)" */
export const isThorpTrace = (b: Pick<RoomBook, 'source'>): boolean => b.source === 'reasoning-traces';

/** who wrote a row, in the register's words, with the trace's contradiction made plain */
export function writerLabel(b: Pick<RoomBook, 'by' | 'teacher' | 'source'>): string | null {
  if (isThorpTrace(b)) return 'Thorp trace · captured by code';
  if (b.by === 'model') return `Written by ${b.teacher || 'another model'}`;
  if (b.by === 'ours') return 'Our own lesson';
  return null;
}

/** the one-line meta a mobile row carries: author, source, length, who wrote it */
export function bookMeta(b: RoomBook, includeSource = true): string {
  return [
    b.author || 'author not recorded',
    includeSource ? b.source_name : null,
    words(b.chars),
    writerLabel(b),
  ].filter(Boolean).join(' · ');
}

/* ---- recent reading, kept in this browser --------------------------------------------------------------- */

export interface RecentBook {
  id: string;
  title: string;
  author?: string;
  chars: number | null;
  /** the character offset the reader stopped at */
  at: number;
  when: number;
}

export const RECENT_KEY = 'thorp.read.recent';
const RECENT_MAX = 4;

export function readRecent(): RecentBook[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const rows = raw ? JSON.parse(raw) : [];
    return Array.isArray(rows)
      ? rows.filter((r): r is RecentBook => !!r && typeof r.id === 'string' && typeof r.title === 'string').slice(0, RECENT_MAX)
      : [];
  } catch {
    return [];
  }
}

/** remember a work the reader opened, newest first, once per id */
export function keepRecent(book: { id: string; title: string; author?: string; chars: number | null; at: number }): void {
  try {
    const rows = readRecent().filter((r) => r.id !== book.id);
    rows.unshift({ ...book, when: Date.now() });
    localStorage.setItem(RECENT_KEY, JSON.stringify(rows.slice(0, RECENT_MAX)));
  } catch {
    /* blocked or full: the reader's own place is still kept under thorp.read.at:<id> */
  }
}
