import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { BeginnerBench, IntermediateFactory, computeTokeniserStats } from '@nothingup/factory-ui';

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/factory/ship-classes')) {
        return new Response(JSON.stringify({ classes: [], available: false }), { status: 200 });
      }
      if (url.includes('/api/factory/library-eligibility')) {
        return new Response(
          JSON.stringify({
            summary: {
              total_collections: 42,
              eligible_collections: 31,
              excluded_collections: 11,
              eligible_documents: 12000,
              total_documents: 15000,
              eligible_tokens: 95_000_000_000,
              total_tokens: 110_000_000_000,
              eligible_pct: 86.4,
            },
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/factory/compose')) {
        return new Response(JSON.stringify({ valid: true, sailable: true }), { status: 200 });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('BeginnerBench hides tokeniser selector while IntermediateFactory renders identical steps plus tokeniser stats', () => {
  const { unmount } = render(<BeginnerBench />);
  expect(screen.getByText(/1 · Choose the class of model you want to build/i)).toBeTruthy();
  expect(screen.getByText(/5 · Train your vertical teaching leg/i)).toBeTruthy();
  expect(screen.queryByTestId('intermediate-tokeniser-step')).toBeNull();
  unmount();

  render(<IntermediateFactory />);
  expect(screen.getByText(/1 · Choose the class of model you want to build/i)).toBeTruthy();
  expect(screen.getByText(/2 · Choose which licence you are building under/i)).toBeTruthy();
  expect(screen.getByText(/3 · Choose which verticals you want to focus on/i)).toBeTruthy();
  expect(screen.getByText(/4 · Start from a Nothing Up base model, or create from scratch/i)).toBeTruthy();
  expect(screen.getByText(/5 · Choose your tokeniser & inspect the performance difference/i)).toBeTruthy();
  expect(screen.getByText(/6 · Train your vertical teaching leg/i)).toBeTruthy();

  const tokStep = screen.getByTestId('intermediate-tokeniser-step');
  expect(within(tokStep).getByText(/Baseline \(/i)).toBeTruthy();

  // Select Balanced 16k BPE and verify performance difference deltas vs the default baseline render immediately.
  fireEvent.click(within(tokStep).getByRole('button', { name: /Balanced 16k BPE/i }));
  expect(within(tokStep).getByText(/compared against/i)).toBeTruthy();
  expect(within(tokStep).getByText(/% B\/tok/i)).toBeTruthy();
  expect(within(tokStep).getByText(/% tok\/s/i)).toBeTruthy();
});

test('computeTokeniserStats captures compression vs embedding trade-offs across Edge 100M and Cloud 3B', () => {
  const edge4k = computeTokeniserStats('ned-kelly-100m', true, '', ['robotics'], 'balanced', 'spm-bpe-4k');
  expect(edge4k.delta.paramsDiff).toBeLessThan(0);
  expect(edge4k.delta.tokPerSecPct).toBeGreaterThan(20);
  expect(edge4k.delta.bytesPerTokenPct).toBeLessThan(-20);
  expect(edge4k.delta.equivCorpusTokensPct).toBeGreaterThan(25);

  const mobileByte65k = computeTokeniserStats('fred-emery', true, '', ['robotics'], 'balanced', 'byte-bpe-65k');
  expect(mobileByte65k.delta.paramsDiff).toBeGreaterThan(0);
  expect(mobileByte65k.delta.bytesPerTokenPct).toBeGreaterThan(0);
});
