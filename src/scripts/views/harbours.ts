// Outside models & model families in Masaq' Reach (Countries / Labs views).
// Pure: each helper takes ladder / family payloads and returns the HTML fragment rendered by the island.

import { big, esc, safeHref } from '../../lib/format';
import { cardCls, emptyCls, pillCls } from '../../lib/ui';
import { artImg, flagImg } from './helpers';
import { BANDS, BAND, bandCardHtml, bandOf, sizeOf, type SizeBand } from './bands';

export interface HarbourRung {
  preset: string;
  name?: string | null;
  shown?: string | null;
  role?: string | null;
  total?: number | null;
  nominal?: number | null;
  measured?: boolean | null;
  planned?: boolean | null;
  status?: string | null;
  harbour?: string | null;
  params?: number | null;
}

export interface ForeignShip {
  key: string;
  label?: string | null;
  model?: string | null;
  lab?: string | null;
  flag?: string | null;
  flag_name?: string | null;
  chained?: boolean | null;
  params?: number | null;
  total?: number | null;
}

export interface HarbourLadder {
  rungs?: HarbourRung[] | null;
  foreign?: (ForeignShip | Record<string, unknown>)[] | null;
}

function foreignShips(ladder: HarbourLadder | null | undefined): ForeignShip[] {
  const by = new Map<string, ForeignShip>();
  for (const raw of (ladder && ladder.foreign) || []) {
    const x = raw as ForeignShip;
    const prev = by.get(x.key);
    if (!prev || (sizeOf(prev) == null && sizeOf(x) != null)) by.set(x.key, x);
  }
  return [...by.values()];
}

export type Approach = {
  model_id: string; name: string; lab_key: string; country: string; params: number | null; url: string;
  approaches: { goal_id: string; goal_text: string; goal_status: string; role: string; note: string; expedition_key: string; expedition_name: string }[];
};

const ROLE_WORDS: Record<string, string> = { beat: 'to beat', compare: 'read beside it', study: 'taken apart' };
const normId = (v: unknown): string => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const tailOf = (id: string): string => id.split('/').pop() || id;

const approachOn = (x: ForeignShip, cards: Approach[]): Approach | undefined =>
  cards.find((c) => normId(c.model_id) === normId(x.model) || normId(tailOf(c.model_id)) === normId(x.label));

const approachLines = (c: Approach): string => c.approaches.map((a) => `<div class="job">${esc(a.goal_id)}: ${esc(a.goal_text)}</div>
    <div class="foot"><span>${esc(ROLE_WORDS[a.role] || a.role)}${a.note ? ` — ${esc(a.note)}` : ''}</span><span class="${pillCls('accent')}">${esc(a.goal_status)}</span></div>`).join('');

const foreignCard = (x: ForeignShip, harbour: { name?: string | null }, approach?: Approach): string => {
  const p = sizeOf(x);
  return `<a class="${cardCls(true, 'card classcard')}" href="/foreign/${encodeURIComponent(x.key)}">${artImg(x.key, 'cardart ship')}
    <div class="top"><span class="preset">${p ? big(p) : '–'}</span><span class="nm">${flagImg(x.flag, x.flag_name ?? undefined)} ${esc(x.label)}</span></div>
    <div class="job">an outside model in ${esc(harbour.name)}: read-only decks, logic, cards and held-out books</div>
    <div class="foot"><span>${x.chained ? 'chain-graded' : 'no chain grades'}</span><span class="${pillCls('accent')}">foreign</span></div>
    ${approach ? `<div class="k">an approach on this model</div>${approachLines(approach)}` : ''}</a>`;
};

const approachCard = (c: Approach): string => `<div class="${cardCls(false, 'card classcard approachcard')}">${artImg(normId(tailOf(c.model_id)), 'cardart ship')}
    <div class="top"><span class="preset">${c.params ? big(c.params) : '–'}</span><span class="nm">${esc(c.name)}</span></div>
    <div class="k">an approach on this model</div>${approachLines(c)}
    <div class="foot"><span><a href="${esc(safeHref(c.url))}" target="_blank" rel="noreferrer">${esc(c.model_id)}</a>: not read on our decks yet</span><span class="${pillCls('accent')}">approach</span></div></div>`;

