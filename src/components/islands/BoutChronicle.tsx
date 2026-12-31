import { useMemo, useState } from 'react';
import { Check, Copy, Play, Share2 } from 'lucide-react';
import {
  HARBOUR_BOUTS,
  NED_CORNER,
  type BoutPunch,
  type HarbourBout,
} from '@/data/harbourBouts';
import { getBoutChronicle } from '@/data/boutJournalism';
import {
  boutResultTone,
  computeLiveBoutStats,
  indexLeaderboardVariants,
  pickDefaultVariant,
} from '@/lib/boutScoring';
import { inlineLinked } from '@/lib/inline';
import { evalHrefForBenchmark } from '@/lib/evalCatalog';
import { leaderboardView, type FleetLeaderboardResponse } from '@/lib/fleetBoard';
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import LaunchCaptureBar from '@/components/LaunchCaptureBar';
import '@/styles/harbour-bouts.css';
import '@/styles/bout-chronicle.css';
import '@/styles/eval-pages.css';

type ScorecardFilter = 'all' | 'win' | 'tie' | 'loss';

interface ScorecardRow {
  key: string;
  benchKey?: string;
  benchmark: string;
  roundLabel: string;
  isQueensberry: boolean;
  category: string;
  ned: string;
  opp: string;
  verdict: 'win' | 'tie' | 'loss';
  delta: string;
}

