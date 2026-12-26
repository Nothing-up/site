// The Library's Sources tab and individual source detail pages (/library/sources and /library/sources/<key>).
// Publisher-grouped browsing with interactive Licence/Writer/Status filters, Cards/Table toggle, Sort,
// compact multi-source drawers, and provenance badges.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import '@/styles/home.css';
import '@/styles/cardledger.css';
import '@/styles/source-page.css';
import { big, safeHref } from '@/lib/format';
import { PUBLIC_EDITION } from '@/lib/edition';
import { artSrc } from '@/scripts/views/helpers';
import ShareBar from './ShareBar';
import { Tip } from '@/components/ui/tooltip';
import { Select } from '@/components/ui/select';
import { scrollMotion } from '@/lib/pageScroll';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible';

export interface SourceRow {
  key: string; name: string; holds: string; licence: string; url: string;
  status: string; publisher: string; publisher_key: string; publisher_href: string;
  access?: string; after_rule?: string; how?: string; wing?: string;
  licence_posture?: string; origin_kind?: string; teacher_model_id?: string | null;
}

export const docs = (n: number): string => `${n.toLocaleString()} document${n === 1 ? '' : 's'}`;

const LICENCES: { key: string; name: string; short: string; title: string }[] = [
  { key: 'commercial_clean', name: 'free for any use', short: 'Free for any use', title: 'public domain, CC0 or a licence with no conditions a commercial base must keep' },
  { key: 'commercial_attributed', name: 'commercial, with credit', short: 'Commercial + credit', title: 'a commercial base may use it, crediting the source (CC BY, Apache, MIT and the like)' },
  { key: 'non_commercial', name: 'non-commercial only', short: 'Non-commercial', title: 'read by the lab, never by a base that is sold' },
  { key: 'per_book', name: 'set book by book', short: 'Set book by book', title: 'a mixed collection: every book in it carries its own licence, shown beside the book in the Library' },
  { key: 'unprovenanced', name: 'licence not recorded', short: 'Licence unrecorded', title: 'the catalogue holds no licence for it yet' },
];
const LICENCE_BY_KEY = new Map(LICENCES.map((l) => [l.key, l]));

const WRITTEN: { key: string; name: string; short: string; title: string; of: (k?: string) => boolean }[] = [
  { key: 'external', name: 'published sources', short: 'Published', title: 'books, pages and records as their publishers released them; a source not marked model-written is counted here', of: (k) => !k || k === 'external' },
  { key: 'distillation', name: 'other models', short: 'Model-written', title: "text another lab's model wrote (Dolma 3's Qwen and QwQ parts) or our traces distilled from one", of: (k) => k === 'distillation' },
  { key: 'teaching', name: 'our teacher models', short: 'Teacher model', title: 'lessons a teacher model wrote for the Factory, graded by another', of: (k) => k === 'teaching' },
  { key: 'ours', name: 'our code', short: 'Generated code', title: 'lessons, traces and episodes our code wrote', of: (k) => k === 'internal' || k === 'derived' },
];
const WRITTEN_BY_KEY = new Map(WRITTEN.map((w) => [w.key, w]));

const originKeyOf = (origin?: string): string => WRITTEN.find((w) => w.of(origin))?.key || 'external';
/** A source's licence group. The register files a collection of mixed licences as `unprovenanced` because it has no one
 *  licence, though each book in it has its own; its licence text then opens "per book:", and it is not unrecorded. */
export const licenceKeyOf = (s: Pick<SourceRow, 'licence_posture' | 'licence'>): string => {
  if (s.licence_posture && s.licence_posture !== 'unprovenanced' && LICENCE_BY_KEY.has(s.licence_posture)) return s.licence_posture;
  return s.licence?.startsWith('per book:') ? 'per_book' : 'unprovenanced';
};

/** The publisher and source plates that are drawn (astro.config.mjs ART_PLATES). */
const DRAWN: string[] = (import.meta.env.ART_PLATES as unknown as string[] | undefined) || [];
const DRAWN_SET = new Set(DRAWN);
export const drawnPlate = (...keys: string[]): string | null => (DRAWN.length ? keys.find((k) => DRAWN_SET.has(k)) ?? null : null);

/** A card's plate: renders an <img> ONLY when a real plate asset exists (never emits empty <img src="">). */
function Plate({ keys, name, eager = false, fallbackText = true }: { keys: string[]; name: string; eager?: boolean; fallbackText?: boolean }) {
  const key = drawnPlate(...keys);
  if (!key) return fallbackText ? <span className="homeart platetext" aria-hidden="true">{name}</span> : null;
  const src = artSrc(key);
  if (!src) return fallbackText ? <span className="homeart platetext" aria-hidden="true">{name}</span> : null;
  return <img className="homeart" src={src} alt="" width={1024} height={576} loading={eager ? undefined : 'lazy'} decoding="async" onError={(e) => e.currentTarget.remove()} />;
}

export const sourceHref = (key: string): string => `/library/sources/${encodeURIComponent(key)}`;
type Count = { books: number; words: number };

