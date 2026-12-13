// The room's two kinds (src/lib/libraryRooms.ts): works a person reads, records a model consumes. `node --test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bookcaseKind, roomMix, writerLabel } from '../../src/lib/libraryRooms.ts';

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
