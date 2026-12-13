// The Library as wings, collections and editions (26 November, Justin: "a json schema of the library and the wings and
// collections and in the collections the books will change based on ship size"; ships/library/library-v1.json, served
// by /api/wings/library, thorp/library_doc.py). A wing is what a shelf is read for and caps it at 4 passes; a
// collection is a body of text with a land of origin and a language; each collection's latest edition says what each
// ship size reads of it. Drawn on /library/wings above the old wings, for review.
//
// 27 November, the five changes: the page has one heading at its top; what each ship reads is shown for one ship at a
// time (a switch, the largest drawn ship first), a wing a bar with its aim marked and its standing said plainly (on
// aim, over, needs more text); the aims are explained once, not once a ship; and each wing is a card that opens its
// own page (/library/wings/<key>, LibraryWing.tsx), which holds the collection tables this page used to repeat.
import { useEffect, useState } from 'react';
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { ProposalReading, type Proposal } from './LibraryProposal';
import { PUBLIC_EDITION } from '@/lib/edition';
import { WRITERS, shipWriters, wingWriters, type OriginWing } from '@/lib/libraryOrigins';
import {
  buildWingQuery,
  computeRollupStageStats,
  contextOptionsForShip,
  fourBandShares,
  parseContextParam,
  parseModeParam,
  STAGE_LABELS,
  STAGE_WING_AIMS,
  type ContextBins,
  type ContextFilterKey,
  type ContextFilterMode,
  type PackingKind,
  type WingContextRollup,
} from '@/lib/contextStages';
// the wings' own styles (28 November: the page lost them when Wings by question, which imported them, left it)
import '@/styles/wings.css';
import { Tip } from '@/components/ui/tooltip';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible';

interface Selection {
  lists: string[]; passes: number; status: 'drawn' | 'sailed' | 'planned'; books?: number | null; tokens?: number | null;
  sailed_passes?: number | null; voyage?: string | null; by_context?: ContextBins | null; spans_estimated?: boolean;
}
interface Collection {
  key: string; name: string; about: string; origin: string; language: string; sources?: Record<string, number>;
  was_wing?: string; note?: string; above_4x?: { max_passes: number; why: string; said: string }; room?: string;
  packing?: PackingKind;
  edition: number; editions: number; made: string; by_size: Record<string, Selection | null>;
}
interface WingRow { key: string; name: string; aim: string; language: string; cap: number; collections: Collection[]; rooms?: { key: string; name: string; about: string }[] }
interface Plan {
  as_of: string; said: string;
  sizes: Record<string, { key: string; params?: number | null; note?: string; charter?: {
    version: number; name: string; status?: string;
    /** the versions written after it and not yet made current (thorp/library_doc.py _newer_drafts, 9 December) */
    newer?: { version: number; name: string; status: string; note: string }[];
  } }>;
  targets?: Record<string, { shares: Record<string, number> }>;
  /** a size's proposed corpus, for review before anything is drawn (28 November) */
  proposals?: Record<string, Proposal>;
  origins: Record<string, string>; languages: Record<string, string>; wings: WingRow[];
  // target, over and owed are there where Justin has set the size's shares (the document's `targets`), measured on
  // voyage_at_aim: the voyage that keeps the anchor (the largest share) as it is and brings every other wing to its
  // share. owed is the unique text a wing still needs, read at its cap; over is the reading above its share; the
  // anchor's cut_alone is what it must lose if no other wing grows
  reading: Record<string, {
    tokens_read: number; target_said?: string; anchor?: string; voyage_at_aim?: number;
    /** what it reads of each wing's rooms (28 November): wing -> room -> tokens read */
    rooms?: Record<string, Record<string, number>>;
    rooms_by_context?: Record<string, Record<string, WingContextRollup>>;
    by_wing: Record<string, {
      tokens_read: number; share: number | null; tokens?: number; target?: number; over?: number; owed?: number;
      aim_read?: number; cut_alone?: number; by_context?: WingContextRollup;
    }>;
  }>;
}

