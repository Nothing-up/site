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

      // Verify zero raw markdown leaks in rendered text
      const text = container.textContent ?? '';
      expect(text).not.toContain('**');
      expect(text).not.toContain('`');
      expect(text).not.toMatch(/\*[A-Za-z0-9][^*\n]*\*/);

      // Verify zero internal training codenames in rendered bout pages
      expect(text).not.toMatch(/Charter\s*v12|Operation\s*7[–-]0|Op\s*7[–-]0|c20:op70-soup|0\.32\s*[×x]\s*S6|soup_s6_32_s8s800_68|stage7-rlvr-v6|audit pending/i);

      // Verify scorecard filter buttons work interactively
      const nedWinsBtn = screen.getByRole('button', { name: /Ned Wins/i });
      fireEvent.click(nedWinsBtn);
      expect(nedWinsBtn.getAttribute('aria-pressed')).toBe('true');

      cleanup();
    }
  });

  it('contains zero internal training codenames across all bout data, chronicles, and rendered HarbourBouts', () => {
    const forbidden = /Charter\s*v12|Operation\s*7[–-]0|Op\s*7[–-]0|c20:op70-soup|0\.32\s*[×x]\s*S6|soup_s6_32_s8s800_68|stage7-rlvr-v6|SFT Bridge v10|KL-DPO v9|RLVR v8|RLVR v6|SimPO v7|SFT v8|audit pending|WiSE-FT soup/i;

    expect(JSON.stringify(BOUT_CHRONICLES)).not.toMatch(forbidden);
    expect(JSON.stringify(HARBOUR_BOUTS)).not.toMatch(forbidden);

    const { container } = render(<HarbourBouts />);
    expect(container.textContent ?? '').not.toMatch(forbidden);
  });

  it('keeps every round clockCall aligned with its certified punch verdict across all 9 bouts', () => {
    const oppNames = /Liquid|Meta|Google|Mountain View|Alibaba|Falcon|Abu Dhabi|SmolLM2|IBM|Granite|LittleLamb|San Sebastián|Olmicro/i;
    for (const bout of HARBOUR_BOUTS) {
      const c = getBoutChronicle(bout.slug);
      expect(c.rounds).toHaveLength(bout.punches.length);
      for (const r of c.rounds) {
        const punch = bout.punches.find((p) => p.benchKey === r.benchKey);
        expect(punch, `missing punch for ${bout.slug}/${r.benchKey}`).toBeTruthy();
        const cc = r.clockCall;
        if (punch!.verdict === 'win') {
          expect(cc, `${bout.slug} ${r.benchKey} WIN clockCall`).toMatch(/Ned/i);
          expect(cc, `${bout.slug} ${r.benchKey} WIN must not say 10–10`).not.toMatch(/10–10|Even/i);
          expect(cc, `${bout.slug} ${r.benchKey} WIN must not award round to opponent`).not.toMatch(oppNames);
        } else if (punch!.verdict === 'loss') {
          expect(cc, `${bout.slug} ${r.benchKey} LOSS must not award round to Ned`).not.toMatch(/10–[89]\s*Ned/i);
          expect(cc, `${bout.slug} ${r.benchKey} LOSS must not say 10–10`).not.toMatch(/10–10|Even/i);
          expect(cc, `${bout.slug} ${r.benchKey} LOSS should credit opponent`).toMatch(oppNames);
        } else {
          expect(cc, `${bout.slug} ${r.benchKey} TIE must say 10–10 / Even`).toMatch(/10–10|Even/i);
        }
      }
    }
  });

  it('contains zero stale Charter v15, 6W–3L, ~$300, 48.25%, or Bout #5 pre-audit numbers', () => {
    const allChronicleText = JSON.stringify(BOUT_CHRONICLES);
    expect(allChronicleText).not.toMatch(/Charter v15/i);
    expect(allChronicleText).not.toMatch(/6W\s*[–-]\s*3L/i);
    expect(allChronicleText).not.toMatch(/\b6[–-]3\b/);
    expect(allChronicleText).not.toMatch(/~?\$300\b/);
    expect(allChronicleText).not.toContain('48.25%');

    // Bout #5 (tii-falcon) must never contain stale pre-audit Falcon numbers or wrong 4W-0T-1L claim
    const falconText = JSON.stringify(BOUT_CHRONICLES['tii-falcon']);
    expect(falconText).not.toContain('42.5%');
    expect(falconText).not.toContain('41.3%');
    expect(falconText).not.toContain('8.5%');
    expect(falconText).not.toMatch(/4W\s*[–-]\s*0T\s*[–-]\s*1L/);
    expect(falconText).toContain('3W–0T–2L');
    expect(falconText).toContain('45.4%');
    expect(falconText).toContain('33.0%');
    expect(falconText).toContain('14.4%');
    expect(falconText).toContain('27.4%');
    expect(falconText).toContain('33.3%');

    // HARBOUR_BOUTS consistency
    const allBoutsText = JSON.stringify(HARBOUR_BOUTS);
    expect(allBoutsText).not.toMatch(/Charter v15/i);
    expect(allBoutsText).not.toMatch(/~?\$300\b/);
    expect(allBoutsText).not.toContain('48.25%');
  });

  it('aligns every bout headline, dek, and verdict with its certified scorecard and crowns', () => {
    const threeTwoSlugs = ['liquid-ai', 'google-gemma', 'tii-falcon', 'ibm-granite', 'multiverse-littlelamb'];
    const fiveZeroSlugs = ['meta-mobilellm', 'alibaba-mnn', 'huggingface-smollm2', 'allenai-olmicro'];

    for (const slug of threeTwoSlugs) {
      const bout = HARBOUR_BOUTS.find((b) => b.slug === slug)!;
      const c = getBoutChronicle(slug);
      expect(bout.fallbackScorecard).toBe('3W – 0T – 2L');
      expect(c.headline).toMatch(/3[–-]2/);
      expect(`${c.dek} ${c.verdictHeadline} ${c.verdictParagraphs.join(' ')}`).toMatch(/3W–0T–2L/);
    }

    for (const slug of fiveZeroSlugs) {
      const bout = HARBOUR_BOUTS.find((b) => b.slug === slug)!;
      const c = getBoutChronicle(slug);
      expect(bout.fallbackScorecard).toBe('5W – 0T – 0L');
      expect(c.headline).toMatch(/5[–-]0/);
      expect(`${c.dek} ${c.verdictHeadline} ${c.verdictParagraphs.join(' ')}`).toMatch(/5W–0T–0L/);
    }

    // Updated #1 crowns
    const ibm = JSON.stringify(BOUT_CHRONICLES['ibm-granite']);
    expect(ibm).toContain('9W – 0D – 0L across 9 Bouts');
    expect(ibm).toMatch(/#1 JSONSchemaBench/);
    expect(ibm).toContain('66.7%');

    const lamb = JSON.stringify(BOUT_CHRONICLES['multiverse-littlelamb']);
    expect(lamb).toMatch(/#1 LiveMCPBench/);
    expect(lamb).toContain('36.8%');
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
