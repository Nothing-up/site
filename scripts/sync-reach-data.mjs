#!/usr/bin/env node
/**
 * Sync pinned provenance metadata from a local or exported Nothing-up/reach-data directory
 * into frontend/src/data/reach-data-meta.json.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcIdx = process.argv.indexOf('--from');
const srcDir = srcIdx >= 0 && process.argv[srcIdx + 1]
  ? resolve(process.argv[srcIdx + 1])
  : resolve(root, '.reach-data-export');

if (!existsSync(resolve(srcDir, 'treasury/au.json'))) {
  console.error(`[reach-sync] ${srcDir}/treasury/au.json not found. Run pnpm run reach:export first.`);
  process.exit(1);
}

const treasury = JSON.parse(readFileSync(resolve(srcDir, 'treasury/au.json'), 'utf8'));
const pipeline = JSON.parse(readFileSync(resolve(srcDir, 'energy-pipeline/au.json'), 'utf8'));
const tradePath = resolve(srcDir, 'trade-agreements/au.json');
const tradeAgreements = existsSync(tradePath) ? JSON.parse(readFileSync(tradePath, 'utf8')) : null;
const meta = {
  repo: 'https://github.com/Nothing-up/reach-data',
  license: 'CC-BY-4.0',
  synced: new Date().toISOString().slice(0, 10),
  checked: treasury.checked || '2026-11-30',
  au_pipeline_count: (pipeline.projects || []).length,
  au_trade_agreements_count: (tradeAgreements?.agreements || []).length,
};

writeFileSync(resolve(root, 'src/data/reach-data-meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
console.log(`[reach-sync] updated src/data/reach-data-meta.json (${meta.checked})`);
