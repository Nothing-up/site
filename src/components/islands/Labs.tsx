// Masaq' Reach, the trading orbital (12 November, Justin: "when clicking masaq reach on the orbitals page
// it opens the url with labs. the url should be .../masaq/ and then show labs in one sub tab and models in
// another sub tab with cards representing the size"; 16 November, "this page should just be the country
// factions and then the research and models should be accessible through the factions page or else by cmd k").
// One island, the Reach's views under /masaq:
//   /orbitals/masaq        the economic groupings: one flip card each, biggest first, the members on the back
//                          as doors to the country's own page, which carries its Labs, Research and Models tabs.
//   (the Information Network was this island's second tab until 21 November; it is its own place at
//   /orbitals/network now, and the Reach has no tab row of its own)
//   /orbitals/masaq/factions   the same view at the name the faction pages link back to
//   /orbitals/masaq/countries  its old address, rewritten in place
//   /orbitals/hub    The Hub: the houses that belong to no one country — a platform, collectives,
//                          shared infrastructure and standards
//   /orbitals/masaq/research  the research houses, at the top level: not in the landing's nav, reached from a
//                             faction's Research tab or by ⌘K
//   /orbitals/masaq/models    the size bands, with the embeddings ontology as its second tab: reached the
//                             same way (/models/embeddings; /embeddings is the old address and rewrites to it)
// /masaq and /labs stay as aliases of the Labs view.
// A house opens its own page (/masaq/<country>/<key>), where it says what it is, what it is for and lists
// its ships. /labs and /labs/ships stay as aliases.

import { lazy, Suspense, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Maximize2, RotateCw, Search, Undo2, X } from 'lucide-react';
import { artSrc } from '@/scripts/views/helpers';
import { foreignCountryHtml, foreignShipsHtml, houseFamiliesHtml, modelFamiliesHtml, sizeBandCardsHtml, type Approach, type ModelFamilies } from '@/scripts/views/harbours';
import { BAND, resolveBandKey, type SizeBand } from '@/scripts/views/bands';
import { cardCls, crumbCls, emptyCls, pillCls } from '@/lib/ui';
import { sectionProps, useApi, useRoute } from '@/lib/useApi';
import SectionNav from '../SectionNav';
import { TabNav } from '../TabNav';
import EmbeddingOntology from './EmbeddingOntology';
import HeadWiring from './HeadWiring';
import FactionLegal from './FactionLegal';
import CountryVendors from './CountryVendors';
import CountryEducation from './CountryEducation';
import { PUBLIC_EDITION, hiddenHere } from '@/lib/edition';
import EDU_INDEX from '@/data/education/index.json';
import { UiModelsSection } from './UiModelsSetting';
import FactionDeck from './FactionDeck';
import { useReach, type GroupingKind, type MarketHouse, type RegistryEntry } from '@/lib/reach';
import '@/styles/country-note.css';
import '@/styles/contact-card.css';
import '@/styles/factions.css';
import ForumHand from './ForumHand';
import { Select } from '@/components/ui/select';
import { Tip } from '@/components/ui/tooltip';
// the calendar and the countries' map are each one tab of the Reach, so they load when that tab is shown (2 December,
// the UI audit's fourth round: the calendar brought the forum's whole meeting record onto every Reach and Hub page)
const ReachCalendar = lazy(() => import('./ReachCalendar'));
const DrakeWorldMap = lazy(() => import('./DrakeWorldMap'));
import '@/styles/model-families.css';
import type { components } from '@/types/api.gen';
import { go as goPage } from '@/lib/go';
import { Modal, ModalClose } from '@/components/ui/modal';

// one entry a country (13 November, Justin: "a two paragraph bill bryson comment on how that country
// approaches language models"): the text is data in frontend/src/data/country-notes.json
// and Contact's reading of the country on its card (13 November, Justin: "a card for countries based upon
// Banks Culture series, it always has to be complimentary to those countries, but not shy away about
// talking the truth about concerning aspects"): `contact` in the same file, a ship-style name, what is
// admired and what is of concern
interface ContactReading { name: string; admired: string; concern: string }

interface FactionPanel { country: string; name: string; contact?: ContactReading; labs: number; research: number; models: number }

