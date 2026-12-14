// Competitor data types and ECharts plotting (UI.md "Leaderboard").
// All UI rendering now lives in typed React JSX at components/competitor/CompetitorView.tsx.
import type { CardVerdict } from './helpers';

export interface CompetitorRung {
  key: string;
  name: string;
  rung?: string | null;
  lift?: number | null;
  score?: number | null;
  performed?: boolean | null;
}

export interface CompetitorChain {
  key: string;
  name: string;
  rungs: CompetitorRung[];
}

export interface CompetitorHistoryEntry {
  v: number | string;
  ship: string;
  chaining_lift?: number | null;
  crowned?: string | null;
}

export interface CompetitorShipInfo {
  preset?: string | null;
  ship_key?: string | null;
  ship?: string | null;
  sailings?: number | null;
  runs?: string[] | null;
}

export interface CompetitorForecast {
  predicted?: number | null;
  p_at_or_above_target?: number | null;
}

export interface CompetitorTenth {
  smoke_at?: number | null;
  scored?: boolean | null;
  bending?: CompetitorForecast | null;
  linear?: CompetitorForecast | null;
}

export interface CompetitorLogic {
  performed?: boolean | null;
  gain?: number | null;
  score?: number | null;
  items_n?: number | null;
  [key: string]: number | boolean | null | undefined;
}

export interface CompetitorCardReading {
  lit?: boolean | null;
  lit_shared?: boolean | null;
  max?: number | null;
  shared?: number | null;
  shared_layer?: number | null;
  best_layer?: number | null;
  layers?: number | null;
  copy_gain?: number | null;
  curve?: number[] | null;
}

export interface CompetitorCards {
  attention_readable?: boolean | null;
  previous_word?: CompetitorCardReading | null;
  nevermore?: CompetitorCardReading | null;
  mover?: CompetitorCardReading | null;
  comparator?: CompetitorCardReading | null;
  bridge?: CompetitorCardReading | null;
  [key: string]: CompetitorCardReading | boolean | null | undefined;
}

export interface CompetitorStar {
  key: string;
  threshold?: number | null;
  about?: string | null;
}

export interface TestHeadRow {
  layer: number;
  head: number;
  questions: number;
  mean_trigger: number;
  top_route?: string | null;
  mean_selectivity?: number | null;
}

export interface TestPayload {
  key: string;
  name: string;
  about: string;
  accuracy: number | null;
  correct: number;
  graded: number;
  n: number;
  truncated: number;
  tokens_cap: number;
  mean_answer_tokens: number;
  seconds: number;
  run_at: string;
  by_subject: Record<string, { n: number; graded: number; correct: number; accuracy: number | null; mean_answer_tokens: number }>;
  by_level: Record<string, { n: number; graded: number; correct: number; accuracy: number | null; mean_answer_tokens: number }>;
  heads: { heads?: TestHeadRow[]; selective?: TestHeadRow[]; n_heads?: number; n_questions?: number };
}

export interface CompetitorPayload {
  redirect?: string | null;
  label?: string | null;
  model?: string | null;
  thorp?: boolean | null;
  current?: boolean | null;
  competitor?: boolean | null;
  ladder?: boolean | null;
  params?: number | null;
  ship?: CompetitorShipInfo | null;
  version?: number | string | null;
  crowned?: string | null;
  history?: CompetitorHistoryEntry[] | null;
  tenth?: CompetitorTenth | null;
  scored?: boolean | null;
  logic?: CompetitorLogic | null;
  cards?: CompetitorCards | null;
  card_verdicts?: Record<string, CardVerdict> | null;
  chains: CompetitorChain[];
  tests?: TestPayload[] | null;
}

export const LOGIC_VARIANTS: [string, string][] = [
  ['lift_one_hop', 'one hop'],
  ['lift_both', 'two hops (both premises)'],
  ['lift_three_hop', 'three hops'],
  ['lift_first', 'first premise only'],
  ['lift_second', 'second premise only'],
  ['lift_swapped', 'premises swapped'],
  ['lift_padded', 'a third fact added'],
];

export const DECK: [string, string][] = [
  ['previous_word', 'Previous-word'],
  ['nevermore', 'Nevermore (induction)'],
  ['mover', 'Mover'],
  ['comparator', 'Comparator'],
  ['bridge', 'Bridge'],
];

