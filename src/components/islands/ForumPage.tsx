// The forum pages (17 November, Justin: "for each of the forums we need a forum page, so I can click on a
// forum and have an overview and the trade within that forum relating to AI, both in terms of chips,
// models, but antyhign else like data centres and energy"): /orbitals/masaq/forum is the index of the
// forums, and /orbitals/masaq/forum/<key> one forum -- its overview, its members, and the trade within it
// drawn section by section from frontend/src/data/forum-trade.json. The model counts beside each member are
// live from the Reach's ladder, so the page says how many of that member's models the Reach actually holds.

import { useMemo } from 'react';
import { artSrc } from '@/scripts/views/helpers';
import { foreignCountryHtml } from '@/scripts/views/harbours';
import { useApi, useRoute } from '@/lib/useApi';
import { cardCls, crumbCls, emptyCls } from '@/lib/ui';
import { TabNav } from '../TabNav';
import { useReach, type GroupingKind } from '@/lib/reach';
import '@/styles/forum.css';
import { ApecLatest, ApecMeetings } from './ApecWeek';
import ForumMeetings, { ForumLatest, hasMeetings } from './ForumMeetings';
import GroupingBrief, { hasBrief } from './GroupingBrief';
import GroupingDetails, { hasDetails } from './GroupingDetails';
import MeetingsWithAgreements, { agreementsOf } from './ForumAgreements';
import type { LadderData } from '@/lib/apiTypes';
import factionRegistry from '@/data/faction-registry.json';
import labData from '@/data/labs.json';
import { Tip } from '@/components/ui/tooltip';

// a forum's three views (21 November): the overview at the forum's address, its meetings, and the trade inside it
const VIEWS = ['overview', 'meetings', 'trade'] as const;
type ForumView = (typeof VIEWS)[number];
const VIEW_LABEL: Record<ForumView, string> = { overview: 'Overview', meetings: 'Meetings', trade: 'The trade' };
// the row of a grouping's siblings is named by its kind (21 November: forums, unions and blocs, trade agreements, alliances)
// the third tab is named by the kind (21 November): a forum's or a union's trade, an agreement's text, an alliance's terms
const THIRD_LABEL: Record<GroupingKind, string> = { forum: 'The trade', union: 'The trade', trade: 'The agreement', alliance: 'The alliance' };
const KIND_LABEL: Record<GroupingKind, string> = { forum: 'The forums', union: 'Unions and blocs', trade: 'Trade agreements', alliance: 'Alliances' };

// a row of a forum's trade, with the sources that state it (21 November, Justin: "we need all coutnries in apec
// sourced and populated"); rows written before then carry none, and show none
interface Source { label: string; href: string }
interface Row { cc: string; note: string; src?: Source[] }
interface ForumTrade { overview: string; chips: Row[]; models: Row[]; datacentres: Row[]; energy: Row[]; dominant?: Record<string, string>; rules?: string[]; tariffs?: string[] }
// the per-country facets the four sections are filed and measured by (17 November): the chips sub-category,
// the model sub-category, the data-centre power in GW, and the energy generation mix
interface Facets {
  chips_subs: string[];
  models_subs: string[];
  countries: Record<string, { chips: string; models: string; dc_gw: number; energy: Record<string, number> }>;
}
const ENERGY_LABEL: Record<string, string> = {
  nuclear: 'Nuclear', hydro: 'Hydro', wind: 'Wind', solar: 'Solar', geothermal: 'Geothermal', biomass: 'Biomass',
  gas: 'Gas', coal: 'Coal', oil: 'Oil', other: 'Other',
};
function groupRows(rows: Row[], kind: 'chips' | 'models', facets: Facets): [string, Row[]][] {
  const order = kind === 'chips' ? facets.chips_subs : facets.models_subs;
  const m = new Map<string, Row[]>();
  for (const r of rows) {
    const sub = facets.countries[r.cc]?.[kind] || 'None';
    m.set(sub, [...(m.get(sub) || []), r]);
  }
  const rank = (v: string) => (order.indexOf(v) >= 0 ? order.indexOf(v) : 999);
  return [...m.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));
}
function EnergyMix({ mix }: { mix?: Record<string, number> }) {
  if (!mix) return null;
  const entries = Object.entries(mix).sort((a, b) => b[1] - a[1]);
  return (
    <span className="energymixwrap">
      <span className="energybar" aria-hidden="true">
        {entries.map(([k, v]) => <span key={k} className={`eb-${k}`} style={{ width: `${v}%` }} />)}
      </span>
      <span className="energymix">{entries.map(([k, v]) => `${ENERGY_LABEL[k] || k} ${v}%`).join(' · ')}</span>
    </span>
  );
}

