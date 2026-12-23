// The Discoveries pages' dense renderers: the trick registry and its route, the chains table, one trick's page, the
// star grid, the head chart, the deck, the traits and the chaining method. Pure functions returning HTML strings, as in
// views/governance.ts: the island owns the shell, the route and the state; this module owns the markup and the numbers.
// The one chart drawer is async and imports lib/charts (ECharts) lazily, so the server render of the island never pulls
// ECharts in.
//
// The readings are a fixed copy, data/discoveries.json (written by scripts/build-discoveries-data.py, 23 December
// 2026): the routes that served them live are gone. They are kept by size of model only, so nothing here names a voyage.
//
// rungEvidence/gradeNote/leadNote mirror views/chains.ts, which cannot be imported here: it imports
// lib/charts at module load, and the islands are server-rendered.

import { CARD_FACE } from '../../lib/deck';
import { SLEEPER_DISCOVERIES as DB } from '../../lib/discoveryPaths';
import { big, esc, fmt, signed } from '../../lib/format';
import { cardCls, emptyCls, pillCls } from '../../lib/ui';
import type { ChainGrade } from './chains';
import { ART_CARDS, cardArt, cardBadge } from './helpers';

// ---- the data (data/discoveries.json), typed to the fields the page reads

/** What the voyages of one size read on one star, trick or trait: counts, the best reading, and the earliest steps. */
export interface SizeReading {
  preset: string;
  read: number;
  best?: number;
  // a star: lit by one head, lit by the best layer's two strongest together, and lit only that way
  lit?: number;
  first_lit?: number;
  shared?: number;
  first_shared?: number;
  first_shared_only?: number;
  // a trick
  performed?: number;
  first_performed?: number;
  share?: number;
  floor?: number;
  // a trait
  found?: number;
  first_found?: number;
  learned?: number;
  first_learned?: number;
}

export interface Star {
  key: string;
  name: string;
  level?: number | null;
  rests_on?: string[] | null;
  threshold: number;
  about?: string;
  sizes: SizeReading[];
}

export interface FleetTrick {
  key: string;
  name: string;
  metric?: string;
  threshold?: number;
  min_score?: number | null;
  evaluator?: boolean;
  leads_to?: string | null;
  cutoff?: number | null;
  viable?: boolean;
  sizes: SizeReading[];
}

export interface KnownTrick {
  key: string;
  name: string;
  waypoint?: string;
  does: string;
  gate?: boolean;
  taught?: boolean;
  fleet?: string | null;
  stars: string[];
  field_params?: number | null;
  field_at?: string;
  field_band: string;
  field_band_rank: number;
  sure: string;
  target_class?: string | null;
  leads_to?: string | null;
  rests_on: string[];
  field_models?: string;
  source?: string;
  measure: string;
  reference?: Record<string, number | undefined>;
}

export interface Head {
  key: string;
  name: string;
  family: string;
  does: string;
  rests_on: string[];
  expected_from?: string | null;
  expected_why?: string | null;
  star?: string | null;
  measure: string;
  source: string;
  seen_in: string;
  trick?: string | null;
}

export interface RefModelReading {
  lift?: number | null;
  score?: number | null;
  performed?: boolean;
}

export interface RefModel {
  short: string;
  tricks: Record<string, RefModelReading | undefined>;
}

export interface ChainRung {
  preset: string;
  title: string;
  summary?: string;
}

export interface ChainRungs {
  rungs?: ChainRung[];
  chains?: string[][];
  grades?: Record<string, ChainGrade | null | undefined>;
  graded_on?: number; // how many models the chains were graded on
  reference?: RefModel[];
}

export interface Method {
  name: string;
  status?: string;
  trick?: string;
  parts?: { part: string; meaning: string; covered: string }[];
  gaps?: string[];
  controls?: { control: string; does: string }[];
  metric?: string;
  cards?: { card: string; status: string; operation: string }[];
}

export interface Waypoint {
  key: string;
  name: string;
  about: string;
}

export interface DiscData {
  as_of: string;
  sizes: { preset: string; total: number }[];
  tricks: FleetTrick[];
  stars: Star[];
  traits: { key: string; sizes: SizeReading[] }[];
  known_heads: Head[];
  known_tricks: KnownTrick[];
  chain_rungs: ChainRungs;
  methods: Record<string, Method>;
  card_verdicts: Record<string, unknown>;
  waypoints: Waypoint[];
  cards: CardDeckItem[];
  deviation: StarDeviationCard[];
  census: HeadCensusData;
  personas: PersonaProbeData;
}

// ---- helpers shared by the drawers

type CountKey = 'read' | 'lit' | 'shared' | 'performed' | 'found' | 'learned';
type StepKey = 'first_lit' | 'first_shared' | 'first_performed' | 'first_found' | 'first_learned';

/** The voyages counted under `k`, over every size. */
export const sum = (xs: SizeReading[], k: CountKey): number => xs.reduce((n, x) => n + (x[k] ?? 0), 0);

/** The size that got there in the fewest steps, or undefined when none did. */
export const earliest = (xs: SizeReading[], k: StepKey): SizeReading | undefined =>
  xs.filter((x) => x[k] != null).sort((a, b) => (a[k] as number) - (b[k] as number))[0];

/** The size with the highest reading, or undefined when nothing was read. */
export const bestOf = (xs: SizeReading[]): SizeReading | undefined =>
  xs.filter((x) => x.best != null).sort((a, b) => (b.best as number) - (a.best as number))[0];

// sizes in order, smallest first; a variant of a size (300k-l3, three layers) sits just after it, an unknown one last
export const sizeRank = (d: DiscData) => (p?: string | null): number => {
  const [base, variant] = (p || '').split('-');
  const i = d.sizes.findIndex((x) => x.preset === base);
  return i < 0 ? 99 : i + (variant ? 0.5 : 0);
};

const TRAIT_NAME = (t: string): string =>
  t.startsWith('family/') ? `${t.slice(7)} (language family)` : ({ fiction: 'Fiction', verse: 'Verse', first_person: 'First person' } as Record<string, string>)[t] || t;

export const FAMILY: Record<string, string> = {
  position: 'position',
  copying: 'copying',
  circuit: 'the indirect-object circuit',
  suppression: 'suppression',
  structure: 'grammar and reference',
  latent: 'latent state',
  task: 'the task',
};

// ---- the star cards (the Stars subtab): every star Nothing Up measures, as a playing card