export interface CompetitorChartSeries {
  variants: { key: string; label: string; value: number }[];
  relations: { key: string; value: number }[];
  bridge: { curve: number[]; lit: boolean; threshold: number | null } | null;
}

export function extractCompetitorCharts(d: CompetitorPayload, stars: CompetitorStar[]): CompetitorChartSeries {
  const L = d.logic;
  const variants = L
    ? LOGIC_VARIANTS.filter(([k]) => typeof L[k] === 'number').map(([k, label]) => ({ key: k, label, value: L[k] as number }))
    : [];
  const relations = L
    ? Object.keys(L)
        .filter((k) => k.startsWith('gain_') && typeof L[k] === 'number')
        .map((k) => ({ key: k.slice(5), value: L[k] as number }))
    : [];
  const B = d.cards?.bridge;
  const threshold = stars.find((s) => s.key === 'bridge')?.threshold ?? null;
  const bridge = B && B.curve && B.curve.length ? { curve: B.curve, lit: !!B.lit, threshold } : null;
  return { variants, relations, bridge };
}

export async function drawCompetitorCharts(series: CompetitorChartSeries): Promise<void> {
  const { plot, layout, tok, tint } = await import('../../lib/charts');
  const vs = series.variants;
  if (vs.length) {
    plot(
      'cpvariants',
      [
        {
          type: 'bar',
          orientation: 'h',
          y: vs.map((v) => v.label),
          x: vs.map((v) => v.value),
          marker: {
            color: vs.map((v) => (v.key === 'lift_both' ? tok('accent') : /one_hop|three_hop/.test(v.key) ? tok('blue') : tok('muted'))),
          },
          hovertemplate: '%{y}: %{x:.3f}<extra></extra>',
        },
      ],
      layout({ height: 260, margin: { l: 170, r: 10, t: 10, b: 30 }, yaxis: { autorange: 'reversed' }, xaxis: { title: { text: 'mean lift' }, zeroline: true } }),
    );
  } else if (document.getElementById('cpvariants')) {
    plot(
      'cpvariants',
      [],
      layout({
        height: 260,
        annotations: [{ text: 'the logic deck is not read on this model yet', showarrow: false, xref: 'paper', yref: 'paper', x: 0.5, y: 0.5 }],
      }),
    );
  }

  const rel = series.relations;
  if (rel.length) {
    plot(
      'cprelations',
      [
        {
          type: 'bar',
          x: rel.map((r) => (r.key === 'cause' ? 'cause and effect' : r.key)),
          y: rel.map((r) => r.value),
          marker: {
            color: rel.map((r) => (r.value >= 0.1 ? tok('good') : r.value >= 0 ? tok('blue') : tok('bad'))),
            line: { color: rel.map((r) => (r.key === 'cause' ? tok('accent') : tint('black', 0))), width: rel.map((r) => (r.key === 'cause' ? 3 : 0)) },
          },
          hovertemplate: '%{x}: %{y:.3f}<extra></extra>',
        },
      ],
      layout({
        height: 260,
        margin: { l: 50, r: 10, t: 10, b: 40 },
        yaxis: { title: { text: 'chaining gain' } },
        shapes: [{ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: 0.1, y1: 0.1, line: { color: tok('accent'), dash: 'dot', width: 1 } }],
      }),
    );
  }

  if (series.bridge && document.getElementById('cpbridge')) {
    const b = series.bridge;
    plot(
      'cpbridge',
      [
        {
          x: b.curve.map((_, i) => i),
          y: b.curve,
          mode: 'lines+markers',
          line: { color: b.lit ? tok('good') : tok('blue'), width: 1.6 },
          hovertemplate: 'layer %{x}: %{y:.2f}<extra></extra>',
        },
      ],
      layout({
        height: 160,
        margin: { l: 40, r: 10, t: 6, b: 30 },
        showlegend: false,
        xaxis: { title: { text: 'layer' }, dtick: Math.max(1, Math.round(b.curve.length / 8)) },
        shapes:
          b.threshold != null
            ? [{ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: b.threshold, y1: b.threshold, line: { color: tok('accent'), dash: 'dot', width: 1 } }]
            : [],
      }),
    );
  }
}
