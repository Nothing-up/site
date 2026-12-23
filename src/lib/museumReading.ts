// What a museum exhibit can be read as (23 December 2026, Justin: "All the items in the musuem should be able to be
// read in the kindle style and/or sent to a users kindle").
//
// Most of the objects cannot be reprinted here: bells, films, court records, archives still in copyright. So every
// exhibit opens on the museum's own guide to it, made from the text on its placard and nothing else: what it is, why it
// matters, who holds it, whether it can be seen, what could not be checked, and the sources. Where the Library holds a
// free text that belongs with it, that text follows, chapter by chapter (src/data/museum-readings.json says which, and
// what each one is to the object). The Library serves the text (/api/book); no copy of it is kept with the site.

import { readingBlocks, type Block } from './readingBlocks';
import { esc, makeEpub } from './epubMake';
import readings from '../data/museum-readings.json';

export interface ReadingExhibit {
  key: string; title: string; register: string; inscribed: number | null; dates: string; medium: string; languages: string[];
  label: string; significance: string; conservation: string; access: string; note: string;
  sources: { label: string; href: string }[];
}
export interface ReadingLender { name: string; city: string; country_name: string; about: string }
export interface ReadingWing { name: string; description: string }

/** a free text in the Library that belongs with an exhibit */
export interface BookOf {
  id: string; title: string; author: string;
  /** `text`: a transcription or translation of the object; `companion`: a book about the same subject */
  kind: 'text' | 'companion';
  /** one sentence: what this text is to the object */
  about: string;
}
export type GuideBlock = Block | { kind: 'link'; text: string; href: string };
export interface ReadChapter { title: string; blocks: GuideBlock[] }

export const bookOf = (key: string): BookOf | null => (readings as Record<string, BookOf>)[key] ?? null;

/** an exhibit its community or holder has closed is not opened here either */
export const isClosed = (access: string): boolean => access === 'closed at the community’s request' || access === 'closed';

const REGISTER: Record<string, string> = { international: 'International', 'asia-pacific': 'Asia-Pacific', australian: 'Australian' };
const CONSERVATION: Record<string, string> = {
  digitised: 'It has been digitised.',
  'partly digitised': 'Part of it has been digitised.',
};
const ACCESS: Record<string, string> = {
  open: 'Access to it is open.',
  'partly open': 'Access to it is partly open.',
  conditions: 'Access to it is under its holder’s conditions.',
  'in the reading room': 'It can be read in its holder’s reading room.',
};

