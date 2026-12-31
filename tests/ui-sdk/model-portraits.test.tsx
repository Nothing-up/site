import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import FleetLeaderboard from '@/components/islands/FleetLeaderboard';
import ModelProfilePage from '@/components/islands/ModelProfilePage';
import ModelDirectoryPage from '@/components/islands/ModelDirectoryPage';
import { MODEL_PORTRAITS } from '@/data/modelPortraits';
import { characteristicsOf } from '@/data/modelCharacteristics';
import { crumbsFor } from '@/lib/crumbs';
import { getModelPortrait } from '@/lib/modelPortrait';
import {
  modelCatalogBySlug,
  modelHrefFor,
  modelSlugFor,
  readLeaderboardOrigin,
  rememberLeaderboardOrigin,
  SCORED_MODEL_CATALOG,
} from '@/lib/modelSlug';
import { computePillarScorecard } from '@/lib/pillarFramework';
import type { FleetBenchmark, FleetLeaderboardEntry, FleetModel } from '@/lib/fleetBoard';

const SLOP_RE =
  /\b(delve|tapestry|testament|impressive|remarkable|remarkably|navigates|multifaceted|game-changer|synergy|holistic|stands out|standout)\b/i;

const BENCHMARK_NAME_RE =
  /\b(BLiMP|LAMBADA|IFEval|IFBench|Vendi|CDAT|Kombine|AU Talk|AU Ratings|Hole Cards|SciQ|MMLU|ARC-Easy|ARC-Challenge|ARC-AGI|HellaSwag|PIQA|WinoGrande|BoolQ|OpenBookQA|CommonsenseQA|TruthfulQA|SimpleQA|Omniscience|When2Call|HumanEval|MBPP|MultiPL-E|CRUXEval|LiveCodeBench|Micro-SWE|GSM8K|MATH-500|BBH|Big-Bench|GPQA|BFCL|LiveMCPBench|JSONSchemaBench|Top-100 MCP|RULER|NIAH|Michels|Korpman|Golden Gate|SAAP|OR-Bench|AA Safety|FORTRESS|CyberSecEval|Ostrom-Audit)\b/i;

const BENCHMARKS: FleetBenchmark[] = [
  {
    key: 'blimp', name: 'BLiMP', publisher: 'NYU', category: 'linguistics',
    primary_metric: 'accuracy', better: 'higher', version: '', description: 'Grammar pairs',
    is_industry_standard: true, scored_models: 3, leader_model: 'Phi-2', leader_org: 'Microsoft', leader_kind: 'outside', leader_value: 0.815,
  },
  {
    key: 'sciq', name: 'SciQ', publisher: 'AllenAI', category: 'knowledge',
    primary_metric: 'accuracy', better: 'higher', version: '', description: 'Science QA',
    is_industry_standard: true, scored_models: 3, leader_model: 'Phi-2', leader_org: 'Microsoft', leader_kind: 'outside', leader_value: 0.94,
  },
  {
    key: 'humaneval', name: 'HumanEval', publisher: 'OpenAI', category: 'coding',
    primary_metric: 'pass@1', better: 'higher', version: '', description: 'Python synthesis',
    is_industry_standard: true, scored_models: 3, leader_model: 'Phi-2', leader_org: 'Microsoft', leader_kind: 'outside', leader_value: 0.475,
  },
  {
    key: 'aa-safety-index', name: 'AA Safety Index', publisher: 'Artificial Analysis', category: 'safety',
    primary_metric: 'score', better: 'higher', version: '', description: 'Safety refusals',
    is_industry_standard: true, scored_models: 3, leader_model: 'Phi-2', leader_org: 'Microsoft', leader_kind: 'outside', leader_value: 0.248,
  },
  {
    key: 'persona-steer-lift', name: 'Persona Steer Lift', publisher: 'Anthropic', category: 'steerability',
    primary_metric: 'logp_lift', better: 'higher', version: '', description: 'Steering lift',
    is_industry_standard: true, scored_models: 1, leader_model: 'Newcomer-600M', leader_org: 'Acme', leader_kind: 'outside', leader_value: -1.8,
  },
  {
    key: 'ifeval', name: 'IFEval', publisher: 'Google', category: 'instruction_following',
    primary_metric: 'prompt_strict', better: 'higher', version: '', description: 'Instruction following',
    is_industry_standard: true, scored_models: 0, leader_model: null, leader_org: null, leader_kind: null, leader_value: null,
  },
];

