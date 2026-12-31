// One house in Masaq' Reach (12 November, Justin: "each lab will have their own page with a description of
// them, their purpose and all their ships"). It answers /labs/<key>; the API is thorp/labs.py payload, the
// same profile the Labs grid draws, plus the foreign registry's fleet for this house.

import { currentClassBook } from '@/lib/recordBook';
import { recordHref } from '@/lib/records';
import { InstrumentPlate } from '@/components/InstrumentPlate';
import { PUBLIC_EDITION } from '@/lib/edition';
import { big } from '@/lib/format';
import { btnCls, cardCls, crumbCls, emptyCls, pillCls } from '@/lib/ui';
import { sectionProps, useApi, useRoute } from '@/lib/useApi';
import { useEffect } from 'react';
import labIndex from '../../data/labs.json';
import LabModels from './LabModels';
import { TabNav } from '../TabNav';
import '@/styles/lab-class.css';
import { Tip } from '@/components/ui/tooltip';

interface FleetShip {
  key: string;
  model: string;
  label: string;
  params: number | null;
  read: boolean;
  chained: boolean;
}

interface LabData {
  key: string;
  name: string;
  short: string;
  site: string;
  country: string;
  country_name: string;
  hq: string;
  founded: string;
  blurb: string;
  description: string;
  purpose: string;
  flagship: string[];
  art: string;
  open: boolean;
  focus: string;
  category: string;
  kind: string;
  funding: {
    government: number; private: number; kind: string; note: string; basis: string;
    rounds: { date: string; round: string; amount: string; valuation: string; investors: string }[];
  };
  fleet: FleetShip[];
  readings: number;
  /** every house the Reach knows, by key and name (the country comes from data/labs.json) */
  labs?: { key: string; name: string }[];
  /** The corpora this house published, catalogued in the Library (thorp/library_sources.py): ROOTS for
   *  BigScience, nothing for almost every house. The row's `publisher_key` names the house on the Library side. */
  library?: { key: string; name: string; holds: string; licence: string; url: string; status: string; publisher: string }[];
  gov?: {
    lobbying: number | null; gov_revenue_pct: number | null; year: number; note: string; basis: string;
  } | null;
  /** Our own house's class (16 November): the Ned Kelly and the records it attempts, from `thorp.labs.class_book`.
   *  It stands on the Models tab where an outside fleet would, since this house's ships are sailed at Demiton. */
  class_book?: {
    class: { name: string; tagline: string; about: string; sizes: { size: string; params: number | null; role: string }[] };
    records: { n: number; id: string; title: string; one_line: string; holder: string; status: 'held' | 'attempt'; status_note: string }[];
  } | null;
}

/** One ship of the house in the Reach, with the two actions a model needs (12 November, Justin: "we should
 *  be able to click on their models and add it to the chat terminal and run experiments on it"): chat hands
 *  the model to the console by name, experiments opens its tests and readings on the competitor page. */

/** "$3.5B" / "€105M" / "A$80M" → an amount and its currency, or null when the cell is blank or not a figure. */
interface Money { n: number; cur: string }
function money(s: string | undefined): Money | null {
  const m = /(A\$|US\$|\$|€|£)\s*([\d.,]+)\s*([KMBT])?/i.exec(s || '');
  if (!m) return null;
  const n = parseFloat(m[2].replace(/,/g, ''));
  if (Number.isNaN(n)) return null;
  const unit = ({ K: 1e3, M: 1e6, B: 1e9, T: 1e12 } as Record<string, number>)[(m[3] || '').toUpperCase()] || 1;
  return { n: n * unit, cur: m[1].replace(/^US/i, '') };
}

/** A row that raised money: not a filing, a sum still being sought, or a government award (the page shows those
 *  rows, but "raised to date" does not add them: Moonshot's "~$3B sought", Ai2's NSF award). */
const raisedRow = (r: { round: string; amount: string }): boolean => !/sought|filing|award|grant|founding/i.test(`${r.round} ${r.amount}`);