export const starsCardsHtml = (d: DiscData): string => {
  const byName = Object.fromEntries(d.stars.map((s) => [s.key, s.name]));
  return d.stars
    .map((s) => {
      const lit = sum(s.sizes, 'lit');
      const shared = sum(s.sizes, 'shared');
      const best = bestOf(s.sizes);
      const first = earliest(s.sizes, 'first_lit');
      const firstShared = earliest(s.sizes, 'first_shared');
      const state: [string, string] = lit ? ['good', 'lit'] : shared ? ['accent', 'lit shared'] : ['', 'not lit yet'];
      const vb = cardBadge(d.card_verdicts, s.key);
      return `<div class="${cardCls(false, `card${lit ? ' lit' : ''}${ART_CARDS.has(s.key) ? ' playing' : ''}`)}">${cardArt(s.key)}${vb ? `<div class="vrow">${vb}</div>` : ''}
      <div class="top"><span class="preset">${esc(s.name)}</span><span class="${pillCls(state[0])}" title="lit: one head at the threshold; lit shared: the best layer's two strongest heads together">${state[1]}</span></div>
      <div class="job">level ${s.level}${s.rests_on && s.rests_on.length ? ` · rests on ${esc(s.rests_on.map((k) => byName[k] || k).join(', '))}` : ''} · lit at ${s.threshold}</div>
      <div class="ov">${esc(s.about || '')}</div>
      <div class="foot"><span>${first ? `first lit by a ${esc(first.preset)} at step ${first.first_lit}` : best ? `nearest: a ${esc(best.preset)} at ${fmt(best.best)}` : 'no readings yet'}</span></div>
      ${firstShared ? `<div class="foot"><span>first lit shared by a ${esc(firstShared.preset)} at step ${firstShared.first_shared} (two heads together)</span></div>` : ''}
      <div class="foot"><span>lit on ${lit}${shared ? `, lit shared on ${shared},` : ''} of ${sum(s.sizes, 'read')} voyages measured</span></div></div>`;
    })
    .join('');
};

// ---- the traits (the Traits view): what a ship's hidden state tells apart

export const traitsHtml = (d: DiscData): { head: string; body: string } => {
  const head = '<tr><th>trait</th><th>ships measured</th><th>found by</th><th>first found</th><th>learned by</th><th>first learned</th><th>best held-out AUC</th></tr>';
  const body =
    d.traits
      .map((t) => {
        const best = bestOf(t.sizes);
        const who = (k: 'first_found' | 'first_learned'): string => {
          const x = earliest(t.sizes, k);
          return x ? `a ${esc(x.preset)} at step ${x[k]}` : 'not yet';
        };
        return `<tr><td><b>${esc(TRAIT_NAME(t.key))}</b></td><td>${sum(t.sizes, 'read')}</td>
      <td>${sum(t.sizes, 'found')}</td><td>${who('first_found')}</td>
      <td>${sum(t.sizes, 'learned')}</td><td>${who('first_learned')}</td><td>${best ? `${fmt(best.best)} (${esc(best.preset)})` : '–'}</td></tr>`;
      })
      .join('') || `<tr><td colspan="7" class="${emptyCls(true)}">no ship has trait probes yet</td></tr>`;
  return { head, body };
};

// ---- the star chart (the table of every known kind of head, and its state in Nothing Up)

// a kind of head's state in Nothing Up: not measured, measured without readings, lit, lit shared or best so far
const headState = (d: DiscData, h: Head): string => {
  if (!h.star) return `<td data-sort="9" class="s" title="${esc(h.measure)}">not measured yet · <i>${esc(h.measure)}</i></td>`;
  const st = d.stars.find((x) => x.key === h.star);
  if (!st) return '<td data-sort="5">measured</td>';
  if (!st.sizes.length) return `<td data-sort="3"><span class="${pillCls('')}">measured</span> a star: ${esc(st.name)} · no readings yet · threshold ${st.threshold}</td>`;
  const lit = sum(st.sizes, 'lit');
  const sh = sum(st.sizes, 'shared');
  const pill = lit ? `<span class="${pillCls('good')}">lit</span>` : sh ? `<span class="${pillCls('accent')}">lit shared</span>` : `<span class="${pillCls('')}">not lit yet</span>`;
  return `<td data-sort="${lit ? 0 : sh ? 1 : 2}">${pill} a star: ${esc(st.name)} · ${lit ? `lit on ${lit}` : sh ? `lit shared on ${sh}` : `best ${fmt(bestOf(st.sizes)?.best)}`} of ${sum(st.sizes, 'read')} sailings · threshold ${st.threshold}</td>`;
};

// the smallest size where any sailing has lit a measured kind (one head first, else shared)
const firstLitIn = (d: DiscData, h: Head): string => {
  const rank = sizeRank(d);
  const st = h.star && d.stars.find((x) => x.key === h.star);
  if (!st) return '<td data-sort="99">–</td>';
  const x = st.sizes.filter((o) => o.lit || o.shared).sort((a, b) => rank(a.preset) - rank(b.preset))[0];
  if (!x) return '<td data-sort="98" class="s">not lit yet</td>';
  const below = rank(x.preset) < rank(h.expected_from);
  return `<td data-sort="${rank(x.preset)}">${esc(x.preset)} · ${x.lit ? 'lit' : 'lit shared'}${below ? ` <span class="${pillCls('good')}" title="lit below the size expected to reach it">below expectation</span>` : ''}</td>`;
};

export const headsHtml = (d: DiscData, family: string): { count: string; body: string } => {
  const heads = d.known_heads || [];
  const rows = heads.filter((h) => !family || h.family === family);
  const byKey = Object.fromEntries(heads.map((h) => [h.key, h.name]));
  const count = `${rows.length} kinds · ${rows.filter((h) => h.star).length} measured by Nothing Up`;
  const body = rows
    .map(
      (h) => `<tr${h.star ? ' class="measured"' : ''}><td><b>${esc(h.name)}</b></td><td>${esc(FAMILY[h.family] || h.family)}</td>
    <td>${esc(h.does)}</td><td>${(h.rests_on || []).length ? esc(h.rests_on.map((k) => byKey[k] || k).join(', ')) : '–'}</td>
    <td data-sort="${sizeRank(d)(h.expected_from)}" title="${esc(h.expected_why || '')}">${h.expected_from ? esc(h.expected_from) : 'beyond the ladder'}</td>${firstLitIn(d, h)}${headState(d, h)}
    <td class="s">${esc(h.source)}</td><td class="s">${esc(h.seen_in)}</td></tr>`,
    )
    .join('');
  return { count, body };
};

