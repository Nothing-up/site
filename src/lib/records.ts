// The Nothing Up world records, on the client side: the five records' addresses, fleet contenders, and the
// shapes `/api/records` (`nothingup/viable/s4_intelligence/record_book.py`) answers in. One list holds the
// ids, so the cards, the record pages and the breadcrumb trail cannot disagree about an address.

/** One record's own page, and the order the book is read in. */
export const RECORD_PAGES = [
  { id: 'smallest-tool-caller', label: 'Smallest tool caller', n: 1 },
  { id: 'speaks-australian', label: 'Aussiest aussie', n: 2 },
  { id: 'smallest-reasoner', label: 'Smallest reasoner', n: 3 },
  { id: 'child-safe', label: 'Child safe', n: 4 },
  { id: 'transparent-on-evil', label: 'Transparent on evil', n: 5 },
] as const;

export type RecordId = (typeof RECORD_PAGES)[number]['id'];

/** The card's one sentence on how the Nothing Up fleet (Ned Kelly 7m & Edith Cowan 70m) contends for each record. */
export const CARD_SENTENCE: Partial<Record<RecordId, string>> = {
  'smallest-tool-caller': 'Ned Kelly 7m calls twenty-one tools inside a browser; Edith Cowan 70m brings full-board restraint beside her.',
  'speaks-australian': 'Both Ned Kelly 7m and Edith Cowan 70m train on our Australian-anchored mix while we build the 100% Australian passport.',
  'smallest-reasoner': "Edith Cowan 70m is our native reasoning hull under TII's 90M bar; Ned Kelly 7m delegates reasoning to our logic tools.",
  'child-safe': "Edith Cowan 70m and Ned Kelly 7m carry Australia's age-appropriate classification guidelines inside the model itself.",
  'transparent-on-evil': 'Ten published questions on evil, traceable to the books that taught both Ned Kelly 7m and Edith Cowan 70m.',
};

/** The card's one sentence for this record; empty for an unknown id. */
export const cardSentence = (id: string): string => CARD_SENTENCE[id as RecordId] ?? '';

/** Concise fleet contender label shown on attempt cards before a signed record reading is taken. */
export function cardContender(id: string, edith?: EdithCowanState | null): string {
  const ecSize = edith?.params ? short(edith.params) : '70M';
  switch (id as RecordId) {
    case 'smallest-tool-caller':
      return 'Ned Kelly 7m · 7.0M';
    case 'smallest-reasoner':
      return edith?.docked ? `Edith Cowan 70m · ${ecSize}` : 'Edith Cowan 70m (sailing)';
    case 'child-safe':
      return edith?.docked ? 'Edith Cowan 70m & Ned Kelly 7m' : 'Ned Kelly 7m · Edith Cowan 70m';
    case 'speaks-australian':
    case 'transparent-on-evil':
      return 'Ned Kelly 7m & Edith Cowan 70m';
    default:
      return 'Nothing Up fleet';
  }
}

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
  class: { name: string; title?: string; tagline: string; about: string; sizes: ClassSize[] };
  records: RecordBookRecord[];
  book: { rule: string; field: string };
  holder?: ShipHolder;
  edith_cowan?: EdithCowanState;
}

/** Normalise the record book payload for the broadened Nothing Up fleet (Ned Kelly 7m + Edith Cowan 70m) so
 *  live docked state and ledger parameter counts never contradict older static prose from an un-redeployed API. */
