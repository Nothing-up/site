#!/usr/bin/env node
// The live readings' fallback copy (27 November, the public-launch audit's fix 1; the list and the file names are
// src/lib/snapshot.ts). Reads each of SNAPSHOT_READS from the API named by THORP_API and writes
// public/snapshot/<name>.json as { as_of, read, body }, so the public build carries a dated copy that lib/api.ts shows
// when the live API cannot be reached. The copies are derived and git-ignored; a deploy takes them fresh.
//
//   THORP_API=https://thorp-dash.azurewebsites.net node scripts/api-snapshot.mjs
//   THORP_API=http://localhost:8787 node scripts/api-snapshot.mjs --strict    exit 1 when any read fails
//
// THORP_API is required on purpose: the copy is published, so it is taken from the API the public site uses, never by
// default from an operator's local dashboard. Best effort by default (a missing copy only means no fallback for that
// read); --strict is for a deploy that should not go out without one.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SNAPSHOT_READS, snapshotFile } from '../src/lib/snapshot.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'public', 'snapshot');
const api = (process.env.THORP_API || '').replace(/\/+$/, '');
const strict = process.argv.includes('--strict');

if (!api) {
  console.error('api-snapshot: set THORP_API to the API the public site reads (e.g. https://thorp-dash.azurewebsites.net); nothing written');
  process.exit(strict ? 1 : 0);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

let ok = 0;
const failed = [];
for (const read of SNAPSHOT_READS) {
  const url = `${api}/api/${read}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(60_000), headers: { accept: 'application/json' } });
    const text = await res.text();
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const body = JSON.parse(text);
    if (body && typeof body === 'object' && !Array.isArray(body) && (body.computing || body.error)) {
      throw new Error(body.error ? `answered error: ${body.error}` : 'still computing');
    }
    const asOf = res.headers.get('x-thorp-as-of') || new Date().toISOString();
    writeFileSync(join(out, snapshotFile(read)), JSON.stringify({ as_of: asOf, read, body }));
    ok += 1;
    console.log(`api-snapshot: ${read} (${Math.round(text.length / 1024)} kB, as of ${asOf})`);
  } catch (e) {
    failed.push(`${read}: ${e.message || e}`);
  }
}
for (const f of failed) console.warn(`api-snapshot: no copy of ${f}`);
console.log(`api-snapshot: ${ok} of ${SNAPSHOT_READS.length} reads copied from ${api} into public/snapshot`);
process.exit(strict && failed.length ? 1 : 0);
