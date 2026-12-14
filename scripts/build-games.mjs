#!/usr/bin/env node
/**
 * Unified game bundler for Drake's World, Sovereign Australia (Masaq Risk), and all sandboxed
 * cartridge games + offline service-worker manifest (public/games/offline.json).
 *
 * Uses Vite 8's bundled `rolldown` directly (no extra dependency, native Rust speed, no esbuild needed).
 *
 * Usage:
 *   node scripts/build-games.mjs [--only=drake|masaq-risk|cartridges] [--dev] [--watch]
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

function resolveGamesSrc() {
  if (process.env.GAMES_DIR) return resolve(process.env.GAMES_DIR, 'src');
  return resolve(dirname(require.resolve('@nothingup/games/package.json')), 'src');
}

let cachedRolldown = null;
async function loadRolldown() {
  if (cachedRolldown) return cachedRolldown;
  try {
    cachedRolldown = await import('rolldown');
    return cachedRolldown;
  } catch {
    // rolldown is Vite 8's dependency; resolve newest copy from pnpm's store.
    const store = resolve(root, 'node_modules/.pnpm');
    if (existsSync(store)) {
      const dirs = readdirSync(store)
        .filter((d) => /^rolldown@\d/.test(d))
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
      for (const d of dirs) {
        const pkgPath = resolve(store, d, 'node_modules/rolldown/package.json');
        if (!existsSync(pkgPath)) continue;
        const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
        const entry = typeof pkg.exports?.['.'] === 'string'
          ? pkg.exports['.']
          : pkg.exports?.['.']?.import || pkg.module || pkg.main || 'dist/esm/index.mjs';
        const modPath = resolve(dirname(pkgPath), entry);
        if (existsSync(modPath)) {
          cachedRolldown = await import(pathToFileURL(modPath).href);
          return cachedRolldown;
        }
      }
    }
  }
  throw new Error('[games] rolldown not found in node_modules (run pnpm install)');
}

function hashTree(dir, h, base = dir) {
  if (!existsSync(dir)) return;
  for (const ent of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = resolve(dir, ent.name);
    if (ent.isDirectory()) hashTree(p, h, base);
    else {
      h.update(p.slice(base.length));
      h.update(readFileSync(p));
    }
  }
}

function computeHash(dirs) {
  const h = createHash('sha256');
  for (const d of dirs) hashTree(d, h, d);
  return h.digest('hex').slice(0, 16);
}

function isUpToDate(hashPath, outputs, currentHash) {
  return (
    !process.env.FORCE_GAME_REBUILD &&
    outputs.every((p) => existsSync(p)) &&
    existsSync(hashPath) &&
    readFileSync(hashPath, 'utf8').trim() === currentHash
  );
}

/**
 * Load game registry metadata without requiring pre-compiled `games/dist/*.js`:
 * prefers `games.json` if present, falls back to parsing `src/registry.ts`, then `@nothingup/games/registry`.
 */
async function loadGameRegistry(gamesSrc) {
  const jsonPath = resolve(gamesSrc, 'games.json');
  if (existsSync(jsonPath)) return JSON.parse(readFileSync(jsonPath, 'utf8'));
  const regTs = resolve(gamesSrc, 'registry.ts');
  if (existsSync(regTs)) {
    const src = readFileSync(regTs, 'utf8');
    const entries = [];
    for (const m of src.matchAll(/\{[^{}]*\bid:\s*'([^']+)'[^{}]*\}/g)) {
      const block = m[0];
      const pick = (k) => block.match(new RegExp(`\\b${k}:\\s*'([^']+)'`))?.[1];
      const id = pick('id');
      const kind = pick('kind');
      const href = pick('href');
      if (id && kind && href) {
        entries.push({ id, kind, href, folder: pick('folder'), entry: pick('entry') });
      }
    }
    if (entries.length > 0) return entries;
  }
  const mod = await import('@nothingup/games/registry');
  return mod.GAMES;
}

async function bundleIife({ rd, input, outfile, dev, plugins = [], watch = false }) {
  mkdirSync(dirname(outfile), { recursive: true });
  const opts = {
    input,
    plugins,
    logLevel: 'silent',
    output: {
      file: outfile,
      format: 'iife',
      minify: !dev,
      comments: { legal: false },
    },
  };
  if (watch) {
    rd.watch(opts);
    return;
  }
  await rd.build(opts);
}

async function bundleStandalone({ rd, gamesSrc, name, entryRel, watchDirs, outRel, hashRel, dev, watch }) {
  const outfile = resolve(root, outRel);
  const hashPath = resolve(root, hashRel);
  const currentHash = computeHash(watchDirs.map((d) => resolve(gamesSrc, d)));
  if (!watch && isUpToDate(hashPath, [outfile], currentHash)) {
    console.log(`[${name}] up-to-date (${currentHash}); skipping rebuild`);
    return;
  }
  await bundleIife({ rd, input: resolve(gamesSrc, entryRel), outfile, dev, watch });
  if (!watch) {
    writeFileSync(hashPath, `${currentHash}\n`);
    console.log(`[${name}] built ${outRel} (${currentHash})`);
  }
}

