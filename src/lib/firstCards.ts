// The two cards a new visitor meets (13 November, Justin: "two cards for new users to the site, Nothing up my
// sleeve latest epub which the user can download, email to their kindle or read, or another card which is kinda
// like a join a faction card whereby people can help with Nothing Up's mission"), and the four sides a
// visitor can join (his answer the same day: "4 cards which is how they can help. Investor, Researcher, GPU
// provider, Corpus provider"), with two ways to start that need nobody's leave (running a model on your own
// machine, building with us).
//
// This file is the words and the addresses; the islands draw them. Nothing here is fetched: the public site has
// no API, so joining is a note on the project's public repository and what a browser remembers stays in it.

import book from '@nothingup/book/book.json';

export const BOOK = book;

/** The project's public repository, where a visitor raises a hand and where the code is. */
export const REPO = 'https://github.com/Nothing-up';

/** Amazon's own page for sending a file to a Kindle without email. */
export const SEND_TO_KINDLE = 'https://www.amazon.com/sendtokindle';

export const MISSION = 'Small open AI models with receipts — and the Apache-2.0 Factory that built them, free for anyone to run, inspect, and check.';

export type FactionKey = 'investor' | 'researcher' | 'startup' | 'gpu' | 'corpus';

export interface Faction {
  key: FactionKey;
  name: string;
  /** With its article, for "Join as …". */
  as: string;
  brings: string;
  about: string;
  /** A boundary the visitor should meet before the join button: the investor card carries the no-money terms. */
  terms?: { title: string; body: string };
}

export const FACTIONS: readonly Faction[] = [
  {
    key: 'investor',
    name: 'Investor',
    as: 'an Investor',
    brings: 'Advice, introductions, and idle GPU capacity.',
    about: 'If you want to help before we incorporate, bring a sharp question, a useful introduction, or spare compute — we will put it to plain use.',
    terms: {
      title: 'No money at this stage.',
      body: 'Nothing Up is establishing an Australian company limited by guarantee for charitable purposes. The only market-related transactions we accept right now are GPU compute contributions.',
    },
  },
  {
    key: 'researcher',
    name: 'Researcher',
    as: 'a Researcher',
    brings: 'A paper, a question, a test, or a method.',
    about: 'Every model is scored in the open with its texts and training records published beside it, so any result here can be checked. Bring a paper, a tougher test, or a better way to inspect how small models behave. You can also request Ned Kelly and Ostrom checkpoints to run in your own lab.',
  },
  {
    key: 'startup',
    name: 'Startup',
    as: 'a Startup',
    brings: 'A team of one to ten people building in Australia.',
    about: 'For small Australian teams, not large enterprises. The Factory gives a young company provenance and checkable receipts from its very first checkpoint, and we are offering Cohort 1 credits to startup hubs around the country. Bring the product, the question, or the compute need.',
  },
  {
    key: 'gpu',
    name: 'GPU provider',
    as: 'a GPU provider',
    brings: 'Idle hours on a card or cluster.',
    about: 'Ned Kelly was trained for US$131.68 (~AU$200) in direct GPU time on 1–4× rented RTX 5090s. Tell us what hardware you run and when it sits idle, and we will show you how jobs pause cleanly in 90 seconds with zero risk to paying tenants.',
  },
  {
    key: 'corpus',
    name: 'Corpus provider',
    as: 'a Corpus provider',
    brings: 'Texts, with their provenance and licence.',
    about: 'Every source our models read is a row in a published ledger with its origin and licence attached. Bring writing you hold the rights to — or know to be genuinely free — and show where it came from.',
  },
];

/** The note a visitor opens to join a side: a new issue on the public repository, its title filled in. Nothing
 *  about the visitor is in the address; they write the note themselves. */
export const joinHref = (f: Faction): string =>
  `${REPO}/issues/new?title=${encodeURIComponent(`Joining as ${f.as}`)}&body=${encodeURIComponent('What I can bring:\n\nWhat I would like to know first:\n')}`;

/** A researcher's paper: the same public paper trail, with the fields we need to read it. */
/** A startup hub: the door for the incubators and accelerators we approach, rather than for one startup. */
export const startupHubHref = (): string =>
  `${REPO}/issues/new?title=${encodeURIComponent('Startup hub')}&body=${encodeURIComponent('Hub name:\nCity:\nCohort size:\nWhat you would like to offer:\n')}`;

export const paperHref = (): string =>
  `${REPO}/issues/new?title=${encodeURIComponent('Research paper')}&body=${encodeURIComponent('Title:\nAuthors:\nLink (arXiv, PDF, or both):\nAbstract:\nWhat it tests, and on which model size:\nWhat you need from us:\n')}`;

/** The sizes a researcher can ask for a local checkpoint at. The issue agrees the terms and the model card
 *  carries the exact command. */
export const RESEARCH_SIZES: readonly { preset: string; name: string; role: string; note: string }[] = [
  { preset: '100m', name: '100m', role: 'Ned Kelly', note: 'the shipped browser-native tool-caller (64.8 MB offline)' },
];

/** Ask for a checkpoint at one size. */
export const checkpointHref = (size: string): string =>
  `${REPO}/issues/new?title=${encodeURIComponent(`Research access: ${size}`)}&body=${encodeURIComponent(`Model size: ${size}\n\nWhat you want to run:\nWhere it will run (hardware, MLX or torch):\nInstitution or lab:\nAnything else:\n`)}`;

// What this browser remembers. Every read and write is guarded: a private window has no storage, and the pages
// must draw the same without it.
const WELCOME_KEY = 'thorp.welcome.hidden';
const SIDE_KEY = 'thorp.side';
const KINDLE_KEY = 'thorp.kindle.address';
const PLACE_KEY = 'thorp.book.place';

const read = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string | null): void => {
  try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* no storage here */ }
};

export const welcomeHidden = (): boolean => read(WELCOME_KEY) === '1';
export const hideWelcome = (hidden: boolean): void => write(WELCOME_KEY, hidden ? '1' : null);
export const side = (): FactionKey | null => { const s = read(SIDE_KEY); return FACTIONS.some((f) => f.key === s) ? (s as FactionKey) : null; };
export const setSide = (k: FactionKey | null): void => write(SIDE_KEY, k);
export const kindleAddress = (): string => read(KINDLE_KEY) || '';
export const rememberKindle = (address: string | null): void => write(KINDLE_KEY, address);
export const bookPlace = (): string | null => read(PLACE_KEY);
export const setBookPlace = (href: string): void => write(PLACE_KEY, href);

/** 4469769 → "4.5 MB". */
export const megabytes = (bytes: number): string => `${(bytes / 1e6).toFixed(1)} MB`;

/** "2026-11-13" → "13 November 2026". */
export const longDate = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return y && m && d ? `${d} ${months[m - 1]} ${y}` : iso;
};