/** The museum's guide to an exhibit: the first chapter of every reading, from the placard's own words. */
export function guide(e: ReadingExhibit, lenders: ReadingLender[], wings: ReadingWing[]): ReadChapter {
  const p = (text: string): GuideBlock => ({ kind: 'p', text });
  const h = (text: string): GuideBlock => ({ kind: 'h3', text });
  const sentence = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}${/[.!?]$/.test(text) ? '' : '.'}`;
  const out: GuideBlock[] = [{ kind: 'by', text: [e.dates, e.medium, e.languages.join(', ')].filter(Boolean).join(' · ') }];
  if (e.label) out.push(p(e.label));
  if (e.significance) out.push(h('Why it matters'), p(e.significance));
  if (lenders.length) {
    out.push(h('Who holds it'));
    for (const x of lenders) out.push(p(`${[x.name, x.city, x.country_name].filter(Boolean).join(', ')}. ${x.about || ''}`.trim()));
  }
  out.push(h('Can it be seen?'), p([
    CONSERVATION[e.conservation] ?? (e.conservation ? sentence(e.conservation) : ''),
    ACCESS[e.access] ?? (e.access ? sentence(e.access) : ''),
    e.note,
  ].filter(Boolean).join(' ')));
  out.push(h('On the register'), p(`UNESCO’s Memory of the World, ${REGISTER[e.register] ?? e.register} Register${e.inscribed ? `, inscribed in ${e.inscribed}` : ''}.`));
  if (wings.length) {
    out.push(h('Where it hangs'));
    for (const w of wings) out.push(p(`${w.name}. ${w.description}`.trim()));
  }
  if (e.sources.length) out.push(h('Sources'), ...e.sources.map((s): GuideBlock => ({ kind: 'link', text: s.label, href: s.href })));
  return { title: 'About this exhibit', blocks: out };
}

export interface LoadedBook { text: string; chapters: { title: string; at: number }[]; body: [number, number] | null; rights: string }

/** A chapter with no headings of its own is still cut, so one page is never a whole book. */
const LONGEST = 60_000;

/** The Library's text as chapters: its own where it shows them, equal parts at paragraph breaks where it does not. */
export function bookChapters(b: LoadedBook): ReadChapter[] {
  const [from, to] = b.body ?? [0, b.text.length];
  const marks = b.chapters.filter((c) => c.at >= from && c.at < to).map((c) => ({ title: c.title.replace(/^#+\s*/, ''), at: c.at }));
  if (!marks.length || b.text.slice(from, marks[0].at).trim()) marks.unshift({ title: marks.length ? 'Opening' : '', at: from });
  const out: ReadChapter[] = [];
  marks.forEach((m, i) => {
    const end = marks[i + 1]?.at ?? to;
    const cuts: string[] = [];
    let at = m.at;
    while (at < end) {
      let stop = end;
      if (end - at > LONGEST * 1.25) {
        const br = b.text.indexOf('\n\n', at + LONGEST);
        if (br > 0 && br < end) stop = br;
      }
      const piece = b.text.slice(at, stop);
      if (piece.trim()) cuts.push(piece);
      at = stop;
    }
    cuts.forEach((piece, n) => {
      const title = m.title ? (n ? `${m.title} (${n + 1})` : m.title) : `Part ${out.length + 1}`;
      out.push({ title, blocks: opening(readingBlocks(piece), n ? '' : m.title) });
    });
  });
  return out;
}

/** The lines at a chapter's start that its title already says are not said twice. */
function opening(blocks: Block[], title: string): Block[] {
  const flat = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const said = flat(title);
  let n = 0;
  while (said && n < Math.min(4, blocks.length) && blocks[n].text.length <= 120 && flat(blocks[n].text) && said.includes(flat(blocks[n].text))) n += 1;
  return blocks.slice(n);
}

const loading = new Map<string, Promise<LoadedBook>>();

/** The text from the Library, asked for once a visit; a failure is forgotten, so asking again tries again. */
export function loadBook(id: string): Promise<LoadedBook> {
  const had = loading.get(id);
  if (had) return had;
  const ask = async (url: string) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status === 404 ? 'the Library does not have it just now' : `the Library answered ${r.status}`);
    return r.json();
  };
  const q = encodeURIComponent(id);
  const job = (async (): Promise<LoadedBook> => {
    const [first, shape] = await Promise.all([ask(`/api/book?id=${q}&offset=0&length=1000000`), ask(`/api/book/chapters?id=${q}`).catch(() => ({}))]);
    if (typeof first.text !== 'string' || !first.text) throw new Error('the Library sent no text');
    let text: string = first.text;
    while (text.length < first.chars) {
      const more = await ask(`/api/book?id=${q}&offset=${text.length}&length=1000000`);
      if (!more.text) throw new Error('the Library sent only part of the text');
      text += more.text;
    }
    return { text, chapters: shape.chapters ?? [], body: Array.isArray(shape.body) && shape.body.length === 2 ? shape.body : null, rights: first.rights_label ?? '' };
  })();
  loading.set(id, job);
  job.catch(() => loading.delete(id));
  return job;
}

function xhtml(b: GuideBlock): string {
  const t = esc(b.text);
  switch (b.kind) {
    case 'h': return `<h2>${t}</h2>`;
    case 'h3': return `<h3>${t}</h3>`;
    case 'v': return `<p class="verse">${t}</p>`;
    case 'm': case 'code': return `<pre>${t}</pre>`;
    case 'hr': return '<hr/>';
    case 'by': return `<p class="small"><i>${t}</i></p>`;
    case 'link': return `<p><a href="${esc(b.href)}">${t}</a></p>`;
    default: return `<p>${t}</p>`;
  }
}

/** The whole reading as an epub: the guide, then the text. The first page says which is which and where it came from. */
export function readingEpub(e: ReadingExhibit, chapters: ReadChapter[], book: BookOf | null, rights = ''): Uint8Array<ArrayBuffer> {
  const front = [
    `<h1>${esc(e.title)}</h1>`,
    '<p>From the Museum in the Library of Nothing Up.</p>',
    `<p class="small">The first chapter is the museum’s own guide. It is not the object, which belongs to its holder.</p>`,
    book ? `<p class="small">The chapters after it are ${esc(book.title)}, by ${esc(book.author)}. ${esc(book.about)}${rights ? ` Rights: ${esc(rights)}.` : ''}</p>` : '',
  ].join('');
  return makeEpub({
    id: `urn:nothing-up:museum:${e.key}`,
    title: e.title,
    author: book ? `Nothing Up; ${book.author}` : 'Nothing Up',
    chapters: [{ title: e.title, body: front }, ...chapters.map((c) => ({ title: c.title, body: `<h2>${esc(c.title)}</h2>${c.blocks.map(xhtml).join('')}` }))],
  });
}

export const epubName = (title: string): string => `${title.normalize('NFKD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '')}.epub`;
