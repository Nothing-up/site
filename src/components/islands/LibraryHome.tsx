// The Library's front page (12 December 2026, Justin: "see all the wings, then be able to expand what the rooms are
// within those wings"): the five wings, each with its rooms and what it holds. Nothing here is about what a ship reads.
// The wing page (LibraryWingRooms) is the same cards one level down: a wing's five rooms and their bookcases.
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { TabNav } from '@/components/TabNav';
import { libraryTabs } from '@/lib/libraryTabs';
import {
  holdings, LICENCE_ORDER, num, roomHref, words, type LicenceGroup, type Tree,
} from '@/lib/libraryRooms';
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

function LibraryHome() {
  const api = useApi<Tree>('/api/library/tree', 600_000);
  const t = api.data;
  const unsorted = t?.unsorted ?? [];
  return (
    <section className="lr" aria-labelledby="lr-h">
      <header className="lr-head">
        <h1 id="lr-h" className="inscribed">The Library</h1>
        <p className="lr-line">
          {t ? `${t.wings.length} wings` : 'Six wings'}, five rooms in each. Open a wing for its rooms, a room for its books.
        </p>
      </header>
      <TabNav id="librarynav" ariaLabel="Library sections" items={libraryTabs('wings')} />
      {api.error ? <div className="lull wreck" role="alert"><b>The Library could not be read</b><span>{api.error}</span></div> : null}
      {!t && !api.error ? <div className="lull"><b>Opening the Library</b><span className="seam" role="status" aria-label="Loading the Library" /></div> : null}
      {t ? (
        <>
          <ol className="lr-wings">
            {t.wings.map((w) => (
              <li key={w.key} className="lr-wing bay pad">
                <h2 className="lr-wing-name"><a href={`/library/${w.key}`}>{w.name}</a></h2>
                <p className="lr-about">{w.about}</p>
                <p className="lr-hold">{w.rooms.length} rooms · {holdings(w.documents, w.chars)}</p>
                <LicenceBar mix={w.licence} labels={t.licence_labels} />
                <ul className="lr-rooms" aria-label={`${w.name}'s rooms`}>
                  {w.rooms.map((r) => (
                    <li key={r.key}><a href={roomHref(w.key, r.key)} title={r.about}>{r.name}</a></li>
                  ))}
                </ul>
                <a className="lr-open" href={`/library/${w.key}`}>Open {w.name} →</a>
              </li>
            ))}
          </ol>
          <LicenceLegend labels={t.licence_labels} />
          <p className="lp-sub lr-foot">
            {num(t.library.documents)} documents are held; {num(t.library.placed_documents)} are in a bookcase.{' '}
            {num(t.library.awaiting_documents)} are {unsorted.length ? <a href="#unsorted">not in a room</a> : 'waiting to be sorted into one'}. A book can sit in more than one room.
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