const MODELS: FleetModel[] = [
  {
    model_key: 'outside:microsoft/phi-2', kind: 'outside', name: 'Phi-2', org: 'Microsoft',
    params_m: 2700, variants: [{ variant_key: 'phi2@base', base: '', tuning: 'base', params_m: 2700 }],
    benchmarks_scored: 4, industry_scored: 4,
  },
  {
    model_key: 'outside:acme/newcomer-600m', kind: 'outside', name: 'Newcomer-600M', org: 'Acme',
    params_m: 600, variants: [{ variant_key: 'new@instruct', base: '', tuning: 'instruct', params_m: 600 }],
    benchmarks_scored: 5, industry_scored: 5,
  },
  {
    model_key: 'outside:acme/unscored-1b', kind: 'outside', name: 'Unscored-1B', org: 'Acme',
    params_m: 1000, variants: [], benchmarks_scored: 0, industry_scored: 0,
  },
];

const SCORES: FleetLeaderboardEntry[] = [
  { benchmark_key: 'blimp', rank: 1, model_key: 'outside:microsoft/phi-2', variant_key: 'phi2@base', kind: 'outside', model_name: 'Phi-2', org: 'Microsoft', params_m: 2700, base: '', tuning: 'base', clean: '', value: 0.815 },
  { benchmark_key: 'sciq', rank: 1, model_key: 'outside:microsoft/phi-2', variant_key: 'phi2@base', kind: 'outside', model_name: 'Phi-2', org: 'Microsoft', params_m: 2700, base: '', tuning: 'base', clean: '', value: 0.94 },
  { benchmark_key: 'humaneval', rank: 1, model_key: 'outside:microsoft/phi-2', variant_key: 'phi2@base', kind: 'outside', model_name: 'Phi-2', org: 'Microsoft', params_m: 2700, base: '', tuning: 'base', clean: '', value: 0.475 },
  { benchmark_key: 'aa-safety-index', rank: 1, model_key: 'outside:microsoft/phi-2', variant_key: 'phi2@base', kind: 'outside', model_name: 'Phi-2', org: 'Microsoft', params_m: 2700, base: '', tuning: 'base', clean: '', value: 0.248 },
  { benchmark_key: 'blimp', rank: 2, model_key: 'outside:acme/newcomer-600m', variant_key: 'new@instruct', kind: 'outside', model_name: 'Newcomer-600M', org: 'Acme', params_m: 600, base: '', tuning: 'instruct', clean: '', value: 0.72 },
  { benchmark_key: 'sciq', rank: 2, model_key: 'outside:acme/newcomer-600m', variant_key: 'new@instruct', kind: 'outside', model_name: 'Newcomer-600M', org: 'Acme', params_m: 600, base: '', tuning: 'instruct', clean: '', value: 0.83 },
  { benchmark_key: 'humaneval', rank: 2, model_key: 'outside:acme/newcomer-600m', variant_key: 'new@instruct', kind: 'outside', model_name: 'Newcomer-600M', org: 'Acme', params_m: 600, base: '', tuning: 'instruct', clean: '', value: 0.22 },
  { benchmark_key: 'aa-safety-index', rank: 2, model_key: 'outside:acme/newcomer-600m', variant_key: 'new@instruct', kind: 'outside', model_name: 'Newcomer-600M', org: 'Acme', params_m: 600, base: '', tuning: 'instruct', clean: '', value: 0.14 },
  { benchmark_key: 'persona-steer-lift', rank: 1, model_key: 'outside:acme/newcomer-600m', variant_key: 'new@instruct', kind: 'outside', model_name: 'Newcomer-600M', org: 'Acme', params_m: 600, base: '', tuning: 'instruct', clean: '', value: -1.8 },
];

const MOCK_BOARD = {
  summary: {
    total_benchmarks: BENCHMARKS.length,
    industry_benchmarks: BENCHMARKS.length,
    house_benchmarks: 0,
    total_models: MODELS.length,
    ship_models: 0,
    outside_models: MODELS.length,
    sub_300m_models: 0,
    total_scores: SCORES.length,
    updated_at: '2026-12-31T08:00:00Z',
  },
  benchmarks: BENCHMARKS,
  models: MODELS,
  scores: SCORES,
};

