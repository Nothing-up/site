// The harbours (UI.md "Harbours"), as typed renderers: the home page's harbour cards (Schi'mint, Vavatch End
// and Masaq' Reach), and one harbour's ships, rules, ships fitting out and the foreign models in Masaq' Reach. Pure:
// each takes the ladder and the ships and returns the HTML string the island writes; the island owns the poll.

import { big, esc, safeHref } from '../../lib/format';
import shipModels from '@/data/ship-models.json';
import { cardCls, crumbCls, emptyCls, pillCls } from '../../lib/ui';
import { artImg, artSrc, flagImg } from './helpers';
import { PUBLIC_EDITION } from '../../lib/edition';
import { BANDS, BAND, bandCardHtml, bandOf, resolveBandKey, sizeOf, type SizeBand } from './bands';

export interface HarbourInfo {
  key: string;
  name?: string | null;
  aka?: string | null;
  about?: string | null;
  where?: string | null;
  depth?: number | null;
  lane?: string | null;
  ship_builder?: string | null;
  foreign?: boolean | null;
  flag?: string | null;
}

export interface HarbourRung {
  preset: string;
  name?: string | null;
  shown?: string | null;
  role?: string | null;
  total?: number | null;
  nominal?: number | null;
  measured?: boolean | null;
  planned?: boolean | null;
  status?: string | null;
  harbour?: string | null;
  params?: number | null;
}

export interface ForeignShip {
  key: string;
  label?: string | null;
  model?: string | null;
  lab?: string | null;
  flag?: string | null;
  flag_name?: string | null;
  chained?: boolean | null;
  params?: number | null;
  total?: number | null;
}

export interface HarbourRun {
  preset?: string | null;
  name?: string | null;
  status?: string | null;
  ft_en?: number | null;
}

export interface HarbourLadder {
  harbours?: HarbourInfo[] | null;
  rungs?: HarbourRung[] | null;
  foreign?: (ForeignShip | Record<string, unknown>)[] | null;
  runs?: HarbourRun[] | null;
}

export interface CandidateShip {
  label?: string | null;
  lab?: string | null;
  why?: string | null;
  source?: string | null;
  params?: number | null;
  total?: number | null;
  name?: string | null;
}

export interface ClassScoreData {
  version?: string | null;
  chaining?: number | null;
  held?: number | null;
  ship?: string | null;
}


/** The harbours are Orbitals now (11 November, Justin: "naming must change and art style accordingly"); the
 *  three old keys stay as aliases so an old address lands on the right one. */
export const HARBOUR_ALIASES: Record<string, string> = {
  phaleron: 'schimint',
  piraeus: 'vavatch-end',
  zayton: 'masaq-reach',
  'ends-of-invention': 'demiton',
};
export const harbourKey = (k: string | null | undefined): string => HARBOUR_ALIASES[String(k || '')] || String(k || '');
export const isOldHarbour = (k: string | null | undefined): boolean => String(k || '') in HARBOUR_ALIASES;

export interface HarbourRoute {
  harbour: string | null;
  sub: 'ships' | 'shipbuilder' | 'berth';
  section: 'training' | 'fitting' | 'charting' | null;
  band: SizeBand | null;
  /** A model of ours (17 November): /shipyard/<key> opens that model's ships by size. */
  model: string | null;
}

/** The models Nothing Up builds, newest first (frontend/src/data/ship-models.json). */
export interface ShipModel { key: string; name: string; art: string; about: string; blurb: string; ships: string; sizes?: string[]; campaign?: string[] }
export const SHIP_MODELS = (shipModels as unknown as { models: ShipModel[] }).models;
export const modelOf = (key: string | null | undefined): ShipModel | null =>
  (key ? SHIP_MODELS.find((m) => m.key === key) || null : null);

