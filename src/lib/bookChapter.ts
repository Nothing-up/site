// A chapter of the book read as a page (`/book/<slug>`, 2 December). It reads the same two files as the Training's
// lesson reader (`bookLesson.ts`): the chapter and its `<NN-slug>.notes.md` sidecar. It shares that module's
// reading of the repository (`readChapterFile`), its footnotes (`sidecarFootnotes`) and its diagram hash
// (`diagramBlock`), and differs only in what it will not refuse. The lesson reader stops by name at a table, a
// list or a `peek:` picture because a lesson cannot yet set them; half the book has one, so the page reader sets
// a table as a table, a list as a list, and a picture as its caption. The book's own pictures are not in
// `public/` (the epub carries them), so a `peek:` link keeps its words and does not become a broken image.
//
// The blocks are the page's data, not its markup: the Astro page sets them, and `inlineHtml` turns one run of
// the chapter's prose into HTML — bold, italic, code, links, footnote markers — with every other character
// escaped. Server only, like `bookLesson.ts`; no island imports this.
import { diagramBlock, readChapterFile, sidecarFootnotes, type DiagramBlock, type LessonNote } from './bookLesson';

export type ChapterBlock =
  | { kind: 'heading'; text: string; id: string; level: 2 | 3 }
  | { kind: 'para'; text: string }
  | { kind: 'epigraph'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | DiagramBlock;

export interface ChapterText {
  /** the chapter's `# Title` line */
  title: string;
  blocks: ChapterBlock[];
  /** the sidecar's footnotes, numbered as the reader meets their markers */
  notes: LessonNote[];
}

const MERMAID = /^```mermaid\n([\s\S]*?)^```[ \t]*$/gm;
const FENCE = /^```[^\n]*\n([\s\S]*?)^```[ \t]*$/gm;
const DATE_LINE = /^[A-Z][a-z]{2} \d{1,2}, \d{4} · @/;
const FOOTNOTE = /\[\^([A-Za-z0-9-]+)\]/g;
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** The id a `## ` heading is given, matching the anchors the sidecars cite (`@a-ship-made-from-somebody-else-s`). */
export function headingSlug(text: string): string {
  return (
    text
      .replace(/[*`]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  );
}

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function tableBlock(chunk: string): ChapterBlock {
  const lines = chunk
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('|'));
  const rows = lines.slice(1);
  // the markdown table's second line (`| --- | --- |`) is the rule, not a row
  if (rows.length && /^\|?[\s:|-]+\|?$/.test(rows[0])) rows.shift();
  return { kind: 'table', head: cells(lines[0] ?? ''), rows: rows.map(cells) };
}

function listBlock(chunk: string): ChapterBlock {
  const lines = chunk.split('\n').filter((line) => line.trim());
  return {
    kind: 'list',
    ordered: /^\s*\d+\.\s/.test(lines[0] ?? ''),
    items: lines.map((line) => line.replace(/^\s*(?:[-*]|\d+\.)\s+/, '').trim()).filter(Boolean),
  };
}

/** The runs of a block that can carry a footnote marker. */
function textOf(block: ChapterBlock): string {
  switch (block.kind) {
    case 'heading':
    case 'para':
    case 'epigraph':
      return block.text;
    case 'table':
      return [...block.head, ...block.rows.flat()].join('\n');
    case 'list':
      return block.items.join('\n');
    default:
      return '';
  }
}

/**
 * One chapter as the page reads it. The `file` is the manifest's repository-relative path, so the number in the
 * file name is read here and never appears in the address.
 *
 * Throws at build time if the chapter has no `# Title`, or if a footnote marker has no body in its sidecar.
 */
export function loadChapterFile(file: string): ChapterText {
  const { base, text, side, sideFile } = readChapterFile(file);

  // fenced blocks leave the text first, so a blank line inside one does not split it
  const held: ChapterBlock[] = [];
  const hold = (block: ChapterBlock): string => `\n\n@@held:${held.push(block) - 1}@@\n\n`;
  const body = text
    .replace(MERMAID, (_all, source: string) => hold(diagramBlock(source, base)))
    .replace(FENCE, (_all, source: string) => hold({ kind: 'code', text: source.replace(/\n$/, '') }))
    // the figures of speech are tagged for the translators (figures.json); the tags are not the reader's
    .replace(/\[\[fig:[a-z0-9-]+\]\]|\[\[\/fig\]\]/g, '');

  let title = '';
  const blocks: ChapterBlock[] = [];
  const used = new Map<string, number>();
  const headingId = (heading: string): string => {
    const key = headingSlug(heading);
    const n = (used.get(key) ?? 0) + 1;
    used.set(key, n);
    return n === 1 ? key : `${key}-${n}`;
  };

  for (const raw of body.split(/\n\s*\n/)) {
    const chunk = raw.trim();
    if (!chunk) continue;
    const heldAt = /^@@held:(\d+)@@$/.exec(chunk);
    if (heldAt) {
      blocks.push(held[Number(heldAt[1])]);
      continue;
    }
    if (chunk.startsWith('# ')) {
      title = chunk.slice(2).trim();
      continue;
    }
    if (chunk.startsWith('## ')) {
      const heading = chunk.slice(3).trim();
      blocks.push({ kind: 'heading', level: 2, text: heading, id: headingId(heading) });
      continue;
    }
    if (chunk.startsWith('### ')) {
      const heading = chunk.slice(4).trim();
      blocks.push({ kind: 'heading', level: 3, text: heading, id: headingId(heading) });
      continue;
    }
    if (DATE_LINE.test(chunk)) continue; // the chapter's date line is the writers' own, as on the Training's page
    if (chunk.startsWith('>')) {
      blocks.push({ kind: 'epigraph', text: chunk.replace(/^>\s?/gm, '').replace(/\s*\n\s*/g, ' ') });
      continue;
    }
    if (/^\|/.test(chunk)) {
      blocks.push(tableBlock(chunk));
      continue;
    }
    if (/^([-*]|\d+\.)\s/.test(chunk)) {
      blocks.push(listBlock(chunk));
      continue;
    }
    blocks.push({ kind: 'para', text: chunk.replace(/\s*\n\s*/g, ' ') });
  }

  if (!title) throw new Error(`${file}: no \`# Title\` line`);

  // footnotes are numbered as the reader meets them; a marker with no body is refused by name, as in bookLesson
  const bodies = sidecarFootnotes(side);
  const notes: LessonNote[] = [];
  for (const block of blocks) {
    for (const match of textOf(block).matchAll(FOOTNOTE)) {
      const id = match[1];
      if (notes.some((note) => note.id === id)) continue;
      const found = bodies.get(id);
      if (!found) throw new Error(`${file}: footnote [^${id}] has no body in ${sideFile}`);
      notes.push({ id, n: notes.length + 1, body: found });
    }
  }

  return { title, blocks, notes };
}

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => ESCAPES[ch] ?? ch);
}

/** The marks a chapter sets in a line of prose: **bold**, *italic*, `code`. */
function emphasis(text: string): string {
  return text
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)((?:[^*]|\s\*\s)+?)(?<!\s)\*(?!\*)/g, '$1<em>$2</em>');
}

/** A link the page will follow, or null if it is a scheme the book does not use (a `javascript:` in prose). */
function safeHref(href: string): string | null {
  if (/^(?:https?:\/\/|mailto:)/i.test(href)) return href;
  if (href.startsWith('/') || href.startsWith('#')) return href;
  return null;
}

/**
 * One run of the chapter's prose as HTML: its links, emphasis and code set, each `[^id]` a numbered link to the
 * note `prefix-note-<n>`, and everything else escaped. `peek:` links keep their words (the picture is the epub's).
 */
export function inlineHtml(text: string, notes: readonly LessonNote[], prefix: string): string {
  const number = new Map(notes.map((note) => [note.id, note.n]));
  let out = '';
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    out += emphasis(escapeHtml(text.slice(last, match.index)));
    const label = emphasis(escapeHtml(match[1]));
    const href = match[2];
    if (href.startsWith('peek:')) {
      out += `<span class="chapterpeek" title="A picture in the printed book">${label}</span>`;
    } else {
      const safe = safeHref(href);
      out += safe
        ? `<a href="${escapeHtml(safe)}"${/^https?:\/\//i.test(safe) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`
        : label;
    }
    last = match.index + match[0].length;
  }
  out += emphasis(escapeHtml(text.slice(last)));
  return out.replace(FOOTNOTE, (all, id: string) => {
    const n = number.get(id);
    return n === undefined
      ? all
      : `<sup class="chapternote"><a href="#${prefix}-note-${n}" id="${prefix}-mark-${n}" aria-label="note ${n}">${n}</a></sup>`;
  });
}

/** A run of the chapter's prose as plain text, for a page description or a share card. */
export function plainText(text: string): string {
  return text
    .replace(LINK, '$1')
    .replace(FOOTNOTE, '')
    .replace(/[*`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
