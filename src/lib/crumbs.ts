// The breadcrumb trail (12 November, Justin: "can we have breadcrumbs throughout the UI for ease of
// navigation"). One function reads an address and says where it sits in the site, from the orbitals down, so
// every page gets the same trail from the layout instead of each island writing its own "← back" link.
// The tree is the site's as it stands today (lib/nav.ts): the two orbitals are Masaq' Reach (the factions)
// and the Hub (the factionless), with Sleeper Service the museum beside them; Ends of Invention, the factory, sits
// under New here (20 November). The factory holds the shipyard, the library, the expeditions, the Liberty Machine, its classes and
// every ship; the Reach holds the labs, the models and the embeddings. Old addresses (/harbours, /masaq, /labs, /voyages, /shelves, /governance, /vsm) sit where
// their pages now live.
// Pure: no DOM, no React.

import { LIBERTY_MACHINE_SYSTEMS, libertyMachineHref, libertyMachineKeyOf, navPath } from './nav';
import { PUBLIC_EDITION, isPrivatePath } from './edition';
import MUSEUM from '../data/museum.json';
import labData from '../data/labs.json';
import shipModels from '../data/ship-models.json';
import { RECORD_PAGES } from './records';
import { GAMES, gameById } from '@thorp/games/registry';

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
  { label: 'Our ships', href: '/ends-of-invention/class', note: 'the classes: Edith Cowan and Ned Kelly' },
  { label: 'Factory', href: '/factory', note: 'lay out a run by hand' },
  { label: 'Shipyard', href: '/shipyard', note: 'every ship of the fleet' },
  { label: 'Library', href: '/library' },
  { label: 'Sources', href: '/library/sources', note: 'the collections and their publishers' },
  { label: 'Liberty Machine', href: '/ends-of-invention/liberty-machine' },
  { label: 'Expeditions', href: '/expeditions', group: 'At sea' },
  { label: 'Current Charter', href: '/expeditions/charter' },
  { label: 'Queue', href: '/expeditions/queue' },
  { label: 'Every ship', href: '/ships' },
  { label: 'Ned Kelly towing tank', href: '/ships/400k', note: '400k', group: 'The classes' },
  { label: 'Ned Kelly bodkin', href: '/ships/7m', note: '7m' },
  { label: 'Edith Cowan', href: '/ships/70m', note: '70m' },
  { label: 'Edith Cowan flagship', href: '/ships/0.5B', note: '0.5B' },
];

// switching between the Culture's places (12 November, Justin: "the breadcrumb for orbital also needs to
// have a dropdown so i can quickly switch between orbitals"; 16 November: only Masaq' Reach and the Hub are
// orbitals; the factory and the museum are places beside them)
const CULTURE_MENU: MenuItem[] = [
  { label: "Masaq' Reach", href: '/orbitals/masaq', note: 'the factions', group: 'The orbitals', icon: '/places/masaq.svg' },
  { label: 'The Hub', href: '/orbitals/hub', note: 'the factionless, open source', icon: '/places/hub.svg' },
  { label: 'Sleeper Service', href: '/sleeper-service', note: 'the museum', group: 'The places', icon: '/places/sleeper-service.svg' },
  { label: 'So Much for Subtlety', href: '/orbitals/masaq/market', note: 'the market · chips, models and GPUs', group: 'In the Reach' },
  { label: 'Compute partners', href: '/partners/compute', note: 'Australian sovereign data centres & Cohort 1 GPU pool' },
];

const FACTORY_MENU: MenuItem[] = [
  { label: 'Run locally', href: '/factory', note: 'Mac (MLX), Windows (CUDA), and thorp tui ($0)', group: 'The Factory' },
  { label: 'Experiments', href: '/factory/experiments', note: 'hard-capped Cloud GPU bake-offs' },
  { label: 'Train from scratch', href: '/factory/scratch', note: 'Simple | Advanced sovereign pretrain' },
  { label: 'Fine-tune', href: '/factory/finetune', note: 'Nothing Up bases + open Hugging Face models' },
  { label: 'Inference', href: '/factory/inference', note: 'NVIDIA OpenShell sandboxed inference packages' },
  { label: 'Pipelines', href: '/factory/pipelines', note: 'licence-audited data & shard builder' },
];

