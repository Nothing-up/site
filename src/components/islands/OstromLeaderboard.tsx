import { useEffect, useState } from 'react';
import { useApi } from '@/lib/useApi';
import type { FleetLeaderboardResponse } from '@/lib/fleetBoard';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import FleetLeaderboard, { type SizeFilter } from './FleetLeaderboard';

function sizeFromHash(hash: string): SizeFilter {
  const clean = hash.replace(/^#/, '').toLowerCase();
  if (clean === 'sub-400m' || clean === 'sub400') return 'sub-400m';
  if (clean === '400m-1b') return '400m-1b';
  if (clean === 'all') return 'all';
  return 'sub-1b';
}

function OstromLeaderboardInner() {
  const [size, setSize] = useState<SizeFilter>(() =>
    typeof window !== 'undefined' ? sizeFromHash(window.location.hash) : 'sub-1b',
  );
  const fleetApi = useApi<FleetLeaderboardResponse>('/api/fleet/leaderboard', 45000);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncHash = () => setSize(sizeFromHash(window.location.hash));
    syncHash();
    window.addEventListener('hashchange', syncHash);
    window.addEventListener('popstate', syncHash);
    document.addEventListener('astro:page-load', syncHash);
    return () => {
      window.removeEventListener('hashchange', syncHash);
      window.removeEventListener('popstate', syncHash);
      document.removeEventListener('astro:page-load', syncHash);
    };
  }, []);

  const selectSize = (next: SizeFilter) => {
    setSize(next);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', 'leaderboard');
      url.hash = `#${next === 'sub-400m' ? 'sub-400m' : next === '400m-1b' ? '400m-1b' : next === 'all' ? 'all' : 'sub-1b'}`;
      if (url.href !== window.location.href) {
        window.history.replaceState(window.history.state, '', url.toString());
      }
    }
  };

  const totalModels = fleetApi.data?.summary.total_models;
  const cohort = size === 'sub-400m' ? 'sub-400m' : 'sub-1b';

  return (
    <section className="hlb-wrap" id="sub-1b" aria-label="Ostrom Sub-1B leaderboard">
      <div className="hlb-topbar">
        <div className="hlb-intro">
          <span className="hlb-kicker">Ostrom · Live Benchmark Field</span>
          <h2 className="hlb-title">Sub-1B Leaderboard</h2>
          <p className="hlb-sub">
            Scoring the Sub-1B field on long-context recall, code/patch precision, restraint, sycophancy, and oversight invariance — the exact circuits a standalone open-weights watchdog model needs (<code>Ostrom-Audit</code> joins in Stage 3).
          </p>
        </div>

        <div className="hlb-controls-right">
          <div className="hlb-seg" role="group" aria-label="Model size cohort">
            <button
              type="button"
              className={`hlb-seg-btn${size === 'sub-1b' ? ' active' : ''}`}
              aria-pressed={size === 'sub-1b'}
              onClick={() => selectSize('sub-1b')}
            >
              Sub-1B (≤ 1B)
            </button>
            <button
              type="button"
              className={`hlb-seg-btn${size === 'sub-400m' ? ' active' : ''}`}
              aria-pressed={size === 'sub-400m'}
              onClick={() => selectSize('sub-400m')}
            >
              Sub-400M Subset
            </button>
            <button
              type="button"
              className={`hlb-seg-btn${size === '400m-1b' ? ' active' : ''}`}
              aria-pressed={size === '400m-1b'}
              onClick={() => selectSize('400m-1b')}
            >
              400M – 1B only
            </button>
            <button
              type="button"
              className={`hlb-seg-btn${size === 'all' ? ' active' : ''}`}
              aria-pressed={size === 'all'}
              onClick={() => selectSize('all')}
            >
              Include &gt; 1B{totalModels ? ` (${totalModels})` : ''}
            </button>
          </div>

          <div className="hlb-links">
            <a className="hlb-text-link" href="/models/ned-kelly/leaderboard#fight-card">
              Ned Kelly Fight Card ↗
            </a>
            <a className="hlb-text-link" href="/leaderboard/models">
              Model Portraits ↗
            </a>
            <a className="hlb-text-link" href="/leaderboard/evals">
              Eval Guides ↗
            </a>
          </div>
        </div>
      </div>

      <FleetLeaderboard
        api={fleetApi}
        cohort={cohort}
        externalSize={size}
        onExternalSizeChange={selectSize}
        fightCardHref="/models/ned-kelly/leaderboard#fight-card"
        compactHeader
      />

      <style>{`
        .hlb-wrap {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .hlb-topbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px 16px;
          padding-bottom: 12px;
          border-bottom: 1px solid rgba(201, 162, 74, 0.22);
        }
        .hlb-intro {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .hlb-kicker {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 10.5px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #c9a24a;
        }
        .hlb-title {
          font-family: 'EB Garamond Variable', Georgia, serif;
          font-size: clamp(22px, 2.5vw, 28px);
          font-weight: 500;
          color: #ebe4d6;
          margin: 0;
          line-height: 1.1;
        }
        .hlb-sub {
          margin: 4px 0 0;
          max-width: 68ch;
          font-size: 13px;
          line-height: 1.45;
          color: #90a4ad;
        }
        .hlb-sub code {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 11.5px;
          color: #d8b566;
        }
        .hlb-controls-right {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 10px 14px;
        }
        .hlb-seg {
          display: inline-flex;
          flex-wrap: wrap;
          border: 1px solid rgba(201, 162, 74, 0.34);
          border-radius: 3px;
          background: rgba(11, 10, 9, 0.55);
          overflow: hidden;
        }
        .hlb-seg-btn {
          appearance: none;
          cursor: pointer;
          border: 0;
          border-right: 1px solid rgba(201, 162, 74, 0.22);
          background: transparent;
          color: #90a4ad;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 11px;
          letter-spacing: 0.04em;
          padding: 6px 11px;
          transition: background-color 0.14s ease, color 0.14s ease;
        }
        .hlb-seg-btn:last-child {
          border-right: 0;
        }
        .hlb-seg-btn:hover {
          color: #ebe4d6;
          background: rgba(201, 162, 74, 0.12);
        }
        .hlb-seg-btn.active {
          color: #090d11;
          background: #c9a24a;
          font-weight: 700;
        }
        .hlb-links {
          display: inline-flex;
          align-items: center;
          gap: 12px;
        }
        .hlb-text-link {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 11px;
          letter-spacing: 0.04em;
          color: #d8b566;
          text-decoration: none;
          white-space: nowrap;
        }
        .hlb-text-link:hover {
          color: #ebe4d6;
          text-decoration: underline;
        }
      `}</style>
    </section>
  );
}

const OstromLeaderboard = withErrorBoundary(OstromLeaderboardInner, 'OstromLeaderboard');
export default OstromLeaderboard;
