import { useEffect, useState } from 'react';
import { useApi } from '@/lib/useApi';
import type { FleetLeaderboardResponse } from '@/lib/fleetBoard';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import FleetLeaderboard, { type LeaderboardCohort } from './FleetLeaderboard';

function cohortFromHash(hash: string): LeaderboardCohort {
  const clean = hash.replace(/^#/, '').toLowerCase();
  if (clean === 'sub-400m' || clean === 'sub400') return 'sub-400m';
  return 'sub-1b';
}

function HargraveLeaderboardInner() {
  const [cohort, setCohort] = useState<LeaderboardCohort>(() =>
    typeof window !== 'undefined' ? cohortFromHash(window.location.hash) : 'sub-1b',
  );
  const fleetApi = useApi<FleetLeaderboardResponse>('/api/fleet/leaderboard', 45000);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onHash = () => setCohort(cohortFromHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const selectCohort = (next: LeaderboardCohort) => {
    setCohort(next);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', 'leaderboard');
      url.hash = `#${next}`;
      if (url.href !== window.location.href) {
        window.history.replaceState(window.history.state, '', url.toString());
      }
    }
  };

  return (
    <section className="hlb-wrap" id="sub-1b" aria-label="Hargrave 333M Sub-1B leaderboard">
      <div className="hlb-topbar">
        <div className="hlb-intro">
          <span className="hlb-kicker">Hargrave 333M · Home of the Sub-1B Leaderboard</span>
          <h2 className="hlb-title">Sub-1B Live Benchmark Matrix</h2>
          <p className="hlb-sub">
            Hargrave 333M (~205 MB INT4-g64) aims to top the <strong>Sub-1B field</strong> across every capability and
            mind-science category while racing inside the Sub-400M division. Powered live by{' '}
            <code>/api/fleet/leaderboard</code>.
          </p>
        </div>
        <div className="hlb-switcher" role="group" aria-label="Leaderboard cohort">
          <button
            type="button"
            className={`hlb-pill${cohort === 'sub-1b' ? ' active' : ''}`}
            aria-pressed={cohort === 'sub-1b'}
            onClick={() => selectCohort('sub-1b')}
          >
            Sub-1B Matrix (#sub-1b)
          </button>
          <button
            type="button"
            className={`hlb-pill${cohort === 'sub-400m' ? ' active' : ''}`}
            aria-pressed={cohort === 'sub-400m'}
            onClick={() => selectCohort('sub-400m')}
          >
            Sub-400M Subset
          </button>
          <a className="hlb-pill hlb-link-pill" href="/models/ned-kelly/leaderboard#sub-400m">
            Ned Kelly Sub-400M →
          </a>
          <a className="hlb-pill hlb-link-pill" href="/leaderboard/evals">
            Eval Guides →
          </a>
        </div>
      </div>

      <FleetLeaderboard
        key={cohort}
        api={fleetApi}
        cohort={cohort}
        fightCardHref="/models/ned-kelly/leaderboard#fight-card"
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
        .hlb-link-pill {
          text-decoration: none;
          display: inline-flex;
          align-items: center;
        }
      `}</style>
    </section>
  );
}

const HargraveLeaderboard = withErrorBoundary(HargraveLeaderboardInner, 'HargraveLeaderboard');
export default HargraveLeaderboard;