function foreignHarbourHtml(ladder: HarbourLadder | null | undefined, h: { name?: string | null }, band: SizeBand | null, approaches: Approach[] = []): string {
  const ships = foreignShips(ladder);
  const info = band ? BAND(band) : null;
  const count = (b: SizeBand): number => ships.filter((x) => bandOf(sizeOf(x)) === b).length;
  const filter = `<div class="sizefilter" role="group" aria-label="filter the outside ships by size">
    <a class="${pillCls(band ? '' : 'accent')}" href="/countries/models">All <span class="s">${ships.length}</span></a>
    ${BANDS.map((b) => `<a class="${pillCls(band === b.key ? 'accent' : '')}" href="/countries/models/${b.key}" title="${esc(b.range)}">${esc(b.name)} <span class="s">${count(b.key)}</span></a>`).join('')}
  </div>`;
  const list = (band ? ships.filter((x) => bandOf(sizeOf(x)) === band) : ships)
    .sort((a, b) => (sizeOf(b) || 0) - (sizeOf(a) || 0));
  const head = `<div class="k" style="grid-column:1/-1">${list.length} outside ship${list.length === 1 ? '' : 's'}${info ? ` in ${esc(info.name.toLowerCase())} <span class="s">${esc(info.range)}` : ' in the Reach'} <span class="s">biggest first: not ours to build, read on our decks</span></div>`;
  return filter + head + (list.length
    ? list.map((x) => foreignCard(x, h, approachOn(x, approaches))).join('')
    : `<div class="${emptyCls()}">no outside model read in this band yet: the largest read here is Qwen3.8-27B at 27B</div>`);
}

export function foreignCountryHtml(ladder: HarbourLadder | null | undefined, country: string, labCountry: Record<string, string>, labs: Set<string> | null = null, approaches: Approach[] = []): { count: number; html: string } {
  const known = new Set(Object.values(labCountry));
  const of = (x: ForeignShip): string => (x.lab ? labCountry[x.lab] : '') || (x.flag && known.has(x.flag) ? x.flag : '');
  const list = foreignShips(ladder)
    .filter((x) => of(x) === country && (!labs || (x.lab != null && labs.has(x.lab))))
    .sort((a, b) => (sizeOf(b) || 0) - (sizeOf(a) || 0));
  const unread = approaches.filter((c) => c.country === country && !foreignShips(ladder).some((x) => approachOn(x, [c])));
  return {
    count: list.length + unread.length,
    html: list.map((x) => foreignCard(x, { name: "Masaq' Reach" }, approachOn(x, approaches))).join('') + unread.map(approachCard).join(''),
  };
}

