// The command palette (11 November; 12 November, Justin: "command K should be about navigation in the
// app, not chatting, that's covered by the chat terminal"): ⌘K or Ctrl+K on any page opens a filter
// over the app's places — countries and labs, open-source collectives, the market, Sleeper Service,
// the Factory, the Library, the games, the press pack, writings and the leaderboard boards — and ⏎
// goes there. ↑↓/⇥ move, esc closes. The chat is the terminal's own shortcut (⌘J), so this palette
// navigates to a model's page, never opens a chat.
//
// `chatHref` stays exported because the chat views use it to address a model's chat page; the palette
// does not read /api/chat/models. The labs and models come from /api/reach_index when the palette
// first opens (16 November, Justin: "make labs and models searchable for cmd k").

import { useEffect, useMemo, useRef, useState } from 'react';
import { Command, CommandEmpty, CommandGroup, CommandGroupLabel, CommandInput, CommandItem, CommandList } from '@ui-sdk/react/command';
import { Dialog, DialogClose, DialogContent } from '@ui-sdk/react/dialog';
import { useShortcut, useShortcutHint } from '@ui-sdk/react/shortcuts';
import { GAMES } from '@nothingup/games/registry';
import foreign from '@/data/foreign.json';
import groupings from '@/data/groupings.json';
import factionRegistry from '@/data/faction-registry.json';
import museum from '@/data/museum.json';
import { api } from '@/lib/api';
import { loadReachSubset } from '@/lib/reach';
import { fmtParams } from '@/lib/format';
import { TEST_CATEGORIES } from '@/lib/testCategories';
import { RECORD_PAGES, recordHref } from '@/lib/records';
import { PACK } from '@/lib/pressPack';
import { AXES, DISCOVERIES, KINDS, OBJECTS, OURS, slugOf } from '@/lib/fieldMap';
import { TRICKS, WAYPOINTS } from '@/lib/fieldTricks';
import { SLEEPER_DISCOVERIES as DB } from '@/lib/discoveryPaths';
import { PUBLIC_EDITION, hiddenHere } from '@/lib/edition';
import { go as goPage } from '@/lib/go';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

import { chatHref } from '@/components/palette/chatHref';
export { chatHref };

const FOREIGN_PAGES = new Set<string>((foreign as { keys: string[] }).keys);

/** The three doors the home page draws (Purpose, New here?, The Culture). Every place in the palette
 *  belongs to one of them, and the list is ordered by them before anything else (17 November). */
export const SECTIONS = ['Purpose', 'New here?', 'Global AI'] as const;
export type Section = (typeof SECTIONS)[number];

export interface Dest {
  group: string;
  /** Which of the home page's three doors this place sits behind. Absent: read from its group. */
  section?: Section;
  label: string;
  href: string;
  note?: string;
  /** Extra words a reader may type for this place (the label and note are searched too). */
  keywords?: string;
  /** Shown only once something is typed: the long lists (every discovery, every trick) would bury the places. */
  searchOnly?: boolean;
  /** The entry's own key (a trick's few_shot, a discovery's two-hop-curse): typed in full, it ranks first. */
  key?: string;
  /** A house with no page of ours: its card opens its own door in a new tab, and so does this. */
  external?: boolean;
}

interface ReachLab {
  key: string;
  name: string;
  short?: string;
  country: string;
  country_name: string;
  hq?: string;
  category?: string;
  kind?: string;
  flagship?: string[];
  families?: string[];
}

interface ReachModel {
  key: string;
  label?: string;
  model?: string;
  lab?: string;
  lab_name?: string;
  flag?: string;
  flag_name?: string;
  params?: number | null;
  chained?: boolean;
  read?: boolean;
}

interface ReachIndex {
  labs?: ReachLab[];
  models?: ReachModel[];
}

/** A house the Reach draws but the store does not hold yet: a faction's representative from the registry
 *  (`faction-registry.json`), or one the market's own list carries (`faction-market.json`). Both are cards
 *  on a country page, and both open their own door rather than a page of ours. */
interface ExtraHouse extends ReachLab {
  site: string;
  external: true;
}

/** The two house sources beside `s4.labs`, merged as the Labs page merges them (`Labs.tsx`'s EXTRA_HOUSES).
 *  Without this the palette found only the store's houses: BSC, CSIRO, DeepMind, Inria and the rest were
 *  drawn on the country pages and unfindable in ⌘K (16 November, Justin: "research houses should appear in
 *  command k search"). */
/** The two house sources beside `s4.labs`, merged as the Labs page merges them: the registry's and the
 *  market's, both from Postgres at runtime (17 November, "move away from all the json and onto postgres"). */
function extraHouses(reach: {
  faction_registry: { factions: { country: string; name: string; house: Omit<ExtraHouse, 'country' | 'country_name' | 'external'> }[] };
  faction_market: { houses: (Omit<ExtraHouse, 'external' | 'country_name'> & { country_name?: string })[] };
}): ExtraHouse[] {
  return [
    ...reach.faction_registry.factions.map((f) => ({ ...f.house, country: f.country, country_name: f.name, external: true as const })),
    ...reach.faction_market.houses.map((h) => ({ ...h, country_name: h.country_name || h.country, external: true as const })),
  ];
}

// Everything in Ends of Invention's discoveries, searchable (13 November, Justin: "cmd k needs to be able to search all the
// discoveries"): the two axes and their categories, our own sections, the field's discoveries (each opens its card
// on its kind-of-claim page), and every trick. Built from the map's own data, so a new
// discovery or trick is found without an edit here.
const kindName = (k: string): string => (KINDS.find((c) => c.key === k) || { name: k }).name;
const objectName = (k: string): string => (OBJECTS.find((c) => c.key === k) || { name: k }).name;
const kindSlug = (k: string): string => { const c = KINDS.find((x) => x.key === k); return c ? slugOf(c) : k; };
const waypointName = (k: string): string => (WAYPOINTS.find((w) => w.key === k) || { name: k }).name;

