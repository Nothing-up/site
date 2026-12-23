// Masaq' Reach's Calendar (21 November, Justin: "we should have an overview which is all the country groupings and
// then we should have a tab for calendar of events from each of those groupings"): every grouping's events by date,
// the coming ones first (sourced, with their status: confirmed, announced or expected), then the held ones by year and
// month, newest first. A held meeting opens its card on the grouping's Meetings tab (#year); a pandemic-year meeting
// carries the mark. Filterable by the same four kinds as the Overview. The data: forum-apec-week.json (APEC),
// forum-meetings.json (every other grouping) and calendar-upcoming.json (what is to come). An event whose last day has
// gone leaves Coming by itself: it reads "held" once its data says so, and "date passed" until then.
import { useMemo, useState, useSyncExternalStore } from 'react';
import GROUPINGS from '@/data/groupings.json';
import APEC from '@/data/forum-apec-week.json';
import MEETINGS from '@/data/forum-meetings.json';
import UPCOMING from '@/data/calendar-upcoming.json';
import CONFERENCES from '@/data/ai-conferences.json';
import LABS from '@/data/labs.json';
import REGISTRY from '@/data/faction-registry.json';
import type { GroupingKind } from '@/lib/reach';
import { isPast, todayISO, whenLabel } from '@/lib/calendarDates';
import { isDay, toIcs } from '@/lib/calendarIcs';
import '@/styles/apec-week.css';
import { Tip } from '@/components/ui/tooltip';

type CalendarKind = GroupingKind | 'conference' | 'industry' | 'all';
type Source = { label: string; href: string };

type Ev = {
  grouping: string; year: number; month: number; day: number; when: string; title: string; place: string;
  href: string; held: boolean; end?: string; undated?: boolean; pandemic?: boolean; status?: string; note?: string; src?: Source[]; start?: string;
  external?: boolean; groupLabel?: string; groupHref?: string; country?: string;
};
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const MONTH_LABEL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const KINDS: { key: CalendarKind; label: string }[] = [
  { key: 'all', label: 'Everything' },
  { key: 'conference', label: 'AI conferences' },
  { key: 'industry', label: 'Industry events' },
  { key: 'forum', label: 'Forums' },
  { key: 'union', label: 'Unions and regional blocs' },
  { key: 'trade', label: 'Trade agreements' },
  { key: 'alliance', label: 'Alliances' },
];
const G = (GROUPINGS as { alliances: { key: string; name: string; kind?: GroupingKind }[] }).alliances;
const nameOf = (k: string) => G.find((g) => g.key === k)?.name || k;
const kindOf = (k: string): Exclude<CalendarKind, 'all'> => (k === 'conference' || k === 'industry' ? k : (G.find((g) => g.key === k)?.kind || 'forum'));

// the countries with a page here, as src/pages/countries/[...path].astro builds them
const COUNTRY_PAGES = new Set([
  ...(LABS.houses as string[][]).map(([country]) => country),
  ...(REGISTRY.factions as { country: string }[]).map((f) => f.country),
]);

/** The first day of a meeting from its kicker ("15–17 June 2025 · …", "31 October – 1 November 2025 · …"). */
function firstDay(kicker: string, year: number): { month: number; day: number } {
  const m = /(\d{1,2})\s*(?:[–-]\s*\d{1,2}\s*)?([A-Za-z]+)/.exec(kicker);
  if (m && MONTHS.includes(m[2].toLowerCase())) return { month: MONTHS.indexOf(m[2].toLowerCase()) + 1, day: Number(m[1]) };
  const n = new RegExp(`([A-Za-z]+)\\s+${year}`).exec(kicker);
  if (n && MONTHS.includes(n[1].toLowerCase())) return { month: MONTHS.indexOf(n[1].toLowerCase()) + 1, day: 1 };
  return { month: 12, day: 31 };
}

