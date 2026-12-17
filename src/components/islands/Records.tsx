// The Thorp world records (16 November; since 18 December 2026 the Ned Kelly is the 100M flagship): the records it
// attempts — the world's smallest tool-calling model, the first model that talks to an Australian as an
// Australian, and the world's smallest reasoning model. The book's front page is a title page and three cards;
// each card opens the record's own page (20 November, /leaderboard/records/<id>), where its bar, methodology,
// field and reading are read in full. The cards and the pages share thorp/viable/s4_intelligence/record_book.py
// through /api/records, so the book cannot disagree with itself.
import { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import '@/styles/home.css';
import '@/styles/cardledger.css';
import '@/styles/records-hand.css';
import ForumHand from './ForumHand';
import { artSrc } from '@/scripts/views/helpers';
import { inline } from '@/lib/inline';
import { useApi } from '@/lib/useApi';
import {
  bestReading,
  cap,
  cardContender,
  cardSentence,
  heldLine,
  n,
  normalizeBookForFleet,
  recordHref,
  short,
  RECORD_PAGES,
  type EdithCowanState,
  type RecordBook,
  type RecordBookRecord,
} from '@/lib/records';
import { asOfWords } from '@/components/ApiNote';

/** One card for each world record (20 November, Justin: "cards for each world record in the style of the
 *  homepage"): the home page's card, with the record's number, its plate, the three standing ledger rows and one
 *  sentence on what Ned Kelly does for it (25 November). The record's own line sits in the card's title
 *  attribute; the card is a link to its record page, which reads the whole claim. */
function RecordCards({ records, edith }: { records: RecordBookRecord[]; edith?: EdithCowanState }) {
  // the hand opens on the record we hold (2 December, the UI audit's fix 5: it opened on the newest attempt, "not yet
  // taken"); with none held, on the first
  const lead = records.find((r) => r.status === 'held');
  return (
    <div className="recordcards recordhand">
      <ForumHand
        inOrder
        featured={lead?.id || records[0]?.id}
        label="the records, as a hand of cards"
        cards={records.map((r) => {
        const sized = r.competitors.map((c) => c.params).filter((v): v is number => v != null);
        const best = bestReading(r);
        const note = cardSentence(r.id);
        const contender = cardContender(r.id, edith);
        return { key: r.id, name: cap(r.tab || r.title), node: (
          <article key={r.id} className="homecard bay field recordcard" role="listitem">
            <a className="cardface front" href={recordHref(r.id)} aria-label={`Open the record: ${r.title}`} title={r.one_line}>
              <div className="homehead">
                <h2><span className="platenum" aria-hidden="true">{String(r.n).padStart(2, '0')}</span>{cap(r.tab || r.title)}</h2>
                <span className={`records-status records-${r.status}`}>{r.status === 'held' ? 'held' : 'attempt'}</span>
              </div>
              <div className="homeplate langplate">
                <img className="homeart" src={artSrc(`record-${r.id}`)} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
              </div>
              <div className="homebody">
                <div className="cardledger">
                  <div className="cardrow"><b>The bar</b><span className="lead" aria-hidden="true" /><span className="val">{r.bar.model}{r.bar.params ? <> · {short(r.bar.params)}</> : null}</span></div>
                  <div className="cardrow cardrow-field"><b>The field</b><span className="lead" aria-hidden="true" /><span className="val">{r.competitors.length} <i>models</i>{sized.length ? <> · {short(Math.min(...sized))}–{short(Math.max(...sized))}</> : null}</span></div>
                  {best ? (
                    <div className="cardrow"><b>Our best reading</b><span className="lead" aria-hidden="true" /><span className="val">{best.reading.toFixed(3)} <i>{best.model} ·</i> {short(best.params)}</span></div>
                  ) : (
                    <div className="cardrow"><b>Our contender</b><span className="lead" aria-hidden="true" /><span className="val">{contender}</span></div>
                  )}
                </div>
                {note ? <p className="cardsum">{note}</p> : null}
              </div>
              <span className="flipmark recordgo" aria-hidden="true"><ArrowRight /></span>
            </a>
          </article>
        ) };
      })}
      />
    </div>
  );
}

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Records() {
  // an old tab address (`/leaderboard#smallest-reasoner`) still lands on that record's own page
  useEffect(() => {
    const id = location.hash.replace(/^#\/?/, '');
    if (RECORD_PAGES.some((r) => r.id === id)) location.replace(recordHref(id));
  }, []);
  // the book reads the API the pages read: one source for every card and every record's own page
  const book = useApi<RecordBook>('/api/records', 120000);
  // the wait and the failure are the kit's lunettes (UI.md, "The carving"): a rose, a line, a seam of light or the reason
  if (book.error && !book.data) return (
    <section className="records">
      <div className="lull wreck" role="alert"><i className="rose" aria-hidden="true" /><b>The book could not be read</b><span>{book.error}</span></div>
    </section>
  );
  if (!book.data) return (
    <section className="records">
      <div className="lull"><i className="rose" aria-hidden="true" /><b>Opening the book</b><span className="seam" role="status" aria-label="Loading the records" /></div>
    </section>
  );

  const b = normalizeBookForFleet(book.data);
  const holder = b.holder;
  const edith = b.edith_cowan;
  const held = heldLine(b);
  const attempts = b.records.filter((r) => r.status !== 'held').length;

  return (
    <section className="records">
      <header className="records-head">
        {/* the book's title page: the rose and its sailing lines behind the title, a scale beneath it */}
        <div className="records-titlepage rhumbs">
          <i className="rose records-device" aria-hidden="true" />
          <div className="records-kicker smallcaps">Nothing Up · Ned Kelly 100M{edith?.docked ? ' & Edith Cowan 70M' : ''}</div>
          <h1 className="records-title">{b.class.title || `The ${b.class.name} World Records`}</h1>
          <p className="records-tag">{b.class.tagline}</p>
          {/* the score before the cards: what is held, by whom and against what, and how many are still attempts */}
          <p className="records-tally">
            {held ? <><b>{held.text}</b> <a href={recordHref(held.record.id)}>See the field →</a> </> : null}
            <span>{b.records.length - attempts} held · {attempts} {attempts === 1 ? 'attempt' : 'attempts'}, each marked until a signed reading beats its bar.</span>{' '}
            <a href="#benchmarks">All industry standards &amp; tracked models ↓</a>
          </p>
          {book.stale && book.cache?.asOf && Date.now() - book.cache.asOf.getTime() > 15 * 60 * 1000 ? (
            <p className="records-stale" role="status">The live readings are waking up: this is the book as of {asOfWords(book.cache.asOf)}.</p>
          ) : null}
        </div>
        <RecordCards records={b.records} edith={edith} />
        <div className="records-holder">
          {holder ? (
            <span>
              flagship: <b>{holder.ship || 'Ned Kelly'} {holder.size || '100M'}</b> · {holder.run} · {n(holder.params)} parameters ({short(holder.params)})
              {holder.embedding != null ? `, ${n(holder.embedding)} embeddings` : ''}
            </span>
          ) : (
            <span>flagship: <b>Ned Kelly 100M</b> · in pre-training · 103.1M parameters</span>
          )}
          {edith ? (
            <span>
              {edith.docked ? (
                <>docked: <b>Edith Cowan 70m</b> · {edith.run} · {n(edith.params)} parameters ({short(edith.params)})</>
              ) : (
                <>next: <b>Edith Cowan 70m</b> ({short(edith.params)}) · sailing — injected once docked</>
              )}
            </span>
          ) : null}
        </div>
      </header>

      {/* The page's reading matter, folded (25 November, Justin: on /leaderboard "we can fix the cards and reduce
          the text so that scrolling doesn't happen and the navigation is more the cards scrolling"). The cards
          above are the page and are measured to fit the fixed pane; the class's prose, the ladder of sizes and
          the book's rule are here, one line away, so the front page does not scroll to read them. The record's
          own page still carries its full claim, bar and field. */}
      <details className="records-fold">
        <summary>The fleet, the ladder and the book's rule</summary>
        <div className="records-foldbody">
          <p className="records-about">{b.class.about}</p>
          <article className="record-card record-ladder bay">
            <div className="record-label smallcaps">the fleet on this board</div>
            <div className="class-sizes">
              {b.class.sizes.map((s) => (
                <div key={s.size} className="class-size">
                  <div className="class-sizename">
                    {s.ship ? `${s.ship} · ` : ''}{s.size}
                    {s.params ? <span> · {short(s.params)}</span> : null}
                    {s.status ? <span> · {s.status === 'docked' ? 'docked' : 'sailing (injected once docked)'}</span> : null}
                  </div>
                  <div className="class-sizerole">{s.role}</div>
                </div>
              ))}
            </div>
          </article>
          <div className="records-book">
            <h3 className="smallcaps">The book's rule</h3>
            <p>{inline(b.book.rule)}</p>
            <h3 className="smallcaps">The field</h3>
            <p>{inline(b.book.field)}</p>
          </div>
        </div>
      </details>
    </section>
  );
}

export default withErrorBoundary(Records, 'Records');
