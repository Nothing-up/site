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
    /leaderboard/lab/*  /leaderboard/lab  200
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
  assert.equal(resolveRedirect('/leaderboard/lab/openai', rules), null);
  assert.equal(resolveRedirect('/api/health', rules), null);
});

test('formatRedirectLocation preserves query strings cleanly', () => {
  assert.equal(formatRedirectLocation('/factory', ''), '/factory');
  assert.equal(formatRedirectLocation('/factory', 'a=1&b=2'), '/factory?a=1&b=2');
  assert.equal(formatRedirectLocation('/factory/scratch?screen=1', 'tab=eval'), '/factory/scratch?screen=1&tab=eval');
  assert.equal(formatRedirectLocation('/factory/scratch?mode=simple', '?foo=bar'), '/factory/scratch?mode=simple&foo=bar');
});

test('public/_redirects resolves canonical 301s and avoids 2-hop chains', () => {
  // Canonical retired page redirects
  assert.deepEqual(resolveRedirectEntry('/leaderboard'), { target: '/models/ned-kelly/leaderboard', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/leaderboard/'), { target: '/models/ned-kelly/leaderboard', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/leaderboard/thorp/70m'), { target: '/models/ned-kelly/leaderboard', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/leaderboard/records'), { target: '/models/ned-kelly/leaderboard', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/chat'), { target: '/try', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/labs'), { target: '/countries', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/labs/au/models'), { target: '/countries/au/models', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/library/wings'), { target: '/library', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/library/wings/english'), { target: '/library/english', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/library/wings/knowledge/history'), { target: '/library/knowledge/history', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/library/wings/on-character'), { target: '/library/character', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/library/wings/irish'), { target: '/library/irish', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/drake'), { target: '/play', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/play/drake'), { target: '/play', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/new-here/culture'), { target: '/new-here/compass', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/kraken'), { target: '/play/kraken', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/rock-giant'), { target: '/play/rock-giant', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/play/rock-giant-castle'), { target: '/play/rock-giant', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/new-here/nature'), { target: '/new-here/training/nature', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/new-here/overview'), { target: '/new-here', status: 301 });

  // Fixed catch-all precedence & single-hop discovery redirects
  assert.equal(resolveRedirect('/orbitals/sleeper-service/discoveries'), '/library/discoveries');
  assert.equal(resolveRedirect('/orbitals/sleeper-service/discoveries/quantum'), '/library/discoveries/skills');
  assert.equal(resolveRedirect('/orbitals/masaq/discoveries'), '/library/discoveries');
  assert.equal(resolveRedirect('/orbitals/masaq/discoveries/two-facts'), '/library/discoveries/tests?test=chaining');
  assert.equal(resolveRedirect('/masaq/countries'), '/countries/directory');
  assert.equal(resolveRedirect('/masaq/factions'), '/countries/directory');
  assert.equal(resolveRedirect('/masaq/market/au'), '/market/au');
  assert.equal(resolveRedirect('/masaq/hub/hf'), '/open-source/hf');
  assert.equal(resolveRedirect('/masaq/press'), '/press/insights');
  assert.equal(resolveRedirect('/masaq/network/writings'), '/book');
  assert.equal(resolveRedirect('/orbitals/masaq-reach/market/au'), '/market/au');
  assert.equal(resolveRedirect('/orbitals/masaq-reach/network/desk'), '/press');
  assert.equal(resolveRedirect('/press/desk'), '/press');
  assert.equal(resolveRedirect('/discoveries/two-facts'), '/library/discoveries/tests?test=chaining');
  assert.equal(resolveRedirect('/discoveries/cards'), '/library/discoveries/stars?tab=cards');
  assert.equal(resolveRedirect('/sleeper-service/discoveries/overview'), '/library/discoveries');
  assert.equal(resolveRedirect('/sleeper-service/discoveries/mathematics'), '/library/discoveries/maths');
  assert.equal(resolveRedirect('/sleeper-service/discoveries/item'), '/library/discoveries/item');
  assert.equal(resolveRedirect('/sleeper-service/artifact'), '/library/museum/artifact');

  // Legacy routes
  assert.equal(resolveRedirect('/muse'), '/settings/privacy');
  assert.equal(resolveRedirect('/orbitals/hub/foo/bar'), '/open-source/foo/bar');
  assert.equal(resolveRedirect('/orbitals/masaq/market/au'), '/market/au');
  assert.equal(resolveRedirect('/writings/some-post'), '/book');
  assert.equal(resolveRedirect('/ends-of-invention/factory'), '/factory');
  assert.equal(resolveRedirect('/ends-of-invention/factory/begin/'), '/factory/scratch?mode=simple');
  assert.equal(resolveRedirect('/factory/models/ned-kelly/bake-off'), '/models/ned-kelly#bake-off');
  assert.equal(resolveRedirect('/factory/models'), '/models');
  assert.equal(resolveRedirect('/factory/models/400m'), '/models/ostrom');
  assert.equal(resolveRedirect('/factory/models/hargrave'), '/models/ostrom');
  assert.equal(resolveRedirect('/models/hargrave'), '/models/ostrom');
  assert.equal(resolveRedirect('/models/hargrave/anything'), '/models/ostrom');
  assert.equal(resolveRedirect('/ned-kelly'), '/models/ned-kelly');

  // Renamed public game route and legacy place icon assets
  assert.deepEqual(resolveRedirectEntry('/play/masaq-risk'), { target: '/play/sovereign-australia', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/play/masaq-risk/'), { target: '/play/sovereign-australia', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/play/masaq-risk/deep'), { target: '/play/sovereign-australia', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/places/sleeper-service.svg'), { target: '/places/archive.svg', status: 301 });
  assert.deepEqual(resolveRedirectEntry('/places/ends-of-invention.svg'), { target: '/places/factory.svg', status: 301 });

  // 200 rewrites/proxies ignored by resolveRedirect
  assert.equal(resolveRedirect('/api/factory/runs'), null);
  assert.equal(resolveRedirect('/library/sources/custom-source'), null);
  assert.equal(resolveRedirect('/leaderboard/lab/openai'), null);
});
