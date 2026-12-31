// The book (13 November, Justin: the latest epub is something a visitor "can download, email to their kindle or
// read"). BookHero offers the three; it is the first section of New here since 19 November (Justin: "this page
// /book should be consolidated into the new here page"), and /book is sent there. /book/read is the reader, which reads the same epub the page offers
// for download (lib/epub.ts), one page of the book at a time, with Quentin Luck's footnotes opening at the foot
// of the screen as they do on a Kindle. The place a visitor reached is kept in their browser and nowhere else.

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Download, Send, X } from 'lucide-react';
import { Dialog, DialogClose, DialogContent } from '@ui-sdk/react/dialog';
import '@/styles/first-cards.css';
import '@/styles/reading.css';
import { btnCls, crumbCls, emptyCls, selectCls } from '@/lib/ui';
import { sectionProps } from '@/lib/useApi';
import { scrollPageToTop } from '@/lib/pageScroll';
import { openEpub, type Epub, type EpubPage } from '@/lib/epub';
import { BOOK, bookPlace, longDate, megabytes, setBookPlace } from '@/lib/firstCards';
import KindleDialog from '../KindleDialog';
import ReadingPane from '../ReadingPane';
import { Select } from '@/components/ui/select';
import { Tip } from '@/components/ui/tooltip';

const isReader = (path: string): boolean => /^\/book\/read\/?$/.test(path.split('?')[0]);

/** The book's cover, its words and its three doors (read here, download, send to a Kindle): New here's first
 *  section. The purpose that sat under it on the old /book page is on /purpose. */
export function BookHero() {
  const [kindle, setKindle] = useState(false);
  const [place, setPlace] = useState<string | null>(null);
  useEffect(() => { setPlace(bookPlace()); }, []);
  return (
    <>
      <div className="bookhero">
        <img className="bookcover" src={BOOK.cover} alt={`The cover of ${BOOK.title}: a tall ship sailing toward the horizon beneath an orbital ring`} width={300} height={400} />
        <div className="bookwords">
          <div className="bookeyebrow">{BOOK.version} · {longDate(BOOK.published)} · {megabytes(BOOK.bytes)}</div>
          <h2 className="booktitle">{BOOK.title}</h2>
          <p className="bookstand">{BOOK.standfirst}</p>
          <p className="bookby">{BOOK.byline}</p>
          <div className="bookacts">
            <a className={btnCls('default')} href={place ? `/book/read?p=${encodeURIComponent(place)}` : '/book/read'}><BookOpen aria-hidden="true" />{place ? 'Continue reading' : 'Read it here'}</a>
            <a className={btnCls('outline')} href={BOOK.file} download={BOOK.downloadName}><Download aria-hidden="true" />Download EPUB ({megabytes(BOOK.bytes)})</a>
            <button type="button" className={btnCls('outline')} onClick={() => setKindle(true)}><Send aria-hidden="true" />Send to Kindle</button>
          </div>
          <p className="booknote">
            The book is unfinished and says so: each version answers the notes made on the last, and the chapters not yet written are marked. Read it here, or take the file, which is the same one.
          </p>
        </div>
      </div>
      <KindleDialog open={kindle} onOpenChange={setKindle} />
    </>
  );
}

