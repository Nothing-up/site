// A shelf of passports (20 November): one size's voyages' passports, drawn with the standard element (Passport.tsx),
// with a count of what they say at the head. Used on a size's Overview tab and under the leaderboard's Australian record.

import { useMemo, useState } from 'react';
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from '@ui-sdk/react/slider';
import { useApi } from '@/lib/useApi';
import { emptyCls } from '@/lib/ui';
import { sourceName } from '@/lib/sources';
import Passport, { type PassportView } from './Passport';

export interface PassportsData { preset: string; passports: PassportView[] }

/** What a size's passports say, counted: how many, and how many read one source only (and which). */
export function passportCounts(ps: PassportView[]): { n: number; single: number; australian: number; sources: string[] } {
  const one = ps.filter((p) => p.claim.single_source && !p.claim.unprovenanced);
  return {
    n: ps.length, single: one.length, australian: ps.filter((p) => p.claim.australian).length,
    sources: [...new Set(one.flatMap((p) => p.claim.sources))],
  };
}

export default function PassportShelf({ preset, limit = 6, onlySingle = false, compact = false, heading = true, data }: {
  preset: string; limit?: number; onlySingle?: boolean; compact?: boolean; heading?: boolean; data?: PassportsData | null;
}) {
  const api = useApi<PassportsData>(data ? null : `/api/passports?preset=${encodeURIComponent(preset)}`, 120000);
  const [single, setSingle] = useState(onlySingle);
  const [australian, setAustralian] = useState(false);
  const [all, setAll] = useState(false);
  // how Australian, at least (21 November, Justin: "make filters for the passports, a dragger for how australian it
  // is"): the share of what the voyage read that is by Australian authors or Australia's own record
  const [minAu, setMinAu] = useState(0);
  // the order (21 November, Justin: "needs to include date sailed ordering"): the newest sailing first by default
  const [order, setOrder] = useState<'newest' | 'oldest' | 'australian'>('newest');
  const ps = data?.passports || api.data?.passports || [];
  const counts = useMemo(() => passportCounts(ps), [ps]);
  const auOf = (p: PassportView): number | null => p.training.australian?.percent ?? null;
  // the dragger runs to the most Australian passport on the shelf (rounded up), on a square-root scale: most shelves
  // sit between 0 and 15% with one Australian-only voyage at 100, and a straight scale would give the crowd a sliver
  const auMax = useMemo(() => Math.max(1, Math.ceil(Math.max(0, ...ps.map((p) => auOf(p) ?? 0)))), [ps]);
  const toPos = (v: number): number => Math.round(1000 * Math.sqrt(Math.min(v, auMax) / auMax));
  const toPct = (pos: number): number => Math.round(10 * auMax * (pos / 1000) ** 2) / 10;
  const proved = (p: PassportView): boolean => p.claim.single_source && !p.claim.unprovenanced;
  // the voyages that read one provenanced source come first; each group keeps the API's newest-first order.
  // `australian` narrows to the passports whose whole corpus names Australia — the claim record 2 waits on.
  const base = australian ? ps.filter((p) => p.claim.australian)
    : single ? ps.filter(proved)
      : [...ps].sort((a, b) => Number(proved(b)) - Number(proved(a)));
  // with the dragger off zero, only passports at or above it; then the chosen order
  const sailed = (p: PassportView): number => Date.parse(p.started || p.finished || p.created_at) || 0;
  const shown = (minAu > 0 ? base.filter((p) => (auOf(p) ?? -1) >= minAu) : [...base]).sort((a, b) =>
    order === 'australian' ? (auOf(b) ?? 0) - (auOf(a) ?? 0)
      : order === 'oldest' ? sailed(a) - sailed(b) : sailed(b) - sailed(a));
  const cut = all ? shown : shown.slice(0, limit);
  return (
    <section className="passportshelf" id="passports">
      {heading ? (
        <h2>Passports <span className="note">each voyage that ended holds one: the corpus it read, the register it was loaded from, its weights and its character, sealed</span></h2>
      ) : null}
      {api.error && !data ? <div className={emptyCls()}>the passports could not be read: {api.error}</div>
        : !ps.length && !data && !api.data ? <div className={emptyCls()}>reading the register of voyages…</div>
        : !ps.length ? <div className={emptyCls()}>no voyage of this size holds a passport yet.</div>
        : (
          <>
            <div className="pp-summary">
              <span><b>{counts.n}</b> passports</span>
              <span><b>{counts.single}</b> read one source only{counts.sources.length ? <> ({counts.sources.map(sourceName).join(', ')})</> : null}</span>
              <span><b>{counts.australian}</b> Australian-only</span>
              <button type="button" className={`selchip${single ? ' on' : ''}`} onClick={() => { setSingle(!single); setAustralian(false); }} aria-pressed={single}>one source only</button>
              <button type="button" className={`selchip${australian ? ' on' : ''}`} onClick={() => { setAustralian(!australian); setSingle(false); }} aria-pressed={australian}>show Australian only</button>
            </div>
            <div className="pp-filters">
              <label className="pp-aufilter">
                <span className="pp-filterhead smallcaps">How Australian, at least</span>
                <span className="pp-aurange">
                  <Slider
                    className="uislider"
                    aria-label="Minimum Australian corpus share"
                    min={0}
                    max={1000}
                    step={1}
                    thumbAlignment="edge"
                    value={toPos(minAu)}
                    onValueChange={(v) => setMinAu(toPct(Array.isArray(v) ? v[0] : v))}
                  >
                    <SliderControl className="uislider-control">
                      <SliderTrack className="uislider-track">
                        <SliderIndicator className="uislider-fill" />
                        <SliderThumb
                          className="uislider-thumb"
                          aria-label="Minimum Australian corpus share"
                          aria-valuetext={`${minAu.toFixed(1)}% Australian or more`}
                        />
                      </SliderTrack>
                    </SliderControl>
                  </Slider>
                  <span className="pp-auticks" aria-hidden="true">
                    {ps.map((p) => auOf(p)).filter((v): v is number => v != null).map((v, i) => (
                      <i key={i} style={{ left: `${toPos(v) / 10}%` }} className={v >= minAu ? 'in' : ''} />
                    ))}
                  </span>
                </span>
                <span className="pp-auval"><b>{minAu.toFixed(1)}%</b> · {shown.length} of {base.length} shown</span>
              </label>
              {minAu > 0 ? <button type="button" className="selchip" onClick={() => setMinAu(0)}>clear</button> : null}
              <div className="pp-order" role="group" aria-label="the order of the passports">
                <span className="pp-filterhead smallcaps">Order</span>
                {([['newest', 'newest sailed'], ['oldest', 'oldest sailed'], ['australian', 'most Australian']] as const).map(([k, label]) => (
                  <button key={k} type="button" className={`selchip${order === k ? ' on' : ''}`} aria-pressed={order === k} onClick={() => setOrder(k)}>{label}</button>
                ))}
              </div>
            </div>
            {cut.length ? (
              <div className="pp-shelf">{cut.map((p) => <Passport key={p.run_id} p={p} compact={compact} />)}</div>
            ) : (
              <div className={emptyCls()}>
                {minAu > 0
                  ? `no passport here reads ${minAu.toFixed(1)}% Australian or more.`
                  : australian
                    ? 'no voyage of this size has emitted an Australian-only passport yet: the nation field is the proof record 2 waits on.'
                    : 'no voyage of this size holds a passport yet.'}
              </div>
            )}
            {shown.length > limit ? (
              <button type="button" className="selchip" onClick={() => setAll(!all)}>{all ? 'show fewer' : `show all ${shown.length}`}</button>
            ) : null}
          </>
        )}
    </section>
  );
}
