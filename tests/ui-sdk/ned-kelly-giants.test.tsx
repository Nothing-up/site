import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import NedKellyGiants from '../../src/components/islands/NedKellyGiants';
import manifest from '../../src/data/ned-kelly-giants.json';

describe('NedKellyGiants (/models/ned-kelly/ledger — Dataset & Licence Provenance Ledger)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/models/ned-kelly/ledger');
  });

  it('renders all 7 audited stages, Charter v20 Op 7–0 note, and links to /giants', () => {
    render(<NedKellyGiants />);
    expect(screen.getByRole('heading', { name: /Dataset & Licence Ledger/i })).toBeTruthy();
    expect(screen.getByText(/shipped Charter v20 blend branched from Stage 4a/i)).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Stage 1/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Stage 2/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Stage 7/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /All 7 stages/i })).toBeTruthy();

    expect(screen.getByText('Common Pile StackExchange')).toBeTruthy();
    expect(screen.getByText('Dolma 3 Mix 150B')).toBeTruthy();
    expect(screen.getByText('Official MCP Specs, Extensions & SDKs (34 repos)')).toBeTruthy();
    expect(manifest.summary.all_commercial_clean).toBe(true);
    expect(manifest.summary.unique_library_items).toBe(123);
    expect(manifest.stages).toHaveLength(7);

    // Duplicate researcher subtabs and 32 OSS credits are retired to /giants
    expect(screen.queryByRole('tab', { name: /Giant Profile: Songlin Yang/i })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Training software' })).toBeNull();
    expect(screen.getAllByRole('link', { name: /Giants \(Ned Kelly\)|\/giants\?model=ned-kelly/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: /32 Open-Source Credits|\/giants\?view=credits/i }).length).toBeGreaterThanOrEqual(1);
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

  it('supports keyboard navigation across stage tabs and opens the union view', () => {
    render(<NedKellyGiants />);
    const stage1 = screen.getByRole('tab', { name: /Stage 1/i });
    fireEvent.keyDown(stage1, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /Stage 2/i }).getAttribute('aria-selected')).toBe('true');

    fireEvent.click(screen.getByRole('tab', { name: /All 7 stages/i }));
    expect(screen.getByRole('heading', { name: /Every unique Library dataset across the foundation/i })).toBeTruthy();
  });
});
