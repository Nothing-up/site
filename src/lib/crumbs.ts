// The breadcrumb trail (12 November, Justin: "can we have breadcrumbs throughout the UI for ease of
// navigation"). One function reads an address and says where it sits in the site, from the orbitals down, so
// every page gets the same trail from the layout instead of each island writing its own "← back" link.
// The tree is the site's as it stands today (lib/nav.ts): the two orbitals are Masaq' Reach (the factions)
// and the Hub (the factionless), with Sleeper Service the museum beside them; Ends of Invention, the factory, sits
// under New here (20 November). The factory holds the shipyard, the library, the expeditions, the Liberty Machine, its classes and
// every ship; the Reach holds the labs, the models and the embeddings. Old addresses (/harbours, /masaq, /labs, /voyages, /shelves, /governance, /vsm) sit where
// their pages now live.
// Pure: no DOM, no React.

import { navPath } from './nav';
import { PUBLIC_EDITION, isPrivatePath } from './edition';
import MUSEUM from '../data/museum.json';
import labData from '../data/labs.json';
import shipModels from '../data/ship-models.json';
import { RECORD_PAGES } from './records';
import { GAMES, gameById } from '@nothingup/games/registry';

export interface Crumb {
  label: string;
  href: string;
  /** Quick ways on from this crumb, shown as a dropdown when it is chosen (12 November, Justin: "if i
   *  select masaq reach then a dropdown should appear with quick options to navigate, same thing for
   *  demiton's orbital"). A `group` starts a new labelled section of the menu. */
  menu?: MenuItem[];
  /** The place's own mark (16 November), shown before its label in the trail: the four places each have a
   *  small flag in public/places, and the page's favicon is the same image while it is open. */
  icon?: string;
}

export interface MenuItem {
  label: string;
  href: string;
  group?: string;
  note?: string;
  icon?: string;
}

// a class's name by its key (frontend/src/data/ship-models.json): the classes Nothing Up builds, so the trail
// names a class the same way its card does
const CLASS_NAMES: Record<string, string> = Object.fromEntries(
  (shipModels as unknown as { models: { key: string; name: string }[] }).models.map((m) => [m.key, m.name]),
);
const classNameOf = (key: string): string => CLASS_NAMES[key] || labelOf(key);

// Ends of Invention's quick ways on: its views, the queue and the Liberty Machine inside the orbital, every ship,
// and its classes smallest first, by their canonical address
const DEMITON_MENU: MenuItem[] = [
  { label: 'Overview', href: '/ends-of-invention', group: 'The yard' },
  { label: 'Our ships', href: '/ends-of-invention/class', note: 'the flagship: Ned Kelly 100M' },
  { label: 'Factory', href: '/factory', note: 'lay out a run by hand' },
  { label: 'Shipyard', href: '/shipyard', note: 'every ship of the fleet' },
  { label: 'Library', href: '/library' },
  { label: 'Sources', href: '/library/sources', note: 'the collections and their publishers' },
  { label: 'Expeditions', href: '/expeditions', group: 'At sea' },
  { label: 'Current Charter', href: '/expeditions/charter' },
  { label: 'Queue', href: '/expeditions/queue' },
  { label: 'Every ship', href: '/ships' },
  { label: 'Ned Kelly', href: '/ships/100m', note: '100M, the flagship', group: 'The classes' },
];

// Plain-English top-level switcher for Countries, Open source, Market, and Sleeper Service
const COUNTRIES_MENU: MenuItem[] = [
  { label: 'Countries & Labs', href: '/countries', note: 'who is building AI, and where', group: 'Global AI' },
  { label: 'All countries', href: '/countries/directory', note: 'country directory and world map' },
  { label: 'All labs', href: '/countries/labs', note: 'filterable AI lab directory' },
  { label: 'Alliances', href: '/countries/alliances', note: 'forums, unions, trade agreements and pacts' },
  { label: 'Calendar', href: '/countries/calendar', note: 'summits and meetings, past and to come' },
  { label: 'Open source', href: '/open-source', note: 'independent, cross-border open-source collectives' },
  { label: 'Compute market', href: '/market', note: 'language-model market, chips and models', group: 'Market & compute' },
  { label: 'Compute partners', href: '/partners/compute', note: 'Australian sovereign data centres & Cohort 1 GPU pool' },
  { label: 'Partner Portal', href: '/partner', note: 'live GPU utilisation, credits, governance & team access' },
  { label: 'Museum', href: '/library/museum', note: 'UNESCO Memory of the World exhibits & lenders', group: 'Archive', icon: '/places/sleeper-service.svg' },
];

const FACTORY_MENU: MenuItem[] = [
  { label: 'From scratch', href: '/factory', note: 'sovereign pretrain; screen hulls and mixes first', group: 'The Factory' },
  { label: 'Fine-tune', href: '/factory/finetune', note: 'Nothing Up bases + open Hugging Face models' },
  { label: 'Pipelines', href: '/factory/pipelines', note: 'licence-audited data & shard builder' },
  { label: 'Run locally', href: '/factory/local', note: 'Mac (MLX), Windows (CUDA), and nothingup-tui ($0)' },
];

const OUR_MODELS_MENU: MenuItem[] = [
  { label: 'All Models', href: '/models', note: 'Ned Kelly 100M & Hargrave 333M family', group: 'Models' },
  { label: 'Ned Kelly 100M', href: '/models/ned-kelly', note: 'shipped 64.8 MB browser MCP tool caller', group: 'Ned Kelly 100M' },
  { label: 'Leaderboard', href: '/models/ned-kelly/leaderboard', note: '9–0 Queensberry MCP record & Sub-400M matrix' },
  { label: 'Checkpoints', href: '/models/ned-kelly/checkpoints', note: 'visual journey across 16 Charter v12–v20 checkpoints' },
  { label: 'Testing', href: '/models/ned-kelly/testing', note: '42 tests against LFM2.5-350M' },
  { label: 'Corpus Ledger', href: '/models/ned-kelly/ledger', note: '123 audited datasets, licences & SHA-256 receipts' },
  { label: 'Hargrave 333M', href: '/models/hargrave', note: 'in bake-off (Round 1 live) · 4-model family · OLMo-3 distillation', group: 'Hargrave 333M' },
  { label: 'Sub-1B Leaderboard', href: '/models/hargrave?tab=leaderboard', note: 'live Sub-1B & Sub-400M benchmark cohorts' },
];

