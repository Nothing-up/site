/**
 * The five tools' text, as the house writes it (22 November): the book's search and the result formats of
 * thorp/reasoning/tools.py, index.py, book.py and runtime.py, ported so the browser gives back the same text byte for
 * byte (tools.py: "the browser must give back the same text byte for byte").
 *
 * Python counts and cuts strings by code point and splits on its own whitespace (`str.split()`, `\s`); the helpers
 * here do the same, so a passage with an emoji or a non-breaking space is cut where Python cuts it.
 */

// Python's whitespace (str.isspace, and `\s` in a str pattern)
const WS = "\\t\\n\\x0b\\x0c\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
const WS_RUN = new RegExp(`[${WS}]+`);
const WS_ONE = new RegExp(`^[${WS}]$`);

export const ZONE = "Australia/Brisbane";

/** `s.split()` */
export function pySplit(s: string): string[] {
  return s.split(WS_RUN).filter((x) => x !== "");
}

/** `" ".join(s.split())` */
export function squash(s: string): string {
  return pySplit(s).join(" ");
}

/** `s.strip()`, or `s.strip(chars)` */
export function pyStrip(s: string, chars?: string): string {
  const cps = Array.from(s);
  const drop = (c: string) => (chars === undefined ? WS_ONE.test(c) : chars.includes(c));
  let a = 0;
  let b = cps.length;
  while (a < b && drop(cps[a])) a++;
  while (b > a && drop(cps[b - 1])) b--;
  return cps.slice(a, b).join("");
}

export function pyRstrip(s: string, chars: string): string {
  const cps = Array.from(s);
  let b = cps.length;
  while (b > 0 && chars.includes(cps[b - 1])) b--;
  return cps.slice(0, b).join("");
}

/** len(s), in code points */
export function pyLen(s: string): number {
  let n = 0;
  for (const _ of s) n++;
  return n;
}

/** s[:n], in code points, with Python's negative n */
export function pyHead(s: string, n: number): string {
  const cps = Array.from(s);
  return cps.slice(0, n < 0 ? Math.max(0, cps.length + n) : n).join("");
}

/** repr(s) for a str, as `f"{name!r}"` writes it */
export function pyRepr(s: string): string {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  let out = q;
  for (const c of s) {
    const n = c.codePointAt(0)!;
    if (c === "\\") out += "\\\\";
    else if (c === q) out += "\\" + q;
    else if (c === "\n") out += "\\n";
    else if (c === "\r") out += "\\r";
    else if (c === "\t") out += "\\t";
    else if (n < 0x20 || n === 0x7f) out += "\\x" + n.toString(16).padStart(2, "0");
    else if (n >= 0x80 && n < 0xa0) out += "\\x" + n.toString(16).padStart(2, "0");
    else if (n >= 0xd800 && n < 0xe000) out += "\\u" + n.toString(16).padStart(4, "0");
    else out += c;
  }
  return out + q;
}

// ------------------------------------------------------------------------------------------------ tools.py

export const LOOKUP_K = 3;
export const PASSAGE_CHARS = 280;
export const PAGE_CHARS = 1200;
export const MAX_CALLS = 4;

/** `tools.cut`: at most n characters, ended at a word, with an ellipsis when cut. */
export function cut(text: string, n: number): string {
  const t = Array.from(squash(text));
  if (t.length <= n) return t.join("");
  // t.rfind(" ", 0, n), with Python's reading of a negative end
  let end = n < 0 ? Math.max(0, t.length + n) : Math.min(n, t.length);
  let at = -1;
  for (let i = end - 1; i >= 0; i--) {
    if (t[i] === " ") {
      at = i;
      break;
    }
  }
  return pyRstrip(pyHead(t.join(""), at), ",;:") + " …";
}

export function renderLookup(hits: [string, string][], query: string): string {
  if (!hits.length) return `no passage found for "${query}"`;
  return hits
    .slice(0, LOOKUP_K)
    .map(([t, p], i) => `[${i + 1}] ${t}: ${cut(p, PASSAGE_CHARS)}`)
    .join("\n");
}

export function renderPage(title: string, text: string, find?: string | null): string {
  let paras = text
    .split("\n")
    .map((p) => pyStrip(p))
    .filter((p) => p !== "");
  if (find) {
    const f = find.toLowerCase();
    paras = paras.filter((p) => p.toLowerCase().includes(f));
    if (!paras.length) return `the page "${title}" does not mention "${find}"`;
  }
  return `${title}\n` + cut(paras.join(" "), PAGE_CHARS - pyLen(title) - 1);
}

