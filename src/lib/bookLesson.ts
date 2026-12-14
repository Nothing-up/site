// A chapter of the book, read as a lesson of the Training (20 November, Justin: "the training should just mirror the
// books content, so if i change the training content it reflects in the book and vice versa").
//
// There is one text. A chapter is `docs/writings/nothing-up-my-sleeve/<part>/<NN-slug>.md`, and beside it is its
// sidecar, `<NN-slug>.notes.md`, which holds Quentin Luck's footnotes and, under `### Questions`, what the Training
// asks a reader of that chapter. The epub is built from those two files (`epub/build_epub.py`); this module reads
// the same two for the site. Nothing is copied into `src/data`, so an edit to the chapter is an edit to both.
//
// Server only: it reads the repository from the page's frontmatter, at build and on every request of the dev
// server. The island takes the result as a prop and imports nothing from here but the types.
//
// What it reads of a chapter: the title, the epigraph, `## ` sections, paragraphs with **bold**, *italic* and
// `code`, `[^id]` footnote markers, fenced code, and mermaid diagrams. A diagram is shown as the PNG the epub
// builder drew for it, which `epub/publish_site.py` unpacks to `public/book/diagrams/d-<hash>.png`; the hash is
// the builder's (the first twelve hex digits of the SHA-1 of the diagram's source), so a diagram edited since the
// last build has no picture yet and says so. What it does not read yet, it refuses by name rather than print
// wrong: a table, a list, a `peek:` picture.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

const require = createRequire(import.meta.url);

export interface DiagramBlock {
  kind: 'diagram';
  /** the drawn PNG under `public/book/diagrams`, or null while the diagram is newer than the last epub build */
  src: string | null;
}

export type LessonBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'para'; text: string }
  | { kind: 'epigraph'; text: string }
  | { kind: 'code'; text: string }
  | DiagramBlock;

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

export interface Lesson {
  id: string;
  /** the chapter's number in the book, from its file name */
  chapter: number;
  title: string;
  /** the file the lesson is, from the repository's root */
  file: string;
  blocks: LessonBlock[];
  notes: LessonNote[];
  questions: LessonQuestion[];
}

export const BOOK = '';

/** The book's root directory: BOOK_DIR if set, otherwise the installed `@nothingup/book` package. */
export function bookRoot(): string {
  if (process.env.BOOK_DIR) {
    const dir = resolve(process.env.BOOK_DIR);
    if (existsSync(resolve(dir, 'book.md'))) return dir;
    throw new Error(`BOOK_DIR does not contain book.md: ${dir}`);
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
  throw new Error(`the book package (@nothingup/book) is not installed and no BOOK_DIR is set`);
}

/** A chapter's text and its sidecar's, read from the repository at build or request time. `file` is relative
 *  to the repository's root, as the manifest carries it; the sidecar is the same path with `.notes.md`. */
export interface ChapterSource {
  /** the repository's root, for resolving a picture or a diagram */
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

const MERMAID = /^```mermaid\n([\s\S]*?)^```[ \t]*$/gm;
const FENCE = /^```[^\n]*\n([\s\S]*?)^```[ \t]*$/gm;

/** The PNG the epub builder drew for a mermaid diagram: the first twelve hex digits of the SHA-1 of its source
 *  name the file, and `epub/publish_site.py` unpacks the build's diagrams to `public/book/diagrams`. */
export function diagramBlock(source: string, base: string): DiagramBlock {
  const name = `d-${createHash('sha1').update(source).digest('hex').slice(0, 12)}.png`;
  const drawn =
    existsSync(resolve(base, 'dist/diagrams', name)) ||
    existsSync(resolve(process.cwd(), 'public/book/diagrams', name)) ||
    existsSync(resolve(base, 'public/book/diagrams', name));
  return { kind: 'diagram', src: drawn ? `/book/diagrams/${name}` : null };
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
    out.set(id, lines.join('\n').trim().split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean));
  }
  return out;
}