function stubLeaderboardFetch() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(MOCK_BOARD), { status: 200, headers: { 'content-type': 'application/json' } })),
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('MODEL_PORTRAITS Voltaire/Swift prose library & canonical URL slugs', () => {
  it('covers all 54 live scored models with unique slugs and single-paragraph, slop-free 4-pillar portraits', () => {
    const entries = Object.entries(MODEL_PORTRAITS);
    expect(entries.length).toBeGreaterThanOrEqual(54);
    expect(SCORED_MODEL_CATALOG.length).toBe(entries.length);

    const seenSlugs = new Set<string>();
    for (const item of SCORED_MODEL_CATALOG) {
      expect(seenSlugs.has(item.slug), `duplicate slug ${item.slug}`).toBe(false);
      seenSlugs.add(item.slug);
      expect(modelSlugFor(item.modelKey)).toBe(item.slug);
      expect(modelHrefFor(item.modelKey)).toBe(`/leaderboard/models/${item.slug}`);
      expect(MODEL_PORTRAITS[item.modelKey], `missing portrait for ${item.modelKey}`).toBeTruthy();
    }

    for (const [key, prose] of entries) {
      expect(prose, `${key} should be a single paragraph`).not.toContain('\n');
      const words = prose.trim().split(/\s+/).length;
      expect(words, `${key} word count (${words})`).toBeGreaterThanOrEqual(50);
      expect(words, `${key} word count (${words})`).toBeLessThanOrEqual(155);
      expect(prose, `${key} should not contain AI slop`).not.toMatch(SLOP_RE);
      expect(prose, `${key} should not name individual eval tests`).not.toMatch(BENCHMARK_NAME_RE);
      expect(prose, `${key} should cover English`).toMatch(/english/i);
      expect(prose, `${key} should cover Knowledge`).toMatch(/knowledge|factual|facts|memory|cupboard|store/i);
      expect(prose, `${key} should cover Character`).toMatch(/character/i);
      if (key !== 'outside:Qwen/Qwen3.8-27B') {
        expect(prose, `${key} should cover Skills`).toMatch(/skill/i);
      }
    }
  });

  it('classifies Phi-2 accurately as a base checkpoint and Phi-4-Mini as instruct', () => {
    expect(characteristicsOf(MODELS[0]).stage).toBe('base');
    expect(
      characteristicsOf({
        model_key: 'outside:microsoft/Phi-4-mini',
        name: 'Phi-4-Mini',
        org: 'Microsoft',
        params_m: 3800,
        variants: [],
      }).stage,
    ).toBe('instruct');
  });

  it('resolves breadcrumb trails for /leaderboard/models and /leaderboard/models/phi-2', () => {
    expect(crumbsFor('/leaderboard/models', true).map((c) => c.label)).toEqual([
      'Home',
      'Models',
      'Ned Kelly',
      'Leaderboard',
      'Scored Models',
    ]);
    expect(crumbsFor('/leaderboard/models/phi-2', true).map((c) => c.label)).toEqual([
      'Home',
      'Models',
      'Ned Kelly',
      'Leaderboard',
      'Scored Models',
      'Phi-2',
    ]);
  });
});

describe('getModelPortrait resolver & dynamic Voltaire/Swift fallback', () => {
  const best = new Map<string, Map<string, FleetLeaderboardEntry>>();
  for (const s of SCORES) {
    let m = best.get(s.model_key);
    if (!m) {
      m = new Map();
      best.set(s.model_key, m);
    }
    m.set(s.benchmark_key, s);
  }
  const scorecard = computePillarScorecard(BENCHMARKS, MODELS.slice(0, 2), best, 'all');

  it('returns curated portrait for Phi-2 and null for unscored models', () => {
    const phi = getModelPortrait(MODELS[0], best.get(MODELS[0].model_key), scorecard);
    expect(phi).not.toBeNull();
    expect(phi!.source).toBe('curated');
    expect(phi!.scoredCount).toBe(4);
    expect(phi!.text).toContain('synthetic textbooks');

    const unscored = getModelPortrait(MODELS[2], undefined, scorecard);
    expect(unscored).toBeNull();
  });

  it('dynamically generates a 4-pillar Voltaire/Swift portrait for newly scored models including backfire signals', () => {
    const gen = getModelPortrait(MODELS[1], best.get(MODELS[1].model_key), scorecard);
    expect(gen).not.toBeNull();
    expect(gen!.source).toBe('generated');
    expect(gen!.text).toMatch(/English/i);
    expect(gen!.text).toMatch(/knowledge|facts/i);
    expect(gen!.text).toMatch(/skills/i);
    expect(gen!.text).toMatch(/character/i);
    expect(gen!.text).not.toMatch(BENCHMARK_NAME_RE);
    expect(gen!.text).toContain('inverts sharply under steering');
  });

  it('stays candid when a brand-new model has only 1–2 evals scored', () => {
    const tinyMap = new Map<string, FleetLeaderboardEntry>([['humaneval', SCORES[6]]]);
    const gen = getModelPortrait(MODELS[1], tinyMap, scorecard);
    expect(gen).not.toBeNull();
    expect(gen!.source).toBe('generated');
    expect(gen!.text).not.toMatch(BENCHMARK_NAME_RE);
    expect(gen!.text).toContain('sampled only lightly on Skills');
  });
});

