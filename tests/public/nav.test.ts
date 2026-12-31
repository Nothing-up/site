import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOOTER_PLACES, MAIN_TABS, mainTabFor } from '../../src/lib/nav.ts';

test('MAIN_TABS exposes 5 clean top-level links in canonical order without Countries or Leaderboard', () => {
  assert.deepEqual(
    MAIN_TABS.map((t) => t.label),
    ['Models', 'Factory', 'Giants', 'Library', 'Book'],
  );
  assert.deepEqual(
    MAIN_TABS.map((t) => t.href),
    ['/models', '/factory', '/giants', '/library', '/book'],
  );
  assert.equal(MAIN_TABS.some((t) => String(t.key) === 'leaderboard' || t.label === 'Leaderboard'), false);
  assert.equal(MAIN_TABS.some((t) => t.key === 'countries' || t.label === 'Countries'), false);
});

test('FOOTER_PLACES includes Countries alongside Charter, New here, and Press', () => {
  assert.equal(
    FOOTER_PLACES.some(([href, label]) => href === '/countries' && label === 'Countries'),
    true,
  );
});

test('mainTabFor resolves Models, Factory, Giants, Leaderboard, and legacy /factory/models routes accurately', () => {
  assert.equal(mainTabFor('/models'), 'models');
  assert.equal(mainTabFor('/models/ned-kelly'), 'models');
  assert.equal(mainTabFor('/models/ned-kelly/leaderboard'), 'models');
  assert.equal(mainTabFor('/models/ostrom'), 'models');
  assert.equal(mainTabFor('/models/ostrom?tab=leaderboard'), 'models');
  assert.equal(mainTabFor('/factory/models'), 'models');
  assert.equal(mainTabFor('/factory/models/ned-kelly'), 'models');
  assert.equal(mainTabFor('/leaderboard'), 'models');
  assert.equal(mainTabFor('/leaderboard/bouts/liquid-ai'), 'models');

  assert.equal(mainTabFor('/factory'), 'factory');
  assert.equal(mainTabFor('/factory/scratch'), 'factory');
  assert.equal(mainTabFor('/factory/finetune'), 'factory');
  assert.equal(mainTabFor('/factory/pipelines'), 'factory');

  assert.equal(mainTabFor('/giants'), 'giants');
  assert.equal(mainTabFor('/giants?model=ostrom'), 'giants');
  assert.equal(mainTabFor('/giants/songlin-yang'), 'giants');
  assert.equal(mainTabFor('/giants/adji-bousso-dieng'), 'giants');

  assert.equal(mainTabFor('/library'), 'library');
  assert.equal(mainTabFor('/book'), 'book');
  assert.equal(mainTabFor('/countries'), 'places');
  assert.equal(mainTabFor('/'), 'places');
});
