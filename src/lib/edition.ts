// Public-only edition configuration for nothingup-site.
// Constant-folded by Vite/Rolldown so private operator branches are stripped from client bundles.
// Pure: no DOM, no React.

export const PUBLIC_EDITION = true as const;

export type Mode = 'internet' | 'local';
export const MODE: Mode = 'internet';
export const DEPLOYMENT_MODE: Mode = 'internet';
export const siteMode = 'internet' as const;
export const isInternet = true as const;
export const isLocal = false as const;

/** Every address the public site leaves out: a prefix covers itself and everything below it. Old aliases are
 *  listed too, since each one forwards into Ends of Invention or the settings. */
export const PRIVATE_PREFIXES: readonly string[] = [
  // Ends of Invention, our own orbital, and its two berths (at their orbital addresses and the old harbour ones).
  '/demiton',
  '/orbitals/demiton',
  '/orbitals/ends-of-invention',
  '/orbitals/schimint',
  '/orbitals/vavatch-end',
  '/harbours/demiton',
  '/harbours/ends-of-invention',
  '/harbours/schimint',
  '/harbours/vavatch-end',
  '/harbours/phaleron',
  '/harbours/piraeus',
  // the Reach's old discoveries address (discoveries now live publicly under /library/discoveries)
  '/orbitals/masaq/discoveries',
  '/sleeper-service/discoveries',
  // Ends of Invention's views at their own addresses: the shipyard, the expeditions and queue.
  '/shipyard',
  '/shelves',
  '/expeditions',
  '/voyages',
  // our fleet: every ship and class, and the old class addresses that forward to them
  '/ships',
  '/sizes',
  '/classes',
  '/rung',
  // the Liberty Machine's old flat addresses
  '/liberty-machine',
  '/vsm',
  '/governance',
  // the old Discoveries addresses
  '/discoveries',
  // the $100 bet: our fleet's own numbers
  '/bet',
  // operator-only LMS reviewer desk
  '/lms',
  // Local operator infrastructure console
  '/admin',
  // Legacy local operator sub-paths under /settings
  '/settings/server',
  '/settings/storage',
  '/settings/store',
  '/settings/cost',
  '/settings/switches',
  '/settings/chat',
  // the carving's pattern sheet
  '/carving',
  // working parts catalogue
  '/components',
];

/** Addresses the public site leaves out that are not one prefix.
 *  Written as source strings so the layout's inline link guard can rebuild them in the browser. */
export const PRIVATE_PATTERNS: readonly string[] = [
  '^/ends-of-invention(?:/(?!factory(?:/|$)).*)?$',
  '^/(?:countries|orbitals/masaq|masaq|labs)/[a-z]{2,3}/education$',
];
const PRIVATE_RES = PRIVATE_PATTERNS.map((s) => new RegExp(s));

const clean = (path: string): string => {
  let p = String(path || '/').split(/[?#]/)[0];
  if (!p.startsWith('/')) p = '/' + p;
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p || '/';
};

/** True for an address the public site leaves out. */
export const isPrivatePath = (path: string): boolean => {
  const p = clean(path);
  return PRIVATE_PREFIXES.some((base) => p === base || p.startsWith(base + '/')) || PRIVATE_RES.some((re) => re.test(p));
};

/** True for an address this build does not have. */
export const hiddenHere = (path: string): boolean => isPrivatePath(path);
