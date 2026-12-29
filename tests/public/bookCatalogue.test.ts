// The /book page quotes the same build it links to (10 December): book-catalogue.json, which book_catalogue.py
// writes from the published epub, must name the version book.json publishes, and every picture it features must be
// one the publish step kept. `node --test 'tests/public/bookCatalogue.test.ts'`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontend = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(import.meta.url);
const siblingBook = resolve(frontend, '../nothingup-book');
const bookDir =
  process.env.BOOK_DIR
    ? resolve(process.env.BOOK_DIR)
    : process.env.CI !== 'true' && existsSync(resolve(siblingBook, 'dist/book.json'))
      ? siblingBook
      : dirname(require.resolve('@nothingup/book/package.json'));
const read = (p: string) => JSON.parse(readFileSync(resolve(bookDir, p), 'utf8'));
const book = read('dist/book.json');
const catalogue = read('dist/book-catalogue.json');

test('the /book catalogue was read from the version the site publishes', () => {
  assert.equal(
    catalogue.version,
    book.version,
    `book-catalogue.json is ${catalogue.version} but book.json publishes ${book.version}`,
  );
});

test('every featured diagram is a picture the publish step kept', () => {
  for (const d of catalogue.diagrams) {
    assert.ok(existsSync(resolve(frontend, 'public', d.src.replace(/^\//, ''))), `${d.src} (${d.chapter}) is missing`);
  }
});

test('the catalogue has the book: parts, chapters and the samples it quotes', () => {
  assert.ok(catalogue.parts.length > 0);
  assert.ok(catalogue.stats.chapters > 0);
  for (const s of catalogue.samples) assert.ok(s.paragraphs.length > 0, `sample ${s.id} quotes nothing`);
});
