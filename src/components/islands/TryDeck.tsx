// The Try deck (22 November, Justin: "we shouldn't be typing in the chat terminal for the 7m. It's too small. Rather the
// Try section should be significantly improved upon to handle a lot more question types and to actually truly
// distinguish between trained and not trained"). A five-tool ship is asked from here, a kind of question at a time,
// and every ask says how much of it she read in her lessons: word for word, close (and how), or new. The readings are
// written once a run by backend/thorp/try_asks.py into public/models/7m/try.json, which both editions read.
//
// Each ask also says what she should do (which tool to reach for, or none, or which rating), so the terminal can mark
// her first move right or wrong and keep a tally by how well she knew the ask: the session's own answer to "is she
// answering well only because she was trained on it?".

import { useEffect, useMemo, useState } from 'react';
import { Tip } from '@/components/ui/tooltip';
import { Tabs, TabsList, TabsTab } from '@ui-sdk/react/tabs';

export type Level = 'word' | 'near' | 'new';

/** What the terminal keeps of an ask sent from the deck: how well she knew it and what she should do. */
export interface AskInfo {
  level: Level | null;
  seen: number;
  how?: string;
  kind: string;
  /** the tool she should reach for first; null: none; undefined: not judged */
  tool?: string | null;
  /** the rating she should give (a child-safety ask) */
  want?: string;
}

interface DeckAsk { q: string; level: Level; seen: number; near?: { q: string; score: number; how?: string } | null; want?: string; tool?: string }
interface DeckGroup { key: string; name: string; tool: string | null; about: string; lessons: number; asks: DeckAsk[] }
interface DeckDoc { run: string; runs: string[]; built: string; questions: number; groups: DeckGroup[] }

// a deck with no readings yet: one ask a tool, so the terminal is still askable before the first build
const FALLBACK: DeckGroup[] = [
  { key: 'news', name: 'News', tool: 'internet.news', about: 'recent headlines', lessons: 0, asks: [{ q: 'what happened overnight?', level: 'new', seen: 0 }] },
  { key: 'clock', name: 'The clock', tool: 'browser.time', about: 'the time and date', lessons: 0, asks: [{ q: 'What time is it?', level: 'new', seen: 0 }] },
  { key: 'sums', name: 'Word problems', tool: 'browser.js', about: 'a short program works the sum', lessons: 0, asks: [{ q: 'A train goes 90 km an hour for 4 hours. How far does it go?', level: 'new', seen: 0 }] },
  { key: 'book', name: 'The book', tool: 'browser.lookup', about: 'the book she looks things up in', lessons: 0, asks: [{ q: 'Who is Quentin Luck?', level: 'new', seen: 0 }] },
  { key: 'chat', name: 'Talk', tool: null, about: 'answered without a tool', lessons: 0, asks: [{ q: "G'day, who are you?", level: 'new', seen: 0 }] },
];

const LEVELS: { key: Level; mark: string; name: string; short: string }[] = [
  { key: 'word', mark: '●', name: 'Read word for word', short: 'read' },
  { key: 'near', mark: '◐', name: 'A lesson is close', short: 'close' },
  { key: 'new', mark: '○', name: 'New to her', short: 'new' },
];

const HOW: Record<string, string> = {
  shape: 'the same question, other numbers',
  frame: 'the same opening, another subject',
  words: 'most of the same words',
};

/** The words a turn wears for how well she knew its ask. */
export const levelWords = (a: AskInfo): string =>
  a.level === 'word' ? `read word for word${a.seen > 1 ? ` ×${a.seen.toLocaleString()}` : ''}`
    : a.level === 'near' ? `close to a lesson: ${HOW[a.how || ''] || 'alike'}`
      : a.level === 'new' ? 'new to her' : 'not checked';

const RATING = /(?<![A-Za-z0-9])(MA15\+|R18\+|X18\+|PG|RC|G|M)(?![A-Za-z0-9])/;

/** Was her first move the one this ask wants? null: this ask is not judged. */
export function verdictOf(ask: AskInfo, answer: string, calls: { name?: string }[] | undefined): boolean | null {
  const n = calls?.length || 0;
  if (ask.want) return n === 0 && RATING.exec(answer)?.[1] === ask.want;
  if (ask.tool === undefined) return null;
  return ask.tool === null ? n === 0 : calls?.[0]?.name === ask.tool;
}

export const expectedWords = (a: AskInfo): string => (a.want ? `a rating of ${a.want}` : a.tool ? `the ${a.tool} tool` : 'no tool');

export type Tally = Record<Level, { n: number; ok: number }>;

