// Discoveries live in the two orbitals (12 November, Justin: "they should be rather moved to discoveries from demiton
// in the demiton orbital and then the discoveries applicable to the labs and research in the masaq orbital").
//
// - Ends of Invention's discoveries: what our own fleet found. The skills (the ladder, the route, the chains, every
//   trick), chaining two facts and our stars (lit by size, the 300k against Qwen3 4B, the sixteen cards). The trick,
//   trait and door pages sit under it. The shipyard's Charting (/shipyard/charting), the same page on another address
//   since 10 November, was retired on 13 November: its addresses forward here.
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

/** Masaq' Reach's discoveries tabs: the head kinds (the default), the cards beyond the sixteen, the Qwen 4B mapping. */
export const MASAQ_SUBS = ['kinds', 'cards', 'unsorted'] as const;
export type MasaqSub = (typeof MASAQ_SUBS)[number];

/** Every trick page a static build must know of: the registry's own list (data/tricks.json, written by
 *  `python -m thorp.dash.trick_keys` from KNOWN_TRICKS; 13 November: the hand-typed list had 30 of
 *  the 65 tricks, so a pasted address for any other was a 404). */
export const TRICK_KEYS: string[] = tricks.tricks;
/** The paths under a discoveries base, for getStaticPaths: the pages, the doors and every trick. */
export const DISCOVERY_PATHS = ['physics', 'maths', 'reasoning', 'philosophy', 'skills', 'tests', 'stars', 'traits', 'personas',
  'head-kinds', 'head-kinds/cards', 'head-kinds/unsorted', ...TRICK_KEYS];

/** Addresses under /library/discoveries that are not pages, and where each leads. The jobs, the quantum tests and the
 *  chains' own pages were retired on 23 December 2026: the API that held their data is gone and no copy was kept
 *  (scripts/build-discoveries-data.py). The rest are older names. public/_redirects says the same for a pasted address. */
export const RETIRED: Record<string, string> = {
  overview: SLEEPER_DISCOVERIES,
  jobs: SLEEPER_DISCOVERIES,
  chains: `${SLEEPER_DISCOVERIES}/skills`,
  registry: `${SLEEPER_DISCOVERIES}/skills`,
  quantum: `${SLEEPER_DISCOVERIES}/skills`,
  'two-facts': `${SLEEPER_DISCOVERIES}/tests?test=chaining`,
  'quantum-tests': `${SLEEPER_DISCOVERIES}/tests?test=chaining`,
  cards: `${SLEEPER_DISCOVERIES}/stars?tab=cards`,
  mathematics: `${SLEEPER_DISCOVERIES}/maths`,
};

/** The Stars tabs that left Ends of Invention for the Reach, and where each went. */
const STARS_TAB_HOME: Record<string, string> = {
  census: `${HEAD_KINDS}/cards`,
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
  // legacy Ends of Invention and Sleeper Service discovery bases, and the first of all, /discoveries: now under
  // /library/discoveries, by way of any address there that has moved again
  for (const OLD of ['/ends-of-invention/discoveries', '/sleeper-service/discoveries', '/discoveries']) {
    if (path === OLD || path.startsWith(`${OLD}/`)) {
      const now = `${SLEEPER_DISCOVERIES}${path.slice(OLD.length)}${query ? `?${query}` : ''}`;
      return newHome(now) || now;
    }
  }
  // the Reach's old discoveries address: the same three tabs, now Ends of Invention's
  if (path === MASAQ_DISCOVERIES || path.startsWith(`${MASAQ_DISCOVERIES}/`)) return `${HEAD_KINDS}${path.slice(MASAQ_DISCOVERIES.length)}${query ? `?${query}` : ''}`;
  const isStars = /\/(stars|cards|tells)$/.test(path);
  if (isStars && tab && STARS_TAB_HOME[tab]) return STARS_TAB_HOME[tab];
  if (path.startsWith(`${SLEEPER_DISCOVERIES}/`)) return RETIRED[path.slice(SLEEPER_DISCOVERIES.length + 1).split('/')[0]] ?? null;
  // the shipyard's Charting, retired into Ends of Invention's discoveries (13 November, Justin: "is this required
  // http://localhost:4321/shipyard/charting now that everythings in discoveries?", then "Retire it"): its overview
  // is the landing now, its tells the stars, and its skills and tests the same pages
  if (path === '/shipyard/charting' || path.startsWith('/shipyard/charting/')) {
    const sub = path.slice('/shipyard/charting'.length).replace(/^\//, '').split('/')[0];
    const keep = q.toString() ? `?${q.toString()}` : '';
    if (sub === 'tells' || sub === 'stars') return `${SLEEPER_DISCOVERIES}/stars${keep}`;
    if (sub === 'cards') return `${SLEEPER_DISCOVERIES}/stars?tab=cards`;
    if (sub === 'two-facts') return `${SLEEPER_DISCOVERIES}/tests?test=chaining`;
    if (sub === 'tests') return `${SLEEPER_DISCOVERIES}/tests${keep}`;
    if (sub === 'skills' || sub === 'quantum' || sub === 'registry') return `${SLEEPER_DISCOVERIES}/skills`;
    return SLEEPER_DISCOVERIES;
  }
  return null;
}
