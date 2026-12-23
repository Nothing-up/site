#!/usr/bin/env node
// The Library document (wings, collections, editions, each size's selection) has one source: the engine's
// src/nothingup/corpus/library-v1.json, which the API serves and library_refresh writes. The site keeps a copy at
// src/data/library/library-v1.json for its build-time room pages. This copies the engine's over the site's, or with
// --check fails when they differ (23 December 2026: the two copies were aligned and the engine made the source).
//
//   node scripts/sync-library-doc.mjs           copy the engine's document into the site
//   node scripts/sync-library-doc.mjs --check   exit 1 when the copies differ; skip when no engine checkout is beside the site
//
// ENGINE_DIR points at the engine checkout; the default is ../nothingup-engine beside the site.
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const engineRoot = resolve(process.env.ENGINE_DIR || resolve(siteRoot, '../nothingup-engine'));
const source = resolve(engineRoot, 'src/nothingup/corpus/library-v1.json');
const target = resolve(siteRoot, 'src/data/library/library-v1.json');
const check = process.argv.includes('--check');

if (!existsSync(source)) {
  const msg = `no engine Library document at ${source}`;
  if (check) {
    console.log(`sync-library-doc: skipped (${msg})`);
    process.exit(0);
  }
  console.error(`sync-library-doc: ${msg}; set ENGINE_DIR to the engine checkout`);
  process.exit(1);
}

const same = existsSync(target) && readFileSync(source).equals(readFileSync(target));
if (check) {
  if (same) {
    console.log('sync-library-doc: the site and engine Library documents match');
    process.exit(0);
  }
  console.error('sync-library-doc: src/data/library/library-v1.json differs from the engine\'s; run `pnpm sync:library`');
  process.exit(1);
}
if (same) {
  console.log('sync-library-doc: already in step');
} else {
  copyFileSync(source, target);
  console.log(`sync-library-doc: copied ${source} -> ${target}`);
}
