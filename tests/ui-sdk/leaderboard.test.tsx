// The leaderboard after 18 December 2026: one record, MCP tool calling, and Ned Kelly 100M the only model of ours. The
// page has to hold to that whichever engine answers, so the fixtures here are the old engine's: five records and
// retired ships on the board, ranks and leaders to match.
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import StandardTable from '@/components/StandardTable';
import { leaderboardView, mixedRuns } from '@/lib/fleetBoard';
import { BUNDLED_BOOK, currentBook } from '@/lib/recordBook';
import { checkStanding, NED_KELLY_KEY, NED_KELLY_PARAMS, RECORD_ID, type RecordBook } from '@/lib/records';
import { resolveRedirect } from '../../scripts/redirects.mjs';

type Board = NonNullable<Parameters<typeof leaderboardView>[0]>;

const bench = (key: string, better = 'higher') => ({
  key, name: key, publisher: 'UC Berkeley', category: 'tool_calling', primary_metric: 'acc', better, version: '', description: '',
  is_industry_standard: true, scored_models: 9, leader_model: 'Legacy Ship', leader_org: 'Nothing Up', leader_kind: 'ship', leader_value: 0.9,
});
const model = (model_key: string, kind: string, params_m: number) => ({
  model_key, kind, name: model_key, org: 'x', params_m, variants: [], benchmarks_scored: 2, industry_scored: 2,
});
const score = (benchmark_key: string, model_key: string, kind: string, value: number, rank: number) => ({
  benchmark_key, model_key, kind, value, rank, variant_key: `${model_key}@base`, model_name: model_key, org: 'x', params_m: 90, base: '', tuning: 'base', clean: '',
});
const old = {
  summary: { total_benchmarks: 2, industry_benchmarks: 2, house_benchmarks: 0, total_models: 6, ship_models: 3, outside_models: 3, sub_300m_models: 5, total_scores: 7, updated_at: null },
  benchmarks: [bench('bfcl'), bench('tools-legacy')],
  models: [
    model('nothing-up/legacy-ship', 'ship', 71.6), model('nothing-up/fred-emery', 'ship', 500), model('nothing-up/ned-kelly-7m', 'ship', 7),
    model('outside:a', 'outside', 90), model('outside:b', 'outside', 350), model('outside:c', 'outside', 600),
  ],
  scores: [
    score('bfcl', 'nothing-up/legacy-ship', 'ship', 0.9, 1), score('bfcl', 'nothing-up/ned-kelly-7m', 'ship', 0.5, 2),
    score('bfcl', 'outside:b', 'outside', 0.3, 3), score('bfcl', 'outside:a', 'outside', 0.3, 3), score('bfcl', 'outside:c', 'outside', 0.1, 5),
    score('tools-legacy', 'nothing-up/ned-kelly-7m', 'ship', 1, 1), score('tools-legacy', 'outside:a', 'outside', 0.2, 2),
  ],
} as Board;

describe('the board', () => {
  const view = leaderboardView(old)!;

  it('shows Ned Kelly 100M, unread, and the outside models', () => {
    expect(view.models.map((m) => m.model_key)).toEqual([NED_KELLY_KEY, 'outside:a', 'outside:b', 'outside:c']);
    expect(view.models[0]).toMatchObject({ params_m: 103.1, benchmarks_scored: 0 });
    expect(view.summary).toMatchObject({ total_models: 4, ship_models: 1, outside_models: 3, sub_300m_models: 2, total_benchmarks: 1, total_scores: 3 });
  });

  it('closes the ranks and passes the lead on', () => {
    expect(view.scores.map((s) => [s.model_key, s.rank])).toEqual([['outside:b', 1], ['outside:a', 1], ['outside:c', 3]]);
    expect(view.benchmarks[0]).toMatchObject({ leader_model: 'outside:b', leader_kind: 'outside', leader_value: 0.3, scored_models: 3 });
  });

  it('says our BFCL is ours, and drops the tests built for the retired models', () => {
    expect(view.benchmarks.map((b) => b.name)).toEqual(['BFCL single-turn (our version)']);
  });

  it('notices when one test holds two sets of runs', () => {
    expect(mixedRuns(view, 'bfcl')).toBe(false);
    expect(mixedRuns({ ...view, scores: view.scores.map((s, i) => (i ? s : { ...s, n: 90 })) }, 'bfcl')).toBe(true);
  });

  it('changes nothing the second time', () => {
    expect(leaderboardView(view)).toEqual(view);
  });
});

describe('the record', () => {
  it('is MCP tool calling alone, whatever an older engine serves', () => {
    const five = { ...BUNDLED_BOOK, records: ['smallest-tool-caller', 'child-safe'].map((id) => ({ ...BUNDLED_BOOK.records[0], id })) } as RecordBook;
    for (const served of [null, five, { records: [] } as unknown as RecordBook]) {
      expect(currentBook(served).records.map((r) => r.id)).toEqual([RECORD_ID]);
    }
    const fresh = { ...BUNDLED_BOOK, records: [{ ...BUNDLED_BOOK.records[0], holder: 'new' }] };
    expect(currentBook(fresh).records[0].holder).toBe('new');
    const stalePretrain = {
      ...BUNDLED_BOOK,
      records: [{ ...BUNDLED_BOOK.records[0], status: 'attempt' as const, status_note: 'Ned Kelly 100M is in pre-training.' }],
    };
    expect(currentBook(stalePretrain)).toBe(BUNDLED_BOOK);
    expect(BUNDLED_BOOK.holder?.params).toBe(NED_KELLY_PARAMS);
    expect(JSON.stringify(BUNDLED_BOOK)).not.toMatch(/\b7m\b|400k|Fred Emery/i);
  });

  it('sends the retired record and ship pages somewhere', () => {
    expect(resolveRedirect('/leaderboard/records/smallest-tool-caller/')).toBe(`/leaderboard/records/${RECORD_ID}`);
    expect(resolveRedirect('/leaderboard/records/child-safe')).toBe('/models/ned-kelly/leaderboard');
    expect(resolveRedirect('/leaderboard/thorp/70m')).toBe('/models/ned-kelly/leaderboard');
    expect(resolveRedirect(`/leaderboard/records/${RECORD_ID}`)).toBeNull();
  });
});

describe('the standard', () => {
  const checks = BUNDLED_BOOK.records[0].standard;

  it('shows the four bars and says what has not been read', () => {
    render(<StandardTable checks={checks} />);
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows.map((r) => within(r).getAllByRole('cell').map((c) => c.textContent))).toEqual([
      ['90%', 'Not read yet'], ['72%', 'Not read yet'], ['55%', 'Not read yet'], ['80%', 'Not read yet'],
    ]);
  });

  it('names the smallest other model with a reading over the bar', () => {
    const live = checks.find((c) => c.key === 'bfcl_live')!;
    const read = (model_key: string, value: number) => ({ check: 'bfcl_live', model_key, variant_key: model_key, value, n: 15 });
    const models = [{ model_key: 'big', name: 'Big', params_m: 900 }, { model_key: 'mid', name: 'Mid', params_m: 350 }, { model_key: 'small', name: 'Small', params_m: 90 }];
    const got = checkStanding(live, [read('big', 0.9), read('mid', 0.74), read('small', 0.5), read(NED_KELLY_KEY, 0.6)], models);
    expect(got.smallest).toMatchObject({ name: 'Mid', params_m: 350 });
    expect(got.flagship?.value).toBe(0.6);
  });
});
