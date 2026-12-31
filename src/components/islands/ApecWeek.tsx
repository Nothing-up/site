// APEC's week in Shenzhen as a fresco on the APEC forum page (21 November, Justin: "a button which highlights that we
// have a chat terminal and that a user can use Ned Kelly to see what's been happening on the apec. It should use the
// intircacy of the sistene chapel attention to detail"). Laid out as the chapel's ceiling is (UI.md, "The carving":
// the chapel gives the programme, the kit gives the parts): the days as bays along the spine, the leaders' day the
// great bay, the voices either side as cards that turn, every line footnoted to its source. The ask opens the chat
// terminal on Ned Kelly with a question he can answer: an AI question and the report it reads (tested 21 November:
// on these he searches the kept report and quotes the line; he cannot yet say who met whom, so the page does not
// ask him that).
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { MessageSquareQuote, RotateCw, SquareTerminal, Undo2 } from 'lucide-react';
import { useApi } from '@/lib/useApi';
import { PUBLIC_EDITION } from '@/lib/edition';
import { InstrumentPlate } from '@/components/InstrumentPlate';
import WEEK from '@/data/forum-apec-week.json';
import ApecOutlook from './ApecOutlook';
import ForumHand from './ForumHand';
import '@/styles/apec-week.css';
import { Tip } from '@/components/ui/tooltip';

type Line = { text: string; src: string[] };
type Day = { num: string; date: string; title: string; lines: Line[] };
type Voice = { who: string; where: string; line: string; src: string[]; art?: string; figure?: string };
type ChatModel = { kind?: string; name?: string; available?: boolean; ship_key?: string };

const SRC_NUM: Record<string, number> = Object.fromEntries(WEEK.sources.map((s, i) => [s.key, i + 1]));

function Cites({ src }: { src: string[] }) {
  return (
    <sup className="aw-cite">
      {src.map((k, i) => (
        <Tip key={k} label={WEEK.sources[SRC_NUM[k] - 1]?.label}><a href={`#aw-src-${k}`}>{i ? ',' : ''}{SRC_NUM[k]}</a></Tip>
      ))}
    </sup>
  );
}

function Panel({ day, great = false, children }: { day: Day; great?: boolean; children?: ReactNode }) {
  return (
    <section className={`aw-panel ${great ? 'aw-great bay' : 'bay fine'}`} aria-labelledby={`aw-day-${day.num}`}>
      <header className="aw-panelhead">
        <span className="aw-num" aria-hidden="true">{day.num}</span>
        <span className="aw-date">{day.date}</span>
        <h3 id={`aw-day-${day.num}`}>{day.title}</h3>
      </header>
      <ol className="aw-lines">
        {day.lines.map((l) => <li key={l.text}>{l.text}<Cites src={l.src} /></li>)}
      </ol>
      {children}
    </section>
  );
}

/** A voice as a card that turns, as the home page's cards do (21 November, Justin: "leaders quotes need to be
 *  spinnable cards, like how the cards on the homepage work"). The front is the leader drawn as a figure of Drake's
 *  age from the same shore (never the leader's likeness) over the name; the back is the leader's words, footnoted,
 *  and whom the plate draws. A click, Enter or Space turns it; the back's "Turn back" (or a click on its ground)
 *  turns it home, and focus follows the face that is showing. */
function VoiceCard({ v }: { v: Voice }) {
  const [flipped, setFlipped] = useState(false);
  const front = useRef<HTMLDivElement>(null);
  const backBtn = useRef<HTMLButtonElement>(null);
  const backId = `aw-voice-${v.art || v.who.replace(/\W+/g, '-')}`;
  const open = (): void => { setFlipped(true); requestAnimationFrame(() => backBtn.current?.focus()); };
  const close = (): void => { setFlipped(false); requestAnimationFrame(() => front.current?.focus()); };
  const onKey = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
  };
  return (
    <article className={`aw-voice bay fine field${flipped ? ' flipped' : ''}`} aria-label={`${v.who}, ${v.where}`}>
      <div className="aw-flip">
        <div
          ref={front}
          className="aw-face aw-front"
          role="button"
          tabIndex={0}
          aria-expanded={flipped}
          aria-controls={backId}
          aria-label={`${v.who}: turn the card to read his words`}
          inert={flipped}
          onClick={open}
          onKeyDown={onKey}
        >
          <div className="aw-plate">
            <InstrumentPlate
              variant="meeting"
              seed={v.art || v.who}
              kicker="APEC · VOICE"
              code="2026"
              title={v.who}
              subtitle={v.where}
            />
          </div>
          <div className="aw-voicename">
            <b>{v.who}</b>
            <span>{v.where}</span>
            <span className="aw-flipmark" aria-hidden="true" title="Click to turn the card"><RotateCw /></span>
          </div>
        </div>
        <div className="aw-face aw-back" id={backId} inert={!flipped} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div className="aw-backhead">
            <b>{v.who}</b>
            <button ref={backBtn} type="button" className="aw-flipback" onClick={close} aria-label={`Turn ${v.who}'s card back to the front`}>
              <Undo2 aria-hidden="true" /> Turn back
            </button>
          </div>
          <blockquote>{v.line}<Cites src={v.src} /></blockquote>
          {v.figure ? <span className="aw-figure">The plate: {v.figure}.</span> : null}
        </div>
      </div>
    </article>
  );
}

