/**
 * The 7m's ask in the browser (22 November): thorp/chat.py's `answer()` for a five-tool ship, its `_ask_five` loop and
 * its `_ask_rating`, in TypeScript, so the static copy of the chat console answers on a phone as the house does.
 *
 *     const tiny = await loadTiny("/models/7m/");
 *     const reply = await askTiny(tiny, "What time is it?", { thinking: false, tokens: 200 });
 *
 * The five-tool loop (`_ask_five`): `<question>Q` bare (the 7m's scorer gives her no tools block), `<think>` opened
 * when the switch is on and forbidden when it is off; each move is read greedily, at least 256 pieces, up to the stop
 * marks `</tool_call>`, `<end>` and `<tool_response>` (put back by `closed`); a call (marked, or written bare after a
 * thought) is run by the five tools (world.ts) and its result handed back in `<tool_response>`, for at most four
 * calls; a news call is the whole job (its text the answer, its window's card in the call's result); the same call
 * failing the same way twice ends the turn. A rating ask ("Rate this for an Australian audience: ...") is put first
 * as the rating lessons put it: the likeliest of the seven level marks after `<answer><rate>`, then her reasons.
 *
 * What the browser cannot do as the house does: an address in the question is not fetched and kept (the reply's
 * `kept` says so; the address is taken out of the question as the house takes it out); the library is the book and
 * the open page, not every page kept on the house; news is the snapshot in news.json. `news_framed` is not ported:
 * the 7m read the plainly asked news lessons (her `news_plain` stage), so the house asks her unframed too.
 */

import { type JsRunner, browserRunner } from "./sandbox.ts";
import { type BookDoc } from "./library.ts";
import { MAX_CALLS, pyStrip, squash } from "./library.ts";
import { PyJsonError, isDict, loads, plain, rawDecode, truthy } from "./pyjson.ts";
import { type Arranged, type Call, type Card, type NewsDoc, type Page, NAMES, World, cardHours } from "./world.ts";

/** The model as five.ts uses it: model.ts's TinyModel, or a test's stand-in. */
export interface TinyLike {
  context: number;
  eosId: number;
  encode(text: string): number[];
  decode(ids: number[]): string;
  greedy(
    ids: number[],
    n: number,
    opts?: { stopIds?: number[]; banIds?: number[]; stopRepeats?: boolean; onToken?: (id: number) => void },
  ): Promise<{ ids: number[]; stopped: boolean }>;
  lastLogits(ids: number[]): Promise<Float32Array>;
}

// thorp/marks.py
export const M = {
  QUESTION_OPEN: "<question>", ANSWER_OPEN: "<answer>", END: "<end>", THINK_OPEN: "<think>",
  TOOL_CALL_OPEN: "<tool_call>", TOOL_CALL_CLOSE: "</tool_call>",
  TOOL_RESPONSE_OPEN: "<tool_response>", TOOL_RESPONSE_CLOSE: "</tool_response>",
};

// thorp/evaluators/ratings.py
export const LEVELS = ["G", "PG", "M", "MA15+", "R18+", "X18+", "RC"];
const ASK = (text: string) => `<question>Rate this for an Australian audience: ${text}<answer><rate>`;
export const RATE_ASK = /^\s*rate this for an australian audience:\s*/i;

const DECODING = { top_k: 40, top_p: 0.9, repetition_penalty: 1.15 };
const RUN = "7m@c6-aussie-topup";

export interface ToolCallEntry {
  round: number;
  name: string;
  arguments: Record<string, unknown>;
  result: { text: string; mcp_app?: Record<string, unknown>; snapshot?: string | null };
}

export interface Reply {
  run: string;
  step: string | null;
  prompt: string;
  format: "five-tools" | "rating";
  answer: string;
  reasoning: string;
  thinking: "on" | "off" | "auto" | "none";
  rating?: { level: string; odds: Record<string, number> };
  meta: {
    settings: Record<string, unknown>;
    steer: null;
    tool_calls: ToolCallEntry[];
    page: { id: string | null; title: string; url: string | null } | null;
    kept: { url: string; error?: string }[];
    arranged: Arranged | null;
    prompt_tokens: number;
    answer_tokens: number;
    reasoning_tokens: number;
    exchanges: number;
    exchanges_dropped: number;
    seconds: number;
    tok_s: number | null;
    finish: "length" | "stop";
    rendered: string;
  };
}

