// A grouping's brief on its overview (21 November, Justin: "start populating all of them", of the trade agreements and
// alliances that joined the forums): when it was founded, what it does on AI, technology and the digital economy, its
// main business and disagreements, its latest meeting, and every line's sources. The data is
// src/data/grouping-briefs.json, researched from the groupings' own texts and the members' readouts; every source was
// opened. The forums and unions with a meetings view keep that instead of a latest-meeting box.
import BRIEFS from '@/data/grouping-briefs.json';
import '@/styles/apec-week.css';
import { Tip } from '@/components/ui/tooltip';

type Source = { key: string; label: string; href: string };
type Line = { text: string; src: string[] };
type Brief = {
  key: string; read?: string; founded?: Line; lines: Line[];
  latest?: { kicker: string; title: string; lines: Line[] };
};
const DATA = BRIEFS as { groupings: Record<string, Brief>; sources: Source[] };
export const hasBrief = (key: string): boolean => !!DATA.groupings[key];

function Cites({ src, sources }: { src: string[]; sources: Source[] }) {
  return (
    <sup className="aw-cite">
      {src.map((k, i) => {
        const n = sources.findIndex((s) => s.key === k) + 1;
        return n ? <Tip key={k} label={sources[n - 1].label}><a href={`#gb-src-${k}`}>{i ? ',' : ''}{n}</a></Tip> : null;
      })}
    </sup>
  );
}

export default function GroupingBrief({ grouping, withLatest = true }: { grouping: string; withLatest?: boolean }) {
  const b = DATA.groupings[grouping];
  if (!b) return null;
  // this grouping's sources, in the order its lines first cite them
  const used: string[] = [];
  const note = (l?: Line) => l?.src.forEach((k) => { if (!used.includes(k)) used.push(k); });
  note(b.founded);
  b.lines.forEach(note);
  if (withLatest) b.latest?.lines.forEach(note);
  const sources = used.map((k) => DATA.sources.find((s) => s.key === k)).filter((s): s is Source => !!s);
  return (
    <section className="gbrief bay pad" aria-label="the grouping in brief">
      {b.founded ? <p className="gbfounded"><span className="smallcaps">Founded</span> {b.founded.text}<Cites src={b.founded.src} sources={sources} /></p> : null}
      <ol className="aw-lines aw-twocol">
        {b.lines.map((l) => <li key={l.text}>{l.text}<Cites src={l.src} sources={sources} /></li>)}
      </ol>
      {withLatest && b.latest ? (
        <div className="gblatest">
          <span className="smallcaps">The latest meeting</span>
          <b>{b.latest.title}</b> <span className="gbkicker">{b.latest.kicker}</span>
          <ol className="aw-lines">
            {b.latest.lines.map((l) => <li key={l.text}>{l.text}<Cites src={l.src} sources={sources} /></li>)}
          </ol>
        </div>
      ) : null}
      <footer className="aw-sources">
        <span className="aw-sourceshead">The sources, read {b.read || '21 November 2026'}</span>
        <ol>{sources.map((s) => <li key={s.key} id={`gb-src-${s.key}`}><a href={s.href} target="_blank" rel="noreferrer">{s.label}</a></li>)}</ol>
      </footer>
    </section>
  );
}
