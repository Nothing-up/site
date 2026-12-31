import { useEffect, useMemo, useState } from 'react';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { characteristicsOf, compactArchCaption } from '@/data/modelCharacteristics';
import { MODEL_PORTRAITS } from '@/data/modelPortraits';
import {
  flagshipVariantPriority,
  fmtParamsM,
  isFlagship,
  leaderboardView,
  type FleetLeaderboardEntry,
  type FleetLeaderboardResponse,
  type FleetModel,
} from '@/lib/fleetBoard';
import { sortBenchmarksByCategory } from '@/lib/leaderboardCategories';
import { getModelPortrait } from '@/lib/modelPortrait';
import {
  modelCatalogBySlug,
  modelHrefFor,
  rememberLeaderboardOrigin,
  SCORED_MODEL_CATALOG,
} from '@/lib/modelSlug';
import { computePillarScorecard } from '@/lib/pillarFramework';
import { useApi } from '@/lib/useApi';
import ModelProfilePage from './ModelProfilePage';
import '@/styles/fleet-leaderboard.css';

type BandChoice = 'all' | 'sub-400m' | '400m-1b' | 'gt-1b';

function extractDynamicModelSlug(): string | null {
  if (typeof window === 'undefined') return null;
  const clean = window.location.pathname.replace(/\/+$/, '');
  const prefix = '/leaderboard/models/';
  if (clean.startsWith(prefix) && clean.length > prefix.length) {
    return clean.slice(prefix.length);
  }
  return null;
}

function matchesBand(paramsM: number | null | undefined, band: BandChoice): boolean {
  if (band === 'all') return true;
  if (paramsM == null || !Number.isFinite(paramsM)) return false;
  if (band === 'sub-400m') return paramsM <= 400;
  if (band === '400m-1b') return paramsM > 400 && paramsM <= 1000;
  return paramsM > 1000;
}

function ModelDirectoryPageInner() {
  const [dynamicSlug, setDynamicSlug] = useState<string | null>(() => extractDynamicModelSlug());
  const [query, setQuery] = useState('');
  const [band, setBand] = useState<BandChoice>('all');

  useEffect(() => {
    const sync = () => setDynamicSlug(extractDynamicModelSlug());
    sync();
    window.addEventListener('popstate', sync);
    document.addEventListener('astro:page-load', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      document.removeEventListener('astro:page-load', sync);
    };
  }, []);

  if (dynamicSlug) {
    const known = modelCatalogBySlug(dynamicSlug);
    return (
      <ModelProfilePage
        slug={dynamicSlug}
        initialModel={known}
        initialPortrait={known ? (MODEL_PORTRAITS[known.modelKey] ?? null) : null}
      />
    );
  }

  return <ScoredModelsDirectory query={query} setQuery={setQuery} band={band} setBand={setBand} />;
}