function fmtMoney({ n, cur }: Money): string {
  if (n >= 1e12) return `${cur}${parseFloat((n / 1e12).toFixed(2))}T`;
  if (n >= 1e9) return `${cur}${parseFloat((n / 1e9).toFixed(1))}B`;
  if (n >= 1e6) return `${cur}${Math.round(n / 1e6)}M`;
  return `${cur}${Math.round(n / 1e3)}K`;
}

/** The house at a glance (21 November): what a reader came for, before the prose. Everything here is read from
 *  the rows below it, so it cannot disagree with them: the raised total is the sum of the rounds that name an
 *  amount (only when they share one currency: euros and dollars are never added), the valuation is the latest
 *  round that names one. A blank stays out rather than showing as zero. */
function HouseStats({ d }: { d: LabData }) {
  const rounds = d.funding?.rounds || [];
  const counted = rounds.filter(raisedRow).map((r) => ({ r, m: money(r.amount) })).filter((x): x is { r: typeof rounds[number]; m: Money } => x.m != null);
  const oneCurrency = counted.length > 0 && counted.every((x) => x.m.cur === counted[0].m.cur);
  const raised = oneCurrency ? counted.reduce((t, x) => t + x.m.n, 0) : 0;
  const withVal = [...rounds].reverse().find((r) => money(r.valuation) != null);
  const lastRaise = counted[counted.length - 1];
  const stats: { k: string; v: string; sub?: string }[] = [];
  if (raised) stats.push({ k: 'Raised to date', v: fmtMoney({ n: raised, cur: counted[0].m.cur }), sub: `${counted.length} raises` });
  if (withVal) stats.push({ k: 'Last valuation', v: fmtMoney(money(withVal.valuation) as Money), sub: `${withVal.round}, ${withVal.date.slice(0, 4)}` });
  if (lastRaise && counted.length > 1) stats.push({ k: 'Latest round', v: fmtMoney(lastRaise.m), sub: `${lastRaise.r.round}, ${lastRaise.r.date}` });
  if (d.gov?.lobbying) stats.push({ k: `Lobbying ${d.gov.year}`, v: usd(d.gov.lobbying), sub: 'federal, approximate' });
  // a research house with no model of its own has no weights to call open or closed (the same rule as its pill below)
  if (!(d.category === 'research' && !d.flagship.length)) stats.push({ k: 'Weights', v: d.open ? 'Open' : 'Closed', sub: d.focus });
  if (stats.length < 2) return null;
  return (
    <dl className="labstats" aria-label="organisation at a glance">
      {stats.map((x) => (
        <div key={x.k} className="labstat">
          <dt>{x.k}</dt>
          <dd>{x.v}</dd>
          {x.sub ? <span className="s">{x.sub}</span> : null}
        </div>
      ))}
    </dl>
  );
}

/** The other houses of this country (21 November): a house page was a dead end, with the way on only through
 *  the breadcrumb. The country comes from data/labs.json, the same list that makes the routes. */
function Siblings({ d }: { d: LabData }) {
  if (d.category === 'hub') return null;
  const names = new Map((d.labs || []).map((l) => [l.key, l.name]));
  const mates = (labIndex.houses as [string, string][])
    .filter(([cc, key]) => cc === d.country && key !== d.key)
    .map(([, key]) => ({ key, name: names.get(key) || key }));
  if (!mates.length) return null;
  return (
    <nav className="labsiblings" aria-label={`other organisations in ${d.country_name}`}>
      <span className="k">Also in {d.country_name}</span>
      {mates.map((m) => (
        <a key={m.key} className={pillCls('')} href={`/countries/${encodeURIComponent(d.country)}/${encodeURIComponent(m.key)}`}>{m.name}</a>
      ))}
      <a href={`/countries/${encodeURIComponent(d.country)}/labs`}>all of them →</a>
    </nav>
  );
}

/** The funding split: a bar and the numbers, with what the two sides are and the basis. It is an estimate
 *  from public reporting, said so on the page, not an audited cap table. */