const GIANTS_MENU: MenuItem[] = [
  { label: 'All 14 Giants', href: '/giants', note: 'cross-model directory, filters & sorting', group: 'Shoulders of Giants' },
  { label: 'Hargrave 333M (14)', href: '/giants?model=hargrave', note: 'all fourteen researchers powering Hargrave 333M' },
  { label: 'Ned Kelly 100M (7)', href: '/giants?model=ned-kelly', note: 'seven pillars across Charter v12–v20 & engine' },
  { label: 'Keller Jordan · Muon', href: '/giants?giant=keller-jordan', note: 'adamw+muon & modded-nanogpt', group: 'Featured Giants' },
  { label: 'Zhenda Xie · DeepSeek mHC', href: '/giants?giant=zhenda-xie', note: 'Birkhoff 4-stream Arm 2 leader' },
  { label: 'Yu Zhang · FLA, KDA & AttnRes', href: '/giants?giant=yu-zhang', note: 'fla-core, Kimi Linear & Block AttnRes' },
  { label: 'Owain Evans · Subliminal Learning', href: '/giants?giant=owain-evans', note: 'Channel A & B character study' },
  { label: 'Chris Olah · Circuits', href: '/giants?giant=chris-olah', note: '31-species mechanistic head census' },
  { label: 'Adji Bousso Dieng · Vendi Score', href: '/giants?giant=adji-bousso-dieng', note: 'Round 7 diversity & anti-collapse' },
  { label: '32 Open-Source Credits', href: '/giants?view=credits', note: 'papers, kernels, benchmarks & runtime tools', group: 'Credits & Ledger' },
  { label: '123-Source Corpus Ledger', href: '/models/ned-kelly/ledger', note: 'Ned Kelly dataset & licence provenance ledger' },
];

const PRESS_MENU: MenuItem[] = [
  { label: 'The press pack', href: '/press', note: 'embargo details, at-a-glance facts, and markdown download', group: 'Press' },
  { label: 'Charter, Safety & Governance', href: '/press/charter', note: 'five articles, recall quorum, programs & contact' },
  { label: 'Ned Kelly 100M', href: '/press/models', note: '64.8 MB offline flagship, specs, safety & weaknesses' },
  { label: 'The Factory (100M–7B)', href: '/press/factory', note: 'Apache-2.0 toolkit across Web, Desktop & SSH' },
  { label: 'Media Kit, Quotes & FAQ', href: '/press/media', note: 'editorial artwork, quotes, sceptic’s FAQ & receipts' },
];

const HOME: Crumb = { label: 'Home', href: '/' };
// New here's three doors (20 November, Justin: a newcomer "need[s] to go to three places": the book, building your
// own models, and the Culture; "ends of invention actually moves under new here and not under the culture").
// The factory is where a newcomer's own model is built, so its trail runs through New here.
const NEW_HERE_MENU: MenuItem[] = [
  { label: 'New here', href: '/new-here', note: 'the three doors', group: 'New here' },
  { label: 'The book', href: '/book', note: 'Nothing Up: read it, download it, send it to a Kindle' },
  { label: 'Training · The Course', href: '/new-here/training', note: '31 book chapters, 69 checks, and the Canary Lab' },
  { label: 'Australian universities', href: '/universities', note: 'Cohort 1 student founders, 45-min course labs & research' },
  { label: 'The Factory', href: '/factory', note: 'train a model locally or on sovereign GPUs' },
  ...(PUBLIC_EDITION
    ? [{ label: 'Settings', href: '/settings', note: 'account, API keys, billing & privacy' }]
    : [{ label: 'The Yard', href: '/ends-of-invention', note: 'our own yard: fleet, Liberty Machine & expeditions', icon: '/places/ends-of-invention.svg' }]),
  { label: 'The Culture', href: '/new-here/culture', note: 'the homage to Iain M. Banks' },
  // the games, from src/game/registry.ts (27 November): a new game joins the menu by joining the registry
  ...GAMES.map((g) => ({ label: g.title, href: g.href, note: g.note })),
];
const NEW_HERE: Crumb = { label: 'New here', href: '/new-here', menu: NEW_HERE_MENU };
const COUNTRIES: Crumb = { label: 'Countries', href: '/countries', menu: COUNTRIES_MENU };
const OPEN_SOURCE: Crumb = { label: 'Open source', href: '/open-source', menu: COUNTRIES_MENU };
const MARKET: Crumb = { label: 'Compute market', href: '/market', menu: COUNTRIES_MENU };
const PRESS: Crumb = { label: 'Press', href: '/press', menu: PRESS_MENU };
const FACTORY: Crumb = { label: 'The Factory', href: '/factory', menu: FACTORY_MENU, icon: '/places/ends-of-invention.svg' };
const OUR_MODELS: Crumb = { label: 'Models', href: '/models', menu: OUR_MODELS_MENU };
const GIANTS: Crumb = { label: 'Giants', href: '/giants', menu: GIANTS_MENU };
const DEMITON: Crumb = { label: 'The Factory', href: '/ends-of-invention', menu: DEMITON_MENU, icon: '/places/ends-of-invention.svg' };
// Museum quick ways on: the entrance hall, its wings in their order, and the Lenders room
const MEMORY_MENU: MenuItem[] = [
  { label: 'The entrance hall', href: '/library/museum', group: 'The Museum' },
  ...Object.entries(MUSEUM.wings).map(([k, name]) => ({ label: name, href: `/library/museum/wings/${k}` })),
  { label: 'The Lenders room', href: '/library/museum/lenders' },
];
const MEMORY: Crumb = { label: 'Museum', href: '/library/museum', menu: MEMORY_MENU, icon: '/places/sleeper-service.svg' };
// Expeditions' quick ways on (12 November, Justin: "make it open with three cards the Current Charter,
// Expeditions, Queue ... instead of using the tabs use the breadcrumbs nav"): the landing's three doors
// live on the crumb, so the pages themselves show no section tab row.
const EXPEDITIONS_MENU: MenuItem[] = [
  { label: 'Current Charter', href: '/expeditions/charter', group: 'The expedition' },
  { label: 'Every expedition', href: '/expeditions/expeditions' },
  { label: 'Queue', href: '/expeditions/queue' },
];
const EXPEDITIONS: Crumb = { label: 'Expeditions', href: '/expeditions', menu: EXPEDITIONS_MENU };
const LIBRARY_MENU: MenuItem[] = [
  { label: 'Wings', href: '/library', group: 'The Library' },
  { label: 'Sources', href: '/library/sources', note: 'the collections and their publishers' },
  { label: 'Held out', href: '/library/held-out', note: 'evaluation texts held out from training' },
  { label: 'Discoveries', href: '/library/discoveries', note: 'what our fleet found, and the field on two axes' },
  { label: 'Museum', href: '/library/museum', note: 'UNESCO Memory of the World exhibits and lenders' },
];
const LIBRARY: Crumb = { label: 'Library', href: '/library', menu: LIBRARY_MENU };
const GAMES_MENU: MenuItem[] = [
  { label: 'All games', href: '/play', group: 'Games' },
  ...GAMES.map((g) => ({ label: g.title, href: g.href, note: g.note })),
];
const GAMES_CRUMB: Crumb = { label: 'Games', href: '/play', menu: GAMES_MENU };
// the library's language codes as a reader names them (thorp/library.py LANGUAGE_NAMES has the full list; these are
// the ones the library holds books in, as /library's cards show them)
const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English', grc: 'Ancient Greek', la: 'Latin', sux: 'Sumerian', de: 'German', it: 'Italian', el: 'Greek',
  he: 'Hebrew', zh: 'Chinese', pt: 'Portuguese', fr: 'French', xh: 'Xhosa',
};
const SHIPYARD: Crumb = { label: 'Shipyard', href: '/shipyard' };
// The Reach's three views of its houses (13 November, Justin: "in the breadcrumbs i should be able to click
// labs and switch to research and models"): the section crumb is the switch. On a country's page it keeps
// the country, so Australia's labs go to Australia's research and models, not to every country's.
const reachSections = (cc?: string): MenuItem[] => {
  const base = cc ? `/countries/${cc}` : '/countries';
  const group = cc ? COUNTRY[cc] || cc.toUpperCase() : 'Countries';
  return [
    cc ? { label: 'Labs', href: `${base}/labs`, group } : { label: 'Countries', href: `${base}/directory`, group },
    { label: 'Research', href: `${base}/research` },
    { label: 'The layer above', href: `${base}/vendors` },
    { label: 'Models', href: `${base}/models` },
  ];
};
const MODELS: Crumb = { label: 'Models', href: '/countries/models', menu: reachSections() };

