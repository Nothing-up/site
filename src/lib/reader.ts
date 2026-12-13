// The reader: openBook and openEssay, as every page calls them. Since 27 November they open BookReader.tsx, a book in
// the reading pane (the e-ink sheet over the whole window, the reader's text size, highlights and notes), so a
// Library book is read the way the charter, the museum and /book/read wear it (Justin: "reshare that code so all the
// reading experiences are standardised"). The old #reader dialog (Reader.astro) is gone.
//
// 12 December 2026, the UX review: a book now has an address. Opening one pushes `?book=<id>&at=<offset>`, Back closes
// the reader instead of leaving the room, a reload reopens the book where the reader was, and a deep link from
// anywhere opens it directly (the room page calls openBook with `replace: true` on mount).
import { createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import BookReader, { type ReaderAsk } from '@/components/BookReader';

let root: Root | null = null;
let from: Element | null = null; // what opened the reader, to give the focus back to
let pushed = false; // the open book is a history entry we made, so Close should go back through it
let direct = false; // the page was loaded with ?book=; Close removes the parameter instead of going back

export interface OpenOptions {
  /** replace the address instead of pushing: the page loaded with ?book=, or a forward/back re-open */
  replace?: boolean;
}

function addressFor(ask: ReaderAsk): string {
  const url = new URL(location.href);
  url.searchParams.delete('book');
  url.searchParams.delete('at');
  if (ask.kind === 'book') {
    url.searchParams.set('book', ask.id);
    if (ask.at != null) url.searchParams.set('at', String(ask.at));
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

function show(ask: ReaderAsk, opts: OpenOptions = {}): void {
  if (!root) {
    const host = document.createElement('div');
    host.id = 'bookreader';
    document.body.appendChild(host);
    root = createRoot(host);
  }
  from = document.activeElement;
  const url = addressFor(ask);
  if (opts.replace) {
    history.replaceState({ ...(history.state || {}), thorpReader: true }, '', url);
    direct = true;
    pushed = false;
  } else {
    history.pushState({ ...(history.state || {}), thorpReader: true }, '', url);
    pushed = true;
    direct = false;
  }
  root.render(createElement(BookReader, { key: JSON.stringify(ask), ask, onClose: close }));
}

/** take the reader out of the page without touching history (a Back already did that) */
function unmount(): void {
  root?.render(null);
  root = null;
  pushed = false;
  direct = false;
  if (from instanceof HTMLElement && from.isConnected) from.focus();
  from = null;
  window.dispatchEvent(new Event('thorp:reading'));
}

function close(): void {
  if (pushed && history.state?.thorpReader) {
    history.back(); // the popstate below takes the reader down
    return;
  }
  if (direct) {
    const url = new URL(location.href);
    url.searchParams.delete('book');
    url.searchParams.delete('at');
    history.replaceState({ ...(history.state || {}) }, '', `${url.pathname}${url.search}${url.hash}`);
  }
  unmount();
}

/** a book from the register; `at`, a character offset, opens it there (a passage cited elsewhere), otherwise it
 *  opens where its reader last left it */
export async function openBook(id: string, at: number | null = null, options: OpenOptions = {}): Promise<void> {
  show({ kind: 'book', id, at }, options);
}

/** a waypoint's write-up (server.py api_essay: the evaluator's own docstring), read like a book */
export async function openEssay(name: string): Promise<void> {
  show({ kind: 'essay', name });
}

// Back closes the book (and Forward reopens it), whether the reader or the browser's own controls asked
window.addEventListener('popstate', () => {
  const sp = new URLSearchParams(location.search);
  const id = sp.get('book');
  if (id) {
    if (!root) void openBook(id, sp.get('at') ? Number(sp.get('at')) : null, { replace: true });
    return;
  }
  if (root) unmount();
});

// any book row on a model page opens the reader: the Forgotten Tomes (Scoring) and the shelves (Training)
document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement | null;
  const tr = target?.closest('#tomestable tr[data-book], #shelftable tr[data-book]') as HTMLElement | null;
  if (tr && !target?.closest('.info')) void openBook(tr.dataset.book!);
});
