// The Overview tab of a size page (15 November; the audit's §8, and Justin: "do em all").
//
// Five things, in the order the audit ranked them:
//  1. a lead: five tiles that answer "where is this size now" in one line each (best, latest, the base, the voyages,
//     the arms), and the tests the size is judged on as a strip beneath them;
//  2. the charter selection is the truth here too: this tab reads the runs of the charter version the page is on,
//     never a mix of every version (the old grid and chart disagreed: 36 squares and a 151-point chart);
//  3. the voyage grid as an arm × seed matrix, grouped Base / Experiment / Rigged, coloured against the base;
//  4. the books as a per-arm strip plot: one row an arm, its seeds as dots, sorted, with the base as a line;
//  5. what changed (the runs that set a new best) and what is next (the arms queued or at sea).
//
// It replaces two legacy panels (rungrid and ftchart) that were drawn by scripts/views/size-page.ts.

import { useMemo, useState } from 'react';
import { cardCls, emptyCls, pillCls, selectCls } from '@/lib/ui';
import BodkinMarks from './BodkinMarks';
import PassportShelf from '../PassportShelf';
import SizeGoals from './SizeGoals';
import { shipHash } from '@/scripts/router';
import type { Benchmark, ClassChartersData, Variant } from '@/lib/apiTypes';
import { go } from '@/lib/go';
import { sizeName } from '@/lib/format';
import { Select } from '@/components/ui/select';

type Run = {
  name: string; run_id: string; status: string; started: string | null; finished: string | null;
  ft_en: number | null; cause: number | null; seed?: number | null; ship?: string; ship_key?: string | null;
  tokens_seen?: number | null; wall_minutes?: number | null;
};
const shortName = (n: string): string => n.replace(/^.*@v[\d.]+-?/, '');
// The class's own one-line role, not the 300k's. The 50m is Edith Cowan, the teacher, not the smallest ship.
const TAGLINE: Record<string, string> = {
  '300k': 'the towing tank: many combinations, one reading each',
  '1m': 'the measured mile, retired 21 November',
  '9m': 'the sea trial: the flagship we sail now, on an 8k tokeniser and a 4k context',
  '21m': 'the Merlin, folded into the 50m 21 November',
  '50m': 'Edith Cowan, the teacher: age-appropriate AI literacy, tools, reasoning and child-safe in one 70m ship',
  '500m': 'the first public flagship, carried under Edith Cowan until its class is named; its hull is not drawn',
  '100m': 'invention, folded into the 0.5B 21 November',
  '125m': 'the held flagship, folded into the 0.5B 21 November',
  '250m': 'the quarter-tonne, folded into the 0.5B 21 November',
  '350m': 'the trader, folded into the 0.5B 21 November',
};
const isShare = (metric: string | null): boolean => !!metric && /accuracy|prompt_strict/.test(metric);
const fmt = (v: number | null | undefined, metric: string | null): string => {
  if (v == null) return '–';
  if (isShare(metric)) return `${(100 * v).toFixed(1)}%`;
  return (metric || '').includes('gain') ? `${v >= 0 ? '+' : ''}${v.toFixed(3)}` : v.toFixed(3);
};
const day = (at: string | null): string => (at ? new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '');
const mean = (xs: number[]): number | null => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

// the colour a reading gets against the base: the darker the green, the better
const band = (delta: number | null): string => {
  if (delta == null) return 'bg-muted/60 text-foreground';
  if (delta >= 0.10) return 'bg-good/70 text-foreground';
  if (delta >= 0.03) return 'bg-good/40 text-foreground';
  if (delta > -0.03) return 'bg-muted/70 text-foreground';
  if (delta > -0.15) return 'bg-bad/40 text-foreground';
  return 'bg-bad/70 text-foreground';
};

function Tile({ label, value, sub, tone = '' }: { label: string; value: string; sub: string; tone?: string }) {
  return (
    <div className={cardCls(false, 'gap-0.5 py-2.5')}>
      <div className="note uppercase tracking-[.06em]">{label}</div>
      <div className={`text-2xl font-semibold tabular-nums ${tone}`}>{value}</div>
      <div className="s text-muted-foreground">{sub}</div>
    </div>
  );
}

