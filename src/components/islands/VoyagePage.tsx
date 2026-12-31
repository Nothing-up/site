// One voyage, in detail (21 November, Justin: "just put the unique hash of the voyage there which then opens a detailed
// voyage page if people want to dig deeper"). The passport's voyage mark opens /voyage?run=<run id>: what the voyage
// is (its ship, its state, the machine it sailed on, when), how far it has come, its readings as it went, the
// shelves it read and their shares, and its passport in full. The data is /api/voyage_page (thorp/passport.py `voyage`).
import { useEffect, useState } from 'react';
import { useApi } from '@/lib/useApi';
import { big } from '@/lib/format';
import Passport, { type PassportView } from '../Passport';
import '@/styles/voyage.css';

type Voyage = {
  run_id: string;
  run: { run_id: string; name: string; ship: string | null; hardware: string | null; started: string | null; finished: string | null; status: string; tokens_seen: number | null; wall_minutes: number | null; corpus_version: string | null } | null;
  params: number | null; tokens_planned: number | null;
  stages: { name: string; recipe: string; passes: number }[];
  readings: Record<string, [number[], number[]]>;
  passport: PassportView | null; why: string | null;
};

// the readings a voyage may carry, in the order a reader asks about them; a voyage shows the ones it has
const READINGS: [string, string, (v: number) => string, string?][] = [
  ['browser_tools/right', 'five tools, right', (v) => v.toFixed(3), '/leaderboard/evals/bfcl'],
  ['ifeval/prompt_strict', 'following instructions (IFEval)', (v) => `${(v * 100).toFixed(1)}%`, '/leaderboard/evals/instructions-context#ifeval'],
  ['arc_easy/accuracy', 'ARC-Easy', (v) => `${(v * 100).toFixed(1)}%`, '/leaderboard/evals/maths-reasoning#arc-ai2-easy'],
  ['arc_challenge/accuracy', 'ARC-Challenge', (v) => `${(v * 100).toFixed(1)}%`, '/leaderboard/evals/maths-reasoning#arc-ai2-challenge'],
  ['blimp/accuracy', 'grammar (BLiMP)', (v) => `${(v * 100).toFixed(1)}%`, '/leaderboard/evals/language-au#blimp'],
  ['eval/hole-cards-unseen/bpb_mean', 'unseen books, bits a byte (lower is better)', (v) => v.toFixed(3), '/leaderboard/evals/language-au#hole-cards-unseen'],
];

