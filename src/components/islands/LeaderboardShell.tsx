import { useEffect } from 'react';
import { TabNav } from '@/components/TabNav';
import { useAddressTab } from '@/lib/use-address-tab';
import { useApi } from '@/lib/useApi';
import type { FleetLeaderboardResponse } from '@/lib/fleetBoard';
import type { RecordBook } from '@/lib/records';
import type { FlagshipLivePayload } from '@/components/flagship/NedKellyLiveStatus';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import FleetLeaderboard from './FleetLeaderboard';
import HarbourBouts from './HarbourBouts';
import LeaderboardGoals from './LeaderboardGoals';
import '@/styles/leaderboard-goals.css';

export const LEADERBOARD_TABS = ['fight-card', 'sub-400m', 'goals'] as const;
export type LeaderboardTab = (typeof LEADERBOARD_TABS)[number];

export const LEADERBOARD_ALIASES: Record<string, LeaderboardTab> = {
  leaderboard: 'sub-400m',
  benchmarks: 'sub-400m',
  sub400: 'sub-400m',
  'sub-400': 'sub-400m',
  'harbour-bouts': 'fight-card',
  bouts: 'fight-card',
  queensberry: 'fight-card',
  record: 'goals',
  checks: 'goals',
  'ten-goals': 'goals',
};

const SUB_1B_HASHES = new Set(['sub-1b', 'sub1b']);

export function isSub1bHash(hash: string): boolean {
  return SUB_1B_HASHES.has(hash.replace(/^#/, '').toLowerCase());
}

/** Canonical Hargrave URL when someone follows a legacy Ned Kelly `#sub-1b` bookmark. */
export function sub1bRedirectUrl(search: string): string {
  const params = new URLSearchParams(search);
  const next = new URLSearchParams();
  next.set('tab', 'leaderboard');
  const compare = params.get('compare');
  if (compare) next.set('compare', compare);
  return `/models/hargrave?${next.toString()}#sub-1b`;
}

export interface LeaderboardShellProps {
  initialClaims: FlagshipLivePayload;
  bundleMb: number;
  bfclV4Score: number;
  /** Test seam for intercepting `#sub-1b` → Hargrave redirects without triggering jsdom navigation. */
  onRedirectSub1b?: (url: string) => void;
}

function LeaderboardShellInner({ initialClaims, bundleMb, bfclV4Score, onRedirectSub1b }: LeaderboardShellProps) {
  const [tab, setTab] = useAddressTab(LEADERBOARD_TABS, 'fight-card', {
    aliases: LEADERBOARD_ALIASES,
  });

  // Single shared fetches for all tabs (zero duplicate API requests).
  const fleetApi = useApi<FleetLeaderboardResponse>('/api/fleet/leaderboard', 45000);
  const recordsApi = useApi<RecordBook>('/api/records', 120000);

  // Hand off legacy `#sub-1b` / `#sub1b` bookmarks cleanly to Hargrave's Sub-1B leaderboard.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const maybeRedirect = () => {
      if (!isSub1bHash(window.location.hash)) return false;
      const dest = sub1bRedirectUrl(window.location.search);
      if (onRedirectSub1b) onRedirectSub1b(dest);
      else window.location.replace(dest);
      return true;
    };
    if (maybeRedirect()) return;
    window.addEventListener('hashchange', maybeRedirect);
    return () => window.removeEventListener('hashchange', maybeRedirect);
  }, [onRedirectSub1b]);

  // If the URL carries ?compare=..., ensure the Sub-400M matrix opens on initial load.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isSub1bHash(window.location.hash)) return;
    if (new URLSearchParams(window.location.search).has('compare')) {
      const hash = window.location.hash.replace(/^#/, '');
      if (hash !== 'sub-400m') {
        setTab('sub-400m');
      }
    }
    // Run only once on mount so users can still switch tabs freely afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="lbs-shell">
      <header className="lbs-header">
        <div className="lbs-header-row">
          <div>
            <div className="lbs-eyebrow">Nothing Up · Ned Kelly</div>
            <h1 className="lbs-title">Leaderboard</h1>
          </div>
          <div className="lbs-header-links">
            <a className="lbs-head-link" href="/models/hargrave?tab=leaderboard#sub-1b">
              Hargrave Sub-1B Matrix →
            </a>
            <a className="lbs-head-link" href="/leaderboard/evals">
              All Eval Guides ↗
            </a>
          </div>
        </div>
        <p className="lbs-sub">
          Nine head-to-head tool-use bouts (9–0), full standings against models under 400M parameters, and our ten
          release checks. Same questions, same rules, losses printed beside wins.
        </p>
      </header>

      <TabNav
        id="leaderboard-tabs"
        className="lbs-tabs"
        level="tab"
        ariaLabel="Leaderboard sections"
        items={[
          {
            key: 'fight-card',
            label: 'Fight Card · 9 Bouts',
            href: '#fight-card',
            active: tab === 'fight-card',
            onClick: () => setTab('fight-card'),
            data: { id: 'lb-tab-fight-card', 'aria-controls': 'lb-panel-fight-card' },
          },
          {
            key: 'sub-400m',
            label: 'Sub-400M Matrix',
            href: '#sub-400m',
            active: tab === 'sub-400m',
            onClick: () => setTab('sub-400m'),
            data: { id: 'lb-tab-sub-400m', 'aria-controls': 'lb-panel-sub-400m' },
          },
          {
            key: 'goals',
            label: 'Ten Goals',
            href: '#goals',
            active: tab === 'goals',
            onClick: () => setTab('goals'),
            data: { id: 'lb-tab-goals', 'aria-controls': 'lb-panel-goals' },
          },
        ]}
      />

      <div
        id="lb-panel-fight-card"
        className="lbs-panel"
        role="tabpanel"
        aria-labelledby="lb-tab-fight-card"
        hidden={tab !== 'fight-card'}
      >
        {tab === 'fight-card' ? <HarbourBouts api={fleetApi} /> : null}
      </div>

      <div
        id="lb-panel-sub-400m"
        className="lbs-panel"
        role="tabpanel"
        aria-labelledby="lb-tab-sub-400m"
        hidden={tab !== 'sub-400m'}
      >
        {tab === 'sub-400m' ? (
          <FleetLeaderboard
            key="sub-400m"
            api={fleetApi}
            cohort="sub-400m"
            compactHeader
            onOpenFightCard={() => setTab('fight-card')}
          />
        ) : null}
      </div>

      <div
        id="lb-panel-goals"
        className="lbs-panel"
        role="tabpanel"
        aria-labelledby="lb-tab-goals"
        hidden={tab !== 'goals'}
      >
        {tab === 'goals' ? (
          <LeaderboardGoals
            initialClaims={initialClaims}
            bundleMb={bundleMb}
            bfclV4Score={bfclV4Score}
            fleetData={fleetApi.data}
            recordsData={recordsApi.data}
          />
        ) : null}
      </div>
    </div>
  );
}

const LeaderboardShell = withErrorBoundary(LeaderboardShellInner, 'LeaderboardShell');
export default LeaderboardShell;
