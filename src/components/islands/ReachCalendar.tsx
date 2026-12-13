// Masaq' Reach's Calendar (21 November, Justin: "we should have an overview which is all the country groupings and
// then we should have a tab for calendar of events from each of those groupings"): every grouping's events by date,
// the coming ones first (sourced, with their status: confirmed, announced or expected), then the held ones by year and
// month, newest first. A held meeting opens its card on the grouping's Meetings tab (#year); a pandemic-year meeting
// carries the mark. Filterable by the same four kinds as the Overview. The data: forum-apec-week.json (APEC),
// forum-meetings.json (every other grouping) and calendar-upcoming.json (what is to come).
import { useMemo, useState } from 'react';
import GROUPINGS from '@/data/groupings.json';
import APEC from '@/data/forum-apec-week.json';
import MEETINGS from '@/data/forum-meetings.json';
import UPCOMING from '@/data/calendar-upcoming.json';
import CONFERENCES from '@/data/ai-conferences.json';
import type { GroupingKind } from '@/lib/reach';
import '@/styles/apec-week.css';
import { Tip } from '@/components/ui/tooltip';

type CalendarKind = GroupingKind | 'conference' | 'all';

type Ev = {
  grouping: string; year: number; month: number; day: number; when: string; title: string; place: string;
  href: string; held: boolean; pandemic?: boolean; status?: string; note?: string; src?: string[];
  external?: boolean; groupLabel?: string; groupHref?: string; country?: string;
};
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const MONTH_LABEL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const KINDS: { key: CalendarKind; label: string }[] = [
  { key: 'all', label: 'Everything' },
  { key: 'conference', label: 'AI conferences' },
  { key: 'forum', label: 'Forums' },
  { key: 'union', label: 'Unions and regional blocs' },
  { key: 'trade', label: 'Trade agreements' },
  { key: 'alliance', label: 'Alliances' },
];
const G = (GROUPINGS as { alliances: { key: string; name: string; kind?: GroupingKind }[] }).alliances;
const nameOf = (k: string) => G.find((g) => g.key === k)?.name || k;
const kindOf = (k: string): GroupingKind | 'conference' => (k === 'conference' ? 'conference' : (G.find((g) => g.key === k)?.kind || 'forum'));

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
      href: `/orbitals/masaq/forum/${grouping}/meetings#${year}`, held: true, pandemic,
    });
  };
  for (const m of apec.past || []) meet('apec', m.year, m.kicker, m.title, m.pandemic);
  meet('apec', 2025, apec.gyeongju.kicker, 'Gyeongju');
  meet('apec', 2026, `${apec.dates.split('·')[0].trim()} · Shenzhen, China`, 'Shenzhen');
  const forums = (MEETINGS as { forums: Record<string, { meetings: { year: number; kicker: string; title: string; pandemic?: boolean }[] }> }).forums;
  for (const [g, f] of Object.entries(forums)) for (const m of f.meetings) meet(g, m.year, m.kicker, m.title, m.pandemic);
  // the Shenzhen week opens without a fragment: its address is the Meetings tab itself
  return out.map((e) => (e.grouping === 'apec' && e.year === 2026 ? { ...e, href: '/orbitals/masaq/forum/apec/meetings' } : e));
}

function upcomingEvents(): Ev[] {
  const U = UPCOMING as { events: { grouping: string; title: string; start: string; end?: string; place?: string; status?: string; note?: string; src?: string[] }[] };
  return U.events.map((e) => {
    const [y, mo, d] = e.start.split('-').map(Number);
    const when = d ? `${d} ${MONTH_LABEL[mo - 1]} ${y}` : mo ? `${MONTH_LABEL[mo - 1]} ${y}` : String(y);
    return {
      grouping: e.grouping, year: y, month: mo || 12, day: d || 31, when, title: e.title, place: e.place || '',
      href: `/orbitals/masaq/forum/${e.grouping}`, held: false, status: e.status, note: e.note, src: e.src,
    };
  });
}

