// What /countries knows beyond its data: the membership corrections, the everyday names people search by, and the
// labs a newcomer is likely to have heard of. Pure, so `node --test` covers it (tests/public/countries-explore.test.ts).

/** Members the stored groupings leave out, though the site tracks the country. Merged in by lib/reach.ts, so every page
 *  that reads a grouping agrees; a row already corrected in the database is not doubled. */
export const MEMBER_ADDITIONS: Record<string, string[]> = {
  eu: ['bg', 'hr', 'ee', 'gr', 'hu', 'lv', 'lt', 'lu', 'ro', 'sk', 'si'],
  brics: ['eg', 'id'],
  commonwealth: ['pg'],
};

/** The full membership of the groupings we track only part of, so a card can say "25 of 27". BRICS is left out: its
 *  own count depends on whether Saudi Arabia, invited but not confirmed, is included. */
export const GROUPING_TOTAL: Record<string, number> = { eu: 27, commonwealth: 56, 'african-union': 55, asean: 11, pif: 18, spdmm: 7 };

export function withMemberAdditions<T extends { key: string; members: string[] }>(alliances: T[]): T[] {
  return alliances.map((a) => {
    const add = (MEMBER_ADDITIONS[a.key] || []).filter((cc) => !a.members.includes(cc));
    return add.length ? { ...a, members: [...a.members, ...add] } : a;
  });
}

/** The stored groupings, then any in src/data/groupings.json the database has not been given yet: their pages are built
 *  from that file, so without this they would open on "no forum is called …". A stored row always wins. */
export function withMissingGroupings<T extends { key: string }>(stored: T[], local: T[]): T[] {
  const have = new Set(stored.map((a) => a.key));
  return [...stored, ...local.filter((a) => !have.has(a.key))];
}

/** "25 of 27 countries" where we track part of a grouping, "7 countries" where we track all of it. */
export function memberCount(key: string, tracked: number): string {
  const total = GROUPING_TOTAL[key];
  if (total && total > tracked) return `${tracked} of ${total} countries`;
  return `${tracked} ${tracked === 1 ? 'country' : 'countries'}`;
}

/** Houses listed a second time under another key: `deepmind` (UK, from the market list) is `google` (Google DeepMind). */
export const DUPLICATE_HOUSES = new Set(['deepmind']);

/** Most labs first, then the better-placed lab, so "most labs first" is what the order is. */
export function byLabCount<T extends { labs: unknown[]; rank: number }>(a: T, b: T): number {
  return b.labs.length - a.labs.length || a.rank - b.rank;
}

/** Everyday names for a country beyond the one on its card. */
export const COUNTRY_ALIASES: Record<string, string[]> = {
  us: ['usa', 'america', 'united states of america', 'u.s.'],
  gb: ['uk', 'england', 'britain', 'great britain', 'scotland', 'wales'],
  ae: ['uae', 'emirates', 'dubai', 'abu dhabi'],
  kr: ['korea'],
  nl: ['holland'],
  cz: ['czech republic'],
  cn: ['prc'],
  tr: ['türkiye', 'turkiye'],
  mm: ['burma'],
  sa: ['ksa'],
  nz: ['aotearoa'],
};

/** Products and former names people know a lab by, when its card does not carry them. */
export const LAB_ALIASES: Record<string, string[]> = {
  openai: ['chatgpt', 'chat gpt', 'sora', 'dall-e'],
  google: ['gemini', 'bard', 'deepmind', 'alphabet'],
  anthropic: ['claude'],
  meta: ['facebook', 'llama', 'meta ai'],
  microsoft: ['copilot', 'bing'],
  xai: ['grok', 'twitter'],
  mistral: ['le chat'],
  alibaba: ['qwen', 'tongyi'],
  moonshot: ['kimi'],
  bytedance: ['tiktok', 'doubao'],
  stability: ['stable diffusion'],
  huggingface: ['hugging face', 'hf'],
};

/** How well a query meets a set of names: 0 is exact, 1 opens a word, 2 is anywhere inside; null is no match. A query of
 *  one or two letters must be exact or open a name, so "us" is the United States and not Russia. */
export function matchScore(query: string, names: (string | undefined)[]): number | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  let best: number | null = null;
  for (const raw of names) {
    const n = (raw || '').toLowerCase();
    if (!n) continue;
    const s = n === q ? 0
      : n.startsWith(q) || (q.length > 2 && n.split(/[\s·/(-]+/).some((w) => w.startsWith(q))) ? 1
        : q.length > 2 && n.includes(q) ? 2 : null;
    if (s !== null && (best === null || s < best)) best = s;
  }
  return best;
}

/** The rows a query meets, best match first; rows that tie keep the order they came in. */
export function searchRows<T>(rows: T[], query: string, names: (row: T) => (string | undefined)[]): T[] {
  return rows
    .map((row, i) => ({ row, i, s: matchScore(query, names(row)) }))
    .filter((x): x is { row: T; i: number; s: number } => x.s !== null)
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .map((x) => x.row);
}

/** Pages worth offering when the words are a subject and not a place or a lab. */
export const TOPICS: { label: string; note: string; href: string; words: string[] }[] = [
  { label: 'Compute & AI market', note: 'chips, data centres and money', href: '/market', words: ['chips', 'gpu', 'gpus', 'data centres', 'datacentres', 'data centers', 'compute', 'funding', 'investment', 'market'] },
  { label: 'Open-source groups', note: 'collectives that belong to no one country', href: '/open-source', words: ['open source', 'open-source', 'collectives', 'community'] },
  { label: 'Research institutions', note: 'universities and public research', href: '/countries/research', words: ['research', 'universities', 'university'] },
  { label: 'Calendar', note: 'summits and AI conferences', href: '/countries/calendar', words: ['calendar', 'events', 'conferences', 'summits'] },
];

export interface KnownLab { key: string; product: string; line: string }
/** The labs a newcomer has most likely met, by the product they met them through. */
export const KNOWN_LABS: KnownLab[] = [
  { key: 'openai', product: 'ChatGPT', line: 'The chatbot that brought AI into everyday conversation.' },
  { key: 'google', product: 'Gemini', line: 'Google’s assistant, and the open Gemma models beside it.' },
  { key: 'anthropic', product: 'Claude', line: 'An assistant built for long documents, writing and code.' },
  { key: 'meta', product: 'Llama', line: 'Models whose weights anyone can download and run.' },
  { key: 'deepseek', product: 'DeepSeek', line: 'The open models that made strong reasoning cheap.' },
  { key: 'alibaba', product: 'Qwen', line: 'An open family in every size, from phone to data centre.' },
  { key: 'mistral', product: 'Mistral', line: 'Europe’s best-known lab, with models for specific jobs.' },
  { key: 'xai', product: 'Grok', line: 'The assistant that lives inside X, formerly Twitter.' },
];
