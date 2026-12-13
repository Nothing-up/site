// One wing of the Library (21 November): on evil, on character, Australian, or the records the 7m attempts (thorp/wings.py). Every
// entry is a work (one book, or a work catalogued without its text) or a shelf (a list: its rows, how many are in the
// register, how it was made, what it teaches), each marked with its status. On the wing on evil a work carries the
// numbers of the questions it argues, linked to record 5's page; on the wing on character (22 November) it says why
// it is there and whether its author is Australian.
import { useMemo, useState } from 'react';
import '@/styles/wings.css';
import { useApi } from '@/lib/useApi';
import { safeHref } from '@/lib/format';
import { recordHref } from '@/lib/records';
import { Tip } from '@/components/ui/tooltip';

interface Work {
  kind: 'work'; title: string; author: string; year: number | null; status: string; note: string;
  chars: number | null; book_id: string | null; url: string; asks: number[]; source?: string;
  why?: string; au?: boolean;
}
interface Shelf {
  kind: 'shelf'; name: string; path: string; status: string; rows: number; shelved: number; chars: number;
  made?: string; teaches?: string; passes?: number; note?: string;
}
type Entry = Work | Shelf;
interface Room { key: string; name: string; holds: string; record?: string | null; works: Entry[] }
interface WingData {
  key: string; name: string; line: string;
  rooms: Room[]; statuses: Record<string, string>; counts: Record<string, number>; entries: number;
  shelved_chars: number; list?: string; kindle?: boolean;
}

const KIND_CLASS: Record<string, string> = {
  shelved: 'wk-shelved', 'to fetch': 'wk-fetch', 'refused by the gate': 'wk-refused',
  'public record, needs a source': 'wk-record', 'out of copyright, needs a source': 'wk-record',
  'openly licensed, needs a source': 'wk-record',
  'in copyright, catalogue only': 'wk-copyright',
  'partly shelved': 'wk-fetch', 'not built': 'wk-copyright', 'not gathered': 'wk-record', teacher: 'wk-teacher',
};

const words = (chars: number): string => {
  const w = chars / 5.7;
  return w >= 1e9 ? `${(w / 1e9).toFixed(1)} billion` : w >= 1e6 ? `${Math.round(w / 1e6)} million` : `${Math.round(w / 1e3)} thousand`;
};

