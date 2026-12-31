import { useMemo, useState } from 'react';
import {
  HARBOUR_BOUTS,
  NED_CORNER,
  type BoutPunch,
  type HarbourBout,
} from '@/data/harbourBouts';
import {
  boutResultTone,
  computeLiveBoutStats,
  indexLeaderboardVariants,
  type LiveBoutStats,
} from '@/lib/boutScoring';
import { evalHrefForBenchmark } from '@/lib/evalCatalog';
import {
  leaderboardView,
  type FleetLeaderboardResponse,
} from '@/lib/fleetBoard';
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import QueensberryRulesCharter from './QueensberryRulesCharter';
import '@/styles/harbour-bouts.css';

type BoutFilter = 'all' | 'shutouts' | 'decisions';
type BoutView = 'grid' | 'ledger';

const ROUND_PIPS: readonly { benchKey: string; short: string; label: string }[] = [
  { benchKey: 'when2call', short: 'Restraint', label: 'When2Call — knows when not to call a tool' },
  { benchKey: 'bfcl', short: '1-Turn', label: 'BFCL Single-Turn — one exact tool call' },
  { benchKey: 'bfcl-v4', short: 'Multi', label: 'BFCL v4 — multi-turn tool calls' },
  { benchKey: 'livemcpbench', short: 'MCP', label: 'LiveMCPBench — real server specs (replayed offline)' },
  { benchKey: 'jsonschemabench', short: 'JSON', label: 'JSONSchemaBench — strict structured output' },
];

function isShutout(st: LiveBoutStats, bout: HarbourBout): boolean {
  if (st.isLive) return st.wins === 5 && st.losses === 0 && st.ties === 0;
  return bout.fallbackScorecard.replace(/\s+/g, '') === '5W–0T–0L';
}

function isDecision32(st: LiveBoutStats, bout: HarbourBout): boolean {
  if (st.isLive) return st.wins === 3 && st.losses === 2 && st.ties === 0;
  return bout.fallbackScorecard.replace(/\s+/g, '') === '3W–0T–2L';
}

function weightParts(params: string): { size: string; badge: string | null } {
  const m = params.match(/^([^(]+?)\s*\(([^)]+)\)\s*$/);
  if (m) return { size: m[1].trim(), badge: m[2].trim() };
  return { size: params, badge: null };
}

function compactScorecard(scorecard: string): string {
  return scorecard.replace(/\s*–\s*/g, '–');
}

function findRoundPunch(
  benchKey: string,
  st: LiveBoutStats,
  bout: HarbourBout,
): BoutPunch | undefined {
  const pool = st.isLive && st.queensberryRound ? st.queensberryRound.punches : bout.punches;
  return pool.find((p) => p.benchKey === benchKey);
}

