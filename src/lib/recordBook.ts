// The record book the pages read: the API's, or the copy the site ships (`data/record-book.json`) when the API can't be
// reached or still serves the five-record book. Rebuild the copy from the engine with
// `python -m nothingup.viable.s4_intelligence.record_book > ../nothingup-site/src/data/record-book.json`.
import bundled from '@/data/record-book.json';
import { RECORD_ID, type RecordBook } from '@/lib/records';

export const BUNDLED_BOOK = bundled as RecordBook;

/** The book to show: the API's once it serves the MCP record (and isn't still serving stale pre-training copy),
 *  else the site's own copy. An engine that hasn't been redeployed still answers with the five old records or
 *  stale pre-training text, and none of that may reach the page. */
export function currentBook(api: RecordBook | null | undefined): RecordBook {
  const rec = api?.records?.length === 1 ? api.records[0] : null;
  const stalePretrain =
    rec != null &&
    rec.status !== 'held' &&
    /in pre-training/i.test(`${rec.holder ?? ''} ${rec.status_note ?? ''}`);
  const served = rec?.id === RECORD_ID && !!rec.standard?.length && !stalePretrain;
  return served ? (api as RecordBook) : BUNDLED_BOOK;
}

/** A lab page's `class_book` (the same book, trimmed), by the same rule. */
export function currentClassBook<T extends { records: { id: string }[] }>(b: T): T {
  return b.records.length === 1 && b.records[0].id === RECORD_ID ? b : (BUNDLED_BOOK as unknown as T);
}
