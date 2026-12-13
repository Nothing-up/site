// Who wrote what a ship reads (9 December, the Library audit: every wing says it "aims at Australian English" and the
// page never said how much of the reading is Australian-written). Each collection in the Library document
// (/api/wings/library, ships/library/library-v1.json) carries its land of origin; a ship's selection of it carries what
// its current charter reads (`charter_read`, tokens x passes) or, where no charter is drawn, tokens x passes. Summed by
// origin, that is the share of a ship's reading written in Australia, elsewhere, by a teacher model or by our code.
//
// Pure, no imports: the Wings page and the Books tab's "what the ships read now" both use it.

export interface OriginSelection { tokens?: number | null; passes?: number; charter_read?: number; charter_tokens?: number }
export interface OriginCollection { key: string; name: string; origin: string; by_size: Record<string, OriginSelection | null> }
export interface OriginWing { key: string; name: string; collections: OriginCollection[] }

/** The groups the page names, in the order it draws them. A collection's origin key maps to one of these. */
export const WRITERS = [
  { key: 'australia', name: 'Written in Australia', short: 'Australian' },
  { key: 'lands', name: 'Written in other lands (Britain, Ireland, North America, elsewhere)', short: 'other lands' },
  { key: 'mixed', name: 'More than one land, not yet split by author', short: 'mixed lands' },
  { key: 'unknown', name: 'No land recorded (most of the open web)', short: 'no land recorded' },
  { key: 'teacher', name: 'Written by a teacher model', short: 'teacher models' },
  { key: 'code', name: 'Written by our code (lessons, traces, episodes)', short: 'our code' },
] as const;
export type Writer = (typeof WRITERS)[number]['key'];

export const writerOf = (origin: string): Writer =>
  origin === 'australia' ? 'australia'
  : origin === 'mixed' ? 'mixed'
  : origin === 'teacher-written' ? 'teacher'
  : origin === 'code-written' ? 'code'
  : origin === 'unknown' || !origin ? 'unknown'
  : 'lands';

/** What a size reads of one collection: its charter's reading, else its tokens x passes, else nothing. */
export const readOf = (sel: OriginSelection | null | undefined): number =>
  !sel ? 0 : sel.charter_read != null ? sel.charter_read : sel.tokens != null ? sel.tokens * (sel.passes ?? 1) : 0;

export type WriterSplit = Record<Writer, number> & { total: number };
const blank = (): WriterSplit => ({ australia: 0, lands: 0, mixed: 0, unknown: 0, teacher: 0, code: 0, total: 0 });

/** One wing's reading on `size`, by writer. */
export function wingWriters(w: OriginWing, size: string): WriterSplit {
  const out = blank();
  for (const c of w.collections) {
    const n = readOf(c.by_size?.[size]);
    if (!n) continue;
    out[writerOf(c.origin)] += n;
    out.total += n;
  }
  return out;
}

/** The whole ship's reading on `size`, by writer. */
export function shipWriters(wings: OriginWing[], size: string): WriterSplit {
  const out = blank();
  for (const w of wings) {
    const x = wingWriters(w, size);
    for (const k of WRITERS) out[k.key] += x[k.key];
    out.total += x.total;
  }
  return out;
}
