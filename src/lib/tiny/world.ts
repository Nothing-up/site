/**
 * The five tools as the browser runs them for the 7m (22 November): thorp/reasoning/runtime.py's `World`, with the
 * house's machinery swapped for the phone's.
 *
 *     browser.js          a Web Worker (sandbox.ts), the clock fixed to the ask's start and Math.random seeded 1, as
 *                         the house's sandbox; `page` is the movable cards the console sends, or absent
 *     browser.lookup      the book (book.json) and the open page's passages, searched by the house's BM25 (library.ts)
 *     browser.time        this device's clock, read in Brisbane
 *     browser.read_page   the page the console passes (its title and main text), or the paragraphs that mention `find`
 *     internet.news       the snapshot in news.json for the hour asked (the grid is 1/4/8/16/24; any other hour is
 *                         declined in the house's words), with a line saying when the snapshot was taken
 */

import { PyFloat, isDict, truthy } from "./pyjson.ts";
import { type BookDoc, type Index, ZONE, libraryOf, pyRepr, renderLookup, renderPage, renderTime, LOOKUP_K } from "./library.ts";
import { type JsRunner, type PageCards, OUT_CHARS, TIME_MS } from "./sandbox.ts";

export interface Call {
  name: string;
  arguments: Record<string, unknown>;
}

const DECLARATIONS: { name: string; properties: Record<string, "integer" | "string">; required: string[] }[] = [
  { name: "internet.news", properties: { hours: "integer" }, required: ["hours"] },
  { name: "browser.js", properties: { code: "string" }, required: ["code"] },
  { name: "browser.lookup", properties: { query: "string" }, required: ["query"] },
  { name: "browser.time", properties: {}, required: [] },
  { name: "browser.read_page", properties: { find: "string" }, required: [] },
];

export const NAMES = DECLARATIONS.map((d) => d.name);

/** `tools.check_call`: what is wrong with a call against the declarations (empty when it is well formed). */
export function checkCall(call: { name: unknown; arguments: unknown }): string[] {
  const decl = DECLARATIONS.find((d) => d.name === call.name);
  if (!decl) return [`no tool named ${typeof call.name === "string" ? pyRepr(call.name) : String(call.name)}`];
  const args = call.arguments;
  if (!isDict(args)) return ["arguments must be an object"];
  const errs = decl.required.filter((r) => !Object.hasOwn(args, r)).map((r) => `missing ${r}`);
  for (const k of Object.keys(args)) if (!Object.hasOwn(decl.properties, k)) errs.push(`unknown argument ${k}`);
  for (const [k, v] of Object.entries(args)) {
    const want = Object.hasOwn(decl.properties, k) ? decl.properties[k] : undefined;
    if (want === "integer" && !(typeof v === "number" && Number.isInteger(v))) errs.push(`${k} must be an integer`);
    if (want === "string" && typeof v !== "string") errs.push(`${k} must be a string`);
  }
  return errs;
}

export interface NewsWindow {
  text: string;
  card: Record<string, unknown>;
}

export interface NewsDoc {
  taken: string | null;
  taken_local?: string;
  grid?: number[];
  declined_text?: string;
  declined_card?: Record<string, unknown>;
  windows?: Record<string, NewsWindow>;
  error?: string;
}

export interface Page {
  title: string;
  text: string;
  url?: string | null;
}

export interface Card {
  id?: string | number | null;
  title?: string | null;
}

export interface Arranged {
  order: string[];
  hidden: string[];
  highlight: string | null;
}

export interface WorldDeps {
  runJs: JsRunner;
  book: () => Promise<BookDoc | null>;
  news: () => Promise<NewsDoc | null>;
}

const NO_NEWS = "the news could not be read: this copy of the site has no news snapshot";

export class World {
  now: number;
  page: Page | null;
  cards: { id: string; title: string }[];
  arranged: Arranged | null = null;
  private ix: Index | null = null;
  private deps: WorldDeps;

