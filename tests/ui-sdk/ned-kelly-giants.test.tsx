import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import NedKellyGiants from '../../src/components/islands/NedKellyGiants';
import manifest from '../../src/data/ned-kelly-giants.json';
import { GIANT_PROFILES } from '../../src/data/ned-kelly-giant-profiles';

describe('NedKellyGiants ("Standing on the Shoulders of Giants")', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/factory/models/ned-kelly/giants');
  });

  it('renders all 7 Charter v12 stages and Stage 1 audited library items with licences', () => {
    render(<NedKellyGiants />);
    expect(screen.getByRole('heading', { name: /Standing on the Shoulders of Giants/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Stage 1/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Stage 2/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Stage 7/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /All 7 stages/i })).toBeTruthy();

    expect(screen.getByText('Common Pile StackExchange')).toBeTruthy();
    expect(screen.getByText('Dolma 3 Mix 150B')).toBeTruthy();
    expect(screen.getByText('Official MCP Specs, Extensions & SDKs (34 repos)')).toBeTruthy();
    expect(manifest.summary.all_commercial_clean).toBe(true);
    expect(manifest.version).toBe(12);
    expect(manifest.stages).toHaveLength(7);
  });

  it('handles skipped Stage 2 cleanly, switches stages, and filters by search and licence', async () => {
    render(<NedKellyGiants />);

    // Stage 2 was skipped cleanly
    fireEvent.click(screen.getByRole('tab', { name: /Stage 2/i }));
    expect(screen.getByRole('heading', { name: /Stage 2 · Optional check/i })).toBeTruthy();
    expect(screen.getByText(/Stage 2 was skipped during the finished Charter v12 run/i)).toBeTruthy();

    // Stage 6 (SimPO v7)
    fireEvent.click(screen.getByRole('tab', { name: /Stage 6/i }));
    expect(screen.getByRole('heading', { name: /Stage 6 · Good answer, bad answer \(SimPO v7\)/i })).toBeTruthy();
    expect(screen.getByText(/HH-RLHF \(helpful answers\)/i)).toBeTruthy();

    // Filter by search
    const search = screen.getByLabelText('Search library items in this stage');
    fireEvent.change(search, { target: { value: 'HH-RLHF' } });
    expect(screen.getByText(/HH-RLHF \(helpful answers\)/i)).toBeTruthy();
    expect(screen.queryByText(/Right and wrong tool calls/i)).toBeNull();

    // Clear search and filter by licence (ui-sdk Select)
    fireEvent.click(screen.getByRole('button', { name: /Clear filters/i }));
    fireEvent.click(screen.getByLabelText('Filter by licence'));
    fireEvent.click(await screen.findByRole('option', { name: /^MIT$/i }));
    expect(screen.getByText(/HH-RLHF \(helpful answers\)/i)).toBeTruthy();
    expect(screen.queryByText(/Right and wrong tool calls/i)).toBeNull();

    // Clear filters and switch to Stage 7 (RLVR v6)
    fireEvent.click(screen.getByRole('button', { name: /Clear filters/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Stage 7/i }));
    expect(screen.getByRole('heading', { name: /Stage 7 · Marked practice \(RLVR v6\)/i })).toBeTruthy();
    expect(screen.getByText(/OpenCoder \(Python that must run\)/i)).toBeTruthy();
  });

  it('supports keyboard navigation across stage tabs and filters OSS giants by category', () => {
    render(<NedKellyGiants />);
    const stage1 = screen.getByRole('tab', { name: /Stage 1/i });
    fireEvent.keyDown(stage1, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /Stage 2/i }).getAttribute('aria-selected')).toBe('true');

    // Filter OSS giants to Training software
    fireEvent.click(screen.getByRole('button', { name: 'Training software' }));
    expect(screen.getByRole('heading', { name: /Flash Linear Attention/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Liger Kernel/i })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /SimPO \(Simple Preference Optimization\)/i })).toBeNull();

    // Switch to All 7 stages union tab
    fireEvent.click(screen.getByRole('tab', { name: /All 7 stages/i }));
    expect(screen.getByRole('heading', { name: /Every unique Library dataset across the finished model/i })).toBeTruthy();
  });

  it('switches across all 4 researcher profiles and jumps back and forth from the ledger', () => {
    render(<NedKellyGiants />);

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

    // Back to Ledger, then jump via giant card button
    fireEvent.click(screen.getByRole('button', { name: /Back to Ledger & 32 Giants/i }));
    expect(ledgerTab.getAttribute('aria-selected')).toBe('true');

    const jumpButtons = screen.getAllByRole('button', { name: /Read Giant Profile: Songlin Yang/i });
    expect(jumpButtons.length).toBe(2);
    fireEvent.click(jumpButtons[0]);
    expect(songlinTab.getAttribute('aria-selected')).toBe('true');

    // Switch to Luca Soldaini Giant Profile
    const lucaTab = screen.getByRole('tab', { name: /Giant Profile: Luca Soldaini/i });
    fireEvent.click(lucaTab);
    expect(lucaTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: 'Luca Soldaini' })).toBeTruthy();
    expect(screen.getByText(/DataDecide: How to Predict Best Pretraining Data with Small Experiments/i)).toBeTruthy();
    expect(screen.getAllByText(/34\.5% est\./i).length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole('button', { name: /Back to Ledger & 32 Giants/i }));
    fireEvent.click(screen.getByRole('button', { name: /Read Giant Profile: Luca Soldaini/i }));
    expect(lucaTab.getAttribute('aria-selected')).toBe('true');

    // Switch to Loubna Ben Allal Giant Profile
    const loubnaTab = screen.getByRole('tab', { name: /Giant Profile: Loubna Ben Allal/i });
    fireEvent.click(loubnaTab);
    expect(loubnaTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: 'Loubna Ben Allal' })).toBeTruthy();
    expect(screen.getByText(/SmolLM2: When Smol Goes Big/i)).toBeTruthy();
    expect(screen.getAllByText(/18\.9% est\./i).length).toBeGreaterThanOrEqual(2);

    // Switch to Nathan Lambert Giant Profile
    const nathanTab = screen.getByRole('tab', { name: /Giant Profile: Nathan Lambert/i });
    fireEvent.click(nathanTab);
    expect(nathanTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: 'Nathan Lambert' })).toBeTruthy();
    expect(screen.getByText(/Tülu 3: Pushing Frontiers in Open Language Model Post-Training/i)).toBeTruthy();
    expect(screen.getByText(/10 Checkers/i)).toBeTruthy();

    // Back to Ledger and jump to Nathan Lambert
    fireEvent.click(screen.getByRole('button', { name: /Back to Ledger & 32 Giants/i }));
    expect(screen.getByRole('button', { name: /Read Giant Profile: Loubna Ben Allal/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Read Giant Profile: Nathan Lambert/i }));
    expect(nathanTab.getAttribute('aria-selected')).toBe('true');
  });

  it('ships WebP plates for all 4 researcher profiles and renders them on spotlight cards and profile views', () => {
    for (const profile of GIANT_PROFILES) {
      const filePath = resolve(process.cwd(), 'public/art', `${profile.plate.artKey}.webp`);
      expect(existsSync(filePath), `${profile.plate.artKey}.webp missing from public/art`).toBe(true);
    }

    render(<NedKellyGiants />);

    // All 4 spotlight plate cards render on the Ledger view
    for (const profile of GIANT_PROFILES) {
      const card = screen.getByRole('button', { name: `Open profile for ${profile.name}` });
      expect(card).toBeTruthy();
      const img = card.querySelector('img');
      expect(img?.getAttribute('src')).toContain(`/art/${profile.plate.artKey}.webp`);
    }

    // Clicking a spotlight plate card opens that researcher's profile with its hero plate and caption
    fireEvent.click(screen.getByRole('button', { name: 'Open profile for Loubna Ben Allal' }));
    expect(screen.getByRole('heading', { name: 'Loubna Ben Allal' })).toBeTruthy();
    expect(screen.getByText('The Master Distiller & Pocket Horologist')).toBeTruthy();
    const heroImg = screen.getByRole('img', { name: /woman horologist/i });
    expect(heroImg.getAttribute('src')).toContain('/art/giant-loubna-ben-allal.webp');
  });
});
