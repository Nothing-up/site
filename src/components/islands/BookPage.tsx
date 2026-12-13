// The dedicated /book page island (30 November):
//   1. Enhanced hero with cover, read/download/Kindle doors, live reading-progress resume bar, and Share/Cite actions.
//   2. Living-book spec strip (parts, chapters, narrative words, diagrams, footnotes), counted from the epub
//      by book_catalogue.py (data/bookToc.ts).
//   3. Instant "Read a sample" excerpt preview (3 verbatim passages in serif prose, zero download required).
//   4. "Choose your path" tailored reading tracks (The Argument, The Machine, The Build).
//   5. Interactive 5-Part Table of Contents with filter pills, reading-time metadata, current-place badge, and deep links.
//   6. Visual preview of 4 diagrams from the book, plus Next Steps into Training, Research, and Join.

import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Check, Copy, Download, Send, Share2 } from 'lucide-react';
import '@/styles/first-cards.css';
import '@/styles/book.css';
import { btnCls } from '@/lib/ui';
import { BOOK, bookPlace, longDate, megabytes } from '@/lib/firstCards';
import {
  ALL_CHAPTERS,
  BOOK_DIAGRAMS,
  BOOK_PARTS,
  BOOK_STATS,
  FRONT_MATTER,
  READING_PATHS,
  SAMPLE_EXCERPTS,
  WORKING_RECORD,
  readingMinutes,
  type BookChapter,
} from '@/data/bookToc';
import KindleDialog from '../KindleDialog';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

type TocFilter = 'all' | 'parts' | 'record';

const readerHref = (href: string): string => `/book/read?p=${encodeURIComponent(href)}`;

const CITATION_TEXT = `Fable & Justin Trollip, "${BOOK.title}" (${BOOK.version}, ${longDate(BOOK.published)}). Nothing Up, https://nothingup.org/book`;

function ChapterRow({ ch, here }: { ch: BookChapter; here: boolean }) {
  const mins = readingMinutes(ch.words);
  const extras: string[] = [`${mins} min`];
  if (ch.diagrams) extras.push(`${ch.diagrams} ${ch.diagrams === 1 ? 'diagram' : 'diagrams'}`);
  if (ch.footnotes) extras.push(`${ch.footnotes} ${ch.footnotes === 1 ? 'note' : 'notes'}`);
  return (
    <li className={`booktoc-item${here ? ' is-here' : ''}`}>
      <a className="booktoc-link" href={readerHref(ch.href)}>
        <span className="booktoc-num">{ch.num != null ? String(ch.num).padStart(2, '0') : '—'}</span>
        <span className="booktoc-name">
          <span>{ch.title}</span>
          {here && <span className="booktoc-here">You are here</span>}
        </span>
        <span className="booktoc-meta">{extras.join(' · ')}</span>
      </a>
    </li>
  );
}