  constructor(deps: WorldDeps, page: Page | null, now: number, cards: Card[] | null) {
    this.deps = deps;
    this.page = page;
    this.now = now;
    this.cards = (cards || [])
      .filter((c) => truthy(c && c.id))
      .map((c) => ({ id: String(c.id), title: String(c.title || c.id) }));
  }

  private pageNow(): PageCards | null {
    if (!this.cards.length) return null;
    if (this.arranged === null) return { cards: this.cards, hidden: [] };
    const by = new Map(this.cards.map((c) => [c.id, c]));
    return { cards: this.arranged.order.filter((i) => by.has(i)).map((i) => by.get(i)!), hidden: this.arranged.hidden };
  }

  private async library(): Promise<Index | null> {
    if (this.ix) return this.ix;
    const doc = await this.deps.book();
    if (!doc) return null;
    // the open page joins the library, as a kept page does on the house
    this.ix = libraryOf(doc, this.page ? [[this.page.title || "", this.page.text || ""]] : []);
    return this.ix;
  }

  async run(call: Call): Promise<string> {
    const { name } = call;
    const args = call.arguments || {};
    const errs = checkCall(call);
    if (errs.length) return "Error: " + errs.join("; ");
    if (name === "browser.js") {
      const page = this.pageNow();
      const r = await this.deps.runJs({ code: args.code as string, now: this.now, seed: 1, time_ms: TIME_MS,
        out_chars: OUT_CHARS, page });
      if (page !== null && r.page && r.page.changed) {
        const was = this.arranged ? this.arranged.highlight : null;
        this.arranged = { order: r.page.order, hidden: r.page.hidden, highlight: r.page.highlight || was || null };
      }
      return r.text;
    }
    if (name === "browser.lookup") {
      const ix = await this.library();
      if (!ix) return "Error: the library could not be read";
      const q = args.query as string;
      return renderLookup(ix.search(q, LOOKUP_K), q);
    }
    if (name === "browser.time") return renderTime(this.now, ZONE);
    if (name === "browser.read_page") {
      if (!this.page) return "there is no page open";
      return renderPage(this.page.title || "", this.page.text || "", args.find as string | undefined);
    }
    if (name === "internet.news") return (await this.news(args.hours as number)).text;
    return `Error: no tool named ${pyRepr(String(name))}`;
  }

  /** The snapshot's text for an hour (and its card, for the console), or the house's decline off the grid. */
  async news(hours: number): Promise<{ text: string; card: Record<string, unknown> | null; snapshot: string | null }> {
    const doc = await this.deps.news();
    if (!doc || !doc.windows || doc.error) return { text: (doc && doc.error) || NO_NEWS, card: null, snapshot: null };
    const grid = doc.grid || [1, 4, 8, 16, 24];
    if (!grid.includes(hours)) {
      const card = doc.declined_card ? { ...doc.declined_card, ask: `the last ${hours} hours` } : null;
      return { text: doc.declined_text || "declined: that is not a window this ship offers", card, snapshot: null };
    }
    let w = doc.windows[String(hours)];
    if (!w) {  // a snapshot short of a window: the nearest one it has
      const have = Object.keys(doc.windows).map(Number);
      const near = have.sort((a, b) => Math.abs(a - hours) - Math.abs(b - hours) || a - b)[0];
      w = doc.windows[String(near)];
    }
    const when = doc.taken_local || doc.taken || "an earlier time";
    return { text: `${w.text}\nsnapshot of ${when}`, card: w.card, snapshot: doc.taken };
  }
}

/** `int(args.get("hours") or 8)`: the hours the console's card is drawn for, or null where Python's int() fails. */
export function cardHours(v: unknown): number | null {
  if (!truthy(v)) return 8;
  if (v instanceof PyFloat) return Number.isFinite(v.value) ? Math.trunc(v.value) : null;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "number") return Math.trunc(v);
  if (typeof v === "string" && /^\s*[+-]?\d+\s*$/.test(v)) return parseInt(v, 10);
  return null;
}
