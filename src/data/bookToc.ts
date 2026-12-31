// Structured catalogue for the dedicated /book page. What the book itself says (the pages, their titles, words,
// diagrams and footnotes, the parts and their epigraphs, the sample passages and the featured diagrams) comes from
// book-catalogue.json, which docs/writings/nothing-up-my-sleeve/epub/book_catalogue.py writes from the epub the site
// serves, every time publish_site.py publishes a version. (10 December: this file had been typed in by hand for v35
// and the page kept quoting v35, with three of its four diagrams gone, while the reader beside it served v39.)
// Only what is ours rather than the book's stays here: a line on each part and the three reading paths.
import catalogue from '@nothingup/book/book-catalogue.json';

export interface BookChapter {
  href: string;
  num?: number;
  title: string;
  words: number;
  diagrams?: number;
  footnotes?: number;
}

export interface BookPart {
  id: string;
  roman: string;
  title: string;
  href: string;
  epigraph: string;
  poet: string;
  summary: string;
  chapters: BookChapter[];
}

export interface ReadingPath {
  id: string;
  num: string;
  title: string;
  audience: string;
  minutes: number;
  summary: string;
  stops: { href: string; title: string }[];
}

export interface SampleExcerpt {
  id: string;
  label: string;
  chapter: string;
  href: string;
  epigraph?: string;
  paragraphs: string[];
}

export interface BookDiagram {
  src: string;
  chapter: string;
  href: string;
  title: string;
  caption: string;
}

type CataloguePage = {
  href: string;
  title: string;
  kind: string;
  words: number;
  diagrams: number;
  footnotes: number;
  num?: number;
};
const PAGES = catalogue.pages as CataloguePage[];

const chapter = (p: CataloguePage): BookChapter => ({
  href: p.href,
  ...(p.num ? { num: p.num } : {}),
  title: p.title,
  words: p.words,
  ...(p.diagrams ? { diagrams: p.diagrams } : {}),
  ...(p.footnotes ? { footnotes: p.footnotes } : {}),
});

/** The version the catalogue was read from (book.json names the version the site publishes; a test keeps them one). */
export const CATALOGUE_VERSION: string = catalogue.version;

export const BOOK_STATS = {
  ...catalogue.stats,
  readingHours: Math.max(1, Math.round(catalogue.stats.narrativeWords / 240 / 60)),
} as const;

export const FRONT_MATTER: BookChapter[] = PAGES.filter((p) => p.kind === 'front').map(chapter);

/** Ours, not the book's: a plain-English line on what each part covers, by its numeral. */
const PART_SUMMARIES: Record<string, string> = {
  I: 'Who gets to own a new technology of knowledge — from ancient temples to modern data centres — why we built Ned Kelly and Hargrave, and the five-article Charter.',
  II: 'How language models actually work from the inside out: turning words into numbers, remembering long documents, choosing between competing designs, and testing honesty.',
  III: 'The open factory that builds them: checkable passports, clean-licence books, the exact training steps for Ned Kelly and Hargrave, running in a browser tab, and building free on your own machine.',
  IV: 'What happens after initial training: teaching tool use and restraint, testing how models behave under pressure, mapping internal circuits, and measuring originality.',
  V: 'Who holds the wheel: independent oversight, recall policies, Apache-2.0 release, and an unvarnished bill for what Ned Kelly and Hargrave actually cost.',
};

export const BOOK_PARTS: BookPart[] = catalogue.parts.map((part) => {
  const start = PAGES.findIndex((p) => p.href === part.href);
  const chapters: BookChapter[] = [];
  for (const p of PAGES.slice(start + 1)) {
    if (p.kind !== 'chapter') break;
    chapters.push(chapter(p));
  }
  return {
    id: `part-${part.roman.toLowerCase()}`,
    roman: part.roman,
    title: part.title,
    href: part.href,
    epigraph: part.epigraph,
    poet: part.poet,
    summary: PART_SUMMARIES[part.roman] ?? '',
    chapters,
  };
});

export const WORKING_RECORD: BookChapter[] = PAGES.filter((p) => p.kind === 'record').map(chapter);

export const ALL_CHAPTERS: BookChapter[] = [
  ...FRONT_MATTER,
  ...BOOK_PARTS.flatMap((p) => [{ href: p.href, title: `Part ${p.roman} · ${p.title}`, words: 0 }, ...p.chapters]),
  ...WORKING_RECORD,
];

/** Approximate reading minutes at 240 words per minute (minimum 1 minute). */
export const readingMinutes = (words: number): number => Math.max(1, Math.round(words / 240));

/** A reading path's stops by chapter title; their hrefs and minutes come from the book as it stands. */
const path = (p: Omit<ReadingPath, 'stops' | 'minutes'> & { stops: string[] }): ReadingPath => {
  const stops = p.stops
    .map((titleOrHref) => PAGES.find((x) => x.title === titleOrHref || x.href === titleOrHref))
    .filter((x): x is CataloguePage => !!x);
  return {
    ...p,
    minutes: readingMinutes(stops.reduce((n, s) => n + s.words, 0)),
    stops: stops.map((s) => ({ href: s.href, title: s.title })),
  };
};

export const READING_PATHS: ReadingPath[] = [
  path({
    id: 'argument',
    num: 'I',
    title: 'The Argument',
    audience: 'For policy, founders & curious readers',
    summary: 'Why a handful of labs cannot own the bottom layer of truth, what the Charter commits us to, and why every trick has to stay visible.',
    stops: ['Who Owned the Fire', 'The Charter', 'Nothing Up My Sleeve'],
  }),
  path({
    id: 'machine',
    num: 'II',
    title: 'The Machine',
    audience: 'For researchers & engineers',
    summary: 'Transformers from first principles, how modern models handle long memory, hybrid designs that do more with less, and the circuits inside.',
    stops: ["Indra's Net", 'The Long Watch', 'Dead Reckoning', 'Beyond the Single Lane', 'Circuits'],
  }),
  path({
    id: 'build',
    num: 'III',
    title: 'The Build',
    audience: 'For builders & students',
    summary: 'From the checkable passport and running Ned Kelly offline in a browser tab to training your own model locally and how recall works.',
    stops: ['The Passport', 'Build One in a Tab', 'Build One on Your Machine', 'The Liberty Machine', 'The Kill Switch'],
  }),
];

export const SAMPLE_EXCERPTS: SampleExcerpt[] = catalogue.samples.map((s) => ({
  id: s.id,
  label: s.label,
  chapter: s.chapter,
  href: s.href,
  ...(s.epigraph ? { epigraph: s.epigraph } : {}),
  paragraphs: s.paragraphs,
}));

export const BOOK_DIAGRAMS: BookDiagram[] = catalogue.diagrams.map((d) => ({
  src: d.src,
  chapter: d.chapter,
  href: d.href,
  title: d.title,
  caption: d.caption,
}));
