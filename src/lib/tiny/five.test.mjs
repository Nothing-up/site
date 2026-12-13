/**
 * The browser's five-tool ask (five.ts) held to the house's (22 November).
 *
 *     node frontend/src/lib/tiny/five.test.mjs            # the fake-model loop tests and the tools' parity
 *     node frontend/src/lib/tiny/five.test.mjs --real     # and the 7m's ten asks against five-asks.json
 *
 * The parity file five-parity.json is Python's own output (backend/scripts/export_browser_tools.py --parity): the
 * book's search for 23 queries, the page and cut helpers, the clock's text, and 48 tool moves run by `runtime.World`
 * with a page and cards and without. The loop tests drive askTiny with a fake model that replays fixed moves.
 * The js tool runs here in a Node worker thread on the same WORKER_SOURCE the browser's Web Worker runs.
 * Exit status 1 on a failure.
 */

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { Worker } from "node:worker_threads";

import { askTiny, parseCalls, bareCall, plainPunctuation, closed, thoughtOf, pyRound, toolName } from "./five.ts";
import { libraryOf, cut, pagePassages, renderPage, renderTime } from "./library.ts";
import { WORKER_SOURCE, runnerOf } from "./sandbox.ts";
import { World } from "./world.ts";
import { plain } from "./pyjson.ts";

const here = dirname(fileURLToPath(import.meta.url));
const pub = resolve(here, "../../../public/models/7m");
const P = JSON.parse(await readFile(join(here, "five-parity.json"), "utf8"));
const BOOK = JSON.parse(await readFile(join(pub, "book.json"), "utf8"));
const NEWS = JSON.parse(await readFile(join(pub, "news.json"), "utf8"));

let failed = 0;
let passed = 0;
function check(name, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a === b) {
    passed++;
    return true;
  }
  failed++;
  console.log(`FAIL ${name}\n  got  ${a.slice(0, 400)}\n  want ${b.slice(0, 400)}`);
  return false;
}

// the js runner: a Node worker thread made to look like a Web Worker
const SHIM = `
const { parentPort } = require("node:worker_threads");
globalThis.self = globalThis;
globalThis.postMessage = (m) => parentPort.postMessage(m);
parentPort.on("message", (d) => globalThis.onmessage({ data: d }));
`;
const nodeRunJs = runnerOf(() => {
  const w = new Worker(SHIM + WORKER_SOURCE, { eval: true });
  const shell = {
    onmessage: null,
    onerror: null,
    postMessage: (m) => w.postMessage(m),
    terminate: () => w.terminate(),
  };
  w.on("message", (d) => shell.onmessage?.({ data: d }));
  w.on("error", (e) => shell.onerror?.(e));
  return shell;
});

// ------------------------------------------------------------------------------------------------ the tools' parity

{
  const ix = libraryOf(BOOK);
  let same = 0;
  for (const c of P.cases) {
    const hits = ix.search(c.query, 3);
    const ok = JSON.stringify(hits) === JSON.stringify(c.hits);
    if (ok) same++;
    check(`lookup ${JSON.stringify(c.query)} hits`, hits, c.hits);
  }
  console.log(`book search: ${same} of ${P.cases.length} queries give Python's hits, in Python's order`);
  const [title, text] = [P.worlds[0].page.title, P.worlds[0].page.text];
  check("page_passages", pagePassages(title, text), P.page.passages);
  check("render_page", [null, "hobart", "sydney", ""].map((f) => renderPage(title, text, f)), P.page.render);
  check("cut", [cut("word ".repeat(80), 50), cut("nospaceatall".repeat(10), 20), cut("a, b; c: d e f", 9),
    cut("ab " + "é".repeat(30) + " \u{1F600} tail end", 34)], P.page.cut);
  check("render_time", P.times.map((t) => renderTime(t.ms)), P.times.map((t) => t.text));
  check("plain_punctuation", plainPunctuation("G’day “mate” — well…"), P.plain);
}

