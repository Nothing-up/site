import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BenchmarkStandingsTable from '@/components/leaderboard/BenchmarkStandingsTable';
import EvalSuitePage from '@/components/islands/EvalSuitePage';
import EvalDirectory from '@/components/islands/EvalDirectory';
import type { FleetBenchmark, FleetLeaderboardEntry, FleetLeaderboardResponse } from '@/lib/fleetBoard';

const WHEN2CALL_BENCH: FleetBenchmark = {
  key: 'when2call',
  name: 'When2Call',
  publisher: 'NVIDIA',
  category: 'restraint',
  primary_metric: 'acc',
  better: 'higher',
  version: '',
  description: '',
  is_industry_standard: true,
  scored_models: 5,
  leader_model: 'Ned Kelly 100M',
  leader_org: 'Nothing Up',
  leader_kind: 'ship',
  leader_value: 0.52,
};

const BPB_BENCH: FleetBenchmark = {
  key: 'hole-cards-unseen',
  name: 'Unseen Books BPB',
  publisher: 'Nothing Up',
  category: 'language_modeling',
  primary_metric: 'bpb',
  better: 'lower',
  version: '',
  description: '',
  is_industry_standard: false,
  scored_models: 2,
  leader_model: 'Small Clean',
  leader_org: 'Lab A',
  leader_kind: 'outside',
  leader_value: 0.81,
};

const MMLU_BENCH: FleetBenchmark = {
  key: 'lm-eval-mmlu',
  name: 'MMLU',
  publisher: 'UC Berkeley',
  category: 'knowledge',
  primary_metric: 'acc_norm',
  better: 'higher',
  version: '',
  description: '',
  is_industry_standard: true,
  scored_models: 2,
  leader_model: 'Qwen3-0.6B',
  leader_org: 'Qwen',
  leader_kind: 'outside',
  leader_value: 0.44,
};

const MMLU_PRO_BENCH: FleetBenchmark = {
  key: 'mmlu-pro',
  name: 'MMLU-Pro',
  publisher: 'TIGER-Lab',
  category: 'knowledge',
  primary_metric: 'acc_norm',
  better: 'higher',
  version: '',
  description: '',
  is_industry_standard: true,
  scored_models: 2,
  leader_model: 'Qwen3-0.6B',
  leader_org: 'Qwen',
  leader_kind: 'outside',
  leader_value: 0.24,
};