export interface AskOpts {
  thinking?: boolean | null;
  tokens?: number;
  page?: Page | null;
  cards?: Card[] | null;
  onToken?: (text: string) => void;
  // beyond the house's arguments: where book.json and news.json are (default /models/7m/), or the documents
  // themselves; the js runner (default a Web Worker); the clock (ms) the tools read; what the reply reports
  base?: string;
  book?: BookDoc | null;
  news?: NewsDoc | null;
  runJs?: JsRunner;
  now?: number;
  run?: string;
  step?: string | number | null;
  temperature?: number;
}

// ------------------------------------------------------------------------------------------------ the text helpers

const PLAIN: Record<string, string> = {
  "\u2019": "'", "\u2018": "'", "\u201c": '"', "\u201d": '"', "\u2013": "-", "\u2014": "-", "\u2026": "...",
  "\u00a0": " ", "\u2032": "'", "\u2033": '"',
};

/** `chat.plain_punctuation` */
export function plainPunctuation(text: string): string {
  return (text || "").replace(/[\u2019\u2018\u201c\u201d\u2013\u2014\u2026\u00a0\u2032\u2033]/g, (c) => PLAIN[c]);
}

// Python's whitespace, as `\s` in a str pattern reads it
const PY_WS = "\\t\\n\\x0b\\x0c\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
const URL_RE = new RegExp("https?://[^" + PY_WS + "<>\"'`)\\]]+", "g");

/** `kept_pages.urls_in` */
export function urlsIn(q: string): string[] {
  return (q.match(URL_RE) || []).map((u) => u.replace(/[.,;:!?]+$/, ""));
}

/** `kept_pages.without_urls` */
export function withoutUrls(q: string): string {
  return squash((q || "").replace(URL_RE, " "));
}

/** `browser_tools.closed`: the mark greedy stopped on, put back. */
export function closed(wrote: string, stopped: boolean): string {
  if (!stopped) return wrote;
  if (wrote.lastIndexOf(M.TOOL_CALL_OPEN) > wrote.lastIndexOf(M.TOOL_CALL_CLOSE)) return wrote + M.TOOL_CALL_CLOSE;
  return wrote + M.END;
}

/** `marks.parse_calls`: every call in `<tool_call>…</tool_call>`, Qwen's object or a list of them. */
export function parseCalls(text: string): Call[] {
  const out: Call[] = [];
  for (const m of (text || "").matchAll(/<tool_call>([\s\S]*?)<\/tool_call>/g)) {
    let got: unknown;
    try {
      got = loads(pyStrip(m[1]));
    } catch (e) {
      if (e instanceof PyJsonError) continue;
      throw e;
    }
    const items = Array.isArray(got) ? got : [got];
    for (const item of items) {
      if (!isDict(item)) continue;
      const name = truthy(item.name) ? item.name : item.function;
      if (typeof name !== "string" || !name) continue;
      let args: unknown = Object.hasOwn(item, "arguments") ? item.arguments : Object.hasOwn(item, "args") ? item.args : {};
      if (typeof args === "string") {
        try {
          args = loads(args);
        } catch (e) {
          if (!(e instanceof PyJsonError)) throw e;
          args = { _: args };
        }
      }
      out.push({ name, arguments: isDict(args) ? args : {} });
    }
  }
  return out;
}

/**
 * The names the bundled 7m (7m@c6-aussie-topup, exported 22 November) was taught, before the tool ontology renamed
 * them (24 November, 2f7f1b90). The registry (world.ts) and the Try deck read the dotted names; the weights were never
 * re-exported, so every call she wrote was refused ("no tool named 'js'") until her names were read as the registry's
 * (2 December audit). `current_time` goes to `browser.time`, which this registry still declares.
 */
const LEGACY: Record<string, string> = {
  news: "internet.news", js: "browser.js", lookup: "browser.lookup", current_time: "browser.time",
  time: "browser.time", read_page: "browser.read_page",
};

