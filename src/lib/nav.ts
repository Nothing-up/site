// The one place the site's navigation is defined: the two ways in (the header), the tabs each
// section shows under it, and the rule for which one is active. The header, every island and the
// static pages read this file, so a section's tabs cannot drift from page to page (UI.md,
// "Navigation"). Pure logic only: no DOM, no React.

import { PUBLIC_EDITION } from './edition';

export type MainKey = 'places' | 'newhere' | 'book' | 'culture' | 'expeditions' | 'leaderboard' | 'library';

export interface MainTab {
  key: MainKey;
  label: string;
  href: string;
  title: string;
  /** The path prefixes that open this way in. The header's script uses it when an island pushes a
   *  new address without a page load. */
  match: string[];
}

export interface TabItem {
  key: string;
  label: string;
  href?: string;
  active: boolean;
  title?: string;
  hidden?: boolean;
  data?: Record<string, string>;
}

export interface SectionNav {
  key: MainKey;
  label: string;
  items: TabItem[];
}

// The ways in (2 December, the UI audit's fix 4: with only Home and Leaderboard, Home stayed lit on every page and
// everything else hid behind a card flip, a crumb menu or ⌘K). The first tab whose `match` holds the address is lit;
// an address no tab claims lights Home, which therefore claims nothing itself. New here holds the Training, the
// Culture's homage (a tab of the New here page) and, on the dashboard, Ends of Invention and its views, which sit
// under New here in the crumbs; the Culture holds its places and the Library, which is the Information Network's.
export const MAIN_TABS: MainTab[] = [
  {
    key: 'places', label: 'Home', href: '/',
    title: 'the home: the Charter, the Factory and the Library',
    match: [],
  },
  {
    key: 'newhere', label: 'New here', href: '/new-here',
    title: 'where to start: the course, your country and building your own in the Factory',
    match: ['/new-here', '/factory', '/ends-of-invention', '/ships', '/sizes', '/classes', '/rung', '/shipyard', '/expeditions', '/voyages', '/discoveries'],
  },
  { key: 'book', label: 'Book', href: '/book', title: 'the book: read it, download it, send it to a Kindle', match: ['/book'] },
  {
    key: 'culture', label: 'Culture', href: '/orbitals/masaq',
    title: 'the Culture\'s places: Masaq\' Reach, the Hub, the compute market and Sleeper Service',
    match: ['/orbitals', '/harbours', '/harbors', '/masaq', '/labs', '/foreign', '/library', '/shelves', '/sleeper-service'],
  },
  { key: 'leaderboard', label: 'Leaderboard', href: '/leaderboard', title: 'the Ned Kelly world records', match: ['/leaderboard'] },
];

/** Every place, for the site footer (2 December, the UI audit's fix 4), in the order a newcomer meets them. Ends of
 *  Invention is the dashboard's only (lib/edition.ts leaves it out of the public site). */
export const FOOTER_PLACES: readonly [string, string][] = [
  ['/purpose', 'The Charter'],
  ['/factory', 'The Factory'],
  ['/new-here', 'New here'],
  ['/new-here/training', 'The Training'],
  ['/book', 'The book'],
  ['/new-here/culture', 'The Culture'],
  ['/orbitals/masaq', "Masaq' Reach"],
  ['/orbitals/hub', 'The Hub'],
  ['/orbitals/masaq/market', 'The compute market'],
  ['/library', 'The Library'],
  ['/sleeper-service', 'Sleeper Service'],
  ['/leaderboard', 'Leaderboard'],
  ['/press', 'Press pack'],
  ['/press/desk', 'Press desk'],
  ['/writings', 'Writings'],
  ...(PUBLIC_EDITION ? [] : [['/ends-of-invention', 'The Yard'] as [string, string]]),
];

/** A path as the router reads it: no query, no leading hash, no trailing slash. */
export const navPath = (path: string): string => {
  let p = String(path || '/').split('?')[0];
  if (p.startsWith('#')) p = p.slice(1);
  if (!p.startsWith('/')) p = '/' + p;
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p || '/';
};

/** The branch a Library address names: `/library/ogden` opens Ogden, `/library` is the branches'
 *  own page. The old `/shelves` address answers the same way. */
export const libraryBranchOf = (path: string): string | null => {
  const m = /^\/(?:library|shelves)\/([^/]+)$/.exec(navPath(path));
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return m[1];
  }
};

/** One branch's own address. A branch key is a slug already; encode so a custom key with a space or
 *  a slash still lands on its page. */
export const libraryBranchHref = (key: string): string => `/library/${encodeURIComponent(key)}`;

/** True for the base address itself or anything below it. */
const at = (p: string, base: string): boolean => p === base || p.startsWith(base + '/');

