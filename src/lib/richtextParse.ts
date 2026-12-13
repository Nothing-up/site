// Pure Markdown + whitelist HTML tokenizer for RichText (no JSX so `node --test` runs directly).
import { safeHref } from './format';

export const HEADINGS: Record<string, number> = { h1: 1, h2: 2, h3: 3, h4: 4 };
export const TABLE = new Set(['table', 'thead', 'tbody', 'tr', 'th', 'td']);
const BLOCK = new Set(['h1', 'h2', 'h3', 'h4', 'p', 'blockquote', 'pre', 'ul', 'ol', 'li', 'br', 'hr', ...TABLE]);
const ALLOWED = new Set([
  ...BLOCK,
  'strong', 'b', 'em', 'i', 'code', 'span', 'div', 'a',
]);
const VOID = new Set(['br', 'hr']);
export const BLOCKISH = /<(?:h[1-4]|p|div|ul|ol|pre|blockquote|li|hr|table)\b/i;

export type El = { tag: string; kids: RichNode[]; href?: string };
export type RichNode = string | El;
export type Segment = { kind: 'prose'; text: string } | { kind: 'code'; lang: string; code: string };

const PUA_LT = '\uE000';
const PUA_GT = '\uE001';
export const unshield = (s: string): string => s.replaceAll(PUA_LT, '<').replaceAll(PUA_GT, '>');

/** Split fenced ```lang ... ``` or ~~~lang ... ~~~ blocks out before prose/markdown rules touch them,
 *  so blank lines, `# comments`, `*` operators and indentation inside code stay untouched (including while streaming). */
export function splitCodeFences(src: string): Segment[] {
  const lines = src.split('\n');
  const out: Segment[] = [];
  let prose: string[] = [];
  let fenceChar = '';
  let fenceLen = 0;
  let lang = '';
  let code: string[] = [];

  const flushProse = (): void => {
    if (prose.length) {
      out.push({ kind: 'prose', text: prose.join('\n') });
      prose = [];
    }
  };

  for (const line of lines) {
    if (!fenceChar) {
      const open = /^[ \t]*(`{3,}|~{3,})([^\n`~]*)$/.exec(line);
      if (open) {
        flushProse();
        fenceChar = open[1][0];
        fenceLen = open[1].length;
        lang = (open[2] || '').trim().split(/\s+/)[0] || '';
        code = [];
        continue;
      }
      prose.push(line);
    } else {
      const trimmed = line.trim();
      if (
        trimmed.length >= fenceLen &&
        trimmed[0] === fenceChar &&
        [...trimmed].every((ch) => ch === fenceChar)
      ) {
        out.push({ kind: 'code', lang, code: code.join('\n') });
        fenceChar = '';
        fenceLen = 0;
        lang = '';
        code = [];
        continue;
      }
      code.push(line);
    }
  }
  if (fenceChar) {
    out.push({ kind: 'code', lang, code: code.join('\n') });
  } else {
    flushProse();
  }
  return out;
}

const TABLE_RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$|^\s*\|\s*:?-+:?\s*\|\s*$/;
const isRow = (line: string): boolean => /^\s*\|.*\|\s*$/.test(line) || (line.includes('|') && line.trim().split('|').length > 2);
const cells = (line: string): string[] => {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  return s.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
};

export function foldTables(src: string): string {
  const lines = src.split('\n');
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (isRow(lines[i]) && i + 1 < lines.length && TABLE_RULE.test(lines[i + 1])) {
      const head = cells(lines[i]);
      const body: string[][] = [];
      let j = i + 2;
      while (j < lines.length && isRow(lines[j]) && !TABLE_RULE.test(lines[j])) body.push(cells(lines[j++]));
      const row = (cs: string[], tag: 'th' | 'td'): string => {
        const padded = cs.length < head.length ? [...cs, ...Array(head.length - cs.length).fill('')] : cs;
        return `<tr>${padded.map((c) => `<${tag}>${c}</${tag}>`).join('')}</tr>`;
      };
      out.push(`<table><thead>${row(head, 'th')}</thead><tbody>${body.map((r) => row(r, 'td')).join('')}</tbody></table>`);
      i = j - 1;
      continue;
    }
    out.push(lines[i]);
  }
  return out.join('\n');
}

export function foldLists(src: string): string {
  const out: string[] = [];
  let items: string[] = [];
  let kind: 'ul' | 'ol' | null = null;
  const flush = (): void => {
    if (items.length && kind) out.push(`<${kind}>${items.join('')}</${kind}>`);
    items = [];
    kind = null;
  };
  for (const line of src.split('\n')) {
    const ul = /^\s*[-*]\s+(.*)$/.exec(line);
    const ol = ul ? null : /^\s*\d+[.)]\s+(.*)$/.exec(line);
    const nextKind = ul ? 'ul' : ol ? 'ol' : null;
    if (nextKind) {
      if (kind && kind !== nextKind) flush();
      kind = nextKind;
      items.push(`<li>${(ul || ol)![1]}</li>`);
    } else {
      flush();
      out.push(line);
    }
  }
  flush();
  return out.join('\n');
}