function heldEvents(): Ev[] {
  const out: Ev[] = [];
  const apec = APEC as unknown as {
    past?: { year: number; kicker: string; title: string; pandemic?: boolean }[];
    gyeongju: { kicker: string }; dates: string;
  };
  const meet = (grouping: string, year: number, kicker: string, title: string, pandemic?: boolean) => {
    const { month, day } = firstDay(kicker, year);
    out.push({
      grouping, year, month, day, when: kicker.split('·')[0].trim(), title, place: (kicker.split('·')[1] || '').trim(),
      href: `/countries/forum/${grouping}/meetings#${year}`, held: true, pandemic,
    });
  };
  for (const m of apec.past || []) meet('apec', m.year, m.kicker, m.title, m.pandemic);
  meet('apec', 2025, apec.gyeongju.kicker, 'Gyeongju');
  meet('apec', 2026, `${apec.dates.split('·')[0].trim()} · Shenzhen, China`, 'Shenzhen');
  const forums = (MEETINGS as { forums: Record<string, { meetings: { year: number; kicker: string; title: string; pandemic?: boolean }[] }> }).forums;
  for (const [g, f] of Object.entries(forums)) for (const m of f.meetings) meet(g, m.year, m.kicker, m.title, m.pandemic);
  // the Shenzhen week opens without a fragment: its address is the Meetings tab itself
  return out.map((e) => (e.grouping === 'apec' && e.year === 2026 ? { ...e, href: '/countries/forum/apec/meetings' } : e));
}

function upcomingEvents(): Ev[] {
  const U = UPCOMING as { events: { grouping: string; title: string; start: string; end?: string; place?: string; held?: boolean; status?: string; note?: string; src?: string[] }[]; sources: ({ key: string } & Source)[] };
  const sourceOf = (k: string) => U.sources.filter((x) => x.key === k);
  return U.events.map((e) => {
    const [y, mo, d] = e.start.split('-').map(Number);
    return {
      grouping: e.grouping, year: y, month: mo || 12, day: d || 31, when: whenLabel(e.start, e.end), title: e.title, place: e.place || '',
      undated: !mo, href: `/countries/forum/${e.grouping}`, held: !!e.held, start: e.start, end: e.end || e.start, status: e.status, note: e.note, src: e.src?.flatMap(sourceOf),
    };
  });
}

function conferenceEvents(): Ev[] {
  const C = CONFERENCES as {
    events: {
      key: string; series: string; title: string; start: string; end?: string; when: string;
      place: string; country?: string; track?: string; held: boolean; status?: string; href: string; note?: string;
      industry?: boolean; src?: Source[];
    }[];
  };
  return C.events.map((e) => {
    const [y, mo, d] = e.start.split('-').map(Number);
    return {
      grouping: e.industry ? 'industry' : 'conference',
      year: y,
      month: mo || 12,
      day: d || 31,
      when: e.when,
      title: e.title,
      place: e.place,
      href: e.href,
      held: e.held,
      undated: !mo,
      start: e.start,
      end: e.end || e.start,
      status: e.status,
      note: e.note,
      src: e.src,
      external: true,
      country: e.country || undefined,
      groupLabel: e.track ? `AI · ${e.track}` : 'AI Conference',
      groupHref: e.country && COUNTRY_PAGES.has(e.country) ? `/countries/${encodeURIComponent(e.country)}/labs` : e.href,
    };
  });
}

/** Held or to be held in Australia, whoever runs it. */
const inAustralia = (e: Ev) => e.country === 'au' || /\bAustralia\b/.test(e.place);

/** Events already in order, under their month; those with only a year sit under "2027, no month yet". */
function groupByMonth(events: Ev[]): [string, Ev[]][] {
  const out: [string, Ev[]][] = [];
  for (const e of events) {
    const label = e.undated ? `${e.year}, no month yet` : `${MONTH_LABEL[e.month - 1]} ${e.year}`;
    const last = out[out.length - 1];
    if (last && last[0] === label) last[1].push(e); else out.push([label, [e]]);
  }
  return out;
}
// today is the reader's, so the built page (which cannot know it) moves nothing until it is running in the browser
const noSubscribe = () => () => {};

