// Typed React JSX equivalent of the fanned playing-card hand (formerly HTML strings in lib/deck.ts).
import { useState, type CSSProperties } from 'react';
import { CARD_FACE } from '@/lib/deck';

export interface DeckHandCard {
  key: string;
  name?: string;
  held: boolean;
  state: 'lit' | 'unlit' | 'unread' | 'unreadable';
  near?: number | null;
  note?: string;
  about?: string;
  href?: string;
  untrusted?: boolean;
}

function cardFace(c: DeckHandCard) {
  return CARD_FACE[c.key] || { rank: (c.name || '?')[0], suit: '♠', short: c.name || '?' };
}

function cardWhy(c: DeckHandCard): string {
  if (c.state === 'unreadable') return 'unreadable';
  if (c.state === 'unread') return 'not read yet';
  if (c.state === 'lit') return 'lit: in the hand';
  if (c.near != null) return `${Math.round(100 * Math.max(0, Math.min(1, c.near)))}% of the way`;
  return 'not lit';
}

export function DeckHand({ cards, empty = 'no card lit yet' }: { cards: DeckHandCard[]; empty?: string }) {
  const [turned, setTurned] = useState<Set<string>>(() => new Set());
  const [brokenArt, setBrokenArt] = useState<Set<string>>(() => new Set());

  const held = cards.filter((c) => c.held);
  const aside = cards.filter((c) => !c.held);
  const n = held.length;

  const toggle = (key: string) => {
    setTurned((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const renderCorner = (rank: string, suit: string, cls: string) => (
    <span className={`pc2-corner ${cls}`}>
      <b>{rank}</b>
      <i>{suit}</i>
    </span>
  );

  const renderTurner = (c: DeckHandCard, cls: string, style: CSSProperties | undefined, front: React.ReactNode) => {
    const f = cardFace(c);
    const on = turned.has(c.key);
    return (
      <div
        key={c.key}
        className={`pc2 flip ${cls}${on ? ' flipped' : ''}${c.untrusted ? ' untrusted' : ''}`}
        style={style}
        data-card={c.key}
        role="button"
        tabIndex={0}
        aria-pressed={on}
        aria-label={`${f.short}: turn over for what it does`}
        title={`${c.name || ''}: click to turn over`}
        onClick={(e) => {
          if ((e.target as HTMLElement | null)?.closest('a')) return;
          toggle(c.key);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            if ((e.target as HTMLElement | null)?.closest('a')) return;
            e.preventDefault();
            toggle(c.key);
          }
        }}
      >
        <span className="pc2-turn">
          <span className="pc2-face">
            {c.untrusted ? <span className="pc2-stamp">not trusted</span> : null}
            {front}
          </span>
          <span className="pc2-rear">
            {renderCorner(f.rank, f.suit, 'tl')}
            <b className="pc2-rt">{f.short}</b>
            <span className="pc2-about">{c.about || 'what this card does is read with the stars'}</span>
            <span className="pc2-why">
              {cardWhy(c)}
              {c.untrusted ? ' · the card judge does not trust this reading yet' : ''}
            </span>
            <a className="pc2-more" href={c.href || '/sleeper-service/discoveries/stars'}>
              the stars →
            </a>
          </span>
        </span>
      </div>
    );
  };

  return (
    <div className="deckzone">
      <div className="handzone">
        <div className="zlabel">
          in hand <b>{n} of {cards.length}</b>
        </div>
        {n ? (
          <div className="fanhand" style={{ '--n': n } as CSSProperties}>
            {held.map((c, i) => {
              const f = cardFace(c);
              return renderTurner(
                c,
                '',
                { '--i': i, '--n': n } as CSSProperties,
                <>
                  {renderCorner(f.rank, f.suit, 'tl')}
                  {renderCorner(f.rank, f.suit, 'br')}
                  <span className="pc2-art">
                    {!brokenArt.has(c.key) ? (
                      <img
                        src={`/art/${encodeURIComponent(c.key)}.webp`}
                        alt=""
                        loading="lazy"
                        onError={() => setBrokenArt((prev) => new Set(prev).add(c.key))}
                      />
                    ) : null}
                  </span>
                  <span className="pc2-name">{f.short}</span>
                </>,
              );
            })}
          </div>
        ) : (
          <div className="fanhand empty-hand">
            <span>an empty hand: {empty}</span>
          </div>
        )}
      </div>
      <div className="asidezone">
        <div className="zlabel">
          still in the deck <b>{aside.length}</b>
        </div>
        <div className="asidepile">
          {aside.length ? (
            aside.map((c, i) => {
              const f = cardFace(c);
              const voidCls = c.state === 'unreadable' || c.state === 'unread' ? ' void' : '';
              return (
                <div key={c.key} className="pc2-aside" style={{ '--j': i } as CSSProperties}>
                  {renderTurner(
                    c,
                    `back${voidCls}`,
                    undefined,
                    <>
                      <span className="pc2-backmark">{f.suit}</span>
                      {c.near != null && c.state === 'unlit' ? (
                        <span
                          className="pc2-near"
                          style={{ '--near': `${(100 * Math.max(0, Math.min(1, c.near))).toFixed(0)}%` } as CSSProperties}
                        />
                      ) : null}
                    </>,
                  )}
                  <div className="pc2-label">
                    <b>{f.short}</b>
                    <span>{cardWhy(c)}</span>
                    {c.note ? <span>{c.note}</span> : null}
                  </div>
                </div>
              );
            })
          ) : (
            <span className="s">none: the whole hand is drawn</span>
          )}
        </div>
      </div>
    </div>
  );
}
