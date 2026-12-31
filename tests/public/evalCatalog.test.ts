// Automated contract tests for the Eval Directory (/leaderboard/evals & /leaderboard/evals/[slug]):
// verifies 100% coverage of every canonical benchmark key, unique slugs, valid breadcrumbs,
// and valid source links.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { register } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const frontendRoot = resolve(here, '../..');
const engineRoot = resolve(frontendRoot, '../nothingup-engine');
const gamesRegistryUrl = pathToFileURL(resolve(frontendRoot, 'node_modules/@nothingup/games/src/registry.ts')).href;

register(
  'data:text/javascript,' +
    encodeURIComponent(`
      import { existsSync, readFileSync } from 'node:fs';
      import { fileURLToPath } from 'node:url';
      const GAMES_URL = ${JSON.stringify(gamesRegistryUrl)};
      export async function resolve(spec, ctx, next) {
        if (spec === '@nothingup/games/registry' || spec === '@thorp/games/registry') return { url: GAMES_URL, shortCircuit: true };
        if (spec.startsWith('@/')) {
          const base = ${JSON.stringify(pathToFileURL(resolve(frontendRoot, 'src')).href + '/')};
          const tsUrl = new URL(spec.slice(2) + '.ts', base);
          if (existsSync(fileURLToPath(tsUrl))) return { url: tsUrl.href, shortCircuit: true };
        }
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

const {
  EVAL_SUITES,
  evalHrefForBenchmark,
  evalSourceUrl,
  evalSuiteBySlug,
  evalSuiteForBenchmark,
} = await import('../../src/lib/evalCatalog.ts');
const {
  EVAL_MENU_SUMMARIES,
  evalMenuSummaryBySlug,
} = await import('../../src/lib/evalMenuSummary.ts');
const { LEADERBOARD_CATEGORIES } = await import('../../src/lib/leaderboardCategories.ts');
const { crumbsFor } = await import('../../src/lib/crumbs.ts');

test('every canonical benchmark key in LEADERBOARD_CATEGORIES is documented in EVAL_SUITES', () => {
  const missing: string[] = [];
  let total = 0;
  for (const cat of LEADERBOARD_CATEGORIES) {
    for (const key of cat.benchKeys) {
      total += 1;
      const suite = evalSuiteForBenchmark(key);
      if (!suite) missing.push(`${cat.key}:${key}`);
      const href = evalHrefForBenchmark(key);
      assert.match(href, /^\/leaderboard\/evals\/[a-z0-9-]+#/, `expected deep link for ${key}, got ${href}`);
    }
  }
  assert.ok(total >= 90, `expected >= 90 canonical benchmarks, found ${total}`);
  assert.deepEqual(missing, [], `Benchmarks missing from evalCatalog.ts: ${missing.join(', ')}`);
});

test('all eval suite slugs and metric keys are unique and non-empty', () => {
  const slugs = new Set<string>();
  const keys = new Set<string>();
  for (const s of EVAL_SUITES) {
    assert.ok(s.slug.length > 0 && /^[a-z0-9-]+$/.test(s.slug), `invalid slug: ${s.slug}`);
    assert.ok(!slugs.has(s.slug), `duplicate slug: ${s.slug}`);
    slugs.add(s.slug);
    assert.equal(evalSuiteBySlug(s.slug), s);
    assert.ok(s.metrics.length >= 1, `suite ${s.slug} has no metrics`);
    assert.ok(s.protocolSteps.length >= 2, `suite ${s.slug} needs protocolSteps`);
    assert.ok(s.limitations.length >= 1, `suite ${s.slug} needs limitations`);
    assert.match(evalSourceUrl(s.sourceFile), /^https:\/\/github\.com\/Nothing-up\/engine\/blob\/main\//);
    for (const m of s.metrics) {
      assert.ok(!keys.has(m.key), `duplicate metric key in evalCatalog: ${m.key}`);
      assert.ok(m.whatItMeasures.trim().length > 10, `metric ${m.key} needs whatItMeasures`);
      assert.ok(m.plainExplainer.trim().length > 30, `metric ${m.key} needs plainExplainer`);
      assert.ok(m.howItWorks.trim().length > 20, `metric ${m.key} needs howItWorks`);
      assert.ok(m.caveats.trim().length > 20, `metric ${m.key} needs caveats`);
      keys.add(m.key);
    }
  }
});

test('breadcrumbs resolve cleanly for /leaderboard/evals and every suite page', () => {
  const indexTrail = crumbsFor('/leaderboard/evals', false);
  assert.equal(indexTrail[0].href, '/');
  assert.equal(indexTrail[indexTrail.length - 1].href, '/leaderboard/evals');

  for (const s of EVAL_SUITES) {
    const route = `/leaderboard/evals/${s.slug}`;
    const trail = crumbsFor(route, false);
    assert.equal(trail[0].href, '/', `bad start for ${route}`);
    assert.equal(trail[trail.length - 1].href, route, `bad end for ${route}`);
    assert.equal(trail[trail.length - 1].label, s.shortTitle);
    for (let i = 1; i < trail.length; i++) {
      assert.notEqual(trail[i - 1].href, trail[i].href, `duplicate consecutive href on ${route}`);
    }
  }
});

test('EVAL_MENU_SUMMARIES stays 100% in sync with EVAL_SUITES', () => {
  assert.equal(EVAL_MENU_SUMMARIES.length, EVAL_SUITES.length);
  for (let i = 0; i < EVAL_SUITES.length; i++) {
    const suite = EVAL_SUITES[i];
    const summary = EVAL_MENU_SUMMARIES[i];
    assert.deepEqual(summary, {
      slug: suite.slug,
      shortTitle: suite.shortTitle,
      roundTag: suite.roundTag,
      metricCount: suite.metrics.length,
    });
    assert.equal(evalMenuSummaryBySlug(suite.slug), summary);
  }
});

test('sourceFile paths exist in sibling nothingup-engine checkout when present', () => {
  if (!existsSync(engineRoot)) return;
  for (const s of EVAL_SUITES) {
    assert.ok(
      existsSync(resolve(engineRoot, s.sourceFile)),
      `missing engine sourceFile for ${s.slug}: ${s.sourceFile}`,
    );
    if (s.runnerScript) {
      assert.ok(
        existsSync(resolve(engineRoot, s.runnerScript)),
        `missing engine runnerScript for ${s.slug}: ${s.runnerScript}`,
      );
    }
    for (const m of s.metrics) {
      if (m.sourceFile) {
        assert.ok(
          existsSync(resolve(engineRoot, m.sourceFile)),
          `missing engine metric sourceFile for ${m.key}: ${m.sourceFile}`,
        );
      }
    }
  }
});
