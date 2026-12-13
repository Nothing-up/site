#!/usr/bin/env node
/**
 * Convert all raw PNG artwork in frontend/public/art/ to WebP (q=82) using cwebp in parallel,
 * removing the raw PNGs once verified so dist-public/ and runtime page transfers drop by ~85-90%.
 *
 * Usage: node frontend/scripts/optimize-art.mjs [--keep-png]
 */
import { readdir, stat, unlink } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { cpus } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ART_DIR = path.resolve(__dirname, '../public/art');
const keepPng = process.argv.includes('--keep-png');

async function main() {
  const entries = (await readdir(ART_DIR)).filter((f) => f.endsWith('.png')).sort();
  if (!entries.length) {
    console.log('optimize-art: no .png files found in', ART_DIR);
    return;
  }
  let beforeBytes = 0;
  let afterBytes = 0;
  let converted = 0;
  const concurrency = Math.max(2, Math.min(8, cpus().length));
  let idx = 0;

  async function worker() {
    while (idx < entries.length) {
      const file = entries[idx++];
      const src = path.join(ART_DIR, file);
      const dst = path.join(ART_DIR, file.replace(/\.png$/, '.webp'));
      const sBefore = await stat(src);
      beforeBytes += sBefore.size;
      await execFileAsync('cwebp', ['-q', '82', '-m', '4', '-quiet', src, '-o', dst]);
      const sAfter = await stat(dst);
      afterBytes += sAfter.size;
      if (!keepPng) await unlink(src);
      converted++;
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const mb = (b) => `${(b / 1024 / 1024).toFixed(1)} MB`;
  const pct = beforeBytes ? ((1 - afterBytes / beforeBytes) * 100).toFixed(1) : '0';
  console.log(`optimize-art: converted ${converted} PNGs -> WebP (${mb(beforeBytes)} -> ${mb(afterBytes)}, saved ${pct}%)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
