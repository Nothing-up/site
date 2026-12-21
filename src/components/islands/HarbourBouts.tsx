import { useRef, useState, type KeyboardEvent } from 'react';
import { HARBOUR_BOUTS, NED_CORNER, type HarbourBout } from '@/data/harbourBouts';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import '@/styles/harbour-bouts.css';

function HarbourBoutsInner({ initialSlug }: { initialSlug?: string }) {
  const initialIndex = initialSlug
    ? Math.max(0, HARBOUR_BOUTS.findIndex((b) => b.slug === initialSlug))
    : 0;
  const [activeSlug, setActiveSlug] = useState<string>(HARBOUR_BOUTS[initialIndex].slug);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const bout: HarbourBout =
    HARBOUR_BOUTS.find((b) => b.slug === activeSlug) ?? HARBOUR_BOUTS[0];

  const selectBout = (slug: string, opts?: { focus?: boolean }) => {
    setActiveSlug(slug);
    if (opts?.focus) tabRefs.current[slug]?.focus();
  };

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = HARBOUR_BOUTS.length;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (index + 1) % count;
    else if (e.key === 'ArrowLeft') nextIdx = (index - 1 + count) % count;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = count - 1;
    if (nextIdx === null) return;
    e.preventDefault();
    selectBout(HARBOUR_BOUTS[nextIdx].slug, { focus: true });
  };

  return (
    <section className="hb-section" id="harbour-bouts" aria-label="Harbour Bouts — Official Fight Reports">
      <div className="hb-head">
        <div>
          <div className="hb-kicker">The Harbour Bouts · Official Head-to-Head Fight Reports</div>
          <h2 className="hb-title">Ned Kelly 100M vs. The Sub-400M Division</h2>
          <p className="hb-sub">
            At 30.6B raw base tokens (47% trained, ~$300 compute, zero SFT), Ned Kelly 100M already holds a
            winning Core 24 record against 14 of 21 scored sub-400M models. Pick any bout on the card to
            inspect the Tale of the Tape, round-by-round receipts, and honest corner report.
          </p>
        </div>
        <div className="hb-record-pill">Division Record: 14 of 21 Beaten (Core 24)</div>
      </div>

      {/* 7-Bout Fight Card Selector */}
      <div className="hb-cards" role="tablist" aria-label="Select a Harbour Bout">
        {HARBOUR_BOUTS.map((b, index) => {
          const active = b.slug === bout.slug;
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
              className={`hb-card${active ? ' is-active' : ''}`}
              onClick={() => selectBout(b.slug)}
              onKeyDown={(e) => onTabKeyDown(e, index)}
            >
              <div className="hb-card-art">
                <img src={b.heroImage} alt={b.heroAlt} width={1920} height={1072} loading="lazy" decoding="async" />
                <span className="hb-card-tier">
                  Bout {b.boutNumber} · {b.cardTier}
                </span>
              </div>
              <div className="hb-card-body">
                <div className="hb-card-opp">{b.opponentName}</div>
                <div className="hb-card-meta">
                  {b.opponentParams} · {b.opponentLab.split('(')[0].trim()}
                </div>
                <div className={`hb-card-verdict${b.verdictTone === 'boss' ? ' is-boss' : ''}`}>
                  {b.verdictBadge}
                </div>
              </div>
            </button>
          );
        })}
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
                Bout {bout.boutNumber} · {bout.cardTier} · {bout.verdictBadge}
              </div>
              <h3 className="hb-stage-title">{bout.title}</h3>
              <p className="hb-stage-sub">{bout.subtitle}</p>
            </div>
            <div className="hb-stage-actions">
              <a className="hb-btn" href={`/leaderboard/bouts/${bout.slug}`}>
                Full Fight Report →
              </a>
              <a className="hb-btn primary" href="/partners/compute">
                Back Sovereign Compute
              </a>
            </div>
          </div>
        </div>

        <div className="hb-stage-body">
          <p className="hb-lede">{bout.lede}</p>

          <div className="hb-grid">
            {/* Tale of the Tape */}
            <div className="hb-panel">
              <div className="hb-panel-title">Official Tale of the Tape</div>
              <table className="hb-tape">
                <tbody>
                  <tr>
                    <td className="ned">{NED_CORNER.name}</td>
                    <td className="mid">Fighter</td>
                    <td className="opp">{bout.opponentModelId}</td>
                  </tr>
                  <tr>
                    <td className="ned">{NED_CORNER.params}</td>
                    <td className="mid">Weight</td>
                    <td className="opp">{bout.opponentParams}</td>
                  </tr>
                  <tr>
                    <td className="ned">{NED_CORNER.budget}</td>
                    <td className="mid">Camp</td>
                    <td className="opp">{bout.opponentBudget}</td>
                  </tr>
                  <tr>
                    <td className="ned">{NED_CORNER.tokens}</td>
                    <td className="mid">Diet</td>
                    <td className="opp">{bout.opponentTokens}</td>
                  </tr>
                  <tr>
                    <td className="ned">{NED_CORNER.tuning}</td>
                    <td className="mid">Tuning</td>
                    <td className="opp">{bout.opponentTuning}</td>
                  </tr>
                  <tr>
                    <td className="ned">
                      <strong>{bout.core24Record}</strong>
                    </td>
                    <td className="mid">Core 24</td>
                    <td className="opp">{bout.all37Record}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Key Punches CompuBox */}
            <div className="hb-panel">
              <div className="hb-panel-title">Ringside CompuBox · Verified Receipts</div>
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
                      <div className="hb-bar-fill ned" style={{ width: `${Math.min(100, Math.max(2, p.nedPct))}%` }} />
                    </div>
                    <span className="hb-bar-val">{p.ned}</span>
                  </div>
                  <div className="hb-bar-row">
                    <span>OPPONENT</span>
                    <div className="hb-bar-track">
                      <div className="hb-bar-fill opp" style={{ width: `${Math.min(100, Math.max(2, p.oppPct))}%` }} />
                    </div>
                    <span className="hb-bar-val">{p.opp}</span>
                  </div>
                </div>
              ))}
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
              <strong>100M proved what Australia can build for $300.</strong> Stand with Nothing Up to build open
              sovereign 0.5B, 3B &amp; 7B+ models.
            </div>
            <div className="hb-stage-actions">
              <a className="hb-btn" href="/factory/models/ned-kelly/testing">
                All 37 Live Receipts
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
