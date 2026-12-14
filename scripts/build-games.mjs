#!/usr/bin/env node
/**
 * Bundle every cartridge in src/game/registry.ts with the sandbox half of the engine into
 * public/games/<id>/sandbox.js (generated; git-ignored). A game marked trust 'outside' always runs from this bundle in
 * a sandboxed frame; any house game can too, at /play/<id>?sandbox, to check it would.
 *
 * esbuild comes with Vite, as in build-drake.mjs: called as a binary, found in node_modules or pnpm's store.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES } from '@nothingup/games/registry';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const gamesSrc = process.env.GAMES_DIR
  ? resolve(process.env.GAMES_DIR, 'src')
  : resolve(dirname(require.resolve('@nothingup/games/package.json')), 'src');
const buildHashPath = resolve(root, 'public/games/.build-hash');

function hashTree(dir, h) {
  for (const ent of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = resolve(dir, ent.name);
    if (ent.isDirectory()) hashTree(p, h);
    else {
      h.update(p.slice(gamesSrc.length));
      h.update(readFileSync(p));
    }
  }
}

const srcHash = createHash('sha256');
hashTree(gamesSrc, srcHash);
const currentHash = srcHash.digest('hex').slice(0, 16);
const allOutputsExist =
  existsSync(resolve(root, 'public/games/offline.json')) &&
  GAMES.filter((g) => g.kind === 'cartridge' && g.folder).every((g) =>
    existsSync(resolve(root, `public/games/${g.id}/sandbox.js`)),
  );
if (
  !process.env.FORCE_GAME_REBUILD &&
  allOutputsExist &&
  existsSync(buildHashPath) &&
  readFileSync(buildHashPath, 'utf8').trim() === currentHash
) {
  console.log(`[games] up-to-date (${currentHash}); skipping rebuild`);
  process.exit(0);
}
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
if (!bin) { console.error('[games] esbuild not found in node_modules (run pnpm install)'); process.exit(1); }

let n = 0;
for (const g of GAMES) {
  if (g.kind !== 'cartridge' || !g.folder) continue;
  const outfile = resolve(root, `public/games/${g.id}/sandbox.js`);
  mkdirSync(dirname(outfile), { recursive: true });
  const entry = `import cart from './${g.folder}/${g.entry || 'cartridge.ts'}';\nimport { bootSandbox } from './engine/sandbox.ts';\nbootSandbox(cart);\n`;
  const r = spawnSync(bin, [
    '--bundle', '--format=iife', '--target=es2020', '--legal-comments=none', '--log-level=warning', '--minify',
    '--loader=ts', `--sourcefile=sandbox-${g.id}.ts`, `--outfile=${outfile}`,
  ], { input: entry, cwd: gamesSrc, stdio: ['pipe', 'inherit', 'inherit'] });
  if (r.status !== 0) process.exit(r.status ?? 1);
  n++;
}
console.log(`[games] built ${n} sandbox bundle${n === 1 ? '' : 's'} in public/games/`);

// The list the games' offline service worker keeps (public/play-sw.js, 28 November 2026): the game pages, and the art,
// sounds and voices the cartridge games load. Generated; git-ignored.
const pub = resolve(root, 'public');
const walk = (dir) => (existsSync(resolve(pub, dir)) ? readdirSync(resolve(pub, dir), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(`${dir}/${d.name}`) : [`/${dir}/${d.name}`])) : []);
const files = [
  ...walk('art/kraken'), ...walk('art/rockgiant'),
  ...GAMES.filter((g) => g.kind === 'cartridge').flatMap((g) => walk(`games/${g.id}/voice`)),
  // Drake's World's own voices (v-*) stay out: it is not one of the offline games
  ...walk('drake/sounds').filter((f) => f.endsWith('.mp3') && !/\/v-[0-9a-f]+\.mp3$/.test(f)),
  '/games/icon-192.png', '/games/icon-512.png', '/games/icon-inky-192.png', '/games/icon-rumble-192.png', '/play.webmanifest',
].filter((f) => !f.endsWith('.png') || f.startsWith('/games/icon-'));
const pages = ['/play', ...GAMES.filter((g) => g.kind === 'cartridge').map((g) => g.href)];
// the version: a hash of every kept file's bytes, so a tablet holding the games offline drops its old art, sounds and
// voices whenever one of them changes (the page registers /play-sw.js?v=<version>, and the worker names its cache by it)
const hash = createHash('sha256');
for (const f of [...files].sort()) { hash.update(f); if (existsSync(resolve(pub, f.slice(1)))) hash.update(readFileSync(resolve(pub, f.slice(1)))); }
hash.update(readFileSync(resolve(pub, 'play-sw.js')));
const version = hash.digest('hex').slice(0, 12);
writeFileSync(resolve(pub, 'games/offline.json'), JSON.stringify({ version, pages, files }, null, 1));
writeFileSync(buildHashPath, `${currentHash}\n`);
console.log(`[games] offline list ${version}: ${pages.length} pages, ${files.length} files (public/games/offline.json)`);
