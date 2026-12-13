// The home page's three-role selector and three doors (13 December): visitors choose their role — Public & Press,
// Startups & Builders, or Data Centres & GPUs — and the three engraved plates below update to match. Opens immediately
// on Public & Press (no blocking splash), while advanced visitors can switch in one click, press 1 / 2 / 3, or land
// directly on a role via `?role=public|startups|compute` for targeted outreach.
//
// Each card keeps `data-agent-card` (lib/pageCards.ts), so a five-tool ship in the chat console can still arrange,
// hide or highlight the visible plates.

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, BookOpen, Rocket, Server } from 'lucide-react';
import { useShortcut } from '@ui-sdk/react/shortcuts';
import '@/styles/home.css';
import { NavLink } from '@/components/ui/nav-link';
import { artSrc } from '@/scripts/views/helpers';
import {
  DEFAULT_ROLE,
  HOME_ROLES,
  HOME_ROLE_STORAGE_KEY,
  parseRoleParam,
  resolveInitialRole,
  roleById,
  type HomeDoor,
  type HomeRoleId,
} from '@/lib/homeRoles';

const ROLE_ICON: Record<HomeRoleId, typeof BookOpen> = {
  public: BookOpen,
  startups: Rocket,
  compute: Server,
};

function readSavedRole(): string | null {
  try {
    return window.localStorage.getItem(HOME_ROLE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeSavedRole(id: HomeRoleId): void {
  try {
    window.localStorage.setItem(HOME_ROLE_STORAGE_KEY, id);
  } catch {
    // private browsing or disabled storage: ignore cleanly
  }
}

function syncRoleUrl(id: HomeRoleId): void {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('role', id);
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // non-browser or restricted history environment
  }
}

/** A card's number, as an engraved plate carries one (19 November, the carving: UI.md). Drawn, not read out:
 *  the heading is the card's name. */
const PlateNum = ({ num }: { num: string }) => <span className="platenum" aria-hidden="true">{num}</span>;

/** A card's picture in its frame: the shade that sinks its foot into the card's ground is drawn over it
 *  (home.css). A picture that fails to load leaves the dark frame. */
const Plate = ({ art }: { art: string }) => (
  <div className="homeplate">
    <img className="homeart" src={artSrc(art)} alt="" width={1024} height={576} decoding="async" fetchPriority="high" onError={(e) => e.currentTarget.remove()} />
  </div>
);

/** One door: the heading row, the picture, the two-sentence explanation, and the whole card as the click target. */
function LinkCard({ card, num, art, heading, blurb, href, index, animate }: HomeDoor & { index: number; animate: boolean }) {
  return (
    <article
      className={`homecard bay field ${card}card${animate ? ' homedeal' : ''}`}
      style={animate ? { animationDelay: `${index * 45}ms` } : undefined}
      data-agent-card={card}
      data-agent-title={heading}
    >
      <NavLink className="cardface front" href={href}>
        <div className="homehead">
          <h2><PlateNum num={num} />{heading}</h2>
          <span className="flipmark" aria-hidden="true"><ArrowRight /></span>
        </div>
        <Plate art={art} />
        <div className="homebody">
          <p>{blurb}</p>
        </div>
      </NavLink>
    </article>
  );
}

export default function Home() {
  const [roleId, setRoleId] = useState<HomeRoleId>(DEFAULT_ROLE);
  const [hasSwitched, setHasSwitched] = useState(false);
  const tabRefs = useRef<Partial<Record<HomeRoleId, HTMLButtonElement | null>>>({});

  // Sync from `?role=` or saved browser choice after hydration so SSR and initial client render match.
  useEffect(() => {
    const resolved = resolveInitialRole(window.location.search, readSavedRole());
    setRoleId(resolved);

    const onPop = () => {
      const fromUrl = parseRoleParam(new URLSearchParams(window.location.search).get('role'));
      if (fromUrl) setRoleId(fromUrl);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const selectRole = useCallback((next: HomeRoleId, opts?: { focus?: boolean }) => {
    setRoleId((prev) => {
      if (prev !== next) setHasSwitched(true);
      return next;
    });
    writeSavedRole(next);
    syncRoleUrl(next);
    if (opts?.focus) tabRefs.current[next]?.focus();
  }, []);

  // Fast switching for power users (automatically yields to inputs and the chat console via useShortcut).
  useShortcut('1', () => selectRole('public'));
  useShortcut('2', () => selectRole('startups'));
  useShortcut('3', () => selectRole('compute'));

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = HOME_ROLES.length;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (index + 1) % count;
    else if (e.key === 'ArrowLeft') nextIdx = (index - 1 + count) % count;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = count - 1;
    if (nextIdx === null) return;
    e.preventDefault();
    selectRole(HOME_ROLES[nextIdx].id, { focus: true });
  };

  const activeRole = roleById(roleId);

  return (
    <div className="homewrap">
      <h1 className="sr-only">Nothing Up</h1>

      <section className="homeroster" aria-label="Choose your role">
        <div className="homeroster-meta">
          <span className="homeroster-label">Choose your role</span>
          <span className="homeroster-hint" aria-hidden="true">
            Press <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> to switch
          </span>
        </div>
        <div className="homeroster-grid" role="tablist" aria-label="Visitor roles">
          {HOME_ROLES.map((role, index) => {
            const Icon = ROLE_ICON[role.id];
            const active = role.id === activeRole.id;
            return (
              <button
                key={role.id}
                ref={(el) => { tabRefs.current[role.id] = el; }}
                type="button"
                role="tab"
                id={`home-role-tab-${role.id}`}
                aria-selected={active}
                aria-controls="home-doors-panel"
                tabIndex={active ? 0 : -1}
                className={`rolecard bay fine field${active ? ' active' : ''}`}
                data-role={role.id}
                onClick={() => selectRole(role.id)}
                onKeyDown={(e) => onTabKeyDown(e, index)}
              >
                <span className="roleemblem" aria-hidden="true"><Icon /></span>
                <span className="rolecopy">
                  <span className="rolename">{role.name}</span>
                  <span className="roletag">{role.tagline}</span>
                </span>
                <kbd className="rolekey" aria-hidden="true">{role.key}</kbd>
              </button>
            );
          })}
        </div>
      </section>

      <div
        id="home-doors-panel"
        className="home"
        role="tabpanel"
        aria-labelledby={`home-role-tab-${activeRole.id}`}
      >
        {activeRole.doors.map((d, index) => (
          <LinkCard
            key={`${activeRole.id}-${d.card}`}
            {...d}
            index={index}
            animate={hasSwitched}
          />
        ))}
      </div>

      {/* Escape hatch for returning and advanced visitors: every core pillar stays one click away regardless of active role. */}
      <p className="homestart">
        Direct doors: <a href="/purpose#charter">The Charter</a> · <a href="/factory">The Factory</a> · <a href="/library">The Library</a> · <a href="/writings">Writings</a> · <a href="/leaderboard">Leaderboard</a> · <a href="/play">Games</a>
      </p>
    </div>
  );
}
