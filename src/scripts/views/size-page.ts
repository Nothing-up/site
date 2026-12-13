// One size's page (UI.md "Model pages"), as a controller over the size island's shell: the four tabs
// (overview, charters, training, scoring) and their sub-views. The chart libraries
// are imported inside the drawers that draw them, so the server-rendered shell stays free of ECharts.

import { big, esc, fmt, fmtBytes, get, postJSON, signed } from '../../lib/format';
import { alertCls, btnCls, cardCls, emptyCls, pillCls, selectCls, toggleCls } from '../../lib/ui';
import { CLASS_ALIASES, modelHash, route, shipHash, slugOf } from '../router';
import { SIZE_KEY, sizeName } from '../../lib/format';
import type { Route } from '../router';
import type { components } from '../../types/api.gen';
import type { ChartLayout, ChartShape, ChartTrace } from '../../lib/charts';
import { renderHand, miniHand } from '../../lib/cards';
import { fs, tint, tok } from '../../lib/tokens';
import { minicards } from './leaderboard';
import { ASK_QUESTIONS, chose, hopeRank, lookingFor, showPiece } from './ask';
import type { AskQuestion } from './ask';
import { mathsIndex, mathsTable } from './maths';
import { MOVE_LABEL, fmtTok, fallText, hms, TRAIT_LABEL, firstAt, lastOf, statusPill, STAR_LABEL, scaffoldBar, starHeadline, familyBar, cardArt, causeCell } from './helpers';

export type SizeLadder = components['schemas']['LadderResponse'];

export interface SizeRung {
  preset: string;
  name: string;
  role?: string | null;
  shown?: string | null;
  job?: string | null;
  kind?: string | null;
  overview?: string | null;
  layers?: number | null;
  width?: number | null;
  heads?: number | null;
  total?: number | null;
  non_embedding?: number | null;
  where?: string | null;
  scored?: string | null;
  status?: string | null;
  metrics?: [string, string, string][] | null;
  [key: string]: unknown;
}

export interface SizeRun {
  run_id?: string | null;
  name?: string | null;
  run?: string | null;
  ship?: string | null;
  ship_key?: string | null;
  preset?: string | null;
  sop?: string | number | null;
  voyage?: string | null;
  status?: string | null;
  hardware?: string | null;
  ft_en?: number | null;
  bpb_en?: number | null;
  recipe?: string | null;
  passes?: number | null;
  seed?: number | null;
  split?: Record<string, number | null | undefined>;
  laws?: Record<string, number | null | undefined>;
  ref?: Record<string, number | null | undefined>;
  [key: string]: unknown;
}

interface ExternalReading {
  set?: string;
  model?: string;
  bpb_mean_en?: number | null;
}

interface SelectionCandidate {
  name?: string | null;
  run?: string | null;
  run_id?: string | null;
}

interface CardPeak {
  value?: number | null;
  run?: string | null;
  step?: number | null;
}

interface ClassCardItem {
  name: string;
  threshold: number;
  held: boolean;
  lit: boolean;
  held_by: string[];
  lit_by: string[];
  best?: CardPeak | null;
  end_best?: CardPeak | null;
  now?: { value?: number | null } | null;
  median?: { value?: number | null; held: boolean; of: number } | null;
}

interface ClassCauseSummary {
  finished_range?: [number, number] | null;
  median?: number | null;
  noise?: number;
  chains?: boolean;
  best?: { value: number; run: string; step: number } | null;
}

interface ClassCardsPayload {
  read: number;
  voyages: number;
  held: number;
  touched: number;
  median_held?: number | null;
  cards: ClassCardItem[];
  cause?: ClassCauseSummary | null;
}

interface DeckCard {
  key: string;
  name: string;
  stage: string;
  cost: number;
  rarity: string;
  constellation: string;
  scansion?: string | null;
  ability: string;
  fragility?: string | null;
  charted: boolean;
  played: number;
  voyages_read: number;
  ogden_played: number;
  ogden_read: number;
  first_tokens_median?: number | null;
  usual_layer?: number | null;
  best?: number | null;
  mark?: number | null;
  best_voyage?: string | null;
  on: string[];
}

interface DeckScansion {
  key: string;
  name: string;
  about: string;
}

interface DeckConstellation {
  key: string;
  suit: string;
  name: string;
  about: string;
}

interface ClassDeckPayload {
  class: string;
  voyages: number;
  read: number;
  cards: DeckCard[];
  scansions?: DeckScansion[] | null;
  constellations: DeckConstellation[];
}

interface LogicGain {
  gain: number;
  lo?: number | null;
  hi?: number | null;
  chained?: number;
  items?: number;
}

interface LogicDeckEntry {
  relation: string;
  about: string;
  items: number;
  example?: { prompt: string; idea: string; rival: string } | null;
}

interface LogicVoyageRow {
  voyage: string;
  deck: number;
  gains: Record<string, LogicGain | undefined>;
}

interface LogicRefRow {
  model: string;
  deck: number;
  gains: Record<string, LogicGain | undefined>;
}

interface ClassLogicPayload {
  bar: string;
  mark: number;
  relations: string[];
  deck: LogicDeckEntry[];
  voyages: LogicVoyageRow[];
  references: LogicRefRow[];
}

interface LogicRelationBarRow {
  voyage?: string;
  model?: string;
  params?: number | null;
  deck: number;
  gain?: LogicGain | null;
}

interface LogicItemResult {
  item?: string;
  both: number;
  first: number;
  second: number;
  one_hop?: number;
  chained: boolean;
}

interface LogicRelationPayload {
  title: string;
  items: number;
  asks: string;
  steps: string[];
  built: string;
  hard: string;
  mark: number;
  bar: string;
  relations: string[];
  item: { variant: string; about: string; prompt: string; bridge: string; distractor: string; idea: string; rival: string }[];
  examples: { prompt: string; idea: string }[];
  cards: { name: string; suit: string; why: string }[];
  knockout?: { model: string; baseline: number; drops: { condition: string; drop: number }[] } | null;
  voyages: LogicRelationBarRow[];
  references: LogicRelationBarRow[];
  per_item: { voyage: string; deck: number; step: number; items: LogicItemResult[] }[];
  readers: string[];
  all_items: { item: string; prompt: string; bridge: string; distractor: string; idea: string; rival: string; results: Record<string, LogicItemResult | undefined> }[];
}

interface StarPoint {
  n: number;
  role: string;
  qwen: number | null;
  ours: number | null;
}

interface StarPointsPayload {
  points?: StarPoint[];
}

interface VerdictGoal {
  id: string;
  text: string;
  status?: string | null;
  params?: string[];
  words?: string | null;
}

interface VerdictPoint {
  raw?: number | null;
  ratio?: number | null;
}

interface VerdictVoyage {
  name: string;
  status: string;
  verdict: string;
  why?: string | null;
  done?: number | null;
  minutes?: number | null;
  cost?: number | null;
  control?: string | null;
  started?: string | null;
  cleared?: string[];
  read?: string[];
  changed?: string[];
  question?: string | null;
  goal?: VerdictGoal | null;
  points: Record<string, VerdictPoint | undefined>;
}

interface VerdictCharterRow {
  key: string;
  name: string;
  group: string;
  state?: string | null;
  value?: string | null;
}

interface SizeVerdictPayload {
  voyages?: VerdictVoyage[];
  tally?: Record<string, number>;
  charter: { states?: Record<string, number>; rows: VerdictCharterRow[] };
  best?: { name: string; tomes: number; cleared: number; read: number } | null;
  mark?: number | null;
  below?: string | null;
  spent?: number | null;
  spread: number;
  names: Record<string, string>;
  groups: Record<string, string>;
}

type ScorecardSeriesKey = 'ours' | 'qwen' | 'peer';

interface ScorecardPoint {
  group: string;
  name: string;
  why: string;
  unit: string;
  mark: number | null;
  kind?: string;
  chance?: number | null;
  when?: string | null;
  from?: string | null;
  source?: string | null;
  ours: number | null;
  qwen: number | null;
  peer: number | null;
  raw: Record<ScorecardSeriesKey, number | null>;
}

interface ScorecardPayload {
  points?: ScorecardPoint[];
  runs?: number | null;
  voyage?: string | null;
  below?: string | null;
  refs: { qwen: string; peer: string };
}

interface WatchClock {
  train_s?: number | null;
  read_s?: number | null;
  other_s?: number | null;
  dph?: number | null;
  spent?: number | null;
  projected?: number | null;
}

interface WatchStage {
  phase: string;
  name: string;
  passes?: number;
  library?: string | null;
  lr?: string | number | null;
}

interface WatchDrawnCard {
  card: string;
  tokens: number | null;
  layer?: number | null;
}

interface WatchOtherSeries {
  name: string;
  points: [number, number][];
}

interface WatchPayload {
  voyage?: {
    name: string;
    status: string;
    model?: { preset?: string; positions?: string | number } | null;
    lr?: string | number | null;
    fitout?: { key: string; variation?: string | null } | null;
  } | null;
  where: {
    step: number;
    total_steps?: number | null;
    tokens: number;
    tokens_total?: number | null;
    pass?: number | null;
    passes: number;
    tokens_per_s?: number | null;
    elapsed_s?: number | null;
    eta_s?: number | null;
    last_reading_s_ago?: number | null;
  };
  clock?: WatchClock | null;
  stages: WatchStage[];
  post: WatchStage[];
  scaffold?: unknown;
  drawn: WatchDrawnCard[];
  series: Record<string, [number, number][] | undefined>;
  others?: WatchOtherSeries[];
  log: string[];
}

interface DepthShape {
  layers: number;
  run?: string | null;
  status?: string | null;
  cards: Record<string, number[] | undefined>;
}

interface DepthPayload {
  shapes?: Record<string, DepthShape>;
}

interface RungCurve {
  name?: string | null;
  run?: string | null;
  run_id?: string | null;
  ship?: string | null;
  steps: number[];
  loss: number[];
}

interface DiscoveryTrickShip {
  preset: string;
  performed_at?: number | null;
}

interface DiscoveryTrick {
  key: string;
  ships: DiscoveryTrickShip[];
}

interface KnownTrick {
  waypoint: string;
  taught?: boolean;
  fleet?: string | null;
}

interface DiscoveryWaypoint {
  key: string;
  name: string;
}

interface KnownHead {
  name: string;
  family: string;
  expected_from?: string | null;
  expected_why?: string | null;
  star?: string | null;
}

interface DiscoveryStarShip {
  preset: string;
  steps_to_lit?: number | null;
  shared_steps_to_lit?: number | null;
  best?: number | null;
}

interface DiscoveryStar {
  key: string;
  threshold: number;
  ships: DiscoveryStarShip[];
}

interface DiscoveriesPayload {
  tricks?: DiscoveryTrick[];
  known_tricks?: KnownTrick[];
  waypoints?: DiscoveryWaypoint[];
  known_heads?: KnownHead[];
  stars?: DiscoveryStar[];
}

interface CoverageRow {
  key: string;
  name: string;
  total: number;
  here: number;
  inherited: number;
  open: number;
}

interface StepValueSeries {
  step: number[];
  value: number[];
}

interface WaypointHand {
  step: number;
  real?: (number | null)[][];
  random?: (number | null)[][];
}

interface TraitSeries {
  best?: StepValueSeries | null;
  floor_bow?: StepValueSeries | null;
  floor_init?: StepValueSeries | null;
}

interface WaypointRun {
  run_id: string;
  name: string;
  ship?: string | null;
  status?: string | null;
  hands?: WaypointHand[];
  nevermore: Record<string, StepValueSeries | undefined>;
  traits: Record<string, TraitSeries | undefined>;
}

interface WaypointsPayload {
  runs: WaypointRun[];
  natural_book?: string;
  nevermore_threshold: number;
  trait_found: number;
  trait_margin: number;
  core_traits: string[];
}

interface ClassScorePayload {
  ship?: string | null;
  ship_key?: string | null;
  version?: string | null;
  chaining?: number | null;
  crowned?: string | null;
  crowned_chaining?: number | null;
  held?: number | null;
  cards?: Record<string, boolean> | null;
  cause?: number | null;
  census?: { written?: boolean; held?: number | null; variation?: string | null } | null;
}

interface TomeBook {
  book_id: string;
  title: string;
  author: string;
  released: string;
  bytes: number;
}

interface TomesPayload {
  books?: TomeBook[];
  scores?: Record<string, Record<string, number | null | undefined>>;
}

interface SubjectReading {
  voyage: string;
  value: number | null;
  score?: number | null;
  step?: number | null;
  passed?: boolean;
  series?: [number, number][];
}

interface SubjectTest {
  name: string;
  about: string;
  mine: boolean;
  goal_class?: string | null;
  threshold: number;
  readings: SubjectReading[];
}

interface ClassSubjectsPayload {
  voyages: string[];
  subjects: Record<string, { about: string; tests: SubjectTest[] } | undefined>;
}

interface VersusRow {
  key: string;
  name: string;
  group: string;
  whose?: string | null;
  unit: string;
  about: string;
  note?: string | null;
  noise?: boolean;
  mine: number | null;
  ref: number | null;
  share: number | null;
}

interface ClassVersusPayload {
  voyage?: string | null;
  voyages: string[];
  ref: string;
  refs: string[];
  status?: string | null;
  step?: number | null;
  total_steps?: number | null;
  closer: string[];
  further: string[];
  rows: VersusRow[];
}

interface ShapesVoyage {
  voyage: string;
  series: Record<string, [number, number][] | undefined>;
  truth: Record<string, number | undefined>;
  mass: Record<string, number | undefined>;
}

interface ClassShapesPayload {
  voyages: ShapesVoyage[];
  fine: string[];
  about: Record<string, string | undefined>;
}

interface AskQuestionItem extends AskQuestion {
  rival?: string | null;
}

interface ClassBestEntry {
  name?: string | null;
  ship?: string | null;
  ship_key?: string | null;
  run?: string | null;
  runs: string[];
  sailings: number;
  objective?: { label: string; value: number } | null;
  chaining_lift?: number | null;
  why: string;
}

interface ClassBestPayload {
  best?: ClassBestEntry | null;
  voyages: { name: string }[];
}

interface ClassQuestionsPayload {
  words_back: number;
  questions: AskQuestionItem[];
  logic?: AskQuestionItem[];
}

interface GuessItem {
  word: string;
  p: number;
  continues?: boolean;
  of?: string;
  piece?: boolean | string;
  tag?: string | null;
  coarse?: string | null;
}

interface LookingForItem {
  tag: string;
  share: number;
  about?: string | null;
}

interface GuessesPayload {
  run: string;
  step: number;
  seconds: number;
  mode?: string;
  guesses: GuessItem[];
  looking_for?: LookingForItem[];
  looking_for_coarse?: LookingForItem[];
}

interface ReplyPayload {
  step: number;
  tokens: number;
  seconds: number;
  answer: string;
}

interface AskAllRow {
  q: AskQuestionItem;
  g?: GuessesPayload;
  rank?: number | null;
  rrank?: number | null;
  err?: boolean;
}

interface MathsSum {
  text: string;
  hope: string;
  rival: string;
}

interface MathsChapter {
  n: number;
  title: string;
  about: string;
  sums: MathsSum[];
  source?: { book: string; section?: string; at?: number } | null;
}

interface MathsBookPayload {
  book?: { id: string; author?: string; title: string; edition: string; in_ogden?: boolean } | null;
  mark?: number;
  chapters: MathsChapter[];
}

interface MathsResultRow {
  q: MathsSum;
  rank?: number | null;
  rrank?: number | null;
  ok?: boolean;
  top?: GuessItem[];
  err?: boolean;
}

const ladderRungs = (ladder: SizeLadder | null | undefined): SizeRung[] =>
  (ladder && ladder.rungs ? (ladder.rungs as unknown as SizeRung[]) : []);

const ladderRuns = (ladder: SizeLadder | null | undefined): SizeRun[] =>
  (ladder && ladder.runs ? (ladder.runs as unknown as SizeRun[]) : []);

const RECENT = 30;
const api = <T = unknown>(u: string): Promise<T> => get<T>(u);
// The slow readings (class_cards, star_points, class_score: ~13 s) are asked again only after a TTL, the way
// `reach` does below: a render is no longer a refetch (18 November). The cache is keyed by the full URL, so a
// new preset, charter or selection is a new entry; a failed request is not kept.
const ttlCache = new Map<string, { at: number; p: Promise<unknown> }>();
const apiTtl = <T = unknown>(u: string, ttlMs = 30000): Promise<T> => {
  const hit = ttlCache.get(u);
  if (hit && Date.now() - hit.at < ttlMs) return hit.p as Promise<T>;
  const p = api<T>(u);
  ttlCache.set(u, { at: Date.now(), p });
  p.catch(() => { if (ttlCache.get(u)?.p === p) ttlCache.delete(u); });
  return p;
};
const chart = () => import('../../lib/charts');
const guarded = async (fn: () => unknown, what: string): Promise<void> => {
  try { await fn(); } catch (e) {
    console.error(what + ' failed', e);
    const host = document.getElementById('rung');
    if (!host) return;
    const bar = document.createElement('div');
    bar.className = 'fbmsg bad';
    bar.textContent = `${what} failed: ${String((e as Error)?.message || e)}`;
    host.prepend(bar);
  }
};

