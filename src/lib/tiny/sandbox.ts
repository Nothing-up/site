/**
 * The `js` tool in the browser (22 November): a Web Worker a script, as thorp/reasoning/sandbox.mjs runs one in a
 * fresh V8 realm on the house.
 *
 * The worker starts with the language's own built-ins and nothing of the browser's: every other name on the worker's
 * global (fetch, XMLHttpRequest, importScripts, WebSocket, setTimeout, navigator, self ...) is taken away before the
 * script runs, so naming one is the same `ReferenceError: fetch is not defined` the house gives. Then the house's own
 * prelude (print and console.log, the clock fixed to the ask's start, Math.random seeded) and, when the console sent
 * the page's movable cards, its `page` actions, copied from sandbox.mjs word for word, and the `units` primitive
 * (units-engine.ts, written from backend/thorp/reasoning/units.mjs). The result is the same text:
 * what the script printed, a line a print, then its last value; `Error: <name>: <message>`; `Error: timed out after
 * 200 ms` (the worker is ended); output over 1,000 characters cut with ` …[cut]`.
 *
 * Differences from the house's realm, none of which a lesson relied on: `eval` and `new Function` work in the worker
 * (the house's realm refuses code from strings), and an engine's own error words are its own (Safari's JavaScriptCore
 * says "Can't find variable: x" where V8 says "x is not defined"; the commonest of these is put in V8's words).
 */

import { UNITS } from "./units-engine.ts";

export const TIME_MS = 200;
export const OUT_CHARS = 1000;

export interface PageCards {
  cards: { id: string; title: string }[];
  hidden: string[];
}

export interface JsJob {
  id?: number;
  code: string;
  now: number | null;
  seed: number;
  time_ms: number;
  out_chars: number;
  page: PageCards | null;
}

export interface JsResult {
  ok: boolean;
  text: string;
  page?: { order: string[]; hidden: string[]; highlight: string | null; changed: boolean };
}

export type JsRunner = (job: JsJob) => Promise<JsResult>;

// sandbox.mjs's PRELUDE and PAGE, verbatim
const PRELUDE = `
"use strict";
(() => {
  const out = globalThis.__out;
  const show = globalThis.__show;
  const print = (...a) => { out.push(a.map((x) => (typeof x === "string" ? x : show(x))).join(" ")); };
  globalThis.print = print;
  globalThis.console = Object.freeze({ log: print, info: print, warn: print, error: print });
  if (globalThis.__now !== null) {
    const Real = Date;
    const NOW = globalThis.__now;
    class FixedDate extends Real {
      constructor(...a) { if (a.length === 0) super(NOW); else super(...a); }
      static now() { return NOW; }
    }
    FixedDate.UTC = Real.UTC; FixedDate.parse = Real.parse;
    globalThis.Date = FixedDate;
  }
  let s = (globalThis.__seed >>> 0) || 1;
  Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (const k of ["__now", "__seed", "__show"]) delete globalThis[k];
})();
`;

