// Launch consistency & press-pack receipt guards:
// ensures public/press/press-pack.md stays byte-for-byte synced with src/data/press-pack.json,
// forbids stale pre-training / ~$302 / mismatched cost or score claims across launch surfaces.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderPressPackMarkdown } from '../../scripts/sync-press-pack.mjs';
import {
  estimateTop5Totals,
  NED_CANONICAL,
  RIVAL_COST_LEDGER,
  SOURCE_LEDGER,
  summarizeNedCostLedger,
} from '../../src/data/ned-kelly-verification.ts';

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
  assert.equal(claims.cost_summary.total_spend_cap_usd, 338.0);
});

test('ned-kelly-verification SSOT reconciles cleanly with flagship-claims.json and primary URLs', () => {
  const claims = JSON.parse(read('src/data/flagship-claims.json'));
  const totals = summarizeNedCostLedger();

  assert.equal(totals.directUsd, claims.cost_summary.total_usd_spent);
  assert.equal(totals.allInUsd, claims.cost_summary.all_in_program_usd);
  assert.equal(totals.rdDeltaUsd, Math.round((229.84 - 131.68) * 100) / 100);
  assert.equal(NED_CANONICAL.directUsd, 131.68);
  assert.equal(NED_CANONICAL.allInUsd, 229.84);

  // Top-5 bare spot-GPU floor bounds check ($0.50–$0.65/hr at 331.4M measured 5090 MFU)
  const low300 = estimateTop5Totals({
    model: 'measured_333m_5090',
    usdPerGpuHr: 0.5,
    overheadMultiplier: 1.0,
    littleLambMode: '300m',
  });
  const high600 = estimateTop5Totals({
    model: 'measured_333m_5090',
    usdPerGpuHr: 0.65,
    overheadMultiplier: 1.0,
    littleLambMode: '600m',
  });
  assert.ok(low300.costUsd >= 163_000 && low300.costUsd <= 164_000, `Expected ~163.2k low floor, got ${low300.costUsd}`);
  assert.ok(high600.costUsd >= 290_000 && high600.costUsd <= 292_000, `Expected ~291.0k high floor, got ${high600.costUsd}`);

  // linear_ned_103m self-consistency check (~$0.728/GPU-hr at 100k tok/s/GPU)
  const lin = estimateTop5Totals({
    model: 'linear_ned_103m',
    usdPerGpuHr: 0.5,
    overheadMultiplier: 1.0,
    littleLambMode: '300m',
  });
  const impliedRate = lin.costUsd / lin.gpuHours;
  assert.ok(impliedRate > 0.72 && impliedRate < 0.74, `Expected ~$0.73/GPU-hr implied rate, got ${impliedRate}`);

  assert.equal(RIVAL_COST_LEDGER.length, 9);
  assert.equal(RIVAL_COST_LEDGER.filter((r) => r.top5).length, 5);
  for (const rival of RIVAL_COST_LEDGER) {
    assert.ok(rival.sources.length >= 1, `${rival.name} must have at least one primary source URL`);
    for (const s of rival.sources) {
      assert.match(s.href, /^https:\/\//, `${rival.name} source URL must use https://: ${s.href}`);
    }
  }
  for (const s of SOURCE_LEDGER) {
    assert.match(s.href, /^https:\/\//, `SOURCE_LEDGER URL must use https://: ${s.href}`);
  }
  const bfclV4 = SOURCE_LEDGER.find((s) => s.id === 'bench-bfcl-v4');
  assert.ok(bfclV4, 'SOURCE_LEDGER must include BFCL v4 receipt');
  assert.match(bfclV4.title, /11\.1%/);
  assert.match(bfclV4.title, /0\.0%/);
  assert.match(bfclV4.title, /n=440/);
});

test('press-pack v2.6, bouts, and HF Space pass zero-drift regression guards', () => {
  const pressJson = read('src/data/press-pack.json');
  const pressMd = read('public/press/press-pack.md');
  const boutJournalism = read('src/data/boutJournalism.ts');
  const factoryModels = read('src/components/FactoryModelsView.astro');
  const firstCards = read('src/lib/firstCards.ts');
  const spaceConfig = read('space/src/lib/spaceConfig.ts');
  const boutsTab = read('space/src/components/BoutsTab.tsx');
  const terminalTab = read('space/src/components/TerminalTab.tsx');

  // Press Pack v2.6 invariants
  assert.match(pressJson, /"version":\s*"2\.6"/);
  assert.match(pressJson, /\/press\/verify/);
  assert.match(pressMd, /https:\/\/nothingup\.org\/press\/verify/);
  assert.doesNotMatch(pressJson, /where larger 270M–360M models shine/i);
  assert.doesNotMatch(pressMd, /where larger 270M–360M models shine/i);
  assert.doesNotMatch(pressMd, /BFCL v4 Multi-Turn:\s*11\.1%/i);

  // Hardware & stale version/token guards
  for (const [label, body] of [
    ['FactoryModelsView.astro', factoryModels],
    ['firstCards.ts', firstCards],
    ['press-pack.json', pressJson],
    ['spaceConfig.ts', spaceConfig],
    ['BoutsTab.tsx', boutsTab],
    ['TerminalTab.tsx', terminalTab],
  ] as const) {
    assert.doesNotMatch(body, /single rented (GPU|RTX)/i, `${label} must not say single rented GPU/RTX`);
    assert.doesNotMatch(body, /Press Pack v2\.4/i, `${label} must not reference Press Pack v2.4`);
    assert.doesNotMatch(body, /65\.2B/i, `${label} must use canonical 65.1B tokens`);
  }

  // Bout #7 IBM Granite-4.0-350M architecture error guard + stale boutJournalism checks
  const graniteSection = boutJournalism.split("'ibm-granite':")[1]?.split("'multiverse-littlelamb':")[0] ?? '';
  assert.ok(graniteSection.length > 0, 'Must find ibm-granite chronicle section');
  assert.doesNotMatch(graniteSection, /Mamba2/i, 'Bout #7 Granite-4.0-350M must not say Mamba2');
  assert.match(graniteSection, /Dense GQA Transformer/i);
  assert.doesNotMatch(boutJournalism, /429×|429 times/);
  assert.doesNotMatch(boutJournalism, /65\.2\s*billion/i);
  assert.doesNotMatch(boutJournalism, /Google takes RULER 4K.*LAMBADA \(40\.0% vs 37\.2%\)/);
  assert.doesNotMatch(boutJournalism, /beats Falcon-Tool.*Adversarial Safety \(32\.1% vs 33\.3%\)/);

  // Broken HF Space route guard
  assert.doesNotMatch(spaceConfig, /\/leaderboard\/bouts['"]/);
  assert.match(spaceConfig, /SPACE_VERIFY_URL\s*=\s*'https:\/\/nothingup\.org\/press\/verify'/);
});
