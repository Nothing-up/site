/**
 * JSON read as Python's `json` reads it (22 November), for the five-tool loop's call parser (five.ts).
 *
 * The house parses a ship's calls with `json.loads` (thorp/marks.py `parse_calls`) and, for a call written without its
 * mark, `json.JSONDecoder().raw_decode` (thorp/chat.py `_bare_call`). Two things JSON.parse cannot do the same way:
 *
 *   - Python keeps `8` and `8.0` apart (an int and a float), and the tools' argument check refuses a float where an
 *     integer is declared ("hours must be an integer"). A float literal is read here as a `PyFloat`.
 *   - `raw_decode` reads one value from the start of the text and leaves the rest; JSON.parse has no such call.
 *
 * Python's extras are accepted too (NaN, Infinity, -Infinity), and its strictness kept: no control characters inside
 * a string, whitespace only of the four JSON kinds.
 */

export class PyFloat {
  value: number;
  constructor(value: number) {
    this.value = value;
  }
}

export class PyJsonError extends Error {}

type Value = null | boolean | number | string | PyFloat | Value[] | { [k: string]: Value };

const WS = new Set([" ", "\t", "\n", "\r"]);
const NUM = /-?(?:0|[1-9]\d*)(\.\d+)?([eE][-+]?\d+)?/y;

function skip(s: string, i: number): number {
  while (i < s.length && WS.has(s[i])) i++;
  return i;
}

function put(o: Record<string, Value>, k: string, v: Value): void {
  // defineProperty, so a key "__proto__" is a key, as it is in Python
  Object.defineProperty(o, k, { value: v, writable: true, enumerable: true, configurable: true });
}

function str(s: string, i: number): [string, number] {
  // s[i] is the opening quote
  let out = "";
  let j = i + 1;
  for (;;) {
    if (j >= s.length) throw new PyJsonError("Unterminated string");
    const c = s[j];
    if (c === '"') return [out, j + 1];
    if (c === "\\") {
      const e = s[j + 1];
      const simple: Record<string, string> = { '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" };
      if (e in simple) {
        out += simple[e];
        j += 2;
        continue;
      }
      if (e === "u") {
        const hex = s.slice(j + 2, j + 6);
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new PyJsonError("Invalid \\uXXXX escape");
        out += String.fromCharCode(parseInt(hex, 16));
        j += 6;
        continue;
      }
      throw new PyJsonError("Invalid \\escape");
    }
    if (c.charCodeAt(0) < 0x20) throw new PyJsonError("Invalid control character");
    out += c;
    j++;
  }
}

function value(s: string, i: number): [Value, number] {
  const c = s[i];
  if (c === "{") {
    const o: Record<string, Value> = {};
    let j = skip(s, i + 1);
    if (s[j] === "}") return [o, j + 1];
    for (;;) {
      if (s[j] !== '"') throw new PyJsonError("Expecting property name enclosed in double quotes");
      const [k, a] = str(s, j);
      j = skip(s, a);
      if (s[j] !== ":") throw new PyJsonError("Expecting ':' delimiter");
      j = skip(s, j + 1);
      const [v, b] = value(s, j);
      put(o, k, v);
      j = skip(s, b);
      if (s[j] === "}") return [o, j + 1];
      if (s[j] !== ",") throw new PyJsonError("Expecting ',' delimiter");
      j = skip(s, j + 1);
    }
  }
  if (c === "[") {
    const a: Value[] = [];
    let j = skip(s, i + 1);
    if (s[j] === "]") return [a, j + 1];
    for (;;) {
      const [v, b] = value(s, j);
      a.push(v);
      j = skip(s, b);
      if (s[j] === "]") return [a, j + 1];
      if (s[j] !== ",") throw new PyJsonError("Expecting ',' delimiter");
      j = skip(s, j + 1);
    }
  }
  if (c === '"') return str(s, i);
  if (s.startsWith("null", i)) return [null, i + 4];
  if (s.startsWith("true", i)) return [true, i + 4];
  if (s.startsWith("false", i)) return [false, i + 5];
  if (s.startsWith("NaN", i)) return [new PyFloat(NaN), i + 3];
  if (s.startsWith("Infinity", i)) return [new PyFloat(Infinity), i + 8];
  if (s.startsWith("-Infinity", i)) return [new PyFloat(-Infinity), i + 9];
  NUM.lastIndex = i;
  const m = NUM.exec(s);
  if (m && m.index === i) {
    const n = Number(m[0]);
    return [m[1] || m[2] ? new PyFloat(n) : n, i + m[0].length];
  }
  throw new PyJsonError("Expecting value");
}

/** `json.loads(s)`: the whole text one value, whitespace either side. Throws PyJsonError. */
export function loads(s: string): Value {
  const [v, end] = value(s, skip(s, 0));
  if (skip(s, end) !== s.length) throw new PyJsonError("Extra data");
  return v;
}

/** `json.JSONDecoder().raw_decode(s)`: one value from the very start (no leading whitespace), and where it ended. */
export function rawDecode(s: string): [Value, number] {
  return value(s, 0);
}

export function isDict(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof PyFloat);
}

/** A parsed value with its floats made plain numbers again (for the reply's `arguments`, which the console shows). */
export function plain(v: unknown): unknown {
  if (v instanceof PyFloat) return v.value;
  if (Array.isArray(v)) return v.map(plain);
  if (isDict(v)) {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) put(o as Record<string, Value>, k, plain(x) as Value);
    return o;
  }
  return v;
}

/** Python truthiness of a parsed value (`x or {}`, `if find:`). */
export function truthy(v: unknown): boolean {
  if (v instanceof PyFloat) return v.value !== 0;
  if (Array.isArray(v)) return v.length > 0;
  if (isDict(v)) return Object.keys(v).length > 0;
  return Boolean(v);
}
