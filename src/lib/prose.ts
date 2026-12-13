// Plain book text as paragraphs (20 November, the museum's reader). Gutenberg text is hard-wrapped: the lines inside a
// paragraph join with a space; a block of short lines (verse, a table, a list) keeps its lines; a short line in capitals
// is a heading. The same rules as the old reader's (lib/reader.ts rParas), as data a component renders rather than a
// string of HTML.

export type Para = { kind: 'p' | 'h' | 'v'; text: string };

export function paragraphs(text: string): Para[] {
  const out: Para[] = [];
  for (const block of text.split(/\n[ \t]*\n+/)) {
    const b = block.replace(/^\n+|\s+$/g, '');
    if (!b.trim()) continue;
    const lines = b.split('\n');
    const longest = Math.max(...lines.map((l) => l.trim().length));
    if (lines.length <= 2 && longest < 60 && /[A-Z]/.test(b) && b === b.toUpperCase()) out.push({ kind: 'h', text: b.trim() });
    else if (lines.length > 1 && (longest < 56 || lines.filter((l) => /^\s{2,}/.test(l)).length > lines.length / 2)) out.push({ kind: 'v', text: b });
    else out.push({ kind: 'p', text: lines.map((l) => l.trim()).join(' ') });
  }
  return out;
}
