// The book's addresses (2 December): the manifest between a chapter's file and `/book/<slug>`.
//
// The number in a chapter's file name is a filing number and it has moved twice. A link must not move with it,
// so the address is the title's slug — `05-the-falconer/22-the-octopus.md` is `/book/the-octopus`, never
// `/book/22-the-octopus` — and this module is the only place the number appears. `chapters()` walks the five
// part folders under `docs/writings/nothing-up-my-sleeve/`; the top-level files (the plan, the decisions, the
// notes) and the two asset folders (`epub/`, `pictures/`) are not chapters and are not walked.
//
// Two collisions fail the build here rather than silently shadowing a page: two files cannot have the same
// slug, and a slug cannot equal an entry in `frontend/public/book/`. That folder serves `/book/cover.jpg`,
// `/book/diagrams/…` and `/book/nothing-up-my-sleeve.epub` as static files, and a static file shadows a route
// at the same path. `backend/scripts/check_book_links.py` is the same two checks outside the build, so a chapter added
// by a writer who never runs Astro still fails a check.
//
// Server only: it reads the repository from a page's frontmatter at build and on every request of the dev
// server, as `bookLesson.ts` does. Nothing here goes to an island.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { bookRoot } from './bookLesson';

export interface BookChapterRef {
  /** the title slug, without the file name's number: `the-octopus` */
  slug: string;
  /** the chapter's `# Title`, or a title made from the slug if the file has no heading */
  title: string;
  /** the part's folder, e.g. `05-the-falconer` */
  part: string;
  /** the part's numeral from `book.md`, e.g. `V` */
  partRoman: string;
  /** the part's own title from `book.md`, e.g. `The falconer` */
  partTitle: string;
  /** the chapter's file from the repository's root */
  file: string;
  /** its place in the book's reading order, from 1 */
  order: number;
}

/** The folders the book's files are kept in that are not parts. */
const SKIP_DIRS = new Set(['epub', 'pictures', 'dist', 'notes', '.github', 'node_modules', '.git']);

/** A part folder's own non-chapter files. Kept here so a part can grow one without becoming a page. */
const SKIP_FILES = new Set(['about.md', 'plan.md', 'decisions.md', 'book.md', 'the-beats.md']);

/** `NN-title.md` or `NNx-title.md`: the number is a filing number and the title is what follows it. */
const NUMBERED = /^\d+[a-z]?-(.+)$/;

interface PartMeta {
  roman: string;
  title: string;
}

/** The living book's table in `book.md`: `| I | 01-did-he-… | Did he who made the Lamb make thee? | blurb |`. */
function partMeta(base: string): Map<string, PartMeta> {
  const out = new Map<string, PartMeta>();
  const front = resolve(base, 'book.md');
  if (!existsSync(front)) return out;
  for (const line of readFileSync(front, 'utf8').split('\n')) {
    const m = /^\|\s*([IVXLC]+)\s*\|\s*([a-z0-9-]+)\s*\|\s*([^|]+?)\s*\|/.exec(line);
    if (m) out.set(m[2], { roman: m[1], title: m[3].trim() });
  }
  return out;
}

/** The static files and folders `/book` already serves. A chapter slug must not equal one of these. */
function publicBookEntries(base: string): Set<string> {
  const publicDir = resolve(process.cwd(), 'public/book');
  if (existsSync(publicDir)) return new Set(readdirSync(publicDir));
  const distDir = resolve(base, 'dist');
  if (existsSync(distDir)) {
    return new Set(readdirSync(distDir).filter((n) => n !== 'book.json' && n !== 'book-catalogue.json'));
  }
  throw new Error(`the book's public folder is missing: ${publicDir}`);
}

function slugOf(fileName: string): string {
  return NUMBERED.exec(fileName.replace(/\.md$/, ''))?.[1] ?? fileName.replace(/\.md$/, '');
}

function titleFromSlug(slug: string): string {
  return slug.split('-').map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word)).join(' ');
}

function titleOf(file: string, base: string, slug: string): string {
  const heading = /^#\s+(.+)$/m.exec(readFileSync(resolve(base, file), 'utf8'));
  return heading ? heading[1].trim() : titleFromSlug(slug);
}

/**
 * Every chapter of the book, in reading order: the part folders sorted by their number, and the chapters in
 * each sorted by their file name (so `03-the-method` stays before `03b-the-charter`).
 *
 * Throws at build time on a duplicate slug, on a slug that `frontend/public/book/` shadows, or if the book is
 * not beside the site.
 */
export function chapters(): BookChapterRef[] {
  const base = bookRoot();
  const parts = partMeta(base);
  const taken = publicBookEntries(base);
  const chapters: BookChapterRef[] = [];
  const bySlug = new Map<string, string>();

  for (const entry of readdirSync(base, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || SKIP_DIRS.has(entry.name)) continue;
    const part = parts.get(entry.name) ?? { roman: '', title: entry.name };
    for (const name of readdirSync(resolve(base, entry.name)).sort()) {
      if (!name.endsWith('.md') || name.endsWith('.notes.md')) continue;
      if (SKIP_FILES.has(name) || /^kindred-notes.*\.md$/.test(name)) continue;
      const file = `${entry.name}/${name}`;
      const slug = slugOf(name);

      const duplicate = bySlug.get(slug);
      if (duplicate) throw new Error(`the book has two chapters with the slug "${slug}": ${duplicate} and ${file}`);
      if (taken.has(slug)) {
        throw new Error(`the chapter "${file}" would be /book/${slug}, which a static entry in frontend/public/book/ shadows`);
      }
      bySlug.set(slug, file);

      chapters.push({
        slug,
        title: titleOf(file, base, slug),
        part: entry.name,
        partRoman: part.roman,
        partTitle: part.title,
        file,
        order: chapters.length + 1,
      });
    }
  }

  return chapters;
}

/** One chapter by its address, or undefined if the book has no such slug. */
export function chapterBySlug(slug: string): BookChapterRef | undefined {
  return chapters().find((chapter) => chapter.slug === slug);
}
