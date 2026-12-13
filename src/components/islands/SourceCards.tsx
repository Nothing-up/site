// The Library's source cards (20 November, Justin: "a card with a fal image for each [source] with its metrics displayed
// on the card"): the home page's card for each collection the library draws on, its plate, what it holds and a ledger
// of the books and words gathered, the publisher, the licence and the state. The card is not one link (it holds three):
// its heading opens the source's own page (20 November, SourcePage below), the ↗ beside it the collection at its own
// site, and the publisher the house page where there is one.

import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import '@/styles/home.css';
import '@/styles/cardledger.css';
import '@/styles/source-page.css';
import { big, safeHref } from '@/lib/format';
import { artSrc } from '@/scripts/views/helpers';
import ShareBar from './ShareBar';
import { Tip } from '@/components/ui/tooltip';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible';

export interface SourceRow {
  key: string; name: string; holds: string; licence: string; url: string;
  status: string; publisher: string; publisher_key: string; publisher_href: string;
  /** read when the API sends them (thorp/library_sources.py FIELDS, 20 November): how it is reached, the rule that
   *  admits it, and the command that gathers it */
  access?: string; after_rule?: string; how?: string;
  /** the licence's standing for a commercial base, and who made the text (thorp/library_sources.py, 9 December) */
  licence_posture?: string; origin_kind?: string; teacher_model_id?: string | null;
}

/** "3 documents", "1 document" (9 December, the audit's item 4: a count here is of documents, not books: a web page,
 *  a parliament's day or a set of lessons is one each) */
export const docs = (n: number): string => `${n.toLocaleString()} document${n === 1 ? '' : 's'}`;

const LICENCES: { key: string; name: string; title: string }[] = [
  { key: 'commercial_clean', name: 'free for any use', title: 'public domain, CC0 or a licence with no conditions a commercial base must keep' },
  { key: 'commercial_attributed', name: 'commercial, with credit', title: 'a commercial base may use it, crediting the source (CC BY, Apache, MIT and the like)' },
  { key: 'non_commercial', name: 'non-commercial only', title: 'read by the lab, never by a base that is sold' },
  { key: 'unprovenanced', name: 'licence not recorded', title: 'the catalogue holds no licence for it yet' },
];
const WRITTEN: { key: string; name: string; title: string; of: (k?: string) => boolean }[] = [
  { key: 'external', name: 'published sources', title: 'books, pages and records as their publishers released them; a source not marked model-written is counted here', of: (k) => !k || k === 'external' },
  { key: 'distillation', name: 'other models', title: "text another lab's model wrote (Dolma 3's Qwen and QwQ parts) or our traces distilled from one", of: (k) => k === 'distillation' },
  { key: 'teaching', name: 'our teacher models', title: 'lessons a teacher model wrote for the Factory, graded by another', of: (k) => k === 'teaching' },
  { key: 'ours', name: 'our code', title: 'lessons, traces and episodes our code wrote', of: (k) => k === 'internal' || k === 'derived' },
];

/** The publisher and source plates that are drawn (astro.config.mjs ART_PLATES, 9 December): a card asks only for one
 *  of these, so a source with no plate costs no request and no 404. An empty list (a build without it) asks as before. */
const DRAWN: string[] = (import.meta.env.ART_PLATES as unknown as string[] | undefined) || [];
const DRAWN_SET = new Set(DRAWN);
/** The first of `keys` with a plate drawn, or null; every key when the build carries no list. */
export const drawnPlate = (...keys: string[]): string | null => (DRAWN.length ? keys.find((k) => DRAWN_SET.has(k)) ?? null : keys[0] ?? null);

/** A card's plate: the drawn one, or the name set in the plate's place when none is drawn yet. */
function Plate({ keys, name, eager = false }: { keys: string[]; name: string; eager?: boolean }) {
  const key = drawnPlate(...keys);
  if (!key) return <span className="homeart platetext" aria-hidden="true">{name}</span>;
  return <img className="homeart" src={artSrc(key)} alt="" loading={eager ? undefined : 'lazy'} onError={(e) => e.currentTarget.remove()} />;
}

