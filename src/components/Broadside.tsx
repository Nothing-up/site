// The Broadside (22 November, Justin: "what would be a cool name for our newspaper. Should recall the rebel spirit of the
// age of sails and Drake" ... "do a full ux/ui overhaul/improvement on the Broadside"). The news the Ned Kelly 7m reads,
// set as a printed sheet: a broadside was the cheap single sheet of news and ballads sold in the street in Drake's day, and
// the volley of a ship's whole side of guns. Two parts, one payload (thorp/ned_kelly/payload.py `mcp_app`):
//
//   BroadsideCard    the front page in miniature, inline in the chat terminal: the lead, the three sections, a way to open
//   BroadsidePaper   the sheet itself, full screen: masthead, front page, a page a section, five editions, print
//
// It was the magazine (17 November). What changed: a masthead and a voice; a front page with a lead and the top of each
// section instead of three even columns; the outlet named from the link (the feed's `source` is often a byline or a bare
// domain) and times in the reader's own zone; a page a section, so a phone reads one section at a time; the other editions
// (1, 4, 8, 16, 24 hours) a tap away; stories marked read; a printed version; keyboard reading (1-4 sections, j and k
// between stories, Esc); and states for the empty window and the declined ask that say what to do next.

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { safeHref } from '@/lib/format';
import { Modal, ModalTitle } from '@/components/ui/modal';
import '@/styles/broadside.css';
import { Tip } from '@/components/ui/tooltip';
import { Tabs, TabsList, TabsTab } from '@ui-sdk/react/tabs';

export interface NedKellyItem {
  image?: string; title?: string; url?: string; source?: string; published?: string; snippet?: string }
export interface NedKellySection { id: string; title: string; items: NedKellyItem[] }
export interface NedKellyWindow { hours?: number; label?: string; start_utc?: string; end_utc?: string; local?: string }
export interface NedKellyApp {
  app: string; version: number; ask: string; move: string; declined: boolean; window: NedKellyWindow | null;
  sections: NedKellySection[]; note?: string | null; meta: Record<string, unknown> }

// ---- the outlet, the byline and the time --------------------------------------------------------------------------------

// the outlets the admission desk lets through (backend/thorp/ned_kelly/au_sources.json), by the name a reader knows them by
const OUTLETS: Record<string, string> = {
  'abc.net.au': 'ABC News', 'sbs.com.au': 'SBS News', 'smh.com.au': 'The Sydney Morning Herald', 'theage.com.au': 'The Age',
  'theguardian.com': 'The Guardian', 'news.com.au': 'news.com.au', '9news.com.au': '9News', 'afl.com.au': 'AFL',
  'nrl.com': 'NRL', 'cricket.com.au': 'Cricket Australia', 'foxsports.com.au': 'Fox Sports', 'bom.gov.au': 'Bureau of Meteorology',
  'aph.gov.au': 'Parliament of Australia', 'australia.gov.au': 'Australian Government', 'education.gov.au': 'Department of Education',
  'bbc.com': 'BBC', 'reuters.com': 'Reuters', 'apnews.com': 'Associated Press', 'aljazeera.com': 'Al Jazeera',
};

const hostOf = (url?: string): string => {
  try { return new URL(String(url)).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; }
};

/** The outlet, from the link: the feed's own `source` is as often a byline or a shouted domain as a name. */
export function outletOf(it: NedKellyItem): string {
  const h = hostOf(it.url);
  if (!h) return it.source || '';
  const hit = Object.keys(OUTLETS).find((k) => h === k || h.endsWith(`.${k}`));
  if (hit) return OUTLETS[hit];
  const first = h.split('.')[0];
  return first.charAt(0).toUpperCase() + first.slice(1);
}

/** The byline, when `source` holds one: a name, not a domain and not the outlet again. */
export function bylineOf(it: NedKellyItem): string {
  const s = (it.source || '').trim();
  if (!s || /[./]/.test(s) || s.toLowerCase() === outletOf(it).toLowerCase()) return '';
  return s;
}

const zoneOf = (app: NedKellyApp): string => {
  const z = String((app.meta || {}).tz || '');
  try { new Intl.DateTimeFormat('en-AU', { timeZone: z }); return z; } catch { return 'UTC'; }
};

