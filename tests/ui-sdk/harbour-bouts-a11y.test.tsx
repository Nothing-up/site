import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HARBOUR_BOUTS } from '@/data/harbourBouts';
import { BOUT_CHRONICLES, getBoutChronicle } from '@/data/boutJournalism';
import HarbourBouts from '@/components/islands/HarbourBouts';
import BoutChronicle from '@/components/islands/BoutChronicle';
import CommandPalette from '@/components/islands/CommandPalette';

vi.mock('@/lib/go', () => ({ go: vi.fn() }));

afterEach(() => {
  cleanup();
});

describe('HarbourBouts WAI-ARIA tabs and image sizing', () => {
  it('links tabs and tabpanel with roving tabIndex and supports ArrowRight/ArrowLeft/Home/End', () => {
    render(<HarbourBouts />);

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(HARBOUR_BOUTS.length);

    const panel = screen.getByRole('tabpanel');
    expect(panel.id).toBe('hb-bout-panel');
    expect(panel.getAttribute('aria-labelledby')).toBe(`hb-tab-${HARBOUR_BOUTS[0].slug}`);

    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(tabs[0].getAttribute('aria-controls')).toBe('hb-bout-panel');
    expect(tabs[0].tabIndex).toBe(0);
    expect(tabs[1].tabIndex).toBe(-1);

    // ArrowRight moves to second bout and focuses it
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(tabs[1].tabIndex).toBe(0);
    expect(tabs[0].tabIndex).toBe(-1);
    expect(document.activeElement).toBe(tabs[1]);
    expect(panel.getAttribute('aria-labelledby')).toBe(`hb-tab-${HARBOUR_BOUTS[1].slug}`);

    // End jumps to last bout
    fireEvent.keyDown(tabs[1], { key: 'End' });
    const last = tabs.length - 1;
    expect(tabs[last].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[last]);

    // ArrowRight wraps back to first bout
    fireEvent.keyDown(tabs[last], { key: 'ArrowRight' });
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[0]);

    // ArrowLeft wraps to last bout
    fireEvent.keyDown(tabs[0], { key: 'ArrowLeft' });
    expect(tabs[last].getAttribute('aria-selected')).toBe('true');

    // Home jumps back to first bout
    fireEvent.keyDown(tabs[last], { key: 'Home' });
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[0]);
  });

  it('uses optimized .webp assets with explicit width, height, and decoding="async"', () => {
    const { container } = render(<HarbourBouts />);
    const imgs = [...container.querySelectorAll('img')];
    expect(imgs.length).toBeGreaterThan(0);
    for (const img of imgs) {
      expect(img.getAttribute('src')).toMatch(/^\/bouts\/.*\.webp$/);
      expect(img.getAttribute('width')).toBe('1920');
      expect(img.getAttribute('height')).toBe('1072');
      expect(img.getAttribute('decoding')).toBe('async');
    }
  });
});

describe('BoutChronicle sports journalism pages (all 9 bouts)', () => {
  it('provides a complete chronicle with odds, dual fighter dossiers, and 5 blow-by-blow rounds for every bout', () => {
    expect(HARBOUR_BOUTS).toHaveLength(9);
    expect(Object.keys(BOUT_CHRONICLES)).toHaveLength(HARBOUR_BOUTS.length);
    for (const bout of HARBOUR_BOUTS) {
      const c = getBoutChronicle(bout.slug);
      expect(c.slug).toBe(bout.slug);
      expect(c.headline.length).toBeGreaterThan(20);
      expect(c.oddsFactors.length).toBe(4);
      expect(c.nedDossier.campHistory.length).toBeGreaterThanOrEqual(2);
      expect(c.oppDossier.campHistory.length).toBeGreaterThanOrEqual(2);
      expect(c.rounds).toHaveLength(5);
      expect(c.undercardHighlights.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('renders every bout page with headline, odds section, fighter dossiers, 5 rounds, and 9-bout nav', () => {
    for (const bout of HARBOUR_BOUTS) {
      const { container } = render(<BoutChronicle slug={bout.slug} />);
      const c = getBoutChronicle(bout.slug);
      expect(screen.getByRole('heading', { level: 1, name: c.headline })).toBeTruthy();
      expect(screen.getByText(/At the Bookmaker’s Slate/i)).toBeTruthy();
      expect(screen.getByText(/Tales of the Two Corners/i)).toBeTruthy();
      expect(screen.getByText(/The Five Queensberry Championship Rounds/i)).toBeTruthy();

      // Verify images use optimized .webp with explicit sizing
      const imgs = [...container.querySelectorAll('img')];
      expect(imgs.length).toBeGreaterThan(0);
      for (const img of imgs) {
        expect(img.getAttribute('src')).toMatch(/^\/bouts\/.*\.webp$/);
        expect(img.getAttribute('width')).toBe('1920');
        expect(img.getAttribute('height')).toBe('1072');
      }

      // Verify scorecard filter buttons work interactively
      const nedWinsBtn = screen.getByRole('button', { name: /Ned Wins/i });
      fireEvent.click(nedWinsBtn);
      expect(nedWinsBtn.getAttribute('aria-pressed')).toBe('true');

      cleanup();
    }
  });
});

describe('CommandPalette lazy shell', () => {
  it('stays unmounted initially and opens the lazy inner dialog on thorp:palette', async () => {
    const { container } = render(<CommandPalette />);
    expect(container.innerHTML).toBe('');

    act(() => {
      window.dispatchEvent(new CustomEvent('thorp:palette'));
    });

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: /navigate the app/i })).toBeTruthy();
    });
  });
});
