// Single declarative table of retired URL 301 redirects (used by Astro dev middleware and synced with public/_redirects).
export const EXACT_REDIRECTS = {
  '/muse': '/settings/privacy',
  '/provider-chamber': '/partners/compute',
  '/orbitals': '/',
  '/orbitals/network': '/press/desk',
  '/orbitals/network/desk': '/press/desk',
  '/orbitals/masaq/network': '/press/desk',
  '/orbitals/masaq/network/desk': '/press/desk',
  '/library/lab': '/library',
  '/mcp-playground': '/settings/mcp/test',
  // the old Ned Kelly class (400k, 7m) and its in-browser runner, retired 18 December 2026: Ned Kelly is the 100M now
  '/ned-kelly': '/factory/models/ned-kelly',
  // Experiments folded into the runs it decides (18 December 2026): its screens sit under Screen first, and the
  // 100M pre-flight report moved beside Ned Kelly
  '/factory/experiments': '/factory/scratch?screen=1',
  '/factory/experiments/100m': '/factory/models/ned-kelly/bake-off',
  // one record from 18 December 2026, MCP tool calling: the smallest-tool-caller record became it, the other four went
  '/leaderboard/records': '/leaderboard',
  '/leaderboard/records/smallest-tool-caller': '/leaderboard/records/mcp-tool-caller',
  '/leaderboard/records/speaks-australian': '/leaderboard',
  '/leaderboard/records/smallest-reasoner': '/leaderboard',
  '/leaderboard/records/child-safe': '/leaderboard',
  '/leaderboard/records/transparent-on-evil': '/leaderboard',
  '/ships/7m': '/press/models',
  '/ships/400k': '/press/models',
  '/new-here/warfare': '/book',
  '/orbitals/network/writings': '/book',
  '/orbitals/masaq/network/writings': '/book',
  '/orbitals/masaq/press': '/press/insights',
  '/orbitals/masaq/countries': '/countries/directory',
  '/orbitals/masaq/factions': '/countries/directory',
};

/** Ordered from most specific to least specific prefix. */
export const PREFIX_REDIRECTS = [
  ['/sleeper-service/discoveries', '/library/discoveries'],
  ['/discoveries', '/library/discoveries'],
  ['/sleeper-service', '/library/museum'],
  ['/orbitals/sleeper-service', '/library/museum'],
  ['/writings', '/book', true],
  // our ships' own leaderboard pages (18 December 2026): Ned Kelly 100M is the only one of ours on the board
  ['/leaderboard/thorp', '/leaderboard', true],
  ['/orbitals/hub', '/open-source'],
  ['/orbitals/masaq/hub', '/open-source'],
  ['/orbitals/masaq/market', '/market'],
  ['/orbitals/masaq', '/countries'],
  ['/orbitals/masaq-reach', '/countries'],
  ['/masaq', '/countries'],
];

export function resolveRedirect(rawPath) {
  const p = rawPath.replace(/\/+$/, '') || '/';
  if (p in EXACT_REDIRECTS) return EXACT_REDIRECTS[p];
  for (const [from, to, collapse] of PREFIX_REDIRECTS) {
    if (p === from || p.startsWith(from + '/')) {
      return collapse ? to : to + p.slice(from.length);
    }
  }
  return null;
}

export function retiredRedirectPlugin() {
  return {
    name: 'retired-orbital-redirects',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) return next();
        const [rawPath, qs] = req.url.split('?');
        const target = resolveRedirect(rawPath);
        if (target) {
          res.statusCode = 301;
          res.setHeader('Location', target + (qs ? `${target.includes('?') ? '&' : '?'}${qs}` : ''));
          res.end();
          return;
        }
        next();
      });
    },
  };
}
