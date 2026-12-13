// What the ships read now (9 December, the Library audit's item 2): the Books tab led with 34 "training libraries",
// most of them early working lists no voyage had read, while what a ship reads is its current charter's selections
// from the wings. This leads the tab with that: one ship at a time (the largest drawn first), its tokens read under its
// current charter, who wrote them, and each wing's share and best-read collections, each wing opening its own page.
// The figures are the Library document's (/api/wings/library, the same read as /library/wings).

import { useState } from 'react';
import { useApi } from '@/lib/useApi';
import { cardCls, emptyCls } from '@/lib/ui';
import { WRITERS, readOf, shipWriters, wingWriters, type OriginWing } from '@/lib/libraryOrigins';
import ShareBar from './ShareBar';

interface Sel { tokens?: number | null; passes?: number; charter_read?: number; charter_tokens?: number; charter_books?: number; books?: number | null }
interface Col { key: string; name: string; origin: string; by_size: Record<string, Sel | null> }
interface Wing { key: string; name: string; aim: string; collections: Col[] }
interface Doc {
  sizes: Record<string, { charter?: { version: number; name: string; status?: string; newer?: { version: number }[] } }>;
  wings: Wing[];
  reading: Record<string, { tokens_read: number; by_wing: Record<string, { tokens_read: number; share: number | null; tokens?: number; target?: number }> }>;
}

const tok = (n?: number | null): string =>
  n == null ? '—' : n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(0)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : `${n}`;
const pct = (v?: number | null): string => (v == null ? '—' : !v ? '0%' : `${v < 0.01 ? (100 * v).toFixed(1) : Math.round(100 * v)}%`);

export default function LibraryReadingNow() {
  const api = useApi<Doc>('/api/wings/library', 300000);
  const [pick, setPick] = useState<string | null>(null);
  const d = api.data;
  const drawn = d ? Object.keys(d.sizes).filter((s) => (d.reading[s]?.tokens_read ?? 0) > 0) : [];
  const at = pick && drawn.includes(pick) ? pick : drawn[drawn.length - 1];
  const r = d && at ? d.reading[at] : null;
  const ch = d && at ? d.sizes[at]?.charter : undefined;
  const all = d && at ? shipWriters(d.wings as unknown as OriginWing[], at) : null;
  const unique = r ? Object.values(r.by_wing).reduce((a, w) => a + (w.tokens || 0), 0) : 0;

  return (
    <section className={cardCls(false, 'panel')} id="lib-reading">
      <h2>What the ships read now <span className="note">each ship’s current charter, wing by wing, and who wrote it; the lists further down are the working lists earlier voyages read</span></h2>
      {api.error ? <div className={emptyCls()}>the wings could not be read: {api.error}</div>
        : !d || !r || !at ? <div className={emptyCls()}>reading the wings…</div>
        : (
          <>
            {drawn.length > 1 ? (
              <div className="libreadships" role="radiogroup" aria-label="Ship">
                {[...drawn].reverse().map((s) => (
                  <button key={s} type="button" role="radio" aria-checked={s === at} className={`selchip${s === at ? ' on' : ''}`} onClick={() => setPick(s)}>{s}</button>
                ))}
              </div>
            ) : null}
            <p className="s mt">
              The {at} reads <b>{tok(r.tokens_read)}</b> tokens{ch ? <> under its {ch.status === 'current' ? 'current' : ch.status || 'latest'} charter, version {ch.version}</> : null}, counting each pass
              {unique ? <>: <b>{tok(unique)}</b> different tokens, read {(r.tokens_read / unique).toFixed(1)} times on average</> : null}.
              {ch?.newer?.length ? <> A newer draft (version {ch.newer[ch.newer.length - 1].version}) is written and not yet current.</> : null}
            </p>
            {all ? (
              <ShareBar caption={`Who wrote what the ${at} reads, by each collection's land of origin`}
                parts={WRITERS.map((k) => ({ key: k.key, name: k.short, title: k.name, value: all[k.key] }))} />
            ) : null}
            <div className="scroll">
              <table className="shelftable">
                <thead><tr><th>wing</th><th>tokens read</th><th>share</th><th>Australian-written</th><th>read most from</th></tr></thead>
                <tbody>
                  {d.wings.map((w) => {
                    const x = r.by_wing[w.key];
                    if (!x?.tokens_read) return null;
                    const ww = wingWriters(w as unknown as OriginWing, at);
                    const top = [...w.collections].map((c) => ({ c, n: readOf(c.by_size?.[at]) })).filter((t) => t.n > 0).sort((a, b) => b.n - a.n).slice(0, 3);
                    return (
                      <tr key={w.key}>
                        <td><a href={`/library/wings/${w.key}?ship=${encodeURIComponent(at)}`}><b>{w.name}</b></a>{w.aim ? <div className="s">{w.aim.split(':')[0]}</div> : null}</td>
                        <td data-sort={x.tokens_read}>{tok(x.tokens_read)}</td>
                        <td data-sort={x.share ?? 0}>{pct(x.share)}{x.target != null ? <div className="s">aim {pct(x.target)}</div> : null}</td>
                        <td data-sort={ww.total ? ww.australia / ww.total : 0}>{ww.total ? pct(ww.australia / ww.total) : '—'}</td>
                        <td className="s">{top.map((t) => `${t.c.name} (${tok(t.n)})`).join(' · ')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="s mt"><a className="selchip" href={`/library/wings?ship=${encodeURIComponent(at)}`}>Every wing, room and collection the {at} reads →</a></div>
          </>
        )}
    </section>
  );
}
