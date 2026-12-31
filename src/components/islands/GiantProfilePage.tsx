// Individual Giant spotlight page (/giants/<id>).
// Dedicated route component with clean per-Giant URL, zero redundant directory chrome,
// self-link-safe rich text, plain-English explainer animation, and Previous / Next Giant navigation.

import { useMemo, type ReactNode } from 'react';
import { ALL_GIANTS, GIANT_COUNTS, type UnifiedGiant } from '@/data/all-giants';
import { GIANTS } from '@/data/ned-kelly-giants-oss';
import { inlineLinked } from '@/lib/inline';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import GiantExplainerAnimation from '@/components/giants/GiantExplainerAnimation';
import '@/styles/giants-directory.css';

function stripMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/[`*]/g, '');
}

export interface GiantProfilePageProps {
  giantId: string;
  children?: ReactNode;
}

function GiantProfilePageInner({ giantId, children }: GiantProfilePageProps) {
  const ordered = useMemo(
    () => [...ALL_GIANTS].sort((a, b) => a.trackOrder - b.trackOrder || a.name.localeCompare(b.name)),
    [],
  );

  const index = useMemo(() => ordered.findIndex((g) => g.id === giantId), [ordered, giantId]);
  const giant: UnifiedGiant | null = index >= 0 ? ordered[index] : null;

  if (!giant) {
    return (
      <div className="gd-page">
        <div className="gd-empty">
          <p>Researcher profile not found.</p>
          <a className="gd-pill" href="/giants">
            ← Back to All {GIANT_COUNTS.all} Giants
          </a>
        </div>
      </div>
    );
  }

  const prevGiant = ordered[(index - 1 + ordered.length) % ordered.length];
  const nextGiant = ordered[(index + 1) % ordered.length];
  const currentPath = `/giants/${giant.id}`;
  const renderRichText = (text: string): ReactNode =>
    inlineLinked(text, { currentPath, semanticTags: true, codeClassName: 'gd-inline-code' });

  const linkedCredits = giant.relatedGiantIds?.length
    ? GIANTS.filter((c) => giant.relatedGiantIds?.includes(c.id))
    : [];

  return (
    <div className="gd-page gd-page-profile">
      <article className="gd-spotlight" aria-labelledby="gd-spot-title" data-giant-profile={giant.id}>
        <div className="gd-spot-top">
          <a className="gd-pill gd-back-link" href="/giants">
            ← All {GIANT_COUNTS.all} Giants
          </a>
          <div className="gd-badges">
            {giant.models.includes('ned-kelly') && (
              <a className="gd-badge is-ned gd-badge-link" href="/giants?model=ned-kelly">
                Ned Kelly
              </a>
            )}
            {giant.models.includes('ostrom') && (
              <a className="gd-badge is-ostrom gd-badge-link" href="/giants?model=ostrom">
                Ostrom
              </a>
            )}
            <span className="gd-badge is-disc">{giant.disciplineLabel}</span>
          </div>
        </div>

        <div className="gd-spot-hero">
          <div>
            <span className="gd-kicker">{giant.kicker}</span>
            <h1 id="gd-spot-title" className="gd-spot-name">
              {giant.name}
            </h1>
            <p className="gd-spot-headline">{renderRichText(giant.headline)}</p>
            <p className="gd-spot-role">{giant.roleLine}</p>
            {giant.background && (
              <p className="gd-spot-bg">{renderRichText(giant.background)}</p>
            )}
            <p className="gd-spot-summary">{renderRichText(giant.summary)}</p>
            <div className="gd-spot-links">
              {giant.links.map((lk) =>
                lk.url.startsWith('/') ? (
                  <a key={lk.url} href={lk.url} className="gd-ext-link">
                    {stripMarkdown(lk.label)} →
                  </a>
                ) : (
                  <a
                    key={lk.url}
                    href={lk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gd-ext-link"
                  >
                    {stripMarkdown(lk.label)} ↗
                  </a>
                ),
              )}
            </div>
          </div>
          <figure className="gd-spot-plate">
            <img
              src={giant.plateSrc}
              srcSet={`${giant.plateSrc.replace(/^\/art\//, '/art/mobile/')} 640w, ${giant.plateSrc} 1600w`}
              sizes="(max-width: 960px) 92vw, 520px"
              alt={giant.plateAlt}
              width={1600}
              height={900}
              decoding="async"
              fetchPriority="high"
            />
            <figcaption>
              <strong>{giant.plateTitle}.</strong>
              {renderRichText(giant.plateCaption)}
            </figcaption>
          </figure>
        </div>

        <div className="gd-spot-kpis">
          {giant.stats.map((st) => (
            <div key={st.label} className="gd-spot-kpi">
              <div className="gd-spot-kpi-val">{st.value}</div>
              <div className="gd-spot-kpi-lbl">{renderRichText(st.label)}</div>
              <div className="gd-spot-kpi-sub">{renderRichText(st.detail)}</div>
            </div>
          ))}
        </div>

        {children ?? <GiantExplainerAnimation giantId={giant.id} giantName={giant.name} />}

        <section className="gd-spot-sec" aria-labelledby="gd-contrib-h">
          <h2 id="gd-contrib-h" className="gd-spot-h2">
            Per-Model Contributions
          </h2>
          <div className="gd-contrib-grid">
            {giant.modelContributions.map((c) => (
              <div key={c.model} className="gd-contrib-card">
                <div className="gd-badges">
                  <span className={`gd-badge ${c.model === 'ostrom' ? 'is-ostrom' : 'is-ned'}`}>
                    {c.modelLabel}
                  </span>
                  <span className="gd-badge is-disc">{renderRichText(c.trackLabel)}</span>
                </div>
                <p>{renderRichText(c.role)}</p>
                <div>
                  <a className="gd-model-link" href={c.href}>
                    Open in {c.modelLabel} →
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="gd-spot-sec" aria-labelledby="gd-why-h">
          <h2 id="gd-why-h" className="gd-spot-h2">
            {giant.whyItMattersTitle}
          </h2>
          <div className="gd-spot-essay">
            {giant.whyItMattersParagraphs.map((para, i) => (
              <p key={i}>{renderRichText(para)}</p>
            ))}
          </div>
          {giant.scientificIntegrityNote && (
            <div className="gd-integrity-box">
              <span className="gd-integrity-lbl">Scientific Integrity &amp; Independent Audit Control</span>
              <p>{renderRichText(giant.scientificIntegrityNote)}</p>
            </div>
          )}
        </section>

        <section className="gd-spot-sec" aria-labelledby="gd-wiring-h">
          <h2 id="gd-wiring-h" className="gd-spot-h2">
            Inside Nothing Up
          </h2>
          <div className="gd-wiring-grid">
            {giant.wiring.map((w) => (
              <div key={w.title} className="gd-wiring-card">
                <strong>{renderRichText(w.title)}</strong>
                <div className="gd-wiring-spec">{renderRichText(w.spec)}</div>
                <p>{renderRichText(w.detail)}</p>
              </div>
            ))}
          </div>
        </section>

        {giant.armHypotheses && giant.armHypotheses.length > 0 && (
          <section className="gd-spot-sec" aria-labelledby="gd-hyp-h">
            <h2 id="gd-hyp-h" className="gd-spot-h2">
              Pre-Registered Architecture Predictions (Ostrom)
            </h2>
            <p className="gd-spot-sub">
              Each candidate trains on the same budget and tokens so we can test these predictions directly against
              live{' '}
              <a className="fleetlb-eval-link" href="/leaderboard/evals/michels-attractors">attractor</a>,{' '}
              <a className="fleetlb-eval-link" href="/leaderboard/evals/kombine-creativity">creativity</a>, and{' '}
              <a className="fleetlb-eval-link" href="/leaderboard/evals/heads-v2">circuit-census</a> measurements.
            </p>
            <div className="gd-table-scroll" role="region" aria-label={`Architecture predictions for ${giant.name}`} tabIndex={0}>
              <table className="gd-hyp-table">
                <thead>
                  <tr>
                    <th scope="col">Candidate &amp; Design</th>
                    <th scope="col">Mechanism</th>
                    <th scope="col">Prediction</th>
                    <th scope="col">Primary Measurement</th>
                  </tr>
                </thead>
                <tbody>
                  {giant.armHypotheses.map((row) => (
                    <tr key={row.arm}>
                      <td className="gd-hyp-arm">
                        <div className="gd-hyp-arm-tag">{row.arm}</div>
                        <div className="gd-hyp-arch">{renderRichText(row.architecture)}</div>
                      </td>
                      <td>{renderRichText(row.dynamicalMechanism)}</td>
                      <td>{renderRichText(row.attractorPrediction)}</td>
                      <td className="gd-hyp-mono">{renderRichText(row.measuredVia)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section className="gd-spot-sec" aria-labelledby="gd-milestones-h">
          <h2 id="gd-milestones-h" className="gd-spot-h2">
            Key Papers &amp; Milestones
          </h2>
          <div className="gd-milestone-list">
            {giant.milestones.map((m) => (
              <div key={m.title} className="gd-milestone">
                <div className="gd-milestone-top">
                  <span>{m.tag}</span>
                  <span>{m.year}</span>
                </div>
                <h3>
                  <a href={m.url} target="_blank" rel="noopener noreferrer">
                    {stripMarkdown(m.title)} ↗
                  </a>
                </h3>
                <div className="gd-milestone-cite">{renderRichText(m.citation)}</div>
                <p>{renderRichText(m.summary)}</p>
                <p>
                  <strong>Wiring:</strong> {renderRichText(m.connection)}
                </p>
              </div>
            ))}
          </div>
        </section>

        {linkedCredits.length > 0 && (
          <section className="gd-spot-sec" aria-labelledby="gd-rel-h">
            <h2 id="gd-rel-h" className="gd-spot-h2">
              Linked Open-Source Credits
            </h2>
            <div className="gd-related-row">
              {linkedCredits.map((c) => {
                const name = stripMarkdown(c.name);
                return (
                  <a
                    key={c.id}
                    className="gd-pill gd-back-link"
                    href={`/giants?view=credits&q=${encodeURIComponent(name)}`}
                  >
                    View {name} in 32 Credits →
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {giant.editorialNote && (
          <div className="gd-editorial-note">
            <strong>Independent credit:</strong> {renderRichText(giant.editorialNote)}
          </div>
        )}

        <nav className="gd-pager" aria-label="Browse other Giants">
          <a className="gd-pager-card" href={`/giants/${prevGiant.id}`}>
            <span className="gd-pager-dir">← Previous Giant</span>
            <strong className="gd-pager-name">{prevGiant.name}</strong>
            <span className="gd-pager-meta">{prevGiant.disciplineLabel}</span>
          </a>
          <a className="gd-pager-index" href="/giants">
            All {GIANT_COUNTS.all} Giants
          </a>
          <a className="gd-pager-card is-next" href={`/giants/${nextGiant.id}`}>
            <span className="gd-pager-dir">Next Giant →</span>
            <strong className="gd-pager-name">{nextGiant.name}</strong>
            <span className="gd-pager-meta">{nextGiant.disciplineLabel}</span>
          </a>
        </nav>
      </article>

      <footer className="gd-foot">
        <span>
          Independent credits to open science. Inspect every audited dataset, licence, and SHA-256 build receipt on the
          corpus ledger.
        </span>
        <a href="/models/ned-kelly/ledger">Open 123-Source Dataset &amp; Licence Ledger →</a>
      </footer>
    </div>
  );
}

const GiantProfilePage = withErrorBoundary(GiantProfilePageInner, 'GiantProfilePage');
export default GiantProfilePage;
