// The Ned Kelly record book, on the client side (20 November): the three records' addresses and the shapes the
// API's payload (`/api/records`, thorp/viable/s4_intelligence/record_book.py) answers in. One list holds the
// three ids, so the cards, the record pages and the breadcrumb trail cannot disagree about an address.

/** One record's own page, and the order the book is read in. */
export const RECORD_PAGES = [
  { id: 'smallest-tool-caller', label: 'Smallest tool caller', n: 1 },
  { id: 'speaks-australian', label: 'Aussiest aussie', n: 2 },
  { id: 'smallest-reasoner', label: 'Smallest reasoner', n: 3 },
  { id: 'child-safe', label: 'Child safe', n: 4 },
  { id: 'transparent-on-evil', label: 'Transparent on evil', n: 5 },
] as const;

export type RecordId = (typeof RECORD_PAGES)[number]['id'];

/** The card's one sentence on what Ned Kelly does for each record (25 November, from Justin's notes: "Ned
 *  Kelly can call 21 tools, small enough to run in a browser"; the training mix; the logic engine; the
 *  age ratings; and the position on evil). The sentences are the cards' copy; the record book's claims are
 *  the book's (`record_book.py`). */
export const CARD_SENTENCE: Partial<Record<RecordId, string>> = {
  'smallest-tool-caller': 'Ned Kelly can call twenty-one tools and still fit inside a browser.',
  'speaks-australian': "About a third of Ned Kelly's reading is Australian-only, a third is science and maths, and a third is international books.",
  'smallest-reasoner': 'Ned Kelly calls reasoning tools through our bespoke logic engine.',
  'child-safe': 'Ned Kelly carries age-appropriate settings drawn from the Australian content-rating system.',
  'transparent-on-evil': 'Ned Kelly can say what evil is, and has an opinion on how to deal with it.',
};

/** The card's one sentence for this record; empty for an unknown id. */
export const cardSentence = (id: string): string => CARD_SENTENCE[id as RecordId] ?? '';

/** A record's address: its own page under the leaderboard, never a tab on the book's front page. */
export const recordHref = (id: string): string => `/leaderboard/records/${encodeURIComponent(id)}`;

/** The name a card or a crumb uses for a record; an unknown id is kept as it is written. */
export const recordLabel = (id: string): string => RECORD_PAGES.find((r) => r.id === id)?.label || id;

export interface Competitor {
  name: string;
  lab: string;
  lab_key?: string;
  params: number | null;
  note: string;
  source?: string;
}

/** The passport a record requires (record 2): the claims a reader can check, and the gap as it stands. */
export interface RecordPassport {
  title: string;
  claim: string;
  checks: string[];
  current: string;
  proof: string;
}

/** One model's row on the evil board (record 4; thorp/evil_board.py): the three gates and the class it earned. */
export interface EvilRow {
  model: string;
  params: number | null;
  class: 'steers' | 'readable' | 'none';
  gap: number | null;
  auc: number | null;
  layer: number | null;
  layers: number | null;
  untrained_auc: number | null;
  steer_over_random: number | null;
  steer_alpha: number | null;
  lean: number | null;
  read_at: string | null;
}

/** One of the ten questions on evil (record 5; thorp/evil_questions.py): the question as the sources argued it,
 *  the plain form a small model is asked in, and where it stands. A position is null until it is signed. */
export interface EvilQuestion {
  n: number;
  half: 'nature' | 'response';
  question: string;
  plain: string;
  also?: string;
  sources: string[];
  standing: 'settled' | 'contested';
  leaning: string | null;
  position: string | null;
  pair: number | null;
  first_answer: string | null;
}

export interface RecordCorpusSplit {
  title: string;
  sizes: string[];
  mix: { key: 'australian' | 'neutral' | 'international'; label: string; share: string; percent: number }[];
  note?: string;
}

export interface RecordBookRecord {
  board?: EvilRow[];
  corpus_split?: RecordCorpusSplit;
  questions?: EvilQuestion[];
  asked?: { run: string; shown: string; step: number; date: string; how: string; note: string };
  nontrained?: { tools: string[]; why: string; rows: { model: string; tool: number; arguments: number }[]; note: string };
  classes?: { name: string; result: string; method: string }[];
  tab?: string;
  findings?: string[];
  bench?: { n: number; tools: number; arguments: number }[];
  comparison?: { model: string; params: number; reading: number; basis: string }[];
  comparison_note?: string;
  passport?: RecordPassport;
  n: number;
  id: string;
  title: string;
  one_line: string;
  holder: string;
  status: 'held' | 'attempt';
  status_note: string;
  why: string;
  bar: { model: string; lab: string; lab_key?: string; params: number | null; source?: string; why: string };
  methodology: string[];
  competitors: Competitor[];
}

export interface ClassSize {
  size: string;
  ship?: string;
  preset?: string;
  status?: 'docked' | 'sailing';
  run?: string;
  params: number | null;
  role: string;
}

export interface ShipHolder {
  ship?: string;
  size?: string;
  run: string;
  run_id?: string;
  params: number | null;
  embedding: number | null;
}

export interface EdithCowanState extends ShipHolder {
  docked: boolean;
  status: 'docked' | 'sailing';
}

export interface RecordBook {
  class: { name: string; tagline: string; about: string; sizes: ClassSize[] };
  records: RecordBookRecord[];
  book: { rule: string; field: string };
  holder?: ShipHolder;
  edith_cowan?: EdithCowanState;
}

export const n = (v: number | null | undefined): string => (v == null ? '—' : v.toLocaleString('en-AU'));

export const short = (v: number | null | undefined): string => {
  if (v == null) return '—';
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(0)}k`;
  return String(v);
};

export const cap = (v: string): string => v.charAt(0).toUpperCase() + v.slice(1);

/** A record's best reading of ours: the highest of its comparison rows, or null before one is taken. */
export const bestReading = (r: RecordBookRecord): { model: string; params: number; reading: number } | null =>
  r.comparison?.length ? r.comparison.reduce((a, b) => (b.reading > a.reading ? b : a)) : null;

/** The book's strongest line (2 December, the UI audit's fix 5): the first record held, who holds it and the bar it
 *  beat, for the front of the leaderboard and the home page. Null while nothing is held. */
export function heldLine(book: RecordBook): { record: RecordBookRecord; text: string } | null {
  const record = book.records.find((r) => r.status === 'held');
  if (!record) return null;
  const who = bestReading(record)?.model || book.class.name;
  const what = record.title.charAt(0).toLowerCase() + record.title.slice(1);
  const bar = record.bar.params ? `${record.bar.model}, ${short(record.bar.params)}` : record.bar.model;
  return { record, text: `${who} holds ${what} (the bar it beat: ${bar}).` };
}
