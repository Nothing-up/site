#!/usr/bin/env node
/**
 * Bundle Drake's World (src/game/drake/view/main.ts) into one script, public/drake/engine.js, which the host page
 * fetches once and puts inside the sandboxed frame. Generated; git-ignored. `--watch` rebuilds on change,
 * `--dev` skips minifying.
 *
 * esbuild comes with Vite (no extra dependency); it is not importable from here under pnpm, so this calls its
 * command-line binary.
 */
import { spawnSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const gamesSrc = process.env.GAMES_DIR
  ? resolve(process.env.GAMES_DIR, 'src')
  : resolve(dirname(require.resolve('@nothingup/games/package.json')), 'src');
// esbuild is Vite's, not a dependency of the site: a fresh pnpm install puts no link to it in node_modules/.bin, so
// fall back to the copy in pnpm's store (the newest version there)
function findEsbuild() {
  const linked = resolve(root, 'node_modules/.bin/esbuild');
  if (existsSync(linked)) return linked;
  const store = resolve(root, 'node_modules/.pnpm');
  if (!existsSync(store)) return '';
  const versions = readdirSync(store).filter((d) => /^esbuild@\d/.test(d)).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  for (const v of versions) {
    const b = resolve(store, v, 'node_modules/esbuild/bin/esbuild');
    if (existsSync(b)) return b;
  }
  return '';
}
const bin = findEsbuild();
if (!bin) {
  console.error('[drake] esbuild not found in node_modules (run pnpm install)');
  process.exit(1);
}
const outfile = resolve(root, 'public/drake/engine.js');
mkdirSync(dirname(outfile), { recursive: true });

const args = [
  resolve(gamesSrc, 'drake/view/main.ts'),
  '--bundle', '--format=iife', '--target=es2020', '--legal-comments=none', '--log-level=warning',
  '--outfile=' + outfile,
];
if (!process.argv.includes('--dev')) args.push('--minify');

if (process.argv.includes('--watch')) {
  args.push('--watch');
  spawn(bin, args, { stdio: 'inherit' });
} else {
  const r = spawnSync(bin, args, { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
  console.log('[drake] built public/drake/engine.js');
}
