// Pure lab/faction types, helpers, and card components extracted from Labs.tsx.

import { useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Maximize2, RotateCw, Undo2 } from 'lucide-react';
import { InstrumentPlate } from '@/components/InstrumentPlate';
import { cardCls, pillCls } from '@/lib/ui';
import { Tip } from '@/components/ui/tooltip';
import type { GroupingKind, MarketHouse, RegistryEntry } from '@/lib/reach';
import { go as goPage } from '@/lib/go';
import { memberCount } from '@/lib/countriesExplore';

export interface ContactReading { name: string; admired: string; concern: string }

export interface FactionPanel { country: string; name: string; contact?: ContactReading; labs: number; research: number; models: number }

export interface House {
  rank: number;
  key: string;
  name: string;
  short: string;
  site: string;
  country: string;
  country_name: string;
  hq: string;
  founded: string;
  blurb: string;
  open: boolean;
  focus: string;
  category: string;
  kind: string;
  flagship: string[];
  art: string;
  readings: number;
  models_read: number;
  read: string[];
  funding?: { government?: number; private?: number; kind?: string; rounds?: { date?: string; round?: string; amount?: string; investors?: string; valuation?: string }[] };
  /** A registry house (16 November): its card opens its own door, not a lab page in the Reach. */
  external?: boolean;
}

export interface NextHouse {
  key: string;
  name: string;
  short: string;
  readings: number;
  models_read: number;
}

export interface LabsData {
  as_of: string;
  as_of_label: string;
  houses: House[];
  next: NextHouse[];
}

/** One cultural icon (17 November, thorp/icons.py): a community-seeded Australian thing, its own crawl and
 *  its own shelf. The facts are the seed's own words; the crawl is linked and quoted, never copied. */
export interface IconRow {
  key: string;
  name: string;
  kind: string;
  region: string;
  added_by: string;
  added_at: string;
  about: string;
  query: string;
  sources: string[];
  facts: { q: string; a: string }[];
  crawl: { kept?: number; denied?: number; stub?: boolean; crawled_at?: string; reasons?: Record<string, number> } | null;
  composed_at?: string;
  digest?: string;
  quotes?: { book: string; items: number } | null;
}
/** An icon's region may be an Australian state; on the country page they are Australia's. */
export const AU_REGIONS = ['vic', 'nsw', 'qld', 'wa', 'sa', 'tas', 'nt', 'act'];

export const DRAWN_PLATES = new Set<string>(
  (import.meta.env.ART_PLATES as unknown as string[] | undefined) || [],
);

export const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
export const theName = (name: string): string => (/^the /i.test(name) ? name : `the ${name}`);
export const houseHref = (h: House): string => (
  h.external
    ? h.site
    : h.country === 'hub'
      ? `/open-source/${encodeURIComponent(h.key)}`
      : `/countries/${encodeURIComponent(h.country)}/${encodeURIComponent(h.key)}`
);
/** Parse disclosed funding round strings (e.g. "$40B", "€3B", "$500M") into approximate USD billions. */
export function parseFundingBillions(rounds?: { amount?: string }[]): number {
  if (!rounds?.length) return 0;
  let total = 0;
  for (const r of rounds) {
    const raw = (r.amount || '').trim();
    const m = /([€£¥$])?\s*(\d+(?:\.\d+)?)\s*([BMK])\b/i.exec(raw);
    if (!m) continue;
    const sym = m[1] || '$';
    let val = Number(m[2]);
    const unit = m[3].toUpperCase();
    if (unit === 'M') val /= 1000;
    else if (unit === 'K') val /= 1e6;
    if (sym === '€') val *= 1.08;
    else if (sym === '£') val *= 1.27;
    else if (sym === '¥') val *= 0.14;
    total += val;
  }
  return total;
}

export const PURPOSES: { key: string; label: string }[] = [
  { key: 'frontier', label: 'Frontier' },
  { key: 'open fleet', label: 'Open fleet' },
  { key: 'enterprise', label: 'Enterprise' },
  { key: 'agents', label: 'Agents' },
  { key: 'research', label: 'Research labs' },
];

/** The Universities & schools tab's coverage, from the validator's index, so the label can carry a count
 *  without loading a country's 50 rows. A country with no researched file shows the ellipsis. */

