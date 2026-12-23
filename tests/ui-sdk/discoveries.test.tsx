// The Discoveries pages (/library/discoveries/*) are drawn from a fixed copy of the fleet's results, by size of model.
// These hold the two promises made when the copy replaced the API: no voyage is named, and no link leads nowhere.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHIP_PATHS } from '../../src/lib/chipResearch';
import { DISCOVERY_PATHS, RETIRED, TRICK_KEYS, newHome } from '../../src/lib/discoveryPaths';
import { DISCOVERIES, FIELD_MAP_PATHS, OURS } from '../../src/lib/fieldMap';
import * as views from '../../src/scripts/views/discoveries';
import { parseRedirects, resolveRedirect } from '../../scripts/redirects.mjs';

const BASE = '/library/discoveries';
const data = JSON.parse(readFileSync('src/data/discoveries.json', 'utf8')) as views.DiscData;
const pages = new Set([BASE, ...[...DISCOVERY_PATHS, ...FIELD_MAP_PATHS, ...CHIP_PATHS].map((p) => `${BASE}/${p}`)]);
const pathOf = (href: string): string => href.split(/[?#]/)[0];

// everything the renderers can draw, by name
const drawn: Record<string, string> = {
  skills: views.skillLadderHtml(data),
  route: views.trickRouteHtml(data),
  chains: views.chainsTableHtml(data, false).body,
  chainsWithReference: views.chainsTableHtml(data, true).body,
  registry: views.trickRowsHtml(data, '', '').body,
  stars: views.starsCardsHtml(data),
  grid: views.starGridHtml(data).body,
  cards: views.cardDeckHtml(data),
  traits: views.traitsHtml(data).body,
  heads: views.headsHtml(data, '').body,
  beyond: views.cardsBeyondHtml(data.census),
  personas: views.personasHtml(data.personas),
  method: Object.values(views.methodHtml(data, 'chaining') || {}).join(''),
  grades: views.chainGradesHtml(data),
  ...Object.fromEntries(TRICK_KEYS.map((k) => [`trick ${k}`, Object.values(views.trickPageHtml(data, k)).join('')])),
};

test('results are kept by size only: a reading holds numbers and its size, never a voyage', () => {
  const rows = [...data.stars, ...data.tricks, ...data.traits].flatMap((x) => x.sizes);
  assert.ok(rows.length > 100);
  for (const { preset, ...rest } of rows) {
    assert.match(preset, /^\d+[km](-[a-z0-9]+)?$/);
    for (const [k, v] of Object.entries(rest)) assert.equal(typeof v, 'number', `${preset} ${k}`);
  }
  assert.equal(typeof data.chain_rungs.graded_on, 'number');
  assert.doesNotMatch(JSON.stringify(data), /run_id|ship_key|ship_name/);
});

test('every page has something to draw, and no hole shows in it', () => {
  for (const [name, html] of Object.entries(drawn)) {
    assert.ok(html.length > 100, `${name} is empty`);
    assert.doesNotMatch(html, /undefined|NaN|\[object/, name);
  }
  for (const k of TRICK_KEYS) assert.equal(views.trickPageHtml(data, k).found, true, k);
});

test('every link drawn, and every link into the section, leads to a page that exists', () => {
  const links = [
    ...Object.entries(drawn).flatMap(([name, html]) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => [name, m[1]])),
    ...OURS.map((o) => [`our section ${o.key}`, o.href]),
    ...DISCOVERIES.filter((d) => d.thorp?.href.startsWith(BASE)).map((d) => [`field ${d.key}`, d.thorp!.href]),
  ];
  assert.ok(links.length > 300);
  for (const [from, href] of links) assert.ok(pages.has(pathOf(href)), `${from} links to ${href}`);
});

test('a retired address is not a page, and is sent to one, in the app and by the server alike', () => {
  const rules = parseRedirects(readFileSync('public/_redirects', 'utf8'));
  for (const [old, target] of Object.entries(RETIRED)) {
    const at = `${BASE}/${old}${old === 'chains' ? '/origin_test' : ''}`;
    assert.ok(!pages.has(at), at);
    assert.ok(pages.has(pathOf(target)), target);
    assert.equal(newHome(at), target);
    assert.equal(resolveRedirect(at, rules), target, `public/_redirects for ${at}`);
  }
  assert.equal(newHome('/sleeper-service/discoveries/chains/origin_test'), `${BASE}/skills`);
  assert.equal(newHome('/discoveries/stars?tab=census'), `${BASE}/head-kinds/cards`);
  assert.equal(newHome('/shipyard/charting'), BASE);
  for (const p of pages) assert.equal(newHome(p), null, `${p} is already home`);
});

test('the 300k against Qwen3 4B chart and the cards table leave out the three points whose readings are unconfirmed', () => {
  const shown = data.deviation.map((c) => c.name);
  assert.equal(shown.length, 13);
  for (const k of ['Number-spotter', 'Premise-marker', 'Order-word']) assert.ok(!shown.includes(k), k);
  assert.equal(data.cards.length, 13);
  for (const k of ['number_spotter', 'premise_marker', 'order_word']) assert.ok(!drawn.cards.includes(k), k);
});