// ---- the address -----------------------------------------------------------------------------------
export interface SizeAddress { key: string; tab: string; wsub: string; ssub: string; osub: string | null }
export const isSizePage = (path: string): boolean => route(path.replace(/^#/, '')).page === 'rung';
export const sizeAddress = (path: string): SizeAddress => {
  const rt: Route = route(path.replace(/^#/, ''));
  return {
    key: (rt.rung as string) || '',
    // the SOPs tab is retired and the Fitouts tab before it was its alias (15 November): both
    // addresses open the charters, where the standard is now the charter's standard.* rows; the Goals
    // and Waypoints tabs are retired too (15 November): their addresses open the training tab, where
    // the instruments they carried now live (the waypoints ladder itself is on Discoveries)
    tab: (rt.mtab === 'fitouts' || rt.mtab === 'sops' ? 'charters' : rt.mtab === 'goals' || rt.mtab === 'waypoints' ? 'training' : (rt.mtab as string)) || 'overview',
    wsub: (rt.wsub as string) || 'expected',
    ssub: (rt.ssub as string) || 'maths',
    osub: (rt.osub as string | null) ?? null,
  };
};
export const rungFor = (ladder: SizeLadder | null | undefined, key: string): SizeRung | null =>
  ladder && ladder.rungs ? ladderRungs(ladder).find((r) => slugOf(r) === key || r.preset === key || (r.shown && r.shown === key) || r.preset === SIZE_KEY[key] || slugOf(r) === CLASS_ALIASES[key]) || null : null;
// the size's own address: its preset, the canonical identifier, with the tab and sub-view it is on
export const modelHref = (r: SizeRung, mt = 'overview', sub: string | null = null): string => modelHash(r, mt, sub);
// ---- the page's charter selection (15 November) ---------------------------------------------------
// The page is the charter's page. Justin, 15 November: the expedition/voyage bar "should rather be a
// selection of the charter and then the level below which dynamically changes every tab". So the size
// page's island computes the run names the chosen charter (and arm) covers and hands them here; every
// chart and table filters by them. An empty list is "no filter" (every version), the way the page opened
// before. The label is what the header says the selection is.
export interface SizeSelection { names: string[]; label: string }
let selection: SizeSelection = { names: [], label: '' };
let voyageByName: Record<string, string> = {};
export const setSizeSelection = (s: SizeSelection): void => { selection = { names: [...(s.names || [])], label: s.label || '' }; };
export const getSizeSelection = (): SizeSelection => selection;
export const selectionSig = (): string => selection.names.join(',') + '|' + selection.label;
// the old median-of-an-expedition mode is gone: a charter's arms are read one by one, not as a median
export const medianMode = (): boolean => false;
const selName = (x: SelectionCandidate): string => String(x.name || x.run || '');
// the page's selection, in the words the panels use: is it narrowed, is it one run, and what is it called
const narrowed = (): boolean => selection.names.length > 0;
const oneName = (): string => (selection.names.length === 1 ? selection.names[0] : '');
const selLabel = (): string => selection.label;
export const inSelection = (x: SelectionCandidate): boolean => {
  if (!selection.names.length) return true;
  const n = selName(x);
  if (selection.names.includes(n)) return true;
  return !!(x.run_id && selection.names.includes(String(x.run_id)));
};
export const median = (a: number[]): number | null => {
  const xs = a.filter((v) => typeof v === 'number' && Number.isFinite(v)).sort((p, q) => p - q);
  if (!xs.length) return null;
  const i = Math.floor(xs.length / 2);
  return xs.length % 2 ? xs[i] : (xs[i - 1] + xs[i]) / 2;
};
/** The median of several step series at the steps of the longest one (a series without that step is
 *  read at its nearest step, so voyages on slightly different step grids still line up). */
export function medianSeries(series: { x: number[]; y: number[] }[]): { x: number[]; y: number[] } {
  const use = series.filter((s) => s && s.x && s.x.length);
  if (!use.length) return { x: [], y: [] };
  const base = use.reduce((a, b) => (a.x.length >= b.x.length ? a : b));
  const x: number[] = [], y: number[] = [];
  for (const step of base.x) {
    const vals: number[] = [];
    for (const s of use) {
      let i = s.x.indexOf(step);
      if (i < 0) {  // nearest reading, within a quarter of the base's spacing
        let best = -1, bd = Infinity;
        for (let j = 0; j < s.x.length; j++) { const d = Math.abs(s.x[j] - step); if (d < bd) { bd = d; best = j; } }
        const gap = base.x.length > 1 ? Math.abs(base.x[1] - base.x[0]) : Infinity;
        i = bd <= Math.max(1, gap / 4) ? best : -1;
      }
      if (i >= 0 && typeof s.y[i] === 'number' && Number.isFinite(s.y[i])) vals.push(s.y[i]);
    }
    const m = median(vals);
    if (m != null) { x.push(step); y.push(m); }
  }
  return { x, y };
}
/** The median voyage of the selection: the run whose final Forgotten Tomes score is the median, for
 *  the panels that can only show one voyage (the watch, Versus, Ask). */
export const medianPageRun = (): SizeRun | null => {
  const runs = pageRuns.slice().sort((a, b) => (a.ft_en ?? 9) - (b.ft_en ?? 9));
  return runs.length ? runs[Math.floor(runs.length / 2)] : null;
};

/** The size's runs, narrowed by the SOP picked on the Training tab (module state, as before) and by
 *  the page's expedition/voyage selection. */
let sopPick = '';
export const rungRuns = (ladder: SizeLadder, preset: string): SizeRun[] =>
  ladderRuns(ladder).filter((r) => r.preset === preset && !(r.name || '').startsWith('smoke')
    && (!sopPick || String(r.sop || '') === sopPick) && inSelection(r));

const classRank = (ladder: SizeLadder, preset: string): number => {
  const i = ladder && ladder.rungs ? ladderRungs(ladder).findIndex((r) => r.preset === preset) : -1;
  return i < 0 ? 99 : i;
};
const classLink = (ladder: SizeLadder, preset: string): string => {
  const c = ladder && ladder.rungs ? ladderRungs(ladder).find((x) => x.preset === preset) : null;
  return c ? `<a href="${modelHref(c)}">${esc(c.preset)} · ${esc(c.name)}</a>` : esc(preset || '–');
};
// ---- the run: one request in flight at a time; the island polls and calls this -----------------------
let lastRung = '', lastTab = '', lastSub = '', lastSel = '';
let pageRuns: SizeRun[] = [];  // the runs the page's selection leaves, for charts that fetch by run
const starUrl = (preset: string): string =>
  `/api/star_points?preset=${encodeURIComponent(preset)}`
  + (selection.names.length ? `&runs=${encodeURIComponent(pageRuns.map((x) => x.run_id || '').join(','))}` : '');
let dataKeys: Record<string, string> = {};
// A drawer's "nothing changed" key lives with the element it drew into, not in a module variable. The shell is
// React's: when it remounts (a route change, a hot reload) the panels are new and empty, and a module-level key
// that still matched the data skipped the redraw, leaving them blank (the once-flags, audit 5.10, 18 November).
// A WeakMap rather than `el.dataset`: some keys are the whole JSON payload, too big for an attribute.
const drawnKeys = new WeakMap<Element, Record<string, string>>();
const undrawn = (el: Element, name: string, key: string): boolean => {
  const k = drawnKeys.get(el) || {};
  if (k[name] === key) return false;
  k[name] = key; drawnKeys.set(el, k);
  return true;
};
const changed = (key: string, value: string): boolean => { if (dataKeys[key] === value) return false; dataKeys[key] = value; return true; };
export const resetSizeKeys = (): void => { dataKeys = {}; };

/** Draw everything the route asks for. `ladder` is the polled /api/ladder payload. */
export async function renderSizePage(path: string, ladder: SizeLadder | null | undefined): Promise<void> {
  if (!ladder) return;
  const addr = sizeAddress(path);
  const r = rungFor(ladder, addr.key) || (ladder && ladder.rungs ? ladderRungs(ladder)[0] : null);
  if (!r) return;
  voyageByName = Object.fromEntries(ladderRuns(ladder).map((x) => [x.name || '', x.voyage || '']));
  if (lastRung !== r.preset) { lastRung = r.preset; sopPick = ''; resetSizeKeys(); }
  if (lastSel !== selectionSig()) { lastSel = selectionSig(); resetSizeKeys(); }
  lastTab = addr.tab; lastSub = addr.tab === 'scoring' ? addr.ssub : addr.wsub;
  const title = document.getElementById('rungtitle'); if (title) title.textContent = r.preset === '300k' ? 'Ned Kelly 400k' : r.preset === '9m' ? 'Ned Kelly bodkin 7m' : `${r.shown || sizeName(r.preset)} · ${r.name}`;
  const job = document.getElementById('rungjob'); if (job) job.textContent = r.job || '';
  document.querySelectorAll<HTMLElement>('#rung [data-kind]').forEach((el) => { el.hidden = !(el.dataset.kind || '').split(' ').includes(r.kind || slugOf(r)); });
  const allRuns = rungRuns(ladder, r.preset), runs = allRuns.slice(-RECENT), capped = allRuns.length > runs.length;
  pageRuns = allRuns;
  document.querySelectorAll<HTMLElement>('#rung .recentnote').forEach((el) => { el.textContent = capped ? `(the latest ${runs.length} of ${allRuns.length} runs)` : ''; });

  if (addr.tab === 'training') {
    void guarded(() => drawVerdict(r), 'the verdict');
    await guarded(() => drawRungOverview(r, allRuns), 'the model facts');
    void guarded(() => sizeJourney(r), 'the star chart');
    void guarded(() => drawWatch(r, path), 'the watch');
    void guarded(() => drawDepth(r), 'the depth');
    void guarded(() => drawLossChart(r), 'the training loss');
    void guarded(() => renderWaypoints(r, ladder), 'the instruments');
  }
  if (addr.tab === 'scoring') {
    await guarded(() => classCards(r), 'the four cards');
    void guarded(() => starPanel(r), 'the star chart');
    void guarded(() => starsInReach(r, ladder), 'the stars in reach');
    await guarded(() => drawScience(r, runs, capped), 'the scoring boards');
    // /api/class_score reads the whole leaderboard (~13 s): the live "now" column fills in when it lands,
    // rather than holding the calibration and the sub-tab's own chart behind it (10 November)
    void guarded(() => drawScoreLive(r), 'the live score');
    void guarded(() => drawTomes(r, allRuns, ladder), 'the Forgotten Tomes');
    if (r.kind === 'proxy') void guarded(() => drawCalibration(r, ladder, allRuns), 'the calibration');
    const sub = addr.ssub;
    if (sub === 'shapes') await guarded(() => classShapes(r), 'the shapes');
    else if (sub === 'versus') await guarded(() => classVersus(r, path), 'the versus');
    else if (sub === 'maths') await guarded(() => mathsBook(r, ladder), 'the maths book');
    else if (sub === 'ask') await guarded(() => askPanel(r, ladder), 'the ask panel');
    else if (!['language'].includes(sub)) await guarded(() => classSubject(r, sub), 'the subject');
  }
}

// ---- Overview: the four cards, the deck, the SOP run, the run grid and the Forgotten Tomes ----------
let cardsKey = '';
async function classCards(r: SizeRung): Promise<void> {
  const el = document.getElementById('cardstrip'); if (!el) return;
  let d: ClassCardsPayload;
  try { d = await apiTtl<ClassCardsPayload>(`/api/class_cards?preset=${encodeURIComponent(r.preset)}${selection.names.length ? `&runs=${encodeURIComponent(pageRuns.map((x) => x.run_id || '').join(','))}` : ''}`); } catch { el.innerHTML = `<div class="${emptyCls()}">the cards could not be read</div>`; return; }
  const key = JSON.stringify(d) + selectionSig();
  if (key === cardsKey && el.dataset.preset === r.preset) return;
  cardsKey = key; el.dataset.preset = r.preset;
  if (!d.read) { el.innerHTML = `<div class="${emptyCls()}">no voyage at ${esc(r.preset)} has read the cards yet</div>`; return; }
  const f2 = (v: number | null | undefined) => v == null ? '–' : v.toFixed(2);
  const scale = (c: ClassCardItem) => Math.max(1, c.threshold * 2, (c.best || {}).value || 0);
  const useMedian = medianMode();
  const tile = (c: ClassCardItem) => {
    const m = useMedian && c.median ? c.median : null;
    const s = scale(c), at = (v: number | null | undefined) => `${Math.max(0, Math.min(100, 100 * (v || 0) / s))}%`, end: CardPeak = m ? { value: m.value, run: null } : (c.end_best || {}), peak: CardPeak = c.best || {};
    const held = m ? m.held : c.held;
    const state = held ? 'held' : c.lit ? 'touched' : 'not drawn';
    const cls = held ? 'good' : c.lit ? 'warn' : 'bad';
    return `<div class="ctile ${cls}">
      <div class="ctop"><b>${esc(c.name)}</b><span class="${pillCls(held ? 'good' : c.lit ? '' : 'bad')}">${state}</span></div>
      <div class="cbig">${f2(end.value)}<span class="s"> / mark ${f2(c.threshold)}</span></div>
      <div class="ctrack" title="${m ? 'median of the expedition' : 'ended at'} ${f2(end.value)}; peaked at ${f2(peak.value)} at step ${peak.step ?? '–'}; the line is the mark">
        <i class="cend" style="width:${at(end.value)}"></i><i class="cpeak" style="left:${at(peak.value)}"></i><i class="cmark" style="left:${at(c.threshold)}"></i></div>
      <div class="s">${m ? `median of ${m.of} voyages` : c.held ? `held by ${c.held_by.length} of ${d.voyages} voyages` : c.lit ? `touched by ${c.lit_by.length}, held by none` : `no voyage reached the mark`}</div>
      <div class="s">${m ? `best any voyage: ${f2(peak.value)}` : `best: ${end.run ? `<a href="${shipHash(end.run)}" class="mono">${esc(end.run)}</a>` : '–'}${peak.value != null && peak.value > (end.value ?? -1) + 0.005 ? ` · peak ${f2(peak.value)} at step ${peak.step}` : ''}`}</div>
      ${!m && c.now ? `<div class="s">newest voyage ended at ${f2(c.now.value)}</div>` : ''}</div>`;
  };
  const cz: ClassCauseSummary = d.cause || {}, rng = cz.finished_range;
  const mCause = useMedian && cz.median != null ? cz.median : null;
  const chains = mCause != null ? (cz.noise != null && mCause > cz.noise) : !!cz.chains;
  const cause = `<div class="ctile ${chains ? 'good' : 'bad'}">
      <div class="ctop"><b>Chains cause and effect?</b><span class="${pillCls(chains ? 'good' : 'bad')}">${chains ? 'yes' : 'not yet'}</span></div>
      <div class="cbig">${mCause != null ? `${mCause >= 0 ? '+' : ''}${f2(mCause)}` : rng ? `${rng[0] >= 0 ? '+' : ''}${f2(rng[0])} to ${rng[1] >= 0 ? '+' : ''}${f2(rng[1])}` : '–'}</div>
      <div class="s">${mCause != null ? 'the median of the expedition' : "the logic deck's"} cause gain where finished voyages ended; above +${f2(cz.noise)} clears the noise of eight items (Qwen3 4B: +0.94)</div>
      ${cz.best && !useMedian ? `<div class="s">passing peak +${f2(cz.best.value)} (<span class="mono">${esc(cz.best.run)}</span>, step ${cz.best.step}), not counted</div>` : ''}</div>`;
  el.innerHTML = `<div class="csum"><b>${useMedian ? (d.median_held ?? 0) : d.held} of 4</b> cards held${useMedian ? ` <span class="s">(median of ${d.voyages} voyages)</span>` : d.touched > d.held ? `, ${d.touched} touched` : ''} · ${d.read} of ${d.voyages} voyages read the cards · ${chains ? 'it chains' : 'it does not chain yet'}</div>
    <div class="cgrid">${d.cards.map(tile).join('')}${cause}</div>`;
}

// ---- the deck at a size --------------------------------------------------------------------------
const flipped = new Set<string>();
const deckWhich = (): string => { try { return localStorage.getItem('thorp.deck.which') || 'cards'; } catch { return 'cards'; } };
const deckSwitch = (which: string): string => `<div class="darrange" role="group" aria-label="which deck"><span class="s">deck</span>${[['cards', 'the 16 cards'], ['logic', 'the logic deck']].map(([k, l]) => `<button type="button" class="${toggleCls()}" data-state="${which === k ? 'on' : 'off'}" aria-pressed="${which === k}" data-deckwhich="${k}">${l}</button>`).join('')}</div>`;
function wireDeckSwitch(el: HTMLElement, r: SizeRung): void {
  el.querySelectorAll<HTMLElement>('[data-deckwhich]').forEach((b) => { b.onclick = () => { try { localStorage.setItem('thorp.deck.which', b.dataset.deckwhich!); } catch { /* blocked */ } cardsKey = ''; void drawDeck(r, null); }; });
}
async function drawDeck(r: SizeRung, osub: string | null): Promise<void> {
  const el = document.getElementById('deckclass'); if (!el) return;
  if (osub) { await classLogicRelation(r, el, osub.slice(6)); return; }
  if (deckWhich() === 'logic') { await classLogicDeck(r, el); return; }
  let d: ClassDeckPayload;
  try { d = await api<ClassDeckPayload>(`/api/class_deck?preset=${encodeURIComponent(r.preset)}`); } catch { el.innerHTML = `<div class="${emptyCls()}">the deck could not be read (a dashboard server started before it existed has to be restarted)</div>`; return; }
  const key = JSON.stringify(d);
  if (!changed('deck', key) && el.dataset.preset === r.preset && el.dataset.shown === 'cards') return;
  el.dataset.preset = r.preset; el.dataset.shown = 'cards';
  const tok = (t: number | null) => t == null ? '' : t >= 1e6 ? `${Math.round(t / 1e6)}M` : `${Math.round(t / 1e3)}k`;
  const byKey: Record<string, DeckCard> = Object.fromEntries(d.cards.map((c) => [c.key, c]));
  const scanAbout: Record<string, string> = Object.fromEntries((d.scansions || []).map((s) => [s.key, `${s.name}: ${s.about}`]));
  const scanOf: Record<string, DeckScansion> = Object.fromEntries((d.scansions || []).map((s) => [s.key, s]));
  const conOf: Record<string, DeckConstellation> = Object.fromEntries(d.constellations.map((k) => [k.key, k]));
  const sentence = (t: string) => t ? `${t.charAt(0).toUpperCase()}${t.slice(1)}${/[.!?]$/.test(t) ? '' : '.'}` : '';
  const stageRule: Record<string, string> = { 'Basic': 'A Basic: one attention head, in one layer.',
    'Stage 1': 'A Stage 1: played only above a Basic of its suit held in an earlier layer.',
    'Face': 'A Face: traded in when the cards beneath it are held in order and what it does passes its mark.' };
  const back = (c: DeckCard) => {
    const k: Partial<DeckConstellation> = conOf[c.constellation] || {}, s = c.scansion ? scanOf[c.scansion] : undefined;
    const fragile = c.fragility && !/^(none known|not yet seen|uncharted)$/.test(c.fragility) ? c.fragility : '';
    return `<div class="dface dback" aria-hidden="${flipped.has(c.key) ? 'false' : 'true'}">
      <div class="dbhead"><span class="suit">${esc(k.suit || '')}</span><b>${esc(c.name)}</b></div>
      <div class="s">${esc(c.stage)} · ${esc(k.name || '')}: ${esc(k.about || '')}</div>
      <div class="dwhat">${esc(sentence(c.ability))}</div>
      <div class="s">${esc(stageRule[c.stage] || '')}</div>
      ${s ? `<div class="s"><b>${esc(s.name)}.</b> ${esc(sentence(s.about))}</div>` : ''}
      ${fragile ? `<div class="s"><b>Fragile:</b> ${esc(sentence(fragile))}</div>` : ''}
      <div class="dhint s">click to turn back</div>
    </div>`;
  };
  const tile = (c: DeckCard) => {
    const pct = c.voyages_read ? Math.round(100 * c.played / c.voyages_read) : 0;
    const barTo = c.best != null && c.mark ? Math.min(100, Math.round(100 * c.best / (c.mark * 2))) : 0;
    const up = flipped.has(c.key);
    return `<div class="dcard r-${esc(c.rarity)}${up ? ' flipped' : ''}" data-card="${esc(c.key)}" role="button" tabindex="0" aria-pressed="${up}" title="click to turn the card over">
      <div class="dface dfront" aria-hidden="${up}">
      <div class="dart"><img src="/art/${esc(c.key)}.webp" alt="" loading="lazy" onerror="this.style.display='none'"><span class="dstage">${esc(c.stage)}</span><span class="dcost" title="layers that must stand in order">${c.cost}</span><span class="drarity">${esc(c.rarity)}</span>${c.scansion ? `<span class="dscan" title="${esc(scanAbout[c.scansion] || '')}">${esc(c.scansion)}</span>` : ''}</div>
      <div class="dname">${esc(c.name)}</div>
      ${!c.charted ? '<div class="s">uncharted: Nothing Up has no reading for it yet</div>' : `
      <div class="dstat"><b>${c.played}</b> of ${c.voyages_read} voyages played it${c.voyages_read ? ` (${pct}%)` : ''}</div>
      <div class="s">Ogden: ${c.ogden_played} of ${c.ogden_read}</div>
      ${c.first_tokens_median != null ? `<div class="s">first played at ${tok(c.first_tokens_median)} tokens (median)${c.usual_layer != null ? `, usually layer ${c.usual_layer}` : ''}</div>` : ''}
      ${c.best != null ? `<div class="dbar" title="its best reading against its mark (the line)"><i style="width:${barTo}%"></i><b style="left:50%"></b></div><div class="s">best ${c.best.toFixed(2)} (mark ${c.mark})${c.best_voyage ? ` · <span class="mono">${esc(c.best_voyage.replace('fu-ogden-v0-1', 'Ogden'))}</span>` : ''}</div>` : (c.mark != null ? `<div class="s">read by its ability (mark ${c.mark})</div>` : '')}`}
      ${c.on.length ? `<div class="s">evolves from ${c.on.map((o: string) => esc(byKey[o] ? byKey[o].name : o)).join(' + ')}</div>` : ''}
      </div>${back(c)}
    </div>`;
  };
  let arrange = 'constellation'; try { arrange = localStorage.getItem('thorp.deck.arrange') || 'constellation'; } catch { /* blocked */ }
  if (arrange === 'scansion' && !d.scansions) arrange = 'constellation';
  const order: Record<string, number> = Object.fromEntries(d.cards.map((c, i) => [c.key, i]));
  const sw = `<div class="darrange" role="group" aria-label="arrange the deck"><span class="s">arrange by</span>${[['constellation', 'constellation'], ['scansion', 'scansion']].map(([k, l]) => `<button type="button" class="${toggleCls()}" data-state="${arrange === k ? 'on' : 'off'}" aria-pressed="${arrange === k}" data-arrange="${k}"${k === 'scansion' && !d.scansions ? ' disabled' : ''}>${l}</button>`).join('')}</div>`;
  const body = arrange === 'scansion' && d.scansions
    ? d.scansions.map((s) => { const cs = d.cards.filter((c) => c.scansion === s.key).sort((a, b) => order[a.key] - order[b.key]);
        return `<div class="dscanrow"><div class="dscanhead"><b>${esc(s.name)}</b> <span class="s">${esc(s.about)} · ${cs.length} card${cs.length === 1 ? '' : 's'}</span></div><div class="dgrid">${cs.map(tile).join('')}</div></div>`; }).join('')
      + (d.cards.some((c) => !c.scansion) ? `<div class="dscanrow"><div class="dscanhead"><b>Unscanned</b></div><div class="dgrid">${d.cards.filter((c) => !c.scansion).map(tile).join('')}</div></div>` : '')
    : d.constellations.map((k) => `<div class="drow"><div class="dsuit"><span class="suit">${esc(k.suit)}</span><b>${esc(k.name)}</b><span class="s">${esc(k.about)}</span></div>${d.cards.filter((c) => c.constellation === k.key).map(tile).join('')}</div>`).join('');
  el.innerHTML = `<div class="dtop"><div class="s dsum">${d.voyages} voyage${d.voyages === 1 ? '' : 's'} of the ${esc(d.class)} class on the ledger, ${d.read} with card readings${d.read ? '' : ': the deck fills in as its first voyage reads'}</div><div class="dswitches">${deckSwitch('cards')}${sw}</div></div>` + body;
  wireDeckSwitch(el, r);
  el.querySelectorAll<HTMLElement>('[data-arrange]').forEach((b) => { b.onclick = () => { try { localStorage.setItem('thorp.deck.arrange', b.dataset.arrange!); } catch { /* blocked */ } void drawDeck(r, null); }; });
  el.querySelectorAll<HTMLElement>('.dcard[data-card]').forEach((card) => {
    const turn = (): void => {
      const up = card.classList.toggle('flipped');
      card.setAttribute('aria-pressed', String(up));
      card.querySelector('.dfront')!.setAttribute('aria-hidden', String(up));
      card.querySelector('.dback')!.setAttribute('aria-hidden', String(!up));
      if (up) flipped.add(card.dataset.card!); else flipped.delete(card.dataset.card!);
    };
    card.onclick = turn;
    card.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } };
  });
}

let logicKey = '';
async function classLogicDeck(r: SizeRung, el: HTMLElement): Promise<void> {
  let d: ClassLogicPayload;
  try { d = await api<ClassLogicPayload>(`/api/class_logic?preset=${encodeURIComponent(r.preset)}`); } catch { el.innerHTML = deckSwitch('logic') + `<div class="${emptyCls()}">the logic deck could not be read (a dashboard server started before it existed has to be restarted)</div>`; wireDeckSwitch(el, r); return; }
  const key = JSON.stringify(d);
  if (key === logicKey && el.dataset.preset === r.preset && el.dataset.shown === 'logic') return;
  logicKey = key; el.dataset.preset = r.preset; el.dataset.shown = 'logic';
  const short = (n: string) => (n || '').replace('fu-ogden-v0-1', 'Ogden').replace('fu-ogden-v0-2', 'Ogden v0.2').replace('-pre', '');
  const refName = (n: string) => (n || '').split('/').pop()!.replace(/-(bf16|4bit)$/, '');
  const f = (v: number | null | undefined) => v == null ? '–' : `${v >= 0 ? '+' : ''}${v.toFixed(2)}`;
  const bar = d.references.find((x) => x.model === d.bar);
  const best = (rel: string): { v: LogicVoyageRow; g: LogicGain } | null => d.voyages.reduce<{ v: LogicVoyageRow; g: LogicGain } | null>((b, v) => { const g = v.gains[rel]; return (g && (!b || g.gain > b.g.gain)) ? { v, g } : b; }, null);
  const pos = (x: number) => Math.max(0, Math.min(100, 50 + 100 * x));
  const meter = (g: LogicGain | null | undefined, cls: string) => g ? `<div class="lgbar ${cls}" title="${f(g.gain)} (90% band ${f(g.lo)} to ${f(g.hi)})"><i style="left:${pos(Math.min(g.lo ?? g.gain, g.gain))}%;width:${Math.max(1, pos(Math.max(g.hi ?? g.gain, g.gain)) - pos(Math.min(g.lo ?? g.gain, g.gain)))}%"></i><b style="left:${pos(g.gain)}%"></b></div>` : '<div class="s">not read</div>';
  const tiles = d.deck.map((x) => {
    const b = best(x.relation), q = bar && bar.gains[x.relation];
    return `<a class="dcard lgcard lglink" href="${modelHref(r, 'overview', 'logic-' + x.relation)}" title="the ${esc(x.relation)} relation in detail">${cardArt('logic_' + x.relation)}<div class="dname">${esc(x.relation)} <span class="s">→ in detail</span></div><div class="s">${esc(x.about)} · ${x.items} items</div>
      ${x.example ? `<div class="lgex"><span class="s">${esc(x.example.prompt)}</span> <b>${esc(x.example.idea)}</b> <span class="s">not</span> <i>${esc(x.example.rival)}</i></div>` : ''}
      <div class="lgrow"><span class="s">this size${b ? ` (${esc(short(b.v.voyage))}, ${b.v.deck}-item)` : ''}</span>${meter(b && b.g, 'mine')}<span class="lgv">${f(b && b.g.gain)}</span></div>
      <div class="lgrow"><span class="s">${esc(refName(d.bar))}${bar ? ` (${bar.deck}-item)` : ''}</span>${meter(q, 'ref')}<span class="lgv">${f(q && q.gain)}</span></div>
    </a>`;
  }).join('');
  const rels = [...d.relations, 'overall', 'one_hop'];
  const head = `<tr><th>model</th><th>deck</th>${rels.map((x: string) => `<th>${x === 'one_hop' ? 'one-hop' : x}</th>`).join('')}</tr>`;
  const cell = (g: LogicGain | null | undefined, rel: string) => { if (!g) return '<td class="s">–</td>'; const ok = rel !== 'one_hop' && g.gain >= d.mark && (g.lo == null || g.lo > 0); return `<td class="${ok ? 'pass' : ''}" title="${g.lo != null ? `90% band ${f(g.lo)} to ${f(g.hi)}; ${g.chained}/${g.items} items chained` : ''}">${f(g.gain)}${ok ? ' ✓' : ''}</td>`; };
  const row = (name: string, deck: string, gains: Record<string, LogicGain | undefined>, mine: boolean) => `<tr${mine ? ' class="mine"' : ''}><td>${name}</td><td class="s">${deck}</td>${rels.map((x: string) => cell(gains[x], x)).join('')}</tr>`;
  el.innerHTML = `<div class="dtop"><div class="s dsum">The logic deck: ${d.deck.reduce((a: number, x) => a + x.items, 0)} items in five relations, on invented words so knowledge cannot answer. The chaining gain is both premises against the stronger alone (the mark ${d.mark}); the bar is the band a model's own items allow. The 50m's reason for being.</div>${deckSwitch('logic')}</div>
    <div class="dgrid lggrid">${tiles}</div>
    <h3>Every reading <span class="s">this size's voyages first (the 40-item deck where read, else the 8-item deck), then the reference models by size; ✓ at the mark with the band above zero</span></h3>
    <div class="scroll"><table class="subjtable">${head}${d.voyages.map((v) => row(`<span class="mono">${esc(short(v.voyage))}</span>`, `${v.deck}-item`, v.gains, true)).join('')}${d.references.map((x) => row(esc(refName(x.model)), `${x.deck}-item`, x.gains, false)).join('')}</table></div>`;
  wireDeckSwitch(el, r);
}

async function classLogicRelation(r: SizeRung, el: HTMLElement, rel: string): Promise<void> {
  el.dataset.shown = 'relation:' + rel;
  let d: LogicRelationPayload;
  try { d = await api<LogicRelationPayload>(`/api/logic_relation?preset=${encodeURIComponent(r.preset)}&relation=${encodeURIComponent(rel)}`); } catch { el.innerHTML = `<div class="${emptyCls()}">the relation could not be read (a dashboard server started before it existed has to be restarted)</div>`; return; }
  const f = (v: number | null | undefined) => v == null ? '–' : `${v >= 0 ? '+' : ''}${v.toFixed(2)}`;
  const short = (n: string) => (n || '').replace('fu-ogden-v0-1', 'Ogden').replace('fu-ogden-v0-2', 'Ogden v0.2').replace('-pre', '');
  const refName = (n: string) => (n || '').split('/').pop()!.replace(/-(bf16|4bit)$/, '');
  const M = (p: number | null | undefined) => p == null ? '' : p >= 1e9 ? `${(p / 1e9).toFixed(1)}B` : `${Math.round(p / 1e6)}M`;
  const back = `<a class="s" href="${modelHref(r, 'overview')}">← the logic deck</a>`;
  const nav = d.relations.map((x: string) => x === rel ? `<b>${esc(x)}</b>` : `<a href="${modelHref(r, 'overview', 'logic-' + x)}">${esc(x)}</a>`).join(' · ');
  const hi = (text: string, words: string[]) => words.filter(Boolean).reduce((t, w) => t.split(w).join(`<u>${w}</u>`), esc(text));
  const variants = d.item.map((v) => `<tr><td><b>${esc(v.variant)}</b><div class="s">${esc(v.about)}</div></td><td>${hi(v.prompt, [v.bridge, v.distractor])} <b class="good">${esc(v.idea)}</b> <span class="s">not</span> <span class="bad">${esc(v.rival)}</span></td></tr>`).join('');
  const bars = (rows: LogicRelationBarRow[], label: (x: LogicRelationBarRow) => string) => rows.filter((x): x is LogicRelationBarRow & { gain: LogicGain } => !!x.gain).map((x) => {
    const g = x.gain, pos = (v: number) => Math.max(0, Math.min(100, 50 + 100 * v));
    const lo = g.lo ?? g.gain, hiVal = g.hi ?? g.gain;
    const ok = g.gain >= d.mark && (g.lo != null && g.lo > 0);
    return `<div class="lgline"><span class="lgname">${label(x)}</span><div class="lgbar ${x.model === d.bar ? 'ref' : x.voyage ? '' : 'other'}" title="90% band ${f(g.lo)} to ${f(g.hi)}; ${g.chained}/${g.items} items chained"><i style="left:${pos(lo)}%;width:${Math.max(1, pos(hiVal) - pos(lo))}%"></i><b style="left:${pos(g.gain)}%"></b></div><span class="lgv">${f(g.gain)}${ok ? ' ✓' : ''}</span></div>`;
  }).join('');
  const kn = d.knockout ? `<p class="s">Silencing each card's 16 strongest heads in ${esc(refName(d.knockout.model))} (baseline gain on this relation ${f(d.knockout.baseline)}), the drop in this relation's gain (positive: the card helps it):</p><table class="subjtable">${d.knockout.drops.map((x) => `<tr><td>${esc(x.condition)}</td><td>${f(x.drop)}</td></tr>`).join('')}</table>`
    : `<p class="s">Not read yet: the knockout of Qwen3 4B (every card's and suit's heads silenced, this relation's gain re-read) is queued after the 21m. Until it is in, the cards above are a hypothesis.</p>`;
  const per = d.per_item.map((p) => `<details><summary><span class="mono">${esc(short(p.voyage))}</span> <span class="s">${p.deck}-item deck, step ${p.step}: ${p.items.filter((i) => i.chained).length} of ${p.items.length} items chained</span></summary><table class="subjtable"><tr><th>item</th><th>both premises</th><th>first alone</th><th>second alone</th><th>one hop</th><th></th></tr>${p.items.map((i) => `<tr><td class="mono">${esc(i.item)}</td><td>${f(i.both)}</td><td>${f(i.first)}</td><td>${f(i.second)}</td><td>${f(i.one_hop)}</td><td>${i.chained ? '<span class="good">chained</span>' : '<span class="s">not</span>'}</td></tr>`).join('')}</table></details>`).join('');
  el.innerHTML = `<div class="lgdetail">${back}<div class="s lgnav">${nav}</div>
    <h3>${esc(d.title)} <span class="s">· ${d.items} items</span></h3>
    <p>${esc(d.asks)}</p>
    <h4>The steps a model must take</h4><ol>${d.steps.map((x: string) => `<li>${esc(x)}</li>`).join('')}</ol>
    <h4>How it is built</h4><p class="s">${esc(d.built)}</p>
    <h4>One item, in every way it is asked <span class="s">the middle term and the distractor underlined; the right answer, then the rival</span></h4>
    <div class="scroll"><table class="subjtable lgvariants">${variants}</table></div>
    ${d.examples.length ? `<p class="s">Three more: ${d.examples.map((x) => `${esc(x.prompt)} <b>${esc(x.idea)}</b>`).join(' · ')}</p>` : ''}
    <h4>The cards it should need <span class="s">a hypothesis from how the items are built; the knockout tests it</span></h4>
    <ul>${d.cards.map((c) => `<li><b>${esc(c.name)}</b> <span class="s">(${esc(c.suit)})</span>: ${esc(c.why)}</li>`).join('')}</ul>
    <h4>What silencing them does</h4>${kn}
    <h4>Why it is hard</h4><p class="s">${esc(d.hard)}</p>
    <h4>The chaining gain on ${esc(rel)} <span class="s">both premises against the stronger alone; the bar is the 90% band, the dotted line the mark (${d.mark})</span></h4>
    ${bars(d.voyages, (x) => `<span class="mono">${esc(short(x.voyage || ''))}</span> <span class="s">${x.deck}-item</span>`)}
    ${bars(d.references, (x) => `${esc(refName(x.model || ''))} <span class="s">${M(x.params)}, ${x.deck}-item</span>`)}
    <h4>This size, item by item</h4>${per || '<p class="s">no voyage of this size has read the logic deck yet</p>'}
    <h4>All ${d.all_items.length} items <span class="s">each asked with both premises (the middle term and the distractor underlined), its answer and the rival; for every reader of the 40-item deck, ✓ where it chained the item (both premises above zero and above either alone)${d.readers.length ? '' : ': none has read the 40-item deck yet, so the columns fill in as the readings land'}</span></h4>
    <div class="scroll"><table class="subjtable lgall"><tr><th>item</th><th>question</th><th>answer</th>${d.readers.map((x: string) => `<th class="mono">${esc(x)}</th>`).join('')}</tr>${d.all_items.map((it) => `<tr><td class="mono">${esc(it.item)}</td><td>${hi(it.prompt, [it.bridge, it.distractor])}</td><td><b class="good">${esc(it.idea)}</b><div class="s">not <span class="bad">${esc(it.rival)}</span></div></td>${d.readers.map((x: string) => { const rr = it.results[x]; return rr ? `<td title="both ${f(rr.both)}, first ${f(rr.first)}, second ${f(rr.second)}">${rr.chained ? '<span class="good">✓</span>' : '<span class="s">✗</span>'} <span class="s">${f(rr.both)}</span></td>` : '<td class="s">–</td>'; }).join('')}</tr>`).join('')}</table></div></div>`;
}

// ---- The star chart: the ten points against Qwen3 4B ---------------------------------------------
// Moved from the overview's SOP summary to Scoring (10 November, Justin: "start chart ... should be in
// the scoring tab"): it is a reading of the scoring deck, not of the newest voyage's standard.
let starKey = '';
async function starPanel(r: SizeRung): Promise<void> {
  const el = document.getElementById('sopchart'); if (!el) return;
  let d: StarPointsPayload; try { d = await apiTtl<StarPointsPayload>(starUrl(r.preset)); } catch { return; }
  const ps = (d.points || []).filter((p) => p.ours != null);
  const note = document.getElementById('starnote');
  if (note) note.textContent = ps.length ? '' : 'Qwen3 4B is drawn for reference: the newest voyage has not been read on the star chart yet.';
  const key = JSON.stringify(d.points || []) + selectionSig();
  if (key === starKey && el.querySelector('canvas')) return;
  starKey = key;
  const { starChart } = await import('../../lib/panel');
  starChart('sopchart', d.points || [], { label: r.preset, height: 320, ticks: 9 });
}

function drawFtProgress(ladder: SizeLadder, allRuns: SizeRun[]): void {
  const ext = ((ladder.external || []) as unknown as ExternalReading[]).filter((x): x is ExternalReading & { bpb_mean_en: number } => x.set === 'hole-cards-unseen' && x.bpb_mean_en != null);
  const pts = allRuns.map((x, i) => ({ x, i: i + 1 })).filter((p): p is { x: SizeRun & { ft_en: number }; i: number } => p.x.ft_en != null);
  const key = pts.map((p) => (p.x.run_id || '') + p.x.ft_en).join(',') + '|' + ext.length + '|' + selectionSig();
  const el = document.getElementById('ftchart'); if (!el) return;
  if (!undrawn(el, 'ft', key)) return;
  if (!pts.length) { el.innerHTML = `<div class="${emptyCls()}">no voyage at this size has a Forgotten Tomes score yet</div>`; return; }
  // ECharts: the landing page's chart on canvas, lazily imported
  // at all (10 November). It keeps tooltips and legend toggling, which the SVG stand-in could not.
  let best = Infinity;
  const bestSoFar = pts.map((p) => (best = Math.min(best, p.x.ft_en)));
  const med = median(pts.map((p) => p.x.ft_en));
  const ys = pts.map((p) => p.x.ft_en).sort((a: number, b: number) => a - b);
  const q = (f: number) => ys[Math.min(ys.length - 1, Math.max(0, Math.round(f * (ys.length - 1))))];
  const loCut = ys.length >= 8 ? q(0.025) : Math.min(...ys);
  const hiCut = ys.length >= 8 ? q(0.975) : Math.max(...ys);
  const all = [loCut, hiCut, ...ext.map((x) => x.bpb_mean_en), ...(medianMode() && med != null ? [med] : [])];
  const lo0 = Math.min(...all), hi0 = Math.max(...all), pad = (hi0 - lo0) * 0.08 || 0.05;
  const lo = lo0 - pad, hi = hi0 + pad;
  const C = { text: tok('text'), muted: tok('muted'), line: tok('line'), accent: tok('accent'), blue: tok('blue'), good: tok('good') };
  void (async () => {
    const { echartsPlot } = await import('../../lib/echarts');
    const marks = [
      ...ext.map((e, i) => ({ yAxis: e.bpb_mean_en, lineStyle: { color: C.muted, type: 'dashed' as const, width: 1 },
        label: { formatter: `${String(e.model).split('/').pop()} ${e.bpb_mean_en.toFixed(3)}`, position: (i % 2 ? 'insideStartTop' : 'insideEndTop') as 'insideStartTop' | 'insideEndTop', color: C.muted, fontSize: fs('2xs') } })),
      ...(medianMode() && med != null ? [{ yAxis: med, lineStyle: { color: C.accent, type: 'dashed' as const, width: 2 },
        label: { formatter: `median ${med.toFixed(3)}`, position: 'insideStartTop' as const, color: C.accent, fontSize: fs('2xs') } }] : []),
    ];
    await echartsPlot(el, {
      animation: false,
      __translateLegend: true,
      grid: { left: 56, right: 24, top: 30, bottom: 42 },
      legend: { top: 0, left: 0, textStyle: { color: C.muted, fontSize: fs('xs') }, data: ['a voyage', 'best so far', ...(medianMode() ? [`median · ${selLabel()}`] : [])] },
      tooltip: { trigger: 'item', backgroundColor: tint('card-ink', 0.94), borderColor: C.line, textStyle: { color: C.text, fontSize: fs('xs') },
        formatter: (p: { dataIndex: number }) => { const q2 = pts[p.dataIndex]; return q2 ? `${esc(q2.x.ship || q2.x.name)} · ${esc(q2.x.name)}<br><b>${q2.x.ft_en.toFixed(3)}</b> bpb` : ''; } },
      xAxis: { type: 'category', data: pts.map((p) => String(p.i)), name: 'voyage, in the order they started', nameLocation: 'middle', nameGap: 26,
        axisLabel: { color: C.muted, fontSize: fs('2xs') }, axisLine: { lineStyle: { color: C.line } }, splitLine: { show: false } },
      yAxis: { type: 'value', min: lo, max: hi, name: 'bits per byte', nameLocation: 'middle', nameGap: 42, scale: true,
        axisLabel: { color: C.muted, fontSize: fs('2xs'), formatter: (v: number) => Number(v).toFixed(2) }, splitLine: { lineStyle: { color: C.line } }, axisLine: { show: false } },
      series: [
        { name: 'a voyage', type: 'scatter', data: pts.map((p) => [String(p.i), p.x.ft_en]), symbolSize: 6,
          itemStyle: { color: C.blue, opacity: 0.6 } },
        { name: 'best so far', type: 'line', data: bestSoFar, showSymbol: false, step: 'end',
          lineStyle: { color: C.good, width: 2 }, markLine: { silent: true, symbol: 'none', data: marks } },
        ...(medianMode() && med != null ? [{ name: `median · ${selLabel()}`, type: 'line', data: pts.map(() => med), showSymbol: false,
          lineStyle: { color: C.accent, type: 'dashed' as const, width: 2 } }] : []),
      ],
    });
  })().catch((e) => { el.innerHTML = `<div class="${emptyCls()}">the chart could not be drawn: ${esc(String((e as Error).message || e))}</div>`; });
}

// ---- Training --------------------------------------------------------------------------------------
function drawRungOverview(r: SizeRung, runs: SizeRun[] = []): void {
  const el = document.getElementById('rungover'); if (!el) return;
  // where it trains and its status from its own voyages, once it has any (13 November: the card said "not built" and
  // "needs a PyTorch backend" while a 50m was at sea on a hired RTX 5090); the size's written words before then
  const atSea = runs.filter((x) => x.status === 'running').length;
  const home = runs.filter((x) => x.status === 'finished').length;
  const newest = runs.length ? runs[runs.length - 1] : null;
  const where = newest && newest.hardware ? `${String(newest.hardware).replace(/^torch \S+ on /, '')} (its newest voyage)` : r.where;
  const status = runs.length ? `${runs.length} voyage${runs.length === 1 ? '' : 's'}: ${home} home${atSea ? `, ${atSea} at sea` : ''}` : r.status;
  el.innerHTML = [
    ['overview', r.overview], ['shape', `${r.layers} layers × ${r.width} wide, ${r.heads} heads`],
    ['parameters', `${big(r.total)} (${big(r.non_embedding)} non-embedding)`], ['where it trains', where],
    ['judged by', r.scored], ['status', status],
  ].map(([k, v]) => `<div><div class="k">${k}</div><div>${esc(v)}</div></div>`).join('');
}
// How the size stands (13 November, Justin: "A user should be able to come onto that page and immediately know how
// that size is performing against all its experiments, what has worked, what has failed according to its charter").
// /api/size_verdict judges every voyage against its control; this draws the answer first, the evidence after.
const VERDICT_TONE: Record<string, string> = { worked: 'good', failed: 'bad', mixed: 'accent', level: '', 'no answer': '', control: 'blue', baseline: 'blue' };
const VERDICT_WORD: Record<string, string> = { worked: 'worked', failed: 'failed', mixed: 'mixed', level: 'made no difference', 'no answer': 'did not come home', control: 'is the control', baseline: 'stands alone' };
const cellTone = (x: number | null): string => (x == null ? '' : x >= 1 ? 'good' : x >= 0.5 ? 'near' : 'bad');
async function drawVerdict(r: SizeRung): Promise<void> {
  const el = document.getElementById('verdict'); if (!el) return;
  let d: SizeVerdictPayload;
  try { d = await api<SizeVerdictPayload>(`/api/size_verdict?preset=${encodeURIComponent(r.preset)}`); }
  catch (e) {
    const msg = e instanceof Error ? e.message : String(e || '');
    const needsLogin = /401|log in/i.test(msg);
    el.innerHTML = needsLogin
      ? `<div class="${emptyCls()}"><a class="underline" href="/login?next=${encodeURIComponent(location.pathname)}">Log in</a> to view this run's verdict.</div>`
      : `<div class="${emptyCls()}">the verdict could not be read (${esc(msg || 'dashboard unavailable')})</div>`;
    return;
  }
  const key = JSON.stringify(d) + selectionSig(); if (!undrawn(el, 'verdict', key)) return;
  const V: VerdictVoyage[] = d.voyages || [], T = d.tally || {}, S = d.charter.states || {};
  if (!V.length) { el.innerHTML = `<div class="${emptyCls()}">no voyage of this size yet</div>`; return; }
  const rowOf: Record<string, VerdictCharterRow> = Object.fromEntries(d.charter.rows.map((x) => [x.key, x]));
  const pill = (v: string) => `<span class="${pillCls(VERDICT_TONE[v] || '')}">${esc(v)}</span>`;
  const usd = (x: number | null | undefined) => (x == null ? '–' : `$${x.toFixed(2)}`);
  const mins = (x: number | null | undefined) => (x == null ? '–' : x >= 60 ? `${Math.floor(x / 60)} h ${Math.round(x % 60)} min` : `${Math.round(x)} min`);
  const clamp = (t: string, n = 180): string => (t.length > n ? t.slice(0, n - 1) + '…' : t);
  const bpb = (v: VerdictVoyage | null | undefined): number | null => (v && v.points && v.points.tomes && typeof v.points.tomes.raw === 'number' ? v.points.tomes.raw : null);
  const focus: VerdictVoyage | null = (selection.names.length === 1 ? V.find((v) => v.name === selection.names[0]) : null) || null;
  const goalsInOrder: string[] = [...new Set(V.filter((v): v is VerdictVoyage & { goal: VerdictGoal } => !!v.goal).map((v) => v.goal.id))];
  const b = d.best, gap = b && d.mark ? d.mark - b.tomes : null;

  const atSea = focus && (focus.status === 'at sea' || focus.status === 'running');
  const lead = focus
    ? `<b class="mono">${esc(focus.name)}</b> ${atSea ? `<span class="${pillCls('running')}">at sea</span>${focus.done ? ` · ${Math.round(focus.done * 100)}%` : ''}` : pill(focus.verdict)} — ${atSea ? 'no verdict until it docks; its question is still open' : esc(clamp(focus.why || '', 220))}`
    : b
      ? `The ${esc(r.preset)}'s best voyage reads the unseen books at <b>${b.tomes.toFixed(3)}</b> bits a byte, ${gap == null ? '' : gap > 0 ? `<b class="v-good">${gap.toFixed(3)} better</b> than the best ${esc(d.below)}` : `<b class="v-bad">${(-gap).toFixed(3)} worse</b> than the best ${esc(d.below)}`}.`
      : 'No voyage of this size has come home yet.';

  const tiles = focus
    ? [
      ['this run', `${Math.round((focus.done || 0) * 100)}% <small>${esc(focus.status || '')}</small>`, `${mins(focus.minutes)} · ${usd(focus.cost)}${focus.control ? ` · control ${esc(clamp(focus.control, 48))}` : ''}`],
      ['its books', bpb(focus) == null ? 'not read' : `${bpb(focus)!.toFixed(3)} <small>bits a byte</small>`, focus.cleared?.length ? `clears ${focus.cleared.length} of ${focus.read?.length || 0} marks` : 'no mark cleared yet'],
      ['marks', `${focus.cleared?.length || 0} <small>of ${focus.read?.length || 0}</small>`, focus.cleared?.length ? esc(focus.cleared.join(', ')) : 'the scorecard has not been read'],
      ['what changed', `${focus.changed?.length || 0} <small>change${focus.changed?.length === 1 ? '' : 's'}</small>`, focus.changed?.length ? esc(clamp(focus.changed[0], 140)) : 'nothing: it is its control'],
    ]
    : [
      ['best voyage', b ? `${b.tomes.toFixed(3)} <small>bits a byte</small>` : '–', b ? `${esc(b.name)}; the mark is ${d.mark ? d.mark.toFixed(3) : '–'} (best ${esc(d.below)})` : ''],
      ['experiments', `<span class="v-good">${T.worked || 0}</span> worked · <span class="v-bad">${T.failed || 0}</span> failed${T.mixed ? ` · ${T.mixed} mixed` : ''}${T.level ? ` · ${T.level} level` : ''}`, `${T['no answer'] || 0} did not come home; ${(T.control || 0) + (T.baseline || 0)} controls`],
      ['marks cleared', b ? `${b.cleared} <small>of ${b.read}</small>` : '–', 'by the best voyage, on the scorecard'],
      ['the charter', `${S.signed || 0} <small>signed of ${d.charter.rows.length}</small>`, `${S.ready || 0} ready to sign, ${S.waiting || 0} waiting on a voyage`],
      ['spent', usd(d.spent), `on ${V.length} voyage${V.length === 1 ? '' : 's'} abroad`],
    ];

  // one row a goal: its state, how its voyages ended, the newest, and what would move it on
  const goalRows = goalsInOrder.map((g) => {
    const goal = V.find((v) => v.goal && v.goal.id === g)!.goal!;
    const vs = V.filter((v) => v.goal && v.goal.id === g && v.verdict !== 'control');
    const judged = vs.filter((v) => ['worked', 'failed', 'mixed', 'level'].includes(v.verdict));
    const atSea = vs.filter((v) => v.status === 'at sea' || v.status === 'running');
    const noAnswer = vs.filter((v) => v.verdict === 'no answer' && v.status !== 'at sea' && v.status !== 'running');
    const last = [...vs].sort((a, b) => String(b.started || '').localeCompare(String(a.started || '')))[0];
    const missingControl = noAnswer.find((v) => v.control && !V.some((x) => x.name === v.control && x.status === 'home'));
    const next = atSea.length ? `watching ${esc(atSea[0].name)}` : missingControl ? `its control <span class="mono">${esc(missingControl.control)}</span> did not come home` : noAnswer.length ? `sail <span class="mono">${esc(last?.name || '')}</span> again` : judged.length ? 'the charter has not written its answer' : 'no voyage yet';
    const mine = focus && focus.goal && focus.goal.id === g;
    const bits = [`${vs.length} run${vs.length === 1 ? '' : 's'}`];
    if (judged.length) bits.push(`${judged.length} judged`);
    if (noAnswer.length) bits.push(`${noAnswer.length} not home`);
    if (atSea.length) bits.push(`${atSea.length} at sea`);
    return `<tr class="${mine ? 'on' : ''}"><td><span class="mono s">${esc(goal.id)}</span> <b>${esc(clamp(goal.text, 88))}</b></td>
      <td>${pill(goal.status || 'open')}</td><td class="s">${bits.join(' · ')}</td>
      <td class="mono s">${last ? esc(last.name) : '–'}</td><td class="s">${next}</td></tr>`;
  }).join('');

  // each goal: what it decides on the charter, its voyages and their verdicts, and the charter's own answer
  const groups = [...goalsInOrder.map((g) => V.filter((v) => v.goal && v.goal.id === g)), V.filter((v) => !v.goal)].filter((x) => x.length);
  const card = (vs: VerdictVoyage[]) => {
    const g = vs[0].goal;
    const rowsDecided: VerdictCharterRow[] = g ? (g.params || []).map((k: string) => rowOf[k]).filter((x): x is VerdictCharterRow => Boolean(x)) : [];
    const head = g
      ? `<div class="vgoal"><span class="mono s">${esc(g.id)}</span> <b>${esc(g.text)}</b> <span class="${pillCls(g.status === 'done' ? 'good' : g.status === 'partly' ? 'accent' : '')}">${esc(g.status || 'open')}</span>
         ${rowsDecided.length ? `<span class="s">decides</span> ${rowsDecided.map((x) => `<span class="vrow ${esc(x.state || '')}" title="${esc(x.group)}: ${esc(x.name)} is ${esc(x.state || '')}; the ${esc(r.preset)} has ${esc(x.value || '–')}">${esc(x.name)} <i>${esc(x.state || '')}</i></span>`).join(' ')}` : ''}</div>
         ${g.words ? `<div class="vwords"><span class="s">the charter's answer:</span> ${esc(g.words)}</div>` : ''}`
      : `<div class="vgoal"><b>Voyages answering no charter goal</b></div>`;
    return `<div class="vcard">${head}${vs.map((v) => `<div class="vvoy">
        <div class="vline">${pill(v.verdict)} <b class="mono">${esc(v.name)}</b> <span class="s">${esc(v.status)} · ${mins(v.minutes)} · ${usd(v.cost)}</span></div>
        ${v.changed && v.changed.length ? `<div class="s">changed: ${v.changed.map((c: string) => esc(c)).join('; ')}</div>` : v.question && v.verdict !== 'control' ? `<div class="s">asked: ${esc(v.question)}</div>` : ''}
        <div>${esc(v.why)}</div></div>`).join('')}</div>`;
  };

  // every voyage on every scorecard point, as a multiple of its mark
  const keys = Object.keys(d.names);
  const matrix = `<div class="scroll"><table class="selbooks vmatrix"><thead><tr><th>voyage</th><th></th>${keys.map((k) => `<th title="${esc(d.groups[k])}: ${esc(d.names[k])}">${esc(d.names[k])}</th>`).join('')}</tr></thead><tbody>${V.map((v) => `<tr><td class="mono">${esc(v.name)}</td><td>${pill(v.verdict)}</td>${keys.map((k) => {
      const p = v.points[k], x = p ? (p.ratio ?? null) : null;
      return `<td class="vcell ${cellTone(x)}" title="${esc(d.names[k])}: ${p && p.raw != null ? p.raw.toFixed(3) : 'not read'}${x != null ? `, ${x.toFixed(2)}× its mark` : ''}">${x == null ? '–' : x.toFixed(2)}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div>`;

  el.innerHTML = `<div class="vlead">${lead}</div>
    <div class="vtiles">${tiles.map(([k, v, s]) => `<div class="vtile"><div class="k">${k}</div><div class="vbig">${v}</div><div class="s">${s}</div></div>`).join('')}</div>
    ${goalRows ? `<div class="scroll vtablewrap"><table class="vtable"><thead><tr><th>goal</th><th>state</th><th>voyages</th><th>newest</th><th>next</th></tr></thead><tbody>${goalRows}</tbody></table></div>` : ''}
    <details class="vmore"><summary><b>Every goal and every voyage</b> <span class="s">the arm-by-arm verdicts, what each changed, and the charter's answer</span></summary>
      <div class="s mt">Each arm is read against its control, the voyage it changes one thing from. It worked if it reads the unseen books better by more than two seeds of one voyage differ (${d.spread.toFixed(3)} bits a byte) and loses no mark; it failed if it reads them worse by more than that, or loses a mark.</div>
      <div class="vcards">${groups.map(card).join('')}</div>
    </details>
    <details class="vmore"><summary><b>Every voyage against every mark</b> <span class="s">1 is the mark; green clears it, amber is past half way, red is short</span></summary>${matrix}</details>`;
}

// The scorecard (13 November, Justin: the chart "should determine rather the most important metrics from all the
// research and the industry standard tests"): the points /api/scorecard chooses, each reading ÷ its mark, for this
// size's newest voyage, Qwen3 4B and Pythia 70M; the table under it gives every raw reading, its mark and its source.
let journeyKey = '';
const CAP_HI = 3, CAP_LO = -1;  // the chart's window: a point past it is drawn at the edge and read in the table
async function sizeJourney(r: SizeRung): Promise<void> {
  const el = document.getElementById('sizejourney'); if (!el) return;
  const url = `/api/scorecard?preset=${encodeURIComponent(r.preset)}`
    + (selection.names.length ? `&runs=${encodeURIComponent(pageRuns.map((x) => x.run_id || '').join(','))}` : '');
  let d: ScorecardPayload;
  try { d = await api<ScorecardPayload>(url); }
  catch { el.innerHTML = `<div class="${emptyCls()}">the scorecard could not be read (a dashboard server started before it has to be restarted)</div>`; return; }
  const pts = d.points || [];
  const key = JSON.stringify(pts) + selectionSig();
  if (key === journeyKey && el.querySelector('canvas')) return;
  journeyKey = key;
  const { plotEl, layout, C } = await chart();
  const { discoveryOf, discoveryHref } = await import('../../lib/charterResearch');
  const marked = pts.filter((p) => p.mark != null);
  const xs = marked.map((p) => `${p.group}: ${p.name}`);
  const clip = (v: number | null) => (v == null ? null : Math.max(CAP_LO, Math.min(CAP_HI, v)));
  const ours = d.runs ? `${r.preset} (median of ${d.runs})` : `${r.preset} (${d.voyage || 'no voyage'})`;
  const lines: [ScorecardSeriesKey, string, string, string | undefined][] = [['qwen', d.refs.qwen + ' (chains)', C.accent, undefined], ['peer', d.refs.peer + ' (nearest size)', C.muted, 'dash'], ['ours', ours, C.good || tok('green-4'), undefined]];
  plotEl(el, lines.filter(([k]) => marked.some((p) => p[k] != null)).map(([k, name, color, dash]) => ({
    type: 'scatter', mode: 'lines+markers', name, x: xs, y: marked.map((p) => clip(p[k])),
    line: { color, width: k === 'ours' ? 2.5 : 1.5, dash }, marker: { size: k === 'ours' ? 8 : 5 }, connectgaps: false,
  })), {
    ...layout({}), height: 400, margin: { l: 56, r: 16, t: 30, b: 120 },
    xaxis: { tickangle: -35, tickfont: { size: 10 }, gridcolor: C.line },
    yaxis: { title: 'reading ÷ its mark', gridcolor: C.line, range: [CAP_LO, CAP_HI] },
    legend: { orientation: 'h', x: 0, y: 1.02, yanchor: 'bottom', font: { size: 10 } }, showlegend: true,
    shapes: [{ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: 1, y1: 1, line: { color: C.text, dash: 'dot' } }],
  });
  const f = (x: number | null, unit = '') => (x == null ? '–' : unit === 'right' || unit === 'prompts right' ? `${(100 * x).toFixed(1)}%` : x.toFixed(3));
  const cell = (p: ScorecardPoint, k: ScorecardSeriesKey) => `<td class="text-right tabular-nums">${f(p.raw[k], p.unit)}${p[k] != null ? ` <span class="s">${p[k]!.toFixed(2)}×</span>` : ''}</td>`;
  const note = document.getElementById('sizejourneynote');
  if (note) note.innerHTML = `<div class="scroll mt"><table class="selbooks scoretable"><thead><tr><th>point</th><th>what it reads</th><th class="text-right">mark</th><th class="text-right">${esc(r.preset)}</th><th class="text-right">${esc(d.refs.qwen)}</th><th class="text-right">${esc(d.refs.peer)}</th><th>the field</th></tr></thead><tbody>${pts.map((p) => {
      const disc = p.source ? discoveryOf(p.source) : null;
      const markText = p.mark == null ? '<span class="s">none signed</span>' : p.kind === 'lower' ? `≤ ${f(p.mark)}${d.below ? ` <span class="s">(best ${esc(d.below)})</span>` : ''}` : f(p.mark, p.unit) + (p.chance != null ? ` <span class="s">(chance ${f(p.chance, p.unit)})</span>` : '');
      return `<tr><td><b>${esc(p.group)}</b> · ${esc(p.name)}${p.when === 'home' ? ' <span class="s">(read at home)</span>' : ''}${p.from ? `<div class="s">from ${esc(p.from)}: the voyage shown has not been read on it</div>` : ''}</td>
        <td class="s">${esc(p.why)} <span class="mono">(${esc(p.unit)})</span></td>
        <td class="text-right tabular-nums">${markText}</td>${cell(p, 'ours')}${cell(p, 'qwen')}${cell(p, 'peer')}
        <td class="s">${disc && p.source ? `<a href="${esc(discoveryHref(p.source))}">${esc(disc.title)}</a>` : '–'}</td></tr>`;
    }).join('')}</tbody></table></div>
    <div class="s mt">Each point is its reading divided by its mark, so 1 is the mark on every axis (for the books, lower is better and the ratio is mark ÷ reading; for ARC-Easy it is the gain over chance ÷ the mark's). The chart is clipped at ${CAP_LO} and ${CAP_HI}: Qwen3 4B's chaining runs far off the top, and the table has the true values. Coding, agent and long-context tests are not on it: nothing at this size reads them yet.</div>`;
}
/** Where the voyage's clock has gone and what it costs (13 November: on the 50m shelf only 37% of the time at sea was
 *  training; the evaluators' readings took more than the steps did). */
function clockLine(c: WatchClock | null | undefined, atSea: boolean): string {
  if (!c || !c.train_s) return '';
  const total = (c.train_s || 0) + (c.read_s || 0) + (c.other_s || 0) || 1;
  const pc = (x: number | null | undefined) => Math.round(100 * (x || 0) / total);
  const usd = (x: number | null | undefined) => (x == null ? '–' : `$${x.toFixed(2)}`);
  return `<div class="wclock"><div class="wclockbar" title="training ${hms(c.train_s)} · readings ${hms(c.read_s || 0)} · other ${hms(c.other_s || 0)}">
      <i class="train" style="width:${pc(c.train_s)}%"></i><i class="read" style="width:${pc(c.read_s)}%"></i><i class="other" style="width:${pc(c.other_s)}%"></i></div>
    <div class="s"><b>training ${pc(c.train_s)}%</b> (${hms(c.train_s)}) · <b>readings ${pc(c.read_s)}%</b> (${hms(c.read_s || 0)}) · other ${pc(c.other_s)}% (setup, loading, checkpoints)${c.dph
      ? ` · ${usd(c.spent)} spent at $${c.dph.toFixed(3)}/h${atSea ? `, about ${usd(c.projected)} at home, of which the readings are about ${usd(c.projected != null ? c.projected * (c.read_s || 0) / total : null)}` : ''}`
      : ''}</div></div>`;
}

/** How old the newest reading is (13 November: the page said "the panel reads again every 30 s" while the newest
 *  reading was minutes old; a ship abroad sends its readings home in batches, so a few minutes is normal and twenty
 *  is not). */
const STALE_S = 20 * 60;
function freshLine(ago: number | null | undefined, atSea: boolean): string {
  if (ago == null || !atSea) return '';
  const old = ago > STALE_S;
  const age = ago < 120 ? `${Math.round(ago)} s` : `${Math.round(ago / 60)} min`;
  return `<div class="s">${old ? `<span class="${pillCls('bad')}">no reading for ${age}</span> past ${STALE_S / 60} min the ship may have stalled; check its log`
    : `newest reading ${age} old · readings come home in batches; the panel looks every 30 s`}</div>`;
}

let watchTimer: number | undefined = undefined;
let watchPreset = '';
async function drawWatch(r: SizeRung, path: string): Promise<void> {
  const head = document.getElementById('watchhead'); if (!head) return;
  if (watchPreset !== r.preset) { watchPreset = r.preset; }
  if (watchTimer) window.clearTimeout(watchTimer);
  let d: WatchPayload;
  const watchRun = selection.names.length === 1 ? selection.names[0] : '';
  try {
    d = await api<WatchPayload>(`/api/watch?preset=${encodeURIComponent(r.preset)}${watchRun ? `&run=${encodeURIComponent(watchRun)}` : ''}`);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e || '');
    const needsLogin = /401|log in/i.test(msg);
    head.innerHTML = needsLogin
      ? `<div class="${emptyCls()}"><a class="underline" href="/login?next=${encodeURIComponent(location.pathname)}">Log in</a> to watch live training telemetry.</div>`
      : `<div class="${emptyCls()}">the voyage could not be read (${esc(msg || 'dashboard unavailable')})</div>`;
    return;
  }
  const again = (): void => { if (isSizePage(location.pathname) && sizeAddress(path).tab === 'training') void drawWatch(r, path); };
  if (d.voyage && d.voyage.status === 'at sea') watchTimer = window.setTimeout(again, 30000);
  if (!d.voyage) { head.innerHTML = `<div class="${emptyCls()}">no voyage of this size on the ledger yet</div>`; return; }
  const v = d.voyage, w = d.where, M = (x: number | null | undefined) => x == null ? '–' : `${(x / 1e6).toFixed(x < 1e8 ? 1 : 0)}M`;
  const pct = w.total_steps ? Math.min(100, 100 * w.step / w.total_steps) : 0;
  head.innerHTML = `<div class="wtop"><span class="${pillCls(v.status === 'at sea' ? 'running' : 'good')}">${esc(v.status)}</span> <b class="mono">${esc(v.name)}</b>
      <span class="s">${esc((v.model || {}).preset || '')} · ${esc((v.model || {}).positions || '')} · lr ${v.lr ?? '–'}${v.fitout ? ` · fitout ${esc(v.fitout.key)}${v.fitout.variation ? ' ~ ' + esc(v.fitout.variation) : ''}` : ''}</span></div>
    <div class="wnums"><div><b>${w.step.toLocaleString()}</b><span class="s"> of ${w.total_steps ? Math.round(w.total_steps).toLocaleString() : '–'} steps</span></div>
      <div><b>${M(w.tokens)}</b><span class="s"> of ${M(w.tokens_total)} tokens</span></div>
      <div><b>pass ${w.pass ?? '–'}</b><span class="s"> of ${w.passes}</span></div>
      <div><b>${w.tokens_per_s ? Math.round(w.tokens_per_s).toLocaleString() : '–'}</b><span class="s"> tokens a second</span></div>
      <div><b>${hms(w.elapsed_s)}</b><span class="s"> sailing</span></div>
      <div><b>${v.status === 'at sea' ? hms(w.eta_s) : v.status === 'finished' ? 'home' : esc(v.status)}</b><span class="s">${v.status === 'at sea' ? ' to go (readings included)' : ''}</span></div></div>
    <div class="wprog"><i style="width:${pct}%"></i></div>
    ${clockLine(d.clock, v.status === 'at sea')}
    ${freshLine(w.last_reading_s_ago, v.status === 'at sea')}
    ${selection.label ? `<div class="s">watching ${esc(selection.label)}; the run picker above changes it</div>` : ''}`;
  const all = [...(d.stages || []), ...(d.post || [])];
  const passes = all.reduce((a: number, s) => a + (s.passes || 1), 0) || 1;
  const herePass = (w.pass || 1) - 1 + ((w.tokens_total ? (w.tokens % (w.tokens_total / w.passes)) / (w.tokens_total / w.passes) : 0));
  // each stage's first pass in the voyage's count (13 November: every stage's first pass was drawn as "now",
  // so the ogden stage read 21% while the voyage was still on the shelf)
  const offsets = all.map((_, si: number) => all.slice(0, si).reduce((a: number, s) => a + (s.passes || 1), 0));
  const stagesEl = document.getElementById('watchstages');
  if (stagesEl) stagesEl.innerHTML = `<div class="wstagebar">${all.map((s, si: number) => {
      const width = 100 * (s.passes || 1) / passes;
      const isThis = si < d.stages.length;
      const cells = Array.from({ length: s.passes || 1 }, (_, k0) => {
        const k = offsets[si] + k0;
        const state = !isThis ? 'later' : (k < Math.floor(herePass) ? 'done' : k === Math.floor(herePass) ? 'now' : 'later');
        const fill = state === 'now' ? Math.round(100 * (herePass - Math.floor(herePass))) : state === 'done' ? 100 : 0;
        return `<div class="wpass ${state}" title="${esc(s.name)}, pass ${k + 1} of ${s.passes}"><i style="width:${fill}%"></i><span>pass ${k + 1}</span></div>`;
      }).join('');
      return `<div class="wstage" style="flex:${width}"><div class="wsname"><b>${esc(s.phase)}</b>${s.name !== s.phase ? ` · ${esc(s.name)}` : ''} <span class="s">${esc((s.library || '').replace('lists/', ''))}${s.lr ? ` · lr ${s.lr}` : ''}</span></div><div class="wpasses">${cells}</div></div>`;
    }).join('')}</div>${d.post.length ? '' : '<div class="s">no post-training: this voyage is pretraining only</div>'}${scaffoldBar(d.scaffold, w.tokens)}`;
  const drawn = document.getElementById('watchdrawn');
  if (drawn) drawn.innerHTML = d.drawn.length ? `<div class="s">cards drawn, in order (the deck's rules):</div><div class="wchips">${d.drawn.map((c) => `<span class="wchip"><img src="/art/${esc(c.card)}.webp" alt="" onerror="this.style.display='none'"><b>${esc(c.card.replace(/_/g, ' '))}</b><span class="s">${M(c.tokens)} tokens${c.layer != null ? ` · layer ${c.layer}` : ''}</span></span>`).join('')}</div>` : '<div class="s">no card drawn yet</div>';
  const { plot, layout, C, PALETTE, empty } = await chart();
  const S = d.series, xs = (p: [number, number][]) => p.map((q) => q[0] / 1e6), ys = (p: [number, number][]) => p.map((q) => q[1]);
  const lay = (yt: string, extra: Partial<ChartLayout> = {}): ChartLayout => layout({ xaxis: { title: 'tokens read (millions)', gridcolor: C.line }, yaxis: { title: yt, gridcolor: C.line }, showlegend: true, ...extra });
  const line = (k: string, name: string, i: number, more: Partial<ChartTrace> = {}): ChartTrace[] => { const pts = S[k]; return pts && pts.length ? [{ type: 'scatter', mode: pts.length > 30 ? 'lines' : 'lines+markers', name, x: xs(pts), y: ys(pts), line: { color: PALETTE[i % PALETTE.length] }, ...more }] : []; };
  plot('watchloss', [...line('loss', 'loss', 0), ...line('lr', 'learning rate', 1, { yaxis: 'y2' }), ...line('scaffold_loss', 'scaffold pull (distance from the pattern)', 6), ...line('scaffold_weight', 'scaffold weight', 7, { yaxis: 'y2', line: { color: PALETTE[7 % PALETTE.length], dash: 'dot' } })], lay('loss (nats a token)', { yaxis2: { overlaying: 'y', side: 'right', title: 'learning rate', showgrid: false } }));
  // this voyage against the size's other voyages at the same tokens read (13 November: the chart drew this voyage
  // alone, so it could not say whether it was winning); the others thin, each in its own colour, this one bold
  const others: ChartTrace[] = (d.others || []).map((o, i: number) => ({ type: 'scatter', mode: o.points.length > 30 ? 'lines' : 'lines+markers', name: o.name,
    x: xs(o.points), y: ys(o.points), line: { color: PALETTE[(i + 3) % PALETTE.length], width: 1 }, marker: { size: 3 } }));
  // the axis on the readings, not from zero: the voyages differ by a few hundredths
  const bpbAll = [...(S.bpb || []), ...(d.others || []).flatMap((o) => o.points)].map((q) => q[1]);
  const bpbPad = bpbAll.length ? (Math.max(...bpbAll) - Math.min(...bpbAll)) * 0.06 || 0.05 : 0;
  const bpbLay = lay('bits per byte', bpbAll.length ? { yaxis: { title: 'bits per byte', gridcolor: C.line, range: [Math.min(...bpbAll) - bpbPad, Math.max(...bpbAll) + bpbPad] } } : {});
  if (S.bpb && S.bpb.length) plot('watchbpb', [...others, ...line('bpb', `${v.name} (this voyage)`, 2, { line: { color: C.good, width: 3 }, marker: { size: 6 } })], bpbLay);
  else if (others.length) plot('watchbpb', others, bpbLay);
  else empty('watchbpb', 'the judge books are read every 640 steps');
  plot('watchshapes', [...line('upos', 'part of speech', 3), ...line('ogden', 'Ogden kind', 4), ...line('keyed', 'keyed word', 5)], lay('right', { yaxis: { tickformat: '.0%', gridcolor: C.line, title: 'top guess right' } }));
  const marks: [string, string, number][] = [['previous_word', 'previous-word', 0.5], ['nevermore', 'induction (Nevermore look, one head)', 0.3], ['nevermore_shared', 'induction (two heads of a layer together)', 0.3], ['comparator', 'comparator', 0.3], ['words_back', 'words back', 0.3], ['mover', 'mover', 0.2]];
  plot('watchcards', marks.flatMap(([k, n], i) => line(k, n, i)), lay('reading', { shapes: [...new Set(marks.map((m) => m[2]))].map((y) => ({ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: y, y1: y, line: { color: C.accent, dash: 'dot', width: 1 } })) }));
  plot('watchchain', [...line('copy_gain', 'copy gain (nats)', 0), ...line('one_hop', 'one-hop lift', 1), ...line('cause', 'cause gain', 2)], lay('', { shapes: [{ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: 0, y1: 0, line: { color: C.line } } as ChartShape] }));
  const log = document.getElementById('watchlog'); if (log) log.textContent = d.log.join('\n');
}

const DEPTH_CARDS: [string, string][] = [['previous_word', 'previous-word'], ['duplicate_word', 'duplicate-word'], ['induction', 'induction'],
  ['natural_book', 'the Nevermore'], ['attention_sink', 'the sink'], ['delimiter', 'the delimiter'],
  ['offset_2', 'words back'], ['rare_word', 'the rare word'], ['premise_marker', 'premise-marker'],
  ['comparator', 'the comparator'], ['bridge', 'the bridge'], ['mover', 'the mover']];
async function drawDepth(r: SizeRung): Promise<void> {
  // the depth belongs in the Training tab's Instruments section, not appended to the whole page
  const panel = document.getElementById('rungover'); if (!panel) return;
  let d: DepthPayload; try { d = await api<DepthPayload>(`/api/depth?preset=${encodeURIComponent(r.preset)}&sop=${encodeURIComponent(sopPick)}`); } catch { return; }
  const shapes = Object.entries(d.shapes || {}); if (!shapes.length) { panel.innerHTML = ''; return; }
  panel.innerHTML = `<h2>The depth <span class="note">every shape of this size, drawn against its layers: the deck's order on the vertical axis, depth on the horizontal. Each row is shaded against its own strongest layer, so a card is found where its colour is strongest (the rows are not on one scale: hover a cell for its reading); the last column is the layer it is read best in. In Qwen3 4B the copy cards sit two-thirds down; in the 300k there are only two layers to sit in</span></h2>` +
    shapes.map(([preset, s]) => {
      const layers = s.layers;
      const rows = DEPTH_CARDS.filter(([k]) => s.cards[k]).map(([k, label]) => {
        // each row against its own strongest layer (13 November: against the table's largest number, the
        // delimiter's 10.3, every other card was too faint to see where it sits)
        const vals = s.cards[k]!, best = vals.indexOf(Math.max(...vals)), max = Math.max(1e-9, ...vals);
        return `<tr><td class="s">${esc(label)}</td>` + Array.from({ length: layers }, (_, i) => {
          const v = vals[i] ?? 0, a = Math.max(0, v / max);
          return `<td title="${esc(label)} at layer ${i}: ${v}" style="background:color-mix(in srgb, var(--accent) ${Math.round(a * 85)}%, transparent)"></td>`;
        }).join('') + `<td class="s">L${best}</td></tr>`;
      }).join('');
      return `<div class="k mt">${esc(preset)} — ${layers} layers <span class="s">(${esc(String(s.run || '').slice(0, 44))}, ${esc(s.status || '')})</span></div>
        <div class="scroll"><table class="selbooks depthgrid"><thead><tr><th></th>${Array.from({ length: layers }, (_, i) => `<th class="s">${i}</th>`).join('')}<th>found</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    }).join('');
}
async function drawLossChart(r: SizeRung): Promise<void> {
  const { plot, layout, C, PALETTE, empty } = await chart();
  try {
    const curves = await api<RungCurve[]>('/api/rung?preset=' + encodeURIComponent(r.preset) + '&limit=' + (selection.names.length ? 0 : 12));
    const mine = curves.filter((c) => c.steps.length && inSelection(c));
    if (!mine.length) empty('losschart', selection.names.length ? 'no training curve for this charter yet' : 'no training at this size yet');
    else if (medianMode() && mine.length > 1) {
      const med = medianSeries(mine.map((c) => ({ x: c.steps, y: c.loss })));
      const faint = mine.map((c) => ({ type: 'scatter', mode: 'lines', name: c.ship || c.name || '', x: c.steps, y: c.loss, line: { color: C.line, width: 0.6 }, showlegend: false, hoverinfo: 'skip' }));
      plot('losschart', [...faint, { type: 'scatter', mode: 'lines', name: `median · ${selLabel()}`, x: med.x, y: med.y, line: { color: C.accent, width: 2 } }],
        layout({ xaxis: { title: 'step', gridcolor: C.line }, yaxis: { title: 'loss', gridcolor: C.line } }));
    } else {
      plot('losschart', mine.map((c, i: number) => ({ type: 'scatter', mode: 'lines', name: c.ship || c.name || '', x: c.steps, y: c.loss, line: { color: PALETTE[i % PALETTE.length], width: 1.5 } })),
        layout({ xaxis: { title: 'step', gridcolor: C.line }, yaxis: { title: 'loss', gridcolor: C.line } }));
    }
  } catch { empty('losschart', 'could not load the curves'); }
}

// ---- The discoveries payload (the waypoints' goals and stars) ------------------------------------
let reachData: DiscoveriesPayload | null = null, reachAt = 0, reachKey = '';
async function reach(ladder: SizeLadder): Promise<DiscoveriesPayload | null> {
  void ladder;
  const q = selection.names.length ? `?runs=${encodeURIComponent(pageRuns.map((x) => x.run_id || '').join(','))}` : '';
  const key = selectionSig() + '|' + pageRuns.length;
  if (!reachData || reachKey !== key || Date.now() - reachAt > 30000) {
    try { reachData = await api<DiscoveriesPayload>('/api/discoveries' + q); reachAt = Date.now(); reachKey = key; } catch { /* keep */ }
  }
  return reachData;
}
function coverage(data: DiscoveriesPayload, ladder: SizeLadder, preset: string): CoverageRow[] {
  const kts = data.known_tricks || [], wps = data.waypoints || [], me = classRank(ladder, preset);
  const performedBy = (t: KnownTrick): string[] => { const ft = t.fleet && (data.tricks || []).find((x) => x.key === t.fleet); return ft ? ft.ships.filter((x) => x.performed_at != null).map((x) => x.preset) : []; };
  return wps.map((w) => {
    const ts = kts.filter((t) => t.waypoint === w.key && !t.taught);
    let here = 0, inherited = 0;
    for (const t of ts) {
      const by = performedBy(t);
      if (by.includes(preset)) here++;
      else if (by.some((p: string) => classRank(ladder, p) < me)) inherited++;
    }
    return { key: w.key, name: w.name, total: ts.length, here, inherited, open: ts.length - here - inherited };
  });
}
function drawGoalNotes(r: SizeRung, ladder: SizeLadder): void { void r; void ladder; }
const FAMILY: Record<string, string> = { position: 'position', copying: 'copying', circuit: 'the indirect-object circuit', suppression: 'suppression', structure: 'grammar and reference', task: 'the task' };
async function starsInReach(r: SizeRung, ladder: SizeLadder): Promise<void> {
  const d = await reach(ladder); if (!d) return;
  const me = classRank(ladder, r.preset), heads = d.known_heads || [];
  const inReach = heads.filter((h): h is KnownHead & { expected_from: string } => !!h.expected_from && classRank(ladder, h.expected_from) <= me).sort((a, b) => classRank(ladder, a.expected_from) - classRank(ladder, b.expected_from));
  const next = heads.filter((h) => h.expected_from && classRank(ladder, h.expected_from) === me + 1);
  const nextEl = document.getElementById('reachnext'); if (nextEl) nextEl.textContent = next.length ? `next in reach, one size up: ${next.map((h) => h.name).join(', ')}` : '';
  const tb = document.querySelector('#reachtable tbody');
  if (tb) tb.innerHTML = inReach.length ? inReach.map((h) => {
    const st = h.star && (d.stars || []).find((x) => x.key === h.star);
    let cell = '<td data-sort="9" class="s">not measured yet</td>';
    if (st) {
      const mine = st.ships.filter((x) => x.preset === r.preset), lit = mine.filter((x) => x.steps_to_lit != null), sh = mine.filter((x) => x.shared_steps_to_lit != null);
      const best = Math.max(-1, ...mine.map((x) => x.best ?? -1));
      cell = !mine.length ? '<td data-sort="8" class="s">measured, but no voyage of this size has a reading yet</td>'
        : `<td data-sort="${lit.length ? 0 : sh.length ? 1 : 2}">${lit.length ? `<span class="${pillCls('good')}">lit</span>` : sh.length ? `<span class="${pillCls('accent')}">lit shared</span>` : `<span class="${pillCls('')}">not lit yet</span>`}
          ${lit.length ? `on ${lit.length}` : sh.length ? `on ${sh.length}` : `best ${fmt(best)}`} of ${mine.length} sailings · threshold ${st.threshold}</td>`;
    }
    return `<tr><td><b>${esc(h.name)}</b></td><td>${esc(FAMILY[h.family] || h.family)}</td><td data-sort="${classRank(ladder, h.expected_from)}">${classLink(ladder, h.expected_from)}</td>
      <td class="s">${esc(h.expected_why || '')}</td>${cell}</tr>`;
  }).join('') : '<tr><td colspan="5" class="' + emptyCls(true) + '">no kind of head is expected this small</td></tr>';
}

// ---- the hand, waypoint by waypoint ---------------------------------------------------------------
let wpData: WaypointsPayload | null = null;
const hand = { run: null as string | null, idx: null as number | null, timer: 0 };
const handRuns = (): (WaypointRun & { hands: WaypointHand[] })[] => wpData ? wpData.runs.filter((x): x is WaypointRun & { hands: WaypointHand[] } => !!(x.hands && x.hands.length)) : [];
function drawHand(prevIdx: number | null = null): void {
  const el = document.getElementById('hand'), pick = document.getElementById('handrun') as HTMLSelectElement | null, slider = document.getElementById('handstep') as HTMLInputElement | null;
  const tools = document.querySelector<HTMLElement>('#handpanel .handtools'), runs = handRuns();
  if (!el || !tools || !pick || !slider) return;
  if (!runs.length) {
    tools.hidden = true;
    el.innerHTML = `<div class="${emptyCls()}">no voyage at this size has per-head Nevermore scores yet; they arrive with the queue (every 250 steps) and <span class="mono">scripts/score_nevermore.sh</span></div>`;
    return;
  }
  tools.hidden = false;
  const ids = runs.map((x) => x.run_id).join(',');
  if (pick.dataset.ids !== ids) {
    pick.innerHTML = [...runs].reverse().map((x) => `<option value="${esc(x.run_id)}">${esc(x.ship || x.name)} · ${esc(x.name)}</option>`).join('');
    pick.dataset.ids = ids;
  }
  const chosen = selection.names.length === 1 ? runs.find((x) => x.name === selection.names[0]) : null;
  if (chosen) hand.run = chosen.run_id;
  else if (!runs.some((x) => x.run_id === hand.run)) hand.run = runs[runs.length - 1].run_id;
  pick.value = hand.run || '';
  const run = runs.find((x) => x.run_id === hand.run);
  if (!run || !wpData) return;
  const hs = run.hands, last = hs.length - 1;
  const i = hand.idx == null ? last : Math.min(hand.idx, last);
  slider.max = String(last); slider.value = String(i); slider.disabled = last === 0;
  const label = document.getElementById('handlabel');
  if (label) label.textContent = `step ${hs[i].step} · reading ${i + 1} of ${hs.length}${hand.idx == null ? ' (latest, live)' : ''}`;
  renderHand(el, hs[i], wpData.nevermore_threshold, prevIdx != null ? hs[prevIdx] : null);
}
function stopDeal(): void { window.clearInterval(hand.timer); hand.timer = 0; const b = document.getElementById('handplay'); if (b) b.textContent = '▶ play'; }

function wireHand(): void {
  const pick = document.getElementById('handrun') as HTMLSelectElement | null;
  const slider = document.getElementById('handstep') as HTMLInputElement | null;
  const play = document.getElementById('handplay');
  if (pick) pick.onchange = () => { stopDeal(); hand.run = pick.value; hand.idx = null; drawHand(); };
  if (slider) slider.oninput = () => {
    stopDeal();
    const run = handRuns().find((x) => x.run_id === hand.run);
    if (!run) return;
    const was = hand.idx ?? run.hands.length - 1, v = +slider.value;
    hand.idx = v >= run.hands.length - 1 ? null : v;
    drawHand(v > was ? was : null);
  };
  if (play) play.onclick = () => {
    if (hand.timer) { stopDeal(); return; }
    const run = handRuns().find((x) => x.run_id === hand.run);
    if (!run) return;
    hand.idx = 0; drawHand();
    play.textContent = '❚❚ pause';
    hand.timer = window.setInterval(() => {
      const last = run.hands.length - 1, was = hand.idx;
      if (was == null || was >= last) { hand.idx = null; stopDeal(); drawHand(); return; }
      hand.idx = was + 1; drawHand(was);
    }, 900);
  };
}
async function renderWaypoints(r: SizeRung, ladder: SizeLadder): Promise<void> {
  const { info } = await import('../../lib/info');
  const { runCells } = await import('./scoring');
  let d: WaypointsPayload;
  try { d = await api<WaypointsPayload>('/api/waypoints?preset=' + encodeURIComponent(r.preset) + '&limit=' + (selection.names.length ? 0 : RECENT)); } catch { return; }
  d.runs = (d.runs || []).filter((x) => inSelection(x));
  const key = JSON.stringify(d) + selectionSig();
  // the hand table is the panel this draws into; with none on the page the body stands in so the data is still kept
  if (!undrawn(document.getElementById('waypointtable') || document.body, 'waypoints', key)) return;
  wpData = d;
  drawHand();
  wireHand();
  const passage = document.getElementById('readpassage'); if (passage && d.natural_book) passage.dataset.book = d.natural_book;
  const thr = d.nevermore_threshold, found = d.trait_found, margin = d.trait_margin, core = d.core_traits;
  const stepCell = (v: number | null | undefined) => v === undefined ? '<td>–</td>' : v === null ? '<td data-sort="">not yet</td>' : `<td data-sort="${v}">step ${v}</td>`;
  const traitAt = (t: TraitSeries | null | undefined) => {
    if (!t || !t.best) return { found: undefined, learned: undefined };
    const best = t.best;
    const floorKeys: ('floor_bow' | 'floor_init')[] = ['floor_bow', 'floor_init'];
    const fl = (i: number) => Math.max(...floorKeys.map((k) => { const fk = t[k]; return (fk && fk.value[fk.step.indexOf(best.step[i])]) ?? -Infinity; }));
    const hasFloors = t.floor_bow || t.floor_init;
    const fi = best.value.findIndex((v: number) => v >= found);
    const li = hasFloors ? best.value.findIndex((v: number, i: number) => v >= found && v - fl(i) >= margin) : -2;
    return { found: fi < 0 ? null : best.step[fi], learned: li === -2 ? undefined : li < 0 ? null : best.step[li] };
  };
  const headEl = document.querySelector('#waypointtable thead');
  if (headEl) headEl.innerHTML = `<tr><th>ship</th><th>name</th><th>status</th><th>Nevermore formed</th>
    <th>real prose best${info('nevermore')}</th><th>random best${info('nevermore')}</th><th>Nevermores (real / random)</th><th>where</th><th>hand</th><th>copy gain${info('copygain')}</th>
    ${core.map((t: string) => `<th>${TRAIT_LABEL[t] || t} found</th><th>${TRAIT_LABEL[t] || t} learned</th>`).join('')}<th>language families found</th></tr>`;
  const bodyEl = document.querySelector('#waypointtable tbody');
  if (bodyEl) bodyEl.innerHTML = d.runs.length ? d.runs.map((x) => {
    const nv = x.nevermore, fams = Object.keys(x.traits).filter((t) => t.startsWith('family/'));
    const famFound = fams.filter((t) => traitAt(x.traits[t]).found != null).length;
    const a = firstAt(nv.natural_max_score, (v: number) => v >= thr), b = firstAt(nv.max_score, (v: number) => v >= thr);
    const formed = a === undefined && b === undefined ? undefined : [a, b].filter((v): v is number => v != null).sort((p, q) => p - q)[0] ?? null;
    const L = lastOf(nv.natural_best_layer) as number | null, H = lastOf(nv.natural_best_head) as number | null;
    const count = (k: string) => { const v = lastOf(nv[k]) as number | null; return v == null ? '–' : String(Math.round(v)); };
    return `<tr>${runCells(x)}${stepCell(formed)}<td>${fmt(lastOf(nv.natural_max_score), 3)}</td><td>${fmt(lastOf(nv.max_score), 3)}</td>
      <td>${nv.natural_count || nv.count ? `${count('natural_count')} / ${count('count')}` : '–'}</td>
      <td>${L == null ? '–' : `layer ${Math.round(L)}, head ${Math.round(H ?? 0)}`}</td><td>${miniHand(x.hands && x.hands[x.hands.length - 1], thr)}</td>
      <td>${fmt(lastOf(nv.natural_copy_gain) ?? lastOf(nv.copy_gain), 2)}</td>
      ${core.map((t: string) => { const q = traitAt(x.traits[t]); return stepCell(q.found) + stepCell(q.learned); }).join('')}
      <td>${fams.length ? `${famFound} of ${fams.length}` : '–'}</td></tr>`;
  }).join('') : `<tr><td colspan="${11 + 2 * core.length}" class="${emptyCls(true)}">no voyages at ${esc(r.preset)} yet</td></tr>`;
  const { plot, layout, C, PALETTE, empty } = await chart();
  const recent = d.runs.slice(-12);
  const lines = (pick: (x: WaypointRun) => StepValueSeries | null | undefined, id: string, title: string, msg: string, extra: Partial<ChartLayout> = {}) => {
    const rs = recent.filter((x) => { const s = pick(x); return !!(s && s.step.length); });
    if (!rs.length) return empty(id, msg);
    if (medianMode() && rs.length > 1) {
      const med = medianSeries(rs.map((x) => { const s = pick(x)!; return { x: s.step, y: s.value }; }));
      return plot(id, [
        ...rs.map((x) => { const s = pick(x)!; return { type: 'scatter', mode: 'lines', name: x.ship || x.name, x: s.step, y: s.value, line: { color: C.line, width: 0.6 }, showlegend: false, hoverinfo: 'skip' }; }),
        { type: 'scatter', mode: 'lines', name: `median · ${selLabel()}`, x: med.x, y: med.y, line: { color: C.accent, width: 2 } },
      ], layout({ xaxis: { title: 'step', gridcolor: C.line }, yaxis: { title, gridcolor: C.line }, ...extra }));
    }
    plot(id, rs.map((x, i: number) => { const s = pick(x)!; return { type: 'scatter', mode: 'lines+markers', name: x.ship || x.name, x: s.step, y: s.value,
      line: { color: PALETTE[i % PALETTE.length], width: 1.5 }, marker: { size: 4 } }; }),
      layout({ xaxis: { title: 'step', gridcolor: C.line }, yaxis: { title, gridcolor: C.line }, ...extra }));
  };
  const hline = (y: number): Partial<ChartLayout> => ({ shapes: [{ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: y, y1: y, line: { color: C.accent, dash: 'dot' } } as ChartShape] });
  const nvMsg = `no voyage at ${esc(r.preset)} has Nevermore scores on the ledger yet: queued voyages record them every 250 steps, loop voyages at their last step, and <span class="mono">scripts/score_nevermore.sh</span> scores every finished 1m and 9m voyage once. First test readings: none formed anywhere yet; Smaller Pieces (9m, vocabulary 4,096) has one forming in its top layer, 0.12 on real prose`;
  lines((x) => x.nevermore.natural_max_score || x.nevermore.max_score, 'nvchart', 'Nevermore score', nvMsg, { ...hline(thr), yaxis: { title: 'Nevermore score', gridcolor: C.line, range: [0, 1] } });
  lines((x) => x.nevermore.natural_copy_gain || x.nevermore.copy_gain, 'copychart', 'nats per token', nvMsg);
  for (const t of core) lines((x) => x.traits[t] && x.traits[t]!.best, 'trait-' + t, 'held-out AUC',
    `no voyage at ${esc(r.preset)} has trait probes yet; add <span class="mono">probes</span> to eval.evaluators`, { ...hline(found), showlegend: false });
  void (async () => {
    try {
      const { stagesFor, common, band } = await import('../../lib/stages');
      const m = await stagesFor(recent.map((x) => x.run_id));
      band('#rung', common(m));
    } catch { /* stage bands are an overlay */ }
  })();
  document.querySelectorAll<HTMLElement>('[data-essay]').forEach((b) => {
    b.onclick = () => { void import('../../lib/reader').then((m) => m.openEssay(b.dataset.essay!)); };
  });
  const rp = document.getElementById('readpassage');
  if (rp) rp.onclick = () => { if (rp.dataset.book) void import('../../lib/reader').then((m) => m.openBook(rp.dataset.book!)); };
  void ladder;
}

// ---- the scoring boards ---------------------------------------------------------------------------
async function drawScience(r: SizeRung, runs: SizeRun[], capped: boolean): Promise<void> {
  void capped;
  const { info } = await import('../../lib/info');
  const { ART, LAW_COLS, SPLIT_LABEL, metricRows, runCells } = await import('./scoring');
  const none = (n: number) => `<tr><td colspan="${n}" class="${emptyCls(true)}">no voyages at ${esc(r.preset)} yet</td></tr>`;
  const sm = document.querySelector('#sciencemetrics tbody'); if (sm) sm.innerHTML = metricRows((r.metrics || []).filter((m) => !ART.has(m[0])));
  const am = document.querySelector('#artmetrics tbody'); if (am) am.innerHTML = metricRows((r.metrics || []).filter((m) => ART.has(m[0])));
  const sh = document.querySelector('#scienceboard thead');
  if (sh) sh.innerHTML = `<tr><th>ship</th><th>name</th><th>status</th><th>Forgotten Tomes${info('ft')}</th>
    <th>held-out bpb (en)${info('bpb')}</th>${Object.entries(SPLIT_LABEL).map(([k, l]) => `<th>${l}${info(k)}</th>`).join('')}</tr>`;
  const sb = document.querySelector('#scienceboard tbody');
  if (sb) sb.innerHTML = runs.length ? runs.map((x) => `<tr>${runCells(x)}<td>${fmt(x.ft_en)}</td><td>${fmt(x.bpb_en)}</td>
    ${Object.keys(SPLIT_LABEL).map((c) => `<td>${fmt(x.split?.[c])}</td>`).join('')}</tr>`).join('') : none(10);
  const cell = (m: number | null | undefined, ref: number | null | undefined, dg: number) => m == null ? '–' : `${fmt(m, dg)}${ref == null ? '' : ` <span class="s">/ ${fmt(ref, dg)}</span>`}`;
  const ah = document.querySelector('#artboard thead');
  if (ah) ah.innerHTML = `<tr><th>ship</th><th>name</th><th>status</th>${LAW_COLS.map((c) => `<th>${c[1]}${info(c[0])}<br><span class="s">model / ref</span>${info('modelref')}</th>`).join('')}</tr>`;
  const ab = document.querySelector('#artboard tbody');
  if (ab) ab.innerHTML = runs.length ? runs.map((x) => `<tr>${runCells(x)}
    ${LAW_COLS.map(([k, , dg]) => `<td>${cell(x.laws?.[k], x.ref?.[k], dg)}</td>`).join('')}</tr>`).join('') : none(3 + LAW_COLS.length);
  const { plot, layout, C, PALETTE, empty } = await chart();
  const split = runs.filter((x) => Object.values(x.split || {}).some((v) => v != null));
  if (!split.length) empty('splitchart', runs.length ? 'the split arrives when scripts/queue_9m.sh re-scores the finished voyages, after tonight\'s pool voyages' : 'no voyages at this size yet');
  else if (medianMode() && split.length > 1) plot('splitchart', [{ type: 'bar', name: `median · ${selLabel()}`, x: Object.values(SPLIT_LABEL),
    y: Object.keys(SPLIT_LABEL).map((c) => median(split.map((x) => x.split?.[c]).filter((v): v is number => typeof v === 'number'))), marker: { color: C.accent } }],
    layout({ barmode: 'group', yaxis: { title: 'bits per byte', gridcolor: C.line } }));
  else plot('splitchart', split.map((x, i: number) => ({ type: 'bar', name: x.ship || x.name || '', x: Object.values(SPLIT_LABEL),
    y: Object.keys(SPLIT_LABEL).map((c) => x.split?.[c] ?? null), marker: { color: PALETTE[i % PALETTE.length] } })),
    layout({ barmode: 'group', yaxis: { title: 'bits per byte', gridcolor: C.line } }));
  const ratioKeys = LAW_COLS.filter((c) => !c[0].endsWith('_js'));
  const laws = runs.filter((x) => Object.values(x.laws || {}).some((v) => v != null));
  if (!laws.length) empty('lawchart', runs.length ? 'the laws arrive with the same re-score' : 'no voyages at this size yet');
  else if (medianMode() && laws.length > 1) plot('lawchart', [{ type: 'bar', name: `median · ${selLabel()}`, x: ratioKeys.map((c) => c[1]),
    y: ratioKeys.map(([k]) => median(laws.map((x) => { const lv = x.laws?.[k], rv = x.ref?.[k]; return lv != null && rv ? lv / rv : null; }).filter((v): v is number => v != null))), marker: { color: C.accent } }],
    layout({ barmode: 'group', yaxis: { title: 'model ÷ books', gridcolor: C.line },
      shapes: [{ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: 1, y1: 1, line: { color: C.accent, dash: 'dot' } }] }));
  else plot('lawchart', laws.map((x, i: number) => ({ type: 'bar', name: x.ship || x.name || '', x: ratioKeys.map((c) => c[1]),
    y: ratioKeys.map(([k]) => { const lv = x.laws?.[k], rv = x.ref?.[k]; return lv != null && rv ? lv / rv : null; }), marker: { color: PALETTE[i % PALETTE.length] } })),
    layout({ barmode: 'group', yaxis: { title: 'model ÷ books', gridcolor: C.line },
      shapes: [{ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: 1, y1: 1, line: { color: C.accent, dash: 'dot' } }] }));
}

async function drawScoreLive(r: SizeRung): Promise<void> {
  const tb = document.querySelector('#sciencemetrics tbody'); if (!tb) return;
  tb.querySelectorAll('tr').forEach((tr) => { if ((tr as HTMLTableRowElement).cells.length < 5) (tr as HTMLTableRowElement).insertCell(-1).className = 'scorenow'; });
  let d: ClassScorePayload; try { d = await apiTtl<ClassScorePayload>('/api/class_score?preset=' + encodeURIComponent(r.preset) + (selection.names.length ? '&runs=' + encodeURIComponent(pageRuns.map((x) => x.run_id || '').join(',')) : ''), 60000); } catch { return; }
  // the best ship at this size, named: the crowned version can be behind it (the 21m's best ship,
  // 21m@v0.0.5, holds three cards while the crowned v1 holds two), so show both (10 November)
  const bs = document.getElementById('bestship');
  if (bs) {
    const label = d.ship || d.version;
    const ver = d.version && d.version !== d.ship ? ` <span class="s">${esc(d.version)}</span>` : '';
    const chain = d.chaining == null ? '–' : `${signed(d.chaining, 3)}${d.chaining <= 0.03 ? ' <span class="s">in the noise</span>' : ''}`;
    const crown = d.crowned && d.crowned !== d.version
      ? ` · crowned version ${esc(d.crowned)}${d.crowned_chaining != null ? ` (${signed(d.crowned_chaining, 3)})` : ''}` : '';
    const cards = d.held ? `${d.held} of 4 cards` : 'cards not read yet';
    bs.innerHTML = label
      ? `best ship ${narrowed() ? 'in this charter' : 'at this size'}: <a href="${d.ship_key ? shipHash(d.ship_key) : '#'}">${esc(label)}</a>${ver} · ${cards} · chaining ${chain}${crown}`
      : (narrowed() ? 'no voyage of this charter has been scored yet' : 'no ship at this size has been scored yet');
  }
  // bound to the "now" cell, not the table: drawScience rewrites the table body on every render, which empties
  // these cells, and the old module-level key then held the redraw back (18 November)
  const key = JSON.stringify(d); if (!undrawn(tb.querySelector('.scorenow') || tb, 'score', key)) return;
  const head = document.getElementById('scorenowhead'); if (head) head.innerHTML = d.version ? `now <span class="s">${esc(d.version)}</span>` : 'now';
  const cell = (name: string) => { const tr = [...(tb as HTMLTableSectionElement).rows].find((x: HTMLTableRowElement) => (x.cells[0].innerText || '').trim().toLowerCase() === name); return tr && tr.cells[4]; };
  const minis = (c: Record<string, boolean> | null | undefined) => minicards(c || {});
  const census = d.census ? (d.census.written ? (d.census.held != null ? `<div class="s">best cards held in the census: ${d.census.held} of 4, by ${esc(d.census.variation)}</div>` : '<div class="s">the census has no readings yet</div>') : '<div class="s">the census around its fitout has not landed yet</div>') : '';
  const c1 = cell('cards held');
  if (c1) c1.innerHTML = d.version ? `${minis(d.cards)} <b>${d.held} of 4</b>${census}` : `<span class="s">no version yet</span>${census}`;
  const c2 = cell('cause and effect');
  if (c2) c2.innerHTML = d.version ? causeCell(d.cause ?? null) : '<span class="s">no version yet</span>';
  const c3 = cell('chaining two facts');
  if (c3) c3.innerHTML = d.version ? `<span class="${d.chaining != null && d.chaining > 0.03 ? 'good' : 's'}" title="the mean lift on the four chaining tests; above 0.03 it leaves the noise">${d.chaining != null ? signed(d.chaining) : '–'}</span>${d.chaining != null && d.chaining <= 0.03 ? ' <span class="s">in the noise</span>' : ''}` : '<span class="s">no version yet</span>';
  if (d.ship_key && c1) c1.insertAdjacentHTML('beforeend', `<div class="s"><a href="/leaderboard/thorp/${encodeURIComponent(d.ship_key)}">${esc(d.version)}'s hand →</a></div>`);
}

async function drawTomes(r: SizeRung, allRuns: SizeRun[], ladder: SizeLadder): Promise<void> {
  const { info } = await import('../../lib/info');
  const scored = allRuns.filter((x): x is SizeRun & { ft_en: number } => x.ft_en != null);
  const best = [...scored].sort((a, b) => a.ft_en - b.ft_en)[0];
  const pick = [...new Set([best, ...scored.slice(-4)].filter((x): x is SizeRun & { ft_en: number } => Boolean(x)).map((x) => x.ship || x.name || ''))].filter(Boolean);
  const key = [r.preset, pick.join(','), Math.floor(Date.now() / 60000)].join('|');
  const head = document.querySelector('#tomestable thead'), body = document.querySelector('#tomestable tbody');
  if (!head || !body) return;
  if (!undrawn(body, 'tomes', key)) return;  // bound to the table body it fills, so a remounted shell is filled again
  let tomesData: TomesPayload;
  try { tomesData = await api<TomesPayload>('/api/tomes'); } catch { body.innerHTML = `<tr><td class="${emptyCls(true)}">could not load the deck</td></tr>`; return; }
  if (!tomesData || !tomesData.scores || !tomesData.books) { body.innerHTML = `<tr><td class="${emptyCls(true)}">could not load the deck</td></tr>`; return; }
  const scores = tomesData.scores;
  const outside = Object.keys(scores).filter((k) => !ladderRuns(ladder).some((x) => (x.ship || x.name) === k));
  const cols = [...pick.filter((k) => scores[k]), ...outside];
  const label = (c: string) => c === (best && (best.ship || best.name)) ? `${esc(c)} <span class="${pillCls('good')}">best</span>` : esc(c);
  head.innerHTML = `<tr><th>title</th><th>author</th><th>released</th><th>size</th>${cols.map((c) => `<th>${label(c)}${info('ft')}</th>`).join('')}</tr>`;
  body.innerHTML = tomesData.books.map((b) => `<tr data-book="${b.book_id}"><td>${esc(b.title)}</td><td>${esc(b.author)}</td><td>${esc(b.released)}</td>
    <td>${fmtBytes(b.bytes)}</td>${cols.map((c) => `<td>${fmt(scores[c][b.book_id])}</td>`).join('')}</tr>`).join('');
}

async function drawCalibration(r: SizeRung, ladder: SizeLadder, allRuns: SizeRun[]): Promise<void> {
  const tb = document.querySelector('#caltable tbody'); if (!tb) return;
  const nonProxy = ladderRungs(ladder).find((q) => q.kind !== 'proxy');
  const big9 = ladderRuns(ladder).filter((x) => x.preset === nonProxy?.preset
    && (!medianMode() || x.voyage === selLabel()));
  const pairs = allRuns.map((p) => ({ p, n: big9.find((n) => n.recipe === p.recipe && n.passes === p.passes && n.seed === p.seed && n.status === 'finished') }))
    .filter((x): x is { p: SizeRun; n: SizeRun } => Boolean(x.n));
  tb.innerHTML = pairs.map(({ p, n }) => `<tr><td>${esc((p.recipe || '').replace('lists/', '').replace('.csv', ''))}</td>
    <td>${p.passes ?? '–'}</td><td>${n ? esc(n.ship || n.name) : '–'}</td><td>${fmt(n && n.ft_en)}</td><td>${esc(p.ship || p.name)}</td><td>${fmt(p.ft_en)}</td></tr>`).join('');
  const both = pairs.filter((x): x is { p: SizeRun & { ft_en: number }; n: SizeRun & { ft_en: number } } => x.n.ft_en != null && x.p.ft_en != null);
  const rank = (a: number[]) => a.map((v) => a.filter((w) => w < v).length);
  let verdict = `${both.length} of ${pairs.length} libraries scored at both sizes.`;
  if (both.length >= 3) {
    const a = rank(both.map((x) => x.n.ft_en)), b = rank(both.map((x) => x.p.ft_en)), k = a.length;
    const rho = 1 - 6 * a.reduce((s: number, v: number, i: number) => s + (v - b[i]) ** 2, 0) / (k * (k * k - 1));
    verdict += ` Rank agreement (Spearman) ${rho.toFixed(2)}: ${rho >= 0.8 ? 'the proxy orders the libraries as 9m does' : 'not yet trustworthy'}.`;
  } else verdict += ' Rank agreement needs at least three; the 9m voyages are re-scored on the Forgotten Tomes by the queue.';
  const cv = document.getElementById('calverdict'); if (cv) cv.textContent = verdict;
  const { plot, layout, C, empty } = await chart();
  if (!both.length) empty('calchart', 'points appear when a library has a Forgotten Tomes score at both sizes');
  else plot('calchart', [{ type: 'scatter', mode: 'markers+text', x: both.map((x) => x.n.ft_en), y: both.map((x) => x.p.ft_en),
    text: both.map((x) => x.n.ship || x.n.name || ''), textposition: 'top center', marker: { size: 10, color: C.accent } }],
    layout({ xaxis: { title: '9m score', gridcolor: C.line }, yaxis: { title: '1m score', gridcolor: C.line } }));
  void r;
}

// ---- the scoring sub-pages ------------------------------------------------------------------------
let subjData: ClassSubjectsPayload | null = null, subjAt = 0, subjPreset = '';
async function classSubject(r: SizeRung, key: string): Promise<void> {
  const el = document.getElementById('subj-' + key); if (!el) return;
  if (!subjData || subjPreset !== r.preset || Date.now() - subjAt > 60000) {
    try { subjData = await api<ClassSubjectsPayload>(`/api/class_subjects?preset=${encodeURIComponent(r.preset)}`); subjAt = Date.now(); subjPreset = r.preset; }
    catch { el.innerHTML = `<div class="${emptyCls()}">the tests could not be read</div>`; return; }
  }
  const S = subjData.subjects[key]; if (!S) return;
  const about = document.getElementById(`subj-${key}-about`); if (about) about.textContent = S.about;
  const short = (n: string) => n.replace('fu-ogden-v0-1', 'Ogden').replace('-pre', '');
  const tests = [...S.tests].sort((a, b) => Number(b.mine) - Number(a.mine));
  const vs = subjData.voyages;
  const cell = (rd: SubjectReading) => rd.value == null ? '<td class="s">–</td>' : `<td class="${rd.passed ? 'pass' : ''}" title="score ${rd.score == null ? '–' : rd.score.toFixed(2)} at step ${rd.step}">${rd.value >= 0 ? '+' : ''}${rd.value.toFixed(2)}${rd.passed ? ' ✓' : ''}</td>`;
  const mine = tests.filter((t) => t.mine);
  const relLinks = key === 'logic' ? `<p class="lgnav">The logic deck's five relations, each in detail: ${['order', 'cause', 'membership', 'proportion', 'counterfactual'].map((x) => `<a href="${modelHref(r, 'overview', 'logic-' + x)}">${x}</a>`).join(' · ')}</p>` : '';
  el.innerHTML = relLinks + `<p class="s">${mine.length ? `This size's own step${mine.length > 1 ? 's' : ''} on this track: <b>${mine.map((t) => esc(t.name)).join(', ')}</b>. The others are other classes' goals, shown for where it stands on the way up.` : `This size has no step of its own on this track; the readings show where it stands.`} A test passes when its lift (the true answer's share over the floor) reaches its mark; each test has only a few dozen items, so seeds differ.</p>
    <div class="scroll"><table class="subjtable"><thead><tr><th>test</th><th>whose step</th><th>mark</th>${vs.map((v: string) => `<th class="mono" title="${esc(v)}">${esc(short(v))}</th>`).join('')}</tr></thead>
    <tbody>${tests.map((t) => `<tr${t.mine ? ' class="mine"' : ''}><td title="${esc(t.about)}"><b>${esc(t.name)}</b><div class="s">${esc(t.about.slice(0, 140))}${t.about.length > 140 ? '…' : ''}</div></td>
      <td>${t.goal_class ? esc(t.goal_class) : '<span class="s">the explorer</span>'}${t.mine ? ' <b>(this size)</b>' : ''}</td><td>≥ ${t.threshold}</td>${t.readings.map(cell).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="chart" id="subjchart-${key}"></div>`;
  const { plot, layout, C, PALETTE } = await chart();
  const traces: ChartTrace[] = [];
  if (medianMode()) {
    // one median line per test across the expedition's voyages, aligned by tokens read
    mine.forEach((t) => {
      const ss = t.readings.filter((rd): rd is SubjectReading & { series: [number, number][] } => !!(rd.series && rd.series.length && inSelection({ name: rd.voyage })))
        .map((rd) => ({ x: rd.series.map((p) => p[0] / 1e6), y: rd.series.map((p) => p[1]) }));
      if (!ss.length) return;
      const med = medianSeries(ss);
      traces.push({ type: 'scatter', mode: 'lines', name: `${t.name} · median`, x: med.x, y: med.y, line: { color: PALETTE[traces.length % PALETTE.length], width: 2 } });
    });
  } else {
    mine.forEach((t) => t.readings.forEach((rd) => { if (rd.series && rd.series.length && inSelection({ name: rd.voyage })) traces.push({ type: 'scatter', mode: 'lines', name: `${t.name} · ${short(rd.voyage)}`, x: rd.series.map((p) => p[0] / 1e6), y: rd.series.map((p) => p[1]), line: { color: PALETTE[traces.length % PALETTE.length] } }); }));
  }
  if (traces.length) plot(`subjchart-${key}`, traces, layout({ xaxis: { title: 'tokens read (millions)', gridcolor: C.line }, yaxis: { title: 'lift', gridcolor: C.line, zeroline: true },
    shapes: mine.map((t) => ({ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: t.threshold, y1: t.threshold, line: { color: C.accent, dash: 'dot' } })) }));
  else { const e = document.getElementById(`subjchart-${key}`); if (e) e.innerHTML = `<div class="${emptyCls()}">no voyage of this size has read its own step on this track yet</div>`; }
}

let vsRef: string | null = null, vsVoyage: string | null = null, vsPreset = '', vsSel = '';
async function classVersus(r: SizeRung, path: string): Promise<void> {
  const body = document.getElementById('vsbody'); if (!body) return;
  if (vsPreset !== r.preset) { vsPreset = r.preset; vsVoyage = null; body.innerHTML = `<div class="${emptyCls()}">reading…</div>`; const p = document.getElementById('vspick'); if (p) p.innerHTML = ''; }
  if (vsSel !== selectionSig()) { vsSel = selectionSig(); vsVoyage = null; }
  if (!vsVoyage && narrowed()) {
    const run = oneName() ? pageRuns[0] : medianPageRun();
    if (run && run.name) vsVoyage = run.name;
  }
  const asked = r.preset;
  try { vsRef = vsRef || localStorage.getItem('thorp.vs.ref'); } catch { /* blocked */ }
  const q = `preset=${encodeURIComponent(r.preset)}${vsRef ? `&ref=${encodeURIComponent(vsRef)}` : ''}${vsVoyage ? `&voyage=${encodeURIComponent(vsVoyage)}` : ''}${selection.names.length ? `&runs=${encodeURIComponent(pageRuns.map((x) => x.run_id || '').join(','))}` : ''}`;
  let d: ClassVersusPayload; try { d = await api<ClassVersusPayload>(`/api/class_vs?${q}`); } catch { body.innerHTML = `<div class="${emptyCls()}">the comparison could not be read (a dashboard server started before it existed has to be restarted)</div>`; return; }
  if (asked !== vsPreset) return;
  const short = (n: string) => (n || '').replace('fu-ogden-v0-1', 'Ogden').replace('-pre', '');
  const refName = (n: string) => (n || '').split('/').pop();
  const pick = document.getElementById('vspick');
  if (pick) pick.innerHTML = `<label class="s">voyage <select class="sel" id="vsvoyage">${d.voyages.map((v: string) => `<option value="${esc(v)}"${v === d.voyage ? ' selected' : ''}>${esc(short(v))}</option>`).join('')}</select></label>
    <label class="s">against <select class="sel" id="vsref">${d.refs.map((x: string) => `<option value="${esc(x)}"${x === d.ref ? ' selected' : ''}>${esc(refName(x))}</option>`).join('')}</select></label>`;
  const vsel = document.getElementById('vsvoyage') as HTMLSelectElement | null, rsel = document.getElementById('vsref') as HTMLSelectElement | null;
  if (vsel) vsel.onchange = () => { vsVoyage = vsel.value; void classVersus(r, path); };
  if (rsel) rsel.onchange = () => { vsRef = rsel.value; try { localStorage.setItem('thorp.vs.ref', vsRef!); } catch { /* blocked */ } void classVersus(r, path); };
  if (!d.voyage) { body.innerHTML = `<div class="${emptyCls()}">no voyage of this size has read the trick tests yet</div>`; return; }
  const by: Record<string, VersusRow> = Object.fromEntries(d.rows.map((x) => [x.key, x]));
  const val = (x: VersusRow, v: number | null) => v == null ? '–' : x.unit === 'pairs of 24' ? `${v}/24` : x.unit === 'cards' ? `${v} of 16` : v.toFixed(x.unit === 'bits a byte' ? 3 : 2);
  const pct = (s: number | null) => s == null ? '–' : `${Math.round(100 * s)}%`;
  const tag = (x: VersusRow) => x.noise ? ' <span class="s" title="within the test\'s noise: two pairs of 24, or 0.05 nats">≈ noise</span>' : '';
  const card = (keys: string[], title: string, sub: string) => `<div class="vscol"><h3>${title} <span class="s">${sub}</span></h3><ol class="vslist">${keys.map((k) => { const x = by[k];
      return `<li><b>${esc(x.name)}</b>${tag(x)}<div class="vsnums"><span class="vsme">${val(x, x.mine)}</span> <span class="s">against</span> <span>${val(x, x.ref)}</span> <span class="vsshare ${x.share != null && x.share >= 1 ? 'ahead' : x.share != null && x.share < 0.25 ? 'far' : ''}">${pct(x.share)} of ${esc(refName(d.ref))}</span></div><div class="s">${esc(x.about.slice(0, 120))}${x.about.length > 120 ? '…' : ''}${x.note ? ` · ${esc(x.note)}` : ''}</div></li>`; }).join('')}</ol></div>`;
  const groups = ['language', 'card', 'logic deck', 'trick test'];
  const rows = [...d.rows].sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group) || ((b.share ?? -9) - (a.share ?? -9)));
  body.innerHTML = `<p class="s"><span class="mono">${esc(short(d.voyage))}</span> ${d.status === 'running' ? `at sea, step ${(d.step || 0).toLocaleString()} of ${d.total_steps ? Math.round(d.total_steps).toLocaleString() : '–'}` : 'home'}, against ${esc(refName(d.ref))}. The share is how much of the reference's level this voyage reaches: for a trick test, pairs right above chance (12 of 24) over the reference's; for a lift or a card, ours over theirs; for bits per byte, theirs over ours. Above 100% is ahead. A trick test has 24 pairs, so two pairs either way is noise.</p>
    <div class="vsgrid">${card(d.closer, 'Closest', 'or ahead')}${card(d.further, 'Furthest away', '')}</div>
    <h3>Every reading</h3><div class="scroll"><table class="subjtable"><thead><tr><th>reading</th><th>kind</th><th>whose step</th><th>${esc(short(d.voyage))}</th><th>${esc(refName(d.ref))}</th><th>share</th></tr></thead><tbody>${rows.map((x) => `<tr><td><b>${esc(x.name)}</b>${tag(x)}${x.note ? `<div class="s">${esc(x.note)}</div>` : ''}</td><td class="s">${esc(x.group)}</td><td class="s">${esc(x.whose || '')}</td><td>${val(x, x.mine)}</td><td>${val(x, x.ref)}</td><td><span class="vsshare ${x.share != null && x.share >= 1 ? 'ahead' : x.share != null && x.share < 0.25 ? 'far' : ''}">${pct(x.share)}</span></td></tr>`).join('')}</tbody></table></div>`;
}

async function classShapes(r: SizeRung): Promise<void> {
  const el = document.getElementById('shapesmass'); if (!el) return;
  let d: ClassShapesPayload; try { d = await api<ClassShapesPayload>(`/api/class_shapes?preset=${encodeURIComponent(r.preset)}`); } catch { el.innerHTML = `<div class="${emptyCls()}">the shapes could not be read</div>`; return; }
  const { plot, layout, C, PALETTE, empty } = await chart();
  if (!d.voyages.length) { empty('shapeschart', 'no voyage of this size carries the shapes readings yet'); el.innerHTML = ''; return; }
  const short = (n: string) => n.replace('fu-ogden-v0-1', 'Ogden').replace('-pre', '');
  const names: Record<string, string> = { 'shapes/upos_top1': 'part of speech', 'shapes/ogden_top1': 'Ogden kind', 'shapes/keyed_top1': 'keyed word' };
  const dash: Record<string, string> = { 'shapes/upos_top1': 'solid', 'shapes/ogden_top1': 'dot', 'shapes/keyed_top1': 'dash' };
  const traces: ChartTrace[] = [];
  const vv = d.voyages.filter((v) => inSelection({ name: v.voyage }));
  if (!vv.length) { empty('shapeschart', 'no voyage of this selection carries the shapes readings yet'); el.innerHTML = ''; return; }
  if (medianMode()) {
    Object.keys(names).forEach((m, i) => {
      const ss = vv.map((v) => v.series[m] || []).filter((s) => s.length).map((s) => ({ x: s.map((p) => p[0] / 1e6), y: s.map((p) => p[1]) }));
      if (!ss.length) return;
      const med = medianSeries(ss);
      traces.push({ type: 'scatter', mode: 'lines', name: `${names[m]} · median`, x: med.x, y: med.y, line: { color: PALETTE[i % PALETTE.length], dash: dash[m], width: 2 } });
    });
  } else {
    vv.forEach((v, i: number) => Object.keys(names).forEach((m) => { const s = v.series[m] || []; if (s.length) traces.push({ type: 'scatter', mode: 'lines', name: `${names[m]} · ${short(v.voyage)}`, x: s.map((p) => p[0] / 1e6), y: s.map((p) => p[1]), line: { color: PALETTE[i % PALETTE.length], dash: dash[m] } }); }));
  }
  plot('shapeschart', traces, layout({ xaxis: { title: 'tokens read (millions)', gridcolor: C.line }, yaxis: { title: 'top guess right', tickformat: '.0%', gridcolor: C.line } }));
  const v = vv[0];
  const pct = (x: number | null) => x == null ? '–' : `${Math.round(100 * x)}%`;
  el.innerHTML = `<h3>What kind of word it expects <span class="s">${esc(short(v.voyage))}, its latest reading: its probability on each kind of word against the judge books' own share</span></h3>
    <div class="scroll"><table class="subjtable"><thead><tr><th>kind of word</th><th>expects</th><th>the text holds</th><th></th></tr></thead><tbody>${d.fine.filter((t: string) => (v.truth[t] || 0) > 0.004 || (v.mass[t] || 0) > 0.004).map((t: string) => {
      const m = v.mass[t] || 0, h = v.truth[t] || 0, gap = m - h;
      return `<tr><td><b>${esc(t)}</b> <span class="s">${esc(d.about[t] || '')}</span></td><td>${pct(m)}</td><td>${pct(h)}</td><td class="s">${Math.abs(gap) < 0.02 ? 'about right' : gap > 0 ? 'over-expects' : 'under-expects'}</td></tr>`; }).join('')}</tbody></table></div>`;
}

// ---- Ask the best version -------------------------------------------------------------------------
let askLatest: { r: SizeRung; ladder: SizeLadder } | null = null, askPreset = '', askSel = '', askBest: ClassBestEntry | null = null, askQuestions: AskQuestionItem[] = ASK_QUESTIONS, askSet = 'world', classQuestions: ClassQuestionsPayload | null = null, logicQuestions: AskQuestionItem[] | null = null;
async function askPanel(r: SizeRung, ladder: SizeLadder): Promise<void> {
  askLatest = { r, ladder };  // the chips and buttons read this, not the first render's r and ladder
  const who = document.getElementById('askwho'), sel = document.getElementById('askvoyage') as HTMLSelectElement | null;
  if (!who || !sel) return;
  // `who.dataset.askFor` ties the loaded voyage list to the element: a remounted shell has a new, empty one
  const askFor = `${r.preset}|${selectionSig()}`;
  if (askPreset !== r.preset || askSel !== selectionSig() || who.dataset.askFor !== askFor) {
    who.dataset.askFor = askFor;
    askPreset = r.preset; askSel = selectionSig(); askBest = null; who.innerHTML = `<span class="s">finding the best ${esc(r.preset)}…</span>`; sel.innerHTML = '';
    ['askguess', 'askanswer', 'askall'].forEach((id) => { const b = document.getElementById(id) as HTMLButtonElement | null; if (b) b.disabled = true; });
    const out = document.getElementById('askout'); if (out) out.innerHTML = '';
    let d: ClassBestPayload; try { d = await api<ClassBestPayload>(`/api/class_best?preset=${encodeURIComponent(r.preset)}`); } catch { who.textContent = 'the best version could not be read'; return; }
    let b: ClassBestEntry | null = d.best ?? null;
    if (narrowed()) {
      const target = oneName() ? pageRuns[0] : medianPageRun();
      if (target) b = { ...(b || {}), name: target.ship || target.name, ship: target.ship, ship_key: target.ship_key, run: target.name, runs: target.name ? [target.name] : [], sailings: 1, objective: null, why: oneName() ? 'the arm selected at the top of the page' : `the selection's median voyage (${selLabel()})` };
    }
    askBest = b;
    who.innerHTML = b ? `Talking to ${b.name && b.name !== b.ship ? `<b>${esc(b.name)}</b> · ` : ''}<a href="${shipHash(b.ship_key || '')}">${b.name && b.name !== b.ship ? esc(b.ship) : `<b>${esc(b.ship)}</b>`}</a> · ${b.sailings} voyage${b.sailings === 1 ? '' : 's'}${b.objective ? ` · <b>${esc(b.objective.label)}</b> ${(100 * b.objective.value).toFixed(1)}%` : ''}${b.chaining_lift != null ? ` · chaining lift ${b.chaining_lift >= 0 ? '+' : ''}${b.chaining_lift.toFixed(3)}` : ''}<div class="s">${esc(b.why)}</div>`
      : `<span class="s">the leaderboard has no best ${esc(r.preset)} yet: pick a voyage</span>`;
    const best = b ? b.runs : [];
    sel.innerHTML = (best.length ? `<optgroup label="the best version">${best.map((n: string) => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</optgroup>` : '')
      + `<optgroup label="every finished voyage of this size">${(() => { const seen = new Set<string>(best); return d.voyages.filter((v) => !seen.has(v.name) && (!narrowed() || pageRuns.some((x) => x.name === v.name))).filter((v) => { if (seen.has(v.name)) return false; seen.add(v.name); return true; }).map((v) => `<option value="${esc(v.name)}">${esc(v.name)}</option>`).join(''); })()}</optgroup>`;
    if (b && b.run) sel.value = b.run;
    ['askguess', 'askanswer', 'askall'].forEach((id) => { const el = document.getElementById(id) as HTMLButtonElement | null; if (el) el.disabled = !sel.value; });
    try {
      const q = await api<ClassQuestionsPayload>(`/api/ask_questions?preset=${encodeURIComponent(r.preset)}`);
      classQuestions = q.questions.length ? q : null;
      logicQuestions = (q.logic || []).length ? (q.logic || null) : null;
    } catch { classQuestions = null; logicQuestions = null; }
    askSet = classQuestions ? 'class' : 'world';
  }
  askQuestions = askSet === 'logic' && logicQuestions ? logicQuestions : askSet === 'class' && classQuestions ? classQuestions.questions : ASK_QUESTIONS;
  const chips = document.getElementById('askchips');
  if (chips) chips.innerHTML = (classQuestions ? `<div class="askset"><button type="button" class="askchip${askSet === 'class' ? ' on' : ''}" data-set="class">its own size: ${classQuestions.words_back} word${classQuestions.words_back === 1 ? '' : 's'} back, from the Ogden corpus</button><button type="button" class="askchip${askSet === 'world' ? ' on' : ''}" data-set="world">world knowledge (beyond the keel)</button>${logicQuestions ? `<button type="button" class="askchip${askSet === 'logic' ? ' on' : ''}" data-set="logic" title="two items of each relation from the 40-item logic deck, on invented words: the premises force one answer, and the rival is the one they rule out">the logic deck: ${logicQuestions.length} chains, each against its rival</button>` : ''}</div>` : '')
    + askQuestions.map((q, i) => `<button type="button" class="askchip" data-i="${i}" title="${esc(q.about)}: we hope for “${esc(q.hope)}”">${esc(q.text.replace('\n', ' '))}</button>`).join('');
  // Listeners are wired per element (`data-wired`), not once per page load: a remounted shell has new buttons
  // and the old once-flag left them dead (18 November, audit 5.10).
  const wire = (id: string, type: string, fn: (e: Event) => void): void => {
    const el = document.getElementById(id); if (!el || el.dataset.wired) return;
    el.dataset.wired = '1'; el.addEventListener(type, fn);
  };
  const out = document.getElementById('askout')!, ta = document.getElementById('asktext') as HTMLTextAreaElement;
  const run = () => (document.getElementById('askvoyage') as HTMLSelectElement).value;
  const noVoyage = () => { if (run()) return false; out.innerHTML = `<div class="${emptyCls()}">no voyage chosen yet</div>`; return true; };
  const mode = () => ((document.getElementById('askmode') as HTMLSelectElement) || {}).value || '1';
  const guessesFor = (text: string) => api<GuessesPayload>(`/api/table/guesses?run=${encodeURIComponent(run())}&k=10&mode=${mode()}&text=${encodeURIComponent(text)}`);
  const busy = (on: boolean) => ['askguess', 'askanswer', 'askall'].forEach((id) => { const el = document.getElementById(id) as HTMLButtonElement | null; if (el) el.disabled = on; });
  const guessTable = (g0: GuessesPayload, hope: string | null | undefined, rival: string | null | undefined) => {
    const carried = g0.mode !== 'pieces' ? g0.guesses.filter((x) => x.continues) : [];
    const g: GuessesPayload = { ...g0, guesses: g0.mode !== 'pieces' ? g0.guesses.filter((x) => !x.continues) : g0.guesses };
    const rank = hope ? hopeRank(g.guesses, hope) : null;
    const rrank = rival ? hopeRank(g.guesses, rival) : null;
    const verdict = rival ? ` · the rival “${esc(rival)}”: ${rrank ? `guess ${rrank}` : 'not in its ten'} · <b>${chose(rank, rrank)}</b>` : '';
    const note = carried.length ? `<div class="s carried">it may not take “${esc(carried[0].of)}” as finished: ${carried.slice(0, 3).map((x) => `“${esc(x.word)}” ${(100 * x.p).toFixed(1)}%`).join(', ')} (it carries your last word on: a prompt that stops on a word cannot say the word is finished)</div>` : '';
    return `${lookingFor(g)}<div class="s">${esc(g.run)} at step ${g.step} · ${g.seconds}s${hope ? ` · hoped for “${esc(hope)}”: ${rank ? `<b>guess ${rank}</b>` : '<b>not in its ten</b>'}` : ''}${verdict}</div>${note}
      <div class="guesses">${g.guesses.map((x, i: number) => `<div class="guess${hope && rank === i + 1 ? ' hit' : ''}"><span class="mono" title="${x.continues ? `carries on “${esc(x.of)}” with “${esc(x.piece)}”` : ''}">${x.continues ? `<span class="s">${esc(x.of)}→</span>${esc(x.word)}` : esc(x.piece === true ? showPiece(x.word) : x.word)}</span><i style="width:${Math.max(2, Math.round(100 * x.p))}%"></i><span class="s">${(100 * x.p).toFixed(1)}%</span>${x.tag ? `<span class="postag pos-${esc(x.coarse || '')}" title="${esc(x.tag)}: its commonest part of speech in the Ogden corpus">${esc(x.tag)}</span>` : ''}</div>`).join('')}</div>
      ${g.mode !== 'pieces' ? '<div class="s">the likeliest new words it reaches; the rest of the probability is words it rarely spells</div>' : ''}`;
  };
  const guess = async (text: string, hope: string | null | undefined, rival: string | null | undefined): Promise<void> => {
    if (!text.trim()) { out.innerHTML = `<div class="${emptyCls()}">type something first</div>`; return; }
    if (noVoyage()) return;
    busy(true); out.innerHTML = `<div class="${emptyCls()}">loading the voyage and reading its guesses (the first time a voyage loads takes a few seconds)…</div>`;
    try { out.innerHTML = guessTable(await guessesFor(text), hope, rival); } catch (e) { out.innerHTML = `<div class="${emptyCls()}">${esc(String((e as Error).message || e))}</div>`; }
    busy(false);
  };
  wire('askguess', 'click', () => { const q = askQuestions.find((x) => x.text === ta.value); void guess(ta.value, q?.hope ?? null, q?.rival ?? null); });
  wire('askchips', 'click', (e) => { const b = (e.target as HTMLElement).closest('.askchip') as HTMLElement | null; if (!b) return;
    if (b.dataset.set) { askSet = b.dataset.set; if (askLatest) void askPanel(askLatest.r, askLatest.ladder); return; }
    const q = askQuestions[+b.dataset.i!]; ta.value = q.text; void guess(q.text, q.hope, q.rival); });
  wire('askanswer', 'click', async () => {
    const q = ta.value.trim(); if (!q || noVoyage()) return;
    busy(true); out.innerHTML = `<div class="${emptyCls()}">it is answering…</div>`;
    try {
      const d = await postJSON<ReplyPayload>('/api/table/reply', { run: run(), question: q, history: [], temperature: 0.8, max_tokens: 80 });
      out.innerHTML = `<div class="s">${esc(run())} at step ${d.step} · ${d.tokens} pieces in ${d.seconds}s · kept in its Table Talk transcript</div><div class="askanswer">${esc(d.answer) || '<span class="s">(nothing)</span>'}</div>`;
    } catch (e) { out.innerHTML = `<div class="${emptyCls()}">${esc(String((e as Error).message || e))}</div>`; }
    busy(false);
  });
  wire('askall', 'click', async () => {
    if (noVoyage()) return;
    busy(true); const rows: AskAllRow[] = [];
    const draw = () => {
      const hit = rows.filter((x) => x.rank).length, logic = askQuestions.some((q) => q.rival);
      const won = rows.filter((x) => x.q.rival && chose(x.rank, x.rrank) === 'the premises').length;
      out.innerHTML = `<div class="s">${esc(run())} · ${hit} of ${rows.length} hoped-for answers among its ten guesses${logic ? ` · <b>${won} of ${rows.length}</b> chains answered as the premises say, above the rival` : ''}${rows.length < askQuestions.length ? ' · reading…' : ''}</div>
        <div class="scroll"><table class="asktable"><thead><tr><th>question</th><th>about</th><th>hoped for</th><th>its rank</th>${logic ? '<th>the rival</th><th>its rank</th><th>it chose</th>' : ''}<th title="its ten guesses' probability summed by part of speech: what kind of word it expects next">looking for</th><th>its first three guesses</th></tr></thead><tbody>${rows.map((x) => `<tr${x.rank === 1 ? ' class="sel"' : ''}><td class="mono">${esc(x.q.text.replace('\n', ' '))}</td><td class="s">${esc(x.q.about)}</td><td>${esc(x.q.hope)}</td>
          <td>${x.err ? '<span class="s">failed</span>' : x.rank ? `<b>${x.rank}</b>` : '<span class="s">not in ten</span>'}</td>${logic ? `<td>${esc(x.q.rival || '')}</td><td>${x.err ? '' : x.rrank ? x.rrank : '<span class="s">not in ten</span>'}</td><td>${x.err ? '' : `<span class="${pillCls(chose(x.rank, x.rrank) === 'the premises' ? 'good' : chose(x.rank, x.rrank) === 'the rival' ? 'bad' : '')}">${chose(x.rank, x.rrank)}</span>`}</td>` : ''}<td>${x.g && x.g.looking_for ? x.g.looking_for.slice(0, 2).map((t) => `<span class="postag" title="${esc(t.about || '')}">${esc(t.tag)} ${Math.round(100 * t.share)}%</span>`).join(' ') : ''}</td><td class="mono">${x.g ? x.g.guesses.slice(0, 3).map((g) => `${esc(g.piece === true ? showPiece(g.word) : g.word)} <span class="s">${(100 * g.p).toFixed(0)}%</span>`).join(' · ') : ''}</td></tr>`).join('')}</tbody></table></div>`;
    };
    for (const q of askQuestions) {
      try { const g0 = await guessesFor(q.text); const g: GuessesPayload = { ...g0, guesses: g0.mode !== 'pieces' ? g0.guesses.filter((x) => !x.continues) : g0.guesses }; rows.push({ q, g, rank: hopeRank(g.guesses, q.hope), rrank: q.rival ? hopeRank(g.guesses, q.rival) : null }); } catch { rows.push({ q, err: true }); }
      draw();
    }
    busy(false);
  });
}

// ---- the maths book -------------------------------------------------------------------------------
let mathsData: MathsBookPayload | null = null, mathsLatest: { fill: () => void } | null = null;
async function mathsBook(r: SizeRung, ladder: SizeLadder): Promise<void> {
  const sel = document.getElementById('mathsvoyage') as HTMLSelectElement | null, out = document.getElementById('mathsout');
  if (!sel || !out) return;
  if (!mathsData) { try { mathsData = await api<MathsBookPayload>('/api/maths_book'); } catch { out.innerHTML = `<div class="${emptyCls()}">the maths book could not be read (a dashboard started before it existed has to be restarted)</div>`; return; } }
  const sopSel = document.getElementById('mathssop') as HTMLSelectElement | null;
  const fill = (): void => {
    const runs = narrowed() ? pageRuns : ladderRuns(ladder).filter((x) => x.preset === r.preset && !(x.name || '').startsWith('smoke'));
    const vers = [...new Set(runs.map((x) => x.sop).filter((v): v is string | number => Boolean(v)).map(String))].sort();
    if (sopSel) {
      const keep = sopSel.value;
      sopSel.innerHTML = `<option value="">all versions</option>` + vers.map((v) => `<option value="${esc(v)}">v${esc(v)}</option>`).join('');
      sopSel.value = vers.includes(keep) ? keep : '';
    }
    const want = sopSel ? sopSel.value : '';
    const sig = `${r.preset}|${want}|${selectionSig()}`;
    if (sel.dataset.built === sig && sel.options.length) return;
    const mine = runs.filter((x) => !want || String(x.sop || '') === want);
    if (mine.length) {
      const was = sel.value;
      sel.innerHTML = mine.map((x) => `<option value="${esc(x.name)}">${esc(x.name)}${x.status === 'running' ? ' · at sea' : ''}</option>`).join('');
      if (mine.some((x) => x.name === was)) sel.value = was;
      const target = narrowed() ? (oneName() ? pageRuns[0] : medianPageRun()) : null;
      if (target && target.name && mine.some((x) => x.name === target.name)) sel.value = target.name;
      sel.dataset.preset = r.preset;
      sel.dataset.built = sig;
      return;
    }
    const a = document.getElementById('askvoyage') as HTMLSelectElement | null;
    if (a && a.options.length && sel.dataset.preset !== r.preset) { sel.innerHTML = a.innerHTML; sel.value = a.value; sel.dataset.preset = r.preset; }
  };
  if (sopSel && !sopSel.onchange) sopSel.onchange = () => { sel.value = ''; sel.dataset.preset = ''; sel.dataset.built = ''; fill(); };
  fill();
  if (!sel.options.length) { let n = 0; const t = window.setInterval(() => { fill(); if (sel.options.length || ++n > 60) window.clearInterval(t); }, 1000); }
  if (!out.innerHTML) out.innerHTML = mathsIndex(mathsData);
  mathsLatest = { fill };  // the run button calls the latest fill, with the latest r and ladder
  // wired per element (`data-wired`), not once per page load, so a remounted shell's buttons work (18 November)
  const wire = (id: string, fn: (e: Event) => void): void => {
    const el = document.getElementById(id); if (!el || el.dataset.wired) return;
    el.dataset.wired = '1'; el.addEventListener('click', fn);
  };
  wire('mathspanel', (e) => {
    const b = (e.target as HTMLElement).closest('[data-mbook]') as HTMLElement | null;
    if (b) void import('../../lib/reader').then((m) => m.openBook(b.dataset.mbook!, +b.dataset.at! || 0));
  });
  wire('mathsrun', async () => {
    mathsLatest?.fill(); const run = sel.value; if (!run) { out.innerHTML = `<div class="${emptyCls()}">no voyage chosen yet</div>`; return; }
    if (!mathsData) return;
    const btn = document.getElementById('mathsrun') as HTMLButtonElement; btn.disabled = true;
    const res: Record<string, MathsResultRow[]> = {};
    const draw = (done: boolean) => { out.innerHTML = mathsTable(mathsData, run, res, done); };
    for (const c of mathsData.chapters) {
      res[c.n] = [];
      for (const q of c.sums) {
        try {
          const g0 = await api<GuessesPayload>(`/api/table/guesses?run=${encodeURIComponent(run)}&k=10&mode=1&text=${encodeURIComponent(q.text)}`);
          const gs = g0.guesses.filter((x) => !x.continues);
          const rank = hopeRank(gs, q.hope), rrank = hopeRank(gs, q.rival);
          res[c.n].push({ q, rank, rrank, ok: chose(rank, rrank) === 'the premises', top: gs.slice(0, 3) });
        } catch { res[c.n].push({ q, err: true }); }
        draw(false);
      }
    }
    draw(true); btn.disabled = false;
  });
}

export { guarded as sizeGuarded };