function Reader() {
  const [book, setBook] = useState<Epub | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [at, setAt] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const jump = useRef<string | null>(null);

  useEffect(() => {
    let closed = false;
    let opened: Epub | null = null;
    openEpub(BOOK.file)
      .then((b) => {
        if (closed) { b.close(); return; }
        opened = b;
        const asked = new URLSearchParams(location.search).get('p');
        const start = [asked, bookPlace()].find((h) => h && b.pages.some((p) => p.href === h)) || b.pages[0]?.href || null;
        setBook(b);
        setAt(start);
      })
      .catch((e: unknown) => { if (!closed) setError(e instanceof Error ? e.message : String(e)); });
    return () => { closed = true; opened?.close(); };
  }, []);

  const go = useCallback((href: string, anchor: string | null = null): void => {
    jump.current = anchor;
    setNote(null);
    setAt(href);
    history.replaceState(null, '', `/book/read?p=${encodeURIComponent(href)}`);
    setBookPlace(href);
  }, []);

  // draw the page that was asked for
  useEffect(() => {
    if (!book || !at || !stage.current) return;
    let stale = false;
    const el = stage.current;
    book.page(at)
      .then((nodes) => {
        if (stale) return;
        el.replaceChildren(nodes);
        setBookPlace(at);
        for (const a of el.querySelectorAll<HTMLAnchorElement>('a[href^="http"]')) { a.target = '_blank'; a.rel = 'noreferrer'; }
        const target = jump.current ? el.querySelector<HTMLElement>(`[id="${CSS.escape(jump.current)}"]`) : null;
        jump.current = null;
        if (target) target.scrollIntoView({ block: 'start' }); else scrollPageToTop();
      })
      .catch((e: unknown) => { if (!stale) setError(e instanceof Error ? e.message : String(e)); });
    return () => { stale = true; };
  }, [book, at]);

  // links inside the book: a footnote opens at the foot of the screen, another page of the book is turned to
  const onClick = (e: React.MouseEvent<HTMLDivElement>): void => {
    const a = (e.target as Element).closest('a');
    const href = a?.getAttribute('href');
    if (!a || !href || /^[a-z][a-z0-9+.-]*:/i.test(href)) return;
    e.preventDefault();
    const [file, anchor] = href.split('#');
    if (!file && anchor) {
      const aside = stage.current?.querySelector<HTMLElement>(`aside[id="${CSS.escape(anchor)}"]`);
      if (aside) { setNote(aside.innerHTML); return; }
      stage.current?.querySelector<HTMLElement>(`[id="${CSS.escape(anchor)}"]`)?.scrollIntoView({ block: 'start' });
      return;
    }
    if (book?.pages.some((p) => p.href === file)) go(file, anchor || null);
  };


  const pages: EpubPage[] = book?.pages || [];
  const i = pages.findIndex((p) => p.href === at);
  const prev = i > 0 ? pages[i - 1] : null;
  const next = i >= 0 && i < pages.length - 1 ? pages[i + 1] : null;

  return (
    <div {...sectionProps('bookread')}>
      <h1><a className={crumbCls('back')} href="/book">The book</a> {BOOK.title} <span className="q">{BOOK.version}</span></h1>
      {/* the reading pane (ReadingPane.tsx): the bar with the way back, the page picker and the text size, then the page */}
      <ReadingPane
        label={BOOK.title}
        busy={!book && !error}
        notes={at ? { doc: `book:${at}`, where: pages.find((p) => p.href === at)?.title || at, title: `${BOOK.title} (${BOOK.version})` } : undefined}
        lead={<a className={btnCls('ghost')} href="/book"><ArrowLeft aria-hidden="true" />The book</a>}
        tools={<>
          <label className="readwhere">
            <span className="sr-only">Page of the book</span>
            <Select className={selectCls('max-w-full')} value={at || ''} onChange={(e) => go(e.target.value)} disabled={!pages.length}>
              {pages.map((p) => <option key={p.href} value={p.href}>{p.title}</option>)}
            </Select>
          </label>
          <Tip label="Download the epub"><a className={btnCls('ghost')} href={BOOK.file} download={BOOK.downloadName} aria-label="Download the epub"><Download aria-hidden="true" /></a></Tip>
        </>}
      >
        {error ? (
          <div className={emptyCls()}>The book could not be opened here: {error}. <a href={BOOK.file} download={BOOK.downloadName}>Download the epub</a> and read it in any e-reader.</div>
        ) : (
          <>
            {!book ? <p className="readwait">Opening the book…</p> : null}
            {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- the links inside are the controls; this only routes them */}
            <div className="readstage" ref={stage} onClick={onClick} />
          </>
        )}
      </ReadingPane>
      {book && !error ? (
        <nav className="readturn" aria-label="Turn the page">
          {prev ? <button type="button" className={btnCls('outline')} onClick={() => go(prev.href)}><ArrowLeft aria-hidden="true" />{prev.title}</button> : <span />}
          <span className="readcount">{i + 1} of {pages.length}</span>
          {next ? <button type="button" className={btnCls('outline')} onClick={() => go(next.href)}>{next.title}<ArrowRight aria-hidden="true" /></button> : <span />}
        </nav>
      ) : null}
      {/* a dialog beside the page (ui-sdk, 10 December): focus goes into it and back to the footnote's mark when it
          closes, Escape closes it, and the page stays readable and scrollable behind it */}
      <Dialog open={note != null} modal={false} onOpenChange={(open) => { if (!open) setNote(null); }}>
        <DialogContent className="readnote" aria-label="Footnote">
          <DialogClose className="readnoteclose" aria-label="Close the footnote"><X aria-hidden="true" /></DialogClose>
          {/* the footnote's own markup, from the epub this site built and serves */}
          {note != null ? <div className="readnotebody" dangerouslySetInnerHTML={{ __html: note }} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Book() {
  const [path, setPath] = useState<string | null>(null);
  useEffect(() => {
    const read = (): void => setPath(location.pathname);
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);
  // the reader is the island's one page now: /book is sent to New here (pages/book.astro)
  if (path === null || !isReader(path)) return null;
  return <Reader />;
}

export default withErrorBoundary(Book, 'Book');