function BookPage() {
  const [kindle, setKindle] = useState(false);
  const [place, setPlace] = useState<string | null>(null);
  const [sampleId, setSampleId] = useState<string>(SAMPLE_EXCERPTS[0].id);
  const [tocFilter, setTocFilter] = useState<TocFilter>('all');
  const [copied, setCopied] = useState<'link' | 'cite' | null>(null);

  useEffect(() => {
    setPlace(bookPlace());
  }, []);

  const currentChapter = useMemo(
    () => (place ? ALL_CHAPTERS.find((c) => c.href === place) ?? null : null),
    [place],
  );

  const currentIndex = useMemo(
    () => (place ? ALL_CHAPTERS.findIndex((c) => c.href === place) : -1),
    [place],
  );

  const activeSample = SAMPLE_EXCERPTS.find((s) => s.id === sampleId) ?? SAMPLE_EXCERPTS[0];

  const copyText = async (kind: 'link' | 'cite', text: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      window.setTimeout(() => setCopied((cur) => (cur === kind ? null : cur)), 2400);
    } catch {
      /* clipboard unavailable in restricted context */
    }
  };

  return (
    <div className="bookpage">
      {/* 1. Hero & Doors */}
      <section className="panel bookhero-panel" aria-labelledby="book-title">
        <div className="bookhero">
          <img
            className="bookcover"
            src={BOOK.cover}
            alt={`The cover of ${BOOK.title}: a card table`}
            width={300}
            height={400}
          />
          <div className="bookwords">
            <div className="bookeyebrow">
              {BOOK.version} · {longDate(BOOK.published)} · {megabytes(BOOK.bytes)} · Free EPUB
            </div>
            <h1 className="booktitle" id="book-title">{BOOK.title}</h1>
            <p className="bookstand">{BOOK.standfirst}</p>
            <p className="bookby">{BOOK.byline}</p>
            <div className="bookacts">
              <a
                className={btnCls('default')}
                href={place ? readerHref(place) : '/book/read'}
              >
                <BookOpen aria-hidden="true" />
                {place ? 'Carry on reading' : 'Read it here'}
              </a>
              <a className={btnCls('outline')} href={BOOK.file} download={BOOK.downloadName}>
                <Download aria-hidden="true" />
                Download the EPUB
              </a>
              <button type="button" className={btnCls('outline')} onClick={() => setKindle(true)}>
                <Send aria-hidden="true" />
                Send to my Kindle
              </button>
            </div>
            <div className="bookshare">
              <button
                type="button"
                className={btnCls('ghost')}
                onClick={() => copyText('link', typeof window !== 'undefined' ? window.location.href : 'https://nothingup.org/book')}
              >
                {copied === 'link' ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
                {copied === 'link' ? 'Link copied' : 'Copy link'}
              </button>
              <button
                type="button"
                className={btnCls('ghost')}
                onClick={() => copyText('cite', CITATION_TEXT)}
              >
                {copied === 'cite' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                {copied === 'cite' ? 'Citation copied' : 'Copy citation'}
              </button>
              <a className={btnCls('ghost')} href="#contents">
                Jump to contents
              </a>
            </div>
            <p className="booknote">
              The book is living and says so: every version answers the Kindle notes made on the last, and the full
              working record — the beats, the plan, the decisions and the notes — travels at the back of the same file.
            </p>
          </div>
        </div>

        {currentChapter && (
          <div className="bookresume" role="status">
            <div className="bookresume-copy">
              <span className="bookresume-kicker">Your bookmark</span>
              <b>{currentChapter.title}</b>
              {currentIndex >= 0 && (
                <span className="bookresume-meta">
                  Page {currentIndex + 1} of {ALL_CHAPTERS.length} · saved in this browser
                </span>
              )}
            </div>
            <a className={btnCls('default')} href={readerHref(currentChapter.href)}>
              Resume chapter <ArrowRight aria-hidden="true" />
            </a>
          </div>
        )}

        {/* Living-book spec strip */}
        <div className="bookspecs" aria-label="Book specifications">
          <div className="bookspec">
            <span className="bookspec-val">{BOOK_STATS.parts}</span>
            <span className="bookspec-lbl">Parts</span>
          </div>
          <div className="bookspec">
            <span className="bookspec-val">{BOOK_STATS.chapters}</span>
            <span className="bookspec-lbl">Chapters</span>
          </div>
          <div className="bookspec">
            <span className="bookspec-val">~{Math.round(BOOK_STATS.narrativeWords / 1000)}k</span>
            <span className="bookspec-lbl">Narrative words</span>
          </div>
          <div className="bookspec">
            <span className="bookspec-val">~{BOOK_STATS.readingHours} hr</span>
            <span className="bookspec-lbl">Reading time</span>
          </div>
          <div className="bookspec">
            <span className="bookspec-val">{BOOK_STATS.diagrams}</span>
            <span className="bookspec-lbl">Diagrams</span>
          </div>
          <div className="bookspec">
            <span className="bookspec-val">{BOOK_STATS.footnotes}</span>
            <span className="bookspec-lbl">Footnotes</span>
          </div>
        </div>
      </section>

      {/* 2. Instant Sample Excerpt Preview (ROI #2) */}
      <section className="panel" id="sample" aria-labelledby="sample-h">
        <h2 id="sample-h">
          Read a sample <span className="note">three passages from the current {BOOK.version} EPUB — no download needed</span>
        </h2>
        <div className="booksample-tabs" role="tablist" aria-label="Choose a sample passage">
          {SAMPLE_EXCERPTS.map((ex) => (
            <button
              key={ex.id}
              type="button"
              role="tab"
              aria-selected={activeSample.id === ex.id}
              className="booksample-tab"
              onClick={() => setSampleId(ex.id)}
            >
              {ex.label}
            </button>
          ))}
        </div>
        <article className="booksample-card" role="tabpanel">
          <div className="booksample-head">
            <h3 className="booksample-title">{activeSample.chapter}</h3>
          </div>
          {activeSample.epigraph && (
            <blockquote className="booksample-epigraph">{activeSample.epigraph}</blockquote>
          )}
          <div className="booksample-prose">
            {activeSample.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
          <div className="booksample-foot">
            <a className={btnCls('default')} href={readerHref(activeSample.href)}>
              Continue this chapter in the reader <ArrowRight aria-hidden="true" />
            </a>
            <a className={btnCls('outline')} href={BOOK.file} download={BOOK.downloadName}>
              <Download aria-hidden="true" /> Download full EPUB
            </a>
          </div>
        </article>
      </section>

      {/* 3. Tailored Reading Paths (ROI #4) */}
      <section className="panel" id="paths" aria-labelledby="paths-h">
        <h2 id="paths-h">
          Start here by what you want to know <span className="note">three short routes through a 100,000-word book</span>
        </h2>
        <div className="bookpaths">
          {READING_PATHS.map((path) => (
            <article className="bookpath bay pad field" key={path.id}>
              <p className="bookpath-kicker">
                <span><span className="platenum" aria-hidden="true">{path.num}</span> Route</span>
                <span className="bookpath-time">~{path.minutes} min</span>
              </p>
              <h3>{path.title}</h3>
              <p className="bookpath-audience">{path.audience}</p>
              <p className="bookpath-summary">{path.summary}</p>
              <div className="bookpath-stops">
                {path.stops.map((stop) => (
                  <a key={stop.href} className="bookpath-stop" href={readerHref(stop.href)}>
                    {stop.title} →
                  </a>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4. Interactive Table of Contents (ROI #1) */}
      <section className="panel" id="contents" aria-labelledby="contents-h">
        <h2 id="contents-h">
          Table of contents <span className="note">every part, chapter and working record opens straight in the browser reader</span>
        </h2>
        <div className="booktoc-controls">
          <div className="booktoc-filters" role="group" aria-label="Filter table of contents">
            <button
              type="button"
              className="booksample-tab"
              aria-selected={tocFilter === 'all'}
              onClick={() => setTocFilter('all')}
            >
              Everything ({ALL_CHAPTERS.length})
            </button>
            <button
              type="button"
              className="booksample-tab"
              aria-selected={tocFilter === 'parts'}
              onClick={() => setTocFilter('parts')}
            >
              Five Parts ({BOOK_STATS.chapters} chapters)
            </button>
            <button
              type="button"
              className="booksample-tab"
              aria-selected={tocFilter === 'record'}
              onClick={() => setTocFilter('record')}
            >
              Working record &amp; Kindle notes ({WORKING_RECORD.length})
            </button>
          </div>
        </div>

        {tocFilter === 'all' && (
          <div className="booktoc-group">
            <div className="booktoc-parthead">
              <div className="booktoc-partrow">
                <h3 className="booktoc-parttitle">Front matter</h3>
              </div>
              <p className="booktoc-partsum">How Fable and Justin wrote the book in a Kindle loop, and who it is for.</p>
            </div>
            <ol className="booktoc-list">
              {FRONT_MATTER.map((ch) => (
                <ChapterRow key={ch.href} ch={ch} here={place === ch.href} />
              ))}
            </ol>
          </div>
        )}

        {(tocFilter === 'all' || tocFilter === 'parts') && BOOK_PARTS.map((part) => (
          <div className="booktoc-group" key={part.id} id={part.id}>
            <div className="booktoc-parthead">
              <div className="booktoc-partrow">
                <h3 className="booktoc-parttitle">
                  <span className="platenum" aria-hidden="true">Part {part.roman}</span>
                  <a href={readerHref(part.href)}>{part.title}</a>
                </h3>
                <a className="bookdiag-link" href={readerHref(part.href)}>Read part opening →</a>
              </div>
              <p className="booktoc-epigraph">{part.epigraph} — {part.poet}</p>
              <p className="booktoc-partsum">{part.summary}</p>
            </div>
            <ol className="booktoc-list">
              {part.chapters.map((ch) => (
                <ChapterRow key={ch.href} ch={ch} here={place === ch.href} />
              ))}
            </ol>
          </div>
        ))}

        {(tocFilter === 'all' || tocFilter === 'record') && (
          <div className="booktoc-group" id="working-record">
            <div className="booktoc-parthead">
              <div className="booktoc-partrow">
                <h3 className="booktoc-parttitle">The working record &amp; Kindle notes</h3>
              </div>
              <p className="booktoc-partsum">
                The beats, the plan, the register of decisions, and seven rounds of raw Kindle margin notes — published
                at the back of the same EPUB so the book’s own provenance stays inspectable.
              </p>
            </div>
            <ol className="booktoc-list">
              {WORKING_RECORD.map((ch) => (
                <ChapterRow key={ch.href} ch={ch} here={place === ch.href} />
              ))}
            </ol>
          </div>
        )}
      </section>

      {/* 5. Illustrated Diagrams Gallery (ROI #3) */}
      <section className="panel" id="diagrams" aria-labelledby="diagrams-h">
        <h2 id="diagrams-h">
          Inside the book: {BOOK_STATS.diagrams} diagrams <span className="note">drawn black-on-white for e-ink and browser alike</span>
        </h2>
        <div className="bookdiags">
          {BOOK_DIAGRAMS.map((d) => (
            <figure className="bookdiag" key={d.src}>
              <a className="bookdiag-frame" href={readerHref(d.href)}>
                <img src={d.src} alt={`${d.title} (${d.chapter})`} loading="lazy" />
              </a>
              <p className="bookdiag-kicker">{d.chapter}</p>
              <h3>{d.title}</h3>
              <p>{d.caption}</p>
              <a className="bookdiag-link" href={readerHref(d.href)}>Read this chapter →</a>
            </figure>
          ))}
        </div>
      </section>

      {/* 6. Go Deeper / Next Steps (ROI #5) */}
      <section className="panel" id="next-steps" aria-labelledby="next-h">
        <h2 id="next-h">
          After the book <span className="note">the book is the textbook for the course and the record for the lab</span>
        </h2>
        <div className="booknext">
          <article className="booknext-card bay fine">
            <h3>Take the Edith Cowan course</h3>
            <p>
              Follow the book chapter-by-chapter alongside the Canary Lab and train your first 400k language model right
              in this browser tab.
            </p>
            <div className="bookacts">
              <a className={btnCls('default')} href="/new-here/training">Start training</a>
            </div>
          </article>
          <article className="booknext-card bay fine">
            <h3>Run a checkpoint in your lab</h3>
            <p>
              Researchers can submit a paper for the fleet to sit, or request a local checkpoint at 400k, 7m or 50m with
              its full provenance record.
            </p>
            <div className="bookacts">
              <a className={btnCls('outline')} href="/research">Research access</a>
            </div>
          </article>
          <article className="booknext-card bay fine">
            <h3>Take a side</h3>
            <p>
              Help build the open kernel as a researcher, startup, GPU provider, corpus provider or advisor. Every note
              starts in the open repository.
            </p>
            <div className="bookacts">
              <a className={btnCls('outline')} href="/join">Join Nothing Up</a>
            </div>
          </article>
        </div>
      </section>

      <KindleDialog open={kindle} onOpenChange={setKindle} />
    </div>
  );
}

export default withErrorBoundary(BookPage, 'BookPage');
