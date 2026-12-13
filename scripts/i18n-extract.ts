// Every string the site's pages would ask to have translated, read from a build (10 December, Justin: translate the
// site's own text here rather than in the browser, PLaMo kept as an optional fallback).
//
// It walks each built page the way the page's translator walks the live one (lib/translationKeys.ts: the same skip
// list, the same attributes, the same key), so every key written here is one the page will look up. The Book is left
// out: it is a publishing job of its own, and the page shows it in English. Text an island draws only after the page
// loads (a fetch, a modal) is not in the build; the page keeps it in English, and `window.__thorpMissing()` in the
// browser lists what it met without a translation, for the next run.
//
//   pnpm build:public && node scripts/i18n-extract.ts            writes i18n/strings.json
//   node scripts/i18n-extract.ts --dist dist-public --out i18n/strings.json
//
// i18n/strings.json is the source list: each key with how many pages show it and the first of them. The
// translations are public/i18n/<code>.json, a key to its translation; i18n/README.md says how they are made.

import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
// @ts-expect-error jsdom ships no types, and @types/jsdom is not a dependency
import { JSDOM } from 'jsdom';
import { ATTRS, BOOK_TEXT, NO_ATTRS, SKIP, translationKey } from '../src/lib/translationKeys.ts';

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(name);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const DIST = arg('--dist', 'dist-public');
const OUT = arg('--out', 'i18n/strings.json');
const EXTRA = arg('--extra', 'i18n/extra.json');
// left in English: the Book (and its chapters), and the private build's admin pages if a private dist is read
const LEFT_OUT = [/^book(\/|\.html$)/, /^admin\//];

function* pages(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* pages(p);
    else if (name.endsWith('.html')) yield p;
  }
}

const found = new Map<string, { pages: number; first: string }>();
let read = 0;
for (const file of pages(DIST)) {
  const rel = relative(DIST, file);
  if (LEFT_OUT.some((re) => re.test(rel))) continue;
  const { window } = new JSDOM(readFileSync(file, 'utf8'));
  const doc = window.document;
  const here = new Set<string>();
  const add = (raw: string) => {
    const k = translationKey(raw);
    if (k) here.add(k);
  };
  const walker = doc.createTreeWalker(doc.body, window.NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const parent = (n as Text).parentElement;
    if (parent && !parent.closest(SKIP) && !parent.closest(BOOK_TEXT)) add((n as Text).data);
  }
  for (const el of doc.body.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(','))) {
    if (el.closest(NO_ATTRS) || el.closest(BOOK_TEXT)) continue;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v) add(v);
    }
  }
  for (const k of here) {
    const got = found.get(k);
    if (got) got.pages++;
    else found.set(k, { pages: 1, first: '/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '') });
  }
  window.close();
  read++;
}

// text an island draws only after load (the translator's own pill, a dialog) that the site wants in the file anyway:
// i18n/extra.json, a list of the strings as the page shows them
try {
  for (const raw of JSON.parse(readFileSync(EXTRA, 'utf8')) as string[]) {
    const k = translationKey(raw);
    if (k && !found.has(k)) found.set(k, { pages: 0, first: '(extra)' });
  }
} catch { /* no extra list */ }

const keys = [...found.keys()].sort();
const out = Object.fromEntries(keys.map((k) => [k, found.get(k)!]));
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
const words = keys.reduce((n, k) => n + k.split(' ').length, 0);
console.log(`${read} pages read, ${keys.length} strings (${words} words) written to ${OUT}`);
