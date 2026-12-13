// the wings' own styles (28 November: the page lost them when Wings by question, which imported them, left it)
import '@/styles/wings.css';
import type { BooksTarget } from './BooksModal';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible';
// A size's proposed corpus, for review before anything is drawn (28 November, Justin: "give me the proposed 300m's
// library corpus so I can start reviewing", then "i also want the 300m proposed to look like ... the 70m ... so show
// what we have and are gathering and where we are short"). From ships/library/proposals/<size>-v1.json
// (backend/scripts/make_300m_proposal.py) via /api/wings/library: the wings page draws it as the 70m's reading is
// drawn (ProposalReading), and each wing's own page lists its collections (ProposalCollections).

type State = 'held' | 'gathering' | 'to-gather' | 'decision' | 'owed';
export interface ProposalRow {
  key: string; name: string; state: State; unique: number; passes: number; read: number; what: string; note: string;
  fills: boolean; in_library: boolean; room?: string; lists?: string[]; books?: number;
}
export interface ProposalWing {
  key: string; name: string; share: number; aim_read: number; read: number; unique: number;
  held_read: number; gathering_read: number; short_read: number; short_unique: number; rows: ProposalRow[];
  rooms?: { key: string; name: string; aim_read: number; read: number; held_read: number; gathering_read: number; short_unique: number }[];
}
export interface Proposal {
  size: string; name: string; as_of: string; status: string; voyage_tokens: number; params: number; tokeniser: string;
  held_read: number; gathering_read: number; short_read: number; short_unique: number; wings: ProposalWing[];
}

const STATE_NAME: Record<State, string> = {
  held: 'held', gathering: 'gathering', 'to-gather': 'to gather', decision: 'your call', owed: 'to write',
};
const tok = (n?: number | null): string =>
  n == null ? '—' : n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : `${n}`;
const pct = (v: number): string => `${v < 0.01 ? (100 * v).toFixed(2) : (100 * v).toFixed(1)}%`;

/** the wings page's reading, for a proposed ship: a bar a wing of what is held and gathering, its aim marked */
export function ProposalReading({ p, wings, open, onToggle }: {
  p: Proposal; wings?: { key: string; rooms?: { key: string; name: string }[] }[]; open?: Set<string>; onToggle?: (k: string) => void;
}) {
  const total = p.voyage_tokens;
  return (
    <>
      <p className="lp-sub lp-readline">
        Proposed for {p.name}, nothing drawn yet: she reads {tok(total)} tokens, {Math.round(total / p.params).toLocaleString()} a
        parameter. The Library holds {tok(p.held_read)} of that reading and is gathering {tok(p.gathering_read)}; the
        bars show it by wing, the mark on each its aim, and where a wing is short, the text it still needs.
      </p>
      <ul className="lp-key-inline" aria-label="Key">
        <li><i className="lp-barfill" aria-hidden="true" />held</li>
        <li><i className="lp-barfill lp-gathering" aria-hidden="true" />gathering</li>
      </ul>
      <ul className="lp-bars" aria-label={`What the ${p.size} has and is gathering, by wing`}>
        {p.wings.map((w) => {
          const have = w.held_read + w.gathering_read;
          const isOpen = !!open?.has(w.key);
          // every room the wing has, in its order, with what the proposal reads of it (28 November: the dropdown)
          const order = (wings?.find((x) => x.key === w.key)?.rooms || []).map((r) => r.key);
          const rooms = [...(w.rooms || [])].filter((r) => r.read || r.aim_read).sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
          return (
            <Collapsible key={w.key} render={<li className="lp-barwrap" />} open={isOpen} onOpenChange={() => onToggle?.(w.key)}>
              <div className="lp-barrow">
                <span className="lp-barhead">
                  {rooms.length && onToggle ? (
                    <CollapsibleTrigger className="lp-open" aria-label={`${isOpen ? 'Close' : 'Open'} ${w.name}'s rooms`}>
                      <span aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
                    </CollapsibleTrigger>
                  ) : null}
                  <a className="lp-barname" href={`/library/wings/${w.key}#proposed`}>{w.name}</a>
                </span>
                <span className="lp-bar" aria-hidden="true">
                  <span className="lp-barfill" style={{ width: `${Math.min(100, (100 * w.held_read) / total)}%` }} />
                  {w.gathering_read ? <span className="lp-barfill lp-gathering" style={{ width: `${Math.min(100, (100 * w.gathering_read) / total)}%` }} /> : null}
                  <i className="lp-baraim" style={{ left: `${Math.min(100, 100 * w.share)}%` }} />
                </span>
                <span className="lp-barpct">{pct(have / total)} <span className="lp-sub">{tok(have)}</span></span>
                <span className="lp-barstand">
                  <span className="lp-sub">aim {pct(w.share)}</span>
                  {w.short_unique
                    ? <span className="lp-chip lp-owes">short {tok(w.short_unique)} of text</span>
                    : <span className="lp-chip lp-met">on aim</span>}
                </span>
              </div>
                <CollapsiblePanel render={<ul className="lp-rooms" id={`pp-rooms-${w.key}`} aria-label={`${w.name}'s rooms, proposed`} />}>
                  {rooms.map((rm) => {
                    const rhave = rm.held_read + rm.gathering_read;
                    return (
                      <li key={rm.key} className="lp-barrow lp-roomrow">
                        <a className="lp-barname lp-roomname" href={`/library/wings/${w.key}#room-${rm.key}`}>{rm.name}</a>
                        <span className="lp-bar" aria-hidden="true">
                          <span className="lp-barfill" style={{ width: `${Math.min(100, (100 * rm.held_read) / total)}%` }} />
                          {rm.gathering_read ? <span className="lp-barfill lp-gathering" style={{ width: `${Math.min(100, (100 * rm.gathering_read) / total)}%` }} /> : null}
                          {rm.aim_read ? <i className="lp-baraim" style={{ left: `${Math.min(100, (100 * rm.aim_read) / total)}%` }} /> : null}
                        </span>
                        <span className="lp-barpct">{pct(rhave / total)} <span className="lp-sub">{tok(rhave)}</span></span>
                        <span className="lp-barstand">
                          <span className="lp-sub">aim {pct(rm.aim_read / total)} · {pct(rm.aim_read / w.aim_read)} of {w.name}</span>
                          {rm.short_unique ? <span className="lp-chip lp-owes">short {tok(rm.short_unique)}</span> : <span className="lp-chip lp-met">on aim</span>}
                        </span>
                      </li>
                    );
                  })}
                </CollapsiblePanel>
            </Collapsible>
          );
        })}
      </ul>
      <details className="lp-how">
        <summary>How the shortfall is measured</summary>
        <p>
          Each wing is aimed at its share of the {tok(total)} she reads. What the Library holds, and what is being
          gathered today, is read at most {4} times a collection; a wing <b>short of text</b> needs that much more unique
          text: sources still to gather, sources waiting on a decision, or text still to be written by code or an open
          teacher model. Open a wing for its collections, one by one.
        </p>
        <p className="lp-sub">The tokeniser is {p.tokeniser}. Made {p.as_of}.</p>
      </details>
    </>
  );
}