/** A source's own page (20 November, Justin: "each of these sources need their own page"). */
export const sourceHref = (key: string): string => `/library/sources/${encodeURIComponent(key)}`;
type Count = { books: number; words: number };

export const sourceState = (s: SourceRow, books: number): string => {
  if (books) return 'gathered';
  if (s.status === 'gated') return 'gated, not gathered';
  if (s.status === 'admitted') return 'not gathered yet';
  return s.status || 'not gathered';
};

export default function SourceCards({ rows, counts }: { rows: SourceRow[]; counts: Map<string, Count> }) {
  // the gathered first, the most words first; then the ones not fetched yet, in the catalogue's order
  const ordered = [...rows].sort((a, b) => (counts.get(b.key)?.words || 0) - (counts.get(a.key)?.words || 0));
  return (
    <div className="sourcecards">
      {ordered.map((s, i) => {
        const c = counts.get(s.key);
        const state = sourceState(s, c?.books || 0);
        return (
          <article key={s.key} id={`source-${s.key}`} className="homecard bay field sourcecard" data-state={c?.books ? 'gathered' : s.status}>
            <div className="cardface front">
              <div className="homehead">
                <h2><span className="platenum" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <a href={sourceHref(s.key)}>{s.name}</a>
                  {s.url ? <Tip label="at its own site"><a className="srcout" href={safeHref(s.url)} target="_blank" rel="noreferrer" aria-label={`${s.name}, at its own site`}>↗</a></Tip> : null}
                </h2>
              </div>
              <div className="homeplate langplate">
                <Plate keys={[`source-${s.key}`]} name={s.name} />
              </div>
              <div className="homebody">
                <p className="langsum clamp" title={s.holds}>{s.holds || '—'}</p>
                <div className="cardledger">
                  <div className={`cardrow${c ? '' : ' none'}`}>
                    <b>Held here</b><span className="lead" aria-hidden="true" />
                    <span className="val">{c ? <>{docs(c.books)} · {big(c.words)} <i>words</i></> : 'none'}</span>
                  </div>
                  <div className="cardrow">
                    <b>State</b><span className="lead" aria-hidden="true" />
                    <span className={`val srcstate ${c?.books ? 'on' : ''}`}>{state}</span>
                  </div>
                  <div className="cardrow">
                    <b>Publisher</b><span className="lead" aria-hidden="true" />
                    <span className="val">{s.publisher_href ? <a href={s.publisher_href}>{s.publisher} ↗</a> : s.publisher || '—'}</span>
                  </div>
                </div>
                <p className="srclicence clamp" title={s.licence}><b>Licence</b> · {s.licence || '—'}</p>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/** A publisher's address on the page and its plate: the house key where the catalogue has one, else its name. */
/** The house behind a source: "Allen Institute for AI (written by Qwen3)" and "Allen Institute for AI, from NVIDIA's
 *  Nemotron-CC" are one house (9 December: the Sources tab showed the Allen Institute six times); who wrote the text
 *  stays on the source's own card. */
export const publisherBase = (s: SourceRow): string =>
  (s.publisher || s.name).split(/,\s*from\b/)[0].replace(/\s*\((?:[^)]*\bby\b|[^)]*\bsubset\b)[^)]*\)/g, '').trim() || s.name;
export const publisherSlug = (s: SourceRow): string =>
  s.publisher_key || publisherBase(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || s.key;

interface Publisher {
  slug: string; name: string; href: string; rows: SourceRow[];
  books: number; words: number; gathered: number; waiting: number; gated: number; lead: SourceRow;
}

/** The sources gathered under the house that published them, the most words first. A source with no publisher of
 *  its own stands under its own name. */
export function groupPublishers(rows: SourceRow[], counts: Map<string, Count>): Publisher[] {
  const m = new Map<string, Publisher>();
  for (const s of rows) {
    const slug = publisherSlug(s);
    const c = counts.get(s.key);
    const p = m.get(slug) || {
      slug, name: publisherBase(s), href: s.publisher_href, rows: [],
      books: 0, words: 0, gathered: 0, waiting: 0, gated: 0, lead: s,
    };
    p.rows.push(s);
    p.href = p.href || s.publisher_href;
    p.books += c?.books || 0;
    p.words += c?.words || 0;
    if (c?.books) p.gathered += 1;
    else if (s.status === 'gated') p.gated += 1;
    else p.waiting += 1;
    if ((c?.words || 0) > (counts.get(p.lead.key)?.words || 0)) p.lead = s;
    m.set(slug, p);
  }
  return [...m.values()].sort((a, b) => b.words - a.words || b.rows.length - a.rows.length || a.name.localeCompare(b.name));
}

/** The publisher's plate: its own (`publisher-<slug>`) where one is drawn, else the plate of its biggest source, else
 *  its name in the plate's place. */
function PublisherPlate({ p }: { p: Publisher }) {
  return <Plate keys={[`publisher-${p.slug}`, `source-${p.lead.key}`]} name={p.name} />;
}

/** The Sources tab's first view (20 November, Justin: "starts with fal cards for publisher and then on the card has
 *  metrics about their sources which when clicking the publisher expands their sources"): a plated card for each
 *  house, its sources' ledger on the card, and the card opens the house's source cards in a row of their own under
 *  it. A link to /library/sources#source-<key> opens that source's publisher, so the house pages still land.
 *
 *  27 November, the five changes: a bar of where the words come from leads; a box finds a publisher or a source; the
 *  houses with something gathered are the cards, and the ones with nothing gathered yet (not fetched, or gated) are a
 *  fold of short rows after them; the plate is a slim banner (none on a phone); and a house with one source opens that
 *  source's page rather than a second card that says the same. */
export function PublisherCards({ rows, counts }: { rows: SourceRow[]; counts: Map<string, Count> }) {
  const pubs = useMemo(() => groupPublishers(rows, counts), [rows, counts]);
  // every word the library holds, the sources the catalogue does not name included (9 December, the audit's item 4:
  // this bar said 71.92B words while the front page said 73.17B), so the two totals are one
  const total = useMemo(() => { let w = 0; counts.forEach((c) => { w += c.words; }); return Math.max(w, pubs.reduce((a, p) => a + p.words, 0)); }, [pubs, counts]);
  // the same words by licence and by who wrote them (the audit's item 5)
  const byLicence = useMemo(() => LICENCES.map((l) => ({ ...l, value: rows.filter((r) => (r.licence_posture || 'unprovenanced') === l.key).reduce((a, r) => a + (counts.get(r.key)?.words || 0), 0) })), [rows, counts]);
  const byWriter = useMemo(() => WRITTEN.map((w) => ({ key: w.key, name: w.name, title: w.title, value: rows.filter((r) => w.of(r.origin_kind)).reduce((a, r) => a + (counts.get(r.key)?.words || 0), 0) })), [rows, counts]);
  const [q, setQ] = useState('');
  // undefined until the reader chooses: then the address decides (a #source-<key> or #publisher-<slug> fragment)
  const [chosen, setChosen] = useState<string | null | undefined>(undefined);
  const fromHash = (): string | null => {
    if (typeof location === 'undefined') return null;
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith('publisher-')) return h.slice('publisher-'.length);
    if (h.startsWith('source-')) {
      const s = rows.find((r) => r.key === h.slice('source-'.length));
      return s ? publisherSlug(s) : null;
    }
    return null;
  };
  // a link followed on the page (#source-roots) hands the choice back to the address
  useEffect(() => {
    const back = () => setChosen(undefined);
    window.addEventListener('hashchange', back);
    return () => window.removeEventListener('hashchange', back);
  }, []);
  const open = chosen === undefined ? fromHash() : chosen;
  // an address that names a source or publisher is scrolled to once its card is drawn (the house pages link here)
  const landed = useRef(false);
  useEffect(() => {
    if (landed.current || !pubs.length || typeof location === 'undefined') return;
    const h = decodeURIComponent(location.hash.slice(1));
    if (!/^(source|publisher)-/.test(h)) return;
    const el = document.getElementById(h);
    if (!el) return;
    landed.current = true;
    // a scroll asked for while the page is still loading is dropped, so it waits for the load
    const go = () => el.scrollIntoView({ block: 'center' });
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go, { once: true });
  }, [pubs, open]);
  const toggle = (slug: string) => {
    const next = open === slug ? null : slug;
    setChosen(next);
    history.replaceState(null, '', next ? `#publisher-${next}` : location.pathname + location.search);
  };

  // a publisher found by its name, or by any of its sources' names, keys or what they hold
  const needle = q.trim().toLowerCase();
  const hit = (p: Publisher) => !needle || [p.name, p.slug, ...p.rows.flatMap((r) => [r.name, r.key, r.holds])]
    .some((x) => (x || '').toLowerCase().includes(needle));
  const shown = pubs.filter(hit);
  const gathered = shown.filter((p) => p.books > 0);
  const waiting = shown.filter((p) => !p.books);
  const pct = (w: number) => { const f = total ? w / total : 0; return f >= 0.001 ? `${(f * 100).toFixed(f >= 0.1 ? 0 : 1)}%` : '<0.1%'; };

  // the bar: the seven houses with the most words, then the rest as one
  const top = pubs.filter((p) => p.words > 0).slice(0, 7);
  const rest = total - top.reduce((a, p) => a + p.words, 0);

  return (
    <>
      {total ? (
        <figure className="pubshare">
          <figcaption className="s">Where the library's {big(total)} words come from</figcaption>
          <div className="pubbar" role="img" aria-label={top.map((p) => `${p.name} ${pct(p.words)}`).concat(rest > 0 ? [`the rest ${pct(rest)}`] : []).join(', ')}>
            {top.map((p, i) => (
              <Tip key={p.slug} label={`${p.name}: ${pct(p.words)} of words`}><a className={`pubseg pubc${i}`} style={{ flexGrow: p.words }} href={`#publisher-${p.slug}`}
                tabIndex={-1}
                onClick={(e) => { e.preventDefault(); setQ(''); setChosen(p.slug); history.replaceState(null, '', `#publisher-${p.slug}`); requestAnimationFrame(() => document.getElementById(`publisher-${p.slug}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })); }}>
                {total && p.words / total >= 0.08 ? <span>{pct(p.words)}</span> : null}
              </a></Tip>
            ))}
            {rest > 0 ? <span className="pubseg pubcrest" style={{ flexGrow: rest }} title={`the other houses: ${pct(rest)} of words`} /> : null}
          </div>
          <ul className="pubkey">
            {top.map((p, i) => <li key={p.slug}><i className={`pubc${i}`} aria-hidden="true" />{p.name} <b>{pct(p.words)}</b></li>)}
            {rest > 0 ? <li><i className="pubcrest" aria-hidden="true" />the other {pubs.filter((p) => p.words > 0).length - top.length} houses and the uncatalogued <b>{pct(rest)}</b></li> : null}
          </ul>
        </figure>
      ) : null}
      {total ? (
        <>
          <ShareBar caption="The same words by licence: what a base that is sold may read" parts={byLicence} />
          <ShareBar caption="And by who wrote them, as the catalogue records it (a published set may hold model-written text it does not mark yet)" parts={byWriter} />
        </>
      ) : null}

      <div className="pubfind">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="find a publisher or a source" aria-label="find a publisher or a source" />
        <span className="s" aria-live="polite">
          {needle ? `${shown.length} of ${pubs.length} houses` : `${gathered.length} houses with documents here · ${waiting.length} catalogued, nothing gathered yet`}
        </span>
      </div>

      {!shown.length ? <p className="s">No publisher or source matches “{q}”.</p> : null}
      <div className="pubcards">
        {gathered.map((p) => {
          const i = pubs.indexOf(p);
          const on = open === p.slug;
          const one = p.rows.length === 1 ? p.rows[0] : null;
          const share = total ? p.words / total : 0;
          return (
            // ui-sdk's Collapsible (10 December): the name and the foot both open the sources; display: contents keeps the card and its panel in the grid
            <Collapsible key={p.slug} open={on} onOpenChange={() => toggle(p.slug)} style={{ display: 'contents' }}>
              <article id={`publisher-${p.slug}`} className={`homecard bay field pubcard${on ? ' on' : ''}`}
                data-state={p.gathered ? 'gathered' : p.gated ? 'gated' : 'waiting'}>
                <div className="cardface front">
                  <div className="homehead">
                    <h2><span className="platenum" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                      {one ? <a className="pubopen" href={sourceHref(one.key)}>{p.name}</a> : (
                        <CollapsibleTrigger className="pubopen">
                          {p.name}
                        </CollapsibleTrigger>
                      )}
                    </h2>
                  </div>
                  {one ? (
                    <a className="homeplate langplate" href={sourceHref(one.key)} tabIndex={-1} aria-hidden="true"><PublisherPlate p={p} /></a>
                  ) : (
                    <div className="homeplate langplate" aria-hidden="true" onClick={() => toggle(p.slug)}><PublisherPlate p={p} /></div>
                  )}
                  <div className="homebody">
                    <div className="cardledger">
                      <div className="cardrow">
                        <b>{one ? 'Source' : 'Sources'}</b><span className="lead" aria-hidden="true" />
                        <span className="val">{one ? one.name : <>{p.rows.length} <i>collections</i></>}</span>
                      </div>
                      <div className="cardrow">
                        <b>Held here</b><span className="lead" aria-hidden="true" />
                        <span className="val">{docs(p.books)} · {big(p.words)} <i>words</i></span>
                      </div>
                      <div className="cardrow">
                        <b>Share of the library</b><span className="lead" aria-hidden="true" />
                        <span className="val">{(share >= 0.001 ? `${(share * 100).toFixed(share >= 0.1 ? 0 : 1)}%` : '<0.1%') + ' of words'}</span>
                      </div>
                      {p.waiting || p.gated ? (
                        <div className="cardrow">
                          <b>State</b><span className="lead" aria-hidden="true" />
                          <span className="val srcstate on">
                            {[p.gathered && `${p.gathered} gathered`, p.waiting && `${p.waiting} not gathered yet`, p.gated && `${p.gated} gated`].filter(Boolean).join(' · ')}
                          </span>
                        </div>
                      ) : null}
                    </div>
                    <div className="pubfoot">
                      {one ? <a className="pubgo" href={sourceHref(one.key)}>The source’s page →</a> : (
                        <CollapsibleTrigger className="pubgo">
                          {on ? 'Close the sources ▴' : `Open the ${p.rows.length} sources ▾`}
                        </CollapsibleTrigger>
                      )}
                      {p.href ? <a className="pubhouse" href={p.href}>the house ↗</a> : null}
                    </div>
                  </div>
                </div>
              </article>
              <CollapsiblePanel className="pubsources" id={`pubsources-${p.slug}`} role="region" aria-label={`${p.name}: its sources`}>
                <SourceCards rows={p.rows} counts={counts} />
              </CollapsiblePanel>
            </Collapsible>
          );
        })}
      </div>

      {waiting.length ? (
        <details className="pubwaiting" open={!!needle || waiting.some((p) => p.slug === open)}>
          <summary><b>Catalogued, nothing gathered yet</b> <span className="s">{waiting.length} houses: admitted and not fetched, or gated until their terms are accepted</span></summary>
          <ul>
            {waiting.map((p) => (
              <li key={p.slug} id={`publisher-${p.slug}`}>
                <span className="pubwname">{p.name}{p.href ? <a className="pubhouse" href={p.href}> the house ↗</a> : null}</span>
                <span className="pubwsrc">
                  {p.rows.map((r, k) => (
                    <Fragment key={r.key}>{k ? ', ' : ''}<a id={`source-${r.key}`} href={sourceHref(r.key)}>{r.name}</a></Fragment>
                  ))}
                </span>
                <span className={`pubwstate${p.gated ? ' gated' : ''}`}>{p.gated && !p.waiting ? 'gated' : p.gated ? `${p.gated} gated · ${p.waiting} not fetched` : 'not fetched yet'}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </>
  );
}

/** One row of the browse payload (the Library's books): [id, title, author, language, source, kind, voice, year, …,
 *  words at 10]. Only the fields a source's page shows are named. */
type BookRow = (string | number | null)[];

const LANGS: Record<string, string> = { en: 'English', grc: 'Ancient Greek', la: 'Latin', sux: 'Sumerian', de: 'German', it: 'Italian', el: 'Greek', he: 'Hebrew', zh: 'Chinese', pt: 'Portuguese', fr: 'French' };

/** A source's own page, at /library/sources/<key> (20 November, Justin: "each of these sources need their own page"):
 *  its plate and what it holds, the ledger (books, words, share, state, publisher, licence, access, the rule that
 *  admits it and how it is gathered), the field's own finding where one is drawn from it, the publisher's other
 *  sources, and its books, the most words first, each opening in the reader. The tables are the kit's plain ones. */
export function SourcePage({ sourceKey, rows, books, counts, error, discovery, onRead }: {
  sourceKey: string;
  rows?: SourceRow[];
  books: BookRow[];
  counts: Map<string, Count>;
  error?: string | null;
  discovery?: { title: string; finding: string; source: string; href: string };
  onRead: (id: string) => void;
}) {
  const [shown, setShown] = useState(100);
  const s = rows?.find((x) => x.key === sourceKey);
  const mine = useMemo(() => books.filter((b) => b[4] === sourceKey).sort((a, b) => (Number(b[10]) || 0) - (Number(a[10]) || 0)), [books, sourceKey]);
  const total = useMemo(() => { let w = 0; counts.forEach((c) => { w += c.words; }); return w; }, [counts]);
  if (error) return <div className="lull wreck"><span className="rose" aria-hidden="true" /><b>The sources could not be read</b><span>{error}</span></div>;
  if (!rows) return <div className="lull" role="status" aria-label="reading the source"><span className="rose" aria-hidden="true" /><b>Reading the source</b><span className="seam" /></div>;
  if (!s) return (
    <div className="lull"><span className="rose" aria-hidden="true" /><b>No source by that name</b>
      <span>the catalogue has no source “{sourceKey}”. <a href="/library/sources">Every source →</a></span></div>
  );
  const c = counts.get(s.key);
  const state = sourceState(s, c?.books || 0);
  const kin = rows.filter((x) => x.key !== s.key && publisherSlug(x) === publisherSlug(s));
  const ledger: [string, ReactNode][] = [
    ['Held here', c ? <>{docs(c.books)} · {big(c.words)} <i>words</i></> : 'none'],
    ['Words', c ? big(c.words) : '—'],
    ['Share of the library', c && total ? `${(100 * c.words / total).toFixed(c.words / total < 0.01 ? 2 : 1)}%` : '—'],
    ['State', <span className={`srcstate ${c?.books ? 'on' : ''}`}>{state}</span>],
    ['Publisher', s.publisher_href ? <a href={s.publisher_href}>{s.publisher} ↗</a> : s.publisher || '—'],
  ];
  return (
    <div className="srcpage">
      <section className="bay srchead">
        <div className="homeplate srcplate">
          <Plate keys={[`source-${s.key}`]} name={s.name} eager />
        </div>
        <div className="srcwords">
          <p className="smallcaps srckicker"><a href="/library/sources">The sources</a>{s.publisher ? <> · {s.publisher}</> : null}</p>
          <h2 className="inscribed">{s.name}</h2>
          <p className="srcholds">{s.holds || '—'}</p>
          <div className="cardledger">
            {ledger.map(([k, v]) => (
              <div className="cardrow" key={k}><b>{k}</b><span className="lead" aria-hidden="true" /><span className="val">{v}</span></div>
            ))}
          </div>
          {s.url ? <p className="srcwhere"><a href={safeHref(s.url)} target="_blank" rel="noreferrer">{s.name} at its own site ↗</a></p> : null}
        </div>
      </section>

      <section className="panel srcterms" aria-labelledby="srcterms-h">
        <h2 id="srcterms-h">Its terms <span className="note">the licence it comes under, how it is reached, the rule that admits it and how it is gathered</span></h2>
        <dl className="srcdl">
          <div><dt>Licence</dt><dd>{s.licence || '—'}</dd></div>
          {s.access ? <div><dt>Access</dt><dd>{s.access}</dd></div> : null}
          {s.after_rule ? <div><dt>Admitted by</dt><dd>{s.after_rule}</dd></div> : null}
          {s.how ? <div><dt>Gathered with</dt><dd><code>{s.how}</code></dd></div> : null}
        </dl>
      </section>

      {discovery ? (
        <section className="bay pad field srcfinding" aria-labelledby="srcfind-h">
          <p className="smallcaps">In the field</p>
          <h2 id="srcfind-h" className="inscribed">{discovery.title}</h2>
          <p>{discovery.finding}</p>
          <p className="note">{discovery.source} · <a href={discovery.href}>the finding in Discoveries →</a></p>
        </section>
      ) : null}

      {kin.length ? (
        <section className="panel" aria-labelledby="srckin-h">
          <h2 id="srckin-h">Also from {s.publisher} <span className="note">the publisher’s other sources</span></h2>
          <ul className="srckin">
            {kin.map((x) => (
              <li key={x.key}><a href={sourceHref(x.key)}>{x.name}</a> <span className="note">{sourceState(x, counts.get(x.key)?.books || 0)}</span></li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="panel" aria-labelledby="srcbooks-h">
        <h2 id="srcbooks-h">Its books <span className="note">{mine.length ? `${mine.length.toLocaleString()} in the library, the most words first; open one in the reader` : 'none gathered yet'}</span></h2>
        {!books.length ? <div className="seam" role="status" aria-label="reading the books" />
          : !mine.length ? <p className="note">{s.status === 'gated' ? 'Gated: catalogued, and not fetched until its terms are accepted.' : 'Admitted and not fetched yet.'}</p>
          : (
            <>
              <div className="scroll"><table className="selbooks srcbooks">
                <thead><tr><th>title</th><th>author</th><th>language</th><th>year</th><th className="num">words</th></tr></thead>
                <tbody>
                  {mine.slice(0, shown).map((b) => (
                    <tr key={String(b[0])}>
                      <td><a href="#" onClick={(e) => { e.preventDefault(); onRead(String(b[0])); }}>{String(b[1] || b[0])}</a></td>
                      <td>{String(b[2] || '—')}</td>
                      <td>{LANGS[String(b[3])] || String(b[3] || '—')}</td>
                      <td>{b[7] ?? '—'}</td>
                      <td className="num">{(Number(b[10]) || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
              {mine.length > shown ? (
                <p className="note mt">{(mine.length - shown).toLocaleString()} more. <button type="button" className="srcmore" onClick={() => setShown((n) => n + 500)}>Show 500 more</button></p>
              ) : null}
            </>
          )}
      </section>
    </div>
  );
}