async function bundleCartridges({ rd, gamesSrc, dev }) {
  const GAMES = await loadGameRegistry(gamesSrc);
  const cartridges = GAMES.filter((g) => g.kind === 'cartridge' && g.folder);
  const buildHashPath = resolve(root, 'public/games/.build-hash');
  const currentHash = computeHash([gamesSrc]);
  const outputs = [
    resolve(root, 'public/games/offline.json'),
    ...cartridges.map((g) => resolve(root, `public/games/${g.id}/sandbox.js`)),
  ];
  if (isUpToDate(buildHashPath, outputs, currentHash)) {
    console.log(`[games] up-to-date (${currentHash}); skipping rebuild`);
    return;
  }
  for (const g of cartridges) {
    const outfile = resolve(root, `public/games/${g.id}/sandbox.js`);
    const virtualId = `\0sandbox-${g.id}.ts`;
    const cartPath = resolve(gamesSrc, g.folder, g.entry || 'cartridge.ts');
    const sandboxPath = resolve(gamesSrc, 'engine/sandbox.ts');
    const entryCode = `import cart from ${JSON.stringify(cartPath)};\nimport { bootSandbox } from ${JSON.stringify(sandboxPath)};\nbootSandbox(cart);\n`;
    await bundleIife({
      rd,
      input: virtualId,
      outfile,
      dev,
      plugins: [{
        name: `virtual-sandbox-${g.id}`,
        resolveId(id) { return id === virtualId ? id : null; },
        load(id) { return id === virtualId ? entryCode : null; },
      }],
    });
  }
  console.log(`[games] built ${cartridges.length} sandbox bundle${cartridges.length === 1 ? '' : 's'} in public/games/`);

  // Offline service-worker asset list for cartridge games (public/play-sw.js)
  const pub = resolve(root, 'public');
  const walk = (dir) =>
    existsSync(resolve(pub, dir))
      ? readdirSync(resolve(pub, dir), { withFileTypes: true }).flatMap((d) =>
          d.isDirectory() ? walk(`${dir}/${d.name}`) : [`/${dir}/${d.name}`],
        )
      : [];
  const files = [
    ...walk('art/kraken'),
    ...walk('art/rockgiant'),
    ...cartridges.flatMap((g) => walk(`games/${g.id}/voice`)),
    ...walk('drake/sounds').filter((f) => f.endsWith('.mp3') && !/\/v-[0-9a-f]+\.mp3$/.test(f)),
    '/games/icon-192.png', '/games/icon-512.png', '/games/icon-inky-192.png', '/games/icon-rumble-192.png', '/play.webmanifest',
  ].filter((f) => !f.endsWith('.png') || f.startsWith('/games/icon-'));
  const pages = ['/play', ...cartridges.map((g) => g.href)];
  const hash = createHash('sha256');
  for (const f of [...files].sort()) {
    hash.update(f);
    if (existsSync(resolve(pub, f.slice(1)))) hash.update(readFileSync(resolve(pub, f.slice(1))));
  }
  hash.update(readFileSync(resolve(pub, 'play-sw.js')));
  const version = hash.digest('hex').slice(0, 12);
  writeFileSync(resolve(pub, 'games/offline.json'), JSON.stringify({ version, pages, files }, null, 1));
  writeFileSync(buildHashPath, `${currentHash}\n`);
  console.log(`[games] offline list ${version}: ${pages.length} pages, ${files.length} files (public/games/offline.json)`);
}

export async function buildAllGames({ only = null, dev = false, watch = false } = {}) {
  const gamesSrc = resolveGamesSrc();
  const rd = await loadRolldown();

  if (!only || only === 'drake') {
    await bundleStandalone({
      rd, gamesSrc, name: 'drake', entryRel: 'drake/view/main.ts',
      watchDirs: ['drake', 'engine'], outRel: 'public/drake/engine.js', hashRel: 'public/drake/.build-hash',
      dev, watch,
    });
  }
  if (!only || only === 'masaq-risk') {
    await bundleStandalone({
      rd, gamesSrc, name: 'masaq-risk', entryRel: 'masaq-risk/view/client.ts',
      watchDirs: ['masaq-risk', 'engine'], outRel: 'public/masaq-risk/engine.js', hashRel: 'public/masaq-risk/.build-hash',
      dev, watch,
    });
  }
  if (!only || only === 'cartridges') {
    await bundleCartridges({ rd, gamesSrc, dev });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const onlyArg = process.argv.find((a) => a.startsWith('--only='))?.slice('--only='.length) ?? null;
  const dev = process.argv.includes('--dev');
  const watch = process.argv.includes('--watch');
  buildAllGames({ only: onlyArg, dev, watch }).catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
}
