// The Library's front page (12 December 2026, Justin: "see all the wings, then be able to expand what the rooms are
// within those wings"): the wings, each with its plate, its rooms, what it holds and the licences it holds it under, in
// words and numbers (23 December). Nothing here is about what a ship reads.
// The wing page (LibraryWingRooms) is the same cards one level down: a wing's five rooms and their bookcases.
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { TabNav } from '@/components/TabNav';
import { libraryTabs } from '@/lib/libraryTabs';
import {
  emptyPlaces, holdings, LICENCE_ORDER, licenceShares, num, roomHref, WING_ART, wordCount, words, type LicenceGroup, type Tree, type TreeWing,
} from '@/lib/libraryRooms';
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

export function LicenceLegend({ labels }: { labels: Record<LicenceGroup, string> }) {
  return (
    <p className="lr-legend lp-sub">
      {LICENCE_ORDER.map((k) => <span key={k}><i className={`lr-lic lr-lic-${k}`} /> {labels[k]}</span>)}
    </p>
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

function LibraryHome() {
  const api = useApi<Tree>('/api/library/tree', 600_000);
  const t = api.data;
  const unsorted = t?.unsorted ?? [];
  return (
    <section className="lr" aria-labelledby="lr-h">
      <header className="lr-head">
        <h1 id="lr-h" className="inscribed">The Library</h1>
        <p className="lr-line">
          {t ? `${t.wings.length} wings, ${t.wings.reduce((n, w) => n + w.rooms.length, 0)} rooms. ` : ''}Open a wing for its rooms, a room for its books.
        </p>
      </header>
      <TabNav id="librarynav" ariaLabel="Library sections" items={libraryTabs('wings')} />
      {api.error ? <div className="lull wreck" role="alert"><b>The Library could not be read</b><span>{api.error}</span></div> : null}
      {!t && !api.error ? <div className="lull"><b>Opening the Library</b><span className="seam" role="status" aria-label="Loading the Library" /></div> : null}
      {t ? (
        <>
          <ol className="lr-wings">
            {t.wings.map((w, i) => <WingCard key={w.key} wing={w} labels={t.licence_labels} eager={i < 2} />)}
          </ol>
          <p className="lp-sub lr-foot">
            {num(t.library.documents)} documents are held; {num(t.library.placed_documents)} are in a bookcase.{' '}
            {num(t.library.awaiting_documents)} are {unsorted.length ? <a href="#unsorted">not in a room</a> : 'waiting to be sorted into one'}. A book can sit in more than one room, and a short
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

export default withErrorBoundary(LibraryHome, 'LibraryHome');
