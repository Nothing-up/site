/**
 * The Ned Kelly runner (16 November): the checkpoint, in this tab.
 *
 * The page fetches two static files (a manifest and 1.4 MB of weights), builds the model in
 * JavaScript and reads the six-way move the same way the harness does — the mean loss of each
 * continuation's own pieces, lowest wins. No server, no wasm, no tokeniser model: the pieces and
 * the weights are the bundle.
 *
 * The numbers on screen are the point: how many parameters, how many bytes, how long a turn takes.
 */

import { useCallback, useEffect, useRef, useState } from "react";

import { NedKelly, type Bundle } from "../../lib/nedkelly/model";
import { Tokenizer } from "../../lib/nedkelly/tokenizer";
import { Select } from '@/components/ui/select';

const CONTINUATIONS: Array<[number, string]> = [
  [1, "1"],
  [4, "4"],
  [8, "8"],
  [16, "16"],
  [24, "24"],
  [0, "0"],
];

const LABELS: Record<number, string> = { 1: "1 hour", 4: "4 hours", 8: "8 hours", 16: "16 hours", 24: "24 hours", 0: "decline" };

/** The sizes, and what each one honestly is: the 300k is the Ned Kelly arm; the two bigger hulls
 *  exist and run, but no interval arm has been trained on them yet. */
const HULLS: Array<{ size: string; label: string; arm: boolean }> = [
  { size: "300k", label: "400k — 362,598 parameters · the Ned Kelly arm", arm: true },
  // 21 November: the 1m is retired; the 9m is the 6m (its files stay under models/9m), this build of it the 3.4M hull
  { size: "9m", label: "7m — 3,360,600 parameters · an earlier hull, no interval arm", arm: false },
];

interface Loaded {
  bundle: Bundle;
  model: NedKelly;
  tokenizer: Tokenizer;
  bytes: number;
  ms: number;
}

const cache = new Map<string, Promise<Loaded>>();

function load(size: string): Promise<Loaded> {
  const hit = cache.get(size);
  if (hit) return hit;
  const promise = (async () => {
    const started = performance.now();
    const bundle: Bundle = await fetch(`/models/${size}/model.json`).then((r) => {
      if (!r.ok) throw new Error(`no bundle at /models/${size}/model.json`);
      return r.json();
    });
    const buffer = await fetch(`/models/${size}/model.bin`).then((r) => {
      if (!r.ok) throw new Error(`no weights at /models/${size}/model.bin`);
      return r.arrayBuffer();
    });
    const model = new NedKelly(bundle, new Float32Array(buffer));
    return {
      bundle,
      model,
      tokenizer: new Tokenizer(bundle.tokenizer),
      bytes: buffer.byteLength + JSON.stringify(bundle).length,
      ms: performance.now() - started,
    };
  })();
  cache.set(size, promise);
  return promise;
}

/** `now` as the classifier writes it: minutes, no seconds, the zone beside it. */
function stamp(): { iso: string; tz: string } {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    iso: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function NedKellyRunner() {
  const [size, setSize] = useState(() => {
    const asked = new URLSearchParams(typeof location === "undefined" ? "" : location.search).get("size");
    return HULLS.some((h) => h.size === asked) ? (asked as string) : "300k";
  });
  // a link can carry the question (/ned-kelly?ask=...), which also runs it: a shareable reading
  const [question, setQuestion] = useState(
    () => new URLSearchParams(typeof location === "undefined" ? "" : location.search).get("ask") ?? "what happened overnight?",
  );
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ move: number; losses: Array<[number, number]>; pieces: number; ms: number } | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    if (new URLSearchParams(location.search).has("ask")) void run();
    return () => {
      mounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const run = useCallback(async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const ready = await load(size);
      if (!mounted.current) return;
      setLoaded(ready);
      const { iso, tz } = stamp();
      const prompt = `time: ${iso}\nplace: ${tz}\nask: ${question.trim()}\nhours: `;
      const head = ready.tokenizer.encode(prompt);
      const table = CONTINUATIONS.map(([hours, text]) => [hours, ready.tokenizer.encode(text)] as [number, number[]]);
      const started = performance.now();
      const losses = ready.model.score(head, table.map(([, ids]) => ids));
      const ms = performance.now() - started;
      if (!mounted.current) return;
      const scored = CONTINUATIONS.map(([hours], i) => [hours, losses[i]] as [number, number]);
      const move = scored.reduce((best, cur) => (cur[1] < best[1] ? cur : best), scored[0])[0];
      setResult({ move, losses: scored, pieces: head.length, ms });
    } catch (e) {
      if (mounted.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (mounted.current) setBusy(false);
    }
  }, [question, size]);

  const hull = loaded?.bundle.hull;

  return (
    <div className="nkr">
      <div className="nkr-bar">
        <label className="nkr-field">
          <span>hull</span>
          <Select value={size} onChange={(e) => setSize(e.target.value)}>
            {HULLS.map((h) => (
              <option key={h.size} value={h.size}>
                {h.label}
              </option>
            ))}
          </Select>
        </label>
        <label className="nkr-field nkr-grow">
          <span>ask</span>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !busy) void run();
            }}
            placeholder="what happened overnight?"
          />
        </label>
        <button type="button" className="nkr-run" onClick={() => void run()} disabled={busy || !question.trim()}>
          {busy ? "reading…" : "read the move"}
        </button>
      </div>

      {error ? <p className="nkr-error">{error}</p> : null}

      {!HULLS.find((h) => h.size === size)?.arm ? (
        <p className="nkr-warn">
          This size is a trained hull, but not on the interval task: the move below is what an untrained arm reads, and
          it means nothing yet. The 300k is the only Ned Kelly.
        </p>
      ) : null}

      {result ? (
        <div className="nkr-out">
          <p className="nkr-move">
            the model's move: <strong>{LABELS[result.move]}</strong>
            <span className="nkr-note">
              {result.pieces} pieces in · six continuations scored · {result.ms.toFixed(0)} ms
            </span>
          </p>
          <table className="nkr-table">
            <thead>
              <tr>
                <th>move</th>
                <th>mean loss of its pieces</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {result.losses.map(([hours, loss]) => {
                const best = Math.min(...result.losses.map(([, l]) => l));
                return (
                  <tr key={hours} className={hours === result.move ? "is-move" : undefined}>
                    <td>{LABELS[hours]}</td>
                    <td>{loss.toFixed(4)}</td>
                    <td>{hours === result.move ? "← read" : loss - best < 0.05 ? "(within 0.05)" : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="nkr-note">
            The prose, the fetch and the window are the harness's; the move is all this model does.
            {HULLS.find((h) => h.size === size)?.arm
              ? " Its checkpoint reads about 10% exact-match on the interval set — this page is the arithmetic, not the quality."
              : " This hull has never been trained on the interval set, so its move is a reading of an untrained arm."}
          </p>
        </div>
      ) : null}

      <p className="nkr-foot">
        {hull && loaded ? (
          <>
            {loaded.bundle.params.toLocaleString()} parameters · {(loaded.bytes / 1024 / 1024).toFixed(2)} MiB ·{" "}
            {hull.layers} layers × {hull.width} · {hull.plan[0] === "parallel" ? "attention + Mamba-2, in parallel" : "attention"} ·
            {" "}{hull.norm} · loaded in {loaded.ms.toFixed(0)} ms
          </>
        ) : (
          <>The 300k hull is 1.4 MiB of float32 weights and a 2,048-piece vocabulary. Nothing is computed on the server.</>
        )}
      </p>
    </div>
  );
}

export default withErrorBoundary(NedKellyRunner, 'NedKellyRunner');