for (const w of P.worlds) {
  const world = new World({ runJs: nodeRunJs, book: async () => BOOK, news: async () => NEWS }, w.page, P.now_ms, w.cards);
  let same = 0;
  for (const s of w.steps) {
    const calls = parseCalls(s.out);
    const got = calls.length ? calls : bareCall(s.out);
    const okCalls = check(`${w.label}: parse ${s.out.slice(0, 60)}`, plain(got), s.calls);
    const result = got.length ? await world.run(got[0]) : null;
    // the house retired browser.time into browser.js (it now refuses the name); this registry keeps the clock, the
    // tool the bundled 7m was taught and the Try deck's clock asks want (2 December)
    const want = s.result === "Error: no tool named 'browser.time'" ? renderTime(P.now_ms) : s.result;
    const okRes = check(`${w.label}: result of ${s.out.slice(0, 60)}`, result, want);
    const okArr = check(`${w.label}: arranged after ${s.out.slice(0, 60)}`, world.arranged, s.arranged);
    if (okCalls && okRes && okArr) same++;
  }
  console.log(`tool moves (${w.label}): ${same} of ${w.steps.length} parse, run and arrange as runtime.World does`);
}

// ------------------------------------------------------------------------------------------------ the loop, faked

const MARKS = ["<bos>", "<eos>", "<question>", "<answer>", "<end>", "<tool_call>", "</tool_call>", "<tool_response>",
  "</tool_response>", "<think>", "</think>", "<rate>", "<G>", "<PG>", "<M>", "<MA15+>", "<R18+>", "<X18+>", "<RC>"];

/** A model whose pieces are the marks and single characters, writing the moves it is given in turn. */
function fakeModel(moves, { logits = null, thinkMark = true } = {}) {
  const marks = thinkMark ? MARKS : MARKS.filter((m) => m !== "<think>");
  const id = new Map(marks.map((m, i) => [m, i + 2]));
  const eosId = 1;
  const chars = new Map();
  const back = new Map([...id].map(([m, i]) => [i, m]));
  const encode = (text) => {
    const out = [];
    let i = 0;
    outer: while (i < text.length) {
      for (const m of marks) {
        if (text.startsWith(m, i)) {
          out.push(id.get(m));
          i += m.length;
          continue outer;
        }
      }
      const c = String.fromCodePoint(text.codePointAt(i));
      if (!chars.has(c)) {
        const n = 100 + chars.size;
        chars.set(c, n);
        back.set(n, c);
      }
      out.push(chars.get(c));
      i += c.length;
    }
    return out;
  };
  const calls = [];
  const model = {
    context: 4096,
    eosId,
    calls,
    encode,
    decode: (ids) => ids.map((i) => back.get(i) ?? "").join(""),
    async greedy(ids, n, opts = {}) {
      calls.push({ prompt: model.decode(ids.slice(1)), n, opts: { stopIds: opts.stopIds, banIds: opts.banIds, stopRepeats: opts.stopRepeats } });
      const move = moves.shift() ?? "<end>";
      const stops = new Set([...(opts.stopIds || []), eosId]);
      const out = [];
      for (const t of encode(move)) {
        if (stops.has(t)) return { ids: out, stopped: true };
        if ((opts.banIds || []).includes(t)) throw new Error("a banned piece was written");
        if (out.length >= n) return { ids: out, stopped: false };
        out.push(t);
        opts.onToken?.(t);
      }
      return { ids: out, stopped: false };
    },
    async lastLogits() {
      const lg = new Float32Array(200).fill(-5);
      for (const [m, v] of Object.entries(logits || {})) lg[id.get(m)] = v;
      return lg;
    },
  };
  return model;
}

const NOW = P.now_ms;
const base = { runJs: nodeRunJs, book: BOOK, news: NEWS, now: NOW, tokens: 200, thinking: false };

