import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  HARBOUR_BOUTS,
  NED_CORNER,
  NED_FINAL_SCORES,
  type BoutPunch,
  type BoutResult,
  type HarbourBout,
} from '@/data/harbourBouts';
import { QUEENSBERRY_BENCH_KEYS } from '@/components/islands/FleetLeaderboard';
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
  punches: BoutPunch[];
  wins: number;
  ties: number;
  losses: number;
}

interface OpponentVariant {
  variantKey: string;
  label: string;
  scores: Map<string, FleetLeaderboardEntry>;
  mcpCount: number;
}

interface LiveBoutStats {
  matchedModel: FleetModel | null;
  secondaryModel: FleetModel | null;
  variants: OpponentVariant[];
  activeVariant: OpponentVariant | null;
  result: BoutResult;
  wins: number;
  ties: number;
  losses: number;
  sharedCount: number;
  scorecard: string;
  queensberryRound: CompuBoxRound | null;
  undercardRounds: CompuBoxRound[];
  undercardSummary: { wins: number; ties: number; losses: number; total: number };
  isLive: boolean;
}

const QUEENSBERRY_ROUND_DEF = {
  key: 'queensberry-mcp',
  label: 'Queensberry Rules · MCP Tool Calling (Official)',
  benchKeys: [...QUEENSBERRY_BENCH_KEYS],
};

const UNDERCARD_ROUND_DEFS: { key: string; label: string; benchKeys: string[] }[] = [
  {
    key: 'code',
    label: 'Undercard · Executable Code',
    benchKeys: ['mbpp-plus', 'humaneval', 'humaneval-plus', 'multipl-e-js', 'cruxeval-o', 'livecodebench'],
  },
  {
    key: 'maths',
    label: 'Undercard · Maths & Reasoning',
    benchKeys: ['lm-eval-gsm8k', 'math500', 'bbh', 'arc-ai2-easy', 'arc-ai2-challenge', 'gpqa-diamond'],
  },
  {
    key: 'safety',
    label: 'Undercard · Safety',
    benchKeys: ['aa-safety-index', 'aa-fortress', 'aa-iris-safety', 'aa-safety-adversarial', 'aa-cyberseceval', 'aa-or-bench'],
  },
  {
    key: 'language',
    label: 'Undercard · Trivia, Prose & Instructions',
    benchKeys: [
      'ifeval', 'ifbench', 'ruler', 'ruler-4k', 'ruler-8k', 'lambada', 'blimp',
      'lm-eval-boolq', 'piqa', 'winogrande', 'lm-eval-mmlu', 'mmlu-pro', 'sciq',
      'openbookqa', 'commonsenseqa', 'lm-eval-hellaswag', 'truthfulqa-mc2', 'simpleqa', 'aa-omniscience',
    ],
  },
];

function variantLabelOf(e: Pick<FleetLeaderboardEntry, 'variant_key' | 'base' | 'tuning'>): string {
  const parts = [e.base, e.tuning].filter(Boolean);
  if (parts.length) return parts.join(' · ');
  const tail = e.variant_key.split('@')[1] || e.variant_key;
  return tail || 'base';
}

