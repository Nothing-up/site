// The home page: a single orientation line, a minimal three-tab role switcher (Public & Press, Startups & Builders,
// Data Centres & GPUs), and three engraved door plates. Opens immediately on Public & Press; visitors can switch in
// one click, press 1 / 2 / 3, or land directly on a role via `?role=public|startups|compute`.
//
// Each card keeps `data-agent-card` (lib/pageCards.ts), so a five-tool ship in the chat console can still arrange,
// hide or highlight the visible plates.

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, Play, Trophy, Wrench } from 'lucide-react';
import { useShortcut } from '@ui-sdk/react/shortcuts';
import '@/styles/home.css';
import { NavLink } from '@/components/ui/nav-link';
import LaunchCaptureBar from '@/components/LaunchCaptureBar';
import { artMobileSrc, artSrc } from '@/scripts/views/helpers';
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

/** A card's number, as an engraved plate carries one. Drawn, not read out: the heading is the card's name. */
const PlateNum = ({ num }: { num: string }) => <span className="platenum" aria-hidden="true">{num}</span>;

const FULL_WIDTH_HOME_ART = new Set(['home-factory']);

/** A card's picture in its frame: the shade that sinks its foot into the card's ground is drawn over it (home.css). */
const Plate = ({ art, priority }: { art: string; priority?: boolean }) => {
  const fullW = FULL_WIDTH_HOME_ART.has(art) ? 1600 : 1024;
  return (
    <div className="homeplate">
      <img
        className="homeart"
        src={artSrc(art)}
        srcSet={`${artMobileSrc(art)} 640w, ${artSrc(art)} ${fullW}w`}
        sizes="(max-width: 640px) 92vw, 540px"
        alt=""
        width={1024}
        height={576}
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
        onError={(e) => e.currentTarget.remove()}
      />
    </div>
  );
};

/** One door: the heading row, the picture, the explanation, and the whole card as the click target. */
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
        <Plate art={art} priority={index === 0} />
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
      <section className="home-hero bay" aria-label="Nothing Up open models and open-source Factory">
        <div className="home-hero-copy">
          <div className="home-hero-kicker">
            <span>Nothing Up</span>
            <span aria-hidden="true">·</span>
            <span>Open Models &amp; Open Factory</span>
            <span aria-hidden="true">·</span>
            <span>Apache-2.0</span>
          </div>
          <h1 className="home-hero-title">
            Small open AI models with receipts — and the open-source factory that built them.
          </h1>
          <p className="home-hero-sub">
            Our first model, <strong>Ned Kelly</strong>, fits in 64.8 MB, cost US$132 in rented GPU time, runs offline inside your browser tab, and went 9–0 in head-to-head tool-use tests against models three times its size from{' '}
            <a className="fleetlb-eval-link" href="/leaderboard/bouts/liquid-ai">Liquid AI</a>,{' '}
            <a className="fleetlb-eval-link" href="/leaderboard/bouts/meta-mobilellm">Meta</a>,{' '}
            <a className="fleetlb-eval-link" href="/leaderboard/bouts/google-gemma">Google</a>, and{' '}
            <a className="fleetlb-eval-link" href="/leaderboard/bouts/ibm-granite">IBM</a>.{' '}
            Next up is <a className="fleetlb-eval-link" href="/models/ostrom"><strong>Ostrom</strong></a> — a standalone ~225 MB open model trained to audit frontier AI agents, code diffs, and telemetry for spyware, privacy leaks, and deception — now in public architecture trials. We publish{' '}
            <a className="fleetlb-eval-link" href="/models/ned-kelly/ledger">every book it read</a>,{' '}
            <a className="fleetlb-eval-link" href="/models/ned-kelly/testing">every test it failed</a>, and the entire{' '}
            <a className="fleetlb-eval-link" href="/licensing">Apache-2.0</a>{' '}
            <a className="fleetlb-eval-link" href="/factory"><strong>Factory</strong></a> that made it — so you can inspect our work, or train a model of your own for $0 on your machine.
          </p>
        </div>
        <div className="home-hero-actions">
          <a
            className="home-hero-btn primary"
            href="/try"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              window.dispatchEvent(new CustomEvent('thorp:chat', { detail: { theatre: true } }));
            }}
          >
            <Play size={14} aria-hidden="true" />
            <span>Try Ned Kelly in Your Browser</span>
          </a>
          <NavLink className="home-hero-btn" href="/factory">
            <Wrench size={14} aria-hidden="true" />
            <span>Open the Factory</span>
          </NavLink>
          <NavLink className="home-hero-btn" href="/models/ned-kelly/leaderboard">
            <Trophy size={14} aria-hidden="true" />
            <span>See the 9–0 Receipts</span>
          </NavLink>
        </div>
      </section>

      <div className="homeintro">
        <p className="homelead">
          Don’t rent an oracle that cannot say what it read. Inspect ours, build your own, or read{' '}
          <a className="fleetlb-eval-link" href="/new-here/compass">our 2036 Compass</a>.
        </p>
        <div className="homeroster-strip" role="tablist" aria-label="Visitor roles">
          {HOME_ROLES.map((role, index) => {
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
                className={`roletab${active ? ' active' : ''}`}
                data-role={role.id}
                onClick={() => selectRole(role.id)}
                onKeyDown={(e) => onTabKeyDown(e, index)}
              >
                {role.name}
              </button>
            );
          })}
        </div>
      </div>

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

      {activeRole.id === 'compute' ? (
        <aside className="home-compute-strip" aria-label="Data centre integration options" data-testid="compute-integration-bar">
          <div className="home-compute-head">
            <span className="home-compute-kicker">Three ways to connect idle GPUs · Zero impact on paying tenants</span>
            <NavLink className="home-compute-more" href="/partners/compute#integration-architecture">
              Technical setup &amp; cluster guide <ArrowRight aria-hidden="true" />
            </NavLink>
          </div>
          <div className="home-compute-modes">
            <NavLink className="home-compute-mode" href="/partners/compute?integration=mode_b#integration-architecture">
              <strong>Outbound Bridge</strong>
              <span>No inbound ports · 90-second automatic handover</span>
            </NavLink>
            <NavLink className="home-compute-mode" href="/partners/compute?integration=mode_a#integration-architecture">
              <strong>Coordinator Push</strong>
              <span>Uses only idle GPUs · verified GPU-hour receipts</span>
            </NavLink>
            <NavLink className="home-compute-mode" href="/partners/compute?integration=ssh#integration-architecture">
              <strong>Standalone GPU Pool</strong>
              <span>Isolated container · automatic cleanup</span>
            </NavLink>
          </div>
        </aside>
      ) : null}

      <LaunchCaptureBar compact source="home" />
    </div>
  );
}
