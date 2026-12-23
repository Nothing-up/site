// The Library's front page (12 December 2026, Justin: "see all the wings, then be able to expand what the rooms are
// within those wings"): the wings, each with its plate, its rooms, what it holds and the licences it holds it under, in
// words and numbers (23 December). Nothing here is about what a ship reads.
// The wing page (LibraryWingRooms) is the same cards one level down: a wing's five rooms and their bookcases.
import { useState } from 'react';
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { TabNav } from '@/components/TabNav';
import { libraryTabs } from '@/lib/libraryTabs';
import {
  BOOK_NOTE, emptyPlaces, holdings, LICENCE_ORDER, licenceShares, num, roomHref, saysShe, SHE_NOTE, WING_ART, wordCount, words,
  type LicenceGroup, type Tree, type TreeCopy, type TreeWing,
} from '@/lib/libraryRooms';
import { LibraryTrouble, withRetry } from './LibraryTrouble';
import { artSrc } from '@/scripts/views/helpers';
import '@/styles/library-rooms.css';

export function LicenceBar({ mix, labels }: { mix: Record<LicenceGroup, number>; labels: Record<LicenceGroup, string> }) {
  const total = LICENCE_ORDER.reduce((n, k) => n + (mix[k] || 0), 0);
  if (!total) return null;
  return (
    <div className="lr-licbar" role="img" aria-label={LICENCE_ORDER.map((k) => `${labels[k]} ${Math.round((100 * (mix[k] || 0)) / total)}%`).join(', ')}>
      {LICENCE_ORDER.map((k) => (mix[k] ? <span key={k} className={`lr-lic lr-lic-${k}`} style={{ flexGrow: mix[k] }} title={`${labels[k]}: ${num(mix[k])}`} /> : null))}
    </div>
  );
}

/** The licence mix in full, by books and by words. Both are shown because they can disagree badly: a one-paragraph
    decision and a novel each count as one book. The bars are decoration, since the table under them says it in words. */
