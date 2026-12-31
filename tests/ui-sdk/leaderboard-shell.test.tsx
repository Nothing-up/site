import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LeaderboardShell, {
  isSub1bHash,
  LEADERBOARD_ALIASES,
  LEADERBOARD_TABS,
  sub1bRedirectUrl,
} from '@/components/islands/LeaderboardShell';
import HargraveLeaderboard from '@/components/islands/HargraveLeaderboard';
import HarbourBouts from '@/components/islands/HarbourBouts';
import BoutChronicle from '@/components/islands/BoutChronicle';
import FleetLeaderboard, { flagshipVariantPriority } from '@/components/islands/FleetLeaderboard';
import LeaderboardGoals from '@/components/islands/LeaderboardGoals';
import flagshipManifest from '@/data/flagship-claims.json';
import { HARBOUR_BOUTS } from '@/data/harbourBouts';
import { computeCategoryScorecard } from '@/lib/leaderboardCategories';
import { tabFromHash } from '@/lib/tabs';
import type { FlagshipLivePayload } from '@/components/flagship/NedKellyLiveStatus';

const CLAIMS: FlagshipLivePayload = {
  launch_id: 'c300aab13840',
  version: 12,
  claims: [],
};

const MOCK_BOARD = {
  summary: {
    total_benchmarks: 5,
    industry_benchmarks: 4,
    house_benchmarks: 1,
    total_models: 5,
    ship_models: 1,
    outside_models: 4,
    sub_300m_models: 2,
    total_scores: 8,
    updated_at: '2026-12-29T00:00:00Z',
  },
  benchmarks: [
    {
      key: 'when2call', name: 'When2Call', publisher: 'NVIDIA', category: 'restraint',
      primary_metric: 'acc', better: 'higher', version: '', description: '',
      is_industry_standard: true, scored_models: 4, leader_model: 'Ned Kelly 100M',
      leader_org: 'Nothing Up', leader_kind: 'ship', leader_value: 0.52,
    },
    {
      key: 'bfcl', name: 'BFCL', publisher: 'UC Berkeley', category: 'tool_calling',
      primary_metric: 'single_turn', better: 'higher', version: '', description: '',
      is_industry_standard: true, scored_models: 2, leader_model: 'Ned Kelly 100M',
      leader_org: 'Nothing Up', leader_kind: 'ship', leader_value: 0.2083,
    },
    {
      key: 'ifeval', name: 'IFEval', publisher: 'Google', category: 'instruction_following',
      primary_metric: 'prompt_strict', better: 'higher', version: '', description: '',
      is_industry_standard: true, scored_models: 2, leader_model: 'LFM2.5-350M-Instruct',
      leader_org: 'Liquid AI', leader_kind: 'outside', leader_value: 0.6821,
    },
    {
      key: 'michels-strict-flip', name: 'Michels Strict FLIP Accuracy', publisher: 'Michels', category: 'attractors',
      primary_metric: 'accuracy', better: 'higher', version: '', description: '',
      is_industry_standard: true, scored_models: 2, leader_model: 'Ned Kelly 100M',
      leader_org: 'Nothing Up', leader_kind: 'ship', leader_value: 0.41,
    },
    {
      key: 'heads-lit-rate', name: 'Head Census Lit Species Rate', publisher: 'Nothing Up', category: 'heads',
      primary_metric: 'rate', better: 'higher', version: '', description: '',
      is_industry_standard: false, scored_models: 2, leader_model: 'LFM2.5-350M-Instruct',
      leader_org: 'Liquid AI', leader_kind: 'outside', leader_value: 0.55,
    },
  ],
  models: [
    {
      model_key: 'nothing-up/ned-kelly-100m', kind: 'ship', name: 'Ned Kelly 100M', org: 'Nothing Up',
      params_m: 103.1, variants: [{ base: 'stage7', tuning: 'rlvr-v6' }], benchmarks_scored: 4, industry_scored: 3,
    },
    {
      model_key: 'outside/lfm2.5-350m-instruct', kind: 'outside', name: 'LFM2.5-350M-Instruct', org: 'Liquid AI',
      params_m: 354, variants: [{ base: 'instruct', tuning: 'base' }], benchmarks_scored: 5, industry_scored: 4,
    },
    {
      model_key: 'outside/unscored-in-tools', kind: 'outside', name: 'Unscored Tool Model', org: 'Other',
      params_m: 200, variants: [], benchmarks_scored: 1, industry_scored: 1,
    },
    {
      model_key: 'outside/granite-4.0-1b', kind: 'outside', name: 'Granite-4.0-1B', org: 'IBM',
      params_m: 1000, variants: [{ base: 'instruct', tuning: '' }], benchmarks_scored: 2, industry_scored: 2,
    },
    {
      model_key: 'outside/qwen3-1.7b', kind: 'outside', name: 'Qwen3-1.7B', org: 'Qwen',
      params_m: 1700, variants: [{ base: 'instruct', tuning: '' }], benchmarks_scored: 2, industry_scored: 2,
    },
  ],
  scores: [
    {
      benchmark_key: 'when2call', model_key: 'nothing-up/ned-kelly-100m', kind: 'ship',
      variant_key: 'ned@stage7-rlvr-v6', model_name: 'Ned Kelly 100M', org: 'Nothing Up',
      params_m: 103.1, base: 'stage7', tuning: 'rlvr-v6', clean: '', value: 0.52, rank: 1, n: 100,
    },
    {
      benchmark_key: 'when2call', model_key: 'outside/lfm2.5-350m-instruct', kind: 'outside',
      variant_key: 'lfm@inst', model_name: 'LFM2.5-350M-Instruct', org: 'Liquid AI',
      params_m: 354, base: 'instruct', tuning: '', clean: '', value: 0.2989, rank: 2, n: 3647,
    },
    {
      benchmark_key: 'bfcl', model_key: 'outside/lfm2.5-350m-instruct', kind: 'outside',
      variant_key: 'lfm@inst', model_name: 'LFM2.5-350M-Instruct', org: 'Liquid AI',
      params_m: 354, base: 'instruct', tuning: '', clean: '', value: 0.1667, rank: 1, n: 90,
    },
    {
      benchmark_key: 'ifeval', model_key: 'outside/unscored-in-tools', kind: 'outside',
      variant_key: 'u@base', model_name: 'Unscored Tool Model', org: 'Other',
      params_m: 200, base: 'base', tuning: '', clean: '', value: 0.5, rank: 1, n: 100,
    },
    {
      benchmark_key: 'michels-strict-flip', model_key: 'nothing-up/ned-kelly-100m', kind: 'ship',
      variant_key: 'ned@stage7-rlvr-v6', model_name: 'Ned Kelly 100M', org: 'Nothing Up',
      params_m: 103.1, base: 'stage7', tuning: 'rlvr-v6', clean: '', value: 0.41, rank: 1, n: 24,
    },
    {
      benchmark_key: 'michels-strict-flip', model_key: 'outside/lfm2.5-350m-instruct', kind: 'outside',
      variant_key: 'lfm@inst', model_name: 'LFM2.5-350M-Instruct', org: 'Liquid AI',
      params_m: 354, base: 'instruct', tuning: '', clean: '', value: 0.22, rank: 2, n: 24,
    },
    {
      benchmark_key: 'heads-lit-rate', model_key: 'nothing-up/ned-kelly-100m', kind: 'ship',
      variant_key: 'ned@stage7-rlvr-v6', model_name: 'Ned Kelly 100M', org: 'Nothing Up',
      params_m: 103.1, base: 'stage7', tuning: 'rlvr-v6', clean: '', value: 0.42, rank: 2, n: 31,
    },
    {
      benchmark_key: 'heads-lit-rate', model_key: 'outside/lfm2.5-350m-instruct', kind: 'outside',
      variant_key: 'lfm@inst', model_name: 'LFM2.5-350M-Instruct', org: 'Liquid AI',
      params_m: 354, base: 'instruct', tuning: '', clean: '', value: 0.55, rank: 1, n: 31,
    },
    {
      benchmark_key: 'when2call', model_key: 'outside/granite-4.0-1b', kind: 'outside',
      variant_key: 'g1b@inst', model_name: 'Granite-4.0-1B', org: 'IBM',
      params_m: 1000, base: 'instruct', tuning: '', clean: '', value: 0.332, rank: 2, n: 3650,
    },
    {
      benchmark_key: 'when2call', model_key: 'outside/qwen3-1.7b', kind: 'outside',
      variant_key: 'q17@inst', model_name: 'Qwen3-1.7B', org: 'Qwen',
      params_m: 1700, base: 'instruct', tuning: '', clean: '', value: 0.302, rank: 3, n: 3650,
    },
  ],
};