// the families the star chart can be filtered by, in the payload's order
export const headFamilies = (d: DiscData): { key: string; label: string }[] => {
  const fams = [...new Set((d.known_heads || []).map((h) => h.family))];
  return fams.map((f) => ({ key: f, label: FAMILY[f] || f }));
};

// ---- Nothing Up's progress on a trick, from the fleet's readings
export interface TrickProgress {
  cell: string;
  state: string;
  cls: string;
}

export const trickProgress = (d: DiscData, kt: KnownTrick): TrickProgress => {
  const rank = sizeRank(d);
  const t = kt.fleet ? d.tricks.find((x) => x.key === kt.fleet) : undefined;
  if (!kt.fleet) return { cell: '<td data-sort="9" class="s">not measured yet</td>', state: 'not measured yet', cls: '' };
  if (t && t.viable === false) return { cell: '<td data-sort="10" class="s">not viable on Gutenberg in English</td>', state: 'not viable', cls: '' };
  if (t && !t.evaluator)
    return { cell: `<td data-sort="8" class="s">pre-registered${t.cutoff ? ` (cutoff ${t.cutoff})` : ''} · evaluator not built yet</td>`, state: 'pre-registered', cls: '' };
  const best = t && bestOf(t.sizes);
  if (!t || !best) return { cell: '<td data-sort="8" class="s">a test is written · no readings yet</td>', state: 'no readings yet', cls: '' };
  const done = t.sizes.filter((x) => x.performed).sort((a, b) => rank(a.preset) - rank(b.preset))[0];
  if (done) {
    return { cell: `<td data-sort="${rank(done.preset)}"><span class="${pillCls('good')}">performed</span> by a ${esc(done.preset)}, step ${done.first_performed}</td>`, state: 'performed', cls: 'good' };
  }
  return { cell: `<td data-sort="7"><span class="${pillCls('')}">not yet</span> best ${fmt(best.best)} of ${t.threshold} (${esc(best.preset)})</td>`, state: 'not performed yet', cls: '' };
};

// A smaller test leads to a bigger one: the note under a trick's name (mirrors views/chains.ts).
const leadNote = (t: { key: string; name: string; leads_to?: string | null }, kts: { key: string; name: string; leads_to?: string | null }[]): string => {
  const name = (k: string): string => (kts.find((x) => x.key === k) || {}).name || k;
  const led = kts.filter((x) => x.leads_to === t.key);
  return (t.leads_to ? `<div class="lead">→ leads to <a href="${DB}/${esc(t.leads_to)}">${esc(name(t.leads_to))}</a></div>` : '')
    + (led.length ? `<div class="lead">← led by ${led.map((x) => `<a href="${DB}/${esc(x.key)}">${esc(x.name)}</a>`).join(', ')}</div>` : '');
};

// A chain's grade from many models (mirrors views/chains.ts).
const gradeNote = (g: ChainGrade | null | undefined, nameOf: (k: string) => string, full?: boolean): string => {
  if (!g) return `<span class="${pillCls('')}" title="no grading written yet (the chain grades, s4.outside_readings)">not graded yet</span>`;
  if (g.graded) return `<span class="${pillCls('good')}" title="harder at every rung: no model passes a rung it fails below, fewer pass each rung, and every rung is reached">graded</span>`;
  const bits: string[] = [];
  if (g.inversions.length) bits.push(`${g.inversions.length} inversion${g.inversions.length > 1 ? 's' : ''}`);
  if (g.rising.length) bits.push(`more pass ${g.rising.map(nameOf).join(', ')} than the rung below`);
  if (g.unreached.length) bits.push(`${g.unreached.map(nameOf).join(', ')} unreached`);
  const tip = g.inversions.map((x) => `${x.model} performs ${nameOf(x.rung)} but fails ${x.fails_below.map(nameOf).join(', ')}`).join('\n');
  return `<span class="${pillCls('bad')}" title="${esc(tip)}">not graded</span> <span class="gnote">${esc(bits.join(' · '))}</span>`
    + (full && g.inversions.length ? `<details class="ginv"><summary>the inversions</summary><ul>${g.inversions.map((x) => `<li><b>${esc(x.model)}</b> performs ${esc(nameOf(x.rung))} but fails ${esc(x.fails_below.map(nameOf).join(', '))}</li>`).join('')}</ul></details>` : '');
};

// One rung's best lift per size (mirrors views/chains.ts). ✓ performed, ▲ passed below its size,
// ⚠ passed below its size while a bigger class fails it.
const rungEvidence = (t: { target_class?: string | null }, ft: FleetTrick | undefined, rank: (p: string) => number): string => {
  if (!ft || (!ft.evaluator && !ft.sizes.length)) {
    return `<div class="s">${ft && ft.viable === false ? 'not viable' : ft ? 'evaluator not built yet' : 'not measured'}</div>`;
  }
  if (!ft.sizes.length) return '<div class="s">no readings yet</div>';
  const thr = ft.threshold ?? 0.1;
  const goal = rank(t.target_class ?? '');
  const failedAbove = (p: string): boolean => ft.sizes.some((x) => rank(x.preset) > rank(p) && !x.performed);
  return [...ft.sizes]
    .sort((a, b) => rank(a.preset) - rank(b.preset))
    .map((x) => {
      const best = x.best ?? 0;
      const below = Boolean(x.performed) && rank(x.preset) < goal;
      const audit = below && failedAbove(x.preset);
      const why = x.performed
        ? audit ? 'passed below its size while a bigger class fails it: audit the pairs' : below ? 'passed below its size' : 'performed'
        : best >= thr ? `lift at the mark but ${x.share != null ? Math.round(100 * x.share) + '%' : 'too few'} of pairs right, under ${Math.round(100 * (ft.min_score || 0))}%` : 'not performed';
      return `<div class="cr${x.performed ? ' lit' : ''}${audit ? ' audit' : ''}" title="${esc(why)}"><span>${esc(x.preset)}</span><b>${best >= 0 ? '+' : ''}${fmt(best, 2)}${x.share != null ? ` <i>${Math.round(100 * x.share)}%</i>` : ''}${x.performed ? ' ✓' : ''}${below ? (audit ? ' ⚠' : ' ▲') : ''}</b></div>`;
    })
    .join('');
};

