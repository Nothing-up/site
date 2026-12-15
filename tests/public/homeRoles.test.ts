// Home role loadouts and outreach URL resolution (13 December).
// Verifies every door stays public under PUBLIC_EDITION=1, every art plate exists on disk,
// and `?role=` overrides saved browser preference cleanly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isPrivatePath } from '../../src/lib/edition.ts';
import { DEFAULT_ROLE, HOME_ROLES, parseRoleParam, resolveInitialRole } from '../../src/lib/homeRoles.ts';

test('every home role carries three public doors with existing artwork', () => {
  assert.equal(HOME_ROLES.length, 3);
  const cards = new Set<string>();
  const artDir = join(import.meta.dirname, '../../public/art');

  for (const role of HOME_ROLES) {
    assert.equal(role.doors.length, 3, `${role.id} should have 3 doors`);
    for (const door of role.doors) {
      assert.equal(isPrivatePath(door.href), false, `${role.id}/${door.card} href ${door.href} must be public`);
      assert.equal(existsSync(join(artDir, `${door.art}.webp`)), true, `missing art plate ${door.art}.webp`);
      assert.equal(cards.has(door.card), false, `duplicate agent card id ${door.card}`);
      cards.add(door.card);
    }
  }
});

test('role parameter aliases and precedence resolve cleanly', () => {
  assert.equal(parseRoleParam('public'), 'public');
  assert.equal(parseRoleParam('press'), 'public');
  assert.equal(parseRoleParam('startups'), 'startups');
  assert.equal(parseRoleParam('builders'), 'startups');
  assert.equal(parseRoleParam('universities'), 'startups');
  assert.equal(parseRoleParam('compute'), 'compute');
  assert.equal(parseRoleParam('neocloud'), 'compute');
  assert.equal(parseRoleParam('DC'), 'compute');
  assert.equal(parseRoleParam('unknown'), null);

  assert.equal(resolveInitialRole('', null), DEFAULT_ROLE);
  assert.equal(resolveInitialRole('', 'startups'), 'startups');
  assert.equal(resolveInitialRole('?role=compute', 'startups'), 'compute');
  assert.equal(resolveInitialRole('?role=invalid', 'compute'), 'compute');
  assert.equal(resolveInitialRole('?role=invalid', 'invalid'), DEFAULT_ROLE);
});

test('home page hydrates the interactive Home island', () => {
  const indexAstro = readFileSync(join(import.meta.dirname, '../../src/pages/index.astro'), 'utf8');
  assert.match(indexAstro, /<Home\b[^>]*\bclient:(load|idle|visible|only)\b/, 'src/pages/index.astro must hydrate <Home /> so the role switcher tabs work');
});