const when = (iso: string | null): string => (iso ? new Date(iso).toLocaleString('en-AU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '—');

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function VoyagePage() {
  const [run, setRun] = useState<string | null>(null);
  useEffect(() => { setRun(new URLSearchParams(location.search).get('run')); }, []);
  // one lean answer for the whole page (/api/voyage_page: kilobytes, where the full run record is megabytes)
  const v = useApi<Voyage>(run ? `/api/voyage_page?run=${encodeURIComponent(run)}` : null, 60000);

  if (run === null) return <div className="lull bay voylull"><b>Opening training run</b></div>;
  if (!run) {
    return (
      <div className="lull bay voylull">
        <b>No training run named</b>
        <span>
          Open a training run from its Model Passport link. Explore{' '}
          <a href="/models/ned-kelly/checkpoints">Ned Kelly&apos;s Checkpoints</a> or browse <a href="/models">All Models</a>.
        </span>
      </div>
    );
  }
  if (v.error) return <div className="lull bay voylull"><b>Could not load training run</b><span>{v.error}</span></div>;
  const d = v.data;
  if (!d) return <div className="lull bay voylull"><i className="rose" aria-hidden="true" /><b>Loading training run</b></div>;
  const r = d.run;
  if (!r) return <div className="lull bay voylull"><b>No training run by that ID</b><span>{run}</span></div>;
  const done = d.tokens_planned && r.tokens_seen ? Math.min(1, r.tokens_seen / d.tokens_planned) : r.finished ? 1 : null;
  // each shelf's share of what she read: its characters times its passes, from her passport's cargo where it has one
  const cargo = d.passport?.training.stages || [];
  const weight = (name: string, passes: number): number => (cargo.find((c) => c.name === name)?.chars || 0) * passes;
  const total = d.stages.reduce((a, s) => a + weight(s.name, s.passes), 0);
  const stages = d.stages.map((s) => ({ ...s, share: total ? weight(s.name, s.passes) / total : 1 / d.stages.length }));
  const m = d.readings || {};
  const shown = READINGS.filter(([k]) => m[k]?.[1]?.length);
  const eta = !r.finished && done != null && done < 1 && r.wall_minutes ? (r.wall_minutes / done) * (1 - done) : null;
  return (
    <main className="voyage">
      <header className="voyhead">
        <span className="smallcaps voykicker">training run {r.run_id.slice(0, 12)}</span>
        <h1>{r.name}</h1>
        {r.ship ? <p className="voyship">{r.ship}</p> : null}
        <span className={`voystate ${r.status}`}>{r.status === 'running' ? 'running' : r.status === 'finished' ? 'finished' : r.status}</span>
      </header>

      <section className="bay pad voyfacts" aria-label="the training run">
        <div className="voyfact"><b>{d.params ? Math.round(d.params).toLocaleString('en-AU') : '—'}</b><span>parameters</span></div>
        <div className="voyfact"><b>{r.tokens_seen ? big(r.tokens_seen) : '—'}</b><span>tokens read{d.tokens_planned ? ` of ${big(d.tokens_planned)}` : ''}</span></div>
        <div className="voyfact"><b>{when(r.started)}</b><span>started</span></div>
        <div className="voyfact"><b>{r.finished ? when(r.finished) : eta ? `about ${Math.round(eta / 60)} h` : '—'}</b><span>{r.finished ? 'finished' : 'remaining'}</span></div>
        {done != null ? (
          <div className="voyprogress" role="img" aria-label={`${Math.round(done * 100)}% of training completed`}><span style={{ width: `${done * 100}%` }} /></div>
        ) : null}
        <p className="voyhw">{r.hardware || 'hardware not recorded'}{r.wall_minutes ? ` · ${r.wall_minutes < 120 ? `${Math.round(r.wall_minutes)} minutes` : `${(r.wall_minutes / 60).toFixed(1)} hours`} runtime` : ''}{r.corpus_version ? ` · corpus ${r.corpus_version}` : ''}</p>
      </section>

      {shown.length ? (
        <section className="bay pad voyreads" aria-labelledby="voy-reads">
          <h2 id="voy-reads" className="smallcaps">Scores during training</h2>
          <ol>
            {shown.map(([k, label, fmt, evalHref]) => {
              const [steps, vals] = m[k];
              const last = vals[vals.length - 1];
              const lo = Math.min(...vals), hi = Math.max(...vals);
              return (
                <li key={k}>
                  <span className="voyreadname">
                    {evalHref ? <a className="fleetlb-eval-link" href={evalHref}>{label}</a> : label}
                  </span>
                  <svg className="voyspark" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
                    <polyline fill="none" points={vals.map((v, i) => `${vals.length > 1 ? (100 * i) / (vals.length - 1) : 50},${hi > lo ? 22 - (20 * (v - lo)) / (hi - lo) : 12}`).join(' ')} />
                  </svg>
                  <span className="voyreadval"><b>{fmt(last)}</b> <i>step {steps[steps.length - 1].toLocaleString('en-AU')}</i></span>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      {stages.length ? (
        <section className="bay pad voystages" aria-labelledby="voy-stages">
          <h2 id="voy-stages" className="smallcaps">
            Training data, shelf by shelf · <a href="/library">The Library →</a>
          </h2>
          <ol>
            {stages.map((s) => (
              <li key={s.name}>
                <span className="voystagename">{s.name}</span>
                <span className="voystagebar"><span style={{ width: `${Math.max(1, s.share * 100)}%` }} /></span>
                <span className="voystageval">{Math.round(s.share * 100)}% · read {s.passes}×</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section className="voypassport" aria-label="Model Passport">
        {d.passport ? <Passport p={d.passport} />
          : <div className="lull bay voylull"><b>No passport yet</b><span>{d.why || 'A training run receives a signed passport when it finishes.'}</span></div>}
      </section>
    </main>
  );
}

export default withErrorBoundary(VoyagePage, 'VoyagePage');