/** The `### Questions` block of a sidecar: a numbered line a question, `- [ ]` and `- [x]` lines its choices. */
function questions(side: string, file: string, id: string): LessonQuestion[] {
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
    } else if (line.trim()) throw new Error(`${file}: a line under Questions is neither a question nor a choice: ${line.trim()}`);
  }
  for (const [i, q] of out.entries()) {
    if (q.options.length < 2 || q.answer === -1) throw new Error(`${file}: question ${i + 1} needs two choices or more and one marked [x]`);
  }
  return out;
}

/** One chapter of the book as a lesson: `part` is the part's folder, `slug` the chapter's file name without `.md`. */
export function loadLesson(part: string, slug: string): Lesson {
  const { base, file, sideFile, text, side } = readChapterFile(`${part}/${slug}.md`);
  const id = `book-${slug}`;

  // fenced blocks leave the text first, so a blank line inside one does not split it
  const held: LessonBlock[] = [];
  const hold = (b: LessonBlock): string => `\n\n@@held:${held.push(b) - 1}@@\n\n`;
  const body = text
    .replace(MERMAID, (_all, src: string) => hold(diagramBlock(src, base)))
    .replace(FENCE, (_all, src: string) => hold({ kind: 'code', text: src.replace(/\n$/, '') }))
    // the figures of speech are tagged for the translators (figures.json); the tags are not the reader's
    .replace(/\[\[fig:[a-z0-9-]+\]\]|\[\[\/fig\]\]/g, '');

  let title = '';
  const blocks: LessonBlock[] = [];
  for (const raw of body.split(/\n\s*\n/)) {
    const chunk = raw.trim();
    if (!chunk) continue;
    const heldAt = /^@@held:(\d+)@@$/.exec(chunk);
    if (heldAt) blocks.push(held[Number(heldAt[1])]);
    else if (chunk.startsWith('# ')) title = chunk.slice(2).trim();
    else if (chunk.startsWith('## ')) blocks.push({ kind: 'heading', text: chunk.slice(3).trim() });
    else if (/^[A-Z][a-z]{2} \d{1,2}, \d{4} · @/.test(chunk)) continue; // the chapter's date line is the writers' own
    else if (chunk.startsWith('>')) blocks.push({ kind: 'epigraph', text: chunk.replace(/^>\s?/gm, '').replace(/\s*\n\s*/g, ' ') });
    else if (/^\|/.test(chunk)) throw new Error(`${file}: a table; the lesson reader does not set tables yet`);
    else if (/^([-*]|\d+\.)\s/.test(chunk)) throw new Error(`${file}: a list; the lesson reader does not set lists yet`);
    else if (chunk.includes('](peek:')) throw new Error(`${file}: a peek: picture; the lesson reader does not set pictures yet`);
    else blocks.push({ kind: 'para', text: chunk.replace(/\s*\n\s*/g, ' ') });
  }
  if (!title) throw new Error(`${file}: no \`# Title\` line`);

  // footnotes are numbered as the reader meets them; a marker with no body is the book check's to refuse
  const bodies = sidecarFootnotes(side);
  const notes: LessonNote[] = [];
  for (const b of blocks) {
    if (b.kind !== 'para') continue;
    for (const m of b.text.matchAll(/\[\^([A-Za-z0-9-]+)\]/g)) {
      if (notes.some((n) => n.id === m[1])) continue;
      const found = bodies.get(m[1]);
      if (!found) throw new Error(`${file}: footnote [^${m[1]}] has no body in ${sideFile}`);
      notes.push({ id: m[1], n: notes.length + 1, body: found });
    }
  }

  return { id, chapter: Number(slug.slice(0, 2)), title, file, blocks, notes, questions: questions(side, sideFile, id) };
}

/** The chapters the Training reads, in the order it reads them. Add a chapter here when it is ready to be a lesson. */
export function loadLessons(): Lesson[] {
  return [loadLesson('01-did-he-who-made-the-lamb-make-thee', '02-the-guessing-machine')];
}
