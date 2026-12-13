/**
 * Phase B, measured in the page (18 November): the router, watched learning four boxes.
 *
 * Justin: "the categories … should also be included in phase b UI so it's obvious what we're measuring
 * against. So we should see the results at the end of training or watch how they change as we post train."
 *
 * The four boxes are named plainly: **maths** (an explicit number and unit), **lookup** (a named period),
 * **rule** (a clock-conditioned convention) and **decline** (no answer). The model reads the question and
 * answers with one token; the panel scores 400 held-out records — a hundred a box, all unseen wordings — at
 * the end, and samples twenty of them every hundred steps so the bars move while it trains.
 *
 * It is separate from the bench below because it is a different target: the bench trains the call, this
 * trains the box. The call is Phase C.
 */

import { useRef, useState } from 'react';

import type { Bundle } from '../../lib/nedkelly/model';
import { BrowserTrainer as Engine, DEFAULT_SETTINGS } from '../../lib/nedkelly/train';
import { Tokenizer } from '../../lib/nedkelly/tokenizer';

const BOXES = [
  { key: 0, name: 'maths', about: 'an explicit number and unit — "the last 3 days"' },
  { key: 1, name: 'lookup', about: 'a named period with no number — "yesterday", "a fortnight"' },
  { key: 2, name: 'rule', about: 'a clock-conditioned convention — "overnight", "today"' },
  { key: 3, name: 'decline', about: 'no answer — "since lunch", "lately"' },
];

const STEPS = 2000;
const EVERY = 100;
const SAMPLE = 10; // a box, when sampling during training

interface Item {
  prompt: string;
  label: string;
}

interface Prepared {
  ids: Int32Array;
  mask: Uint8Array;
  prompt: Int32Array;
  want: number;
}

interface Ready {
  bundle: Bundle;
  weights: Float32Array;
  tok: Tokenizer;
  labels: number[];
  train: Prepared[];
  hold: Prepared[];
}

interface Score {
  right: number;
  total: number;
}