const PAGE = `
"use strict";
(() => {
  const st = globalThis.__page;
  delete globalThis.__page;
  const all = st.cards.map((c) => ({ id: String(c.id), title: String(c.title) }));
  const byId = new Map(all.map((c) => [c.id, c]));
  const title = (id) => byId.get(id).title;
  const find = (name) => {
    const n = String(name).trim().toLowerCase();
    let hit = all.filter((c) => c.id.toLowerCase() === n || c.title.toLowerCase() === n);
    if (!hit.length) hit = all.filter((c) => c.title.toLowerCase().includes(n) || c.id.toLowerCase().includes(n));
    if (hit.length === 1) return hit[0].id;
    const names = all.map((c) => c.title).join(", ");
    if (!hit.length) throw new Error("no card called " + JSON.stringify(String(name)) + "; the cards are " + names);
    throw new Error(JSON.stringify(String(name)) + " could be " + hit.map((c) => c.title).join(" or "));
  };
  const shown = () => st.order.filter((id) => !st.hidden.includes(id));
  const say = () => "order: " + shown().map(title).join(", ") +
    (st.hidden.length ? "; hidden: " + st.hidden.map(title).join(", ") : "") +
    (st.highlight ? "; highlighted: " + title(st.highlight) : "");
  const page = {
    cards: () => shown().map((id) => ({ id, title: title(id) })),
    order(names) {
      if (!Array.isArray(names)) names = [names];
      const first = [];
      for (const nm of names) { const id = find(nm); if (!first.includes(id)) first.push(id); }
      st.order = first.concat(st.order.filter((id) => !first.includes(id)));
      st.changed = true;
      return say();
    },
    shuffle() {
      const was = st.order.join("|");
      for (let tries = 0; tries < 20; tries++) {
        const o = st.order.slice();
        for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
        st.order = o;
        if (o.join("|") !== was || o.length < 2) break;
      }
      st.changed = true;
      return say();
    },
    hide(name) { const id = find(name); if (!st.hidden.includes(id)) st.hidden.push(id); st.changed = true; return say(); },
    show(name) { const id = find(name); st.hidden = st.hidden.filter((x) => x !== id); st.changed = true; return say(); },
    highlight(name) { st.highlight = find(name); st.changed = true; return say(); },
  };
  globalThis.page = Object.freeze(page);
})();
`;

/** The worker's whole program: one job in, one result out. Plain JavaScript, so a Blob can carry it; in a closure, so
 * clearing the global leaves its own names alone. */
export const WORKER_SOURCE = `
(() => {
"use strict";
const PRELUDE = ${JSON.stringify(PRELUDE)};
const PAGE = ${JSON.stringify(PAGE)};
const UNITS = ${JSON.stringify(UNITS)};
const KEEP = new Set(("globalThis Object Function Array Number parseFloat parseInt Infinity NaN undefined Boolean " +
  "String Symbol Date Promise RegExp Error AggregateError EvalError RangeError ReferenceError SyntaxError TypeError " +
  "URIError SuppressedError JSON Math Intl ArrayBuffer SharedArrayBuffer Atomics Uint8Array Int8Array Uint16Array " +
  "Int16Array Uint32Array Int32Array Float16Array Float32Array Float64Array Uint8ClampedArray BigUint64Array " +
  "BigInt64Array DataView Map BigInt Set WeakMap WeakSet Proxy Reflect FinalizationRegistry WeakRef decodeURI " +
  "decodeURIComponent encodeURI encodeURIComponent escape unescape eval isFinite isNaN WebAssembly Iterator " +
  "DisposableStack AsyncDisposableStack console").split(" "));
function show(v) {
  if (v === undefined) return undefined;
  if (v === null) return "null";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean" || typeof v === "bigint") return String(v);
  if (typeof v === "function") return "[function]";
  if (typeof v.then === "function") return undefined;
  if (typeof v === "symbol") return String(v);
  // sandbox.mjs's show then reads Date, Map and Set by instanceof, which never holds there: the script's values come
  // from another realm, so a Date is written as JSON writes it and a Map or a Set as {}. The same here.
  try {
    return JSON.stringify(v, (_, x) => (typeof x === "bigint" ? String(x) : x));
  } catch {
    return String(v);
  }
}
function v8words(e) {
  let m = (e && e.message) || String(e);
  const jsc = /^Can't find variable: (.+)$/.exec(m);
  if (jsc) m = jsc[1] + " is not defined";
  return m;
}
self.onmessage = (ev) => {
  const job = ev.data;
  const post = self.postMessage.bind(self);
  const later = setTimeout.bind(self);
  const run = (0, eval);
  const G = globalThis;
  // the realm: the language's built-ins and nothing of the browser's
  for (let o = G; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) {
    for (const k of Object.getOwnPropertyNames(o)) {
      if (KEEP.has(k)) continue;
      try { if (!delete o[k]) Object.defineProperty(o, k, { value: undefined }); } catch { /* left as it is */ }
    }
  }
  const out = [];
  const pg = job.page && Array.isArray(job.page.cards)
    ? { cards: job.page.cards, order: job.page.cards.map((c) => String(c.id)),
        hidden: (job.page.hidden || []).map(String), highlight: null, changed: false }
    : null;
  G.__out = out; G.__show = show; G.__now = Number.isFinite(job.now) ? job.now : null; G.__seed = job.seed || 1;
  G.__page = pg;
  const ms = job.time_ms || ${TIME_MS};
  let ok = true;
  let value;
  const fail = (e) => { ok = false; return "Error: " + ((e && e.name) || "Error") + ": " + v8words(e); };
  let text;
  try {
    run(PRELUDE);
    run(UNITS);
    if (pg) run(PAGE); else delete G.__page;
    post({ start: true });
    value = run(String(job.code ?? ""));
  } catch (e) {
    text = fail(e);
  }
  // after the script's microtasks, as the house's realm (microtaskMode afterEvaluate) runs them before it answers
  later(() => {
    if (text === undefined) {
      try {
        const last = show(value);
        if (last !== undefined && !(out.length && value === undefined)) out.push(last);
        text = out.length ? out.join("\\n") : "(no value)";
      } catch (e) {
        text = fail(e);
      }
    }
    const cap = job.out_chars || ${OUT_CHARS};
    if (text.length > cap) text = text.slice(0, cap) + " …[cut]";
    const res = { id: job.id, ok, text };
    if (pg) res.page = { order: pg.order, hidden: pg.hidden, highlight: pg.highlight, changed: pg.changed };
    post({ done: res });
  }, 0);
};
})();
`;

