#!/usr/bin/env node
// Sync static book assets (EPUB, cover, diagrams) from @nothingup/book into public/book/.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

export function resolveBookDist() {
  if (process.env.BOOK_DIR) {
    return resolve(process.env.BOOK_DIR, 'dist');
  }
  if (process.env.CI !== 'true') {
    const siblingDist = resolve(siteRoot, '../nothingup-book/dist');
    if (existsSync(resolve(siblingDist, 'book.json'))) {
      return siblingDist;
    }
  }
  const pkgPath = require.resolve('@nothingup/book/package.json');
  return resolve(dirname(pkgPath), 'dist');
}

export function syncBook() {
  const srcDist = resolveBookDist();
  if (!existsSync(srcDist)) {
    throw new Error(`@nothingup/book dist folder not found at ${srcDist}`);
  }
  const target = resolve(siteRoot, 'public/book');
  mkdirSync(target, { recursive: true });

  for (const name of ['nothing-up-my-sleeve.epub', 'cover.jpg']) {
    const src = resolve(srcDist, name);
    if (existsSync(src)) {
      cpSync(src, resolve(target, name), { force: true });
    }
  }

  const srcDiagrams = resolve(srcDist, 'diagrams');
  const dstDiagrams = resolve(target, 'diagrams');
  if (existsSync(srcDiagrams)) {
    rmSync(dstDiagrams, { recursive: true, force: true });
    cpSync(srcDiagrams, dstDiagrams, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  syncBook();
}
