// Discoveries live in the two orbitals (12 November, Justin: "they should be rather moved to discoveries from demiton
// in the demiton orbital and then the discoveries applicable to the labs and research in the masaq orbital").
//
// - Ends of Invention's discoveries: what our own fleet found. The overview (the doors, the questions, the sieve, the jobs),
//   the skills (the ladder, the route, the chains, every trick), the tests and our stars (lit by size, our ships
//   against Qwen3 4B, the bridge, the sixteen cards). The trick, chain, traits and door pages sit under it. The
//   shipyard's Charting (/shipyard/charting), the same page on another address since 10 November, was retired on
//   13 November: its addresses forward here.
// - Masaq' Reach's discoveries: what is known of the outside models and the research field. The head kinds attention
//   research has named (the star chart), the census's clusters beyond the sixteen cards, and the Qwen 4B mapping
//   still to be sorted. Qwen3 4B's own head census and persona vectors are on its model page in the Reach.
//
// The old /discoveries addresses still answer: each is sent to its new home by `newHome`, so the links already out
// in the world (and in the ledger's essays) keep working.

import tricks from '../data/tricks.json';

export const LIBRARY_DISCOVERIES = '/library/discoveries';
export const SLEEPER_DISCOVERIES = LIBRARY_DISCOVERIES;
/** The Reach's old discoveries address: it forwards to HEAD_KINDS (13 November, Justin: "discoveries should be moved
 *  to the demiton orbital", then "remove it" from Masaq' Reach: the head kinds, the cards beyond the sixteen and the
 *  Qwen mapping are Ends of Invention's discoveries now). */
export const MASAQ_DISCOVERIES = '/orbitals/masaq/discoveries';
/** The head kinds research has named, the census's cards beyond the sixteen and the Qwen 4B mapping, under Ends of Invention's. */
export const HEAD_KINDS = `${SLEEPER_DISCOVERIES}/head-kinds`;
/** Qwen3 4B's page in the Reach, where its head census and persona vectors are read. */
export const QWEN4B_PAGE = '/foreign/qwen3-4b';

/** Masaq' Reach's discoveries tabs: the head kinds (the default), the cards beyond the sixteen, the Qwen 4B mapping. */
export const MASAQ_SUBS = ['kinds', 'cards', 'unsorted'] as const;
export type MasaqSub = (typeof MASAQ_SUBS)[number];

/** Every trick and chain page a static build must know of: the registries' own lists (data/tricks.json, written by
 *  `python -m thorp.dash.trick_keys` from KNOWN_TRICKS and fleet.CHAINS; 13 November: the hand-typed list had 30 of
 *  the 65 tricks, so a pasted address for any other was a 404). */
export const TRICK_KEYS: string[] = tricks.tricks;
export const CHAIN_KEYS: string[] = tricks.chains;
/** The paths under a discoveries base, for getStaticPaths: the tabs, the old aliases, the doors, every trick and chain. */
export const DISCOVERY_PATHS = ['overview', 'two-facts', 'physics', 'maths', 'reasoning', 'philosophy', 'mathematics', 'skills',
  'quantum-tests', 'tests', 'quantum', 'registry', 'stars', 'cards', 'traits', 'head-kinds', 'head-kinds/cards', 'head-kinds/unsorted', ...TRICK_KEYS, ...CHAIN_KEYS.map((k) => `chains/${k}`)];

/** The Stars tabs that left Ends of Invention for the Reach, and where each went. */
const STARS_TAB_HOME: Record<string, string> = {
  census: `${QWEN4B_PAGE}#heads`,
  personas: `${SLEEPER_DISCOVERIES}/personas`, // a page of Ends of Invention's discoveries since 13 November
  beyond: `${HEAD_KINDS}/cards`,
  unsorted: `${HEAD_KINDS}/unsorted`,
};

/** Where an old discoveries address lives now, or null when the address is already at home. Reads `/discoveries/...`
 *  (the old top-level page), and a Stars tab that moved to the Reach under any base (`?tab=census`, ...). The query is
 *  kept, except a moved tab's own. */
export function newHome(address: string): string | null {
  const [pathPart, query = ''] = String(address || '').split('?');
  const path = pathPart.replace(/\/+$/, '') || '/';
  const q = new URLSearchParams(query);
  const tab = q.get('tab');
  // legacy Ends of Invention and Sleeper Service discovery bases: now under /library/discoveries
  for (const OLD of ['/ends-of-invention/discoveries', '/sleeper-service/discoveries']) {
    if (path === OLD || path.startsWith(`${OLD}/`)) {
      const rest = path.slice(OLD.length);
      return `${SLEEPER_DISCOVERIES}${rest}${query ? `?${query}` : ''}`;
    }
  }
  // the Reach's old discoveries address: the same three tabs, now Ends of Invention's
  if (path === MASAQ_DISCOVERIES || path.startsWith(`${MASAQ_DISCOVERIES}/`)) return `${HEAD_KINDS}${path.slice(MASAQ_DISCOVERIES.length)}${query ? `?${query}` : ''}`;
  const isStars = /\/(stars|cards|tells)$/.test(path);
  if (isStars && tab && STARS_TAB_HOME[tab]) return STARS_TAB_HOME[tab];
  // the shipyard's Charting, retired into Ends of Invention's discoveries (13 November, Justin: "is this required
  // http://localhost:4321/shipyard/charting now that everythings in discoveries?", then "Retire it"): its overview
  // is the jobs page, its tells the stars, and its skills and tests the same pages
  if (path === '/shipyard/charting' || path.startsWith('/shipyard/charting/')) {
    const sub = path.slice('/shipyard/charting'.length).replace(/^\//, '').split('/')[0];
    const keep = q.toString() ? `?${q.toString()}` : '';
    if (sub === '' || sub === 'overview') return `${SLEEPER_DISCOVERIES}/jobs`;
    if (sub === 'tells' || sub === 'stars') return `${SLEEPER_DISCOVERIES}/stars${keep}`;
    if (sub === 'cards') return `${SLEEPER_DISCOVERIES}/stars?tab=cards`;
    if (sub === 'two-facts') return `${SLEEPER_DISCOVERIES}/tests?test=chaining`;
    if (sub === 'tests') return `${SLEEPER_DISCOVERIES}/tests${keep}`;
    if (sub === 'skills' || sub === 'quantum' || sub === 'registry') return `${SLEEPER_DISCOVERIES}/skills`;
    return SLEEPER_DISCOVERIES;
  }
  if (path !== '/discoveries' && !path.startsWith('/discoveries/')) return null;
  const rest = path.slice('/discoveries'.length); // '' or '/x/y'
  const search = q.toString() ? `?${q.toString()}` : '';
  if (rest === '' || rest === '/overview') return `${SLEEPER_DISCOVERIES}${search}`;
  if (rest === '/two-facts') return `${SLEEPER_DISCOVERIES}/tests?test=chaining`;
  if (rest === '/registry' || rest === '/quantum') return `${SLEEPER_DISCOVERIES}/skills`;
  if (rest === '/quantum-tests') return `${SLEEPER_DISCOVERIES}/tests${search}`;
  if (rest === '/cards') return `${SLEEPER_DISCOVERIES}/stars?tab=cards`;
  if (rest === '/mathematics') return `${SLEEPER_DISCOVERIES}/maths`;
  return `${SLEEPER_DISCOVERIES}${rest}${search}`;
}
