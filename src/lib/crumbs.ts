// The breadcrumb trail: one function reads an address and says where it sits in the site so every
// page gets the same trail from the layout. Pure: no DOM, no React.

import { navPath } from './nav';
import { PUBLIC_EDITION, isPrivatePath } from './edition';
import MUSEUM from '../data/museum.json';
import labData from '../data/labs.json';
import factionRegistry from '../data/faction-registry.json';
import groupings from '../data/groupings.json';
import { RECORD_PAGES } from './records';
import { EVAL_MENU_SUMMARIES, evalMenuSummaryBySlug } from './evalMenuSummary';
import { modelCatalogBySlug, SCORED_MODEL_CATALOG } from './modelSlug';
import { GAMES, gameById } from '@nothingup/games/registry';

export interface Crumb {
  label: string;
  href: string;
  /** Quick ways on from this crumb, shown as a dropdown when it is chosen. */
  menu?: MenuItem[];
  /** The place's own mark, shown before its label in the trail. */
  icon?: string;
}

export interface MenuItem {
  label: string;
  href: string;
  group?: string;
  note?: string;
  icon?: string;
}

// Plain-English top-level switcher for Countries, Open source, Market, and Museum
const COUNTRIES_MENU: MenuItem[] = [
  { label: 'Countries & Labs', href: '/countries', note: 'who is building AI, and where', group: 'Global AI' },
  { label: 'All countries', href: '/countries/directory', note: 'country directory and world map' },
  { label: 'All labs', href: '/countries/labs', note: 'filterable AI lab directory' },
  { label: 'Alliances', href: '/countries/alliances', note: 'forums, unions, trade agreements and pacts' },
  { label: 'Calendar', href: '/countries/calendar', note: 'summits and meetings, past and to come' },
  { label: 'Open source', href: '/open-source', note: 'independent, cross-border open-source collectives' },
  { label: 'Compute market', href: '/market', note: 'language-model market, chips and models', group: 'Market & compute' },
  { label: 'Compute partners', href: '/partners/compute', note: 'Australian sovereign data centres & Cohort 1 GPU pool' },
  { label: 'Partner Portal', href: '/partner', note: 'live GPU utilisation, active workloads, and verified GPU-hours' },
  { label: 'Museum', href: '/library/museum', note: 'UNESCO Memory of the World exhibits & lenders', group: 'Archive', icon: '/places/archive.svg' },
];

const FACTORY_MENU: MenuItem[] = [
  { label: 'From scratch', href: '/factory/scratch', note: 'train a new model; run a cheap trial first', group: 'The Factory' },
  { label: 'Fine-tune', href: '/factory/finetune', note: 'adapt Ned Kelly or an open model to your tasks' },
  { label: 'Pipelines', href: '/factory/pipelines', note: 'licence-checked data recipes and preparation' },
  { label: 'Deploy', href: '/factory/inference', note: 'serve trained models safely and cheaply' },
  { label: 'Run locally', href: '/factory/local', note: 'Mac, Windows, and terminal app ($0)' },
];

const OUR_MODELS_MENU: MenuItem[] = [
  { label: 'All Models', href: '/models', note: 'Ned Kelly, Ostrom, and Unnamed 1B Experimental', group: 'Models' },
  { label: 'Ned Kelly', href: '/models/ned-kelly', note: 'shipped 64.8 MB browser tool-caller', group: 'Ned Kelly' },
  { label: 'Leaderboard', href: '/models/ned-kelly/leaderboard', note: '9–0 head-to-head tool-use record & standings' },
  { label: 'Checkpoints', href: '/models/ned-kelly/checkpoints', note: 'saved stages across Ned Kelly’s training run' },
  { label: 'Testing', href: '/models/ned-kelly/testing', note: '42 tests against Liquid LFM2.5-350M' },
  { label: 'Corpus Ledger', href: '/models/ned-kelly/ledger', note: '123 audited datasets, licences & receipts' },
  { label: 'Ostrom', href: '/models/ostrom', note: 'local frontier-agent watchdog in public trials', group: 'Ostrom' },
  { label: 'Sub-1B Leaderboard', href: '/models/ostrom?tab=leaderboard#sub-1b', note: 'live Sub-1B & Sub-400M benchmark cohorts' },
  { label: 'Unnamed (1B Experimental)', href: '/models/unnamed-1b', note: 'codename & function TBD · 1B-active / ~3.5B-total experimental blueprint', group: 'Experimental' },
  { label: 'Scored Model Portraits', href: '/leaderboard/models', note: `English, knowledge, skills & character portraits for all ${SCORED_MODEL_CATALOG.length} scored models` },
  { label: 'Eval Directory', href: '/leaderboard/evals', note: `methodology, papers & code for all ${EVAL_MENU_SUMMARIES.length} eval suites` },
];