// Switching countries from a country's own crumb (16 November, Justin: "in this .../cn/models in the breadcrumb
// can you allow me to switch countries"): the crumb keeps whichever of the country's six pages is open, and the
// menu lists the Reach's factions by region, the page being read marked `here` by the trail itself.
const COUNTRY_GROUPS: [string, string[]][] = [
  ['The Americas', ['us', 'ca', 'br']],
  ['Europe', ['gb', 'fr', 'de', 'nl', 'es', 'ru']],
  ['Asia', ['cn', 'sg', 'in', 'jp', 'kr', 'tw']],
  ['The Middle East', ['ae', 'il', 'sa']],
  ['Africa', ['za']],
  ['Oceania', ['au', 'nz']],
];
const countryMenu = (section: string): MenuItem[] => [
  ...COUNTRY_GROUPS.flatMap(([group, codes]) => codes
    .filter((cc) => COUNTRY[cc])
    .map((cc, i) => ({
      label: COUNTRY[cc],
      href: `/countries/${cc}/${section}`,
      ...(i === 0 ? { group } : {}),
    }))),
  { label: 'All countries', href: '/countries/directory', group: 'Countries' },
];

// a class's address by its slug or its size (router.ts CLASS_RENAMES): the trail names it the same way
const CLASS: Record<string, string> = {
  '1m': 'The measured mile', 'measured-mile': 'The measured mile', pilot: 'The measured mile', augustus: 'The measured mile',
  '21m': 'The Merlin', 'coasting-run': 'The Merlin', stylist: 'The Merlin',
  // the Ned Kelly is the 100M flagship from 18 December 2026; the old 400k and 7m class is retired
  '100m': 'Ned Kelly', invention: 'Ned Kelly',
  '350m': 'The trader', trader: 'The trader',
};
const SIZE_OF: Record<string, string> = {
  'towing-tank': '400k', 'measured-mile': '1m', 'sea-trial': '7m', 'coasting-run': '21m', bodkin: '70m', paragraph: '70m', invention: '100m', trader: '350m',
};
const BAND: Record<string, string> = {
  edge: 'Edge',
  robotics: 'Edge',
  mobile: 'Mobile Device',
  'on-premise': 'On-premise',
  cloud: 'Cloud',
  xsmall: 'Edge',
  small: 'On-premise',
  medium: 'Cloud',
  large: 'Cloud',
};
// The forums (17 November, Justin: "countries can be in numerous forums so they can't sit under them"):
// The forums and Countries are two sibling levels under Masaq' Reach, never one beneath the other.
// The forum labels, mirrored from s4.groupings (the rows are in Postgres; these are the names a crumb
// shows, and a forum added there needs its name adding here).
const FORUMS: Record<string, string> = {
  apec: 'APEC', g7: 'The G7', brics: 'BRICS', commonwealth: 'The Commonwealth', eu: 'The European Union',
  asean: 'ASEAN', 'african-union': 'The African Union', mercosur: 'Mercosur', gcc: 'GCC', unaligned: 'The Ungrouped',
  pif: 'Pacific Islands Forum', spdmm: 'SPDMM',
};
const COUNTRY: Record<string, string> = { us: 'US', cn: 'China', fr: 'France', ca: 'Canada', ae: 'UAE', gb: 'UK', au: 'Australia', za: 'South Africa', br: 'Brazil', sg: 'Singapore', nz: 'New Zealand', de: 'Germany', in: 'India', jp: 'Japan', kr: 'South Korea', il: 'Israel', sa: 'Saudi Arabia', ru: 'Russia', tw: 'Taiwan', nl: 'Netherlands', es: 'Spain' };
// the tab each house stands under, from labs.json (written from s4.labs by thorp.dash.lab_keys):
// a research house sits under its faction's Research, every other under Labs
const LAB_CATEGORY: Record<string, string> =
  (labData as unknown as { categories?: Record<string, string> }).categories || {};
// a house by its key, as the Reach writes it; any other key is title-cased
const HOUSE: Record<string, string> = {
  openai: 'OpenAI', xai: 'xAI', zai: 'Z.ai', antgroup: 'Ant Group', deepseek: 'DeepSeek', minimax: 'MiniMax',
  stepfun: 'StepFun', bytedance: 'ByteDance', thinkingmachines: 'Thinking Machines', tii: 'TII', nvidia: 'NVIDIA',
  maincode: 'Maincode', wayve: 'Wayve', lelapa: 'Lelapa AI', maritaca: 'Maritaca AI',
  flower: 'Flower Labs', stability: 'Stability AI', uctnlp: 'UCT NLP', masakhane: 'Masakhane',
  huggingface: 'Hugging Face', bigscience: 'BigScience', bigcode: 'BigCode', openeurollm: 'OpenEuroLLM',
  laion: 'LAION', openassistant: 'OpenAssistant', occiglot: 'Occiglot', commoncrawl: 'Common Crawl', mlcommons: 'MLCommons',
  sadilar: 'SADiLaR', 'sovereign-au': 'Sovereign Australia AI',
  eleutherai: 'EleutherAI', 'shanghai-ai': 'Shanghai AI Lab', baai: 'BAAI',
  'southern-cross': 'Southern Cross AI', kyutai: 'Kyutai', nilc: 'NILC',
  turing: 'Alan Turing Institute', mila: 'Mila', mbzuai: 'MBZUAI',
  aiatsis: 'AIATSIS', ldaca: 'LDaCA', paradisec: 'PARADISEC', hcompany: 'H Company',
  ai2: 'Ai2', llm360: 'LLM360', 'samsung-sail': 'Samsung SAIL',
};
const WORDS: Record<string, string> = {
  vendors: 'The layer above',
  'liberty-machine': 'Liberty Machine', s1: 'S1 Operations', s2: 'S2 Coordination', s3: 'S3 Control', s4: 'S4 Intelligence', s5: 'S5 Policy', sops: 'SOPs', ifeval: 'IFEval', arc: 'ARC',
  'at-sea': 'At sea', 'quantum-tests': 'Quantum tests', 'two-facts': 'Two facts', mtsp: 'MTSP', mcp: 'MCP',
};

