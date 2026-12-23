// The room's two kinds (src/lib/libraryRooms.ts): works a person reads, records a model consumes. `node --test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { bookcaseKind, emptyPlaces, licenceShares, roomMix, WING_ART, wordCount, writerLabel } from '../../src/lib/libraryRooms.ts';

test('a room knows which shelves are reading and which are records', () => {
  assert.equal(bookcaseKind('how-the-web-works'), 'work');
  assert.equal(bookcaseKind('five-browser-tools'), 'work');
  assert.equal(bookcaseKind('tool-traces'), 'record');
  assert.equal(bookcaseKind('function-calling'), 'record');
});

test('the mix counts works and records apart, and the empty shelf waits', () => {
  const m = roomMix([
    { key: 'tool-traces', name: 'Tool traces', documents: 48871, chars: 8_834_126_624 },
    { key: 'function-calling', name: 'Function calling', documents: 390, chars: 0 },
    { key: 'how-the-web-works', name: 'How the web works', documents: 33, chars: 0 },
    { key: 'five-browser-tools', name: 'The five browser tools', documents: 0, chars: 0 },
  ]);
  assert.equal(m.works, 33);
  assert.equal(m.records, 49261);
  assert.equal(m.all, 49294);
  assert.equal(m.emptyCases.length, 1);
  assert.equal(m.worksCases[0].key, 'how-the-web-works');
});

test('a Thorp trace is not called another model in the row', () => {
  assert.equal(writerLabel({ by: 'model', teacher: null, source: 'reasoning-traces' }), 'Thorp trace · captured by code');
  assert.equal(writerLabel({ by: 'model', teacher: 'Qwen', source: 'function-calling-open' }), 'Written by Qwen');
  assert.equal(writerLabel({ by: 'people', teacher: null, source: 'tool-whatwg' }), null);
});

test('every wing in the tree has a plate, and the plate is on disk with its words', () => {
  const tree = JSON.parse(readFileSync(new URL('../../src/data/library/tree-v1.json', import.meta.url), 'utf8'));
  for (const w of tree.wings) {
    const plate = WING_ART[w.key];
    assert.ok(plate, `no plate for the ${w.key} wing`);
    assert.ok(plate.alt.length > 20, `${w.key}'s plate has no alt text`);
    assert.ok(existsSync(new URL(`../../public/art/${plate.art}.webp`, import.meta.url)), `${plate.art}.webp is missing`);
  }
});

test('a licence mix names every group, and a small holding is not rounded away', () => {
  const labels = { free: 'Free', credit: 'Credit', noncommercial: 'Non-commercial', unrecorded: 'Not recorded' };
  const s = licenceShares({ free: 1680, credit: 2411, noncommercial: 315245, unrecorded: 0 }, labels);
  assert.deepEqual(s.map((l) => l.share), ['0.5%', '0.8%', '98.7%', '0%']);
  assert.deepEqual(s.map((l) => l.count), [1680, 2411, 315245, 0]);
  assert.equal(licenceShares({ free: 1, credit: 99999, noncommercial: 0, unrecorded: 0 }, labels)[0].share, '<0.1%');
  assert.equal(licenceShares({ free: 1, credit: 99999, noncommercial: 0, unrecorded: 0 }, labels)[1].share, '>99.9%');
  assert.equal(licenceShares({ free: 3, credit: 0, noncommercial: 0, unrecorded: 0 }, labels)[0].share, '100%');
});

test('a wing says which rooms and shelves are bare', () => {
  const shelf = (name: string, documents: number) => ({ key: name, name, documents, chars: 0 });
  const licence = { free: 0, credit: 0, noncommercial: 0, unrecorded: 0 };
  const room = (name: string, bookcases: ReturnType<typeof shelf>[]) => ({
    key: name, name, about: '', chars: 0, licence, bookcases, documents: bookcases.reduce((n, b) => n + b.documents, 0),
  });
  assert.deepEqual(emptyPlaces({ rooms: [
    room('Parliament and law', [shelf('Oireachtas', 0), shelf('Statutes', 0)]),
    room('Parallel texts', [shelf('EU', 1), shelf('Literature', 0), shelf('Plays', 0)]),
    room('The web', [shelf('HPLT', 1)]),
  ] }), ['Parliament and law', 'Literature, Plays (Parallel texts)']);
});

test('a word count under a Words heading drops the unit and says nought', () => {
  assert.equal(wordCount(284707630), '49.9M');
  assert.equal(wordCount(0), '0');
});
