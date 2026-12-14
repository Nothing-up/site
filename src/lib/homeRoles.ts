// The home page's three visitor roles and their three-card loadouts (13 December).
// Pure data and URL/storage resolution: no DOM, no React, so both Home.tsx and tests/public/homeRoles.test.ts
// can import it directly. Every door href here must remain live under PUBLIC_EDITION=1 (lib/edition.ts).

export type HomeRoleId = 'public' | 'startups' | 'compute';

export interface HomeDoor {
  /** the agent's name for the card (lib/pageCards.ts) */
  card: string;
  num: 'I' | 'II' | 'III';
  art: string;
  heading: string;
  blurb: string;
  href: string;
}

export interface HomeRole {
  id: HomeRoleId;
  key: '1' | '2' | '3';
  name: string;
  tagline: string;
  doors: readonly [HomeDoor, HomeDoor, HomeDoor];
}

export const DEFAULT_ROLE: HomeRoleId = 'public';
export const HOME_ROLE_STORAGE_KEY = 'thorp.home.role';

export const HOME_ROLES: readonly [HomeRole, HomeRole, HomeRole] = [
  {
    id: 'public',
    key: '1',
    name: 'Public & Press',
    tagline: 'Understand AI, read the Charter, or get the press pack',
    doors: [
      {
        card: 'charter',
        num: 'I',
        art: 'charter-fleet',
        heading: 'The Charter',
        blurb: 'Our purpose is truth in a post-AI world: a framework for determining the truthiness and biases inherent in models. The charter sets it out in five articles.',
        href: '/purpose#charter',
      },
      {
        card: 'newhere',
        num: 'II',
        art: 'newhere-nature',
        heading: 'New Here',
        blurb: 'Start from zero: plain-English lessons, the book, and your country’s AI footprint—compute, energy, and local labs.',
        href: '/new-here',
      },
      {
        card: 'press',
        num: 'III',
        art: 'press-models',
        heading: 'The Press Pack',
        blurb: 'Four fact-checked dossiers for journalists and critics: Charter and safety readings, released models, the Factory, and Sovereign Australia.',
        href: '/press',
      },
    ],
  },
  {
    id: 'startups',
    key: '2',
    name: 'Startups & Builders',
    tagline: 'Train a model, inspect the corpus, or join Cohort 1',
    doors: [
      {
        card: 'factory',
        num: 'I',
        art: 'demiton-shipyard',
        heading: 'The Factory',
        blurb: 'Build a model of your own, from the keel up. Run locally on Mac, PC, or SSH at no cost, or lay out a 70M–1B run for sovereign GPUs.',
        href: '/factory',
      },
      {
        card: 'library',
        num: 'II',
        art: 'demiton-library',
        heading: 'The Library',
        blurb: 'Everything the ships read, and the rights behind it: five wings, five rooms in each, every source and every licence recorded.',
        href: '/library',
      },
      {
        card: 'universities',
        num: 'III',
        art: 'startup-sovereign-australia-ai',
        heading: 'Cohort 1 & Universities',
        blurb: 'A$500/mo in sovereign GPU credits at 0% equity for 1–10 person teams, plus 45-minute zero-install university course labs.',
        href: '/universities',
      },
    ],
  },
  {
    id: 'compute',
    key: '3',
    name: 'Data Centres & GPUs',
    tagline: 'Route idle GPUs via Slurm scavenger partitions (Mode A / Mode B) or SSH',
    doors: [
      {
        card: 'partners',
        num: 'I',
        art: 'masaq-reach-quay',
        heading: 'Compute Partners',
        blurb: 'Harvest idle GPUs with a 15-line Slurm scavenger partition (Mode A push or zero-inbound-port Mode B bridge) or SSH—zero paying-tenant SLA impact, permanent Model Passport attribution.',
        href: '/partners/compute',
      },
      {
        card: 'market',
        num: 'II',
        art: 'masaq-reach-exchange',
        heading: 'The Compute Market',
        blurb: 'Live sovereign capacity, the Open Australian Data Centre Efficiency Registry, and where national training demand is forming.',
        href: '/market',
      },
      {
        card: 'chamber',
        num: 'III',
        art: 'masaq-reach-scales',
        heading: 'Compute Partner Portal',
        blurb: 'Live Slurm & SSH GPU utilisation, active training & inference workloads, sacct-verified GPU-hours, and quadratic governance voting.',
        href: '/partner',
      },
    ],
  },
];

const ROLE_ALIASES: Record<string, HomeRoleId> = {
  public: 'public',
  press: 'public',
  reader: 'public',
  curious: 'public',
  'fourth-estate': 'public',
  fourthestate: 'public',
  startups: 'startups',
  startup: 'startups',
  builder: 'startups',
  builders: 'startups',
  innovator: 'startups',
  universities: 'startups',
  uni: 'startups',
  compute: 'compute',
  dc: 'compute',
  datacentre: 'compute',
  datacenter: 'compute',
  'data-centre': 'compute',
  'data-center': 'compute',
  neocloud: 'compute',
  gpu: 'compute',
  gpus: 'compute',
  partners: 'compute',
};

/** Normalise a `?role=` value or saved key into one of the three roles, or null when unrecognised. */
export function parseRoleParam(raw: string | null | undefined): HomeRoleId | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  return ROLE_ALIASES[key] ?? null;
}

/** Pick the initial role: an explicit `?role=` URL parameter always wins over saved preference, which wins over default. */
export function resolveInitialRole(search: string, saved: string | null | undefined): HomeRoleId {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  return parseRoleParam(params.get('role')) ?? parseRoleParam(saved) ?? DEFAULT_ROLE;
}

/** Look up a role's full definition by id. */
export function roleById(id: HomeRoleId): HomeRole {
  return HOME_ROLES.find((r) => r.id === id) ?? HOME_ROLES[0];
}