/** a wing's page: what the proposed ship would read of it, collection by collection */
export function ProposalCollections({ p, wingKey, onBooks }: { p: Proposal; wingKey: string; onBooks?: (t: BooksTarget) => void }) {
  const w = p.wings.find((x) => x.key === wingKey);
  if (!w) return null;
  return (
    <div className="bay pad lw-proposed" id="proposed">
      <h2 className="inscribed lw-h2">The {p.size}, proposed</h2>
      <p className="lp-sub">
        Aimed at {pct(w.share)} of her {tok(p.voyage_tokens)}: {tok(w.aim_read)} read. The Library holds{' '}
        {tok(w.held_read)} of it and is gathering {tok(w.gathering_read)}
        {w.short_unique ? `; the wing is short ${tok(w.short_unique)} of unique text.` : '.'} Nothing is drawn yet.
      </p>
      <div className="lp-scroll">
        <table className="lp-table pp-table">
          <thead>
            <tr><th scope="col">collection</th><th scope="col">state</th><th scope="col">unique</th><th scope="col">passes</th><th scope="col">read</th><th scope="col">of the aim</th></tr>
          </thead>
          <tbody>
            {w.rows.map((r, i) => {
              const room = (w.rooms || []).find((x) => x.key === r.room);
              const head = room && (i === 0 || w.rows[i - 1].room !== r.room);
              return [head ? (
                <tr key={`room-${room!.key}`} className="pp-roomrow">
                  <th scope="rowgroup" colSpan={6}>{room!.name} <span className="lp-sub">{tok(room!.read)} read{room!.short_unique ? ` · short ${tok(room!.short_unique)} of text` : ''}</span></th>
                </tr>
              ) : null,
              <tr key={r.key}>
                <th scope="row">
                  {r.in_library ? <a href={`#${r.key}`}>{r.name}</a> : r.name}
                  {r.in_library ? null : <span className="pp-new">new</span>}
                  {r.lists?.length && r.books && onBooks ? (
                    <>
                      {' '}
                      <button type="button" className="lw-booksbtn" aria-haspopup="dialog"
                        aria-label={`${r.books.toLocaleString()} books: the ${p.size}'s list of ${r.name}`}
                        onClick={() => onBooks({ collection: r.name, size: p.size, lists: r.lists! })}>
                        {r.books.toLocaleString()} books <span aria-hidden="true">›</span>
                      </button>
                    </>
                  ) : null}
                  <span className="lp-sub">{r.what}</span>
                  {r.note ? <span className="lp-note">{r.note}</span> : null}
                </th>
                <td><span className={`lp-chip pp-chip pp-${r.state}c`}>{STATE_NAME[r.state]}</span>{r.fills ? <span className="lp-sub">fills the aim</span> : null}</td>
                <td>{tok(r.unique)}</td>
                <td>{r.passes}×</td>
                <td>{tok(r.read)}</td>
                <td>{pct(r.read / w.aim_read)}</td>
              </tr>];
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
