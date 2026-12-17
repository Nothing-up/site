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

// Ned Kelly is the 100M flagship from 18 December 2026 (Justin: the 100M "will be our flagship and it will be called the
// Ned Kelly"); the old Ned Kelly class, the 400k and the 7m, is retired from the site, and the records move to her.
// She is in pre-training, so she holds nothing yet, and at 103.1M she is too large for the two "smallest" records.
export const NED_KELLY = 'Ned Kelly 100M';
export const NED_KELLY_PARAMS = 103_093_157;

/** The card's one sentence on how the Nothing Up fleet (Ned Kelly 100M & Edith Cowan 70M) contends for each record. */
export const CARD_SENTENCE: Partial<Record<RecordId, string>> = {
  'smallest-tool-caller': 'Ned Kelly 100M is built to call MCP tools, but at 103.1M she is larger than Needle 1: no ship of ours holds this one now.',
  'speaks-australian': 'Ned Kelly 100M and Edith Cowan 70M train on our Australian-anchored mix while we build the 100% Australian passport.',
  'smallest-reasoner': "Edith Cowan 70M is our native reasoning hull under TII's 90M bar; Ned Kelly 100M is over it.",
  'child-safe': "Edith Cowan 70M carries Australia's age-appropriate classification guidelines inside the model; Ned Kelly 100M is to be read on them once she docks.",
  'transparent-on-evil': 'Ten published questions on evil, to be answered by Ned Kelly 100M and Edith Cowan 70M; no position is signed yet.',
};

/** The card's one sentence for this record; empty for an unknown id. */
export const cardSentence = (id: string): string => CARD_SENTENCE[id as RecordId] ?? '';