const decode = (s: string): string => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** A segment as a reader names it: a known word, else its words with the first capitalised. A run id or a
 *  model name (it has an @, a dot or a digit beside a letter) is kept exactly as written. */
const LB_CATEGORY: Record<string, string> = {
  logic: 'Logic', knowledge: 'Knowledge', reasoning: 'Reasoning', instruction: 'Instruction following', coding: 'Coding',
  agent: 'Agent', 'long-context': 'Long context', abilities: 'Abilities',
};

const CHARTER_PAGE: Record<string, string> = {
  fleet: 'The fleet', ship: 'The ship', tokeniser: 'The tokeniser', reads: 'What it reads', scaffold: 'The scaffold',
  training: 'The training', 'return-leg': 'The return leg', bar: 'The bar',
};

export const labelOf = (seg: string): string => {
  const s = decode(seg);
  if (WORDS[s]) return WORDS[s];
  if (/[@.]/.test(s) || /\d[a-z]|[a-z]\d/i.test(s)) return s;
  const w = s.replace(/[-_]+/g, ' ').trim();
  return w ? w[0].toUpperCase() + w.slice(1) : s;
};

const houseLabel = (key: string): string => HOUSE[key] || labelOf(key);
const classLabel = (slug: string): string => {
  const name = CLASS[slug];
  const size = SIZE_OF[slug] || (CLASS[slug] && /^\d/.test(slug) ? slug : '');
  return name ? (size ? `${name} ${size}` : name) : labelOf(slug);
};

function filterMenu(menu: MenuItem[]): MenuItem[] {
  const out: MenuItem[] = [];
  let pendingGroup: string | undefined;
  for (const m of menu) {
    if (m.group) pendingGroup = m.group;
    if (isPrivatePath(m.href)) continue;
    out.push(pendingGroup ? { ...m, group: pendingGroup } : m);
    pendingGroup = undefined;
  }
  return out;
}

/** The trail for an address, outermost first; the last crumb is the page itself. Empty for the home page
 *  and for an address the tree does not know (better no trail than a wrong one). The public edition
 *  (lib/edition.ts) has no trail on a private address, and no crumb or menu item that leads to one. */
export function crumbsFor(path: string, publicEdition: boolean = PUBLIC_EDITION): Crumb[] {
  if (!publicEdition) return trailFor(path, false);
  if (isPrivatePath(path)) return [];
  return trailFor(path, true)
    .filter((c) => !isPrivatePath(c.href))
    .map((c) => (c.menu ? { ...c, menu: filterMenu(c.menu) } : c));
}

const REACH_SECTION_LABELS: Record<string, string> = {
  labs: 'Labs',
  research: 'Research',
  models: 'Models',
  vendors: 'The layer above',
  startups: 'Startups',
  commercials: 'Commercials',
  legal: 'Legal',
  education: 'Universities & schools',
};

const TRAINING_TAB_LABELS: Record<string, string> = {
  learning: 'Learning',
  nature: 'The nature of a model',
  heads: 'Heads',
  questions: 'Questions',
  project: 'Project',
  building: 'Building',
};