export function LicenceBreakdown({ mix, chars, labels, of }: {
  mix: Record<LicenceGroup, number>; chars?: Record<LicenceGroup, number>; labels: Record<LicenceGroup, string>; of: string;
}) {
  const books = licenceShares(mix, labels);
  const text = chars ? licenceShares(chars, labels) : null;
  return (
    <div className="lr-licences">
      <h3 className="lr-licences-h">Licences</h3>
      <div className="lr-licbars" aria-hidden="true">
        <span>Books</span><LicenceBar mix={mix} labels={labels} />
        {chars ? <><span>Words</span><LicenceBar mix={chars} labels={labels} /></> : null}
      </div>
      <table className="lr-lictable">
        <caption className="visually-hidden">{of}: share of books{text ? ' and of words' : ''} under each licence</caption>
        <thead>
          <tr><th scope="col">Licence</th><th scope="col">Books</th>{text ? <th scope="col">Words</th> : null}</tr>
        </thead>
        <tbody>
          {books.map((l, i) => (
            <tr key={l.key} className={l.count ? undefined : 'lr-licnone'}>
              <th scope="row"><i className={`lr-lic lr-lic-${l.key}`} aria-hidden="true" />{l.label}</th>
              <td><b>{l.share}</b> <span>{num(l.count)}</span></td>
              {text ? <td><b>{text[i].share}</b> <span>{wordCount(text[i].count)}</span></td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One wing as a card. The name's link also covers the plate (library-rooms.css), so the picture opens the wing without a
    second tab stop. */
function WingCard({ wing: w, labels, eager }: { wing: TreeWing; labels: Record<LicenceGroup, string>; eager: boolean }) {
  const plate = WING_ART[w.key];
  const empty = emptyPlaces(w);
  return (
    <li className="lr-wing bay">
      {plate ? (
        <div className="lr-plate">
          <img
            src={artSrc(plate.art)} alt={plate.alt} width={plate.width} height={plate.height}
            loading={eager ? 'eager' : 'lazy'} decoding="async"
            onError={(e) => e.currentTarget.parentElement?.setAttribute('hidden', '')}
          />
        </div>
      ) : null}
      <div className="lr-wing-body">
        <h2 className="lr-wing-name"><a href={`/library/${w.key}`}>{w.name}</a></h2>
        <p className="lr-about">{w.about}</p>
        <p className="lr-hold">{w.rooms.length} rooms · {holdings(w.documents, w.chars)}</p>
        <LicenceBreakdown mix={w.licence} chars={w.licence_chars} labels={labels} of={w.name} />
        <ul className="lr-rooms" aria-label={`Rooms in ${w.name}`}>
          {w.rooms.map((r) => (
            <li key={r.key} className={r.documents ? undefined : 'lr-roomempty'}>
              <a href={roomHref(w.key, r.key)} title={r.about}>{r.name}{r.documents ? null : <span> · empty</span>}</a>
            </li>
          ))}
        </ul>
        {empty.length ? <p className="lr-notyet">Nothing held yet: {empty.join('; ')}.</p> : null}
        <a className="lr-open" href={`/library/${w.key}`}>Open {w.name} →</a>
      </div>
    </li>
  );
}

/** Search from the front page (finding 7). It asks one room, chosen here, and opens that room with the answer: the API
    answers for a room in a second or two, but took 9 to 28 seconds for a whole wing on 23 December, so there is no
    "every room" choice. A plain form, so it works before the page's script has loaded. */
function LibrarySearch({ wings }: { wings: TreeWing[] }) {
  const stocked = wings.map((w) => ({ ...w, rooms: w.rooms.filter((r) => r.documents) })).filter((w) => w.rooms.length);
  const first = stocked.find((w) => w.key === 'english')?.rooms.find((r) => r.key === 'literature') ? 'english/literature' : `${stocked[0]?.key}/${stocked[0]?.rooms[0]?.key}`;
  const [room, setRoom] = useState(first);
  if (!stocked.length) return null;
  return (
    <form className="lr-find" role="search" aria-label="Search the Library" method="get" action={`/library/${room}`}>
      <label className="lr-find-q">
        <span>Title or author</span>
        <input type="search" name="q" required placeholder="Dickens" autoComplete="off" />
      </label>
      <label className="lr-find-room">
        <span>In this room</span>
        <select value={room} onChange={(e) => setRoom(e.target.value)}>
          {stocked.map((w) => (
            <optgroup key={w.key} label={w.name}>
              {w.rooms.map((r) => <option key={r.key} value={`${w.key}/${r.key}`}>{r.name}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <button type="submit" className="lr-find-go">Search</button>
    </form>
  );
}

/** how much is held and how much of it has a place; only what is true today is said, so a nought is left out */
function HoldingsLine({ tree: t }: { tree: Tree }) {
  const { documents, placed_documents: placed, awaiting_documents: waiting } = t.library;
  const unplaced = t.unsorted?.length ? <a href="#unsorted">not in a room</a> : 'waiting to be sorted into one';
  return (
    <>
      {placed >= documents ? `${num(documents)} books are held, every one of them in a bookcase.` : `${num(documents)} books are held; ${num(placed)} are in a bookcase.`}
      {waiting > 0 ? <> {num(waiting)} {waiting === 1 ? 'is' : 'are'} {unplaced}.</> : null}
    </>
  );
}

function LibraryHome({ initial, onRetry }: { initial?: TreeCopy; onRetry: () => void }) {
  const api = useApi<Tree>('/api/library/tree', 600_000);
  // the build's copy is what the server drew, so it is also the first thing the browser draws; the live answer replaces it
  const t = api.data ?? initial?.tree ?? null;
  const unsorted = t?.unsorted ?? [];
  return (
    <section className="lr" aria-labelledby="lr-h">
      <header className="lr-head">
        <h1 id="lr-h" className="inscribed">The Library</h1>
        <p className="lr-line">
          {t ? `${t.wings.length} wings, ${t.wings.reduce((n, w) => n + w.rooms.length, 0)} rooms. ` : ''}Open a wing for its rooms, a room for its books.
        </p>
        <p className="lr-line lr-explain">{BOOK_NOTE}{t && saysShe(...t.wings.flatMap((w) => [w.about, ...w.rooms.map((r) => r.name)])) ? ` ${SHE_NOTE}` : ''}</p>
      </header>
      <TabNav id="librarynav" ariaLabel="Library sections" items={libraryTabs('wings')} />
      {api.error ? <LibraryTrouble what="The Library" error={api.error} asOf={api.data ? undefined : initial?.as_of} onRetry={onRetry} /> : null}
      {!t && !api.error ? <div className="lull"><b>Opening the Library</b><span className="seam" role="status" aria-label="Loading the Library" /></div> : null}
      {t ? (
        <>
          <LibrarySearch wings={t.wings} />
          <ol className="lr-wings">
            {t.wings.map((w, i) => <WingCard key={w.key} wing={w} labels={t.licence_labels} eager={i < 2} />)}
          </ol>
          <p className="lp-sub lr-foot">
            <HoldingsLine tree={t} /> A book can sit in more than one room, and a short
            decision counts as one book just as a novel does, so shares by books and by words can differ a lot.
            {' '}<a href="/library/sources">Browse by publisher</a>
          </p>
          {unsorted.length ? (
            <details id="unsorted" className="lr-unsorted">
              <summary><b>Not in a room</b> <span className="lp-sub">{unsorted.length} sources · {num(unsorted.reduce((n, u) => n + u.documents, 0))} volumes</span></summary>
              <p className="lp-sub">
                These are packed volumes of web pages, textbooks or lessons on every subject. A volume holds hundreds of pages
                from many subjects, so it cannot sit in one room, and they are left out of the rooms until each page can be
                sorted. Each source's own page lists its volumes and opens them in the reader.
              </p>
              <ul>
                {unsorted.map((u) => (
                  <li key={u.key}>
                    <a href={`/library/sources/${u.key}`}>{u.name}</a>
                    <span className="lp-sub"> · {u.reason}</span>
                    <span className="lr-n">{num(u.documents)} · {words(u.chars)}</span>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

export default withErrorBoundary(withRetry(LibraryHome), 'LibraryHome');
