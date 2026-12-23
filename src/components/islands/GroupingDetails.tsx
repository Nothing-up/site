// The third tab of a trade agreement's or an alliance's page (21 November, Justin: "add details for trade agreements and
// alliances"): "The agreement" or "The alliance" where a forum or a union has "The trade". Its sections (digital trade,
// tariffs, rules and disputes, membership and disagreements for an agreement; the commitment, spending, technology and
// AI, membership and disagreements for an alliance), each line sourced, and a ledger of the members with the year
// each joined. The data is src/data/grouping-details.json; every source was opened.
import DETAILS from '@/data/grouping-details.json';
import '@/styles/apec-week.css';
import { Tip } from '@/components/ui/tooltip';

type Source = { key: string; label: string; href: string };
type Line = { text: string; src: string[] };
type Member = { cc: string; name: string; since?: string | number; src?: string[] };
type Detail = { key: string; read?: string; sections: { title: string; lines: Line[] }[]; members: Member[] };
const DATA = DETAILS as { details: Record<string, Detail>; sources: Source[] };
export const hasDetails = (key: string): boolean => !!DATA.details[key];

export default function GroupingDetails({ grouping, flag }: { grouping: string; flag: (cc: string) => string }) {
  const d = DATA.details[grouping];
  if (!d) return null;
  const used: string[] = [];
  const note = (src?: string[]) => src?.forEach((k) => { if (!used.includes(k)) used.push(k); });
  d.sections.forEach((s) => s.lines.forEach((l) => note(l.src)));
  d.members.forEach((m) => note(m.src));
  const sources = used.map((k) => DATA.sources.find((s) => s.key === k)).filter((s): s is Source => !!s);
  const num = (k: string) => sources.findIndex((s) => s.key === k) + 1;
  const cites = (src?: string[]) => (src?.length ? (
    <sup className="aw-cite">{src.map((k, i) => (num(k) ? <Tip key={k} label={sources[num(k) - 1].label}><a href={`#gd-src-${k}`}>{i ? ',' : ''}{num(k)}</a></Tip> : null))}</sup>
  ) : null);
  const members = [...d.members].sort((a, b) => String(a.since || '').localeCompare(String(b.since || '')) || a.name.localeCompare(b.name));
  return (
    <div className="gdetails">
      <div className="gdsections">
        {d.sections.map((s) => (
          <section key={s.title} className="aw-panel bay fine gdsection" aria-label={s.title}>
            <header className="aw-panelhead"><span className="aw-date">{s.title}</span></header>
            <ol className="aw-lines">{s.lines.map((l) => <li key={l.text}>{l.text}{cites(l.src)}</li>)}</ol>
          </section>
        ))}
      </div>
      {members.length ? (
        <section className="gdmembers bay pad" aria-label="the members, with the year each joined">
          <span className="smallcaps gdmhead">The members · {members.length}</span>
          <ol className="gdmlist">
            {members.map((m) => (
              <li key={m.cc + m.name}>
                {m.cc && m.cc.length === 2 ? <img className="flag" src={flag(m.cc)} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} /> : null}
                <span className="gdmname">{m.name}</span>
                <span className="gdmsince">{m.since ? `since ${m.since}` : ''}{cites(m.src)}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      <footer className="aw-sources aw-sourcesalone">
        <span className="aw-sourceshead">The sources, read {d.read || '21 November 2026'}</span>
        <ol>{sources.map((s) => <li key={s.key} id={`gd-src-${s.key}`}><a href={s.href} target="_blank" rel="noreferrer">{s.label}</a></li>)}</ol>
      </footer>
    </div>
  );
}
