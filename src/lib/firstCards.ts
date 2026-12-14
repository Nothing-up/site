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
export const REPO = 'https://github.com/ends-of-inventionapp/nothing-up-my-sleeve';

/** Amazon's own page for sending a file to a Kindle without email. */
export const SEND_TO_KINDLE = 'https://www.amazon.com/sendtokindle';

export const MISSION = 'Language models for everybody: a small kernel, built in the open, that anyone can read, run and check, starting with the smallest kernel of English.';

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
    brings: 'Advice, contacts, and GPU power when it is idle.',
    about: 'If you want to help before we incorporate, bring a question, a contact or a card, and we will find the right place for it.',
    terms: {
      title: 'No money at this stage.',
      body: 'Nothing Up is incorporating as an Australian NGO. The only market-related transactions we will make are accepting GPU power.',
    },
  },
  {
    key: 'researcher',
    name: 'Researcher',
    as: 'a Researcher',
    brings: 'A paper, a question, a test or a method.',
    about: 'Every ship is read on a public leaderboard, and the texts and runs behind it are listed, so a result here can be checked by anyone. Bring a paper for us to read, a test the fleet should sit, or a way of reading what a small model has learned. We can also put a checkpoint at 300k, 1m, 9m, 21m or 50m into your lab to run locally.',
  },
  {
    key: 'startup',
    name: 'Startup',
    as: 'a Startup',
    brings: 'A team of one to ten people, building in Australia.',
    about: 'This side is for startups of one to ten people in Australia, not enterprises. The kernel gives a small team provenance and proof of identity from the first checkpoint, and we will approach each Australian startup hub to offer it to its cohort. Bring the product, the question or the compute need.',
  },
  {
    key: 'gpu',
    name: 'GPU provider',
    as: 'a GPU provider',
    brings: 'Hours on a card.',
    about: 'The first fifty-million-parameter ship took 140 minutes on one hired RTX 4090. Tell us what you have and when it is idle, and we will work out how a voyage reaches it.',
  },
  {
    key: 'corpus',
    name: 'Corpus provider',
    as: 'a Corpus provider',
    brings: 'Texts, with their papers.',
    about: 'Every text a ship reads is a row in a published list with its source. Bring writing you hold the rights to, or know to be free, and say where it came from, and it can become rows.',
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

/** The sizes a researcher can ask for a local checkpoint at. They are checkpoints from finished voyages, not a
 *  packaged release: the issue agrees the terms and the run card carries the exact command. */
export const RESEARCH_SIZES: readonly { preset: string; name: string; role: string; note: string }[] = [
  { preset: '300k', name: '400k', role: 'the Ned Kelly towing tank', note: 'the smallest class: many combinations, one reading each' },
  { preset: '9m', name: '7m', role: 'the Ned Kelly bodkin', note: 'the pilot for cards and copy' },
  { preset: '50m', name: '50m', role: 'Edith Cowan', note: 'the teacher: an age-appropriate course in AI, taught through the chat terminal' },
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
