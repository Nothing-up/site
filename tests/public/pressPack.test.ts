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

test('launch surfaces contain zero stale pre-training, ~$302, or retired press-pack drift', () => {
  const pressJson = read('src/data/press-pack.json');
  const pressMd = read('public/press/press-pack.md');
  const layout = read('src/layouts/Layout.astro');
  const entry = read('public/models/100m/entry.json');
  const claims = JSON.parse(read('src/data/flagship-claims.json'));

  for (const [label, body] of [
    ['press-pack.json', pressJson],
    ['press-pack.md', pressMd],
  ] as const) {
    assert.doesNotMatch(body, /\$302|\$300\b/, `${label} must use reconciled Vast.ai cost (US$131.68 direct / US$229.84 all-in)`);
    assert.doesNotMatch(body, /is in pre-training/i, `${label} must not say Ned Kelly 100M is still in pre-training`);
    assert.match(body, /9–0|9-0/, `${label} must report audited 9–0 MCP bout record`);
    assert.match(body, /22\.0% MBPP\+/, `${label} must match certified MBPP+ (22.0%)`);
    assert.match(body, /51\.7% FORTRESS/, `${label} must match certified FORTRESS (51.7%)`);
    assert.match(body, /12 January 2027/, `${label} must state the 12 January 2027 embargo lift`);
    assert.match(body, /US\$131\.68/, `${label} must prefix direct GPU cost with US$`);
    assert.match(body, /US\$229\.84/, `${label} must prefix all-in R&D cost with US$`);
    assert.doesNotMatch(body, /\/press\/desk/, `${label} must not link to /press/desk`);
    assert.doesNotMatch(body, /\/press\/insights/, `${label} must not link to /press/insights`);
    assert.doesNotMatch(body, /masaq-risk/, `${label} must not reference masaq-risk`);
    assert.doesNotMatch(body, /Sovereign Australia/, `${label} must not reference Sovereign Australia`);
    assert.doesNotMatch(body, /6 January 2027/, `${label} must not carry stale 6 January 2027 embargo date`);
    assert.doesNotMatch(body, /8 verified open/, `${label} must not claim 8 verified open MCP servers`);
  }

  const linksSection = pressMd.split(/^## Links\s*$/m)[1]?.split(/^## /m)[0] ?? '';
  assert.ok(linksSection.trim().length > 0, 'press-pack.md must include a ## Links section');
  for (const line of linksSection.split('\n').filter((l) => l.startsWith('- '))) {
    assert.match(
      line,
      /:\s*(https:\/\/nothingup\.org|mailto:)/,
      `Every ## Links entry in press-pack.md must use an absolute https://nothingup.org or mailto: URL: ${line}`,
    );
  }

  assert.doesNotMatch(layout, /Ned Kelly 100M in pre-training/i, 'Layout.astro meta descriptions must not say in pre-training');
  assert.doesNotMatch(entry, /7-0 Queensberry/, 'entry.json must say 9-0 Queensberry, not 7-0');
  assert.equal(claims.cost_summary.total_usd_spent, 131.68);
  assert.equal(claims.cost_summary.all_in_program_usd, 229.84);
});
