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
import { loadChapterFile, type ChapterBlock } from './bookChapter';
import { chapters, type BookChapterRef } from './bookManifest';
import {
  BOOK,
  bookRoot,
  diagramBlock,
  readChapterFile,
  sidecarFootnotes,
  type ChapterSource,
  type DiagramBlock,
  type LessonNote,
} from './bookIo';

export {
  BOOK,
  bookRoot,
  diagramBlock,
  readChapterFile,
  sidecarFootnotes,
  type ChapterSource,
  type DiagramBlock,
  type LessonNote,
};

export type LessonBlock = ChapterBlock;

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