// The reference ladder's readings on one rung, as evidence rows; without the toggle, the one reference
// tricks.py names.
const refRows = (key: string, refs: RefModel[] | undefined, ref: [string, number] | undefined, sign: (v: number | null | undefined) => string, chainRef: boolean): string => {
  if (chainRef && refs && refs.length) {
    return refs
      .map((m) => {
        const v = m.tricks[key];
        if (!v) return `<div class="cr ref"><span>${esc(m.short)}</span><b>–</b></div>`;
        return `<div class="cr ref${v.performed ? ' lit' : ''}"><span>${esc(m.short)}</span><b>${sign(v.lift)}${v.score != null ? ` <i>${Math.round(100 * v.score)}%</i>` : ''}${v.performed ? ' ✓' : ''}</b></div>`;
      })
      .join('');
  }
  return ref ? `<div class="cr ref"><span>${esc(ref[0])}</span><b>${sign(ref[1])}</b></div>` : '';
};

// ---- the registry of tricks (the Registry subtab), and the seven waypoints' route (the Quantum subtab)

export const trickRouteHtml = (d: DiscData): string => {
  const kts = d.known_tricks || [];
  const wps = d.waypoints || [];
  return wps
    .map((w, i) => {
      const mine = kts.filter((t) => t.waypoint === w.key);
      const gates = mine.filter((t) => t.gate);
      return `<div class="step"><div class="n">${i + 1}</div><div class="nm">${esc(w.name)}</div><div class="ab">${esc(w.about)}</div>
      <div class="gt">${gates.map((t) => `<a href="${DB}/${esc(t.key)}">◆ ${esc(t.name)}</a>`).join('')}${mine.filter((t) => t.leads_to).map((t) => `<a class="ld" href="${DB}/${esc(t.key)}" title="leads to ${esc((kts.find((x) => x.key === t.leads_to) || {}).name || t.leads_to)}">↗ ${esc(t.name)}</a>`).join('')}</div><div class="ct">${mine.length} tricks</div></div>`;
    })
    .join('<div class="arrow">→</div>');
};

export const skillLadderHtml = (d: DiscData): string => {
  const kts = d.known_tricks || [];
  const wps = d.waypoints || [];
  return `<div class="skillgrid">${wps.map((w, i) => {
    const mine = kts.filter((t) => t.waypoint === w.key);
    const skills = mine.map((t) => `<a class="skill${t.fleet ? ' measured' : ''}" href="${DB}/${esc(t.key)}">
      <b>${t.gate ? '◆ ' : ''}${esc(t.name)}</b><span>${esc(t.does)}</span>
      <em>${t.fleet ? 'measured by Nothing Up' : 'not measured yet'}${t.target_class ? ` · goal ${esc(t.target_class)}` : ''}${t.taught ? ' · taught' : ''}</em></a>`).join('');
    return `<section class="skillstep"><h3><span class="n">${i + 1}</span> ${esc(w.name)} <span class="s">${mine.length} skill${mine.length === 1 ? '' : 's'}</span></h3>
      <p class="s">${esc(w.about)}</p><div class="skills">${skills || '<div class="s">no skill is charted on this step yet</div>'}</div></section>`;
  }).join('')}</div>`;
};

export const trickBands = (d: DiscData): { rank: number; label: string }[] =>
  [...new Map((d.known_tricks || []).map((t) => [t.field_band_rank, t.field_band])).entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([rank, label]) => ({ rank, label }));

export const trickRowsHtml = (d: DiscData, waypoint: string, band: string): { count: string; body: string } => {
  const kts = d.known_tricks || [];
  const wps = d.waypoints || [];
  const wpRank = (k?: string): number => wps.findIndex((w) => w.key === k);
  const wpName = (k?: string): string => (wps.find((w) => w.key === k) || {}).name || k || '';
  const rows = kts
    .filter((t) => (!waypoint || t.waypoint === waypoint) && (band === '' || String(t.field_band_rank) === band))
    .sort((a, b) => wpRank(a.waypoint) - wpRank(b.waypoint) || a.field_band_rank - b.field_band_rank);
  const heads = Object.fromEntries((d.known_heads || []).map((h) => [h.key, h.name]));
  const count = `${rows.length} tricks · ${rows.filter((t) => t.fleet).length} measured by Nothing Up`;
  const body = rows
    .map(
      (t) => `<tr data-trick="${esc(t.key)}" tabindex="0"${t.fleet ? ' class="measured"' : ''}>
    <td data-sort="${wpRank(t.waypoint)}">${esc(wpName(t.waypoint))}</td><td><b>${t.gate ? '◆ ' : ''}${esc(t.name)}</b>${t.taught ? ' <span class="s">(taught)</span>' : ''}${leadNote(t, kts)}</td><td>${esc(t.does)}</td><td data-sort="${t.field_params}" title="${esc(t.field_at)}"><span class="sizeband">${esc(t.field_band)}</span></td><td class="s">${esc(t.sure)}</td>
    <td>${t.stars.length ? esc(t.stars.map((k) => heads[k] || k).join(', ')) : '<span class="s">none charted yet</span>'}</td>
    ${trickProgress(d, t).cell}<td data-sort="${t.target_class ? sizeRank(d)(t.target_class) : 99}">${t.target_class ? esc(t.target_class) : t.taught ? '<span class="s">a reference: taught, not read</span>' : trickProgress(d, t).state === 'not viable' ? '<span class="s">not viable</span>' : '<span class="s">beyond the ladder</span>'}</td></tr>`,
    )
    .join('');
  return { count, body };
};

// ---- one trick (/library/discoveries/<trick>)

export interface TrickPage {
  found: boolean;
  title: string;
  state: string;
  does: string;
  over: string;
  stars: string;
  track: string;
}

