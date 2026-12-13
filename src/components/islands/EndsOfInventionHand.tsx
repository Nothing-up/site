// Ends of Invention as a hand of cards (25 November): matches the Leaderboard (Records.tsx) and Masaq' Reach
// (Labs.tsx) hand-of-cards deck (ForumHand.tsx). Logged-in browsers see all five places of the yard (Expeditions,
// Liberty Machine, Our ships, Library, Factory); logged-out browsers see the three public places plus the login note.
import { ArrowRight } from 'lucide-react';
import '@/styles/home.css';
import '@/styles/cardledger.css';
import '@/styles/yard-hand.css';
import ForumHand from './ForumHand';
import { artSrc } from '@/scripts/views/helpers';
import { SHIP_MODELS } from '@/scripts/views/harbours';
import type { LadderData } from '@/lib/apiTypes';
import { Tip } from '@/components/ui/tooltip';

interface YardSection {
  key: string;
  name: string;
  href: string;
  art: string;
  tag: string;
  ownerOnly?: boolean;
  summary: string;
  rows: (ladder: LadderData | null | undefined) => [string, string][];
}

const YARD_SECTIONS: YardSection[] = [
  {
    key: 'queue',
    name: 'Queue',
    href: '/expeditions/queue',
    art: 'demiton-expeditions',
    tag: 'ops',
    ownerOnly: true,
    summary: 'The standing training queue: what is running now, what sails next, lane seats, and ETA.',
    rows: (ladder) => {
      const runs = ladder?.runs || [];
      const real = runs.filter((r) => !(r.name || '').startsWith('smoke'));
      const active = real.filter((r) => r.status === 'running' || r.status === 'training').length;
      return [
        ['Voyages', real.length ? `${real.length.toLocaleString()} logged` : 'queue & logs'],
        ['At sea', active ? `${active} running` : 'standing queue'],
      ];
    },
  },
  {
    key: 'liberty-machine',
    name: 'Liberty Machine',
    href: '/ends-of-invention/liberty-machine',
    art: 'demiton-liberty-machine',
    tag: 'vsm',
    ownerOnly: true,
    summary: 'How the fleet governs itself: operations, coordination, control and its audit, intelligence, and policy.',
    rows: () => [
      ['Systems', 'S1 – S5'],
      ['Charter', 'Viable System'],
    ],
  },
  {
    key: 'our-ships',
    name: 'Our ships',
    href: '/ends-of-invention/class',
    art: 'model-ned-kelly',
    tag: 'fleet',
    summary: 'The classes Nothing Up builds, at every size from the 400k up: Ned Kelly and Tsotsi (provisional).',
    rows: (ladder) => {
      const live = (ladder?.rungs || []).filter((r) => (r as { status?: string }).status !== 'retired');
      const labels = live.map((r) => (r as { shown?: string; preset?: string }).shown || r.preset).filter(Boolean);
      const span = labels.length > 1 ? `${labels[0]} – ${labels[labels.length - 1]}` : labels[0] || '400k – 500m';
      return [
        ['Classes', `${SHIP_MODELS.length} ship classes`],
        ['Ladder', live.length ? `${live.length} sizes · ${span}` : span],
      ];
    },
  },
  {
    key: 'library',
    // the Library's own front page (12 December): the yard's card used to open /ends-of-invention/library, a second
    // Library under the yard, while the five wings were rebuilt at /library. One Library, one address.
    name: 'Library',
    href: '/library',
    art: 'demiton-library',
    tag: 'corpus',
    summary: 'The books and sources our ships read, their provenance, and what each collection holds.',
    rows: () => [
      ['Holdings', 'Open & public domain'],
      ['Provenance', 'Audited by source'],
    ],
  },
  {
    key: 'factory',
    name: 'Factory',
    href: '/factory',
    art: 'demiton-shipyard',
    tag: 'builder',
    summary: 'Lay a ship out by hand: drag its parts onto the keel, and take away a run document the queue accepts.',
    rows: () => [
      ['Output', 'Queue-ready run spec'],
      ['Assembly', 'Visual keel builder'],
    ],
  },
];

export default function EndsOfInventionHand({
  ladder,
  loggedIn,
}: {
  ladder: LadderData | null | undefined;
  loggedIn: boolean;
}) {
  const shown = loggedIn ? YARD_SECTIONS : YARD_SECTIONS.filter((s) => !s.ownerOnly);
  // Start on the middle card so the fan opens symmetrically to left and right on load.
  const lead = loggedIn ? 'our-ships' : 'library';

  return (
    <section className="yardpage" aria-label="The Factory">
      <header className="yard-titlepage rhumbs">
        <i className="rose records-device" aria-hidden="true" />
        <div className="yard-kicker smallcaps">
          <img
            className="flag"
            src="/flags/demiton.svg"
            alt="The Factory · Drake’s arms"
            title="The Factory · Drake’s arms"
            loading="lazy"
          />
          <span>Nothing Up · our yard</span>
        </div>
        <h1 className="yard-title">The Factory</h1>
        <p className="yard-tag">
          The yard and the fleet it builds, from the 400k to the 500m — its voyages, governance, classes, library, and factory.
        </p>
      </header>

      <div className="yardcards yardhand">
        <ForumHand
          key={loggedIn ? 'yard-5' : 'yard-3'}
          inOrder
          featured={lead}
          label="The Factory, as a hand of cards"
          cards={shown.map((s, i) => {
            const rows = s.rows(ladder);
            return {
              key: s.key,
              name: s.name,
              node: (
                <article key={s.key} className="homecard bay field yardcard" role="listitem">
                  <Tip label={s.summary}><a
                    className="cardface front"
                    href={s.href}
                    aria-label={`Open ${s.name}`}
                  >
                    <div className="homehead">
                      <h2>
                        <span className="platenum" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                        {s.name}
                      </h2>
                      <span className={`yard-status${s.ownerOnly ? ' owner' : ''}`}>{s.tag}</span>
                    </div>
                    <div className="homeplate langplate">
                      <img
                        className="homeart"
                        src={artSrc(s.art)}
                        alt=""
                        loading="lazy"
                        onError={(e) => e.currentTarget.remove()}
                      />
                    </div>
                    <div className="homebody">
                      <div className="cardledger">
                        {rows.map(([label, val]) => (
                          <div key={label} className="cardrow">
                            <b>{label}</b>
                            <span className="lead" aria-hidden="true" />
                            <span className="val">{val}</span>
                          </div>
                        ))}
                      </div>
                      <p className="cardsum">{s.summary}</p>
                    </div>
                    <span className="flipmark recordgo" aria-hidden="true"><ArrowRight /></span>
                  </a></Tip>
                </article>
              ),
            };
          })}
        />
      </div>

      {!loggedIn ? (
        <p className="yard-login">
          <a href={`/login?next=${encodeURIComponent('/ends-of-invention')}`}>Log in</a> to see the Queue and the Liberty Machine.
        </p>
      ) : null}
    </section>
  );
}