/** A story's time in the reader's zone ("1:03 pm"), with the weekday when it is not the edition's own day. */
function clockOf(it: NedKellyItem, app: NedKellyApp): string {
  if (!it.published) return '';
  const d = new Date(it.published);
  if (Number.isNaN(d.getTime())) return '';
  const tz = zoneOf(app);
  const hm = new Intl.DateTimeFormat('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz }).format(d);
  const day = (x: Date) => new Intl.DateTimeFormat('en-AU', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: tz }).format(x);
  const end = app.window?.end_utc ? new Date(app.window.end_utc) : null;
  const other = end && !Number.isNaN(end.getTime()) && day(end) !== day(d);
  return other ? `${new Intl.DateTimeFormat('en-AU', { weekday: 'short', timeZone: tz }).format(d)} ${hm}` : hm;
}

/** The edition's dateline: "Sunday 22 November 2026 · 11:32 am AEST", in the zone it was printed in. */
function datelineOf(app: NedKellyApp): { day: string; time: string; no: number } | null {
  const end = app.window?.end_utc ? new Date(app.window.end_utc) : null;
  if (!end || Number.isNaN(end.getTime())) return null;
  const tz = zoneOf(app);
  const day = new Intl.DateTimeFormat('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz }).format(end);
  const time = new Intl.DateTimeFormat('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz, timeZoneName: 'short' }).format(end);
  const y = Number(new Intl.DateTimeFormat('en-AU', { year: 'numeric', timeZone: tz }).format(end));
  const no = Math.round((Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()) - Date.UTC(y, 0, 0)) / 86_400_000);
  return { day, time, no };
}

// ---- what a reader has read, kept in this browser and shared by the card and the sheet --------------------------------------

const READ_KEY = 'thorp.broadside.read';
const readSet = new Set<string>();
let readLoaded = false;
let readVersion = 0;
const readListeners = new Set<() => void>();

function loadRead(): void {
  if (readLoaded || typeof localStorage === 'undefined') return;
  readLoaded = true;
  try { for (const u of JSON.parse(localStorage.getItem(READ_KEY) || '[]')) readSet.add(String(u)); } catch { /* storage blocked */ }
}

function markRead(url?: string): void {
  if (!url) return;
  loadRead();
  if (readSet.has(url)) return;
  readSet.add(url);
  while (readSet.size > 400) readSet.delete(readSet.values().next().value as string); // the oldest go first
  readVersion += 1;
  try { localStorage.setItem(READ_KEY, JSON.stringify([...readSet])); } catch { /* blocked */ }
  readListeners.forEach((f) => f());
}

function useRead(): (url?: string) => boolean {
  useSyncExternalStore(
    (f) => { readListeners.add(f); return () => { readListeners.delete(f); }; },
    () => readVersion,
    () => 0,
  );
  loadRead();
  return (url) => !!url && readSet.has(url);
}

// ---- the other editions ---------------------------------------------------------------------------------------------------

// the asks that print each edition. "any news in the past N hours?" is the phrasing the 7m answers with the news tool and nothing
// before it, at every window (tried 22 November at 1, 4, 8, 16 and 24 hours; "Catch me up on the last 16 hours" read the clock)
const EDITIONS: { hours: number; label: string; ask: string }[] = [
  { hours: 1, label: '1 hour', ask: 'any news in the past hour?' },
  { hours: 4, label: '4 hours', ask: 'any news in the past 4 hours?' },
  { hours: 8, label: '8 hours', ask: 'any news in the past 8 hours?' },
  { hours: 16, label: '16 hours', ask: 'any news in the past 16 hours?' },
  { hours: 24, label: '24 hours', ask: 'any news in the past 24 hours?' },
];

/** Ask the terminal for another edition (ChatConsole listens for `thorp:ask`). */
const printEdition = (hours: number): void => {
  const e = EDITIONS.find((x) => x.hours === hours);
  if (e) window.dispatchEvent(new CustomEvent('thorp:ask', { detail: { q: e.ask } }));
};

function Editions({ current, onPick, className = '' }: { current?: number; onPick: (hours: number) => void; className?: string }) {
  return (
    <div className={`bseditions ${className}`} role="group" aria-label="the other editions">
      <span className="bseditionslabel">Edition</span>
      {EDITIONS.map((e) => (
        <Tip key={e.hours} label={`print the last ${e.label}`}><button type="button" className="bsedition" aria-pressed={current === e.hours}
          onClick={() => onPick(e.hours)}>{e.hours}<i>h</i></button></Tip>
      ))}
    </div>
  );
}

// ---- the parts ------------------------------------------------------------------------------------------------------------

/** A small woodcut galleon, in the ink: the mark of the masthead (drawn in line, so it takes any colour and any size). */
function ShipMark({ className = '' }: { className?: string }) {
  return (
    <svg className={`bsship ${className}`} viewBox="0 0 120 76" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 68q7-6 14 0t14 0 14 0 14 0 14 0 14 0 14 0 14 0" />
      <path d="M16 54h88l-9 12H27Z" fill="currentColor" fillOpacity=".12" />
      <path d="M92 54V45h12v9M18 54v-6h11v6M16 54 6 47" />
      <path d="M43 52V13M62 52V6M81 52V17" />
      <path d="M33 15q10 4 20 0v14q-10 4-20 0ZM33 31q10 4 20 0v12q-10 4-20 0Z" fill="currentColor" fillOpacity=".1" />
      <path d="M52 9q10 4 20 0v15q-10 4-20 0ZM52 26q10 4 20 0v14q-10 4-20 0Z" fill="currentColor" fillOpacity=".1" />
      <path d="M72 19q9 3 18 0v13q-9 3-18 0Z" fill="currentColor" fillOpacity=".1" />
      <path d="M62 6l13 3-13 3" fill="currentColor" />
    </svg>
  );
}

/** A story's picture, only while it loads: a failed one takes its frame with it, so nothing is left empty. */
function Pic({ src, className }: { src?: string; className: string }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) return null;
  return (
    <span className={`bspic ${className}`}>
      <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBad(true)} />
    </span>
  );
}