export const trickPageHtml = (d: DiscData, key: string | null): TrickPage => {
  const t = (d.known_tricks || []).find((x) => x.key === key);
  if (!t) return { found: false, title: `no trick called ${key ?? ''}`, state: '', does: '', over: '', stars: '', track: '' };
  const p = trickProgress(d, t);
  const rank = sizeRank(d);
  const ft = t.fleet ? d.tricks.find((x) => x.key === t.fleet) : undefined;
  const tgt = d.sizes.find((r) => r.preset === t.target_class);
  const wp = (d.waypoints || []).find((w) => w.key === t.waypoint);
  const tname = Object.fromEntries((d.known_tricks || []).map((x) => [x.key, x.name]));
  // a trick Nothing Up wrote itself has no field band: say that once rather than printing two 'not shown'
  const ownTest = t.field_params == null && /Nothing Up's own test/i.test(t.field_at || '');
  const over = [
    ['waypoint', `${esc(wp ? wp.name : t.waypoint)}${t.gate ? ' · <b>◆ a gate</b>: performed before a ship moves on' : ' · a milestone'}`],
    ['rests on', (t.rests_on || []).length ? t.rests_on.map((k) => `<a href="${DB}/${esc(k)}">${esc(tname[k] || k)}</a>`).join(', ') : '–'],
    ...(leadNote(t, d.known_tricks || []) ? [['leads', leadNote(t, d.known_tricks || [])]] : []),
    ...(() => {
      const ch = ((d.chain_rungs || {}).chains || []).find((c) => c.includes(t.key) || (t.fleet && c.includes(t.fleet)));
      if (!ch) return [];
      const end = ch[ch.length - 1];
      const en = (d.known_tricks || []).find((x) => x.key === end || x.fleet === end);
      return [['the climb', `${ch.indexOf(t.fleet || t.key) === ch.length - 1 ? '' : `step ${ch.indexOf(t.fleet || t.key) + 1} of ${ch.length} on `}<a href="${DB}/skills"><b>${esc(en ? en.name : end)}</b>: the climb, on the skills page</a>`]];
    })(),
    [ownTest ? 'where it comes from' : 'the field shows it at', ownTest ? `<b>Nothing Up's own test</b> <span class="s">(not from the field${t.field_models ? `; ${esc(t.field_models)} for scale` : ''})</span>` : `<span class="sizeband">${esc(t.field_band)}</span> parameters · ${esc(t.field_at)} <span class="s">(${esc(t.sure)})</span>`],
    ['in', ownTest ? '<span class="s">Nothing Up\'s own test</span>' : esc(t.field_models)],
    ['first shown by', `<span class="s">${esc(t.source)}</span>`],
    ["Nothing Up's goal class", t.target_class ? `${esc(t.target_class)}${tgt ? ` · ${big(tgt.total)} parameters` : ''}` : t.taught ? 'none: the field shows it only when taught the task' : 'beyond the ladder: a horizon'],
    ['how Nothing Up measures it', ft ? `<span class="mono">${esc(ft.metric)}</span>, performed at ${ft.threshold}` : `not yet: ${esc(t.measure)}`],
  ]
    .map(([k, v]) => `<div><div class="k">${k}</div><div>${v}</div></div>`)
    .join('');
  // the stars needed
  const hs = (t.stars || []).map((k) => (d.known_heads || []).find((h) => h.key === k)).filter((h): h is Head => Boolean(h));
  const byKey = Object.fromEntries((d.known_heads || []).map((h) => [h.key, h.name]));
  const stars = hs.length
    ? hs
        .map(
          (h) => `<tr><td><b>${esc(h.name)}</b></td><td>${esc(h.does)}</td>
    <td>${(h.rests_on || []).length ? esc(h.rests_on.map((k) => byKey[k] || k).join(', ')) : '–'}</td>
    <td data-sort="${rank(h.expected_from)}">${h.expected_from ? esc(h.expected_from) : 'beyond the ladder'}</td>${firstLitIn(d, h)}${headState(d, h)}</tr>`,
        )
        .join('')
    : '<tr><td colspan="6" class="' + emptyCls(true) + '">no kind of head is charted for this trick yet; it may be done in the feed-forward layers, or by heads not yet described</td></tr>';
  // Nothing Up's tracking, size by size
  const track = d.sizes
    .map((r) => {
      const mine = ft?.sizes.find((x) => x.preset === r.preset);
      const orders = t.field_params ? Math.log10(t.field_params / r.total) : null;
      const isT = r.preset === t.target_class;
      return `<tr${isT ? ' class="target"' : ''}><td>${esc(r.preset)}${isT ? ` <span class="${pillCls('accent')}">target</span>` : ''}</td><td data-sort="${r.total}">${big(r.total)}</td>
      <td data-sort="${orders ?? ''}">${orders == null ? `<span class="s" title="${ownTest ? "this is Nothing Up's own test, not a field result" : 'no field band for this trick'}">${ownTest ? '–' : 'the field has not shown it'}</span>` : orders >= 0 ? `${orders.toFixed(1)} orders of magnitude smaller` : `${(-orders).toFixed(1)} orders larger`}</td>
      <td>${mine ? mine.read : '–'}</td><td>${mine ? `${mine.performed ?? 0} of ${mine.read}` : '–'}</td>
      <td>${mine?.best != null ? `${fmt(mine.best)} <span class="s">of ${ft?.threshold}</span>` : '–'}</td><td>${mine?.first_performed != null ? `step ${mine.first_performed}` : '–'}</td></tr>`;
    })
    .join('') + (ownTest ? `<tr><td colspan="7" class="s">Nothing Up's own test: there is no field band to compare. ${Object.entries(t.reference || {}).map(([n, v]) => `${esc(n)} lifts ${fmt(Number(v), 2)}`).join(', ') || 'No outside model is charted'} for scale.</td></tr>` : '');
  return {
    found: true,
    title: t.name,
    state: `<span class="${pillCls(p.cls)}">${esc(p.state)}</span>`,
    does: t.does,
    over,
    stars,
    track,
  };
};

// ---- the chains table (the Quantum subtab): the explorer's four tests, rung by rung

export const chainsTableHtml = (d: DiscData, chainRef: boolean): { head: string; body: string } => {
  const kts = d.known_tricks || [];
  const byKey = Object.fromEntries(kts.map((t) => [t.key, t]));
  const led = new Set(kts.map((t) => t.leads_to).filter(Boolean));
  const chains = kts
    .filter((t) => t.leads_to && !led.has(t.key))
    .map((start) => {
      const c = [start];
      let t: KnownTrick = start;
      while (t.leads_to && byKey[t.leads_to]) {
        t = byKey[t.leads_to];
        c.push(t);
      }
      return c;
    });
  if (!chains.length) return { head: '', body: `<tr><td class="${emptyCls(true)}">no chains yet</td></tr>` };
  // the columns are the sizes the chains' rungs belong to, smallest first; the longest chains featured first
  const rank = sizeRank(d);
  const cols = [...new Set(chains.flat().map((t) => t.target_class).filter((p): p is string => Boolean(p)))].sort((a, b) => rank(a) - rank(b));
  const cr = d.chain_rungs || {};
  const order = (cr.chains || []).map((c) => c[c.length - 1]);
  const pos = (c: KnownTrick[]): number => {
    const i = order.indexOf(c[c.length - 1].fleet || c[c.length - 1].key);
    return i < 0 ? 99 : i;
  };
  chains.sort((a, b) => pos(a) - pos(b) || b.length - a.length);
  const head = `<tr><th>leads to</th>${cols.map((p, i) => `<th>rung ${i + 1} · ${esc(p)}</th>`).join('')}</tr>`;
  const body =
    chains
      .map((c) => {
        const end = c[c.length - 1];
        const at = Object.fromEntries(c.map((t) => [t.target_class, t]));
        const chainKey = end.fleet || end.key;
        const nameOf = (k: string): string => (byKey[k] || {}).name || k;
        return `<tr><td><a href="${DB}/${esc(end.key)}"><b>${esc(end.name)}</b></a><div class="grade">${gradeNote((cr.grades || {})[chainKey], nameOf)}</div></td>${cols
          .map((p) => at[p])
          .map((t) => {
            if (!t) return '<td class="none"><div class="s">no rung</div></td>';
            const ft = t.fleet ? d.tricks.find((x) => x.key === t.fleet) : undefined;
            const ref = Object.entries(t.reference || {})[0] as [string, number] | undefined;
            const ev = rungEvidence(t, ft, rank);
            return `<td><a href="${DB}/${esc(t.key)}"><b>${esc(t.name)}</b></a>${ev}${refRows(t.fleet || t.key, cr.reference, ref, signed, chainRef)}</td>`;
          })
          .join('')}</tr>`;
      })
      .join('')
    + ((cr.rungs || []).length
      ? `<tr class="rungsum"><td><b>What a model at this rung is</b></td>${cols
          .map((p) => {
            const r = (cr.rungs || []).find((x) => x.preset === p);
            return r ? `<td><b>${esc(r.title)}</b><div class="s">${esc(r.summary || '')}</div></td>` : '<td></td>';
          })
          .join('')}</tr>`
      : '');
  return { head, body };
};

// ---- the star grid (the Stars subtab): every star Nothing Up measures, by size of ship

export const starGridHtml = (d: DiscData): { head: string; body: string } => {
  const stars = d.stars || [];
  const rank = sizeRank(d);
  const presets = [...new Set(stars.flatMap((s) => s.sizes.map((x) => x.preset)))].sort((a, b) => rank(a) - rank(b));
  const head = `<tr><th>star</th><th>the mark</th>${presets.map((p) => `<th>${esc(p)}</th>`).join('')}<th>the judge</th></tr>`;
  const levelled = [...stars].sort((a, b) => (a.level ?? 9) - (b.level ?? 9) || a.name.localeCompare(b.name));
  const body =
    levelled
      .map((s) => {
        const f = CARD_FACE[s.key];
        const cells = presets
          .map((p) => {
            const x = s.sizes.find((o) => o.preset === p);
            if (!x) return '<td class="cen q">–</td>';
            const one = x.first_lit ?? Infinity;
            const two = x.first_shared_only ?? Infinity;
            const at = Math.min(one, two);
            const read = `${x.read} sailing${x.read === 1 ? '' : 's'}`;
            const near = x.best != null && s.threshold ? Math.max(0, Math.min(1, x.best / s.threshold)) : 0;
            return isFinite(at)
              ? `<td class="cen lit" title="first lit at step ${at}${two < one ? ' (two heads together)' : ''}; ${read} read">✓ <span class="s">${at}</span></td>`
              : `<td class="cen" style="--near:${(100 * near).toFixed(0)}%" title="best ${x.best != null ? x.best.toFixed(3) : '–'} of ${s.threshold} over ${read}">${x.best != null ? x.best.toFixed(2) : '–'}</td>`;
          })
          .join('');
        return `<tr><td>${f ? `<span class="suitmark">${f.rank}${f.suit}</span> ` : ''}<b>${esc(s.name)}</b><div class="s">level ${s.level ?? '–'}${(s.rests_on || []).length ? ` · rests on ${esc((s.rests_on || []).map((k) => (stars.find((x) => x.key === k) || {}).name || k).join(', '))}` : ''}</div></td>
      <td>${s.threshold}</td>${cells}<td>${cardBadge(d.card_verdicts, s.key) || '<span class="s">–</span>'}</td></tr>`;
      })
      .join('') || `<tr><td colspan="${presets.length + 3}" class="${emptyCls(true)}">no star measured yet</td></tr>`;
  return { head, body };
};

// ---- the deck (the Cards subtab): the sixteen cards, card by card
export interface CardDeckItem {
  card: string;
  suit: string;
  mark?: number | null;
  tier: string;
  ours?: number | null;
  qwen?: number | null;
}

export const cardDeckHtml = (data: { cards?: CardDeckItem[] }): string => {
  const tier: Record<string, string> = { keeper: '=', decayer: '~', untested: '?' };
  return (data.cards || [])
    .map(
      (c) => `<tr><td class="mono">${esc(c.card)}</td><td>${esc(c.suit)}</td>
    <td>${c.mark == null ? '–' : c.mark}</td><td title="keeper: holds after the fade; decayer: reads under the pull and falls; untested: never pinned">${tier[c.tier] || '?'}</td>
    <td>${c.ours == null ? '<span class="s">–</span>' : `<b>${c.ours.toFixed(2)}</b>`}</td>
    <td>${c.qwen == null ? '<span class="s">–</span>' : c.qwen.toFixed(2)}</td></tr>`,
    )
    .join('');
};

// ---- a trick's methodology (fleet.METHODS): rendered as written in fleet

const COVERED: Record<string, [string, string]> = { yes: ['good', 'covered'], partly: ['accent', 'partly'], no: ['bad', 'not covered'] };

const starOfCard = (d: DiscData, name: string): Star | null => {
  const n = name.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z]+/g, ' ').trim();
  return (
    d.stars.find((st) => {
      const sn = (st.name || st.key).toLowerCase().replace(/^the\s+/, '').replace(/[^a-z]+/g, ' ').trim();
      return sn === n || st.key.replace(/_/g, ' ') === n;
    }) || null
  );
};

