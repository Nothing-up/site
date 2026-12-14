// The knockout deck types and ECharts grouped-bar plotter (UI.md "the deck").
// Table and badge rendering live in typed React JSX at components/competitor/CompetitorView.tsx.

import { layout, plot, tok, type ChartTrace } from '../../lib/charts';

export const KO_CARDS: [string, string][] = [
  ['previous_word', 'Previous-word'],
  ['nevermore', 'Nevermore'],
  ['mover', 'Mover'],
  ['comparator', 'Comparator'],
];

export type KnockoutMeasures = Record<string, number | null | undefined>;

export interface KnockoutCardVerdict {
  measure?: string | null;
  drop?: number | null;
  largest_random_drop?: number | null;
  chaining_lift_drop?: number | null;
  necessary?: boolean | null;
}

export interface KnockoutData {
  baseline?: KnockoutMeasures | null;
  verdict?: Record<string, KnockoutCardVerdict> | null;
  controls?: KnockoutMeasures[] | null;
  card_heads?: Record<string, [number, number][]> | null;
  k?: number | null;
  layers?: number | null;
  heads?: number | null;
  [key: string]: unknown;
}

export const knockoutChart = (k: KnockoutData, id: string): void => {
  const base = k.baseline || {};
  const v = k.verdict || {};
  const controls = k.controls || [];
  const cards = KO_CARDS.filter(([key]) => v[key]);
  const measureOf = (key: string): string => v[key].measure || (key === 'comparator' ? 'order_gain' : 'cause_gain');
  const lost = (cond: KnockoutMeasures | null | undefined, m: string): number | null =>
    cond && base[m] != null && cond[m] != null ? base[m]! - cond[m]! : null;
  const names = cards.map(([, n]) => n);
  const traces: ChartTrace[] = [
    {
      type: 'bar',
      name: 'its 8 heads silenced',
      x: names,
      y: cards.map(([key]) => v[key].drop ?? null),
      marker: { color: cards.map(([key]) => (v[key].necessary ? tok('good') : tok('blue'))) },
      text: cards.map(([key, n]) => `${n}: ${measureOf(key).replace('_', ' ')} lost ${v[key].drop != null ? v[key].drop!.toFixed(3) : '–'}`),
      textposition: 'none',
      hovertemplate: '%{text}<extra></extra>',
    },
  ];
  controls.forEach((c, i) =>
    traces.push({
      type: 'bar',
      name: `random ${i + 1}`,
      x: names,
      y: cards.map(([key]) => lost(c, measureOf(key))),
      marker: { color: tok('muted'), opacity: 0.5 + 0.15 * i },
      text: cards.map(
        ([key]) => `random draw ${i + 1}: ${measureOf(key).replace('_', ' ')} lost ${lost(c, measureOf(key)) != null ? lost(c, measureOf(key))!.toFixed(3) : '–'}`,
      ),
      textposition: 'none',
      hovertemplate: '%{text}<extra></extra>',
      showlegend: i === 0,
      legendgroup: 'random',
    }),
  );
  const shapes: Record<string, unknown>[] = [];
  const notes: Record<string, unknown>[] = [];
  cards.forEach(([key], i) => {
    const largest = v[key].largest_random_drop ?? Math.max(0, ...controls.map((c) => lost(c, measureOf(key)) ?? 0));
    const line = Math.max(0.1, 2 * largest);
    shapes.push({
      type: 'line',
      xref: 'x',
      yref: 'y',
      x0: i - 0.45,
      x1: i + 0.45,
      y0: line,
      y1: line,
      line: { color: tok('accent'), dash: 'dot', width: 1.6 },
    });
    notes.push({
      xref: 'x',
      yref: 'y',
      x: i,
      y: line,
      yanchor: 'bottom',
      showarrow: false,
      text: `${line.toFixed(2)}${measureOf(key) === 'order_gain' ? ' (order)' : ''}`,
      font: { size: 9, color: tok('accent') },
    });
  });
  plot(
    id,
    traces,
    layout({
      barmode: 'group',
      height: 300,
      margin: { l: 50, r: 10, t: 10, b: 40 },
      yaxis: { title: { text: 'gain lost when silenced' } },
      legend: { orientation: 'h', y: -0.18 },
      shapes,
      annotations: notes,
    }),
  );
};