export const harbourRoute = (path: string): HarbourRoute => {
  const head = path.split('?')[0].replace(/^#/, '');
  // the factory is not an orbital any more (16 November): /ends-of-invention is its own address
  if (/^\/(?:demiton|ends-of-invention)\/?$/.test(head)) return { harbour: 'demiton', sub: 'ships', section: null, band: null, model: null };
  // a class's ships under the yard too (22 November): /ends-of-invention/class/ned-kelly is /shipyard/ned-kelly's page
  const em = /^\/ends-of-invention\/class\/([a-z0-9-]+)\/?$/.exec(head);
  if (em && modelOf(em[1])) return { harbour: 'schimint', sub: 'shipbuilder', section: null, band: null, model: em[1] };
  // the shipyard is its own address, beside the harbours, not under one: the builder harbour is Schi'mint.
  // /shipyard itself lists the fleet (15 November, Justin: "we shouldn't have the berth here ... we should list
  // all our ships"); /shipyard/<section> opens the SOP at that section. /shipyard/berth is the berth's old
  // address and shows the same fleet page, so a link to it still lands somewhere true.
  if (/^\/shipyard\/berth\/?$/.test(head)) return { harbour: 'schimint', sub: 'shipbuilder', section: null, band: null, model: null };
  const sm = /^\/shipyard(?:\/(training|fitting|charting|raiding))?\/?$/.exec(head);
  if (sm) {
    // the old /shipyard/raiding address is kept as an alias of charting
    const section = sm[1] === 'raiding' ? 'charting' : (sm[1] as HarbourRoute['section']);
    return { harbour: 'schimint', sub: 'shipbuilder', section: section || null, band: null, model: null };
  }
  // a model of ours (17 November): /shipyard/<key> opens that model, and its page lists the ships by size
  const mm = /^\/shipyard\/([a-z0-9-]+)\/?$/.exec(head);
  if (mm && modelOf(mm[1])) {
    return { harbour: 'schimint', sub: 'shipbuilder', section: null, band: null, model: mm[1] };
  }
  // The orbitals' addresses: /ends-of-invention, /orbitals/masaq-reach, and the old /harbours aliases. A
  // size band may sit directly after the harbour (/masaq-reach/xsmall) or after its ships view
  // (/masaq-reach/ships/xsmall), since the trading orbital's All ships view is its own page.
  const m = /^\/(?:orbitals|harbours?)\/([^/]+)(?:\/(ships|shipbuilder|berth)(?:\/(edge|robotics|mobile|on-premise|cloud|xsmall|small|medium|large))?|\/(edge|robotics|mobile|on-premise|cloud|xsmall|small|medium|large))?/.exec(head);
  if (!m) return { harbour: null, sub: 'ships', section: null, band: null, model: null };
  const rawBand = m[3] || m[4];
  const band = resolveBandKey(rawBand) ?? null;
  return { harbour: harbourKey(decodeURIComponent(m[1])), sub: m[2] === 'shipbuilder' ? 'shipbuilder' : m[2] === 'berth' ? 'berth' : 'ships', section: null, band, model: null };
};

const shipRuns = (ladder: HarbourLadder | null | undefined, preset: string): HarbourRun[] =>
  ((ladder && ladder.runs) || []).filter((r) => r.preset === preset && !(r.name || '').startsWith('smoke'));

const scorePlaceholder = `<span>Chaining –</span><span>Qwen 0.54</span>`;

export interface HarbourView { img: string; label: string; note: string }

/** The five views on the back of each harbour's card (11 November, Justin: "the cards to harbours to flip so
 *  each harbour has 5 images showing the different aspects of the harbour"): the harbour's own plate first,
 *  then four more from `HARBOUR_VIEWS` in backend/thorp/dash/art/generate_art.py, which makes the images. */
export const HARBOUR_VIEWS: Record<string, HarbourView[]> = {
  schimint: [
    { img: 'schimint', label: 'the ring', note: 'The first Orbital rising over black water, where a young crew meets its first class.' },
    { img: 'schimint-drill', label: 'the drill', note: 'Crews learn the plainest skills first: rope before sail, the 300k before the 21m.' },
    { img: 'schimint-school', label: 'the chart school', note: 'Where the SOP is taught: the content, the fade, and the content by heart.' },
    { img: 'schimint-berth', label: 'the fitting-out berth', note: 'Augustus, Plato, Francis and Diderot lie half-rigged, each with its own lantern and its own job.' },
    { img: 'schimint-launch', label: 'the first voyage', note: 'A crew pulls away from the rim for its first run: one seed, one voyage, read at the end.' },
  ],
  'vavatch-end': [
    { img: 'vavatch-end', label: 'the yards', note: 'Half-built hulls cradled along the ring: the 70m, 100m and 350m are built here.' },
    { img: 'vavatch-end-slip', label: 'the slip', note: 'A keel as long as a street: the deepest ships are laid down on hired ground.' },
    { img: 'vavatch-end-forge', label: 'the forge', note: 'Heat and hammers for the heavy fittings, the work too hard for the Mac mini.' },
    { img: 'vavatch-end-launch', label: 'the launch', note: 'Down the ways at last: the one moment the whole yard stops to watch.' },
    { img: 'vavatch-end-gate', label: 'the hiring gate', note: 'Gangs are taken on by the hour: the GPUs are hired from Vast.ai and let go when the voyage ends.' },
  ],
  'masaq-reach': [
    { img: 'masaq-reach', label: 'the market', note: 'The Reach by lantern: ships of many worlds trading under one curved hull.' },
    { img: 'masaq-reach-quay', label: 'the quay', note: 'Foreign hulls of every build lie side by side: Qwen, Gemma, Phi and the rest.' },
    { img: 'masaq-reach-scales', label: 'the scales', note: 'Each outside ship is weighed on our decks: logic, cards and held-out books.' },
    { img: 'masaq-reach-exchange', label: 'the exchange', note: 'Where the readings are bargained over; none of these ships is ours to build.' },
    { img: 'masaq-reach-gauge', label: 'the gauge post', note: 'Ships are measured by size, small, medium and large, against our own fleet.' },
  ],
};

/** The home page's two orbitals (12 November, Justin: "the analogy is orbitals for the homepage. The
 *  demiton orbital and then the trading orbital where all the other labs and their ships reside").
 *  Ends of Invention is our own: the lab and every ship it builds, with the training ring and the deep yards as its
 *  berths. The trading orbital is Masaq' Reach, where every other lab and its ships reside; its card opens
 *  the Labs tab. The old harbour pages stay reachable from Ends of Invention's berth links. */
export const DEMITON = {
  key: 'demiton',
  name: 'The Factory',
  aka: 'our yard',
  about: 'our own yard: the lab and the fleet it builds, from the 300k to the 350m. The shipyard draws them; the training ring and the deep yards are its berths.',
  where: 'this Mac mini and the hired yards',
  depth: null,
  lane: 'mac',
  ship_builder: '',
  foreign: false,
  flag: 'demiton',
};

/** The five views on Ends of Invention's own card, in the same order as a harbour's: the ring, then the two berths
 *  where our ships are built, then the tank and the mile where a hull is measured. */
export const DEMITON_VIEWS: HarbourView[] = [
  { img: 'demiton', label: 'the ring', note: 'Our own yard: the ring where the lab builds and sails its fleet, from the 300k to the 350m.' },
  { img: 'schimint', label: 'the training ring', note: 'The first berth: where the youngest ships are laid down and the first class is learned.' },
  { img: 'vavatch-end', label: 'the deep yards', note: 'The second berth: the 70m, 100m and 350m are built on hired ground, too deep for the Mac.' },
  { img: 'towing-tank', label: 'the towing tank', note: 'One small hull after another drawn down the same water, and every reading written in the ledger.' },
  { img: 'measured-mile', label: 'the measured mile', note: 'The marked water where a real hull is timed between two posts, to check what the tank predicted.' },
];

/** The back of a harbour card: the first view large, the five as thumbnails. Images carry `data-src` and are
 *  fetched on the first flip (`views/harbourflip.ts`), so the home page does not load fifteen plates up front. */
const harbourBackHtml = (key: string, name: string, views: HarbourView[], href = `/orbitals/${encodeURIComponent(key)}`): string =>
  `<div class="${cardCls(false, 'card harbourcard hface hback')}" inert aria-label="${esc(name)}: five views">
    <div class="hshotbox"><img class="hshot" data-src="${esc(artSrc(views[0].img))}" alt="${esc(views[0].label)}"></div>
    <div class="hcap"><b class="hcaplabel">${esc(views[0].label)}</b><span class="hcapnote">${esc(views[0].note)}</span></div>
    <div class="hthumbs" role="group" aria-label="${esc(name)} views">${views.map((v, i) =>
      `<button type="button" class="hthumb${i === 0 ? ' on' : ''}" data-hview="${i}" aria-label="${esc(v.label)}" aria-pressed="${i === 0}"><img data-src="${esc(artSrc(v.img))}" alt=""></button>`).join('')}</div>
    <div class="hbackfoot"><a href="${esc(href)}">open ${esc(name)} →</a></div></div>`;

/** The home page: the three orbitals, each a card that flips to its five views. Ends of Invention carries our own fleet
 *  and opens our orbital; the trading orbital carries the houses and opens the Labs view. */
export function harbourCardsHtml(ladder: HarbourLadder | null | undefined): string {
  const hs = (ladder && ladder.harbours) || [];
  const rungs = (ladder && ladder.rungs) || [];
  if (!rungs.length && !hs.length) {
    return `<div class="${emptyCls()}">the orbitals could not be read.${PUBLIC_EDITION ? '' : ' Restart <span class="mono">thorp dash</span> if it was just changed.'}</div>`;
  }
  // The cards are the plate and its name (12 November, Justin: "remove the text from the cards. so that
  // the image shows more", then "have the name on the cards at least tho"): the name lies over the image,
  // nothing else on the front; the flip still opens the five views.
  const demitonFront = `<a class="${cardCls(true, 'card harbourcard hface hfront orbitalfront')}" href="/ends-of-invention" aria-label="Open The Factory, our yard">${artImg('demiton', 'cardart ship')}<span class="orbitalname">The Factory</span></a>`;
  const tradingFront = `<a class="${cardCls(true, 'card harbourcard hface hfront orbitalfront')}" href="/orbitals/masaq" aria-label="Open Masaq' Reach, the trading orbital">${artImg('masaq-reach', 'cardart ship')}<span class="orbitalname">Masaq' Reach</span></a>`;
  const flip = (key: string, name: string, front: string, views: HarbourView[], href: string): string =>
    `<div class="hflip" data-harbour="${esc(key)}"><div class="hflip-inner">${front}${harbourBackHtml(key, name, views, href)}</div>`
    + `<button type="button" class="hflipbtn" data-hflip aria-pressed="false" aria-label="Flip ${esc(name)} to see five views"><span class="hflipicon" aria-hidden="true">⟲</span><span class="hfliptext">5 views</span></button></div>`;
  // Sleeper Service, the museum Orbital (13 November, Justin: "This UNESCO's Memory of the World register deserves it's own
  // Orbital", "it's a museum orbital and must reflect that"): then "the name has to banks culture series inspired"): named for Excession's museum ship, its own pages under
  // /sleeper-service
  const sleeperFront = `<a class="${cardCls(true, 'card harbourcard hface hfront orbitalfront')}" href="/sleeper-service" aria-label="Open Sleeper Service, the museum orbital">${artImg('sleeper-service', 'cardart ship')}<span class="orbitalname">Sleeper Service</span></a>`;
  // the public edition (lib/edition.ts) has no Ends of Invention: its card is left out, the Reach and the museum stay
  return (PUBLIC_EDITION ? '' : flip('demiton', 'The Factory', demitonFront, DEMITON_VIEWS, '/ends-of-invention'))
    + flip('masaq-reach', "Masaq' Reach", tradingFront, HARBOUR_VIEWS['masaq-reach'], '/orbitals/masaq')
    + flip(SLEEPER_KEY, 'Sleeper Service', sleeperFront, SLEEPER_VIEWS, '/sleeper-service');
}

/** Sleeper Service's card key, which the flip (harbourflip.ts) reads its views by. */
export const SLEEPER_KEY = 'sleeper-service';

/** Sleeper Service's five views: the museum ring, its hall, the threshold, the Lenders room and the curator. */
export const SLEEPER_VIEWS: HarbourView[] = [
  { img: 'sleeper-service', label: 'the ring', note: 'The museum Orbital: the documents the world agreed to keep, hung along its inner ring.' },
  { img: 'sleeper-service-hall', label: 'the hall', note: 'The entrance hall, where the wings open off one long gallery.' },
  { img: 'sleeper-service-wing-sealed', label: 'the threshold', note: 'The line drawn across the floor at 1930: beyond it, the Sealed Wing.' },
  { img: 'sleeper-service-lenders', label: 'the lenders', note: 'Every exhibit is on loan from the library or archive that holds it.' },
  { img: 'sleeper-service-curator', label: 'the curator', note: 'The guided tour, still to be built: every ship walks the rooms and is asked about each exhibit.' },
];

/** Masaq' Reach's outside models, one per model key: the registry holds two files for Qwen3-0.6B (one with a
 *  published size and one without), and a band must not draw the same ship twice. The sized entry wins. */
function foreignShips(ladder: HarbourLadder | null | undefined): ForeignShip[] {
  const by = new Map<string, ForeignShip>();
  for (const raw of (ladder && ladder.foreign) || []) {
    const x = raw as ForeignShip;
    const prev = by.get(x.key);
    if (!prev || (sizeOf(prev) == null && sizeOf(x) != null)) by.set(x.key, x);
  }
  return [...by.values()];
}

/** An outside model a goal takes up (s4.model_approaches, a Postgres view, via /api/model-approaches; 13 November, Justin: the
 *  model card should show an existing approach on a model, "made secure in postgres with relations"). */
export type Approach = {
  model_id: string; name: string; lab_key: string; country: string; params: number | null; url: string;
  approaches: { goal_id: string; goal_text: string; goal_status: string; role: string; note: string; expedition_key: string; expedition_name: string }[];
};

const ROLE_WORDS: Record<string, string> = { beat: 'to beat', compare: 'read beside it', study: 'taken apart' };
const normId = (v: unknown): string => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const tailOf = (id: string): string => id.split('/').pop() || id;

/** The approach on a read ship, if a goal takes the model up: its repository id, or its name. */
const approachOn = (x: ForeignShip, cards: Approach[]): Approach | undefined =>
  cards.find((c) => normId(c.model_id) === normId(x.model) || normId(tailOf(c.model_id)) === normId(x.label));

/** The goals that take a model up, as the lines under its card: the goal's id, what the goal does with the model, where it stands. */
const approachLines = (c: Approach, linked: boolean): string => c.approaches.map((a) => {
  const id = linked ? `<a href="/expeditions/${encodeURIComponent(a.expedition_key)}" title="${esc(a.expedition_name)}">${esc(a.goal_id)}</a>` : esc(a.goal_id);
  return `<div class="job">${id}: ${esc(a.goal_text)}</div>
    <div class="foot"><span>${esc(ROLE_WORDS[a.role] || a.role)}${a.note ? ` — ${esc(a.note)}` : ''}</span><span class="${pillCls('accent')}">${esc(a.goal_status)}</span></div>`;
}).join('');

const foreignCard = (x: ForeignShip, harbour: { name?: string | null }, approach?: Approach): string => {
  const p = sizeOf(x);
  return `<a class="${cardCls(true, 'card classcard')}" href="/foreign/${encodeURIComponent(x.key)}">${artImg(x.key, 'cardart ship')}
    <div class="top"><span class="preset">${p ? big(p) : '–'}</span><span class="nm">${flagImg(x.flag, x.flag_name ?? undefined)} ${esc(x.label)}</span></div>
    <div class="job">an outside model in ${esc(harbour.name)}: read-only decks, logic, cards and held-out books</div>
    <div class="foot"><span>${x.chained ? 'chain-graded' : 'no chain grades'}</span><span class="${pillCls('accent')}">foreign</span></div>
    ${approach ? `<div class="k">an approach on this model</div>${approachLines(approach, false)}` : ''}</a>`;
};

/** A model no one has read yet that a goal takes up: its card, with the goals beside it. It is its own card, not a link, so the
 *  goal's id can be one. */
const approachCard = (c: Approach): string => `<div class="${cardCls(false, 'card classcard approachcard')}">${artImg(normId(tailOf(c.model_id)), 'cardart ship')}
    <div class="top"><span class="preset">${c.params ? big(c.params) : '–'}</span><span class="nm">${esc(c.name)}</span></div>
    <div class="k">an approach on this model</div>${approachLines(c, true)}
    <div class="foot"><span><a href="${esc(safeHref(c.url))}" target="_blank" rel="noreferrer">${esc(c.model_id)}</a>: not read on our decks yet</span><span class="${pillCls('accent')}">approach</span></div></div>`;

/** Masaq' Reach, the trading orbital's **All ships** view: every outside ship, biggest first, with the
 *  four size bands as a filter. A filtered view is its own address (`/labs/ships/<band>`), so a
 *  band can be linked and the back button works; the Labs view is the same orbital's other tab (`/labs`). */
function foreignHarbourHtml(ladder: HarbourLadder | null | undefined, h: { name?: string | null }, band: SizeBand | null, approaches: Approach[] = []): string {
  const ships = foreignShips(ladder);
  const info = band ? BAND(band) : null;
  const count = (b: SizeBand): number => ships.filter((x) => bandOf(sizeOf(x)) === b).length;
  const filter = `<div class="sizefilter" role="group" aria-label="filter the outside ships by size">
    <a class="${pillCls(band ? '' : 'accent')}" href="/orbitals/masaq/models">All <span class="s">${ships.length}</span></a>
    ${BANDS.map((b) => `<a class="${pillCls(band === b.key ? 'accent' : '')}" href="/orbitals/masaq/models/${b.key}" title="${esc(b.range)}">${esc(b.name)} <span class="s">${count(b.key)}</span></a>`).join('')}
  </div>`;
  const list = (band ? ships.filter((x) => bandOf(sizeOf(x)) === band) : ships)
    .sort((a, b) => (sizeOf(b) || 0) - (sizeOf(a) || 0));
  const head = `<div class="k" style="grid-column:1/-1">${list.length} outside ship${list.length === 1 ? '' : 's'}${info ? ` in ${esc(info.name.toLowerCase())} <span class="s">${esc(info.range)}` : ' in the Reach'} <span class="s">biggest first: not ours to build, read on our decks</span></div>`;
  return filter + head + (list.length
    ? list.map((x) => foreignCard(x, h, approachOn(x, approaches))).join('')
    : `<div class="${emptyCls()}">no outside model read in this band yet: the largest read here is Qwen3.8-27B at 27B</div>`);
}

/** A country's outside models, biggest first, as the Models view's cards (13 November, Justin: "models should
 *  also go under the countries"): a model is its house's (`lab`), and the house's country is the model's, so
 *  `labCountry` maps house key to country code (a model's own flag is a stand-in like Silicon Valley or
 *  independent, not a country). Every band is here. `labs` narrows them to some houses (the Labs view's
 *  purpose and weights filters). An empty `country` is the models whose house is not listed. */
export function foreignCountryHtml(ladder: HarbourLadder | null | undefined, country: string, labCountry: Record<string, string>, labs: Set<string> | null = null, approaches: Approach[] = []): { count: number; html: string } {
  // a model whose house is not listed (Hugging Face's SmolLM) keeps its own flag when that is a country of the Reach
  const known = new Set(Object.values(labCountry));
  const of = (x: ForeignShip): string => (x.lab ? labCountry[x.lab] : '') || (x.flag && known.has(x.flag) ? x.flag : '');
  const list = foreignShips(ladder)
    .filter((x) => of(x) === country && (!labs || (x.lab != null && labs.has(x.lab))))
    .sort((a, b) => (sizeOf(b) || 0) - (sizeOf(a) || 0));
  // a model a goal takes up that the Reach has not read has no ship card: it gets its own, so the approach is not lost
  const unread = approaches.filter((c) => c.country === country && !foreignShips(ladder).some((x) => approachOn(x, [c])));
  return {
    count: list.length + unread.length,
    html: list.map((x) => foreignCard(x, { name: "Masaq' Reach" }, approachOn(x, approaches))).join('') + unread.map(approachCard).join(''),
  };
}

/** A country's outside models by type and family (16 November, Justin: "this page has to group by model
 *  families ... so fable, sonnet, gpt astro etc"; then "it should be based upon type of model, so multimodel,
 *  text, audio, video and then underneath those we list the major labs per house lines"). The payload is
 *  `thorp.model_families`: type -> house -> line -> members. A read member is a link to its page; a flagship
 *  the Reach has not read is a pill marked so, and an approach on a model carries a ◈ to its expedition. */
export interface FamilyMember {
  name: string; read: boolean; key: string | null; params: number | null;
  href: string | null; chained?: boolean; approach?: { goal: string; href: string };
}
export interface FamilyLine { key: string; name: string; members: FamilyMember[]; models: number; read: number }
export interface FamilyHouse {
  key: string; name: string; short: string; flag: string; country_name: string; blurb: string;
  href: string; families: FamilyLine[]; models: number; read: number;
}
export interface FamilyType { key: string; name: string; blurb: string; houses: FamilyHouse[]; models: number; read: number }
export interface FamilyHouseSummary {
  key: string; name: string; short: string; flag: string; country_name: string; blurb: string;
  href: string; models: number; read: number; families: number;
}
export interface ModelFamilies {
  country: string; types: FamilyType[]; houses: FamilyHouseSummary[];
  models: number; read: number; families: number;
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const familyMemberHtml = (m: FamilyMember): string => {
  const size = m.params ? ` <span class="s">${big(m.params)}</span>` : '';
  const pill = m.read && m.href
    ? `<a class="${pillCls('accent')} mfmember" href="${esc(safeHref(m.href))}" title="${esc(m.name)}: read on our decks${m.chained ? ', chain-graded' : ''}">${esc(m.name)}${size}</a>`
    : `<span class="${pillCls('')} mfmember mfunread" title="${esc(m.name)}: not read on our decks yet">${esc(m.name)} <span class="s">not read</span></span>`;
  // the ◈ is a sibling of the pill: an anchor inside the model's own anchor is not a link the browser keeps
  const approach = m.approach?.href
    ? `<a class="mfapproach" href="${esc(safeHref(m.approach.href))}" title="${esc(m.approach.goal || 'a goal')} takes this model up">◈</a>`
    : '';
  return pill + approach;
};

const familyLineHtml = (f: FamilyLine): string =>
  `<div class="mfline"><span class="mflinename">${esc(f.name)}</span><span class="mfmembers">${f.members.map(familyMemberHtml).join('')}</span></div>`;

const familyHouseHtml = (h: FamilyHouse): string =>
  `<div class="mfhouse">
    <h3 class="mfhousehead">${flagImg(h.flag, h.country_name)} <a class="mfhousename" href="${esc(h.href)}">${esc(h.short)}</a>
      <span class="q">${esc(h.blurb)}</span>
      <span class="s">${plural(h.models, 'model', 'models')} · ${h.read} read</span></h3>
    <div class="mflines">${h.families.map(familyLineHtml).join('')}</div>
  </div>`;

export function modelFamiliesHtml(d: ModelFamilies, where = 'this faction'): string {
  return `<div class="modelfams">${(d.types || []).map((t) => `
    <section class="mftype" id="type-${esc(t.key)}">
      <h2 class="band labgroup">${esc(t.name)} <span class="q">${esc(t.blurb)}</span>
        <span class="s">${plural(t.models, 'model', 'models')} · ${t.read} read${t.houses.length ? ` · ${plural(t.houses.length, 'house', 'houses')}` : ''}</span></h2>
      ${t.houses.length
        ? t.houses.map(familyHouseHtml).join('')
        : `<div class="${emptyCls()}">no ${esc(t.name.toLowerCase())} model of ${esc(where)} is in the Reach yet.</div>`}
    </section>`).join('')}</div>`;
}

/** One house of a country, its lines under the types they have (16 November, Justin: "each model house should
 *  be a tab"): the Models tab's house tab opens this, so the house is named once and not once a type. */
export function houseFamiliesHtml(d: ModelFamilies, houseKey: string): string {
  const house = (d.houses || []).find((h) => h.key === houseKey);
  if (!house) return '';
  const types = (d.types || []).map((t) => {
    const h = t.houses.find((x) => x.key === houseKey);
    if (!h) return '';
    return `<section class="mftype">
      <h3 class="band labgroup">${esc(t.name)} <span class="q">${esc(t.blurb)}</span>
        <span class="s">${plural(h.families.length, 'family', 'families')} · ${plural(h.models, 'model', 'models')} · ${h.read} read</span></h3>
      <div class="mflines">${h.families.map(familyLineHtml).join('')}</div>
    </section>`;
  }).join('');
  return `<div class="mfhouse mffocus">
    <div class="mfhousehead">${flagImg(house.flag, house.country_name)} <b class="mfhousename">${esc(house.short)}</b>
      <span class="q">${esc(house.blurb)}</span>
      <span class="s">${plural(house.models, 'model', 'models')} · ${plural(house.families, 'family', 'families')} · ${house.read} read</span>
      <a class="mfhouselink" href="${esc(house.href)}">its page →</a></div>
    ${types}
  </div>`;
}

/** The trading orbital's Models view: four cards, one per size band, each with its art, the count of
 *  outside models in it and our own fleet there. A card opens that band's models. */
export function sizeBandCardsHtml(ladder: HarbourLadder | null | undefined): string {
  const ships = foreignShips(ladder);
  return BANDS.map((b) => {
    const inBand = ships.filter((x) => bandOf(sizeOf(x)) === b.key);
    const ours = ((ladder && ladder.rungs) || []).filter((r) => bandOf(sizeOf(r)) === b.key);
    const body = `<div>${inBand.length ? `<b>${inBand.length}</b> outside model${inBand.length === 1 ? '' : 's'}` : 'no outside model in this band yet'}</div>`
      + `<div class="s">our fleet here: ${ours.length ? ours.map((r) => esc(r.preset)).join(' · ') : 'none'}</div>`;
    return bandCardHtml(b, {
      href: `/orbitals/masaq/models/${b.key}`,
      body,
      feet: [[`${inBand.length} model${inBand.length === 1 ? '' : 's'}`, `${inBand.filter((x) => x.chained).length} chain-graded`]],
      cta: 'open the band →',
    });
  }).join('');
}

/** The trading orbital's Models view for one band: its ships, biggest first, with the size filter. */
export const foreignShipsHtml = (ladder: HarbourLadder | null | undefined, band: SizeBand | null = null, approaches: Approach[] = []): string =>
  foreignHarbourHtml(ladder, { name: "Masaq' Reach" }, band, approaches);

/** The band's known-but-unread models, beside the read ships: the leaderboard's candidates, marked so a
 *  pulled model is visible before its reading lands. A candidate that already has a reading is not drawn
 *  twice. */
export function candidateCardsHtml(cands: CandidateShip[] | null | undefined, band: SizeBand, read: { label?: string | null }[] | null | undefined): string {
  const norm = (x: unknown): string => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const readLabels = new Set((read || []).map((x) => norm(x.label)));
  const unread = (cands || []).filter(
    (c) => bandOf(sizeOf(c)) === band && !readLabels.has(norm(c.label)),
  );
  if (!unread.length) return '';
  return `<div class="k" style="grid-column:1/-1">Candidates in this band <span class="s">known outside models not read on our decks yet: they join the harbour when a reading lands</span></div>`
    + unread.map((c) => {
      const key = String(c.label || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const p = sizeOf(c);
      const why = String(c.why || '').replace(/\s+/g, ' ').trim();
      // a candidate has no competitor page yet (it has no reading): its card opens its model card, not a 404
      const body = `${artImg(key, 'cardart ship')}
        <div class="top"><span class="preset">${p ? big(p) : '–'}</span><span class="nm">${esc(c.label)}</span></div>
        <div class="job">${esc(c.lab || 'a candidate')}${why ? `: ${esc(why.length > 150 ? why.slice(0, 149).trimEnd() + '…' : why)}` : ''}</div>
        <div class="foot"><span>not read yet</span><span class="${pillCls('accent')}">candidate</span></div>`;
      const cls = cardCls(true, 'card classcard candidatecard');
      return c.source
        ? `<a class="${cls}" href="${esc(safeHref(c.source))}" target="_blank" rel="noreferrer">${body}</a>`
        : `<div class="${cls}">${body}</div>`;
    }).join('');
}

/** Ends of Invention, our own orbital: the four sections that open its work, as image cards, and the way back to the
 *  fleet (the shipyard, which lists every ship of ours — 15 November). */
export function demitonShipsHtml(ladder: HarbourLadder | null | undefined, loggedIn = false): string {
  // The four sections as image cards (12 November, Justin: "this page should rather have fal images for its
  // four sections: Berth, Shipyard, Library, Expeditions ... to allow the user to navigate"). The berth's card
  // went when the shipyard became the fleet's list (15 November); the order Justin asked for (12 November):
  // expeditions, the Liberty Machine, the discoveries (13 November, Justin: "discoveries should be moved to the
  // demiton orbital": what our fleet found, a card of Ends of Invention's own), the library, then the shipyard: 01–05.
  const sections: [string, string, string, string][] = [
    ['Expeditions', 'the voyages we send out: what is queued, what is running and what came back', '/expeditions', 'demiton-expeditions'],
    ['Liberty Machine', 'how the fleet governs itself: operations, coordination, control and its audit, intelligence, and the policy Justin signs', '/ends-of-invention/liberty-machine', 'demiton-liberty-machine'],
    // the yard's three pages of its own (20 November, Justin: "we need three sub pages, the ned kelly ships, the
    // library and then a page for the factory"): the shipyard's list of the fleet is the classes' page now, as
    // every ship of ours is a class (Ned Kelly, and Tsotsi provisional), and the Factory lays out a run by hand
    // (components/islands/Factory.tsx)
    ['Our ships', 'the classes Nothing Up builds, from the 400k up: Edith Cowan, the teacher, and Ned Kelly, the tool caller', '/ends-of-invention/class', 'model-ned-kelly'],
    ['Library', 'the books and sources our ships read, and what each one holds', '/ends-of-invention/library', 'demiton-library'],
    ['Factory', 'lay a ship out by hand: drag its parts onto the keel, and take away a run document the queue accepts', '/factory', 'demiton-shipyard'],
  ];
  // the expeditions and the Liberty Machine are for a logged-in browser only (13 November, Justin: "this page
  // http://localhost:4321/ends-of-invention should not show expeditions and liberty machine unless i'm logged in"):
  // logged out, Ends of Invention shows its other cards and a way to log in (lib/login.ts)
  const shown = loggedIn ? sections : sections.filter(([, , href]) => href !== '/expeditions' && !href.includes('/liberty-machine'));
  const login = loggedIn ? '' : `<div class="demitonlogin" style="grid-column:1/-1"><a href="/login?next=${encodeURIComponent('/ends-of-invention')}">Log in</a> to see the expeditions and the Liberty Machine.</div>`;
  const links = `<div class="harbours shipyardgrid demitonyard ${shown.length === 5 ? 'five' : 'three'}" style="grid-column:1/-1">${shown.map(([name, about, href, art], i) =>
    `<a class="${cardCls(true, 'card harbourcard shipyardcard bay')}" href="${esc(href)}">${artImg(art, 'cardart ship')}
      <div class="yardplate">
        <span class="yardnum">${String(i + 1).padStart(2, '0')}</span>
        <span class="yardrule" aria-hidden="true"></span>
        <span class="nm">${esc(name)}</span>
        <span class="job">${esc(about)}</span>
        <span class="yardopen">open the ${esc(name.toLowerCase())} →</span>
      </div></a>`).join('')}</div>${login}`;
  return links;
}

/** One harbour: its depth and every size's draught against it, then its ships, the ones fitting out and
 *  (in the foreign-only Masaq' Reach) the three size bands or the outside models in one of them. */
export function harbourShipsHtml(ladder: HarbourLadder | null | undefined, key: string, band: SizeBand | null = null, loggedIn = false): string {
  if (key === DEMITON.key) return demitonShipsHtml(ladder, loggedIn);
  const hs = (ladder && ladder.harbours) || [];
  const h = hs.find((x) => x.key === key);
  if (!h) return `<div class="${emptyCls()}">no harbour called ${esc(key)}${hs.length ? `: ${hs.map((x) => esc(x.name)).join(', ')}` : ''}</div>`;
  if (h.foreign) return foreignHarbourHtml(ladder, h, band);
  const rules = (() => {
    // the depth is not shown here (9 November, Justin): the page lists this harbour's ships, not the rule
    // that decides where they lie. The lane stays, as it is what the harbour is for.
    return `<div class="harbourrules" style="grid-column:1/-1"><div class="k">The harbour <span class="s">the ships that sail from here, and the lane they sail on</span></div>
      <div class="hrule"><b>Lane</b> ${esc(h.lane === 'mac' ? 'the Mac lane (MLX)' : 'the Vast lane (torch on CUDA)')}</div>
      <div class="rungcards">${((ladder && ladder.rungs) || []).filter((r) => r.harbour === h.key).map((r) => {
        const art = RUNG_ART[r.preset];
        return `<a class="${cardCls(true, 'card classcard rungcard')}" href="/ships/${encodeURIComponent(r.shown || r.preset)}">
          ${art ? `<img class="cardart" src="${artSrc(art)}" alt="" loading="lazy">` : ''}
          <div class="top"><span class="preset">${esc(r.shown || r.preset)}</span><span class="nm">${esc(rungName(r.preset, r.name || ''))}</span></div>
          <div class="job">${[sameName(rungName(r.preset, r.name || ''), r.name || '') ? '' : esc(r.name || ''), r.role ? esc(r.role) : ''].filter(Boolean).join(' · ')}</div>
          <div class="foot"><span>${big(r.total)} parameters</span><span class="s">${esc(String(r.status || ''))}</span></div></a>`;
      }).join('')}</div></div>`;
  })();
  return rules;
}

/** The current version's score under a ship card (/api/class_score): chaining leads, the goal's distance
 *  and the cards held beside it. */
export function classScoreHtml(s: ClassScoreData | null | undefined, preset: string): { html: string; title: string } {
  const QWEN = 0.538;
  if (!s || !s.version) return { html: scorePlaceholder, title: '' };
  const ch = s.chaining;
  return {
    html: `<span>Chaining <b>${ch == null ? '–' : ch.toFixed(2)}</b></span><span>Qwen 0.54 · ${s.held ?? '–'} of 4 cards</span>`,
    title: `the goal: chaining lift against Qwen3 4B's ${QWEN.toFixed(2)}. ${s.version}${s.ship ? ' (' + s.ship + ')' : ''}: ${ch == null ? 'no chaining reading yet' : ch.toFixed(3)}`,
  };
}

export const harbourTitle = (ladder: HarbourLadder | null | undefined, key: string | null): string => {
  if (!key) return 'Home';
  if (key === DEMITON.key) return DEMITON.name;
  const h = ((ladder && ladder.harbours) || []).find((x) => x.key === key);
  return (h && h.name) || key;
};

export const harbourAbout = (ladder: HarbourLadder | null | undefined, key: string | null): string => {
  if (!key) return '';
  if (key === DEMITON.key) return DEMITON.about;
  const h = ((ladder && ladder.harbours) || []).find((x) => x.key === key);
  return h ? `${h.aka || ''}: ${h.about || ''}` : '';
};

export const harbourTabs = (ladder: HarbourLadder | null | undefined, key: string | null): { ships: string; shipbuilder: string | null } => {
  if (!key) return { ships: '/harbours', shipbuilder: null };
  const h = ((ladder && ladder.harbours) || []).find((x) => x.key === key);
  return { ships: `/orbitals/${encodeURIComponent(key)}/ships`, shipbuilder: h && h.ship_builder ? '/shipyard' : null };
};


/** The ladder in the soundings' language (9 November, Justin: "I like set two"): each rung's role, not its
 *  ship name. The keys (preset) stay what the ledger names; this is what the page calls them. The two
 *  smallest left that set on 11 November (Justin: "i like towing tank, please update the fal images and the
 *  naming"; "Yes, rename 1m"): they were the sounding and the survey, and are now what their classes are
 *  called, so the card says one name, not two. The 9m and the 21m followed on 12 November (Justin: "Yes,
 *  rename both"): they were the landfall and the passage, and are the sea trial and the Merlin. The 50m, 100m
 *  and 350m took the ladder's own names (17 November, the Nag's charter): the bodkin, Invention, the trader. */
export const RUNG_METAPHOR: Record<string, string> = {
  // 25 November: the fleet is two models. Ned Kelly's two ships are the towing tank and the bodkin (the 50m, which
  // was the bodkin, is Edith Cowan the teacher now); the 0.5B is carried under Edith Cowan until its model is named.
  '300k': 'Ned Kelly towing tank', '1m': 'the measured mile', '6m': 'Ned Kelly bodkin', '7m': 'Ned Kelly bodkin',
  '9m': 'Ned Kelly bodkin',
  '21m': 'the Merlin', '50m': 'Edith Cowan', '100m': 'Invention', '350m': 'the trader', '500m': 'Edith Cowan flagship',
};
export const rungName = (preset: string, fallback = ''): string => RUNG_METAPHOR[preset] || fallback || preset;
/** A rung called what its class is called says the name once (the card's title), not again before its job. */
const sameName = (a: string, b: string): boolean => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
/** The fal image each rung wears (backend/thorp/dash/art/generate_art.py, LADDER; the two smallest wear
 *  their class plates, CLASSES; the 9m and 21m wear theirs since 12 November, and landfall.png and
 *  passage.png stay on disk unused). */
export const RUNG_ART: Record<string, string> = {
  '300k': 'towing-tank', '1m': 'measured-mile', '6m': 'bodkin', '7m': 'bodkin', '9m': 'bodkin',
  '21m': 'coasting-run', '50m': 'edith-cowan-50m', '100m': 'ocean', '350m': 'new_world', '500m': 'edith-cowan-500m',
};

/** The shipyard's landing: every ship of ours, smallest first (15 November, Justin: "we shouldn't have the
 *  berth here ... we should list all our ships"). The berth card is gone; this is the list it used to open,
 *  with the ring and the lane said on each card, so the yard is the fleet and nothing is a click away twice.
 *  The same card the harbour pages use for a rung, so a ship looks the same wherever it is listed. */
export function fleetCardsHtml(ladder: HarbourLadder | null | undefined, sizes?: string[]): string {
  const hs = (ladder && ladder.harbours) || [];
  const lane = (key: string | null | undefined): string => {
    const h = hs.find((x) => x.key === key);
    return h ? (h.lane === 'mac' ? 'Mac lane' : 'Vast lane') : '';
  };
  // the live ladder only (21 November: 400k, 7m, 50m, 0.5B); a retired size keeps its page and is named once, below
  const rungs = (ladder && ladder.rungs) || [];
  // a model's page lists only the sizes built on that model (25 November): Ned Kelly's two, Edith Cowan's, and the
  // retired sizes keep their pages but are not a model's current fleet
  const ofModel = (r: HarbourRung): boolean => !sizes || sizes.includes(String(r.preset));
  const live = rungs.filter((r) => r.status !== 'retired' && ofModel(r));
  const retired = rungs.filter((r) => r.status === 'retired' && ofModel(r));
  return live.map((r) => {
    const art = RUNG_ART[r.preset];
    // the card says what the ship is for; its whole objective is the tooltip, and its page says everything
    const purpose = (r.role || '').split(/(?<=[.!?])\s+/)[0] || '';
    const where = lane(r.harbour);
    const runs = shipRuns(ladder, r.preset);
    const atSea = runs.some((x) => x.status === 'running');
    const bpbs = runs.map((x) => x.ft_en).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const bestBpb = bpbs.length ? Math.min(...bpbs) : null;
    const telemetry = [
      runs.length ? `${runs.length} voyage${runs.length === 1 ? '' : 's'}` : '',
      bestBpb != null ? `best ${bestBpb.toFixed(3)} bpb` : '',
    ].filter(Boolean).join(' · ');
    // the count beside the name: measured from a voyage's log, counted from a hull not yet sailed, or, for a rung
    // whose hull is not drawn, only the size it is named for
    const count = r.total != null
      ? `${big(r.total)} parameters${r.measured ? ' measured' : r.planned ? ' counted from its hull' : ''}`
      : r.nominal ? `about ${r.shown || big(r.nominal)} parameters: the hull is not drawn` : 'the hull is not drawn';
    return `<a class="${cardCls(true, 'card classcard rungcard fleetcard')}" href="/ships/${encodeURIComponent(r.shown || r.preset)}" title="${esc(r.role || '')}">
      ${art ? `<img class="cardart" src="${artSrc(art)}" alt="" loading="lazy">` : ''}
      <div class="top"><span class="preset">${esc(r.shown || r.preset)}</span><span class="nm">${esc(rungName(r.preset, r.name || ''))}</span>${atSea ? `<span class="${pillCls('running')}">at sea</span>` : ''}</div>
      <div class="job">${esc(purpose)}</div>
      <div class="foot"><span>${count}${where ? ` · ${where}` : ''}</span><span class="s">${esc(telemetry || String(r.status || ''))}</span></div></a>`;
  }).join('') + (retired.length ? `<p class="s retiredrungs" style="grid-column:1/-1">Retired, their history kept: ${retired.map((r) =>
    `<a href="/ships/${encodeURIComponent(r.shown || r.preset)}">${esc(r.shown || r.preset)}</a>`).join(', ')}.</p>` : '');
}