/** The header tab a path belongs to. Pages outside the two ways in (a bet, a chat) stay on Home, where
 *  they are reached from. The Liberty Machine is Ends of Invention's, so it lights Home and is reached from the
 *  yard's card and crumb (12 November, Justin: "liberty machine link should be removed from the top right
 *  navigation. It's navigable via the demiton orbital"). */
export function mainTabFor(path: string): MainKey {
  const p = navPath(path);
  // the same rule as the header's script (Layout.astro): the first tab that claims the address, else Home
  return MAIN_TABS.find((t) => t.match.some((m) => at(p, m)))?.key ?? 'places';
}

const placesSection = (p: string): SectionNav => {
  // The home is one page of three cards, so it shows no section row. The Culture is one page of four
  // cards; its places are switched from the Culture crumb, not from a row of tabs. The shipyard and the
  // labs are inside the places, not ways in of their own.
  return {
    key: 'places',
    label: 'Culture',
    items: [
      { key: 'culture', label: 'Culture', href: '/orbitals/masaq', active: true },
    ],
  };
};

/** The tabs a page shows under the header, or null when the section is one page (Leaderboard,
 *  Library) and has nothing to switch between. The same function serves the islands and the static
 *  pages, so a page cannot forget its section's row. The Liberty Machine and the Expeditions return
 *  null: their crumb's menu is the navigation (12 November). */
export function sectionNavFor(path: string): SectionNav | null {
  const p = navPath(path);
  if (p === '/') return null;  // the home is the three cards; it has no section row
  if (at(p, '/shipyard') || at(p, '/orbitals') || at(p, '/harbours') || at(p, '/harbors') || at(p, '/ships')
    || at(p, '/sizes') || at(p, '/classes') || at(p, '/rung') || at(p, '/foreign') || at(p, '/labs')) return placesSection(p);
  if (at(p, '/ends-of-invention/liberty-machine') || at(p, '/governance') || at(p, '/vsm')) return null;
  if (at(p, '/expeditions') || at(p, '/voyages')) return null;
  return null;
}

/** The Liberty Machine's own pages: the overview (the five cards) and one page a system. The old addresses answer:
 *  /ends-of-invention/liberty-machine/control is S3's, /ends-of-invention/liberty-machine/acquisition S1's, and /governance the Liberty Machine's. */
export const LIBERTY_MACHINE_SYSTEMS: { key: 's1' | 's2' | 's3' | 's4' | 's5'; label: string; name: string }[] = [
  { key: 's1', label: 'S1', name: 'Operations' },
  { key: 's2', label: 'S2', name: 'Coordination' },
  { key: 's3', label: 'S3', name: 'Control' },
  { key: 's4', label: 'S4', name: 'Intelligence' },
  { key: 's5', label: 'S5', name: 'Policy' },
];

/** The systems whose address is a word, not their S-number: S1 is Operations (12 November, Justin: "this url ...
 *  should not be s1 but rather ... operations") and S5 is Policy (13 November, Justin chose /policy for the page that
 *  leads with feedback). S2 to S4 keep their number. */
export const LIBERTY_MACHINE_SLUG: Partial<Record<'s1' | 's2' | 's3' | 's4' | 's5', string>> = { s1: 'operations', s5: 'policy' };

/** One system's address. */
export const libertyMachineHref = (key: string): string =>
  `/ends-of-invention/liberty-machine/${LIBERTY_MACHINE_SLUG[key as 's1'] || key}`;

/** The system a segment after the machine names: its word (operations, policy), an old alias (acquisition is
 *  S1's, control S3's) or its S-number; null for none. */
export const libertyMachineKeyOf = (seg: string): 's1' | 's2' | 's3' | 's4' | 's5' | null => {
  if (seg === 'operations' || seg === 'acquisition') return 's1';
  if (seg === 'control') return 's3';
  if (seg === 'policy') return 's5';
  if (/^s[1-5]$/.test(seg)) return seg as 's1' | 's2' | 's3' | 's4' | 's5';
  return null;
};

export const libertyMachineSystemOf = (path: string): 's1' | 's2' | 's3' | 's4' | 's5' | null => {
  // both addresses are read: /liberty-machine (12 November, Justin's own) and the Ends of Invention alias
  // /ends-of-invention/liberty-machine. The segment after the machine names the system, so a prefix
  // can be added or moved without a regular expression that a replacement can break.
  let p = navPath(path);
  for (const prefix of ['/governance', '/vsm', '/ends-of-invention/liberty-machine']) {
    if (p === prefix || p.startsWith(prefix + '/')) {
      p = '/liberty-machine' + p.slice(prefix.length);
      break;
    }
  }
  const parts = p.split('/').filter(Boolean);
  if (parts[0] !== 'liberty-machine') return null;
  return libertyMachineKeyOf(parts[1] || '');
};

