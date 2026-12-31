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
    tagline: 'Read the Charter, start from scratch, or open the press pack',
    doors: [
      {
        card: 'charter',
        num: 'I',
        art: 'charter-fleet',
        heading: 'The Charter',
        blurb: 'An AI that cannot say what it read is a rumour with a subscription. Five short articles on truth, provenance, open tools, and why our conscience is not for sale.',
        href: '/purpose#charter',
      },
      {
        card: 'newhere',
        num: 'II',
        art: 'newhere-nature',
        heading: 'New Here',
        blurb: 'No jargon assumed: plain-English guides, the book, and your country’s AI footprint — compute, energy, and local labs.',
        href: '/new-here',
      },
      {
        card: 'press',
        num: 'III',
        art: 'press-models',
        heading: 'The Press Pack',
        blurb: 'Four fact-checked dossiers for journalists and sceptics: the Charter and safety rules, Ned Kelly and Hargrave, the open Factory, and quotes with receipts.',
        href: '/press',
      },
    ],
  },
  {
    id: 'startups',
    key: '2',
    name: 'Startups & Builders',
    tagline: 'Open the Factory, inspect the Library, or apply for Cohort 1',
    doors: [
      {
        card: 'factory',
        num: 'I',
        art: 'demiton-shipyard',
        heading: 'The Factory',
        blurb: 'The exact Apache-2.0 workshop that built Ned Kelly. Run it free on your Mac, Windows PC, or Linux server, or price a capped run on Australian GPUs.',
        href: '/factory',
      },
      {
        card: 'library',
        num: 'II',
        art: 'demiton-library',
        heading: 'The Library',
        blurb: 'Every book our models read, and the right to read it: six wings sorted by language, source, and licence so nothing is borrowed in secret.',
        href: '/library',
      },
      {
        card: 'universities',
        num: 'III',
        art: 'startup-sovereign-australia-ai',
        heading: 'Cohort 1 & Universities',
        blurb: 'A$500/month in sovereign GPU credits at 0% equity for small teams, plus 45-minute zero-install AI workshops for university classes.',
        href: '/universities',
      },
    ],
  },
  {
    id: 'compute',
    key: '3',
    name: 'Data Centres & GPUs',
    tagline: 'Put idle GPUs to work with zero risk to paying tenants',
    doors: [
      {
        card: 'partners',
        num: 'I',
        art: 'masaq-reach-quay',
        heading: 'Compute Partners',
        blurb: 'Put idle Australian GPUs to work training open models, with zero risk to paying tenants. Jobs pause in 90 seconds, every GPU-hour is metered, and your facility is signed into the finished model’s passport.',
        href: '/partners/compute',
      },
      {
        card: 'market',
        num: 'II',
        art: 'masaq-reach-exchange',
        heading: 'The Compute Market',
        blurb: 'Sovereign capacity, the Australian Data Centre Efficiency Registry, and where national demand for open training is forming.',
        href: '/market',
      },
      {
        card: 'chamber',
        num: 'III',
        art: 'masaq-reach-scales',
        heading: 'Compute Partner Portal',
        blurb: 'Live GPU utilisation, active training and inference workloads, and verified GPU-hour receipts.',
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