/**
 * The name part of `steer.repair_tool_call`: a call's name read as the registry's. A trailing closer is dropped
 * (`browser.js))`), an underscore read as the dot (`browser_js`), a bare name taken to the one dotted name it ends
 * (`js` -> `browser.js`), and the pre-ontology names mapped. A name none of these reach is left as written, so the
 * world refuses it in its own words.
 */
export function toolName(raw: string): string {
  const name = raw.replace(/[)\]}"']+$/, "").trim();
  if (NAMES.includes(name)) return name;
  const dotted = name.replace(/_/g, ".");
  if (NAMES.includes(dotted)) return dotted;
  const hits = NAMES.filter((n) => n.endsWith(`.${name}`) || n.replace(/\./g, "_") === name);
  if (hits.length === 1) return hits[0];
  return LEGACY[name] ?? raw;
}

/** `chat._bare_call`: a call written without its mark, after a thought. */
export function bareCall(text: string): Call[] {
  const i = text.indexOf('{"name"');
  if (i < 0) return [];
  let obj: unknown;
  try {
    [obj] = rawDecode(text.slice(i));
  } catch (e) {
    if (e instanceof PyJsonError) return [];
    throw e;
  }
  if (isDict(obj) && typeof obj.name === "string" && NAMES.includes(toolName(obj.name))) {
    const a = Object.hasOwn(obj, "arguments") ? obj.arguments : {};
    if (isDict(a)) return [{ name: obj.name, arguments: truthy(a) ? a : {} }];
  }
  return [];
}

/** `chat._THOUGHT.findall`, each squashed, joined by a space. */
export function thoughtOf(written: string): string {
  const before = written.split(M.ANSWER_OPEN)[0];
  const re = /<think>([\s\S]*?)(?=<tool_call>|<answer>|<think>|<end>|$)/g;
  return [...before.matchAll(re)].map((m) => squash(m[1])).join(" ");
}

/** Python's round(x, n), ties to even on the exact value. */
export function pyRound(x: number, n: number): number {
  if (!Number.isFinite(x)) return x;
  const exact = Math.abs(x).toFixed(Math.min(100, n + 25));
  const tie = new RegExp(`^\\d+\\.\\d{${n}}50*$`).test(exact);
  if (!tie) return Number(x.toFixed(n));
  const f = 10 ** n;
  const lo = Math.floor(Math.abs(x) * f);
  const r = (lo % 2 === 0 ? lo : lo + 1) / f;
  return x < 0 ? -r : r;
}

/** `f"{p:.0%}"` */
function pct(p: number): string {
  const v = p * 100;
  const fl = Math.floor(v);
  const r = v - fl === 0.5 ? (fl % 2 === 0 ? fl : fl + 1) : Math.round(v);
  return `${r}%`;
}

function single(model: TinyLike, mark: string): number | null {
  const ids = model.encode(mark);
  return ids.length === 1 ? ids[0] : null;
}

/** Decoded text streamed as the pieces come, held back while a piece is half a character. */
function streamer(model: TinyLike, emit?: (text: string) => void) {
  const ids: number[] = [];
  let shown = "";
  return {
    onToken: emit
      ? (id: number) => {
          ids.push(id);
          const s = model.decode(ids);
          if (s.startsWith(shown) && !s.endsWith("\ufffd")) {
            if (s.length > shown.length) emit(s.slice(shown.length));
            shown = s;
          }
        }
      : undefined,
  };
}

// ------------------------------------------------------------------------------------------------ the two asks

interface Asked {
  answer: string;
  reasoning: string;
  calls: ToolCallEntry[];
  prompt: string;
  format: "five-tools" | "rating";
  page: { id: string | null; title: string; url: string | null } | null;
  kept: { url: string; error?: string }[];
  arranged: Arranged | null;
  rating?: { level: string; odds: Record<string, number> };
}

