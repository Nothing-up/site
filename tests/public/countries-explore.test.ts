// What /countries knows beyond its data (src/lib/countriesExplore.ts). `node --test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  byLabCount, COUNTRY_ALIASES, KNOWN_LABS, LAB_ALIASES, matchScore, memberCount, searchRows, TOPICS, withMemberAdditions,
} from '../../src/lib/countriesExplore.ts';

const groupings = JSON.parse(readFileSync(new URL('../../src/data/groupings.json', import.meta.url), 'utf8'));

test('the EU and BRICS carry every member the site tracks, once', () => {
  const fixed = withMemberAdditions(groupings.alliances as { key: string; members: string[] }[]);
  const of = (k: string) => fixed.find((a) => a.key === k)!.members;
  assert.equal(of('eu').length, 25);
  assert.ok(of('eu').includes('gr') && of('eu').includes('ro'));
  assert.ok(of('brics').includes('eg') && of('brics').includes('id'));
  assert.equal(new Set(of('eu')).size, of('eu').length);
  assert.deepEqual(withMemberAdditions(fixed), fixed);
});

test('a part-tracked grouping says so', () => {
  assert.equal(memberCount('eu', 25), '25 of 27 countries');
  assert.equal(memberCount('g7', 7), '7 countries');
  assert.equal(memberCount('brics', 8), '8 countries');
});

test('countries run by lab count, then rank', () => {
  const rows = [{ n: 'ca', labs: [1, 2], rank: 14 }, { n: 'gb', labs: [1, 2, 3], rank: 25 }, { n: 'au', labs: [1, 2], rank: 24 }];
  assert.deepEqual([...rows].sort(byLabCount).map((r) => r.n), ['gb', 'ca', 'au']);
});

test('everyday names find the right country and lab first', () => {
  const countries = [
    { cc: 'ru', name: 'Russia' }, { cc: 'us', name: 'United States' }, { cc: 'au', name: 'Australia' },
    { cc: 'gb', name: 'United Kingdom' }, { cc: 'kr', name: 'South Korea' },
  ];
  const find = (q: string) => searchRows(countries, q, (c) => [c.cc, c.name, ...(COUNTRY_ALIASES[c.cc] || [])]).map((c) => c.cc);
  assert.deepEqual(find('us'), ['us']);
  for (const q of ['USA', 'America']) assert.equal(find(q)[0], 'us');
  for (const q of ['UK', 'England', 'Britain']) assert.equal(find(q)[0], 'gb');
  assert.equal(find('Korea')[0], 'kr');
  assert.equal(matchScore('chatgpt', LAB_ALIASES.openai), 0);
  assert.equal(matchScore('hugging', LAB_ALIASES.huggingface), 1);
  assert.equal(matchScore('zzz', LAB_ALIASES.openai), null);
  assert.equal(searchRows(TOPICS, 'chips', (t) => [t.label, ...t.words])[0].href, '/market');
});

test('every well-known lab has its plate', () => {
  assert.equal(KNOWN_LABS.length, 8);
  for (const l of KNOWN_LABS) assert.ok(existsSync(new URL(`../../public/art/lab-${l.key}.webp`, import.meta.url)), l.key);
});