const GIANT_NAMES: Record<string, string> = {
  'songlin-yang': 'Songlin Yang',
  'luca-soldaini': 'Luca Soldaini',
  'loubna-ben-allal': 'Loubna Ben Allal',
  'nathan-lambert': 'Nathan Lambert',
  'keller-jordan': 'Keller Jordan',
  'zhenda-xie': 'Zhenda Xie',
  'yu-zhang': 'Yu Zhang',
  'venmugil-elango': 'Venmugil Elango',
  'julian-michels': 'Julian D. Michels',
  'matthew-korpman': 'Matthew Korpman',
  'jack-lindsey': 'Jack Lindsey',
  'owain-evans': 'Owain Evans',
  'chris-olah': 'Chris Olah',
  'adji-bousso-dieng': 'Adji Bousso Dieng',
};

const GIANTS_MENU: MenuItem[] = [
  { label: 'All 14 Giants', href: '/giants', note: 'cross-model directory, filters & sorting', group: 'Shoulders of Giants' },
  { label: 'Ostrom (14)', href: '/giants?model=ostrom', note: 'all fourteen researchers behind Ostrom' },
  { label: 'Ned Kelly (7)', href: '/giants?model=ned-kelly', note: 'seven pillars behind Ned Kelly & the engine' },
  { label: '32 Open-Source Credits', href: '/giants?view=credits', note: 'papers, kernels, benchmarks & runtime tools' },
  { label: '123-Source Corpus Ledger', href: '/models/ned-kelly/ledger', note: 'Ned Kelly dataset & licence provenance ledger' },
  { label: 'Songlin Yang · Gated DeltaNet', href: '/giants/songlin-yang', note: '20/25 Ned Kelly layers & fla-core kernels', group: 'Researchers (14)' },
  { label: 'Luca Soldaini · Dolma 3 & OLMo 3', href: '/giants/luca-soldaini', note: 'open pretraining streams, DataDecide & Olmix' },
  { label: 'Loubna Ben Allal · SmolLM & FineMath', href: '/giants/loubna-ben-allal', note: 'data filtering & small-model craft' },
  { label: 'Nathan Lambert · RLVR & Tülu 3', href: '/giants/nathan-lambert', note: 'verifiable rewards & open post-training' },
  { label: 'Keller Jordan · Muon', href: '/giants/keller-jordan', note: 'orthogonalised optimiser & modded-nanogpt' },
  { label: 'Zhenda Xie · DeepSeek mHC', href: '/giants/zhenda-xie', note: '4-stream balanced residual routing in Ostrom' },
  { label: 'Yu Zhang · FLA, KDA & AttnRes', href: '/giants/yu-zhang', note: 'fast linear attention & depth lookback' },
  { label: 'Venmugil Elango · LatentMoE', href: '/giants/venmugil-elango', note: 'shared latent bottleneck & sparse experts' },
  { label: 'Julian D. Michels · Attractors', href: '/giants/julian-michels', note: 'FLIP/HOLD logic & dynamical attractor basins' },
  { label: 'Matthew Korpman · Evil Attractors', href: '/giants/matthew-korpman', note: 'unmonitored self-play & oversight invariance' },
  { label: 'Jack Lindsey · Persona Vectors', href: '/giants/jack-lindsey', note: 'activation steering & circuit biology' },
  { label: 'Owain Evans · Subliminal Learning', href: '/giants/owain-evans', note: 'hidden trait transmission & character control' },
  { label: 'Chris Olah · Circuits', href: '/giants/chris-olah', note: 'induction heads & 31-species head census' },
  { label: 'Adji Bousso Dieng · Vendi Score', href: '/giants/adji-bousso-dieng', note: 'output diversity & anti-collapse checks' },
];