const ENTRIES: FleetLeaderboardEntry[] = [
  {
    benchmark_key: 'when2call',
    rank: 1,
    model_key: 'nothing-up/ned-kelly-100m',
    variant_key: 'ned@c12:base',
    kind: 'ship',
    model_name: 'Ned Kelly 100M',
    org: 'Nothing Up',
    params_m: 103.1,
    base: 'c12',
    tuning: 'base',
    clean: '',
    value: 0.52,
    se: 0.05,
    n: 100,
  },
  {
    benchmark_key: 'when2call',
    rank: 2,
    model_key: 'nothing-up/ned-kelly-100m',
    variant_key: 'nothing-up/ned-kelly-100m@c20:op70-soup',
    kind: 'ship',
    model_name: 'Ned Kelly 100M',
    org: 'Nothing Up',
    params_m: 103.1,
    base: 'c20',
    tuning: 'op70-soup',
    clean: '',
    value: 0.482,
    se: 0.008,
    n: 3652,
  },
  {
    benchmark_key: 'when2call',
    rank: 3,
    model_key: 'outside/littlelamb',
    variant_key: 'littlelamb@instruct',
    kind: 'outside',
    model_name: 'LittleLamb',
    org: 'Multiverse Computing',
    params_m: 300,
    base: '',
    tuning: 'instruct',
    clean: '',
    value: 0.462,
    se: 0.008,
    n: 3652,
  },
  {
    benchmark_key: 'when2call',
    rank: 4,
    model_key: 'outside/falcon-90m',
    variant_key: 'falcon@tool-calling',
    kind: 'outside',
    model_name: 'Falcon-H1-Tiny-90M',
    org: 'TII',
    params_m: 90,
    base: '',
    tuning: 'tool-calling',
    clean: '',
    value: 0.454,
    se: 0.008,
    n: 3652,
  },
  {
    benchmark_key: 'when2call',
    rank: 5,
    model_key: 'outside/falcon-90m',
    variant_key: 'falcon@base',
    kind: 'outside',
    model_name: 'Falcon-H1-Tiny-90M',
    org: 'TII',
    params_m: 90,
    base: '',
    tuning: 'base',
    clean: '',
    value: 0.373,
    se: 0.008,
    n: 3652,
  },
  {
    benchmark_key: 'when2call',
    rank: 6,
    model_key: 'outside/qwen-1.7b',
    variant_key: 'qwen17@instruct',
    kind: 'outside',
    model_name: 'Qwen3-1.7B',
    org: 'Qwen',
    params_m: 1700,
    base: '',
    tuning: 'instruct',
    clean: '',
    value: 0.55,
    se: 0.008,
    n: 3652,
  },
  {
    benchmark_key: 'lm-eval-mmlu',
    rank: 1,
    model_key: 'outside/qwen3-0.6b',
    variant_key: 'qwen06@instruct',
    kind: 'outside',
    model_name: 'Qwen3-0.6B',
    org: 'Qwen',
    params_m: 600,
    base: '',
    tuning: 'instruct',
    clean: '',
    value: 0.44,
    se: 0.012,
    n: 1000,
  },
  {
    benchmark_key: 'lm-eval-mmlu',
    rank: 2,
    model_key: 'nothing-up/ned-kelly-100m',
    variant_key: 'nothing-up/ned-kelly-100m@c20:op70-soup',
    kind: 'ship',
    model_name: 'Ned Kelly 100M',
    org: 'Nothing Up',
    params_m: 103.1,
    base: 'c20',
    tuning: 'op70-soup',
    clean: '',
    value: 0.275,
    se: 0.014,
    n: 1000,
  },
  {
    benchmark_key: 'mmlu-pro',
    rank: 1,
    model_key: 'outside/qwen3-0.6b',
    variant_key: 'qwen06@instruct',
    kind: 'outside',
    model_name: 'Qwen3-0.6B',
    org: 'Qwen',
    params_m: 600,
    base: '',
    tuning: 'instruct',
    clean: '',
    value: 0.24,
    se: 0.01,
    n: 500,
  },
  {
    benchmark_key: 'mmlu-pro',
    rank: 2,
    model_key: 'nothing-up/ned-kelly-100m',
    variant_key: 'nothing-up/ned-kelly-100m@c20:op70-soup',
    kind: 'ship',
    model_name: 'Ned Kelly 100M',
    org: 'Nothing Up',
    params_m: 103.1,
    base: 'c20',
    tuning: 'op70-soup',
    clean: '',
    value: 0.145,
    se: 0.01,
    n: 500,
  },
];

const MOCK_BOARD: FleetLeaderboardResponse = {
  summary: {
    total_benchmarks: 3,
    industry_benchmarks: 3,
    house_benchmarks: 0,
    total_models: 5,
    ship_models: 1,
    outside_models: 4,
    sub_300m_models: 3,
    total_scores: ENTRIES.length,
    updated_at: '2026-12-30T00:00:00Z',
  },
  benchmarks: [WHEN2CALL_BENCH, MMLU_BENCH, MMLU_PRO_BENCH],
  models: [
    { model_key: 'nothing-up/ned-kelly-100m', kind: 'ship', name: 'Ned Kelly 100M', org: 'Nothing Up', params_m: 103.1, variants: [], benchmarks_scored: 3, industry_scored: 3 },
    { model_key: 'outside/littlelamb', kind: 'outside', name: 'LittleLamb', org: 'Multiverse Computing', params_m: 300, variants: [], benchmarks_scored: 1, industry_scored: 1 },
    { model_key: 'outside/falcon-90m', kind: 'outside', name: 'Falcon-H1-Tiny-90M', org: 'TII', params_m: 90, variants: [], benchmarks_scored: 1, industry_scored: 1 },
    { model_key: 'outside/qwen3-0.6b', kind: 'outside', name: 'Qwen3-0.6B', org: 'Qwen', params_m: 600, variants: [], benchmarks_scored: 2, industry_scored: 2 },
    { model_key: 'outside/qwen-1.7b', kind: 'outside', name: 'Qwen3-1.7B', org: 'Qwen', params_m: 1700, variants: [], benchmarks_scored: 1, industry_scored: 1 },
  ],
  scores: ENTRIES,
};

