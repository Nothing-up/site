// Shared low-level filesystem and markdown-parsing helpers for @nothingup/book.
// Server-only leaf module so bookManifest.ts, bookChapter.ts, and bookLesson.ts form an acyclic DAG.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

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

/** A footnote: its id as the chapter marks it, its number in order of appearance, and its paragraphs. */
export interface LessonNote {
  id: string;
  n: number;
  body: string[];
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