const PRESS_MENU: MenuItem[] = [
  { label: 'The press pack', href: '/press', note: 'four fact-checked dossiers and markdown download', group: 'Press' },
  { label: 'The press desk', href: '/press/desk', note: 'every outlet the launch can reach, by country' },
  { label: 'Writings', href: '/writings', note: 'essays on truth, provenance, and the open factory' },
];

const HOME: Crumb = { label: 'Home', href: '/' };
// New here's three doors (20 November, Justin: a newcomer "need[s] to go to three places": the book, building your
// own models, and the Culture; "ends of invention actually moves under new here and not under the culture").
// The factory is where a newcomer's own model is built, so its trail runs through New here.
const NEW_HERE_MENU: MenuItem[] = [
  { label: 'New here', href: '/new-here', note: 'the three doors', group: 'New here' },
  { label: 'The book', href: '/book', note: 'Nothing Up: read it, download it, send it to a Kindle' },
  { label: 'Training · Edith Cowan', href: '/new-here/training', note: 'the book as textbook and Canary Lab' },
  { label: 'Australian universities', href: '/universities', note: 'Cohort 1 student founders, 45-min course labs & research' },
  { label: 'The Factory', href: '/factory', note: 'train a model locally or on sovereign GPUs' },
  ...(PUBLIC_EDITION
    ? [{ label: 'The Muse', href: '/muse', note: 'member key, consent, and memory' }]
    : [{ label: 'The Yard', href: '/ends-of-invention', note: 'our own yard: fleet, Liberty Machine & expeditions', icon: '/places/ends-of-invention.svg' }]),
  { label: 'The Culture', href: '/new-here/culture', note: 'the homage to Iain M. Banks' },
  // the games, from src/game/registry.ts (27 November): a new game joins the menu by joining the registry
  ...GAMES.map((g) => ({ label: g.title, href: g.href, note: g.note })),
];
const NEW_HERE: Crumb = { label: 'New here', href: '/new-here', menu: NEW_HERE_MENU };
const CULTURE: Crumb = { label: 'Culture', href: '/orbitals/masaq', menu: CULTURE_MENU };
const MASAQ_MENU: MenuItem[] = [
  { label: "Masaq' Reach", href: '/orbitals/masaq', note: 'the factions', group: 'The Reach' },
  { label: 'So Much for Subtlety', href: '/orbitals/masaq/market', note: 'the market · chips, models and GPUs', group: 'The Reach' },
  { label: 'Compute partners', href: '/partners/compute', note: 'Australian sovereign data centres & Cohort 1 GPU pool', group: 'The Reach' },
];
const MASAQ: Crumb = { label: "Masaq' Reach", href: '/orbitals/masaq', menu: MASAQ_MENU, icon: '/places/masaq.svg' };
const HUB: Crumb = { label: 'The Hub', href: '/orbitals/hub', menu: CULTURE_MENU, icon: '/places/hub.svg' };
const PRESS: Crumb = { label: 'Press', href: '/press', menu: PRESS_MENU };
const FACTORY: Crumb = { label: 'The Factory', href: '/factory', menu: FACTORY_MENU, icon: '/places/ends-of-invention.svg' };
const DEMITON: Crumb = { label: 'The Factory', href: '/ends-of-invention', menu: DEMITON_MENU, icon: '/places/ends-of-invention.svg' };
// Sleeper Service's quick ways on (13 November): the hall, its wings in their order, and the Lenders room
const MEMORY_MENU: MenuItem[] = [
  { label: 'The entrance hall', href: '/sleeper-service', group: 'The museum' },
  { label: 'Discoveries', href: '/sleeper-service/discoveries', note: 'what our fleet found' },
  ...Object.entries(MUSEUM.wings).map(([k, name]) => ({ label: name, href: `/sleeper-service/wings/${k}` })),
  { label: 'The Lenders room', href: '/sleeper-service/lenders' },
];
const MEMORY: Crumb = { label: 'Sleeper Service', href: '/sleeper-service', menu: MEMORY_MENU, icon: '/places/sleeper-service.svg' };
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
  { label: 'Overview', href: '/library', group: 'The Library' },
  { label: 'Wings', href: '/library/wings', note: 'curated shelves' },
  { label: 'Sources', href: '/library/sources', note: 'the collections and their publishers' },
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
  const base = cc ? `/orbitals/masaq/${cc}` : '/orbitals/masaq';
  const group = cc ? COUNTRY[cc] || cc.toUpperCase() : 'The Reach';
  return [
    // with no country the first view is the country cards; inside a country it is that country's labs
    cc ? { label: 'Labs', href: `${base}/labs`, group } : { label: 'Factions', href: `${base}/factions`, group },
    { label: 'Research', href: `${base}/research` },
    { label: 'The layer above', href: `${base}/vendors` },
    { label: 'Models', href: `${base}/models` },
  ];
};
const MODELS: Crumb = { label: 'Models', href: '/orbitals/masaq/models', menu: reachSections() };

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
      href: `/orbitals/masaq/${cc}/${section}`,
      ...(i === 0 ? { group } : {}),
    }))),
  { label: 'All factions', href: '/orbitals/masaq/factions', group: 'The Reach' },
];