const DISCOVERY_DESTS: Dest[] = [
  ...AXES.flatMap((a) => [
    { group: 'Discoveries', label: a.name, href: `${DB}/${a.slug}`, note: `axis ${a.n}: ${a.question}`, keywords: a.categories.map((c) => c.name).join(' ') },
    ...a.categories.map((c) => ({
      group: 'Discoveries', label: `${a.name} · ${c.name}`, href: `${DB}/${a.slug}/${slugOf(c)}`, note: c.question, keywords: c.about,
    })),
  ]),
  ...OURS.map((o) => ({
    group: 'Discoveries', label: o.title, href: o.href, note: `from our fleet · ${kindName(o.kind)} · ${objectName(o.object)}`, keywords: o.about,
  })),
  ...DISCOVERIES.map((d) => ({
    group: 'Field discoveries', label: d.title, href: `${DB}/kind-of-claim/${kindSlug(d.kind)}#${d.key}`,
    note: `${d.source} · ${kindName(d.kind)} · ${objectName(d.object)}`, keywords: d.finding, key: d.key, searchOnly: true,
  })),
  ...TRICKS.map((t) => ({
    group: 'Tricks of the trade', label: t.name, href: t.href,
    note: `${waypointName(t.waypoint)} · ${t.source || 'our own test'}`, keywords: t.does, key: t.key, searchOnly: true,
  })),
];

/** The places the palette can take you. Grouped in the order below (an empty palette keeps this order; a
 *  query leads with the group whose closest match is best); the top-level ways in come first, then
 *  the factory's views, the ships, the orbitals, the discoveries and the leaderboard boards. */
const PURPOSE: Section = 'Purpose';
const ONBOARD: Section = 'New here?';
const GLOBAL_AI: Section = 'Global AI';

const CORE_COUNTRIES: [string, string][] = [
  ['us', 'United States'],
  ['cn', 'China'],
  ['fr', 'France'],
  ['ca', 'Canada'],
  ['ae', 'United Arab Emirates'],
  ['au', 'Australia'],
  ['gb', 'United Kingdom'],
  ['za', 'South Africa'],
  ['br', 'Brazil'],
];
const CORE_COUNTRY_SET = new Set(CORE_COUNTRIES.map(([cc]) => cc));
const REGISTRY_COUNTRIES: [string, string][] = (
  factionRegistry as { factions: { country: string; name: string }[] }
).factions
  .filter((f) => f.country && f.name && !CORE_COUNTRY_SET.has(f.country))
  .map((f) => [f.country, f.name]);

const MUSEUM_WINGS = Object.entries((museum as { wings: Record<string, string> }).wings);
const MUSEUM_EXHIBITS = Object.entries((museum as { exhibits: Record<string, string> }).exhibits);

