// The command palette (⌘K / Ctrl+K): navigates across Nothing Up's real top-level IA —
// Models, Factory, Giants, Library, Countries & Market, Book & Learning, Press & Charter, Account & Settings —
// plus live Reach labs/models and Library sources loaded on first open.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Command, CommandEmpty, CommandGroup, CommandGroupLabel, CommandInput, CommandItem, CommandList } from '@ui-sdk/react/command';
import { Dialog, DialogClose, DialogContent } from '@ui-sdk/react/dialog';
import { useShortcut, useShortcutHint } from '@ui-sdk/react/shortcuts';
import { GAMES } from '@nothingup/games/registry';
import { ALL_GIANTS } from '@/data/all-giants';
import { HARBOUR_BOUTS } from '@/data/harbourBouts';
import foreign from '@/data/foreign.json';
import groupings from '@/data/groupings.json';
import factionRegistry from '@/data/faction-registry.json';
import museum from '@/data/museum.json';
import { api } from '@/lib/api';
import { loadReachSubset } from '@/lib/reach';
import { fmtParams } from '@/lib/format';
import { TEST_CATEGORIES } from '@/lib/testCategories';
import { EVAL_SUITES } from '@/lib/evalCatalog';
import { RECORD_PAGES, recordHref } from '@/lib/records';
import { PACK } from '@/lib/pressPack';
import { AXES, DISCOVERIES, KINDS, OBJECTS, OURS, slugOf } from '@/lib/fieldMap';
import { TRICKS, WAYPOINTS } from '@/lib/fieldTricks';
import { SLEEPER_DISCOVERIES as DB } from '@/lib/discoveryPaths';
import { hiddenHere } from '@/lib/edition';
import { go as goPage } from '@/lib/go';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

import { chatHref } from '@/components/palette/chatHref';
export { chatHref };

const FOREIGN_PAGES = new Set<string>((foreign as { keys: string[] }).keys);

export const SECTIONS = [
  'Models',
  'Factory',
  'Giants',
  'Library',
  'Countries & Market',
  'Book & Learning',
  'Press & Charter',
  'Account & Settings',
] as const;
export type Section = (typeof SECTIONS)[number];