type Tier = 'lead' | 'major' | 'row' | 'brief';

function Story({ it, app, tier, snippet = false, isRead }: {
  it: NedKellyItem; app: NedKellyApp; tier: Tier; snippet?: boolean; isRead: (u?: string) => boolean;
}) {
  const outlet = outletOf(it);
  const by = bylineOf(it);
  const at = clockOf(it, app);
  const read = isRead(it.url);
  const hasPic = !!it.image && tier !== 'brief';
  return (
    <a className={`bsstory bs-${tier}${read ? ' read' : ''}${hasPic ? ' pictured' : ''}`} href={safeHref(it.url)} target="_blank" rel="noreferrer"
      onClick={() => markRead(it.url)} onAuxClick={() => markRead(it.url)}>
      {tier !== 'brief' ? <Pic src={it.image} className={`bspic-${tier}`} /> : null}
      <span className="bstext">
        <span className="bshead">{it.title}</span>
        <span className="bsmeta">
          <b>{outlet}</b>{by ? <> · {by}</> : null}{at ? <> · {at}</> : null}{read ? <span className="bsreadmark"> · read</span> : null}
        </span>
        {snippet && it.snippet ? <span className="bssnip">{it.snippet}</span> : null}
      </span>
    </a>
  );
}

/** A link to an outlet's front page is not a story (the feed sometimes returns one, titled "Breaking News, World News and Video
 *  from Al Jazeera"): the sheet prints articles only. */
const isArticle = (it: NedKellyItem): boolean => {
  try { return new URL(String(it.url)).pathname.replace(/\/+$/, '') !== ''; } catch { return true; }
};
const tidy = (app: NedKellyApp): NedKellyApp => ({ ...app, sections: app.sections.map((s) => ({ ...s, items: s.items.filter(isArticle) })) });

const totalOf = (app: NedKellyApp): number => app.sections.reduce((n, s) => n + s.items.length, 0);
const outletsOf = (app: NedKellyApp): number => new Set(app.sections.flatMap((s) => s.items.map(outletOf))).size;

