// Interactive cross-model "Shoulders of Giants" directory (/giants).
// Unifies all 14 deep-dive Giant profiles across Ned Kelly 100M and Hargrave 333M plus
// the 32 open-source credits ledger, with hydration-safe URL-synced filters, sorting, search,
// and an inline spotlight reader (including 7-arm pre-registered hypotheses & integrity notes).

import { useEffect, useMemo, useState, type ReactNode } from 'react';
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
import { GIANT_CATEGORIES, GIANTS, type GiantCategory } from '@/data/ned-kelly-giants-oss';
import { inlineLinked } from '@/lib/inline';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import '@/styles/giants-directory.css';

type GiantsView = 'profiles' | 'credits';

function renderRichText(text: string): ReactNode {
  return inlineLinked(text, { currentPath: '/giants', semanticTags: true, codeClassName: 'gd-inline-code' });
}

function stripMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/[`*]/g, '');
}

function parseUrlParams(): { model: GiantModelFilter; giant: string | null; view: GiantsView } {
  if (typeof window === 'undefined') return { model: 'all', giant: null, view: 'profiles' };
  const params = new URLSearchParams(window.location.search);
  const rawModel = params.get('model');
  const model: GiantModelFilter = rawModel === 'hargrave' || rawModel === 'ned-kelly' ? rawModel : 'all';
  const rawGiant = params.get('giant');
  const giant = rawGiant && ALL_GIANTS.some((g) => g.id === rawGiant) ? rawGiant : null;
  const view: GiantsView = params.get('view') === 'credits' && !giant ? 'credits' : 'profiles';
  return { model, giant, view };
}

function GiantsDirectoryInner() {
  // Always match SSR defaults on first render to avoid React hydration mismatches; read URL params on mount.
  const [view, setView] = useState<GiantsView>('profiles');
  const [modelFilter, setModelFilter] = useState<GiantModelFilter>('all');
  const [discipline, setDiscipline] = useState<'all' | GiantDiscipline>('all');
  const [sort, setSort] = useState<GiantSortKey>('model-track');
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [ossCategory, setOssCategory] = useState<'all' | GiantCategory>('all');
  const [ossQuery, setOssQuery] = useState('');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const initial = parseUrlParams();
    setModelFilter(initial.model);
    setActiveId(initial.giant);
    setView(initial.view);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !hydrated) return;
    const url = new URL(window.location.href);
    if (modelFilter === 'all') url.searchParams.delete('model');
    else url.searchParams.set('model', modelFilter);
    if (activeId) url.searchParams.set('giant', activeId);
    else url.searchParams.delete('giant');
    if (view === 'credits' && !activeId) url.searchParams.set('view', 'credits');
    else url.searchParams.delete('view');
    if (url.href !== window.location.href) {
      window.history.replaceState(null, '', url.toString());
    }
  }, [hydrated, modelFilter, activeId, view]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromUrl = () => {
      const next = parseUrlParams();
      setModelFilter(next.model);
      setActiveId(next.giant);
      setView(next.view);
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('thorp:navigate', syncFromUrl);
    document.addEventListener('astro:page-load', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('thorp:navigate', syncFromUrl);
      document.removeEventListener('astro:page-load', syncFromUrl);
    };
  }, []);

  const visible = useMemo(
    () => filterAndSortGiants(ALL_GIANTS, { model: modelFilter, discipline, sort, query }),
    [modelFilter, discipline, sort, query],
  );

  const activeGiant: UnifiedGiant | null = useMemo(
    () => (activeId ? ALL_GIANTS.find((g) => g.id === activeId) ?? null : null),
    [activeId],
  );

  const giantToProfilesMap = useMemo(() => {
    const map = new Map<string, UnifiedGiant[]>();
    for (const g of ALL_GIANTS) {
      for (const gid of g.relatedGiantIds ?? []) {
        const list = map.get(gid) ?? [];
        list.push(g);
        map.set(gid, list);
      }
    }
    return map;
  }, []);

  const filteredCredits = useMemo(() => {
    const q = ossQuery.trim().toLowerCase();
    return GIANTS.filter((c) => {
      if (ossCategory !== 'all' && c.category !== ossCategory) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.authorsOrOrg.toLowerCase().includes(q) ||
        c.whatItIs.toLowerCase().includes(q) ||
        c.howNedUsesIt.toLowerCase().includes(q) ||
        c.licence.toLowerCase().includes(q) ||
        c.stages.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [ossCategory, ossQuery]);

  function openCreditsView(focusQuery = '') {
    setActiveId(null);
    setView('credits');
    setOssCategory('all');
    setOssQuery(focusQuery);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="gd-page">
      <header className="gd-hero">
        <span className="gd-kicker">Nothing Up · Open Science Credits</span>
        <h1 className="gd-h1">Standing on the Shoulders of Giants</h1>
        <p className="gd-lede">
          Every Nothing Up model is built in the open on the shoulders of researchers who published their architectures,
          corpora, distillation methods, post-training recipes, and interpretability probes freely. Browse all{' '}
          {GIANT_COUNTS.all} deep-dive researcher profiles or switch to the {GIANTS.length} open-source credits
          covering papers, kernels, benchmarks, and runtime tools.
        </p>
        <div className="gd-strip">
          <div className="gd-strip-stats">
            <span>{GIANT_COUNTS.all} Deep-Dive Giants</span>
            <span className="gd-strip-sep" aria-hidden="true">·</span>
            <span>2 Models</span>
            <span className="gd-strip-sep" aria-hidden="true">·</span>
            <span>{GIANTS.length} Open-Source Credits</span>
          </div>
          <a className="gd-ledger-link" href="/models/ned-kelly/ledger">
            123-Source Dataset &amp; Licence Ledger →
          </a>
        </div>
      </header>

      <nav className="gd-view-bar" role="tablist" aria-label="Shoulders of Giants directory view">
        <button
          type="button"
          role="tab"
          aria-selected={view === 'profiles' || Boolean(activeGiant)}
          className={`gd-view-tab${view === 'profiles' || activeGiant ? ' active' : ''}`}
          onClick={() => {
            setView('profiles');
            setActiveId(null);
          }}
        >
          <span>{GIANT_COUNTS.all} Researcher Profiles</span>
          <span className="gd-view-meta">Deep dives &amp; hypotheses</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'credits' && !activeGiant}
          className={`gd-view-tab${view === 'credits' && !activeGiant ? ' active' : ''}`}
          onClick={() => openCreditsView('')}
        >
          <span>{GIANTS.length} Open-Source Credits</span>
          <span className="gd-view-meta">Papers, kernels &amp; tools</span>
        </button>
      </nav>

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
              <p className="gd-spot-headline">{renderRichText(activeGiant.headline)}</p>
              <p className="gd-spot-role">{activeGiant.roleLine}</p>
              {activeGiant.background && (
                <p className="gd-spot-bg">{renderRichText(activeGiant.background)}</p>
              )}
              <p className="gd-spot-summary">{renderRichText(activeGiant.summary)}</p>
              <div className="gd-spot-links">
                {activeGiant.links.map((lk) =>
                  lk.url.startsWith('/') ? (
                    <a key={lk.url} href={lk.url} className="gd-ext-link">
                      {renderRichText(lk.label)} →
                    </a>
                  ) : (
                    <a
                      key={lk.url}
                      href={lk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="gd-ext-link"
                    >
                      {renderRichText(lk.label)} ↗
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
                {renderRichText(activeGiant.plateCaption)}
              </figcaption>
            </figure>
          </div>

          <div className="gd-spot-kpis">
            {activeGiant.stats.map((st) => (
              <div key={st.label} className="gd-spot-kpi">
                <div className="gd-spot-kpi-val">{st.value}</div>
                <div className="gd-spot-kpi-lbl">{renderRichText(st.label)}</div>
                <div className="gd-spot-kpi-sub">{renderRichText(st.detail)}</div>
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
            <h3 id="gd-why-h" className="gd-spot-h2">
              {activeGiant.whyItMattersTitle}
            </h3>
            <div className="gd-spot-essay">
              {activeGiant.whyItMattersParagraphs.map((para, i) => (
                <p key={i}>{renderRichText(para)}</p>
              ))}
            </div>
            {activeGiant.scientificIntegrityNote && (
              <div className="gd-integrity-box">
                <span className="gd-integrity-lbl">Scientific Integrity &amp; Independent Audit Control</span>
                <p>{renderRichText(activeGiant.scientificIntegrityNote)}</p>
              </div>
            )}
          </section>

          <section className="gd-spot-sec" aria-labelledby="gd-wiring-h">
            <h3 id="gd-wiring-h" className="gd-spot-h2">
              Inside Nothing Up
            </h3>
            <div className="gd-wiring-grid">
              {activeGiant.wiring.map((w) => (
                <div key={w.title} className="gd-wiring-card">
                  <strong>{renderRichText(w.title)}</strong>
                  <div className="gd-wiring-spec">{renderRichText(w.spec)}</div>
                  <p>{renderRichText(w.detail)}</p>
                </div>
              ))}
            </div>
          </section>

          {activeGiant.armHypotheses && activeGiant.armHypotheses.length > 0 && (
            <section className="gd-spot-sec" aria-labelledby="gd-hyp-h">
              <h3 id="gd-hyp-h" className="gd-spot-h2">
                Pre-Registered 7-Arm Hypotheses (Hargrave 333M)
              </h3>
              <p className="gd-spot-sub">
                Every arm trains iso-parameter (333M · 20L × 1024w) on identical tokens and logs{' '}
                <a className="fleetlb-eval-link" href="/leaderboard/evals/michels-attractors"><code>attractors</code></a>,{' '}
                <a className="fleetlb-eval-link" href="/leaderboard/evals/kombine-creativity"><code>kombine</code></a>, and{' '}
                <a className="fleetlb-eval-link" href="/leaderboard/evals/heads-v2"><code>heads_v2</code></a> telemetry at cooldown checkpoints so these predictions
                are tested directly against empirical receipts.
              </p>
              <div className="gd-table-scroll" role="region" aria-label={`7-Arm Hypotheses for ${activeGiant.name}`} tabIndex={0}>
                <table className="gd-hyp-table">
                  <thead>
                    <tr>
                      <th scope="col">Arm &amp; Hull</th>
                      <th scope="col">Dynamical Mechanism</th>
                      <th scope="col">Prediction</th>
                      <th scope="col">Primary Telemetry</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeGiant.armHypotheses.map((row) => (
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

          {activeGiant.relatedGiantIds && activeGiant.relatedGiantIds.length > 0 && (
            <section className="gd-spot-sec" aria-labelledby="gd-rel-h">
              <h3 id="gd-rel-h" className="gd-spot-h2">
                Linked Open-Source Credits
              </h3>
              <div className="gd-related-row">
                {GIANTS.filter((c) => activeGiant.relatedGiantIds?.includes(c.id)).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="gd-pill"
                    onClick={() => openCreditsView(stripMarkdown(c.name))}
                  >
                    View {stripMarkdown(c.name)} in 32 Credits →
                  </button>
                ))}
              </div>
            </section>
          )}

          {activeGiant.editorialNote && (
            <div className="gd-editorial-note">
              <strong>Independent credit:</strong> {renderRichText(activeGiant.editorialNote)}
            </div>
          )}
        </article>
      ) : view === 'credits' ? (
        <section className="gd-credits-sec" aria-labelledby="gd-credits-h">
          <div className="gd-controls">
            <div className="gd-control-row">
              <div className="gd-pills" role="group" aria-label="Filter open-source credits by category">
                <span className="gd-control-lbl">Category</span>
                {GIANT_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`gd-pill${ossCategory === cat.id ? ' active' : ''}`}
                    aria-pressed={ossCategory === cat.id}
                    onClick={() => setOssCategory(cat.id)}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="gd-right-controls">
                <input
                  type="search"
                  className="gd-search"
                  aria-label="Search open-source credits"
                  placeholder="Search paper, author, kernel, or tool…"
                  value={ossQuery}
                  onChange={(e) => setOssQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          <h2 id="gd-credits-h" className="sr-only">
            All {GIANTS.length} open-source papers, kernels, and tools
          </h2>

          {filteredCredits.length === 0 ? (
            <div className="gd-empty">
              <p>No open-source credits match “{ossQuery}”.</p>
              <button
                type="button"
                className="gd-pill"
                onClick={() => {
                  setOssCategory('all');
                  setOssQuery('');
                }}
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="gd-credits-grid" aria-label="Open-source credits">
              {filteredCredits.map((c) => {
                const linkedProfiles = giantToProfilesMap.get(c.id) ?? [];
                return (
                  <article key={c.id} className="gd-credit-card" data-credit-id={c.id}>
                    <div className="gd-credit-top">
                      <span className="gd-badge is-disc">
                        {GIANT_CATEGORIES.find((cat) => cat.id === c.category)?.label ?? c.category}
                      </span>
                      <span className="gd-credit-lic">{c.licence}</span>
                    </div>
                    <h3 className="gd-credit-title">
                      {c.url.startsWith('/') ? (
                        <a href={c.url}>{stripMarkdown(c.name)} →</a>
                      ) : (
                        <a href={c.url} target="_blank" rel="noopener noreferrer">
                          {stripMarkdown(c.name)} ↗
                        </a>
                      )}
                    </h3>
                    <div className="gd-credit-by">
                      {renderRichText(c.authorsOrOrg)} · {c.year}
                    </div>
                    <p>
                      <strong>What it is:</strong> {renderRichText(c.whatItIs)}
                    </p>
                    <p>
                      <strong>How Ned uses it:</strong> {renderRichText(c.howNedUsesIt)}
                    </p>
                    <div className="gd-credit-stages">
                      {c.stages.map((st) => (
                        <span key={st} className="gd-stage-tag">
                          {st}
                        </span>
                      ))}
                    </div>
                    {linkedProfiles.length > 0 && (
                      <div className="gd-credit-jump">
                        {linkedProfiles.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            className="gd-model-link gd-jump-btn"
                            onClick={() => {
                              setView('profiles');
                              setActiveId(p.id);
                              if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                          >
                            Profile: {p.name} →
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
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
                      <p className="gd-card-summary">{stripMarkdown(g.summary)}</p>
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
          Independent credits to open science. Inspect every audited dataset, licence, and SHA-256 build receipt on the
          corpus ledger.
        </span>
        <a href="/models/ned-kelly/ledger">Open 123-Source Dataset &amp; Licence Ledger →</a>
      </footer>
    </div>
  );
}

const GiantsDirectory = withErrorBoundary(GiantsDirectoryInner, 'GiantsDirectory');
export default GiantsDirectory;