export const COUNTRY_SHORT: Record<string, string> = {
  us: 'US', cn: 'China', fr: 'France', ca: 'Canada', ae: 'UAE', gb: 'UK', au: 'Australia', za: 'South Africa', br: 'Brazil', sg: 'Singapore', nz: 'New Zealand',
  de: 'Germany', in: 'India', jp: 'Japan', kr: 'South Korea', il: 'Israel', sa: 'Saudi Arabia', ru: 'Russia', tw: 'Taiwan', nl: 'Netherlands', es: 'Spain', bn: 'Brunei', kh: 'Cambodia', id: 'Indonesia', la: 'Laos', mm: 'Myanmar', my: 'Malaysia', ph: 'Philippines', th: 'Thailand', vn: 'Vietnam', bh: 'Bahrain', kw: 'Kuwait', om: 'Oman', qa: 'Qatar', ch: 'Switzerland', se: 'Sweden', no: 'Norway', dk: 'Denmark', fi: 'Finland', pl: 'Poland', ie: 'Ireland', at: 'Austria', be: 'Belgium', cz: 'Czechia', pt: 'Portugal', tr: 'Turkey', mx: 'Mexico', ar: 'Argentina', eg: 'Egypt',
  bg: 'Bulgaria', cl: 'Chile', hk: 'Hong Kong', gr: 'Greece', lv: 'Latvia', si: 'Slovenia', hu: 'Hungary', ee: 'Estonia', is: 'Iceland', sk: 'Slovakia', ro: 'Romania', lu: 'Luxembourg', lt: 'Lithuania', hr: 'Croatia', pe: 'Peru', mk: 'North Macedonia', al: 'Albania', me: 'Montenegro', li: 'Liechtenstein', pg: 'Papua New Guinea',
};

export interface Lean { openness: string; state: string; market: string; provenance: string; note: string }

/** The houses the Reach lists beyond the store's own: the registry's, and the market's extras (17 November:
 *  the data comes from Postgres at runtime, so this is a function of it, not a module constant). */
export function extraHouses(registry: RegistryEntry[], market: { funding: Record<string, House['funding']>; houses: MarketHouse[] }): House[] {
  const out: House[] = registry.map((f, i) => ({
    rank: 9000 + i,
    key: f.house.key,
    name: f.house.name,
    short: f.house.short,
    site: f.house.site,
    country: f.country,
    country_name: f.name,
    hq: f.house.hq,
    founded: f.house.founded,
    blurb: f.house.blurb,
    open: f.house.open,
    focus: f.house.focus,
    category: f.house.category,
    kind: f.house.kind,
    flagship: f.house.flagship,
    funding: market.funding[f.house.key] || {},
    art: `lab-${f.house.key}`,
    readings: 0,
    models_read: 0,
    read: [],
    external: true,
  }));
  for (const [i, h] of market.houses.entries()) {
    if (out.some((x) => x.key === h.key)) continue;
    out.push({
      ...h,
      rank: 9200 + i,
      country_name: COUNTRY_SHORT[h.country] || h.country,
      funding: h.funding || {},
      art: `lab-${h.key}`,
      readings: 0,
      models_read: 0,
      read: [],
      external: true,
    });
  }
  return out;
}

/** One house's plate: rank, name, flag, what it makes, and what the Reach has read of it. Every house has
 *  its own page now, so the card is one door and the page carries the readings link. */
export function labCard(h: House) {
  const read = h.readings > 0;
  return (
    <a
      key={h.key}
      className={cardCls(true, 'card labcard bay field')}
      href={houseHref(h)}
      {...(h.external ? { target: '_blank', rel: 'noreferrer' } : {})}
    >
      <InstrumentPlate
        className="cardart"
        variant="lab"
        seed={h.key}
        kicker={h.country ? `${h.country.toUpperCase()} · LAB` : 'LAB · PROFILE'}
        code={h.founded || undefined}
        title={h.short}
        subtitle={h.focus || undefined}
      />
      <div className="labhead">
        <span className="labrank">{String(h.rank).padStart(2, '0')}</span>
        <span className="labname">{h.short}</span>
        {h.country ? (
          <img
            className="flag"
            src={`/flags/${encodeURIComponent(h.country)}.svg`}
            alt={h.country_name}
            title={h.country_name}
            width={22}
            height={15}
            loading="lazy"
            decoding="async"
          />
        ) : null}
      </div>
      <div className="labmakes">
        {h.flagship.length ? h.flagship.join(' · ') : 'the house'} <span className="s">· {h.focus}</span>
      </div>
      <div className="lababout">{h.blurb}</div>
      <div className="labfoot">
        <span>{[h.kind, h.hq, h.founded ? `since ${h.founded}` : ''].filter(Boolean).join(' · ')}</span>
        {read ? <span className={pillCls('accent')}>{plural(h.readings, 'test result', 'test results')}</span> : null}
      </div>
      <div className="labfoot">
        <span>{read ? `${plural(h.models_read, 'model', 'models')} tested by us` : ''}</span>
        <span>{h.external ? 'visit its website ↗' : 'open its page →'}</span>
      </div>
    </a>
  );
}

