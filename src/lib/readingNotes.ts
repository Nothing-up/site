// Highlights and notes in the reading pane (19 November, Justin: the Kindle pane must "allow notes taking and
// highlighting"). A note is a highlighted passage with, optionally, the reader's words on it, as a Kindle clipping
// is, kept per document: the charter, the essays, each page of the book.
//
// Where it is kept (19 November, Justin: "save the notes to the database instead of the browser"): in the store,
// `s4.reading_notes`, through /api/reading/notes, which is the owner's (the dashboard's login). A visitor without the
// login is answered 401, and their clippings stay in their own browser (localStorage), as before. When the owner
// is logged in, any clippings left in this browser are moved into the store and cleared from here.
//
// A passage is found again by its words, not by its place in the page: the quote and a little of the text on either
// side (the W3C text-quote selector), so a note survives a re-render, and a note on the book usually survives a new
// version. One the page no longer holds is still listed, marked as not found, so nothing a reader wrote is lost.
//
// The marks are painted with the CSS Custom Highlight API: the page's nodes are never wrapped or changed, so React,
// the book's page-turner and the site translator all go on owning the text they own.

export interface ReadingNote {
  id: string;
  /** the document: 'charter', 'writings', 'book:<page>' */
  doc: string;
  quote: string;
  prefix: string;
  suffix: string;
  /** the reader's words; empty for a plain highlight */
  note: string;
  /** what the pane calls the document, for the export */
  where: string;
  /** the work, for the export */
  title?: string;
  at: string;
}

/** Where the clippings are kept for this reader: the store when they are logged in, else this browser. */
export type Keeping = 'store' | 'browser';

const KEY = 'thorp.reading.notes'; // a visitor's clippings, and the owner's before they log in
const CONTEXT = 32;
export const NOTES_EVENT = 'thorp:reading-notes';

function readAll(): ReadingNote[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function writeAll(notes: ReadingNote[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch { /* blocked or full: the page keeps them until it closes */ }
  window.dispatchEvent(new CustomEvent(NOTES_EVENT));
}

const inFamily = (n: ReadingNote, family: string): boolean => n.doc === family || n.doc.startsWith(`${family}:`);

class Refused extends Error {}

async function call<T>(method: 'GET' | 'POST', url: string, body?: unknown): Promise<T> {
  const r = await fetch(url, method === 'POST'
    ? { method, credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) }
    : { credentials: 'same-origin' });
  if (r.status === 401) throw new Refused('log in to keep notes in the store');
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new Error((data && data.error) || `${r.status} ${r.statusText}`);
  return data as T;
}

let moving: Promise<void> | null = null;

/** Move the clippings this browser still holds into the store, once a page finds the reader logged in. */
function moveBrowserNotes(): Promise<void> {
  moving ??= (async () => {
    const left = readAll();
    for (const n of left) {
      try { await call('POST', '/api/reading/notes', n); } catch { return; } // keep them here; try again next time
    }
    if (left.length) writeAll([]);
  })();
  return moving;
}

async function read(query: string, keep: (n: ReadingNote) => boolean): Promise<{ notes: ReadingNote[]; kept: Keeping }> {
  try {
    const got = await call<{ notes: ReadingNote[] }>('GET', `/api/reading/notes?${query}`);
    if (readAll().length) {
      await moveBrowserNotes();
      return { notes: (await call<{ notes: ReadingNote[] }>('GET', `/api/reading/notes?${query}`)).notes, kept: 'store' };
    }
    return { notes: got.notes, kept: 'store' };
  } catch (e) {
    if (!(e instanceof Refused)) throw e;
    return { notes: readAll().filter(keep), kept: 'browser' };
  }
}

/** A document's notes, in the order they were made, and where they are kept. */
export const notesFor = (doc: string) => read(`doc=${encodeURIComponent(doc)}`, (n) => n.doc === doc);

/** Every note on the documents of one family ('book' for every page of the book), for the export. */
export const notesIn = async (family: string): Promise<ReadingNote[]> =>
  (await read(`family=${encodeURIComponent(family)}`, (n) => inFamily(n, family))).notes;

function putHere(n: ReadingNote): void {
  const all = readAll();
  const i = all.findIndex((x) => x.id === n.id);
  if (i >= 0) all[i] = n; else all.push(n);
  writeAll(all);
}

/** Save a clipping, new or edited: in the store, or in this browser for a reader without the login. */
export async function putNote(n: ReadingNote): Promise<void> {
  try {
    await call('POST', '/api/reading/notes', n);
    window.dispatchEvent(new CustomEvent(NOTES_EVENT));
  } catch (e) {
    if (!(e instanceof Refused)) throw e;
    putHere(n);
  }
}

export async function dropNote(id: string): Promise<void> {
  try {
    await call('POST', '/api/reading/notes/delete', { id });
    window.dispatchEvent(new CustomEvent(NOTES_EVENT));
  } catch (e) {
    if (!(e instanceof Refused)) throw e;
    writeAll(readAll().filter((n) => n.id !== id));
  }
}

export const newId = (): string =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto) ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** The page's text as Range.toString() reads it, with each text node's start, so an offset maps back to a node. */
function textOf(root: Element): { text: string; nodes: { node: Text; start: number }[] } {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: { node: Text; start: number }[] = [];
  let text = '';
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    nodes.push({ node: n, start: text.length });
    text += n.data;
  }
  return { text, nodes };
}