export default function ReachCalendar() {
  const [kind, setKind] = useState<CalendarKind>('all');
  const all = useMemo(() => [...heldEvents(), ...upcomingEvents(), ...conferenceEvents()], []);
  const [australia, setAustralia] = useState(false);
  const ofKind = (e: Ev, k: CalendarKind) => k === 'all' || kindOf(e.grouping) === k;
  const shown = all.filter((e) => ofKind(e, kind) && (!australia || inAustralia(e)));
  const today = useSyncExternalStore(noSubscribe, () => todayISO(), () => '');
  const over = (e: Ev) => e.held || (!!e.end && isPast(e.end, today));
  const sortKey = (e: Ev) => e.year * 10000 + (e.undated ? 13 : e.month) * 100 + e.day;
  const coming = shown.filter((e) => !over(e)).sort((a, b) => sortKey(a) - sortKey(b));
  const held = shown.filter(over).sort((a, b) => sortKey(b) - sortKey(a));
  const row = (e: Ev) => (
    <li key={`${e.grouping}-${e.year}-${e.title}-${e.month}`} className={`rcrow${e.pandemic ? ' pandemic' : ''}${e.grouping === 'industry' ? ' minor' : ''}`}>
      <span className="rcdate">{e.when}</span>
      <a
        className="rcgroup"
        href={e.groupHref || `/countries/forum/${e.grouping}`}
        {...(e.external && e.groupHref === e.href ? { target: '_blank', rel: 'noreferrer' } : {})}
      >
        {e.country ? <img className="flag" src={`/flags/${encodeURIComponent(e.country)}.svg`} alt="" loading="lazy" style={{ width: 15, height: 10, marginInlineEnd: 5, verticalAlign: '-1px' }} /> : null}
        {e.groupLabel || nameOf(e.grouping)}
      </a>
      <a
        className="rctitle"
        href={e.href}
        {...(e.external ? { target: '_blank', rel: 'noreferrer' } : {})}
      >
        {e.title}{e.place && !e.title.includes(e.place.split(',')[0]) ? <span> · {e.place}</span> : null}{e.external ? ' ↗' : ''}
      </a>
      <span className="rcstatus">
        {e.held ? (e.pandemic ? 'held in the pandemic' : 'held') : over(e) ? 'date passed' : e.status || 'expected'}
        {e.src?.length ? (
          <sup className="aw-cite">{e.src.map((s, i) => (
            <Tip key={s.href} label={s.label}><a href={s.href} target="_blank" rel="noreferrer">{i ? ',' : ''}{i + 1}</a></Tip>
          ))}</sup>
        ) : null}
      </span>
      {e.note && (e.grouping !== 'industry' || kind === 'industry') ? <span className="rcnote">{e.note}</span> : null}
    </li>
  );
  const dated = coming.filter((e) => isDay(e.start) && isDay(e.end));
  const download = () => {
    const file = toIcs(dated.map((e) => ({
      uid: `${`${e.grouping} ${e.title} ${e.year}-${e.month}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')}@nothingup.org`,
      title: e.title, start: e.start!, end: e.end!, place: e.place, note: e.note,
      url: new URL(e.href, window.location.origin).href, confirmed: e.status === 'confirmed',
    })));
    const href = URL.createObjectURL(new Blob([file], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = href;
    a.download = 'nothing-up-calendar.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  };
  const months = (events: Ev[]) => groupByMonth(events).map(([label, evs]) => (
    <div key={label} className="rcmonth">
      <h3 className="rcmonthhead">{label}</h3>
      <ol className="rclist">{evs.map(row)}</ol>
    </div>
  ));
  return (
    <div className="rcal">
      <div className="reachkinds" role="group" aria-label="the kinds of grouping">
        {KINDS.map((k) => (
          <button key={k.key} type="button" className={`reachkind${kind === k.key ? ' on' : ''}`} aria-pressed={kind === k.key} onClick={() => setKind(k.key)}>
            <b>{k.label}</b><span>{all.filter((e) => ofKind(e, k.key) && (!australia || inAustralia(e))).length}</span>
          </button>
        ))}
      </div>
      <div className="reachkinds" role="group" aria-label="where it is held">
        <button type="button" className={`reachkind${australia ? ' on' : ''}`} aria-pressed={australia} onClick={() => setAustralia(!australia)}>
          <b>In Australia</b><span>{all.filter((e) => ofKind(e, kind) && inAustralia(e)).length}</span>
        </button>
      </div>
      <section className="rcblock bay pad" aria-labelledby="rc-coming">
        <h2 id="rc-coming" className="smallcaps rchead">Coming</h2>
        {dated.length ? (
          <button type="button" className="rcics" onClick={download}>
            Add {dated.length === 1 ? 'the 1 event' : `the ${dated.length} events`} with set dates to your calendar (.ics)
          </button>
        ) : null}
        {coming.length ? months(coming) : <p className="rcempty">Nothing coming matches these filters yet.</p>}
      </section>
      <section className="rcblock bay pad" aria-labelledby="rc-held">
        <h2 id="rc-held" className="smallcaps rchead">Held</h2>
        {held.length ? months(held) : <p className="rcempty">Nothing held matches these filters.</p>}
      </section>
    </div>
  );
}
