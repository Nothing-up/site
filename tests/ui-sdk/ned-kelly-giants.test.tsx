import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import NedKellyGiants from '../../src/components/islands/NedKellyGiants';
import manifest from '../../src/data/ned-kelly-giants.json';

describe('NedKellyGiants ("Standing on the Shoulders of Giants")', () => {
  it('renders all 7 Charter v8 stages and Stage 1 audited library items with licences', () => {
    render(<NedKellyGiants />);
    expect(screen.getByRole('heading', { name: /Standing on the Shoulders of Giants/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Stage 1/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Stage 7/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /All 7 stages/i })).toBeTruthy();

    // Stage 1 shows real audited library items & commercial-clean badges
    expect(screen.getByText('Common Pile StackExchange')).toBeTruthy();
    expect(screen.getByText('Dolma 3 Mix 150B')).toBeTruthy();
    expect(screen.getByText('Official MCP Specs, Extensions & SDKs (34 repos)')).toBeTruthy();
    expect(manifest.summary.all_commercial_clean).toBe(true);
    expect(manifest.stages).toHaveLength(7);
  });

  it('switches stages and filters library items by search and licence', () => {
    render(<NedKellyGiants />);

    // Switch to Stage 6 (SimPO v6) and verify Anthropic HH-RLHF & MIT licence appear
    fireEvent.click(screen.getByRole('tab', { name: /Stage 6/i }));
    expect(screen.getByText(/Stage 6 · SimPO v6 Preference Tuning/i)).toBeTruthy();
    expect(screen.getByText(/Anthropic HH-RLHF/i)).toBeTruthy();

    // Filter by search
    const search = screen.getByLabelText('Search library items in this stage');
    fireEvent.change(search, { target: { value: 'UltraFeedback' } });
    expect(screen.getByText(/UltraFeedback Binarized/i)).toBeTruthy();
    expect(screen.queryByText(/Anthropic HH-RLHF/i)).toBeNull();

    // Clear filters & switch to Stage 7 (RLVR v5 All-9)
    fireEvent.click(screen.getByRole('button', { name: /Clear filters/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Stage 7/i }));
    expect(screen.getByText(/Stage 7 · Dr. GRPO RLVR v5 All-9/i)).toBeTruthy();
    expect(screen.getByText(/BigCode SC2/i)).toBeTruthy();
    expect(manifest.version).toBe(10);
  });

  it('supports keyboard navigation across stage tabs and filters OSS giants by category', () => {
    render(<NedKellyGiants />);
    const stage1 = screen.getByRole('tab', { name: /Stage 1/i });
    fireEvent.keyDown(stage1, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /Stage 2/i }).getAttribute('aria-selected')).toBe('true');

    // Filter OSS giants to Training Kernels & ML
    fireEvent.click(screen.getByRole('button', { name: 'Training Kernels & ML' }));
    expect(screen.getByRole('heading', { name: /Flash Linear Attention/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Liger Kernel/i })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /SimPO \(Simple Preference Optimization\)/i })).toBeNull();

    // Switch to All 7 stages union tab
    fireEvent.click(screen.getByRole('tab', { name: /All 7 stages/i }));
    expect(screen.getByRole('heading', { name: /Every Unique Library Dataset Across the Entire 100M Voyage/i })).toBeTruthy();
  });

  it('switches to the Songlin Yang Giant Profile subtab and links back to the ledger', () => {
    render(<NedKellyGiants />);

    // Default tab is Ledger & 32 Giants, with a Songlin Yang profile subtab available
    const ledgerTab = screen.getByRole('tab', { name: /Ledger & 32 Giants/i });
    const songlinTab = screen.getByRole('tab', { name: /Giant Profile: Songlin Yang/i });
    expect(ledgerTab.getAttribute('aria-selected')).toBe('true');
    expect(songlinTab.getAttribute('aria-selected')).toBe('false');

    // Open Songlin Yang profile via subtab
    fireEvent.click(songlinTab);
    expect(songlinTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: 'Songlin Yang' })).toBeTruthy();
    expect(screen.getByText(/Gated Delta Networks: Improving Mamba2 with Delta Rule/i)).toBeTruthy();
    expect(screen.getByText(/Flash Linear Attention \(fla-org\/flash-linear-attention\)/i)).toBeTruthy();

    // Return to Ledger & 32 Giants via Back button, then jump back into profile from a giant card CTA
    fireEvent.click(screen.getByRole('button', { name: /Back to Ledger & 32 Giants/i }));
    expect(ledgerTab.getAttribute('aria-selected')).toBe('true');

    const jumpButtons = screen.getAllByRole('button', { name: /Read Giant Profile: Songlin Yang/i });
    expect(jumpButtons.length).toBe(2);
    fireEvent.click(jumpButtons[0]);
    expect(songlinTab.getAttribute('aria-selected')).toBe('true');
  });
});
