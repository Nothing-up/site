import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import GiantsDirectory from '@/components/islands/GiantsDirectory';
import { ALL_GIANTS, filterAndSortGiants } from '@/data/all-giants';

beforeEach(() => {
  window.history.replaceState(null, '', '/giants');
});

afterEach(() => {
  cleanup();
});

describe('GiantsDirectory (/giants)', () => {
  it('renders all 14 deep-dive human Giants with verified plates, summary strip, and ledger link', () => {
    for (const g of ALL_GIANTS) {
      const fullPath = resolve(process.cwd(), 'public', g.plateSrc.replace(/^\//, ''));
      expect(existsSync(fullPath), `${g.plateSrc} missing from public/`).toBe(true);
    }

    const { container } = render(<GiantsDirectory />);
    expect(screen.getByRole('heading', { name: /Standing on the Shoulders of Giants/i })).toBeTruthy();
    expect(screen.getByText('14 Deep-Dive Giants')).toBeTruthy();
    expect(container.querySelectorAll('[data-giant-id]')).toHaveLength(14);
    const ledgerLinks = screen.getAllByRole('link', { name: /123-Source Dataset & Licence Ledger/i });
    expect(ledgerLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of ledgerLinks) {
      expect(link.getAttribute('href')).toBe('/models/ned-kelly/ledger');
    }
  });

  it('filters by model (all 14, hargrave 14, ned-kelly 7) and syncs URL', () => {
    const { container } = render(<GiantsDirectory />);

    fireEvent.click(screen.getByRole('button', { name: 'Ned Kelly (7)' }));
    expect(container.querySelectorAll('[data-giant-id]')).toHaveLength(7);
    expect(window.location.search).toContain('model=ned-kelly');
    expect(screen.queryByRole('heading', { name: 'Zhenda Xie' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Keller Jordan' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Yu Zhang' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Chris Olah' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Hargrave (14)' }));
    expect(container.querySelectorAll('[data-giant-id]')).toHaveLength(14);
    expect(window.location.search).toContain('model=hargrave');

    fireEvent.click(screen.getByRole('button', { name: 'All Models (14)' }));
    expect(container.querySelectorAll('[data-giant-id]')).toHaveLength(14);
    expect(window.location.search).toBe('');
  });

  it('sorts accurately across name, hargrave-first, ned-kelly-first, and multi-model', () => {
    const byName = filterAndSortGiants(ALL_GIANTS, { model: 'all', discipline: 'all', sort: 'name', query: '' });
    expect(byName[0].name).toBe('Adji Bousso Dieng');
    expect(byName[byName.length - 1].name).toBe('Zhenda Xie');

    const hargraveFirst = filterAndSortGiants(ALL_GIANTS, {
      model: 'all',
      discipline: 'all',
      sort: 'hargrave-first',
      query: '',
    });
    expect(hargraveFirst.slice(0, 7).every((g) => g.models.length === 1 && g.models[0] === 'hargrave')).toBe(true);

    const nedFirst = filterAndSortGiants(ALL_GIANTS, {
      model: 'all',
      discipline: 'all',
      sort: 'ned-kelly-first',
      query: '',
    });
    expect(nedFirst.slice(0, 7).every((g) => g.models.includes('ned-kelly'))).toBe(true);

    const multi = filterAndSortGiants(ALL_GIANTS, {
      model: 'all',
      discipline: 'all',
      sort: 'multi-model',
      query: '',
    });
    expect(multi.slice(0, 7).every((g) => g.models.length === 2)).toBe(true);
    expect(multi.slice(7).every((g) => g.models.length === 1)).toBe(true);

    // UI sort select wiring
    const { container } = render(<GiantsDirectory />);
    fireEvent.change(screen.getByLabelText('Sort Giants'), { target: { value: 'name' } });
    const ids = [...container.querySelectorAll('[data-giant-id]')].map((el) => el.getAttribute('data-giant-id'));
    expect(ids[0]).toBe('adji-bousso-dieng');
    expect(ids[ids.length - 1]).toBe('zhenda-xie');
  });

  it('supports discipline filtering and search across all 14 Giants', () => {
    const { container } = render(<GiantsDirectory />);

    fireEvent.click(screen.getByRole('button', { name: 'Mind Science & Safety' }));
    expect(container.querySelectorAll('[data-giant-id]')).toHaveLength(6);

    fireEvent.click(screen.getByRole('button', { name: 'Architecture & Kernels' }));
    expect(container.querySelectorAll('[data-giant-id]')).toHaveLength(5);

    fireEvent.click(screen.getByRole('button', { name: 'All Disciplines' }));
    fireEvent.change(screen.getByLabelText('Search Giants'), { target: { value: 'Vendi' } });
    expect(container.querySelectorAll('[data-giant-id]')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Adji Bousso Dieng' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Search Giants'), { target: { value: 'Subliminal' } });
    expect(container.querySelectorAll('[data-giant-id]')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Owain Evans' })).toBeTruthy();
  });

  it('opens a deep-dive spotlight profile on click and returns cleanly', () => {
    render(<GiantsDirectory />);

    fireEvent.click(screen.getByRole('button', { name: /Open deep-dive profile for Zhenda Xie/i }));
    expect(screen.getByRole('heading', { name: 'Zhenda Xie' })).toBeTruthy();
    expect(screen.getByText('Per-Model Contributions')).toBeTruthy();
    expect(screen.getByText('The Keeper of the Four-Stream Lock.')).toBeTruthy();
    expect(window.location.search).toContain('giant=zhenda-xie');

    fireEvent.click(screen.getByRole('button', { name: /Back to All 14 Giants/i }));
    expect(screen.getByRole('button', { name: 'All Models (14)' })).toBeTruthy();
    expect(window.location.search).toBe('');
  });

  it('switches to 32 Open-Source Credits view, filters by category/search, and jumps to linked profiles', () => {
    const { container } = render(<GiantsDirectory />);
    fireEvent.click(screen.getByRole('tab', { name: /32 Open-Source Credits/i }));
    expect(container.querySelectorAll('[data-credit-id]')).toHaveLength(32);
    expect(window.location.search).toContain('view=credits');

    fireEvent.click(screen.getByRole('button', { name: 'Training software' }));
    expect(screen.getByRole('heading', { name: /Flash Linear Attention/i })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /When2Call/i })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Everything' }));
    fireEvent.change(screen.getByLabelText('Search open-source credits'), { target: { value: 'When2Call' } });
    expect(container.querySelectorAll('[data-credit-id]')).toHaveLength(1);
    expect(screen.getByText(/48\.3% across all 3,652 questions/i)).toBeTruthy();
  });

  it('renders rich text (bold/italic/code), integrity notes, background, and 7-arm hypotheses without raw markdown', () => {
    window.history.replaceState(null, '', '/giants?giant=matthew-korpman');
    const { container } = render(<GiantsDirectory />);
    expect(window.location.search).toContain('giant=matthew-korpman');
    expect(screen.getByRole('heading', { name: 'Matthew Korpman' })).toBeTruthy();
    expect(screen.getByText(/Scientific Integrity & Independent Audit Control/i)).toBeTruthy();
    expect(screen.getByText(/Pre-Registered Architecture Predictions \(Hargrave\)/i)).toBeTruthy();
    expect(container.querySelectorAll('.gd-hyp-table tbody tr')).toHaveLength(7);
    expect(container.querySelectorAll('strong').length).toBeGreaterThan(2);
    expect(container.querySelectorAll('em').length).toBeGreaterThanOrEqual(1);
    expect(container.querySelectorAll('code.gd-inline-code').length).toBeGreaterThan(2);
    expect(container.textContent).not.toMatch(/\*\*[^*]+\*\*/);
    expect(container.textContent).not.toMatch(/`[^`]+`/);
  });

  it('preserves incoming ?model=hargrave and ?view=credits query params after hydration mount', () => {
    window.history.replaceState(null, '', '/giants?model=hargrave');
    const { unmount } = render(<GiantsDirectory />);
    expect(window.location.search).toContain('model=hargrave');
    expect(screen.getByRole('button', { name: 'Hargrave (14)' }).getAttribute('aria-pressed')).toBe('true');
    unmount();

    window.history.replaceState(null, '', '/giants?view=credits');
    const { container } = render(<GiantsDirectory />);
    expect(window.location.search).toContain('view=credits');
    expect(container.querySelectorAll('[data-credit-id]')).toHaveLength(32);
  });
});