/** `tools.render_time`: `Sunday 22 November 2026, 06:53, Australia/Brisbane (UTC+10:00)`. */
export function renderTime(nowMs: number, zone: string = ZONE): string {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: zone, weekday: "long", year: "numeric", month: "long", day: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(new Date(nowMs))) p[x.type] = x.value;
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
    "November", "December"];
  const hour = Number(p.hour) % 24;
  const wall = Date.UTC(Number(p.year), months.indexOf(p.month), Number(p.day), hour, Number(p.minute), Number(p.second));
  const off = Math.round((wall - Math.floor(nowMs / 1000) * 1000) / 60000);
  const a = Math.abs(off);
  const zoneOff = `${off < 0 ? "-" : "+"}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
  const hh = String(hour).padStart(2, "0");
  return `${p.weekday} ${Number(p.day)} ${p.month} ${p.year}, ${hh}:${p.minute}, ${zone} (UTC${zoneOff})`;
}

// ------------------------------------------------------------------------------------------------ book.py, runtime.py

const SENT = new RegExp(`(?<=[.?!])["'”’)]?[${WS}]+(?=["'“‘(]?[A-Z0-9])`);

/** `book.sentences` */
export function sentences(para: string): string[] {
  return para
    .split(SENT)
    .map((s) => pyStrip(s))
    .filter((s) => s !== "");
}

/** `runtime.page_passages`: a page cut as the book is, whole sentences, at most a passage's length each. */
export function pagePassages(title: string, text: string): [string, string][] {
  const out: [string, string][] = [];
  for (const para of text.split("\n").filter((p) => pyStrip(p) !== "")) {
    let cur = "";
    for (const s of sentences(squash(para))) {
      if (cur && pyLen(cur) + 1 + pyLen(s) > PASSAGE_CHARS) {
        out.push([title, cur]);
        cur = s;
      } else {
        cur = pyStrip(`${cur} ${s}`);
      }
    }
    if (pyLen(cur) >= 40) out.push([title, cur]);
  }
  return out;
}

// ------------------------------------------------------------------------------------------------ index.py

export interface BookDoc {
  book: string;
  digest: string;
  search: { k1: number; b: number; lede_chars: number; stop: string[] };
  by_title: Record<string, number>;
  passages: [string, string][];
}

const WORD = /[a-z0-9]+/g;

export class Index {
  titles: string[] = [];
  ledes: string[] = [];
  postings = new Map<string, [number, number][]>();
  lengths: number[] = [];
  byTitle = new Map<string, number>();
  k1 = 1.2;
  b = 0.75;
  ledeChars = 400;
  stop = new Set<string>();

  words(text: string): string[] {
    return (text.toLowerCase().match(WORD) || []).filter((w) => !this.stop.has(w));
  }

  /** One passage added, as book.build and runtime.library add theirs (the title counts three times). */
  add(title: string, text: string): void {
    const doc = this.titles.length;
    this.titles.push(title);
    this.ledes.push(text);
    const tw = this.words(title);
    const tf = new Map<string, number>();
    for (const w of [...this.words(text), ...tw, ...tw, ...tw]) tf.set(w, (tf.get(w) || 0) + 1);
    let n = 0;
    for (const [w, c] of tf) {
      n += c;
      let pl = this.postings.get(w);
      if (!pl) this.postings.set(w, (pl = []));
      pl.push([doc, c]);
    }
    this.lengths.push(n);
  }

  /** `Index.search`: the k best (title, opening) for a query by BM25; an exact title match comes first. */
  search(query: string, k = 3): [string, string][] {
    const q = this.words(query);
    const scores = new Map<number, number>();
    const n = this.titles.length;
    let total = 0;
    for (const x of this.lengths) total += x;
    const avg = n ? total / n : 1.0;
    const K1 = this.k1;
    const B = this.b;
    for (const w of new Set(q)) {
      const plist = this.postings.get(w);
      if (!plist) continue;
      const idf = Math.log(1 + (n - plist.length + 0.5) / (plist.length + 0.5));
      for (const [doc, tf] of plist) {
        scores.set(doc, (scores.get(doc) || 0) + (idf * tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * this.lengths[doc]) / avg)));
      }
    }
    const exact = this.byTitle.get(pyStrip(query).toLowerCase());
    if (exact !== undefined) scores.set(exact, (scores.get(exact) || 0) + 1e6);
    const best = [...scores.keys()].sort((a, c) => scores.get(c)! - scores.get(a)! || a - c).slice(0, k);
    return best.map((d) => [this.titles[d], pyHead(this.ledes[d], this.ledeChars)]);
  }
}

/** The book's index from book.json (backend/scripts/export_browser_tools.py), with the open page's passages added as
 * runtime.library adds the kept pages'. */
export function libraryOf(doc: BookDoc, pages: [string, string][] = []): Index {
  const ix = new Index();
  ix.k1 = doc.search.k1;
  ix.b = doc.search.b;
  ix.ledeChars = doc.search.lede_chars;
  ix.stop = new Set(doc.search.stop);
  for (const [t, p] of doc.passages) ix.add(t, p);
  for (const [k, v] of Object.entries(doc.by_title)) ix.byTitle.set(k, v);
  for (const [title, text] of pages) for (const [t, p] of pagePassages(title, text)) ix.add(t, p);
  return ix;
}
