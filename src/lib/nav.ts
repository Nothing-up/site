// The one place the site's navigation is defined: the two ways in (the header), the tabs each
// section shows under it, and the rule for which one is active. The header, every island and the
// static pages read this file, so a section's tabs cannot drift from page to page (UI.md,
// "Navigation"). Pure logic only: no DOM, no React.

import { PUBLIC_EDITION } from './edition';

export type MainKey = 'places' | 'factory' | 'library' | 'countries' | 'book' | 'leaderboard' | 'newhere' | 'culture' | 'expeditions';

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
    key: 'factory', label: 'Factory', href: '/factory',
    title: 'build and train models locally or on sovereign GPUs',
    match: ['/factory', '/ends-of-invention/factory'],
  },
  {
    key: 'library', label: 'Library', href: '/library',
    title: 'every book and source the models read, by language and licence',
    match: ['/library', '/shelves'],
  },
  {
    key: 'countries', label: 'Countries', href: '/countries',
    title: 'countries, AI labs, open-source collectives and the compute market',
    match: ['/countries', '/open-source', '/market', '/labs', '/orbitals', '/harbours', '/harbors', '/masaq', '/foreign'],
  },
  { key: 'book', label: 'Book', href: '/book', title: 'the book: read it, download it, send it to a Kindle', match: ['/book'] },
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
  ['/countries', 'Countries & Labs'],
  ['/open-source', 'Open source'],
  ['/market', 'The compute market'],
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
  return {
    key: 'countries',
    label: 'Countries',
    items: [
      { key: 'countries', label: 'Countries', href: '/countries', active: true },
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
  if (at(p, '/shipyard') || at(p, '/countries') || at(p, '/open-source') || at(p, '/market') || at(p, '/orbitals') || at(p, '/harbours') || at(p, '/harbors') || at(p, '/ships')
    || at(p, '/sizes') || at(p, '/classes') || at(p, '/rung') || at(p, '/foreign') || at(p, '/labs')) return placesSection(p);
  if (at(p, '/expeditions') || at(p, '/voyages')) return null;
  return null;
}

