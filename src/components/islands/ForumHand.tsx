// The forums as a hand of cards on the Masaq' Reach landing (21 November, Justin: "these cards should be
// representated like a deck of cards but with APEC highlighted and then the user can scroll the cards in their hand
// left or right"). The card in front is centred and lit; the rest fan out behind it to either side, each a little
// lower and turned a little further, as cards held in a hand. The hand moves card by card: the arrows either side,
// the arrow keys, a sideways scroll of a trackpad or wheel, a swipe, or a click on a card behind brings it to the
// front. Only the front card is live (its turn and its door work as before); the others are pictures until chosen.
// The featured forum (APEC, which has just met) is dealt to the front and keeps a brass mark wherever it sits.
// It moves only when asked: nothing shifts under a hover, and with reduced motion the cards jump, not glide. A drag
// holds the hand and the cards follow it (22 November, the snap).
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import '@/styles/forum-hand.css';

export interface HandCard { key: string; name: string; node: ReactNode; /** a mark of its own over the card (e.g. a meeting held in the pandemic) */ mark?: string }

const SHOWN = 4; // cards visible to each side of the front one

/** Deal the hand from its middle: the featured card (else the first) in the centre, then the rest in their order,
 *  alternately to its right and its left, so the biggest forums sit nearest the front and the fan opens both ways. */
function deal(cards: HandCard[], featured?: string): HandCard[] {
  const lead = cards.find((c) => c.key === featured) || cards[0];
  const rest = cards.filter((c) => c !== lead);
  const right: HandCard[] = [];
  const left: HandCard[] = [];
  rest.forEach((c, i) => (i % 2 === 0 ? right : left).push(c));
  return [...left.reverse(), lead, ...right].filter(Boolean);
}

