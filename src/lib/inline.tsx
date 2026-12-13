// A line of text as written, with its three inline marks set and never shown (19 November, the carving: the leaderboard's
// record book and the Training essays were printing their own asterisks and backticks). `**bold**` is set bold,
// `*italic*` italic and `code` as code; any other text passes through as it is. A line with none of the three marks is
// returned whole, so a plain sentence is the same string it was. Pure: no DOM.
import type { ReactNode } from 'react';

export function inline(s: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)/g).map((p, i) => {
    if (p.length > 4 && p.startsWith('**') && p.endsWith('**')) return <b key={i}>{p.slice(2, -2)}</b>;
    if (p.length > 2 && p.startsWith('*') && p.endsWith('*') && !p.startsWith('**')) return <i key={i}>{p.slice(1, -1)}</i>;
    if (p.length > 2 && p.startsWith('`') && p.endsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
    return p;
  });
}
