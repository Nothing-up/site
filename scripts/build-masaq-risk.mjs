#!/usr/bin/env node
/**
 * Bundle Masaq's Reach — Sovereign Australia (packages/games/src/masaq-risk/view/client.ts)
 * into public/masaq-risk/engine.js with SHA-256 hash caching.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const gamesSrc = process.env.GAMES_DIR
  ? resolve(process.env.GAMES_DIR, 'src')
  : resolve(dirname(require.resolve('@nothingup/games/package.json')), 'src');
const srcDir = resolve(gamesSrc, 'masaq-risk');
const engineDir = resolve(gamesSrc, 'engine');
const outfile = resolve(root, 'public/masaq-risk/engine.js');
const hashPath = resolve(root, 'public/masaq-risk/.build-hash');

function hashTree(dir, h) {
  if (!existsSync(dir)) return;
  for (const ent of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = resolve(dir, ent.name);
    if (ent.isDirectory()) hashTree(p, h);
    else {
      h.update(p.slice(root.length));
      h.update(readFileSync(p));
    }
  }
}

const h = createHash('sha256');
hashTree(srcDir, h);
hashTree(engineDir, h);
const currentHash = h.digest('hex').slice(0, 16);

if (
  !process.env.FORCE_GAME_REBUILD &&
  existsSync(outfile) &&
  existsSync(hashPath) &&
  readFileSync(hashPath, 'utf8').trim() === currentHash
) {
  console.log(`[masaq-risk] up-to-date (${currentHash}); skipping rebuild`);
  process.exit(0);
}

function findEsbuild() {
  const linked = resolve(root, 'node_modules/.bin/esbuild');
  if (existsSync(linked)) return linked;
  const store = resolve(root, 'node_modules/.pnpm');
  if (!existsSync(store)) return '';
  const versions = readdirSync(store)
    .filter((d) => /^esbuild@\d/.test(d))
    .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  for (const v of versions) {
    const b = resolve(store, v, 'node_modules/esbuild/bin/esbuild');
    if (existsSync(b)) return b;
  }
  return '';
}

const bin = findEsbuild();
if (!bin) {
  console.error('[masaq-risk] esbuild not found in node_modules (run pnpm install)');
  process.exit(1);
}

mkdirSync(dirname(outfile), { recursive: true });
const args = [
  resolve(srcDir, 'view/client.ts'),
  '--bundle',
  '--format=iife',
  '--target=es2020',
  '--legal-comments=none',
  '--log-level=warning',
  '--outfile=' + outfile,
];
if (!process.argv.includes('--dev')) args.push('--minify');

const r = spawnSync(bin, args, { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status ?? 1);
writeFileSync(hashPath, `${currentHash}\n`);
console.log(`[masaq-risk] built public/masaq-risk/engine.js (${currentHash})`);