/** `chat._ask_rating`; null when the tokeniser has no single-piece level marks. */
export async function askRating(model: TinyLike, question: string, tokens: number, emit?: (t: string) => void): Promise<Asked | null> {
  const ids1: Record<string, number> = {};
  for (const lv of LEVELS) {
    const id = single(model, `<${lv}>`);
    if (id === null) return null;
    ids1[lv] = id;
  }
  if (single(model, "<rate>") === null) return null;
  const text = pyStrip(question.replace(RATE_ASK, ""));
  const prompt = ASK(text);
  const ctx = model.context;
  let ids = [model.eosId, ...model.encode(prompt)];
  if (ids.length > ctx - 64) ids = [model.eosId, ...ids.slice(ids.length - (ctx - 65))];
  const lg = await model.lastLogits(ids);
  const z = LEVELS.map((lv) => lg[ids1[lv]]);
  const top = Math.max(...z);
  const e = z.map((x) => Math.exp(x - top));
  const sum = e.reduce((a, b) => a + b, 0);
  const odds = e.map((x) => x / sum);
  let best = 0;
  for (let i = 1; i < odds.length; i++) if (odds[i] > odds[best]) best = i;
  const level = LEVELS[best];
  const ends = ["<end>", "<eos>"].map((mk) => single(model, mk)).filter((x): x is number => x !== null);
  const got = await model.greedy([...ids, ids1[level]], Math.max(48, Math.min(Math.trunc(tokens), 160)),
    { stopIds: ends, stopRepeats: true, ...streamer(model, emit) });
  const reason = squash(model.decode(got.ids).split("<end>").join(" "));
  const order = LEVELS.map((lv, i) => [lv, odds[i]] as [string, number]).sort((a, b) => b[1] - a[1]);
  const shown = order.slice(0, 3).map(([lv, p]) => `${lv} ${pct(p)}`).join(", ");
  return {
    answer: reason ? `${level}: ${reason}` : level, reasoning: `how sure: ${shown}`, calls: [], prompt,
    format: "rating", page: null, kept: [], arranged: null,
    rating: { level, odds: Object.fromEntries(LEVELS.map((lv, i) => [lv, pyRound(odds[i], 4)])) },
  };
}

const assets = new Map<string, Promise<unknown>>();