export const sourceState = (s: SourceRow, books: number): string => {
  if (books) return 'gathered';
  if (s.status === 'gated') return 'gated, not gathered';
  if (s.status === 'admitted') return 'not gathered yet';
  return s.status || 'not gathered';
};

export default function SourceCards({ rows, counts }: { rows: SourceRow[]; counts: Map<string, Count> }) {
  const ordered = [...rows].sort((a, b) => (counts.get(b.key)?.words || 0) - (counts.get(a.key)?.words || 0));
  return (
    <div className="sourcecards">
      {ordered.map((s, i) => {
        const c = counts.get(s.key);
        const state = sourceState(s, c?.books || 0);
        const hasArt = !!drawnPlate(`source-${s.key}`);
        return (
          <article key={s.key} id={`source-${s.key}`} className="homecard bay field sourcecard" data-state={c?.books ? 'gathered' : s.status}>
            <div className="cardface front">
              <div className="homehead">
                <h2><span className="platenum" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <a href={sourceHref(s.key)}>{s.name}</a>
                  {s.url ? <Tip label="at its own site"><a className="srcout" href={safeHref(s.url)} target="_blank" rel="noreferrer" aria-label={`${s.name}, at its own site`}>↗</a></Tip> : null}
                </h2>
              </div>
              {hasArt ? (
                <div className="homeplate langplate">
                  <Plate keys={[`source-${s.key}`]} name={s.name} />
                </div>
              ) : null}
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

/** Normalize publisher names so related collections group cleanly under one house (e.g. "(Common Pile)" sets,
 *  "Hugging Face (Transformers.js)", "Google (web.dev)", "Nothing Up (...)", and Ai2 subsets). */
export const publisherBase = (s: SourceRow): string => {
  const raw = (s.publisher || s.name || '').trim();
  if (/\(Common Pile\)\s*$/i.test(raw)) return 'Common Pile';
  if (/^Hugging Face\s*\(/i.test(raw)) return 'Hugging Face';
  if (/^Google(?:\s+AI Edge|\s+Research)?\s*\(/i.test(raw)) return 'Google';
  if (/^Nothing Up\s*\(/i.test(raw)) return 'Nothing Up';
  if (/^Royal commissions/i.test(raw)) return 'Royal Commissions (Commonwealth of Australia)';
  return raw
    .split(/,\s*from\b/)[0]
    .replace(/\s*\((?:[^)]*\bby\b|[^)]*\bsubset\b)[^)]*\)/g, '')
    .trim() || s.name;
};

export const publisherSlug = (s: SourceRow): string =>
  s.publisher_key || publisherBase(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || s.key;

interface Publisher {
  slug: string; name: string; href: string; rows: SourceRow[];
  books: number; words: number; gathered: number; waiting: number; gated: number; lead: SourceRow;
  licences: string[]; origins: string[];
}

export function groupPublishers(rows: SourceRow[], counts: Map<string, Count>): Publisher[] {
  const m = new Map<string, Publisher>();
  for (const s of rows) {
    const slug = publisherSlug(s);
    const c = counts.get(s.key);
    const p = m.get(slug) || {
      slug, name: publisherBase(s), href: s.publisher_href, rows: [],
      books: 0, words: 0, gathered: 0, waiting: 0, gated: 0, lead: s,
      licences: [], origins: [],
    };
    p.rows.push(s);
    p.href = p.href || s.publisher_href;
    p.books += c?.books || 0;
    p.words += c?.words || 0;
    if (c?.books) p.gathered += 1;
    else if (s.status === 'gated') p.gated += 1;
    else p.waiting += 1;
    const lk = licenceKeyOf(s);
    if (!p.licences.includes(lk)) p.licences.push(lk);
    const ok = originKeyOf(s.origin_kind);
    if (!p.origins.includes(ok)) p.origins.push(ok);
    if ((c?.words || 0) > (counts.get(p.lead.key)?.words || 0)) p.lead = s;
    m.set(slug, p);
  }
  return [...m.values()].sort((a, b) => b.words - a.words || b.rows.length - a.rows.length || a.name.localeCompare(b.name));
}

function PublisherPlate({ p }: { p: Publisher }) {
  return <Plate keys={[`publisher-${p.slug}`, `source-${p.lead.key}`]} name={p.name} fallbackText={false} />;
}

/** Compact, scannable source table rendered inside an expanded multi-source publisher drawer. */
function PublisherSourceTable({
  pub,
  counts,
  totalWords,
  onClose,
}: {
  pub: Publisher;
  counts: Map<string, Count>;
  totalWords: number;
  onClose: () => void;
}) {
  const ordered = useMemo(
    () => [...pub.rows].sort((a, b) => (counts.get(b.key)?.words || 0) - (counts.get(a.key)?.words || 0) || a.name.localeCompare(b.name)),
    [pub.rows, counts],
  );
  const pct = (w: number) => {
    const f = totalWords ? w / totalWords : 0;
    return f >= 0.001 ? `${(f * 100).toFixed(f >= 0.1 ? 0 : 1)}%` : '<0.1%';
  };
  return (
    <div className="pubdrawer">
      <div className="pubdrawer-head">
        <div>
          <h3>{pub.name}</h3>
          <span className="s">
            {pub.rows.length} collections · {docs(pub.books)} · {big(pub.words)} words
          </span>
        </div>
        <button type="button" className="pubgo pubdrawer-close" onClick={onClose} aria-label={`Close ${pub.name} sources`}>
          Close ✕
        </button>
      </div>
      <div className="scroll">
        <table className="selbooks pubdrawer-table">
          <thead>
            <tr>
              <th>Collection</th>
              <th>Licence</th>
              <th>Origin</th>
              <th className="num">Documents</th>
              <th className="num">Words</th>
              <th>State</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((s) => {
              const c = counts.get(s.key);
              const lk = LICENCE_BY_KEY.get(licenceKeyOf(s));
              const ok = WRITTEN_BY_KEY.get(originKeyOf(s.origin_kind));
              const state = sourceState(s, c?.books || 0);
              return (
                <tr key={s.key} id={`source-${s.key}`}>
                  <td>
                    <a className="pubdrawer-name" href={sourceHref(s.key)}>{s.name}</a>
                    {s.url ? (
                      <a className="srcout" href={safeHref(s.url)} target="_blank" rel="noreferrer" aria-label={`${s.name} at its own site`}> ↗</a>
                    ) : null}
                    {s.holds ? <div className="pubdrawer-holds">{s.holds}</div> : null}
                  </td>
                  <td>
                    <span className={`pubbadge lic-${licenceKeyOf(s)}`} title={s.licence || lk?.title}>
                      {lk?.short || 'Unrecorded'}
                    </span>
                  </td>
                  <td>
                    <span className={`pubbadge orig-${originKeyOf(s.origin_kind)}`} title={ok?.title}>
                      {ok?.short || 'Published'}
                    </span>
                  </td>
                  <td className="num">{c ? c.books.toLocaleString() : '—'}</td>
                  <td className="num">
                    {c ? <>{big(c.words)} <span className="s">({pct(c.words)})</span></> : '—'}
                  </td>
                  <td>
                    <span className={`srcstate${c?.books ? ' on' : ''}`}>{state}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type StatusTab = 'gathered' | 'waiting' | 'all';
type SortBy = 'words' | 'docs' | 'collections' | 'name';
type ViewMode = 'cards' | 'table';

const PAGE_SIZE = 24;

export function PublisherCards({ rows, counts }: { rows: SourceRow[]; counts: Map<string, Count> }) {
  const pubs = useMemo(() => groupPublishers(rows, counts), [rows, counts]);
  const total = useMemo(() => {
    let w = 0;
    counts.forEach((c) => { w += c.words; });
    return Math.max(w, pubs.reduce((a, p) => a + p.words, 0));
  }, [pubs, counts]);

  const byLicence = useMemo(
    () => LICENCES.map((l) => ({
      key: l.key, name: l.name, title: l.title,
      value: rows.filter((r) => licenceKeyOf(r) === l.key).reduce((a, r) => a + (counts.get(r.key)?.words || 0), 0),
    })),
    [rows, counts],
  );
  const byWriter = useMemo(
    () => WRITTEN.map((w) => ({
      key: w.key, name: w.name, title: w.title,
      value: rows.filter((r) => w.of(r.origin_kind)).reduce((a, r) => a + (counts.get(r.key)?.words || 0), 0),
    })),
    [rows, counts],
  );

  const [q, setQ] = useState('');
  const [statusTab, setStatusTab] = useState<StatusTab>('gathered');
  const [licenceFilter, setLicenceFilter] = useState<string | null>(null);
  const [writerFilter, setWriterFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortBy>('words');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  // Hydration-safe open state: only inspect location.hash inside useEffect (never during SSR/initial render)
  const [open, setOpen] = useState<string | null>(null);

  const landed = useRef(false);
  useEffect(() => {
    const syncHash = () => {
      const h = decodeURIComponent(location.hash.slice(1));
      if (h.startsWith('publisher-')) {
        const slug = h.slice('publisher-'.length);
        setOpen(slug);
        const target = pubs.find((p) => p.slug === slug);
        if (target && !target.books) setStatusTab('all');
      } else if (h.startsWith('source-')) {
        const s = rows.find((r) => r.key === h.slice('source-'.length));
        if (s) {
          const slug = publisherSlug(s);
          setOpen(slug);
          const target = pubs.find((p) => p.slug === slug);
          if (target && !target.books) setStatusTab('all');
        }
      }
      if (!landed.current && /^(source|publisher)-/.test(h)) {
        requestAnimationFrame(() => {
          const el = document.getElementById(h);
          if (el) {
            landed.current = true;
            el.scrollIntoView({ block: 'center' });
          }
        });
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [pubs, rows]);

  const toggle = (slug: string) => {
    const next = open === slug ? null : slug;
    setOpen(next);
    history.replaceState(null, '', next ? `#publisher-${next}` : location.pathname + location.search);
  };

  const needle = q.trim().toLowerCase();
  const hasActiveFilter = !!(needle || licenceFilter || writerFilter);

  // Filter publishers by search, licence posture, and writer/origin
  const matched = useMemo(() => {
    return pubs.filter((p) => {
      if (licenceFilter && !p.rows.some((r) => licenceKeyOf(r) === licenceFilter)) return false;
      if (writerFilter && !p.rows.some((r) => originKeyOf(r.origin_kind) === writerFilter)) return false;
      if (!needle) return true;
      return [
        p.name, p.slug,
        ...p.rows.flatMap((r) => [
          r.name, r.key, r.holds, r.licence,
          LICENCE_BY_KEY.get(licenceKeyOf(r))?.name || '',
          WRITTEN_BY_KEY.get(originKeyOf(r.origin_kind))?.name || '',
        ]),
      ].some((x) => (x || '').toLowerCase().includes(needle));
    });
  }, [pubs, licenceFilter, writerFilter, needle]);

  const gatheredAll = useMemo(() => matched.filter((p) => p.books > 0), [matched]);
  const waitingAll = useMemo(() => matched.filter((p) => !p.books), [matched]);

  const displayed = useMemo(() => {
    const base = statusTab === 'gathered' ? gatheredAll : statusTab === 'waiting' ? waitingAll : matched;
    const arr = [...base];
    if (sortBy === 'docs') arr.sort((a, b) => b.books - a.books || b.words - a.words || a.name.localeCompare(b.name));
    else if (sortBy === 'collections') arr.sort((a, b) => b.rows.length - a.rows.length || b.words - a.words || a.name.localeCompare(b.name));
    else if (sortBy === 'name') arr.sort((a, b) => a.name.localeCompare(b.name));
    else arr.sort((a, b) => b.words - a.words || b.rows.length - a.rows.length || a.name.localeCompare(b.name));
    return arr;
  }, [statusTab, gatheredAll, waitingAll, matched, sortBy]);

  const pct = (w: number) => {
    const f = total ? w / total : 0;
    return f >= 0.001 ? `${(f * 100).toFixed(f >= 0.1 ? 0 : 1)}%` : '<0.1%';
  };

  const top = useMemo(() => pubs.filter((p) => p.words > 0).slice(0, 7), [pubs]);
  const rest = total - top.reduce((a, p) => a + p.words, 0);

  const clearFilters = () => {
    setQ('');
    setLicenceFilter(null);
    setWriterFilter(null);
  };

  const pagedCards = hasActiveFilter ? displayed : displayed.slice(0, visibleLimit);

  return (
    <>
      {total ? (
        <div className="pubcharts">
          <figure className="pubshare">
            <figcaption className="s">Where the library’s {big(total)} words come from · click a top publisher to jump to it</figcaption>
            <div className="pubbar" role="group" aria-label={top.map((p) => `${p.name} ${pct(p.words)}`).concat(rest > 0 ? [`the rest ${pct(rest)}`] : []).join(', ')}>
              {top.map((p, i) => (
                <Tip key={p.slug} label={`${p.name}: ${pct(p.words)} of words`}>
                  <button
                    type="button"
                    className={`pubseg pubseg-btn pubc${i}`}
                    style={{ flexGrow: p.words }}
                    aria-label={`Jump to ${p.name} (${pct(p.words)})`}
                    onClick={() => {
                      clearFilters();
                      setStatusTab('gathered');
                      setOpen(p.slug);
                      history.replaceState(null, '', `#publisher-${p.slug}`);
                      requestAnimationFrame(() => document.getElementById(`publisher-${p.slug}`)?.scrollIntoView({ block: 'center', behavior: scrollMotion() }));
                    }}
                  >
                    {total && p.words / total >= 0.08 ? <span>{pct(p.words)}</span> : null}
                  </button>
                </Tip>
              ))}
              {rest > 0 ? <span className="pubseg pubcrest" style={{ flexGrow: rest }} title={`the other houses: ${pct(rest)} of words`} /> : null}
            </div>
            <ul className="pubkey">
              {top.map((p, i) => (
                <li key={p.slug}>
                  <button
                    type="button"
                    className="pubkey-btn"
                    onClick={() => {
                      clearFilters();
                      setStatusTab('gathered');
                      setOpen(p.slug);
                      history.replaceState(null, '', `#publisher-${p.slug}`);
                      requestAnimationFrame(() => document.getElementById(`publisher-${p.slug}`)?.scrollIntoView({ block: 'center', behavior: scrollMotion() }));
                    }}
                  >
                    <i className={`pubc${i}`} aria-hidden="true" />
                    <span>{p.name}</span>{' '}
                    <b>{pct(p.words)}</b>
                  </button>
                </li>
              ))}
              {rest > 0 ? (
                <li>
                  <i className="pubcrest" aria-hidden="true" />
                  other {pubs.filter((p) => p.words > 0).length - top.length} houses &amp; uncatalogued <b>{pct(rest)}</b>
                </li>
              ) : null}
            </ul>
          </figure>
          <ShareBar
            caption="By licence: what a commercial base may read"
            parts={byLicence}
            activeKey={licenceFilter}
            onSelect={(k) => setLicenceFilter((prev) => (prev === k ? null : k))}
          />
          <ShareBar
            caption="By origin: who wrote the text"
            parts={byWriter}
            activeKey={writerFilter}
            onSelect={(k) => setWriterFilter((prev) => (prev === k ? null : k))}
          />
        </div>
      ) : null}

      <div className="pubtoolbar">
        <div className="pubtoolbar-row">
          <input
            type="search"
            className="pubsearch"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search publisher, source, licence, or topic…"
            aria-label="Search publishers and sources"
          />
          <div className="pubstatus" role="tablist" aria-label="Collection status">
            <button
              type="button"
              role="tab"
              aria-selected={statusTab === 'gathered'}
              className={`pubpill${statusTab === 'gathered' ? ' active' : ''}`}
              onClick={() => setStatusTab('gathered')}
            >
              Gathered <b>{gatheredAll.length}</b>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusTab === 'waiting'}
              className={`pubpill${statusTab === 'waiting' ? ' active' : ''}`}
              onClick={() => setStatusTab('waiting')}
            >
              Catalogued / Gated <b>{waitingAll.length}</b>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusTab === 'all'}
              className={`pubpill${statusTab === 'all' ? ' active' : ''}`}
              onClick={() => setStatusTab('all')}
            >
              All <b>{matched.length}</b>
            </button>
          </div>
          <div className="pubcontrols">
            <label className="pubsort">
              <span className="sr-only">Sort houses</span>
              <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortBy)} aria-label="Sort houses">
                <option value="words">Sort: Most words</option>
                <option value="docs">Sort: Most documents</option>
                <option value="collections">Sort: Most collections</option>
                <option value="name">Sort: A–Z</option>
              </Select>
            </label>
            <div className="pubviewtoggle" role="group" aria-label="View mode">
              <button
                type="button"
                className={`pubpill${viewMode === 'cards' ? ' active' : ''}`}
                aria-pressed={viewMode === 'cards'}
                onClick={() => setViewMode('cards')}
              >
                Cards
              </button>
              <button
                type="button"
                className={`pubpill${viewMode === 'table' ? ' active' : ''}`}
                aria-pressed={viewMode === 'table'}
                onClick={() => setViewMode('table')}
              >
                Table
              </button>
            </div>
          </div>
        </div>

        {hasActiveFilter ? (
          <div className="pubchips" aria-live="polite">
            <span className="s">Showing {displayed.length} matching house{displayed.length === 1 ? '' : 's'}:</span>
            {licenceFilter ? (
              <button type="button" className="pubchip" onClick={() => setLicenceFilter(null)}>
                Licence: {LICENCE_BY_KEY.get(licenceFilter)?.short} ×
              </button>
            ) : null}
            {writerFilter ? (
              <button type="button" className="pubchip" onClick={() => setWriterFilter(null)}>
                Origin: {WRITTEN_BY_KEY.get(writerFilter)?.short} ×
              </button>
            ) : null}
            {needle ? (
              <button type="button" className="pubchip" onClick={() => setQ('')}>
                “{q.trim()}” ×
              </button>
            ) : null}
            <button type="button" className="pubchip clear" onClick={clearFilters}>
              Clear all
            </button>
          </div>
        ) : null}
      </div>

      {!displayed.length ? (
        <div className="lull">
          <b>No publishers match</b>
          <span>
            {hasActiveFilter
              ? <>Try clearing a filter or switching to the All tab. <button type="button" className="srcmore" onClick={() => { clearFilters(); setStatusTab('all'); }}>Reset filters</button></>
              : 'Nothing in this status tab.'}
          </span>
        </div>
      ) : viewMode === 'table' ? (
        <div className="scroll pubtable-wrap">
          <table className="selbooks pubtable">
            <thead>
              <tr>
                <th>#</th>
                <th>Publisher</th>
                <th>Collections</th>
                <th>Licence</th>
                <th>Origin</th>
                <th className="num">Documents</th>
                <th className="num">Words</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((p) => {
                const rank = pubs.indexOf(p) + 1;
                const one = p.rows.length === 1 ? p.rows[0] : null;
                const on = open === p.slug;
                return (
                  <tr key={p.slug} id={`publisher-${p.slug}`} className={on ? 'active' : undefined}>
                    <td className="mono s">{String(rank).padStart(2, '0')}</td>
                    <td>
                      {one ? (
                        <a className="pubdrawer-name" href={sourceHref(one.key)}>{p.name}</a>
                      ) : (
                        <button type="button" className="pubopen pubdrawer-name" onClick={() => toggle(p.slug)}>{p.name}</button>
                      )}
                      {p.href ? <a className="pubhouse" href={p.href}> ↗</a> : null}
                    </td>
                    <td>{p.rows.length === 1 ? (one?.name !== p.name ? one?.name : '1 collection') : `${p.rows.length} collections`}</td>
                    <td>
                      <div className="pubbadges compact">
                        {p.licences.map((lk) => (
                          <span key={lk} className={`pubbadge lic-${lk}`}>{LICENCE_BY_KEY.get(lk)?.short}</span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div className="pubbadges compact">
                        {p.origins.map((ok) => (
                          <span key={ok} className={`pubbadge orig-${ok}`}>{WRITTEN_BY_KEY.get(ok)?.short}</span>
                        ))}
                      </div>
                    </td>
                    <td className="num">{p.books ? p.books.toLocaleString() : '—'}</td>
                    <td className="num">{p.words ? <>{big(p.words)} <span className="s">({pct(p.words)})</span></> : '—'}</td>
                    <td>
                      {one ? (
                        <a className="pubgo" href={sourceHref(one.key)}>Open →</a>
                      ) : (
                        <button type="button" className="pubgo" onClick={() => toggle(p.slug)}>
                          {on ? 'Close ▴' : `${p.rows.length} sources ▾`}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {open && displayed.some((p) => p.slug === open && p.rows.length > 1) ? (
            <div className="pubsources">
              <PublisherSourceTable
                pub={displayed.find((p) => p.slug === open)!}
                counts={counts}
                totalWords={total}
                onClose={() => toggle(open)}
              />
            </div>
          ) : null}
        </div>
      ) : (
        <>
          <div className="pubcards">
            {pagedCards.map((p) => {
              const i = pubs.indexOf(p);
              const on = open === p.slug;
              const one = p.rows.length === 1 ? p.rows[0] : null;
              const share = total ? p.words / total : 0;
              const hasPlate = !!drawnPlate(`publisher-${p.slug}`, `source-${p.lead.key}`);
              const sameSingleTitle = !!one && one.name.trim().toLowerCase() === p.name.trim().toLowerCase();
              return (
                <Collapsible key={p.slug} open={on} onOpenChange={() => toggle(p.slug)} style={{ display: 'contents' }}>
                  <article
                    id={`publisher-${p.slug}`}
                    className={`homecard bay field pubcard${on ? ' on' : ''}`}
                    data-state={p.gathered ? 'gathered' : p.gated ? 'gated' : 'waiting'}
                  >
                    <div className="cardface front">
                      <div className="homehead">
                        <h2>
                          <span className="platenum" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                          {one ? (
                            <a className="pubopen" href={sourceHref(one.key)}>{p.name}</a>
                          ) : (
                            <CollapsibleTrigger className="pubopen">{p.name}</CollapsibleTrigger>
                          )}
                        </h2>
                      </div>
                      {hasPlate ? (
                        one ? (
                          <a className="homeplate langplate" href={sourceHref(one.key)} tabIndex={-1} aria-hidden="true">
                            <PublisherPlate p={p} />
                          </a>
                        ) : (
                          <div className="homeplate langplate" aria-hidden="true" onClick={() => toggle(p.slug)}>
                            <PublisherPlate p={p} />
                          </div>
                        )
                      ) : null}
                      <div className="homebody">
                        {one && one.holds ? (
                          <p className="pubdesc clamp" title={one.holds}>{one.holds}</p>
                        ) : null}
                        <div className="pubbadges">
                          {p.licences.map((lk) => (
                            <span key={lk} className={`pubbadge lic-${lk}`} title={LICENCE_BY_KEY.get(lk)?.title}>
                              {LICENCE_BY_KEY.get(lk)?.short}
                            </span>
                          ))}
                          {p.origins.filter((ok) => ok !== 'external').map((ok) => (
                            <span key={ok} className={`pubbadge orig-${ok}`} title={WRITTEN_BY_KEY.get(ok)?.title}>
                              {WRITTEN_BY_KEY.get(ok)?.short}
                            </span>
                          ))}
                        </div>
                        <div className="cardledger">
                          {!sameSingleTitle ? (
                            <div className="cardrow">
                              <b>{one ? 'Collection' : 'Collections'}</b>
                              <span className="lead" aria-hidden="true" />
                              <span className="val">{one ? one.name : <>{p.rows.length} <i>sets</i></>}</span>
                            </div>
                          ) : null}
                          <div className="cardrow">
                            <b>Held here</b>
                            <span className="lead" aria-hidden="true" />
                            <span className="val">
                              {p.books ? (
                                <><span className="nowrap">{docs(p.books)}</span> · <span className="nowrap">{big(p.words)} <i>words</i></span></>
                              ) : (
                                <span className={`srcstate${p.gated ? ' gated' : ''}`}>{p.gated ? 'gated' : 'not fetched yet'}</span>
                              )}
                            </span>
                          </div>
                          {p.words > 0 ? (
                            <div className="cardrow">
                              <b>Library share</b>
                              <span className="lead" aria-hidden="true" />
                              <span className="val nowrap">
                                {share >= 0.001 ? `${(share * 100).toFixed(share >= 0.1 ? 0 : 1)}%` : '<0.1%'} of words
                              </span>
                            </div>
                          ) : null}
                          {p.gathered > 0 && (p.waiting > 0 || p.gated > 0) ? (
                            <div className="cardrow">
                              <b>Status</b>
                              <span className="lead" aria-hidden="true" />
                              <span className="val srcstate on">
                                {[p.gathered && `${p.gathered} gathered`, p.waiting && `${p.waiting} pending`, p.gated && `${p.gated} gated`].filter(Boolean).join(' · ')}
                              </span>
                            </div>
                          ) : null}
                        </div>
                        <div className="pubfoot">
                          {one ? (
                            <a className="pubgo" href={sourceHref(one.key)}>View source →</a>
                          ) : (
                            <CollapsibleTrigger className="pubgo">
                              {on ? 'Close sources ▴' : `View ${p.rows.length} sources ▾`}
                            </CollapsibleTrigger>
                          )}
                          {p.href ? <a className="pubhouse" href={p.href}>House ↗</a> : null}
                        </div>
                      </div>
                    </div>
                  </article>
                  {!one ? (
                    <CollapsiblePanel className="pubsources" id={`pubsources-${p.slug}`} role="region" aria-label={`${p.name}: its sources`}>
                      <PublisherSourceTable pub={p} counts={counts} totalWords={total} onClose={() => toggle(p.slug)} />
                    </CollapsiblePanel>
                  ) : null}
                </Collapsible>
              );
            })}
          </div>
          {!hasActiveFilter && displayed.length > visibleLimit ? (
            <div className="pubmore">
              <span className="s">Showing {pagedCards.length} of {displayed.length} houses</span>
              <button type="button" className="pubgo" onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}>
                Show {Math.min(PAGE_SIZE, displayed.length - visibleLimit)} more
              </button>
              <button type="button" className="pubgo" onClick={() => setVisibleLimit(displayed.length)}>
                Show all {displayed.length}
              </button>
            </div>
          ) : null}
        </>
      )}
    </>
  );
}

type BookRow = (string | number | null)[];

const LANGS: Record<string, string> = {
  en: 'English', grc: 'Ancient Greek', la: 'Latin', sux: 'Sumerian', de: 'German',
  it: 'Italian', el: 'Greek', he: 'Hebrew', zh: 'Chinese', pt: 'Portuguese', fr: 'French',
};

export function SourcePage({
  sourceKey,
  rows,
  books,
  counts,
  countsLoading = false,
  booksLoading = false,
  totalBooks,
  loadingMore = false,
  onLoadMore,
  error,
  discovery,
  onRead,
}: {
  sourceKey: string;
  rows?: SourceRow[];
  books: BookRow[];
  counts: Map<string, Count>;
  countsLoading?: boolean;
  booksLoading?: boolean;
  totalBooks?: number;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  error?: string | null;
  discovery?: { title: string; finding: string; source: string; href: string };
  onRead: (id: string) => void;
}) {
  const [shown, setShown] = useState(100);
  const s = rows?.find((x) => x.key === sourceKey);
  const mine = useMemo(
    () => books.filter((b) => b[4] === sourceKey).sort((a, b) => (Number(b[10]) || 0) - (Number(a[10]) || 0)),
    [books, sourceKey],
  );
  const effectiveTotal = Math.max(mine.length, totalBooks ?? 0);
  const hasMoreServer = !!(onLoadMore && totalBooks !== undefined && mine.length < totalBooks);
  const shownCount = onLoadMore ? mine.length : Math.min(mine.length, shown);
  const remaining = effectiveTotal - shownCount;
  const total = useMemo(() => { let w = 0; counts.forEach((c) => { w += c.words; }); return w; }, [counts]);

  // Update page title cleanly once the source row loads, and honor ?read=<doc_id> deep links
  useEffect(() => {
    if (s) document.title = `${s.name} — Sources — Nothing Up`;
  }, [s]);
  useEffect(() => {
    if (typeof location === 'undefined') return;
    const readId = new URLSearchParams(location.search).get('read');
    if (readId) onRead(readId);
  }, [sourceKey]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <div className="lull wreck"><span className="rose" aria-hidden="true" /><b>The sources could not be read</b><span>{error}</span></div>;
  if (!rows) return <div className="lull" role="status" aria-label="reading the source"><span className="rose" aria-hidden="true" /><b>Reading the source</b><span className="seam" /></div>;
  if (!s) return (
    <div className="lull"><span className="rose" aria-hidden="true" /><b>No source by that name</b>
      <span>the catalogue has no source “{sourceKey}”. <a href="/library/sources">Every source →</a></span></div>
  );

  const c = counts.get(s.key);
  const state = countsLoading ? 'loading…' : sourceState(s, c?.books || 0);
  const lk = LICENCE_BY_KEY.get(licenceKeyOf(s));
  const ok = WRITTEN_BY_KEY.get(originKeyOf(s.origin_kind));
  const kin = rows.filter((x) => x.key !== s.key && publisherSlug(x) === publisherSlug(s));
  const hasPlate = !!drawnPlate(`source-${s.key}`);

  const ledger: [string, ReactNode][] = [
    [
      'Held here',
      countsLoading
        ? <span className="s">loading…</span>
        : c
          ? <><span className="nowrap">{docs(c.books)}</span> · <span className="nowrap">{big(c.words)} <i>words</i></span></>
          : 'none',
    ],
    [
      'Share of the library',
      countsLoading
        ? <span className="s">loading…</span>
        : c && total
          ? `${(100 * c.words / total).toFixed(c.words / total < 0.01 ? 2 : 1)}%`
          : '—',
    ],
    ['State', <span className={`srcstate ${c?.books ? 'on' : ''}`}>{state}</span>],
    ['Licence posture', <span className={`pubbadge lic-${licenceKeyOf(s)}`}>{lk?.short || 'Unrecorded'}</span>],
    ['Origin', <span className={`pubbadge orig-${originKeyOf(s.origin_kind)}`}>{ok?.short || 'Published'}</span>],
    ['Publisher', s.publisher_href ? <a href={s.publisher_href}>{publisherBase(s)} ↗</a> : publisherBase(s) || '—'],
  ];

  return (
    <div className="srcpage">
      <section className={`bay srchead${hasPlate ? '' : ' noplate'}`}>
        {hasPlate ? (
          <div className="homeplate srcplate">
            <Plate keys={[`source-${s.key}`]} name={s.name} eager />
          </div>
        ) : null}
        <div className="srcwords">
          <p className="smallcaps srckicker">
            <a href="/library/sources">← All sources</a>
            {s.publisher ? <> · {publisherBase(s)}</> : null}
          </p>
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
        <h2 id="srcterms-h">Terms &amp; provenance <span className="note">the licence, access method, and admission rule</span></h2>
        <dl className="srcdl">
          <div><dt>Licence</dt><dd>{s.licence || '—'}</dd></div>
          {s.access ? <div><dt>Access</dt><dd>{s.access}</dd></div> : null}
          {s.after_rule ? <div><dt>Admitted by</dt><dd>{s.after_rule}</dd></div> : null}
          {!PUBLIC_EDITION && s.how ? <div><dt>Gathered with</dt><dd><code>{s.how}</code></dd></div> : null}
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
          <h2 id="srckin-h">Also from {publisherBase(s)} <span className="note">{kin.length} other collection{kin.length === 1 ? '' : 's'}</span></h2>
          <ul className="srckin">
            {kin.map((x) => (
              <li key={x.key}>
                <a href={sourceHref(x.key)}>{x.name}</a>{' '}
                <span className="note">{countsLoading ? '' : sourceState(x, counts.get(x.key)?.books || 0)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="panel" aria-labelledby="srcbooks-h">
        <h2 id="srcbooks-h">
          Documents{' '}
          <span className="note">
            {booksLoading
              ? 'loading catalogue…'
              : mine.length
                ? `${effectiveTotal.toLocaleString()} document${effectiveTotal === 1 ? '' : 's'}, largest first; click any title to open the reader`
                : c?.books
                  ? `${docs(c.books)} held in the cloud corpus (large corpus shards are browsed by room in Wings)`
                  : 'none gathered yet'}
          </span>
        </h2>
        {booksLoading ? (
          <div className="seam" role="status" aria-label="loading documents" />
        ) : !mine.length ? (
          <p className="note">
            {c?.books
              ? <>This collection holds {docs(c.books)} ({big(c.words)} words) in the corpus. Browse placed documents by subject in <a href="/library">Library Wings →</a>.</>
              : s.status === 'gated'
                ? 'Gated: catalogued without being fetched until its terms are accepted.'
                : 'Catalogued and awaiting fetch.'}
          </p>
        ) : (
          <>
            <div className="scroll">
              <table className="selbooks srcbooks">
                <thead><tr><th>Title</th><th>Author</th><th>Language</th><th>Year</th><th className="num">Words</th></tr></thead>
                <tbody>
                  {mine.slice(0, shownCount).map((b) => {
                    const id = String(b[0]);
                    return (
                      <tr key={id}>
                        <td>
                          <a href={`?read=${encodeURIComponent(id)}`} onClick={(e) => { e.preventDefault(); onRead(id); }}>
                            {String(b[1] || id)}
                          </a>
                        </td>
                        <td>{String(b[2] || '—')}</td>
                        <td>{LANGS[String(b[3])] || String(b[3] || '—')}</td>
                        <td>{b[7] ?? '—'}</td>
                        <td className="num">{(Number(b[10]) || 0).toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {remaining > 0 ? (
              <p className="note mt">
                {remaining.toLocaleString()} more.{' '}
                {hasMoreServer ? (
                  <button type="button" className="srcmore" disabled={loadingMore} onClick={onLoadMore}>
                    {loadingMore ? 'Loading…' : `Show ${Math.min(100, remaining)} more`}
                  </button>
                ) : (
                  <button type="button" className="srcmore" onClick={() => setShown((n) => n + 500)}>Show 500 more</button>
                )}
              </p>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
