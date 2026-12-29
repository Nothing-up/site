import { useState } from 'react';
import { useApi } from '@/lib/useApi';
import type { FleetLeaderboardResponse } from '@/lib/fleetBoard';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import FleetLeaderboard, { type LeaderboardCohort } from './FleetLeaderboard';

function HargraveLeaderboardInner() {
  const [cohort, setCohort] = useState<LeaderboardCohort>('sub-1b');
  const fleetApi = useApi<FleetLeaderboardResponse>('/api/fleet/leaderboard', 45000);

  return (
    <section className="hlb-wrap" aria-label="Hargrave 333M target leaderboard">
      <div className="hlb-topbar">
        <div className="hlb-intro">
          <span className="hlb-kicker">Hargrave 333M · Target Benchmark Field</span>
          <h2 className="hlb-title">Sub-1B &amp; Sub-400M Live Leaderboard</h2>
          <p className="hlb-sub">
            Hargrave 333M (~205 MB INT4-g64) targets the Sub-1B field while racing inside the Sub-400M Queensberry
            division. Switch cohorts below to inspect the live field powered by <code>/api/fleet/leaderboard</code>.
          </p>
        </div>
        <div className="hlb-switcher" role="group" aria-label="Leaderboard cohort">
          <button
            type="button"
            className={`hlb-pill${cohort === 'sub-1b' ? ' active' : ''}`}
            aria-pressed={cohort === 'sub-1b'}
            onClick={() => setCohort('sub-1b')}
          >
            Sub-1B Cohort (Default)
          </button>
          <button
            type="button"
            className={`hlb-pill${cohort === 'sub-400m' ? ' active' : ''}`}
            aria-pressed={cohort === 'sub-400m'}
            onClick={() => setCohort('sub-400m')}
          >
            Sub-400M · Queensberry
          </button>
        </div>
      </div>

      <FleetLeaderboard
        key={cohort}
        api={fleetApi}
        cohort={cohort}
      />

      <style>{`
        .hlb-wrap {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }
        .hlb-topbar {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          padding-bottom: 18px;
          border-bottom: 1px solid rgba(201, 162, 74, 0.24);
        }
        .hlb-intro {
          max-width: 720px;
        }
        .hlb-kicker {
          display: block;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 11px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #c9a24a;
          margin-bottom: 6px;
        }
        .hlb-title {
          font-family: 'EB Garamond Variable', Georgia, serif;
          font-size: clamp(24px, 3vw, 32px);
          font-weight: 500;
          color: #fff8ec;
          margin: 0 0 6px;
        }
        .hlb-sub {
          margin: 0;
          font-size: 14px;
          line-height: 1.55;
          color: #cfc1a5;
        }
        .hlb-sub code {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 12px;
          color: #f0cf82;
          background: rgba(201, 162, 74, 0.08);
          padding: 1px 5px;
          border: 1px solid rgba(201, 162, 74, 0.2);
        }
        .hlb-switcher {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .hlb-pill {
          cursor: pointer;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 11.5px;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          padding: 8px 13px;
          border: 1px solid rgba(201, 162, 74, 0.32);
          background: rgba(255, 248, 236, 0.03);
          color: #cbbd9f;
          transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
        }
        .hlb-pill:hover {
          color: #fff8ec;
          border-color: #c9a24a;
          background: rgba(201, 162, 74, 0.12);
        }
        .hlb-pill.active {
          color: #0b0a09;
          border-color: #c9a24a;
          background: #c9a24a;
          font-weight: 700;
        }
      `}</style>
    </section>
  );
}

const HargraveLeaderboard = withErrorBoundary(HargraveLeaderboardInner, 'HargraveLeaderboard');
export default HargraveLeaderboard;
