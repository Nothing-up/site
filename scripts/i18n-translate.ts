// The working half of the shipped translations (10 December): what a language still needs, in chunks a translator can
// take one at a time, and the merge that checks each finished chunk and folds it into public/i18n/<code>.json.
//
//   node scripts/i18n-translate.ts todo <code> [--size 250]   writes i18n/work/<code>/todo-NN.json
//   node scripts/i18n-translate.ts merge <code>               folds i18n/work/<code>/done-NN.json in, with checks
//   node scripts/i18n-translate.ts status                     how much of i18n/strings.json each language holds
//
// A todo chunk is a list of [English, the first page it is on]; its done file numbers the translations by their place
// in the chunk, {"0": "…", "1": "…"} (the English is not repeated; a string left out stays in English). The merge keeps a translation only if it holds every {0}-style placeholder the
// English holds, keeps the glossary's names as written, and gives the site's own name as the language's signed one;
// what it refuses is listed and stays out (the page shows that string in English). A key i18n/strings.json no longer
// has is dropped from the file, so a language's file is exactly the site's current text.
//
// Who translates: Claude, in a Claude Code session (i18n/README.md). These files are site text, not training text:
// they never go on a shelf (the Claude-outputs rule).

import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const STRINGS = 'i18n/strings.json';
const WORK = 'i18n/work';
const OUT = 'public/i18n';
const LANGS = 'src/data/languages.json';
const SITE_NAME = 'Nothing Up';
// thorp/translate.py GLOSSARY: names a translation keeps exactly as written
const GLOSSARY = ['Thorp', 'Demiton', 'Liberty Machine', "Schi'mint", 'Vavatch End', 'Sleeper Service', 'Masaq', 'Cohere', 'Qwen', 'Gutenberg'];

type Strings = Record<string, { pages: number; first: string }>;
type Lang = { code: string; name: string; site_name?: string; is_source: boolean };

const strings = (): Strings => JSON.parse(readFileSync(STRINGS, 'utf8'));
const languages = (): Lang[] => (JSON.parse(readFileSync(LANGS, 'utf8')) as { languages: Lang[] }).languages;
const fileFor = (code: string) => join(OUT, `${code}.json`);
const held = (code: string): Record<string, string> =>
  existsSync(fileFor(code)) ? JSON.parse(readFileSync(fileFor(code), 'utf8')) : {};

function langOf(code: string): Lang {
  const l = languages().find((x) => x.code === code && !x.is_source);
  if (!l) throw new Error(`${code} is not one of the site's languages (${LANGS})`);
  return l;
}

const holders = (s: string): string[] => (s.match(/\{\d+\}/g) ?? []).sort();

/** Why a translation is refused, or null when it is kept. */
export function refuse(src: string, tr: unknown, siteName: string): string | null {
  if (typeof tr !== 'string' || !tr.trim()) return 'empty';
  if (holders(src).join() !== holders(tr).join()) return `placeholders ${holders(src).join(' ')} became ${holders(tr).join(' ') || 'none'}`;
  for (const g of GLOSSARY) if (src.includes(g) && !tr.includes(g)) return `the name ${g} was not kept`;
  if (src.includes(SITE_NAME) && siteName && !tr.includes(siteName) && !tr.includes(SITE_NAME)) return `the site's name is not ${siteName}`;
  return null;
}

function todo(code: string, size: number): void {
  langOf(code);
  const have = held(code);
  const all = strings();
  const need = Object.keys(all).filter((k) => !(k in have));
  // grouped by page, so a chunk reads as the pages it comes from and a short label has its neighbours for context
  need.sort((a, b) => all[a].first.localeCompare(all[b].first) || a.localeCompare(b));
  const dir = join(WORK, code);
  mkdirSync(dir, { recursive: true });
  // a done file belongs to the todo it was translated from: new chunks would pair it with the wrong strings
  const unmerged = readdirSync(dir).filter((f) => f.startsWith('done-'));
  if (unmerged.length) throw new Error(`${dir} has ${unmerged.join(', ')} not merged yet: run merge ${code} first`);
  for (const f of readdirSync(dir)) if (f.startsWith('todo-')) renameSync(join(dir, f), join(dir, `old-${f}`));
  let n = 0;
  for (let i = 0; i < need.length; i += size, n++) {
    const chunk = need.slice(i, i + size).map((k) => [k, all[k].first]);
    writeFileSync(join(dir, `todo-${String(n).padStart(2, '0')}.json`), JSON.stringify(chunk, null, 0).replace(/\],\[/g, '],\n[') + '\n');
  }
  console.log(`${code}: ${need.length} strings to translate, in ${n} chunks under ${dir}`);
}