function HarbourBoutsInner({
  api: externalApi,
}: {
  api?: ReturnType<typeof useApi<FleetLeaderboardResponse>>;
}) {
  const internalApi = useApi<FleetLeaderboardResponse>(externalApi ? null : '/api/fleet/leaderboard', 45000);
  const api = externalApi ?? internalApi;

  const [filter, setFilter] = useState<BoutFilter>('all');
  const [view, setView] = useState<BoutView>('grid');

  const board = useMemo(() => leaderboardView(api.data), [api.data]);
  const { variantsByModel, benchByKey, nedLiveScores } = useMemo(() => indexLeaderboardVariants(board), [board]);

  const boutStats = useMemo(() => {
    const out = new Map<string, LiveBoutStats>();
    const models = board?.models ?? [];
    for (const b of HARBOUR_BOUTS) {
      out.set(
        b.slug,
        computeLiveBoutStats(b, models, variantsByModel, benchByKey, {
          nedLiveScores,
        }),
      );
    }
    return out;
  }, [board, variantsByModel, benchByKey, nedLiveScores]);

  const careerRecord = useMemo(() => {
    let w = 0;
    let l = 0;
    let d = 0;
    let shutouts = 0;
    let decisions32 = 0;
    let liveCount = 0;
    for (const b of HARBOUR_BOUTS) {
      const st = boutStats.get(b.slug);
      if (!st) continue;
      if (st.isLive) liveCount += 1;
      if (st.result === 'WIN') w += 1;
      else if (st.result === 'LOSS') l += 1;
      else if (st.result === 'DRAW') d += 1;
      if (isShutout(st, b)) shutouts += 1;
      if (isDecision32(st, b)) decisions32 += 1;
    }
    return { w, l, d, shutouts, decisions32, liveCount, total: HARBOUR_BOUTS.length };
  }, [boutStats]);

  const visibleBouts = useMemo(() => {
    if (filter === 'shutouts') {
      return HARBOUR_BOUTS.filter((b) => isShutout(boutStats.get(b.slug)!, b));
    }
    if (filter === 'decisions') {
      return HARBOUR_BOUTS.filter((b) => isDecision32(boutStats.get(b.slug)!, b));
    }
    return HARBOUR_BOUTS;
  }, [filter, boutStats]);

  const summaryParts = [`${careerRecord.total} bouts`];
  if (careerRecord.shutouts > 0) summaryParts.push(`${careerRecord.shutouts} shutouts (5–0)`);
  if (careerRecord.decisions32 > 0) summaryParts.push(`${careerRecord.decisions32} decisions (3–2)`);
  const summaryLine = summaryParts.join(' · ');

  return (
    <section className="hb-section" id="harbour-bouts" aria-label="Ned Kelly Fight Card — Queensberry Rules Tool-Calling Record">
      {/* Fighter Profile & Vitals Banner */}
      <header className="bay hb-profile">
        <div className="hb-profile-top">
          <div>
            <div className="hb-kicker">Queensberry Rules · {NED_CORNER.checkpoint}</div>
            <h2 className="hb-title">{NED_CORNER.name} vs. Models Under 400M Parameters</h2>
            <p className="hb-sub">
              Each bout puts <strong>Ned Kelly</strong> head-to-head against one published model checkpoint under the
              same five tool-calling tests:{' '}
              <a className="fleetlb-eval-link" href={evalHrefForBenchmark('when2call')}>When2Call</a>,{' '}
              <a className="fleetlb-eval-link" href={evalHrefForBenchmark('bfcl')}>BFCL Single-Turn</a>,{' '}
              <a className="fleetlb-eval-link" href={evalHrefForBenchmark('bfcl-v4')}>BFCL v4</a>,{' '}
              <a className="fleetlb-eval-link" href={evalHrefForBenchmark('livemcpbench')}>LiveMCPBench</a>, and{' '}
              <a className="fleetlb-eval-link" href={evalHrefForBenchmark('jsonschemabench')}>JSONSchemaBench</a>.
              Pick any bout for the full blow-by-blow account, or inspect every test in the{' '}
              <a className="fleetlb-eval-link" href="/leaderboard/evals">Eval Directory →</a>.
            </p>
          </div>
          <div className="hb-record-box" aria-label="Official Queensberry tool-calling record">
            <div className="hb-record-box-label">Head-to-Head Record</div>
            <div className="hb-record-box-digits">
              <span className="hb-rec-w">{careerRecord.w}W</span>
              <span className="hb-rec-sep">–</span>
              <span className="hb-rec-l">{careerRecord.l}L</span>
              <span className="hb-rec-sep">–</span>
              <span className="hb-rec-d">{careerRecord.d}D</span>
            </div>
            <div className="hb-record-box-sub">
              {careerRecord.liveCount > 0
                ? `${careerRecord.liveCount} of ${careerRecord.total} scored live (tool-use rounds)`
                : 'Verified baseline · awaiting live board'}
            </div>
          </div>
        </div>

        <dl className="hb-vitals">
          <div className="hb-vital"><dt>Weight</dt><dd>{NED_CORNER.params}</dd></div>
          <div className="hb-vital"><dt>Division</dt><dd>{NED_CORNER.division}</dd></div>
          <div className="hb-vital"><dt>Reach</dt><dd>{NED_CORNER.reach}</dd></div>
          <div className="hb-vital"><dt>Stance</dt><dd>{NED_CORNER.stance}</dd></div>
          <div className="hb-vital"><dt>Browser Weight</dt><dd>{NED_CORNER.browserWeight}</dd></div>
          <div className="hb-vital"><dt>Training</dt><dd>{NED_CORNER.tokens}</dd></div>
          <div className="hb-vital"><dt>Camp</dt><dd>{NED_CORNER.corner}</dd></div>
        </dl>
      </header>

      {/* Dedicated Queensberry Rules Charter */}
      <QueensberryRulesCharter nedLiveScores={nedLiveScores} board={board} />

      {/* 9-Bout Showcase Toolbar */}
      <div className="hb-showcase-head">
        <div>
          <div className="hb-kicker">Sub-400M Division · Same Questions, Same Rules</div>
          <h3 className="hb-showcase-title">The 9-Bout Fight Card</h3>
          <p className="hb-showcase-sub">{summaryLine}</p>
        </div>

        <div className="hb-showcase-controls">
          <div className="hb-pill-group" role="group" aria-label="Filter bouts by result">
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
            >
              All {careerRecord.total} Bouts
            </button>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={filter === 'shutouts'}
              onClick={() => setFilter('shutouts')}
            >
              5–0 Shutouts ({careerRecord.shutouts})
            </button>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={filter === 'decisions'}
              onClick={() => setFilter('decisions')}
            >
              3–2 Decisions ({careerRecord.decisions32})
            </button>
          </div>

          <div className="hb-pill-group" role="group" aria-label="Fight card layout">
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={view === 'grid'}
              onClick={() => setView('grid')}
            >
              Poster Grid
            </button>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={view === 'ledger'}
              onClick={() => setView('ledger')}
            >
              Scorecard Table
            </button>
          </div>
        </div>
      </div>

      {/* Empty filter guard */}
      {visibleBouts.length === 0 ? (
        <div className="hb-empty-filter">
          No bouts match this filter on the current live readings.{' '}
          <button type="button" className="fleetlb-pill" onClick={() => setFilter('all')}>
            Show all {careerRecord.total} bouts
          </button>
        </div>
      ) : view === 'grid' ? (
        /* 3×3 Fight Poster Grid — each card opens the full ringside story */
        <div className="hb-poster-grid" role="list" aria-label="All 9 Harbour Bouts">
          {visibleBouts.map((b, index) => {
            const st = boutStats.get(b.slug)!;
            const wp = weightParts(b.opponentParams);
            const resultLabel = st.result === 'PENDING' ? 'LIVE' : st.result;
            const scoreLabel = compactScorecard(st.scorecard);
            const footerMeta = st.isLive && st.activeVariant
              ? `${st.activeVariant.label} · ${st.sharedCount} MCP`
              : '5 Queensberry rounds';
            return (
              <a
                key={b.slug}
                role="listitem"
                href={`/leaderboard/bouts/${b.slug}`}
                className="hb-poster-card"
              >
                <div className="hb-poster-art">
                  <img
                    src={b.heroImage}
                    alt={b.heroAlt}
                    width={1920}
                    height={1072}
                    loading={index < 3 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                  <div className="hb-poster-scrim" aria-hidden="true" />
                  <div className="hb-poster-badges">
                    <span className="hb-poster-tier">#{b.boutNumber} · {b.cardTier}</span>
                    <span className={`hb-result-pill ${boutResultTone(st.result)}`}>
                      {resultLabel} · {scoreLabel}
                    </span>
                  </div>
                  {b.slug === 'allenai-olmicro' ? (
                    <span
                      className="hb-poster-base"
                      title="Fair-play disclosure: AllenAI published Olmicro-275M as a raw base checkpoint only"
                    >
                      @base
                    </span>
                  ) : null}
                </div>

                <div className="hb-poster-body">
                  <div className="hb-poster-opp">
                    <strong className="hb-poster-name">{b.opponentName}</strong>
                    <div className="hb-poster-meta">
                      <span className="hb-poster-lab">{b.opponentLab.split('(')[0].trim()} · {wp.size}</span>
                      {wp.badge ? <span className="hb-weight-badge">{wp.badge}</span> : null}
                    </div>
                  </div>

                  <div className="hb-round-pips" aria-label={`5-round Queensberry results vs ${b.opponentName}`}>
                    {ROUND_PIPS.map((rp) => {
                      const punch = findRoundPunch(rp.benchKey, st, b);
                      const tone = punch ? punch.verdict : 'pending';
                      const tip = punch
                        ? `${rp.label}: Ned ${punch.ned} vs Opp ${punch.opp} (${punch.delta})`
                        : `${rp.label}: awaiting reading`;
                      return (
                        <span
                          key={rp.benchKey}
                          className={`hb-pip ${tone}`}
                          title={tip}
                        >
                          {rp.short}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="hb-poster-footer">
                  <span className="hb-poster-variant">{footerMeta}</span>
                  <span className="hb-poster-story">Read Full Fight Story →</span>
                </div>
              </a>
            );
          })}
        </div>
      ) : (
        /* Scorecard Table View — each row opens the full ringside story */
        <div className="hb-ledger-wrap">
          <div className="hb-ledger-head" aria-hidden="true">
            <span>Bout</span>
            <span>Result</span>
            <span>Opponent</span>
            <span>Scorecard</span>
            <span>How the Fight Went</span>
          </div>
          <div className="hb-ledger" role="list" aria-label="All 9 Harbour Bouts">
            {visibleBouts.map((b) => {
              const st = boutStats.get(b.slug)!;
              return (
                <a
                  key={b.slug}
                  role="listitem"
                  href={`/leaderboard/bouts/${b.slug}`}
                  className="hb-ledger-row"
                >
                  <div className="hb-ledger-bout">
                    <img
                      className="hb-ledger-thumb"
                      src={b.heroImage}
                      alt={b.heroAlt}
                      width={1920}
                      height={1072}
                      decoding="async"
                    />
                    <span className="hb-ledger-num">#{b.boutNumber}</span>
                  </div>
                  <div>
                    <span className={`hb-result-pill ${boutResultTone(st.result)}`}>
                      {st.result === 'PENDING' ? 'LIVE' : st.result}
                    </span>
                  </div>
                  <div className="hb-ledger-opp">
                    <strong>{b.opponentName}</strong>
                    <span>{b.opponentParams} · {b.opponentLab.split('(')[0].trim()}</span>
                  </div>
                  <div className="hb-ledger-score">
                    <strong>{st.scorecard}</strong>
                    <span>{st.isLive ? `${st.sharedCount} MCP checks (Queensberry)` : 'verified MCP baseline'}</span>
                  </div>
                  <div className="hb-ledger-summary">{b.summary}</div>
                </a>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

const HarbourBouts = withErrorBoundary(HarbourBoutsInner, 'HarbourBouts');
export default HarbourBouts;
