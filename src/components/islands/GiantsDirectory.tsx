// Interactive cross-model "Shoulders of Giants" directory (/giants).
// Unifies all 7 deep-dive Giant profiles across Ned Kelly 100M and Hargrave 333M with
// URL-synced model filters, discipline filters, sorting, search, and an inline spotlight reader.

import { useEffect, useMemo, useState } from 'react';
import {
  ALL_GIANTS,
  filterAndSortGiants,
  GIANT_COUNTS,
  GIANT_DISCIPLINES,
  GIANT_SORT_OPTIONS,
  type GiantDiscipline,
  type GiantModelFilter,
  type GiantSortKey,
  type UnifiedGiant,
} from '@/data/all-giants';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import '@/styles/giants-directory.css';

function renderRichText(text: string) {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={i} className="gd-inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i}>{renderRichText(part.slice(2, -2))}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return <span key={i}>{part}</span>;
  });
}

function readInitialModel(): GiantModelFilter {
  if (typeof window === 'undefined') return 'all';
  const raw = new URLSearchParams(window.location.search).get('model');
  if (raw === 'hargrave' || raw === 'ned-kelly') return raw;
  return 'all';
}

function readInitialGiant(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('giant');
  if (raw && ALL_GIANTS.some((g) => g.id === raw)) return raw;
  return null;
}

