// Breadcrumb trail contract tests: route coverage across src/pages, broken-branch regressions,
// menu-link integrity, and public-only privacy guarantees.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { register } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const frontendRoot = resolve(here, '../..');
const gamesRegistryUrl = pathToFileURL(resolve(frontendRoot, 'node_modules/@nothingup/games/src/registry.ts')).href;

register(
  'data:text/javascript,' +
    encodeURIComponent(`
      import { existsSync, readFileSync } from 'node:fs';
      import { fileURLToPath } from 'node:url';
      const GAMES_URL = ${JSON.stringify(gamesRegistryUrl)};
      export async function resolve(spec, ctx, next) {
        if (spec === '@nothingup/games/registry' || spec === '@thorp/games/registry') return { url: GAMES_URL, shortCircuit: true };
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
  if (rel.includes('[')) return null;
  let route = '/' + rel.replace(/\.astro$/, '');
  route = route.replace(/\/index$/, '') || '/';
  return route;
}

const NO_TRAIL_ALLOWLIST = new Set(['/', '/404']);

test('every static Astro page outside the allowlist resolves to a valid breadcrumb trail with no duplicate consecutive hrefs', () => {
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
        trail[i - 1].href,
        trail[i].href,
        `duplicate consecutive href on ${route}: ${JSON.stringify(trail)}`,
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
    '/models/ostrom',
    '/giants',
    '/press',
    '/library/museum',
    '/library/discoveries',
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

test('regressions: fixed final segments, Book hierarchy, Fight Card 9-0 scores, missing countries/forums/Irish, and duplicate hrefs', () => {
  // /countries/vendors is no longer offered in top-level reachSections
  const modelsCrumb = crumbsFor('/countries/models', false)[2];
  assert.equal(modelsCrumb.menu?.some((m) => m.href === '/countries/vendors'), false);
  // per-country reachSections includes Cultural icons & Legal & The layer above
  const auSections = crumbsFor('/countries/au/models', false)[3].menu || [];
  assert.equal(auSections.some((m) => m.href === '/countries/au/icons'), true);
  assert.equal(auSections.some((m) => m.href === '/countries/au/legal'), true);
  assert.equal(auSections.some((m) => m.href === '/countries/au/vendors'), true);

  // /countries/au/models has distinct consecutive hrefs
  const auModels = crumbsFor('/countries/au/models', false);
  assert.deepEqual(auModels.map((c) => c.label), ['Home', 'Countries', 'Australia', 'Models']);
  assert.equal(auModels[2].href, '/countries/au');
  assert.equal(auModels[3].href, '/countries/au/models');

  // /factory has distinct consecutive hrefs
  const factory = crumbsFor('/factory', false);
  assert.deepEqual(factory.map((c) => c.label), ['Home', 'The Factory', 'Train from scratch']);
  assert.equal(factory[1].href, '/factory');
  assert.equal(factory[2].href, '/factory/scratch');

  // Book sits directly under Home and preserves chapter slugs
  assert.deepEqual(crumbsFor('/book', false).map((c) => c.label), ['Home', 'The book']);
  assert.deepEqual(crumbsFor('/book/chapter-1', false).map((c) => c.label), ['Home', 'The book', 'Chapter 1']);

  // Dropped final segments restored
  assert.deepEqual(crumbsFor('/library/knowledge/history', false).map((c) => c.label), ['Home', 'Library', 'Knowledge', 'History']);
  assert.deepEqual(crumbsFor('/library/language/ga', false).map((c) => c.label), ['Home', 'Library', 'Language', 'Irish']);
  assert.deepEqual(crumbsFor('/countries/forum/apec/meetings', false).map((c) => c.label), ['Home', 'Countries', 'Forums & blocs', 'APEC', 'Meetings']);
  assert.deepEqual(crumbsFor('/countries/forum/apec/trade', false).map((c) => c.label), ['Home', 'Countries', 'Forums & blocs', 'APEC', 'Trade']);
  assert.deepEqual(crumbsFor('/leaderboard/competitor', false).map((c) => c.label), ['Home', 'Models', 'Ned Kelly', 'Leaderboard', 'Competitor']);
  assert.deepEqual(crumbsFor('/library/museum/wings', false).map((c) => c.label), ['Home', 'Library', 'Museum', 'Wings']);

  // Registry country & grouping forum labels populated dynamically
  assert.deepEqual(crumbsFor('/countries/ch/labs', false).map((c) => c.label), ['Home', 'Countries', 'Switzerland', 'Labs']);
  assert.deepEqual(crumbsFor('/countries/forum/five-eyes', false).map((c) => c.label), ['Home', 'Countries', 'Forums & blocs', 'Five Eyes']);

  // Fight Card menu uses shipped 9–0 Op 7-0 verdicts
  const fightMenu = crumbsFor('/leaderboard/bouts/liquid-ai', false).find((c) => c.label === 'Fight Card')?.menu || [];
  assert.match(fightMenu.find((m) => m.href === '/leaderboard/bouts/liquid-ai')?.note || '', /3W–0T–2L/);
  assert.match(fightMenu.find((m) => m.href === '/leaderboard/bouts/ibm-granite')?.note || '', /3W–0T–2L/);
  assert.match(fightMenu.find((m) => m.href === '/leaderboard/bouts/google-gemma')?.note || '', /3W–0T–2L/);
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
    '/lms',
    '/shipyard',
    '/expeditions',
  ];
  for (const p of privateSamples) {
    assert.deepEqual(crumbsFor(p, true), [], `private path ${p} should have no trail in public edition`);
  }

  const publicSamples = [
    '/models',
    '/models/ned-kelly',
    '/models/ned-kelly/leaderboard',
    '/models/ned-kelly/checkpoints',
    '/models/ostrom',
    '/giants',
    '/giants/songlin-yang',
    '/giants/julian-michels',
    '/giants/adji-bousso-dieng',
    '/leaderboard',
    '/factory',
    '/factory/scratch',
    '/factory/finetune',
    '/factory/inference',
    '/factory/pipelines',
    '/ends-of-invention/factory',
    '/login',
    '/partner',
    '/settings/keys',
    '/settings/privacy',
    '/licensing',
    '/research',
    '/library/english',
    '/library/knowledge/history',
    '/library/discoveries',
    '/library/museum',
    '/library/museum/lenders',
    '/countries/au/models',
    '/open-source',
    '/market',
    '/new-here/training/nature',
    '/new-here/compass',
    '/play',
    '/decisions',
    '/try',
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