/** A worker-shaped thing: the browser's Worker, or a test's stand-in for it. */
export interface WorkerLike {
  postMessage(m: unknown): void;
  terminate(): void;
  onmessage: ((e: { data: unknown }) => void) | null;
  onerror: ((e: unknown) => void) | null;
}

/** A runner over any way of starting a worker on WORKER_SOURCE: a fresh worker a script, ended when it answers or
 * runs over its time (the clock starts when the script does, not when the worker is made). */
export function runnerOf(spawn: () => WorkerLike): JsRunner {
  return (job) =>
    new Promise<JsResult>((resolve) => {
      let w: WorkerLike;
      try {
        w = spawn();
      } catch {
        resolve({ ok: false, text: "Error: the sandbox stopped" });
        return;
      }
      let timer: ReturnType<typeof setTimeout> | undefined;
      let guard: ReturnType<typeof setTimeout> | undefined;
      let done = false;
      const finish = (r: JsResult) => {
        if (done) return;
        done = true;
        if (timer) clearTimeout(timer);
        if (guard) clearTimeout(guard);
        try {
          w.terminate();
        } catch {
          /* already gone */
        }
        resolve(r);
      };
      w.onmessage = (e) => {
        const d = (e.data && typeof e.data === 'object' ? e.data : {}) as { start?: unknown; done?: JsResult };
        if (d.start) {
          timer = setTimeout(() => finish({ ok: false, text: `Error: timed out after ${job.time_ms} ms` }), job.time_ms);
        } else if (d.done) {
          finish(d.done);
        }
      };
      w.onerror = () => finish({ ok: false, text: "Error: the sandbox stopped" });
      // a worker that never starts the script (a page that forbids blob workers) is not left waiting
      guard = setTimeout(() => finish({ ok: false, text: "Error: the sandbox stopped" }), 10_000);
      w.postMessage(job);
    });
}

let blobUrl: string | null = null;

/** The browser's runner: a Web Worker from a Blob of WORKER_SOURCE. */
export function browserRunner(): JsRunner {
  return runnerOf(() => {
    if (!blobUrl) blobUrl = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    return new Worker(blobUrl) as unknown as WorkerLike;
  });
}
