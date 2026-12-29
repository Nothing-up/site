// A chapter of the book, read as a lesson of the Training (20 November, updated for @nothingup/book v40).
//
// There is one text. A chapter is `<part>/<NN-slug>.md` inside `@nothingup/book`, and beside it is its
// sidecar, `<NN-slug>.notes.md`, which holds Quentin Luck's footnotes and, under `### Questions`, what the Training
// asks a reader of that chapter. The epub is built from those two files; this module reads the same two for the
// site. Nothing is copied into `src/data`, so an edit to the chapter is an edit to both.
//
// Server only: it reads the book package at build and on every request of the dev server. The island takes the
// compact index (`loadLessonIndex`) and initial chapter (`loadLessonBySlug`) as props, and fetches any other
// chapter on demand from `/new-here/training/lessons/<slug>.json`.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { loadChapterFile, type ChapterBlock } from './bookChapter';
import { chapters, type BookChapterRef } from './bookManifest';

const require = createRequire(import.meta.url);

export interface DiagramBlock {
  kind: 'diagram';
  /** the drawn PNG under `public/book/diagrams`, or null while the diagram is newer than the last epub build */
  src: string | null;
  /** intrinsic PNG pixel width from the IHDR header, for zero-CLS layout */
  width?: number;
  /** intrinsic PNG pixel height from the IHDR header, for zero-CLS layout */
  height?: number;
}

export type LessonBlock = ChapterBlock;

/** A footnote: its id as the chapter marks it, its number in order of appearance, and its paragraphs. */
export interface LessonNote {
  id: string;
  n: number;
  body: string[];
}

export interface LessonQuestion {
  id: string;
  prompt: string;
  options: string[];
  /** index into options */
  answer: number;
}

/** Compact chapter metadata serialized into every `/new-here/training` page. */
export interface LessonMeta {
  id: string;
  /** the title slug, without the filing number: `the-guessing-machine` */
  slug: string;
  /** sequential chapter number (1..31), excluding `00-*` part intro files */
  chapter: number;
  /** part number (1..5) */
  part: number;
  partRoman: string;
  partTitle: string;
  title: string;
  /** the file the lesson is, relative to the book package root */
  file: string;
  questions: LessonQuestion[];
}

export interface Lesson extends LessonMeta {
  blocks: ChapterBlock[];
  notes: LessonNote[];
}

export const BOOK = '';

/** The book's root directory: BOOK_DIR if set, sibling `../nothingup-book` in local dev, otherwise `@nothingup/book`. */
export function bookRoot(): string {
  if (process.env.BOOK_DIR) {
    const dir = resolve(process.env.BOOK_DIR);
    if (existsSync(resolve(dir, 'book.md'))) return dir;
    throw new Error(`BOOK_DIR does not contain book.md: ${dir}`);
  }
  if (process.env.CI !== 'true') {
    const sibling = resolve(process.cwd(), '../nothingup-book');
    if (existsSync(resolve(sibling, 'book.md'))) return sibling;
  }
  try {
    const dir = dirname(require.resolve('@nothingup/book/package.json'));
    if (existsSync(resolve(dir, 'book.md'))) return dir;
  } catch {
    // fall through to legacy path check
  }
  for (const dir of [resolve(process.cwd(), '..'), process.cwd()]) {
    const legacy = resolve(dir, 'docs/writings/nothing-up-my-sleeve');
    if (existsSync(resolve(legacy, 'book.md'))) return legacy;
  }
  throw new Error('the book package (@nothingup/book) is not installed and no BOOK_DIR is set');
}

/** A chapter's text and its sidecar's, read from the book package at build or request time. */
export interface ChapterSource {
  /** the book package root, for resolving a picture or a diagram */
  base: string;
  file: string;
  sideFile: string;
  text: string;
  side: string;
}

export function readChapterFile(file: string): ChapterSource {
  const base = bookRoot();
  const sideFile = `${file.replace(/\.md$/, '')}.notes.md`;
  const text = readFileSync(resolve(base, file), 'utf8');
  const side = existsSync(resolve(base, sideFile)) ? readFileSync(resolve(base, sideFile), 'utf8') : '';
  return { base, file, sideFile, text, side };
}

/** Read PNG IHDR width & height (bytes 16..23, big-endian uint32) without external dependencies. */
function pngDimensions(filePath: string): { width: number; height: number } | null {
  try {
    const buf = readFileSync(filePath);
    if (buf.length < 24) return null;
    if (buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) return null;
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    return width > 0 && height > 0 ? { width, height } : null;
  } catch {
    return null;
  }
}

/** The PNG the epub builder drew for a mermaid diagram: the first twelve hex digits of the SHA-1 of its source
 *  name the file, and `sync-book.mjs` unpacks the build's diagrams to `public/book/diagrams`. */
