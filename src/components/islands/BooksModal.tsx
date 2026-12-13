// A collection's books in a window (26 November, Justin: "I'm able to click books and a modal opens with all the books
// and if possible allows us to read the book or send it to a kindle if the license allows"). It reads
// /api/collection_books (thorp/library_books.py): each book with its rights and two answers, may it be read here and
// may a copy be given for a Kindle (/api/book/epub). A selection of several lists shows one list at a time.
import { useEffect, useState } from 'react';
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from '@ui-sdk/react/dialog';
import '@/styles/books-modal.css';
import { Select } from '@/components/ui/select';
import { Tip } from '@/components/ui/tooltip';

interface Book {
  id: string; title: string; author: string; source?: string | null; chars?: number | null;
  author_from?: string | null; crawled?: { pages: number; first: string; last: string } | null; published?: number | null; published_month?: number | null; published_day?: number | null; published_from?: string | null;
  rights?: string | null; rights_label: string; read: boolean; kindle: boolean; held_back?: string;
  spans?: number; tokens?: number; matching_spans?: number; matching_tokens?: number;
}
interface Page { list: string; total: number; listed: number; offset: number; can_read: number; dated?: number; monthly?: number; ctx?: string | null; mode?: string | null; books: Book[] }
type SortKey = 'title' | 'author' | 'published' | 'source';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// a Hansard sitting's id (19201103_senate_8_94_v7): its house and its day, so a reader sees the sitting, not the file
const SITTING = /^(\d{4})(\d{2})(\d{2})_(senate|reps)_(\d+)_/;
const sittingOf = (title: string): string | null => {
  const m = SITTING.exec(title);
  if (!m) return null;
  return `${m[4] === 'senate' ? 'The Senate' : 'House of Representatives'}, ${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]} · Parliament ${m[5]}`;
};
export interface BooksTarget {
  collection: string; size: string; lists: string[];
  ctx?: string; mode?: string; packing?: string; tokeniser?: string;
}

const PAGE = 200;
// a published year is the register's, never a guess (thorp/library_books.py `_published`): the cell's title says where it came from
const words = (chars?: number | null): string => {
  if (!chars) return '';
  const w = chars / 5.7;
  return w >= 1e6 ? `${(w / 1e6).toFixed(1)}M words` : w >= 1e3 ? `${Math.round(w / 1e3)}k words` : `${Math.round(w)} words`;
};