/** The admission desk's figures in plain words: what was let through and what was held at the gangway, and why. */
function Admissions({ app }: { app: NedKellyApp }) {
  const a = (app.meta || {}).admission as { kept?: number; denied?: number; reasons?: Record<string, number> } | undefined;
  if (!a) return null;
  const reasons = Object.entries(a.reasons || {}).map(([why, n]) => `${n} ${why}`).join(', ');
  return (
    <span className="bsadmit">
      Passed the gangway: {a.kept ?? 0}. Turned away: {a.denied ?? 0}{reasons ? ` (${reasons})` : ''}.
    </span>
  );
}

// ---- the card, in the terminal --------------------------------------------------------------------------------------------

export function BroadsideCard({ app: given }: { app: NedKellyApp }) {
  const app = useMemo(() => tidy(given), [given]);
  const isRead = useRead();
  const [tab, setTab] = useState<string>(app.sections.find((s) => s.items.length)?.id ?? app.sections[0]?.id ?? 'global');
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const w = app.window;
  const total = totalOf(app);
  const line = datelineOf(app);

  if (app.declined) {
    return (
      <div className="bscard bsdeclined">
        <div className="bscardmast">
          <ShipMark />
          <div className="bscardtitle"><span className="bscardflag">The Broadside</span><span className="bscardline">No edition for that window</span></div>
        </div>
        <p className="bsnote">{app.note || 'The presses print the last 1, 4, 8, 16 or 24 hours.'} Ask for one of these:</p>
        <Editions onPick={printEdition} />
      </div>
    );
  }

  const active = app.sections.find((s) => s.id === tab) ?? app.sections[0];
  const lead = app.sections.flatMap((s) => s.items.slice(0, 3)).find((it) => it.image) ?? app.sections.find((s) => s.items.length)?.items[0];
  const items = (active?.items || []).filter((it) => it !== lead); // the lead is shown above, not twice

  return (
    <div className="bscard">
      <div className="bscardmast">
        <ShipMark />
        <div className="bscardtitle">
          <span className="bscardflag">The Broadside</span>
          <span className="bscardline">
            The last {w?.hours ?? ''} {w?.hours === 1 ? 'hour' : 'hours'}{line ? ` · ${line.time}` : w?.local ? ` · ${w.local}` : ''} · {total} {total === 1 ? 'story' : 'stories'}
          </span>
        </div>
        <button type="button" className="bsopen" ref={opener} onClick={() => setOpen(true)}>Read the paper<span aria-hidden="true"> ↗</span></button>
      </div>
      {lead ? (
        <div className="bscardlead"><Story it={lead} app={app} tier="major" isRead={isRead} /></div>
      ) : (
        <p className="bsnote">The presses are quiet: nothing on the approved list in this window. Try a longer edition.</p>
      )}
      {total ? (
        <Tabs value={tab} onValueChange={(v) => { if (v) setTab(v as typeof tab); }}>
          <TabsList className="bstabs" aria-label="the stories by section">
            {app.sections.map((s) => (
              <TabsTab key={s.id} value={s.id} data-state={s.id === tab ? 'active' : 'inactive'} className="bstab">
                {s.title}<span className="bscount">{s.items.length}</span>
              </TabsTab>
            ))}
          </TabsList>
        </Tabs>
      ) : null}
      {total ? (
        <div className="bslist">
          {items.length ? items.map((it, i) => <Story key={`${it.url}-${i}`} it={it} app={app} tier="row" isRead={isRead} />)
            : <div className="bsnone">nothing on the approved list for {active?.title?.toLowerCase()} in this window</div>}
        </div>
      ) : null}
      <div className="bscardfoot">No advertising · no quarter · <Admissions app={app} /></div>
      {open ? <BroadsidePaper app={app} onClose={() => { setOpen(false); requestAnimationFrame(() => opener.current?.focus({ preventScroll: true })); }} /> : null}
    </div>
  );
}

// ---- the sheet ------------------------------------------------------------------------------------------------------------

