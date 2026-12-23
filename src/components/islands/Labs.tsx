// Masaq' Reach, the trading orbital (12 November, Justin: "when clicking masaq reach on the orbitals page
// it opens the url with labs. the url should be .../masaq/ and then show labs in one sub tab and models in
// another sub tab with cards representing the size"; 16 November, "this page should just be the country
// factions and then the research and models should be accessible through the factions page or else by cmd k").
// One island, the Reach's views under /masaq:
//   /countries             Explore: labs people know, the map, the ways further in (labs/CountriesExplore.tsx)
//   /countries/alliances   the economic groupings: one flip card each, biggest first, the members on the back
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
import {
  countForeignCountryModels,
  ForeignShipsGrid,
  HouseFamiliesView,
  ModelFamiliesView,
  SizeBandCardsGrid,
  type Approach,
  type ModelFamilies,
} from '../labs/ForeignModels';
import { BAND, resolveBandKey, type SizeBand } from '@/scripts/views/bands';
import { cardCls, crumbCls, emptyCls, pillCls } from '@/lib/ui';
import { sectionProps, useApi, useRoute } from '@/lib/useApi';
import SectionNav from '../SectionNav';
import { TabNav } from '../TabNav';
import EmbeddingOntology from './EmbeddingOntology';
import HeadWiring from './HeadWiring';
import FactionLegal from './FactionLegal';
import CountryVendors from './CountryVendors';
import { PUBLIC_EDITION, hiddenHere } from '@/lib/edition';
import { UiModelsSection } from './UiModelsSetting';
import FactionDeck from './FactionDeck';
import { useReach, type GroupingKind, type MarketHouse, type RegistryEntry } from '@/lib/reach';
import '@/styles/factions.css';
import ForumHand from './ForumHand';
import { Select } from '@/components/ui/select';
import { Tip } from '@/components/ui/tooltip';
// the calendar and the countries' map are each one tab of the Reach, so they load when that tab is shown (2 December,
// the UI audit's fourth round: the calendar brought the forum's whole meeting record onto every Reach and Hub page)
const ReachCalendar = lazy(() => import('./ReachCalendar'));
const DrakeWorldMap = lazy(() => import('./DrakeWorldMap'));
import type { components } from '@/types/publicApi';
import { go as goPage } from '@/lib/go';
import CountriesExplore from '../labs/CountriesExplore';
import { byLabCount, COUNTRY_ALIASES, DUPLICATE_HOUSES, LAB_ALIASES, memberCount, searchRows, TOPICS } from '@/lib/countriesExplore';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { Modal, ModalClose } from '@/components/ui/modal';

// one entry a country (13 November, Justin: "a two paragraph bill bryson comment on how that country
// approaches language models"): the text is data in frontend/src/data/country-notes.json
// and Contact's reading of the country on its card (13 November, Justin: "a card for countries based upon
// Banks Culture series, it always has to be complimentary to those countries, but not shy away about
// talking the truth about concerning aspects"): `contact` in the same file, a ship-style name, what is
// admired and what is of concern
import {
  AU_REGIONS,
  DRAWN_PLATES,
  plural,
  theName,
  houseHref,
  parseFundingBillions,
  PURPOSES,
  COUNTRY_SHORT,
  extraHouses,
  labCard,
  LeanTags,
  KINDS,
  kindOfHash,
  GroupingCard,
  CountryTile,
  type ContactReading,
  type FactionPanel,
  type House,
  type NextHouse,
  type LabsData,
  type IconRow,
  type Lean,
  type FactionGroup,
  type GroupingSection,
} from '../labs/LabCards';

