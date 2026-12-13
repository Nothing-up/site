/**
 * Syncs current Australian Federal MPs (from official APH Parliamentary Handbook API)
 * and Postcode -> Federal Electorate mappings into frontend/public/data/au-mps.json.
 *
 * Run: node frontend/scripts/sync-au-mps.mjs
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '../public/data/au-mps.json');

const HANDBOOK_API = 'https://handbookapi.aph.gov.au/api/individuals';
const POSTCODES_CSV_URL =
  'https://raw.githubusercontent.com/matthewproctor/australianpostcodes/master/australian_postcodes.csv';

function normElectorate(name) {
  return String(name || '')
    .replace(/\u2019/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanEmailPart(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9'-]/g, '')
    .replace(/'/g, '');
}

function toTitleCaseName(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/(^|[\s'-])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase())
    .replace(/\bMc([a-z])/g, (_, ch) => 'Mc' + ch.toUpperCase());
}

function cleanPreferred(pref) {
  return String(pref || '').replace(/[()]/g, '').trim();
}

function deriveAphEmail(row) {
  if (row.Email && String(row.Email).includes('@aph.gov.au')) {
    return String(row.Email).trim();
  }
  const given = cleanEmailPart(cleanPreferred(row.PreferredName) || row.GivenName || '');
  const family = cleanEmailPart(toTitleCaseName(row.FamilyName || ''));
  if (!given || !family) return '';
  return `${given}.${family}.MP@aph.gov.au`;
}

async function fetchAphMps() {
  const res = await fetch(HANDBOOK_API, {
    headers: { Accept: 'application/json', 'User-Agent': 'MasaqsReach-CivicSync/1.0' },
  });
  if (!res.ok) throw new Error(`APH Handbook API HTTP ${res.status}`);
  const data = await res.json();
  const rows = Array.isArray(data) ? data : Array.isArray(data.value) ? data.value : [];
  if (rows.length === 0) {
    throw new Error(`Empty response from APH Handbook API: ${JSON.stringify(data).slice(0, 300)}`);
  }

  const mps = {};
  for (const r of rows) {
    if (String(r.InCurrentParliament).toLowerCase() !== 'true') continue;
    const role = String(r.MPorSenator || '').toUpperCase();
    const electorateRaw = String(r.Electorate || '').trim();
    if (!electorateRaw || role.includes('SENATOR')) continue;

    const electorate = normElectorate(electorateRaw);
    const first = cleanPreferred(r.PreferredName) || String(r.GivenName || '').trim();
    const last = toTitleCaseName(r.FamilyName || '');
    const name = `${first} ${last} MP`.replace(/\s+/g, ' ').trim();
    const party = String(r.PartyAbbrev || r.Party || '').trim();
    const state = String(r.StateAbbrev || r.State || '').trim();
    const phid = String(r.PHID || '').trim();
    const email = deriveAphEmail(r);

    mps[electorate] = {
      name,
      party,
      state,
      email,
      aphUrl: phid
        ? `https://www.aph.gov.au/Senators_and_Members/Parliamentarian?MPID=${encodeURIComponent(phid)}`
        : 'https://www.aph.gov.au/Senators_and_Members/Contacting_Senators_and_Members',
    };
  }
  return mps;
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQ = !inQ;
      }
    } else if (ch === ',' && !inQ) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

async function fetchPostcodeMap(validElectorates) {
  const res = await fetch(POSTCODES_CSV_URL, {
    headers: { 'User-Agent': 'MasaqsReach-CivicSync/1.0' },
  });
  if (!res.ok) throw new Error(`Postcodes CSV HTTP ${res.status}`);
  const csv = await res.text();
  const lines = csv.split(/\r?\n/).filter(Boolean);
  const header = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idxPc = header.indexOf('postcode');
  const idxElec = header.indexOf('electorate');
  if (idxPc < 0 || idxElec < 0) {
    throw new Error(`Unexpected CSV columns: ${header.join(', ')}`);
  }

  const canon = new Map();
  for (const e of validElectorates) {
    canon.set(e.toLowerCase(), e);
    canon.set(e.toLowerCase().replace(/[^a-z0-9]/g, ''), e);
  }

  const map = new Map();
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const rawPc = (cols[idxPc] || '').trim();
    const rawElec = (cols[idxElec] || '').trim();
    if (!/^\d{3,4}$/.test(rawPc) || !rawElec) continue;
    const pc = rawPc.padStart(4, '0');
    const matched =
      canon.get(rawElec.toLowerCase()) ||
      canon.get(rawElec.toLowerCase().replace(/[^a-z0-9]/g, ''));
    if (!matched) continue;
    if (!map.has(pc)) map.set(pc, new Set());
    map.get(pc).add(matched);
  }

  const postcodes = {};
  for (const [pc, set] of [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    postcodes[pc] = [...set].sort();
  }
  return postcodes;
}

async function main() {
  console.log('[sync-au-mps] Fetching Federal MPs from APH Parliamentary Handbook API...');
  const mps = await fetchAphMps();
  const mpCount = Object.keys(mps).length;
  console.log(`[sync-au-mps] Found ${mpCount} Federal MPs.`);
  if (mpCount < 100) {
    throw new Error(`Expected ~150 MPs from APH Handbook API, got ${mpCount}.`);
  }

  console.log('[sync-au-mps] Fetching Australian postcode -> electorate CSV...');
  const postcodes = await fetchPostcodeMap(Object.keys(mps));
  const pcCount = Object.keys(postcodes).length;
  console.log(`[sync-au-mps] Mapped ${pcCount} postcodes.`);

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  const payload = {
    updatedAt: new Date().toISOString().slice(0, 10),
    source: 'APH Parliamentary Handbook API (handbookapi.aph.gov.au) + Australian Postcodes (AEC electorates)',
    mps,
    postcodes,
  };
  await fs.writeFile(OUT_PATH, JSON.stringify(payload), 'utf8');
  console.log(`[sync-au-mps] Wrote ${OUT_PATH}`);
}

main().catch((err) => {
  console.error('[sync-au-mps] FAILED:', err);
  process.exit(1);
});
