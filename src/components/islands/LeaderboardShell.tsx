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

export const LEADERBOARD_TABS = ['sub-400m', 'sub-1b', 'fight-card', 'goals'] as const;
export type LeaderboardTab = (typeof LEADERBOARD_TABS)[number];

export const LEADERBOARD_ALIASES: Record<string, LeaderboardTab> = {
  leaderboard: 'sub-400m',
  benchmarks: 'sub-400m',
  sub400: 'sub-400m',
  'sub-400': 'sub-400m',
  sub1b: 'sub-1b',
  'harbour-bouts': 'fight-card',
  bouts: 'fight-card',
  record: 'goals',
  checks: 'goals',
  'ten-goals': 'goals',
};

export interface LeaderboardShellProps {
  initialClaims: FlagshipLivePayload;
  bundleMb: number;
  bfclV4Score: number;
}

function LeaderboardShellInner({ initialClaims, bundleMb, bfclV4Score }: LeaderboardShellProps) {
  const [tab, setTab] = useAddressTab(LEADERBOARD_TABS, 'sub-400m', {
    aliases: LEADERBOARD_ALIASES,
  });

  // Single shared fetches for all tabs (zero duplicate API requests).
  const fleetApi = useApi<FleetLeaderboardResponse>('/api/fleet/leaderboard', 45000);
  const recordsApi = useApi<RecordBook>('/api/records', 120000);

  // If the URL carries ?compare=..., ensure a leaderboard tab opens on initial load.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (new URLSearchParams(window.location.search).has('compare')) {
      const hash = window.location.hash.replace(/^#/, '');
      if (hash !== 'sub-400m' && hash !== 'sub-1b') {
        setTab('sub-1b');
      }
    }
    // Run only once on mount so users can still switch tabs freely afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="lbs-shell">
      <header className="lbs-header">
        <div className="lbs-eyebrow">Nothing Up · Ned Kelly 100M</div>
        <h1 className="lbs-title">Leaderboard</h1>
        <p className="lbs-sub">
          Sub-400M and sub-1B model leaderboards, Ned Kelly’s finished Charter v12 career fight card, and the ten
          release checks we set ourselves.
        </p>
      </header>

      <TabNav
        id="leaderboard-tabs"
        className="lbs-tabs"
        level="tab"
        ariaLabel="Leaderboard sections"
        items={[
          {
            key: 'sub-400m',
            label: 'Sub-400M',
            href: '#sub-400m',
            active: tab === 'sub-400m',
            onClick: () => setTab('sub-400m'),
            data: { id: 'lb-tab-sub-400m', 'aria-controls': 'lb-panel-sub-400m' },
          },
          {
            key: 'sub-1b',
            label: 'Sub-1B',
            href: '#sub-1b',
            active: tab === 'sub-1b',
            onClick: () => setTab('sub-1b'),
            data: { id: 'lb-tab-sub-1b', 'aria-controls': 'lb-panel-sub-1b' },
          },
          {
            key: 'fight-card',
            label: 'Fight Card',
            href: '#fight-card',
            active: tab === 'fight-card',
            onClick: () => setTab('fight-card'),
            data: { id: 'lb-tab-fight-card', 'aria-controls': 'lb-panel-fight-card' },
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
        id="lb-panel-sub-400m"
        className="lbs-panel"
        role="tabpanel"
        aria-labelledby="lb-tab-sub-400m"
        hidden={tab !== 'sub-400m'}
      >
        {tab === 'sub-400m' ? <FleetLeaderboard key="sub-400m" api={fleetApi} cohort="sub-400m" /> : null}
      </div>

      <div
        id="lb-panel-sub-1b"
        className="lbs-panel"
        role="tabpanel"
        aria-labelledby="lb-tab-sub-1b"
        hidden={tab !== 'sub-1b'}
      >
        {tab === 'sub-1b' ? <FleetLeaderboard key="sub-1b" api={fleetApi} cohort="sub-1b" /> : null}
      </div>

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