export interface Dest {
  group: string;
  section?: Section;
  label: string;
  href: string;
  note?: string;
  keywords?: string;
  searchOnly?: boolean;
  key?: string;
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

interface ExtraHouse extends ReachLab {
  site: string;
  external: true;
}

function extraHouses(reach: {
  faction_registry: { factions: { country: string; name: string; house: Omit<ExtraHouse, 'country' | 'country_name' | 'external'> }[] };
  faction_market: { houses: (Omit<ExtraHouse, 'external' | 'country_name'> & { country_name?: string })[] };
}): ExtraHouse[] {
  return [
    ...reach.faction_registry.factions.map((f) => ({ ...f.house, country: f.country, country_name: f.name, external: true as const })),
    ...reach.faction_market.houses.map((h) => ({ ...h, country_name: h.country_name || h.country, external: true as const })),
  ];
}

const kindName = (k: string): string => (KINDS.find((c) => c.key === k) || { name: k }).name;
const objectName = (k: string): string => (OBJECTS.find((c) => c.key === k) || { name: k }).name;
const kindSlug = (k: string): string => { const c = KINDS.find((x) => x.key === k); return c ? slugOf(c) : k; };
const waypointName = (k: string): string => (WAYPOINTS.find((w) => w.key === k) || { name: k }).name;

const DISCOVERY_DESTS: Dest[] = [
  ...AXES.flatMap((a) => [
    { group: 'Discoveries', section: 'Library' as const, label: a.name, href: `${DB}/${a.slug}`, note: `axis ${a.n}: ${a.question}`, keywords: a.categories.map((c) => c.name).join(' ') },
    ...a.categories.map((c) => ({
      group: 'Discoveries', section: 'Library' as const, label: `${a.name} · ${c.name}`, href: `${DB}/${a.slug}/${slugOf(c)}`, note: c.question, keywords: c.about,
    })),
  ]),
  ...OURS.map((o) => ({
    group: 'Discoveries', section: 'Library' as const, label: o.title, href: o.href, note: `from our fleet · ${kindName(o.kind)} · ${objectName(o.object)}`, keywords: o.about,
  })),
  ...DISCOVERIES.map((d) => ({
    group: 'Field discoveries', section: 'Library' as const, label: d.title, href: `${DB}/kind-of-claim/${kindSlug(d.kind)}#${d.key}`,
    note: `${d.source} · ${kindName(d.kind)} · ${objectName(d.object)}`, keywords: d.finding, key: d.key, searchOnly: true,
  })),
  ...TRICKS.map((t) => ({
    group: 'Tricks of the trade', section: 'Library' as const, label: t.name, href: t.href,
    note: `${waypointName(t.waypoint)} · ${t.source || 'our own test'}`, keywords: t.does, key: t.key, searchOnly: true,
  })),
];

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

const LIBRARY_WINGS: [string, string, string][] = [
  ['english', 'Wing · English', 'prose, classics, parliamentary records and Australian English'],
  ['knowledge', 'Wing · Knowledge', 'science, history, geography, law and encyclopaedic corpora'],
  ['skills', 'Wing · Skills', 'code, maths, reasoning and tool-calling schemas'],
  ['conversation', 'Wing · Conversation', 'dialogue, instruction following and multi-turn chat'],
  ['character', 'Wing · Character', 'safety, honesty, ethics and Australian classification standards'],
  ['irish', 'Wing · Irish', 'Irish-language corpora and bilingual reference texts'],
];

const RAW_DESTINATIONS: Dest[] = [
  // Models: flagship Ned Kelly, Ostrom, live launcher, 9 Queensberry Bouts, and leaderboard cohorts.
  { group: 'Models', section: 'Models', label: 'All Models', href: '/models', note: 'Ned Kelly, Ostrom, and Unnamed 1B Experimental', keywords: 'models ned kelly ostrom hargrave unnamed 1b experimental watchdog audit spyware privacy frontier leaderboard' },
  { group: 'Models', section: 'Models', label: 'Try Ned Kelly', href: '/try', note: 'run Ned Kelly offline in your browser tab', keywords: 'try chat terminal webgpu offline mcp browser live' },
  { group: 'Models', section: 'Models', label: 'Ned Kelly', href: '/models/ned-kelly', note: 'shipped 64.8 MB browser tool-caller · undefeated 9–0 record', keywords: 'muon adamw 100m flagship mcp tool caller bake-off spec charter release checks' },
  { group: 'Models', section: 'Models', label: 'Ned Kelly · Leaderboard', href: '/models/ned-kelly/leaderboard', note: '9–0 head-to-head tool-use record, fight card, and full benchmark matrix', keywords: 'leaderboard record mcp tool calling ned kelly benchmarks queensberry bouts sub-400m' },
  { group: 'Models', section: 'Models', label: 'Ned Kelly · Checkpoints', href: '/models/ned-kelly/checkpoints', note: 'saved stages across Ned Kelly’s training run', keywords: 'ned kelly checkpoints resume huggingface branches journey trajectory ema op70' },
  { group: 'Models', section: 'Models', label: 'Ned Kelly · Testing & scores', href: '/models/ned-kelly/testing', note: '42 audited tests against Liquid LFM2.5-350M — every score, including drops', keywords: 'ned kelly testing methodology benchmarks scores liquid bfcl when2call fortress mbpp ruler charter v20 op70' },
  { group: 'Models', section: 'Models', label: 'Ned Kelly · Corpus Ledger', href: '/models/ned-kelly/ledger', note: '123 audited datasets, licences, and receipts', keywords: 'corpus ledger dataset licences library provenance sha256 ned kelly charter v12 v20' },
  { group: 'Models', section: 'Models', label: 'Ned Kelly · Field Manual', href: '/models/ned-kelly/field-manual', note: 'the long read with full architecture, training log and references', keywords: 'field manual long read spec notebook references ned kelly' },
  { group: 'Models', section: 'Models', label: 'Ostrom', href: '/models/ostrom', note: 'local frontier-agent watchdog in public trials (Logos vs. Synthesis)', keywords: 'ostrom elinor ostrom commons hargrave 333m 384m 400m watchdog audit spyware privacy telemetry fingerprinting skydive claude mcp guard bake-off blueprint kda mhc latentmoe path fox log-linear gdn2 datadecide smollm3 rlvr dolma2 olmo3 distillation' },
  { group: 'Models', section: 'Models', label: 'Ostrom · Sub-1B Leaderboard', href: '/models/ostrom?tab=leaderboard#sub-1b', note: 'live Sub-1B benchmark standings for Ostrom', keywords: 'ostrom hargrave leaderboard sub-1b sub-400m benchmarks target field' },
  { group: 'Models', section: 'Models', label: 'Unnamed (1B Experimental)', href: '/models/unnamed-1b', note: 'codename & function TBD · 1B-active / ~3.5B-total interpretability-native blueprint', keywords: 'unnamed 1b experimental synthesis-1b-x moe engram aux-loss-free per-stream attnres diffattn differential attention mor mixture of recursions huginn looped core titans deltaproduct relu2 squared relu mtp 4 cammarata goodfire spd ember steering unlearning predictive data debugging reliance shaping hybrid probe crosscoder manifold fracturing deadzone normuon polar express cautious wd weight decay muonclip qk-clip opd direct-opd gspo dapo apo-zero diamond crystallization' },
  { group: 'Models', section: 'Models', label: 'Eval Directory (21 Suites · 98 Metrics)', href: '/leaderboard/evals', note: 'plain-English methodology, papers, code & live standings for every test we run', keywords: 'evals benchmarks methodology guides ko geiping cal ray saap michels hysteresis kombine heads when2call bfcl livemcpbench jsonschemabench' },

  ...EVAL_SUITES.map((s) => ({
    group: 'Eval Guides',
    section: 'Models' as const,
    label: `Eval · ${s.shortTitle}`,
    href: `/leaderboard/evals/${s.slug}`,
    note: `${s.roundTag} · ${s.metrics.length} ${s.metrics.length === 1 ? 'metric' : 'metrics'} · ${s.badge}`,
    keywords: `eval benchmark guide ${s.slug} ${s.title} ${s.paper.authors} ${s.metrics.map((m) => `${m.key} ${m.label}`).join(' ')}`,
    key: `eval-${s.slug}`,
    searchOnly: true,
  })),

  ...HARBOUR_BOUTS.map((b) => ({
    group: 'Harbour Bouts',
    section: 'Models' as const,
    label: `Bout #${b.boutNumber} · ${b.opponentName}`,
    href: `/leaderboard/bouts/${b.slug}`,
    note: `${b.cardTier} · ${b.fallbackScorecard}`,
    keywords: `bout ${b.boutNumber} ${b.slug} ${b.opponentName} ${b.opponentLab} queensberry mcp fight card`,
    key: b.slug,
    searchOnly: true,
  })),
  ...RECORD_PAGES.map((r) => ({
    group: 'Leaderboard',
    section: 'Models' as const,
    label: `Record · ${r.label}`,
    href: recordHref(r.id),
    note: 'the smallest model that passes our MCP tool-calling standard',
    keywords: `record world record ned kelly mcp tools ${r.id}`,
    key: r.id,
  })),
  ...TEST_CATEGORIES.map((c) => ({
    group: 'Leaderboard',
    section: 'Models' as const,
    label: c.label,
    href: `/leaderboard/${c.key}`,
    note: c.note,
    keywords: `${c.ours} ${c.published}`,
  })),
  { group: 'Leaderboard', section: 'Models', label: 'Edge board', href: '/leaderboard/edge', note: '70M · ≤ 80M' },
  { group: 'Leaderboard', section: 'Models', label: 'Mobile Device board', href: '/leaderboard/mobile', note: '500M · 80M – 500M' },
  { group: 'Leaderboard', section: 'Models', label: 'On-premise board', href: '/leaderboard/on-premise', note: '1B · 500M – 1.2B' },
  { group: 'Leaderboard', section: 'Models', label: 'Cloud board', href: '/leaderboard/cloud', note: '> 1B · > 1.2B' },

  // Factory: pretrain from scratch, fine-tune, pipelines, deploy, and local runtimes.
  { group: 'The Factory', section: 'Factory', label: 'The Factory · Train from scratch', href: '/factory', note: 'the open-source workshop that built Ned Kelly — run free locally or on GPUs', keywords: 'factory scratch pretrain build model' },
  { group: 'The Factory', section: 'Factory', label: 'Run locally', href: '/factory/local', note: 'free local installs for Mac, Windows, and Linux terminal ($0)', keywords: 'factory build train local desktop mac windows tui mlx cuda ssh nothingup-tui' },
  { group: 'The Factory', section: 'Factory', label: 'Trial runs first', href: '/factory/scratch#screen', note: 'compare designs and data mixes on a cheap capped run first', keywords: 'factory experiments bake-off architecture screen tokeniser data mix lr sweep' },
  { group: 'The Factory', section: 'Factory', label: 'Fine-tune', href: '/factory/finetune', note: 'adapt Ned Kelly or an open model to your own tasks', keywords: 'factory finetune lora post-training' },
  { group: 'The Factory', section: 'Factory', label: 'Post-training trial', href: '/factory/finetune#screen', note: 'compare post-training recipes on a small capped run before fine-tuning', keywords: 'factory experiments bake-off post-training rlvr simpo' },
  { group: 'The Factory', section: 'Factory', label: 'Pipelines', href: '/factory/pipelines', note: 'licence-checked data recipes and preparation', keywords: 'factory pipelines shards datasets' },
  { group: 'The Factory', section: 'Factory', label: 'Deploy', href: '/factory/inference', note: 'serve trained models safely and cheaply', keywords: 'factory inference deploy serve api' },

  // Giants: directory + all 14 deep-dive profiles generated straight from ALL_GIANTS.
  { group: 'Giants', section: 'Giants', label: 'Shoulders of Giants', href: '/giants', note: `all ${ALL_GIANTS.length} deep-dive researcher profiles across Ned Kelly and Ostrom`, keywords: 'giants researchers profiles credits papers open science' },
  { group: 'Giants', section: 'Giants', label: 'Ostrom Giants', href: '/giants?model=ostrom', note: 'filter to researchers behind Ostrom', keywords: 'giants ostrom hargrave 333m 384m 400m filter' },
  { group: 'Giants', section: 'Giants', label: 'Ned Kelly Giants', href: '/giants?model=ned-kelly', note: 'filter to researchers behind Ned Kelly', keywords: 'giants ned kelly 100m filter' },
  { group: 'Giants', section: 'Giants', label: '32 Open-Source Credits', href: '/giants?view=credits', note: 'papers, kernels, benchmarks & runtime tools', keywords: 'giants credits open source ledger papers tools' },
  ...ALL_GIANTS.map((g) => ({
    group: 'Giants',
    section: 'Giants' as const,
    label: `Giant · ${g.name}`,
    href: `/giants/${encodeURIComponent(g.id)}`,
    note: g.plateTitle,
    keywords: `${g.id} ${g.name} ${g.disciplineLabel} ${g.roleLine} ${g.models.join(' ')}`,
    key: g.id,
    searchOnly: true,
  })),

  // Library: wings, sources, held-out, post-training, Museum, and Discoveries.
  { group: 'The Library', section: 'Library', label: 'The Library', href: '/library', note: 'the wings, their rooms and books, and the rights behind each', keywords: 'library books corpus wings rooms shelves licences' },
  ...LIBRARY_WINGS.map(([key, label, note]) => ({
    group: 'The Library',
    section: 'Library' as const,
    label,
    href: `/library/${key}`,
    note,
    keywords: `library wing ${key}`,
    key,
  })),
  { group: 'The Library', section: 'Library', label: 'Library · Sources', href: '/library/sources', note: 'the collections and who published each', keywords: 'library sources publishers datasets corpus' },
  { group: 'The Library', section: 'Library', label: 'Library · Held out', href: '/library/held-out', note: 'the held-out books used to score bits per byte', keywords: 'library held out bpb evaluation' },
  { group: 'The Library', section: 'Library', label: 'Post-training data', href: '/post-training', note: 'curated post-training datasets and recipes', keywords: 'post-training sft instruct datasets library' },
  { group: 'The Library', section: 'Library', label: 'The Museum', href: '/library/museum', note: 'UNESCO Memory of the World exhibits, fourteen wings and the Lenders room', keywords: 'museum sleeper service hall exhibits archive library' },
  { group: 'The Library', section: 'Library', label: 'The Lenders room', href: '/library/museum/lenders', note: 'the national and state archives that lent to the museum', keywords: 'lenders archives nla slq slnsw museum sleeper service library' },
  ...MUSEUM_WINGS.map(([key, name]) => ({
    group: 'The Library', section: 'Library' as const, label: name, href: `/library/museum/wings/${key}`, note: 'Museum wing', keywords: `museum sleeper service wing library ${key}`, key, searchOnly: true,
  })),
  ...MUSEUM_EXHIBITS.map(([key, name]) => ({
    group: 'The Library', section: 'Library' as const, label: name, href: `/library/museum/exhibits/${key}`, note: 'Museum exhibit', keywords: `museum sleeper service exhibit archive library ${key}`, key, searchOnly: true,
  })),
  { group: 'Discoveries', section: 'Library' as const, label: 'Discoveries', href: '/library/discoveries', note: 'what our fleet found, and the field’s discoveries on two axes' },
  ...DISCOVERY_DESTS,

  // Countries & Market: global AI directory, open-source collectives, forums, compute market & partners.
  { group: 'Countries & Labs', section: 'Countries & Market', label: 'Countries & Labs', href: '/countries', note: 'who is building AI, and where', keywords: 'factions countries labs research blocs masaq orbitals global' },
  { group: 'Countries & Labs', section: 'Countries & Market', label: 'Open source', href: '/open-source', note: 'independent, cross-border open-source collectives: Hugging Face, BigScience, Masakhane, BigCode, OpenEuroLLM, LAION, OpenAssistant, Occiglot, Common Crawl and MLCommons', keywords: 'hub open source hugging face bigscience bloom masakhane bigcode starcoder openeurollm laion openclip openassistant oasst occiglot common crawl mlcommons mlperf croissant ailuminate transnational' },
  { group: 'Countries & Labs', section: 'Countries & Market', label: 'Alliances', href: '/countries/alliances', note: 'forums, unions, trade agreements and security pacts, and the labs inside each', keywords: 'blocs forums alliances unions trade g7 brics eu apec nato' },
  { group: 'Countries & Labs', section: 'Countries & Market', label: 'All countries', href: '/countries/directory', note: 'world map and country directory: labs, research and models by nation', keywords: 'factions countries directory labs map' },
  { group: 'Countries & Labs', section: 'Countries & Market', label: 'Australian Compute Market', href: '/market', note: 'sovereign AU data centres, efficiency registry, Cohort 1 & Coalition plans, AU & global models, and global benchmarks', keywords: 'market marketplace australia sovereign datacentres efficiency registry cohort 1 nrf chips accelerators models compute' },
  { group: 'Countries & Labs', section: 'Countries & Market', label: 'Regulated & vertical market', href: '/market/regulated', note: 'country estimates behind regulated and vertical AI demand', keywords: 'regulated vertical market healthcare finance defence government' },
  { group: 'Countries & Labs', section: 'Countries & Market', label: 'Compute partners', href: '/partners/compute', note: 'onboard off-peak GPUs over SSH, Model Passport badges and the Australian DC Efficiency Registry', keywords: 'compute partners data centres gpus ssh neocloud cohort 1 sovereign australia efficiency registry' },
  { group: 'Countries & Labs', section: 'Countries & Market', label: 'Compute Partner Portal', href: '/partner', note: 'live GPU utilisation, active workloads, credits, and team access for data centres', keywords: 'partner portal data centre utilisation gpu fleet compute team' },
  { group: 'Countries & Labs', section: 'Countries & Market', label: 'Research', href: '/countries/research', note: 'universities, collectives, non-profits and national infrastructure' },
  { group: 'Countries & Labs', section: 'Countries & Market', label: 'Models', href: '/countries/models', note: 'every outside model by size band' },
  { group: 'Countries & Labs', section: 'Countries & Market', label: 'Embeddings', href: '/countries/models/embeddings', note: 'in the Models view: the embeddings ontology' },
  { group: 'Countries & Labs', section: 'Countries & Market', label: 'AI calendar', href: '/countries/calendar', note: 'AI summits, conferences and forum meetings', keywords: 'calendar summits conferences meetings events', searchOnly: true },
  ...CORE_COUNTRIES.map(([cc, name]) => ({
    group: 'Countries & Labs', section: 'Countries & Market' as const, label: name, href: `/countries/${cc}/labs`, note: 'its labs, research and models', keywords: `${cc} country labs research models`,
  })),
  ...REGISTRY_COUNTRIES.map(([cc, name]) => ({
    group: 'Countries & Labs', section: 'Countries & Market' as const, label: name, href: `/countries/${cc}/labs`, note: 'its labs, research and models', keywords: `${cc} country labs research models`, key: cc, searchOnly: true,
  })),
  { group: 'The forums', section: 'Countries & Market', label: 'Forums & blocs', href: '/countries/forum', note: 'economic groupings: APEC, the G7, BRICS, the EU and the rest, each with the AI trade inside it', keywords: 'forums groupings alliances blocs trade' },
  ...[...(groupings as { alliances: { key: string; name: string; full?: string; about?: string }[] }).alliances,
    { key: 'unaligned', ...(groupings as { unaligned: { name: string; full?: string; about?: string } }).unaligned }].map((g) => ({
    group: 'The forums', section: 'Countries & Market' as const, label: g.name, href: `/countries/forum/${g.key}`, note: g.full || g.about || 'an economic grouping',
    keywords: `${g.key} ${g.full || ''} forum chips models data centres energy${g.key === 'apec' ? ' shenzhen summit 2026 week trump xi putin ai declaration outlook leaders ned kelly' : ''}`,
  })),
  { group: 'The forums', section: 'Countries & Market', label: 'APEC · Meetings', href: '/countries/forum/apec/meetings', note: 'Shenzhen, 16 to 19 November 2026, and Gyeongju the year before', keywords: 'apec meetings conference summit shenzhen gyeongju korea asia-pacific ai center centre initiative outlook leaders trump xi lee albanese putin' },

  // Book & Learning: the book, onboarding, training course, universities, and games.
  { group: 'Book & Learning', section: 'Book & Learning', label: 'The book', href: '/book', note: 'Nothing Up: read it, download it, send it to a Kindle', keywords: 'epub kindle read download nothing up my sleeve' },
  { group: 'Book & Learning', section: 'Book & Learning', label: 'Read the book', href: '/book/read', note: 'read Nothing Up in the browser, chapter by chapter', keywords: 'book read chapters epub nothing up', searchOnly: true },
  { group: 'Book & Learning', section: 'Book & Learning', label: 'New here', href: '/new-here', note: 'start from zero: how language models work, your country’s AI footprint, and training your own', keywords: 'onboarding start begin new' },
  { group: 'Book & Learning', section: 'Book & Learning', label: 'Build your own', href: '/new-here#build', note: 'the Training, then the Factory where every Nothing Up model is built', keywords: 'build make train your own model' },
  { group: 'Book & Learning', section: 'Book & Learning', label: 'Our Compass', href: '/new-here/compass', note: 'four books & the 2036 world we are building', keywords: 'compass books heinlein le guin asimov banks culture 2036 commons charter' },
  { group: 'Book & Learning', section: 'Book & Learning', label: 'The tour', href: '/new-here#the-tour', note: 'the book, the training and Our Compass, in order', keywords: 'tour walkthrough' },
  { group: 'Book & Learning', section: 'Book & Learning', label: 'Training · The Course', href: '/new-here/training', note: '33 book chapters, 75 checks, 5 projects, and the Canary Lab', keywords: 'training course recruit learn teacher lms canary' },
  { group: 'Book & Learning', section: 'Book & Learning', label: 'The nature of a model', href: '/new-here/training/nature', note: 'what a model is, and what it does to a person and a group', keywords: 'nature anatomy model' },
  { group: 'Book & Learning', section: 'Book & Learning', label: 'Heads', href: '/new-here/training/heads', note: 'attention heads sorted by what they do: induction and function-vector heads', keywords: 'heads attention induction function vector circuits diderot encyclopedie' },
  { group: 'Book & Learning', section: 'Book & Learning', label: 'The Canary Lab', href: '/new-here/training/project', note: 'Part III project: plant a fictional canary and test provenance', keywords: 'canary lab project part iii' },
  { group: 'Book & Learning', section: 'Book & Learning', label: 'Cohort 1 & Universities', href: '/universities', note: 'A$500/mo in sovereign GPU credits at 0% equity for student founders, plus 45-min course labs', keywords: 'universities cohort 1 startups grants workshops students australia hpc credits' },
  { group: 'Games', section: 'Book & Learning', label: 'Games', href: '/play', note: 'every game on the site: strategy, monsters and co-op', keywords: 'games play arcade' },
  ...GAMES.filter((g) => g.id !== 'drake').map((g) => ({
    group: 'Games',
    section: 'Book & Learning' as const,
    label: g.title,
    href: g.id === 'masaq-risk' ? '/play/sovereign-australia' : g.href,
    note: g.note,
    keywords: `${g.id} ${g.blurb} game play${g.id === 'masaq-risk' ? ' masaq risk sovereign australia strategy deals energy' : ''}`,
    key: g.id,
  })),

  // Press & Charter: home, charter, press pack, claim base, decisions, research access, join, licensing.
  { group: 'Press & Charter', section: 'Press & Charter', label: 'Home', href: '/', note: 'Ned Kelly, Ostrom, the Factory, and the three visitor roles' },
  { group: 'Press & Charter', section: 'Press & Charter', label: 'The Charter', href: '/purpose#charter', note: 'truth in a post-AI world: the mission in five articles', keywords: 'purpose charter truth mission manifesto constitution provenance identity guard kill switch' },
  { group: 'Press & Charter', section: 'Press & Charter', label: 'The press pack', href: '/press', note: 'four fact-checked dossiers for journalists and critics, plus markdown download', keywords: 'press pack media kit journalists faq records launch embargo' },
  ...PACK.cards.map((c) => ({
    group: 'Press & Charter',
    section: 'Press & Charter' as const,
    label: `Press · ${c.title}`,
    href: c.href,
    note: c.summary,
    keywords: `${c.key} ${c.kicker} ${c.tag} press pack dossier`,
    key: c.key,
  })),
  { group: 'Press & Charter', section: 'Press & Charter', label: 'The claim base', href: '/kb', note: 'published claims with machine-readable labels, hashes and the planted canary', keywords: 'kb claim base canary provenance hash llms.txt' },
  { group: 'Press & Charter', section: 'Press & Charter', label: 'The decision book', href: '/decisions', note: 'every decision Nothing Up has made, in order, with the policy each backs', keywords: 'decisions policy record s5' },
  { group: 'Press & Charter', section: 'Press & Charter', label: 'Research access', href: '/research', note: 'submit a paper or request open checkpoints and build scripts', keywords: 'research paper checkpoint local lab researcher' },
  { group: 'Press & Charter', section: 'Press & Charter', label: 'Join', href: '/join', note: 'investor, researcher, GPU provider, corpus provider', keywords: 'help faction side contribute volunteer' },
  { group: 'Press & Charter', section: 'Press & Charter', label: 'Licensing', href: '/licensing', note: 'Apache-2.0 for code and cleared flagship models, CC BY-NC 4.0 for NC corpora and book', keywords: 'license licence apache cc by-nc commercial rights' },

  // Account & Settings: auth, keys, privacy, and MCP tools.
  { group: 'Account & Settings', section: 'Account & Settings', label: 'Sign in', href: '/login', note: 'sign in with a 6-digit email code or passkey for The Factory or Partner Portal', keywords: 'login signin account email passkey register auth' },
  { group: 'Account & Settings', section: 'Account & Settings', label: 'Settings', href: '/settings', note: 'account, passkeys, API keys, hosted training, billing, privacy and browser models', keywords: 'settings account passkeys export browser models usage' },
  { group: 'Account & Settings', section: 'Account & Settings', label: 'API Keys', href: '/settings/keys', note: 'scoped, revocable API keys for inference, fine-tuning and CLI login', keywords: 'api keys token cli inference sdk' },
  { group: 'Account & Settings', section: 'Account & Settings', label: 'Privacy & Memory', href: '/settings/privacy', note: 'post-training consent and harness memory store', keywords: 'privacy consent memory post-training muse' },
  { group: 'Account & Settings', section: 'Account & Settings', label: 'MCP Settings', href: '/settings/mcp', note: 'connect MCP servers and configure browser or local tool calling', keywords: 'mcp model context protocol servers settings' },
  { group: 'Account & Settings', section: 'Account & Settings', label: 'MCP Test Bench', href: '/settings/mcp/test', note: 'test Ned Kelly live against zero-login tool servers and export JSONL', keywords: 'mcp test bench playground tool calling jsonl' },
];

export const DESTINATIONS: Dest[] = RAW_DESTINATIONS.filter((d) => !hiddenHere(d.href));

const normName = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

const labHref = (country: string, key: string): string =>
  country === 'hub'
    ? `/open-source/${encodeURIComponent(key)}`
    : `/countries/${encodeURIComponent(country)}/${encodeURIComponent(key)}`;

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
      section: 'Countries & Market' as const,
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
        section: 'Countries & Market',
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
  const models = (index.models || [])
    .filter((m) => m.key && FOREIGN_PAGES.has(m.key))
    .map((m) => ({
      group: 'Outside models',
      section: 'Countries & Market' as const,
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

const sectionOf = (d: Dest): Section => d.section ?? 'Press & Charter';
const sectionRank = (d: Dest): number => SECTIONS.indexOf(sectionOf(d));

const EXACT = -2;

export function filterDestinations(dests: Dest[], q: string): Dest[] {
  const norm = (s: string): string => s.toLowerCase().replace(/[_\-·]+/g, ' ');
  const needle = norm(q.trim());
  if (!needle) return dests.filter((d) => !d.searchOnly);
  const words = needle.split(/\s+/).filter(Boolean);
  const score = (d: Dest): number => {
    const label = norm(d.label);
    if (label === needle) return EXACT;
    if (label.startsWith(needle) || (d.key && norm(d.key) === needle)) return 0;
    if (label.split(/[^a-z0-9]+/).some((w) => w.startsWith(needle))) return 1;
    if (label.includes(needle)) return 2;
    const rest = norm(`${d.note || ''} ${d.keywords || ''} ${d.key || ''}`);
    if (rest.includes(needle)) return 3;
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
  return [...groups.values()]
    .map((list, order) => {
      const rows = list
        .map((d, i) => ({ d, i, s: score(d) }))
        .filter((x) => x.s >= 0 || x.s === EXACT)
        .sort((a, b) => a.s - b.s || a.i - b.i);
      return { rows, order, best: rows.length ? rows[0].s : Number.POSITIVE_INFINITY, section: sectionRank(list[0]) };
    })
    .filter((g) => g.rows.length)
    .sort((a, b) => Number(b.best === EXACT) - Number(a.best === EXACT) || a.section - b.section || a.best - b.best || a.order - b.order)
    .flatMap((g) => g.rows.map((x) => x.d));
}

interface LibrarySourceRow { key: string; name: string; holds?: string; licence?: string; status?: string; publisher?: string }

export const sourceDestinations = (rows: LibrarySourceRow[]): Dest[] => rows
  .map((x) => ({
    group: 'Library sources',
    section: 'Library' as const,
    label: x.name,
    href: `/library/sources/${encodeURIComponent(x.key)}`,
    note: [x.publisher, x.holds].filter(Boolean).join(' · '),
    keywords: `${x.key} ${x.licence || ''} dataset corpus source library`,
    key: x.key,
    searchOnly: true,
  }))
  .filter((d) => !hiddenHere(d.href));

export const destKey = (d: Dest): string => `${d.group}:${d.href}:${d.label}`;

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

  useShortcut('mod+k', () => setOpen((v) => !v), { allowInInput: true, description: 'Open the command palette' });
  useEffect(() => {
    const onAsk = (): void => setOpen(true);
    window.addEventListener('thorp:palette', onAsk);
    return () => window.removeEventListener('thorp:palette', onAsk);
  }, []);
  useEffect(() => { if (open) setQ(''); }, [open]);
  const kHint = useShortcutHint('mod+k');
  useEffect(() => {
    const btn = document.getElementById('palettebtn');
    if (!btn || !kHint.text) return;
    const key = btn.querySelector('.key');
    if (key) key.textContent = kHint.text;
    btn.title = `go to a page (${kHint.text})`;
    if (kHint.ariaKeyshortcuts) btn.setAttribute('aria-keyshortcuts', kHint.ariaKeyshortcuts);
  }, [kHint.text, kHint.ariaKeyshortcuts]);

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
        reachLoaded.current = false;
        reachAt.current = 0;
        setReachState(reach.length ? 'ready' : 'error');
      });
  }, [open, reach.length]);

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
  const rows = useMemo(() => filterDestinations(all, q), [all, q]);
  const byKey = useMemo(() => new Map(rows.map((d) => [destKey(d), d])), [rows]);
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
    if (d.external) {
      window.open(d.href, '_blank', 'noopener,noreferrer');
      return;
    }
    goPage(d.href);
  };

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
              placeholder="Where to? A model, giant, bout, wing, lab, discovery or page…"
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
            <div className="cmdkfail">the labs and models directory could not be loaded just now; the other pages still work.</div>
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
                {b.newSection || b.group !== b.section ? (
                  <CommandGroupLabel>
                    {b.newSection ? <div className="cmdksection">{b.section}</div> : null}
                    {b.group !== b.section ? <div className="cmdkgroup">{b.group}</div> : null}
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