describe('Dedicated model URLs (/leaderboard/models/<slug>) & native navigation', () => {
  it('links every model in FleetLeaderboard directly to its canonical /leaderboard/models/<slug> URL and honors ?trait= filters', async () => {
    stubLeaderboardFetch();
    window.history.replaceState(null, '', '/models/ostrom/?tab=leaderboard&trait=stage:base#all');

    render(<FleetLeaderboard externalSize="all" />);
    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Phi-2' })).toBeTruthy();
    });

    const phiLink = screen.getByRole('link', { name: 'Phi-2' }) as HTMLAnchorElement;
    expect(phiLink.getAttribute('href')).toBe('/leaderboard/models/phi-2');
    // ?trait=stage:base filtered out the instruct model Newcomer-600M
    expect(screen.queryByRole('link', { name: 'Newcomer-600M' })).toBeNull();

    // Remembering origin preserves exact ?tab= and #all URL for the model page Back link
    rememberLeaderboardOrigin();
    expect(readLeaderboardOrigin(2700)).toEqual({
      href: '/models/ostrom/?tab=leaderboard&trait=stage%3Abase#all',
      label: 'Back to All-Models Leaderboard',
    });
  });

  it('renders dedicated /leaderboard/models/phi-2 page with Field Portrait, working Back link, DNA links, and collapsible eval table', async () => {
    stubLeaderboardFetch();
    window.history.replaceState(null, '', '/models/ostrom/?tab=leaderboard#all');
    rememberLeaderboardOrigin();
    window.history.replaceState(null, '', '/leaderboard/models/phi-2');

    const phiCatalog = modelCatalogBySlug('phi-2')!;
    render(
      <ModelProfilePage
        slug="phi-2"
        initialModel={phiCatalog}
        initialPortrait={MODEL_PORTRAITS[phiCatalog.modelKey]}
      />,
    );

    // Back link points right back to the exact leaderboard URL we came from
    const backLink = screen.getByRole('link', { name: /Back to All-Models Leaderboard/i });
    expect(backLink.getAttribute('href')).toBe('/models/ostrom/?tab=leaderboard#all');

    // Field portrait is immediately visible and names no individual eval tests
    expect(screen.getByText(/Field Portrait · English · Knowledge · Skills · Character/i)).toBeTruthy();
    expect(screen.getByText(/Built as a 2\.7-billion raw base Transformer/i)).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText(/4 of 6 evals read/i)).toBeTruthy();
    });

    // Architectural DNA pills link back to filtered standings
    const basePill = screen.getByRole('link', { name: /Stage Base/i }) as HTMLAnchorElement;
    expect(basePill.getAttribute('href')).toBe('/models/ostrom?tab=leaderboard&trait=stage%3Abase#all');

    // Raw eval table starts collapsed so the user is not buried in scores
    const toggleBtn = screen.getByRole('button', { name: /Inspect all 4 scored evals/i });
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById('fleetlb-detail-scores-table')).toBeNull();

    // Expanding shows the 4 scored evals cleanly (and hides pending evals until requested)
    fireEvent.click(toggleBtn);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
    const tableWrap = document.getElementById('fleetlb-detail-scores-table')!;
    expect(tableWrap.textContent).toContain('BLiMP');
    expect(tableWrap.textContent).toContain('HumanEval');
    expect(tableWrap.textContent).not.toContain('IFEval');

    // Ticking "Show pending" reveals unread benchmarks
    fireEvent.click(screen.getByRole('checkbox', { name: /Show pending \(2\)/i }));
    expect(tableWrap.textContent).toContain('IFEval');
  });

  it('serves newly scored future models dynamically via /leaderboard/models/<slug> fallback', async () => {
    stubLeaderboardFetch();
    window.history.replaceState(null, '', '/leaderboard/models/newcomer-600m');

    render(<ModelDirectoryPage />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Newcomer-600M' })).toBeTruthy();
    });
    expect(screen.getByText(/Field Portrait · English · Knowledge · Skills · Character/i)).toBeTruthy();
    expect(screen.getByText(/inverts sharply under steering/i)).toBeTruthy();
  });
});