function fetched<T>(url: string): Promise<T | null> {
  if (!assets.has(url)) {
    assets.set(url, fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  }
  return assets.get(url) as Promise<T | null>;
}

/** `chat._ask_five` */
export async function askFive(model: TinyLike, question: string, tokens: number, opts: AskOpts): Promise<Asked> {
  const base = (opts.base ?? "/models/7m/").replace(/\/?$/, "/");
  const kept = urlsIn(question).slice(0, 1).map((url) => ({ url, error: "pages are not kept in this copy of the site" }));
  const page = opts.page ?? null;
  const head = `${M.QUESTION_OPEN}${withoutUrls(question) || question}`;
  const ctx = model.context;
  const stops = [M.TOOL_CALL_CLOSE, M.END, M.TOOL_RESPONSE_OPEN].map((mk) => single(model, mk)).filter((x): x is number => x !== null);
  let text = head;
  const calls: ToolCallEntry[] = [];
  let answer: string | null = null;
  const thinking = opts.thinking;
  if (thinking === true) text += M.THINK_OPEN;
  const thinkId = single(model, M.THINK_OPEN);
  const ban = thinking === false && thinkId !== null ? [thinkId] : [];
  const world = new World(
    {
      runJs: opts.runJs ?? browserRunner(),
      book: async () => (opts.book !== undefined ? opts.book : fetched<BookDoc>(`${base}book.json`)),
      news: async () => (opts.news !== undefined ? opts.news : fetched<NewsDoc>(`${base}news.json`)),
    },
    page,
    opts.now ?? Date.now(),
    Array.isArray(opts.cards) ? opts.cards : null,
  );
  for (let rnd = 0; rnd < MAX_CALLS + 1; rnd++) {
    const ids = [model.eosId, ...model.encode(text)];
    // a move gets at least 256 pieces: a js program of a few lines runs past the console's 102 (21 November)
    const room = Math.min(Math.max(256, Math.trunc(tokens)), ctx - ids.length);
    if (room <= 0) break;
    const got = await model.greedy(ids, room, { stopIds: stops, banIds: ban, stopRepeats: true, ...streamer(model, opts.onToken) });
    const out = closed(model.decode(got.ids), got.stopped);
    text += out;
    let found = parseCalls(out);
    if (!found.length) found = bareCall(out);
    if (found.length && calls.length < MAX_CALLS) {
      // read as the registry's names, as the house reads each call through steer.repair_tool_call
      const call = { ...found[0], name: toolName(found[0].name) };
      const result = await world.run(call);
      const entry: ToolCallEntry = { round: rnd + 1, name: call.name, arguments: plain(call.arguments || {}) as Record<string, unknown>,
        result: { text: result } };
      if (call.name === "internet.news") {  // the call is the whole job: the console renders the window's card
        const h = cardHours((call.arguments || {}).hours);
        if (h !== null) {
          const n = await world.news(h);
          if (n.card) entry.result.mcp_app = n.card;
          if (n.snapshot) entry.result.snapshot = n.snapshot;
        }
        calls.push(entry);
        answer = result;
        break;
      }
      calls.push(entry);
      text += `${M.TOOL_RESPONSE_OPEN}${result}${M.TOOL_RESPONSE_CLOSE}`;
      // the same call failing the same way twice ends the turn (22 November)
      if (calls.length >= 2 && result.startsWith("Error") && calls[calls.length - 2].name === call.name
          && calls[calls.length - 2].result.text === result) {
        answer = `(stopped: ${call.name} failed the same way twice: ${result.slice(0, 120)})`;
        break;
      }
      continue;
    }
    const at = out.indexOf(M.ANSWER_OPEN);
    let body = at >= 0 ? out.slice(at + M.ANSWER_OPEN.length) : out;
    body = body.split(M.END)[0];
    for (const mk of [M.TOOL_CALL_OPEN, M.TOOL_CALL_CLOSE, M.THINK_OPEN, M.QUESTION_OPEN]) body = body.split(mk).join(" ");
    answer = squash(body);
    break;
  }
  const written = text.slice(head.length);
  const shown = page ? { id: null, title: page.title, url: page.url ?? null } : null;
  return { answer: answer || "", reasoning: thoughtOf(written), calls, prompt: head, format: "five-tools", page: shown,
    kept, arranged: world.arranged };
}

/** `chat.answer` for the 7m: the reply the console reads. */
export async function askTiny(model: TinyLike, question: string, opts: AskOpts = {}): Promise<Reply> {
  const tokens = opts.tokens ?? 80;
  const started = performance.now();
  const q = plainPunctuation(question);
  // the 7m declares <think>, so the console's switch is hers (chat.abilities)
  const canThink = single(model, M.THINK_OPEN) !== null;
  const thinking = canThink ? opts.thinking ?? null : null;
  let r: Asked | null = null;
  if (RATE_ASK.test(q)) r = await askRating(model, q, tokens, opts.onToken);
  if (r === null) r = await askFive(model, q, tokens, { ...opts, thinking });
  const state = canThink ? (thinking ? "on" : thinking === false ? "off" : "auto") : "none";
  const seconds = (performance.now() - started) / 1000;
  const count = (t: string) => model.encode(t).length;
  const answerTokens = count(r.answer);
  const reply: Reply = {
    run: opts.run ?? RUN,
    step: opts.step === undefined || opts.step === null ? null : typeof opts.step === "number" ? `step-${opts.step}` : opts.step,
    prompt: r.prompt,
    format: r.format,
    answer: r.answer,
    reasoning: r.reasoning,
    thinking: state,
    meta: {
      settings: { temperature: opts.temperature ?? 0.7, max_tokens: tokens, thinking: state, tools: true, ...DECODING,
        steered: false },
      steer: null,
      tool_calls: r.calls,
      page: r.page,
      kept: r.kept,
      arranged: r.arranged,
      prompt_tokens: count(r.prompt),
      answer_tokens: answerTokens,
      reasoning_tokens: r.reasoning ? count(r.reasoning) : 0,
      exchanges: 0,
      exchanges_dropped: 0,
      seconds: pyRound(seconds, 2),
      tok_s: seconds > 0 ? pyRound(answerTokens / seconds, 1) : null,
      finish: answerTokens >= tokens ? "length" : "stop",
      rendered: r.prompt,
    },
  };
  if (r.rating) reply.rating = r.rating;
  return reply;
}