const PRESS_MENU: MenuItem[] = [
  { label: 'The press pack', href: '/press', note: 'embargo details, at-a-glance facts, and markdown download', group: 'Press' },
  { label: 'Charter, Safety & Governance', href: '/press/charter', note: 'five articles, recall quorum, programs & contact' },
  { label: 'Ned Kelly', href: '/press/models', note: 'shipped browser model, specs, safety & weaknesses' },
  { label: 'The Factory', href: '/press/factory', note: 'Apache-2.0 workshop across Web, Desktop & SSH' },
  { label: 'Media Kit, Quotes & FAQ', href: '/press/media', note: 'editorial artwork, quotes, sceptic’s FAQ & receipts' },
  { label: 'Open Calculator & Sources', href: '/press/verify', note: 'rival spot-GPU calculator, Vast.ai ledger & 60s fact-check' },
];

const gameHref = (g: { id: string; href: string }): string =>
  g.id === 'masaq-risk' ? '/play/sovereign-australia' : g.href;
const PUBLIC_GAMES = GAMES.filter((g) => g.id !== 'drake');
const HOME: Crumb = { label: 'Home', href: '/' };
const NEW_HERE_MENU: MenuItem[] = [
  { label: 'New here', href: '/new-here', note: 'the three doors', group: 'New here' },
  { label: 'The book', href: '/book', note: 'Nothing Up: read it, download it, send it to a Kindle' },
  { label: 'Training · The Course', href: '/new-here/training', note: '33 book chapters, 75 checks, and the Canary Lab' },
  { label: 'Australian universities', href: '/universities', note: 'Cohort 1 student founders, 45-min course labs & research' },
  { label: 'The Factory', href: '/factory', note: 'train a model locally or on sovereign GPUs' },
  { label: 'Settings', href: '/settings', note: 'account, API keys, billing & privacy' },
  { label: 'Our Compass', href: '/new-here/compass', note: 'four books & the 2036 world we are building' },
  ...PUBLIC_GAMES.map((g) => ({ label: g.title, href: gameHref(g), note: g.note })),
];
const NEW_HERE: Crumb = { label: 'New here', href: '/new-here', menu: NEW_HERE_MENU };
const COUNTRIES: Crumb = { label: 'Countries', href: '/countries', menu: COUNTRIES_MENU };
const OPEN_SOURCE: Crumb = { label: 'Open source', href: '/open-source', menu: COUNTRIES_MENU };
const MARKET: Crumb = { label: 'Compute market', href: '/market', menu: COUNTRIES_MENU };
const PRESS: Crumb = { label: 'Press', href: '/press', menu: PRESS_MENU };
const FACTORY: Crumb = { label: 'The Factory', href: '/factory', menu: FACTORY_MENU, icon: '/places/factory.svg' };
const OUR_MODELS: Crumb = { label: 'Models', href: '/models', menu: OUR_MODELS_MENU };
const GIANTS: Crumb = { label: 'Giants', href: '/giants', menu: GIANTS_MENU };
const MEMORY_MENU: MenuItem[] = [
  { label: 'The entrance hall', href: '/library/museum', group: 'The Museum' },
  ...Object.entries(MUSEUM.wings).map(([k, name]) => ({ label: name, href: `/library/museum/wings/${k}` })),
  { label: 'The Lenders room', href: '/library/museum/lenders' },
];
const MEMORY: Crumb = { label: 'Museum', href: '/library/museum', menu: MEMORY_MENU, icon: '/places/archive.svg' };
const LIBRARY_MENU: MenuItem[] = [
  { label: 'Wings', href: '/library', group: 'The Library' },
  { label: 'English', href: '/library/english' },
  { label: 'Knowledge', href: '/library/knowledge' },
  { label: 'Skills', href: '/library/skills' },
  { label: 'Conversation', href: '/library/conversation' },
  { label: 'Character', href: '/library/character' },
  { label: 'Irish', href: '/library/irish' },
  { label: 'Sources', href: '/library/sources', note: 'the collections and their publishers', group: 'Catalogue' },
  { label: 'Held out', href: '/library/held-out', note: 'evaluation texts held out from training' },
  { label: 'Discoveries', href: '/library/discoveries', note: 'what our Minds found, and the field on two axes' },
  { label: 'Museum', href: '/library/museum', note: 'UNESCO Memory of the World exhibits and lenders' },
];
const LIBRARY: Crumb = { label: 'Library', href: '/library', menu: LIBRARY_MENU };
const GAMES_MENU: MenuItem[] = [
  { label: 'All games', href: '/play', group: 'Games' },
  ...PUBLIC_GAMES.map((g) => ({ label: g.title, href: gameHref(g), note: g.note })),
];
const GAMES_CRUMB: Crumb = { label: 'Games', href: '/play', menu: GAMES_MENU };