function BoutChronicleInner({
  slug,
  api: externalApi,
}: {
  slug: string;
  api?: ReturnType<typeof useApi<FleetLeaderboardResponse>>;
}) {
  const internalApi = useApi<FleetLeaderboardResponse>(externalApi ? null : '/api/fleet/leaderboard', 45000);
  const api = externalApi ?? internalApi;

  const boutIndex = Math.max(
    0,
    HARBOUR_BOUTS.findIndex((b) => b.slug === slug),
  );
  const bout: HarbourBout = HARBOUR_BOUTS[boutIndex];
  const chronicle = getBoutChronicle(bout.slug);
  const prevBout = HARBOUR_BOUTS[(boutIndex - 1 + HARBOUR_BOUTS.length) % HARBOUR_BOUTS.length];
  const nextBout = HARBOUR_BOUTS[(boutIndex + 1) % HARBOUR_BOUTS.length];

  const [metaSecondary, setMetaSecondary] = useState(false);
  const [chosenVariantKey, setChosenVariantKey] = useState<string | null>(null);
  const [scoreFilter, setScoreFilter] = useState<ScorecardFilter>('all');
  const [copiedCard, setCopiedCard] = useState(false);

  const board = useMemo(() => leaderboardView(api.data), [api.data]);
  const { variantsByModel, benchByKey, nedLiveScores } = useMemo(() => indexLeaderboardVariants(board), [board]);

  const stats = useMemo(
    () =>
      computeLiveBoutStats(bout, board?.models ?? [], variantsByModel, benchByKey, {
        useSecondary: metaSecondary,
        chosenVariantKey,
        nedLiveScores,
      }),
    [bout, board, variantsByModel, benchByKey, metaSecondary, chosenVariantKey, nedLiveScores],
  );

  // Map each Queensberry round key ('when2call', 'bfcl', 'bfcl-v4', 'livemcpbench', 'jsonschemabench')
  // to its live punch when available, or its verified static fallback punch otherwise.
  const punchByBenchKey = useMemo(() => {
    const map = new Map<string, BoutPunch>();
    const source = stats.isLive && stats.queensberryRound ? stats.queensberryRound.punches : bout.punches;
    for (const p of source) {
      if (p.benchKey) map.set(p.benchKey, p);
    }
    return map;
  }, [stats, bout.punches]);

  // Unified full scorecard table (Queensberry + live Undercard when online, or verified Queensberry fallback)
  const allScorecardRows = useMemo<ScorecardRow[]>(() => {
    const rows: ScorecardRow[] = [];
    const qbPunches = stats.isLive && stats.queensberryRound ? stats.queensberryRound.punches : bout.punches;
    for (const p of qbPunches) {
      rows.push({
        key: `qb-${p.benchKey ?? p.benchmark}`,
        benchKey: p.benchKey,
        benchmark: p.benchmark,
        roundLabel: 'Queensberry MCP',
        isQueensberry: true,
        category: p.category,
        ned: p.ned,
        opp: p.opp,
        verdict: p.verdict,
        delta: p.delta,
      });
    }
    for (const round of stats.undercardRounds) {
      for (const p of round.punches) {
        rows.push({
          key: `${round.key}-${p.benchKey ?? p.benchmark}`,
          benchKey: p.benchKey,
          benchmark: p.benchmark,
          roundLabel: round.label.replace(/^Undercard · /, ''),
          isQueensberry: false,
          category: p.category,
          ned: p.ned,
          opp: p.opp,
          verdict: p.verdict,
          delta: p.delta,
        });
      }
    }
    return rows;
  }, [stats, bout.punches]);

  const filteredScorecardRows = useMemo(() => {
    if (scoreFilter === 'all') return allScorecardRows;
    return allScorecardRows.filter((r) => r.verdict === scoreFilter);
  }, [allScorecardRows, scoreFilter]);

  const filterCounts = useMemo(
    () => ({
      all: allScorecardRows.length,
      win: allScorecardRows.filter((r) => r.verdict === 'win').length,
      tie: allScorecardRows.filter((r) => r.verdict === 'tie').length,
      loss: allScorecardRows.filter((r) => r.verdict === 'loss').length,
    }),
    [allScorecardRows],
  );

  const baseOppName =
    bout.secondaryMatchPatterns && metaSecondary && stats.secondaryModel
      ? stats.secondaryModel.name
      : stats.matchedModel?.name ?? bout.opponentModelId;
  const activeOppLabel = stats.activeVariant ? `${baseOppName} (${stats.activeVariant.label})` : baseOppName;
  const tone = boutResultTone(stats.result);

  const defaultVariant = useMemo(
    () => pickDefaultVariant(stats.variants, bout.preferredVariants),
    [stats.variants, bout.preferredVariants],
  );
  const isNonDefaultVariant =
    metaSecondary ||
    Boolean(
      chosenVariantKey &&
        defaultVariant &&
        chosenVariantKey !== defaultVariant.variantKey,
    );
  const isMeta140 = Boolean(metaSecondary && bout.secondaryMatchPatterns && bout.slug === 'meta-mobilellm');
  const displayOppWeight = isMeta140 ? '140M' : bout.opponentParams.split(' ')[0];
  const displayOppParams = isMeta140 ? '140M (1.4× heavier)' : bout.opponentParams;

  const billResults = useMemo(() => {
    const models = board?.models ?? [];
    return new Map(
      HARBOUR_BOUTS.map((b) => [
        b.slug,
        computeLiveBoutStats(b, models, variantsByModel, benchByKey, { nedLiveScores }).result,
      ]),
    );
  }, [board, variantsByModel, benchByKey, nedLiveScores]);

  return (
    <article className="bc-page" aria-labelledby="bc-article-headline">
      {/* Top Fight-Bill Ticker */}
      <div className="bc-topbar">
        <a className="bc-back" href="/models/ned-kelly/leaderboard#fight-card">
          ← Back to Fight Card (All {HARBOUR_BOUTS.length} Bouts)
        </a>
        <div className="bc-topbar-meta">
          <span>
            <span className="bc-live-dot" aria-hidden="true" />
            Bout #{bout.boutNumber} of {HARBOUR_BOUTS.length} · {bout.cardTier}
          </span>
          <span>·</span>
          <span>
            {stats.isLive ? 'Live Board Synced' : 'Verified 23 Dec 2026 Baseline'}
          </span>
        </div>
      </div>

      {/* Hero Fight Poster */}
      <header className="bc-poster">
        <div className="bc-poster-frame">
          <img
            src={bout.heroImage}
            alt={bout.heroAlt}
            width={1920}
            height={1072}
            decoding="async"
          />
          <div className="bc-poster-vignette" />
          <div className="bc-poster-ribbons">
            <span className="bc-badge">
              Bout #{bout.boutNumber} · {bout.cardTier}
            </span>
            <span className={`bc-badge verdict-${tone}`}>
              Queensberry Decision: {stats.result} ({stats.scorecard})
            </span>
          </div>
          <div className="bc-poster-matchup">
            <div className="bc-corner-bill ned">
              <div className="bc-corner-name">{NED_CORNER.name}</div>
              <div className="bc-corner-sub">
                {NED_CORNER.params} · {NED_CORNER.budget} · 65.1B Tokens
              </div>
            </div>
            <div className="bc-vs" aria-hidden="true">
              VS
            </div>
            <div className="bc-corner-bill opp">
              <div className="bc-corner-name">{bout.opponentName}</div>
              <div className="bc-corner-sub">
                {bout.opponentParams} · {bout.opponentLab.split('(')[0].trim()}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Broadsheet Editorial Masthead */}
      <section className="bay bc-masthead">
        <div className="bc-kicker">{chronicle.kicker}</div>
        <h1 className="bc-headline" id="bc-article-headline">
          {chronicle.headline}
        </h1>
        <p className="bc-dek">{inlineLinked(chronicle.dek, `/leaderboard/bouts/${bout.slug}`)}</p>
        <div className="bc-byline">
          <span>
            By <strong>{chronicle.byline}</strong> · {chronicle.publishedDate} · {chronicle.readMinutes} min read
          </span>
          <span>
            Checkpoint: <strong>{NED_CORNER.checkpoint}</strong>
          </span>
        </div>

        {/* 1-Click Share & Copy Scorecard Strip */}
        <div className="bc-share-strip" role="group" aria-label="Share this bout scorecard">
          <button
            type="button"
            className="bc-share-btn primary"
            onClick={() => {
              const url = `https://nothingup.org/leaderboard/bouts/${bout.slug}`;
              const lines = [
                `Harbour Bout #${bout.boutNumber}: Ned Kelly (${stats.scorecard} ${stats.result}) vs ${bout.opponentName}`,
                `64.8 MB offline browser download · $131.68 direct RTX 5090 ($229.84 all-in)`,
                ...allScorecardRows
                  .filter((r) => r.isQueensberry)
                  .map((p) => `- ${p.benchmark}: Ned ${p.ned} vs ${p.opp} (${p.delta})`),
                `Receipts & live browser demo: ${url}`,
              ].join('\n');
              void navigator.clipboard?.writeText(lines).then(() => {
                setCopiedCard(true);
                setTimeout(() => setCopiedCard(false), 2200);
              });
            }}
          >
            {copiedCard ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
            <span>{copiedCard ? 'Scorecard Copied' : 'Copy Scorecard'}</span>
          </button>
          <a
            className="bc-share-btn"
            href={`https://x.com/intent/tweet?text=${encodeURIComponent(
              `Ned Kelly (64.8 MB offline, $132 RTX 5090) vs ${bout.opponentName}: ${stats.scorecard} tool-use ${stats.result}. Every receipt public:`,
            )}&url=${encodeURIComponent(`https://nothingup.org/leaderboard/bouts/${bout.slug}`)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Share2 size={13} aria-hidden="true" />
            <span>Share on X</span>
          </a>
          <a
            className="bc-share-btn"
            href={`https://bsky.app/intent/compose?text=${encodeURIComponent(
              `Ned Kelly (64.8 MB offline, $132 RTX 5090) vs ${bout.opponentName}: ${stats.scorecard} tool-use ${stats.result}. Full receipts: https://nothingup.org/leaderboard/bouts/${bout.slug}`,
            )}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Share2 size={13} aria-hidden="true" />
            <span>Bluesky</span>
          </a>
          <a
            className="bc-share-btn"
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
              `https://nothingup.org/leaderboard/bouts/${bout.slug}`,
            )}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Share2 size={13} aria-hidden="true" />
            <span>LinkedIn</span>
          </a>
          <a
            className="bc-share-btn"
            href="/try"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              window.dispatchEvent(new CustomEvent('thorp:chat', { detail: { theatre: true } }));
            }}
          >
            <Play size={13} aria-hidden="true" />
            <span>Try Ned Kelly Live →</span>
          </a>
        </div>
      </section>

      {/* 4-Tile Ringside Scoreboard Strip */}
      <section className="bc-strip" aria-label="Fight summary telemetry">
        <div className="bc-tile">
          <div className={`bc-tile-val is-${tone}`}>{stats.scorecard}</div>
          <div className="bc-tile-lbl">Queensberry MCP</div>
          <div className="bc-tile-sub">
            Official {stats.result} · {stats.sharedCount} MCP rounds
          </div>
        </div>
        <div className="bc-tile">
          <div className="bc-tile-val">{displayOppWeight}</div>
          <div className="bc-tile-lbl">Opponent Weight</div>
          <div className="bc-tile-sub">vs. Ned’s {NED_CORNER.params}</div>
        </div>
        <div className="bc-tile">
          <div className="bc-tile-val">
            {stats.undercardSummary.total > 0
              ? `${stats.undercardSummary.wins}–${stats.undercardSummary.ties}–${stats.undercardSummary.losses}`
              : chronicle.undercardTallyLabel.split(' ')[0]}
          </div>
          <div className="bc-tile-lbl">Non-Title Undercard</div>
          <div className="bc-tile-sub">
            {stats.undercardSummary.total > 0
              ? `${stats.undercardSummary.total} checks across 8 rounds`
              : '8-round capability, steering & heads'}
          </div>
        </div>
        <div className="bc-tile">
          <div className="bc-tile-val">{NED_CORNER.browserWeight.split(' ')[0]} MB</div>
          <div className="bc-tile-lbl">Ned Browser Weight</div>
          <div className="bc-tile-sub">WebGPU Q4 offline runner</div>
        </div>
      </section>

      {/* Opening Broadsheet Lead */}
      <section className="bc-prose" aria-label="Ringside introduction">
        {chronicle.openingLead.map((para, idx) => (
          <p key={idx} className={idx === 0 ? 'bc-lead' : undefined}>
            {idx === 0 ? <span className="bc-dateline">{chronicle.dateline} —</span> : null}
            {inlineLinked(para, `/leaderboard/bouts/${bout.slug}`)}
          </p>
        ))}
      </section>

      {/* SECTION I: THE ODDS & PRE-FIGHT HANDICAP */}
      <section className="bay bc-odds-card" aria-labelledby="bc-sec-odds">
        <div className="bc-sec-head">
          <span className="bc-sec-num">Section I · At the Bookmaker’s Slate</span>
          <h2 className="bc-sec-title" id="bc-sec-odds">
            {chronicle.oddsHeadline}
          </h2>
        </div>

        <div className="bc-odds-banner">
          <div>
            <span className="bc-odds-tag">Editorial Pre-Fight Line (Illustrative Narrative Handicap)</span>
            <strong className="bc-odds-line">{chronicle.oddsLine}</strong>
          </div>
          <span className="bc-badge">Queensberry Rules · 1 vs 1 Single Variant</span>
        </div>

        <div className="bc-prose" style={{ margin: 0, maxWidth: 'none' }}>
          {chronicle.oddsNarrative.map((p, idx) => (
            <p key={idx}>{inlineLinked(p, `/leaderboard/bouts/${bout.slug}`)}</p>
          ))}
        </div>

        <div className="bc-odds-grid">
          {chronicle.oddsFactors.map((f) => (
            <div className="bc-odds-factor" key={f.label}>
              <div className="bc-odds-factor-top">
                <strong>{f.label}</strong>
                <span className={`bc-lean-pill ${f.lean}`}>
                  {f.lean === 'ned' ? 'Edge: Ned' : f.lean === 'opp' ? 'Edge: Rival' : 'Even Line'}
                </span>
              </div>
              <div className="bc-odds-pair">
                <div className="ned-side">
                  <span>Ned Kelly</span>
                  {f.nedEdge}
                </div>
                <div className="opp-side">
                  <span>{bout.opponentName}</span>
                  {f.oppEdge}
                </div>
              </div>
              <p className="bc-odds-note">{inlineLinked(f.note, `/leaderboard/bouts/${bout.slug}`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION II: HISTORY OF THE FIGHTERS, CHARACTERS & TRAITS */}
      <section aria-labelledby="bc-sec-corners" style={{ display: 'grid', gap: '18px' }}>
        <div className="bc-sec-head">
          <span className="bc-sec-num">Section II · Tales of the Two Corners</span>
          <h2 className="bc-sec-title" id="bc-sec-corners">
            Fighter Histories, Pedigrees &amp; Scouting Dossiers
          </h2>
        </div>

        <div className="bc-dossiers">
          {[
            { side: 'ned' as const, d: chronicle.nedDossier },
            { side: 'opp' as const, d: chronicle.oppDossier },
          ].map(({ side, d }) => (
            <div className={`bc-dossier ${side}`} key={side}>
              <div className="bc-dossier-corner">{d.cornerLabel}</div>
              <h3 className="bc-dossier-name">{d.name}</h3>
              <p className="bc-dossier-nick">
                “{d.nickname}” · {d.origin}
              </p>
              <span className="bc-dossier-arch">{d.archetype}</span>
              <div className="bc-dossier-history">
                {d.campHistory.map((p, i) => (
                  <p key={i}>{inlineLinked(p, `/leaderboard/bouts/${bout.slug}`)}</p>
                ))}
              </div>
              <dl className="bc-traits">
                {d.traits.map((t) => (
                  <div className="bc-trait" key={t.label}>
                    <dt>{t.label}</dt>
                    <dd>{t.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="bc-scout-list">
                <div>
                  <strong>Signature Weapon:</strong>
                  {inlineLinked(d.signatureWeapon, `/leaderboard/bouts/${bout.slug}`)}
                </div>
                <div>
                  <strong>Known Vulnerability:</strong>
                  {inlineLinked(d.knownVulnerability, `/leaderboard/bouts/${bout.slug}`)}
                </div>
                <div>
                  <strong>Keys to Victory:</strong>
                  {inlineLinked(d.keysToVictory, `/leaderboard/bouts/${bout.slug}`)}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bc-clash">
          <div className="bc-clash-label">Ringside Scouting · The Stylistic Clash</div>
          <p>{inlineLinked(chronicle.stylisticClash, `/leaderboard/bouts/${bout.slug}`)}</p>
        </div>
      </section>

      {/* OFFICIAL TALE OF THE TAPE & LIVE SINGLE-VARIANT SWITCHER */}
      <section className="bay bc-tape-card" aria-label="Official Tale of the Tape">
        <div className="hb-panel-title">
          Official Tale of the Tape
          <span>{stats.isLive ? `Live 1-vs-1 · ${activeOppLabel}` : 'Verified 23 Dec 2026 baseline'}</span>
        </div>

        {bout.secondaryMatchPatterns && stats.secondaryModel ? (
          <div className="hb-opp-switch" role="group" aria-label="Choose MobileLLM-R1 weight">
            <span className="hb-switch-label">Opponent Weight</span>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={!metaSecondary}
              onClick={() => {
                setMetaSecondary(false);
                setChosenVariantKey(null);
              }}
            >
              vs. {stats.matchedModel?.name ?? 'MobileLLM-R1-360M'}
            </button>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={metaSecondary}
              onClick={() => {
                setMetaSecondary(true);
                setChosenVariantKey(null);
              }}
            >
              vs. {stats.secondaryModel.name}
            </button>
          </div>
        ) : null}

        {stats.variants.length > 1 ? (
          <div className="hb-opp-switch" role="group" aria-label="Choose single opponent variant">
            <span className="hb-switch-label">Single Variant (1 vs 1)</span>
            {stats.variants.map((v) => {
              const isSel = stats.activeVariant?.variantKey === v.variantKey;
              return (
                <button
                  key={v.variantKey}
                  type="button"
                  className="fleetlb-pill"
                  aria-pressed={isSel}
                  onClick={() => setChosenVariantKey(v.variantKey)}
                >
                  {v.label} ({v.mcpCount} MCP)
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="scroll">
        <table className="hb-tape">
          <tbody>
            <tr>
              <td className="ned">{NED_CORNER.name}</td>
              <td className="mid">Fighter</td>
              <td className="opp">{activeOppLabel}</td>
            </tr>
            <tr>
              <td className="ned">{NED_CORNER.params}</td>
              <td className="mid">Fighting Weight</td>
              <td className="opp">{displayOppParams}</td>
            </tr>
            <tr>
              <td className="ned">{NED_CORNER.stance}</td>
              <td className="mid">Architecture</td>
              <td className="opp">{chronicle.oppDossier.archetype}</td>
            </tr>
            <tr>
              <td className="ned">{NED_CORNER.tokens}</td>
              <td className="mid">Training Diet</td>
              <td className="opp">{bout.opponentTokens}</td>
            </tr>
            <tr>
              <td className="ned">{NED_CORNER.tuning}</td>
              <td className="mid">Post-Training Camp</td>
              <td className="opp">{bout.opponentTuning}</td>
            </tr>
            <tr>
              <td className="ned">{NED_CORNER.budget}</td>
              <td className="mid">Camp Backing</td>
              <td className="opp">{bout.opponentBudget}</td>
            </tr>
            <tr>
              <td className="ned">
                <strong>{stats.scorecard}</strong>
              </td>
              <td className="mid">Queensberry MCP</td>
              <td className="opp">
                <strong>{stats.result}</strong> ({stats.sharedCount} MCP checks scored)
              </td>
            </tr>
          </tbody>
        </table>
        </div>
      </section>

      {/* SECTION III: BLOW-BY-BLOW ACCOUNT (THE 5 QUEENSBERRY ROUNDS) */}
      <section aria-labelledby="bc-sec-blows" style={{ display: 'grid', gap: '18px' }}>
        <div className="bc-sec-head">
          <span className="bc-sec-num">Section III · Ringside Blow-by-Blow Account</span>
          <h2 className="bc-sec-title" id="bc-sec-blows">
            The Five Queensberry Championship Rounds
          </h2>
        </div>

        {isNonDefaultVariant ? (
          <div className="bc-variant-notice" role="status">
            <strong>Alternate Variant Selected:</strong> The live scorecard, round calls, and comparison bars below
            reflect <strong>{activeOppLabel}</strong> ({stats.result}, {stats.scorecard}), while the editorial
            narrative covers the marquee matchup.
          </div>
        ) : null}

        <div className="bc-rounds-list">
          {chronicle.rounds.map((r) => {
            const punch = punchByBenchKey.get(r.benchKey);
            const roundState = punch ? punch.verdict : 'pending';
            const clockCallLabel = (() => {
              if (!punch) return r.clockCall;
              if (isNonDefaultVariant) {
                if (punch.verdict === 'win') return `Ned Round · ${punch.delta}`;
                if (punch.verdict === 'tie') return `Draw · ${punch.delta}`;
                return `Opponent Round · ${punch.delta}`;
              }
              return `${r.clockCall} · ${punch.delta}`;
            })();
            return (
              <div className={`bc-round-card is-${roundState}`} key={r.benchKey}>
                <div className="bc-round-head">
                  <div>
                    <div className="bc-round-eyebrow">
                      <span className="bc-round-pill">Round {r.roundNumber}</span>
                      <span className="bc-round-tagline">{r.tagline}</span>
                    </div>
                    <h3 className="bc-round-title">{r.roundTitle}</h3>
                  </div>
                  <span className={`bc-clock-call ${roundState}`}>
                    {clockCallLabel}
                  </span>
                </div>

                <div className="bc-round-prose">
                  {r.narrative.map((para, idx) => (
                    <p key={idx}>{inlineLinked(para, `/leaderboard/bouts/${bout.slug}`)}</p>
                  ))}
                </div>

                <div className="bc-round-compubox" aria-label={`Round ${r.roundNumber} round-by-round scorecard`}>
                  {punch ? (
                    <div className="hb-punch">
                      <div className="hb-punch-top">
                        <span className="hb-punch-name">
                          {punch.benchKey ? (
                            <a
                              className="fleetlb-eval-link"
                              href={evalHrefForBenchmark(punch.benchKey)}
                              title={`Read how ${punch.benchmark} works & view source code`}
                            >
                              {punch.benchmark}
                            </a>
                          ) : (
                            punch.benchmark
                          )}{' '}
                          <span style={{ opacity: 0.65 }}>· {punch.category}</span>
                        </span>
                        <span className={`hb-punch-delta ${punch.verdict}`}>{punch.delta}</span>
                      </div>
                      <div className="hb-bar-row">
                        <span>NED KELLY</span>
                        <div className="hb-bar-track">
                          <div className="hb-bar-fill ned" style={{ width: `${punch.nedPct}%` }} />
                        </div>
                        <span className="hb-bar-val">{punch.ned}</span>
                      </div>
                      <div className="hb-bar-row">
                        <span>OPPONENT</span>
                        <div className="hb-bar-track">
                          <div className="hb-bar-fill opp" style={{ width: `${punch.oppPct}%` }} />
                        </div>
                        <span className="hb-bar-val">{punch.opp}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="bc-pending-box">
                      <span>
                        <strong>Pending Measurement:</strong> No verified reading logged yet for{' '}
                        {activeOppLabel} on {r.benchKey}.
                      </span>
                      <span>Ned Kelly’s finished score stands verified on the ledger.</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Ringside Pull Quote */}
        <blockquote className="bc-quote">
          <p>{inlineLinked(chronicle.pullQuote.quote, `/leaderboard/bouts/${bout.slug}`)}</p>
          <cite>{chronicle.pullQuote.attribution}</cite>
        </blockquote>

        {/* Optional Mid-Article Graphic Plate */}
        {chronicle.midPlate ? (
          <figure className="bc-plate">
            <img
              src={chronicle.midPlate.src}
              alt={chronicle.midPlate.alt}
              width={1920}
              height={1072}
              loading="lazy"
              decoding="async"
            />
            <figcaption>
              <span>{inlineLinked(chronicle.midPlate.caption, `/leaderboard/bouts/${bout.slug}`)}</span>
              <span className="bc-plate-tag">{chronicle.midPlate.plateTag}</span>
            </figcaption>
          </figure>
        ) : null}
      </section>

      {/* SECTION IV: THE NON-TITLE UNDERCARD & FILTERABLE FULL SCORECARD */}
      <section className="bay bc-undercard-section" aria-labelledby="bc-sec-undercard">
        <div className="bc-sec-head">
          <span className="bc-sec-num">
            Section IV · After the Bell · {chronicle.undercardTallyLabel}
          </span>
          <h2 className="bc-sec-title" id="bc-sec-undercard">
            The Non-Title Undercard: 8 Rounds of Capability, Mind Science &amp; Heads
          </h2>
        </div>

        <p className="hb-lede">{inlineLinked(chronicle.undercardIntro, `/leaderboard/bouts/${bout.slug}`)}</p>

        <div className="bc-undercard-highlights">
          {chronicle.undercardHighlights.map((h) => (
            <div className={`bc-uc-card ${h.verdict}`} key={h.title}>
              <h4>{h.title}</h4>
              <p>{inlineLinked(h.summary, `/leaderboard/bouts/${bout.slug}`)}</p>
            </div>
          ))}
        </div>

        {/* Interactive Filterable Judges' Scorecard */}
        <div className="bc-scorecard-box">
          <div className="bc-scorecard-bar">
            <strong>
              Official Judges’ Scorecard ({stats.isLive ? `All ${allScorecardRows.length} Shared Tests` : `Queensberry MCP (${allScorecardRows.length})`})
            </strong>
            <div className="bc-filter-row" role="group" aria-label="Filter scorecard rows">
              {(
                [
                  ['all', `All (${filterCounts.all})`],
                  ['win', `Ned Wins (${filterCounts.win})`],
                  ['tie', `Draws (${filterCounts.tie})`],
                  ['loss', `Opponent Leads (${filterCounts.loss})`],
                ] as [ScorecardFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className="bc-filter-btn"
                  aria-pressed={scoreFilter === key}
                  onClick={() => setScoreFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="bc-scorecard-table-wrap">
            <table className="bc-scorecard-table">
              <thead>
                <tr>
                  <th>Benchmark</th>
                  <th>Division</th>
                  <th>Sample (n)</th>
                  <th>Ned Kelly</th>
                  <th>{activeOppLabel}</th>
                  <th>Margin / Call</th>
                </tr>
              </thead>
              <tbody>
                {filteredScorecardRows.map((row) => (
                  <tr key={row.key}>
                    <td>
                      {row.benchKey ? (
                        <a
                          className="fleetlb-eval-link"
                          href={evalHrefForBenchmark(row.benchKey)}
                          title={`Read how ${row.benchmark} works & view source code`}
                        >
                          <strong>{row.benchmark}</strong>
                        </a>
                      ) : (
                        <strong>{row.benchmark}</strong>
                      )}
                      {row.isQueensberry ? <span className="bc-qb-tag">Queensberry</span> : null}
                    </td>
                    <td>{row.roundLabel}</td>
                    <td className="num">{row.category}</td>
                    <td className="num">{row.ned}</td>
                    <td className="num">{row.opp}</td>
                    <td className={`verdict-${row.verdict}`}>{row.delta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION V: POST-FIGHT PRESS CONFERENCE & HONEST VERDICT */}
      <section className="bay bc-verdict" aria-labelledby="bc-sec-verdict">
        <div className="bc-sec-head">
          <span className="bc-sec-num">Section V · Post-Fight Press Conference</span>
          <h2 className="bc-sec-title" id="bc-sec-verdict">
            {chronicle.verdictHeadline}
          </h2>
        </div>

        {chronicle.verdictParagraphs.map((p, idx) => (
          <p key={idx}>{inlineLinked(p, `/leaderboard/bouts/${bout.slug}`)}</p>
        ))}

        <div className="hb-honest">
          <strong>Honest Corner Report:</strong> {inlineLinked(bout.honestCorner, `/leaderboard/bouts/${bout.slug}`)}
          {bout.spotFloorSummary && (
            <div style={{ marginTop: 8, fontSize: '0.82rem', opacity: 0.9 }}>
              <strong>Bare RTX 5090 spot floor:</strong> {bout.spotFloorSummary}
            </div>
          )}
          {bout.sourceUrls && bout.sourceUrls.length > 0 && (
            <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {bout.sourceUrls.map((s) => (
                <a
                  key={s.href}
                  className="hb-btn"
                  style={{ padding: '3px 9px', fontSize: '0.78rem' }}
                  href={s.href}
                  target={s.href.startsWith('http') ? '_blank' : undefined}
                  rel={s.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                >
                  {s.label} {s.href.startsWith('http') ? '↗' : '→'}
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="bc-next-box">
          <strong>What Comes Next:</strong>
          {inlineLinked(chronicle.whatComesNext, `/leaderboard/bouts/${bout.slug}`)}
        </div>

        <div className="hb-cta-bar">
          <div>
            <strong>Inspect the receipts — or build your own.</strong> Every Ned Kelly checkpoint, evaluator script,
            and live score is open, and the Factory that trained it is free under Apache-2.0.
          </div>
          <div className="hb-stage-actions">
            <a
              className="hb-btn primary"
              href="/try"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                window.dispatchEvent(new CustomEvent('thorp:chat', { detail: { theatre: true } }));
              }}
            >
              Try Ned Kelly Live →
            </a>
            <a className="hb-btn" href="/factory">
              Open the Factory
            </a>
            <a className="hb-btn" href="/models/ned-kelly/testing">
              All 42 Receipts
            </a>
            <a className="hb-btn" href="/leaderboard/evals">
              Eval Guides
            </a>
            <a className="hb-btn" href="/models/ned-kelly/checkpoints">
              Checkpoints
            </a>
            <a className="hb-btn" href="/partners/compute">
              Partner With Compute →
            </a>
          </div>
        </div>
      </section>

      <LaunchCaptureBar compact source={`bout-${bout.slug}`} />

      {/* BOTTOM FIGHT BILL NAVIGATOR */}
      <nav className="bc-card-nav" aria-label={`Navigate all ${HARBOUR_BOUTS.length} Harbour Bouts`}>
        <div className="bc-prev-next">
          <a className="bc-nav-link" href={`/leaderboard/bouts/${prevBout.slug}`}>
            ← Bout #{prevBout.boutNumber}: {prevBout.opponentName}
          </a>
          <a className="bc-nav-link" href="/models/ned-kelly/leaderboard#fight-card">
            Full Fight Card Ledger
          </a>
          <a className="bc-nav-link" href={`/leaderboard/bouts/${nextBout.slug}`}>
            Bout #{nextBout.boutNumber}: {nextBout.opponentName} →
          </a>
        </div>

        <div className="bc-bill-pills">
          {HARBOUR_BOUTS.map((b) => {
            const current = b.slug === bout.slug;
            const liveResult = billResults.get(b.slug) ?? b.fallbackResult;
            return (
              <a
                key={b.slug}
                href={`/leaderboard/bouts/${b.slug}`}
                className={`bc-bill-pill${current ? ' is-current' : ''}`}
                aria-current={current ? 'page' : undefined}
              >
                <span>
                  <span className="bc-bill-pill-num">#{b.boutNumber}</span>
                  {b.opponentName}
                </span>
                <span className={`hb-result-pill ${boutResultTone(liveResult)}`}>
                  {liveResult}
                </span>
              </a>
            );
          })}
        </div>
      </nav>
    </article>
  );
}

const BoutChronicle = withErrorBoundary(BoutChronicleInner, 'BoutChronicle');
export default BoutChronicle;
