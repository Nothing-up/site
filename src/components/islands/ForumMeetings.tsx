// A forum's Meetings view, for every forum but APEC (21 November, Justin: "can you add the last 5 years of meetings for
// G7, BRICS, European Union, Commonwealth and all the other forums"). The same form as APEC's: the forum's leaders'
// meetings from 2022 to 2026 as a hand of cards in the order they were held, a strip of years above, and the one card
// in front open below as an accordion, its year the address's fragment. Each meeting is its place drawn as it stood in
// Drake's age, what it did on AI and the digital economy, its main business and its disagreements, what it adopted,
// and every line's sources. A meeting held while the WHO's COVID-19 emergency stood (to 5 May 2023) carries the
// pandemic's mark, a muted plate and a cordoned frame (Justin: "make the covid pandemic a key theme in the art work and
// the styel for those meetings"). The data is src/data/forum-meetings.json.
import { useEffect, useState } from 'react';
import { InstrumentPlate } from '@/components/InstrumentPlate';
import ForumHand from './ForumHand';
import MEETINGS from '@/data/forum-meetings.json';
import '@/styles/apec-week.css';
import { Tip } from '@/components/ui/tooltip';

type Source = { key: string; label: string; href: string };
type Line = { text: string; src: string[] };
export type Meeting = {
  year: number; kicker: string; title: string; theme?: string; mode?: string; why?: string; art?: string; pandemic?: boolean;
  documents?: { name: string; href: string }[]; lines: Line[];
};
type ForumMeetingsData = { read?: string; sources: Source[]; meetings: Meeting[] };

const DATA = (MEETINGS as { forums: Record<string, ForumMeetingsData>; pandemic: { mark: string; note: string; src: Source } });
export const hasMeetings = (forum: string): boolean => !!DATA.forums[forum]?.meetings.length;
export const latestMeeting = (forum: string): Meeting | null =>
  DATA.forums[forum]?.meetings.slice().sort((a, b) => b.year - a.year)[0] || null;

function Cites({ src, sources }: { src: string[]; sources: Source[] }) {
  return (
    <sup className="aw-cite">
      {src.map((k, i) => {
        const n = sources.findIndex((s) => s.key === k) + 1;
        return n ? <Tip key={k} label={sources[n - 1].label}><a href={`#fm-src-${k}`}>{i ? ',' : ''}{n}</a></Tip> : null;
      })}
    </sup>
  );
}

function MeetingCard({ m, sources }: { m: Meeting; sources: Source[] }) {
  const P = DATA.pandemic;
  return (
    <article className={`aw-pastcard bay fine${m.pandemic ? ' pandemic' : ''}`} aria-labelledby={`fm-${m.year}`}>
      <figure className="aw-pastplate">
        <InstrumentPlate
          variant="meeting"
          seed={`${m.year}-${m.title}`}
          kicker="SUMMIT · RECORD"
          code={String(m.year)}
          title={m.title}
          pandemic={Boolean(m.pandemic)}
        />
      </figure>
      <div className="aw-pastbody">
        <span className="aw-kicker smallcaps">{m.kicker}{m.mode === 'virtual' ? ' · online' : ''}</span>
        {m.pandemic ? <span className="aw-pandemic">{P.mark}: {P.note}<Cites src={[P.src.key]} sources={sources} /></span> : null}
        <h3 id={`fm-${m.year}`}>{m.title}</h3>
        {m.theme ? <p className="aw-pasttheme">{m.theme}</p> : null}
        <ol className="aw-lines">
          {m.lines.map((l) => <li key={l.text}>{l.text}{l.src.length ? <Cites src={l.src} sources={sources} /> : null}</li>)}
        </ol>
        {m.why ? <p className="aw-pasttheme">Why this meeting: {m.why}</p> : null}
        {m.documents?.length ? (
          <p className="aw-pastdocs">
            <span className="smallcaps">Adopted</span>{' '}
            {m.documents.map((d, i) => <span key={d.href + d.name}>{i ? ' · ' : ''}<a href={d.href} target="_blank" rel="noreferrer">{d.name}</a></span>)}
          </p>
        ) : null}
      </div>
    </article>
  );
}