interface House {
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

interface NextHouse {
  key: string;
  name: string;
  short: string;
  readings: number;
  models_read: number;
}

interface LabsData {
  as_of: string;
  as_of_label: string;
  houses: House[];
  next: NextHouse[];
}

/** One cultural icon (17 November, thorp/icons.py): a community-seeded Australian thing, its own crawl and
 *  its own shelf. The facts are the seed's own words; the crawl is linked and quoted, never copied. */
interface IconRow {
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
const AU_REGIONS = ['vic', 'nsw', 'qld', 'wa', 'sa', 'tas', 'nt', 'act'];

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
const theName = (name: string): string => (/^the /i.test(name) ? name : `the ${name}`);
const houseHref = (h: House): string => (
  h.external
    ? h.site
    : h.country === 'hub'
      ? `/orbitals/hub/${encodeURIComponent(h.key)}`
      : `/orbitals/masaq/${encodeURIComponent(h.country)}/${encodeURIComponent(h.key)}`
);
/** Parse disclosed funding round strings (e.g. "$40B", "€3B", "$500M") into approximate USD billions. */
function parseFundingBillions(rounds?: { amount?: string }[]): number {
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

const PURPOSES: { key: string; label: string }[] = [
  { key: 'frontier', label: 'Frontier' },
  { key: 'open fleet', label: 'Open fleet' },
  { key: 'enterprise', label: 'Enterprise' },
  { key: 'agents', label: 'Agents' },
  { key: 'research', label: 'Research labs' },
];

/** The Universities & schools tab's coverage, from the validator's index, so the label can carry a count
 *  without loading a country's 50 rows. A country with no researched file shows the ellipsis. */
const EDU_COUNTS = (EDU_INDEX as { countries: Record<string, { count: number }> }).countries;

const COUNTRY_SHORT: Record<string, string> = {
  us: 'US', cn: 'China', fr: 'France', ca: 'Canada', ae: 'UAE', gb: 'UK', au: 'Australia', za: 'South Africa', br: 'Brazil', sg: 'Singapore', nz: 'New Zealand',
  de: 'Germany', in: 'India', jp: 'Japan', kr: 'South Korea', il: 'Israel', sa: 'Saudi Arabia', ru: 'Russia', tw: 'Taiwan', nl: 'Netherlands', es: 'Spain', bn: 'Brunei', kh: 'Cambodia', id: 'Indonesia', la: 'Laos', mm: 'Myanmar', my: 'Malaysia', ph: 'Philippines', th: 'Thailand', vn: 'Vietnam', bh: 'Bahrain', kw: 'Kuwait', om: 'Oman', qa: 'Qatar', ch: 'Switzerland', se: 'Sweden', no: 'Norway', dk: 'Denmark', fi: 'Finland', pl: 'Poland', ie: 'Ireland', at: 'Austria', be: 'Belgium', cz: 'Czechia', pt: 'Portugal', tr: 'Turkey', mx: 'Mexico', ar: 'Argentina', eg: 'Egypt',
  bg: 'Bulgaria', cl: 'Chile', hk: 'Hong Kong', gr: 'Greece', lv: 'Latvia', si: 'Slovenia', hu: 'Hungary', ee: 'Estonia', is: 'Iceland', sk: 'Slovakia', ro: 'Romania', lu: 'Luxembourg', lt: 'Lithuania', hr: 'Croatia', pe: 'Peru', mk: 'North Macedonia', al: 'Albania', me: 'Montenegro', li: 'Liechtenstein', pg: 'Papua New Guinea',
};

interface Lean { openness: string; state: string; market: string; provenance: string; note: string }

/** The houses the Reach lists beyond the store's own: the registry's, and the market's extras (17 November:
 *  the data comes from Postgres at runtime, so this is a function of it, not a module constant). */
function extraHouses(registry: RegistryEntry[], market: { funding: Record<string, House['funding']>; houses: MarketHouse[] }): House[] {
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
function labCard(h: House) {
  const read = h.readings > 0;
  return (
    <Tip key={h.key} label={`${h.short}: ${h.flagship.join(', ') || h.kind || 'the house'}`}><a
      className={cardCls(true, 'card labcard bay field')}
      href={houseHref(h)}
      {...(h.external ? { target: '_blank', rel: 'noreferrer' } : {})}
    >
      {h.art ? (
        <img
          className="cardart ship"
          src={artSrc(h.art)}
          alt=""
          loading="lazy"
          onError={(e) => e.currentTarget.remove()}
        />
      ) : null}
      <div className="labhead">
        <span className="labrank">{String(h.rank).padStart(2, '0')}</span>
        <span className="labname">{h.short}</span>
        {h.country ? (
          <img
            className="flag"
            src={`/flags/${encodeURIComponent(h.country)}.svg`}
            alt={h.country_name}
            title={h.country_name}
            loading="lazy"
          />
        ) : null}
      </div>
      <div className="labmakes">
        {h.flagship.length ? h.flagship.join(' · ') : 'the house'} <span className="s">· {h.focus}</span>
      </div>
      <div className="lababout">{h.blurb}</div>
      <div className="labfoot">
        <span>{[h.kind, h.hq, h.founded ? `since ${h.founded}` : ''].filter(Boolean).join(' · ')}</span>
        <span className={pillCls(read ? 'accent' : '')}>{read ? plural(h.readings, 'reading', 'readings') : 'not yet read'}</span>
      </div>
      <div className="labfoot">
        <span>{read ? `${plural(h.models_read, 'model', 'models')} in the Reach` : 'no ship in the Reach yet'}</span>
        <span>{h.external ? 'its site ↗' : 'its page →'}</span>
      </div>
    </a></Tip>
  );
}

function LeanTags({ lean }: { lean: Lean }) {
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
interface FactionGroup { country: string; name: string; labs: House[]; research: House[] }
/** One economic grouping's section of the landing: its name and reading, and the factions that sit under it. */
interface GroupingSection {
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
const KINDS: { key: GroupingKind; hash: string; label: string; about: string }[] = [
  { key: 'forum', hash: 'forums', label: 'Forums', about: 'summits where leaders meet and agree statements, with no binding treaty and little or no secretariat' },
  { key: 'union', hash: 'unions', label: 'Unions and regional blocs', about: 'founded by treaty, with standing institutions and rules their members must follow' },
  { key: 'trade', hash: 'trade', label: 'Trade agreements', about: 'treaties on tariffs, trade and the digital economy, with no leaders’ summit of their own' },
  { key: 'alliance', hash: 'alliances', label: 'Alliances', about: 'security and intelligence pacts' },
];
const kindOfHash = (h: string): GroupingKind => (KINDS.find((k) => k.hash === h)?.key || 'forum');

/** One economic grouping's flip card (17 November, Justin: "let's have those trade groups as cards, that then
 *  turn over like in the homepage and then all the members on the back of the card to click on"): the front
 *  is the grouping's name, its one-line reading, the members' flags and the count; the back lists the
 *  members, each a door to its faction and an expand for Contact's reading. The flip is the homepage cards'
 *  mechanics (Home.tsx), sized for the landing's grid; it lives outside the Labs island so a parent render
 *  never turns a card back mid-flip. */
function GroupingCard({ s, openReading, hubCount = 0 }: { s: GroupingSection; openReading: (g: FactionGroup) => void; hubCount?: number }) {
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
  const forumHref = `/orbitals/masaq/forum/${encodeURIComponent(s.key)}`;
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
          <Tip label={`Turn the card for ${theName(s.name)} faction list`}><button
            type="button"
            className="flipmark"
            aria-label={`Turn ${theName(s.name)} card for its factions`}
            aria-controls={backId}
            aria-expanded={flipped}
            onClick={(e) => { e.stopPropagation(); toggle(); }}
          >
            <RotateCw aria-hidden="true" />
          </button></Tip>
          <img className="groupart" src={artSrc(`masaq-group-${s.key}`)} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
          <div className="agrad" aria-hidden="true" />
          <div className="agroupbody">
            {/* the flags are their own doors (17 November, Justin: "flags must be a lot smaller and should be
                clickable to their masaq/country/ page"): a small flag a faction, each linking to the country's
                page, the click stopped so it does not also open the forum */}
            <div className="aflags">
              {s.factions.map((g) => (
                <Tip key={g.country} label={g.name}><a
                  href={`/orbitals/masaq/${encodeURIComponent(g.country)}/labs`}
                  className="aflag"
                  aria-label={`Open ${g.name}`}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  <img className="flag" src={`/flags/${encodeURIComponent(g.country)}.svg`} alt={g.name} loading="lazy" />
                </a></Tip>
              ))}
              {s.key === 'unaligned' ? (
                <Tip label="The Hub"><a href="/orbitals/hub" className="aflag" aria-label="Open the Hub" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                  <img className="flag" src={artSrc('masaq-hub')} alt="The Hub" loading="lazy" onError={(e) => e.currentTarget.remove()} />
                </a></Tip>
              ) : null}
            </div>
            <h2 title={`${s.full}. ${s.about}`}>{s.name}</h2>
            <span className="acount">{s.key === 'unaligned' ? `the Hub${hubCount ? ` · ${plural(hubCount, 'house', 'houses')}` : ''}${s.factions.length ? ` · ${plural(s.factions.length, 'faction', 'factions')}` : ''}` : plural(s.factions.length, 'faction', 'factions')} · open the forum</span>
          </div>
        </div>
        <div className="cardface back" id={backId} inert={!flipped} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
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
                  <a href="/orbitals/hub">
                    <img className="flag" src={artSrc('masaq-hub')} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
                    <b>The Hub</b>
                    <span>· {plural(hubCount, 'house', 'houses')} that belong to no one faction</span>
                  </a>
                </div>
              ) : null}
              {s.factions.map((g) => (
                <div key={g.country} className="amember" role="listitem">
                  <a href={`/orbitals/masaq/${encodeURIComponent(g.country)}/labs`}>
                    <img className="flag" src={`/flags/${encodeURIComponent(g.country)}.svg`} alt="" loading="lazy" />
                    <b>{g.name}</b>
                    {bestOf(g) ? <span>· {bestOf(g)}</span> : null}
                  </a>
                  <Tip label={`Read the faction reading for ${g.name}`}><button
                    type="button"
                    className="amemberexpand"
                    aria-label={`Read the faction reading for ${g.name}`}
                    onClick={() => openReading(g)}
                  >
                    <Maximize2 aria-hidden="true" />
                  </button></Tip>
                </div>
              ))}
            </div>
            <a className="aforum" href={forumHref}>Open {theName(s.name)} forum →</a>
          </div>
        </div>
      </div>
    </article>
  );
}

/** A scannable country door with direct 1-click lab chips: used in both the Selected Bloc shelf under the
 *  hand of cards and the top-level Countries directory. */
function CountryTile({ g, openReading, maxLabs = 4 }: { g: FactionGroup; openReading: (g: FactionGroup) => void; maxLabs?: number }) {
  const sortedLabs = [...g.labs].sort((a, b) => a.rank - b.rank);
  const shownLabs = sortedLabs.slice(0, maxLabs);
  const extra = sortedLabs.length - shownLabs.length;
  const href = `/orbitals/masaq/${encodeURIComponent(g.country)}/labs`;
  return (
    <article className="countrytile bay fine field">
      <div className="countrytilehead">
        <a className="countrytilelink" href={href}>
          <img className="flag" src={`/flags/${encodeURIComponent(g.country)}.svg`} alt="" loading="lazy" />
          <span className="countrytilename">{g.name}</span>
          <span className="countrytilecount">
            {plural(g.labs.length, 'lab', 'labs')}
            {g.research.length ? ` · ${g.research.length} res` : ''}
          </span>
        </a>
        <Tip label={`Read the faction reading for ${g.name}`}><button
          type="button"
          className="countrytileexpand"
          aria-label={`Read the faction reading for ${g.name}`}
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
          <a className="labchip labchipmore" href={`/orbitals/masaq/${encodeURIComponent(g.country)}/research`}>
            {plural(g.research.length, 'research house', 'research houses')} →
          </a>
        ) : (
          <a className="labchip labchipmore" href={href}>open faction →</a>
        )}
      </div>
    </article>
  );
}

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Labs() {
  const route = useRoute();
  const path = (route.split('?')[0].replace(/^#/, '') || '/').replace(/\/+$/, '') || '/';
  const parts = path.split('/').filter(Boolean);
  // The two orbitals: /orbitals/masaq (the factions) and /orbitals/hub (the factionless). /masaq and
  // /labs stay as aliases of the Reach.
  const inOrbitals = parts[0] === 'orbitals';
  const inMasaq = inOrbitals && parts[1] === 'masaq';
  const inHub = inOrbitals && parts[1] === 'hub';
  const isMasaq = inMasaq || parts[0] === 'masaq';
  const isAlias = parts[0] === 'labs';
  const ours = isMasaq || isAlias || inHub;
  const modelsView = (inMasaq && parts[2] === 'models' && parts[3] !== 'embeddings')
    || (!inMasaq && isMasaq && parts[1] === 'models')
    || (isAlias && parts[1] === 'ships');
  // the research houses: universities, collectives, non-profits and national infrastructure, beside the labs
  const researchView = (inMasaq && parts[2] === 'research')
    || (!inMasaq && isMasaq && parts[1] === 'research')
    || (isAlias && parts[1] === 'research');
  // the embeddings ontology (12 November, Justin: "add an embedding tab here /orbitals/masaq"; 15 November, "move
  // /orbitals/masaq/embeddings to /orbitals/masaq/models"): the Models view's second tab, at /models/embeddings.
  // The old /embeddings address still answers, and rewrites itself to the new one.
  const embeddingsView = (inMasaq && parts[2] === 'models' && parts[3] === 'embeddings')
    || (inMasaq && parts[2] === 'embeddings')
    || (!inMasaq && isMasaq && parts[1] === 'embeddings');
  // A country's pages (13 November, Justin: "cards for each country with a fal image and then the url will be
  // /orbitals/masaq/us/labs and /orbitals/masaq/us/research"): /orbitals/masaq/<cc>/labs, /research and /models;
  // /orbitals/masaq/<cc> alone is its Labs. /orbitals/masaq/countries is the landing of the country cards
  // (13 November, Justin: "instead of labs, I'd prefer to have a card for countries"); /orbitals/masaq/labs
  // stays as its old address.
  const RESERVED = ['models', 'labs', 'countries', 'factions', 'hub', 'embeddings', 'research', 'discoveries', 'vendors', 'calendar'];
  // the landing's four peer tabs: Blocs (/orbitals/masaq), Countries (/orbitals/masaq/factions),
  // Labs (/orbitals/masaq/labs), and Calendar (/orbitals/masaq/calendar)
  const calendarView = inMasaq && parts[2] === 'calendar' && parts.length === 3;
  const factionsTab = inMasaq && (parts[2] === 'factions' || parts[2] === 'countries') && parts.length === 3;
  const labsTab = inMasaq && parts[2] === 'labs' && parts.length === 3;
  // The Hub (13 November; its own orbital since 16 November, Justin: the factionless houses are open source):
  // /orbitals/hub is its view, and a Hub house's page is /orbitals/hub/<key>
  const hubView = (inHub && parts.length === 2) || (inMasaq && parts[2] === 'hub' && parts.length === 3);
  const CVIEWS = ['labs', 'icons', 'research', 'education', 'models', 'legal', 'vendors'];
  const cc = inMasaq && parts[2] && !RESERVED.includes(parts[2]) && /^[a-z]{2}$/.test(parts[2]) ? parts[2] : '';
  const cview = cc && (parts.length === 3 ? 'labs' : parts.length === 4 && CVIEWS.includes(parts[3]) ? parts[3] : '');
  const countryView = !!cview;
  const detail = (inHub && parts[2])
    || (inMasaq && parts[2] && (parts[2] === 'hub' || !RESERVED.includes(parts[2])) && parts[3] && !countryView)
    || (!inOrbitals && parts[0] === 'masaq' && parts[1] && !['models', 'labs', 'embeddings', 'research'].includes(parts[1]) && parts[2])
    || (isAlias && parts[1] && parts[1] !== 'ships' && parts[1] !== 'research');
  const bandSeg = inMasaq ? parts[3] : parts[2];
  const band = modelsView && bandSeg ? (resolveBandKey(bandSeg) ?? null) : null;

  // the Labs view's filters: one country and one purpose at a time, each a button
  const [country, setCountry] = useState('');
  const [purpose, setPurpose] = useState('');
  const [kind, setKind] = useState('');
  // the landing's filter (21 November): which kind of grouping the hand holds, kept in the address's fragment
  const [reachKind, setReachKindState] = useState<GroupingKind>('forum');
  // the front card in the Blocs hand, used to drive the Selected Bloc shelf directly beneath the deck
  const [activeBlocKey, setActiveBlocKey] = useState<string>('');
  // inline quick-jump search across countries, labs, and blocs on the Masaq' Reach landing
  const [jumpQuery, setJumpQuery] = useState('');
  const jumpInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const read = (): void => setReachKindState(kindOfHash(decodeURIComponent(location.hash.slice(1))));
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const setReachKind = (k: GroupingKind): void => {
    setReachKindState(k);
    setActiveBlocKey('');
    const h = KINDS.find((x) => x.key === k)?.hash || 'forums';
    const hash = h === 'forums' ? '' : `#${h}`;
    if (location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash);
  };
  // the house tab a country's Models page is on (16 November); empty means its first house
  // the house tab is the address (#<house key>): a link lands on it, and Back and Forward walk the houses
  const [houseTab, setHouseTabState] = useState('');
  useEffect(() => {
    const read = (): void => { if (location.hash.length > 1) setHouseTabState(decodeURIComponent(location.hash.slice(1))); };
    read();
    window.addEventListener('hashchange', read);
    window.addEventListener('popstate', read);
    return () => { window.removeEventListener('hashchange', read); window.removeEventListener('popstate', read); };
  }, []);
  const setHouseTab = (key: string): void => {
    setHouseTabState(key);
    const hash = `#${encodeURIComponent(key)}`;
    if (location.hash !== hash) history.pushState(null, '', hash);
  };
  const [panel, setPanel] = useState<FactionPanel | null>(null);

  // the old /embeddings address answers with the ontology, and its address is rewritten to the Models view's tab
  useEffect(() => {
    if (parts[2] !== 'embeddings') return;
    history.replaceState(null, '', '/orbitals/masaq/models/embeddings' + location.search + location.hash);
  }, [path]);  // eslint-disable-line react-hooks/exhaustive-deps

  // the country cards are the factions now (16 November): the old address answers and rewrites in place
  useEffect(() => {
    if (parts[2] !== 'countries') return;
    history.replaceState(null, '', '/orbitals/masaq/factions' + location.search + location.hash);
  }, [path]);  // eslint-disable-line react-hooks/exhaustive-deps


  // the Hub is its own orbital now (16 November): its old address under Masaq' Reach rewrites in place
  useEffect(() => {
    if (!inMasaq || parts[2] !== 'hub') return;
    const rest = parts.slice(3).join('/');
    history.replaceState(null, '', '/orbitals/hub' + (rest ? '/' + rest : '') + location.search + location.hash);
  }, [path]);  // eslint-disable-line react-hooks/exhaustive-deps

  // the startups and commercials views moved to So Much for Subtlety (16 November): the old country
  // addresses answer and rewrite there, carrying the country with them
  useEffect(() => {
    if (!inMasaq || !parts[2] || (parts[3] !== 'startups' && parts[3] !== 'commercials')) return;
    const cc = parts[2];
    const view = parts[3];
    location.replace(`/orbitals/masaq/market?country=${encodeURIComponent(cc)}#${view}`);
  }, [path]);  // eslint-disable-line react-hooks/exhaustive-deps

  // the root, /factions and every address that is none of the other views: the factions grid (16 November)
  const labsLanding = ours && !modelsView && !researchView && !embeddingsView && !detail && !countryView && !hubView;
  const { data, error } = useApi<LabsData>('/api/labs', 60000, ours && !modelsView && !embeddingsView && !detail);
  // the country cards and pages need the ladder too: each country's models are under it
  const ladder = useApi<components['schemas']['LadderResponse']>('/api/ladder', 15000, ours && (modelsView || labsLanding || countryView || hubView));
  // the goals that take a model up (s4.model_approaches in Postgres): a model's card shows an existing approach on it
  const approaches = useApi<{ models: Approach[] }>('/api/model-approaches', 60000, ours && (modelsView || countryView || hubView));
  // a country's models by type and line (16 November): the Models tab's families, read and not yet read
  const familiesCountry = countryView && cview === 'models' ? cc : hubView ? 'hub' : '';
  const families = useApi<ModelFamilies>(
    familiesCountry ? `/api/model_families?country=${encodeURIComponent(familiesCountry)}` : null,
    60000,
    !!familiesCountry,
  );
  // the cultural icons the country has (17 November): community-seeded things, each its own crawl and shelf
  const icons = useApi<{ icons: IconRow[] }>('/api/icons', 30000, countryView);
  // the Reach's data from Postgres (17 November, Justin: "move away from all the json and onto postgres"): the
  // groupings, notes, leanings, registry, market money, the Hub's categories, the continents and the overlays
  const { data: R, error: reachError } = useReach();

  // a house's own page is LabPage's; the grid and the ships view are this island's
  if (!ours || detail) return null;
  if (reachError) return <section className="section active"><p className="note labnote">the Reach could not be read: {reachError}</p></section>;
  if (!R) return <section className="section active"><p className="note labnote">reading the Reach…</p></section>;

  const GROUPINGS = R.groupings;
  const COUNTRY_NOTES = R.country_notes;
  const LEANINGS = R.faction_leanings;
  const leanOf = (cc2: string): Lean | null => {
    const l = LEANINGS[cc2];
    return l && typeof l !== 'string' ? l : null;
  };
  const HUB_CATEGORIES = R.hub_categories.categories;
  const OVERLAYS = R.overlays.overlays;
  const MARKET = R.faction_market;

  const houses = [...(data?.houses || [])].map((h) => (MARKET.funding[h.key] ? { ...h, funding: MARKET.funding[h.key] } : h));
  for (const h of extraHouses(R.faction_registry.factions, MARKET)) if (!houses.some((x) => x.key === h.key)) houses.push(h);
  // The Hub is its own orbital (16 November): its houses do not appear as a faction card here.
  const viewHouses = houses.filter((h) => h.country !== 'hub' && (researchView ? h.category === 'research' : h.category === 'lab'));
  const shown = viewHouses.filter(
    (h) => (!country || h.country === country)
      && (!purpose || h.focus === purpose)
      && (!kind || h.kind === kind),
  );
  const countries = [...new Map(viewHouses.map((h) => [h.country, h])).values()];
  const kinds = [...new Set(viewHouses.map((h) => h.kind).filter(Boolean))];
  const info = band ? BAND(band) : null;

  const chip = (on: boolean): string => pillCls(on ? 'accent' : '');

  // The Labs view is by country (13 November, Justin: "cards for each of the countries and then under each
  // country show their labs and the research", then "models should also go under the countries"): a card
  // a country, and under it that country's labs, research houses and outside models. The purpose filter
  // narrows the labs; research has no purpose, so it waits while one is on.
  const groups = (() => {
    const m = new Map<string, { country: string; name: string; labs: House[]; research: House[]; rank: number }>();
    for (const h of houses) {
      if (h.category === 'hub') continue; // the Hub's houses belong to no one country
      if (!m.has(h.country)) m.set(h.country, { country: h.country, name: h.country_name, labs: [], research: [], rank: 9999 });
      const g = m.get(h.country)!;
      (h.category === 'research' ? g.research : g.labs).push(h);
      g.rank = Math.min(g.rank, h.category === 'research' ? 5000 + h.rank : h.rank);
    }
    return [...m.values()].sort((a, b) => a.rank - b.rank);
  })();
  // every faction's card shows: the "interested in" picker that filtered them was removed (21 November, Justin:
  // "this page remove the \"interested in\" section")
  const shownGroups = groups;
  // the factions grouped by their economic grouping (17 November, Justin: "group all countries by the
  // biggest trade alliance they're in", then the criterion moved from trade agreements to the political-
  // economic forums): one flip card a grouping, biggest first; a faction in none sits in the unaligned
  // group, last. The pick filters the cards; a grouping left empty hides.
  // the Ungrouped are the factions in no forum and no union: a trade agreement or an alliance does not group a faction
  // (21 November, when those two kinds joined the groupings)
  const allied = new Set(GROUPINGS.alliances.filter((a) => (a.kind || 'forum') === 'forum' || a.kind === 'union').flatMap((a) => a.members));
  const groupingSections: GroupingSection[] = [
    ...GROUPINGS.alliances.map((a) => ({
      key: a.key,
      name: a.name,
      full: a.full,
      about: a.about,
      kind: (a.kind || 'forum') as GroupingKind,
      factions: shownGroups.filter((g) => a.members.includes(g.country)),
    })),
    {
      key: 'unaligned',
      name: GROUPINGS.unaligned.name,
      full: '',
      about: GROUPINGS.unaligned.about,
      kind: 'union' as GroupingKind,
      factions: shownGroups.filter((g) => !allied.has(g.country)),
    },
  ]; // every grouping keeps its card, its plate and its page, whether or not one of the Reach's factions is in it
  const kindSections = groupingSections.filter((s) => s.kind === reachKind);
  const kindInfo = KINDS.find((k) => k.key === reachKind) || KINDS[0];
  const blocsTab = labsLanding && !factionsTab && !labsTab && !calendarView;
  const defaultBlocKey = reachKind === 'forum' && kindSections.some((s) => s.key === 'apec')
    ? 'apec'
    : kindSections[0]?.key || '';
  const currentBloc = kindSections.find((s) => s.key === activeBlocKey)
    || kindSections.find((s) => s.key === defaultBlocKey)
    || kindSections[0]
    || null;

  // Quick-jump filter across countries, labs, and blocs on the landing view
  const qNorm = jumpQuery.trim().toLowerCase();
  const allLabs = houses.filter((h) => h.country !== 'hub' && h.category === 'lab').sort((a, b) => a.rank - b.rank);
  const jumpCountries = qNorm
    ? groups.filter((g) => g.name.toLowerCase().includes(qNorm) || g.country.toLowerCase() === qNorm || (COUNTRY_SHORT[g.country] || '').toLowerCase().includes(qNorm))
    : [];
  const jumpLabs = qNorm
    ? allLabs.filter((h) => h.name.toLowerCase().includes(qNorm) || h.short.toLowerCase().includes(qNorm) || h.country_name.toLowerCase().includes(qNorm) || h.focus.toLowerCase().includes(qNorm) || h.flagship.some((f) => f.toLowerCase().includes(qNorm)))
    : [];
  const jumpBlocs = qNorm
    ? groupingSections.filter((s) => s.name.toLowerCase().includes(qNorm) || s.full.toLowerCase().includes(qNorm) || s.key.toLowerCase().includes(qNorm))
    : [];
  const hasJumpMatches = jumpCountries.length > 0 || jumpLabs.length > 0 || jumpBlocs.length > 0;
  const groupingKeys = new Set(GROUPINGS.alliances.map((a) => a.key));
  // the ladder keys EleutherAI's models `eleuther`; its house is `eleutherai`
  const labCountry: Record<string, string> = { ...Object.fromEntries(houses.map((h) => [h.key, h.country])), eleuther: houses.find((h) => h.key === 'eleutherai')?.country || '' };
  const modelsOf = (c: string) => (ladder.data ? foreignCountryHtml(ladder.data, c, labCountry, null, approaches.data?.models || []) : null);
  // a member row's expand: Contact's reading of the faction, in the shared modal (17 November: the cards
  // moved onto the alliance card backs; the reading followed, on each member's row)
  const openReading = (g: FactionGroup) => {
    const m = modelsOf(g.country);
    const c = COUNTRY_NOTES[g.country]?.contact;
    setPanel({ country: g.country, name: g.name, contact: c, labs: g.labs.length, research: g.research.length, models: m?.count ?? 0 });
  };
  const cg = cc ? groups.find((g) => g.country === cc) || null : null;
  // one list, in the Reach's order: the Labs tab no longer shelves a country's houses by open or closed weights
  // (16 November, Justin: "we shouldn't have different sections for open and closed, remove that distinction for now")
  const cLabs = cg ? cg.labs.filter((h) => !purpose || h.focus === purpose).sort((a, b) => a.rank - b.rank) : [];
  // the Models tab's house tabs: one a house of the country, the first house until one is chosen
  const mfHouses = families.data?.houses || [];
  const activeHouse = mfHouses.some((h) => h.key === houseTab) ? houseTab : mfHouses[0]?.key || '';
  const cResearch = cg ? [...cg.research].sort((a, b) => a.rank - b.rank) : [];
  const hubHouses = houses.filter((h) => h.category === 'hub');
  const icRows = countryView ? (icons.data?.icons || []).filter((ic) => ic.region === cc || (cc === 'au' && AU_REGIONS.includes(ic.region))) : [];
  const hubGroups = HUB_CATEGORIES.map((c) => ({ ...c, houses: c.houses.map((k) => hubHouses.find((h) => h.key === k)).filter((h): h is House => !!h) }));
  const hubClassified = new Set(hubGroups.flatMap((g) => g.houses.map((h) => h.key)));
  const hubOther = hubHouses.filter((h) => !hubClassified.has(h.key));

  // the dossier's houses: a faction's labs and research houses, not the Hub's
  const panelGroup = panel ? groups.find((g) => g.country === panel.country) || null : null;
  const panelHouses = panelGroup ? [...panelGroup.labs, ...panelGroup.research] : [];

  return (
    <div {...sectionProps('labs')}>
      <SectionNav />
      <h1>
        {countryView ? (
          <>
            <a className={crumbCls('back')} href="/orbitals/masaq/factions">← factions</a>{' '}
            <img className="flag" src={`/flags/${encodeURIComponent(cc)}.svg`} alt="" /> {cg?.name || COUNTRY_SHORT[cc] || cc}{' '}
            <span className="q">{cview === 'labs' ? 'the labs of this faction' : cview === 'icons' ? 'the cultural icons its people have seeded: each icon its own crawl and fetch, its digest read by ships, its quotes retrieval only' : cview === 'research' ? 'the research houses of this faction: universities, collectives, non-profits and national infrastructure' : cview === 'education' ? 'the universities and schools a browser-model workshop can be offered to: the contact, the address published for them, and the page it was read on' : cview === 'legal' ? 'the legal footing: a simple pyramid, the binding force of the country\'s AI law, and its sources' : cview === 'vendors' ? 'the layer above: the commercial entities that sell on other houses\' models, and whose models they stand on' : 'the outside models its houses make, by type and family: the flagships they ship, read on our decks or not'}</span>
          </>
        ) : (<>
        <a className={crumbCls('back')} href="/">← home</a>{' '}
        {hubView ? "The Hub" : "Masaq' Reach"}{' '}
        <span className="q">
          {hubView
            ? 'the houses that belong to no one faction: the harbour every ship passes through, and the collectives that build across borders'
            : researchView
              ? 'the research houses: universities, collectives, non-profits and national infrastructure, and the datasets and benchmarks they build'
              : modelsView
                ? 'every outside model in the Reach, in four cards by size: extra small, small, medium and large'
                : embeddingsView
                  ? "the embeddings ontology: what a model's vectors hold, and how the Reach reads them"
                  : calendarView
                    ? 'every grouping\'s summits and the major global AI conferences by date: coming first, then held'
                    : factionsTab
                      ? 'every country in the Reach, biggest first: open a faction or jump straight into one of its labs'
                      : labsTab
                        ? 'every lab in the Reach, filterable by purpose or country: one click straight to the house'
                        : 'the economic groupings as a hand of cards, with the selected bloc\'s countries and labs open below — or jump straight to any country or lab'}
        </span>
        </>)}
      </h1>
      {countryView ? (
        <p className="overlayline" aria-label="also in">
          <span className="k">also in</span>
          {OVERLAYS.filter((o) => o.members.includes(cc)).map((o) => (
            groupingKeys.has(o.key) ? (
              <Tip key={o.key} label={o.about}><a href={`/orbitals/masaq/forum/${encodeURIComponent(o.key)}`} className={pillCls('')}>{o.label}</a></Tip>
            ) : (
              <span key={o.key} className={pillCls('')} title={o.about}>{o.label}</span>
            )
          ))}
          {cc === 'au' ? (
            <>
              <Tip label="Cohort 1 A$500/mo student startup credits & 45-min course labs"><a href="/universities" className={pillCls('good')}>
                Australian Universities &amp; Cohort 1 →
              </a></Tip>
              <Tip label="Onboard Australian-owned data centre GPUs or sponsor Cohort 1"><a href="/partners/compute" className={pillCls('good')}>
                Sovereign Compute Partners →
              </a></Tip>
            </>
          ) : null}
        </p>
      ) : null}

      {modelsView || embeddingsView ? (
        <TabNav
          id="modelnav"
          ariaLabel="the Reach's models and their embeddings"
          items={[
            { key: 'models', label: 'Models', href: '/orbitals/masaq/models', active: modelsView },
            { key: 'embeddings', label: 'Embeddings', href: '/orbitals/masaq/models/embeddings', active: embeddingsView },
          ]}
        />
      ) : null}

      {embeddingsView ? (
        <EmbeddingOntology />
      ) : modelsView ? (
        ladder.error ? (
          <div className={emptyCls()}>the Reach's ships could not be read: {ladder.error}</div>
        ) : !ladder.data ? (
          <div className={emptyCls()}>reading the Reach's ships…</div>
        ) : (
          <>
            {/* the site's own two models, highlighted at the head of the Models section (13 November) */}
            {!band ? <UiModelsSection /> : null}
            <p className="note labnote">
              {info
                ? `The models of ${info.name.toLowerCase()} in the Reach, biggest first: ${info.range}.`
                : 'Every outside model in the Reach, in four cards by size: extra small, small, medium and large. Open a band to see the models in it.'}{' '}
              <a href="/orbitals/masaq/factions">the factions that built them →</a>
            </p>
            <div className="cards" dangerouslySetInnerHTML={{ __html: band ? foreignShipsHtml(ladder.data, band, approaches.data?.models || []) : sizeBandCardsHtml(ladder.data) }} />
          </>
        )
      ) : error ? (
        <div className={emptyCls()}>
          the houses could not be read: {error}{PUBLIC_EDITION ? null : <> (restart <span className="mono">thorp dash</span> if this server
          predates them)</>}
        </div>
      ) : !data ? (
        <div className={emptyCls()}>reading the houses…</div>
      ) : (
        <>
          {labsLanding ? (
            <>
              {/* Inline quick-jump bar: lets visitors jump straight to any country, lab, or bloc in one step */}
              <div className="reachjump">
                <div className="reachjumpbox bay fine">
                  <Search className="reachjumpicon" aria-hidden="true" />
                  <input
                    ref={jumpInput}
                    type="search"
                    className="reachjumpinput"
                    value={jumpQuery}
                    onChange={(e) => setJumpQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Escape') setJumpQuery(''); }}
                    placeholder="Jump to a country, lab, or bloc (e.g. France, Mistral, DeepSeek, EU)…"
                    aria-label="Jump to a country, lab, or bloc"
                  />
                  {jumpQuery ? (
                    <button type="button" className="reachjumpclear" onClick={() => { setJumpQuery(''); jumpInput.current?.focus(); }} aria-label="Clear search">
                      <X aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
                {qNorm ? (
                  <div className="reachjumpresults bay fine" role="region" aria-label="Quick-jump results">
                    {!hasJumpMatches ? (
                      <p className="reachjumpempty">No country, lab, or bloc matches “{jumpQuery.trim()}”.</p>
                    ) : (
                      <>
                        {jumpCountries.length ? (
                          <div className="reachjumpgroup">
                            <div className="reachjumplabel">Countries · {jumpCountries.length}</div>
                            <div className="countrydir">
                              {jumpCountries.slice(0, 8).map((g) => (
                                <CountryTile key={g.country} g={g} openReading={openReading} maxLabs={4} />
                              ))}
                            </div>
                          </div>
                        ) : null}
                        {jumpLabs.length ? (
                          <div className="reachjumpgroup">
                            <div className="reachjumplabel">Labs · {jumpLabs.length}</div>
                            <div className="reachjumplablist">
                              {jumpLabs.slice(0, 12).map((h) => (
                                <a
                                  key={h.key}
                                  className="reachjumplab"
                                  href={houseHref(h)}
                                  {...(h.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                                >
                                  <img className="flag" src={`/flags/${encodeURIComponent(h.country)}.svg`} alt="" loading="lazy" />
                                  <b>{h.short}</b>
                                  <span className="reachjumpmeta">{COUNTRY_SHORT[h.country] || h.country_name}{h.focus ? ` · ${h.focus}` : ''}</span>
                                  <span className="reachjumparrow">{h.external ? '↗' : '→'}</span>
                                </a>
                              ))}
                            </div>
                          </div>
                        ) : null}
                        {jumpBlocs.length ? (
                          <div className="reachjumpgroup">
                            <div className="reachjumplabel">Blocs · {jumpBlocs.length}</div>
                            <div className="reachjumpblocs">
                              {jumpBlocs.map((s) => (
                                <a key={s.key} className="labchip" href={`/orbitals/masaq/forum/${encodeURIComponent(s.key)}`}>
                                  <span>{s.name}</span>
                                  <span className="reachjumpmeta">· {s.factions.length}</span>
                                </a>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Four peer views on Masaq' Reach: Blocs (hand of cards + selected bloc shelf), Countries, Labs, Calendar */}
              <TabNav
                id="reachnav"
                ariaLabel="Masaq' Reach views"
                items={[
                  { key: 'blocs', label: 'Blocs', href: '/orbitals/masaq', active: blocsTab },
                  { key: 'countries', label: `Countries · ${groups.length}`, href: '/orbitals/masaq/factions', active: factionsTab },
                  { key: 'labs', label: `Labs · ${allLabs.length}`, href: '/orbitals/masaq/labs', active: labsTab },
                  { key: 'calendar', label: 'Calendar', href: '/orbitals/masaq/calendar', active: calendarView },
                ]}
              />

              {calendarView ? <Suspense fallback={<div className="lull"><i className="rose" aria-hidden="true" /><b>Opening the calendar</b></div>}><ReachCalendar /></Suspense> : factionsTab ? (
                <section className="countrydirwrap" aria-label="Countries in Masaq' Reach">
                  <Suspense fallback={null}><DrakeWorldMap
                    countries={groups.map((g) => {
                      const sorted = [...g.labs].sort((a, b) => a.rank - b.rank);
                      const facet = R.country_ai.countries[g.country];
                      const lean = leanOf(g.country);
                      const fundingB = [...g.labs, ...g.research].reduce(
                        (acc, h) => acc + parseFundingBillions(h.funding?.rounds),
                        0,
                      );
                      return {
                        country: g.country,
                        name: g.name,
                        labsCount: g.labs.length,
                        researchCount: g.research.length,
                        topLabs: sorted.slice(0, 3).map((h) => h.short),
                        labs: sorted.map((h) => ({
                          key: h.key,
                          short: h.short,
                          href: houseHref(h),
                          external: h.external,
                        })),
                        dcGw: facet?.dc_gw ?? 0,
                        fundingB,
                        openness: lean?.openness ?? '',
                        chips: facet?.chips ?? '',
                      };
                    })}
                  /></Suspense>
                  <div className="countrydir">
                    {groups.map((g) => (
                      <CountryTile key={g.country} g={g} openReading={openReading} maxLabs={4} />
                    ))}
                    <article className="countrytile bay fine field">
                      <div className="countrytilehead">
                        <a className="countrytilelink" href="/orbitals/hub">
                          <img className="flag" src={artSrc('masaq-hub')} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
                          <span className="countrytilename">The Hub</span>
                          <span className="countrytilecount">{plural(hubHouses.length, 'house', 'houses')}</span>
                        </a>
                      </div>
                      <div className="countrytilelabs">
                        <a className="labchip labchipmore" href="/orbitals/hub">cross-border &amp; open-source collectives →</a>
                      </div>
                    </article>
                  </div>
                </section>
              ) : labsTab ? (
                <section className="labsdirwrap" aria-label="All labs in Masaq' Reach">
                  <div className="labfilters" role="group" aria-label="filter the labs">
                    <span className="k">purpose</span>
                    <button type="button" className={chip(!purpose)} onClick={() => setPurpose('')}>All</button>
                    {PURPOSES.filter((p) => p.key !== 'research').map((p) => (
                      <button key={p.key} type="button" className={chip(purpose === p.key)} onClick={() => setPurpose(purpose === p.key ? '' : p.key)}>{p.label}</button>
                    ))}
                    <span className="k">country</span>
                    <Select
                      className="reachcountryselect"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      aria-label="Filter labs by country"
                    >
                      <option value="">All countries ({countries.length})</option>
                      {groups.filter((g) => g.labs.length > 0).map((g) => (
                        <option key={g.country} value={g.country}>{g.name} ({g.labs.length})</option>
                      ))}
                    </Select>
                    <span className="s">{shown.length} of {viewHouses.length} labs</span>
                  </div>
                  {shown.length
                    ? <div className="labgrid">{shown.map(labCard)}</div>
                    : <div className={emptyCls()}>no lab matches this purpose and country.</div>}
                </section>
              ) : (<>
              {/* the forums as a hand of cards, APEC dealt to the front, with the selected bloc's countries & labs open below */}
              <div className="reachkinds" role="group" aria-label="the kinds of grouping">
                {KINDS.map((k) => {
                  const n = groupingSections.filter((s) => s.kind === k.key).length;
                  return (
                    <button key={k.key} type="button" className={`reachkind${reachKind === k.key ? ' on' : ''}`} aria-pressed={reachKind === k.key} onClick={() => setReachKind(k.key)}>
                      <b>{k.label}</b><span>{n}</span>
                    </button>
                  );
                })}
              </div>
              <p className="reachkindabout">{kindInfo.label}: {kindInfo.about}.</p>
              {kindSections.length ? (
              <>
              <ForumHand
                key={reachKind}
                featured={reachKind === 'forum' ? 'apec' : undefined}
                featuredNote={reachKind === 'forum' ? 'Just met · Shenzhen' : undefined}
                active={currentBloc?.key}
                onActive={setActiveBlocKey}
                label={`${kindInfo.label}, as a hand of cards`}
                cards={kindSections.map((s) => ({
                  key: s.key,
                  name: s.name,
                  node: <GroupingCard s={s} openReading={openReading} hubCount={s.key === 'unaligned' ? hubHouses.length : 0} />,
                }))}
              />
              {currentBloc ? (
                <section className="blocshelf bay fine" aria-label={`${currentBloc.name} countries and labs`}>
                  <div className="blocshelfhead">
                    <div>
                      <h2 className="blocshelftitle">
                        {currentBloc.name}{' '}
                        <span className="blocshelfcount">· {plural(currentBloc.factions.length, 'faction', 'factions')}</span>
                      </h2>
                      {currentBloc.about ? <p className="blocshelfabout">{currentBloc.about}</p> : null}
                    </div>
                    <a className="blocshelflink" href={`/orbitals/masaq/forum/${encodeURIComponent(currentBloc.key)}`}>
                      Open {theName(currentBloc.name)} forum →
                    </a>
                  </div>
                  {currentBloc.factions.length ? (
                    <div className="countrydir">
                      {currentBloc.key === 'unaligned' ? (
                        <article className="countrytile bay fine field">
                          <div className="countrytilehead">
                            <a className="countrytilelink" href="/orbitals/hub">
                              <img className="flag" src={artSrc('masaq-hub')} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
                              <span className="countrytilename">The Hub</span>
                              <span className="countrytilecount">{plural(hubHouses.length, 'house', 'houses')}</span>
                            </a>
                          </div>
                          <div className="countrytilelabs">
                            <a className="labchip labchipmore" href="/orbitals/hub">cross-border &amp; open-source collectives →</a>
                          </div>
                        </article>
                      ) : null}
                      {currentBloc.factions.map((g) => (
                        <CountryTile key={g.country} g={g} openReading={openReading} maxLabs={3} />
                      ))}
                    </div>
                  ) : (
                    <p className="reachjumpempty">No faction in the Reach sits in {theName(currentBloc.name)} yet.</p>
                  )}
                </section>
              ) : null}
              </>
              ) : (
                <div className="lull bay reachlull">
                  <i className="rose" aria-hidden="true" />
                  <b>No {kindInfo.label.toLowerCase()} drawn yet</b>
                  <span>They are being researched and sourced; each joins this hand with its own card and page.</span>
                </div>
              )}
              </>)}
              <p className="note labnote">The AI market — money flow, chip trade, and the open-and-closed catalogue — is <a href="/orbitals/masaq/market">So Much for Subtlety →</a></p>
            </>
          ) : hubView ? (
            <>
              <p className="note labnote contactnote">
                In Look to Windward, Hub is the Mind that runs Masaq' Orbital itself. Here it is the orbital that no
                one faction owns, and its houses are classified by what they do for the open fleet: the harbour itself,
                the data and benchmarks, the volunteer collectives, and the formal collaborations. Each is set down where
                it works, not where it is registered.{' '}
                <a href="/orbitals/masaq/factions">the factions →</a>
              </p>
              {hubHouses.length ? (
                <>
                  {hubGroups.map((g) => g.houses.length ? (
                    <section key={g.key}>
                      <h2 className="band labgroup">{g.label} <span className="q">{g.about}</span> <span className="s">· {g.houses.length}</span></h2>
                      <div className="labgrid">{g.houses.map(labCard)}</div>
                    </section>
                  ) : null)}
                  {hubOther.length ? (
                    <section>
                      <h2 className="band labgroup">Not yet classified <span className="q">houses that have not been put in a Hub category</span> <span className="s">· {hubOther.length}</span></h2>
                      <div className="labgrid">{hubOther.map(labCard)}</div>
                    </section>
                  ) : null}
                </>
              ) : <div className={emptyCls()}>no house is in the Hub yet.</div>}
              <h2 className="band labgroup">Its model families <span className="q">the outside models the Hub's houses make, by type and line: read on our decks, or shipped and not read yet</span></h2>
              {families.error ? (
                <div className={emptyCls()}>the Hub's model families could not be read: {families.error}</div>
              ) : !families.data ? (
                <div className={emptyCls()}>reading the Hub's model families…</div>
              ) : families.data.models ? (
                <div dangerouslySetInnerHTML={{ __html: modelFamiliesHtml(families.data, 'the Hub') }} />
              ) : <div className={emptyCls()}>no outside model of the Hub is in the Reach yet.</div>}
            </>
          ) : countryView ? (
            !cg ? <div className={emptyCls()}>no faction is called {cc} in the Reach.</div> : (
              <>
                {/* closed until opened (14 November, Justin: "this section needs to be collapsed by default and
                    expandable"), so the country's tabs and models come first */}
                {COUNTRY_NOTES[cc]?.paragraphs?.length ? (
                  <details className="countrynote" id="countrynote">
                    <summary>
                      <span className="cn-title">About {cg.name}</span>
                      <span className="cn-hint">how it approaches language models, in two paragraphs</span>
                    </summary>
                    {COUNTRY_NOTES[cc]!.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
                  </details>
                ) : null}
                <TabNav
                  id="countrynav"
                  ariaLabel={`${cg.name}'s pages`}
                  items={[
                    { key: 'labs', label: `Labs · ${cg.labs.length}`, href: `/orbitals/masaq/${cc}/labs`, active: cview === 'labs' },
                    { key: 'icons', label: `Cultural icons · ${icons.data ? icRows.length : '…'}`, href: `/orbitals/masaq/${cc}/icons`, active: cview === 'icons' },
                    { key: 'research', label: `Research · ${cg.research.length}`, href: `/orbitals/masaq/${cc}/research`, active: cview === 'research' },
                    { key: 'education', label: `Universities & schools · ${EDU_COUNTS[cc]?.count ?? '—'}`, href: `/orbitals/masaq/${cc}/education`, active: cview === 'education' },
                    { key: 'vendors', label: 'The layer above', href: `/orbitals/masaq/${cc}/vendors`, active: cview === 'vendors' },
                    { key: 'models', label: `Models · ${families.data?.models ?? '…'}`, href: `/orbitals/masaq/${cc}/models`, active: cview === 'models' },
                    { key: 'legal', label: 'Legal', href: `/orbitals/masaq/${cc}/legal`, active: cview === 'legal' },
                  ].filter((t) => !hiddenHere(t.href))}
                />
                {cview === 'labs' ? (
                  <>
                    <div className="labfilters" role="group" aria-label="filter the labs">
                      <span className="k">purpose</span>
                      <button type="button" className={chip(!purpose)} onClick={() => setPurpose('')}>All</button>
                      {PURPOSES.filter((p) => p.key !== 'research').map((p) => (
                        <button key={p.key} type="button" className={chip(purpose === p.key)} onClick={() => setPurpose(purpose === p.key ? '' : p.key)}>{p.label}</button>
                      ))}
                      <span className="s">{cLabs.length} of {cg.labs.length} labs</span>
                    </div>
                    {cLabs.length
                      ? <div className="labgrid">{cLabs.map(labCard)}</div>
                      : <div className={emptyCls()}>no lab of {cg.name} matches this purpose.</div>}
                  </>
                ) : cview === 'icons' ? (
                  <>
                    <p className="note labnote">
                      The cultural icons are the country's things, seeded by its people and grown one at a time: each
                      icon gets its own crawl and data fetch through the admission rule — https, approved sources,
                      quoted briefly and never copied — and its own shelf. Ships read the icon's digest; the quotes
                      stay retrieval. {cc === 'au' ? "Justin's first three are Australia's." : 'No icon of this faction has been seeded yet.'}{' '}
                      <a href="/library/icons">the Cultural icons branch in the Library →</a>
                    </p>
                    {icons.error ? (
                      <div className={emptyCls()}>the cultural icons could not be read: {icons.error}</div>
                    ) : !icons.data ? (
                      <div className={emptyCls()}>reading the cultural icons…</div>
                    ) : icRows.length ? (
                      <div className="labgrid">
                        {icRows.map((ic) => (
                          <article key={ic.key} className={cardCls(true, 'card labcard bay field')}>
                            <div className="labhead">
                              <span className="labrank">{ic.kind}</span>
                              <span className="labname">{ic.name}</span>
                            </div>
                            <div className="lababout">{ic.about}</div>
                            <div className="labfoot">
                              <span>seeded by {ic.added_by} · {ic.added_at}</span>
                              <span className={pillCls(ic.crawl ? 'accent' : '')}>{ic.crawl ? (ic.crawl.stub ? 'stub crawl' : 'crawled') : 'not crawled yet'}</span>
                            </div>
                            {ic.crawl ? (
                              <div className="labfoot">
                                <span>{plural(ic.crawl.kept ?? 0, 'item', 'items')} kept · {plural(ic.crawl.denied ?? 0, 'denied', 'denied')}</span>
                                <span className="s">{ic.crawl.crawled_at ? ic.crawl.crawled_at.slice(0, 10) : ''}</span>
                              </div>
                            ) : null}
                            {ic.composed_at ? (
                              <div className="labfoot">
                                <span>{ic.quotes ? plural(ic.quotes.items, 'quote', 'quotes') : 'digest only'}</span>
                                <a href="/library/icons">its shelves →</a>
                              </div>
                            ) : null}
                            <details className="countrynote">
                              <summary><span className="cn-title">{ic.name}, in its seed's words</span><span className="cn-hint">{plural(ic.facts.length, 'question', 'questions')}</span></summary>
                              {ic.facts.map((f, i) => <p key={i}><b>{f.q}</b> {f.a}</p>)}
                            </details>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <div className={emptyCls()}>no cultural icon of {cg.name} has been seeded yet — the icons are seeded by their people, one JSON in the registry, and each one gets its own crawl.</div>
                    )}
                  </>
                ) : cview === 'research' ? (
                  cResearch.length ? <div className="labgrid">{cResearch.map(labCard)}</div> : <div className={emptyCls()}>no research house of {cg.name} is in the Reach yet.</div>
                ) : cview === 'education' ? (
                  <CountryEducation country={cc} name={cg.name} />
                ) : cview === 'legal' ? (
                  <FactionLegal country={cc} name={cg.name} />
                ) : cview === 'vendors' ? (
                  <CountryVendors country={cc} name={cg.name} />
                ) : (
                  <>
                    {/* a family's heads and their wiring (14 November, Justin: "there should a model family here
                        /orbitals/masaq/ae/models for the falcon"); nothing shows for a country with no family */}
                    <HeadWiring country={cc} />
                    <p className="note labnote">
                      Its outside models by type and family, one tab a house: the flagships each ships, read or not.
                      A coloured pill is a ship the Reach has read and opens its page; a ◈ marks a model a goal takes
                      up.{' '}
                      <a href="/orbitals/masaq/factions">the factions that built them →</a>
                    </p>
                    {families.error ? (
                      <div className={emptyCls()}>the Reach's model families could not be read: {families.error}</div>
                    ) : !families.data ? (
                      <div className={emptyCls()}>reading the Reach's model families…</div>
                    ) : !mfHouses.length ? (
                      <div className={emptyCls()}>no outside model of {cg.name} is in the Reach yet.</div>
                    ) : (
                      <>
                        {mfHouses.length > 1 ? (
                          <TabNav
                            id="modelhouse"
                            level="sub"
                            className="subnav modelhouses"
                            ariaLabel={`${cg.name}: its houses`}
                            items={mfHouses.map((h) => ({
                              key: h.key,
                              label: h.short,
                              title: `${plural(h.models, 'model', 'models')} · ${plural(h.families, 'family', 'families')}`,
                              active: h.key === activeHouse,
                              onClick: () => setHouseTab(h.key),
                            }))}
                          />
                        ) : null}
                        <div dangerouslySetInnerHTML={{ __html: houseFamiliesHtml(families.data, activeHouse) }} />
                      </>
                    )}
                  </>
                )}
              </>
            )
          ) : (
            <>
              <div className="labfilters" role="group" aria-label="filter the houses">
                <span className="k">country</span>
                <button type="button" className={chip(!country)} onClick={() => setCountry('')}>All</button>
                {countries.map((c) => (
                  <Tip key={c.country} label={c.country_name}><button
                    type="button"
                    className={chip(country === c.country)}
                    onClick={() => setCountry(country === c.country ? '' : c.country)}
                  >
                    <img className="flag" src={`/flags/${encodeURIComponent(c.country)}.svg`} alt="" loading="lazy" />
                    {COUNTRY_SHORT[c.country] || c.country_name}
                  </button></Tip>
                ))}
                <span className="k">kind</span>
                <button type="button" className={chip(!kind)} onClick={() => setKind('')}>All</button>
                {kinds.map((k) => (
                  <button key={k} type="button" className={chip(kind === k)} onClick={() => setKind(kind === k ? '' : k)}>{k}</button>
                ))}
                <span className="s">{shown.length} of {viewHouses.length} houses</span>
              </div>
              <p className="note labnote">The research houses: universities, collectives, non-profits and national infrastructure that build the datasets, benchmarks and models the labs draw on. The country and kind filters narrow the list; a house opens its own page. The Labs view sets them under their factions.</p>
              {shown.length ? <div className="labgrid">{shown.map(labCard)}</div> : <div className={emptyCls()}>no house matches this country and kind.</div>}
            </>
          )}
          {labsLanding && data.next.length ? (
            <section className={cardCls(false, 'panel labnext')}>
              <h2>
                Also in the Reach{' '}
                <span className="note">the houses whose models the leaderboard keeps beside the ones above</span>
              </h2>
              <p>
                {data.next.map((x, i) => (
                  <span key={x.key}>
                    {i ? ' · ' : ''}
                    <a href={`/leaderboard/lab/${encodeURIComponent(x.key)}`}>{x.short || x.name}</a>
                    {x.readings ? <span className="s"> ({plural(x.readings, 'reading', 'readings')})</span> : null}
                  </span>
                ))}
                <span className="s"> · </span>
                <a href="/orbitals/masaq/models">every model in the Reach →</a>
              </p>
            </section>
          ) : null}
        </>
      )}
      {panel ? (
        <Modal open onClose={() => setPanel(null)} veil="qmodal" className="qmodalbox factionmodalbox" aria-label={`${panel.name}: the faction reading`}>
            <ModalClose className="qclose" aria-label="Close">×</ModalClose>
            <div className="factionmodalhead">
              <img className="flag" src={`/flags/${encodeURIComponent(panel.country)}.svg`} alt="" loading="lazy" />
              <h2>{panel.name}</h2>
            </div>
            <FactionDeck country={panel.country} name={panel.name} contact={panel.contact} houses={panelHouses} models={panel.models} />
            {leanOf(panel.country) ? <LeanTags lean={leanOf(panel.country)!} /> : null}
            <p className="factionmodalcounts">
              {plural(panel.labs, 'lab', 'labs')} · {plural(panel.research, 'research house', 'research houses')} · {plural(panel.models, 'model', 'models')}
            </p>
            <a className="factionmodalopen" href={`/orbitals/masaq/${encodeURIComponent(panel.country)}/labs`}>Open {panel.name} →</a>
        </Modal>
      ) : null}
    </div>
  );
}

export default withErrorBoundary(Labs, 'Labs');