function merge(code: string): void {
  const lang = langOf(code);
  const siteName = lang.site_name || SITE_NAME;
  const dir = join(WORK, code);
  const out = held(code);
  let kept = 0;
  const refused: string[] = [];
  for (const f of existsSync(dir) ? readdirSync(dir).sort() : []) {
    if (!f.startsWith('done-')) continue;
    const todoFile = join(dir, f.replace('done-', 'todo-'));
    const src = JSON.parse(readFileSync(todoFile, 'utf8')) as Array<[string, string]>;
    // numbered ({"0": "…", "1": "…"}), so a line skipped is one string left in English and not every later line
    // paired with the wrong English; a plain list still works, but only if it is exactly the chunk's length
    const raw = JSON.parse(readFileSync(join(dir, f), 'utf8')) as unknown;
    let done: Record<number, unknown>;
    if (Array.isArray(raw)) {
      if (raw.length !== src.length) {
        refused.push(`${f}: ${raw.length} translations for ${src.length} strings, the whole chunk refused`);
        continue;
      }
      done = Object.fromEntries(raw.map((t, i) => [i, t]));
    } else {
      done = raw as Record<number, unknown>;
      const extra = Object.keys(done).filter((n) => !(Number(n) < src.length));
      if (extra.length) refused.push(`${f}: numbers ${extra.join(', ')} are past the chunk's ${src.length} strings`);
    }
    src.forEach(([k], i) => {
      if (!(i in done)) { refused.push(`${f} #${i} ${JSON.stringify(k.slice(0, 60))}: not translated`); return; }
      const why = refuse(k, done[i], siteName);
      if (why) refused.push(`${f} #${i} ${JSON.stringify(k.slice(0, 60))}: ${why}`);
      else { out[k] = (done[i] as string).trim(); kept++; }
    });
    // merged: the pair is put aside, so neither is read again nor paired with a later chunk of the same number
    const kept_ = join(dir, 'merged');
    mkdirSync(kept_, { recursive: true });
    const stamp = `${Date.now()}`;
    renameSync(join(dir, f), join(kept_, `${stamp}-${f}`));
    renameSync(todoFile, join(kept_, `${stamp}-${f.replace('done-', 'todo-')}`));
  }
  const current = strings();
  const sorted = Object.fromEntries(Object.keys(out).filter((k) => k in current).sort().map((k) => [k, out[k]]));
  mkdirSync(OUT, { recursive: true });
  writeFileSync(fileFor(code), JSON.stringify(sorted, null, 0).replace(/","/g, '",\n"') + '\n');
  console.log(`${code}: ${kept} kept from this run, ${Object.keys(sorted).length} of ${Object.keys(current).length} in ${fileFor(code)}`);
  for (const r of refused) console.log(`  refused ${r}`);
}

function status(): void {
  const total = Object.keys(strings()).length;
  for (const l of languages()) {
    if (l.is_source) continue;
    const n = Object.keys(held(l.code)).length;
    console.log(`${l.code.padEnd(8)}${l.name.padEnd(24)}${String(n).padStart(5)} of ${total}`);
  }
}

const [cmd, code] = process.argv.slice(2);
const sizeAt = process.argv.indexOf('--size');
const size = sizeAt > 0 ? Number(process.argv[sizeAt + 1]) || 250 : 250;
if (cmd === 'todo' && code) todo(code, size);
else if (cmd === 'merge' && code) merge(code);
else if (cmd === 'status') status();
else {
  console.error('usage: node scripts/i18n-translate.ts todo <code> [--size 250] | merge <code> | status');
  process.exit(2);
}