function Funding({ f }: { f?: LabData['funding'] }) {
  const fund = f || { government: 0, private: 100, kind: 'private', note: '', basis: '', rounds: [] };
  const gov = Math.max(0, Math.min(100, fund.government));
  const priv = Math.max(0, Math.min(100, fund.private));
  // a bar only where the row is a raise in the table's own currency (euros are not drawn against dollars)
  const cur0 = (fund.rounds || []).map((r) => money(r.amount)).find((m) => m)?.cur;
  const barOf = (r: { round: string; amount: string }): number => {
    const m = money(r.amount);
    return m && m.cur === cur0 && raisedRow(r) ? m.n : 0;
  };
  const biggest = Math.max(0, ...(fund.rounds || []).map(barOf));
  return (
    <>
      <h2 className="mt">Its funding</h2>
      <div className="fundbar" role="img" aria-label={`government ${gov}%, private ${priv}%`}>
        <i className="gov" style={{ width: `${gov}%` }} />
        <i className="priv" style={{ width: `${priv}%` }} />
      </div>
      <div className="fundlegend">
        <span>Government {gov}%</span>
        <span>Private {priv}%</span>
        <span className="s">{fund.kind}</span>
      </div>
      <h3>Funding rounds</h3>
      {(fund.rounds || []).length ? (
        <div className="scroll">
          <table className="fundrounds">
            <thead><tr><th>date</th><th>round</th><th>raised</th><th>valuation</th><th>lead investors</th></tr></thead>
            <tbody>
              {(fund.rounds || []).map((r, i) => (
                <tr key={`${r.date}-${r.round}-${i}`}>
                  <td className="mono">{r.date}</td>
                  <td>{r.round}</td>
                  <td className="num">
                    {r.amount || '—'}
                    {biggest && barOf(r) ? (
                      <i className="roundbar" aria-hidden="true" style={{ width: `${Math.max(3, (barOf(r) / biggest) * 100)}%` }} />
                    ) : null}
                  </td>
                  <td className="num">{r.valuation || '—'}</td>
                  <td className="s">{r.investors || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="note">No disclosed funding rounds.</p>}
      {fund.note ? <p className="note">{fund.note}</p> : null}
      {fund.basis ? <p className="note">{fund.basis}</p> : null}
    </>
  );
}

/** Washington: lobbying spend and the share of revenue from the US government, for the American houses
 *  (12 November, Justin). Figures are approximate public reporting; a blank is "not disclosed", not zero. */
function usd(n: number) {
  return n >= 1e6 ? `$${parseFloat((n / 1e6).toFixed(2))}M` : `$${Math.round(n / 1e3)}K`;
}

function Washington({ g }: { g?: LabData['gov'] }) {
  if (!g) return null;
  return (
    <>
      <h2 className="mt">Washington</h2>
      <div className="labmeta">
        <span className={pillCls(g.lobbying ? 'accent' : '')}>
          Federal lobbying {g.year}: {g.lobbying ? usd(g.lobbying) : 'not found'}
        </span>
        <span className={pillCls(g.gov_revenue_pct != null ? 'accent' : '')}>
          Revenue from the US government: {g.gov_revenue_pct != null ? `~${g.gov_revenue_pct}%` : 'not disclosed'}
        </span>
      </div>
      {g.note ? <p className="note">{g.note}</p> : null}
      {g.basis ? <p className="note">{g.basis}</p> : null}
    </>
  );
}

/** The class our own house is building (16 November): Ned Kelly 100M and the MCP tool-calling record,
 *  trimmed from the record book the leaderboard reads. A model architecture with a page on our decks links to it. */
const CLASS_SHIPS = new Set(['70m', '50m', '0.5B', '100m']); // 21 November: the 1m retired, the 21m folded into the 50m; 18 December 2026: the 400k and 7m retired, Ned Kelly is the 100M

function ClassBook({ b: raw }: { b: NonNullable<LabData['class_book']> }) {
  const b = currentClassBook(raw);
  const held = b.records.filter((r) => r.status === 'held').length;
  return (
    <section className={cardCls(false, 'panel labclass')}>
      <h2>
        Its class <span className="note">{b.class.name}: {held ? 'the record is held' : 'the record is open'}</span>
      </h2>
      <p className="labclass-tag">{b.class.tagline}</p>
      <div className="labclass-sizes">
        {b.class.sizes.map((s) => {
          const body = (
            <>
              <b>{s.size}</b>
              <span className="labclass-params">{s.params == null ? 'params not yet read' : `${s.params.toLocaleString('en-AU')} params`}</span>
              <span className="labclass-role">{s.role}</span>
            </>
          );
          return CLASS_SHIPS.has(s.size) ? (
            <Tip key={s.size} label={`the ${s.size} model`}><a className="labclass-size" href={s.size === '100m' ? '/models/ned-kelly' : '/models'}>{body}</a></Tip>
          ) : (
            <div key={s.size} className="labclass-size planned" title="training run not yet started">{body}</div>
          );
        })}
      </div>
      <h3 className="labclass-h">
        The record it attempts <span className="note">held only when a signed reading passes every check</span>{' '}
        <a href="/models/ned-kelly/leaderboard">the leaderboard →</a>
      </h3>
      <ol className="labclass-records">
        {b.records.map((r) => (
          <li key={r.id}>
            <a href={recordHref(r.id)}>
              <span className="labclass-n">{r.n}</span>
              <span className="labclass-title">{r.title}<span className="labclass-holder">{r.holder}</span></span>
              <span className={pillCls(r.status === 'held' ? 'good' : '')}>{r.status}</span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

function shipCard(s: FleetShip) {  // the console keys a model by its harbour key (phi-4-mini-3-8b-instruct), not the Hub id; the
  // competitor page keys by the Hub id, so the two actions use the different names they need
  const chatKey = s.key;
  const model = s.model || s.key;
  return (
    <div key={s.key} className={cardCls(false, 'card classcard labship')}>
      <InstrumentPlate
        className="cardart"
        variant="model"
        seed={s.key}
        kicker="MODEL · SPEC"
        code={s.params ? big(s.params) : undefined}
        title={s.label}
      />
      <div className="top"><span className="preset">{s.params ? big(s.params) : '–'}</span><span className="nm">{s.label}</span></div>
      <div className="foot">
        <span>{s.read ? 'benchmarked locally' : 'not benchmarked yet'}</span>
        <span className={pillCls(s.chained ? 'good' : '')}>{s.chained ? 'chain-graded' : 'foreign'}</span>
      </div>
      <div className="labshipactions">
        <Tip label={`add ${s.label} to the chat console`}><button
          type="button"
          className={btnCls('outline')}
          onClick={() => window.dispatchEvent(new CustomEvent('thorp:chat', { detail: { model: chatKey } }))}
        >chat</button></Tip>
        <Tip label={`open ${s.label}'s tests and readings`}><a
          className={btnCls('ghost')}
          href={`/leaderboard/competitor/${encodeURIComponent(model)}`}
        >experiments →</a></Tip>
        <a className={btnCls('ghost')} href={`/foreign/${encodeURIComponent(s.key)}`}>readings →</a>
      </div>
    </div>
  );
}

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function LabPage() {
  const route = useRoute();
  const path = (route.split('?')[0].replace(/^#/, '') || '/').replace(/\/+$/, '') || '/';
  const parts = path.split('/').filter(Boolean);
  // Canonical plain addresses: /countries/<cc>/<key> and /open-source/<key> (plus legacy /orbitals/masaq, /orbitals/hub, /masaq, /labs)
  const inCountries = parts[0] === 'countries';
  const inOpenSource = parts[0] === 'open-source';
  const inOrbitals = parts[0] === 'orbitals';
  const inMasaq = inOrbitals && parts[1] === 'masaq';
  const inHub = inOpenSource || (inOrbitals && parts[1] === 'hub');
  const keyIndex = inOpenSource ? 1 : inCountries ? 2 : inHub ? 2 : inMasaq ? 3 : parts[0] === 'masaq' ? 2 : parts[0] === 'labs' ? 1 : -1;
  const key = keyIndex >= 0 && parts[keyIndex] && !['models', 'labs', 'directory', 'countries', 'factions', 'ships', 'embeddings', 'research', 'education', 'startups', 'commercials', 'vendors', 'legal', 'icons'].includes(parts[keyIndex])
    ? decodeURIComponent(parts[keyIndex]) : '';
  const tab = parts[parts.length - 1] === 'models' ? 'models' : 'overview';
  const base = keyIndex >= 0 && key ? '/' + parts.slice(0, keyIndex + 1).join('/') : '';
  const { data: d, error } = useApi<LabData>(key ? `/api/lab?lab=${encodeURIComponent(key)}` : null, 60000);

  useEffect(() => {
    if (!d) return;
    const prev = document.title;
    document.title = `${d.short || d.name} · ${d.country_name} · Nothing Up`;
    let meta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    const made = !meta;
    if (!meta) { meta = document.createElement('meta'); meta.name = 'description'; document.head.appendChild(meta); }
    const before = meta.content;
    meta.content = d.blurb || d.description || '';
    return () => { document.title = prev; if (made) meta?.remove(); else if (meta) meta.content = before; };
  }, [d]);

  // /countries/forum/<key> (and legacy /orbitals/masaq/forum/<key>) belongs to ForumPage, not LabPage
  if ((inCountries && parts[1] === 'forum') || (inMasaq && parts[2] === 'forum')) return null;
  if (!key) return null;
  const fleet = d?.fleet || [];

  return (
    <div {...sectionProps('lab-house')}>
      <h1>
        {d?.category === 'hub'
          ? <a className={crumbCls('back')} href="/open-source">← Open source</a>
          : <a className={crumbCls('back')} href="/countries/directory">← countries</a>}{' '}
        {d?.country ? (
          <img className="flag" src={`/flags/${encodeURIComponent(d.country)}.svg`} alt={d.country_name} title={d.country_name} width={30} height={20} decoding="async" />
        ) : null}{' '}
        {d?.short || key}{' '}
        <span className="q">{d?.blurb || 'AI lab profile'}</span>
      </h1>
      <TabNav
        id="labnav"
        ariaLabel="organisation views"
        items={[
          { key: 'overview', label: 'Overview', href: base, active: tab === 'overview' },
          { key: 'models', label: 'Models', href: `${base}/models`, active: tab === 'models' },
        ]}
      />
      {error ? (
        <div className={emptyCls()}>Could not load organisation: {error}</div>
      ) : !d ? (
        <div className={emptyCls()}>Loading organisation…</div>
      ) : (
        <>
          {tab === 'overview' ? (
            <>
          <HouseStats d={d} />
          <div className="labprofile">
            <InstrumentPlate
              className="labhero"
              variant="lab"
              seed={d.key}
              kicker={d.country ? `${d.country.toUpperCase()} · LAB` : 'LAB · PROFILE'}
              code={d.founded || undefined}
              title={d.short || d.name}
              subtitle={d.focus || undefined}
            />
            <section className={cardCls(false, 'panel')}>
              <h2>{d.short || d.name} <span className="note">{d.country_name} · {d.hq} · since {d.founded}</span></h2>
              <p>{d.description || d.blurb}</p>
              <h2 className="mt">Its purpose</h2>
              <p>{d.purpose || 'Builds and publishes AI models tracked on our public benchmarks.'}</p>
              <Funding f={d.funding} />
              <Washington g={d.gov} />
              <div className="labmeta">
                {d.category === 'research' && !d.flagship.length ? (
                  <span className={pillCls('good')}>public resources</span>
                ) : (
                  <span className={pillCls(d.open ? 'good' : '')}>{d.open ? 'open weights' : 'closed weights'}</span>
                )}
                <span className={pillCls('')}>{d.focus}</span>
                {d.kind ? <span className={pillCls('')}>{d.kind}</span> : null}
                <a href={d.site} target="_blank" rel="noopener">Official website ↗</a>
                {d.readings ? <a href={`/leaderboard/lab/${encodeURIComponent(d.key)}`}>Benchmark results →</a> : <span className="s">no chain readings yet</span>}
                {/* "is this page out of date?" (25 November): the terminal searches the live web and shows a labelled
                    supplement beside the page; it never edits the committed record */}
                <Tip label="ask the terminal to check the live web for what this page may be missing: it searches, then shows a live, unvetted supplement with sources. The record is not changed."><button
                  type="button"
                  className={btnCls('ghost')}
                  onClick={() => window.dispatchEvent(new CustomEvent('thorp:chat', {
                    detail: { ask: `The page about ${d.short || d.name} looks out of date. Use internet.search to find what is new about ${d.short || d.name}, then show it with browser.dom.panel: a short live-check summary and its sources. Do not edit the record.` },
                  }))}
                >is this page out of date?</button></Tip>
              </div>
            </section>
          </div>
          {d.library?.length ? (
            <section className={cardCls(false, 'panel')} id="lab-library">
              <h2>In the Library <span className="note">datasets published by this organisation{PUBLIC_EDITION
                ? '; each links to its card on Hugging Face'
                : ', catalogued in the Nothing Up Library'}</span></h2>
              <div className="cards">
                {d.library.map((s) => (
                  // The Library is Ends of Invention's, so the public edition (lib/edition.ts) cannot link to it: the corpus
                  // card is the one door both editions have.
                  <a key={s.key} className={cardCls(true, 'card labcard')}
                    href={PUBLIC_EDITION ? s.url : `/library/sources#source-${encodeURIComponent(s.key)}`}
                    {...(PUBLIC_EDITION ? { target: '_blank', rel: 'noreferrer' } : {})}>
                    <div className="labhead">
                      <span className="labname">{s.name}</span>
                      <span className={pillCls(s.status === 'gated' ? '' : 'accent')}>{s.status === 'gated' ? 'gated' : s.status}</span>
                    </div>
                    <div className="lababout">{s.holds}</div>
                    <div className="labfoot"><span>published by {s.publisher}</span><span>{PUBLIC_EDITION ? 'its card on the Hub →' : 'the Library’s row →'}</span></div>
                    <div className="labfoot"><span>{s.licence}</span></div>
                  </a>
                ))}
              </div>
            </section>
          ) : null}
          <Siblings d={d} />
            </>
          ) : (
            <>
          {/* our own house shows its class where an outside fleet would stand (16 November): the Ned Kelly
              is built and sailed at Demiton, so it is not a foreign ship in the Reach, but it is this house's */}
          {d.class_book ? <ClassBook b={d.class_book} /> : null}
          {/* its ships open the Models tab (12 November, Justin: "move Its ships section to the Models tab") */}
          <section className={cardCls(false, 'panel')}>
            <h2>
              {d.category === 'research' ? 'Its work' : 'Tracked models'}{' '}
              <span className="note">
                {d.class_book
                  ? `external models tracked for comparison: ${fleet.length}`
                  : `tracked models from this organisation: ${fleet.length}`}
              </span>
            </h2>
            {fleet.length ? (
              <div className="cards">{fleet.map(shipCard)}</div>
            ) : (
              <p className="note">
                {d.class_book
                  ? 'Nothing Up’s own releases live on /models rather than in the external-models directory.'
                  : d.open
                    ? 'No model from this organisation is tracked here yet.'
                    : 'This organisation keeps its weights closed, so models are accessible only through its own API.'}
              </p>
            )}
            <h2 className="mt">
              Notable releases{' '}
              <span className="note">publicly released models on record</span>
            </h2>
            {d.flagship.length ? (
              <ul className="labflagship cards">
                {d.flagship.map((x) => (
                  <li key={x} className={cardCls(false, 'card labflag')}>
                    <span className="nm">{x}</span>
                    <span className={pillCls(d.open ? 'good' : '')}>{d.open ? 'open weights' : 'closed weights'}</span>
                    {d.site ? <a href={d.site} target="_blank" rel="noopener">Official website ↗</a> : null}
                  </li>
                ))}
              </ul>
            ) : <div className="labflagship"><span className="s">no model named yet</span></div>}
            <p className="labmeta">
              <a href="/countries/models">every tracked model →</a>{' '}
              <span className="s">·</span>{' '}
              <a href={d.category === 'hub' ? '/open-source' : '/countries/directory'}>back to all countries →</a>{' '}
              <span className="s">·</span>{' '}
              <a href="/models">our open models →</a>{' '}
              <span className="s">·</span>{' '}
              <a href="/factory">The Factory →</a>
            </p>
          </section>
          <LabModels lab={d.key} ships={fleet} />
          <Siblings d={d} />
            </>
          )}
        </>
      )}
    </div>
  );
}

export default withErrorBoundary(LabPage, 'LabPage');