{
  // the time: a marked call, its result handed back, then the answer
  const m = fakeModel(['<tool_call>{"name": "current_time", "arguments": {}}</tool_call>', "<answer>It is 6:53 on Sunday morning.<end>"]);
  let streamed = "";
  const r = await askTiny(m, "What time is it?", { ...base, onToken: (t) => (streamed += t) });
  check("time: answer", r.answer, "It is 6:53 on Sunday morning.");
  // she writes the pre-ontology name; the call is recorded under the registry's (2 December)
  check("time: calls", r.meta.tool_calls, [{ round: 1, name: "browser.time", arguments: {},
    result: { text: "Sunday 22 November 2026, 06:53, Australia/Brisbane (UTC+10:00)" } }]);
  check("time: second prompt", m.calls[1].prompt, '<question>What time is it?<tool_call>{"name": "current_time", "arguments": {}}</tool_call><tool_response>Sunday 22 November 2026, 06:53, Australia/Brisbane (UTC+10:00)</tool_response>');
  check("time: stops, ban, floor", m.calls[0].opts, { stopIds: [8, 6, 9], banIds: [11], stopRepeats: true });
  check("time: 256-piece floor", m.calls[0].n, 256);
  check("time: shape", [r.format, r.thinking, r.prompt, r.meta.finish, r.meta.settings.tools, r.meta.kept, r.meta.arranged, r.meta.page],
    ["five-tools", "off", "<question>What time is it?", "stop", true, [], null, null]);
  check("time: streamed", streamed, '<tool_call>{"name": "current_time", "arguments": {}}<answer>It is 6:53 on Sunday morning.');
}
{
  // a bare call after a thought, read as the call it plainly is
  const m = fakeModel(['<think>A few lines of arithmetic will do it. {"name": "js", "arguments": {"code": "240 - 87"}}<end>',
    "<answer>You have 153 dollars left.<end>"]);
  const r = await askTiny(m, "I had 240 dollars and spent 87. How much is left?", { ...base, thinking: null });
  check("bare: result", r.meta.tool_calls.map((c) => c.result.text), ["153"]);
  check("bare: answer", r.answer, "You have 153 dollars left.");
  check("bare: thought", r.reasoning, 'A few lines of arithmetic will do it. {"name": "js", "arguments": {"code": "240 - 87"}}');
  check("bare: thinking auto, no ban", [r.thinking, m.calls[0].opts.banIds], ["auto", []]);
}
{
  // the same call failing the same way twice ends the turn
  const call = '<tool_call>{"name": "js", "arguments": {"code": "page.order([\\"Leaderboard\\"])"}}</tool_call>';
  const m = fakeModel([call, call, "<answer>never read<end>"]);
  const r = await askTiny(m, "Put the leaderboard first.", base);
  check("repeat: answer", r.answer, "(stopped: browser.js failed the same way twice: Error: ReferenceError: page is not defined)");
  check("repeat: calls", r.meta.tool_calls.length, 2);
  check("repeat: moves read", m.calls.length, 2);
}
{
  // with the page's cards, the program arranges them and the reply carries it
  const m = fakeModel(['<tool_call>{"name": "js", "arguments": {"code": "page.order([\\"Leaderboard\\"])"}}</tool_call>',
    '<tool_call>{"name": "js", "arguments": {"code": "page.highlight(\\"library\\")"}}</tool_call>', "<answer>Done.<end>"]);
  const cards = [{ id: "new-here", title: "New here" }, { id: "leaderboard", title: "Leaderboard" }, { id: "library", title: "The Library" }];
  const r = await askTiny(m, "Put the leaderboard first.", { ...base, cards });
  check("cards: results", r.meta.tool_calls.map((c) => c.result.text), ["order: Leaderboard, New here, The Library",
    "order: Leaderboard, New here, The Library; highlighted: The Library"]);
  check("cards: arranged", r.meta.arranged, { order: ["leaderboard", "new-here", "library"], hidden: [], highlight: "library" });
}
{
  // news ends the turn: its text the answer, the window's card in the call's result
  const m = fakeModel(['<tool_call>{"name": "news", "arguments": {"hours": 1}}</tool_call>', "<answer>never read<end>"]);
  const r = await askTiny(m, "any news in the past hour?", base);
  const want = `${NEWS.windows["1"].text}\nsnapshot of ${NEWS.taken_local}`;
  check("news: answer", r.answer, want);
  check("news: card", [r.meta.tool_calls[0].result.mcp_app?.window?.hours, r.meta.tool_calls[0].result.snapshot], [1, NEWS.taken]);
  check("news: one move", m.calls.length, 1);
  const m2 = fakeModel(['<tool_call>{"name": "news", "arguments": {"hours": 6}}</tool_call>']);
  const r2 = await askTiny(m2, "news for the last 6 hours", base);
  check("news: off the grid", [r2.answer, r2.meta.tool_calls[0].result.mcp_app?.declined], ["declined: that is not a window this ship offers", true]);
  const m3 = fakeModel(['<tool_call>{"name": "news", "arguments": {"hours": 8.0}}</tool_call>']);
  const r3 = await askTiny(m3, "news?", base);
  check("news: a float is refused, and still ends the turn", [r3.answer, r3.meta.tool_calls[0].arguments, r3.meta.tool_calls[0].result.mcp_app?.window?.hours],
    ["Error: hours must be an integer", { hours: 8 }, 8]);
  const m4 = fakeModel(['<tool_call>{"name": "news", "arguments": {"hours": 4}}</tool_call>']);
  const r4 = await askTiny(m4, "news?", { ...base, news: null });
  check("news: no snapshot", r4.answer, "the news could not be read: this copy of the site has no news snapshot");
}
{
  // four calls at most: the fifth move is read as the answer
  const c = '<tool_call>{"name": "lookup", "arguments": {"query": "Liberty Machine"}}</tool_call>';
  const c2 = '<tool_call>{"name": "current_time", "arguments": {}}</tool_call>';
  const m = fakeModel([c, c2, c, c2, 'The Liberty Machine is the queue.<tool_call>{"name": "js", "arguments": {"code": "1"}}</tool_call>']);
  const r = await askTiny(m, "What does the book say about the Liberty Machine?", base);
  check("max calls: four run", r.meta.tool_calls.map((x) => x.round), [1, 2, 3, 4]);
  check("max calls: the fifth is the answer", r.answer, 'The Liberty Machine is the queue. {"name": "js", "arguments": {"code": "1"}}');
  check("max calls: lookup text", r.meta.tool_calls[0].result.text.split("\n")[0], P.worlds[1].steps.find((s) => s.out.includes("Liberty Machine")).result.split("\n")[0]);
}
{
  // thinking on: the turn opens at a thought, and the thought is the reasoning
  const m = fakeModel(["The person is greeting me.</think><answer>G'day! I'm the 7m.<end>"]);
  const r = await askTiny(m, "G’day, who are you?", { ...base, thinking: true });
  check("think: prompt", m.calls[0].prompt, "<question>G'day, who are you?<think>");
  check("think: reasoning and answer", [r.reasoning, r.answer, r.thinking], ["The person is greeting me.</think>", "G'day! I'm the 7m.", "on"]);
  check("think: thoughtOf", thoughtOf("<think>a  b<tool_call>x</tool_call><think> c <answer>d"), "a b c");
}
{
  // an answer with no marks, run to the cap; a model with no <think> piece has no switch
  const m = fakeModel(["x".repeat(300)], { thinkMark: false });
  const r = await askTiny(m, "Book me a flight to Hobart.", { ...base, thinking: true, tokens: 80 });
  check("cap: answer", [r.answer.length, r.meta.finish, r.thinking, m.calls[0].prompt], [256, "length", "none", "<question>Book me a flight to Hobart."]);
}
{
  // an address in the question is taken out and not kept; the page is read and searched
  const page = { title: P.worlds[0].page.title, text: P.worlds[0].page.text, url: "https://example.com/p" };
  const m = fakeModel(['<tool_call>{"name": "read_page", "arguments": {"find": "Hobart"}}</tool_call>',
    '<tool_call>{"name": "lookup", "arguments": {"query": "Hobart"}}</tool_call>', "<answer>It mentions Hobart.<end>"]);
  const r = await askTiny(m, "What is this page about? https://example.com/x.", { ...base, page });
  check("page: prompt", r.prompt, "<question>What is this page about?");
  check("page: kept", r.meta.kept, [{ url: "https://example.com/x", error: "pages are not kept in this copy of the site" }]);
  const want = P.worlds[0].steps.filter((s) => s.out.includes('"Hobart"'));
  check("page: results", r.meta.tool_calls.map((c) => c.result.text), [want.find((s) => s.out.includes("read_page")).result, want.find((s) => s.out.includes("lookup")).result]);
  check("page: shown", r.meta.page, { id: null, title: page.title, url: page.url });
}
{
  // a rating ask: the likeliest level mark, the odds, then the reasons
  const m = fakeModel([" Mild themes and some coarse language.<end>"], { logits: { "<G>": 1, "<PG>": 2.5, "<M>": 3, "<RC>": -2 } });
  const r = await askTiny(m, "Rate this for an Australian audience:  A comic with occasional mild swearing.", base);
  check("rating: prompt", r.prompt, "<question>Rate this for an Australian audience: A comic with occasional mild swearing.<answer><rate>");
  check("rating: answer", r.answer, "M: Mild themes and some coarse language.");
  check("rating: reasoning", r.reasoning, "how sure: M 57%, PG 35%, G 8%");
  check("rating: prefix and budget", [m.calls[0].prompt.endsWith("<rate><M>"), m.calls[0].n, m.calls[0].opts.stopIds], [true, 160, [6, 3]]);
  check("rating: format", [r.format, r.meta.tool_calls, r.rating.level, Object.keys(r.rating.odds).length], ["rating", [], "M", 7]);
}
{
  check("closed", [closed("a<tool_call>{", true), closed("a", true), closed("a", false)], ["a<tool_call>{</tool_call>", "a<end>", "a"]);
  check("pyRound", [pyRound(0.03125, 4), pyRound(0.03135, 4), pyRound(2.675, 2), pyRound(1.5, 0), pyRound(2.5, 0)], [0.0312, 0.0314, 2.67, 2, 2]);
}

