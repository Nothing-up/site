// Interactive cross-model "Shoulders of Giants" directory (/giants).
// Lists all 14 deep-dive Giant profiles (each linking to its dedicated /giants/<id> page) plus
// the 32 open-source credits ledger, with hydration-safe URL-synced filters, sorting, and search.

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

function parseUrlParams(): { model: GiantModelFilter; view: GiantsView; creditsQuery: string; legacyGiant: string | null } {
  if (typeof window === 'undefined') return { model: 'all', view: 'profiles', creditsQuery: '', legacyGiant: null };
  const params = new URLSearchParams(window.location.search);
  const rawModel = params.get('model');
  const model: GiantModelFilter =
    rawModel === 'ostrom' || rawModel === 'hargrave'
      ? 'ostrom'
      : rawModel === 'ned-kelly'
        ? 'ned-kelly'
        : 'all';
  const rawGiant = params.get('giant');
  const legacyGiant = rawGiant && ALL_GIANTS.some((g) => g.id === rawGiant) ? rawGiant : null;
  const view: GiantsView = params.get('view') === 'credits' ? 'credits' : 'profiles';
  const creditsQuery = view === 'credits' ? (params.get('q') ?? '') : '';
  return { model, view, creditsQuery, legacyGiant };
}

function GiantsDirectoryInner() {
  // Always match SSR defaults on first render to avoid React hydration mismatches; read URL params on mount.
  const [view, setView] = useState<GiantsView>('profiles');
  const [modelFilter, setModelFilter] = useState<GiantModelFilter>('all');
  const [discipline, setDiscipline] = useState<'all' | GiantDiscipline>('all');
  const [sort, setSort] = useState<GiantSortKey>('model-track');
  const [query, setQuery] = useState('');
  const [ossCategory, setOssCategory] = useState<'all' | GiantCategory>('all');
  const [ossQuery, setOssQuery] = useState('');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const initial = parseUrlParams();
    if (initial.legacyGiant && typeof window !== 'undefined') {
      window.location.replace(`/giants/${encodeURIComponent(initial.legacyGiant)}`);
      return;
    }
    setModelFilter(initial.model);
    setView(initial.view);
    if (initial.creditsQuery) setOssQuery(initial.creditsQuery);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !hydrated) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('giant');
    if (view === 'credits') {
      url.searchParams.delete('model');
      url.searchParams.set('view', 'credits');
      if (ossQuery.trim()) url.searchParams.set('q', ossQuery.trim());
      else url.searchParams.delete('q');
    } else {
      url.searchParams.delete('view');
      url.searchParams.delete('q');
      if (modelFilter === 'all') url.searchParams.delete('model');
      else url.searchParams.set('model', modelFilter);
    }
    if (url.href !== window.location.href) {
      window.history.replaceState(null, '', url.toString());
      window.dispatchEvent(new Event('thorp:navigate'));
    }
  }, [hydrated, modelFilter, view, ossQuery]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromUrl = () => {
      const next = parseUrlParams();
      if (next.legacyGiant) {
        window.location.replace(`/giants/${encodeURIComponent(next.legacyGiant)}`);
        return;
      }
      setModelFilter(next.model);
      setView(next.view);
      if (next.view === 'credits') setOssQuery(next.creditsQuery);
    };
    window.addEventListener('popstate', syncFromUrl);
    document.addEventListener('astro:page-load', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      document.removeEventListener('astro:page-load', syncFromUrl);
    };
  }, []);

  const visible = useMemo(
    () => filterAndSortGiants(ALL_GIANTS, { model: modelFilter, discipline, sort, query }),
    [modelFilter, discipline, sort, query],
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
          Every model we build rests on published work others gave away first — better architectures, cleaner books,
          sharper training methods, and ways to look inside a running network. Read the {GIANT_COUNTS.all} researcher
          profiles below, or switch to the full list of {GIANTS.length} open-source credits.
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
          aria-selected={view === 'profiles'}
          className={`gd-view-tab${view === 'profiles' ? ' active' : ''}`}
          onClick={() => setView('profiles')}
        >
          <span>{GIANT_COUNTS.all} Researcher Profiles</span>
          <span className="gd-view-meta">Deep dives &amp; animations</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'credits'}
          className={`gd-view-tab${view === 'credits' ? ' active' : ''}`}
          onClick={() => openCreditsView('')}
        >
          <span>{GIANTS.length} Open-Source Credits</span>
          <span className="gd-view-meta">Papers, kernels &amp; tools</span>
        </button>
      </nav>

      {view === 'credits' ? (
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
                      <strong>How Nothing Up uses it:</strong> {renderRichText(c.howNedUsesIt)}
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
                          <a
                            key={p.id}
                            className="gd-model-link"
                            href={`/giants/${p.id}`}
                          >
                            Profile: {p.name} →
                          </a>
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
                  className={`gd-pill${modelFilter === 'ostrom' ? ' active' : ''}`}
                  aria-pressed={modelFilter === 'ostrom'}
                  onClick={() => setModelFilter('ostrom')}
                >
                  Ostrom ({GIANT_COUNTS.ostrom})
                </button>
                <button
                  type="button"
                  className={`gd-pill${modelFilter === 'ned-kelly' ? ' active' : ''}`}
                  aria-pressed={modelFilter === 'ned-kelly'}
                  onClick={() => setModelFilter('ned-kelly')}
                >
                  Ned Kelly ({GIANT_COUNTS['ned-kelly']})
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
                <article key={g.id} className="gd-card bay" data-giant-id={g.id}>
                  <a
                    className="gd-card-open"
                    href={`/giants/${g.id}`}
                    aria-label={`Open deep-dive profile for ${g.name}`}
                  >
                    <div className="gd-card-art">
                      <img
                        src={g.plateSrc}
                        srcSet={`${g.plateSrc.replace(/^\/art\//, '/art/mobile/')} 640w, ${g.plateSrc} 1600w`}
                        sizes="(max-width: 640px) 92vw, 380px"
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
                          <span className="gd-badge is-ned">Ned Kelly</span>
                        )}
                        {g.models.includes('ostrom') && (
                          <span className="gd-badge is-ostrom">Ostrom</span>
                        )}
                        <span className="gd-badge is-disc">{g.disciplineLabel}</span>
                      </div>
                      <h2 className="gd-card-name">{g.name}</h2>
                      <div className="gd-card-plate">{g.plateTitle}</div>
                      <p className="gd-card-summary">{stripMarkdown(g.summary)}</p>
                      <span className="gd-card-cta">Open deep-dive profile →</span>
                    </div>
                  </a>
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
