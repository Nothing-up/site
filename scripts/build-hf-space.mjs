#!/usr/bin/env node
/**
 * Build the self-contained Ned Kelly 100M Hugging Face Static Space directly from nothingup-site
 * into `../charter-v6/exports/hf-space-ned-kelly-100m/`, preserving `README.md` and `deploy_space.sh`.
 *
 * Usage:
 *   node scripts/build-hf-space.mjs
 */

import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  unlinkSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteRoot = path.resolve(__dirname, '..');
const spaceRoot = path.join(siteRoot, 'space');
const configPath = path.join(spaceRoot, 'vite.config.ts');
const outDir = path.resolve(siteRoot, '..', 'charter-v6', 'exports', 'hf-space-ned-kelly-100m');
const assetsDir = path.join(outDir, 'assets');
const modelsSrc = path.join(siteRoot, 'public', 'models', '100m');
const modelsDst = path.join(outDir, 'models', '100m');
const MODEL_FILES = ['manifest.json', 'tokenizer.json', 'weights.bin', 'default-mcp-servers.json'];

function formatMb(bytes) {
  return `${(bytes / 1_000_000).toFixed(2)} MB`;
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function main() {
  mkdirSync(outDir, { recursive: true });

  // Clean previous hashed assets while preserving README.md and deploy_space.sh
  if (existsSync(assetsDir)) {
    rmSync(assetsDir, { recursive: true, force: true });
  }

  // Remove stale root-level default-mcp-servers.json now that it lives under models/100m/
  const staleRootMcp = path.join(outDir, 'default-mcp-servers.json');
  if (existsSync(staleRootMcp)) {
    unlinkSync(staleRootMcp);
  }

  const viteBin = path.join(siteRoot, 'node_modules', '.bin', 'vite');
  if (!existsSync(viteBin)) {
    throw new Error(`vite binary not found at ${viteBin}`);
  }

  const res = spawnSync(viteBin, ['build', '--config', configPath], {
    cwd: siteRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PUBLIC_EDITION: '1',
    },
  });

  if (res.status !== 0) {
    throw new Error(`Vite build failed with exit code ${res.status ?? 'unknown'}`);
  }

  // Copy model bundle into ./models/100m/ (skip unchanged large files by size + mtime)
  mkdirSync(modelsDst, { recursive: true });
  const copied = [];
  for (const name of MODEL_FILES) {
    const src = path.join(modelsSrc, name);
    const dst = path.join(modelsDst, name);
    if (!existsSync(src)) {
      throw new Error(`Required model bundle asset missing: ${src}`);
    }
    const srcStat = statSync(src);
    const upToDate =
      existsSync(dst) &&
      statSync(dst).size === srcStat.size &&
      statSync(dst).mtimeMs >= srcStat.mtimeMs;
    if (!upToDate) {
      copyFileSync(src, dst);
      copied.push(`${name} (copied)`);
    } else {
      copied.push(`${name} (cached)`);
    }
  }

  // Verify emitted index.html and assets use relative paths (no root-absolute /assets/ or /models/)
  const indexHtmlPath = path.join(outDir, 'index.html');
  if (!existsSync(indexHtmlPath)) {
    throw new Error(`Missing built index.html at ${indexHtmlPath}`);
  }
  const indexHtml = readFileSync(indexHtmlPath, 'utf8');
  if (/(?:src|href)=["']\/(?:assets|models)\//.test(indexHtml)) {
    throw new Error('Built index.html contains root-absolute /assets/ or /models/ paths — expected relative ./');
  }

  const assetFiles = existsSync(assetsDir) ? readdirSync(assetsDir).sort() : [];
  const workerFiles = assetFiles.filter((f) => /worker/i.test(f));
  if (workerFiles.length === 0) {
    console.warn('[build-hf-space] Warning: no separate worker chunk detected in assets/ — verifying inline/bundle.');
  }

  let totalAssetBytes = 0;
  console.log('\n[build-hf-space] Emitted Space assets:');
  for (const f of assetFiles) {
    const fp = path.join(assetsDir, f);
    const sz = statSync(fp).size;
    totalAssetBytes += sz;
    console.log(`  assets/${f}  (${formatKb(sz)})`);
  }

  // Sanity check built JS for root-absolute worker/model URLs
  for (const f of assetFiles) {
    if (!f.endsWith('.js')) continue;
    const content = readFileSync(path.join(assetsDir, f), 'utf8');
    if (content.includes('"/assets/') || content.includes("'/assets/")) {
      console.warn(`[build-hf-space] Warning: ${f} contains a literal "/assets/" reference — check worker URL resolution.`);
    }
  }

  // Verify README.md & deploy_space.sh preserved
  for (const keep of ['README.md', 'deploy_space.sh']) {
    if (!existsSync(path.join(outDir, keep))) {
      throw new Error(`Expected preserved Space file missing: ${path.join(outDir, keep)}`);
    }
  }

  let totalModelBytes = 0;
  console.log('[build-hf-space] Model bundle (models/100m/):');
  for (const entry of copied) {
    const name = entry.split(' ')[0];
    const sz = statSync(path.join(modelsDst, name)).size;
    totalModelBytes += sz;
    console.log(`  models/100m/${name}  (${formatMb(sz)}) — ${entry.includes('copied') ? 'copied' : 'up to date'}`);
  }

  console.log(
    `\n[build-hf-space] Done → ${outDir}\n  UI assets: ${formatKb(totalAssetBytes)} raw\n  Models:    ${formatMb(totalModelBytes)}\n  Preserved: README.md, deploy_space.sh\n`,
  );
}

main();