export function foldQuotes(src: string): string {
  const out: string[] = [];
  let lines: string[] = [];
  const flush = (): void => {
    if (lines.length) out.push(`<blockquote>${lines.join('\n')}</blockquote>`);
    lines = [];
  };
  for (const line of src.split('\n')) {
    const q = /^[ \t]*>[ \t]?(.*)$/.exec(line);
    if (q) {
      lines.push(q[1]);
    } else {
      flush();
      out.push(line);
    }
  }
  flush();
  return out.join('\n');
}

export function foldMarkdown(src: string): string {
  // Shield inline `code` spans first so tags (`<think>`), links, or `*` inside backticks stay literal code.
  const codes: string[] = [];
  const shielded = src.replace(/`([^`\n]+)`/g, (_, c: string) => {
    const idx = codes.length;
    codes.push(c.replaceAll('<', PUA_LT).replaceAll('>', PUA_GT));
    return `\uE002${idx}\uE003`;
  });

  const structured = foldLists(
    foldQuotes(
      foldTables(shielded).replace(/^[ \t]*(?:-{3,}|\*{3,}|_{3,})[ \t]*$/gm, '<hr>'),
    ),
  )
    .replace(/^[ \t]*(#{1,6})[ \t]+(.+?)[ \t]*#*$/gm, (_, h: string, t: string) => {
      const lvl = Math.min(4, h.length);
      return `<h${lvl}>${t}</h${lvl}>`;
    })
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (whole, label: string, rawUrl: string) => {
      const safe = safeHref(rawUrl);
      if (safe === '#' && rawUrl.trim() !== '#') return whole;
      return `<a href="${safe.replaceAll('"', '&quot;')}">${label}</a>`;
    })
    .replace(/\*\*((?:[^*\n]|\*(?!\*))+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\s][^*\n]*?)\*(?![\w*])/g, '$1<em>$2</em>');

  return structured.replace(/\uE002(\d+)\uE003/g, (_, i: string) => `<code>${codes[Number(i)] ?? ''}</code>`);
}

function extractHref(openTag: string): string | undefined {
  const m = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/i.exec(openTag);
  const raw = (m?.[1] ?? m?.[2] ?? m?.[3] ?? '').replaceAll('&quot;', '"').replaceAll('&amp;', '&').trim();
  if (!raw) return undefined;
  const safe = safeHref(raw);
  return safe === '#' && raw !== '#' ? undefined : safe;
}

/** The whitelist tree: tags outside it are dropped and their text kept; only safe `a[href]` survives. */
export function tokenize(src: string): RichNode[] {
  const root: El = { tag: '#root', kids: [] };
  const stack: El[] = [root];
  const push = (t: string): void => {
    if (t) stack[stack.length - 1].kids.push(t);
  };
  const re = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    push(src.slice(last, m.index));
    last = re.lastIndex;
    const tag = m[1].toLowerCase();
    if (!ALLOWED.has(tag)) continue;
    if (m[0].startsWith('</')) {
      const at = stack.map((e) => e.tag).lastIndexOf(tag);
      if (at > 0) stack.length = at;
      continue;
    }
    if (VOID.has(tag) || /\/>$/.test(m[0])) {
      stack[stack.length - 1].kids.push({ tag, kids: [] });
      continue;
    }
    const el: El = tag === 'a' ? { tag, kids: [], href: extractHref(m[0]) } : { tag, kids: [] };
    stack[stack.length - 1].kids.push(el);
    stack.push(el);
  }
  push(src.slice(last));
  return root.kids;
}

const listKind = (line: string | undefined): 'ul' | 'ol' | null =>
  line === undefined ? null : /^\s*[-*]\s+/.test(line) ? 'ul' : /^\s*\d+[.)]\s+/.test(line) ? 'ol' : null;

export function tightenLists(src: string): string {
  const lines = src.split('\n');
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim() && out.length) {
      let j = i + 1;
      while (j < lines.length && !lines[j].trim()) j++;
      const before = listKind(out[out.length - 1]);
      if (before && before === listKind(lines[j])) {
        i = j - 1;
        continue;
      }
    }
    out.push(lines[i]);
  }
  return out.join('\n');
}

export const LONG_CELL = 40;
export const textLen = (n: RichNode): number => (typeof n === 'string' ? unshield(n).trim().length : n.kids.reduce((a, k) => a + textLen(k), 0));
