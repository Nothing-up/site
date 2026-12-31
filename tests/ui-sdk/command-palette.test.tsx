import { describe, expect, it, vi } from 'vitest';
import { GAMES } from '@nothingup/games/registry';
import factionRegistry from '@/data/faction-registry.json';
import museum from '@/data/museum.json';
import { PACK } from '@/lib/pressPack';
import { RECORD_PAGES, recordHref } from '@/lib/records';

vi.mock('@/lib/go', () => ({ go: vi.fn() }));

import { DESTINATIONS, destKey, filterDestinations, reachDestinations } from '@/components/palette/CommandPaletteInner';

describe('CommandPalette destinations', () => {
  it('assigns a unique destKey to every static destination', () => {
    const seen = new Map<string, number>();
    const dupes: string[] = [];
    for (const d of DESTINATIONS) {
      const k = destKey(d);
      const count = (seen.get(k) ?? 0) + 1;
      seen.set(k, count);
      if (count > 1) dupes.push(k);
    }
    expect(dupes).toEqual([]);
  });

  it('has no duplicate (group, href) pairs in static destinations', () => {
    const seen = new Set<string>();
    const dupes: string[] = [];
    for (const d of DESTINATIONS) {
      const pair = `${d.group}:${d.href}`;
      if (seen.has(pair)) dupes.push(pair);
      seen.add(pair);
    }
    expect(dupes).toEqual([]);
  });

  it('includes all homepage doors, standalone pages, and data-driven sections', () => {
    const hrefs = new Set(DESTINATIONS.map((d) => d.href));

    // Homepage role doors & standalone public pages
    for (const required of [
      '/',
      '/purpose#charter',
      '/new-here',
      '/press',
      '/press/media',
      '/factory',
      '/library',
      '/library/sources',
      '/library/held-out',
      '/library/discoveries',
      '/library/museum',
      '/library/museum/lenders',
      '/post-training',
      '/universities',
      '/partners/compute',
      '/partner',
      '/login',
      '/market',
      '/market/regulated',
      '/countries',
      '/countries/directory',
      '/countries/calendar',
      '/open-source',
      '/play',
      '/kb',
      '/decisions',
      '/licensing',
      '/settings',
      '/settings/keys',
      '/settings/privacy',
      '/book',
      '/book/read',
      '/models',
      '/models/ned-kelly',
      '/models/ned-kelly/leaderboard',
      '/models/ned-kelly/field-manual',
      '/models/ostrom',
      '/models/ostrom?tab=leaderboard#sub-1b',
      '/giants',
      '/try',
      '/settings/mcp',
      '/settings/mcp/test',
      '/library/english',
      '/library/knowledge',
      '/library/skills',
      '/library/conversation',
      '/library/character',
      '/library/irish',
    ]) {
      expect(hrefs.has(required), `missing destination ${required}`).toBe(true);
    }

    // Dead private destinations are never listed
    for (const dead of ['/bet', '/carving', '/admin/settings', '/shipyard', '/expeditions', '/ships/100m']) {
      expect(hrefs.has(dead), `unexpected private destination ${dead}`).toBe(false);
    }

    // All active games from registry (Drake's World is retired; Sovereign Australia moved to /play/sovereign-australia)
    for (const g of GAMES.filter((g) => g.id !== 'drake')) {
      const expectedHref = g.id === 'masaq-risk' ? '/play/sovereign-australia' : g.href;
      expect(hrefs.has(expectedHref), `missing game ${expectedHref}`).toBe(true);
    }
    expect(hrefs.has('/play/drake')).toBe(false);
    expect(hrefs.has('/play/masaq-risk')).toBe(false);

    // All Press Pack v2.0 dossiers
    for (const c of PACK.cards) {
      expect(hrefs.has(c.href), `missing press card ${c.href}`).toBe(true);
    }

    // The record's own page
    for (const r of RECORD_PAGES) {
      expect(hrefs.has(recordHref(r.id)), `missing record ${r.id}`).toBe(true);
    }

    // All Museum wings and exhibits under /library/museum
    for (const key of Object.keys((museum as { wings: Record<string, string> }).wings)) {
      expect(hrefs.has(`/library/museum/wings/${key}`), `missing museum wing ${key}`).toBe(true);
    }
    for (const key of Object.keys((museum as { exhibits: Record<string, string> }).exhibits)) {
      expect(hrefs.has(`/library/museum/exhibits/${key}`), `missing museum exhibit ${key}`).toBe(true);
    }

    // All countries in faction-registry.json
    for (const f of (factionRegistry as { factions: { country: string }[] }).factions) {
      expect(hrefs.has(`/countries/${f.country}/labs`), `missing country ${f.country}`).toBe(true);
    }

    expect(hrefs.has('/muse')).toBe(false);
    expect(hrefs.has('/writings')).toBe(false);
    expect(hrefs.has('/library/lab')).toBe(false);
    expect(hrefs.has('/press/desk')).toBe(false);
    expect(hrefs.has('/press/insights')).toBe(false);
    expect(hrefs.has('/press/media')).toBe(true);
  });

  it('hides searchOnly destinations on an empty query and surfaces them when searched', () => {
    const empty = filterDestinations(DESTINATIONS, '');
    expect(empty.every((d) => !d.searchOnly)).toBe(true);

    // Registry country (searchOnly) ranks first on exact match
    const germany = filterDestinations(DESTINATIONS, 'Germany');
    expect(germany[0]?.href).toBe('/countries/de/labs');

    // Museum exhibit (searchOnly) is findable
    const mabo = filterDestinations(DESTINATIONS, 'Mabo');
    expect(mabo.some((d) => d.href === '/library/museum/exhibits/mabo-papers')).toBe(true);

    // Local Factory keywords find /factory/local; Models live under /models
    const mlx = filterDestinations(DESTINATIONS, 'mlx');
    expect(mlx.some((d) => d.href === '/factory/local')).toBe(true);
    const models = filterDestinations(DESTINATIONS, 'ned kelly');
    expect(models.some((d) => d.href === '/models/ned-kelly')).toBe(true);
    const giants = filterDestinations(DESTINATIONS, 'giants');
    expect(giants.some((d) => d.href === '/giants')).toBe(true);
  });

  it('produces unique destKey values when one house has multiple flagships', () => {
    const reach = reachDestinations({
      labs: [
        {
          key: 'meta',
          name: 'Meta AI',
          country: 'us',
          country_name: 'United States',
          flagship: ['Llama 3', 'Llama 4'],
        },
      ],
      models: [],
    });
    const keys = reach.map(destKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
