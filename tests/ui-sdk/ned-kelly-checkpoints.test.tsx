import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import NedKellyCheckpoints from '../../src/components/islands/NedKellyCheckpoints';
import manifest from '../../src/data/ned-kelly-checkpoints.json';

describe('NedKellyCheckpoints ("Checkpoints Visual Journey")', () => {
  it('renders clean Charter v20 visual journey without old unmasked or bake-off arms', () => {
    render(<NedKellyCheckpoints />);
    expect(screen.getByRole('heading', { name: /Resume from any point in Ned Kelly/i })).toBeTruthy();
    expect(screen.getByRole('note', { name: /Press embargo notice/i })).toBeTruthy();
    expect(screen.getByText(/12 January 2027/i)).toBeTruthy();
    expect(manifest.version).toBe(20);
    expect(manifest.checkpoints.length).toBe(16);

    const op70 = manifest.checkpoints.find((c) => c.id === 'op70-champion-soup');
    const s7 = manifest.checkpoints.find((c) => c.id === 'stage7-rlvr-v6');
    expect(op70?.revision).toBe('main');
    expect(s7?.revision).toBe('stage7-rlvr-v6');

    // Ensure old paused unmasked run & bake-off arms are excluded from Checkpoints UI
    const ids = manifest.checkpoints.map((c) => c.id);
    expect(ids).toContain('op70-champion-soup');
    expect(ids).not.toContain('bakeoff-arm1-2b');
    expect(ids).not.toContain('bakeoff-arm5-2b');
    expect(ids).not.toContain('stage1-unmasked-28b');

    // Every completed checkpoint is scored across the full board
    const completed = manifest.checkpoints.filter((c) => c.status === 'embargoed_ready');
    expect(completed.length).toBe(16);
    for (const cp of completed) {
      expect(cp.exam).toBeTruthy();
      expect(Object.keys(cp.benchmarks).length).toBeGreaterThanOrEqual(38);
    }

    expect(screen.getByText(/AutoModelForCausalLM\.from_pretrained/i)).toBeTruthy();
  });

  it('switches checkpoints along the timeline, switches resume tabs, expands metrics, and filters phases', () => {
    render(<NedKellyCheckpoints />);

    // Expand full 46-metric inspector (including MATH-500, LiveCodeBench, AA Omniscience Index)
    const expandBtn = screen.getByRole('button', { name: /Show all \d+ metrics/i });
    fireEvent.click(expandBtn);
    expect(screen.getByRole('button', { name: /Show top 12/i })).toBeTruthy();
    expect(screen.getAllByText('MATH-500').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('LiveCodeBench').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('AA Omniscience Index').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('-0.97').length).toBeGreaterThanOrEqual(1);

    // Select 10.0B Clean Stage 1 stop
    fireEvent.click(screen.getByRole('option', { name: /Stage 1 · 10\.0B Clean Foundation/i }));
    expect(screen.getByText(/revision: stage1-10b-ema/i)).toBeTruthy();

    // Switch to Nothing Up CLI resume tab
    fireEvent.click(screen.getByRole('tab', { name: /Resume in Nothing Up/i }));
    expect(screen.getByText(/huggingface-cli download nothing-up\/ned-kelly-100m --revision stage1-10b-ema/i)).toBeTruthy();

    // Filter to Post-Training phase
    fireEvent.click(screen.getByRole('button', { name: 'Post-Training' }));
    expect(screen.getByRole('option', { name: /Stage 5a · SFT v8/i })).toBeTruthy();
    expect(screen.getByRole('option', { name: /Stage 5b · Balanced Polish v8/i })).toBeTruthy();
    expect(screen.getByRole('option', { name: /Stage 6 · Reference-Free SimPO v7/i })).toBeTruthy();
    expect(screen.getByRole('option', { name: /Stage 7 · Dr\. GRPO RLVR v6 All-10/i })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /Stage 1 · 10\.0B Clean Foundation/i })).toBeNull();
  });

  it('switches trajectory chart lenses and compares any two checkpoints', async () => {
    render(<NedKellyCheckpoints />);

    fireEvent.click(screen.getByRole('tab', { name: /Coding & Maths Surge/i }));
    expect(screen.getByText(/Executable Python, JS, and reasoning trajectory through the shipped v20 blend/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Long-Context 4K \/ 8K/i }));
    expect(screen.getByText(/Multi-key needle \+ variable-tracking recall/i)).toBeTruthy();

    // Compare Stage 1 40B -> Stage 3 Final 56.8B (RULER 4K +53.3 pts, HumanEval+ +10.0 pts) via ui-sdk Select
    fireEvent.click(screen.getByLabelText('Compare from checkpoint'));
    const fromList = document.querySelector('[data-slot="select-content"][data-open] [data-slot="select-list"]') as HTMLElement;
    fireEvent.click(await within(fromList).findByRole('option', { name: /40B/i }));
    fireEvent.click(screen.getByLabelText('Compare to checkpoint'));
    const toList = document.querySelector('[data-slot="select-content"][data-open] [data-slot="select-list"]') as HTMLElement;
    fireEvent.click(await within(toList).findByRole('option', { name: /56\.8B/i }));
    expect(screen.getAllByText(/\+53\.3 pts/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/\+10\.0 pts/i).length).toBeGreaterThanOrEqual(1);
  });
});
