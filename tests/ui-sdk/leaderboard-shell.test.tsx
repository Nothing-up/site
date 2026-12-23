import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LeaderboardShell, { LEADERBOARD_ALIASES, LEADERBOARD_TABS } from '@/components/islands/LeaderboardShell';
import HarbourBouts from '@/components/islands/HarbourBouts';
import { HARBOUR_BOUTS } from '@/data/harbourBouts';
import { tabFromHash } from '@/lib/tabs';
import type { FlagshipLivePayload } from '@/components/flagship/NedKellyLiveStatus';

const CLAIMS: FlagshipLivePayload = {
  launch_id: 'c300aab13840',
  version: 12,
  claims: [],
};

const MOCK_BOARD = {
  summary: {
    total_benchmarks: 3,
    industry_benchmarks: 3,
    house_benchmarks: 0,
    total_models: 4,
    ship_models: 1,
    outside_models: 3,
    sub_300m_models: 2,
    total_scores: 4,
    updated_at: '2026-12-23T00:00:00Z',
  },
  benchmarks: [
    {
      key: 'when2call', name: 'When2Call', publisher: 'NVIDIA', category: 'restraint',
      primary_metric: 'acc', better: 'higher', version: '', description: '',
      is_industry_standard: true, scored_models: 2, leader_model: 'Ned Kelly 100M',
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
      is_industry_standard: true, scored_models: 1, leader_model: 'LFM2.5-350M-Instruct',
      leader_org: 'Liquid AI', leader_kind: 'outside', leader_value: 0.6821,
    },
  ],
  models: [
    {
      model_key: 'nothing-up/ned-kelly-100m', kind: 'ship', name: 'Ned Kelly 100M', org: 'Nothing Up',
      params_m: 103.1, variants: [{ base: 'stage7', tuning: 'rlvr-v6' }], benchmarks_scored: 2, industry_scored: 2,
    },
    {
      model_key: 'outside/lfm2.5-350m-instruct', kind: 'outside', name: 'LFM2.5-350M-Instruct', org: 'Liquid AI',
      params_m: 354, variants: [{ base: 'instruct', tuning: 'base' }], benchmarks_scored: 3, industry_scored: 3,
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

function stubFetch() {
  const fn = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/api/fleet/leaderboard')) {
      return new Response(JSON.stringify(MOCK_BOARD), { status: 200, headers: { 'content-type': 'application/json' } });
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
  window.history.replaceState(null, '', '/leaderboard');
});

describe('LeaderboardShell 4-tab routing (Sub-400M, Sub-1B, Fight Card, Ten Goals) and data sharing', () => {
  it('resolves legacy hash aliases cleanly', () => {
    expect(tabFromHash('#leaderboard', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('sub-400m');
    expect(tabFromHash('#benchmarks', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('sub-400m');
    expect(tabFromHash('#sub-1b', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('sub-1b');
    expect(tabFromHash('#harbour-bouts', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('fight-card');
    expect(tabFromHash('#bouts', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('fight-card');
    expect(tabFromHash('#record', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('goals');
    expect(tabFromHash('#checks', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('goals');
    expect(tabFromHash('#ten-goals', LEADERBOARD_TABS, { aliases: LEADERBOARD_ALIASES })).toBe('goals');
  });

  it('splits Sub-400M and Sub-1B cohorts, switches across all 4 tabs, and fetches leaderboard only once', async () => {
    const fetchMock = stubFetch();
    render(<LeaderboardShell initialClaims={CLAIMS} bundleMb={96.8} bfclV4Score={0.0722} />);

    // Default tab: Sub-400M — shows ≤ 400M scored models, excludes 1B & 1.7B, hides unscored-in-tools by default
    await waitFor(() => {
      expect(screen.getByText('LFM2.5-350M-Instruct')).toBeTruthy();
    });
    expect(screen.queryByText('Granite-4.0-1B')).toBeNull();
    expect(screen.queryByText('Qwen3-1.7B')).toBeNull();
    expect(screen.queryByText('Unscored Tool Model')).toBeNull();
    expect(screen.getByText(/Hide unscored in suite \(1\)/)).toBeTruthy();

    // Unchecking reveals unscored-in-suite Sub-400M model
    fireEvent.click(screen.getByRole('checkbox', { name: /Hide unscored in suite/i }));
    expect(screen.getByText('Unscored Tool Model')).toBeTruthy();

    // Switch to Sub-1B — shows ≤ 1B models (Ned, LFM2.5, Granite-4.0-1B) and excludes 1.7B by default
    fireEvent.click(screen.getByRole('tab', { name: 'Sub-1B' }));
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

    // Switch to Fight Card
    fireEvent.click(screen.getByRole('tab', { name: 'Fight Card' }));
    await waitFor(() => {
      expect(screen.getByText(/Queensberry MCP Record/i)).toBeTruthy();
    });
    expect(screen.getByText(/stage7-rlvr-v6 · step 1,625/i)).toBeTruthy();
    // Official Queensberry MCP scorecard computed for LFM2.5-350M (Ned wins When2Call + BFCL = 2W-0T-0L)
    expect(screen.getAllByText(/2W – 0T – 0L/).length).toBeGreaterThan(0);

    // Switch to Ten Goals
    fireEvent.click(screen.getByRole('tab', { name: 'Ten Goals' }));
    await waitFor(() => {
      expect(screen.getByText('Ten checks we set ourselves')).toBeTruthy();
    });
    expect(screen.getByText('96.8 MB · missed')).toBeTruthy();
    expect(screen.getByText(/FP16 instead of 4-bit/i)).toBeTruthy();
    expect(screen.getAllByText('MCP Record')).toHaveLength(4);
    expect(screen.getByText('The MCP Tool-Calling Record')).toBeTruthy();
    expect(screen.getByText('When the record counts, and who it is open to')).toBeTruthy();

    // Exactly one /api/fleet/leaderboard request across all four tabs
    const boardCalls = fetchMock.mock.calls.filter(([u]) => String(u).includes('/api/fleet/leaderboard'));
    expect(boardCalls).toHaveLength(1);
  });

  it('enforces Queensberry Rules (MCP only) by default on Sub-400M and allows toggling Open Card', async () => {
    stubFetch();
    render(<LeaderboardShell initialClaims={CLAIMS} bundleMb={96.8} bfclV4Score={0.0722} />);

    await waitFor(() => {
      expect(screen.getByText(/Queensberry Rules \(Sub-400M Division\)/i)).toBeTruthy();
    });
    expect(screen.getByRole('button', { name: /Queensberry · MCP Only/i }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByRole('button', { name: /Instruction Following/i })).toBeNull();

    // Opening the full card reveals all suite pills
    fireEvent.click(screen.getByRole('button', { name: /Open Card · All Suites/i }));
    expect(screen.getByRole('button', { name: /Instruction Following/i })).toBeTruthy();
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
        // Liquid wins IFEval (non-MCP undercard), yet official Queensberry verdict stays WIN for Ned
        {
          benchmark_key: 'ifeval', model_key: 'outside/lfm2.5-350m-instruct', kind: 'outside',
          variant_key: 'lfm@inst', model_name: 'LFM2.5-350M-Instruct', org: 'Liquid AI',
          params_m: 354, base: 'instruct', tuning: '', clean: '', value: 0.6821, rank: 1, n: 541,
        },
        // Falcon tool-calling variant vs base variant kept separate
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
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).includes('/api/fleet/leaderboard')) {
          return new Response(JSON.stringify(multiVariantBoard), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        return new Response(JSON.stringify({}), { status: 200, headers: { 'content-type': 'application/json' } });
      }),
    );

    render(<HarbourBouts />);
    await waitFor(() => {
      expect(screen.getByText(/Non-Title Undercard · Outside Queensberry Rules/i)).toBeTruthy();
    });
    // Bout 1 (Liquid AI): official Queensberry verdict is WIN (2W-0T-0L) despite IFEval undercard loss
    expect(screen.getAllByText(/2W – 0T – 0L/).length).toBeGreaterThan(0);

    // Click Bout 5 (TII Falcon): single-variant switcher renders both real variants without merging
    fireEvent.click(screen.getByRole('tab', { name: /TII Falcon-H1-Tiny-90M/i }));
    expect(screen.getByText(/Single Variant \(1 vs 1\)/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /tool-calling \(1 MCP\)/i }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: /base \(1 MCP\)/i }).getAttribute('aria-pressed')).toBe('false');
  });

  it('opens on Sub-1B when URL has ?compare=... even if hash is #goals', async () => {
    stubFetch();
    window.history.replaceState(null, '', '/leaderboard?compare=a,b#goals');
    render(<LeaderboardShell initialClaims={CLAIMS} bundleMb={96.8} bfclV4Score={0.0722} />);
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Sub-1B' }).getAttribute('aria-selected')).toBe('true');
    });
  });
});

describe('HarbourBouts finished Charter v12 content', () => {
  it('contains zero stale 30.6B / pre-SFT / placeholder bar strings', () => {
    const serialized = JSON.stringify(HARBOUR_BOUTS);
    expect(serialized).not.toMatch(/30\.6B|47% trained|zero SFT|Rematch at 65B|Sub-100%|"Trails"/i);
  });

  it('supports ArrowDown and ArrowUp keyboard navigation on the fight ledger', () => {
    stubFetch();
    render(<HarbourBouts />);
    const tabs = screen.getAllByRole('tab');
    fireEvent.keyDown(tabs[0], { key: 'ArrowDown' });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(tabs[1], { key: 'ArrowUp' });
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
  });
});