function stubBoardFetch() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      new Response(JSON.stringify(MOCK_BOARD), { status: 200, headers: { 'content-type': 'application/json' } }),
    ),
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('BenchmarkStandingsTable sorting, filtering, grouping & formatting', () => {
  it('defaults to Best per model (respecting flagship priority), sorts by Size & Model, and toggles All versions', () => {
    render(
      <BenchmarkStandingsTable
        benchmark={WHEN2CALL_BENCH}
        entries={ENTRIES}
        sizeFilter="sub-1b"
        baselineHint="Random guessing: 25%"
      />,
    );

    // Best per model in Sub-1B: 3 unique models (Qwen3-1.7B excluded by sub-1b)
    const getBodyModelNames = () =>
      screen
        .getAllByRole('row')
        .slice(1)
        .map((r) => within(r).getAllByRole('cell')[1].textContent || '');

    expect(getBodyModelNames()).toHaveLength(3);
    expect(getBodyModelNames()[0]).toContain('Ned Kelly 100M');
    expect(getBodyModelNames()[1]).toContain('LittleLamb');
    expect(getBodyModelNames()[2]).toContain('Falcon-H1-Tiny-90M');

    // Ned Kelly picks c20:op70-soup (48.2%, ±0.8%) in Best-per-model mode
    const firstRowText = screen.getAllByRole('row')[1].textContent || '';
    expect(firstRowText).toContain('48.2%');
    expect(firstRowText).toContain('±0.8%');
    expect(firstRowText).toContain('Lead');

    // Second row shows gap to #1 (-2.0 pts)
    expect(screen.getAllByRole('row')[2].textContent).toContain('−2.0 pts');

    // Sort by Size (ascending: 90M -> 103M -> 300M)
    fireEvent.click(screen.getByRole('button', { name: /^Size/i }));
    expect(getBodyModelNames()[0]).toContain('Falcon-H1-Tiny-90M');
    expect(getBodyModelNames()[1]).toContain('Ned Kelly 100M');
    expect(getBodyModelNames()[2]).toContain('LittleLamb');

    // Click Size again to reverse (300M -> 103M -> 90M)
    fireEvent.click(screen.getByRole('button', { name: /^Size/i }));
    expect(getBodyModelNames()[0]).toContain('LittleLamb');

    // Switch to All versions -> reveals all 5 Sub-1B rows including pilot n=100 sample
    fireEvent.click(screen.getByRole('button', { name: /All versions \(5\)/i }));
    expect(getBodyModelNames()).toHaveLength(5);

    // Filter out pilot samples using Full test only checkbox
    const fullCheck = screen.getByRole('checkbox', { name: /Full test only/i });
    fireEvent.click(fullCheck);
    expect(getBodyModelNames()).toHaveLength(4);
  });

  it('preserves true cohort rank when searching or filtering by maker, and resets cleanly', () => {
    render(
      <BenchmarkStandingsTable benchmark={WHEN2CALL_BENCH} entries={ENTRIES} sizeFilter="sub-1b" />,
    );

    const search = screen.getByRole('searchbox', { name: /Search When2Call models/i });
    fireEvent.change(search, { target: { value: 'Falcon' } });

    const rows = screen.getAllByRole('row').slice(1);
    expect(rows).toHaveLength(1);
    // Falcon is #3 in Sub-1B — searching must NOT falsely promote it to #1
    expect(within(rows[0]).getAllByRole('cell')[0].textContent).toBe('#3');

    // Clicking Reset clears search and brings back all 3 models
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getAllByRole('row').slice(1)).toHaveLength(3);

    // Maker filter works
    const makerSelect = screen.getByRole('combobox', { name: /Filter When2Call by maker/i });
    fireEvent.change(makerSelect, { target: { value: 'Multiverse Computing' } });
    expect(screen.getAllByRole('row').slice(1)).toHaveLength(1);
    expect(screen.getAllByRole('row')[1].textContent).toContain('LittleLamb');
  });

  it('ranks lower-is-better benchmarks accurately', () => {
    const bpbEntries: FleetLeaderboardEntry[] = [
      {
        benchmark_key: 'hole-cards-unseen',
        rank: 2,
        model_key: 'a',
        variant_key: 'a@base',
        kind: 'outside',
        model_name: 'Model High BPB',
        org: 'Lab',
        params_m: 100,
        base: 'base',
        tuning: '',
        clean: '',
        value: 0.95,
        se: 0.01,
        n: 16,
      },
      {
        benchmark_key: 'hole-cards-unseen',
        rank: 1,
        model_key: 'b',
        variant_key: 'b@base',
        kind: 'outside',
        model_name: 'Model Low BPB',
        org: 'Lab',
        params_m: 100,
        base: 'base',
        tuning: '',
        clean: '',
        value: 0.81,
        se: 0.01,
        n: 16,
      },
    ];
    render(<BenchmarkStandingsTable benchmark={BPB_BENCH} entries={bpbEntries} sizeFilter="all" />);
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0].textContent).toContain('Model Low BPB');
    expect(rows[0].textContent).toContain('#1');
    expect(rows[0].textContent).toContain('Lead');
    expect(rows[1].textContent).toContain('+0.140');
  });
});

