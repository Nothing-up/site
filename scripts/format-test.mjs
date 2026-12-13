/**
 * esc and safeHref (18 November): the quote escapes and the href allow-list.
 *
 *     node scripts/format-test.mjs
 *
 * No network, no browser: lib/format.ts imports only lib/api.ts, so node reads both directly; the hook below
 * gives the source's extensionless relative imports their ".ts".
 */
import assert from "node:assert/strict";
import { register } from "node:module";

register("data:text/javascript," + encodeURIComponent(`
  export async function resolve(spec, ctx, next) {
    if (spec.startsWith("./") && !/\\.[a-z]+$/.test(spec)) spec += ".ts";
    return next(spec, ctx);
  }`));
const { esc, safeHref } = await import("../src/lib/format.ts");
const { api, ApiError } = await import("../src/lib/api.ts");

assert.equal(esc(`a"b'c<d>&e`), "a&quot;b&#39;c&lt;d&gt;&amp;e");
assert.equal(esc(`" onmouseover="x`), "&quot; onmouseover=&quot;x");
assert.equal(esc(null), "null");
assert.equal(esc(12), "12");

for (const ok of ["https://a.org/x?y=1", "http://a.org", "HTTPS://A.ORG", "/ships/x", "/", "#anchor", "  https://a.org  "]) {
  assert.equal(safeHref(ok), ok.trim(), ok);
}
for (const bad of ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,<b>", "vbscript:x", "//evil.org/x", "/\\evil.org", "mailto:a@b.c", "", null, undefined, 5, "ftp://a.org"]) {
  assert.equal(safeHref(bad), "#", String(bad));
}

// api: the content type, the error body, the empty body
const real = globalThis.fetch;
let seen;
const reply = (status, text) => async (url, init) => { seen = { url, init }; return new Response(text, { status, statusText: "X" }); };
globalThis.fetch = reply(200, '{"a":1}');
assert.deepEqual(await api.post("/api/x", { k: 1 }), { a: 1 });
assert.equal(seen.init.method, "POST");
assert.equal(seen.init.headers["content-type"], "application/json");
assert.equal(seen.init.body, '{"k":1}');
await api.post("/api/x");
assert.equal(seen.init.body, "{}");
await api.get("/api/x");
assert.equal(seen.init.method, "GET");
assert.equal(seen.init.body, undefined);
globalThis.fetch = reply(200, "");
await assert.rejects(api.get("/api/x"), /no answer from the API/);
assert.equal(await api.post("/api/x", {}, { allowEmpty: true }), null);
globalThis.fetch = reply(200, "<html>");
await assert.rejects(api.get("/api/x"), /not JSON/);
globalThis.fetch = reply(409, '{"error":"seats are full"}');
await assert.rejects(api.post("/api/x", {}), (e) => e instanceof ApiError && e.message === "seats are full" && e.status === 409 && e.data.error === "seats are full");
globalThis.fetch = reply(500, "boom");
await assert.rejects(api.get("/api/x"), /500 X/);
globalThis.fetch = real;

// Ratchet: prevent any new `: any` / `as any` escapes from entering frontend/src/ (Stage E.2).
import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_TS_ANY = 0;
const srcRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../src");
function countAny(dir) {
  let total = 0;
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = resolve(dir, ent.name);
    if (ent.isDirectory()) total += countAny(p);
    else if (/\.(ts|tsx)$/.test(ent.name) && ent.name !== "api.gen.ts") {
      // Strip quoted string literals and line/block comments so English prose ("as any student") is not counted.
      const code = readFileSync(p, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/(^|[^:\\])\/\/.*$/gm, "$1")
        .replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, '""');
      const m = code.match(/:\s*any\b|\bas\s+any\b/g);
      if (m) total += m.length;
    }
  }
  return total;
}
const anyCount = countAny(srcRoot);
assert.ok(
  anyCount <= MAX_TS_ANY,
  `frontend/src/ has ${anyCount} ': any'/'as any' escapes (> ceiling ${MAX_TS_ANY}); replace with typed api.gen.ts contracts`,
);
console.log(`format-test: ok (ts any ratchet: ${anyCount}/${MAX_TS_ANY})`);