// The Liberty Machine is breadcrumb-controlled: it has no section tabs, so its crumb carries the
// overview and the five systems (12 November).
const LIBERTY_MACHINE_MENU: MenuItem[] = [
  { label: 'Overview', href: '/ends-of-invention/liberty-machine', group: 'The Liberty Machine' },
  ...LIBERTY_MACHINE_SYSTEMS.map((s) => ({ label: `${s.label} ${s.name}`, href: libertyMachineHref(s.key) })),
];
const LIBERTY_MACHINE: Crumb = { label: 'Liberty Machine', href: '/ends-of-invention/liberty-machine', menu: LIBERTY_MACHINE_MENU };

// a class's address by its slug or its size (router.ts CLASS_RENAMES): the trail names it the same way
const CLASS: Record<string, string> = {
  '400k': 'Ned Kelly towing tank', '300k': 'Ned Kelly towing tank', 'towing-tank': 'Ned Kelly towing tank', seedling: 'Ned Kelly towing tank', keel: 'Ned Kelly towing tank',
  pan: 'Ned Kelly towing tank', faces: 'Ned Kelly towing tank',
  '1m': 'The measured mile', 'measured-mile': 'The measured mile', pilot: 'The measured mile', augustus: 'The measured mile',
  '7m': 'Ned Kelly bodkin', '6m': 'Ned Kelly bodkin', '9m': 'Ned Kelly bodkin', 'sea-trial': 'Ned Kelly bodkin', speller: 'Ned Kelly bodkin',
  '21m': 'The Merlin', 'coasting-run': 'The Merlin', stylist: 'The Merlin',
  '70m': 'Edith Cowan', '50m': 'Edith Cowan', bodkin: 'Edith Cowan', paragraph: 'Edith Cowan',
  '0.5B': 'Edith Cowan flagship', '500m': 'Edith Cowan flagship',
  '100m': 'Invention', invention: 'Invention',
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
  'at-sea': 'At sea', 'quantum-tests': 'Quantum tests', 'two-facts': 'Two facts', mtsp: 'MTSP',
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

  // The Hub, the factionless orbital (16 November)
  if (a === 'orbitals' && b === 'hub') {
    out.push(HOME, CULTURE, HUB);
    if (!c) return out;
    add(houseLabel(c), `/orbitals/hub/${c}`);
    if (d === 'models') add('Models', `/orbitals/hub/${c}/models`);
    return out;
  }

  // Legacy Information Network addresses (retired 13 December): map straight to the standalone destinations.
  if (a === 'orbitals' && b === 'network') {
    if (c === 'writings') {
      out.push(HOME);
      add('Writings', '/writings');
      return out;
    }
    out.push(HOME, PRESS);
    add('The press desk', '/press/desk');
    return out;
  }

  // Standalone Factory (/factory): five intent-based surfaces, plus legacy /ends-of-invention/factory* redirects.
  if (a === 'factory') {
    out.push(HOME, FACTORY);
    if (b === 'experiments') add('Experiments', '/factory/experiments');
    else if (b === 'scratch' || b === 'begin' || b === 'intermediate') add('Train from scratch', '/factory/scratch');
    else if (b === 'finetune') add('Fine-tune', '/factory/finetune');
    else if (b === 'inference') add('Inference', '/factory/inference');
    else if (b === 'pipelines') add('Pipelines', '/factory/pipelines');
    else add('Run locally', '/factory');
    return out;
  }

  // The yard, at /ends-of-invention (private operator routes; /ends-of-invention/factory* maps to standalone /factory)
  if (a === 'ends-of-invention' || a === 'demiton') {
    if (b === 'factory') {
      out.push(HOME, FACTORY);
      if (c === 'experiments') add('Experiments', '/factory/experiments');
      else if (c === 'scratch' || c === 'begin' || c === 'intermediate') add('Train from scratch', '/factory/scratch');
      else if (c === 'finetune') add('Fine-tune', '/factory/finetune');
      else if (c === 'inference') add('Inference', '/factory/inference');
      else if (c === 'pipelines') add('Pipelines', '/factory/pipelines');
      else add('Run locally', '/factory');
      return out;
    }
    out.push(HOME, NEW_HERE, DEMITON);
    if (!b) return out;
    if (b === 'liberty-machine') {
      out.push(LIBERTY_MACHINE);
      const sys = c ? libertyMachineKeyOf(c) : null;
      if (sys) add(labelOf(sys), libertyMachineHref(sys));
      return out;
    }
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

  // Masaq' Reach, at its canonical address and its two aliases
  const masaqAt = a === 'orbitals' && b === 'masaq' ? 2 : a === 'masaq' ? 1 : a === 'labs' ? 1 : -1;
  if (masaqAt >= 0) {
    out.push(HOME, CULTURE);
    const [x, y, z] = parts.slice(masaqAt);
    if (!x) {
      // the root is the factions now (16 November): /masaq and /labs still open it, and the canonical address
      // is /orbitals/masaq, so the trail names the orbital there
      out.push(MASAQ);
      return out;
    }
    // the country cards (13 November): /countries is their address, /labs the old one
    if (x === 'countries' || x === 'factions' || x === 'labs') {
      out.push(MASAQ, { label: 'Factions', href: '/orbitals/masaq/factions' });
      return out;
    }
    // So Much for Subtlety, the market under the Reach (16 November)
    if (x === 'market') {
      out.push(MASAQ);
      add('So Much for Subtlety', '/orbitals/masaq/market');
      if (y === 'regulated') add('Regulated and vertical', '/orbitals/masaq/market/regulated');
      return out;
    }
    // Legacy /orbitals/masaq/network addresses (retired 13 December): map straight to standalone destinations.
    if (x === 'network') {
      if (y === 'writings') {
        out.length = 0;
        out.push(HOME);
        add('Writings', '/writings');
        return out;
      }
      out.length = 0;
      out.push(HOME, PRESS);
      add('The press desk', '/press/desk');
      return out;
    }
    // Masaq' Hub (13 November): its view, and a Hub house's page under it
    if (x === 'hub') {
      out.push(MASAQ);
      add('The Hub', '/orbitals/hub');
      if (y) add(houseLabel(y), `/orbitals/hub/${y}`);
      if (y && z === 'models') add('Models', `/orbitals/hub/${y}/models`);
      return out;
    }
    if (x === 'models' || x === 'ships') {
      out.push(MASAQ, MODELS);
      if (y === 'embeddings') add('Embeddings', '/orbitals/masaq/models/embeddings');
      else if (y && BAND[y]) add(BAND[y], `/orbitals/masaq/models/${y}`);
      return out;
    }
    if (x === 'embeddings') {  // the old address, rewritten to the Models view's tab
      out.push(MASAQ, MODELS);
      add('Embeddings', '/orbitals/masaq/models/embeddings');
      return out;
    }
    if (x === 'research') {
      out.push(MASAQ, { label: 'Research', href: '/orbitals/masaq/research', menu: reachSections() });
      return out;
    }
    if (x === 'vendors') {
      out.push(MASAQ, { label: 'The layer above', href: '/orbitals/masaq/vendors', menu: reachSections() });
      return out;
    }
    // the forums (17 November): their own branch under Masaq' Reach, beside Countries
    if (x === 'forum') {
      out.push(MASAQ, { label: 'The forums', href: '/orbitals/masaq/forum' });
      if (y) out.push({ label: FORUMS[y] || labelOf(y), href: `/orbitals/masaq/forum/${y}` });
      return out;
    }
    // the Reach's old discoveries address forwards to Ends of Invention's head kinds (13 November): no crumb of its own
    if (x === 'discoveries') return out;
    // a country's pages (13 November): /orbitals/masaq/<cc>[/labs|/research|/models|...]; the landing of the cards is Labs.
    // The trail mirrors the URL: Masaq' Reach › <Country> (country switcher) › <Section> (section switcher).
    if (/^[a-z]{2}$/.test(x) && (!y || y === 'labs' || y === 'research' || y === 'models' || y === 'startups' || y === 'commercials' || y === 'vendors' || y === 'legal' || y === 'education') && !z) {
      const sec = y || 'labs';
      out.push(MASAQ);
      out.push({ label: COUNTRY[x] || labelOf(x), href: `/orbitals/masaq/${x}/${sec}`, menu: countryMenu(sec) });
      out.push({ label: REACH_SECTION_LABELS[sec] || labelOf(sec), href: `/orbitals/masaq/${x}/${sec}`, menu: reachSections(x) });
      return out;
    }
    // a house: /orbitals/masaq/<country>/<key>[/models]. The trail names the faction it stands under and the
    // tab that holds it — Research for a house that publishes, Labs for a company's — which the address alone
    // does not say (16 November, Justin: "the breadcrumbs should reflect the URL"). The categories come from
    // `labs.json`, written from the store, so a house moved between the two tabs needs no edit here.
    if (y) {
      const sec = LAB_CATEGORY[y] === 'research' ? 'research' : 'labs';
      out.push(MASAQ);
      out.push({ label: COUNTRY[x] || labelOf(x), href: `/orbitals/masaq/${x}/${sec}`, menu: countryMenu(sec) });
      out.push({ label: REACH_SECTION_LABELS[sec] || labelOf(sec), href: `/orbitals/masaq/${x}/${sec}`, menu: reachSections(x) });
      add(houseLabel(y), `/orbitals/masaq/${x}/${y}`);
      if (z === 'models') add('Models', `/orbitals/masaq/${x}/${y}/models`);
      return out;
    }
    add(COUNTRY[x] || labelOf(x), `/orbitals/masaq`);
    return out;
  }

  // Sleeper Service, the museum at /sleeper-service (16 November): not an orbital any more
  if (a === 'sleeper-service') {
    out.push(HOME, CULTURE, MEMORY);
    if (!b) return out;
    if (b === 'discoveries') add('Discoveries', '/sleeper-service/discoveries');
    else if (b === 'wings' && c) add(MUSEUM.wings[c as keyof typeof MUSEUM.wings] || labelOf(c), `/sleeper-service/wings/${c}`);
    else if (b === 'exhibits' && c) {
      add(MUSEUM.exhibits[c as keyof typeof MUSEUM.exhibits] || labelOf(c), `/sleeper-service/exhibits/${c}`);
      if (d === 'read') add('The text', `/sleeper-service/exhibits/${c}/read`);
    } else if (b === 'lenders') add('The Lenders room', '/sleeper-service/lenders');
    return out;
  }

  if (a === 'orbitals' || a === 'harbours' || a === 'harbors') {
    out.push(HOME, CULTURE);
    if (!b) return out;
    // Sleeper Service, the museum Orbital (13 November): its wings, its exhibits and the Lenders room, named from
    // data/museum.json; an exhibit's trail runs through the era wing it hangs in
    if (b === 'sleeper-service') {
      out.push(MEMORY);
      if (c === 'wings' && d) add(MUSEUM.wings[d as keyof typeof MUSEUM.wings] || labelOf(d), `/sleeper-service/wings/${d}`);
      else if (c === 'exhibits' && d) add(MUSEUM.exhibits[d as keyof typeof MUSEUM.exhibits] || labelOf(d), `/sleeper-service/exhibits/${d}`);
      else if (c === 'lenders') add('The Lenders room', '/sleeper-service/lenders');
      return out;
    }
    if (b === 'demiton' || b === 'ends-of-invention') {
      out.push(DEMITON);
      if (c === 'liberty-machine') {
        out.push(LIBERTY_MACHINE);
        const sys = d ? libertyMachineKeyOf(d) : null;
        if (sys) add(labelOf(sys), libertyMachineHref(sys));
        return out;
      }
      // the berth's old address forwards to the shipyard, which lists the fleet itself (15 November)
      if (c === 'berth') out.push(SHIPYARD);
      else if (c === 'ships') add('Every ship', '/ships');
      else if (c === 'shipbuilder') out.push(SHIPYARD);
      else if (c === 'discoveries') {
        // Ends of Invention's discoveries (12 November): its tabs, a trick, a chain, the traits, a door
        add('Discoveries', '/sleeper-service/discoveries');
        if (d && d !== 'overview') tail(3, '/sleeper-service/discoveries');
      }
      return out;
    }
    if (b === 'masaq-reach' || b === 'zayton') {
      out.push(MASAQ);
      if (c === 'ships' || (c && BAND[c])) {
        out.push(MODELS);
        const band = BAND[c] ? c : d;
        if (band && BAND[band]) add(BAND[band], `/orbitals/masaq/models/${band}`);
      }
      return out;
    }
    add(labelOf(b), `/orbitals/${b}`);
    tail(2, `/orbitals/${b}`);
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
      add('Wings', '/library/wings');
      if (c) add(({ evil: 'On evil', australian: 'Australian', records: 'The records', xhosa: 'Xhosa', english: 'English', knowledge: 'Knowledge', skills: 'Skills', conversation: 'Conversation', character: 'Character' } as Record<string, string>)[c] || labelOf(c), `/library/wings/${c}`);
      // a room of a wing (11 December): Library › Wings › Knowledge › Land, food, water and energy
      if (c && d) add(d === 'unsorted' ? 'The holding shelf' : labelOf(d), `/library/wings/${c}/${d}`);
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

  // the Liberty Machine sits under Ends of Invention (12 November); its crumb's menu is the navigation and the
  // page shows no section tabs. The old flat addresses answer the same trail.
  if (a === 'liberty-machine' || a === 'governance' || a === 'vsm') {
    out.push(HOME, NEW_HERE, DEMITON, LIBERTY_MACHINE);
    const sys = b ? libertyMachineKeyOf(b) : null;
    if (sys) add(labelOf(sys), libertyMachineHref(sys));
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
    out.push(HOME, CULTURE, MODELS);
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
  // The Muse (25 November): member key, consent, and memory (linked from New here & SettingsMenu)
  if (a === 'muse') {
    out.push(HOME, NEW_HERE);
    add('The Muse', '/muse');
    return out;
  }
  // Ned Kelly in-browser runner
  if (a === 'ned-kelly') {
    out.push(HOME, NEW_HERE);
    add('Ned Kelly', '/ned-kelly');
    return out;
  }
  // Reviewer desk for Edith Cowan projects (operator-only)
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
  // Decision book (backed by S5 Policy in the Liberty Machine)
  if (a === 'decisions') {
    out.push(HOME);
    if (!publicEdition) out.push(NEW_HERE, DEMITON, LIBERTY_MACHINE);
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
  // Provider ballot chamber
  if (a === 'provider-chamber') {
    out.push(HOME);
    add('Provider chamber', '/provider-chamber');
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

  if (a === 'partners') {
    out.push(HOME, CULTURE, MASAQ);
    add('Compute partners', '/partners/compute');
    return out;
  }

  if (a === 'universities') {
    out.push(HOME, NEW_HERE);
    add('Australian universities', '/universities');
    return out;
  }

  if (a === 'leaderboard') {
    out.push(HOME);
    add('Leaderboard', '/leaderboard');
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
    if (b === 'thorp') {
      add('Our ships', '/leaderboard/thorp');
      return out;
    }
    if (b === 'records') {
      if (c) {
        const record = RECORD_PAGES.find((r) => r.id === c);
        add(record ? record.label : labelOf(c), `/leaderboard/records/${c}`);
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
    tail(1, '/settings');
    return out;
  }

  if (a === 'bet' || a === 'chat') {
    out.push(HOME);
    add(a === 'bet' ? 'The bet' : 'Chat', `/${a}`);
    return out;
  }

  // Standalone Writings (/writings), retired from the Information Network on 13 December.
  if (a === 'writings') {
    out.push(HOME);
    add('Writings', '/writings');
    return out;
  }

  // Standalone Press (/press): the press pack dossiers and the press desk (/press/desk).
  if (a === 'press') {
    out.push(HOME, PRESS);
    if (b === 'desk') add('The press desk', '/press/desk');
    else if (b === 'charter') add('Charter, Overview & Safety', '/press/charter');
    else if (b === 'models') add('Ned Kelly 7M & Edith Cowan 70M', '/press/models');
    else if (b === 'factory') add('The Factory', '/press/factory');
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
