// Lightweight helper for addressing a model's chat page, split out of CommandPalette so callers
// such as Chat.tsx never pull the heavy palette data/JSON into their bundle.

import foreign from '@/data/foreign.json';

const FOREIGN_PAGES = new Set<string>((foreign as { keys: string[] }).keys);

export interface ChatHrefModel {
  kind: 'thorp' | 'foreign';
  model?: string | null;
  ship_key: string;
}

/** A model's chat address, as a thread records it: the ship's own tab for our ships, the harbour ship's
 *  for a foreign one that has a page, and the retired /chat (which now opens the console) for one that
 *  does not. The ship key is used as it is written (`300k:2980e0eca706`): its colon is a legal path
 *  character, and percent-encoding it misses the route. */
export const chatHref = (m: ChatHrefModel): string => {
  if (m.kind === 'foreign') {
    const key = String(m.model || '');
    return FOREIGN_PAGES.has(key) ? `/foreign/${key}/chat` : `/try?model=${encodeURIComponent(key)}`;
  }
  return `/try?ship=${encodeURIComponent(m.ship_key)}`;
};