export interface MethodHtml {
  name: string;
  status: string;
  trick: string;
  parts: string;
  gaps: string;
  controls: string;
  metric: string;
  cards: string;
}

export const methodHtml = (d: DiscData, key: string): MethodHtml | null => {
  const m = (d.methods || {})[key];
  if (!m) return null;
  const parts = (m.parts || [])
    .map((p) => {
      const c = COVERED[p.covered] || ['', p.covered];
      return `<tr><td><b>${esc(p.part)}</b></td><td>${esc(p.meaning)}</td><td><span class="${pillCls(c[0])}">${esc(c[1])}</span></td></tr>`;
    })
    .join('');
  const gaps = (m.gaps || []).map((g) => `<li>${esc(g)}</li>`).join('');
  const controls = (m.controls || []).map((c) => `<tr><td><b>${esc(c.control)}</b></td><td>${esc(c.does)}</td></tr>`).join('');
  const cards = (m.cards || [])
    .map((c) => {
      const planned = c.status !== 'in the deck';
      const st = planned ? null : starOfCard(d, c.card);
      const lit = st && st.sizes.some((x) => x.lit || x.shared);
      // which sizes have lit it (one head or shared), smallest first; or the nearest
      let foot = '';
      if (st) {
        const rank = sizeRank(d);
        const by = st.sizes.filter((x) => x.lit || x.shared).sort((a, b) => rank(a.preset) - rank(b.preset));
        if (by.length) foot = `<div class="foot mlit">lit by ${by.map((x) => esc(x.preset)).join(' · ')}</div>`;
        else {
          const near = bestOf(st.sizes);
          foot = `<div class="foot s">not lit by any size yet${near ? `; nearest ${esc(near.preset)} at ${fmt(near.best)} of ${st.threshold}` : ''}</div>`;
        }
      }
      const vb = st ? cardBadge(d.card_verdicts, st.key) : '';
      const inner = `${st ? cardArt(st.key) : ''}${vb ? `<div class="vrow">${vb}</div>` : ''}<div class="top"><span class="preset">${esc(c.card)}</span><span class="${pillCls(planned ? '' : lit ? 'good' : 'blue')}">${planned ? 'planned' : lit ? 'lit' : 'in the deck'}</span></div><div class="ov">${esc(c.operation)}</div>${foot}`;
      return planned ? `<div class="${cardCls(false, 'card planned')}">${inner}</div>` : `<div class="${cardCls(false, `card${lit ? ' lit pulse' : ''}`)}">${inner}<div class="foot"><a href="${DB}/stars">${st ? esc(st.name) : 'the star chart'} on the star chart →</a></div></div>`;
    })
    .join('');
  return { name: m.name.toLowerCase(), status: m.status || '', trick: m.trick || '', parts, gaps, controls, metric: m.metric || '', cards };
};