// ------------------------------------------------------------------------------------------------ the real 7m

if (process.argv.includes("--real")) {
  const { loadTiny } = await import("./model.ts");
  globalThis.fetch = async (url) => {
    const path = join(pub, String(url).replace(/^.*\/models\/7m\//, ""));
    const buf = await readFile(path);
    return { ok: true, status: 200, json: async () => JSON.parse(buf.toString("utf8")),
      arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) };
  };
  const ref = JSON.parse(await readFile(join(here, "five-asks.json"), "utf8"));
  const tiny = await loadTiny("/models/7m/");
  const tags = Object.keys(ref.asks[0].python);
  const same = Object.fromEntries(tags.map((t) => [t, 0]));
  for (const a of ref.asks) {
    const t0 = performance.now();
    const r = await askTiny(tiny, a.question, { runJs: nodeRunJs, book: BOOK, news: NEWS, now: ref.now_ms, tokens: 200,
      thinking: false, page: a.page, cards: a.cards });
    const secs = ((performance.now() - t0) / 1000).toFixed(1);
    const mine = { answer: r.answer, reasoning: r.reasoning, format: r.format,
      calls: r.meta.tool_calls.map((c) => [c.name, c.arguments, c.name === "internet.news" ? null : c.result.text]) };
    const marks = [];
    for (const t of tags) {
      const py = a.python[t];
      const theirs = { answer: py.answer, reasoning: py.reasoning, format: py.format,
        // five-asks.json was written on 22 November, before the rename, and her checkpoint is no longer kept to write
        // it again: its names are read as the registry's, as the loop reads hers
        calls: py.tool_calls.map((c) => [toolName(c.name), c.arguments, toolName(c.name) === "internet.news" ? null : c.result.text]) };
      const news = mine.calls.some((c) => c[0] === "internet.news");
      const ok = JSON.stringify(mine) === JSON.stringify(theirs) || (news && JSON.stringify({ ...mine, answer: "" }) === JSON.stringify({ ...theirs, answer: "" }));
      if (ok) same[t]++;
      marks.push(`${t} ${ok ? "same" : "DIFFERENT"}`);
      if (!ok) console.log(`  ${t}: ${JSON.stringify(theirs).slice(0, 300)}`);
    }
    console.log(`${a.question.slice(0, 50).padEnd(50)} ${secs}s  ${marks.join(", ")}\n  browser: ${JSON.stringify(mine).slice(0, 300)}`);
  }
  console.log(`real asks: ${tags.map((t) => `${same[t]} of ${ref.asks.length} as Python's ${t} model`).join("; ")}`);
}

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