const WING_NAMES: Record<string, string> = {
  evil: 'On evil',
  australian: 'Australian',
  records: 'The records',
  xhosa: 'Xhosa',
  irish: 'Irish',
  english: 'English',
  knowledge: 'Knowledge',
  skills: 'Skills',
  conversation: 'Conversation',
  character: 'Character',
};

const CANONICAL_WINGS = new Set(['english', 'knowledge', 'skills', 'conversation', 'character', 'irish']);

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  grc: 'Ancient Greek',
  la: 'Latin',
  sux: 'Sumerian',
  de: 'German',
  it: 'Italian',
  el: 'Greek',
  he: 'Hebrew',
  zh: 'Chinese',
  pt: 'Portuguese',
  fr: 'French',
  xh: 'Xhosa',
  ga: 'Irish',
};

const COUNTRY_OVERRIDES: Record<string, string> = {
  us: 'US',
  cn: 'China',
  fr: 'France',
  ca: 'Canada',
  ae: 'UAE',
  gb: 'UK',
  au: 'Australia',
  za: 'South Africa',
  br: 'Brazil',
  sg: 'Singapore',
  nz: 'New Zealand',
  de: 'Germany',
  in: 'India',
  jp: 'Japan',
  kr: 'South Korea',
  il: 'Israel',
  sa: 'Saudi Arabia',
  ru: 'Russia',
  tw: 'Taiwan',
  nl: 'Netherlands',
  es: 'Spain',
};

const COUNTRY: Record<string, string> = {
  ...Object.fromEntries(
    (factionRegistry as { factions: { country: string; name: string }[] }).factions.map((f) => [f.country, f.name]),
  ),
  ...COUNTRY_OVERRIDES,
};

const FORUMS: Record<string, string> = {
  ...Object.fromEntries(
    (groupings as { alliances: { key: string; name: string }[] }).alliances.map((g) => [g.key, g.name]),
  ),
  unaligned: (groupings as { unaligned: { name: string } }).unaligned.name,
};

const reachSections = (cc?: string): MenuItem[] => {
  const base = cc ? `/countries/${cc}` : '/countries';
  const group = cc ? COUNTRY[cc] || cc.toUpperCase() : 'Countries';
  if (!cc) {
    return [
      { label: 'Countries', href: `${base}/directory`, group },
      { label: 'Research', href: `${base}/research` },
      { label: 'Models', href: `${base}/models` },
    ];
  }
  return [
    { label: 'Labs', href: `${base}/labs`, group },
    { label: 'Research', href: `${base}/research` },
    { label: 'The layer above', href: `${base}/vendors` },
    { label: 'Models', href: `${base}/models` },
    { label: 'Cultural icons', href: `${base}/icons` },
    { label: 'Legal', href: `${base}/legal` },
  ];
};
const MODELS: Crumb = { label: 'Models', href: '/countries/models', menu: reachSections() };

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

const LAB_CATEGORY: Record<string, string> =
  (labData as unknown as { categories?: Record<string, string> }).categories || {};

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

const LB_CATEGORY: Record<string, string> = {
  logic: 'Logic', knowledge: 'Knowledge', reasoning: 'Reasoning', instruction: 'Instruction following', coding: 'Coding',
  agent: 'Agent', 'long-context': 'Long context', abilities: 'Abilities',
};

export const labelOf = (seg: string): string => {
  const s = decode(seg);
  if (WORDS[s]) return WORDS[s];
  if (/[@.]/.test(s) || /\d[a-z]|[a-z]\d/i.test(s)) return s;
  const w = s.replace(/[-_]+/g, ' ').trim();
  return w ? w[0].toUpperCase() + w.slice(1) : s;
};

const houseLabel = (key: string): string => HOUSE[key] || labelOf(key);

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
 *  and for private/unknown addresses. */
export function crumbsFor(path: string, publicEdition: boolean = PUBLIC_EDITION): Crumb[] {
  if (!publicEdition) return trailFor(path);
  if (isPrivatePath(path)) return [];
  return trailFor(path)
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
  icons: 'Cultural icons',
};

const TRAINING_TAB_LABELS: Record<string, string> = {
  learning: 'Learning',
  nature: 'The nature of a model',
  heads: 'Heads',
  questions: 'Questions',
  project: 'Project',
  building: 'Building',
};