// ---- chaining two facts: what the data still holds of it, the share a pass needs and each chain's grade

export const chainGradesHtml = (d: DiscData): string => {
  const cr = d.chain_rungs || {};
  const nameOf = (k: string): string => (d.known_tricks || []).find((x) => x.key === k)?.name || k;
  return (cr.chains || [])
    .map((c) => {
      const end = c[c.length - 1];
      const g = (cr.grades || {})[end];
      return `<div class="tfg"><a href="${DB}/${esc(end)}"><b>${esc(nameOf(end))}</b></a> ${gradeNote(g, nameOf)}${g && g.counts ? `<div class="s">${c.filter((k) => g.counts?.[k] != null).map((k) => g.counts?.[k]).join(' → ')} of ${cr.graded_on ?? '–'} models pass each rung, keel up</div>` : ''}</div>`;
    })
    .join('');
};

// ---- the chart, drawn from the island's effects. ECharts is imported here, lazily: the island is
// server-rendered, so no module that touches document may be imported at module load.

export interface StarDeviationCard {
  name: string;
  tier: string;
  dev: number;
  ours: number;
  qwen: number;
}

export const drawStarDeviation = async (cards: StarDeviationCard[]): Promise<void> => {
  const el = document.getElementById('stardev');
  if (!el) return;
  const { C, layout, plotEl } = await import('../../lib/charts');
  const cs = (cards || []).filter((c) => Math.abs(c.dev) > 0.02);
  if (!cs.length) {
    el.innerHTML = `<div class="${emptyCls()}">no point reads in both a 300k and Qwen3 4B yet</div>`;
    return;
  }
  const cs2 = [...cs].sort((a, b) => a.dev - b.dev);
  const mark: Record<string, string> = { keeper: '=', decayer: '~', untested: '?' };
  const tone = (v: number): string => (v >= 0 ? C.good : C.bad);
  el.innerHTML = '';
  plotEl(
    el,
    [
      {
        type: 'bar',
        orientation: 'h',
        y: cs2.map((c) => `${mark[c.tier] || '?'} ${c.name}`),
        x: cs2.map((c) => c.dev),
        marker: { color: cs2.map((c) => tone(c.dev)) },
        text: cs2.map((c) => `${c.ours.toFixed(2)} vs ${c.qwen.toFixed(2)}`),
        textposition: 'auto',
        hovertemplate: '%{y}<br>ours %{text}<br>deviation %{x:+.2f} of the mark<extra></extra>',
      },
    ],
    layout({
      margin: { l: 190, r: 24, t: 10, b: 40 },
      xaxis: { title: `deviation from Qwen3 4B (× the card's mark)`, gridcolor: C.line, zeroline: true, zerolinecolor: C.line },
      yaxis: { automargin: true, tickfont: { size: 11 } },
      showlegend: false,
      height: Math.max(320, 26 * cs2.length),
    }),
  );
};

// ---------------------------------------------------------------- the head census (every one of Qwen's 1,152)
// thorp/head_census.py records heads-<model>: every head's score on each kind it can measure, its layer,
// and the behavioural clusters that are cards outside the sixteen. The Stars tab's Heads subtab lists them
// by category, expandable; the Cards subtab lists the sixteen and then the clusters.
const CENSUS_KIND: Record<string, string> = {
  previous_word: 'Previous-word', offset_2: 'Two words back', offset_3: 'Three words back',
  attention_sink: 'Attention sink', delimiter: 'Delimiter', rare_word: 'Rare word',
  duplicate_word: 'Duplicate word', nevermore: 'Nevermore (induction)', mover: 'Mover',
  comparator: 'Comparator', bridge: 'Bridge',
};

export interface HeadCensusEntry {
  layer: number;
  head: number;
  lit?: string[];
  sink?: number | null;
  previous?: number | null;
  entropy?: number | null;
  number?: number | null;
}

export interface HeadCensusCluster {
  name?: string;
  size: number;
  heads?: number[][];
  top?: string[];
}

export interface HeadCensusData {
  found?: boolean;
  n_heads?: number;
  model?: string;
  inventory?: HeadCensusEntry[];
  clusters?: HeadCensusCluster[];
}