function trailFor(path: string, publicEdition: boolean): Crumb[] {
  const p = navPath(path);
  const parts = p.split('/').filter(Boolean);
  const [a, b, c, d] = parts;
  const out: Crumb[] = [];
  const add = (label: string, href: string): void => {
    out.push({ label, href });
  };
  const tail = (from: number, base: string): void => {
    let href = base;
    for (const seg of parts.slice(from)) {
      href += '/' + seg;
      add(labelOf(seg), href);
    }
  };

  if (!a) return [];

  // Open Source (/open-source) and legacy /orbitals/hub
  if (a === 'open-source' || (a === 'orbitals' && b === 'hub')) {
    const key = a === 'open-source' ? b : c;
    const sub = a === 'open-source' ? c : d;
    out.push(HOME, OPEN_SOURCE);
    if (!key) return out;
    add(houseLabel(key), `/open-source/${key}`);
    if (sub === 'models') add('Models', `/open-source/${key}/models`);
    return out;
  }

  // Standalone Compute & AI Market (/market and /market/regulated)
  if (a === 'market') {
    out.push(HOME, MARKET);
    if (b === 'regulated') add('Regulated and vertical', '/market/regulated');
    return out;
  }

  // Legacy Information Network addresses (retired 13 December): map straight to the standalone destinations.
  if (a === 'orbitals' && b === 'network') {
    if (c === 'writings') {
      out.push(HOME);
      add('The book', '/book');
      return out;
    }
    out.push(HOME, PRESS);
    add('The press desk', '/press/desk');
    return out;
  }

  // Top-level Models (/models): Ned Kelly 100M, Hargrave 333M, and their consolidated leaderboards.
  if (a === 'models') {
    out.push(HOME, OUR_MODELS);
    if (!b) return out;
    if (b === 'ned-kelly') {
      add('Ned Kelly 100M', '/models/ned-kelly');
      if (c === 'leaderboard') add('Leaderboard', '/models/ned-kelly/leaderboard');
      else if (c === 'checkpoints') add('Checkpoints', '/models/ned-kelly/checkpoints');
      else if (c === 'bake-off') add('Spec & Bake-Off', '/models/ned-kelly#bake-off');
      else if (c === 'testing') add('Testing', '/models/ned-kelly/testing');
      else if (c === 'ledger') add('Corpus Ledger', '/models/ned-kelly/ledger');
      else if (c === 'giants') add('Shoulders of giants', '/giants?model=ned-kelly');
      else if (c === 'field-manual') add('The long read', '/models/ned-kelly/field-manual');
    } else if (b === 'hargrave' || b === '400m') {
      add('Hargrave 333M', '/models/hargrave');
    } else {
      tail(1, '/models');
    }
    return out;
  }

  // Top-level Giants directory (/giants) across all Nothing Up models.
  if (a === 'giants') {
    out.push(HOME, GIANTS);
    if (b) tail(1, '/giants');
    return out;
  }

  // Standalone Factory (/factory): defaults to Train from scratch; Run locally lives at /factory/local.
  if (a === 'factory') {
    out.push(HOME, FACTORY);
    if (b === 'local') add('Run locally', '/factory/local');
    else if (b === 'scratch' || b === 'begin' || b === 'intermediate') add('Train from scratch', '/factory/scratch');
    else if (b === 'finetune') add('Fine-tune', '/factory/finetune');
    else if (b === 'inference') add('Inference', '/factory/inference');
    else if (b === 'pipelines') add('Pipelines', '/factory/pipelines');
    else if (b === 'models') {
      // Legacy /factory/models/* paths map cleanly to the canonical /models/* hierarchy
      out.pop();
      out.push(OUR_MODELS);
      if (c === 'ned-kelly') {
        add('Ned Kelly 100M', '/models/ned-kelly');
        if (d === 'leaderboard') add('Leaderboard', '/models/ned-kelly/leaderboard');
        else if (d === 'checkpoints') add('Checkpoints', '/models/ned-kelly/checkpoints');
        else if (d === 'bake-off') add('Spec & Bake-Off', '/models/ned-kelly#bake-off');
        else if (d === 'testing') add('Testing', '/models/ned-kelly/testing');
        else if (d === 'ledger') add('Corpus Ledger', '/models/ned-kelly/ledger');
        else if (d === 'giants') add('Shoulders of giants', '/giants?model=ned-kelly');
        else if (d === 'field-manual') add('The long read', '/models/ned-kelly/field-manual');
      } else if (c === 'hargrave' || c === '400m') {
        add('Hargrave 333M', '/models/hargrave');
      }
    }
    else add('Train from scratch', '/factory');
    return out;
  }

  // The yard, at /ends-of-invention (private operator routes; /ends-of-invention/factory* maps to standalone /factory)
  if (a === 'ends-of-invention' || a === 'demiton') {
    if (b === 'factory') {
      out.push(HOME, FACTORY);
      if (c === 'scratch' || c === 'experiments' || c === 'begin' || c === 'intermediate') add('Train from scratch', '/factory/scratch');
      else if (c === 'finetune') add('Fine-tune', '/factory/finetune');
      else if (c === 'inference') add('Inference', '/factory/inference');
      else if (c === 'pipelines') add('Pipelines', '/factory/pipelines');
      else add('Run locally', '/factory');
      return out;
    }
    out.push(HOME, NEW_HERE, DEMITON);
    if (!b) return out;
    if (b === 'class') {
      add('Our ships', '/ends-of-invention/class');
      if (c) add(classNameOf(c), `/ends-of-invention/class/${c}`);
      return out;
    }
    if (b === 'library') { add('Library', '/ends-of-invention/library'); return out; }
    if (b === 'discoveries') {
      add('Discoveries', '/sleeper-service/discoveries');
      if (c && c !== 'overview') tail(2, '/sleeper-service/discoveries');
      return out;
    }
    if (b === 'berth') out.push(SHIPYARD);
    else if (b === 'ships') add('Every ship', '/ships');
    else if (b === 'shipbuilder') out.push(SHIPYARD);
    return out;
  }

  // Countries & Labs (/countries) and legacy aliases (/orbitals/masaq, /masaq, /labs)
  const countriesAt = a === 'countries' ? 1 : a === 'orbitals' && b === 'masaq' ? 2 : a === 'masaq' ? 1 : a === 'labs' ? 1 : -1;
  if (countriesAt >= 0) {
    out.push(HOME);
    const [x, y, z] = parts.slice(countriesAt);
    if (!x) {
      out.push(COUNTRIES);
      return out;
    }
    if (x === 'directory' || x === 'countries' || x === 'factions') {
      out.push(COUNTRIES, { label: 'All countries', href: '/countries/directory' });
      return out;
    }
    if (x === 'labs') {
      out.push(COUNTRIES, { label: 'Labs', href: '/countries/labs' });
      return out;
    }
    if (x === 'alliances') {
      out.push(COUNTRIES, { label: 'Alliances', href: '/countries/alliances' });
      return out;
    }
    if (x === 'calendar') {
      out.push(COUNTRIES, { label: 'Calendar', href: '/countries/calendar' });
      return out;
    }
    if (x === 'market') {
      out.push(MARKET);
      if (y === 'regulated') add('Regulated and vertical', '/market/regulated');
      return out;
    }
    if (x === 'press') {
      out.push(PRESS);
      add('Press insights', '/press/insights');
      return out;
    }
    // Legacy /orbitals/masaq/network addresses: map straight to standalone destinations.
    if (x === 'network') {
      if (y === 'writings') {
        add('The book', '/book');
        return out;
      }
      out.push(PRESS);
      add('The press desk', '/press/desk');
      return out;
    }
    if (x === 'hub') {
      out.push(OPEN_SOURCE);
      if (y) add(houseLabel(y), `/open-source/${y}`);
      if (y && z === 'models') add('Models', `/open-source/${y}/models`);
      return out;
    }
    if (x === 'models' || x === 'ships') {
      out.push(COUNTRIES, MODELS);
      if (y === 'embeddings') add('Embeddings', '/countries/models/embeddings');
      else if (y && BAND[y]) add(BAND[y], `/countries/models/${y}`);
      return out;
    }
    if (x === 'embeddings') {
      out.push(COUNTRIES, MODELS);
      add('Embeddings', '/countries/models/embeddings');
      return out;
    }
    if (x === 'research') {
      out.push(COUNTRIES, { label: 'Research', href: '/countries/research', menu: reachSections() });
      return out;
    }
    if (x === 'vendors') {
      out.push(COUNTRIES, { label: 'The layer above', href: '/countries/vendors', menu: reachSections() });
      return out;
    }
    if (x === 'forum') {
      out.push(COUNTRIES, { label: 'Forums & blocs', href: '/countries/forum' });
      if (y) out.push({ label: FORUMS[y] || labelOf(y), href: `/countries/forum/${y}` });
      return out;
    }
    if (x === 'discoveries') return out;
    if (/^[a-z]{2}$/.test(x) && (!y || y === 'labs' || y === 'research' || y === 'models' || y === 'startups' || y === 'commercials' || y === 'vendors' || y === 'legal' || y === 'education' || y === 'icons') && !z) {
      const sec = y || 'labs';
      out.push(COUNTRIES);
      out.push({ label: COUNTRY[x] || labelOf(x), href: `/countries/${x}/${sec}`, menu: countryMenu(sec) });
      out.push({ label: REACH_SECTION_LABELS[sec] || labelOf(sec), href: `/countries/${x}/${sec}`, menu: reachSections(x) });
      return out;
    }
    if (y) {
      const sec = LAB_CATEGORY[y] === 'research' ? 'research' : 'labs';
      out.push(COUNTRIES);
      out.push({ label: COUNTRY[x] || labelOf(x), href: `/countries/${x}/${sec}`, menu: countryMenu(sec) });
      out.push({ label: REACH_SECTION_LABELS[sec] || labelOf(sec), href: `/countries/${x}/${sec}`, menu: reachSections(x) });
      add(houseLabel(y), `/countries/${x}/${y}`);
      if (z === 'models') add('Models', `/countries/${x}/${y}/models`);
      return out;
    }
    out.push(COUNTRIES);
    add(COUNTRY[x] || labelOf(x), `/countries`);
    return out;
  }

  // Legacy /sleeper-service paths resolve under Home › Library › Museum
  if (a === 'sleeper-service') {
    out.push(HOME, LIBRARY, MEMORY);
    if (!b) return out;
    if (b === 'discoveries') {
      out.pop();
      add('Discoveries', '/library/discoveries');
      return out;
    }
    if (b === 'wings' && c) add(MUSEUM.wings[c as keyof typeof MUSEUM.wings] || labelOf(c), `/library/museum/wings/${c}`);
    else if (b === 'exhibits' && c) {
      add(MUSEUM.exhibits[c as keyof typeof MUSEUM.exhibits] || labelOf(c), `/library/museum/exhibits/${c}`);
      if (d === 'read') add('Read', `/library/museum/exhibits/${c}/read`);
    } else if (b === 'lenders') add('The Lenders room', '/library/museum/lenders');
    return out;
  }

  if (a === 'orbitals' || a === 'harbours' || a === 'harbors') {
    out.push(HOME);
    if (!b) { out.push(COUNTRIES); return out; }
    if (b === 'sleeper-service') {
      out.push(LIBRARY, MEMORY);
      if (c === 'wings' && d) add(MUSEUM.wings[d as keyof typeof MUSEUM.wings] || labelOf(d), `/library/museum/wings/${d}`);
      else if (c === 'exhibits' && d) add(MUSEUM.exhibits[d as keyof typeof MUSEUM.exhibits] || labelOf(d), `/library/museum/exhibits/${d}`);
      else if (c === 'lenders') add('The Lenders room', '/library/museum/lenders');
      return out;
    }
    if (b === 'demiton' || b === 'ends-of-invention') {
      out.push(DEMITON);
      if (c === 'berth') out.push(SHIPYARD);
      else if (c === 'ships') add('Every ship', '/ships');
      else if (c === 'shipbuilder') out.push(SHIPYARD);
      else if (c === 'discoveries') {
        add('Discoveries', '/sleeper-service/discoveries');
        if (d && d !== 'overview') tail(3, '/sleeper-service/discoveries');
      }
      return out;
    }
    if (b === 'masaq-reach' || b === 'zayton') {
      out.push(COUNTRIES);
      if (c === 'ships' || (c && BAND[c])) {
        out.push(MODELS);
        const band = BAND[c] ? c : d;
        if (band && BAND[band]) add(BAND[band], `/countries/models/${band}`);
      }
      return out;
    }
    out.push(COUNTRIES);
    add(labelOf(b), `/countries`);
    return out;
  }

  if (a === 'shipyard') {
    out.push(HOME, NEW_HERE, DEMITON, SHIPYARD);
    tail(1, '/shipyard');
    return out;
  }

  // The Library stands on its own under Home (retired from the Information Network on 13 December).
  if (a === 'library' || a === 'shelves') {
    out.push(HOME, LIBRARY);
    // a language's books (15 November): Library › Language › Ancient Greek
    if (b === 'language') {
      add('Language', '/library');
      if (c) add(c.toUpperCase() === c ? c : LANGUAGE_NAMES[c] || c, `/library/language/${c}`);
      return out;
    }
    // the wings (21 November): Library › Wings › On evil
    if (b === 'wings') {
      add('Wings', '/library');
      if (c) add(({ evil: 'On evil', australian: 'Australian', records: 'The records', xhosa: 'Xhosa', irish: 'Irish', english: 'English', knowledge: 'Knowledge', skills: 'Skills', conversation: 'Conversation', character: 'Character' } as Record<string, string>)[c] || labelOf(c), `/library/wings/${c}`);
      // a room of a wing (11 December): Library › Wings › Knowledge › Land, food, water and energy
      if (c && d) add(d === 'unsorted' ? 'The holding shelf' : labelOf(d), `/library/wings/${c}/${d}`);
      return out;
    }
    if (b === 'discoveries') {
      add('Discoveries', '/library/discoveries');
      if (c && c !== 'overview') tail(2, '/library/discoveries');
      return out;
    }
    if (b === 'museum') {
      out.push(MEMORY);
      if (!c) return out;
      if (c === 'wings' && d) add(MUSEUM.wings[d as keyof typeof MUSEUM.wings] || labelOf(d), `/library/museum/wings/${d}`);
      else if (c === 'exhibits' && d) {
        add(MUSEUM.exhibits[d as keyof typeof MUSEUM.exhibits] || labelOf(d), `/library/museum/exhibits/${d}`);
        if (parts[4] === 'read') add('Read', `/library/museum/exhibits/${d}/read`);
      } else if (c === 'lenders') add('The Lenders room', '/library/museum/lenders');
      return out;
    }
    if (b) add(b === 'images' ? 'Images' : labelOf(b), `/library/${b}`);
    // a source's own page (20 November): Library › Sources › TinyGSM; the trail knows the key, not the catalogue's
    // name, so it says the key as the address writes it
    if (b === 'sources' && c) add(c, `/library/sources/${c}`);
    return out;
  }

  if (a === 'expeditions' || a === 'voyages') {
    out.push(HOME, NEW_HERE, DEMITON, EXPEDITIONS);
    if (!b) return out;
    if (b === 'charter') {
      add('Current Charter', '/expeditions/charter');
      // each of the charter's cards has its own page (13 November)
      if (c) add(CHARTER_PAGE[c] || labelOf(c), `/expeditions/charter/${c}`);
      return out;
    }
    if (b === 'plans' || b === 'expeditions') {
      add('Every expedition', '/expeditions/expeditions');
      return out;
    }
    if (b === 'queue') {
      add('Queue', '/expeditions/queue');
      if (c) add(labelOf(c), `/expeditions/queue/${c}`);
      return out;
    }
    add(labelOf(b), `/expeditions/${b}`);
    if (c && c !== 'overview') add(labelOf(c), `/expeditions/${b}/${c}`);
    return out;
  }

  if (a === 'sizes' || a === 'classes' || a === 'rung') {
    out.push(HOME, NEW_HERE, DEMITON);
    if (!b) return out;
    add(classLabel(b), `/sizes/${b}`);
    if (c && c !== 'overview') add(labelOf(c), `/sizes/${b}/${c}`);
    if (c && d) add(labelOf(d), `/sizes/${b}/${c}/${d}`);
    return out;
  }

  if (a === 'ships') {
    out.push(HOME, NEW_HERE, DEMITON);
    if (!b || b === 'all') {
      add('Every ship', '/ships');
      return out;
    }
    if (CLASS[b]) {
      // a class's page rewrites itself to /ships/<size>/<tab>[/<sub>], so its tabs carry on the trail
      add('Our ships', '/ends-of-invention/class');
      add(classLabel(b), `/ships/${b}`);
      if (c && c !== 'overview') add(labelOf(c), `/ships/${b}/${c}`);
      if (c && d) add(labelOf(d), `/ships/${b}/${c}/${d}`);
      return out;
    }
    add('Every ship', '/ships');
    add(decode(b), `/ships/${b}`);
    if (c) add(labelOf(c), `/ships/${b}/${c}`);
    return out;
  }

  if (a === 'foreign') {
    out.push(HOME, COUNTRIES, MODELS);
    if (b) add(decode(b), `/foreign/${b}`);
    return out;
  }

  // the places a new visitor is sent from the home page (16 November): the training, the book, and joining
  if (a === 'new-here') {
    out.push(HOME, NEW_HERE);
    // the training is its own page, and each act of it too (19 November): /new-here/training/nature
    if (b === 'training') {
      add('Training', '/new-here/training');
      if (c) add(TRAINING_TAB_LABELS[c] || labelOf(c), `/new-here/training/${c}`);
    } else if (b === 'culture') {
      add('The Culture', '/new-here/culture');
    } else if (b) {
      add(labelOf(b), `/new-here/${b}`);
    }
    return out;
  }
  // Drake's World on a page of its own (25 November): the Sea Dogs campaign, outside the chat console
  if (a === 'drake') {
    out.push(HOME, NEW_HERE, GAMES_CRUMB);
    add('Drake’s World', '/play/drake');
    return out;
  }
  // the games (27 November): /play lists them, /play/<id> runs one; /rock-giant and /kraken were their first addresses
  if (a === 'play' || ((a === 'rock-giant' || a === 'kraken') && gameById(a))) {
    out.push(HOME, NEW_HERE, GAMES_CRUMB);
    const id = (a === 'play' ? b : a) ?? '';
    const g = gameById(id);
    if (g) add(g.title, g.href);
    else if (a === 'play' && b) add(labelOf(b), `/play/${b}`);
    return out;
  }
  // Retired /muse redirects to Settings -> Privacy & Memory
  if (a === 'muse') {
    out.push(HOME);
    add('Settings', '/settings');
    add('Privacy & Memory', '/settings/privacy');
    return out;
  }
  // Reviewer desk for course projects (operator-only)
  if (a === 'lms') {
    out.push(HOME, NEW_HERE);
    add('Training', '/new-here/training');
    add('Reviewer desk', '/lms');
    return out;
  }
  // Licensing (linked in footer on every page)
  if (a === 'licensing') {
    out.push(HOME);
    add('Licensing', '/licensing');
    return out;
  }
  // Research access (linked from /join)
  if (a === 'research') {
    out.push(HOME);
    add('Join', '/join');
    add('Research', '/research');
    return out;
  }
  // Post-training data (reads through the Library)
  if (a === 'post-training') {
    out.push(HOME, LIBRARY);
    add('Post-training', '/post-training');
    return out;
  }
  // Decision book
  if (a === 'decisions') {
    out.push(HOME);
    if (!publicEdition) out.push(NEW_HERE, DEMITON);
    add('Decisions', '/decisions');
    return out;
  }
  // Component catalogue
  if (a === 'components') {
    out.push(HOME, NEW_HERE, DEMITON);
    add('Components', '/components');
    return out;
  }
  // Claim base (/kb)
  if (a === 'kb') {
    out.push(HOME);
    add('Claim base', '/kb');
    return out;
  }
  // One voyage in detail (opened from a passport's voyage mark)
  if (a === 'voyage') {
    out.push(HOME);
    add('Leaderboard', '/leaderboard');
    add('Voyage', '/voyage');
    return out;
  }
  // Local operator infrastructure console (/admin/settings)
  if (a === 'admin') {
    out.push(HOME);
    add('Admin', '/admin/settings');
    if (b === 'settings') {
      add('Settings', '/admin/settings');
      tail(2, '/admin/settings');
    } else if (b) {
      tail(1, '/admin');
    }
    return out;
  }
  // Dashboard login
  if (a === 'login') {
    out.push(HOME);
    add('Sign in', '/login');
    return out;
  }
  // the charter (19 November): the home's first door opens it (12 December: the page, its crumb and the door
  // all say "The Charter"; it had answered to "the purpose" and to "Truth in a post-AI world" as well)
  if (a === 'purpose') {
    out.push(HOME);
    add('The Charter', '/purpose');
    return out;
  }
  // the carving's pattern sheet (19 November): the kit a carved page is cut from
  if (a === 'carving') {
    out.push(HOME);
    add('The carving', '/carving');
    return out;
  }
  if (a === 'book') {
    out.push(HOME, NEW_HERE);
    add('The book', '/book');
    if (b === 'read') add('Reading', '/book/read');
    return out;
  }
  if (a === 'join') {
    out.push(HOME);
    add('Join', '/join');
    return out;
  }

  if (a === 'partner') {
    out.push(HOME, MARKET);
    add('Compute Partner Portal', '/partner');
    return out;
  }
  if (a === 'partners') {
    out.push(HOME, MARKET);
    add('Compute partners', '/partners/compute');
    return out;
  }

  if (a === 'universities') {
    out.push(HOME, NEW_HERE);
    add('Australian universities', '/universities');
    return out;
  }

  if (a === 'leaderboard') {
    out.push(HOME, OUR_MODELS);
    add('Ned Kelly 100M', '/models/ned-kelly');
    add('Leaderboard', '/models/ned-kelly/leaderboard');
    if (!b) return out;
    if (BAND[b]) {
      add(BAND[b], `/leaderboard/${b}`);
      return out;
    }
    // a category of test (13 November): its own page
    if (LB_CATEGORY[b]) {
      add(LB_CATEGORY[b], `/leaderboard/${b}`);
      return out;
    }
    if (b === 'competitor') {
      if (c) add(decode(c), `/leaderboard/competitor/${c}`);
      return out;
    }
    if (b === 'lab') {
      if (c) add(houseLabel(c), `/leaderboard/lab/${c}`);
      return out;
    }
    if (b === 'records') {
      if (c) {
        const record = RECORD_PAGES.find((r) => r.id === c);
        add(record ? record.label : labelOf(c), `/leaderboard/records/${c}`);
      }
      return out;
    }
    if (b === 'bouts') {
      const BOUTS: [string, string, string][] = [
        ['liquid-ai', 'Bout #1 · Liquid AI LFM2.5-350M', 'Main Event · 1W–2T–2L'],
        ['meta-mobilellm', 'Bout #2 · Meta MobileLLM-R1', 'Co-Main · 4W–1L (360M & 140M)'],
        ['google-gemma', 'Bout #3 · Google Gemma-3-270M', 'Flagship · 2W–3L (Tool) / 5W–0L (Inst)'],
        ['alibaba-mnn', 'Bout #4 · Alibaba MNN-Pocket-0.3B', 'Featured · 5W–0L'],
        ['tii-falcon', 'Bout #5 · TII Falcon-H1-Tiny-90M', 'Featured · 4W–1L (Tool)'],
        ['huggingface-smollm2', 'Bout #6 · SmolLM2-135M', 'Featured · 4W–1T–0L'],
        ['ibm-granite', 'Bout #7 · IBM Granite-4.0-350M', 'Title Eliminator · 1W–4L'],
        ['multiverse-littlelamb', 'Bout #8 · Multiverse LittleLamb', 'Featured · 3W–2L'],
        ['allenai-olmicro', 'Bout #9 · AllenAI Olmicro-275M', 'Featured · 4W–1L (Base)'],
      ];
      const fightCardMenu: MenuItem[] = [
        { label: `All ${BOUTS.length} Bouts · Fight Card`, href: '/models/ned-kelly/leaderboard#fight-card', group: 'Harbour Bouts' },
        ...BOUTS.map(([slug, label, note]) => ({ label, href: `/leaderboard/bouts/${slug}`, note })),
      ];
      out.push({ label: 'Fight Card', href: '/models/ned-kelly/leaderboard#fight-card', menu: fightCardMenu });
      if (c) {
        const match = BOUTS.find(([slug]) => slug === c);
        add(match ? match[1] : labelOf(c), `/leaderboard/bouts/${c}`);
      }
      return out;
    }
    tail(1, '/leaderboard');
    return out;
  }

  if (a === 'discoveries') {
    out.push(HOME, NEW_HERE, DEMITON);
    add('Discoveries', '/discoveries');
    if (b && b !== 'overview') tail(1, '/discoveries');
    return out;
  }

  if (a === 'settings') {
    out.push(HOME);
    add('Settings', '/settings');
    if (b === 'mcp') {
      // Settings › MCP › Test bench (and This site, Server): its sub-pages by the names its own tabs use
      add('MCP', '/settings/mcp');
      const sub: Record<string, string> = { test: 'Test bench', site: 'This site & rich results', server: 'Server', callback: 'Sign-in' };
      if (c) add(sub[c] || labelOf(c), `/settings/mcp/${c}`);
      return out;
    }
    tail(1, '/settings');
    return out;
  }

  if (a === 'try') {
    out.push(HOME);
    add('Try Ned Kelly 100M', '/try');
    return out;
  }

  if (a === 'bet' || a === 'chat') {
    out.push(HOME);
    add(a === 'bet' ? 'The bet' : 'Chat', `/${a}`);
    return out;
  }

  // Retired /writings redirects to /book.
  if (a === 'writings') {
    out.push(HOME);
    add('The book', '/book');
    return out;
  }

  // Standalone Press (/press): the press pack dossiers and the press desk (/press/desk).
  if (a === 'press') {
    out.push(HOME, PRESS);
    if (b === 'desk') add('The press desk', '/press/desk');
    else if (b === 'insights') add('Press insights', '/press/insights');
    else if (b === 'charter') add('Charter, Safety & Governance', '/press/charter');
    else if (b === 'models') add('Ned Kelly 100M', '/press/models');
    else if (b === 'factory') add('The Factory', '/press/factory');
    else if (b === 'media') add('Media Kit, Quotes & FAQ', '/press/media');
    else if (b === 'risk-australia') add('Sovereign Australia', '/press/risk-australia');
    return out;
  }

  return [];
}