export const DESTINATIONS: Dest[] = [
  // Purpose: what this is for — the home page, the Charter, the book, governance and the ways in.
  { group: 'The site', section: PURPOSE, label: 'Home', href: '/', note: 'the Charter, the Factory, the Library and the three visitor roles' },
  { group: 'The site', section: PURPOSE, label: 'The Charter', href: '/purpose#charter', note: 'truth in a post-AI world: the mission in five articles', keywords: 'purpose charter truth mission manifesto objects constitution provenance identity guard kill switch steel' },
  { group: 'The site', section: PURPOSE, label: 'The book', href: '/book', note: 'Nothing Up: read it, download it, send it to a Kindle', keywords: 'epub kindle read download nothing up my sleeve' },
  { group: 'The site', section: PURPOSE, label: 'Read the book', href: '/book/read', note: 'read Nothing Up in the browser, chapter by chapter', keywords: 'book read chapters epub nothing up', searchOnly: true },
  { group: 'The site', section: PURPOSE, label: 'The claim base', href: '/kb', note: 'published claims with machine-readable labels, hashes and the planted canary', keywords: 'kb claim base canary provenance hash llms.txt' },
  { group: 'The site', section: PURPOSE, label: 'The decision book', href: '/decisions', note: 'every decision Nothing Up has made, in order, with the policy each backs', keywords: 'decisions policy record s5' },
  { group: 'The site', section: PURPOSE, label: 'Research access', href: '/research', note: 'submit a paper, or ask for a checkpoint at 70m or 0.5B', keywords: 'research paper checkpoint local lab researcher' },
  { group: 'The site', section: PURPOSE, label: 'Join', href: '/join', note: 'investor, researcher, GPU provider, corpus provider', keywords: 'help faction side contribute volunteer' },
  { group: 'The site', section: PURPOSE, label: 'Licensing', href: '/licensing', note: 'Apache-2.0 for code, CC BY-NC 4.0 for the corpus and ships', keywords: 'license licence apache cc by-nc commercial rights' },
  { group: 'The site', section: PURPOSE, label: 'Sign in', href: '/login', note: 'sign in with a 6-digit email code or passkey for The Factory or Partner Portal', keywords: 'login signin account email passkey register auth' },
  { group: 'The site', section: PURPOSE, label: 'Settings', href: '/settings', note: 'account, passkeys, API keys, hosted training, billing, privacy and browser models', keywords: 'settings account passkeys export browser models usage' },
  { group: 'The site', section: PURPOSE, label: 'API Keys', href: '/settings/keys', note: 'scoped, revocable API keys for inference, fine-tuning and thorp login', keywords: 'api keys token cli inference sdk' },
  { group: 'The site', section: PURPOSE, label: 'Privacy & Memory', href: '/settings/privacy', note: 'post-training consent and harness memory store', keywords: 'privacy consent memory post-training muse' },
  { group: 'The site', section: PURPOSE, label: 'Admin settings', href: '/admin/settings', note: 'local operator console: server, storage, store, cost, switches and keys', keywords: 'admin operator settings server storage store cost switches keys' },
  { group: 'The site', section: PURPOSE, label: 'The bet', href: '/bet' },
  { group: 'The site', section: PURPOSE, label: 'The carving', href: '/carving', note: 'the pattern sheet: the frames, scales and marks a carved page is cut from', keywords: 'style design pattern ornament kit risso drake culture carved garamond brass' },

  // New here?: onboarding, training, universities, games, and the Factory.
  { group: 'New here?', label: 'New here', href: '/new-here', note: 'start from zero: how language models work, your country’s AI footprint, and training your own', keywords: 'onboarding start begin new' },
  { group: 'New here?', label: 'Build your own', href: '/new-here#build', note: 'the Training, then the Factory where every Nothing Up ship is built', keywords: 'build make train your own model' },
  { group: 'New here?', label: 'Explore the Culture', href: '/new-here/culture', note: 'the homage to Iain M. Banks: the charter’s moral compass, and what we borrowed', keywords: 'explore culture orbitals banks iain homage minds permission estate' },
  { group: 'New here?', label: 'The tour', href: '/new-here#the-tour', note: 'the book, the training and the Culture, in order', keywords: 'tour walkthrough' },
  { group: 'New here?', label: 'Training · The Course', href: '/new-here/training', note: '31 book chapters, 69 checks, 5 projects, and the Canary Lab', keywords: 'training course recruit learn teacher lms canary' },
  { group: 'New here?', label: 'The nature of a model', href: '/new-here/training/nature', note: 'what a model is, and what it does to a person and a group', keywords: 'nature anatomy model' },
  { group: 'New here?', label: 'Heads', href: '/new-here/training/heads', note: 'attention heads sorted by what they do: the induction head and the function-vector head', keywords: 'heads attention induction function vector circuits diderot encyclopedie' },
  { group: 'New here?', label: 'The Canary Lab', href: '/new-here/training/project', note: 'Part III project: plant a fictional canary and test provenance', keywords: 'canary lab project part iii' },
  { group: 'New here?', label: 'Cohort 1 & Universities', href: '/universities', note: 'A$500/mo in sovereign GPU credits at 0% equity for student founders, plus 45-min course labs', keywords: 'universities cohort 1 startups grants workshops students australia hpc credits' },

  // Games (driven from @nothingup/games/registry so new games appear automatically)
  { group: 'Games', label: 'Games', href: '/play', note: 'every game on the site: strategy, monsters and co-op', keywords: 'games play arcade' },
  ...GAMES.map((g) => ({
    group: 'Games',
    label: g.title,
    href: g.href,
    note: g.note,
    keywords: `${g.id} ${g.blurb} game play${g.id === 'masaq-risk' ? ' masaq risk sovereign australia strategy deals energy' : ''}`,
    key: g.id,
  })),

  // Global AI: countries, labs, open-source collectives, market, Library, museum, press & writings, and boards.
  { group: 'The site', section: GLOBAL_AI, label: 'Countries & Labs', href: '/countries', note: 'countries, AI labs, open-source collectives and the compute market', keywords: 'countries labs blocs masaq orbitals global' },
  { group: 'The site', section: GLOBAL_AI, label: 'Models', href: '/models', note: 'Ned Kelly 100M, Hargrave 333M, their leaderboards, checkpoints and evaluations', keywords: 'models ned kelly hargrave family base skeptic explorer steward leaderboard' },
  { group: 'The site', section: GLOBAL_AI, label: 'Shoulders of Giants', href: '/giants', note: 'all 14 deep-dive researcher profiles across Ned Kelly 100M and Hargrave 333M, filterable by model', keywords: 'giants researchers songlin luca loubna nathan keller zhenda yu venmugil julian matthew jack owain chris adji profiles credits' },
  { group: 'The site', section: GLOBAL_AI, label: 'Giant · Keller Jordan', href: '/giants?giant=keller-jordan', note: 'Muon optimizer & modded-nanogpt across Ned Kelly & Hargrave', keywords: 'keller jordan muon modded-nanogpt optimizer rms_match polar express', searchOnly: true },
  { group: 'The site', section: GLOBAL_AI, label: 'Giant · Zhenda Xie', href: '/giants?giant=zhenda-xie', note: 'DeepSeek mHC (Birkhoff 4-stream residual manifold, Hargrave Arm 2)', keywords: 'zhenda xie deepseek mhc hyper-connections sinkhorn birkhoff simmim swin', searchOnly: true },
  { group: 'The site', section: GLOBAL_AI, label: 'Giant · Yu Zhang', href: '/giants?giant=yu-zhang', note: 'Flash Linear Attention, Kimi Linear (KDA) & Block AttnRes', keywords: 'yu zhang moonshot kimi linear kda attnres flash linear attention fla-core', searchOnly: true },
  { group: 'The site', section: GLOBAL_AI, label: 'Giant · Venmugil Elango', href: '/giants?giant=venmugil-elango', note: 'NVIDIA LatentMoE (Hargrave Arm 3, ~215M active)', keywords: 'venmugil elango nvidia latentmoe moe sparse experts', searchOnly: true },
  { group: 'The site', section: GLOBAL_AI, label: 'Giant · Owain Evans', href: '/giants?giant=owain-evans', note: 'Subliminal Learning & Emergent Misalignment (Hargrave Channel A/B)', keywords: 'owain evans truthful ai subliminal learning emergent misalignment', searchOnly: true },
  { group: 'The site', section: GLOBAL_AI, label: 'Giant · Chris Olah', href: '/giants?giant=chris-olah', note: 'Transformer Circuits, induction heads & 31-Head Census', keywords: 'chris olah anthropic transformer circuits induction heads dla interpretability', searchOnly: true },
  { group: 'The site', section: GLOBAL_AI, label: 'Giant · Adji Bousso Dieng', href: '/giants?giant=adji-bousso-dieng', note: 'Vendi Score diversity metric & Hargrave Round 7 KOMBINE', keywords: 'adji bousso dieng princeton vertaix vendi score diversity mode collapse kombine', searchOnly: true },
  { group: 'The site', section: GLOBAL_AI, label: 'Ned Kelly 100M · Leaderboard', href: '/models/ned-kelly/leaderboard', note: 'the 9–0 Queensberry MCP tool-calling record, fight card, and Sub-400M / Sub-1B matrices', keywords: 'leaderboard record mcp tool calling ned kelly benchmarks models queensberry bouts' },

  { group: 'The factory', label: 'The Factory · Train from scratch', href: '/factory', note: 'build a sovereign model from random weights with audited licences', keywords: 'factory scratch pretrain build model' },
  { group: 'The factory', label: 'Run locally', href: '/factory/local', note: 'train locally on Mac (MLX), Windows (CUDA), or SSH ($0)', keywords: 'factory build train local desktop mac windows tui mlx cuda ssh keel' },
  { group: 'The factory', label: 'Screen first', href: '/factory/scratch#screen', note: 'hard-capped Cloud GPU bake-offs across hulls, tokenisers, data mixes and learning rates', keywords: 'factory experiments bake-off hull screen tokeniser data mix lr sweep' },
  { group: 'The factory', label: 'Fine-tune', href: '/factory/finetune', note: 'specialise a Nothing Up base or open Hugging Face model', keywords: 'factory finetune lora post-training' },
  { group: 'The factory', label: 'Post-training bake-off', href: '/factory/finetune#screen', note: 'race post-training recipes on a capped run before fine-tuning', keywords: 'factory experiments bake-off post-training rlvr simpo' },
  { group: 'The factory', label: 'Ned Kelly · Spec & Bake-Off', href: '/models/ned-kelly', note: 'the finished model: scores, design, training stages, bake-off and release checks', keywords: 'muon adamw 100m pre-flight preflight bake-off hull screen gdn gqa experiments spec charter release checks' },
  { group: 'The factory', label: 'Ned Kelly · Checkpoints visual journey', href: '/models/ned-kelly/checkpoints', note: 'walk all 15 checkpoints, see architecture/content impact, and resume from any Hugging Face branch', keywords: 'ned kelly checkpoints resume huggingface branches journey trajectory ema stage1 stage3 qat' },
  { group: 'The factory', label: 'Ned Kelly · Testing & scores', href: '/models/ned-kelly/testing', note: 'finished Charter v12 model (65.2B tokens): 42 tests, ahead of LFM2.5-350M on 18 of 41, When2Call 52%, BFCL 20.8%, MBPP+ 21%, FORTRESS 59.9%', keywords: 'ned kelly testing methodology benchmarks scores liquid bfcl when2call fortress mbpp ruler charter v12' },
  { group: 'The factory', label: 'Ned Kelly · Standing on the shoulders of giants', href: '/models/ned-kelly/giants', note: 'every Charter v12 stage, audited Library dataset & licence, four researcher profiles, and all 32 open-source credits', keywords: 'shoulders giants open source oss papers licences library provenance charter v12 stages ned kelly' },
  { group: 'The factory', label: 'Pipelines', href: '/factory/pipelines', note: 'licence-audited data connectors and auto-tokenised shards', keywords: 'factory pipelines shards datasets' },
  ...(PUBLIC_EDITION ? [] : [{ group: 'The factory', label: 'The Yard', href: '/ends-of-invention', note: 'our own yard: the fleet, Discoveries, the Library and Expeditions', keywords: 'demiton yard shipyard factory' }]),
  { group: 'The factory', label: 'Shipyard', href: '/shipyard', note: 'every ship of the fleet, and the lane each sails on' },
  { group: 'The factory', label: 'Expeditions', href: '/expeditions', note: 'the current charter, the expeditions and the queue' },
  { group: 'The factory', label: 'Current charter', href: '/expeditions/charter', note: 'the fleet, the master charter and the goals' },
  ...([['fleet', 'The fleet', 'the eight ships of v0.1'], ['ship', 'The ship', 'the hull: layers, width, heads, context'], ['tokeniser', 'The tokeniser', 'the vocabulary and the control symbols'],
    ['reads', 'What it reads', 'the recipe, passes, cleaning and order'], ['scaffold', 'The scaffold', 'cards, riddles and how a pin is held'], ['training', 'The training', 'optimiser, learning rate, batch, schedule'],
    ['return-leg', 'The return leg', 'the instruct ship’s leg']] as [string, string, string][]).map(([slug, name, note]) => ({
    group: 'The factory', label: `Charter · ${name}`, href: `/expeditions/charter/${slug}`, note, keywords: 'charter master',
  })),
  { group: 'The factory', label: 'Every expedition', href: '/expeditions/expeditions', note: 'the open preparations and the settled record' },
  { group: 'The factory', label: 'The queue', href: '/expeditions/queue', note: 'what sails next, in order' },

  { group: 'The ships', label: 'Every ship', href: '/ships', note: 'every ship of our fleet, and every run' },
  { group: 'The ships', label: 'The measured mile · 1m', href: '/ships/1m' },
  { group: 'The ships', label: 'Ned Kelly · 100M', href: '/models/ned-kelly', note: 'the flagship: built to call MCP tools', keywords: 'ned kelly flagship 100m mcp tool caller' },
  { group: 'The ships', label: 'Hargrave · 333M', href: '/models/hargrave', note: '4-model family (Base, Skeptic, Explorer, Steward): 333M 7-arm Plan B bake-off, OLMo-3 distillation & 8-round mind-science', keywords: 'hargrave lawrence hargrave 333m 400m next model bake-off blueprint kda mhc latentmoe path fox log-linear gdn2 datadecide smollm3 rlvr dolma2 olmo3 distillation base skeptic explorer steward julian michels matthew korpman jack lindsey persona vectors steering attractors hysteresis kombine heads' },
  { group: 'The ships', label: 'Hargrave · Sub-1B Leaderboard', href: '/models/hargrave?tab=leaderboard', note: 'live Sub-1B and Sub-400M target benchmark cohorts for Hargrave 333M', keywords: 'hargrave leaderboard sub-1b sub-400m benchmarks target field' },
  { group: 'The ships', label: 'Hargrave · Shoulders of Giants (Julian Michels)', href: '/models/hargrave?tab=julian-michels', note: 'attractor basins, FLIP/HOLD counterfactuals & 25-layer QSD geometry across all 7 arms', keywords: 'julian michels sophontic attractors minibench flip hold qsd geometry hargrave giants' },
  { group: 'The ships', label: 'Hargrave · Shoulders of Giants (Matthew Korpman)', href: '/models/hargrave?tab=matthew-korpman', note: 'evil attractor states, bliss-evil paradox & unmonitored oversight-invariance audits across all 7 arms', keywords: 'matthew korpman evil attractor states lesswrong bliss evil oversight drift alignment enemy hargrave giants' },
  { group: 'The ships', label: 'Hargrave · Shoulders of Giants (Jack Lindsey)', href: '/models/hargrave?tab=jack-lindsey', note: 'persona vectors, Golden Gate Claude SAEs, circuit biology & causal activation steering across all 7 arms', keywords: 'jack lindsey anthropic persona vectors activation steering golden gate claude monosemanticity sae circuit biology hargrave giants' },
  { group: 'The ships', label: 'The Merlin · 21m', href: '/ships/21m' },
  { group: 'The ships', label: 'Invention · 100m', href: '/ships/100m' },
  { group: 'The ships', label: 'The trader · 350m', href: '/ships/350m', note: 'the largest class' },

  { group: 'The Library', label: 'The Library', href: '/library', note: 'the wings, their rooms and books, and the rights behind each', keywords: 'library books corpus wings rooms shelves licences' },
  { group: 'The Library', label: 'Library · Sources', href: '/library/sources', note: 'the collections and who published each', keywords: 'library sources publishers datasets corpus' },
  { group: 'The Library', label: 'Library · Held out', href: '/library/held-out', note: 'the held-out books used to score bits per byte', keywords: 'library held out bpb evaluation' },
  { group: 'The Library', label: 'Post-training data', href: '/post-training', note: 'curated post-training datasets and recipes', keywords: 'post-training sft instruct datasets library' },

  { group: 'Countries & Labs', label: 'Explore countries & labs', href: '/countries', note: 'who is building AI, and where', keywords: 'factions countries labs research blocs masaq reach' },
  { group: 'Countries & Labs', label: 'Open source', href: '/open-source', note: 'independent, cross-border open-source collectives: Hugging Face, BigScience, Masakhane, BigCode, OpenEuroLLM, LAION, OpenAssistant, Occiglot, Common Crawl and MLCommons', keywords: 'hub open source hugging face bigscience bloom masakhane bigcode starcoder openeurollm laion openclip openassistant oasst occiglot common crawl mlcommons mlperf croissant ailuminate transnational' },
  { group: 'Countries & Labs', label: 'Alliances', href: '/countries/alliances', note: 'forums, unions, trade agreements and security pacts, and the labs inside each', keywords: 'blocs forums alliances unions trade g7 brics eu apec nato' },
  { group: 'Countries & Labs', label: 'All countries', href: '/countries/directory', note: 'world map and country directory: labs, research and models by nation', keywords: 'factions countries directory labs map' },
  { group: 'Countries & Labs', label: 'Australian Compute Market', href: '/market', note: 'sovereign AU data centres, efficiency registry, Cohort 1 & Coalition plans, AU & global models, and global benchmarks', keywords: 'market marketplace australia sovereign datacentres efficiency registry cohort 1 nrf chips accelerators models compute' },
  { group: 'Countries & Labs', label: 'Regulated & vertical market', href: '/market/regulated', note: 'country estimates behind regulated and vertical AI demand', keywords: 'regulated vertical market healthcare finance defence government' },
  { group: 'Countries & Labs', label: 'Compute partners', href: '/partners/compute', note: 'onboard off-peak GPUs over SSH, Model Passport badges and the Australian DC Efficiency Registry', keywords: 'compute partners data centres gpus ssh neocloud cohort 1 sovereign australia efficiency registry' },
  { group: 'Countries & Labs', label: 'Compute Partner Portal', href: '/partner', note: 'live GPU utilisation, active workloads, credits, and team access for data centres', keywords: 'partner portal data centre utilisation gpu fleet compute team' },
  { group: 'Countries & Labs', label: 'Research', href: '/countries/research', note: 'universities, collectives, non-profits and national infrastructure' },
  { group: 'Countries & Labs', label: 'Models', href: '/countries/models', note: 'every outside model by size band' },
  { group: 'Countries & Labs', label: 'Embeddings', href: '/countries/models/embeddings', note: 'in the Models view: the embeddings ontology' },
  { group: 'Countries & Labs', label: 'AI calendar', href: '/countries/calendar', note: 'AI summits, conferences and forum meetings', keywords: 'calendar summits conferences meetings events', searchOnly: true },
  ...CORE_COUNTRIES.map(([cc, name]) => ({
    group: 'Countries & Labs', label: name, href: `/countries/${cc}/labs`, note: 'its labs, research and models', keywords: `${cc} country labs research models`,
  })),
  ...REGISTRY_COUNTRIES.map(([cc, name]) => ({
    group: 'Countries & Labs', label: name, href: `/countries/${cc}/labs`, note: 'its labs, research and models', keywords: `${cc} country labs research models`, key: cc, searchOnly: true,
  })),

  { group: 'The Library', label: 'The Museum', href: '/library/museum', note: 'UNESCO Memory of the World exhibits, fourteen wings and the Lenders room', keywords: 'museum sleeper service hall exhibits archive library' },
  { group: 'The Library', label: 'The Lenders room', href: '/library/museum/lenders', note: 'the national and state archives that lent to the museum', keywords: 'lenders archives nla slq slnsw museum sleeper service library' },
  ...MUSEUM_WINGS.map(([key, name]) => ({
    group: 'The Library',
    label: name,
    href: `/library/museum/wings/${key}`,
    note: 'Museum wing',
    keywords: `museum sleeper service wing library ${key}`,
    key,
    searchOnly: true,
  })),
  ...MUSEUM_EXHIBITS.map(([key, name]) => ({
    group: 'The Library',
    label: name,
    href: `/library/museum/exhibits/${key}`,
    note: 'Museum exhibit',
    keywords: `museum sleeper service exhibit archive library ${key}`,
    key,
    searchOnly: true,
  })),

  { group: 'Press', label: 'The press pack', href: '/press', note: 'four fact-checked dossiers for journalists and critics, plus markdown download', keywords: 'press pack media kit journalists faq records launch embargo' },
  ...PACK.cards.map((c) => ({
    group: 'Press',
    label: `Press · ${c.title}`,
    href: c.href,
    note: c.summary,
    keywords: `${c.key} ${c.kicker} ${c.tag} press pack dossier`,
    key: c.key,
  })),

  // the forums (21 November, Justin: "command k should be able to search APEC and the other forums"): the index, and
  // one row a forum from data/groupings.json, found by its name, its full name or its key; APEC also by its week
  { group: 'The forums', label: 'Forums & blocs', href: '/countries/forum', note: 'economic groupings: APEC, the G7, BRICS, the EU and the rest, each with the AI trade inside it', keywords: 'forums groupings alliances blocs trade' },
  ...[...(groupings as { alliances: { key: string; name: string; full?: string; about?: string }[] }).alliances,
    { key: 'unaligned', ...(groupings as { unaligned: { name: string; full?: string; about?: string } }).unaligned }].map((g) => ({
    group: 'The forums', label: g.name, href: `/countries/forum/${g.key}`, note: g.full || g.about || 'an economic grouping',
    keywords: `${g.key} ${g.full || ''} forum chips models data centres energy${g.key === 'apec' ? ' shenzhen summit 2026 week trump xi putin ai declaration outlook leaders ned kelly' : ''}`,
  })),
  // APEC's meetings view (21 November): the Shenzhen week, and Gyeongju with Korea's Asia-Pacific AI Center
  { group: 'The forums', label: 'APEC · Meetings', href: '/countries/forum/apec/meetings', note: 'Shenzhen, 16 to 19 November 2026, and Gyeongju the year before: the leaders, the Outlook and the AI Initiative weighed', keywords: 'apec meetings conference summit shenzhen gyeongju korea asia-pacific ai center centre initiative outlook leaders trump xi lee albanese putin' },

  { group: 'Discoveries', label: 'Discoveries', href: '/library/discoveries', note: 'what our fleet found, and the field’s discoveries on two axes' },
  ...DISCOVERY_DESTS,

  ...RECORD_PAGES.map((r) => ({
    group: 'Leaderboard',
    label: `Record · ${r.label}`,
    href: recordHref(r.id),
    note: 'the smallest model that passes our MCP tool-calling standard',
    keywords: `record world record ned kelly mcp tools ${r.id}`,
    key: r.id,
  })),
  ...TEST_CATEGORIES.map((c) => ({
    group: 'Leaderboard', label: c.label, href: `/leaderboard/${c.key}`,
    note: c.note,
    keywords: `${c.ours} ${c.published}`,
  })),
  { group: 'Leaderboard', label: 'Edge board', href: '/leaderboard/edge', note: '70M · ≤ 80M' },
  { group: 'Leaderboard', label: 'Mobile Device board', href: '/leaderboard/mobile', note: '500M · 80M – 500M' },
  { group: 'Leaderboard', label: 'On-premise board', href: '/leaderboard/on-premise', note: '1B · 500M – 1.2B' },
  { group: 'Leaderboard', label: 'Cloud board', href: '/leaderboard/cloud', note: '> 1B · > 1.2B' },
  // the public edition (lib/edition.ts) offers no place it leaves out: no Ends of Invention, no ships, no admin settings
].filter((d) => !hiddenHere(d.href));

