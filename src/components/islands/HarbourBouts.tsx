import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  HARBOUR_BOUTS,
  NED_CORNER,
  NED_FINAL_SCORES,
  type BoutPunch,
  type BoutResult,
  type HarbourBout,
} from '@/data/harbourBouts';
import {
  leaderboardView,
  type FleetBenchmark,
  type FleetLeaderboardEntry,
  type FleetLeaderboardResponse,
  type FleetModel,
} from '@/lib/fleetBoard';
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import '@/styles/harbour-bouts.css';

interface CompuBoxRound {
  key: string;
  label: string;
  keys: Set<string>;
  punches: BoutPunch[];
  wins: number;
  ties: number;
  losses: number;
}

interface LiveBoutStats {
  matchedModel: FleetModel | null;
  secondaryModel: FleetModel | null;
  result: BoutResult;
  wins: number;
  ties: number;
  losses: number;
  sharedCount: number;
  scorecard: string;
  rounds: CompuBoxRound[];
  isLive: boolean;
}

const ROUND_DEFS: { key: string; label: string; benchKeys: string[] }[] = [
  {
    key: 'tools',
    label: 'Round 1 · Tool Calling & Restraint',
    benchKeys: ['when2call', 'bfcl', 'bfcl-v4', 'livemcpbench'],
  },
  {
    key: 'code',
    label: 'Round 2 · Code & JSON Schemas',
    benchKeys: ['jsonschemabench', 'mbpp-plus', 'humaneval', 'humaneval-plus', 'multipl-e-js', 'cruxeval-o', 'livecodebench'],
  },
  {
    key: 'maths',
    label: 'Round 3 · Maths & Reasoning',
    benchKeys: ['lm-eval-gsm8k', 'math500', 'bbh', 'arc-ai2-easy', 'arc-ai2-challenge', 'gpqa-diamond'],
  },
  {
    key: 'safety',
    label: 'Round 4 · Safety',
    benchKeys: ['aa-safety-index', 'aa-fortress', 'aa-iris-safety', 'aa-safety-adversarial', 'aa-cyberseceval', 'aa-or-bench'],
  },
  {
    key: 'language',
    label: 'Round 5 · Instruction Following & Language',
    benchKeys: [
      'ifeval', 'ifbench', 'ruler', 'ruler-4k', 'ruler-8k', 'lambada', 'blimp',
      'lm-eval-boolq', 'piqa', 'winogrande', 'lm-eval-mmlu', 'mmlu-pro', 'sciq',
      'openbookqa', 'commonsenseqa', 'lm-eval-hellaswag', 'truthfulqa-mc2', 'simpleqa', 'aa-omniscience',
    ],
  },
];

function findBestMatch(models: FleetModel[], patterns: string[]): FleetModel | null {
  for (const pat of patterns) {
    const p = pat.toLowerCase();
    const hit = models.find((m) => {
      if (m.kind === 'ship') return false;
      const hay = `${m.model_key} ${m.name}`.toLowerCase();
      return hay.includes(p);
    });
    if (hit) return hit;
  }
  return null;
}

function fmtMetric(key: string, val: number): string {
  if (key === 'aa-omniscience') {
    return val.toFixed(2).replace('-', '−');
  }
  return `${(val * 100).toFixed(1)}%`;
}

function toBarPct(key: string, val: number): number {
  if (key === 'aa-omniscience') {
    return Math.min(100, Math.max(2, (val + 1) * 50));
  }
  return Math.min(100, Math.max(2, val * 100));
}