export interface FamilyMember {
  name: string; read: boolean; key: string | null; params: number | null;
  href: string | null; chained?: boolean; approach?: { goal: string; href: string };
}
export interface FamilyLine { key: string; name: string; members: FamilyMember[]; models: number; read: number }
export interface FamilyHouse {
  key: string; name: string; short: string; flag: string; country_name: string; blurb: string;
  href: string; families: FamilyLine[]; models: number; read: number;
}
export interface FamilyType { key: string; name: string; blurb: string; houses: FamilyHouse[]; models: number; read: number }
export interface FamilyHouseSummary {
  key: string; name: string; short: string; flag: string; country_name: string; blurb: string;
  href: string; models: number; read: number; families: number;
}
export interface ModelFamilies {
  country: string; types: FamilyType[]; houses: FamilyHouseSummary[];
  models: number; read: number; families: number;
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const familyMemberHtml = (m: FamilyMember): string => {
  const size = m.params ? ` <span class="s">${big(m.params)}</span>` : '';
  const pill = m.read && m.href
    ? `<a class="${pillCls('accent')} mfmember" href="${esc(safeHref(m.href))}" title="${esc(m.name)}: read on our decks${m.chained ? ', chain-graded' : ''}">${esc(m.name)}${size}</a>`
    : `<span class="${pillCls('')} mfmember mfunread" title="${esc(m.name)}: not read on our decks yet">${esc(m.name)} <span class="s">not read</span></span>`;
  const approach = m.approach?.href
    ? `<a class="mfapproach" href="${esc(safeHref(m.approach.href))}" title="${esc(m.approach.goal || 'a goal')} takes this model up">◈</a>`
    : '';
  return pill + approach;
};

const familyLineHtml = (f: FamilyLine): string =>
  `<div class="mfline"><span class="mflinename">${esc(f.name)}</span><span class="mfmembers">${f.members.map(familyMemberHtml).join('')}</span></div>`;

const familyHouseHtml = (h: FamilyHouse): string =>
  `<div class="mfhouse">
    <h3 class="mfhousehead">${flagImg(h.flag, h.country_name)} <a class="mfhousename" href="${esc(h.href)}">${esc(h.short)}</a>
      <span class="q">${esc(h.blurb)}</span>
      <span class="s">${plural(h.models, 'model', 'models')} · ${h.read} read</span></h3>
    <div class="mflines">${h.families.map(familyLineHtml).join('')}</div>
  </div>`;

export function modelFamiliesHtml(d: ModelFamilies, where = 'this faction'): string {
  return `<div class="modelfams">${(d.types || []).map((t) => `
    <section class="mftype" id="type-${esc(t.key)}">
      <h2 class="band labgroup">${esc(t.name)} <span class="q">${esc(t.blurb)}</span>
        <span class="s">${plural(t.models, 'model', 'models')} · ${t.read} read${t.houses.length ? ` · ${plural(t.houses.length, 'house', 'houses')}` : ''}</span></h2>
      ${t.houses.length
        ? t.houses.map(familyHouseHtml).join('')
        : `<div class="${emptyCls()}">no ${esc(t.name.toLowerCase())} model of ${esc(where)} is in the Reach yet.</div>`}
    </section>`).join('')}</div>`;
}

export function houseFamiliesHtml(d: ModelFamilies, houseKey: string): string {
  const house = (d.houses || []).find((h) => h.key === houseKey);
  if (!house) return '';
  const types = (d.types || []).map((t) => {
    const h = t.houses.find((x) => x.key === houseKey);
    if (!h) return '';
    return `<section class="mftype">
      <h3 class="band labgroup">${esc(t.name)} <span class="q">${esc(t.blurb)}</span>
        <span class="s">${plural(h.families.length, 'family', 'families')} · ${plural(h.models, 'model', 'models')} · ${h.read} read</span></h3>
      <div class="mflines">${h.families.map(familyLineHtml).join('')}</div>
    </section>`;
  }).join('');
  return `<div class="mfhouse mffocus">
    <div class="mfhousehead">${flagImg(house.flag, house.country_name)} <b class="mfhousename">${esc(house.short)}</b>
      <span class="q">${esc(house.blurb)}</span>
      <span class="s">${plural(house.models, 'model', 'models')} · ${plural(house.families, 'family', 'families')} · ${house.read} read</span>
      <a class="mfhouselink" href="${esc(house.href)}">its page →</a></div>
    ${types}
  </div>`;
}

export function sizeBandCardsHtml(ladder: HarbourLadder | null | undefined): string {
  const ships = foreignShips(ladder);
  return BANDS.map((b) => {
    const inBand = ships.filter((x) => bandOf(sizeOf(x)) === b.key);
    const ours = ((ladder && ladder.rungs) || []).filter((r) => bandOf(sizeOf(r)) === b.key);
    const body = `<div>${inBand.length ? `<b>${inBand.length}</b> outside model${inBand.length === 1 ? '' : 's'}` : 'no outside model in this band yet'}</div>`
      + `<div class="s">our fleet here: ${ours.length ? ours.map((r) => esc(r.preset)).join(' · ') : 'none'}</div>`;
    return bandCardHtml(b, {
      href: `/countries/models/${b.key}`,
      body,
      feet: [[`${inBand.length} model${inBand.length === 1 ? '' : 's'}`, `${inBand.filter((x) => x.chained).length} chain-graded`]],
      cta: 'open the band →',
    });
  }).join('');
}

export const foreignShipsHtml = (ladder: HarbourLadder | null | undefined, band: SizeBand | null = null, approaches: Approach[] = []): string =>
  foreignHarbourHtml(ladder, { name: "Masaq' Reach" }, band, approaches);
