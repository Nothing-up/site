// Splits text containing backtick-wrapped inline code spans into structured segments
// so Astro templates can render <code> elements safely without raw HTML injection.

export interface InlineCodeSegment {
  text: string;
  isCode: boolean;
}

export function splitInlineCode(text: string): InlineCodeSegment[] {
  return text.split(/(`[^`]+`)/g).map((part) =>
    part.startsWith('`') && part.endsWith('`') && part.length > 2
      ? { text: part.slice(1, -1), isCode: true }
      : { text: part, isCode: false },
  );
}