function Labs() {
  const route = useRoute();
  const path = (route.split('?')[0].replace(/^#/, '') || '/').replace(/\/+$/, '') || '/';
  const parts = path.split('/').filter(Boolean);
  // Canonical plain routes: /countries/* and /open-source/* (plus legacy /orbitals/masaq, /orbitals/hub, /masaq, /labs)
  const inCountries = parts[0] === 'countries';
  const inOpenSource = parts[0] === 'open-source';
  const inOrbitals = parts[0] === 'orbitals';
  const inMasaq = inOrbitals && parts[1] === 'masaq';
  const inHub = inOpenSource || (inOrbitals && parts[1] === 'hub');
  const isCountrySpace = inCountries || inMasaq || parts[0] === 'masaq';
  const isAlias = parts[0] === 'labs';
  const ours = isCountrySpace || isAlias || inHub;
  const sub = inMasaq ? parts.slice(2) : (inCountries || parts[0] === 'masaq' || isAlias) ? parts.slice(1) : [];
  const hubSub = inOpenSource ? parts.slice(1) : (inOrbitals && parts[1] === 'hub') ? parts.slice(2) : [];

  const modelsView = (isCountrySpace && sub[0] === 'models' && sub[1] !== 'embeddings')
    || (isAlias && sub[0] === 'ships');
  const researchView = (isCountrySpace || isAlias) && sub[0] === 'research';
  const embeddingsView = isCountrySpace && ((sub[0] === 'models' && sub[1] === 'embeddings') || sub[0] === 'embeddings');
  const RESERVED = ['models', 'labs', 'directory', 'countries', 'factions', 'hub', 'embeddings', 'research', 'discoveries', 'vendors', 'calendar', 'forum', 'alliances'];
  const calendarView = isCountrySpace && sub[0] === 'calendar' && sub.length === 1;
  const factionsTab = isCountrySpace && (sub[0] === 'directory' || sub[0] === 'factions' || sub[0] === 'countries') && sub.length === 1;
  const labsTab = isCountrySpace && sub[0] === 'labs' && sub.length === 1;
  const alliancesTab = isCountrySpace && sub[0] === 'alliances' && sub.length === 1;
  const hubView = (inHub && hubSub.length === 0) || (isCountrySpace && sub[0] === 'hub' && sub.length === 1);
  const CVIEWS = ['labs', 'icons', 'research', 'models', 'legal', 'vendors'];
  const cc = isCountrySpace && sub[0] && !RESERVED.includes(sub[0]) && /^[a-z]{2}$/.test(sub[0]) ? sub[0] : '';
  const cview = cc && (sub.length === 1 ? 'labs' : sub.length === 2 && CVIEWS.includes(sub[1]) ? sub[1] : '');
  const countryView = !!cview;
  const detail = (inHub && !!hubSub[0])
    || (isCountrySpace && sub[0] === 'forum')
    || (isCountrySpace && !!sub[0] && (sub[0] === 'hub' || !RESERVED.includes(sub[0])) && !!sub[1] && !countryView)
    || (isAlias && !!sub[0] && sub[0] !== 'ships' && sub[0] !== 'research');
  const bandSeg = sub[1];
  const band = modelsView && bandSeg ? (resolveBandKey(bandSeg) ?? null) : null;

  // the Labs view's filters: one country and one purpose at a time, each a button
  const [country, setCountry] = useState('');
  const [purpose, setPurpose] = useState('');
  const labsDir = useRef<HTMLElement>(null);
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
  // the hand of cards was the landing until 23 December: an old /countries#unions opens its tab
  useEffect(() => {
    if (!isCountrySpace || sub.length) return;
    const h = location.hash.slice(1);
    if (KINDS.some((k) => k.hash === h)) location.replace(`/countries/alliances#${h}`);
  }, [path]);  // eslint-disable-line react-hooks/exhaustive-deps
  // the Labs tab's filters stay pinned, so a filter changed far down the list starts the shorter list from its top
  useEffect(() => {
    const el = labsDir.current;
    const top = el?.closest('.pagebody')?.getBoundingClientRect().top ?? 0;
    if (el && el.getBoundingClientRect().top < top) el.scrollIntoView({ block: 'start' });
  }, [purpose, country]);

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

  useEffect(() => {
    if (sub[0] !== 'embeddings') return;
    history.replaceState(null, '', '/countries/models/embeddings' + location.search + location.hash);
  }, [path]);  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isCountrySpace || (sub[0] !== 'factions' && sub[0] !== 'countries')) return;
    history.replaceState(null, '', '/countries/directory' + location.search + location.hash);
  }, [path]);  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isCountrySpace || sub[0] !== 'hub') return;
    const rest = sub.slice(1).join('/');
    history.replaceState(null, '', '/open-source' + (rest ? '/' + rest : '') + location.search + location.hash);
  }, [path]);  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isCountrySpace || !sub[0] || (sub[1] !== 'startups' && sub[1] !== 'commercials')) return;
    const cc = sub[0];
    const view = sub[1];
    location.replace(`/market?country=${encodeURIComponent(cc)}#${view}`);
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
  if (reachError) return <section className="section active"><p className="note labnote">Countries &amp; labs data could not be loaded: {reachError}</p></section>;
  if (!R) return <section className="section active"><p className="note labnote">Loading countries &amp; labs…</p></section>;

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
  for (const h of extraHouses(R.faction_registry.factions, MARKET)) if (!DUPLICATE_HOUSES.has(h.key) && !houses.some((x) => x.key === h.key)) houses.push(h);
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
    return [...m.values()].sort(byLabCount);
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
  const exploreTab = labsLanding && !factionsTab && !labsTab && !calendarView && !alliancesTab;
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
  const jumpCountries = searchRows(groups, qNorm, (g) => [g.country, g.name, COUNTRY_SHORT[g.country], ...(COUNTRY_ALIASES[g.country] || [])]);
  // every house answers the search, the open-source groups and research institutions too, the labs first
  const jumpLabs = searchRows(
    [...allLabs, ...houses.filter((h) => h.country === 'hub' || h.category !== 'lab').sort((a, b) => a.rank - b.rank)],
    qNorm,
    (h) => [h.short, h.name, h.focus, ...h.flagship, ...(LAB_ALIASES[h.key] || [])],
  );
  const jumpBlocs = searchRows(groupingSections, qNorm, (g) => [g.name, g.full, g.key]);
  const jumpTopics = searchRows(TOPICS, qNorm, (t) => [t.label, ...t.words]);
  const hasJumpMatches = jumpCountries.length > 0 || jumpLabs.length > 0 || jumpBlocs.length > 0 || jumpTopics.length > 0;
  const groupingKeys = new Set(GROUPINGS.alliances.map((a) => a.key));
  // the ladder keys EleutherAI's models `eleuther`; its house is `eleutherai`
  const labCountry: Record<string, string> = { ...Object.fromEntries(houses.map((h) => [h.key, h.country])), eleuther: houses.find((h) => h.key === 'eleutherai')?.country || '' };
  const modelsOf = (c: string) => (ladder.data ? countForeignCountryModels(ladder.data, c, labCountry, approaches.data?.models || []) : 0);
  // a member row's expand: Contact's reading of the faction, in the shared modal (17 November: the cards
  // moved onto the alliance card backs; the reading followed, on each member's row)
  const openReading = (g: FactionGroup) => {
    const c = COUNTRY_NOTES[g.country]?.contact;
    setPanel({ country: g.country, name: g.name, contact: c, labs: g.labs.length, research: g.research.length, models: modelsOf(g.country) });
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

  const worldMap = (
    <Suspense fallback={<div className="cxmapwait" aria-hidden="true" />}><DrakeWorldMap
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
  );

  return (
    <div {...sectionProps('labs')}>
      <SectionNav />
      <h1>
        {countryView ? (
          <>
            <a className={crumbCls('back')} href="/countries/directory">← countries</a>{' '}
            <img className="flag" src={`/flags/${encodeURIComponent(cc)}.svg`} alt="" /> {cg?.name || COUNTRY_SHORT[cc] || cc}{' '}
            <span className="q">{cview === 'labs' ? 'the AI labs of this country' : cview === 'icons' ? 'the cultural icons its people have seeded: each icon its own crawl and fetch, its digest read by ships, its quotes retrieval only' : cview === 'research' ? 'the research institutions of this country: universities, collectives, non-profits and national infrastructure' : cview === 'legal' ? 'the legal footing: a simple pyramid, the binding force of the country\'s AI law, and its sources' : cview === 'vendors' ? 'the layer above: the commercial entities that sell on other labs\' models, and whose models they stand on' : 'the models its labs make, by type and family: the flagships they ship, read on our decks or not'}</span>
          </>
        ) : (<>
        <a className={crumbCls('back')} href="/">← home</a>{' '}
        {hubView ? 'Open Source' : 'Countries & Labs'}{' '}
        <span className="q">
          {hubView
            ? 'independent, cross-border open-source collectives, shared platforms, datasets and benchmarks'
            : researchView
              ? 'Research institutions: universities, collectives, non-profits and national infrastructure, and the datasets and benchmarks they build'
              : modelsView
                ? 'Every tracked outside model, in four cards by size: extra small, small, medium and large'
                : embeddingsView
                  ? "The embeddings ontology: what a model's vectors hold, and how we read them"
                  : calendarView
                    ? 'Global bloc summits and major AI conferences by date: upcoming first, then past'
                    : factionsTab
                      ? 'Every country we follow, most labs first. Pick one on the map or from the list'
                      : labsTab
                        ? 'Every AI lab we follow. Narrow the list by purpose or country'
                        : alliancesTab
                          ? 'The forums, unions, trade agreements and alliances countries belong to, and the labs inside each'
                          : 'Who is building AI, and where. Start with a name you know, or pick a country'}
        </span>
        </>)}
      </h1>
      {countryView ? (
        <p className="overlayline" aria-label="also in">
          <span className="k">also in</span>
          {OVERLAYS.filter((o) => o.members.includes(cc)).map((o) => (
            groupingKeys.has(o.key) ? (
              <Tip key={o.key} label={o.about}><a href={`/countries/forum/${encodeURIComponent(o.key)}`} className={pillCls('')}>{o.label}</a></Tip>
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
          ariaLabel="models and embeddings"
          items={[
            { key: 'models', label: 'Models', href: '/countries/models', active: modelsView },
            { key: 'embeddings', label: 'Embeddings', href: '/countries/models/embeddings', active: embeddingsView },
          ]}
        />
      ) : null}

      {embeddingsView ? (
        <EmbeddingOntology />
      ) : modelsView ? (
        ladder.error ? (
          <div className={emptyCls()}>the models could not be read: {ladder.error}</div>
        ) : !ladder.data ? (
          <div className={emptyCls()}>loading models…</div>
        ) : (
          <>
            {/* the site's own two models, highlighted at the head of the Models section (13 November) */}
            {!band ? <UiModelsSection /> : null}
            <p className="note labnote">
              {info
                ? `Tracked ${info.name.toLowerCase()} models, biggest first: ${info.range}.`
                : 'Every tracked outside model, in four cards by size: extra small, small, medium and large. Open a band to see the models in it.'}{' '}
              <a href="/countries/directory">the countries that built them →</a>
            </p>
            {band ? <ForeignShipsGrid ladder={ladder.data} band={band} approaches={approaches.data?.models || []} /> : <SizeBandCardsGrid ladder={ladder.data} />}
          </>
        )
      ) : error ? (
        <div className={emptyCls()}>
          the houses could not be read: {error}{PUBLIC_EDITION ? null : <> (restart <span className="mono">thorp dash</span> if this server
          predates them)</>}
        </div>
      ) : !data ? (
        <div className={emptyCls()}>Loading labs &amp; countries…</div>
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
                    placeholder="Search a country, lab or product: France, ChatGPT, DeepSeek…"
                    aria-label="Search countries, labs and products"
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
                      <p className="reachjumpempty">Nothing matches “{jumpQuery.trim()}”. Try a country, a lab, or a product such as ChatGPT.</p>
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
                            <div className="reachjumplabel">Labs and groups · {jumpLabs.length}</div>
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
                                  <span className="reachjumpmeta">{h.country === 'hub' ? 'Open source' : COUNTRY_SHORT[h.country] || h.country_name}{h.focus ? ` · ${h.focus}` : ''}</span>
                                  <span className="reachjumparrow">{h.external ? '↗' : '→'}</span>
                                </a>
                              ))}
                            </div>
                          </div>
                        ) : null}
                        {jumpTopics.length ? (
                          <div className="reachjumpgroup">
                            <div className="reachjumplabel">Topics · {jumpTopics.length}</div>
                            <div className="reachjumplablist">
                              {jumpTopics.map((t) => (
                                <a key={t.href} className="reachjumplab" href={t.href}>
                                  <b>{t.label}</b><span className="reachjumpmeta">{t.note}</span><span className="reachjumparrow">→</span>
                                </a>
                              ))}
                            </div>
                          </div>
                        ) : null}
                        {jumpBlocs.length ? (
                          <div className="reachjumpgroup">
                            <div className="reachjumplabel">Alliances and forums · {jumpBlocs.length}</div>
                            <div className="reachjumpblocs">
                              {jumpBlocs.map((s) => (
                                <a key={s.key} className="labchip" href={`/countries/forum/${encodeURIComponent(s.key)}`}>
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

              <TabNav
                id="reachnav"
                ariaLabel="Countries and Labs views"
                items={[
                  { key: 'explore', label: 'Explore', href: '/countries', active: exploreTab },
                  { key: 'countries', label: `Countries · ${groups.length}`, href: '/countries/directory', active: factionsTab },
                  { key: 'labs', label: `Labs · ${allLabs.length}`, href: '/countries/labs', active: labsTab },
                  { key: 'alliances', label: 'Alliances', href: '/countries/alliances', active: alliancesTab },
                  { key: 'calendar', label: 'Calendar', href: '/countries/calendar', active: calendarView },
                ]}
              />

              {calendarView ? <Suspense fallback={<div className="lull"><i className="rose" aria-hidden="true" /><b>Opening the calendar</b></div>}><ReachCalendar /></Suspense> : factionsTab ? (
                <section className="countrydirwrap" aria-label="All countries">
                  {worldMap}
                  <div className="countrydir">
                    {groups.map((g) => (
                      <CountryTile key={g.country} g={g} openReading={openReading} maxLabs={4} />
                    ))}
                    <article className="countrytile bay fine field">
                      <div className="countrytilehead">
                        <a className="countrytilelink" href="/open-source">
                          <img className="flag" src={artSrc('masaq-hub')} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
                          <span className="countrytilename">Open source</span>
                          <span className="countrytilecount">{plural(hubHouses.length, 'org', 'orgs')}</span>
                        </a>
                      </div>
                      <div className="countrytilelabs">
                        <a className="labchip labchipmore" href="/open-source">cross-border &amp; open-source collectives →</a>
                      </div>
                    </article>
                  </div>
                </section>
              ) : labsTab ? (
                <section className="labsdirwrap" aria-label="All AI labs" ref={labsDir}>
                  <div className="labfilters labfilterbar" role="group" aria-label="filter the labs">
                    <span className="k">purpose</span>
                    <div className="labfilterchips">
                      <button type="button" className={chip(!purpose)} aria-pressed={!purpose} onClick={() => setPurpose('')}>All</button>
                      {PURPOSES.map((p) => (
                        <button key={p.key} type="button" className={chip(purpose === p.key)} aria-pressed={purpose === p.key} onClick={() => setPurpose(purpose === p.key ? '' : p.key)}>{p.label}</button>
                      ))}
                    </div>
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
                  </div>
                  <p className="labfiltercount" role="status">{shown.length} of {viewHouses.length} labs</p>
                  {shown.length
                    ? <div className="labgrid">{shown.map(labCard)}</div>
                    : <div className={emptyCls()}>no lab matches this purpose and country.</div>}
                </section>
              ) : exploreTab ? (
                <CountriesExplore labs={allLabs} groups={groups} sections={groupingSections} map={worldMap} openReading={openReading} />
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
                        <span className="blocshelfcount">· {memberCount(currentBloc.key, currentBloc.factions.length)}</span>
                      </h2>
                      {currentBloc.about ? <p className="blocshelfabout">{currentBloc.about}</p> : null}
                    </div>
                    <a className="blocshelflink" href={`/countries/forum/${encodeURIComponent(currentBloc.key)}`}>
                      Open {theName(currentBloc.name)} page →
                    </a>
                  </div>
                  {currentBloc.factions.length ? (
                    <div className="countrydir">
                      {currentBloc.key === 'unaligned' ? (
                        <article className="countrytile bay fine field">
                          <div className="countrytilehead">
                            <a className="countrytilelink" href="/open-source">
                              <img className="flag" src={artSrc('masaq-hub')} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
                              <span className="countrytilename">Open source</span>
                              <span className="countrytilecount">{plural(hubHouses.length, 'org', 'orgs')}</span>
                            </a>
                          </div>
                          <div className="countrytilelabs">
                            <a className="labchip labchipmore" href="/open-source">cross-border &amp; open-source collectives →</a>
                          </div>
                        </article>
                      ) : null}
                      {currentBloc.factions.map((g) => (
                        <CountryTile key={g.country} g={g} openReading={openReading} maxLabs={3} />
                      ))}
                    </div>
                  ) : (
                    <p className="reachjumpempty">No tracked country sits in {theName(currentBloc.name)} yet.</p>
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
              {exploreTab ? null : <p className="note labnote">The AI market — money flow, chip trade, and the open-and-closed catalogue — is at <a href="/market">Compute &amp; AI Market →</a></p>}
            </>
          ) : hubView ? (
            <>
              <p className="note labnote contactnote">
                Independent, cross-border organisations that belong to no single country, grouped by what they build for
                open AI: shared hubs, datasets and benchmarks, volunteer collectives, and formal collaborations. Each is
                filed by what it does rather than where it is incorporated.{' '}
                <a href="/countries/directory">all countries →</a>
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
                      <h2 className="band labgroup">Not yet classified <span className="q">organisations not yet placed in a category</span> <span className="s">· {hubOther.length}</span></h2>
                      <div className="labgrid">{hubOther.map(labCard)}</div>
                    </section>
                  ) : null}
                </>
              ) : <div className={emptyCls()}>no open-source organisations listed yet.</div>}
              <h2 className="band labgroup">Model families <span className="q">open-source models by type and line: read on our decks, or shipped and not read yet</span></h2>
              {families.error ? (
                <div className={emptyCls()}>model families could not be read: {families.error}</div>
              ) : !families.data ? (
                <div className={emptyCls()}>loading model families…</div>
              ) : families.data.models ? (
                <ModelFamiliesView data={families.data} where="Open source" />
              ) : <div className={emptyCls()}>no tracked models listed yet.</div>}
            </>
          ) : countryView ? (
            !cg ? <div className={emptyCls()}>no country is listed for {cc}.</div> : (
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
                    { key: 'labs', label: `Labs · ${cg.labs.length}`, href: `/countries/${cc}/labs`, active: cview === 'labs' },
                    { key: 'icons', label: `Cultural icons · ${icons.data ? icRows.length : '…'}`, href: `/countries/${cc}/icons`, active: cview === 'icons' },
                    { key: 'research', label: `Research · ${cg.research.length}`, href: `/countries/${cc}/research`, active: cview === 'research' },
                    { key: 'vendors', label: 'The layer above', href: `/countries/${cc}/vendors`, active: cview === 'vendors' },
                    { key: 'models', label: `Models · ${families.data?.models ?? '…'}`, href: `/countries/${cc}/models`, active: cview === 'models' },
                    { key: 'legal', label: 'Legal', href: `/countries/${cc}/legal`, active: cview === 'legal' },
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
                      <a href="/countries/directory">all countries →</a>
                    </p>
                    {families.error ? (
                      <div className={emptyCls()}>model families could not be read: {families.error}</div>
                    ) : !families.data ? (
                      <div className={emptyCls()}>loading model families…</div>
                    ) : !mfHouses.length ? (
                      <div className={emptyCls()}>no outside model of {cg.name} is tracked yet.</div>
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
                        <HouseFamiliesView data={families.data} houseKey={activeHouse} />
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
                Also tracked{' '}
                <span className="note">labs whose models the leaderboard keeps beside the ones above</span>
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
                <a href="/countries/models">every tracked model →</a>
              </p>
            </section>
          ) : null}
        </>
      )}
      {panel ? (
        <Modal open onClose={() => setPanel(null)} veil="qmodal" className="qmodalbox factionmodalbox" aria-label={`${panel.name}: country reading`}>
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
            <a className="factionmodalopen" href={`/countries/${encodeURIComponent(panel.country)}/labs`}>Open {panel.name} →</a>
        </Modal>
      ) : null}
    </div>
  );
}

export default withErrorBoundary(Labs, 'Labs');