/** Derive a concise, readable page `<title>` from any route's breadcrumb trail (`Leaderboard — Nothing Up`,
 *  or `Nothing Up` on the home page), so every page has a meaningful browser tab title and LLM page context. */
export function pageTitleFor(pathname: string): string {
  const trail = crumbsFor(pathname);
  if (!trail.length) {
    const clean = navPath(pathname);
    if (clean === '/' || clean === '') return 'Nothing Up';
    const seg = clean.split('/').filter(Boolean).pop();
    return seg ? `${labelOf(seg)} — Nothing Up` : 'Nothing Up';
  }
  const last = trail[trail.length - 1];
  if (!last || last.href === '/') return 'Nothing Up';
  const label = titleCase(last.label);
  // A section's own word ("Labs", "Models") names a tab of a place, so the place goes in front (2 December, the UI
  // audit's third round: 77 pages were "Models — Nothing Up", 42 "Labs", and Australia's own page was "Labs").
  if (SECTION_WORDS.has(label.toLowerCase())) {
    const place = [...trail.slice(0, -1)].reverse().find((c) => c.href !== '/' && !SECTION_WORDS.has(c.label.toLowerCase()) && !TOP_CRUMBS.has(c.label.toLowerCase()));
    if (place) return `${titleCase(place.label)} · ${label} — Nothing Up`;
  }
  return `${label} — Nothing Up`;
}

