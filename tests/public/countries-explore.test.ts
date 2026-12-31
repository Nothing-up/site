// What /countries knows beyond its data (src/lib/countriesExplore.ts). `node --test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  byLabCount, COUNTRY_ALIASES, KNOWN_LABS, LAB_ALIASES, matchScore, memberCount, searchRows, TOPICS, withMemberAdditions, withMissingGroupings,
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
  assert.equal(memberCount('pif', 3), '3 of 18 countries');
  assert.equal(memberCount('spdmm', 5), '5 of 7 countries');
});

test('a grouping the database lacks comes from the file, and a stored one is kept as it is', () => {
  const stored = [{ key: 'g7', name: 'stored' }];
  const local = [{ key: 'g7', name: 'local' }, { key: 'pif', name: 'local' }];
  assert.deepEqual(withMissingGroupings(stored, local), [stored[0], local[1]]);
  assert.deepEqual(withMissingGroupings(local, local), local);
});

test('every grouping with a meeting has a page, and every line of its meetings names a source it lists', () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../src/data/${f}`, import.meta.url), 'utf8'));
  const keys = new Set((groupings.alliances as { key: string }[]).map((a) => a.key));
  const forums = read('forum-meetings.json').forums as Record<string, { sources: { key: string }[]; meetings: { year: number; lines: { src: string[] }[] }[] }>;
  for (const e of read('calendar-upcoming.json').events as { grouping: string }[]) assert.ok(keys.has(e.grouping), e.grouping);
  for (const k of Object.keys(forums)) assert.ok(keys.has(k), k);
  for (const k of ['pif', 'spdmm']) {
    const listed = new Set(forums[k].sources.map((s) => s.key));
    for (const m of forums[k].meetings) for (const l of m.lines) {
      assert.ok(l.src.length, `${k} ${m.year}`);
      for (const s of l.src) assert.ok(listed.has(s), `${k} ${m.year}: ${s}`);
    }
  }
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

test('every well-known lab has a valid InstrumentPlate seed key', () => {
  assert.equal(KNOWN_LABS.length, 8);
  for (const l of KNOWN_LABS) {
    assert.ok(l.key && /^[a-z0-9-]+$/.test(l.key), `invalid lab key: ${l.key}`);
  }
});

test('every grouping and forum meeting has a valid InstrumentPlate seed key', () => {
  for (const a of groupings.alliances as { key: string }[]) {
    assert.ok(a.key && /^[a-z0-9-]+$/.test(a.key), `invalid alliance key: ${a.key}`);
  }
  const { forums } = JSON.parse(readFileSync(new URL('../../src/data/forum-meetings.json', import.meta.url), 'utf8')) as { forums: Record<string, { meetings: { year: number; art?: string }[] }> };
  for (const [k, f] of Object.entries(forums)) for (const m of f.meetings) {
    assert.ok(Number.isFinite(m.year), `invalid meeting year in ${k}`);
    if (!m.art) assert.ok(!['pif', 'spdmm'].includes(k), `${k} ${m.year}`);
  }
});
