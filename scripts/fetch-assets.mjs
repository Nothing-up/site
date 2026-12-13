#!/usr/bin/env node
// Fetch and/or SHA-256-verify large binary assets pinned in `artifacts.lock.json` (Stage D.2).
//
// Usage:
//   node frontend/scripts/fetch-assets.mjs --verify              # verify every present asset matches its SHA-256
//   node frontend/scripts/fetch-assets.mjs --only=model          # fetch missing model binaries from THORP_ASSETS_BASE_URL
//   THORP_ASSETS_BASE_URL=https://... node frontend/scripts/fetch-assets.mjs

import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const LOCK_PATH = resolve(ROOT, 'artifacts.lock.json');

const args = process.argv.slice(2);
const verifyOnly = args.includes('--verify');
const onlyArg = args.find((a) => a.startsWith('--only='))?.slice(7) || '';

const lock = JSON.parse(await import('node:fs').then((fs) => fs.readFileSync(LOCK_PATH, 'utf8')));
const baseUrl = (process.env[lock.base_url_env || 'THORP_ASSETS_BASE_URL'] || '').replace(/\/+$/, '');

async function sha256File(filePath) {
  return new Promise((ok, bad) => {
    const h = createHash('sha256');
    const s = createReadStream(filePath);
    s.on('data', (c) => h.update(c));
    s.on('end', () => ok(h.digest('hex')));
    s.on('error', bad);
  });
}

let verified = 0;
let fetched = 0;
let missing = 0;
let mismatched = 0;

for (const art of lock.artifacts || []) {
  if (onlyArg && art.kind !== onlyArg && !art.path.startsWith(onlyArg)) continue;
  const full = resolve(ROOT, art.path);
  if (existsSync(full)) {
    const size = statSync(full).size;
    const digest = await sha256File(full);
    if (size !== art.bytes || digest !== art.sha256) {
      console.error(`MISMATCH ${art.path}: expected ${art.bytes}B/${art.sha256.slice(0, 12)}, got ${size}B/${digest.slice(0, 12)}`);
      mismatched++;
    } else {
      verified++;
    }
    continue;
  }
  if (verifyOnly) {
    missing++;
    continue;
  }
  const url = art.url || (baseUrl ? `${baseUrl}/${art.key.split('/').map(encodeURIComponent).join('/')}` : '');
  if (!url) {
    console.warn(`SKIP ${art.path}: missing locally and ${lock.base_url_env || 'THORP_ASSETS_BASE_URL'} is not set`);
    missing++;
    continue;
  }
  const res = await fetch(url);
  if (!res.ok) {
    console.error(`FETCH FAILED ${art.path} (${res.status} ${res.statusText}): ${url}`);
    missing++;
    continue;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const digest = createHash('sha256').update(buf).digest('hex');
  if (buf.length !== art.bytes || digest !== art.sha256) {
    console.error(`DOWNLOAD MISMATCH ${art.path}: expected ${art.bytes}B/${art.sha256.slice(0, 12)}, got ${buf.length}B/${digest.slice(0, 12)}`);
    mismatched++;
    continue;
  }
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, buf);
  fetched++;
  console.log(`FETCHED ${art.path} (${(buf.length / 1e6).toFixed(1)} MB)`);
}

console.log(`fetch-assets: verified=${verified} fetched=${fetched} missing=${missing} mismatched=${mismatched}`);
if (mismatched > 0) process.exit(1);
