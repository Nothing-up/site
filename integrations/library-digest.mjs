// The Library's digest (27 November, the public-launch audit's fix 3): `public/data/library_browse.json` holds every
// book row (361,069 of them, 89 MB), and the Library's front page needs only their counts. This writes
// `public/data/library_browse_digest.json` beside it, the same payload without the rows and with the counts taken
// (src/lib/libraryStats.ts `libraryDigest`, the one place the counting rule lives), whenever the catalogue is newer.
//
// It runs on `astro:config:setup`, so `astro dev` and both builds (`astro build` called directly by deploy.yml as well
// as `pnpm build`) see a current digest. The digest is derived, never edited and not committed (.gitignore).
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { libraryDigest } from '../src/lib/libraryStats.ts';

export const DIGEST_NAME = 'library_browse_digest.json';

export function writeDigest(publicDir, { force = false } = {}) {
  const src = fileURLToPath(new URL('data/library_browse.json', publicDir));
  const out = fileURLToPath(new URL(`data/${DIGEST_NAME}`, publicDir));
  if (!existsSync(src)) return { wrote: false, why: 'no library_browse.json' };
  if (!force && existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs) return { wrote: false, why: 'current' };
  const digest = libraryDigest(JSON.parse(readFileSync(src, 'utf8')));
  const text = JSON.stringify(digest);
  writeFileSync(out, text);
  return { wrote: true, bytes: text.length, books: digest.book_count };
}

export default function libraryDigestIntegration() {
  return {
    name: 'thorp-library-digest',
    hooks: {
      'astro:config:setup': ({ config, logger }) => {
        const r = writeDigest(config.publicDir);
        if (r.wrote) logger.info(`library digest: ${r.books.toLocaleString()} books counted into ${Math.round(r.bytes / 1024)} kB`);
        else if (r.why !== 'current') logger.warn(`library digest not written: ${r.why}`);
      },
    },
  };
}