export function BroadsidePaper({ app: given, onClose }: { app: NedKellyApp; onClose: () => void }) {
  const app = useMemo(() => tidy(given), [given]);
  const isRead = useRead();
  const sheet = useRef<HTMLDivElement>(null);
  const mast = useRef<HTMLElement>(null);
  const [view, setView] = useState<string>(() => (typeof window !== 'undefined' && window.innerWidth < 760
    ? (app.sections.find((s) => s.items.length)?.id ?? 'all') : 'all'));
  const [compact, setCompact] = useState(false);
  const w = app.window;
  const total = totalOf(app);
  const line = datelineOf(app);
  const views = ['all', ...app.sections.map((s) => s.id)];

  // the bar carries the name once the masthead has scrolled away
  useEffect(() => {
    const m = mast.current; const root = sheet.current;
    if (!m || !root || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setCompact(!e.isIntersecting), { root, threshold: 0 });
    io.observe(m);
    return () => io.disconnect();
  }, []);

  const go = (id: string): void => { setView(id); sheet.current?.scrollTo({ top: 0 }); };
  const pick = (hours: number): void => { onClose(); printEdition(hours); };

  // Print: the sheet sits inside the terminal, which is fixed to the screen and does not print as a page, so a copy of the
  // sheet is put straight in the body for the print and taken out after it (broadside.css, ".bsprintroot")
  const print = (): void => {
    const root = sheet.current;
    if (!root) return;
    const copy = root.cloneNode(true) as HTMLElement;
    copy.removeAttribute('role');
    const holder = document.createElement('div');
    holder.className = 'bsprintroot';
    holder.appendChild(copy);
    document.body.appendChild(holder);
    document.body.classList.add('bsprinting');
    const done = (): void => { holder.remove(); document.body.classList.remove('bsprinting'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
  };

  // Escape, the focus trap and the page's scroll lock are the Modal's; the sheet's own keys are its pages and stories
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>): void => {
    const root = sheet.current;
    if (!root) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const n = Number(e.key);
    if (n >= 1 && n <= views.length) { e.preventDefault(); go(views[n - 1]); return; }
    if (e.key === 'j' || e.key === 'k') {
      const s = [...root.querySelectorAll<HTMLElement>('.bsstory')];
      if (!s.length) return;
      const at = s.indexOf(document.activeElement as HTMLElement);
      const next = s[Math.max(0, Math.min(s.length - 1, at + (e.key === 'j' ? 1 : -1)))];
      e.preventDefault();
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'center' });
    }
  };

  // the front page: the lead (a picture if one of the first three has one), then the top of each section beside it
  const front = useMemo(() => {
    const all = app.sections.flatMap((s) => s.items.map((it) => ({ it, sec: s.id })));
    const global = app.sections.find((s) => s.id === 'global')?.items ?? [];
    const lead = global.slice(0, 3).find((it) => it.image) ?? global[0] ?? all[0]?.it;
    const also: NedKellyItem[] = [];
    for (const s of app.sections) {
      const top = s.items.find((it) => it !== lead);
      if (top) also.push(top);
    }
    const shown = new Set<NedKellyItem>([...(lead ? [lead] : []), ...also]);
    return { lead, also, shown };
  }, [app]);

  const section = app.sections.find((s) => s.id === view);

  return (
    <Modal open onClose={onClose} veil="bsveil" className="broadside" ref={sheet} initialFocus="content" onKeyDown={onKeyDown}>
        <div className={`bsbar${compact ? ' compact' : ''}`}>
          <span className="bsbarname"><ShipMark />The Broadside</span>
          {/* ui-sdk's Tabs (10 December): the arrow keys move between the pages; 1-9 still turn to one (onKeyDown) */}
          <Tabs value={view} onValueChange={(v) => { if (v) go(v as typeof view); }}>
            <TabsList className="bstabs bsviews" aria-label="the sheet's pages">
              {views.map((id, i) => {
                const s = app.sections.find((x) => x.id === id);
                return (
                  <Tip key={id} label={`page ${i + 1}`}><TabsTab value={id} data-state={view === id ? 'active' : 'inactive'} className="bstab">
                    {s ? s.title : 'Front page'}<span className="bscount">{s ? s.items.length : total}</span>
                  </TabsTab></Tip>
                );
              })}
            </TabsList>
          </Tabs>
          <Editions current={w?.hours} onPick={pick} className="bsbareditions" />
          <Tip label="print this edition"><button type="button" className="bsicon" onClick={print} aria-label="print this edition">⎙</button></Tip>
          <Tip label="close (Esc)"><button type="button" className="bsicon" onClick={onClose} aria-label="close the Broadside">×</button></Tip>
        </div>

        <header className="bsmast" ref={mast}>
          <div className="bsflag">
            <ShipMark className="bsshipl" />
            <ModalTitle id="bstitle">The Broadside</ModalTitle>
            <ShipMark className="bsshipr" />
          </div>
          <div className="bsrule" aria-hidden="true"><i>❦</i></div>
          <div className="bsmotto">No advertising · no quarter</div>
          <div className="bsdateline">
            <span>Printed on Masaq’ Reach{line ? ` · ${line.day}` : ''}{line ? ` · ${line.time}` : ''}</span>
            <span>{line ? `No. ${line.no} · ` : ''}The last {w?.hours ?? ''} {w?.hours === 1 ? 'hour' : 'hours'} · {total} {total === 1 ? 'story' : 'stories'} from {outletsOf(app)} {outletsOf(app) === 1 ? 'outlet' : 'outlets'}</span>
          </div>
          <Editions current={w?.hours} onPick={pick} className="bsmasteditions" />
        </header>

        {!total ? (
          <div className="bsquiet">
            <ShipMark className="bsquietship" />
            <h3>The presses are quiet</h3>
            <p>Nothing on the approved list in the last {w?.hours ?? ''} {w?.hours === 1 ? 'hour' : 'hours'}. A longer edition may have more.</p>
            <Editions current={w?.hours} onPick={pick} />
          </div>
        ) : view === 'all' ? (
          <main className="bsmain">
            {front.lead ? (
              <section className={`bsfront${front.lead.image ? '' : ' textonly'}`} aria-label="the front page">
                <Story it={front.lead} app={app} tier="lead" snippet isRead={isRead} />
                {front.also.length ? (
                  <aside className="bsalso" aria-label="also on the front page">
                    <h3 className="bskicker">Also on the front</h3>
                    {front.also.map((it, i) => <Story key={`${it.url}-${i}`} it={it} app={app} tier="major" isRead={isRead} />)}
                  </aside>
                ) : null}
              </section>
            ) : null}
            <div className="bscols">
              {app.sections.map((s) => {
                const rest = s.items.filter((it) => !front.shown.has(it));
                return (
                  <section key={s.id} className="bscol" aria-label={s.title}>
                    <h3 className="bssecthead"><Tip label={`the ${s.title} page`}><button type="button" onClick={() => go(s.id)}>{s.title}<span aria-hidden="true"> →</span></button></Tip></h3>
                    {rest.map((it, i) => <Story key={`${it.url}-${i}`} it={it} app={app} tier={i < 2 ? 'row' : 'brief'} snippet={i < 2} isRead={isRead} />)}
                    {!rest.length ? <div className="bsnone">nothing more from the approved list</div> : null}
                  </section>
                );
              })}
            </div>
          </main>
        ) : section ? (
          <main className="bsmain bspage">
            <h3 className="bspagehead">{section.title}<span>{section.items.length} {section.items.length === 1 ? 'story' : 'stories'}</span></h3>
            {section.items.length ? (
              <div className="bspagegrid">
                {section.items.map((it, i) => <Story key={`${it.url}-${i}`} it={it} app={app} tier={i === 0 ? 'lead' : 'row'} snippet isRead={isRead} />)}
              </div>
            ) : (
              <div className="bsquiet bsquietsmall"><p>Nothing from the approved list for {section.title.toLowerCase()} in this window.</p><Editions current={w?.hours} onPick={pick} /></div>
            )}
          </main>
        ) : null}

        <footer className="bsfoot">
          <Admissions app={app} />
          {(app.meta || {}).stub ? <span className="bsadmit"> A specimen edition: no live feed behind it.</span> : null}
          <span className="bskeys">1–{views.length} pages · j k stories · Esc close</span>
        </footer>
    </Modal>
  );
}