const tok = (n?: number | null): string =>
  n == null ? '—' : n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : `${n}`;
const pct = (v?: number | null): string => (v == null ? '—' : !v ? '0%' : `${v < 0.01 ? (100 * v).toFixed(2) : (100 * v).toFixed(1)}%`);
const LANG: Record<string, string> = { 'en-AU': 'Australian English', 'en-GB': 'British English', 'en-US': 'American English', en: 'English', code: 'code', xh: 'isiXhosa' };

type Reading = Plan['reading'][string];
type WingReading = Reading['by_wing'][string];

/** a wing's standing against its aim on one ship, said plainly */
function standing(r: WingReading, anchor: boolean): { text: string; kind: 'met' | 'over' | 'owes' } | null {
  if (r.target == null || (r.target === 0 && !r.tokens_read)) return null; // a wing this ship does not aim at
  if (anchor) {
    if (r.cut_alone) return { text: `largest wing · ${tok(r.cut_alone)} over unless others grow`, kind: 'over' };
    // the anchor is held as it is and the others brought to their aims (9 December: English read "on aim" at 38.6%
    // against 45%, which it reaches only once the wings over their aims are trimmed)
    if (r.share != null && r.target != null && r.share < r.target - 0.005) return { text: `held as it is · reaches ${pct(r.target)} when the others meet their aims`, kind: 'met' };
    return { text: 'on aim', kind: 'met' };
  }
  if (r.owed) return { text: `needs ${tok(r.owed)} more text`, kind: 'owes' };
  if (r.over) return { text: `${tok(r.over)} over aim`, kind: 'over' };
  return { text: 'on aim', kind: 'met' };
}