const SECTIONS: { key: keyof ForumTrade; label: string; blurb: string }[] = [
  { key: 'chips', label: 'The chips', blurb: 'filed by place in the chain: design, fabs, equipment and materials, packaging and test, minerals and the buyers' },
  { key: 'models', label: 'The models', blurb: 'filed by the market they serve: the closed frontier, enterprise, open weights, small and edge, and research' },
  { key: 'datacentres', label: 'The data centres', blurb: 'where the halls stand, each with a generalised installed power in gigawatts, and what decides where the next ones go' },
  { key: 'energy', label: 'The energy', blurb: 'the generation mix behind the halls, source by source, and the grid question behind every buildout' },
];

const COUNTRY_SHORT: Record<string, string> = {
  us: 'United States', cn: 'China', cl: 'Chile', hk: 'Hong Kong', pe: 'Peru', pg: 'Papua New Guinea', fr: 'France', ca: 'Canada', ae: 'UAE', gb: 'UK', au: 'Australia', za: 'South Africa', br: 'Brazil', sg: 'Singapore', nz: 'New Zealand',
  de: 'Germany', in: 'India', jp: 'Japan', kr: 'South Korea', il: 'Israel', sa: 'Saudi Arabia', ru: 'Russia', tw: 'Taiwan', nl: 'Netherlands', es: 'Spain', it: 'Italy', bn: 'Brunei', kh: 'Cambodia', id: 'Indonesia', la: 'Laos', mm: 'Myanmar', my: 'Malaysia', ph: 'Philippines', th: 'Thailand', vn: 'Vietnam', bh: 'Bahrain', kw: 'Kuwait', om: 'Oman', qa: 'Qatar', ch: 'Switzerland', se: 'Sweden', no: 'Norway', dk: 'Denmark', fi: 'Finland', pl: 'Poland', ie: 'Ireland', at: 'Austria', be: 'Belgium', cz: 'Czechia', pt: 'Portugal', tr: 'Turkey', mx: 'Mexico', ar: 'Argentina', eg: 'Egypt',
};
// members of the newer groupings that are not factions of the Reach (21 November): named for display only, so the
// Ungrouped (computed from COUNTRY_SHORT) still counts only the Reach's own factions
const MEMBER_NAMES: Record<string, string> = {
  al: 'Albania', bg: 'Bulgaria', ee: 'Estonia', gr: 'Greece', hr: 'Croatia', hu: 'Hungary', is: 'Iceland', li: 'Liechtenstein',
  lt: 'Lithuania', lu: 'Luxembourg', lv: 'Latvia', me: 'Montenegro', mk: 'North Macedonia', ro: 'Romania', si: 'Slovenia',
  sk: 'Slovakia', eu: 'European Union', 'au-union': 'African Union',
};
const nameOf = (cc: string): string => COUNTRY_SHORT[cc] || MEMBER_NAMES[cc] || cc;
// the countries with a page of their own in the Reach (a faction in the registry, or a country with a house): the
// rest (Chile, Hong Kong, Peru and Papua New Guinea joined APEC's rows on 21 November with no faction yet) are named,
// not linked, so no flag or name opens a missing page
const HAS_PAGE = new Set<string>([
  ...(factionRegistry.factions as { country: string }[]).map((f) => f.country),
  ...(labData.houses as [string, string][]).map(([cc]) => cc),
]);
/** A row's sources, as small numbered marks after its note; each opens its source. */
const RowSources = ({ src }: { src?: Source[] }) => (src && src.length ? (
  <sup className="rowsrc">
    {src.map((x, i) => <Tip key={x.href} label={x.label}><a href={x.href} target="_blank" rel="noreferrer">{i ? ',' : ''}{i + 1}</a></Tip>)}
  </sup>
) : null);
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
const flag = (cc: string) => `/flags/${encodeURIComponent(cc)}.svg`;

