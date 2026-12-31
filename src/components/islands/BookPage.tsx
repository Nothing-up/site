// The dedicated /book page island:
//   1. Focused hero with cover, concise colophon, single primary CTA (Read / Continue), and quiet EPUB/Kindle actions.
//   2. Collapsible 5-Part Table of Contents (collapsed by default; expands bookmarked part if returning), plus a single
//      muted disclosure for front matter and the working record / Kindle notes.
//   3. Single-line editorial colophon linking to the course, research access, and joining.

import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, ChevronRight, Download, Send } from 'lucide-react';
import '@/styles/first-cards.css';
import '@/styles/book.css';
import { btnCls } from '@/lib/ui';
import { BOOK, bookPlace, longDate, megabytes } from '@/lib/firstCards';
import {
  ALL_CHAPTERS,
  BOOK_PARTS,
  BOOK_STATS,
  FRONT_MATTER,
  READING_PATHS,
  WORKING_RECORD,
  readingMinutes,
  type BookChapter,
} from '@/data/bookToc';
import KindleDialog from '../KindleDialog';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

const readerHref = (href: string): string => `/book/read?p=${encodeURIComponent(href)}`;

const COVER_ALT = `The cover of ${BOOK.title}: a tall ship sailing toward the horizon beneath an orbital ring`;

function ChapterRow({ ch, here }: { ch: BookChapter; here: boolean }) {
  const mins = readingMinutes(ch.words);
  return (
    <li className={`booktoc-item${here ? ' is-here' : ''}`}>
      <a className="booktoc-link" href={readerHref(ch.href)}>
        <span className="booktoc-num">{ch.num != null ? String(ch.num).padStart(2, '0') : '—'}</span>
        <span className="booktoc-name">
          <span>{ch.title}</span>
          {here && <span className="booktoc-here">You are here</span>}
        </span>
        <span className="booktoc-meta">{mins} min</span>
      </a>
    </li>
  );
}

