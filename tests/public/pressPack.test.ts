// Launch consistency & press-pack receipt guards:
// ensures public/press/press-pack.md stays byte-for-byte synced with src/data/press-pack.json,
// forbids stale pre-training / ~$302 / mismatched cost or score claims across launch surfaces.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderPressPackMarkdown } from '../../scripts/sync-press-pack.mjs';

const ROOT = resolve(import.meta.dirname, '../..');
const read = (rel: string) => readFileSync(resolve(ROOT, rel), 'utf8');

test('public/press/press-pack.md matches src/data/press-pack.json verbatim', () => {
  const pack = JSON.parse(read('src/data/press-pack.json'));
  const expected = renderPressPackMarkdown(pack);
  const actual = read('public/press/press-pack.md');
  assert.equal(actual, expected, 'Run `pnpm run sync:press` to regenerate public/press/press-pack.md');
});

test('launch surfaces contain zero stale pre-training or ~$302 cost contradictions', () => {
  const pressJson = read('src/data/press-pack.json');
  const pressMd = read('public/press/press-pack.md');
  const layout = read('src/layouts/Layout.astro');
  const entry = read('public/models/100m/entry.json');
  const claims = JSON.parse(read('src/data/flagship-claims.json'));

  for (const [label, body] of [
    ['press-pack.json', pressJson],
    ['press-pack.md', pressMd],
  ] as const) {
    assert.doesNotMatch(body, /\$302|\$300\b/, `${label} must use reconciled Vast.ai cost ($131.68 direct / $229.84 all-in)`);
    assert.doesNotMatch(body, /is in pre-training/i, `${label} must not say Ned Kelly 100M is still in pre-training`);
    assert.match(body, /9–0|9-0/, `${label} must report certified 9–0 Queensberry MCP record`);
    assert.match(body, /22\.0% MBPP\+/, `${label} must match certified MBPP+ (22.0%)`);
    assert.match(body, /51\.7% FORTRESS/, `${label} must match certified FORTRESS (51.7%)`);
  }

  assert.doesNotMatch(layout, /Ned Kelly 100M in pre-training/i, 'Layout.astro meta descriptions must not say in pre-training');
  assert.doesNotMatch(entry, /7-0 Queensberry/, 'entry.json must say 9-0 Queensberry, not 7-0');
  assert.equal(claims.cost_summary.total_usd_spent, 131.68);
  assert.equal(claims.cost_summary.all_in_program_usd, 229.84);
});