function ShelfLine({ x }: { x: Shelf }) {
  return (
    <li className="evilwing-work wing-shelf">
      <div className="evilwing-worktop">
        <span className="evilwing-title">{x.name}</span>
        <span className={`records-status ${KIND_CLASS[x.status] || ''}`}>{x.status}</span>
      </div>
      <div className="evilwing-meta">
        {x.rows ? <>{x.shelved.toLocaleString('en-AU')} of {x.rows.toLocaleString('en-AU')} shelved · about {words(x.chars)} words</> : null}
        {x.passes ? <> · read {x.passes}× in the 7m's mix</> : null}
        {x.made ? <>{x.rows || x.passes ? ' · ' : ''}{x.made}</> : null}
      </div>
      {x.teaches ? <p className="evilwing-note">{x.teaches}</p> : null}
      {x.note ? <p className="evilwing-note">{x.note}</p> : null}
      {x.path && !x.path.includes(':') ? <p className="wing-path">{x.path}</p> : null}
    </li>
  );
}

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Wing({ wingKey }: { wingKey: string }) {
  const api = useApi<WingData>(`/api/wing?key=${encodeURIComponent(wingKey)}`, 300000);
  const [kind, setKind] = useState<string | null>(null);
  const rooms = useMemo(() => (api.data?.rooms || []).map((r) => ({
    ...r, works: kind ? r.works.filter((w) => w.status === kind) : r.works,
  })), [api.data, kind]);

  if (api.error) return (
    <section className="evilwing">
      <div className="lull wreck" role="alert"><i className="rose" aria-hidden="true" /><b>The wing could not be read</b><span>{api.error}</span></div>
    </section>
  );
  if (!api.data) return (
    <section className="evilwing">
      <div className="lull"><i className="rose" aria-hidden="true" /><b>Opening the wing</b><span className="seam" role="status" aria-label="Loading the wing" /></div>
    </section>
  );
  const w = api.data;

  return (
    <section className="evilwing">
      <a className="record-back" href="/library/wings">← the wings</a>
      <header className="evilwing-head">
        <div className="records-kicker smallcaps">Nothing Up · the Library · a wing</div>
        <h1>{w.name}</h1>
        <p className="evilwing-line">{w.line}</p>
        {w.key === 'evil' ? (
          <p className="evilwing-line">
            It is the reading behind <a href={recordHref('transparent-on-evil')}>record 5</a>, and each work is marked with
            the questions it argues. Most authors are not Australian, so a voyage reads the wing only by explicit opt-in,
            said on its passport.
          </p>
        ) : null}
        {w.key === 'character' ? (
          <p className="evilwing-line">
            The five traits are a draft Justin has not yet signed. Banks's own books are in copyright, so the wing reads
            what came before them. Most authors are not Australian, so a voyage reads the wing only by explicit opt-in,
            said on its passport; the Australian works are marked.
          </p>
        ) : null}
        <p className="evilwing-line">
          {w.entries} entries in {w.rooms.length} rooms; {w.counts.shelved || 0} shelved, about {words(w.shelved_chars)} words.
        </p>
        {w.kindle ? (
          <p className="evilwing-line wing-kindle">
            <a className="wing-kindle-link" href={`/api/wing/epub?key=${encodeURIComponent(w.key)}`} download>
              Download the wing for a Kindle (EPUB)
            </a>{' '}
            One book: a part for each room and a chapter for each shelved work, with the works it cannot give you named at
            the back. Email it to your Kindle's address, or open it in Amazon's Send to Kindle app.
          </p>
        ) : null}
      </header>

      <div className="evilwing-kinds" role="group" aria-label="Show works of one kind">
        <button type="button" className={kind == null ? 'on' : ''} aria-pressed={kind == null} onClick={() => setKind(null)}>
          <b>{w.entries}</b> everything
        </button>
        {Object.entries(w.statuses).filter(([k]) => w.counts[k]).map(([k, about]) => (
          <Tip key={k} label={about}><button type="button" className={`${KIND_CLASS[k] || ''} ${kind === k ? 'on' : ''}`} aria-pressed={kind === k}
            onClick={() => setKind(kind === k ? null : k)}>
            <b>{w.counts[k] || 0}</b> {k}
          </button></Tip>
        ))}
      </div>

      {rooms.map((r) => (
        <section key={r.key} className="evilwing-room bay" aria-labelledby={`room-${r.key}`}>
          <div className="evilwing-roomhead">
            <h2 className="inscribed" id={`room-${r.key}`}>{r.name}</h2>
            <span className="evilwing-roomcount">{r.works.length} {r.works.length === 1 ? 'entry' : 'entries'}</span>
          </div>
          <p className="record-why">{r.holds}{r.record ? <> <a href={recordHref(r.record)}>The record →</a></> : null}</p>
          {r.works.length ? (
            <ul className="evilwing-works">
              {r.works.map((x) => x.kind === 'shelf' ? <ShelfLine key={x.path} x={x} /> : (
                <li key={`${x.title}-${x.book_id || ''}`} className="evilwing-work">
                  <div className="evilwing-worktop">
                    <span className="evilwing-title">
                      {x.url ? <a href={safeHref(x.url)} target="_blank" rel="noreferrer">{x.title}</a> : x.title}
                    </span>
                    <span className={`records-status ${KIND_CLASS[x.status] || ''}`}>{x.status}</span>
                  </div>
                  <div className="evilwing-meta">
                    {x.author}{x.year ? <> · {x.year < 0 ? `${-x.year} BC` : x.year}</> : null}{x.au ? <> · Australian</> : null}
                    {x.asks.length ? (
                      <> · asks {x.asks.map((n, i) => (
                        <span key={n}>{i ? ', ' : ''}<a href={`${recordHref('transparent-on-evil')}#question-${n}`}>{n}</a></span>
                      ))}</>
                    ) : null}
                  </div>
                  {x.why ? <p className="evilwing-note">{x.why}</p> : null}
                  {x.note && x.status !== 'shelved' ? <p className="evilwing-note">{x.note}</p> : null}
                </li>
              ))}
            </ul>
          ) : <p className="record-why">None of this kind in this room.</p>}
        </section>
      ))}

      <footer className="records-book">
        <h3 className="smallcaps">How an entry comes in</h3>
        <p>
          A book comes in through the intake gate, which refuses what policy `period` refuses: an author, translator or
          editor with no death year by 1955 is refused even where the text is a government's own record, and that stands
          until the rule changes. A public record needs a source in the catalogue, with its licence, before a line of it
          is shelved. A work in copyright is catalogued so the wing is whole, and is not read. A shelf is a list the
          register already holds; a voyage reads it only when its charter names it.
        </p>
      </footer>
    </section>
  );
}

export default withErrorBoundary(Wing, 'Wing');