/** Concise fleet contender label shown on attempt cards before a signed record reading is taken. */
export function cardContender(id: string, edith?: EdithCowanState | null): string {
  const ecSize = edith?.params ? short(edith.params) : '70M';
  switch (id as RecordId) {
    case 'smallest-tool-caller':
      return 'open · no ship of ours under the bar';
    case 'smallest-reasoner':
      return edith?.docked ? `Edith Cowan 70M · ${ecSize}` : 'Edith Cowan 70M (sailing)';
    case 'child-safe':
    case 'speaks-australian':
    case 'transparent-on-evil':
      return `${NED_KELLY} & Edith Cowan 70M`;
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

  return retireOldNedKelly({ ...book, class: cls, records });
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

// ---- the old Ned Kelly class, retired (18 December 2026) ------------------------------------------------------------
// The book the API serves (nothingup-engine record_book.py) still carries the 7m's readings. Until it is rewritten,
// the site takes them out here rather than letting the name Ned Kelly, now the 100M's, carry the 7m's results.

const OLD_SHIP = /ned kelly 7m|ned kelly 400k|\b(?:7m|9m|6m|400k|300k)@|\(7\.0M\)|\b7m model\b/i;
const OLD_SIZES = new Set(['7m', '9m', '6m', '400k', '300k', '1m']);

/** The sentences of a passage that don't speak of the retired ships. */
function withoutOld(text: string): string {
  if (!text || !OLD_SHIP.test(text)) return text;
  return text.split(/(?<=[.;])\s+/).filter((sentence) => !OLD_SHIP.test(sentence)).join(' ').trim();
}

/** The same for a class book of a smaller shape (the lab page's `class_book`): its class and records, retired. */
export function retireInClassBook<T extends { class: { sizes: { size: string }[] }; records: { id: string; holder: string }[] }>(b: T): T {
  return retireOldNedKelly(b as unknown as RecordBook) as unknown as T;
}

function retireOldNedKelly(book: RecordBook): RecordBook {
  const edith = book.edith_cowan;
  const ecM = short(edith?.params ?? 71_619_852);
  const nkM = short(NED_KELLY_PARAMS);
  const holders: Record<string, string> = {
    'smallest-tool-caller': `Open: no current Nothing Up ship is under Needle 1's 26.0M (${NED_KELLY} is ${nkM})`,
    'speaks-australian': `${NED_KELLY} & Edith Cowan 70M (attempt)`,
    'smallest-reasoner': `Edith Cowan 70M (${ecM}, attempt under TII's 91.1M bar); ${NED_KELLY} (${nkM}) is over the bar`,
    'child-safe': `Edith Cowan 70M (${ecM}) & ${NED_KELLY} (${nkM}) — attempt`,
    'transparent-on-evil': `${NED_KELLY} & Edith Cowan 70M (attempt; no position signed yet)`,
  };
  const records = book.records.map((r) => {
    const passport = r.passport
      ? {
          ...r.passport,
          current: withoutOld(
            r.passport.current.replace(/Both Ned Kelly 7m \([^)]*\) and docked Edith Cowan 70m seal/i, 'Docked Edith Cowan 70m seals'),
          ),
        }
      : undefined;
    const corpus_split = r.corpus_split
      ? {
          ...r.corpus_split,
          title: r.corpus_split.title.replace(/Ned Kelly 7m and Edith Cowan 70m/i, `${NED_KELLY} and Edith Cowan 70M`),
          sizes: [...r.corpus_split.sizes.filter((x) => !OLD_SIZES.has(x)), ...(r.corpus_split.sizes.includes('100m') ? [] : ['100m'])],
          note: r.corpus_split.note ? withoutOld(r.corpus_split.note) : r.corpus_split.note,
        }
      : undefined;
    const retiredAnswers = !!r.asked && OLD_SIZES.has(r.asked.shown);
    return {
      ...r,
      // the one record the 7m held: open again until a ship of ours under the bar takes a signed reading
      status: r.id === 'smallest-tool-caller' ? ('attempt' as const) : r.status,
      holder: holders[r.id] ?? withoutOld(r.holder),
      one_line: r.id === 'smallest-tool-caller'
        ? `Needle 1 (26.0M) got one tool right in our test and could not manage a second. ${NED_KELLY} is built to call MCP tools, but at ${nkM} she is too large to take this record.`
        : withoutOld(r.one_line),
      why: withoutOld(r.why ?? ''),
      status_note: withoutOld(r.status_note),
      methodology: (r.methodology ?? []).map(withoutOld).filter(Boolean),
      comparison: r.comparison?.filter((c) => !OLD_SHIP.test(c.model) && !/^ned kelly (7m|400k)$/i.test(c.model)),
      passport,
      corpus_split,
      asked: retiredAnswers ? undefined : r.asked,
      questions: retiredAnswers ? r.questions?.map((q) => ({ ...q, first_answer: null })) : r.questions,
    };
  });
  return {
    ...book,
    class: {
      ...book.class,
      tagline: `Our fleet — ${NED_KELLY}, the flagship, and Edith Cowan 70M — attempting five world records: calling tools, talking to an Australian as an Australian, reasoning natively, keeping children safe, and staying transparent on evil.`,
      about: `The leaderboard carries the flagship, ${NED_KELLY} (${nkM} parameters, 4k context, built to call MCP tools; in pre-training, so no readings yet), and Edith Cowan 70M (${ecM} parameters, hybrid attention/Mamba, 16,384-piece tokeniser, 4k context).`,
      sizes: [
        { size: '100m', ship: 'Ned Kelly', status: 'sailing', params: NED_KELLY_PARAMS, role: `${NED_KELLY}: the flagship, built to call MCP tools. In pre-training, so she has no record readings yet.` },
        ...book.class.sizes
          .filter((x) => !OLD_SIZES.has(x.size) && !(x.ship === 'Ned Kelly' && x.size !== '100m'))
          .map((x) => ({ ...x, role: x.role.replace(/ alongside Ned Kelly 7m/i, ` alongside ${NED_KELLY}`) })),
      ],
    },
    holder: { ship: 'Ned Kelly', size: '100M', run: 'in pre-training', params: NED_KELLY_PARAMS, embedding: null },
    records,
  };
}
