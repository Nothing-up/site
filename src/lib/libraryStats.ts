// The Library's counts, pure (27 November, the public-launch audit's fix 3). The Library's front page drew every number
// it shows (the language cards, the branch cards, the sources' counts) by walking all 361,069 book rows of
// `/data/library_browse.json` in the browser: 10 MB over the wire, 87 MB parsed, before a single card showed. The same
// counts are now taken once at build time into `/data/library_browse_digest.json` (integrations/library-digest.mjs),
// and the page loads the whole catalogue only where it lists books (a branch, a language, one source, a passport).
//
// One module for both sides, so the build's numbers and the page's cannot drift: no imports, no DOM, so plain Node
// (with its type stripping) can load it as well as Vite.

/** The book row as /api/library_browse sends it: [id, title, author, language, source, kind, voice, year,
 *  year_basis, ogden, words, collections, kind_rule, voice_rule]. */
export type ShelfBook = [string, string, string, string, string, string, string, number | null, string, number | null, number, number[], string, string];

/** What a book is for: pretraining, or the procedure a ship is taught (LibraryLanguage.tsx has the words). */
export type Stage = 'pretrain' | 'reasoning' | 'tools' | 'chat';

const TOOL_FREE_TRACES = /^rtr-.+?-v\d+-(?:no-call|general-none)-\d+$/;
export function stageOf(b: ShelfBook): Stage {
  switch (b[4]) {
    case 'openmathreasoning': case 'tinygsm': return 'reasoning';
    case 'hermes-function-calling': return 'tools';
    case 'smol-smoltalk': return 'chat';
    case 'reasoning-traces': return TOOL_FREE_TRACES.test(b[0]) ? 'chat' : 'tools';
    default: return 'pretrain';
  }
}

export interface LanguageStat {
  code: string; books: number; words: number; kinds: number; from: number | null; to: number | null;
}

/** What each language in the library holds, largest first: the landing's cards and a language page's summary. */
export function languageStats(br: { books?: ShelfBook[] | null } | null): LanguageStat[] {
  const by = new Map<string, LanguageStat & { kindSet: Set<string> }>();
  for (const b of br?.books || []) {
    const code = b[3] || 'en';
    let s = by.get(code);
    if (!s) { s = { code, books: 0, words: 0, kinds: 0, from: null, to: null, kindSet: new Set() }; by.set(code, s); }
    s.books += 1;
    s.words += b[10] || 0;
    if (b[5]) s.kindSet.add(b[5]);
    if (b[7] != null) { s.from = s.from == null ? b[7] : Math.min(s.from, b[7]); s.to = s.to == null ? b[7] : Math.max(s.to, b[7]); }
  }
  return [...by.values()]
    .map(({ kindSet, ...s }) => ({ ...s, kinds: kindSet.size }))
    .sort((a, b) => b.books - a.books || a.code.localeCompare(b.code));
}

export type StageCount = Record<Stage, { books: number; words: number }>;

/** Every language's books and words by stage, for the Library's language cards. */
export function languageStages(br: { books?: ShelfBook[] | null } | null): Map<string, StageCount> {
  const out = new Map<string, StageCount>();
  for (const b of br?.books || []) {
    const code = b[3] || 'en';
    let c = out.get(code);
    if (!c) { c = { pretrain: { books: 0, words: 0 }, reasoning: { books: 0, words: 0 }, tools: { books: 0, words: 0 }, chat: { books: 0, words: 0 } }; out.set(code, c); }
    const k = c[stageOf(b)];
    k.books += 1; k.words += b[10] || 0;
  }
  return out;
}

/** Books and words by the collection a book was fetched from (`source`, 'local' when none). */
export function sourceCounts(books: ShelfBook[] | null | undefined): Map<string, { books: number; words: number }> {
  const m = new Map<string, { books: number; words: number }>();
  for (const x of books || []) {
    const k = x[4] || 'local';
    const s = m.get(k) || { books: 0, words: 0 };
    s.books += 1;
    s.words += x[10] || 0;
    m.set(k, s);
  }
  return m;
}

/** The counts the digest carries: everything the Library's front page and its Sources tab show without a book row. */
export interface LibraryDigestCounts {
  book_count: number;
  book_words: number;
  language_stats: LanguageStat[];
  language_stages: Record<string, StageCount>;
  source_counts: Record<string, { books: number; words: number }>;
}

/** A branch variation as the digest sends it: its book indices replaced by their count and words. */
export interface DigestVariation { key: string; books?: number[]; n?: number; w?: number; [k: string]: unknown }

/** A branch as the browse payload carries it, with optional variation rows. */
export interface DigestBranch extends Record<string, unknown> {
  variations?: DigestVariation[];
}

export interface DigestBranchSummary extends Record<string, unknown> {
  n: number;
  w: number;
  variations: Array<DigestVariation & { n: number; w: number }>;
}

/** The browse payload without its rows: every key but `books`, each branch's variations with `n` and `w` in place of
 *  their index lists, each branch's own `n` and `w` (the union of its variations), and the counts above. */
export function libraryDigest(full: Record<string, unknown>): Record<string, unknown> & LibraryDigestCounts & { branches: DigestBranchSummary[] } {
  const books: ShelfBook[] = Array.isArray(full.books) ? (full.books as ShelfBook[]) : [];
  const sum = (ix: Iterable<number>) => {
    let n = 0, w = 0;
    for (const i of ix) { const b = books[i]; if (b) { n += 1; w += b[10] || 0; } }
    return { n, w };
  };
  const rawBranches = Array.isArray(full.branches) ? (full.branches as DigestBranch[]) : [];
  const branches = rawBranches.map((br) => {
    const vars: DigestVariation[] = br.variations || [];
    const all = new Set<number>();
    for (const v of vars) for (const i of v.books || []) all.add(i);
    return {
      ...br,
      ...sum(all),
      variations: vars.map(({ books: ix, ...v }) => ({ ...v, ...sum(ix || []) })),
    };
  });
  const { books: _rows, ...rest } = full;
  return {
    ...rest,
    branches,
    book_count: books.length,
    book_words: books.reduce((a, b) => a + (b[10] || 0), 0),
    language_stats: languageStats({ books }),
    language_stages: Object.fromEntries(languageStages({ books })),
    source_counts: Object.fromEntries(sourceCounts(books)),
  };
}