export default function ForumMeetings({ forum, name }: { forum: string; name: string }) {
  const F = DATA.forums[forum];
  const meetings = (F?.meetings || []).slice().sort((a, b) => a.year - b.year);
  const years = meetings.map((m) => String(m.year));
  const latest = years[years.length - 1];
  const [year, setYearState] = useState<string>(latest);
  useEffect(() => {
    const read = (): void => { const h = decodeURIComponent(location.hash.slice(1)); if (years.includes(h)) setYearState(h); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [forum]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!F || !meetings.length) return null;
  // the WHO's statement is a source of every forum's list, so a pandemic mark's footnote resolves on any page
  const sources = F.sources.some((s) => s.key === DATA.pandemic.src.key) ? F.sources : [...F.sources, DATA.pandemic.src];
  const setYear = (y: string): void => {
    setYearState(y);
    const hash = y === latest ? '' : `#${y}`;
    if (location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash);
  };
  const open = meetings.find((m) => String(m.year) === year) || meetings[meetings.length - 1];
  return (
    <div className="aw-meetings">
      <div className="aw-years" role="group" aria-label={`${name}'s meetings by year`}>
        {meetings.map((m) => (
          <button key={m.year} type="button" className={`aw-year${String(m.year) === year ? ' on' : ''}`} aria-pressed={String(m.year) === year} onClick={() => setYear(String(m.year))}>
            <b>{m.year}</b><span>{m.title}</span>{m.pandemic ? <i className="aw-yearmark" title="Held in the pandemic" aria-label="held in the pandemic" /> : null}
          </button>
        ))}
      </div>
      <ForumHand
        inOrder
        label={`${name}'s meetings, as a hand of cards`}
        active={String(open.year)}
        onActive={setYear}
        featured={latest}
        featuredNote="The latest"
        cards={meetings.map((m) => ({
          key: String(m.year),
          name: `${m.year} · ${m.title}`,
          mark: m.pandemic ? DATA.pandemic.mark : undefined,
          node: (
            <div className={`mtgcard bay fine${m.pandemic ? ' pandemic' : ''}`}>
              <InstrumentPlate
                variant="meeting"
                seed={`${forum}-${m.year}-${m.title}`}
                kicker="SUMMIT"
                code={String(m.year)}
                pandemic={Boolean(m.pandemic)}
              />
              <div className="mtgshade" aria-hidden="true" />
              <div className="mtgbody">
                <span className="mtgyear">{m.year}</span>
                <b>{m.title}</b>
                {m.theme ? <span className="mtgtheme">{m.theme}</span> : null}
              </div>
            </div>
          ),
        }))}
      />
      <div className="aw-meetingopen" aria-live="polite">
        <MeetingCard m={open} sources={sources} />
        <footer className="aw-sources aw-sourcesalone">
          <span className="aw-sourceshead">The sources, read {F.read || '21 November 2026'}</span>
          <ol>
            {sources.map((x) => <li key={x.key} id={`fm-src-${x.key}`}><a href={x.href} target="_blank" rel="noreferrer">{x.label}</a></li>)}
          </ol>
        </footer>
      </div>
    </div>
  );
}

/** The overview's door to a forum's latest meeting (as APEC's): the plate, the year and place, and the way in. */
export function ForumLatest({ forum, href }: { forum: string; href: string }) {
  const m = latestMeeting(forum);
  if (!m) return null;
  return (
    <a className="aw-latest bay field" href={href}>
      <span className="aw-latestplate">
        <InstrumentPlate
          variant="meeting"
          seed={`${forum}-${m.year}-${m.title}`}
          kicker="LATEST"
          code={String(m.year)}
          pandemic={Boolean(m.pandemic)}
          compact
        />
      </span>
      <span className="aw-latestbody">
        <span className="smallcaps aw-latestkicker">The latest meeting</span>
        <b>{m.title}, {m.year}</b>
        <span className="aw-latesttext">{m.kicker}{m.theme ? ` · ${m.theme}` : ''}</span>
        <span className="aw-latestgo">Open the meetings →</span>
      </span>
    </a>
  );
}