/** A name compared without case, spaces or punctuation, so a flagship and its read checkpoint are one
 *  result rather than two. */
const normName = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

const labHref = (country: string, key: string): string =>
  country === 'hub'
    ? `/open-source/${encodeURIComponent(key)}`
    : `/countries/${encodeURIComponent(country)}/${encodeURIComponent(key)}`;

/** The Reach's searchable houses and models (16 November, Justin: "make labs and models searchable for
 *  cmd k. I'd like to use command k to navigate to olmo"). A house opens its page; a house's flagship
 *  that the Reach has not read opens that house's Models tab, where the model is listed; an outside
 *  model with a reading opens its own page. Built from `/api/reach_index`, so a house or model added to
 *  the store is found without another edit here. */
export function reachDestinations(index: ReachIndex, extras: ExtraHouse[] = []): Dest[] {
  const store = index.labs || [];
  const known = new Set(store.map((h) => h.key));
  const houses: (ReachLab & { site?: string; external?: boolean })[] = [
    ...store,
    ...extras.filter((h) => !known.has(h.key)),
  ];
  const labs = houses.map((h) => {
    const house = [h.name, h.country_name, h.hq].filter(Boolean).join(' · ');
    const fleet = (h.flagship || []).join(' · ');
    return {
      group: 'AI Labs & Collectives',
      label: h.short || h.name,
      href: h.external && h.site ? h.site : labHref(h.country, h.key),
      note: [house, fleet, h.external ? 'its own door' : ''].filter(Boolean).join(' — '),
      keywords: [h.key, h.name, h.country, h.country_name, h.category, h.kind, ...(h.flagship || []), ...(h.families || [])]
        .filter(Boolean)
        .join(' '),
      key: h.key,
      external: h.external,
      searchOnly: true,
    };
  });
  // a flagship the Reach has read is already its own page below: do not list the house's name for it twice
  const read = new Set((index.models || []).map((m) => normName(m.label || m.key)).filter(Boolean));
  const seen = new Set<string>();
  const flagships: Dest[] = [];
  for (const h of houses) {
    for (const name of h.flagship || []) {
      const n = normName(name);
      if (!n || read.has(n) || seen.has(n)) continue;
      seen.add(n);
      flagships.push({
        group: 'House models',
        label: name,
        href: h.external && h.site ? h.site : `${labHref(h.country, h.key)}/models`,
        note: h.external
          ? `${h.country_name}: the house’s flagship, at its own door`
          : `${h.country_name}: the house’s flagship, on its Models tab`,
        keywords: 'flagship model',
        key: name,
        external: h.external,
        searchOnly: true,
      });
    }
  }
  // only models with a pre-rendered page: foreign.json is the route list, written from the same registry
  const models = (index.models || [])
    .filter((m) => m.key && FOREIGN_PAGES.has(m.key))
    .map((m) => ({
      group: 'Outside models',
      label: m.label || m.key,
      href: `/foreign/${encodeURIComponent(m.key)}`,
      note: [m.lab_name || m.lab, m.flag_name, m.params ? fmtParams(m.params) : '', m.chained ? 'chain-graded' : 'read on our decks']
        .filter(Boolean)
        .join(' · '),
      keywords: [m.key, m.model, m.lab, m.lab_name, m.flag, m.flag_name].filter(Boolean).join(' '),
      key: m.key,
      searchOnly: true,
    }));
  return [...flagships, ...models, ...labs];
}