function conferenceEvents(): Ev[] {
  const C = CONFERENCES as {
    events: {
      key: string; series: string; title: string; start: string; end?: string; when: string;
      place: string; country?: string; track?: string; held: boolean; status?: string; href: string; note?: string;
    }[];
  };
  return C.events.map((e) => {
    const [y, mo, d] = e.start.split('-').map(Number);
    return {
      grouping: 'conference',
      year: y,
      month: mo || 12,
      day: d || 31,
      when: e.when,
      title: e.title,
      place: e.place,
      href: e.href,
      held: e.held,
      status: e.status,
      note: e.note,
      external: true,
      country: e.country || undefined,
      groupLabel: e.track ? `AI · ${e.track}` : 'AI Conference',
      groupHref: e.country ? `/orbitals/masaq/${encodeURIComponent(e.country)}/labs` : e.href,
    };
  });
}

export default function ReachCalendar() {
  const [kind, setKind] = useState<CalendarKind>('all');
  const all = useMemo(() => [...heldEvents(), ...upcomingEvents(), ...conferenceEvents()], []);
  const shown = all.filter((e) => kind === 'all' || kindOf(e.grouping) === kind);
  const sortKey = (e: Ev) => e.year * 10000 + e.month * 100 + e.day;
  const coming = shown.filter((e) => !e.held).sort((a, b) => sortKey(a) - sortKey(b));
  const held = shown.filter((e) => e.held).sort((a, b) => sortKey(b) - sortKey(a));
  // the held events by year and month, newest first
  const byMonth: [string, Ev[]][] = [];
  for (const e of held) {
    const label = `${MONTH_LABEL[e.month - 1]} ${e.year}`;
    const last = byMonth[byMonth.length - 1];
    if (last && last[0] === label) last[1].push(e); else byMonth.push([label, [e]]);
  }
  const usources = (UPCOMING as { sources: { key: string; label: string; href: string }[] }).sources;
  const row = (e: Ev) => (
    <li key={`${e.grouping}-${e.year}-${e.title}-${e.month}`} className={`rcrow${e.pandemic ? ' pandemic' : ''}`}>
      <span className="rcdate">{e.when}</span>
      <a
        className="rcgroup"
        href={e.groupHref || `/orbitals/masaq/forum/${e.grouping}`}
        {...(e.external && !e.country ? { target: '_blank', rel: 'noreferrer' } : {})}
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
        {e.held ? (e.pandemic ? 'held in the pandemic' : 'held') : e.status || 'expected'}
        {e.src?.length ? (
          <sup className="aw-cite">{e.src.map((k, i) => {
            const s = usources.find((x) => x.key === k);
            return s ? <Tip key={k} label={s.label}><a href={s.href} target="_blank" rel="noreferrer">{i ? ',' : ''}{i + 1}</a></Tip> : null;
          })}</sup>
        ) : null}
      </span>
      {e.note ? <span className="rcnote">{e.note}</span> : null}
    </li>
  );
  return (
    <div className="rcal">
      <div className="reachkinds" role="group" aria-label="the kinds of grouping">
        {KINDS.map((k) => (
          <button key={k.key} type="button" className={`reachkind${kind === k.key ? ' on' : ''}`} aria-pressed={kind === k.key} onClick={() => setKind(k.key)}>
            <b>{k.label}</b><span>{all.filter((e) => k.key === 'all' || kindOf(e.grouping) === k.key).length}</span>
          </button>
        ))}
      </div>
      <section className="rcblock bay pad" aria-labelledby="rc-coming">
        <h2 id="rc-coming" className="smallcaps rchead">Coming</h2>
        {coming.length ? <ol className="rclist">{coming.map(row)}</ol> : (
          <p className="rcempty">The coming meetings are being sourced; each joins here with its date, place and status.</p>
        )}
      </section>
      <section className="rcblock bay pad" aria-labelledby="rc-held">
        <h2 id="rc-held" className="smallcaps rchead">Held</h2>
        {byMonth.map(([label, evs]) => (
          <div key={label} className="rcmonth">
            <span className="rcmonthhead">{label}</span>
            <ol className="rclist">{evs.map(row)}</ol>
          </div>
        ))}
      </section>
    </div>
  );
}
