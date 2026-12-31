// The live half of Ned Kelly's Testing tab (/models/ned-kelly/testing): pick a test and see where the
// finished model lands among every outside model on our leaderboard. The rest of the page is plain HTML in testing.astro.
import React, { useMemo, useState } from 'react';
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { Select } from '@/components/ui/select';
import type { FleetLeaderboardResponse } from '@/lib/fleetBoard';
import { evalHrefForBenchmark } from '@/lib/evalCatalog';
import { FINAL } from '@/data/ned-kelly-spec';
import { evalFile, GROUPS, score, TESTS } from '@/data/ned-kelly-testing';

const SMALL_M = 400;
const FOLD = 12;

interface Rung { id: string; name: string; meta: string; value: number; ned?: boolean; n: number | null }

const size = (m: number | null | undefined): string => {
  if (m == null || !Number.isFinite(m)) return 'size not listed';
  return m >= 1000 ? `${(m / 1000).toFixed(1).replace(/\.0$/, '')}B` : `${Math.round(m)}M`;
};

function NedKellyTestingInner() {
  const { data, error } = useApi<FleetLeaderboardResponse>('/api/fleet/leaderboard', 60000);
  const [key, setKey] = useState('when2call');
  const [small, setSmall] = useState(true);
  const [open, setOpen] = useState(false);
  const test = TESTS.find((t) => t.key === key) ?? TESTS[0];

  // Ned's score always comes from the finished checkpoint: the board also lists an earlier save of Ned, which can score
  // higher. Every test here is higher-is-better, so the place is one more than the number of models above it.
  const board = useMemo(() => {
    const outside: Rung[] = (data?.scores ?? [])
      .filter((s) => s.kind === 'outside' && s.benchmark_key === test.boardKey && (!small || (s.params_m ?? Infinity) <= SMALL_M))
      .map((s) => ({
        id: s.variant_key || `${s.model_key}:${s.tuning}`, name: s.model_name, value: Number(s.value), n: s.n ?? null,
        meta: [size(s.params_m), s.org, s.tuning].filter(Boolean).join(' · '),
      }));
    const ned: Rung = { id: 'ned', name: 'Ned Kelly', meta: '103M · Nothing Up · shipped model', value: test.final, n: test.n, ned: true };
    const rungs = [...outside, ned].sort((a, b) => b.value - a.value || Number(b.ned ?? false) - Number(a.ned ?? false));
    const above = outside.filter((r) => r.value > test.final + 0.0005).length;
    const level = outside.filter((r) => Math.abs(r.value - test.final) <= 0.0005).length;
    return { rungs, outside: outside.length, place: above + 1, level };
  }, [data, test, small]);

  const shown = open ? board.rungs : board.rungs.filter((r, i) => i < FOLD || r.ned);
  const low = Math.min(0, ...board.rungs.map((r) => r.value));
  const high = Math.max(0.0001, ...board.rungs.map((r) => r.value));
  const width = (v: number): string => `${Math.max(1, (100 * (v - low)) / (high - low || 1))}%`;

  return (
    <div className="nkl-board">
      <div className="nkc-compare-bar">
        <label className="nkc-select-lbl">
          Test
          <Select className="nkc-select" value={key} onChange={(e) => { setKey(e.target.value); setOpen(false); }} aria-label="Test">
            {GROUPS.map((g) => (
              <optgroup key={g.key} label={g.title}>
                {TESTS.filter((t) => t.group === g.key).map((t) => <option key={t.key} value={t.key}>{t.name}</option>)}
              </optgroup>
            ))}
          </Select>
        </label>
        <div className="nkl-sizes" role="group" aria-label="Model size">
          <button type="button" className={`nkc-pill ${small ? 'active' : ''}`} aria-pressed={small} onClick={() => { setSmall(true); setOpen(false); }}>
            Up to 400M
          </button>
          <button type="button" className={`nkc-pill ${small ? '' : 'active'}`} aria-pressed={!small} onClick={() => { setSmall(false); setOpen(false); }}>
            Every size
          </button>
        </div>
      </div>

      <div className="nkl-head">
        <div>
          <h3>{test.about}</h3>
          <p>
            {test.name} · {test.n.toLocaleString('en-AU')} questions for Ned ·{' '}
            <a href={evalHrefForBenchmark(test.boardKey)}>eval guide &amp; methodology →</a> ·{' '}
            <a href={evalFile(test.file)} target="_blank" rel="noreferrer">the code that marks it ↗</a>
          </p>
        </div>
        <p className="nkl-place" aria-live="polite">
          {board.outside > 0 ? (
            <><b>{board.place}</b> of {board.outside + 1}{board.level > 0 ? ', tied' : ''}</>
          ) : data ? 'No other model of this size has taken this test'
            : error ? 'The live leaderboard didn’t load, so only Ned’s score is shown' : 'Loading the live leaderboard…'}
        </p>
      </div>

      <ol className="nkl-rungs">
        {shown.map((r) => (
          <li key={r.id} className={r.ned ? 'is-ned' : undefined}>
            <span className="nkl-name">{r.name}<small>{r.meta}</small></span>
            <span className="nkl-track" aria-hidden="true"><i style={{ width: width(r.value) }} /></span>
            <span className="nkl-val">{score(test.key, r.value)}<small>{r.n == null ? 'count not recorded' : `${r.n.toLocaleString('en-AU')} questions`}</small></span>
          </li>
        ))}
      </ol>
      {(open || shown.length < board.rungs.length) && (
        <button type="button" className="nkc-preset-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Show fewer' : `Show all ${board.rungs.length}`}
        </button>
      )}
      <p className="nks-note">
        Places are worked out from the <a href="/models/ned-kelly/leaderboard">live leaderboard</a> each time this page opens, using Ned’s shipped blend (Stage 6 + Stage 8 step{' '}
        {FINAL.step.toLocaleString('en-AU')}). Models answered different numbers of questions, so close places mean little.
      </p>
    </div>
  );
}

export default withErrorBoundary(NedKellyTestingInner, 'NedKellyTesting');
