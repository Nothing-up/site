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

export const LEADERBOARD_TABS = ['leaderboard', 'fight-card', 'goals'] as const;
export type LeaderboardTab = (typeof LEADERBOARD_TABS)[number];

export const LEADERBOARD_ALIASES: Record<string, LeaderboardTab> = {
  benchmarks: 'leaderboard',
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
  const [tab, setTab] = useAddressTab(LEADERBOARD_TABS, 'leaderboard', {
    aliases: LEADERBOARD_ALIASES,
  });

  // Single shared fetches for all three tabs (zero duplicate API requests).
  const fleetApi = useApi<FleetLeaderboardResponse>('/api/fleet/leaderboard', 45000);
  const recordsApi = useApi<RecordBook>('/api/records', 120000);

  // If the URL carries ?compare=..., ensure the Leaderboard tab opens on initial load.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (new URLSearchParams(window.location.search).has('compare')) {
      setTab('leaderboard');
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
          Every model we test side by side, Ned Kelly’s finished Charter v12 career fight card, and the ten release
          checks we set ourselves.
        </p>
      </header>

      <TabNav
        id="leaderboard-tabs"
        className="lbs-tabs"
        level="tab"
        ariaLabel="Leaderboard sections"
        items={[
          {
            key: 'leaderboard',
            label: 'Leaderboard',
            href: '#leaderboard',
            active: tab === 'leaderboard',
            onClick: () => setTab('leaderboard'),
            data: { id: 'lb-tab-leaderboard', 'aria-controls': 'lb-panel-leaderboard' },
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
        id="lb-panel-leaderboard"
        className="lbs-panel"
        role="tabpanel"
        aria-labelledby="lb-tab-leaderboard"
        hidden={tab !== 'leaderboard'}
      >
        {tab === 'leaderboard' ? <FleetLeaderboard api={fleetApi} /> : null}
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