export function diagramBlock(source: string, base: string): DiagramBlock {
  const name = `d-${createHash('sha1').update(source).digest('hex').slice(0, 12)}.png`;
  const candidates = [
    resolve(process.cwd(), 'public/book/diagrams', name),
    resolve(base, 'dist/diagrams', name),
    resolve(base, 'public/book/diagrams', name),
  ];
  const hit = candidates.find((p) => existsSync(p));
  if (!hit) return { kind: 'diagram', src: null };
  const dims = pngDimensions(hit);
  return dims
    ? { kind: 'diagram', src: `/book/diagrams/${name}`, width: dims.width, height: dims.height }
    : { kind: 'diagram', src: `/book/diagrams/${name}` };
}

/** The `[^id]: body` lines of a sidecar, as `build_epub.py` reads them: continued on lines indented two spaces. */
export function sidecarFootnotes(side: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  let cur: string[] | null = null;
  for (const line of side.split('\n')) {
    const m = /^\[\^([A-Za-z0-9-]+)\]:\s?(.*)$/.exec(line);
    if (m) {
      cur = [m[2]];
      out.set(m[1], cur);
    } else if (cur && line.startsWith('  ')) cur.push(line.slice(2));
    else if (cur && line.trim() === '') cur.push('');
    else cur = null;
  }
  for (const [id, lines] of out) {
    out.set(
      id,
      lines
        .join('\n')
        .trim()
        .split(/\n\s*\n/)
        .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
        .filter(Boolean),
    );
  }
  return out;
}

/** The `### Questions` block of a sidecar: a numbered line a question, `- [ ]` and `- [x]` lines its choices. */
export function extractQuestions(side: string, file: string, id: string): LessonQuestion[] {
  const start = /^### Questions[ \t]*$/m.exec(side);
  if (!start) return [];
  const rest = side.slice(start.index + start[0].length);
  const end = /^#{2,3} /m.exec(rest);
  const out: LessonQuestion[] = [];
  for (const line of (end ? rest.slice(0, end.index) : rest).split('\n')) {
    const q = /^\d+\.\s+(.+)$/.exec(line);
    const o = /^\s+- \[( |x)\]\s+(.+)$/.exec(line);
    if (q) out.push({ id: `${id}-q${out.length + 1}`, prompt: q[1].trim(), options: [], answer: -1 });
    else if (o && out.length) {
      const last = out[out.length - 1];
      if (o[1] === 'x') {
        if (last.answer !== -1) throw new Error(`${file}: question ${out.length} marks two answers`);
        last.answer = last.options.length;
      }
      last.options.push(o[2].trim());
    } else if (line.trim()) {
      throw new Error(`${file}: a line under Questions is neither a question nor a choice: ${line.trim()}`);
    }
  }
  for (const [i, q] of out.entries()) {
    if (q.options.length < 2 || q.answer === -1) {
      throw new Error(`${file}: question ${i + 1} needs two choices or more and one marked [x]`);
    }
  }
  return out;
}

const PART_ROMAN_NUM: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5 };

function partNumberOf(ref: BookChapterRef): number {
  const fromDir = /^(\d+)-/.exec(ref.part);
  if (fromDir) return Number(fromDir[1]);
  return PART_ROMAN_NUM[ref.partRoman] ?? 0;
}

/** The numbered book chapters in reading order (excluding the five `00-*` part introduction files). */
function courseChapterRefs(): BookChapterRef[] {
  return chapters().filter((ref) => !/(?:^|\/)00-[^/]+\.md$/.test(ref.file));
}

function toMeta(ref: BookChapterRef, chapterNumber: number): LessonMeta {
  const id = `book-${ref.slug}`;
  const { side, sideFile } = readChapterFile(ref.file);
  return {
    id,
    slug: ref.slug,
    chapter: chapterNumber,
    part: partNumberOf(ref),
    partRoman: ref.partRoman,
    partTitle: ref.partTitle,
    title: ref.title,
    file: ref.file,
    questions: extractQuestions(side, sideFile, id),
  };
}

/** Compact metadata + check questions for all numbered chapters. */
export function loadLessonIndex(): LessonMeta[] {
  return courseChapterRefs().map((ref, idx) => toMeta(ref, idx + 1));
}

/** Full parsed chapter (blocks, footnotes, questions) by slug, or null if not a numbered course chapter. */
export function loadLessonBySlug(slug: string): Lesson | null {
  const refs = courseChapterRefs();
  const idx = refs.findIndex((ref) => ref.slug === slug);
  if (idx === -1) return null;
  const ref = refs[idx];
  const meta = toMeta(ref, idx + 1);
  const parsed = loadChapterFile(ref.file);
  return {
    ...meta,
    title: parsed.title || meta.title,
    blocks: parsed.blocks,
    notes: parsed.notes,
  };
}