interface HubHouse { key: string; country: string; name: string; short: string; blurb: string; kind: string; art: string; site?: string; external?: boolean }
interface LabsData { houses: HubHouse[] }

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function ForumPage() {
  const route = useRoute();
  const { data: R, error: reachError } = useReach();
  const path = (route.split('?')[0].replace(/^#/, '') || '/').replace(/\/+$/, '') || '/';
  const parts = path.split('/').filter(Boolean);
  // /orbitals/masaq/forum/<key>, its views /meetings and /trade (21 November), and the index at /orbitals/masaq/forum
  const isForum = parts[0] === 'orbitals' && parts[1] === 'masaq' && parts[2] === 'forum'
    && (parts.length === 4 || (parts.length === 5 && (VIEWS as readonly string[]).includes(parts[4])));
  const key = isForum ? parts[3] : '';
  const view: ForumView = isForum && parts.length === 5 ? (parts[4] as ForumView) : 'overview';
  const viewHref = (k: string, v: ForumView): string => `/orbitals/masaq/forum/${encodeURIComponent(k)}${v === 'overview' ? '' : `/${v}`}`;
  // the model counts beside the members: the Reach's ladder, mapped house -> country the way the Labs view does
  const labs = useApi<LabsData>('/api/labs', 60000, true);
  const ladder = useApi<LadderData>('/api/ladder', 15000, true);
  const labCountry = useMemo<Record<string, string>>(
    () => ({ ...Object.fromEntries((labs.data?.houses || []).map((h) => [h.key, h.country])), eleuther: (labs.data?.houses || []).find((h) => h.key === 'eleutherai')?.country || '' }),
    [labs.data],
  );
  const modelsIn = (cc: string): number => (ladder.data ? foreignCountryHtml(ladder.data, cc, labCountry, null, []).count : 0);

  if (parts[0] !== 'orbitals' || parts[1] !== 'masaq' || parts[2] !== 'forum') return null;
  if (reachError) return <div className="section active"><p className={emptyCls()}>the forums could not be read: {reachError}</p></div>;
  if (!R) return <div className="section active"><p className="note labnote">reading the forums…</p></div>;

  // the data (17 November: from Postgres, /api/groupings and the rest)
  const GROUPS = R.groupings;
  const TRADE = R.forum_trade.forums;
  const FACETS: Facets = R.country_ai;
  const HUB_CATEGORIES = R.hub_categories.categories;
  // the ungrouped are computed, not listed: every country with a faction that no grouping claims
  // the Ungrouped: factions in no forum and no union (a trade agreement or an alliance does not group one; 21 November)
  const allied = new Set(GROUPS.alliances.filter((a) => (a.kind || 'forum') === 'forum' || a.kind === 'union').flatMap((a) => a.members));
  const unalignedMembers = Object.keys(COUNTRY_SHORT).filter((cc) => !allied.has(cc));

  const groups = [
    ...GROUPS.alliances.map((a) => ({ key: a.key, name: a.name, full: a.full, members: a.members, about: a.about, kind: (a.kind || 'forum') as GroupingKind })),
    { key: 'unaligned', name: GROUPS.unaligned.name, full: GROUPS.unaligned.full || GROUPS.unaligned.about, members: [] as string[], about: GROUPS.unaligned.about, kind: 'union' as GroupingKind },
  ];
  const current = groups.find((g) => g.key === key) || null;

  if (isForum && !current) {
    return (
      <div className="section active" id="forum">
        <p className={emptyCls()}><a href="/orbitals/masaq/forum">the forums →</a> no forum is called {key}.</p>
      </div>
    );
  }

  const forumTabs = (
    <TabNav
      id="forumrow"
      level="sub"
      ariaLabel="the forums"
      items={groups.filter((g) => !current || g.kind === current.kind).map((g) => ({ key: g.key, label: g.name, href: viewHref(g.key, view), active: g.key === key }))}
    />
  );
  // the forum's own views (21 November, Justin: "we need tabs for the forum pages ... a tab for meetings/conferences
  // ... a tab for overview and then a tab for the market breakdown we do by chips etc"): the second row, under the
  // forums (the Reach's own Factions / Information Network row went the same day)
  const viewTabs = (
    <TabNav
      id="forumviews"
      level="sub"
      ariaLabel={`${current?.name || 'the forum'}: its views`}
      items={VIEWS.map((v) => ({ key: v, label: v === 'trade' ? THIRD_LABEL[current?.kind || 'forum'] : VIEW_LABEL[v], href: viewHref(key, v), active: v === view }))}
    />
  );

  // the index: one card a forum
  if (!key) {
    return (
      <div className="section active" id="forum">
        <h1>
          <a className={crumbCls('back')} href="/orbitals/masaq">← Masaq&apos; Reach</a>{' '}
          The forums{' '}
          <span className="q">the groupings the factions sit in, one page each: the overview, and the AI trade within it — chips, models, data centres and energy</span>
        </h1>
        {forumTabs}
        <div className="forumindex" role="group" aria-label="the forums">
          {groups.map((g) => (
            <Tip key={g.key} label={g.full}><a className={cardCls(true, 'card forumidea')} href={`/orbitals/masaq/forum/${encodeURIComponent(g.key)}`}>
              <img className="forumart" src={artSrc(`masaq-group-${g.key}`)} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
              <div className="forumideabody">
                <h2>{g.name}</h2>
                <p>{g.about}</p>
                <span className="s">{g.key === 'unaligned' ? 'Israel and the Hub' : `${g.members.length} factions`} · open →</span>
              </div>
            </a></Tip>
          ))}
        </div>
      </div>
    );
  }

  const t = TRADE[key] || { overview: '', chips: [], models: [], datacentres: [], energy: [] };
  const members = key === 'unaligned' ? unalignedMembers : (current?.members || []);
  // A forum whose trade rows are not researched yet used to render an empty third tab: say so, in the same
  // carved lull the other empty views use, rather than leaving the reader at a lone footnote.
  const tradeEmpty = !(['chips', 'models', 'datacentres', 'energy'] as const).some((k) => ((t[k] as Row[] | undefined) || []).length)
    && !(t.rules?.length) && !(t.tariffs?.length);

  // the Hub's houses under the ungrouped forum's overview (17 November), drawn by a function so the view can place it
  const hubSection = () => {
        // The Hub's houses, broken out by their categories (17 November, Justin: "in the unaligned, we need
        // to break out the hub's entities into their categories under the unaligned"): the same four
        // categories as /orbitals/hub, and anything unclassified after them.
        const hubHouses = (labs.data?.houses || []).filter((h) => h.country === 'hub');
        const claimed = new Set(HUB_CATEGORIES.flatMap((c) => c.houses));
        const other = hubHouses.filter((h) => !claimed.has(h.key));
        const hubRow = (h: HubHouse) => {
          const href = h.external ? h.site || '#' : `/orbitals/hub/${encodeURIComponent(h.key)}`;
          return (
            <div key={h.key} className="hubrow">
              <img className="hubthumb" src={artSrc(h.art)} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
              <a className="hubname" href={href} {...(h.external ? { target: '_blank', rel: 'noreferrer' } : {})}>{h.name}</a>
              <span className="hubblurb">{h.blurb}</span>
              <span className="hubkind">{h.kind}</span>
            </div>
          );
        };
        return (
          <section className="forumtrade hubsection">
            <h2 className="band labgroup">
              The Hub <span className="q">the houses that belong to no one faction, in their own categories under the unaligned — what they do for the open fleet</span>
              <span className="s">· {plural(hubHouses.length, 'house', 'houses')}</span>
            </h2>
            {HUB_CATEGORIES.map((c) => {
              const houses = c.houses.map((k) => hubHouses.find((h) => h.key === k)).filter((h): h is HubHouse => !!h);
              if (!houses.length) return null;
              return (
                <div key={c.key} className="hubcat">
                  <h3 className="band labgroup hubcathead">{c.label} <span className="q">{c.about}</span> <span className="s">· {houses.length}</span></h3>
                  <div className="tradetable hubtable">{houses.map(hubRow)}</div>
                </div>
              );
            })}
            {other.length ? (
              <div className="hubcat">
                <h3 className="band labgroup hubcathead">Not yet classified <span className="q">houses that have not been put in a Hub category</span> <span className="s">· {other.length}</span></h3>
                <div className="tradetable hubtable">{other.map(hubRow)}</div>
              </div>
            ) : null}
          </section>
        );
  };

  return (
    <div className="section active" id="forum">
      <h1>
        <a className={crumbCls('back')} href="/orbitals/masaq">← Masaq&apos; Reach</a>{' '}
        {current?.name}{' '}
        <span className="q">{current?.full}</span>
      </h1>
      {/* the forums are the second level under the factions (21 November, the audit: the row had no name, so the
          lit "The factions" above it and the grey strip of forums read as two unrelated menus) */}
      <div className="forumrowwrap">
        <span className="forumrowlabel smallcaps" aria-hidden="true">{KIND_LABEL[current?.kind || 'forum']}</span>
        {forumTabs}
      </div>
      <div className="forumrowwrap forumviewswrap">
        <span className="forumrowlabel smallcaps" aria-hidden="true">{current?.name}</span>
        {viewTabs}
      </div>

      {/* the overview as one carved piece (21 November, the audit): the plate and its reading are two bays of one
          height, the reading in the display face at reading size, the members a ledger of flags rather than a row of
          pills, and the dominant players inside the same bay under an incised rule */}
      {view === 'overview' ? (<>
      <div className="forumhero">
        <div className="forumheroplate bay">
          <img className="forumheroart" src={artSrc(`masaq-group-${key}`)} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
        </div>
        <div className="forumherobody bay pad">
          <span className="forumkicker smallcaps">{key === 'unaligned' ? 'The ungrouped' : `${members.length} factions`}</span>
          <p className="forumoverview">{t.overview}</p>
          <div className="forumflags" role="group" aria-label="the forum's factions">
            {members.map((cc) => (HAS_PAGE.has(cc) ? (
              <Tip key={cc} label={`${nameOf(cc)}'s labs in the Reach`}><a className="forumflag" href={`/orbitals/masaq/${encodeURIComponent(cc)}/labs`}>
                <img className="flag" src={flag(cc)} alt="" loading="lazy" />
                {nameOf(cc)}
              </a></Tip>
            ) : (
              <span key={cc} className="forumflag" title={`${nameOf(cc)}: no faction page in the Reach yet`}>
                <img className="flag" src={flag(cc)} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
                {nameOf(cc)}
              </span>
            )))}
          </div>
          {t.dominant ? (
            <div className="forumdominant" role="group" aria-label="the dominant players in this forum">
              <span className="forumdominanthead smallcaps">The dominant players</span>
              {SECTIONS.map((d) => t.dominant?.[String(d.key)] ? (
                <div key={d.key} className="forumdominantrow">
                  <b>{d.label}</b>
                  <span>{t.dominant[String(d.key)]}</span>
                </div>
              ) : null)}
            </div>
          ) : null}
        </div>
      </div>

      {/* the latest meeting, from the overview: a door to the Meetings view (21 November) */}
      {key === 'apec' ? <ApecLatest href={viewHref(key, 'meetings')} /> : hasMeetings(key) ? <ForumLatest forum={key} href={viewHref(key, 'meetings')} /> : null}
      {/* a newer grouping's brief, sourced (21 November); with no meetings view of its own, it carries its latest meeting */}
      {hasBrief(key) ? <GroupingBrief grouping={key} withLatest={!hasMeetings(key) && key !== 'apec'} /> : null}
      {key === 'unaligned' ? hubSection() : null}
      </>) : null}

      {/* the meetings: APEC's week in Shenzhen, then Gyeongju before it; a forum with none written up says so */}
      {view === 'meetings' ? (key === 'apec' ? <MeetingsWithAgreements grouping={key}><ApecMeetings /></MeetingsWithAgreements> : hasMeetings(key) ? <MeetingsWithAgreements grouping={key}><ForumMeetings forum={key} name={current?.name || key} /></MeetingsWithAgreements> : agreementsOf(key).length ? <MeetingsWithAgreements grouping={key}><div className="lull bay forumlull"><i className="rose" aria-hidden="true" /><b>The meetings are being researched</b><span>Its agreements are read and weighed above; its meetings join the timeline when they are sourced.</span></div></MeetingsWithAgreements> : (
        <div className="lull bay forumlull">
          <i className="rose" aria-hidden="true" />
          <b>No meeting of {current?.name} is written up yet</b>
          <span>When its leaders next meet, the week is drawn here as APEC's Shenzhen week is.</span>
          <a href={viewHref('apec', 'meetings')}>APEC in Shenzhen, 16 to 19 November 2026 →</a>
        </div>
      )) : null}

      {view === 'trade' && (current?.kind === 'trade' || current?.kind === 'alliance') ? (hasDetails(key) ? <GroupingDetails grouping={key} flag={flag} /> : (
        <div className="lull bay forumlull">
          <i className="rose" aria-hidden="true" />
          <b>{THIRD_LABEL[current.kind]} is being researched</b>
          <span>Its sections and its members, each sourced, join this tab when they are read.</span>
        </div>
      )) : null}

      {view === 'trade' && current?.kind !== 'trade' && current?.kind !== 'alliance' ? (<>
      {tradeEmpty ? (
        <div className="lull bay forumlull">
          <i className="rose" aria-hidden="true" />
          <b>{current?.name}&apos;s trade is being researched</b>
          <span>Its chips, models, data centres and energy are read country by country, with sources; they join this tab when they are read.</span>
        </div>
      ) : null}
      {SECTIONS.map((s) => {
        const rows = (t[s.key] as Row[]) || [];
        if (!rows.length) return null;
        const grouped = s.key === 'chips' || s.key === 'models';
        const groups = grouped ? groupRows(rows, s.key as 'chips' | 'models', FACETS) : null;
        const dcTotal = s.key === 'datacentres' ? rows.reduce((n, r) => n + (FACETS.countries[r.cc]?.dc_gw || 0), 0) : 0;
        const count = s.key === 'datacentres'
          ? `${rows.length} factions · ≈ ${dcTotal >= 10 ? Math.round(dcTotal) : dcTotal.toFixed(1)} GW`
          : `${rows.length} factions`;
        const row = (r: Row) => (
          <div key={r.cc} className={`traderow${s.key === 'energy' ? ' energyrow' : ''}`}>
            <img className="flag" src={flag(r.cc)} alt="" loading="lazy" />
            {HAS_PAGE.has(r.cc)
              ? <a className="traderoy" href={`/orbitals/masaq/${encodeURIComponent(r.cc)}/labs`}>{nameOf(r.cc)}</a>
              : <span className="traderoy">{nameOf(r.cc)}</span>}
            <span className="tradenote">
              {r.note}<RowSources src={r.src} />
              {s.key === 'energy' ? <EnergyMix mix={FACETS.countries[r.cc]?.energy} /> : null}
            </span>
            {s.key === 'models' ? (HAS_PAGE.has(r.cc) ? (
              <Tip label={`${nameOf(r.cc)}'s models in the Reach`}><a className="trademodels" href={`/orbitals/masaq/${encodeURIComponent(r.cc)}/models`}>
                {ladder.data ? (modelsIn(r.cc) ? `${modelsIn(r.cc)} in the Reach` : 'none read yet') : '…'}
              </a></Tip>
            ) : <span className="trademodels">none read yet</span>) : s.key === 'datacentres' ? (
              <span className="tradenumber" title="installed data-centre power, generalised">≈ {FACETS.countries[r.cc]?.dc_gw ?? '–'} GW</span>
            ) : null}
          </div>
        );
        return (
          <details key={s.key} className="forumtrade" open>
            <summary className="forumcathead">
              <img className="forumcatart" src={artSrc(`forum-${String(s.key)}`)} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
              <h2 className="band labgroup">
                {s.label} <span className="q">{s.blurb}</span>
                <span className="s">· {count}</span>
              </h2>
              <span className="forumchev" aria-hidden="true">▸</span>
            </summary>
            {groups ? groups.map(([sub, subRows]) => (
              <div key={sub} className="tradegroup">
                <div className="tradesub">{sub} <span>· {subRows.length}</span></div>
                <div className="tradetable">{subRows.map(row)}</div>
              </div>
            )) : (
              <div className="tradetable">{rows.map(row)}</div>
            )}
          </details>
        );
      })}

      {([
        { key: 'rules', label: 'The rules', art: 'forum-rules', blurb: "the rulebook the forum's members apply, and who enforces it" },
        { key: 'tariffs', label: 'The tariffs', art: 'forum-tariffs', blurb: "what the forum's goods pay at its borders, and where the tariff is not the weapon" },
      ] as const).map((sec) => {
        const lines = (t[sec.key] as string[]) || [];
        if (!lines.length) return null;
        return (
          <details key={sec.key} className="forumtrade" open>
            <summary className="forumcathead">
              <img className="forumcatart" src={artSrc(sec.art)} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
              <h2 className="band labgroup">
                {sec.label} <span className="q">{sec.blurb}</span>
                <span className="s">· {lines.length} readings</span>
              </h2>
              <span className="forumchev" aria-hidden="true">▸</span>
            </summary>
            <ul className="rulerows">
              {lines.map((line, i) => <li key={i} className="rulerow">{line}</li>)}
            </ul>
          </details>
        );
      })}

      </>) : null}

      <p className="note labnote">
        The factions, with the contact readings, are at <a href="/orbitals/masaq">the factions →</a>; the press desk is at <a href="/press/desk">the press desk →</a>, the museum is at <a href="/sleeper-service">Sleeper Service →</a>, and the Hub's own orbital is <a href="/orbitals/hub">the Hub →</a>.
      </p>
    </div>
  );
}

export default withErrorBoundary(ForumPage, 'ForumPage');
