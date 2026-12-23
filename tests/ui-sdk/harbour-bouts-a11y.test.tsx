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

describe('HarbourBouts fight card links and image sizing', () => {
  it('renders all 9 bouts as direct links to their full fight stories without an inline preview scorecard', () => {
    const { container } = render(<HarbourBouts />);

    expect(container.querySelector('#hb-bout-panel')).toBeNull();
    const cards = [...container.querySelectorAll('a.hb-poster-card')];
    expect(cards).toHaveLength(HARBOUR_BOUTS.length);
    for (let i = 0; i < HARBOUR_BOUTS.length; i += 1) {
      expect(cards[i].getAttribute('href')).toBe(`/leaderboard/bouts/${HARBOUR_BOUTS[i].slug}`);
    }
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