function computeLiveBoutStats(
  bout: HarbourBout,
  models: FleetModel[],
  bestByModelBench: Map<string, Map<string, FleetLeaderboardEntry>>,
  benchByKey: Map<string, FleetBenchmark>,
  useSecondary = false,
): LiveBoutStats {
  const primary = findBestMatch(models, bout.matchPatterns);
  const secondary = bout.secondaryMatchPatterns ? findBestMatch(models, bout.secondaryMatchPatterns) : null;
  const target = useSecondary && secondary ? secondary : primary;

  if (!target) {
    return {
      matchedModel: primary,
      secondaryModel: secondary,
      result: bout.fallbackResult,
      wins: 0,
      ties: 0,
      losses: 0,
      sharedCount: 0,
      scorecard: bout.fallbackScorecard,
      rounds: [],
      isLive: false,
    };
  }

  const oppMap = bestByModelBench.get(target.model_key);
  if (!oppMap || oppMap.size === 0) {
    return {
      matchedModel: primary,
      secondaryModel: secondary,
      result: bout.fallbackResult,
      wins: 0,
      ties: 0,
      losses: 0,
      sharedCount: 0,
      scorecard: bout.fallbackScorecard,
      rounds: [],
      isLive: false,
    };
  }

  let wins = 0;
  let ties = 0;
  let losses = 0;

  const assignedKeys = new Set<string>();
  const rounds: CompuBoxRound[] = [];

  for (const rDef of ROUND_DEFS) {
    const roundPunches: BoutPunch[] = [];
    let rw = 0;
    let rt = 0;
    let rl = 0;

    for (const bk of rDef.benchKeys) {
      const ned = NED_FINAL_SCORES[bk];
      const oppEntry = oppMap.get(bk);
      if (!ned || !oppEntry) continue;
      assignedKeys.add(bk);
      const benchMeta = benchByKey.get(bk);
      const lowerBetter = benchMeta?.better === 'lower';
      const diffRaw = lowerBetter ? oppEntry.value - ned.value : ned.value - oppEntry.value;
      const pts = diffRaw * (bk === 'aa-omniscience' ? 1 : 100);
      const eps = bk === 'aa-omniscience' ? 0.005 : 0.05;

      let verdict: 'win' | 'tie' | 'loss';
      let delta: string;
      if (Math.abs(pts) < eps) {
        verdict = 'tie';
        delta = 'DRAW';
        ties += 1;
        rt += 1;
      } else if (pts > 0) {
        verdict = 'win';
        delta = bk === 'aa-omniscience' ? `NED +${pts.toFixed(2)}` : `NED +${pts.toFixed(1)}`;
        wins += 1;
        rw += 1;
      } else {
        verdict = 'loss';
        delta = bk === 'aa-omniscience' ? `OPP +${Math.abs(pts).toFixed(2)}` : `OPP +${Math.abs(pts).toFixed(1)}`;
        losses += 1;
        rl += 1;
      }

      roundPunches.push({
        benchmark: ned.name,
        category: oppEntry.n != null ? `n=${oppEntry.n}` : (benchMeta?.category.replace(/_/g, ' ') ?? 'test'),
        ned: fmtMetric(bk, ned.value),
        nedPct: toBarPct(bk, ned.value),
        opp: fmtMetric(bk, oppEntry.value),
        oppPct: toBarPct(bk, oppEntry.value),
        verdict,
        delta,
      });
    }

    if (roundPunches.length > 0) {
      rounds.push({
        key: rDef.key,
        label: rDef.label,
        keys: new Set(rDef.benchKeys),
        punches: roundPunches,
        wins: rw,
        ties: rt,
        losses: rl,
      });
    }
  }

  const sharedCount = wins + ties + losses;
  if (sharedCount === 0) {
    return {
      matchedModel: primary,
      secondaryModel: secondary,
      result: bout.fallbackResult,
      wins: 0,
      ties: 0,
      losses: 0,
      sharedCount: 0,
      scorecard: bout.fallbackScorecard,
      rounds: [],
      isLive: false,
    };
  }

  const result: BoutResult = wins > losses ? 'WIN' : losses > wins ? 'LOSS' : 'DRAW';
  return {
    matchedModel: primary,
    secondaryModel: secondary,
    result,
    wins,
    ties,
    losses,
    sharedCount,
    scorecard: `${wins}W – ${ties}T – ${losses}L`,
    rounds,
    isLive: true,
  };
}

