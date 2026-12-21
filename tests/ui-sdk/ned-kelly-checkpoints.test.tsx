import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import NedKellyCheckpoints from '../../src/components/islands/NedKellyCheckpoints';
import manifest from '../../src/data/ned-kelly-checkpoints.json';

describe('NedKellyCheckpoints ("Checkpoints Visual Journey")', () => {
  it('renders Charter v10 visual journey, embargo notice, and defaults to Stage 3 @22048 EMA', () => {
    render(<NedKellyCheckpoints />);
    expect(screen.getByRole('heading', { name: /Resume from any point in Ned Kelly/i })).toBeTruthy();
    expect(screen.getByRole('note', { name: /Press embargo notice/i })).toBeTruthy();
    expect(screen.getByText(/6 January 2027/i)).toBeTruthy();
    expect(manifest.version).toBe(10);
    expect(manifest.checkpoints).toHaveLength(13);

    // Defaults to the latest scored 51.6B checkpoint
    expect(screen.getByText(/revision: stage3-51b-s22048-ema/i)).toBeTruthy();
    expect(screen.getByText(/AutoModelForCausalLM\.from_pretrained/i)).toBeTruthy();
  });

  it('switches checkpoints along the timeline, switches resume tabs, and filters phases', () => {
    render(<NedKellyCheckpoints />);

    // Select Bake-Off Arm 1 stop
    fireEvent.click(screen.getByRole('option', { name: /Arm 1 · 4:1 Gated DeltaNet/i }));
    expect(screen.getByText(/revision: bakeoff-arm1-2b/i)).toBeTruthy();

    // Switch to Nothing Up CLI resume tab
    fireEvent.click(screen.getByRole('tab', { name: /Resume in Nothing Up/i }));
    expect(screen.getByText(/huggingface-cli download nothing-up\/ned-kelly-100m --revision bakeoff-arm1-2b/i)).toBeTruthy();

    // Filter to Post-Training phase
    fireEvent.click(screen.getByRole('button', { name: 'Post-Training' }));
    expect(screen.getByRole('option', { name: /Stage 5 · Surgical SFT v7/i })).toBeTruthy();
    expect(screen.getByRole('option', { name: /Stage 7 · Dr\. GRPO RLVR v5 All-9/i })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /Arm 1 · 4:1 Gated DeltaNet/i })).toBeNull();
  });

  it('switches trajectory chart lenses and compares any two checkpoints', () => {
    render(<NedKellyCheckpoints />);

    fireEvent.click(screen.getByRole('tab', { name: /Coding & Math Surge/i }));
    expect(screen.getByText(/How the 30% anneal-booster-4k-v1 mix unlocked executable code/i)).toBeTruthy();

    // Default comparison is Stage 1 40B -> Stage 3 @22048 51.6B (When2Call +15.0 pts, HumanEval/HumanEval+ +9.0 pts)
    expect(screen.getAllByText(/\+15\.0 pts/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/\+9\.0 pts/i).length).toBeGreaterThanOrEqual(1);

    // Switch comparison From -> Arm 1, To -> Arm 5
    fireEvent.change(screen.getByLabelText('Compare from checkpoint'), { target: { value: 'bakeoff-arm1-2b' } });
    fireEvent.change(screen.getByLabelText('Compare to checkpoint'), { target: { value: 'bakeoff-arm5-2b' } });
    expect(screen.getAllByText(/\+14\.9 pts/i).length).toBeGreaterThanOrEqual(1);
  });
});