/** Open the chat terminal on Ned Kelly with the question written in, ready to send (ChatConsole's `thorp:chat`). */
const ask = (model: string, q: string): void => {
  window.dispatchEvent(new CustomEvent('thorp:chat', { detail: { model, ask: q } }));
};

export default function ApecWeek() {
  // Ned Kelly is whichever Nothing Up ship the terminal lists under that name (the 100M flagship from 18 December 2026;
  // the old 400k and 7m class is retired, so a ship of theirs the server still lists is passed over): read from the
  // list, never written into the page, so the next leg takes his place without an edit. None listed (the public
  // copy, or a visitor whose terminal does not carry him): the fresco stands and the ask is not offered.
  const models = useApi<ChatModel[] | { models: ChatModel[] }>('/api/chat/models', 0, !PUBLIC_EDITION);
  const list = Array.isArray(models.data) ? models.data : models.data?.models || [];
  const ned = list.find((m) => m.kind === 'thorp' && m.available && /ned kelly/i.test(m.name || '') && !/\b(400k|300k|6m|7m|9m)\b/i.test(`${m.name || ''} ${m.ship_key || ''}`));
  const nedKey = ned?.ship_key ? `ship:${ned.ship_key}` : '';
  const voices = WEEK.voices as Voice[];
  const half = Math.ceil(voices.length / 2);

  return (
    <article className="aw bay pad" aria-labelledby="aw-title">
      <header className="aw-head">
        <span className="aw-kicker smallcaps">{WEEK.dates}</span>
        <h2 id="aw-title">{WEEK.title}</h2>
        <p className="aw-lede">{WEEK.lede}</p>
        <hr className="scalerule aw-rule" />
      </header>

      {/* the place (21 November, Justin: "for the conference we should have an image of the location for shenzen") */}
      <figure className="aw-place bay">
        <InstrumentPlate
          variant="meeting"
          seed={WEEK.plate.art}
          kicker="APEC · SUMMIT"
          code="2026"
          title="Shenzhen"
          subtitle="Leaders' Week · Nov 2026"
        />
        <figcaption>{WEEK.plate.caption}<Cites src={WEEK.plate.src} /></figcaption>
      </figure>

      <div className="aw-vault">
        <div className="aw-side aw-left" role="group" aria-label="the voices">
          {voices.slice(0, half).map((v) => <VoiceCard key={v.who} v={v} />)}
        </div>
        <div className="aw-spine">
          <div className="aw-days">{(WEEK.days as Day[]).map((d) => <Panel key={d.num} day={d} />)}</div>
          <Panel day={WEEK.summit as Day} great>
            {/* the document the day adopted, and the AI plan it commends, each weighed (21 November) */}
            <div className="aw-outlook"><ApecOutlook doc="outlook" /><ApecOutlook doc="aiInitiative" /></div>
          </Panel>
        </div>
        <div className="aw-side aw-right" role="group" aria-label="the voices">
          {voices.slice(half).map((v) => <VoiceCard key={v.who} v={v} />)}
        </div>
      </div>

      {nedKey ? (
        <div className="aw-ask">
          <button type="button" className="aw-askmain" onClick={() => ask(nedKey, WEEK.ask.questions[0].q)}>
            <SquareTerminal aria-hidden="true" />
            <span>
              <b>Ask Ned Kelly about the week</b>
              <small>opens the chat terminal with the question written in</small>
            </span>
          </button>
          <p className="aw-asklead">{WEEK.ask.lead}</p>
          <div className="aw-askchips" role="group" aria-label="questions Ned Kelly can answer">
            {WEEK.ask.questions.map((x) => (
              <button key={x.label} type="button" className="aw-chip" onClick={() => ask(nedKey, x.q)}>
                <MessageSquareQuote aria-hidden="true" />{x.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <footer className="aw-sources">
        <span className="aw-sourceshead">The sources, read 21 November 2026</span>
        <ol>
          {WEEK.sources.map((s) => (
            <li key={s.key} id={`aw-src-${s.key}`}><a href={s.href} target="_blank" rel="noreferrer">{s.label}</a></li>
          ))}
        </ol>
      </footer>
    </article>
  );
}

/** The overview's door to the latest meeting (21 November): the Shenzhen plate, what the meeting view holds, and the way in. */
export function ApecLatest({ href }: { href: string }) {
  const L = WEEK.latest;
  return (
    <a className="aw-latest bay field" href={href}>
      <span className="aw-latestplate">
        <InstrumentPlate variant="meeting" seed={WEEK.plate.art} kicker="APEC" code="2026" compact />
      </span>
      <span className="aw-latestbody">
        <span className="smallcaps aw-latestkicker">{L.kicker}</span>
        <b>{L.title}</b>
        <span className="aw-latesttext">{L.text}</span>
        <span className="aw-latestgo">Open the meetings →</span>
      </span>
    </a>
  );
}

/** The meeting before Shenzhen (21 November, Justin: "can you add to APEC something about Korea's Asia-Pacific AI
 *  Center"): Gyeongju 2025, where the AI Initiative was adopted under Korea's lead and Korea's Center welcomed. The
 *  footnotes are the fresco's, above it on the same view. */
export function ApecGyeongju() {
  const G = WEEK.gyeongju;
  return (
    <article className="aw aw-gyeongju bay pad" aria-labelledby="aw-gy-title">
      <header className="aw-head">
        <span className="aw-kicker smallcaps">{G.kicker}</span>
        <h2 id="aw-gy-title">{G.title}</h2>
        <p className="aw-lede">{G.lede}</p>
        <hr className="scalerule aw-rule" />
      </header>
      <div className="aw-gyrow">
        <figure className="aw-place aw-gyplate bay">
          <InstrumentPlate
            variant="meeting"
            seed={G.plate.art}
            kicker="APEC · SUMMIT"
            code="2025"
            title="Gyeongju"
          />
          <figcaption>{G.plate.caption}</figcaption>
        </figure>
        <section className="aw-panel aw-center bay fine" aria-labelledby="aw-center-title">
          <header className="aw-panelhead">
            <span className="aw-num" aria-hidden="true">✦</span>
            <span className="aw-date">Korea, self-funded and independently run</span>
            <h3 id="aw-center-title">{G.center.title}</h3>
          </header>
          <ol className="aw-lines">
            {G.center.lines.map((l) => <li key={l.text}>{l.text}{l.src.length ? <Cites src={l.src} /> : null}</li>)}
          </ol>
          <div className="aw-outlook"><ApecOutlook doc="aiInitiative" /></div>
        </section>
      </div>
      {/* the leaders' meeting itself (21 November, the five years back): its theme, what it did, what it adopted */}
      {G.meeting ? (
        <section className="aw-panel aw-gymeeting bay fine" aria-labelledby="aw-gym-title">
          <header className="aw-panelhead">
            <span className="aw-num" aria-hidden="true">✦</span>
            <span className="aw-date">{G.theme}</span>
            <h3 id="aw-gym-title">{G.meeting.title}</h3>
          </header>
          <ol className="aw-lines aw-twocol">
            {G.meeting.lines.map((l) => <li key={l.text}>{l.text}{l.src.length ? <Cites src={l.src} /> : null}</li>)}
          </ol>
          <p className="aw-pastdocs">
            <span className="smallcaps">Adopted</span>{' '}
            {G.meeting.documents.map((x, i) => <span key={x.name}>{i ? ' · ' : ''}<a href={x.href} target="_blank" rel="noreferrer">{x.name}</a></span>)}
          </p>
        </section>
      ) : null}
    </article>
  );
}

type PastLine = { text: string; src: string[] };
type PastMeeting = { year: number; kicker: string; title: string; theme?: string; mode?: string; art?: string; documents?: { name: string; href: string }[]; lines: PastLine[]; pandemic?: boolean };
// the pandemic years (21 November, Justin: "make the covid pandemic a key theme in the art work and the styel for those
// meetings"): a meeting held while the WHO's COVID-19 emergency stood carries a mark, a muted plate and a cordoned frame
const PANDEMIC = (WEEK as { pandemic?: { mark: string; note: string; src: string[] } }).pandemic;

/** One earlier meeting (2021 to 2024): its city on the same ocean, what it did on AI and the digital economy, what it
 *  adopted. Footnotes resolve to the fresco's list, which the Meetings view keeps on the page for every year. */
function PastCard({ m }: { m: PastMeeting }) {
  return (
    <article className={`aw-pastcard bay fine${m.pandemic ? ' pandemic' : ''}`} aria-labelledby={`aw-past-${m.year}`}>
      <figure className="aw-pastplate">
        <InstrumentPlate
          variant="meeting"
          seed={m.art || `apec-${m.year}`}
          kicker="APEC · SUMMIT"
          code={String(m.year)}
          title={m.title}
          pandemic={Boolean(m.pandemic)}
        />
      </figure>
      <div className="aw-pastbody">
        <span className="aw-kicker smallcaps">{m.kicker}</span>
        {m.pandemic && PANDEMIC ? <span className="aw-pandemic">{PANDEMIC.mark}: {PANDEMIC.note}<Cites src={PANDEMIC.src} /></span> : null}
        <h3 id={`aw-past-${m.year}`}>{m.title}</h3>
        {m.theme ? <p className="aw-pasttheme">{m.theme}</p> : null}
        <ol className="aw-lines">
          {m.lines.map((l) => <li key={l.text}>{l.text}{l.src.length ? <Cites src={l.src} /> : null}</li>)}
        </ol>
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

/** APEC's Meetings view (21 November, Justin: "http://localhost:4321/orbitals/masaq/forum/apec/meetings should also
 *  use the card display accordian navigable via year the meeting was held"): the six meetings from 2021 to 2026 as a
 *  hand of cards in the order they were held, with a strip of years above it; the card in front is the one meeting
 *  open below, the rest closed, as an accordion. The year is the address's fragment (#2024), so a year can be linked. */
export function ApecMeetings() {
  const past = ((WEEK as { past?: PastMeeting[] }).past || []).filter((m) => m.year < 2025);
  const G = WEEK.gyeongju;
  const meetings: { year: number; city: string; theme: string; art: string; pandemic?: boolean }[] = [
    ...[...past].sort((x, y) => x.year - y.year).map((m) => ({ year: m.year, city: m.title, theme: m.theme || '', art: m.art || '', pandemic: m.pandemic })),
    { year: 2025, city: 'Gyeongju', theme: (G as { theme?: string }).theme || '', art: G.plate.art },
    { year: 2026, city: 'Shenzhen', theme: 'Building an Asia-Pacific Community to Prosper Together', art: WEEK.plate.art },
  ];
  const years = meetings.map((m) => String(m.year));
  const latest = years[years.length - 1];
  const [year, setYearState] = useState<string>(latest);
  useEffect(() => {
    const read = (): void => { const h = decodeURIComponent(location.hash.slice(1)); if (years.includes(h)) setYearState(h); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const setYear = (y: string): void => {
    setYearState(y);
    const hash = y === latest ? '' : `#${y}`;
    if (location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash);
  };
  const open = Number(year);
  return (
    <div className="aw-meetings">
      <div className="aw-years" role="group" aria-label="APEC's meetings by year">
        {meetings.map((m) => (
          <button key={m.year} type="button" className={`aw-year${String(m.year) === year ? ' on' : ''}`} aria-pressed={String(m.year) === year} onClick={() => setYear(String(m.year))}>
            <b>{m.year}</b><span>{m.city}</span>{m.pandemic ? <i className="aw-yearmark" title="Held in the pandemic" aria-label="held in the pandemic" /> : null}
          </button>
        ))}
      </div>
      <ForumHand
        inOrder
        label="APEC's meetings, as a hand of cards"
        active={year}
        onActive={setYear}
        featured={latest}
        featuredNote="Just met"
        cards={meetings.map((m) => ({
          key: String(m.year),
          name: `${m.year} · ${m.city}`,
          mark: m.pandemic && PANDEMIC ? PANDEMIC.mark : undefined,
          node: (
            <div className={`mtgcard bay fine${m.pandemic ? ' pandemic' : ''}`}>
              <InstrumentPlate
                variant="meeting"
                seed={m.art || `apec-${m.year}`}
                kicker="APEC"
                code={String(m.year)}
                pandemic={Boolean(m.pandemic)}
              />
              <div className="mtgshade" aria-hidden="true" />
              <div className="mtgbody">
                <span className="mtgyear">{m.year}</span>
                <b>{m.city}</b>
                {m.theme ? <span className="mtgtheme">{m.theme}</span> : null}
              </div>
            </div>
          ),
        }))}
      />
      <div className="aw-meetingopen" aria-live="polite">
        {open === 2026 ? <ApecWeek /> : open === 2025 ? <ApecGyeongju /> : (() => {
          const m = past.find((x) => x.year === open);
          return m ? <PastCard m={m} /> : null;
        })()}
        {/* Shenzhen's fresco carries the list its marks open; the other years carry the same list here */}
        {open !== 2026 ? (
          <footer className="aw-sources aw-sourcesalone">
            <span className="aw-sourceshead">The sources, read 21 November 2026</span>
            <ol>
              {WEEK.sources.map((x) => (
                <li key={x.key} id={`aw-src-${x.key}`}><a href={x.href} target="_blank" rel="noreferrer">{x.label}</a></li>
              ))}
            </ol>
          </footer>
        ) : null}
      </div>
    </div>
  );
}