export function LeanTags({ lean }: { lean: Lean }) {
  return (
    <div className="factionlean">
      <div className="leanrow">
        <span className={`leantag lean-${lean.openness}`}>Openness <b>{lean.openness}</b></span>
      </div>
      <div className="leanrow">
        <span className="leank">Hallucinatory warfare</span>
        <span className={`leantag lean-${lean.state}`}>State <b>{lean.state}</b></span>
        <span className={`leantag lean-${lean.market}`}>Market <b>{lean.market}</b></span>
      </div>
      <div className="leanrow">
        <span className={`leantag lean-${lean.provenance}`}>Provenance <b>{lean.provenance}</b></span>
      </div>
      <p className="factionleannote">{lean.note}</p>
    </div>
  );
}

/** One faction of an alliance card's back: the country's own page, and Contact's reading at the row's end. */
export interface FactionGroup { country: string; name: string; labs: House[]; research: House[] }
/** One economic grouping's section of the landing: its name and reading, and the factions that sit under it. */
export interface GroupingSection {
  key: string;
  name: string;
  full: string;
  about: string;
  kind: GroupingKind;
  factions: FactionGroup[];
}

// The landing's four filters (21 November, Justin: "rebuild http://localhost:4321/orbitals/masaq so its a filter for
// Forums, Unions and regional blocs, Trade agreements and Alliances"): each its own hand of cards, its name in the
// address (#forums) so it can be linked. Forums open first, with APEC, which has just met, in front.
export const KINDS: { key: GroupingKind; hash: string; label: string; about: string }[] = [
  { key: 'forum', hash: 'forums', label: 'Forums', about: 'summits where leaders meet and agree statements, with no binding treaty and little or no secretariat' },
  { key: 'union', hash: 'unions', label: 'Unions and regional blocs', about: 'founded by treaty, with standing institutions and rules their members must follow' },
  { key: 'trade', hash: 'trade', label: 'Trade agreements', about: 'treaties on tariffs, trade and the digital economy, with no leaders’ summit of their own' },
  { key: 'alliance', hash: 'alliances', label: 'Security alliances', about: 'security and intelligence pacts' },
];
export const kindOfHash = (h: string): GroupingKind => (KINDS.find((k) => k.hash === h)?.key || 'forum');

/** One economic grouping's flip card (17 November, Justin: "let's have those trade groups as cards, that then
 *  turn over like in the homepage and then all the members on the back of the card to click on"): the front
 *  is the grouping's name, its one-line reading, the members' flags and the count; the back lists the
 *  members, each a door to its faction and an expand for Contact's reading. The flip is the homepage cards'
 *  mechanics (Home.tsx), sized for the landing's grid; it lives outside the Labs island so a parent render
 *  never turns a card back mid-flip. */