function ScoredModelsDirectory({
  query,
  setQuery,
  band,
  setBand,
}: {
  query: string;
  setQuery: (q: string) => void;
  band: BandChoice;
  setBand: (b: BandChoice) => void;
}) {
  const api = useApi<FleetLeaderboardResponse>('/api/fleet/leaderboard', 45000);
  const data = useMemo(() => leaderboardView(api.data), [api.data]);

  const orderedBenches = useMemo(
    () => (data ? sortBenchmarksByCategory(data.benchmarks) : []),
    [data],
  );

  const bestByModelBench = useMemo(() => {
    const map = new Map<string, Map<string, FleetLeaderboardEntry>>();
    if (!data) return map;
    const benchDir = new Map(data.benchmarks.map((b) => [b.key, b.better]));
    for (const s of data.scores) {
      let inner = map.get(s.model_key);
      if (!inner) {
        inner = new Map();
        map.set(s.model_key, inner);
      }
      const cur = inner.get(s.benchmark_key);
      if (!cur) inner.set(s.benchmark_key, s);
      else if (isFlagship(s)) {
        const sp = flagshipVariantPriority(s);
        const cp = flagshipVariantPriority(cur);
        if (sp > cp) inner.set(s.benchmark_key, s);
      } else {
        const lower = benchDir.get(s.benchmark_key) === 'lower';
        if ((lower && s.value < cur.value) || (!lower && s.value > cur.value)) inner.set(s.benchmark_key, s);
      }
    }
    return map;
  }, [data]);

  const scoredModels = useMemo<FleetModel[]>(() => {
    if (data) {
      return data.models
        .filter((m) => (bestByModelBench.get(m.model_key)?.size ?? 0) > 0)
        .sort((a, b) => (a.params_m ?? Infinity) - (b.params_m ?? Infinity) || a.name.localeCompare(b.name));
    }
    return SCORED_MODEL_CATALOG.map((e) => ({
      model_key: e.modelKey,
      kind: e.modelKey === 'nothing-up/ned-kelly-100m' ? 'ship' : 'outside',
      name: e.name,
      org: e.org,
      params_m: e.paramsM,
      variants: [],
      benchmarks_scored: 0,
      industry_scored: 0,
    }));
  }, [data, bestByModelBench]);

  const allScorecard = useMemo(
    () => computePillarScorecard(orderedBenches, scoredModels, bestByModelBench, 'all'),
    [orderedBenches, scoredModels, bestByModelBench],
  );

  const visibleModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoredModels.filter((m) => {
      if (!matchesBand(m.params_m, band)) return false;
      if (!q) return true;
      const spec = characteristicsOf(m);
      const hay = `${m.name} ${m.org} ${m.model_key} ${compactArchCaption(spec)} ${MODEL_PORTRAITS[m.model_key] ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [scoredModels, band, query]);

  return (
    <section className="mprof-page mdir-page" aria-labelledby="mdir-title">
      <header className="mdir-header">
        <div>
          <span className="fleetlb-portrait-kicker">Scored Field · {scoredModels.length} Models</span>
          <h1 className="fleetlb-detail-title mprof-h1" id="mdir-title">
            Model Portraits
          </h1>
          <p className="s" style={{ margin: '6px 0 0', maxWidth: '72ch' }}>
            Every scored model on the leaderboard, distilled into one paragraph covering its English, Knowledge, Skills, and Character — open any card for full 4-pillar percentiles and raw benchmark receipts.
          </p>
        </div>
        <div className="mdir-links">
          <a className="fleetlb-pill" href="/models/ostrom?tab=leaderboard#all">
            All-Models Standings →
          </a>
          <a className="fleetlb-pill" href="/models/ostrom?tab=leaderboard#sub-1b">
            Sub-1B Standings →
          </a>
        </div>
      </header>

      <div className="mdir-controls">
        <div className="fleetlb-seg is-subtle" role="group" aria-label="Filter scored models by parameter size">
          {(
            [
              ['all', `All (${scoredModels.length})`],
              ['sub-400m', 'Sub-400M'],
              ['400m-1b', '400M – 1B'],
              ['gt-1b', '> 1B'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className="fleetlb-seg-btn"
              aria-pressed={band === k}
              onClick={() => setBand(k)}
            >
              {lbl}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="fleetlb-input"
          placeholder="Search model, lab, trait, or note…"
          aria-label="Search scored model portraits"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="mdir-grid">
        {visibleModels.map((m) => {
          const spec = characteristicsOf(m);
          const mScores = bestByModelBench.get(m.model_key);
          const portrait = data
            ? getModelPortrait(m, mScores, allScorecard)?.text
            : MODEL_PORTRAITS[m.model_key];
          return (
            <a
              key={m.model_key}
              className="bay mdir-card"
              href={modelHrefFor(m.model_key)}
              onClick={rememberLeaderboardOrigin}
            >
              <div className="mdir-card-head">
                <div>
                  <div className="smallcaps">{m.org || 'Model'}</div>
                  <h2 className="mdir-card-title">{m.name}</h2>
                </div>
                <span className={`fleetlb-badge${m.kind === 'ship' ? ' ship' : ''}`}>
                  {fmtParamsM(m.params_m)}
                </span>
              </div>
              <div className="fleetlb-model-sub">{compactArchCaption(spec)}</div>
              {portrait ? <p className="mdir-card-prose">{portrait}</p> : null}
              <span className="mdir-card-foot">
                <span>{mScores ? `${mScores.size} evals read` : 'Open portrait & scorecard'}</span>
                <span className="mdir-card-cta">Read full card →</span>
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}

export const ModelDirectoryPage = withErrorBoundary(ModelDirectoryPageInner, 'ModelDirectoryPage');
export default ModelDirectoryPage;