function offsetOf(root: Element, node: Node, offset: number): number {
  const r = document.createRange();
  r.setStart(root, 0);
  r.setEnd(node, offset);
  return r.toString().length;
}

function pointAt(nodes: { node: Text; start: number }[], offset: number, end: boolean): [Text, number] | null {
  for (let i = 0; i < nodes.length; i++) {
    const { node, start } = nodes[i];
    const stop = start + node.data.length;
    // an end that falls on a node boundary stays in the node before it, so a range never starts or ends in a gap
    if (offset < stop || (end && offset === stop) || (i === nodes.length - 1 && offset === stop)) return [node, offset - start];
  }
  return null;
}

/** The quote and its context for a selected range, or null when the range is not inside `root` or is empty. */
export function anchorFor(root: Element, range: Range): Pick<ReadingNote, 'quote' | 'prefix' | 'suffix'> | null {
  if (!root.contains(range.commonAncestorContainer)) return null;
  const { text } = textOf(root);
  const a = offsetOf(root, range.startContainer, range.startOffset);
  const b = offsetOf(root, range.endContainer, range.endOffset);
  const quote = text.slice(a, b);
  if (!quote.trim()) return null;
  return { quote, prefix: text.slice(Math.max(0, a - CONTEXT), a), suffix: text.slice(b, b + CONTEXT) };
}

/** Where a note's passage is on the page now: the occurrence of its quote whose context matches best. */
export function rangeFor(root: Element, n: Pick<ReadingNote, 'quote' | 'prefix' | 'suffix'>): Range | null {
  const { text, nodes } = textOf(root);
  let best = -1;
  let score = -1;
  for (let i = text.indexOf(n.quote); i >= 0; i = text.indexOf(n.quote, i + 1)) {
    const before = text.slice(Math.max(0, i - n.prefix.length), i);
    const after = text.slice(i + n.quote.length, i + n.quote.length + n.suffix.length);
    let s = 0;
    while (s < before.length && before[before.length - 1 - s] === n.prefix[n.prefix.length - 1 - s]) s++;
    let t = 0;
    while (t < after.length && after[t] === n.suffix[t]) t++;
    if (s + t > score) { score = s + t; best = i; }
  }
  if (best < 0) return null;
  const start = pointAt(nodes, best, false);
  const end = pointAt(nodes, best + n.quote.length, true);
  if (!start || !end) return null;
  const r = document.createRange();
  r.setStart(start[0], start[1]);
  r.setEnd(end[0], end[1]);
  return r;
}

// ---- painting: one registry for every pane on the page, so two panes never overwrite each other's marks
const painted = new Map<string, { marks: Range[]; notes: Range[] }>();

export function paint(pane: string, marks: Range[], notes: Range[]): void {
  painted.set(pane, { marks, notes });
  const reg = (globalThis.CSS as unknown as { highlights?: Map<string, unknown> })?.highlights;
  const H = (globalThis as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight;
  if (!reg || !H) return; // an older browser: the notes are still listed, only the marks are not drawn
  const all = [...painted.values()];
  reg.set('reading-mark', new H(...all.flatMap((p) => p.marks)));
  reg.set('reading-note', new H(...all.flatMap((p) => p.notes)));
}

export function unpaint(pane: string): void {
  paint(pane, [], []);
  painted.delete(pane);
}

/** The point under a click, as a node and offset, in any browser that can say. */
export function pointUnder(x: number, y: number): [Node, number] | null {
  const d = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  if (d.caretPositionFromPoint) {
    const p = d.caretPositionFromPoint(x, y);
    return p ? [p.offsetNode, p.offset] : null;
  }
  if (d.caretRangeFromPoint) {
    const r = d.caretRangeFromPoint(x, y);
    return r ? [r.startContainer, r.startOffset] : null;
  }
  return null;
}

const oneLine = (s: string): string => s.replace(/\s+/g, ' ').trim();

/** The notes as Markdown, in the shape of the Kindle notes files in docs/writings: where and the passage, then the note. */
export function notesMarkdown(title: string, notes: ReadingNote[]): string {
  const day = new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });
  const lines = [`# Reading notes on ${title} (${day})`, '', `${notes.length} ${notes.length === 1 ? 'clipping' : 'clippings'} from the site's reading pane.`, '', '## The notes', ''];
  for (const n of notes) {
    lines.push(`**${n.where}, "${oneLine(n.quote)}"**`);
    lines.push(n.note.trim() ? `> ${oneLine(n.note)}` : '> (highlight)');
    lines.push('');
  }
  return lines.join('\n');
}