// A data label may arrive all lower-case ("g20", "ned kelly"): title-case it for a browser tab, leaving labels that
// already carry their own capitalisation (APEC, Masaq' Reach, 400k) untouched.
const titleCase = (s: string): string =>
  s === s.toLowerCase() ? s.replace(/(^|\s)([a-z])/g, (_m, sp: string, ch: string) => `${sp}${ch.toUpperCase()}`) : s;

/** The words that name a tab or view of a place rather than a place: a title made of one alone says nothing. */
const SECTION_WORDS = new Set([
  'labs', 'models', 'commercials', 'research', 'cultural icons', 'the layer above', 'legal', 'overview', 'sources',
  'images', 'held out', 'books', 'wings', 'building', 'learning', 'reading', 'questions', 'project', 'heads',
  'the nature', 'chat', 'calendar', 'countries', 'blocs', 'members', 'meetings', 'agreements', 'tests', 'chaining',
  'vendors', 'education', 'press', 'writings', 'desk', 'discoveries', 'market', 'regulated', 'startups', 'icons',
  // the leaderboard's size bands
  'tiny', 'small', 'medium', 'large', 'huge',
]);
/** Crumbs too broad to name a page by (the trail's opening steps). */
const TOP_CRUMBS = new Set(['home', 'culture']);
