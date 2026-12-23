// One wing of the Library: its five rooms, each with its bookcases and what it holds (12 December 2026). Reads the
// same /api/library/tree as the front page, so the two cannot disagree.
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { TabNav } from '@/components/TabNav';
import { libraryTabs } from '@/lib/libraryTabs';
import { holdings, roomHref, saysShe, SHE_NOTE, type Tree, type TreeCopy } from '@/lib/libraryRooms';
import { LicenceBreakdown } from './LibraryHome';
import { LibraryTrouble, withRetry } from './LibraryTrouble';
import '@/styles/library-rooms.css';

function LibraryWingRooms({ wingKey, initial, onRetry }: { wingKey: string; initial?: TreeCopy; onRetry: () => void }) {
  const api = useApi<Tree>('/api/library/tree', 600_000);
  const t = api.data ?? initial?.tree ?? null;
  const w = t?.wings.find((x) => x.key === wingKey);
  return (
    <section className="lr" aria-labelledby="lr-h">
      <a className="record-back" href="/library">← the wings</a>
      <TabNav id="librarynav" ariaLabel="Library sections" items={libraryTabs('wings')} />
      {api.error ? <LibraryTrouble what="The wing" error={api.error} asOf={api.data ? undefined : initial?.as_of} onRetry={onRetry} /> : null}
      {!t && !api.error ? <div className="lull"><b>Opening the wing</b><span className="seam" role="status" aria-label="Loading the wing" /></div> : null}
      {t && !w ? <p>No wing named {wingKey}.</p> : null}
      {t && w ? (
        <>
          <header className="lr-head">
            <div className="lr-kicker smallcaps">Nothing Up · the Library · a wing</div>
            <h1 id="lr-h" className="inscribed">{w.name}</h1>
            <p className="lr-line">{w.about}</p>
            {saysShe(w.about, ...w.rooms.flatMap((r) => [r.name, r.about])) ? <p className="lr-line lr-explain">{SHE_NOTE}</p> : null}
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
                {r.documents ? <LicenceBreakdown mix={r.licence} chars={r.licence_chars} labels={t.licence_labels} of={r.name} /> : null}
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
        </>
      ) : null}
    </section>
  );
}

export default withErrorBoundary(withRetry(LibraryWingRooms), 'LibraryWingRooms');