export default function ForumHand({ cards: given, featured, featuredNote, inOrder = false, active, onActive, label = 'the forums, as a hand of cards' }: {
  cards: HandCard[]; featured?: string; featuredNote?: string;
  /** keep the cards in the order given (a run of years) rather than dealing from the middle */
  inOrder?: boolean;
  /** the front card, held by the page (the Meetings view's year), and told when it changes */
  active?: string; onActive?: (key: string) => void; label?: string;
}) {
  const cards = inOrder ? given : deal(given, featured);
  const start = Math.max(0, cards.findIndex((c) => c.key === (active || featured || given[0]?.key)));
  const [frontState, setFrontState] = useState(start);
  const n = cards.length;
  // held by the page when it passes `active`; the hand's own otherwise
  const front = active ? Math.max(0, cards.findIndex((c) => c.key === active)) : frontState;
  const setFront = useCallback((next: number | ((f: number) => number)) => {
    const to = typeof next === 'function' ? next(front) : next;
    if (onActive && cards[to]) onActive(cards[to].key);
    if (!active) setFrontState(to);
  }, [front, onActive, active, cards]);
  const go = useCallback((to: number) => setFront(Math.max(0, Math.min(n - 1, to))), [n, setFront]);

  // A sideways scroll moves the hand as far as the gesture goes (22 November, the snap): every 60px of travel is a card,
  // so a flick of a trackpad deals through several and a nudge moves one. It used to take one card and then lock for
  // 320ms, which ate the rest of the gesture.
  const table = useRef<HTMLDivElement>(null);
  const wheelAcc = useRef(0);
  const wheelIdle = useRef(0);
  useEffect(() => {
    const el = table.current;
    if (!el) return;
    const onWheel = (e: WheelEvent): void => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (!dx) return; // an upright scroll is the page's
      e.preventDefault();
      window.clearTimeout(wheelIdle.current);
      wheelIdle.current = window.setTimeout(() => { wheelAcc.current = 0; }, 160);
      wheelAcc.current += dx;
      const steps = Math.trunc(wheelAcc.current / 60);
      if (!steps) return;
      wheelAcc.current -= steps * 60;
      setFront((f) => Math.max(0, Math.min(n - 1, f + steps)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => { el.removeEventListener('wheel', onWheel); window.clearTimeout(wheelIdle.current); };
  }, [n, setFront]);

  // A drag holds the hand (22 November, the snap): the cards follow the finger as it moves, stretch against the end of
  // the hand, and on release snap to the nearest card, or to the next one along if the drag was a flick past 40px. The
  // drag is written straight onto the table (--drag), not through React, so a move costs a style change, not a render.
  // The click that ends a drag is swallowed, so letting go over a card behind does not also choose it.
  const down = useRef<{ x: number; y: number; id: number; held: boolean; step: number } | null>(null);
  const swiped = useRef(false);
  const probe = useRef<HTMLSpanElement>(null);
  const setDrag = (px: number | null): void => {
    const el = table.current;
    if (!el) return;
    if (px === null) { el.classList.remove('dragging'); el.style.removeProperty('--drag'); }
    else { el.classList.add('dragging'); el.style.setProperty('--drag', `${px}px`); }
  };
  const onPointerDown = (e: React.PointerEvent): void => {
    if (e.button !== 0) return;
    down.current = { x: e.clientX, y: e.clientY, id: e.pointerId, held: false, step: probe.current?.offsetWidth || 100 };
    swiped.current = false;
  };
  const onPointerMove = (e: React.PointerEvent): void => {
    const d = down.current;
    if (!d || e.pointerId !== d.id) return;
    let dx = e.clientX - d.x;
    if (!d.held) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      d.held = true;
      // the moves keep coming here when the finger leaves the table; a pointer that has already lifted cannot be held
      try { table.current?.setPointerCapture(e.pointerId); } catch { /* no live pointer: the drag still follows */ }
    }
    // past either end of the hand the cards give a little, and no more
    if ((front === 0 && dx > 0) || (front === n - 1 && dx < 0)) dx *= 0.3;
    setDrag(dx);
  };
  const onPointerUp = (e: React.PointerEvent): void => {
    const d = down.current;
    down.current = null;
    if (!d || !d.held) return;
    const dx = e.clientX - d.x;
    let steps = Math.round(-dx / d.step);
    if (!steps && Math.abs(dx) > 40) steps = dx < 0 ? 1 : -1;
    swiped.current = true;
    setDrag(null);
    if (steps) go(front + steps);
  };
  const onPointerCancel = (): void => { down.current = null; setDrag(null); };
  const onClickCapture = (e: React.MouseEvent): void => {
    if (swiped.current) { e.preventDefault(); e.stopPropagation(); swiped.current = false; }
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(front - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(front + 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(n - 1); }
  };

  const cur = cards[front];
  return (
    <div className="hand" role="region" aria-roledescription="hand of cards" aria-label={label} onKeyDown={onKey}>
      <button type="button" className="handstep prev" onClick={() => go(front - 1)} disabled={front === 0} aria-label="The card to the left">
        <ChevronLeft aria-hidden="true" />
      </button>
      <div
        ref={table}
        className="handtable"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClickCapture={onClickCapture}
      >
        {/* one card's step, measured: the drag turns pixels into cards with it (the step is CSS's, and changes on a phone) */}
        <span ref={probe} className="handprobe" aria-hidden="true" />
        {cards.map((c, i) => {
          const o = i - front;
          const a = Math.abs(o);
          const on = o === 0;
          return (
            <div
              key={c.key}
              className={`handcard${on ? ' on' : ''}${c.key === featured ? ' featured' : ''}${a > SHOWN ? ' away' : ''}`}
              style={{ '--o': o, '--a': a, zIndex: 100 - a } as React.CSSProperties}
              aria-hidden={!on}
            >
              <div className="handcardinner" inert={!on}>{c.node}</div>
              {c.key === featured && featuredNote ? <span className="handmark smallcaps" aria-hidden="true">{featuredNote}</span>
                : c.mark ? <span className="handmark handmark-quiet smallcaps" aria-hidden="true">{c.mark}</span> : null}
              {!on && a <= SHOWN ? (
                <button type="button" className="handpick" tabIndex={-1} aria-label={`Bring ${c.name} to the front`} onClick={() => go(i)} />
              ) : null}
            </div>
          );
        })}
      </div>
      <button type="button" className="handstep next" onClick={() => go(front + 1)} disabled={front === n - 1} aria-label="The card to the right">
        <ChevronRight aria-hidden="true" />
      </button>
      <div className="handcount" aria-live="polite">
        <button type="button" className="handstep-inline" onClick={() => go(front - 1)} disabled={front === 0} aria-label="Previous card">
          <ChevronLeft aria-hidden="true" />
        </button>
        <span className="handcount-text">
          <span className="smallcaps">{cur?.name}</span> · {front + 1} of {n}
          <span className="handhint"> · ← → or swipe to move through the hand</span>
        </span>
        <button type="button" className="handstep-inline" onClick={() => go(front + 1)} disabled={front === n - 1} aria-label="Next card">
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