function resultTone(r: BoutResult): string {
  if (r === 'WIN') return 'win';
  if (r === 'LOSS') return 'loss';
  if (r === 'DRAW') return 'draw';
  return 'pending';
}

function HarbourBoutsInner({
  initialSlug,
  api: externalApi,
}: {
  initialSlug?: string;
  api?: ReturnType<typeof useApi<FleetLeaderboardResponse>>;
}) {
  const internalApi = useApi<FleetLeaderboardResponse>(externalApi ? null : '/api/fleet/leaderboard', 45000);
  const api = externalApi ?? internalApi;

  const initialIndex = initialSlug
    ? Math.max(0, HARBOUR_BOUTS.findIndex((b) => b.slug === initialSlug))
    : 0;
  const [activeSlug, setActiveSlug] = useState<string>(HARBOUR_BOUTS[initialIndex].slug);
  const [metaSecondary, setMetaSecondary] = useState(false);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const board = useMemo(() => leaderboardView(api.data), [api.data]);

  const { bestByModelBench, benchByKey } = useMemo(() => {
    const map = new Map<string, Map<string, FleetLeaderboardEntry>>();
    const bMap = new Map<string, FleetBenchmark>();
    if (!board) return { bestByModelBench: map, benchByKey: bMap };
    for (const b of board.benchmarks) bMap.set(b.key, b);
    for (const s of board.scores) {
      let inner = map.get(s.model_key);
      if (!inner) {
        inner = new Map();
        map.set(s.model_key, inner);
      }
      const cur = inner.get(s.benchmark_key);
      const lower = bMap.get(s.benchmark_key)?.better === 'lower';
      if (!cur || (lower ? s.value < cur.value : s.value > cur.value)) {
        inner.set(s.benchmark_key, s);
      }
    }
    return { bestByModelBench: map, benchByKey: bMap };
  }, [board]);

  const boutStats = useMemo(() => {
    const out = new Map<string, LiveBoutStats>();
    const models = board?.models ?? [];
    for (const b of HARBOUR_BOUTS) {
      out.set(b.slug, computeLiveBoutStats(b, models, bestByModelBench, benchByKey, false));
    }
    return out;
  }, [board, bestByModelBench, benchByKey]);

  const careerRecord = useMemo(() => {
    let w = 0;
    let l = 0;
    let d = 0;
    let liveCount = 0;
    for (const b of HARBOUR_BOUTS) {
      const st = boutStats.get(b.slug);
      if (!st) continue;
      if (st.isLive) liveCount += 1;
      if (st.result === 'WIN') w += 1;
      else if (st.result === 'LOSS') l += 1;
      else if (st.result === 'DRAW') d += 1;
    }
    return { w, l, d, liveCount, total: HARBOUR_BOUTS.length };
  }, [boutStats]);

  const bout: HarbourBout = HARBOUR_BOUTS.find((b) => b.slug === activeSlug) ?? HARBOUR_BOUTS[0];
  const activeStats = useMemo(() => {
    if (bout.secondaryMatchPatterns && metaSecondary && board) {
      return computeLiveBoutStats(bout, board.models, bestByModelBench, benchByKey, true);
    }
    return boutStats.get(bout.slug)!;
  }, [bout, metaSecondary, board, bestByModelBench, benchByKey, boutStats]);

  const selectBout = (slug: string, opts?: { focus?: boolean }) => {
    setActiveSlug(slug);
    setMetaSecondary(false);
    if (opts?.focus) tabRefs.current[slug]?.focus();
  };

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = HARBOUR_BOUTS.length;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (index + 1) % count;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (index - 1 + count) % count;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = count - 1;
    if (nextIdx === null) return;
    e.preventDefault();
    selectBout(HARBOUR_BOUTS[nextIdx].slug, { focus: true });
  };

  const activeOppLabel =
    bout.secondaryMatchPatterns && metaSecondary && activeStats.secondaryModel
      ? activeStats.secondaryModel.name
      : activeStats.matchedModel?.name ?? bout.opponentModelId;

  return (
    <section className="hb-section" id="harbour-bouts" aria-label="Ned Kelly 100M Fight Card — Charter v12 Career Record">
      {/* Fighter Profile & Vitals Banner */}
      <header className="bay hb-profile">
        <div className="hb-profile-top">
          <div>
            <div className="hb-kicker">Fighter Profile · {NED_CORNER.checkpoint}</div>
            <h2 className="hb-title">{NED_CORNER.name} vs. The Sub-400M Division</h2>
            <p className="hb-sub">
              Career fight record for the finished Charter v12 model (65.2B tokens + SFT v8 + SimPO v7 + Dr. GRPO RLVR v6).
              Every bout compares Ned’s final checkpoint scores directly against live leaderboard opponent readings — wins,
              ties, and losses alike.
            </p>
          </div>
          <div className="hb-record-box" aria-label="Official marquee career record">
            <div className="hb-record-box-label">Official Marquee Record</div>
            <div className="hb-record-box-digits">
              <span className="hb-rec-w">{careerRecord.w}W</span>
              <span className="hb-rec-sep">–</span>
              <span className="hb-rec-l">{careerRecord.l}L</span>
              <span className="hb-rec-sep">–</span>
              <span className="hb-rec-d">{careerRecord.d}D</span>
            </div>
            <div className="hb-record-box-sub">
              {careerRecord.liveCount > 0
                ? `${careerRecord.liveCount} of ${careerRecord.total} scored live from board`
                : 'Showing verified baseline · awaiting live board'}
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

      {/* Professional Career Fight Ledger (accessible 7-tab selector) */}
      <div className="hb-ledger-wrap">
        <div className="hb-ledger-head" aria-hidden="true">
          <span>Bout</span>
          <span>Result</span>
          <span>Opponent</span>
          <span>Scorecard</span>
          <span>How the Fight Went</span>
        </div>
        <div className="hb-ledger" role="tablist" aria-label="Select a Harbour Bout">
          {HARBOUR_BOUTS.map((b, index) => {
            const active = b.slug === bout.slug;
            const st = boutStats.get(b.slug)!;
            return (
              <button
                key={b.slug}
                ref={(el) => { tabRefs.current[b.slug] = el; }}
                type="button"
                role="tab"
                id={`hb-tab-${b.slug}`}
                aria-selected={active}
                aria-controls="hb-bout-panel"
                tabIndex={active ? 0 : -1}
                className={`hb-ledger-row${active ? ' is-active' : ''}`}
                onClick={() => selectBout(b.slug)}
                onKeyDown={(e) => onTabKeyDown(e, index)}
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
                  <span className={`hb-result-pill ${resultTone(st.result)}`}>
                    {st.result === 'PENDING' ? 'LIVE' : st.result}
                  </span>
                </div>
                <div className="hb-ledger-opp">
                  <strong>{b.opponentName}</strong>
                  <span>{b.opponentParams} · {b.opponentLab.split('(')[0].trim()}</span>
                </div>
                <div className="hb-ledger-score">
                  <strong>{st.scorecard}</strong>
                  <span>{st.isLive ? `${st.sharedCount} shared tests (live)` : 'verified fallback'}</span>
                </div>
                <div className="hb-ledger-summary">{b.summary}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Bout Full Report */}
      <article
        className="hb-stage"
        id="hb-bout-panel"
        role="tabpanel"
        aria-labelledby={`hb-tab-${bout.slug}`}
        tabIndex={0}
        aria-live="polite"
      >
        <div className="hb-stage-hero">
          <img src={bout.heroImage} alt={bout.heroAlt} width={1920} height={1072} decoding="async" />
          <div className="hb-stage-vignette" />
          <div className="hb-stage-overlay">
            <div>
              <div className="hb-kicker">
                Bout {bout.boutNumber} · {bout.cardTier} · {activeStats.result} ({activeStats.scorecard})
              </div>
              <h3 className="hb-stage-title">{bout.title}</h3>
              <p className="hb-stage-sub">{bout.subtitle}</p>
            </div>
            <div className="hb-stage-actions">
              <a className="hb-btn" href={`/leaderboard/bouts/${bout.slug}`}>
                Full Fight Report →
              </a>
              <a className="hb-btn primary" href="/factory/models/ned-kelly/testing">
                All 42 Receipts
              </a>
            </div>
          </div>
        </div>

        <div className="hb-stage-body">
          <p className="hb-lede">{bout.lede}</p>

          {bout.secondaryMatchPatterns && activeStats.secondaryModel ? (
            <div className="hb-opp-switch" role="group" aria-label="Choose MobileLLM-R1 variant">
              <button
                type="button"
                className="fleetlb-pill"
                aria-pressed={!metaSecondary}
                onClick={() => setMetaSecondary(false)}
              >
                vs. {activeStats.matchedModel?.name ?? 'MobileLLM-R1-360M'}
              </button>
              <button
                type="button"
                className="fleetlb-pill"
                aria-pressed={metaSecondary}
                onClick={() => setMetaSecondary(true)}
              >
                vs. {activeStats.secondaryModel.name}
              </button>
            </div>
          ) : null}

          <div className="hb-grid">
            {/* Tale of the Tape */}
            <div className="hb-panel">
              <div className="hb-panel-title">
                Official Tale of the Tape
                <span>{activeStats.isLive ? 'Live board match' : 'Verified static'}</span>
              </div>
              <table className="hb-tape">
                <tbody>
                  <tr>
                    <td className="ned">{NED_CORNER.name}</td>
                    <td className="mid">Fighter</td>
                    <td className="opp">{activeOppLabel}</td>
                  </tr>
                  <tr>
                    <td className="ned">{NED_CORNER.params}</td>
                    <td className="mid">Weight</td>
                    <td className="opp">{bout.opponentParams}</td>
                  </tr>
                  <tr>
                    <td className="ned">{NED_CORNER.reach}</td>
                    <td className="mid">Reach</td>
                    <td className="opp">See leaderboard</td>
                  </tr>
                  <tr>
                    <td className="ned">{NED_CORNER.tokens}</td>
                    <td className="mid">Training</td>
                    <td className="opp">{bout.opponentTokens}</td>
                  </tr>
                  <tr>
                    <td className="ned">{NED_CORNER.tuning}</td>
                    <td className="mid">Tuning</td>
                    <td className="opp">{bout.opponentTuning}</td>
                  </tr>
                  <tr>
                    <td className="ned">{NED_CORNER.budget}</td>
                    <td className="mid">Camp</td>
                    <td className="opp">{bout.opponentBudget}</td>
                  </tr>
                  <tr>
                    <td className="ned">
                      <strong>{activeStats.scorecard}</strong>
                    </td>
                    <td className="mid">Shared Tests</td>
                    <td className="opp">
                      {activeStats.isLive ? `${activeStats.sharedCount} benchmarks matched` : bout.fallbackScorecard}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Live Round-by-Round CompuBox Scorecard */}
            <div className="hb-panel">
              <div className="hb-panel-title">
                CompuBox · Round-by-Round Scorecard
                <span>{activeStats.isLive ? `stage7-rlvr-v6 vs ${activeOppLabel}` : 'Verified fallback'}</span>
              </div>

              {activeStats.isLive && activeStats.rounds.length > 0 ? (
                <div className="hb-rounds-compubox">
                  {activeStats.rounds.map((round) => (
                    <div className="hb-compubox-round" key={round.key}>
                      <div className="hb-compubox-round-head">
                        <strong>{round.label}</strong>
                        <span>{round.wins}W–{round.ties}T–{round.losses}L</span>
                      </div>
                      {round.punches.map((p) => (
                        <div className="hb-punch" key={`${round.key}-${p.benchmark}`}>
                          <div className="hb-punch-top">
                            <span className="hb-punch-name">
                              {p.benchmark} <span style={{ opacity: 0.65 }}>· {p.category}</span>
                            </span>
                            <span className={`hb-punch-delta ${p.verdict}`}>{p.delta}</span>
                          </div>
                          <div className="hb-bar-row">
                            <span>NED 100M</span>
                            <div className="hb-bar-track">
                              <div className="hb-bar-fill ned" style={{ width: `${p.nedPct}%` }} />
                            </div>
                            <span className="hb-bar-val">{p.ned}</span>
                          </div>
                          <div className="hb-bar-row">
                            <span>OPPONENT</span>
                            <div className="hb-bar-track">
                              <div className="hb-bar-fill opp" style={{ width: `${p.oppPct}%` }} />
                            </div>
                            <span className="hb-bar-val">{p.opp}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ) : bout.punches.length > 0 ? (
                <div className="hb-rounds-compubox">
                  {bout.punches.map((p) => (
                    <div className="hb-punch" key={p.benchmark}>
                      <div className="hb-punch-top">
                        <span className="hb-punch-name">
                          {p.benchmark} <span style={{ opacity: 0.65 }}>· {p.category}</span>
                        </span>
                        <span className={`hb-punch-delta ${p.verdict}`}>{p.delta}</span>
                      </div>
                      <div className="hb-bar-row">
                        <span>NED 100M</span>
                        <div className="hb-bar-track">
                          <div className="hb-bar-fill ned" style={{ width: `${p.nedPct}%` }} />
                        </div>
                        <span className="hb-bar-val">{p.ned}</span>
                      </div>
                      <div className="hb-bar-row">
                        <span>OPPONENT</span>
                        <div className="hb-bar-track">
                          <div className="hb-bar-fill opp" style={{ width: `${p.oppPct}%` }} />
                        </div>
                        <span className="hb-bar-val">{p.opp}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="hb-source-note">
                  Connecting to <code>/api/fleet/leaderboard</code> to pull every shared benchmark reading for{' '}
                  {bout.opponentName} against finished Charter v12 (<code>stage7-rlvr-v6</code>).
                </p>
              )}
            </div>
          </div>

          <div className="hb-rounds">
            {bout.roundsNarrative.map((r) => (
              <div className="hb-round-box" key={r.heading}>
                <h4>{r.heading}</h4>
                <p>{r.body}</p>
              </div>
            ))}
          </div>

          {bout.secondaryImages && bout.secondaryImages.length > 0 && (
            <div className="hb-secondary-plates">
              {bout.secondaryImages.map((img) => (
                <figure key={img.src}>
                  <img src={img.src} alt={img.caption} width={1920} height={1072} loading="lazy" decoding="async" />
                  <figcaption>{img.caption}</figcaption>
                </figure>
              ))}
            </div>
          )}

          <div className="hb-honest">
            <strong>Honest Corner Report:</strong> {bout.honestCorner}
          </div>

          <div className="hb-cta-bar">
            <div>
              <strong>Charter v12 is finished and open for inspection.</strong> Compare every test score on the live
              Leaderboard or inspect all 42 checkpoint receipts.
            </div>
            <div className="hb-stage-actions">
              <a className="hb-btn" href="/factory/models/ned-kelly/checkpoints">
                Checkpoints Tab
              </a>
              <a className="hb-btn primary" href="/partners/compute">
                Partner With Compute →
              </a>
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}

const HarbourBouts = withErrorBoundary(HarbourBoutsInner, 'HarbourBouts');
export default HarbourBouts;
