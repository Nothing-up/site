// Breadcrumb trail contract tests: route coverage across frontend/src/pages, broken-branch regressions,
// menu-link integrity, and PUBLIC_EDITION privacy guarantees. `node --test 'tests/public/crumbs.test.ts'`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { register } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const frontendRoot = resolve(here, '../..');
const gamesRegistryUrl = pathToFileURL(resolve(frontendRoot, 'packages/games/src/registry.ts')).href;

// Resolve Vite/TS extensionless relative imports, JSON imports, and the @thorp/games/registry workspace alias under plain Node.
register(
  'data:text/javascript,' +
    encodeURIComponent(`
      import { existsSync, readFileSync } from 'node:fs';
      import { fileURLToPath } from 'node:url';
      const GAMES_URL = ${JSON.stringify(gamesRegistryUrl)};
      export async function resolve(spec, ctx, next) {
        if (spec === '@thorp/games/registry') return { url: GAMES_URL, shortCircuit: true };
        if ((spec.startsWith('./') || spec.startsWith('../')) && !/\\.[a-z]+$/i.test(spec)) {
          const tsUrl = new URL(spec + '.ts', ctx.parentURL);
          if (existsSync(fileURLToPath(tsUrl))) return { url: tsUrl.href, shortCircuit: true };
        }
        return next(spec, ctx);
      }
      export async function load(url, ctx, next) {
        if (url.endsWith('.json')) {
          return { format: 'module', source: 'export default ' + readFileSync(fileURLToPath(url), 'utf8') + ';', shortCircuit: true };
        }
        return next(url, ctx);
      }
    `),
);

const { crumbsFor } = await import('../../src/lib/crumbs.ts');
const { isPrivatePath } = await import('../../src/lib/edition.ts');

function walkPages(dir: string): string[] {
  const out: string[] = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkPages(p));
    else if (ent.name.endsWith('.astro')) out.push(p);
  }
  return out;
}

function staticRouteOf(file: string, pagesDir: string): string | null {
  const rel = relative(pagesDir, file).replace(/\\/g, '/');
  if (rel.includes('[')) return null; // dynamic route tested via sample paths below
  let route = '/' + rel.replace(/\.astro$/, '');
  route = route.replace(/\/index$/, '') || '/';
  return route;
}

const NO_TRAIL_ALLOWLIST = new Set(['/', '/404']);

test('every static Astro page outside the allowlist resolves to a valid breadcrumb trail', () => {
  const pagesDir = resolve(frontendRoot, 'src/pages');
  const routes = walkPages(pagesDir)
    .map((f) => staticRouteOf(f, pagesDir))
    .filter((r): r is string => r !== null)
    .sort();

  assert.ok(routes.length > 30, `expected >30 static routes, found ${routes.length}`);

  for (const route of routes) {
    if (NO_TRAIL_ALLOWLIST.has(route)) continue;
    const trail = crumbsFor(route, false);
    assert.ok(trail.length >= 2, `static route ${route} returned empty/short trail: ${JSON.stringify(trail)}`);
    assert.equal(trail[0].href, '/', `trail for ${route} should start at Home`);
    for (let i = 1; i < trail.length; i++) {
      assert.notEqual(
        `${trail[i - 1].label}|${trail[i - 1].href}`,
        `${trail[i].label}|${trail[i].href}`,
        `duplicate consecutive crumb on ${route}: ${JSON.stringify(trail)}`,
      );
    }
  }
});

test('every dropdown menu href resolves to a valid trail with no broken fallbacks', () => {
  const sampleRoutes = [
    '/countries',
    '/countries/au/models',
    '/countries/au/labs',
    '/open-source',
    '/market',
    '/factory',
    '/models',
    '/models/ned-kelly',
    '/models/ned-kelly/leaderboard',
    '/models/hargrave',
    '/giants',
    '/press',
    '/press/desk',
    '/press/insights',
    '/library/museum',
    '/library/discoveries',
    '/sleeper-service',
    '/ends-of-invention',
    '/expeditions',
    '/library',
    '/new-here',
    '/play',
  ];
  const seenMenuHrefs = new Set<string>();
  for (const r of sampleRoutes) {
    for (const c of crumbsFor(r, false)) {
      for (const m of c.menu || []) seenMenuHrefs.add(m.href);
    }
  }
  assert.ok(seenMenuHrefs.size > 40, `expected >40 menu links, found ${seenMenuHrefs.size}`);
  for (const href of seenMenuHrefs) {
    const trail = crumbsFor(href, false);
    assert.ok(trail.length >= 2, `menu link ${href} has no trail`);
    const last = trail[trail.length - 1];
    assert.notEqual(last.href, '/', `menu link ${href} collapsed to Home`);
  }
});