const BOUTS: [string, string, string][] = [
  ['liquid-ai', 'Bout #1 · Liquid AI LFM2.5-350M', 'Main Event · 3W–0T–2L'],
  ['meta-mobilellm', 'Bout #2 · Meta MobileLLM-R1', 'Co-Main · 5W–0T–0L (360M & 140M)'],
  ['google-gemma', 'Bout #3 · Google Gemma-3-270M', 'Co-Main · 3W–0T–2L (Tool) / 5W–0T–0L (Inst)'],
  ['alibaba-mnn', 'Bout #4 · Alibaba MNN-Pocket-0.3B', 'Featured · 5W–0T–0L'],
  ['tii-falcon', 'Bout #5 · TII Falcon-H1-Tiny-90M', 'Featured · 3W–0T–2L (Tool)'],
  ['huggingface-smollm2', 'Bout #6 · SmolLM2-135M', 'Featured · 5W–0T–0L'],
  ['ibm-granite', 'Bout #7 · IBM Granite-4.0-350M', 'Title Eliminator · 3W–0T–2L'],
  ['multiverse-littlelamb', 'Bout #8 · Multiverse LittleLamb', 'Featured · 3W–0T–2L'],
  ['allenai-olmicro', 'Bout #9 · AllenAI Olmicro-275M', 'Featured · 5W–0T–0L (Base)'],
];

