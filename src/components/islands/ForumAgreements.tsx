// A grouping's Meetings tab, with its agreements beside the timeline (21 November, Justin: "we should have a tab for the
// cards timeline of meetings but also a tab for each agreement that the forum has. This applies for forums, unions,
// trade agreements and alliances"). A toggle row (UI.md: a third level is a toggle group, not a tab row): Timeline, the
// hand of the grouping's meetings by year, then one entry for each of its key agreements, each read whole and weighed
// as APEC's Shenzhen Outlook is: what it is, when and where it was adopted, its five biggest strengths and five
// biggest weaknesses, each tied to the text's own paragraphs and to sources, and the way to the whole text. The choice
// is the address's fragment (#<agreement>), beside the timeline's years. The data is src/data/forum-agreements.json.
import { useEffect, useState, type ReactNode } from 'react';
import { CircleCheck, CircleMinus } from 'lucide-react';
import AGREEMENTS from '@/data/forum-agreements.json';
import '@/styles/apec-week.css';
import { Tip } from '@/components/ui/tooltip';

type Source = { key: string; label: string; href: string };
type Point = { title: string; text: string; para?: string; src: string[] };
export type Agreement = {
  key: string; name: string; short: string; kind?: string; adopted?: string; href?: string; summary: string;
  pros: Point[]; cons: Point[];
};
const DATA = AGREEMENTS as { agreements: Record<string, Agreement[]>; sources: Source[] };
export const agreementsOf = (grouping: string): Agreement[] => DATA.agreements[grouping] || [];

function Marks({ src }: { src: string[] }) {
  return (
    <sup className="aw-cite">
      {src.map((k, i) => {
        const s = DATA.sources.find((x) => x.key === k);
        return s ? <Tip key={k} label={s.label}><a href={s.href} target="_blank" rel="noreferrer">{i ? ',' : ''}{DATA.sources.indexOf(s) + 1}</a></Tip> : null;
      })}
    </sup>
  );
}

function Weighed({ a }: { a: Agreement }) {
  const col = (kind: 'pro' | 'con', points: Point[]) => {
    const Icon = kind === 'pro' ? CircleCheck : CircleMinus;
    return (
      <section className={`ao-col ao-${kind}`} aria-label={kind === 'pro' ? 'five strengths' : 'five weaknesses'}>
        <h3 className="ao-colhead smallcaps"><Icon aria-hidden="true" />{kind === 'pro' ? 'Five strengths' : 'Five weaknesses'}</h3>
        <ol className="ao-points">
          {points.map((p, i) => (
            <li key={p.title}>
              <span className="ao-n" aria-hidden="true">{['I', 'II', 'III', 'IV', 'V'][i]}</span>
              <div><b>{p.title}</b><p>{p.text}{p.para ? <span className="ao-para"> {p.para}</span> : null}<Marks src={p.src} /></p></div>
            </li>
          ))}
        </ol>
      </section>
    );
  };
  return (
    <article className="ao-bay bay agreement" aria-labelledby={`ag-${a.key}`}>
      <header className="ao-head">
        {a.adopted ? <span className="smallcaps ao-kicker">{a.adopted}</span> : null}
        <h2 id={`ag-${a.key}`} className="ao-title">{a.name}</h2>
        <p className="ao-lede">{a.summary}</p>
        <hr className="scalerule ao-rule" />
      </header>
      <div className="ao-cols">{col('pro', a.pros)}{col('con', a.cons)}</div>
      <footer className="ao-foot">
        <span>Our reading of the text. The ¶ and Art. marks are its own numbering; the numbered marks open the sources.</span>
        {a.href ? <a href={a.href} target="_blank" rel="noreferrer">Read the whole text →</a> : null}
      </footer>
    </article>
  );
}

export default function MeetingsWithAgreements({ grouping, children }: { grouping: string; children: ReactNode }) {
  const list = agreementsOf(grouping);
  const [open, setOpenState] = useState<string>('');
  useEffect(() => {
    const read = (): void => { const h = decodeURIComponent(location.hash.slice(1)); setOpenState(list.some((a) => a.key === h) ? h : ''); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [grouping]); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (k: string): void => {
    setOpenState(k);
    const hash = k ? `#${k}` : '';
    if (location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash);
  };
  if (!list.length) return <>{children}</>;
  const chosen = list.find((a) => a.key === open);
  return (
    <div className="ag-wrap">
      <div className="aw-years ag-row" role="group" aria-label="the meetings' timeline, and the grouping's agreements">
        <button type="button" className={`aw-year${!chosen ? ' on' : ''}`} aria-pressed={!chosen} onClick={() => choose('')}><b>Timeline</b><span>the meetings</span></button>
        {list.map((a) => (
          <Tip key={a.key} label={a.name}><button type="button" className={`aw-year${chosen?.key === a.key ? ' on' : ''}`} aria-pressed={chosen?.key === a.key} onClick={() => choose(a.key)}>
            <b>{a.short}</b>{a.kind ? <span>{a.kind}</span> : null}
          </button></Tip>
        ))}
      </div>
      {chosen ? <Weighed a={chosen} /> : children}
    </div>
  );
}