function LibraryPlan() {
  const api = useApi<Plan>('/api/wings/library', 300000);
  const [ship, setShip] = useState<string | null>(null);
  const [ctx, setCtx] = useState<ContextFilterKey>('all');
  const [ctxMode, setCtxMode] = useState<ContextFilterMode>('eligible');
  // the wings opened to their rooms (28 November, Justin: "a dropdown which then shows the breakdown of the
  // subcategories under the wings")
  const [openWings, setOpenWings] = useState<Set<string>>(new Set());
  const toggleWing = (k: string) => setOpenWings((o) => { const n = new Set(o); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  // the ship & context asked for in the address (?ship=70m&ctx=8k), so Factory links open straight onto a stage
  useEffect(() => {
    try {
      const sp = new URLSearchParams(location.search);
      setShip(sp.get('ship'));
      setCtx(parseContextParam(sp.get('ctx')));
      setCtxMode(parseModeParam(sp.get('mode')));
    } catch { /* no address */ }
  }, []);
  if (api.error) return <div className="lull wreck" role="alert"><b>The Library could not be read</b><span>{api.error}</span></div>;
  if (!api.data) return <div className="lull"><b>Reading the Library</b><span className="seam" role="status" aria-label="Loading the Library" /></div>;
  const p = api.data;
  const sizes = Object.keys(p.sizes);
  const drawn = sizes.filter((s) => (p.reading[s]?.tokens_read ?? 0) > 0);
  const proposed = sizes.filter((s) => !drawn.includes(s) && p.proposals?.[s]);
  const ships = sizes.filter((s) => drawn.includes(s) || proposed.includes(s)); // a proposed ship is picked like a drawn one
  const idle = sizes.filter((s) => !drawn.includes(s) && !proposed.includes(s));
  const at = ship && ships.includes(ship) ? ship : drawn[drawn.length - 1];
  const proposal = at && proposed.includes(at) ? p.proposals![at] : null;
  const r = at && !proposal ? p.reading[at] : null;
  const ctxOptions = contextOptionsForShip(at);
  const activeCtx: ContextFilterKey = ctxOptions.includes(ctx) ? ctx : 'all';
  const hasCtxData = Boolean(r && Object.values(r.by_wing).some((bw) => bw.by_context));
  const isFilteredView = activeCtx !== 'all' && hasCtxData;
  // each wing's reading on this ship by who wrote it (item 9 of the 9 December Library audit)
  const writers = Object.fromEntries((at ? (p.wings as unknown as OriginWing[]) : []).map((w) => [w.key, wingWriters(w, at!)]));

  const syncUrl = (nextShip: string | null, nextCtx: ContextFilterKey, nextMode: ContextFilterMode) => {
    try {
      const qs = buildWingQuery(nextShip, nextCtx, nextMode);
      history.replaceState(null, '', `${location.pathname}${qs}${location.hash}`);
    } catch { /* no history */ }
  };
  const pick = (s: string) => {
    setShip(s);
    const nextCtx = contextOptionsForShip(s).includes(ctx) ? ctx : 'all';
    setCtx(nextCtx);
    syncUrl(s, nextCtx, ctxMode);
  };
  const pickCtx = (nextCtx: ContextFilterKey) => {
    setCtx(nextCtx);
    syncUrl(at || ship, nextCtx, ctxMode);
  };
  const pickMode = (nextMode: ContextFilterMode) => {
    setCtxMode(nextMode);
    syncUrl(at || ship, activeCtx, nextMode);
  };

  // Context-filtered totals across wings when activeCtx !== 'all'
  const filteredByWing: Record<string, { read: number; unique: number; spans: number; deferredRead: number }> = {};
  let filteredTotal = 0;
  if (r && activeCtx !== 'all' && hasCtxData) {
    for (const w of p.wings) {
      const st = computeRollupStageStats(r.by_wing[w.key]?.by_context, activeCtx, ctxMode);
      filteredByWing[w.key] = st;
      filteredTotal += st.read;
    }
  }
  const stageAims = activeCtx !== 'all' ? (STAGE_WING_AIMS[activeCtx] ?? p.targets?.[at || '']?.shares) : undefined;
  const linkQs = buildWingQuery(at, activeCtx, ctxMode);

  return (
    <section className="libplan" aria-labelledby="libplan-h">
      <a className="record-back" href="/library">← the Library</a>
      <header className="wing-head">
        <div className="records-kicker smallcaps">Nothing Up · the Library · edition 1, {p.as_of} · for review</div>
        <h1 id="libplan-h" className="inscribed">The wings</h1>
      </header>

      {(r || proposal) && at ? (
        <div className="lp-reading bay pad">
          <div className="lp-readhead">
            <h2 className="inscribed lp-h2">What each ship reads</h2>
            <div className="lp-ships" role="radiogroup" aria-label="Ship"
              onKeyDown={(e) => {
                const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
                if (!step) return;
                e.preventDefault();
                const group = e.currentTarget;
                const next = ships[(ships.indexOf(at) + step + ships.length) % ships.length];
                pick(next);
                requestAnimationFrame(() => (group.querySelector(`[data-ship="${next}"]`) as HTMLElement | null)?.focus());
              }}>
              {ships.map((s) => (
                <button key={s} type="button" role="radio" data-ship={s} aria-checked={s === at} tabIndex={s === at ? 0 : -1}
                  className={s === at ? 'on' : ''} onClick={() => pick(s)}>{s}{proposed.includes(s) ? <span className="lp-proposed"> proposed</span> : null}</button>
              ))}
            </div>
          </div>
          {r ? (
            <div className="lp-ctxbar" aria-label="Filter by context size">
              <div className="lp-ctxgroup" role="radiogroup" aria-label="Context size">
                <span className="lp-ctxlbl smallcaps">Context</span>
                {ctxOptions.map((opt) => (
                  <Tip key={opt} label={STAGE_LABELS[opt].hint}><button
                    type="button"
                    role="radio"
                    aria-checked={activeCtx === opt}
                    className={activeCtx === opt ? 'on' : ''}
                    onClick={() => pickCtx(opt)}
                  >
                    {STAGE_LABELS[opt].label}
                  </button></Tip>
                ))}
              </div>
              {activeCtx !== 'all' ? (
                <div className="lp-ctxmode" role="radiogroup" aria-label="Context filter mode">
                  <Tip label="Stage-eligible: atomic turns ≤ context + chunkable prose (for 8k/16k, contiguous long spans ≥ 4k/8k)"><button type="button" role="radio" aria-checked={ctxMode === 'eligible'} className={ctxMode === 'eligible' ? 'on' : ''}
                    onClick={() => pickMode('eligible')}>Stage-eligible</button></Tip>
                  <Tip label="Strict length bucket: only <eos>-delimited spans strictly inside this token length bracket"><button type="button" role="radio" aria-checked={ctxMode === 'strict'} className={ctxMode === 'strict' ? 'on' : ''}
                    onClick={() => pickMode('strict')}>Strict bucket</button></Tip>
                </div>
              ) : null}
            </div>
          ) : null}
          {proposal ? <ProposalReading p={proposal} wings={p.wings} open={openWings} onToggle={toggleWing} /> : null}
          {r ? (<>
          <p className="lp-sub lp-readline">
            {activeCtx !== 'all' && hasCtxData ? (
              <>
                Filtered to <b>{STAGE_LABELS[activeCtx].label}</b> ({ctxMode === 'eligible' ? STAGE_LABELS[activeCtx].hint : 'strict length bucket'}):{' '}
                the {at} has <b>{tok(filteredTotal)}</b> eligible tokens read ({pct(r.tokens_read ? filteredTotal / r.tokens_read : 0)} of its {tok(r.tokens_read)} total).
              </>
            ) : (
              <>
                {(() => {
                  // the charter the figures come from, said as what it is (9 December: "latest charter, version 29" while
                  // drafts 30-32 sat above it): current, or a draft where none is current, and the drafts waiting after it
                  const ch = p.sizes[at]?.charter;
                  const newer = ch?.newer || [];
                  return (<>
                    {ch
                      ? <>Under its {ch.status === 'current' ? 'current' : ch.status || 'latest'} charter, version {ch.version} ({ch.name}), the {at} reads {tok(r.tokens_read)} tokens</>
                      : <>The {at} reads {tok(r.tokens_read)} tokens</>}, counting each pass, split across the wings like this; the mark on each bar is its aim.
                    {newer.length ? <> {newer.length === 1 ? `Version ${newer[0].version} is` : `Versions ${newer[0].version}–${newer[newer.length - 1].version} are`} written and not yet current{newer[newer.length - 1].note ? ` (${newer[newer.length - 1].note.replace(/\s*\(.*$/, '')})` : ''}; the figures move to it when it is made current.</> : null}
                  </>);
                })()}
                {idle.length ? ` ${idle.join(', ')} ${idle.length > 1 ? 'have' : 'has'} nothing drawn yet.` : ''}
              </>
            )}
          </p>
          {[...proposed, ...idle].filter((s) => p.targets?.[s]).map((s) => (
            <p key={s} className="lp-sub lp-readline">
              The {s} is aimed at {p.wings.filter((w) => p.targets![s].shares[w.key]).map((w) => `${w.name} ${pct(p.targets![s].shares[w.key])}`).join(', ')}.
              {p.sizes[s]?.note ? ` ${p.sizes[s].note[0].toUpperCase()}${p.sizes[s].note.slice(1)}.` : ''}
            </p>
          ))}
          {(() => {
            const all = shipWriters(p.wings as unknown as OriginWing[], at);
            if (!all.total || isFilteredView) return null;
            return (
              <p className="lp-sub lp-readline lp-writers">
                Who wrote it: {WRITERS.filter((k) => all[k.key] > 0).map((k, i) => (
                  <span key={k.key} title={k.name}>{i ? ' · ' : ''}<b>{pct(all[k.key] / all.total)}</b> {k.short}</span>
                ))}. Measured by each collection’s land of origin; the open web mostly records none.
              </p>
            );
          })()}
          <ul className="lp-bars" aria-label={`What the ${at} reads, by wing`}>
            {p.wings.map((w) => {
              const x = r.by_wing[w.key];
              const isFiltered = activeCtx !== 'all' && hasCtxData;
              const fStats = isFiltered ? filteredByWing[w.key] : null;
              const wingRead = isFiltered ? (fStats?.read ?? 0) : (x?.tokens_read ?? 0);
              const denomTotal = isFiltered ? filteredTotal : r.tokens_read;
              const share = denomTotal > 0 ? wingRead / denomTotal : 0;
              const aim = isFiltered ? (stageAims?.[w.key] ?? x?.target) : x?.target;
              let st: { text: string; kind: 'met' | 'over' | 'owes' } | null = null;
              if (isFiltered && aim != null && denomTotal > 0) {
                const aimTokens = aim * denomTotal;
                const diff = wingRead - aimTokens;
                if (wingRead === 0 && aim > 0) {
                  st = { text: `needs ${tok(Math.ceil(aimTokens / w.cap))} ${activeCtx} text`, kind: 'owes' };
                } else if (Math.abs(share - aim) < 0.025) {
                  st = { text: 'on stage aim', kind: 'met' };
                } else if (diff < 0) {
                  st = { text: `needs ${tok(Math.ceil(-diff / w.cap))} more ${activeCtx}`, kind: 'owes' };
                } else {
                  st = { text: `${tok(diff)} over stage aim`, kind: 'over' };
                }
              } else if (x) {
                st = standing(x, w.key === r.anchor);
              }
              const isOpen = openWings.has(w.key);
              const byRoom = r.rooms?.[w.key] || {};
              const byRoomCtx = r.rooms_by_context?.[w.key] || {};
              // its rooms, and the holding shelf where something is read before it is sorted (decision 580)
              const rooms = [...(w.rooms || []), ...(byRoom.unsorted ? [{ key: 'unsorted', name: 'The holding shelf, to sort', about: '' }] : [])];
              return (
                <Collapsible key={w.key} render={<li className="lp-barwrap" />} open={isOpen} onOpenChange={() => toggleWing(w.key)}>
                  <div className="lp-barrow">
                    <span className="lp-barhead">
                      {rooms.length ? (
                        <CollapsibleTrigger className="lp-open" aria-label={`${isOpen ? 'Close' : 'Open'} ${w.name}'s rooms`}>
                          <span aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
                        </CollapsibleTrigger>
                      ) : null}
                      <a className="lp-barname" href={`/library/wings/${w.key}${linkQs}`}>{w.name}</a>
                    </span>
                    <span className="lp-bar" aria-hidden="true">
                      <span className="lp-barfill" style={{ width: `${Math.min(100, 100 * share)}%` }} />
                      {aim ? <i className="lp-baraim" style={{ left: `${Math.min(100, 100 * aim)}%` }} /> : null}
                    </span>
                    <span className="lp-barpct">{denomTotal ? pct(share) : '—'} <span className="lp-sub">{tok(wingRead)}</span></span>
                    <span className="lp-barstand">
                      {aim ? <span className="lp-sub">{isFiltered ? 'stage ' : ''}aim {pct(aim)}</span> : null}
                      {!isFiltered && writers[w.key]?.total ? <span className="lp-sub" title="the share of this wing's reading written in Australia, by its collections' land of origin">{pct(writers[w.key].australia / writers[w.key].total)} Australian-written</span> : null}
                      {st ? <span className={`lp-chip lp-${st.kind}`}>{st.text}</span> : null}
                      {isFiltered && fStats?.deferredRead ? (
                        <span className="lp-sub lp-deferred-note">{tok(fStats.deferredRead)} held for larger ctx</span>
                      ) : null}
                    </span>
                  </div>
                    <CollapsiblePanel render={<ul className="lp-rooms" id={`lp-rooms-${w.key}`} aria-label={`${w.name}'s rooms on the ${at}`} />}>
                      {rooms.map((rm) => {
                        const got = isFiltered
                          ? computeRollupStageStats(byRoomCtx[rm.key], activeCtx, ctxMode).read
                          : (byRoom[rm.key] || 0);
                        return (
                          <li key={rm.key} className="lp-barrow lp-roomrow">
                            <a className="lp-barname lp-roomname" href={`/library/wings/${w.key}/${rm.key}${linkQs}`}>{rm.name}</a>
                            <span className="lp-bar" aria-hidden="true">
                              <span className="lp-barfill" style={{ width: `${denomTotal ? Math.min(100, (100 * got) / denomTotal) : 0}%` }} />
                            </span>
                            <span className="lp-barpct">{got && denomTotal ? pct(got / denomTotal) : '—'} <span className="lp-sub">{got ? tok(got) : 'none read'}</span></span>
                            <span className="lp-barstand"><span className="lp-sub">{wingRead && got ? `${pct(got / wingRead)} of ${w.name}` : ''}</span></span>
                          </li>
                        );
                      })}
                    </CollapsiblePanel>
                </Collapsible>
              );
            })}
          </ul>
          {r.target_said ? (
            <details className="lp-how">
              <summary>How the aims are measured</summary>
              <p>
                A ship's aim is the share of its reading each wing should take. It is measured on the voyage where every
                wing meets its aim and the largest wing ({p.wings.find((w) => w.key === r.anchor)?.name ?? 'the largest'})
                stays as it is: for the {at}, {tok(r.voyage_at_aim)} tokens, against {tok(r.tokens_read)} today. A wing
                below its aim <b>needs more text</b>: the unique text it still lacks, read at most {4} times. A wing above it
                is over by the reading shown. The largest wing shows what it must lose instead if no other wing grows, since
                taking it out also shortens the voyage.
              </p>
              <p className="lp-sub">{r.target_said}</p>
            </details>
          ) : null}
          </>) : null}
        </div>
      ) : null}

      <h2 className="inscribed lp-h2 lp-cardshead">Open a wing</h2>
      <div className="lp-cards" role="list">
        {p.wings.map((w) => {
          const bands = r ? fourBandShares(r.by_wing[w.key]?.by_context?.all) : null;
          return (
            <a key={w.key} className="lp-card bay field" href={`/library/wings/${w.key}${linkQs}`} role="listitem">
              <h3 className="inscribed">{w.name} <span aria-hidden="true">→</span></h3>
              <p>{w.aim}</p>
              {w.rooms?.length ? <p className="lp-cardrooms">{w.rooms.map((rm) => rm.name).join(' · ')}</p> : null}
              {bands && bands.total > 0 ? (
                <div className="lw-ctxstrip" aria-label={`Span length mix for ${w.name}`}
                  title={`≤2k: ${pct(bands.le2k)} · 2k–4k: ${pct(bands.b2k4k)} · 4k–8k: ${pct(bands.b4k8k)} · 8k+: ${pct(bands.ge8k)}`}>
                  <span className="lw-ctx-2k" style={{ flexGrow: bands.le2k }} />
                  <span className="lw-ctx-4k" style={{ flexGrow: bands.b2k4k }} />
                  <span className="lw-ctx-8k" style={{ flexGrow: bands.b4k8k }} />
                  <span className="lw-ctx-16k" style={{ flexGrow: bands.ge8k }} />
                </div>
              ) : null}
              <div className="lp-cardfacts">
                {w.rooms?.length ? <span><b>{w.rooms.length}</b> rooms</span> : null}
                <span><b>{w.collections.length}</b> {w.collections.length === 1 ? 'collection' : 'collections'}</span>
                <span>aims at {LANG[w.language] || w.language}</span>
              </div>
              <div className="lp-cardfacts lp-cardships">
                {[...drawn].reverse().map((s) => <span key={s}>{s} <b>{pct(p.reading[s]?.by_wing[w.key]?.share)}</b></span>)}
                {proposed.map((s) => <span key={s}>{s} <b>aim {pct(p.targets?.[s]?.shares[w.key])}</b></span>)}
              </div>
            </a>
          );
        })}
      </div>
      {/* the working quote behind the document is the dashboard's; a visitor is told what the page is above (9 December) */}
      {PUBLIC_EDITION ? null : <p className="lp-said lp-sub">{p.said}</p>}
    </section>
  );
}

export default withErrorBoundary(LibraryPlan, 'LibraryPlan');
