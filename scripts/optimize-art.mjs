#!/usr/bin/env node
/**
 * Convert raw PNG/JPG artwork in a directory (default: public/art) to WebP (q=82) using cwebp in parallel,
 * removing the raw originals once verified so dist-public/ and runtime page transfers drop by ~85-90%.
 *
 * Usage: node scripts/optimize-art.mjs [--dir public/bouts] [--keep-source] [--keep-png]
 */
import { readdir, stat, unlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { cpus } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteRoot = path.resolve(__dirname, '..');

function parseDir(argv) {
  const idx = argv.indexOf('--dir');
  if (idx >= 0 && argv[idx + 1]) return path.resolve(siteRoot, argv[idx + 1]);
  const eq = argv.find((a) => a.startsWith('--dir='));
  if (eq) return path.resolve(siteRoot, eq.slice('--dir='.length));
  return path.resolve(siteRoot, 'public/art');
}

const TARGET_DIR = parseDir(process.argv);
const keepSource = process.argv.includes('--keep-source') || process.argv.includes('--keep-png');
const CWEBP = existsSync('/opt/homebrew/bin/cwebp') ? '/opt/homebrew/bin/cwebp' : 'cwebp';
const IMAGE_RE = /\.(png|jpe?g)$/i;

async function main() {
  const entries = (await readdir(TARGET_DIR)).filter((f) => IMAGE_RE.test(f)).sort();
  if (!entries.length) {
    console.log('optimize-art: no .png/.jpg/.jpeg files found in', TARGET_DIR);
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
      const src = path.join(TARGET_DIR, file);
      const dst = path.join(TARGET_DIR, file.replace(IMAGE_RE, '.webp'));
      const sBefore = await stat(src);
      beforeBytes += sBefore.size;
      await execFileAsync(CWEBP, ['-q', '82', '-m', '4', '-quiet', src, '-o', dst]);
      const sAfter = await stat(dst);
      afterBytes += sAfter.size;
      if (!keepSource) await unlink(src);
      converted++;
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const mb = (b) => `${(b / 1024 / 1024).toFixed(2)} MB`;
  const pct = beforeBytes ? ((1 - afterBytes / beforeBytes) * 100).toFixed(1) : '0';
  console.log(`optimize-art: ${path.relative(siteRoot, TARGET_DIR)} — converted ${converted} files -> WebP (${mb(beforeBytes)} -> ${mb(afterBytes)}, saved ${pct}%)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