export default function RouterBench() {
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [scores, setScores] = useState<Score[]>(BOXES.map(() => ({ right: 0, total: 0 })));
  const [final, setFinal] = useState<Score[] | null>(null);
  const [history, setHistory] = useState<Array<{ step: number; pct: number[] }>>([]);
  const [error, setError] = useState<string | null>(null);
  const ready = useRef<Ready | null>(null);

  const load = async (): Promise<Ready> => {
    if (ready.current) return ready.current;
    const bundle: Bundle = await fetch('/models/300k/model.json').then((r) => r.json());
    const raw = await fetch('/models/300k/model.bin').then((r) => r.arrayBuffer());
    const data: { train: Item[]; hold: Item[] } = await fetch('/models/300k/router-turns.json').then((r) => r.json());
    const tok = new Tokenizer(bundle.tokenizer);
    const prep = (it: Item): Prepared => {
      const prompt = Int32Array.from(tok.encode(it.prompt));
      const label = Int32Array.from(tok.encode(it.label));
      const ids = new Int32Array(prompt.length + label.length);
      ids.set(prompt);
      ids.set(label, prompt.length);
      const mask = new Uint8Array(ids.length);
      mask.fill(1, prompt.length);
      return { ids, mask, prompt, want: Number(it.label) };
    };
    ready.current = {
      bundle,
      weights: new Float32Array(raw),
      tok,
      labels: [0, 1, 2, 3].map((b) => tok.encode(String(b))[0]),
      train: data.train.map(prep),
      hold: data.hold.map(prep),
    };
    return ready.current;
  };

  const run = async (): Promise<void> => {
    setError(null);
    setRunning(true);
    setStep(0);
    setFinal(null);
    setScores(BOXES.map(() => ({ right: 0, total: 0 })));
    setHistory([]);
    try {
      const c = await load();
      const model = new Engine(c.bundle, c.weights.slice(), { ...DEFAULT_SETTINGS, lr: 1e-4, seed: 7 });
      // two generators: evaluation must not perturb the order the training examples are drawn in
      let trainState = 11;
      const nextTrain = () => ((trainState = (trainState * 1103515245 + 12345) % 2147483648) / 2147483648);
      let sampleState = 97;
      const nextSample = () => ((sampleState = (sampleState * 1103515245 + 12345) % 2147483648) / 2147483648);
      const score = (items: Prepared[]): Score[] => {
        const out = BOXES.map(() => ({ right: 0, total: 0 }));
        for (const it of items) {
          out[it.want].total++;
          if (model.classify(it.prompt) === c.labels[it.want]) out[it.want].right++;
        }
        return out;
      };

      for (let s = 1; s <= STEPS; s++) {
        const ex = c.train[Math.floor(nextTrain() * c.train.length)];
        model.trainStep(ex.ids, ex.ids.length, ex.mask);
        if (s % EVERY === 0) {
          const sample: Prepared[] = [];
          for (let box = 0; box < 4; box++) {
            const pool = c.hold.filter((x) => x.want === box);
            for (let k = 0; k < SAMPLE; k++) sample.push(pool[Math.floor(nextSample() * pool.length)]);
          }
          const sc = score(sample);
          setScores(sc);
          setHistory((prev) => [...prev, { step: s, pct: sc.map((x) => (x.total > 0 ? (x.right / x.total) * 100 : 0)) }]);
          setStep(s);
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
      const done = score(c.hold);
      setScores(done);
      setFinal(done);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  const totals = final ?? scores;
  const right = totals.reduce((a, b) => a + b.right, 0);
  const total = totals.reduce((a, b) => a + b.total, 0);

  return (
    <section className="router panel" id="phase-b">
      <div className="router-head">
        <h2>
          Phase B · the four boxes <span className="note">maths, lookup, rule, decline</span>
        </h2>
        <span className={running ? 'trainer-pill on' : 'trainer-pill'}>{running ? `step ${step}` : final ? 'read' : 'idle'}</span>
      </div>
      <p className="router-lede">
        The model reads the question and answers with one token: which box it belongs in. The clock and the
        arithmetic are the harness&apos;s, so this is the job the 300k would actually have. It trains on seen
        wordings and is read on <b>400 held-out records</b> — a hundred a box, every one a new phrasing —
        sampled every {EVERY} steps so the bars move, and scored in full at the end.
      </p>

      <div className="router-acts">
        <button type="button" onClick={() => void run()} disabled={running}>
          {running ? 'training…' : final ? 'run again' : 'run the router'}
        </button>
        <span className="router-overall">
          {total > 0 ? `${right} of ${total} = ${((right / total) * 100).toFixed(1)}%` : 'not run yet'}
          {running && !final ? ' · sampled' : final ? ' · all 400' : ''}
        </span>
      </div>

      <div className="router-rows">
        {BOXES.map((box, i) => {
          const row = totals[i];
          const pct = row.total > 0 ? (row.right / row.total) * 100 : 0;
          return (
            <div className="router-row" key={box.name}>
              <div className="router-name">{box.name}</div>
              <div className="router-about">{box.about}</div>
              <div className="router-bar" role="img" aria-label={`${box.name}: ${row.right} of ${row.total}`}>
                <i style={{ width: `${pct}%` }} />
              </div>
              <div className="router-score">
                {row.total > 0 ? `${row.right}/${row.total}` : '—'} <span>{row.total > 0 ? `${pct.toFixed(0)}%` : ''}</span>
              </div>
            </div>
          );
        })}
      </div>

      <RouterChart history={history} />

      {error ? <p className="trainer-error">{error}</p> : null}
    </section>
  );
}


/** The four rates over the run: one line a box, so the shapes are visible, not just the last bar. */
function RouterChart({ history }: { history: Array<{ step: number; pct: number[] }> }) {
  if (history.length < 2) return <div className="router-chart-empty">the four lines appear with the second sample</div>;
  const W = 520;
  const H = 110;
  const last = history[history.length - 1].step;
  const x = (step: number) => 4 + (step / Math.max(1, last)) * (W - 8);
  const y = (pct: number) => H - 6 - (pct / 100) * (H - 12);
  const colours = ['var(--brass)', 'var(--sky-6)', 'var(--verdigris)', 'var(--sand-6)'];
  return (
    <div className="router-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="the four boxes' accuracy through post-training">
        {[0, 50, 100].map((p) => (
          <line key={p} x1="4" x2={W - 4} y1={y(p)} y2={y(p)} stroke="color-mix(in srgb, var(--brass) 15%, transparent)" strokeDasharray="2 4" />
        ))}
        {[0, 1, 2, 3].map((k) => (
          <path
            key={k}
            d={history.map((h, i) => `${i === 0 ? 'M' : 'L'}${x(h.step).toFixed(1)},${y(h.pct[k]).toFixed(1)}`).join(' ')}
            fill="none"
            stroke={colours[k]}
            strokeWidth="1.6"
          />
        ))}
      </svg>
      <div className="router-legend">
        {['maths', 'lookup', 'rule', 'decline'].map((name, k) => (
          <span key={name}>
            <i className="lg" style={{ background: colours[k] }} /> {name}
          </span>
        ))}
      </div>
    </div>
  );
}