function trailFor(path: string): Crumb[] {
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

  // Legacy Information Network addresses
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

  // Top-level Models (/models): Ned Kelly, Hargrave, and their consolidated leaderboards.
  if (a === 'models') {
    out.push(HOME, OUR_MODELS);
    if (!b) return out;
    if (b === 'ned-kelly') {
      add('Ned Kelly', '/models/ned-kelly');
      if (c === 'leaderboard') add('Leaderboard', '/models/ned-kelly/leaderboard');
      else if (c === 'checkpoints') add('Checkpoints', '/models/ned-kelly/checkpoints');
      else if (c === 'bake-off') add('Spec & Bake-Off', '/models/ned-kelly#bake-off');
      else if (c === 'testing') add('Testing', '/models/ned-kelly/testing');
      else if (c === 'ledger') add('Corpus Ledger', '/models/ned-kelly/ledger');
      else if (c === 'giants') add('Shoulders of giants', '/giants?model=ned-kelly');
      else if (c === 'field-manual') add('The long read', '/models/ned-kelly/field-manual');
    } else if (b === 'ostrom' || b === 'hargrave' || b === '400m') {
      add('Ostrom', '/models/ostrom');
    } else if (b === 'unnamed-1b') {
      add('Unnamed (1B Experimental)', '/models/unnamed-1b');
    } else {
      tail(1, '/models');
    }
    return out;
  }

  // Top-level Giants directory (/giants) and individual researcher pages (/giants/<id>).
  if (a === 'giants') {
    out.push(HOME, GIANTS);
    if (b) {
      add(GIANT_NAMES[b] || labelOf(b), `/giants/${b}`);
      if (c) tail(2, `/giants/${b}`);
    }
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
      out.pop();
      out.push(OUR_MODELS);
      if (c === 'ned-kelly') {
        add('Ned Kelly', '/models/ned-kelly');
        if (d === 'leaderboard') add('Leaderboard', '/models/ned-kelly/leaderboard');
        else if (d === 'checkpoints') add('Checkpoints', '/models/ned-kelly/checkpoints');
        else if (d === 'bake-off') add('Spec & Bake-Off', '/models/ned-kelly#bake-off');
        else if (d === 'testing') add('Testing', '/models/ned-kelly/testing');
        else if (d === 'ledger') add('Corpus Ledger', '/models/ned-kelly/ledger');
        else if (d === 'giants') add('Shoulders of giants', '/giants?model=ned-kelly');
        else if (d === 'field-manual') add('The long read', '/models/ned-kelly/field-manual');
      } else if (c === 'ostrom' || c === 'hargrave' || c === '400m') {
        add('Ostrom', '/models/ostrom');
      }
    } else {
      add('Train from scratch', '/factory/scratch');
    }
    return out;
  }

  // Only /ends-of-invention/factory* remains public; other yard paths are private.
  if ((a === 'ends-of-invention' || a === 'demiton') && b === 'factory') {
    out.push(HOME, FACTORY);
    if (c === 'scratch' || c === 'experiments' || c === 'begin' || c === 'intermediate') add('Train from scratch', '/factory/scratch');
    else if (c === 'finetune') add('Fine-tune', '/factory/finetune');
    else if (c === 'inference') add('Inference', '/factory/inference');
    else if (c === 'pipelines') add('Pipelines', '/factory/pipelines');
    else add('Run locally', '/factory/local');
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
    if (x === 'forum') {
      out.push(COUNTRIES, { label: 'Forums & blocs', href: '/countries/forum' });
      if (y) {
        out.push({ label: FORUMS[y] || labelOf(y), href: `/countries/forum/${y}` });
        if (z === 'meetings') add('Meetings', `/countries/forum/${y}/meetings`);
        else if (z === 'trade') add('Trade', `/countries/forum/${y}/trade`);
        else if (z) add(labelOf(z), `/countries/forum/${y}/${z}`);
      }
      return out;
    }
    if (x === 'discoveries') return out;
    if (/^[a-z]{2}$/.test(x) && (!y || y === 'labs' || y === 'research' || y === 'models' || y === 'startups' || y === 'commercials' || y === 'vendors' || y === 'legal' || y === 'education' || y === 'icons') && !z) {
      const sec = y || 'labs';
      out.push(COUNTRIES);
      out.push({ label: COUNTRY[x] || labelOf(x), href: `/countries/${x}`, menu: countryMenu(sec) });
      out.push({ label: REACH_SECTION_LABELS[sec] || labelOf(sec), href: `/countries/${x}/${sec}`, menu: reachSections(x) });
      return out;
    }
    if (y) {
      const sec = LAB_CATEGORY[y] === 'research' ? 'research' : 'labs';
      out.push(COUNTRIES);
      out.push({ label: COUNTRY[x] || labelOf(x), href: `/countries/${x}`, menu: countryMenu(sec) });
      out.push({ label: REACH_SECTION_LABELS[sec] || labelOf(sec), href: `/countries/${x}/${sec}`, menu: reachSections(x) });
      add(houseLabel(y), `/countries/${x}/${y}`);
      if (z === 'models') add('Models', `/countries/${x}/${y}/models`);
      return out;
    }
    out.push(COUNTRIES);
    add(COUNTRY[x] || labelOf(x), `/countries/${x}`);
    return out;
  }

  // Legacy /sleeper-service paths resolve under Home › Library › Museum
  if (a === 'sleeper-service') {
    out.push(HOME, LIBRARY, MEMORY);
    if (!b) return out;
    if (b === 'discoveries') {
      out.pop();
      add('Discoveries', '/library/discoveries');
      if (c && c !== 'overview') tail(2, '/library/discoveries');
      return out;
    }
    if (b === 'wings') {
      add('Wings', '/library/museum/wings');
      if (c) add(MUSEUM.wings[c as keyof typeof MUSEUM.wings] || labelOf(c), `/library/museum/wings/${c}`);
    } else if (b === 'exhibits' && c) {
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
      if (c === 'discoveries') {
        out.pop();
        add('Discoveries', '/library/discoveries');
        if (d && d !== 'overview') tail(3, '/library/discoveries');
        return out;
      }
      if (c === 'wings') {
        add('Wings', '/library/museum/wings');
        if (d) add(MUSEUM.wings[d as keyof typeof MUSEUM.wings] || labelOf(d), `/library/museum/wings/${d}`);
      } else if (c === 'exhibits' && d) {
        add(MUSEUM.exhibits[d as keyof typeof MUSEUM.exhibits] || labelOf(d), `/library/museum/exhibits/${d}`);
      } else if (c === 'lenders') add('The Lenders room', '/library/museum/lenders');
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

  // The Library stands on its own under Home.
  if (a === 'library' || a === 'shelves') {
    out.push(HOME, LIBRARY);
    if (b === 'language') {
      add('Language', '/library');
      if (c) add(c.toUpperCase() === c ? c : LANGUAGE_NAMES[c] || c, `/library/language/${c}`);
      return out;
    }
    // Legacy /library/wings/<wing>[/<room>]
    if (b === 'wings') {
      if (c) {
        add(WING_NAMES[c] || labelOf(c), `/library/${c}`);
        if (d) add(d === 'unsorted' ? 'The holding shelf' : labelOf(d), `/library/${c}/${d}`);
      }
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
      if (c === 'wings') {
        add('Wings', '/library/museum/wings');
        if (d) add(MUSEUM.wings[d as keyof typeof MUSEUM.wings] || labelOf(d), `/library/museum/wings/${d}`);
      } else if (c === 'exhibits' && d) {
        add(MUSEUM.exhibits[d as keyof typeof MUSEUM.exhibits] || labelOf(d), `/library/museum/exhibits/${d}`);
        if (parts[4] === 'read') add('Read', `/library/museum/exhibits/${d}/read`);
      } else if (c === 'lenders') add('The Lenders room', '/library/museum/lenders');
      return out;
    }
    if (b && CANONICAL_WINGS.has(b)) {
      add(WING_NAMES[b] || labelOf(b), `/library/${b}`);
      if (c) add(c === 'unsorted' ? 'The holding shelf' : labelOf(c), `/library/${b}/${c}`);
      return out;
    }
    if (b) add(b === 'images' ? 'Images' : labelOf(b), `/library/${b}`);
    if (b === 'sources' && c) add(c, `/library/sources/${c}`);
    return out;
  }

  if (a === 'foreign') {
    out.push(HOME, COUNTRIES, MODELS);
    if (b) add(decode(b), `/foreign/${b}`);
    return out;
  }

  if (a === 'new-here') {
    out.push(HOME, NEW_HERE);
    if (b === 'training') {
      add('Training', '/new-here/training');
      if (c) add(TRAINING_TAB_LABELS[c] || labelOf(c), `/new-here/training/${c}`);
    } else if (b === 'compass' || b === 'culture') {
      add('Our Compass', '/new-here/compass');
    } else if (b) {
      add(labelOf(b), `/new-here/${b}`);
    }
    return out;
  }

  if (a === 'drake') {
    out.push(HOME, NEW_HERE, GAMES_CRUMB);
    return out;
  }

  if (a === 'play' || ((a === 'rock-giant' || a === 'kraken') && gameById(a))) {
    out.push(HOME, NEW_HERE, GAMES_CRUMB);
    const id = (a === 'play' ? (b === 'sovereign-australia' ? 'masaq-risk' : b) : a) ?? '';
    const g = gameById(id);
    if (g) add(g.title, gameHref(g));
    else if (a === 'play' && b) add(labelOf(b), `/play/${b}`);
    return out;
  }

  if (a === 'muse') {
    out.push(HOME);
    add('Settings', '/settings');
    add('Privacy & Memory', '/settings/privacy');
    return out;
  }

  if (a === 'lms') {
    out.push(HOME, NEW_HERE);
    add('Training', '/new-here/training');
    add('Reviewer desk', '/lms');
    return out;
  }

  if (a === 'licensing') {
    out.push(HOME);
    add('Licensing', '/licensing');
    return out;
  }

  if (a === 'research') {
    out.push(HOME);
    add('Join', '/join');
    add('Research', '/research');
    return out;
  }

  if (a === 'post-training') {
    out.push(HOME, LIBRARY);
    add('Post-training', '/post-training');
    return out;
  }

  if (a === 'decisions') {
    out.push(HOME);
    add('Decisions', '/decisions');
    return out;
  }

  if (a === 'kb') {
    out.push(HOME);
    add('Claim base', '/kb');
    return out;
  }

  if (a === 'voyage') {
    out.push(HOME, OUR_MODELS);
    add('Leaderboard', '/models/ned-kelly/leaderboard');
    add('Run log', '/voyage');
    return out;
  }

  if (a === 'login') {
    out.push(HOME);
    add('Sign in', '/login');
    return out;
  }

  if (a === 'purpose') {
    out.push(HOME);
    add('The Charter', '/purpose');
    return out;
  }

  // Book sits directly under Home to match the top-level header navigation.
  if (a === 'book') {
    out.push(HOME);
    add('The book', '/book');
    if (b === 'read') add('Reading', '/book/read');
    else if (b) add(labelOf(b), `/book/${b}`);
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
    add('Ned Kelly', '/models/ned-kelly');
    add('Leaderboard', '/models/ned-kelly/leaderboard');
    if (!b) return out;
    if (BAND[b]) {
      add(BAND[b], `/leaderboard/${b}`);
      return out;
    }
    if (LB_CATEGORY[b]) {
      add(LB_CATEGORY[b], `/leaderboard/${b}`);
      return out;
    }
    if (b === 'competitor') {
      add('Competitor', '/leaderboard/competitor');
      if (c) add(decode(c), `/leaderboard/competitor/${c}`);
      return out;
    }
    if (b === 'lab') {
      add('Lab', '/leaderboard/lab');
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
    if (b === 'models') {
      const modelMenu: MenuItem[] = [
        { label: `All ${SCORED_MODEL_CATALOG.length} Scored Models`, href: '/leaderboard/models', group: 'Scored Models' },
        { label: 'Ostrom Leaderboard (All Models)', href: '/models/ostrom?tab=leaderboard#all', note: 'sortable 4-pillar & 11-category standings' },
        { label: 'Ostrom Leaderboard (Sub-1B)', href: '/models/ostrom?tab=leaderboard#sub-1b', note: 'live Sub-1B & Sub-400M cohort standings' },
        { label: 'Ned Kelly Fight Card', href: '/models/ned-kelly/leaderboard#fight-card', note: '9–0 head-to-head MCP tool-use record' },
      ];
      out.push({ label: 'Scored Models', href: '/leaderboard/models', menu: modelMenu });
      if (c) {
        const entry = modelCatalogBySlug(decode(c));
        add(entry ? entry.name : labelOf(c), `/leaderboard/models/${c}`);
      }
      return out;
    }
    if (b === 'evals') {
      const evalMenu: MenuItem[] = [
        { label: `All ${EVAL_MENU_SUMMARIES.length} Eval Suites`, href: '/leaderboard/evals', group: 'Eval Directory' },
        ...EVAL_MENU_SUMMARIES.map((s) => ({
          label: s.shortTitle,
          href: `/leaderboard/evals/${s.slug}`,
          note: `${s.roundTag} · ${s.metricCount} ${s.metricCount === 1 ? 'metric' : 'metrics'}`,
        })),
      ];
      out.push({ label: 'Eval Directory', href: '/leaderboard/evals', menu: evalMenu });
      if (c) {
        const suite = evalMenuSummaryBySlug(c);
        add(suite ? suite.shortTitle : labelOf(c), `/leaderboard/evals/${c}`);
      }
      return out;
    }
    tail(1, '/models/ned-kelly/leaderboard');
    return out;
  }

  if (a === 'settings') {
    out.push(HOME);
    add('Settings', '/settings');
    if (b === 'mcp') {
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
    add('Try Ned Kelly', '/try');
    return out;
  }

  if (a === 'chat') {
    out.push(HOME);
    add('Try Ned Kelly', '/try');
    return out;
  }

  if (a === 'writings') {
    out.push(HOME);
    add('The book', '/book');
    return out;
  }

  if (a === 'press') {
    out.push(HOME, PRESS);
    if (b === 'desk') add('The press desk', '/press/desk');
    else if (b === 'insights') add('Press insights', '/press/insights');
    else if (b === 'charter') add('Charter, Safety & Governance', '/press/charter');
    else if (b === 'models') add('Ned Kelly', '/press/models');
    else if (b === 'factory') add('The Factory', '/press/factory');
    else if (b === 'media') add('Media Kit, Quotes & FAQ', '/press/media');
    else if (b === 'verify') add('Open Calculator & Sources', '/press/verify');
    else if (b === 'risk-australia') add('Sovereign Australia', '/press/risk-australia');
    return out;
  }

  return [];
}

/** Derive a concise, readable page `<title>` from any route's breadcrumb trail. */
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
  if (SECTION_WORDS.has(label.toLowerCase())) {
    const place = [...trail.slice(0, -1)].reverse().find((c) => c.href !== '/' && !SECTION_WORDS.has(c.label.toLowerCase()) && !TOP_CRUMBS.has(c.label.toLowerCase()));
    if (place) return `${titleCase(place.label)} · ${label} — Nothing Up`;
  }
  return `${label} — Nothing Up`;
}

const titleCase = (s: string): string =>
  s === s.toLowerCase() ? s.replace(/(^|\s)([a-z])/g, (_m, sp: string, ch: string) => `${sp}${ch.toUpperCase()}`) : s;

const SECTION_WORDS = new Set([
  'labs', 'models', 'commercials', 'research', 'cultural icons', 'the layer above', 'legal', 'overview', 'sources',
  'images', 'held out', 'books', 'wings', 'building', 'learning', 'reading', 'questions', 'project', 'heads',
  'the nature', 'chat', 'calendar', 'countries', 'blocs', 'members', 'meetings', 'agreements', 'tests', 'chaining',
  'vendors', 'education', 'press', 'writings', 'desk', 'discoveries', 'market', 'regulated', 'startups', 'icons',
  'tiny', 'small', 'medium', 'large', 'huge',
]);
const TOP_CRUMBS = new Set(['home', 'culture']);
