import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatRedirectLocation,
  parseRedirects,
  resolveRedirect,
  resolveRedirectEntry,
} from '../../scripts/redirects.mjs';

test('parseRedirects parses exact, splat, collapse, and 301/302 rules while ignoring comments and 200 proxies', () => {
  const sample = `
    # Comment line
    /old  /new  301
    /old/  /new  301
    /temp  /somewhere  302
    /prefix/*  /dest/:splat  301
    /collapse/*  /landing  301
    /forced  /now  301!
    /library/sources/*  /library/sources  200
    /api/*  https://example.invalid/api/:splat  200
  `;
  const rules = parseRedirects(sample);
  assert.deepEqual(resolveRedirectEntry('/old', rules), { target: '/new', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/old/', rules), { target: '/new', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/temp', rules), { target: '/somewhere', status: 302 });
  assert.deepEqual(resolveRedirectEntry('/prefix/a/b/', rules), { target: '/dest/a/b', status: 301 });
  assert.equal(resolveRedirect('/prefix', rules), null);
  assert.deepEqual(resolveRedirectEntry('/collapse/x/y', rules), { target: '/landing', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/forced', rules), { target: '/now', status: 301 });
  assert.equal(resolveRedirect('/library/sources/foo', rules), null);
  assert.equal(resolveRedirect('/api/health', rules), null);
});

test('formatRedirectLocation preserves query strings cleanly', () => {
  assert.equal(formatRedirectLocation('/factory', ''), '/factory');
  assert.equal(formatRedirectLocation('/factory', 'a=1&b=2'), '/factory?a=1&b=2');
  assert.equal(formatRedirectLocation('/factory/scratch?screen=1', 'tab=eval'), '/factory/scratch?screen=1&tab=eval');
  assert.equal(formatRedirectLocation('/factory/scratch?mode=simple', '?foo=bar'), '/factory/scratch?mode=simple&foo=bar');
});

test('public/_redirects resolves legacy routes and ignores 200 rewrites/API proxies', () => {
  assert.equal(resolveRedirect('/muse'), '/settings/privacy');
  assert.equal(resolveRedirect('/muse/'), '/settings/privacy');
  assert.equal(resolveRedirect('/orbitals/hub/foo/bar'), '/open-source/foo/bar');
  assert.equal(resolveRedirect('/orbitals/masaq/market/au'), '/market/au');
  assert.equal(resolveRedirect('/sleeper-service/discoveries/item'), '/library/discoveries/item');
  assert.equal(resolveRedirect('/sleeper-service/artifact'), '/library/museum/artifact');
  assert.equal(resolveRedirect('/writings/some-post'), '/book');
  assert.equal(resolveRedirect('/leaderboard/thorp/70m'), '/leaderboard');
  assert.equal(resolveRedirect('/ends-of-invention/factory'), '/factory');
  assert.equal(resolveRedirect('/ends-of-invention/factory/begin/'), '/factory/scratch?mode=simple');
  assert.equal(resolveRedirect('/ends-of-invention/factory/experiments'), '/factory/scratch?screen=1');
  assert.equal(resolveRedirect('/ends-of-invention/factory/finetune'), '/factory/finetune');
  assert.equal(resolveRedirect('/ends-of-invention/factory/intermediate'), '/factory/scratch?mode=simple');
  assert.equal(resolveRedirect('/ends-of-invention/factory/pipelines'), '/factory/pipelines');
  assert.equal(resolveRedirect('/ends-of-invention/factory/scratch'), '/factory/scratch');
  assert.equal(resolveRedirect('/ends-of-invention/factory/browser'), '/factory');
  assert.equal(resolveRedirect('/factory/models/ned-kelly/bake-off'), '/models/ned-kelly#bake-off');
  assert.equal(resolveRedirect('/factory/models/ned-kelly/bake-off/'), '/models/ned-kelly#bake-off');
  assert.equal(resolveRedirect('/factory/experiments/100m'), '/models/ned-kelly#bake-off');
  assert.equal(resolveRedirect('/factory/models'), '/models');
  assert.equal(resolveRedirect('/factory/models/'), '/models');
  assert.equal(resolveRedirect('/factory/models/400m'), '/models/hargrave');
  assert.equal(resolveRedirect('/factory/models/hargrave'), '/models/hargrave');
  assert.equal(resolveRedirect('/factory/models/ned-kelly/testing'), '/models/ned-kelly/testing');
  assert.equal(resolveRedirect('/ned-kelly'), '/models/ned-kelly');
  assert.equal(resolveRedirect('/api/factory/runs'), null);
  assert.equal(resolveRedirect('/library/sources/custom-source'), null);
});
