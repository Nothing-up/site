// One wing of the Library: its five rooms, each with its bookcases and what it holds (12 December 2026). Reads the
// same /api/library/tree as the front page, so the two cannot disagree.
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { TabNav } from '@/components/TabNav';
import { libraryTabs } from '@/lib/libraryTabs';
import { holdings, roomHref, type Tree } from '@/lib/libraryRooms';
import { LicenceBar, LicenceLegend } from './LibraryHome';
import '@/styles/library-rooms.css';

function LibraryWingRooms({ wingKey }: { wingKey: string }) {
  const api = useApi<Tree>('/api/library/tree', 600_000);
  const t = api.data;
  const w = t?.wings.find((x) => x.key === wingKey);
  return (
    <section className="lr" aria-labelledby="lr-h">
      <a className="record-back" href="/library">← the wings</a>
      <TabNav id="librarynav" ariaLabel="Library sections" items={libraryTabs('wings')} />
      {api.error ? <div className="lull wreck" role="alert"><b>The wing could not be read</b><span>{api.error}</span></div> : null}
      {!t && !api.error ? <div className="lull"><b>Opening the wing</b><span className="seam" role="status" aria-label="Loading the wing" /></div> : null}
      {t && !w ? <p>No wing named {wingKey}.</p> : null}
      {t && w ? (
        <>
          <header className="lr-head">
            <div className="lr-kicker smallcaps">Nothing Up · the Library · a wing</div>
            <h1 id="lr-h" className="inscribed">{w.name}</h1>
            <p className="lr-line">{w.about}</p>
            <p className="lr-hold">{w.rooms.length} rooms · {holdings(w.documents, w.chars)}</p>
          </header>
          <nav className="lr-nav" aria-label="The Library's wings">
            {t.wings.map((x) => <a key={x.key} href={`/library/${x.key}`} aria-current={x.key === w.key ? 'page' : undefined}>{x.name}</a>)}
          </nav>
          <ol className="lr-roomcards">
            {w.rooms.map((r) => (
              <li key={r.key} className="lr-room bay pad">
                <h2 className="lr-room-name"><a href={roomHref(w.key, r.key)}>{r.name}</a></h2>
                <p className="lr-about">{r.about}</p>
                <p className="lr-hold">{holdings(r.documents, r.chars)}</p>
                <LicenceBar mix={r.licence} labels={t.licence_labels} />
                <ul className="lr-cases" aria-label={`${r.name}'s bookcases`}>
                  {r.bookcases.map((b) => (
                    <li key={b.key} className={b.documents ? undefined : 'lr-empty'}>
                      <a href={roomHref(w.key, r.key, `?bookcase=${b.key}`)}>{b.name}</a>
                      <span className="lp-sub">{b.documents ? b.documents.toLocaleString('en-AU') : 'none yet'}</span>
                    </li>
                  ))}
                </ul>
                <a className="lr-open" href={roomHref(w.key, r.key)}>Open the room →</a>
              </li>
            ))}
          </ol>
          <LicenceLegend labels={t.licence_labels} />
          <p className="lp-sub lr-foot"><a href={`/library/wings/${w.key}`}>What the ships read of {w.name}</a></p>
        </>
      ) : null}
    </section>
  );
}

export default withErrorBoundary(LibraryWingRooms, 'LibraryWingRooms');