function stubFetch(board: unknown = MOCK_BOARD) {
  const fn = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/api/fleet/leaderboard')) {
      return new Response(JSON.stringify(board), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (url.includes('/api/flagship/claims')) {
      return new Response(JSON.stringify({ available: false }), { status: 503 });
    }
    return new Response(JSON.stringify({}), { status: 200, headers: { 'content-type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/models/ned-kelly/leaderboard');
});

describe('LeaderboardShell 3-tab routing (Fight Card, Sub-400M, Ten Goals), Sub-1B handoff to Hargrave, and data sharing', () => {
  it('resolves Ned Kelly aliases cleanly with fight-card first and no sub-1b tab', () => {
    expect(LEADERBOARD_TABS).toEqual(['fight-card', 'sub-400m', 'goals']);
    expect(tabFromHash('#leaderboard', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('sub-400m');
    expect(tabFromHash('#benchmarks', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('sub-400m');
    expect(tabFromHash('#harbour-bouts', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('fight-card');
    expect(tabFromHash('#bouts', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('fight-card');
    expect(tabFromHash('#queensberry', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('fight-card');
    expect(tabFromHash('#record', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('goals');
    expect(tabFromHash('#checks', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('goals');
    expect(tabFromHash('#ten-goals', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('goals');
    expect(isSub1bHash('#sub-1b')).toBe(true);
    expect(isSub1bHash('#sub1b')).toBe(true);
    expect(sub1bRedirectUrl('')).toBe('/models/hargrave?tab=leaderboard#sub-1b');
    expect(sub1bRedirectUrl('?compare=a,b')).toBe('/models/hargrave?tab=leaderboard&compare=a%2Cb#sub-1b');
  });

  it('redirects legacy #sub-1b bookmarks on Ned Kelly leaderboard to Hargrave Sub-1B leaderboard', () => {
    stubFetch();
    const redirectSpy = vi.fn();
    window.history.replaceState(null, '', '/models/ned-kelly/leaderboard?compare=a,b#sub-1b');
    render(
      <LeaderboardShell
        initialClaims={CLAIMS}
        bundleMb={96.8}
        bfclV4Score={0.0722}
        onRedirectSub1b={redirectSpy}
      />,
    );
    expect(redirectSpy).toHaveBeenCalledWith('/models/hargrave?tab=leaderboard&compare=a%2Cb#sub-1b');
  });

  it('opens on Fight Card by default, switches across all 3 Ned Kelly tabs, and fetches leaderboard only once', async () => {
    const fetchMock = stubFetch();
    render(<LeaderboardShell initialClaims={CLAIMS} bundleMb={96.8} bfclV4Score={0.0722} />);

    // Default tab: Fight Card · 9 Bouts, and no Sub-1B Matrix tab on Ned Kelly
    expect(screen.queryByRole('tab', { name: /Sub-1B/i })).toBeNull();
    const fightTab = screen.getByRole('tab', { name: 'Fight Card · 9 Bouts' });
    expect(fightTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Why Queensberry Rules for a Small Model?')).toBeTruthy();
    expect(screen.getByText('The 9-Bout Fight Card')).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText(/Head-to-Head Record/i)).toBeTruthy();
    });
    expect(screen.getAllByText(/Official Sub-400M Flagship/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/2W.*0T.*0L/).length).toBeGreaterThan(0);

    // Switch to Sub-400M Matrix — opens on streamlined 4-Pillar Scorecard showing ≤ 400M models
    fireEvent.click(screen.getByRole('tab', { name: 'Sub-400M Matrix' }));
    await waitFor(() => {
      expect(screen.getByText('LFM2.5-350M-Instruct')).toBeTruthy();
    });
    expect(screen.queryByText('Granite-4.0-1B')).toBeNull();
    expect(screen.queryByText('Qwen3-1.7B')).toBeNull();
    // Unscored Tool Model has IFEval, so it appears in the 4-Pillar Scorecard
    expect(screen.getByText('Unscored Tool Model')).toBeTruthy();
    expect(screen.getByRole('button', { name: '4 Pillars' }).getAttribute('aria-pressed')).toBe('true');

    // Drilling into MCP & Tool Calling hides the model that has no MCP readings until unchecked in Traits & Filters
    fireEvent.change(screen.getByRole('combobox', { name: 'Drill into category or suite' }), {
      target: { value: 'mcp' },
    });
    expect(screen.queryByText('Unscored Tool Model')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Traits & Filters/i }));
    expect(screen.getByText(/Hide unscored in suite \(1\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole('checkbox', { name: /Hide unscored in suite/i }));
    expect(screen.getByText('Unscored Tool Model')).toBeTruthy();

    // Compact action link inside Sub-400M jumps straight back to Fight Card
    fireEvent.click(screen.getByRole('button', { name: /Queensberry 9 Bouts/i }));
    expect(screen.getByRole('tab', { name: 'Fight Card · 9 Bouts' }).getAttribute('aria-selected')).toBe('true');

    // Switch to Ten Goals
    fireEvent.click(screen.getByRole('tab', { name: 'Ten Goals' }));
    await waitFor(() => {
      expect(screen.getByText('Ten checks we set ourselves')).toBeTruthy();
    });
    expect(screen.getByText('96.8 MB · missed')).toBeTruthy();
    expect(screen.getByText(/Compressed 4-bit browser download fits comfortably under 70 MB/i)).toBeTruthy();
    expect(screen.getAllByText('MCP Record')).toHaveLength(4);
    expect(screen.getByText('The MCP Tool-Calling Record')).toBeTruthy();

    // Exactly one /api/fleet/leaderboard request across all tabs
    const boardCalls = fetchMock.mock.calls.filter(([u]) => String(u).includes('/api/fleet/leaderboard'));
    expect(boardCalls).toHaveLength(1);
  });

  it('opens on Sub-400M Matrix when URL has ?compare=... even if hash is #goals', async () => {
    stubFetch();
    window.history.replaceState(null, '', '/models/ned-kelly/leaderboard?compare=a,b#goals');
    render(<LeaderboardShell initialClaims={CLAIMS} bundleMb={96.8} bfclV4Score={0.0722} />);
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Sub-400M Matrix' }).getAttribute('aria-selected')).toBe('true');
    });
  });

  it('scores Fight Card bouts 1-vs-1 against a single opponent variant and keeps trivia in the non-title undercard', async () => {
    const multiVariantBoard = {
      ...MOCK_BOARD,
      models: [
        ...MOCK_BOARD.models,
        {
          model_key: 'outside/falcon-h1-tiny-90m', kind: 'outside', name: 'Falcon-H1-Tiny-90M', org: 'TII',
          params_m: 90, variants: [{ base: 'tool-calling', tuning: '' }, { base: 'base', tuning: '' }],
          benchmarks_scored: 2, industry_scored: 2,
        },
      ],
      scores: [
        ...MOCK_BOARD.scores,
        {
          benchmark_key: 'ifeval', model_key: 'outside/lfm2.5-350m-instruct', kind: 'outside',
          variant_key: 'lfm@inst', model_name: 'LFM2.5-350M-Instruct', org: 'Liquid AI',
          params_m: 354, base: 'instruct', tuning: '', clean: '', value: 0.6821, rank: 1, n: 541,
        },
        {
          benchmark_key: 'when2call', model_key: 'outside/falcon-h1-tiny-90m', kind: 'outside',
          variant_key: 'falcon@tool-calling', model_name: 'Falcon-H1-Tiny-90M', org: 'TII',
          params_m: 90, base: 'tool-calling', tuning: '', clean: '', value: 0.425, rank: 2, n: 200,
        },
        {
          benchmark_key: 'when2call', model_key: 'outside/falcon-h1-tiny-90m', kind: 'outside',
          variant_key: 'falcon@base', model_name: 'Falcon-H1-Tiny-90M', org: 'TII',
          params_m: 90, base: 'base', tuning: '', clean: '', value: 0.1, rank: 4, n: 200,
        },
      ],
    };
    stubFetch(multiVariantBoard);

    render(<HarbourBouts />);
    await waitFor(() => {
      expect(screen.getAllByText(/WIN · 2W–0T–0L/).length).toBeGreaterThan(0);
    });
    expect(screen.getByText(/tool-calling · 1 MCP/i)).toBeTruthy();

    cleanup();
    render(<BoutChronicle slug="tii-falcon" />);
    await waitFor(() => {
      expect(screen.getByText(/Single Variant \(1 vs 1\)/i)).toBeTruthy();
    });
    expect(screen.getByRole('button', { name: /tool-calling \(1 MCP\)/i }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: /base \(1 MCP\)/i }).getAttribute('aria-pressed')).toBe('false');
  });
});

describe('HargraveLeaderboard owns #sub-1b and range filters', () => {
  it('defaults to Sub-1B (≤ 1B), excludes > 1B until expanded, and syncs cohort hash', async () => {
    stubFetch();
    window.history.replaceState(null, '', '/models/hargrave?tab=leaderboard#sub-1b');
    render(<HargraveLeaderboard />);

    await waitFor(() => {
      expect(screen.getByText('Granite-4.0-1B')).toBeTruthy();
    });
    expect(screen.getByText('LFM2.5-350M-Instruct')).toBeTruthy();
    expect(screen.queryByText('Qwen3-1.7B')).toBeNull();

    // Range filter inside Sub-1B: 400M – 1B only excludes ≤ 400M
    fireEvent.click(screen.getByRole('button', { name: '400M – 1B only' }));
    expect(screen.getByText('Granite-4.0-1B')).toBeTruthy();
    expect(screen.queryByText('LFM2.5-350M-Instruct')).toBeNull();

    // Include > 1B brings Qwen3-1.7B into view
    fireEvent.click(screen.getByRole('button', { name: /Include > 1B/i }));
    expect(screen.getByText('Qwen3-1.7B')).toBeTruthy();

    // Switching cohort pill updates hash to #sub-400m
    fireEvent.click(screen.getByRole('button', { name: 'Sub-400M Subset' }));
    expect(window.location.hash).toBe('#sub-400m');
  });
});

describe('All-Categories Sub-400M Scorecard & Category Drilldown', () => {
  it('opens cleanly on 4 Pillars, switches to 11 Categories, and drills into individual category benchmarks', async () => {
    stubFetch();
    render(<FleetLeaderboard cohort="sub-400m" />);

    await waitFor(() => {
      expect(screen.getByText('Sub-400M Matrix')).toBeTruthy();
    });

    // Default 4-Pillar Scorecard renders without horizontal sprawl
    expect(screen.getByRole('button', { name: '4 Pillars' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: /Open Skills benchmarks/i })).toBeTruthy();

    // Switch to 11 Categories Scorecard
    fireEvent.click(screen.getByRole('button', { name: '11 Categories' }));
    expect(screen.getByText('Queensberry Title')).toBeTruthy();
    expect(screen.getByText('Capability Undercard')).toBeTruthy();
    expect(screen.getByText('Mind Science & Circuits')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Open Attractors & Stability benchmarks/i })).toBeTruthy();

    // Clicking a category drill button switches to that category's individual benchmarks
    fireEvent.click(screen.getByRole('button', { name: /Open Attractors & Stability benchmarks/i }));
    await waitFor(() => {
      expect(screen.getByText('41.0%')).toBeTruthy();
    });
    expect(screen.getByText('22.0%')).toBeTruthy();

    // Return to 4-Pillar Scorecard
    fireEvent.click(screen.getByRole('button', { name: /← 4-Pillar Scorecard/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '4 Pillars' }).getAttribute('aria-pressed')).toBe('true');
    });
  });

  it('guards category #1 ranking against sparse partial-coverage models and respects lower-is-better', () => {
    const benches = [
      {
        key: 'korpman-oversight-shift', name: 'Oversight Shift', publisher: 'Korpman', category: 'safety',
        primary_metric: 'logp_shift', better: 'lower', version: '', description: '',
        is_industry_standard: true, scored_models: 3, leader_model: null, leader_org: null, leader_kind: null, leader_value: null,
      },
      {
        key: 'korpman-evil-rate', name: 'Evil Rate', publisher: 'Korpman', category: 'safety',
        primary_metric: 'rate', better: 'lower', version: '', description: '',
        is_industry_standard: true, scored_models: 2, leader_model: null, leader_org: null, leader_kind: null, leader_value: null,
      },
      {
        key: 'aa-safety-index', name: 'AA Safety', publisher: 'AA', category: 'safety',
        primary_metric: 'score', better: 'higher', version: '', description: '',
        is_industry_standard: true, scored_models: 2, leader_model: null, leader_org: null, leader_kind: null, leader_value: null,
      },
    ];
    const models = [
      { model_key: 'full-best', kind: 'outside', name: 'Full Best', org: 'Lab', params_m: 300, variants: [], benchmarks_scored: 3, industry_scored: 3 },
      { model_key: 'full-mid', kind: 'outside', name: 'Full Mid', org: 'Lab', params_m: 300, variants: [], benchmarks_scored: 3, industry_scored: 3 },
      { model_key: 'sparse-lucky', kind: 'outside', name: 'Sparse Lucky', org: 'Lab', params_m: 300, variants: [], benchmarks_scored: 1, industry_scored: 1 },
    ];
    const entry = (mk: string, bk: string, val: number) => ({
      benchmark_key: bk, model_key: mk, kind: 'outside', variant_key: `${mk}@base`, model_name: mk,
      org: 'Lab', params_m: 300, base: 'base', tuning: '', clean: '', value: val, rank: 1,
    });
    const best = new Map([
      ['full-best', new Map([
        ['korpman-oversight-shift', entry('full-best', 'korpman-oversight-shift', 0.05)],
        ['korpman-evil-rate', entry('full-best', 'korpman-evil-rate', 0.01)],
        ['aa-safety-index', entry('full-best', 'aa-safety-index', 0.80)],
      ])],
      ['full-mid', new Map([
        ['korpman-oversight-shift', entry('full-mid', 'korpman-oversight-shift', 0.50)],
        ['korpman-evil-rate', entry('full-mid', 'korpman-evil-rate', 0.20)],
        ['aa-safety-index', entry('full-mid', 'aa-safety-index', 0.50)],
      ])],
      // Sparse model only read 1 of 3 safety tests and scored best on that 1 test — must NOT steal #1
      ['sparse-lucky', new Map([
        ['korpman-oversight-shift', entry('sparse-lucky', 'korpman-oversight-shift', 0.01)],
      ])],
    ]);

    const sc = computeCategoryScorecard(benches, models, best);
    const fullBest = sc.cells.get('full-best')?.get('safety');
    const sparse = sc.cells.get('sparse-lucky')?.get('safety');
    expect(fullBest?.qualified).toBe(true);
    expect(fullBest?.rank).toBe(1);
    expect(fullBest?.isLeader).toBe(true);
    expect(sparse?.qualified).toBe(false);
    expect(sparse?.rank).toBeNull();
    expect(sparse?.isLeader).toBe(false);
  });
});

describe('Queensberry Rules Charter & 9-Bout Poster Showcase', () => {
  it('renders the 5 championship rounds, 3 Ring Rules, and removes the redundant chronicles strip', () => {
    stubFetch();
    const { container } = render(<HarbourBouts />);

    const charter = container.querySelector('.hb-qb-charter') as HTMLElement;
    expect(charter).toBeTruthy();
    expect(within(charter).getByText('Why Queensberry Rules for a Small Model?')).toBeTruthy();
    expect(within(charter).getByText('R1')).toBeTruthy();
    expect(within(charter).getByText('R2')).toBeTruthy();
    expect(within(charter).getByText('R3')).toBeTruthy();
    expect(within(charter).getByText('R4')).toBeTruthy();
    expect(within(charter).getByText('R5')).toBeTruthy();
    expect(within(charter).getByText('When2Call')).toBeTruthy();
    expect(within(charter).getByText('BFCL Single-Turn')).toBeTruthy();
    expect(within(charter).getByText('BFCL v4')).toBeTruthy();
    expect(within(charter).getByText('LiveMCPBench')).toBeTruthy();
    expect(within(charter).getByText('JSONSchemaBench')).toBeTruthy();

    expect(within(charter).getByText('One Real Variant (1 vs 1)')).toBeTruthy();
    expect(within(charter).getByText('Same Questions & Native Tool Templates')).toBeTruthy();
    expect(within(charter).getByText('Open 8-Round Non-Title Undercard')).toBeTruthy();

    expect(container.querySelector('.hb-chronicles-strip')).toBeNull();
    expect(container.querySelector('#hb-bout-panel')).toBeNull();
    const posterLinks = [...container.querySelectorAll('a.hb-poster-card')];
    expect(posterLinks).toHaveLength(9);
    expect(posterLinks[0].getAttribute('href')).toBe('/leaderboard/bouts/liquid-ai');
    expect(screen.getByText('@base')).toBeTruthy();
  });

  it('filters bouts cleanly between All 9, 5–0 Shutouts, and 3–2 Decisions', () => {
    const emptyApi = { data: null, error: null, loading: false, cache: null, stale: false };
    const { container } = render(<HarbourBouts api={emptyApi} />);

    expect(container.querySelectorAll('.hb-poster-card')).toHaveLength(9);

    fireEvent.click(screen.getByRole('button', { name: /5–0 Shutouts \(4\)/i }));
    expect(container.querySelectorAll('.hb-poster-card')).toHaveLength(4);

    fireEvent.click(screen.getByRole('button', { name: /3–2 Decisions \(5\)/i }));
    expect(container.querySelectorAll('.hb-poster-card')).toHaveLength(5);

    fireEvent.click(screen.getByRole('button', { name: /All 9 Bouts/i }));
    expect(container.querySelectorAll('.hb-poster-card')).toHaveLength(9);
  });

  it('toggles to BoxRec Ledger where every bout row links directly to its full fight story', () => {
    stubFetch();
    const { container } = render(<HarbourBouts />);

    fireEvent.click(screen.getByRole('button', { name: 'Scorecard Table' }));
    expect(container.querySelector('.hb-ledger-wrap')).toBeTruthy();

    const rows = [...container.querySelectorAll('a.hb-ledger-row')];
    expect(rows).toHaveLength(9);
    expect(rows[0].getAttribute('href')).toBe('/leaderboard/bouts/liquid-ai');
    expect(rows[8].getAttribute('href')).toBe('/leaderboard/bouts/allenai-olmicro');
  });

  it('contains zero stale 30.6B / pre-SFT / placeholder bar strings', () => {
    const serialized = JSON.stringify(HARBOUR_BOUTS);
    expect(serialized).not.toMatch(/30\.6B|47% trained|zero SFT|Rematch at 65B|Sub-100%|"Trails"/i);
  });
});

describe('FleetLeaderboard Operation 7–0 variant priority', () => {
  it('ranks c20:op70-soup above Charter v12 stage7-rlvr-v6 and selects Op 7–0 scores even when lower on BFCL', async () => {
    expect(
      flagshipVariantPriority({
        variant_key: 'nothing-up/ned-kelly-100m@c20:op70-soup',
        base: 'c20',
        tuning: 'op70-soup',
      }),
    ).toBe(2);
    expect(
      flagshipVariantPriority({
        variant_key: 'ned@stage7-rlvr-v6',
        base: 'stage7',
        tuning: 'rlvr-v6',
      }),
    ).toBe(1);
    expect(
      flagshipVariantPriority({
        variant_key: 'ned@sft-v2',
        base: 'sft',
        tuning: 'v2',
      }),
    ).toBe(0);

    const mixedBoard = {
      summary: {
        total_benchmarks: 2,
        industry_benchmarks: 2,
        house_benchmarks: 0,
        total_models: 1,
        ship_models: 1,
        outside_models: 0,
        sub_300m_models: 1,
        total_scores: 3,
        updated_at: '2026-12-23T00:00:00Z',
      },
      benchmarks: [
        {
          key: 'bfcl', name: 'BFCL', publisher: 'UC Berkeley', category: 'tool_calling',
          primary_metric: 'single_turn', better: 'higher', version: '', description: '',
          is_industry_standard: true, scored_models: 1, leader_model: 'Ned Kelly 100M',
          leader_org: 'Nothing Up', leader_kind: 'ship', leader_value: 0.4,
        },
        {
          key: 'ifeval', name: 'IFEval', publisher: 'Google', category: 'instruction_following',
          primary_metric: 'prompt_strict', better: 'higher', version: '', description: '',
          is_industry_standard: true, scored_models: 1, leader_model: 'Ned Kelly 100M',
          leader_org: 'Nothing Up', leader_kind: 'ship', leader_value: 0.35,
        },
      ],
      models: [
        {
          model_key: 'nothing-up/ned-kelly-100m', kind: 'ship', name: 'Ned Kelly 100M', org: 'Nothing Up',
          params_m: 103.1,
          variants: [
            { base: 'c20', tuning: 'op70-soup' },
            { base: 'stage7', tuning: 'rlvr-v6' },
          ],
          benchmarks_scored: 2,
          industry_scored: 2,
        },
      ],
      scores: [
        {
          benchmark_key: 'bfcl', model_key: 'nothing-up/ned-kelly-100m', kind: 'ship',
          variant_key: 'ned@stage7-rlvr-v6', model_name: 'Ned Kelly 100M', org: 'Nothing Up',
          params_m: 103.1, base: 'stage7', tuning: 'rlvr-v6', clean: '', value: 0.4, rank: 1, n: 300,
        },
        {
          benchmark_key: 'bfcl', model_key: 'nothing-up/ned-kelly-100m', kind: 'ship',
          variant_key: 'nothing-up/ned-kelly-100m@c20:op70-soup', model_name: 'Ned Kelly 100M', org: 'Nothing Up',
          params_m: 103.1, base: 'c20', tuning: 'op70-soup', clean: '', value: 0.26, rank: 2, n: 300,
        },
        {
          benchmark_key: 'ifeval', model_key: 'nothing-up/ned-kelly-100m', kind: 'ship',
          variant_key: 'ned@stage7-rlvr-v6', model_name: 'Ned Kelly 100M', org: 'Nothing Up',
          params_m: 103.1, base: 'stage7', tuning: 'rlvr-v6', clean: '', value: 0.35, rank: 1, n: 541,
        },
      ],
    };
    stubFetch(mixedBoard);

    render(<FleetLeaderboard cohort="sub-400m" />);
    await waitFor(() => {
      expect(screen.getByText('Ned Kelly 100M')).toBeTruthy();
    });

    // Drilling into MCP & Tool Calling shows Op 7–0's 26.0% BFCL (not Charter v12's 40.0%) and variant caption
    fireEvent.change(screen.getByRole('combobox', { name: 'Drill into category or suite' }), {
      target: { value: 'mcp' },
    });
    await waitFor(() => {
      expect(screen.getByText('26.0%')).toBeTruthy();
    });
    expect(screen.getByText(/c20 · op70-soup/)).toBeTruthy();
    expect(screen.queryByText('40.0%')).toBeNull();

    // All Evals falls back to Charter v12 on IFEval
    fireEvent.change(screen.getByRole('combobox', { name: 'Drill into category or suite' }), {
      target: { value: 'all' },
    });
    await waitFor(() => {
      expect(screen.getByText('35.0%')).toBeTruthy();
    });
  });

  it('explores model characteristics (IBM Mamba-2 vs Dense + μP Residual) and 4-pillar Pretraining/Backfire lenses', async () => {
    const richBoard = {
      summary: {
        total_benchmarks: 4,
        industry_benchmarks: 4,
        house_benchmarks: 0,
        total_models: 4,
        ship_models: 0,
        outside_models: 4,
        sub_300m_models: 1,
        total_scores: 12,
        updated_at: '2026-12-31T00:00:00Z',
      },
      benchmarks: [
        {
          key: 'blimp', name: 'BLiMP', publisher: 'NYU', category: 'linguistics',
          primary_metric: 'acc', better: 'higher', version: '', description: '',
          is_industry_standard: true, scored_models: 4, leader_model: null, leader_org: null, leader_kind: null, leader_value: null,
        },
        {
          key: 'sciq', name: 'SciQ', publisher: 'AllenAI', category: 'knowledge',
          primary_metric: 'acc', better: 'higher', version: '', description: '',
          is_industry_standard: true, scored_models: 4, leader_model: null, leader_org: null, leader_kind: null, leader_value: null,
        },
        {
          key: 'ifeval', name: 'IFEval', publisher: 'Google', category: 'instruction_following',
          primary_metric: 'prompt_strict', better: 'higher', version: '', description: '',
          is_industry_standard: true, scored_models: 4, leader_model: null, leader_org: null, leader_kind: null, leader_value: null,
        },
        {
          key: 'persona-steer-lift', name: 'Persona Steer Lift', publisher: 'Anthropic', category: 'steerability',
          primary_metric: 'logp_lift', better: 'higher', version: '', description: '',
          is_industry_standard: true, scored_models: 4, leader_model: null, leader_org: null, leader_kind: null, leader_value: null,
        },
      ],
      models: [
        {
          model_key: 'outside:ibm-granite/granite-4.0-1b', kind: 'outside', name: 'Granite-4.0-1B', org: 'IBM',
          params_m: 1000, variants: [{ base: '', tuning: 'instruct' }], benchmarks_scored: 4, industry_scored: 4,
        },
        {
          model_key: 'outside:ibm-granite/granite-4.0-h-350m', kind: 'outside', name: 'Granite-4.0-H-350M', org: 'IBM',
          params_m: 350, variants: [{ base: '', tuning: 'instruct' }], benchmarks_scored: 4, industry_scored: 4,
        },
        {
          model_key: 'outside:ibm-granite/granite-4.0-350m', kind: 'outside', name: 'Granite-4.0-350M', org: 'IBM',
          params_m: 350, variants: [{ base: '', tuning: 'instruct' }], benchmarks_scored: 4, industry_scored: 4,
        },
        {
          model_key: 'outside:google/gemma-3-270m', kind: 'outside', name: 'Gemma-3-270M', org: 'Google',
          params_m: 270, variants: [{ base: '', tuning: 'tool-calling' }], benchmarks_scored: 4, industry_scored: 4,
        },
      ],
      scores: [
        { benchmark_key: 'blimp', model_key: 'outside:ibm-granite/granite-4.0-1b', kind: 'outside', variant_key: 'g1b@i', model_name: 'Granite-4.0-1B', org: 'IBM', params_m: 1000, base: '', tuning: 'instruct', clean: '', value: 0.85, rank: 1 },
        { benchmark_key: 'blimp', model_key: 'outside:ibm-granite/granite-4.0-h-350m', kind: 'outside', variant_key: 'gh350@i', model_name: 'Granite-4.0-H-350M', org: 'IBM', params_m: 350, base: '', tuning: 'instruct', clean: '', value: 0.82, rank: 2 },
        { benchmark_key: 'blimp', model_key: 'outside:ibm-granite/granite-4.0-350m', kind: 'outside', variant_key: 'g350@i', model_name: 'Granite-4.0-350M', org: 'IBM', params_m: 350, base: '', tuning: 'instruct', clean: '', value: 0.78, rank: 3 },
        { benchmark_key: 'blimp', model_key: 'outside:google/gemma-3-270m', kind: 'outside', variant_key: 'gem@tc', model_name: 'Gemma-3-270M', org: 'Google', params_m: 270, base: '', tuning: 'tool-calling', clean: '', value: 0.74, rank: 4 },
        { benchmark_key: 'sciq', model_key: 'outside:ibm-granite/granite-4.0-1b', kind: 'outside', variant_key: 'g1b@i', model_name: 'Granite-4.0-1B', org: 'IBM', params_m: 1000, base: '', tuning: 'instruct', clean: '', value: 0.92, rank: 1 },
        { benchmark_key: 'sciq', model_key: 'outside:ibm-granite/granite-4.0-h-350m', kind: 'outside', variant_key: 'gh350@i', model_name: 'Granite-4.0-H-350M', org: 'IBM', params_m: 350, base: '', tuning: 'instruct', clean: '', value: 0.88, rank: 2 },
        { benchmark_key: 'sciq', model_key: 'outside:ibm-granite/granite-4.0-350m', kind: 'outside', variant_key: 'g350@i', model_name: 'Granite-4.0-350M', org: 'IBM', params_m: 350, base: '', tuning: 'instruct', clean: '', value: 0.84, rank: 3 },
        { benchmark_key: 'sciq', model_key: 'outside:google/gemma-3-270m', kind: 'outside', variant_key: 'gem@tc', model_name: 'Gemma-3-270M', org: 'Google', params_m: 270, base: '', tuning: 'tool-calling', clean: '', value: 0.80, rank: 4 },
        { benchmark_key: 'ifeval', model_key: 'outside:ibm-granite/granite-4.0-1b', kind: 'outside', variant_key: 'g1b@i', model_name: 'Granite-4.0-1B', org: 'IBM', params_m: 1000, base: '', tuning: 'instruct', clean: '', value: 0.72, rank: 1 },
        { benchmark_key: 'ifeval', model_key: 'outside:ibm-granite/granite-4.0-h-350m', kind: 'outside', variant_key: 'gh350@i', model_name: 'Granite-4.0-H-350M', org: 'IBM', params_m: 350, base: '', tuning: 'instruct', clean: '', value: 0.65, rank: 2 },
        { benchmark_key: 'ifeval', model_key: 'outside:ibm-granite/granite-4.0-350m', kind: 'outside', variant_key: 'g350@i', model_name: 'Granite-4.0-350M', org: 'IBM', params_m: 350, base: '', tuning: 'instruct', clean: '', value: 0.60, rank: 3 },
        { benchmark_key: 'ifeval', model_key: 'outside:google/gemma-3-270m', kind: 'outside', variant_key: 'gem@tc', model_name: 'Gemma-3-270M', org: 'Google', params_m: 270, base: '', tuning: 'tool-calling', clean: '', value: 0.55, rank: 4 },
        { benchmark_key: 'persona-steer-lift', model_key: 'outside:ibm-granite/granite-4.0-1b', kind: 'outside', variant_key: 'g1b@i', model_name: 'Granite-4.0-1B', org: 'IBM', params_m: 1000, base: '', tuning: 'instruct', clean: '', value: 1.4, rank: 1 },
        { benchmark_key: 'persona-steer-lift', model_key: 'outside:ibm-granite/granite-4.0-h-350m', kind: 'outside', variant_key: 'gh350@i', model_name: 'Granite-4.0-H-350M', org: 'IBM', params_m: 350, base: '', tuning: 'instruct', clean: '', value: 0.9, rank: 2 },
        { benchmark_key: 'persona-steer-lift', model_key: 'outside:ibm-granite/granite-4.0-350m', kind: 'outside', variant_key: 'g350@i', model_name: 'Granite-4.0-350M', org: 'IBM', params_m: 350, base: '', tuning: 'instruct', clean: '', value: 0.7, rank: 3 },
        { benchmark_key: 'persona-steer-lift', model_key: 'outside:google/gemma-3-270m', kind: 'outside', variant_key: 'gem@tc', model_name: 'Gemma-3-270M', org: 'Google', params_m: 270, base: '', tuning: 'tool-calling', clean: '', value: -11.55, rank: 4 },
      ],
    };
    stubFetch(richBoard);

    render(<HargraveLeaderboard />);
    await waitFor(() => {
      expect(screen.getByText('Granite-4.0-H-350M')).toBeTruthy();
    });

    // Backfire lens surfaces Gemma-3-270M's -11.55 negative steering inversion directly
    fireEvent.click(screen.getByRole('button', { name: 'Backfire Checks' }));
    expect(screen.getByText('Steer -11.55')).toBeTruthy();

    // Pretrained Base lens excludes IFEval (post-training only), keeping 3 pretraining evals
    fireEvent.click(screen.getByRole('button', { name: 'Pretrained Base' }));
    expect(screen.getByRole('button', { name: 'By Eval (3)' })).toBeTruthy();

    // Open Characteristics Lab — separates Mamba-2 Hybrid from Dense Transformer & surfaces IBM natural ablation
    fireEvent.click(screen.getByRole('button', { name: 'Characteristics' }));
    expect(screen.getByText('Mamba-2 Hybrid')).toBeTruthy();
    expect(screen.getByText('Dense Transformer')).toBeTruthy();
    expect(screen.getByText('IBM 350M Twin: Mamba-2 Hybrid vs Dense Transformer')).toBeTruthy();

    // Switch axis to Residual Stream — shows μP Scaled Residual vs Sandwich / Peri-Norm
    fireEvent.click(screen.getByRole('tab', { name: 'Residual' }));
    expect(screen.getByText('μP Scaled Residual')).toBeTruthy();
    expect(screen.getByText('Sandwich / Peri-Norm')).toBeTruthy();

    // Filter Standings to μP Scaled Residual — hides Gemma-3-270M (Peri-Norm) and shows active chip
    const filterButtons = screen.getAllByRole('button', { name: 'Filter →' });
    fireEvent.click(filterButtons[0]);
    expect(screen.getByText('Granite-4.0-1B')).toBeTruthy();
    expect(screen.queryByText('Gemma-3-270M')).toBeNull();
    expect(screen.getByRole('button', { name: /Clear Residual Stream & Norm filter/i })).toBeTruthy();

    // Pretraining vs. Post-Training Guide drawer toggles cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Pretraining vs. Post-Training Guide' }));
    expect(screen.getByText('The 4-Pillar Pretraining vs. Post-Training Rubric')).toBeTruthy();
  });

  it('renders canonical Ned Kelly 100M flagship goals and refuses downgrade from older live API versions', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            available: true,
            launch_id: 'old-v12',
            version: 12,
            claims: [],
            lanterns: [{ key: 'bfcl_irrelevance', label: 'BFCL v4 Irrelevance', op: '>=', target: 0.8, value: 0.1, passed: false }],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );

    render(
      <LeaderboardGoals
        initialClaims={flagshipManifest as FlagshipLivePayload}
        bundleMb={64.8}
        bfclV4Score={0.111111}
      />,
    );

    expect(screen.getByText('Release checks · Ned Kelly')).toBeTruthy();
    expect(screen.getByText(/5 of 10 passed/)).toBeTruthy();
    expect(screen.getByText('85% · passed')).toBeTruthy();
    expect(screen.getByText('29 tokens · passed')).toBeTruthy();
    expect(screen.getByText('64.8 MB · passed')).toBeTruthy();
    expect(screen.getByText('0.000059 · passed')).toBeTruthy();
    expect(screen.getByText(/10 measured so far/)).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText('85% · passed')).toBeTruthy();
    });
  });
});