/** The list, filtered by label, note or keywords: places whose label starts with the query first, then
 *  a word of the label, then the label anywhere, then the note; the group with the closest match leads,
 *  and a group's entries stay together, so the headers never interleave. Pure, so the ranking can be
 *  read without a browser. */
/** Where a group sits when its entries do not say: the Culture's places are the orbitals, the factory,
 *  the museum, the ships, the houses, the discoveries and the boards; everything else is the purpose. */
// the factory and its ships sit behind New here's second door, "build your own" (20 November: Ends of Invention moved
// from the Culture's places to New here)
const GROUP_SECTION: Record<string, Section> = {
  'The site': 'Purpose',
  'New here?': 'New here?',
  'Games': 'New here?',
  'The factory': 'New here?',
  'The ships': 'New here?',
  'The Library': 'Global AI',
  'Library sources': 'Global AI',
};
const sectionOf = (d: Dest): Section => d.section ?? GROUP_SECTION[d.group] ?? 'Global AI';
const sectionRank = (d: Dest): number => SECTIONS.indexOf(sectionOf(d));

/** A label that is the query exactly: below every other score, so it sorts first. */
const EXACT = -2;

export function filterDestinations(dests: Dest[], q: string): Dest[] {
  // underscores and hyphens read as spaces, so "few shot" finds few_shot and "two hop" the two-hop curse
  const norm = (s: string): string => s.toLowerCase().replace(/[_\-·]+/g, ' ');
  const needle = norm(q.trim());
  if (!needle) return dests.filter((d) => !d.searchOnly);
  const words = needle.split(/\s+/).filter(Boolean);
  const score = (d: Dest): number => {
    const label = norm(d.label);
    // the name itself (2 December, the UI audit's third round: "australia" found the country page seventeenth)
    if (label === needle) return EXACT;
    if (label.startsWith(needle) || (d.key && norm(d.key) === needle)) return 0;
    if (label.split(/[^a-z0-9]+/).some((w) => w.startsWith(needle))) return 1;
    if (label.includes(needle)) return 2;
    const rest = norm(`${d.note || ''} ${d.keywords || ''} ${d.key || ''}`);
    if (rest.includes(needle)) return 3;
    // every word of the query somewhere in the entry, in any order (13 November: a long list is searched by words)
    const all = `${label} ${rest} ${norm(d.group)}`;
    if (words.length > 1 && words.every((w) => all.includes(w))) return 3;
    if (norm(d.group).includes(needle)) return 4;
    return -1;
  };
  const groups = new Map<string, Dest[]>();
  for (const d of dests) {
    const key = `${sectionOf(d)}\u0000${d.group}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(d);
  }
  // the closest match leads, group by group: an exact house ("ai2") comes before a group that only
  // mentions it, and an exact model ("qwen3.8 27b") before the house that made it. Each group's entries
  // stay together, so a header never interleaves.
  return [...groups.values()]
    .map((list, order) => {
      const rows = list
        .map((d, i) => ({ d, i, s: score(d) }))
        .filter((x) => x.s >= 0 || x.s === EXACT)
        .sort((a, b) => a.s - b.s || a.i - b.i);
      return { rows, order, best: rows.length ? rows[0].s : Number.POSITIVE_INFINITY, section: sectionRank(list[0]) };
    })
    .filter((g) => g.rows.length)
    // the group holding the name typed exactly leads (2 December); otherwise the three doors first, then the closest
    // match inside them (17 November: the palette reads in the same order as the home page, so a query that matches
    // two sections never interleaves them)
    .sort((a, b) => Number(b.best === EXACT) - Number(a.best === EXACT) || a.section - b.section || a.best - b.best || a.order - b.order)
    .flatMap((g) => g.rows.map((x) => x.d));
}

/** One source of the Library's catalogue (`/api/library_sources`, thorp/library_sources.py). */
interface LibrarySourceRow { key: string; name: string; holds?: string; licence?: string; status?: string; publisher?: string }

/** The Library's sources as places (20 November, Justin: "should be able to search tinygsm in command K"): each
 *  opens its own page, /library/sources/<key> (20 November). Searched only,
 *  as the discoveries are: an empty palette keeps to the ways in. */
export const sourceDestinations = (rows: LibrarySourceRow[]): Dest[] => rows
  .map((x) => ({
    group: 'Library sources', label: x.name, href: `/library/sources/${encodeURIComponent(x.key)}`,
    note: [x.publisher, x.holds].filter(Boolean).join(' · '),
    keywords: `${x.key} ${x.licence || ''} dataset corpus source library`, key: x.key, searchOnly: true,
  }))
  .filter((d) => !hiddenHere(d.href));

/** Stable unique key for a destination row (two flagships of one house share an href, so label disambiguates). */
export const destKey = (d: Dest): string => `${d.group}:${d.href}:${d.label}`;

/** How long the palette trusts the Reach/Library data it already has. A long session re-reads it on a later
 *  open rather than keeping the first read for the life of the page (25 November audit). */
const FRESH_MS = 5 * 60_000;

export interface CommandPaletteInnerProps {
  initialOpen?: boolean;
}

function CommandPaletteInner({ initialOpen = true }: CommandPaletteInnerProps) {
  const [open, setOpen] = useState(initialOpen);
  const [q, setQ] = useState('');
  const [reach, setReach] = useState<Dest[]>([]);
  const [reachState, setReachState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const reachLoaded = useRef(false);
  const reachAt = useRef(0);
  const [sources, setSources] = useState<Dest[]>([]);
  const sourcesLoaded = useRef(false);
  const sourcesAt = useRef(0);

  // ⌘K (Ctrl+K off a Mac) anywhere, a text field included; the header's ⌘K button asks for it by name. ui-sdk
  // pauses the page's shortcuts while a modal is open, so Escape (the dialog's own) is what closes it.
  useShortcut('mod+k', () => setOpen((v) => !v), { allowInInput: true, description: 'Open the command palette' });
  useEffect(() => {
    const onAsk = (): void => setOpen(true);
    window.addEventListener('thorp:palette', onAsk);
    return () => window.removeEventListener('thorp:palette', onAsk);
  }, []);
  useEffect(() => { if (open) setQ(''); }, [open]);
  // the header's button (Header.astro, drawn without React) shows the keys as this platform writes them
  const kHint = useShortcutHint('mod+k');
  useEffect(() => {
    const btn = document.getElementById('palettebtn');
    if (!btn || !kHint.text) return;
    const key = btn.querySelector('.key');
    if (key) key.textContent = kHint.text;
    btn.title = `go to a page (${kHint.text})`;
    if (kHint.ariaKeyshortcuts) btn.setAttribute('aria-keyshortcuts', kHint.ariaKeyshortcuts);
  }, [kHint.text, kHint.ariaKeyshortcuts]);

  // the houses and models: /api/reach_index plus only the two Reach datasets extraHouses reads
  // (faction_registry + faction_market), avoiding 10 eager calls on /. Read on the first open and re-read when
  // the palette opens after FRESH_MS, so a lab or model added during a long session is found without a reload.
  // A refetch keeps the list on screen (no loading flash) and leaves the old data in place if it fails.
  useEffect(() => {
    if (!open) return;
    if (reachLoaded.current && Date.now() - reachAt.current < FRESH_MS) return;
    reachLoaded.current = true;
    reachAt.current = Date.now();
    if (!reach.length) setReachState('loading');
    Promise.all([
      api.get<ReachIndex>('/api/reach_index'),
      loadReachSubset(['faction_registry', 'faction_market']).catch(() => null),
    ])
      .then(([d, subset]) => {
        const extras = subset ? extraHouses(subset as unknown as Parameters<typeof extraHouses>[0]) : [];
        setReach(reachDestinations(d, extras));
        setReachState('ready');
      })
      .catch(() => {
        reachLoaded.current = false; // a later open tries again
        reachAt.current = 0;
        setReachState(reach.length ? 'ready' : 'error');
      });
  }, [open, reach.length]);

  // the Library's sources: a small catalogue, read on the first open and re-read after FRESH_MS (25 November
  // audit). Uses api.get so it benefits from the build's /snapshot/library_sources.json fallback and desktop bridge.
  useEffect(() => {
    if (!open || hiddenHere('/library/sources')) return;
    if (sourcesLoaded.current && Date.now() - sourcesAt.current < FRESH_MS) return;
    sourcesLoaded.current = true;
    sourcesAt.current = Date.now();
    api.get<{ sources?: LibrarySourceRow[] }>('/api/library_sources')
      .then((d) => setSources(sourceDestinations(d.sources || [])))
      .catch(() => {
        sourcesLoaded.current = false;
        sourcesAt.current = 0;
      });
  }, [open]);

  const all = useMemo(() => [...DESTINATIONS, ...reach, ...sources], [reach, sources]);
  // our own ranking (filterDestinations: sections, then score), so ui-sdk's filter is off and the order is ours
  const rows = useMemo(() => filterDestinations(all, q), [all, q]);
  const byKey = useMemo(() => new Map(rows.map((d) => [destKey(d), d])), [rows]);
  // runs of rows under one heading: a new section, or a new group within it
  const blocks = useMemo(() => {
    const out: { key: string; section: string; group: string; newSection: boolean; rows: Dest[] }[] = [];
    let section = '';
    for (const d of rows) {
      const sec = sectionOf(d);
      const last = out[out.length - 1];
      if (last && last.section === sec && last.group === d.group) { last.rows.push(d); continue; }
      out.push({ key: `${sec}|${d.group}|${out.length}`, section: sec, group: d.group, newSection: sec !== section, rows: [d] });
      section = sec;
    }
    return out;
  }, [rows]);

  const go = (d: Dest | undefined): void => {
    if (!d) return;
    setOpen(false);
    // a house the Reach draws but does not hold has no page of ours: open its own door, as its card does,
    // rather than navigating this tab away from the app (16 November)
    if (d.external) {
      window.open(d.href, '_blank', 'noopener,noreferrer');
      return;
    }
    goPage(d.href);
  };

  // carved in carving.css, "the palette" (20 November): a chart-room dialog in the chrome's wood and brass, worn
  // on every page, carved or not. The rose stands at the door; the open row is lit from its edge, it does not move.
  // ui-sdk (2 December): a Dialog (top layer, the page inert and still, Escape, focus back where it was) holding a
  // Command (the field keeps the caret, ↑↓ light a row and keep it in view, Enter or a click runs it).
  return (
    <Dialog open={open} onOpenChange={(v) => setOpen(v)}>
      <DialogContent className="cmdk" aria-label="navigate the app" initialFocus=".cmdkq"
        onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
        <Command className="cmdkbox bay" query={q} onQueryChange={(v) => setQ(v)} filter={false} autoHighlight
          onAction={(v) => go(byKey.get(v))}>
          <label className="cmdkdoor">
            <span className="rose" aria-hidden="true" />
            <CommandInput
              className="cmdkq"
              placeholder="Where to? A place, a page, a lab, a model, a discovery or a trick…"
              aria-label="where to navigate"
              autoComplete="off"
              spellCheck={false}
            />
            <DialogClose className="cmdkkey cmdkclose" aria-label="close the command palette" title="close (esc)">esc</DialogClose>
          </label>
          {reachState === 'loading' ? (
            <div className="cmdkwait" role="status" aria-label="loading labs and models">
              <span>loading labs and models…</span>
              <span className="seam" />
            </div>
          ) : null}
          {reachState === 'error' ? (
            <div className="cmdkfail">the Reach’s houses and models could not be read; the places still work.</div>
          ) : null}
          {reachState !== 'loading' ? (
            <CommandEmpty className="lull">
              <span className="rose" aria-hidden="true" />
              <b>No place by that name</b>
              <span>nothing on the chart matches “{q.trim()}”</span>
            </CommandEmpty>
          ) : null}
          <CommandList className="cmdkrows" aria-label="places">
            {blocks.map((b) => (
              <CommandGroup key={b.key} aria-label={b.group}>
                {b.newSection || b.group !== 'The site' ? (
                  <CommandGroupLabel>
                    {b.newSection ? <div className="cmdksection">{b.section}</div> : null}
                    {b.group !== 'The site' ? <div className="cmdkgroup">{b.group}</div> : null}
                  </CommandGroupLabel>
                ) : null}
                {b.rows.map((d) => (
                  <CommandItem key={destKey(d)} value={destKey(d)} className="cmdkrow">
                    <span className="cmdklabel">{d.label}{d.external ? <span className="cmdkout" aria-hidden="true"> ↗</span> : null}</span>
                    {d.note ? <span className="cmdknote">{d.note}</span> : null}
                    <span className="cmdkgo" aria-hidden="true">go ⏎</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
          <div className="cmdkfoot">
            <span><kbd className="cmdkkey">↑↓</kbd> choose <kbd className="cmdkkey">⏎</kbd> go <DialogClose className="cmdkkey" aria-label="close the command palette">esc</DialogClose> close</span>
            <span className="cmdkcount">{q.trim() ? `${rows.length} of ${all.length}` : `${rows.length} places`}</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

export default withErrorBoundary(CommandPaletteInner, 'Command palette');