export default function BooksModal({ target, onClose }: { target: BooksTarget; onClose: () => void }) {
  const allLists = target.lists.join(',');
  const [list, setList] = useState(target.lists.length > 1 ? allLists : target.lists[0]);
  const [q, setQ] = useState('');
  const [books, setBooks] = useState<Book[]>([]);
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState<SortKey | ''>('');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const sortBy = (k: SortKey) => {
    if (sort === k) setOrder(order === 'asc' ? 'desc' : 'asc');
    else { setSort(k); setOrder('asc'); }
  };

  useEffect(() => { setList(target.lists.length > 1 ? target.lists.join(',') : target.lists[0]); }, [target]);

  const load = async (offset: number, query: string, l: string) => {
    setLoading(true); setError(null);
    try {
      const sp = new URLSearchParams({
        list: l, offset: String(offset), limit: String(PAGE), q: query, sort, order,
      });
      if (target.ctx) sp.set('ctx', target.ctx);
      if (target.mode) sp.set('mode', target.mode);
      if (target.packing) sp.set('packing', target.packing);
      if (target.tokeniser) sp.set('tokeniser', target.tokeniser);
      const u = `/api/collection_books?${sp.toString()}`;
      const r = await fetch(u);
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `${r.status}`);
      const p: Page = await r.json();
      setPage(p);
      setBooks((prev) => (offset ? [...prev, ...p.books] : p.books));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const t = setTimeout(() => void load(0, q, list), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [q, list, sort, order]); // eslint-disable-line react-hooks/exhaustive-deps

  const monthly = (page?.monthly ?? 0) > 0;
  // Month and Year both sort by the whole date (year, month, day); Month shows only where the list has months
  const cols: [SortKey, string][] = [['title', 'Title'], ['author', 'Author'],
    ...(monthly ? [['published', 'Month'] as [SortKey, string]] : []), ['published', 'Year'], ['source', 'Source']];
  const close = onClose;
  const read = async (id: string, at: number | null = null) => {
    close(); // the reader is its own overlay, below a modal dialog's top layer
    const { openBook } = await import('@/lib/reader');
    await openBook(id, at);
  };

  return (
    // ui-sdk's Dialog (10 December): the top layer, focus trapped and handed back, the page inert, Escape and a press on
    // the backdrop close it, and the console's model can read it and press its controls
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogBackdrop className="bm-backdrop" />
    <DialogContent className="bm">
      <div className="bm-frame bay">
        <header className="bm-head">
          <div>
            <div className="records-kicker smallcaps">
              {target.size} · {target.collection}
              {target.ctx ? ` · filtered: ${target.ctx} (${target.mode === 'strict' ? 'strict bucket' : 'stage-eligible'})` : ''}
            </div>
            <DialogTitle className="inscribed">The books</DialogTitle>
          </div>
          <DialogClose className="bm-x" aria-label="Close the books">×</DialogClose>
        </header>
        <div className="bm-tools">
          {target.lists.length > 1 ? (
            <label className="bm-list">
              <span className="lp-sub">list</span>
              <Select value={list} onChange={(e) => setList(e.target.value)}>
                <option value={allLists}>All lists ({target.lists.length})</option>
                {target.lists.map((l) => <option key={l} value={l}>{l.replace(/^lists\//, '')}</option>)}
              </Select>
            </label>
          ) : <code className="bm-path">{list}</code>}
          <input type="search" className="bm-q" placeholder="Find a title or an author" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a title or an author" />
        </div>
        {page ? (
          <p className="lp-sub bm-count" role="status">
            {page.total.toLocaleString()} {q ? 'found' : 'books'}{page.listed !== page.total && !q ? ` of ${page.listed.toLocaleString()} rows` : ''} ·{' '}
            {page.can_read.toLocaleString()} may be read here · {(page.dated ?? 0).toLocaleString()} with a published year · a Kindle copy only where the licence lets one be given
          </p>
        ) : null}
        {error ? <p className="lp-note" role="alert">The books could not be read: {error}</p> : null}
        <div className="bm-scroll">
          <table className="bm-table">
            <thead>
              <tr>
                {cols.map(([k, label]) => (
                  <th key={label} scope="col" aria-sort={sort === k ? (order === 'asc' ? 'ascending' : 'descending') : 'none'}>
                    <button type="button" className="bm-sort" onClick={() => sortBy(k)}>
                      {label}<span aria-hidden="true">{sort === k ? (order === 'asc' ? ' ▲' : ' ▼') : ' ↕'}</span>
                    </button>
                  </th>
                ))}
                <th scope="col">Licence</th>
                <th scope="col"><span className="visually-hidden">Read or Kindle</span></th>
              </tr>
            </thead>
            <tbody>
              {books.map((b) => (
                <tr key={b.id}>
                  <td className="bm-title">
                    {sittingOf(b.title) ?? b.title}
                    <span className="lp-sub">
                      {sittingOf(b.title) ? `${b.title} · ` : ''}{words(b.chars)}
                      {b.matching_spans != null && b.spans != null
                        ? ` · ${b.matching_spans.toLocaleString()} / ${b.spans.toLocaleString()} spans match ${target.ctx}`
                        : ''}
                      {b.crawled ? ` · ${b.crawled.pages.toLocaleString()} web pages, each credited when read` : ''}
                    </span>
                  </td>
                  <td title={b.author_from === 'its source' ? 'the register keeps no author: named from its source' : undefined}>{b.author || <span className="lp-none">not recorded</span>}</td>
                  {monthly ? (
                    <td className="bm-year" title={b.published_from ? `from ${b.published_from}` : 'not recorded'}>
                      {b.published_month ? MONTHS[b.published_month - 1] : <span className="lp-none">—</span>}
                    </td>
                  ) : null}
                  <td className="bm-year" title={b.crawled ? `when Common Crawl fetched its pages: ${b.crawled.first} to ${b.crawled.last}` : b.published_from ? `from ${b.published_from}` : 'not recorded'}>
                    {b.published ?? (b.crawled ? <span className="lp-sub">crawled {b.crawled.first.slice(0, 4)}{b.crawled.last.slice(0, 4) !== b.crawled.first.slice(0, 4) ? `–${b.crawled.last.slice(0, 4)}` : ''}</span> : <span className="lp-none">—</span>)}
                  </td>
                  <td className="lp-sub">{b.source}</td>
                  <td><span className={`bm-rights ${b.kindle ? 'bm-free' : b.read ? 'bm-readonly' : 'bm-closed'}`}>{b.rights_label}{b.held_back ? ` · held back: ${b.held_back}` : ''}</span></td>
                  <td className="bm-acts">
                    {b.read ? <button type="button" className="bm-act" onClick={() => void read(b.id)}>Read</button> : <span className="lp-sub">not readable</span>}
                    {b.kindle ? (
                      <Tip label="An EPUB: email it to your Kindle's address, or open it in Amazon's Send to Kindle app"><a className="bm-act" href={`/api/book/epub?id=${encodeURIComponent(b.id)}`} download>Kindle</a></Tip>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {page && books.length < page.total ? (
          <button type="button" className="bm-more" disabled={loading} onClick={() => void load(books.length, q, list)}>
            {loading ? 'Reading…' : `Show ${Math.min(PAGE, page.total - books.length)} more`}
          </button>
        ) : loading && !books.length ? <p className="lp-sub">Reading the list…</p> : null}
        <p className="lp-sub bm-foot">
          Kindle copies are EPUBs: email one to your Kindle's address (Settings, Your Account, Send-to-Kindle Email) from
          an address your Amazon account approves, or open it in Amazon's Send to Kindle app.
        </p>
      </div>
    </DialogContent>
    </Dialog>
  );
}