test('regressions: Countries, Open source, Market, Spain, New here, Library, and Games trails', () => {
  // /countries/vendors (and legacy /orbitals/masaq/vendors) keeps Countries + section switcher
  const vendors = crumbsFor('/countries/vendors', false);
  assert.deepEqual(
    vendors.map((c) => c.label),
    ['Home', 'Countries', 'The layer above'],
  );
  assert.ok(vendors[2].menu?.length, 'vendors crumb should carry reachSections menu');

  // Standalone Factory (/factory defaults to Train from scratch; /factory/local is Run locally)
  assert.deepEqual(
    crumbsFor('/factory', false).map((c) => c.label),
    ['Home', 'The Factory', 'Train from scratch'],
  );
  assert.deepEqual(
    crumbsFor('/factory/local', false).map((c) => c.label),
    ['Home', 'The Factory', 'Run locally'],
  );
  assert.deepEqual(
    crumbsFor('/models', false).map((c) => c.label),
    ['Home', 'Models'],
  );
  assert.deepEqual(
    crumbsFor('/models/ned-kelly', false).map((c) => c.label),
    ['Home', 'Models', 'Ned Kelly 100M'],
  );
  assert.deepEqual(
    crumbsFor('/models/ned-kelly/leaderboard', false).map((c) => c.label),
    ['Home', 'Models', 'Ned Kelly 100M', 'Leaderboard'],
  );
  assert.deepEqual(
    crumbsFor('/models/ned-kelly/giants', false).map((c) => c.label),
    ['Home', 'Models', 'Ned Kelly 100M', 'Shoulders of giants'],
  );
  assert.deepEqual(
    crumbsFor('/models/hargrave', false).map((c) => c.label),
    ['Home', 'Models', 'Hargrave 333M'],
  );
  assert.deepEqual(
    crumbsFor('/giants', false).map((c) => c.label),
    ['Home', 'Giants'],
  );
  assert.deepEqual(
    crumbsFor('/leaderboard', false).map((c) => c.label),
    ['Home', 'Models', 'Ned Kelly 100M', 'Leaderboard'],
  );
  assert.deepEqual(
    crumbsFor('/factory/models/ned-kelly/giants', false).map((c) => c.label),
    ['Home', 'Models', 'Ned Kelly 100M', 'Shoulders of giants'],
  );
  assert.deepEqual(
    crumbsFor('/factory/scratch', false).map((c) => c.label),
    ['Home', 'The Factory', 'Train from scratch'],
  );
  assert.deepEqual(
    crumbsFor('/factory/inference', false).map((c) => c.label),
    ['Home', 'The Factory', 'Inference'],
  );
  assert.deepEqual(
    crumbsFor('/ends-of-invention/factory', true).map((c) => c.label),
    ['Home', 'The Factory', 'Run locally'],
  );
  // Standalone Press, Press Desk, Writings, and Library (Information Network retired)
  assert.deepEqual(
    crumbsFor('/press', false).map((c) => c.label),
    ['Home', 'Press'],
  );
  assert.deepEqual(
    crumbsFor('/press/desk', false).map((c) => c.label),
    ['Home', 'Press', 'The press desk'],
  );
  assert.deepEqual(
    crumbsFor('/writings', false).map((c) => c.label),
    ['Home', 'The book'],
  );
  assert.deepEqual(
    crumbsFor('/library', false).map((c) => c.label),
    ['Home', 'Library'],
  );
  // Legacy /orbitals/masaq/network/desk resolves to Press Desk, not a Lab/House
  const netDesk = crumbsFor('/orbitals/masaq/network/desk', false);
  assert.deepEqual(
    netDesk.map((c) => c.label),
    ['Home', 'Press', 'The press desk'],
  );

  // /countries/au/education (and legacy /orbitals/masaq/au/education) is a country tab, not a Lab
  const edu = crumbsFor('/countries/au/education', false);
  assert.deepEqual(
    edu.map((c) => c.label),
    ['Home', 'Countries', 'Australia', 'Universities & schools'],
  );

  // /market (and legacy /orbitals/masaq/market) resolves cleanly with switcher menu
  const market = crumbsFor('/market', false);
  assert.deepEqual(
    market.map((c) => c.label),
    ['Home', 'Compute market'],
  );
  assert.ok(market[1].menu?.length, 'Compute market crumb should carry switcher menu');

  // Legacy /orbitals/masaq-reach resolves cleanly to Home › Countries
  const alias = crumbsFor('/orbitals/masaq-reach', false);
  assert.deepEqual(
    alias.map((c) => c.label),
    ['Home', 'Countries'],
  );

  // /countries/au/models mirrors URL with country switcher then section switcher, and Spain is in countryMenu
  const auModels = crumbsFor('/countries/au/models', false);
  assert.deepEqual(
    auModels.map((c) => c.label),
    ['Home', 'Countries', 'Australia', 'Models'],
  );
  assert.ok(
    auModels[2].menu?.some((m) => m.href === '/countries/es/models' && m.label === 'Spain'),
    'Spain should be selectable from countryMenu',
  );
  assert.ok(
    auModels[3].menu?.some((m) => m.href === '/countries/au/research'),
    'Models crumb should open reachSections for Australia',
  );

  // /new-here/training/nature preserves the act segment
  const nature = crumbsFor('/new-here/training/nature', false);
  assert.deepEqual(
    nature.map((c) => c.label),
    ['Home', 'New here', 'Training', 'The nature of a model'],
  );

  // Library and Games crumbs provide quick-switcher menus
  const libWing = crumbsFor('/library/wings/evil', false);
  const libCrumb = libWing.find((c) => c.label === 'Library');
  assert.ok(libCrumb?.menu?.some((m) => m.href === '/library/sources'), 'Library crumb should have quick-switch menu');
  assert.ok(libCrumb?.menu?.some((m) => m.href === '/library/museum'), 'Library crumb should include Museum');
  assert.ok(libCrumb?.menu?.some((m) => m.href === '/library/discoveries'), 'Library crumb should include Discoveries');

  // Museum lives under Library (and legacy /sleeper-service maps there too)
  assert.deepEqual(
    crumbsFor('/library/museum', false).map((c) => c.label),
    ['Home', 'Library', 'Museum'],
  );
  assert.deepEqual(
    crumbsFor('/library/museum/lenders', false).map((c) => c.label),
    ['Home', 'Library', 'Museum', 'The Lenders room'],
  );
  assert.deepEqual(
    crumbsFor('/sleeper-service', false).map((c) => c.label),
    ['Home', 'Library', 'Museum'],
  );

  const game = crumbsFor('/play/drake', false);
  const gamesCrumb = game.find((c) => c.label === 'Games');
  assert.ok(gamesCrumb?.menu?.some((m) => m.href === '/play/rock-giant'), 'Games crumb should have quick-switch menu');
});