function BookPage() {
  const [kindle, setKindle] = useState(false);
  const [place, setPlace] = useState<string | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const saved = bookPlace();
    setPlace(saved);
    if (!saved) return;
    const savedPart = BOOK_PARTS.find(
      (part) => part.href === saved || part.chapters.some((ch) => ch.href === saved),
    );
    if (savedPart) {
      setOpenGroups((prev) => ({ ...prev, [savedPart.id]: true }));
    } else if (
      FRONT_MATTER.some((ch) => ch.href === saved) ||
      WORKING_RECORD.some((ch) => ch.href === saved)
    ) {
      setOpenGroups((prev) => ({ ...prev, appendices: true }));
    }
  }, []);

  const currentChapter = useMemo(
    () => (place ? ALL_CHAPTERS.find((c) => c.href === place) ?? null : null),
    [place],
  );

  const allPartIds = useMemo(() => BOOK_PARTS.map((p) => p.id), []);
  const allPartsOpen = allPartIds.every((id) => openGroups[id]);

  const toggleGroup = (id: string): void => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAllParts = (): void => {
    const next = !allPartsOpen;
    setOpenGroups((prev) => {
      const updated = { ...prev };
      for (const id of allPartIds) updated[id] = next;
      return updated;
    });
  };

  const appendixItems = useMemo(() => [...FRONT_MATTER, ...WORKING_RECORD], []);

  return (
    <div className="bookpage">
      {/* 1. Focused Hero */}
      <section className="panel bookhero-panel" aria-labelledby="book-title">
        <div className="bookhero">
          <img
            className="bookcover"
            src={BOOK.cover}
            alt={COVER_ALT}
            width={300}
            height={400}
          />
          <div className="bookwords">
            <div className="bookeyebrow">
              {BOOK.version} · {longDate(BOOK.published)} · {BOOK_STATS.chapters} chapters · ~{BOOK_STATS.readingHours} hr · Free EPUB
            </div>
            <h1 className="booktitle" id="book-title">{BOOK.title}</h1>
            <p className="bookstand">{BOOK.standfirst}</p>
            <p className="s" style={{ margin: '0 0 8px', opacity: 0.82 }}>
              In the book, small AI models are playfully called “ships” — a nod to Iain M. Banks’s Culture novels.
              Everything here still refers to the real open-source models and Factory on this site.
            </p>
            <p className="bookby">{BOOK.byline}</p>
            <div className="bookacts">
              <a
                className={btnCls('default')}
                href={place ? readerHref(place) : '/book/read'}
              >
                <BookOpen aria-hidden="true" />
                {place ? 'Continue reading' : 'Read it here'}
              </a>
              <a className="bookact-link" href={BOOK.file} download={BOOK.downloadName}>
                <Download aria-hidden="true" />
                Download EPUB ({megabytes(BOOK.bytes)})
              </a>
              <button type="button" className="bookact-link" onClick={() => setKindle(true)}>
                <Send aria-hidden="true" />
                Send to Kindle
              </button>
            </div>
          </div>
        </div>

        {currentChapter && (
          <div className="bookresume" role="status">
            <div className="bookresume-copy">
              <span className="bookresume-kicker">Bookmark</span>
              <b>{currentChapter.title}</b>
            </div>
            <a className="bookresume-link" href={readerHref(currentChapter.href)}>
              Resume <ArrowRight aria-hidden="true" />
            </a>
          </div>
        )}
      </section>

      {/* 1b. Three Reading Paths */}
      <section className="panel bookpaths-panel" id="reading-paths" aria-labelledby="reading-paths-h">
        <h2 id="reading-paths-h">
          Three ways in <span className="note">pick the route that matches what you came for</span>
        </h2>
        <div
          className="bookpaths-grid"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, marginTop: 12 }}
        >
          {READING_PATHS.map((rp) => (
            <article key={rp.id} className="bay fine" style={{ padding: 16, display: 'grid', gap: 8 }}>
              <div className="smallcaps">Path {rp.num} · ~{rp.minutes} min</div>
              <h3 style={{ margin: 0 }}>{rp.title}</h3>
              <div className="s">{rp.audience}</div>
              <p style={{ margin: 0 }}>{rp.summary}</p>
              {rp.stops.length > 0 && (
                <ol style={{ margin: '4px 0 0', paddingLeft: 18, display: 'grid', gap: 4 }}>
                  {rp.stops.map((stop) => (
                    <li key={stop.href} className="s">
                      <a href={readerHref(stop.href)}>{stop.title}</a>
                    </li>
                  ))}
                </ol>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* 2. Collapsible 5-Part Contents */}
      <section className="panel booktoc-panel" id="contents" aria-labelledby="contents-h">
        <div className="booktoc-header">
          <h2 id="contents-h">
            Contents <span className="note">{BOOK_STATS.parts} parts · {BOOK_STATS.chapters} chapters · ~{BOOK_STATS.readingHours} hr</span>
          </h2>
          <button type="button" className="booktoc-expandall" onClick={toggleAllParts}>
            {allPartsOpen ? 'Collapse all' : 'Expand all'}
          </button>
        </div>

        <div className="booktoc-parts">
          {BOOK_PARTS.map((part) => {
            const isOpen = !!openGroups[part.id];
            const partMins = readingMinutes(part.chapters.reduce((sum, ch) => sum + ch.words, 0));
            const panelId = `${part.id}-list`;
            return (
              <div className={`booktoc-part${isOpen ? ' is-open' : ''}`} key={part.id} id={part.id}>
                <button
                  type="button"
                  className="booktoc-trigger"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleGroup(part.id)}
                >
                  <ChevronRight className="booktoc-chev" aria-hidden="true" />
                  <span className="booktoc-trigger-body">
                    <span className="booktoc-parttitle">
                      <span className="platenum">Part {part.roman}</span>
                      <span>{part.title}</span>
                    </span>
                    <span className="booktoc-partsum">{part.summary}</span>
                  </span>
                  <span className="booktoc-partmeta">
                    {part.chapters.length} ch · ~{partMins} min
                  </span>
                </button>
                {isOpen && (
                  <div className="booktoc-drawer" id={panelId}>
                    <ol className="booktoc-list">
                      {part.chapters.map((ch) => (
                        <ChapterRow key={ch.href} ch={ch} here={place === ch.href} />
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            );
          })}

          {/* Muted disclosure for Front matter & Working record */}
          <div className={`booktoc-part booktoc-part-muted${openGroups.appendices ? ' is-open' : ''}`} id="working-record">
            <button
              type="button"
              className="booktoc-trigger"
              aria-expanded={!!openGroups.appendices}
              aria-controls="appendices-list"
              onClick={() => toggleGroup('appendices')}
            >
              <ChevronRight className="booktoc-chev" aria-hidden="true" />
              <span className="booktoc-trigger-body">
                <span className="booktoc-parttitle">Front matter &amp; working record</span>
                <span className="booktoc-partsum">
                  How the book was written, the plan, decisions, and Kindle margin notes — included at the back of the EPUB.
                </span>
              </span>
              <span className="booktoc-partmeta">{appendixItems.length} items</span>
            </button>
            {openGroups.appendices && (
              <div className="booktoc-drawer" id="appendices-list">
                <ol className="booktoc-list">
                  {appendixItems.map((ch) => (
                    <ChapterRow key={ch.href} ch={ch} here={place === ch.href} />
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. Quiet editorial footer note */}
      <p className="bookcolophon">
        Used as the textbook for the <a href="/new-here/training">Nothing Up course</a> and the record for{' '}
        <a href="/research">Research access</a> · <a href="/join">Join Nothing Up</a>
      </p>

      <KindleDialog open={kindle} onOpenChange={setKindle} />
    </div>
  );
}

export default withErrorBoundary(BookPage, 'BookPage');