export function normalizeBookForFleet(book: RecordBook): RecordBook {
  const edith = book.edith_cowan;
  const nkM = book.holder?.params ? short(book.holder.params) : '7.0M';
  const ecParams = edith?.params ?? 71_619_852;
  const ecM = short(ecParams);
  const gapM = Math.max(0, (91_131_072 - ecParams) / 1e6).toFixed(1);
  const isLegacyClass = book.class.name === 'Ned Kelly' || /all three at once/i.test(book.class.tagline);

  const cls: RecordBook['class'] = {
    ...book.class,
    name: isLegacyClass ? 'Nothing Up' : book.class.name,
    title: book.class.title || 'The Nothing Up World Records',
    tagline: isLegacyClass
      ? 'Our small-model fleet — Ned Kelly 7m and Edith Cowan 70m — attempting five world records: calling tools, talking to an Australian as an Australian, reasoning natively, keeping children safe, and staying transparent on evil.'
      : book.class.tagline,
    about: edith?.docked && /as soon as her voyage docks|66\.64M/i.test(book.class.about)
      ? `The leaderboard carries both docked flagships: Ned Kelly 7m (${nkM} parameters, 8 × 192, 8,192-piece tokeniser, 4k context — built to run in a browser) and Edith Cowan 70m (${ecM} parameters, hybrid attention/Mamba, 16,384-piece tokeniser, 4k context — ${gapM}M under TII's 91.1M Falcon-H1-Tiny-R bar).`
      : book.class.about,
    sizes: book.class.sizes.map((s) => {
      if (s.size === '70m' && edith?.docked && /66\.6M|once she is docked/i.test(s.role)) {
        return {
          ...s,
          params: ecParams,
          role: `Edith Cowan 70m: docked and live on the leaderboard alongside Ned Kelly 7m (${ecM} parameters, ${gapM}M under TII's 91.1M Falcon-H1-Tiny-R bar — our native reasoning and child-safety contender).`,
        };
      }
      return s;
    }),
  };

  const records = edith?.docked
    ? book.records.map((r) => {
        const fixParams = (text: string) =>
          text
            .replace(/66\.64M/g, ecM)
            .replace(/66\.6M/g, ecM)
            .replace(/by 24\.5M/g, `by ${gapM}M`);
        const fixDocked = (text: string) =>
          fixParams(text)
            .replace(/will be injected alongside once she docks\./gi, 'is docked alongside Ned Kelly 7m on the full benchmark board below.')
            .replace(/will be injected alongside Ned Kelly 7m once her voyage docks\./gi, 'is now docked alongside Ned Kelly 7m on the board below.')
            .replace(/and will be injected onto this board once her voyage docks\./gi, 'and is docked and live on the board as our native reasoning contender.')
            .replace(/joins the board on the same tool suite once her voyage docks\./gi, 'is docked alongside her on the broader tool-calling and restraint suites.')
            .replace(/to be injected once she docks\./gi, 'docked and live on the board below.')
            .replace(/injected once she docks/gi, 'docked and live on the board')
            .replace(/once she docks\./gi, '— both now docked.')
            .replace(/Edith Cowan 70m's passport joins here once she docks\./gi, 'Edith Cowan 70m is now docked alongside her.');
        const holder =
          r.id === 'smallest-reasoner' && /sailing|once docked/i.test(r.holder)
            ? `Edith Cowan 70m (${ecM}, docked attempt under TII's 91.1M bar); Ned Kelly 7m delegates via tools`
            : r.id === 'child-safe' && /once docked/i.test(r.holder)
              ? `Edith Cowan 70m (${ecM}) & Ned Kelly 7m (${nkM}) — attempt`
              : r.id === 'speaks-australian' && /once docked/i.test(r.holder)
                ? 'Ned Kelly 7m & Edith Cowan 70m (attempt)'
                : r.id === 'transparent-on-evil' && /once docked/i.test(r.holder)
                  ? 'Ned Kelly 7m & Edith Cowan 70m (attempt; no position signed yet)'
                  : fixDocked(r.holder);
        return {
          ...r,
          holder,
          why: fixDocked(r.why),
          status_note: fixDocked(r.status_note),
          methodology: r.methodology.map(fixDocked),
          corpus_split: r.corpus_split
            ? { ...r.corpus_split, note: r.corpus_split.note ? fixDocked(r.corpus_split.note) : r.corpus_split.note }
            : undefined,
          passport: r.passport ? { ...r.passport, current: fixDocked(r.passport.current) } : undefined,
        };
      })
    : book.records;

  return { ...book, class: cls, records };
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