export function GroupingCard({ s, openReading, hubCount = 0 }: { s: GroupingSection; openReading: (g: FactionGroup) => void; hubCount?: number }) {
  const [flipped, setFlipped] = useState(false);
  const front = useRef<HTMLDivElement>(null);
  const backBtn = useRef<HTMLButtonElement>(null);
  const backId = `alliance-${s.key}-back`;
  const open = () => { setFlipped(true); requestAnimationFrame(() => backBtn.current?.focus()); };
  const close = () => { setFlipped(false); requestAnimationFrame(() => front.current?.focus()); };
  const toggle = () => (flipped ? close() : open());
  // 17 November, Justin: "for each of the forums we need a forum page, so I can click on a forum and have
  // an overview and the trade within that forum" -- the front is now the door to the forum page, and the
  // turn icon above it is the way to the members on the back.
  const forumHref = `/countries/forum/${encodeURIComponent(s.key)}`;
  const go = (e?: { metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean }) => { goPage(forumHref, e); };
  const onFrontKey = (e: ReactKeyboardEvent<HTMLDivElement>) => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
  // the row's by-line: the faction's best house, in the Reach's order
  const bestOf = (g: FactionGroup): string => {
    const lab = [...g.labs].sort((a, b) => a.rank - b.rank)[0];
    const res = [...g.research].sort((a, b) => a.rank - b.rank)[0];
    return (lab || res)?.short || '';
  };
  return (
    <article className={`alliancecard bay fine field${flipped ? ' flipped' : ''}`}>
      <div className="aflip">
        <div
          ref={front}
          className="cardface front"
          role="link"
          tabIndex={0}
          aria-label={`Open ${theName(s.name)} forum: its overview and the trade within it`}
          inert={flipped}
          onClick={go}
          onKeyDown={onFrontKey}
        >
          <Tip label={`Turn the card for ${theName(s.name)} countries`}><button
            type="button"
            className="flipmark"
            aria-label={`Turn ${theName(s.name)} card for its countries`}
            aria-controls={backId}
            aria-expanded={flipped}
            onClick={(e) => { e.stopPropagation(); toggle(); }}
          >
            <RotateCw aria-hidden="true" />
          </button></Tip>
          <InstrumentPlate
            className="groupart"
            variant="forum"
            seed={s.key}
            kicker={`${s.kind.toUpperCase()} · BLOC`}
            code={s.factions.length ? `${s.factions.length} MEMBERS` : undefined}
          />
          <div className="agrad" aria-hidden="true" />
          <div className="agroupbody">
            {/* Cap visible flags on the front face so large blocs like APEC stay clean and readable */}
            <div className="aflags">
              {s.factions.slice(0, 10).map((g) => (
                <Tip key={g.country} label={g.name}><a
                  href={`/countries/${encodeURIComponent(g.country)}/labs`}
                  className="aflag"
                  aria-label={`Open ${g.name}`}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  <img className="flag" src={`/flags/${encodeURIComponent(g.country)}.svg`} alt={g.name} width={13} height={9} loading="lazy" decoding="async" />
                </a></Tip>
              ))}
              {s.factions.length > 10 ? (
                <span className="aflag-more" aria-hidden="true">+{s.factions.length - 10}</span>
              ) : null}
              {s.key === 'unaligned' ? (
                <Tip label="Open source"><a href="/open-source" className="aflag" aria-label="Open source collectives" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                  <svg className="flag" viewBox="0 0 20 14" width={13} height={9} aria-hidden="true">
                    <rect width="20" height="14" rx="1.5" fill="#0f1a20" stroke="#6fb3a0" strokeWidth="1" />
                    <circle cx="10" cy="7" r="4" fill="none" stroke="#c9a24a" strokeWidth="1" />
                    <line x1="6" y1="7" x2="14" y2="7" stroke="#6fb3a0" strokeWidth="0.9" />
                    <ellipse cx="10" cy="7" rx="2" ry="4" fill="none" stroke="#6fb3a0" strokeWidth="0.8" />
                  </svg>
                </a></Tip>
              ) : null}
            </div>
            <h2 title={`${s.full}. ${s.about}`}>{s.name}</h2>
            <span className="acount">{s.key === 'unaligned' ? `Open source${hubCount ? ` · ${plural(hubCount, 'org', 'orgs')}` : ''}${s.factions.length ? ` · ${plural(s.factions.length, 'country', 'countries')}` : ''}` : memberCount(s.key, s.factions.length)} · open</span>
          </div>
        </div>
        <div className="cardface back" id={backId} inert={!flipped} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
          {flipped ? (
            <div className="abody">
              <div className="backhead">
                <h2 title={s.full}>{s.name}</h2>
                <button ref={backBtn} type="button" className="flipback" onClick={close} aria-label={`Turn ${theName(s.name)} card back to the front`}>
                  <Undo2 aria-hidden="true" /> Turn back
                </button>
              </div>
              <div className="amembers" role="list">
                {s.key === 'unaligned' ? (
                  <div key="hub" className="amember" role="listitem">
                    <a href="/open-source">
                      <svg className="flag" viewBox="0 0 20 14" width={20} height={14} aria-hidden="true">
                        <rect width="20" height="14" rx="1.5" fill="#0f1a20" stroke="#6fb3a0" strokeWidth="1" />
                        <circle cx="10" cy="7" r="4" fill="none" stroke="#c9a24a" strokeWidth="1" />
                        <line x1="6" y1="7" x2="14" y2="7" stroke="#6fb3a0" strokeWidth="0.9" />
                        <ellipse cx="10" cy="7" rx="2" ry="4" fill="none" stroke="#6fb3a0" strokeWidth="0.8" />
                      </svg>
                      <b>Open source</b>
                      <span>· {plural(hubCount, 'collective', 'collectives')} across borders</span>
                    </a>
                  </div>
                ) : null}
                {s.factions.map((g) => (
                  <div key={g.country} className="amember" role="listitem">
                    <a href={`/countries/${encodeURIComponent(g.country)}/labs`}>
                      <img className="flag" src={`/flags/${encodeURIComponent(g.country)}.svg`} alt="" width={20} height={14} loading="lazy" decoding="async" />
                      <b>{g.name}</b>
                      {bestOf(g) ? <span>· {bestOf(g)}</span> : null}
                    </a>
                    <Tip label={`Open country dossier for ${g.name}`}><button
                      type="button"
                      className="amemberexpand"
                      aria-label={`Open country dossier for ${g.name}`}
                      onClick={() => openReading(g)}
                    >
                      <Maximize2 aria-hidden="true" />
                    </button></Tip>
                  </div>
                ))}
              </div>
              <a className="aforum" href={forumHref}>Open {theName(s.name)} page →</a>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

/** A scannable country door with direct 1-click lab chips: used in both the Selected Bloc shelf under the
 *  hand of cards and the top-level Countries directory. */
export function CountryTile({ g, openReading, maxLabs = 4 }: { g: FactionGroup; openReading: (g: FactionGroup) => void; maxLabs?: number }) {
  const sortedLabs = [...g.labs].sort((a, b) => a.rank - b.rank);
  const shownLabs = sortedLabs.slice(0, maxLabs);
  const extra = sortedLabs.length - shownLabs.length;
  const href = `/countries/${encodeURIComponent(g.country)}/labs`;
  return (
    <article className="countrytile bay fine field">
      <div className="countrytilehead">
        <a className="countrytilelink" href={href}>
          <img className="flag" src={`/flags/${encodeURIComponent(g.country)}.svg`} alt="" width={20} height={14} loading="lazy" decoding="async" />
          <span className="countrytilename">{g.name}</span>
          <span className="countrytilecount">
            {plural(g.labs.length, 'lab', 'labs')}
            {g.research.length ? ` · ${g.research.length} research` : ''}
          </span>
        </a>
        <Tip label={`Open country dossier for ${g.name}`}><button
          type="button"
          className="countrytileexpand"
          aria-label={`Open country dossier for ${g.name}`}
          onClick={() => openReading(g)}
        >
          <Maximize2 aria-hidden="true" />
        </button></Tip>
      </div>
      <div className="countrytilelabs">
        {shownLabs.length ? (
          <>
            {shownLabs.map((h) => (
              <Tip key={h.key} label={`${h.name}${h.focus ? ` · ${h.focus}` : ''}`}><a
                className="labchip"
                href={houseHref(h)}
                {...(h.external ? { target: '_blank', rel: 'noreferrer' } : {})}
              >
                <span>{h.short}</span>
                {h.external ? <span className="labchipext" aria-hidden="true">↗</span> : null}
              </a></Tip>
            ))}
            {extra > 0 ? (
              <a className="labchip labchipmore" href={href}>+{extra} more →</a>
            ) : null}
          </>
        ) : g.research.length ? (
          <a className="labchip labchipmore" href={`/countries/${encodeURIComponent(g.country)}/research`}>
            {plural(g.research.length, 'research house', 'research houses')} →
          </a>
        ) : (
          <a className="labchip labchipmore" href={href}>open country →</a>
        )}
      </div>
    </article>
  );
}

import { withErrorBoundary } from '@/components/IslandErrorBoundary';