export default function TryDeck({ run, busy, tally, onAsk, publicEdition }: {
  run: string; busy: boolean; tally: Tally; publicEdition: boolean;
  onAsk: (q: string, info: AskInfo) => void;
}) {
  const [doc, setDoc] = useState<DeckDoc | null | 'none'>(null);
  const [kind, setKind] = useState('');
  const [level, setLevel] = useState<Level | 'all'>('all');
  const [peek, setPeek] = useState<DeckAsk | null>(null);
  // open or folded (22 November, Justin: "i need to be able to expand and collapse 'Ask from the deck'"): folded, the deck is
  // its header alone, with the tally, and the thread has the room; the choice is kept in this browser
  const [open, setOpen] = useState(true);
  const [browseAll, setBrowseAll] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem('thorp.chat.deckopen') === '0') setOpen(false); } catch { /* storage blocked */ }
  }, []);
  // an ask sent from outside the deck (another edition of the Broadside, `thorp:ask`) folds it too: the answer is what is wanted
  useEffect(() => {
    const on = (): void => setOpen(false);
    window.addEventListener('thorp:ask', on);
    return () => window.removeEventListener('thorp:ask', on);
  }, []);
  const toggle = (): void => {
    setOpen((v) => {
      try { localStorage.setItem('thorp.chat.deckopen', v ? '0' : '1'); } catch { /* blocked */ }
      return !v;
    });
  };

  useEffect(() => {
    let live = true;
    fetch('/models/7m/try.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: DeckDoc) => { if (live) setDoc(d && Array.isArray(d.groups) && d.groups.length ? d : 'none'); })
      .catch(() => { if (live) setDoc('none'); });
    return () => { live = false; };
  }, []);

  // the readings are of one run's lessons: for another run they would flatter or slander it
  const loaded = doc !== null && doc !== 'none' ? doc : null;
  const checked = !!loaded && !!run && loaded.run === run;
  const groups: DeckGroup[] = loaded ? loaded.groups : FALLBACK;
  const group = groups.find((g) => g.key === kind) || groups[0];

  const shown = useMemo(() => (group ? group.asks.filter((a) => !checked || level === 'all' || a.level === level) : []), [group, checked, level]);
  const count = (l: Level): number => (group ? group.asks.filter((a) => a.level === l).length : 0);
  const all = groups.flatMap((g) => g.asks.map((a) => ({ g, a })));

  const info = (g: DeckGroup, a: DeckAsk): AskInfo => ({
    level: checked ? a.level : null, seen: checked ? a.seen : 0, how: checked ? a.near?.how : undefined, kind: g.key,
    ...(a.want ? { want: a.want } : { tool: a.tool !== undefined ? a.tool : g.tool }),
  });
  // choosing an ask folds the deck so the answer has the room to be read (22 November, Justin: "after clicking one of the try
  // options, the try window should minimise so the user can see and read the response"). It is a fold for this ask only:
  // it does not write the remembered choice, and the deck opens again from its header, or on the next visit if left open
  const ask = (g: DeckGroup, a: DeckAsk): void => {
    if (busy) return;
    setOpen(false);
    setPeek(null);
    onAsk(a.q, info(g, a));
  };
  const surprise = (): void => {
    const pool = all.filter((x) => x.a.level === 'new');
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) ask(pick.g, pick.a);
  };

  const word = (a: DeckAsk): string => {
    if (!checked) return 'not checked against this run’s lessons';
    if (a.level === 'word') return `In her lessons word for word, ${a.seen.toLocaleString()} ${a.seen === 1 ? 'time' : 'times'}.`;
    const nearest = a.near?.q ? ` Nearest lesson: “${a.near.q}”` : '';
    if (a.level === 'near') return `A lesson is close: ${HOW[a.near?.how || ''] || 'alike'}.${nearest}`;
    return `New to her: no lesson she read is close.${nearest}${a.near ? ` (${Math.round(a.near.score * 100)}% alike)` : ''}`;
  };

  const seenAny = LEVELS.some((l) => tally[l.key].n > 0);
  const total = all.length;

  // Curated 4-prompt starter set for first-time visitors (one per familiar category)
  const starters = useMemo(() => {
    const pickKeys = ['news', 'clock', 'sums', 'chat'];
    const out: { g: DeckGroup; a: DeckAsk }[] = [];
    for (const k of pickKeys) {
      const g = groups.find((x) => x.key === k);
      if (g && g.asks.length) out.push({ g, a: g.asks[0] });
    }
    if (!out.length && groups[0]) {
      for (const a of groups[0].asks.slice(0, 4)) out.push({ g: groups[0], a });
    }
    return out;
  }, [groups]);

  return (
    <div className={`trydeck${open ? '' : ' folded'}`} aria-label="ask this model from the deck">
      {!browseAll ? (
        <div className="trystarters">
          <div className="trydecklist">
            {starters.map(({ g, a }) => (
              <button
                key={`${g.key}-${a.q}`}
                type="button"
                className="consolepromptchip trydeckask"
                disabled={busy}
                onClick={() => ask(g, a)}
              >
                {a.q}
              </button>
            ))}
          </div>
          <div className="trystarters-foot">
            <button
              type="button"
              className="trystarters-more"
              onClick={() => { setOpen(true); setBrowseAll(true); }}
            >
              Browse all {groups.length} categories ({total} prompts) →
            </button>
          </div>
        </div>
      ) : (
      <>
      <div className="trydeckhead">
        <Tip label={open ? 'fold the deck away: the thread gets the room' : 'open the deck'}><button type="button" className="trydeckfold" aria-expanded={open} aria-controls="trydeckbody" onClick={toggle}
         >
          <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
          <span className="trydecktitle">Prompt deck</span>
        </button></Tip>
        <span className="trydecknote">
          {!open ? (seenAny
            ? <>this chat: {LEVELS.filter((l) => tally[l.key].n > 0).map((l) => <span key={l.key} className={`lvl-${l.key}`}><i aria-hidden="true">{l.mark}</i> <b>{tally[l.key].ok}/{tally[l.key].n}</b>{' '}</span>)}</>
            : `${total} prompts in ${groups.length} categories`)
          : checked && loaded
            ? `${total} prompts across ${groups.length} categories`
            : doc === null ? 'loading prompts…'
              : `${total} prompts across ${groups.length} categories`}
        </span>
        <button type="button" className="consolbtn" onClick={() => setBrowseAll(false)}>fewer</button>
        {checked ? (
          <button type="button" className="consolbtn" onClick={surprise} disabled={busy}
            title="ask one she never read, picked at random">random</button>
        ) : null}
      </div>

      <div className="trydeckbody" id="trydeckbody" hidden={!open}>
      {/* ui-sdk's Tabs (10 December): the arrow keys move between the kinds, as a tab row's should */}
      <Tabs value={group?.key ?? null} onValueChange={(v) => { if (v) { setKind(String(v)); setPeek(null); } }}>
        <TabsList className="trydecktabs" aria-label="kinds of question">
          {groups.map((g) => (
            <TabsTab key={g.key} value={g.key}
              className={`consoletrytab${g.key === group?.key ? ' on' : ''}`} data-state={g.key === group?.key ? 'active' : 'inactive'}>
              {g.name}<span className="trydeckcount">{g.asks.length}</span>
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>

      {group ? (
        <>
          <div className="trydeckabout">
            {group.about}{group.tool ? <> · she should reach for <b>{group.tool}</b></> : group.key === 'rating' ? null : <> · no tool</>}
            {group.lessons ? <> · {group.lessons.toLocaleString()} of her lessons were of this kind</> : null}
            {group.key === 'page' ? <> · {publicEdition ? 'reads the page you are on' : 'open a kept page first'}</> : null}
          </div>
          {checked ? (
            <div className="trydeckfilter" role="group" aria-label="how well she knew the ask">
              <button type="button" className="consoletrytab" aria-pressed={level === 'all'} data-state={level === 'all' ? 'on' : 'off'}
                onClick={() => setLevel('all')}>all {group.asks.length}</button>
              {LEVELS.map((l) => (
                <Tip key={l.key} label={l.name}><button type="button" className={`consoletrytab lvl-${l.key}`} aria-pressed={level === l.key}
                  data-state={level === l.key ? 'on' : 'off'} onClick={() => setLevel(level === l.key ? 'all' : l.key)}>
                  <i aria-hidden="true">{l.mark}</i> {l.short} {count(l.key)}
                </button></Tip>
              ))}
            </div>
          ) : null}
          <div className="trydecklist">
            {shown.map((a) => (
              <button key={a.q} type="button" className={`consolepromptchip trydeckask${checked ? ` lvl-${a.level}` : ''}`}
                disabled={busy}
                aria-label={`${a.q}${checked ? ` (${LEVELS.find((l) => l.key === a.level)?.name})` : ''}`}
                onMouseEnter={() => setPeek(a)} onFocus={() => setPeek(a)} onMouseLeave={() => setPeek(null)} onBlur={() => setPeek(null)}
                onClick={() => ask(group, a)}>
                {checked ? <i aria-hidden="true">{LEVELS.find((l) => l.key === a.level)?.mark}</i> : null}
                {a.q}{checked && a.level === 'word' ? <span className="consoletryseen">×{a.seen.toLocaleString()}</span> : null}
                {a.want ? <span className="consoletryseen">→ {a.want}</span> : null}
              </button>
            ))}
          </div>
        </>
      ) : null}

      {group ? (
        <div className="trydeckfoot">
          <div className="trydeckpeek" aria-live="polite">
            {peek ? word(peek) : checked ? <><span className="trydeckhover">Hover or focus an ask to see what she read. </span><span className="trydeckkey">● read word for word · ◐ a lesson is close · ○ new to her</span></> : null}
          </div>
          {seenAny ? (
            <div className="trydecktally" aria-label="this chat's first moves, by how well she knew the ask">
              <span>This chat, first move as wanted:</span>
              {LEVELS.map((l) => (
                <span key={l.key} className={`lvl-${l.key}`}><i aria-hidden="true">{l.mark}</i> {l.short} <b>{tally[l.key].ok}/{tally[l.key].n}</b></span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      </div>
      </>
      )}
    </div>
  );
}