test('PUBLIC_EDITION never leaks private paths in crumbs or dropdown menus', () => {
  const privateSamples = [
    '/ends-of-invention',
    '/ends-of-invention/liberty-machine',
    '/ends-of-invention/factory-x',
    '/admin/settings',
    '/countries/au/education',
    '/orbitals/masaq/au/education',
    '/sleeper-service/discoveries',
    '/ships/7m',
  ];
  for (const p of privateSamples) {
    assert.deepEqual(crumbsFor(p, true), [], `private path ${p} should have no trail in public edition`);
  }

  const publicSamples = [
    '/models',
    '/models/ned-kelly',
    '/models/ned-kelly/leaderboard',
    '/models/ned-kelly/checkpoints',
    '/models/hargrave',
    '/giants',
    '/leaderboard',
    '/factory',
    '/factory/models',
    '/factory/models/ned-kelly/checkpoints',
    '/factory/models/ned-kelly/bake-off',
    '/factory/scratch',
    '/factory/finetune',
    '/factory/inference',
    '/factory/pipelines',
    '/ends-of-invention/factory',
    '/ends-of-invention/factory/browser',
    '/ends-of-invention/factory/begin',
    '/login',
    '/partner',
    '/settings/keys',
    '/settings/privacy',
    '/muse',
    '/licensing',
    '/research',
    '/library/wings/evil',
    '/library/discoveries',
    '/library/museum',
    '/library/museum/lenders',
    '/sleeper-service',
    '/countries/au/models',
    '/open-source',
    '/market',
    '/new-here/training/nature',
    '/play/drake',
    '/decisions',
  ];
  for (const p of publicSamples) {
    const trail = crumbsFor(p, true);
    assert.ok(trail.length >= 2, `public path ${p} should keep a trail in public edition`);
    for (const c of trail) {
      assert.equal(isPrivatePath(c.href), false, `crumb ${c.href} on ${p} leaked a private path`);
      for (const m of c.menu || []) {
        assert.equal(isPrivatePath(m.href), false, `menu item ${m.href} on ${p} leaked a private path`);
      }
    }
  }
});