describe('EvalSuitePage plain-English guides (When2Call & Knowledge/MMLU)', () => {
  it('explains MMLU and MMLU-Pro clearly for curious readers and lets users isolate a single benchmark', async () => {
    stubBoardFetch();
    window.history.replaceState(null, '', '/leaderboard/evals/knowledge-honesty#lm-eval-mmlu');

    render(<EvalSuitePage slug="knowledge-honesty" />);

    // Plain-English MMLU and MMLU-Pro explainers, chance baselines & papers are all present
    expect(screen.getByRole('heading', { name: /MMLU \(57-Subject General Knowledge\)/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /MMLU-Pro \(Harder 10-Choice Exam\)/i })).toBeTruthy();
    expect(screen.getAllByText(/Massive Multitask Language Understanding/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/slashing random guessing from 25% down to 10%/i)).toBeTruthy();
    expect(screen.getAllByText(/Random guessing: 25%/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Random guessing: 10%/i).length).toBeGreaterThan(0);

    // Live standings load inside the proper sortable table
    await waitFor(() => {
      expect(screen.getAllByText('Qwen3-0.6B').length).toBeGreaterThan(0);
    });

    // Quick switcher isolates MMLU-Pro cleanly
    const switcher = screen.getByRole('region', { name: /Filter benchmarks shown on this page/i });
    fireEvent.click(within(switcher).getByRole('button', { name: /MMLU-Pro/i }));
    expect(screen.getByRole('heading', { name: /MMLU-Pro \(Harder 10-Choice Exam\)/i })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /MMLU \(57-Subject General Knowledge\)/i })).toBeNull();
  });

  it('renders When2Call without raw backticks and shows accurate cohort model count', async () => {
    stubBoardFetch();
    const { container } = render(<EvalSuitePage slug="when2call" />);

    await waitFor(() => {
      expect(screen.getByText('3 models in view · 4 total')).toBeTruthy();
    });
    // Zero literal markdown backticks leaked into rendered text
    expect(container.textContent).not.toContain('`n`');
    expect(container.textContent).not.toContain('`<tool>`');
  });
});

describe('EvalDirectory search & sortable All-Tests Table view', () => {
  it('filters benchmarks by plain-English search and switches to the sortable 98-test table', async () => {
    stubBoardFetch();
    render(<EvalDirectory />);

    fireEvent.click(screen.getByRole('button', { name: /All Tests Table/i }));
    expect(screen.getByRole('region', { name: /All benchmarks directory table/i })).toBeTruthy();

    const search = screen.getByRole('searchbox', { name: /Search all evaluation guides/i });
    fireEvent.change(search, { target: { value: 'MMLU' } });

    const rows = screen.getAllByRole('row').slice(1);
    expect(rows.length).toBeGreaterThanOrEqual(2);
    expect(rows.some((r) => (r.textContent || '').includes('MMLU-Pro'))).toBe(true);
  });
});