function buildRound(
  def: { key: string; label: string; benchKeys: string[] },
  oppMap: Map<string, FleetLeaderboardEntry>,
  benchByKey: Map<string, FleetBenchmark>,
): CompuBoxRound | null {
  const punches: BoutPunch[] = [];
  let wins = 0;
  let ties = 0;
  let losses = 0;

  for (const bk of def.benchKeys) {
    const ned = NED_FINAL_SCORES[bk];
    const oppEntry = oppMap.get(bk);
    if (!ned || !oppEntry) continue;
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
    } else if (pts > 0) {
      verdict = 'win';
      delta = bk === 'aa-omniscience' ? `NED +${pts.toFixed(2)}` : `NED +${pts.toFixed(1)}`;
      wins += 1;
    } else {
      verdict = 'loss';
      delta = bk === 'aa-omniscience' ? `OPP +${Math.abs(pts).toFixed(2)}` : `OPP +${Math.abs(pts).toFixed(1)}`;
      losses += 1;
    }

    punches.push({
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

  if (punches.length === 0) return null;
  return { key: def.key, label: def.label, punches, wins, ties, losses };
}

function pickDefaultVariant(variants: OpponentVariant[], preferred: string[]): OpponentVariant | null {
  if (!variants.length) return null;
  const withMcp = variants.filter((v) => v.mcpCount > 0);
  const pool = withMcp.length ? withMcp : variants;
  for (const pref of preferred) {
    const p = pref.toLowerCase();
    const hit = pool.find((v) => `${v.variantKey} ${v.label}`.toLowerCase().includes(p));
    if (hit) return hit;
  }
  return [...pool].sort((a, b) => b.mcpCount - a.mcpCount || b.scores.size - a.scores.size)[0];
}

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
  variantsByModel: Map<string, OpponentVariant[]>,
  benchByKey: Map<string, FleetBenchmark>,
  opts?: { useSecondary?: boolean; chosenVariantKey?: string | null },
): LiveBoutStats {
  const primary = findBestMatch(models, bout.matchPatterns);
  const secondary = bout.secondaryMatchPatterns ? findBestMatch(models, bout.secondaryMatchPatterns) : null;
  const target = opts?.useSecondary && secondary ? secondary : primary;

  const emptyFallback = (): LiveBoutStats => ({
    matchedModel: primary,
    secondaryModel: secondary,
    variants: [],
    activeVariant: null,
    result: bout.fallbackResult,
    wins: 0,
    ties: 0,
    losses: 0,
    sharedCount: 0,
    scorecard: bout.fallbackScorecard,
    queensberryRound: null,
    undercardRounds: [],
    undercardSummary: { wins: 0, ties: 0, losses: 0, total: 0 },
    isLive: false,
  });

  if (!target) return emptyFallback();

  const variants = variantsByModel.get(target.model_key) ?? [];
  const activeVariant =
    (opts?.chosenVariantKey ? variants.find((v) => v.variantKey === opts.chosenVariantKey) : null) ??
    pickDefaultVariant(variants, bout.preferredVariants);

  if (!activeVariant || activeVariant.scores.size === 0) return emptyFallback();

  // Official Queensberry Rules decision: strictly the 5 MCP tool-calling checks against ONE single variant
  const queensberryRound = buildRound(QUEENSBERRY_ROUND_DEF, activeVariant.scores, benchByKey);
  const undercardRounds = UNDERCARD_ROUND_DEFS.map((d) => buildRound(d, activeVariant.scores, benchByKey)).filter(
    (r): r is CompuBoxRound => r !== null,
  );
  const undercardSummary = undercardRounds.reduce(
    (acc, r) => ({
      wins: acc.wins + r.wins,
      ties: acc.ties + r.ties,
      losses: acc.losses + r.losses,
      total: acc.total + r.punches.length,
    }),
    { wins: 0, ties: 0, losses: 0, total: 0 },
  );

  if (!queensberryRound || queensberryRound.punches.length === 0) {
    return {
      ...emptyFallback(),
      variants,
      activeVariant,
      undercardRounds,
      undercardSummary,
    };
  }

  const { wins, ties, losses } = queensberryRound;
  const sharedCount = wins + ties + losses;
  const result: BoutResult = wins > losses ? 'WIN' : losses > wins ? 'LOSS' : 'DRAW';

  return {
    matchedModel: primary,
    secondaryModel: secondary,
    variants,
    activeVariant,
    result,
    wins,
    ties,
    losses,
    sharedCount,
    scorecard: `${wins}W – ${ties}T – ${losses}L`,
    queensberryRound,
    undercardRounds,
    undercardSummary,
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
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const board = useMemo(() => leaderboardView(api.data), [api.data]);

  // Group opponent readings per single variant_key so a multi-variant family (e.g. Falcon-H1-Tiny-90M or Gemma-3-270M)
  // is ALWAYS fought one real published model at a time — never as a synthetic max across 3–4 separate models.
  const { variantsByModel, benchByKey } = useMemo(() => {
    const byModel = new Map<string, Map<string, OpponentVariant>>();
    const bMap = new Map<string, FleetBenchmark>();
    const qSet = new Set(QUEENSBERRY_BENCH_KEYS);
    if (!board) return { variantsByModel: new Map<string, OpponentVariant[]>(), benchByKey: bMap };
    for (const b of board.benchmarks) bMap.set(b.key, b);
    for (const s of board.scores) {
      if (s.kind === 'ship') continue;
      let vMap = byModel.get(s.model_key);
      if (!vMap) {
        vMap = new Map();
        byModel.set(s.model_key, vMap);
      }
      const vk = s.variant_key || `${s.model_key}@${variantLabelOf(s)}`;
      let entry = vMap.get(vk);
      if (!entry) {
        entry = { variantKey: vk, label: variantLabelOf(s), scores: new Map(), mcpCount: 0 };
        vMap.set(vk, entry);
      }
      const cur = entry.scores.get(s.benchmark_key);
      if (!cur) {
        entry.scores.set(s.benchmark_key, s);
        if (qSet.has(s.benchmark_key)) entry.mcpCount += 1;
      } else {
        const lower = bMap.get(s.benchmark_key)?.better === 'lower';
        if ((lower && s.value < cur.value) || (!lower && s.value > cur.value)) {
          entry.scores.set(s.benchmark_key, s);
        }
      }
    }
    const out = new Map<string, OpponentVariant[]>();
    for (const [mk, vMap] of byModel.entries()) {
      out.set(mk, [...vMap.values()]);
    }
    return { variantsByModel: out, benchByKey: bMap };
  }, [board]);

  const boutStats = useMemo(() => {
    const out = new Map<string, LiveBoutStats>();
    const models = board?.models ?? [];
    for (const b of HARBOUR_BOUTS) {
      out.set(
        b.slug,
        computeLiveBoutStats(b, models, variantsByModel, benchByKey, {
          chosenVariantKey: selectedVariants[b.slug] ?? null,
        }),
      );
    }
    return out;
  }, [board, variantsByModel, benchByKey, selectedVariants]);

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
      return computeLiveBoutStats(bout, board.models, variantsByModel, benchByKey, {
        useSecondary: true,
        chosenVariantKey: selectedVariants[`${bout.slug}:secondary`] ?? null,
      });
    }
    return boutStats.get(bout.slug)!;
  }, [bout, metaSecondary, board, variantsByModel, benchByKey, boutStats, selectedVariants]);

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

  const baseOppName =
    bout.secondaryMatchPatterns && metaSecondary && activeStats.secondaryModel
      ? activeStats.secondaryModel.name
      : activeStats.matchedModel?.name ?? bout.opponentModelId;
  const activeOppLabel = activeStats.activeVariant
    ? `${baseOppName} (${activeStats.activeVariant.label})`
    : baseOppName;

  const activeVariantStorageKey = bout.secondaryMatchPatterns && metaSecondary ? `${bout.slug}:secondary` : bout.slug;

  return (
    <section className="hb-section" id="harbour-bouts" aria-label="Ned Kelly 100M Fight Card — Queensberry Rules MCP Record">
      {/* Fighter Profile & Vitals Banner */}
      <header className="bay hb-profile">
        <div className="hb-profile-top">
          <div>
            <div className="hb-kicker">Queensberry Rules · {NED_CORNER.checkpoint}</div>
            <h2 className="hb-title">{NED_CORNER.name} vs. The Sub-400M Division</h2>
            <p className="hb-sub">
              Official bouts are decided strictly under <strong>Queensberry Rules</strong> — head-to-head across the 5
              MCP tool-calling checks (When2Call, BFCL ST, BFCL v4, LiveMCPBench, JSONSchemaBench) against one real
              opponent variant at a time. General trivia, coding, and safety are logged in the non-title undercard.
            </p>
          </div>
          <div className="hb-record-box" aria-label="Official Queensberry MCP marquee record">
            <div className="hb-record-box-label">Queensberry MCP Record</div>
            <div className="hb-record-box-digits">
              <span className="hb-rec-w">{careerRecord.w}W</span>
              <span className="hb-rec-sep">–</span>
              <span className="hb-rec-l">{careerRecord.l}L</span>
              <span className="hb-rec-sep">–</span>
              <span className="hb-rec-d">{careerRecord.d}D</span>
            </div>
            <div className="hb-record-box-sub">
              {careerRecord.liveCount > 0
                ? `${careerRecord.liveCount} of ${careerRecord.total} scored live (MCP only)`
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
                  <span>{st.isLive ? `${st.sharedCount} MCP checks (Queensberry)` : 'verified MCP baseline'}</span>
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
            <div className="hb-opp-switch" role="group" aria-label="Choose MobileLLM-R1 weight">
              <span className="hb-switch-label">Opponent Weight</span>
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

          {activeStats.variants.length > 1 ? (
            <div className="hb-opp-switch" role="group" aria-label="Choose single opponent variant">
              <span className="hb-switch-label">Single Variant (1 vs 1)</span>
              {activeStats.variants.map((v) => {
                const isSel = activeStats.activeVariant?.variantKey === v.variantKey;
                return (
                  <button
                    key={v.variantKey}
                    type="button"
                    className="fleetlb-pill"
                    aria-pressed={isSel}
                    onClick={() =>
                      setSelectedVariants((prev) => ({
                        ...prev,
                        [activeVariantStorageKey]: v.variantKey,
                      }))
                    }
                  >
                    {v.label} ({v.mcpCount} MCP)
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="hb-grid">
            {/* Tale of the Tape */}
            <div className="hb-panel">
              <div className="hb-panel-title">
                Official Tale of the Tape
                <span>{activeStats.isLive ? 'Single-variant live match' : 'Verified static'}</span>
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
                    <td className="mid">Queensberry MCP</td>
                    <td className="opp">
                      {activeStats.isLive ? `${activeStats.sharedCount} MCP checks matched` : bout.fallbackScorecard}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Live Queensberry Rules CompuBox Scorecard */}
            <div className="hb-panel">
              <div className="hb-panel-title">
                Queensberry Scorecard · MCP Tool Calling
                <span>{activeStats.isLive ? `stage7-rlvr-v6 vs ${activeOppLabel}` : 'Verified fallback'}</span>
              </div>

              {activeStats.isLive && activeStats.queensberryRound ? (
                <div className="hb-rounds-compubox">
                  <div className="hb-compubox-round">
                    <div className="hb-compubox-round-head">
                      <strong>{activeStats.queensberryRound.label}</strong>
                      <span>
                        {activeStats.queensberryRound.wins}W–{activeStats.queensberryRound.ties}T–
                        {activeStats.queensberryRound.losses}L
                      </span>
                    </div>
                    {activeStats.queensberryRound.punches.map((p) => (
                      <div className="hb-punch" key={`qb-${p.benchmark}`}>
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
                  Connecting to <code>/api/fleet/leaderboard</code> to pull every Queensberry MCP benchmark reading for{' '}
                  {bout.opponentName} against finished Charter v12 (<code>stage7-rlvr-v6</code>).
                </p>
              )}

              {activeStats.undercardRounds.length > 0 ? (
                <details className="hb-undercard">
                  <summary>
                    Non-Title Undercard · Outside Queensberry Rules ({activeStats.undercardSummary.wins}W–
                    {activeStats.undercardSummary.ties}T–{activeStats.undercardSummary.losses}L across{' '}
                    {activeStats.undercardSummary.total} non-MCP tests)
                  </summary>
                  <div className="hb-rounds-compubox hb-undercard-body">
                    {activeStats.undercardRounds.map((round) => (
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
                </details>
              ) : null}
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
