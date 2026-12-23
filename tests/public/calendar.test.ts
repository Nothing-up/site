// The Calendar's dates and data (src/lib/calendarDates.ts, src/data/ai-conferences.json). `node --test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isPast, todayISO, whenLabel } from '../../src/lib/calendarDates.ts';

const read = (p: string) => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8'));
const conferences = read('src/data/ai-conferences.json').events as {
  key: string; title: string; start: string; end: string; when: string; country?: string; href: string;
}[];
const upcoming = read('src/data/calendar-upcoming.json') as {
  events: { title: string; start: string; end: string; src?: string[] }[]; sources: { key: string }[];
};

test('dates read as a range, not just the first day', () => {
  assert.equal(whenLabel('2027-11-27', '2027-11-28'), '27–28 November 2027');
  assert.equal(whenLabel('2027-07-31', '2027-08-06'), '31 July – 6 August 2027');
  assert.equal(whenLabel('2027-12-30', '2028-01-02'), '30 December 2027 – 2 January 2028');
  assert.equal(whenLabel('2026-12-04', '2026-12-04'), '4 December 2026');
  assert.equal(whenLabel('2027-06', '2027-07'), 'June–July 2027');
  assert.equal(whenLabel('2027-05', '2027-05'), 'May 2027');
  assert.equal(whenLabel('2027'), '2027');
});

test('an event passes the day after it ends', () => {
  assert.equal(isPast('2026-12-18', '2026-12-18'), false);
  assert.equal(isPast('2026-12-18', '2026-12-19'), true);
  assert.equal(isPast('2027-05', '2027-05-31'), false);
  assert.equal(isPast('2027-05', '2027-06-01'), true);
  assert.equal(isPast('2027', '2027-12-31'), false);
  assert.equal(isPast('2027', ''), false);
  assert.equal(todayISO(new Date(2027, 0, 5)), '2027-01-05');
});

test('each conference is listed once, with its written date matching its dates', () => {
  assert.equal(new Set(conferences.map((e) => e.key)).size, conferences.length);
  for (const e of conferences) {
    if (e.start.length > 4) assert.equal(e.when, whenLabel(e.start, e.end), e.title);
    assert.match(e.href, /^https:\/\//, e.title);
  }
});

test('every source a coming meeting cites exists, and the two copies of the events agree', () => {
  const keys = new Set(upcoming.sources.map((s) => s.key));
  for (const e of upcoming.events) for (const k of e.src || []) assert.ok(keys.has(k), `${e.title}: ${k}`);
  assert.deepEqual(read('data/world/calendar/2026-2027.json').events, upcoming.events);
});