export default function SizeOverview({ preset, runs, charters, version, currentVersion }: {
  preset: string; runs: Run[]; charters: ClassChartersData | null; version: string; currentVersion?: number | null;
}) {
  const [colour, setColour] = useState<'books' | 'cause'>('books');
  const variants = useMemo(() => (charters?.charters?.[0]?.variants || []), [charters]);
  const benchmarks = (charters?.benchmarks || []) as Benchmark[];
  const metric = charters?.charters?.[0]?.metric || 'eval/hole-cards-unseen/bpb_mean';
  const versions = charters?.charter_versions?.versions || [];
  const current = charters?.charter_versions?.current ?? null;
  const eff = version || (current != null ? String(current) : '');
  const meta = versions.find((v) => String(v.version) === eff) || null;
  const armsOn = (v: string) => variants.filter((x) => (x.version ?? null) !== null && (!v || String(x.version) === v));
  // a draft has no arms of its own: show the current version's, and say so
  const own = armsOn(eff);
  const fellBack = !own.length && !!eff && current != null && String(current) !== eff;
  const arms = own.length || !fellBack ? own : armsOn(String(current));
  const control = arms.find((v) => v.role === 'control') || null;
  const onBooks = (a: Variant): boolean => !a.rigged && (!a.metric || a.metric === metric);
  const armOfRun = (name: string | null): Variant | null => {
    if (!name) return null;
    return variants.find((v) => v.spec && (name === v.spec || name.startsWith(`${v.spec}-s`))) || null;
  };

  // a run belongs to an arm when its name is the arm's spec, or the spec and its seed
  const runFor = (arm: Variant, seed: number): Run | undefined =>
    runs.find((r) => r.name === arm.spec || (r.name === `${arm.spec}-s${seed}`));
  const runsOf = (arm: Variant): Run[] => (arm.seeds || [1]).map((s) => runFor(arm, Number(s))).filter((r): r is Run => !!r);

  const scored = runs.filter((r) => r.ft_en != null || r.cause != null);
  const best = runs.filter((r) => r.ft_en != null).sort((a, b) => (a.ft_en! - b.ft_en!))[0] || null;
  const latest = runs.filter((r) => r.status === 'finished').slice().sort((a, b) => String(b.started).localeCompare(String(a.started)))[0] || null;
  const atSea = runs.filter((r) => r.status === 'running');
  const baseRuns = control ? runsOf(control) : [];
  const baseValue = mean(baseRuns.map((r) => r.ft_en).filter((x): x is number => x != null));
  const bestValue = best?.ft_en ?? null;
  const latestValue = latest?.ft_en ?? null;
  const gapBest = bestValue != null && baseValue != null ? baseValue - bestValue : null;
  const betterThanBase = arms.filter((a) => (a.reading?.diff ?? 0) > 0).length;

  // the records: the runs that set a new best, in the order they did
  const records = useMemo(() => {
    const seq = runs.filter((r) => r.ft_en != null).sort((a, b) => String(a.started).localeCompare(String(b.started)));
    let b = Infinity;
    const out: { r: Run; best: number; from: number | null }[] = [];
    let prev: number | null = null;
    for (const r of seq) {
      if (r.ft_en! < b) { b = r.ft_en!; out.push({ r, best: b, from: prev }); prev = b; }
    }
    return out;
  }, [runs]);

  if (!charters) return <section className={cardCls(false, 'panel')}><div className={emptyCls()}>reading the runs…</div></section>;

  const groups: { key: Variant['kind']; title: string }[] = [
    { key: 'base', title: 'Base' }, { key: 'experiment', title: 'Experiment' }, { key: 'rigged', title: 'Rigged' },
  ];
  const seeds = Math.max(1, ...arms.map((a) => (a.seeds || [1]).length));
  const shownArms = groups.flatMap((g) => arms.filter((a) => a.kind === g.key));

  return (
    <>
      {preset === '50m' ? <BodkinMarks benchmarks={benchmarks} arms={arms} /> : <SizeGoals size={preset} currentVersion={currentVersion} benchmarks={benchmarks} />}

      <section className={cardCls(false, 'panel')} id="overviewlead">
        <h2>
          The {sizeName(preset)} now{' '}
          <span className="note">{meta ? `under charter v${meta.version} (${meta.status}), ${arms.length} arms${currentVersion != null && meta.version !== currentVersion ? ` · these readings are v${meta.version}'s; the current is v${currentVersion}` : ''}${fellBack ? `: v${eff} has none, so v${current}'s are shown` : ''}` : 'every version'} · {runs.length} voyage{runs.length === 1 ? '' : 's'} in view · {TAGLINE[preset] ?? 'the class in the ladder'}</span>
        </h2>
        <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))' }}>
          <Tile label="best books" value={fmt(bestValue, metric)} sub={best ? `${shortName(best.name)}${baseValue != null && bestValue != null ? ` · ${(baseValue - bestValue >= 0 ? '−' : '+')}${Math.abs(baseValue - bestValue).toFixed(3)} vs the base` : ''}` : 'nothing scored'} tone={bestValue != null ? 'text-good' : ''} />
          <Tile label="latest" value={fmt(latestValue, metric)} sub={latest ? `${shortName(latest.name)} · ${day(latest.started)}${bestValue != null && latestValue != null ? ` · ${(latestValue - bestValue >= 0 ? '+' : '−')}${Math.abs(latestValue - bestValue).toFixed(3)} vs best` : ''}` : '–'} />
          <Tile label="the base" value={fmt(baseValue, metric)} sub={`${control ? shortName(control.spec || control.name) : 'no control'}${gapBest != null ? ` · best is ${gapBest.toFixed(3)} better` : ''}`} />
          <Tile label="voyages" value={String(runs.length)} sub={`${scored.length} scored · ${atSea.length} at sea · ${arms.length - shownArms.filter((a) => runsOf(a).length).length} arm${arms.length - shownArms.filter((a) => runsOf(a).length).length === 1 ? '' : 's'} not sailed`} />
          <Tile label="against the base" value={String(betterThanBase)} sub={`of ${arms.length} arms read better than the base (on the books)`} />
        </div>
        {benchmarks.length ? (
          <div className="flex flex-wrap gap-1.5 mt-2 s">
            {benchmarks.map((b) => {
              const past = b.best != null && b.bar_value != null ? (b.better === 'lower' ? b.best <= b.bar_value : b.best >= b.bar_value) : null;
              const bestArm = armOfRun(b.best_run);
              const riggedBest = !!bestArm?.rigged;
              return (
                <span key={b.key} className={pillCls(riggedBest ? 'bad' : past ? 'good' : past == null ? '' : 'bad')}
                  title={`${b.name}: best ${b.best == null ? 'never read' : fmt(b.best, b.metric)} (${b.best_run || '–'}${riggedBest ? ', a rigged arm' : ''})${b.bar_model ? `, the bar ${fmt(b.bar_value, b.metric)} (${b.bar_model})` : ', no outside bar'} · ${b.read_by} voyage(s) read`}>
                  {b.name} <b>{fmt(b.best, b.metric)}</b>{b.bar_value != null ? <span className="text-muted-foreground"> / {fmt(b.bar_value, b.metric)}</span> : null}{riggedBest ? <span className="ml-1">rigged</span> : null}
                </span>
              );
            })}
          </div>
        ) : null}
      </section>

      <section className={cardCls(false, 'panel')} id="armmatrix">
        <h2>
          The arms, seed by seed{' '}
          <span className="note">one square per seed of every arm of this charter, grouped as the Charters tab groups them; the colour is the reading against the base ({colour === 'books' ? 'books, lower is better' : 'the chaining cause gain, higher is better'}); a square opens the run</span>
        </h2>
        <div className="handtools" data-filters>
          <label className="note" htmlFor="matrixmetric">colour by</label>
          <Select className={selectCls('')} id="matrixmetric" value={colour} onChange={(e) => setColour(e.target.value as 'books' | 'cause')}>
            <option value="books">Forgotten Tomes bpb</option>
            <option value="cause">chaining cause gain</option>
          </Select>
          <span className="note">the base{baseValue != null ? ` is ${baseValue.toFixed(3)}` : ' has no reading'} · darker green is better</span>
          <span className="flex items-center gap-1 ml-auto">
            {[['much better', 'bg-good/70'], ['better', 'bg-good/40'], ['level', 'bg-muted/70'], ['worse', 'bg-bad/40'], ['much worse', 'bg-bad/70']].map(([t, c]) => (
              <span key={t} className="flex items-center gap-1"><i className={`inline-block size-2.5 rounded-sm ${c}`} />{t}</span>
            ))}
          </span>
        </div>
        <div className="scroll">
          <div className="grid gap-y-0.5" style={{ gridTemplateColumns: `minmax(200px, 320px) repeat(${seeds}, 104px) 88px`, justifyContent: 'start' }}>
            <div className="note">arm</div>
            {Array.from({ length: seeds }, (_, i) => <div key={i} className="note">seed {i + 1}</div>)}
            <div className="note text-right">vs base</div>
            {groups.map((g) => {
              const gs = arms.filter((a) => a.kind === g.key);
              if (!gs.length) return null;
              return (
                <div key={g.key} className="contents">
                  <div className="s mt-2 font-semibold text-muted-foreground col-span-full">{g.title} · {gs.length}</div>
                  {gs.map((a) => {
                    const delta = a.reading?.diff ?? null;
                    return (
                      <div key={a.key} className="contents">
                        <div className="min-w-0 truncate">
                          {a.name} <span className="s text-muted-foreground">· {a.state}{a.rigged ? ' · rigged' : ''}</span>
                        </div>
                        {(a.seeds || [1]).map((s) => {
                          const r = runFor(a, Number(s));
                          const v = colour === 'books' ? r?.ft_en ?? null : r?.cause ?? null;
                          const d = v == null ? null : colour === 'books' ? (baseValue != null ? baseValue - v : null) : v;
                          const elsewhere = colour === 'books' && !onBooks(a);
                          return (
                            <button key={s} disabled={!r} onClick={(e) => { if (r) go(shipHash(r.ship_key || r.name, r.name), e); }}
                              className={`rounded px-1.5 py-0.5 text-center text-sm tabular-nums ${r ? 'cursor-pointer hover:ring-1 hover:ring-primary/50' : 'border border-dashed border-border text-muted-foreground'} ${r ? (elsewhere ? 'bg-muted/40 text-muted-foreground' : band(d)) : ''}`}
                              title={r ? `${r.name} · ${r.status}${elsewhere ? ` · judged on ${a.metric}, not the books` : v != null ? ` · ${colour === 'books' ? 'books' : 'cause'} ${fmt(v, colour === 'books' ? metric : 'gain')}` : ''}` : `${a.name}: seed ${s} has not sailed`}>
                              {r ? (v == null ? '–' : fmt(v, colour === 'books' ? metric : 'gain')) : 'not sailed'}
                              {r && r.status === 'running' ? <span className={pillCls('accent') + ' ml-1'}>at sea</span> : null}
                            </button>
                          );
                        })}
                        {Array.from({ length: Math.max(0, seeds - (a.seeds || [1]).length) }, (_, i) => <div key={`x${i}`} />)}
                        <div className="s text-right tabular-nums">{!onBooks(a) ? <span className="text-muted-foreground">on its own test</span> : delta == null ? '–' : `${delta >= 0 ? '+' : '−'}${Math.abs(delta).toFixed(3)}`}</div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className={cardCls(false, 'panel')} id="armstrip">
        <h2>
          Where the books fell, arm by arm{' '}
          <span className="note">one row per arm read on the books, its seeds as dots on the same scale, sorted best first; the line is the charter's base, the number the arm's mean (dots beyond the bar are the spread the charter's rule reads)</span>
        </h2>
        <Strip arms={arms} runsOf={runsOf} base={baseValue} metric={metric} />
      </section>

      <section className={cardCls(false, 'panel')} id="whathappened">
        <h2>What changed <span className="note">the runs that set a new best for this charter, in the order they did, and what is next</span></h2>
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))' }}>
          <div>
            <div className="note">the records</div>
            {records.length ? (
              <ol className="m-0 mt-1 grid gap-1 list-none p-0">
                {records.slice(-8).reverse().map(({ r, best: b, from }) => (
                  <li key={r.run_id} className="flex items-baseline gap-2 s">
                    <span className="text-muted-foreground w-12 shrink-0">{day(r.started)}</span>
                    <b className="tabular-nums">{b.toFixed(3)}</b>
                    <span className="truncate">{shortName(r.name)}</span>
                    {from != null ? <span className="text-good shrink-0">−{(from - b).toFixed(3)}</span> : null}
                  </li>
                ))}
              </ol>
            ) : <div className="s text-muted-foreground">no voyage of this charter has a books reading yet.</div>}
          </div>
          <div>
            <div className="note">next</div>
            {arms.filter((a) => a.state === 'queued' || a.state === 'at sea').length ? (
              <ul className="m-0 mt-1 grid gap-1 list-none p-0">
                {arms.filter((a) => a.state === 'queued' || a.state === 'at sea').map((a) => (
                  <li key={a.key} className="s flex items-baseline gap-2">
                    <span className={pillCls(a.state === 'at sea' ? 'running' : 'blue')}>{a.state}</span>
                    <span className="truncate">{a.name}</span>
                  </li>
                ))}
              </ul>
            ) : <div className="s text-muted-foreground">nothing of this charter is queued or at sea.</div>}
            <div className="s mt-2 text-muted-foreground">
              {meta && meta.status === 'draft'
                ? `v${meta.version} is a draft: ${meta.arms} arm(s) on it. It becomes the base when Justin makes it current.`
                : `the next step is on the Charters tab: what the base takes, and the arm that proves it.`}
            </div>
          </div>
        </div>
      </section>

      <section className={cardCls(false, 'panel')}>
        <PassportShelf preset={preset} />
      </section>
    </>
  );
}

function Strip({ arms, runsOf, base, metric }: { arms: Variant[]; runsOf: (a: Variant) => Run[]; base: number | null; metric: string }) {
  const rows = arms
    .filter((a) => !a.rigged && (!a.metric || a.metric === metric))
    .map((a) => ({ a, values: runsOf(a).map((r) => r.ft_en).filter((x): x is number => x != null) }))
    .filter((x) => x.values.length)
    .map((x) => ({ ...x, m: mean(x.values)! }))
    .sort((p, q) => p.m - q.m);
  if (!rows.length) return <div className={emptyCls()}>no arm of this charter has a books reading yet.</div>;
  const all = [...rows.flatMap((r) => r.values), ...(base != null ? [base] : [])];
  const lo = Math.min(...all), hi = Math.max(...all);
  const pad = (hi - lo) * 0.08 || 0.02;
  const min = lo - pad, max = hi + pad;
  const pct = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  return (
    <div className="grid gap-1 mt-1">
      <div className="grid items-center gap-2 s text-muted-foreground" style={{ gridTemplateColumns: '190px 1fr 64px' }}>
        <div>arm</div>
        <div className="relative h-4">
          <span className="absolute" style={{ left: pct(min) }}>{min.toFixed(2)}</span>
          <span className="absolute right-0">{max.toFixed(2)}</span>
        </div>
        <div className="text-right">mean</div>
      </div>
      {rows.map(({ a, values, m }) => (
        <div key={a.key} className="grid items-center gap-2" style={{ gridTemplateColumns: '190px 1fr 64px' }}>
          <div className="truncate s" title={a.name}>{a.name}</div>
          <div className="relative h-4 rounded bg-muted/40">
            {base != null ? <span className="absolute top-0 bottom-0 w-px bg-accent/70" style={{ left: pct(base) }} title={`the base ${base.toFixed(3)}`} /> : null}
            {values.map((v, i) => (
              <span key={i} className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-info" style={{ left: pct(v) }} title={`seed ${i + 1}: ${v.toFixed(3)}`} />
            ))}
            <span className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-info/40" style={{ left: pct(Math.min(...values)), width: `calc(${pct(Math.max(...values))} - ${pct(Math.min(...values))})` }} />
          </div>
          <div className="s text-right tabular-nums">{m.toFixed(3)}</div>
        </div>
      ))}
    </div>
  );
}
