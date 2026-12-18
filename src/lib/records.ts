// The Nothing Up record, on the client side. 18 December 2026, Justin: "The only record we care about is tool calling and
// specifically MCP tool calling". There were five (smallest tool caller, speaks Australian, smallest reasoner, child
// safe, transparent on evil); their old addresses redirect to the leaderboard (scripts/redirects.mjs).
//
// The record's text is the engine's (`nothingup/viable/s4_intelligence/record_book.py`); lib/recordBook.ts holds it.
// This file imports nothing, so the breadcrumb's plain-node tests can read it.

/** The records with a page of their own. The breadcrumb, the palette and the route all read this list. */
export const RECORD_PAGES = [{ id: 'mcp-tool-caller', label: 'MCP tool calling', n: 1 }] as const;

export const RECORD_ID = RECORD_PAGES[0].id;

/** Ned Kelly 100M: the flagship, and the only model of ours on the leaderboard. Her size is the record book's. */
export const NED_KELLY = 'Ned Kelly 100M';
export const NED_KELLY_KEY = 'nothing-up/ned-kelly-100m';
export const NED_KELLY_PARAMS = 103_093_157;

/** A record's address: its own page under the leaderboard. */
export const recordHref = (id: string): string => `/leaderboard/records/${encodeURIComponent(id)}`;

export interface Competitor {
  name: string;
  lab: string;
  lab_key?: string;
  params: number | null;
  note: string;
  source?: string;
}

/** One check of the MCP tool-calling standard, with the bar from Ned Kelly 100M's release gate. */
export interface StandardCheck {
  key: string;
  name: string;
  about: string;
  target: number;
  benchmark_key: string;
  metric: string;
}

export interface RecordBookRecord {
  n: number;
  id: string;
  tab?: string;
  title: string;
  one_line: string;
  holder: string;
  status: 'held' | 'attempt';
  status_note: string;
  why: string;
  bar: { model: string; lab: string; lab_key?: string; params: number | null; source?: string; why: string };
  standard: StandardCheck[];
  methodology: string[];
  competitors: Competitor[];
}

export interface RecordBook {
  class: {
    name: string;
    title?: string;
    tagline: string;
    about: string;
    sizes: { size: string; ship?: string; status?: string; params: number | null; role: string }[];
  };
  records: RecordBookRecord[];
  book: { rule: string; field: string };
  holder?: { ship?: string; size?: string; run: string; params: number | null; embedding: number | null };
}

/** One model variant's latest reading on one check, as `/api/fleet/leaderboard` serves it. */
export interface StandardReading {
  check: string;
  model_key: string;
  variant_key: string;
  value: number;
  se?: number | null;
  n?: number | null;
  read_at?: string | null;
}

const best = (rows: StandardReading[]): StandardReading | null =>
  rows.length ? rows.reduce((a, b) => (b.value > a.value ? b : a)) : null;

/** Where one check stands: Ned Kelly 100M's best reading, and the smallest other model with a reading over the bar. */
export function checkStanding(
  check: StandardCheck,
  readings: StandardReading[],
  models: { model_key: string; name: string; params_m?: number | null }[],
): { flagship: StandardReading | null; smallest: { name: string; params_m: number; reading: StandardReading } | null } {
  const mine = readings.filter((r) => r.check === check.key);
  const over = models
    .filter((m) => m.model_key !== NED_KELLY_KEY && m.params_m != null)
    .map((m) => ({ name: m.name, params_m: m.params_m as number, reading: best(mine.filter((r) => r.model_key === m.model_key)) }))
    .filter((m): m is { name: string; params_m: number; reading: StandardReading } => !!m.reading && m.reading.value >= check.target)
    .sort((a, b) => a.params_m - b.params_m);
  return { flagship: best(mine.filter((r) => r.model_key === NED_KELLY_KEY)), smallest: over[0] ?? null };
}

export const pct = (v: number): string => `${(v * 100).toFixed(1).replace(/\.0$/, '')}%`;

export const n = (v: number | null | undefined): string => (v == null ? '—' : v.toLocaleString('en-AU'));

export const short = (v: number | null | undefined): string => {
  if (v == null) return '—';
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(0)}k`;
  return String(v);
};
