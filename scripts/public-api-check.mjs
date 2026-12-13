#!/usr/bin/env node
// The public build against the API it will call (27 November, the public-launch audit's fix 1).
//
// Two questions, answered without a browser:
//   1. every API address the public build names (in its pages and scripts) answers a visitor, with no login cookie:
//      a 401/403 is an owner-only route the public site can reach, a 404 a route the API does not have (or has only
//      on the local dashboard). Some of these are named but never called on the public edition (an island guards them
//      with PUBLIC_EDITION), so they are listed, not failed, unless --strict;
//   2. every read the fallback copies (src/lib/snapshot.ts) answers 200 with JSON: these are the record book and its
//      siblings, and a failure here fails the check.
//
//   pnpm --dir frontend build:public            the build to check (frontend/dist-public)
//   THORP_API=https://thorp-dash.azurewebsites.net node scripts/public-api-check.mjs [dist-public] [--strict]
//
// Only GETs are sent, with no body and no cookie. Addresses that act on a GET or are slow by design are skipped.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SNAPSHOT_READS } from '../src/lib/snapshot.ts';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const strict = args.includes('--strict');
const dir = resolve(args.find((a) => !a.startsWith('--')) || join(here, '..', 'dist-public'));
const api = (process.env.THORP_API || '').replace(/\/+$/, '');
if (!api) {
  console.error('public-api-check: set THORP_API to the API the public site reads');
  process.exit(2);
}

// a GET that starts work, or takes tens of seconds by design: not probed
const SKIP = new Set(['lab_download', 'lab_model_queue', 'flagships', 'image', 'images']);

const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

const named = new Map(); // address -> one file that names it
for (const f of walk(dir).filter((x) => /\.(m?js|html)$/.test(x))) {
  for (const m of readFileSync(f, 'utf8').matchAll(/["'`](\/api\/[A-Za-z0-9_\-./]+)/g)) {
    const a = m[1].replace(/\/+$/, '');
    if (a === '/api' || a.endsWith('.') || /\/v1$/.test(a)) continue;
    if (!named.has(a)) named.set(a, f.slice(dir.length + 1));
  }
}

async function probe(path) {
  try {
    const res = await fetch(api + path, { signal: AbortSignal.timeout(45_000), headers: { accept: 'application/json' }, redirect: 'manual' });
    const text = await res.text();
    let json = true;
    try { JSON.parse(text); } catch { json = false; }
    return { status: res.status, json, bytes: text.length };
  } catch (e) {
    return { status: 0, json: false, bytes: 0, error: String(e.message || e) };
  }
}

// The API's own map (FastAPI's /openapi.json, outside /api so no login): which addresses it has, and by which verbs. An
// address only POSTed to is not probed; one it does not list is missing without a request.
let openapi = null;
try {
  const r = await fetch(`${api}/openapi.json`, { signal: AbortSignal.timeout(30_000) });
  if (r.ok) openapi = (await r.json()).paths || null;
} catch { /* an API without the schema: every address is probed with a GET */ }
const methodsOf = (p) => (openapi && openapi[p] ? Object.keys(openapi[p]).map((m) => m.toUpperCase()) : null);
// an address the site reads from its own files (lib/api.ts CONTENT: /api/<name> is served as /data/<name>.json)
const isStatic = (p) => { try { return statSync(join(dir, 'data', `${p.slice(5)}.json`)).isFile(); } catch { return false; } };

const rows = [];
const queue = [...named.keys()].sort();
const work = async () => {
  for (let p = queue.shift(); p; p = queue.shift()) {
    const name = p.slice(5);
    if (SKIP.has(name)) { rows.push({ path: p, verdict: 'skipped' }); continue; }
    if (isStatic(p)) { rows.push({ path: p, verdict: 'static' }); continue; }
    const verbs = methodsOf(p);
    if (openapi && !verbs) { rows.push({ path: p, verdict: 'missing', status: 404, file: named.get(p) }); continue; }
    if (verbs && !verbs.includes('GET')) { rows.push({ path: p, verdict: 'post-only' }); continue; }
    const r = await probe(p);
    const verdict = r.status === 401 || r.status === 403 ? 'owner-only'
      : r.status === 404 ? 'missing'
      : r.status === 0 ? 'unreachable'
      : r.status >= 500 ? 'error'
      : 'public';
    // a 404 the API answers for a read it lists is "not found" for the empty query, not a missing route
    if (verdict === 'missing' && verbs) { rows.push({ path: p, verdict: 'public', ...r, file: named.get(p) }); continue; }
    rows.push({ path: p, verdict, ...r, file: named.get(p) });
  }
};
await Promise.all(Array.from({ length: 4 }, work));

const snapshotFails = [];
for (const read of SNAPSHOT_READS) {
  const r = await probe(`/api/${read}`);
  if (r.status !== 200 || !r.json) snapshotFails.push(`/api/${read}: ${r.status || r.error}${r.status === 200 ? ' (not JSON)' : ''}`);
}

const by = (v) => rows.filter((r) => r.verdict === v).sort((a, b) => a.path.localeCompare(b.path));
console.log(`public-api-check: ${named.size} API addresses named by ${dir}, probed against ${api}`);
for (const v of ['owner-only', 'missing', 'error', 'unreachable']) {
  const list = by(v);
  if (!list.length) continue;
  console.log(`\n${v} (${list.length}):`);
  for (const r of list) console.log(`  ${r.path}  ${r.status || r.error || ''}  named in ${r.file}`);
}
console.log(`\npublic: ${by('public').length} · post only (not probed): ${by('post-only').length} · served from /data: ${by('static').length} · skipped: ${by('skipped').length}${openapi ? '' : ' · (no /openapi.json: POST-only addresses count as missing)'}`);
if (snapshotFails.length) {
  console.log(`\nthe fallback's reads that failed (${snapshotFails.length}):`);
  for (const f of snapshotFails) console.log(`  ${f}`);
} else {
  console.log(`the fallback's ${SNAPSHOT_READS.length} reads all answered 200 JSON`);
}
const reached = by('owner-only').length + by('missing').length + by('error').length + by('unreachable').length;
process.exit(snapshotFails.length || (strict && reached) ? 1 : 0);