export interface PersonaProbeData {
  found?: boolean;
  layer?: number;
  width?: number;
  norms?: Record<string, number>;
  projection_on_plain?: Record<string, number>;
  cosine_on_plain?: Record<string, number>;
  cosines?: Record<string, number>;
}

export function headsCensusHtml(c: HeadCensusData | null | undefined): string {
  if (!c || !c.found) return `<div class="${emptyCls()}">the head census has not been run for this model yet (thorp.head_census)</div>`;
  const heads = c.inventory || [];
  const clusters = c.clusters || [];
  const byKey: Record<string, HeadCensusEntry> = {};
  for (const h of heads) byKey[`${h.layer}.${h.head}`] = h;
  const pad = (n: number) => String(n).padStart(2, '0');
  const pct = (v: number | null | undefined) => (v == null ? '–' : `${Math.round(100 * v)}%`);
  const cell = (h: HeadCensusEntry) => `<tr><td class="mono">L${pad(h.layer)}.H${pad(h.head)}</td>
    <td>${h.lit && h.lit.length ? esc(h.lit.join(', ')) : '<span class="s">no card names it</span>'}</td>
    <td>${h.layer}</td><td>${pct(h.sink)}</td><td>${pct(h.previous)}</td>
    <td>${h.entropy != null ? h.entropy.toFixed(1) : '–'}</td>
    <td>${h.number != null ? `${h.number.toFixed(1)}×` : '–'}</td></tr>`;
  const merged: Record<string, { name: string; size: number; heads: number[][]; top: string[] }> = {};
  for (const cl of clusters) {
    const key = cl.name || 'Other';
    if (!merged[key]) merged[key] = { name: key, size: 0, heads: [], top: cl.top || [] };
    merged[key].size += cl.size;
    merged[key].heads.push(...(cl.heads || []));
  }
  const cats = Object.values(merged).sort((a, b) => b.size - a.size);
  const summary = cats.map((cl) => `<tr><td><b>${esc(cl.name)}</b></td><td>${cl.size}</td>
    <td>${(cl.top || []).slice(0, 3).map((t) => esc(String(t).split(' (')[0])).join(', ')}</td></tr>`).join('');
  const sections = cats.map((cl) => {
    const rows = (cl.heads || []).map(([l, h]) => byKey[`${l}.${h}`]).filter((x): x is HeadCensusEntry => Boolean(x))
      .sort((a, b) => a.layer - b.layer || a.head - b.head);
    return `<details class="scaffoldruns"><summary><b>${esc(cl.name)}</b> <span class="s">${rows.length} head${rows.length === 1 ? '' : 's'}</span></summary>
      <div class="scroll"><table data-nosort><thead><tr><th>head</th><th>named by</th><th>layer</th><th>sink</th><th>previous</th><th>entropy</th><th>numbers</th></tr></thead><tbody>${rows.map(cell).join('')}</tbody></table></div></details>`;
  }).join('');
  return `<div class="k">${c.n_heads} heads on ${esc(c.model)}, in ${cats.length} categories <span class="s">every head is in exactly one; the kind that names it is a separate reading, shown in "named by"</span></div>
    <div class="scroll"><table data-nosort><thead><tr><th>category</th><th>heads</th><th>what distinguishes it</th></tr></thead><tbody>${summary}</tbody></table></div>
    ${sections}`;
}

export function cardsBeyondHtml(c: HeadCensusData | null | undefined): string {
  if (!c || !c.found) return '';
  const clusters = (c.clusters || []).slice(0, 12);
  const rows = clusters.map((cl) => {
    const top = (cl.top || []).map((t) => t.split(' (')[0]);
    return `<tr><td><b>${esc(top[0] || 'unnamed role')}</b>${top.slice(1).length ? `<div class="s">${esc(top.slice(1).join(', '))}</div>` : ''}</td>
      <td>${cl.size}</td><td>${esc((cl.heads || []).slice(0, 6).map((h) => `L${h[0]}.H${h[1]}`).join(', '))}</td>
      <td><span class="s">${top.some((t) => /number|series|copy|previous|punct|line|follow-on/i.test(t)) ? 'candidate card' : 'broad role'}</span></td></tr>`;
  }).join('');
  return `<section class="${cardCls(false, 'panel')}" style="margin-top:16px">
    <h2>Cards outside the sixteen <span class="note">the behavioural clusters of all ${c.n_heads} heads on a battery of prompts (prose, maths, code, series, repetition, coreference, syntax, a needle). A cluster whose behaviour no card names is a candidate for one of the ten kinds with no star metric: successor, copy-suppression, retrieval, the name movers, syntactic, coreference, function vectors</span></h2>
    <div class="scroll"><table data-nosort><thead><tr><th>cluster</th><th>heads</th><th>examples</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}

export function personasHtml(p: PersonaProbeData | null | undefined): string {
  if (!p || p.found === false || !p.norms) return `<div class="${emptyCls()}">the persona probe has not been run for this model (thorp.persona_vectors)</div>`;
  const norms = p.norms;
  const traits = Object.keys(norms);
  const rows = traits.map((t) => `<tr><td><b>${esc(t)}</b></td><td>${norms[t].toFixed(2)}</td>
    <td>${p.projection_on_plain?.[t] != null ? p.projection_on_plain[t].toFixed(3) : '–'}</td>
    <td>${p.cosine_on_plain?.[t] != null ? p.cosine_on_plain[t].toFixed(3) : '–'}</td></tr>`).join('');
  const cs = Object.entries(p.cosines || {}).map(([k, v]) => [k, Number(v)] as [string, number]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 8)
    .map(([k, v]) => `<tr><td>${esc(String(k).replace('|', ' · '))}</td><td>${v.toFixed(3)}</td></tr>`).join('');
  return `<div class="k">${traits.length} persona directions at layer ${p.layer} (width ${p.width}) <span class="s">each direction is the mean residual-stream difference between the trait's system prompt and its opposite over ${4} questions; its norm is how much of the stream the trait moves</span></div>
    <div class="row"><div><div class="k">The directions</div><div class="scroll"><table data-nosort><thead><tr><th>trait</th><th>norm</th><th>projection on a plain prompt</th><th>cosine with plain</th></tr></thead><tbody>${rows}</tbody></table></div></div>
    <div><div class="k">How much the traits share a direction</div><div class="scroll"><table data-nosort><thead><tr><th>pair</th><th>cosine</th></tr></thead><tbody>${cs}</tbody></table></div></div></div>`;
}
