// The public-launch fixes' pure parts (27 November): the Library digest, the fallback's read names, the edition's
// education pattern, the authoring-comment stripper and the crawl files. `node --test 'tests/public/*.test.ts'`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { languageStats, libraryDigest, sourceCounts, stageOf, type ShelfBook } from '../../src/lib/libraryStats.ts';
import { snapshotFile, snapshotRead } from '../../src/lib/snapshot.ts';
import { isPrivatePath } from '../../src/lib/edition.ts';
import { stripComments, isExcludedFromSitemap, writeCrawlFiles } from '../../scripts/post-build.mjs';

const book = (id: string, lang: string, source: string, words: number, year: number | null = 1900): ShelfBook =>
  [id, 't', 'a', lang, source, 'novel', 'lay', year, 'published', null, words, [], 'r', 'r'];

test('the digest carries the counts and no rows', () => {
  const books = [book('a', 'en', 'local', 10), book('b', 'en', 'hansard', 5), book('c', 'la', 'local', 7, null), book('rtr-x-v1-no-call-1', 'en', 'reasoning-traces', 2)];
  const full = {
    books,
    branches: [{ key: 'k', name: 'K', variations: [{ key: 'v1', books: [0, 1] }, { key: 'v2', books: [1, 2] }] }],
    sizes: [], languages: { en: 'English' },
  };
  const d = libraryDigest(full);
  assert.equal('books' in d, false);
  assert.equal(d.book_count, 4);
  assert.equal(d.book_words, 24);
  assert.deepEqual(d.branches[0].variations.map((v: any) => [v.key, v.n, v.w, 'books' in v]), [['v1', 2, 15, false], ['v2', 2, 12, false]]);
  assert.equal(d.branches[0].n, 3); // the union, not the sum
  assert.equal(d.branches[0].w, 22);
  assert.deepEqual(d.language_stats, languageStats({ books }));
  assert.deepEqual(d.source_counts, Object.fromEntries(sourceCounts(books)));
  assert.equal(d.language_stages.en.chat.books, 1);
  assert.equal(stageOf(books[3]), 'chat');
});

test('only the listed reads, asked with no query, have a fallback copy', () => {
  assert.equal(snapshotRead('/api/leaderboard'), 'leaderboard');
  assert.equal(snapshotRead('/api/chat/models'), 'chat/models');
  assert.equal(snapshotRead('/api/ladder?x=1'), null);
  assert.equal(snapshotRead('/api/settings/cost'), null);
  assert.equal(snapshotFile('chat/models'), 'chat__models.json');
});

test("a country's education tab is off the public site, its other tabs are not", () => {
  assert.equal(isPrivatePath('/countries/au/education'), true);
  assert.equal(isPrivatePath('/countries/au/education/'), true);
  assert.equal(isPrivatePath('/countries/au/labs'), false);
  assert.equal(isPrivatePath('/countries/au'), false);
  assert.equal(isPrivatePath('/orbitals/masaq/au/education'), true);
  assert.equal(isPrivatePath('/orbitals/masaq/au/education/'), true);
  assert.equal(isPrivatePath('/orbitals/masaq/au/labs'), false);
  assert.equal(isPrivatePath('/orbitals/masaq/au'), false);
});

test('authoring comments go, hydration markers stay', () => {
  const html = '<p><!-- the footer (Justin: "yes") -->a<!-- -->b<!--$--><!--/$--><!--astro:end--><!--[if astro]>server-only<![endif]--></p>';
  assert.equal(stripComments(html), '<p>a<!-- -->b<!--$--><!--/$--><!--astro:end--><!--[if astro]>server-only<![endif]--></p>');
});

test('robots and the sitemap list the kept pages', () => {
  const dir = mkdtempSync(join(tmpdir(), 'crawl-'));
  const r = writeCrawlFiles(dir, ['/', '/library', '/404'], 'https://example.org/');
  assert.deepEqual(r, { pages: 2, sitemap: true });
  assert.match(readFileSync(join(dir, 'robots.txt'), 'utf8'), /Sitemap: https:\/\/example\.org\/sitemap\.xml/);
  const xml = readFileSync(join(dir, 'sitemap.xml'), 'utf8');
  assert.match(xml, /<loc>https:\/\/example\.org\/library\/<\/loc>/);
  assert.doesNotMatch(xml, /404/);
});

test('isExcludedFromSitemap excludes noindex and meta-refresh HTML pages', () => {
  assert.equal(isExcludedFromSitemap('<html><head><meta name="robots" content="noindex, nofollow"></head></html>'), true);
  assert.equal(isExcludedFromSitemap('<html><head><meta http-equiv="refresh" content="0;url=/new"></head></html>'), true);
  assert.equal(isExcludedFromSitemap('<html><head><meta name="robots" content="index, follow"></head></html>'), false);
  assert.equal(isExcludedFromSitemap('<html><head><title>Normal</title></head></html>'), false);
});

test('/lms is private in the public edition', () => {
  assert.equal(isPrivatePath('/lms'), true);
  assert.equal(isPrivatePath('/lms/'), true);
  assert.equal(isPrivatePath('/lms/submissions'), true);
});