function GiantsDirectoryInner() {
  const [modelFilter, setModelFilter] = useState<GiantModelFilter>(() => readInitialModel());
  const [discipline, setDiscipline] = useState<'all' | GiantDiscipline>('all');
  const [sort, setSort] = useState<GiantSortKey>('model-track');
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string | null>(() => readInitialGiant());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (modelFilter === 'all') url.searchParams.delete('model');
    else url.searchParams.set('model', modelFilter);
    if (activeId) url.searchParams.set('giant', activeId);
    else url.searchParams.delete('giant');
    if (url.href !== window.location.href) {
      window.history.replaceState(null, '', url.toString());
    }
  }, [modelFilter, activeId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPop = () => {
      setModelFilter(readInitialModel());
      setActiveId(readInitialGiant());
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const visible = useMemo(
    () => filterAndSortGiants(ALL_GIANTS, { model: modelFilter, discipline, sort, query }),
    [modelFilter, discipline, sort, query],
  );

  const activeGiant: UnifiedGiant | null = useMemo(
    () => (activeId ? ALL_GIANTS.find((g) => g.id === activeId) ?? null : null),
    [activeId],
  );

  return (
    <div className="gd-page">
      <header className="gd-hero">
        <span className="gd-kicker">Nothing Up · Open Science Credits</span>
        <h1 className="gd-h1">Standing on the Shoulders of Giants</h1>
        <p className="gd-lede">
          Every Nothing Up model is built in the open on the shoulders of researchers who published their architectures,
          corpora, distillation methods, post-training recipes, and interpretability probes freely. Filter by model,
          sort by track or researcher, and open any profile to inspect its exact wiring inside Ned Kelly 100M and
          Hargrave 333M.
        </p>
        <div className="gd-strip">
          <div className="gd-strip-stats">
            <span>{GIANT_COUNTS.all} Deep-Dive Giants</span>
            <span className="gd-strip-sep" aria-hidden="true">·</span>
            <span>2 Models</span>
            <span className="gd-strip-sep" aria-hidden="true">·</span>
            <span>32 Open-Source Credits</span>
          </div>
          <a className="gd-ledger-link" href="/models/ned-kelly/giants">
            32 Open-Source Credits &amp; Charter v12 Ledger →
          </a>
        </div>
      </header>

      {activeGiant ? (
        <article className="gd-spotlight" aria-labelledby="gd-spot-title">
          <div className="gd-spot-top">
            <button type="button" className="gd-pill" onClick={() => setActiveId(null)}>
              ← Back to All {GIANT_COUNTS.all} Giants
            </button>
            <div className="gd-badges">
              {activeGiant.models.includes('ned-kelly') && (
                <span className="gd-badge is-ned">Ned Kelly 100M</span>
              )}
              {activeGiant.models.includes('hargrave') && (
                <span className="gd-badge is-hargrave">Hargrave 333M</span>
              )}
              <span className="gd-badge is-disc">{activeGiant.disciplineLabel}</span>
            </div>
          </div>

          <div className="gd-spot-hero">
            <div>
              <span className="gd-kicker">{activeGiant.kicker}</span>
              <h2 id="gd-spot-title" className="gd-spot-name">
                {activeGiant.name}
              </h2>
              <p className="gd-spot-headline">{activeGiant.headline}</p>
              <p className="gd-spot-role">{activeGiant.roleLine}</p>
              <p className="gd-spot-summary">{renderRichText(activeGiant.summary)}</p>
              <div className="gd-spot-links">
                {activeGiant.links.map((lk) =>
                  lk.url.startsWith('/') ? (
                    <a key={lk.url} href={lk.url} className="gd-ext-link">
                      {lk.label} →
                    </a>
                  ) : (
                    <a
                      key={lk.url}
                      href={lk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="gd-ext-link"
                    >
                      {lk.label} ↗
                    </a>
                  ),
                )}
              </div>
            </div>
            <figure className="gd-spot-plate">
              <img
                src={activeGiant.plateSrc}
                alt={activeGiant.plateAlt}
                width={1600}
                height={900}
                decoding="async"
              />
              <figcaption>
                <strong>{activeGiant.plateTitle}.</strong>
                {activeGiant.plateCaption}
              </figcaption>
            </figure>
          </div>

          <div className="gd-spot-kpis">
            {activeGiant.stats.map((st) => (
              <div key={st.label} className="gd-spot-kpi">
                <div className="gd-spot-kpi-val">{st.value}</div>
                <div className="gd-spot-kpi-lbl">{renderRichText(st.label)}</div>
                <div className="gd-spot-kpi-sub">{st.detail}</div>
              </div>
            ))}
          </div>

          <section className="gd-spot-sec" aria-labelledby="gd-contrib-h">
            <h3 id="gd-contrib-h" className="gd-spot-h2">
              Per-Model Contributions
            </h3>
            <div className="gd-contrib-grid">
              {activeGiant.modelContributions.map((c) => (
                <div key={c.model} className="gd-contrib-card">
                  <div className="gd-badges">
                    <span className={`gd-badge ${c.model === 'hargrave' ? 'is-hargrave' : 'is-ned'}`}>
                      {c.modelLabel}
                    </span>
                    <span className="gd-badge is-disc">{c.trackLabel}</span>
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
            <h3 id="gd-why-h" className="gd-spot-h2">
              {activeGiant.whyItMattersTitle}
            </h3>
            <div className="gd-spot-essay">
              {activeGiant.whyItMattersParagraphs.map((para, i) => (
                <p key={i}>{renderRichText(para)}</p>
              ))}
            </div>
          </section>

          <section className="gd-spot-sec" aria-labelledby="gd-wiring-h">
            <h3 id="gd-wiring-h" className="gd-spot-h2">
              Inside Nothing Up
            </h3>
            <div className="gd-wiring-grid">
              {activeGiant.wiring.map((w) => (
                <div key={w.title} className="gd-wiring-card">
                  <strong>{w.title}</strong>
                  <div className="gd-wiring-spec">{renderRichText(w.spec)}</div>
                  <p>{renderRichText(w.detail)}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="gd-spot-sec" aria-labelledby="gd-milestones-h">
            <h3 id="gd-milestones-h" className="gd-spot-h2">
              Key Papers &amp; Milestones
            </h3>
            <div className="gd-milestone-list">
              {activeGiant.milestones.map((m) => (
                <div key={m.title} className="gd-milestone">
                  <div className="gd-milestone-top">
                    <span>{m.tag}</span>
                    <span>{m.year}</span>
                  </div>
                  <h4>
                    <a href={m.url} target="_blank" rel="noopener noreferrer">
                      {renderRichText(m.title)} ↗
                    </a>
                  </h4>
                  <div className="gd-milestone-cite">{renderRichText(m.citation)}</div>
                  <p>{renderRichText(m.summary)}</p>
                  <p>
                    <strong>Wiring:</strong> {renderRichText(m.connection)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </article>
      ) : (
        <>
          <section className="gd-controls" aria-label="Filter and sort Giants">
            <div className="gd-control-row">
              <div className="gd-pills" role="group" aria-label="Filter by model">
                <span className="gd-control-lbl">Model</span>
                <button
                  type="button"
                  className={`gd-pill${modelFilter === 'all' ? ' active' : ''}`}
                  aria-pressed={modelFilter === 'all'}
                  onClick={() => setModelFilter('all')}
                >
                  All Models ({GIANT_COUNTS.all})
                </button>
                <button
                  type="button"
                  className={`gd-pill${modelFilter === 'hargrave' ? ' active' : ''}`}
                  aria-pressed={modelFilter === 'hargrave'}
                  onClick={() => setModelFilter('hargrave')}
                >
                  Hargrave 333M ({GIANT_COUNTS.hargrave})
                </button>
                <button
                  type="button"
                  className={`gd-pill${modelFilter === 'ned-kelly' ? ' active' : ''}`}
                  aria-pressed={modelFilter === 'ned-kelly'}
                  onClick={() => setModelFilter('ned-kelly')}
                >
                  Ned Kelly 100M ({GIANT_COUNTS['ned-kelly']})
                </button>
              </div>

              <div className="gd-right-controls">
                <label className="gd-sort-wrap">
                  <span className="gd-control-lbl">Sort</span>
                  <select
                    className="gd-select"
                    aria-label="Sort Giants"
                    value={sort}
                    onChange={(e) => setSort(e.target.value as GiantSortKey)}
                  >
                    {GIANT_SORT_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <input
                  type="search"
                  className="gd-search"
                  aria-label="Search Giants"
                  placeholder="Search researchers, papers, tracks…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="gd-pills" role="group" aria-label="Filter by discipline">
              <span className="gd-control-lbl">Discipline</span>
              {GIANT_DISCIPLINES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={`gd-pill${discipline === d.id ? ' active' : ''}`}
                  aria-pressed={discipline === d.id}
                  onClick={() => setDiscipline(d.id)}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </section>

          {visible.length === 0 ? (
            <div className="gd-empty">
              <p>No researchers match your current filters.</p>
              <button
                type="button"
                className="gd-pill"
                onClick={() => {
                  setModelFilter('all');
                  setDiscipline('all');
                  setQuery('');
                }}
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="gd-grid" aria-label="Giant profiles">
              {visible.map((g) => (
                <article key={g.id} className="gd-card" data-giant-id={g.id}>
                  <button
                    type="button"
                    className="gd-card-open"
                    aria-label={`Open deep-dive profile for ${g.name}`}
                    onClick={() => setActiveId(g.id)}
                  >
                    <div className="gd-card-art">
                      <img
                        src={g.plateSrc}
                        alt={g.plateAlt}
                        width={1600}
                        height={900}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className="gd-card-body">
                      <div className="gd-badges">
                        {g.models.includes('ned-kelly') && (
                          <span className="gd-badge is-ned">Ned Kelly 100M</span>
                        )}
                        {g.models.includes('hargrave') && (
                          <span className="gd-badge is-hargrave">Hargrave 333M</span>
                        )}
                        <span className="gd-badge is-disc">{g.disciplineLabel}</span>
                      </div>
                      <h2 className="gd-card-name">{g.name}</h2>
                      <div className="gd-card-plate">{g.plateTitle}</div>
                      <p className="gd-card-summary">{g.summary.replace(/[`*]/g, '')}</p>
                      <span className="gd-card-cta">Open deep-dive profile →</span>
                    </div>
                  </button>
                  <nav className="gd-card-links" aria-label={`Model links for ${g.name}`}>
                    {g.modelContributions.map((c) => (
                      <a key={c.model} className="gd-model-link" href={c.href}>
                        {c.modelLabel} →
                      </a>
                    ))}
                  </nav>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <footer className="gd-foot">
        <span>
          Independent credits to open science. Inspect every audited dataset, licence, and build receipt on the ledger.
        </span>
        <a href="/models/ned-kelly/giants">Open 32 Open-Source Credits &amp; Charter v12 Ledger →</a>
      </footer>
    </div>
  );
}

const GiantsDirectory = withErrorBoundary(GiantsDirectoryInner, 'GiantsDirectory');
export default GiantsDirectory;
