#!/usr/bin/env node
/**
 * Export Thorp's monolithic Reach JSON files into the public, citation-enforced
 * `https://github.com/Nothing-up/reach-data` repository layout (per-country, per-treaty,
 * energy-pipeline/au.json, treasury/au.json, JSON Schemas, GitHub Actions validator,
 * and Issue form for non-Git contributors).
 *
 * Usage:
 *   node scripts/export-reach-data.mjs --out /tmp/reach-data --check
 *   node scripts/export-reach-data.mjs --check   (validates in-memory / default staging dir)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AU_TRADE_AGREEMENTS,
  BILATERAL_PROFILES,
  getAgreementsForCountry,
} from '../packages/games/src/masaq-risk/sim/auTradeAgreements.ts';
import { HAGGLE_SCENARIOS } from '../packages/games/src/masaq-risk/sim/treatyHaggle.ts';
import { AU_DATACENTRES, registryWeightedTflopsPerW } from '../packages/games/src/masaq-risk/sim/auDatacentres.ts';
import { NRF_CO_INVESTORS } from '../packages/games/src/masaq-risk/sim/nrfInvestors.ts';
import { AU_LANDING_HUBS, AU_SUBSEA_CABLES } from '../packages/games/src/masaq-risk/sim/auSubseaCables.ts';
import { AU_UNIVERSITIES, COALITION_DEAL_TERMS } from '../packages/games/src/masaq-risk/sim/coalition.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = resolve(root, 'src/data');

const outIdx = process.argv.indexOf('--out');
const outDir = outIdx >= 0 && process.argv[outIdx + 1]
  ? resolve(process.argv[outIdx + 1])
  : resolve(root, '.reach-data-export');
const checkOnly = process.argv.includes('--check');

function readJson(name) {
  return JSON.parse(readFileSync(resolve(dataDir, name), 'utf8'));
}

function writeJson(relPath, obj) {
  const full = resolve(outDir, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

function writeText(relPath, txt) {
  const full = resolve(outDir, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, txt, 'utf8');
}

const countryAi = readJson('country-ai.json');
const countryNotes = readJson('country-notes.json');
const groupings = readJson('groupings.json');
const calendarUpcoming = readJson('calendar-upcoming.json');

const CHECKED = '2026-11-30';

/** Build a provenance-wrapped metric object. */
function metric(value, unit, kind, label, source, url, checked = CHECKED) {
  return { value, unit, kind, label, source, url, checked };
}

/** Validate a provenance-wrapped metric object strictly. */
function validateMetric(m, path) {
  if (!m || typeof m !== 'object') throw new Error(`${path}: missing metric object`);
  if (typeof m.value !== 'number') throw new Error(`${path}: numeric value required`);
  if (!['official', 'reported', 'estimate'].includes(m.kind)) throw new Error(`${path}: invalid kind ${m.kind}`);
  if (!m.source || typeof m.source !== 'string') throw new Error(`${path}: source required`);
  if (!m.url || !/^https?:\/\//.test(m.url)) throw new Error(`${path}: valid https url required`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.checked || '')) throw new Error(`${path}: ISO date checked required`);
}

// 1. Export per-country JSON files (70 charted nations)
const countryCodes = Object.keys(countryAi.countries || {}).sort();
let countryCount = 0;
for (const cc of countryCodes) {
  const facet = countryAi.countries[cc];
  const note = countryNotes[cc] || null;
  const energy = facet.energy || {};
  const cleanPct = Math.round((energy.solar || 0) + (energy.wind || 0) + (energy.hydro || 0) + (energy.geothermal || 0));
  const blocs = (groupings.alliances || [])
    .filter((g) => Array.isArray(g.members) && g.members.includes(cc))
    .map((g) => g.key);

  const defaultSourceUrl =
    (note?.sources && note.sources[0]) || 'https://ember-energy.org/data/electricity-data-explorer/';

  const doc = {
    cc,
    chips: facet.chips,
    models: facet.models,
    blocs,
    dc_gw: metric(
      Number(facet.dc_gw ?? 0),
      'GW',
      'reported',
      'Installed data-centre compute power (generalised order-of-magnitude reading)',
      cc === 'au' ? 'Masaq’ Reach / Industry DC Tracker' : 'Masaq’ Reach Country AI Readings',
      defaultSourceUrl,
      '2026-11-17',
    ),
    clean_grid_pct: metric(
      cleanPct,
      '%',
      'official',
      'Renewable electricity generation share (solar + wind + hydro + geothermal)',
      cc === 'au' ? 'DCCEEW Australian Energy Update / Ember' : 'Ember Global Electricity Review',
      cc === 'au'
        ? 'https://www.energy.gov.au/publications/australian-energy-update'
        : 'https://ember-energy.org/data/electricity-data-explorer/',
      '2026-11-17',
    ),
    energy_mix_pct: energy,
    au_trade_agreements: cc === 'au'
      ? AU_TRADE_AGREEMENTS.map((a) => ({ id: a.id, short: a.short, status: a.status, year: a.year }))
      : getAgreementsForCountry(cc).map((a) => ({ id: a.id, short: a.short, status: a.status, year: a.year })),
    contact: note?.contact || null,
    sources: note?.sources || [],
  };

  validateMetric(doc.dc_gw, `countries/${cc}.json#dc_gw`);
  validateMetric(doc.clean_grid_pct, `countries/${cc}.json#clean_grid_pct`);
  writeJson(`countries/${cc}.json`, doc);
  countryCount++;
}

// 2. Export real Australian already-funded energy pipeline (2026-2031)
const auPipeline = {
  country: 'au',
  checked: CHECKED,
  projects: [
    {
      id: 'waratah_bess',
      name: 'Waratah Super Battery',
      suburb: 'Munmorah / Lake Macquarie, NSW',
      capacity_mw: metric(850, 'MW', 'official', 'Grid-scale battery replacing Eraring transmission headroom', 'EnergyCo NSW', 'https://www.energyco.nsw.gov.au/our-projects/waratah-super-battery', CHECKED),
      status: 'funded_commissioning',
      online_year: 2026,
      clean_gw_firm: 0.15,
      clean_pct_gain: 3,
    },
    {
      id: 'melbourne_reh',
      name: 'Melbourne Renewable Energy Hub',
      suburb: 'Plumpton / Melbourne West, VIC',
      capacity_mw: metric(600, 'MW', 'official', 'SEC Victoria & Equis grid-scale battery hub', 'SEC Victoria', 'https://www.secvictoria.com.au/projects/melbourne-renewable-energy-hub', CHECKED),
      status: 'funded_commissioning',
      online_year: 2027,
      clean_gw_firm: 0.15,
      clean_pct_gain: 4,
    },
    {
      id: 'eraring_bess',
      name: 'Eraring Big Battery',
      suburb: 'Lake Macquarie, NSW',
      capacity_mw: metric(700, 'MW', 'reported', 'Origin Energy grid battery on Eraring coal site', 'Origin Energy', 'https://www.originenergy.com.au/about/who-we-are/what-we-do/generation/eraring-projects/', CHECKED),
      status: 'under_construction',
      online_year: 2027,
      clean_gw_firm: 0.15,
      clean_pct_gain: 4,
    },
    {
      id: 'liddell_bess',
      name: 'Liddell Battery',
      suburb: 'Hunter Valley, NSW',
      capacity_mw: metric(500, 'MW', 'reported', 'AGL grid-scale battery on retired Liddell coal site', 'AGL Energy', 'https://www.agl.com.au/about-agl/operations/energy-hubs/hunter-energy-hub', CHECKED),
      status: 'under_construction',
      online_year: 2028,
      clean_gw_firm: 0.15,
      clean_pct_gain: 4,
    },
    {
      id: 'snowy_2_0',
      name: 'Snowy 2.0 Pumped Hydro',
      suburb: 'Snowy Mountains, NSW',
      capacity_mw: metric(2200, 'MW', 'official', 'Federally funded deep multi-day pumped hydro storage', 'Snowy Hydro', 'https://www.snowyhydro.com.au/snowy-20/about/', CHECKED),
      status: 'under_construction',
      online_year: 2029,
      clean_gw_firm: 0.35,
      clean_pct_gain: 8,
    },
  ],
};
for (const p of auPipeline.projects) validateMetric(p.capacity_mw, `energy-pipeline/au.json#${p.id}`);
writeJson('energy-pipeline/au.json', auPipeline);

// 3. Export Australian Treasury & Superannuation grounding
const auTreasury = {
  country: 'au',
  checked: CHECKED,
  annual_receipts_b: metric(715, 'A$B', 'official', 'Commonwealth total receipts (FY2025-26 / FY2026-27 Budget)', 'Australian Government Budget Papers', 'https://budget.gov.au/', CHECKED),
  annual_payments_b: metric(755, 'A$B', 'official', 'Commonwealth total payments (FY2025-26 / FY2026-27 Budget)', 'Australian Government Budget Papers', 'https://budget.gov.au/', CHECKED),
  nrf_total_b: metric(15.0, 'A$B', 'official', 'National Reconstruction Fund statutory envelope (A$1B Critical Tech, A$3B Renewables)', 'NRF Corporation', 'https://www.nrf.gov.au/', CHECKED),
  public_seed_uncommitted_b: metric(5.0, 'A$B', 'estimate', 'Uncommitted public seed capital reallocatable to sovereign AI & clean firming (NRF Critical Tech + Renewables + FMIA/CEFC)', 'NRF / CEFC / FMIA synthesis', 'https://www.nrf.gov.au/', CHECKED),
  super_pool_trillion: metric(4.1, 'A$T', 'official', 'Total Australian superannuation assets (APRA)', 'APRA Quarterly Superannuation Performance', 'https://www.apra.gov.au/quarterly-superannuation-statistics', CHECKED),
  us_dependency_pct: metric(85, '%', 'estimate', 'Modeled share of Australian commercial AI compute & frontier APIs hosted on US hyperscalers', 'Masaq’ Reach Sovereignty Model (Estimate)', 'https://github.com/Nothing-up/reach-data', CHECKED),
};
for (const [k, v] of Object.entries(auTreasury)) {
  if (v && typeof v === 'object' && 'value' in v) validateMetric(v, `treasury/au.json#${k}`);
}
writeJson('treasury/au.json', auTreasury);

// 3b. Export Open Australian Data Centre Registry (capacity, PUE, cooling, TFLOP/s per W, major deals & outreach)
const auDatacentres = {
  country: 'au',
  checked: CHECKED,
  sovereign_weighted_tflops_per_w: metric(
    registryWeightedTflopsPerW(),
    'TFLOP/s per W',
    'estimate',
    'Capacity-weighted estimated efficiency across Australian-owned and super-backed data centres',
    'Nothing Up Open AU Data Centre Registry',
    'https://github.com/Nothing-up/reach-data',
    CHECKED,
  ),
  datacentres: AU_DATACENTRES.map((dc) => ({
    id: dc.id,
    name: dc.name,
    operator: dc.operator,
    suburb: dc.suburb,
    state: dc.state,
    ownership: dc.ownership,
    cooling: dc.cooling,
    capacity_mw: dc.capacityMw,
    pue: dc.pue,
    tflops_per_w: dc.tflopsPerW,
    clean_ppa_note: dc.cleanPpaNote,
    deals: dc.deals.map((d) => ({
      title: d.title,
      partner: d.partner,
      year: d.year,
      summary: d.summary,
      source_url: d.sourceUrl,
    })),
    outreach: {
      contact_label: dc.outreach.contactLabel,
      contact_url: dc.outreach.contactUrl,
      email_hint: dc.outreach.emailHint,
    },
  })),
};
validateMetric(auDatacentres.sovereign_weighted_tflops_per_w, 'datacentres/au.json#sovereign_weighted_tflops_per_w');
for (const dc of auDatacentres.datacentres) {
  validateMetric(dc.capacity_mw, `datacentres/au.json#${dc.id}.capacity_mw`);
  validateMetric(dc.pue, `datacentres/au.json#${dc.id}.pue`);
  validateMetric(dc.tflops_per_w, `datacentres/au.json#${dc.id}.tflops_per_w`);
}
writeJson('datacentres/au.json', auDatacentres);

// 4. Export Australian bilateral & plurilateral trade agreements (all charted nations)
const byCountryTrade = {};
for (const cc of countryCodes) {
  if (cc === 'au') continue;
  const ags = getAgreementsForCountry(cc);
  byCountryTrade[cc] = {
    agreement_ids: ags.map((a) => a.id),
    status: ags.some((a) => a.status === 'sanctioned')
      ? 'sanctioned'
      : ags.some((a) => a.status === 'in_force')
        ? 'in_force'
        : ags.length > 0
          ? ags[0].status
          : 'wto_mfn',
  };
}
const bilateralProfilesExport = {};
for (const [cc, prof] of Object.entries(BILATERAL_PROFILES)) {
  validateMetric(prof.twoWayTradeAudB, `trade-agreements/au.json#bilateral_profiles.${cc}`);
  bilateralProfilesExport[cc] = {
    cc: prof.cc,
    two_way_trade_aud_b: prof.twoWayTradeAudB,
    top_au_exports: prof.topAuExports,
    top_partner_exports: prof.topPartnerExports,
    negotiation_stance: prof.negotiationStance,
  };
}
for (const ag of AU_TRADE_AGREEMENTS) {
  if (!/^https?:\/\//.test(ag.url || '')) throw new Error(`trade-agreements/au.json#${ag.id}: valid https url required`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ag.checked || '')) throw new Error(`trade-agreements/au.json#${ag.id}: ISO date checked required`);
}
writeJson('trade-agreements/au.json', {
  country: 'au',
  checked: CHECKED,
  agreements: AU_TRADE_AGREEMENTS.map((a) => ({
    id: a.id,
    name: a.name,
    short: a.short,
    kind: a.kind,
    status: a.status,
    year: a.year,
    partners: a.partners,
    au_exports: a.auExports,
    partner_leverage: a.partnerLeverage,
    sovereignty_note: a.sovereigntyNote,
    source: a.source,
    url: a.url,
    checked: a.checked,
  })),
  bilateral_profiles: bilateralProfilesExport,
  by_country: byCountryTrade,
});

// 5. Export standardised 5x5 Quadratic Haggling scenarios
writeJson('haggling/au.json', {
  country: 'au',
  checked: CHECKED,
  cost_formula: 'quadratic (n^2)',
  deal_threshold_pct: 80,
  scenarios: Object.values(HAGGLE_SCENARIOS),
});

// 5b. Export Australian NRF Co-Investor Network (for Ends of Inventions AI startups)
for (const inv of NRF_CO_INVESTORS) {
  if (!/^https?:\/\//.test(inv.website || '')) throw new Error(`investors/nrf-au.json#${inv.id}: valid website url required`);
  if (!/^https?:\/\//.test(inv.contactUrl || '')) throw new Error(`investors/nrf-au.json#${inv.id}: valid contactUrl required`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inv.checked || '')) throw new Error(`investors/nrf-au.json#${inv.id}: ISO checked date required`);
  for (const deal of inv.nrfCoInvestments) {
    if (!/^https?:\/\//.test(deal.sourceUrl || '')) throw new Error(`investors/nrf-au.json#${inv.id}.${deal.company}: valid sourceUrl required`);
  }
}
writeJson('investors/nrf-au.json', {
  country: 'au',
  checked: CHECKED,
  purpose: 'Open registry of venture capital, superannuation, sovereign, and strategic investors that have co-invested alongside Australia’s National Reconstruction Fund (NRFC), enabling Ends of Inventions AI startups to reach out directly.',
  investors: NRF_CO_INVESTORS.map((inv) => ({
    id: inv.id,
    name: inv.name,
    short: inv.short,
    kind: inv.kind,
    hq: inv.hq,
    stage_focus: inv.stageFocus,
    ai_thesis: inv.aiThesis,
    nrf_co_investments: inv.nrfCoInvestments.map((d) => ({
      company: d.company,
      sector: d.sector,
      year: d.year,
      nrf_commitment: d.nrfCommitment,
      round_summary: d.roundSummary,
      source_url: d.sourceUrl,
    })),
    website: inv.website,
    contact_url: inv.contactUrl,
    email_hint: inv.emailHint,
    checked: inv.checked,
  })),
});

// 5b. Export Australian international submarine cables (subsea-cables/au.json)
for (const cable of AU_SUBSEA_CABLES) {
  if (!cable.id || !cable.name) throw new Error('subsea-cables/au.json: cable id and name required');
  if (!['active', 'planned'].includes(cable.status)) throw new Error(`subsea-cables/au.json#${cable.id}: invalid status`);
  if (!Array.isArray(cable.segments) || cable.segments.length === 0) throw new Error(`subsea-cables/au.json#${cable.id}: segments required`);
}
writeJson('subsea-cables/au.json', {
  country: 'au',
  checked: CHECKED,
  purpose: 'Open registry of active and planned international submarine telecommunications cables linking Australia to the world, rendered on the Masaq’s Reach world map and editable by the community over time.',
  landing_hubs: AU_LANDING_HUBS,
  cables: AU_SUBSEA_CABLES.map((c) => ({
    id: c.id,
    name: c.name,
    status: c.status,
    corridor: c.corridor,
    rfs: c.rfs,
    length_km: c.lengthKm,
    owners: c.owners,
    au_hubs: c.auHubs,
    route_summary: c.routeSummary,
    source_url: c.sourceUrl || 'https://www.submarinecablemap.com/',
    checked: c.checked || CHECKED,
    segments: c.segments,
  })),
});

// 5c. Export Coalition of the Willing Australian Universities registry (coalition/au-universities.json)
for (const uni of AU_UNIVERSITIES) {
  if (!/^https?:\/\//.test(uni.website || '')) throw new Error(`coalition/au-universities.json#${uni.id}: valid website required`);
  if (!/^https?:\/\//.test(uni.contactUrl || '')) throw new Error(`coalition/au-universities.json#${uni.id}: valid contactUrl required`);
}
writeJson('coalition/au-universities.json', {
  country: 'au',
  checked: CHECKED,
  purpose: 'Open registry of Australian university entrepreneurship hubs & AI institutes for the Coalition of the Willing (A$25k AU data-centre compute credits, 10% equity @ A$250k valuation, 1:1 NRF matching, 1B models built with Nothing Up & Ends of Invention).',
  deal_terms: COALITION_DEAL_TERMS,
  universities: AU_UNIVERSITIES.map((u) => ({
    id: u.id,
    name: u.name,
    short: u.short,
    state: u.state,
    hub_name: u.hubName,
    strengths: u.strengths,
    website: u.website,
    contact_url: u.contactUrl,
    email_hint: u.emailHint,
    checked: u.checked,
  })),
});

// 6. Export calendar
writeJson('calendar/2026-2027.json', { checked: CHECKED, events: calendarUpcoming.events || [] });

// 6. Export JSON Schemas, GitHub Actions CI, Issue Form, License & README
writeJson('schemas/trade-agreement.schema.json', {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Australian Trade Agreement Record',
  type: 'object',
  required: ['id', 'name', 'short', 'kind', 'status', 'year', 'partners', 'au_exports', 'partner_leverage', 'sovereignty_note', 'source', 'url', 'checked'],
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    short: { type: 'string' },
    kind: { enum: ['bilateral_fta', 'plurilateral_fta', 'digital_pact', 'minerals_compact', 'security_tech', 'sanctions'] },
    status: { enum: ['in_force', 'signed', 'negotiating', 'framework', 'sanctioned'] },
    year: { type: 'string' },
    partners: { type: 'array', items: { type: 'string' } },
    au_exports: { type: 'array', items: { type: 'string' } },
    partner_leverage: { type: 'array', items: { type: 'string' } },
    sovereignty_note: { type: 'string' },
    source: { type: 'string', minLength: 2 },
    url: { type: 'string', pattern: '^https?://' },
    checked: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
  },
});
writeJson('schemas/metric.schema.json', {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Provenance Metric',
  type: 'object',
  required: ['value', 'unit', 'kind', 'label', 'source', 'url', 'checked'],
  properties: {
    value: { type: 'number' },
    unit: { type: 'string' },
    kind: { enum: ['official', 'reported', 'estimate'] },
    label: { type: 'string' },
    source: { type: 'string', minLength: 2 },
    url: { type: 'string', pattern: '^https?://' },
    checked: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
  },
});

writeJson('schemas/datacentre.schema.json', {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Australian Data Centre Efficiency & Deals Entry',
  type: 'object',
  required: ['id', 'name', 'operator', 'suburb', 'state', 'ownership', 'cooling', 'capacity_mw', 'pue', 'tflops_per_w', 'deals'],
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    operator: { type: 'string' },
    suburb: { type: 'string' },
    state: { enum: ['NSW', 'VIC', 'ACT', 'WA', 'SA', 'QLD', 'TAS'] },
    ownership: { enum: ['au_sovereign', 'au_super_backed', 'foreign_us_cloud_act'] },
    cooling: { enum: ['air', 'direct_liquid', 'immersion'] },
    capacity_mw: { $ref: './metric.schema.json' },
    pue: { $ref: './metric.schema.json' },
    tflops_per_w: { $ref: './metric.schema.json' },
    clean_ppa_note: { type: 'string' },
    deals: {
      type: 'array',
      items: {
        type: 'object',
        required: ['title', 'partner', 'year', 'summary', 'source_url'],
      },
    },
  },
});

writeJson('schemas/nrf-investor.schema.json', {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Australian NRF Co-Investor Entry',
  type: 'object',
  required: ['id', 'name', 'short', 'kind', 'hq', 'stage_focus', 'ai_thesis', 'nrf_co_investments', 'website', 'contact_url', 'email_hint', 'checked'],
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    short: { type: 'string' },
    kind: { enum: ['vc_deep_tech', 'super_fund', 'sovereign_state', 'growth_strategic'] },
    hq: { type: 'string' },
    stage_focus: { type: 'string' },
    ai_thesis: { type: 'string' },
    nrf_co_investments: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['company', 'sector', 'year', 'nrf_commitment', 'round_summary', 'source_url'],
      },
    },
    website: { type: 'string', pattern: '^https?://' },
    contact_url: { type: 'string', pattern: '^https?://' },
    email_hint: { type: 'string' },
    checked: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
  },
});

writeText(
  '.github/workflows/validate.yml',
  `name: Validate Reach Data Provenance
on: [pull_request, push]
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - name: Check JSON syntax & provenance fields
        run: |
          node -e '
            const fs = require("fs");
            const path = require("path");
            function walk(dir) {
              return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
                d.isDirectory() ? walk(path.join(dir, d.name)) : d.name.endsWith(".json") ? [path.join(dir, d.name)] : []
              );
            }
            for (const f of walk(".")) {
              if (f.includes("schemas/")) continue;
              const obj = JSON.parse(fs.readFileSync(f, "utf8"));
              const check = (x, p) => {
                if (!x || typeof x !== "object") return;
                if ("value" in x && "kind" in x) {
                  if (!/^https?:\\/\\//.test(x.url || "")) throw new Error(p + " missing valid url");
                  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(x.checked || "")) throw new Error(p + " missing checked date");
                }
                for (const [k, v] of Object.entries(x)) check(v, p + "." + k);
              };
              check(obj, f);
            }
            console.log("All Reach data files valid with provenance!");
          '
`,
);

writeText(
  '.github/ISSUE_TEMPLATE/data-correction.yml',
  `name: Suggest a Data Correction or Citation
description: Propose an update to a country reading, treaty, energy project, or Treasury figure in Masaq' Reach.
labels: ["data-correction"]
body:
  - type: input
    id: country
    attributes:
      label: Country or Dataset
      placeholder: "e.g. au (Australia), trade-agreements/au.json, energy-pipeline/au.json, treasury/au.json"
    validations:
      required: true
  - type: input
    id: field
    attributes:
      label: Field / Metric
      placeholder: "e.g. dc_gw, clean_grid_pct, us_dependency_pct, waratah_bess"
    validations:
      required: true
  - type: input
    id: proposed
    attributes:
      label: Proposed Value & Unit
      placeholder: "e.g. 41% clean grid"
    validations:
      required: true
  - type: input
    id: source_url
    attributes:
      label: Primary Source URL
      placeholder: "https://..."
    validations:
      required: true
  - type: textarea
    id: notes
    attributes:
      label: Context / Notes
      placeholder: "Any context on methodology, official release date, or scope."
`,
);

writeText(
  '.github/ISSUE_TEMPLATE/dc-efficiency.yml',
  `name: Submit Official AU Data Centre Figures (PUE / TFLOPs per W / Deals)
description: Data centre operators, researchers, and players can submit verified capacity, PUE, cooling, TFLOP/s per W, or major deal updates for datacentres/au.json.
labels: ["au-datacentre", "efficiency"]
body:
  - type: input
    id: facility
    attributes:
      label: Facility ID / Name
      placeholder: "e.g. nextdc_m3 (NEXTDC M3 Melbourne) or a new Australian facility"
    validations:
      required: true
  - type: input
    id: pue
    attributes:
      label: Official / Audited PUE & Cooling Type
      placeholder: "e.g. 1.18 PUE · direct liquid cooling"
  - type: input
    id: tflops_per_w
    attributes:
      label: Official / Measured TFLOP/s per Watt (with precision & workload note)
      placeholder: "e.g. 2.4 TFLOP/s per W (FP8 training benchmark on liquid-cooled racks)"
  - type: textarea
    id: deals
    attributes:
      label: Major Deals, Clean PPAs, or Anchor Contracts
      placeholder: "e.g. Clean PPA partner, capacity (MW), year, and public link"
  - type: input
    id: source_url
    attributes:
      label: Official Disclosure / Verification URL
      placeholder: "https://..."
    validations:
      required: true
`,
);

writeText(
  '.github/ISSUE_TEMPLATE/nrf-investor.yml',
  `name: Submit or Update an NRF Co-Investor Partner
description: Add a venture fund, super fund, state fund, or strategic investor that has co-invested alongside Australia's National Reconstruction Fund (NRFC) to investors/nrf-au.json.
labels: ["nrf-investor", "funding"]
body:
  - type: input
    id: investor_name
    attributes:
      label: Investor / Fund Name
      placeholder: "e.g. Main Sequence Ventures, Hostplus, Aware Super"
    validations:
      required: true
  - type: input
    id: nrf_deal
    attributes:
      label: NRF Co-Investment Deal(s) & Year
      placeholder: "e.g. Harrison.ai (2025, A$32M NRFC) or Quantum Brilliance (2024-2026, A$23M NRFC)"
    validations:
      required: true
  - type: input
    id: contact_url
    attributes:
      label: Official Investor Portal / Pitch Contact URL
      placeholder: "https://..."
    validations:
      required: true
  - type: input
    id: source_url
    attributes:
      label: Public Announcement / Verification URL
      placeholder: "https://www.nrf.gov.au/..."
    validations:
      required: true
`,
);

writeText(
  '.github/ISSUE_TEMPLATE/subsea-cable.yml',
  `name: Add or Update Australian Subsea Cable
description: Submit a new international submarine cable, updated RFS date, or route correction for subsea-cables/au.json.
title: "[Subsea Cable] "
labels: ["subsea-cable", "data-update"]
body:
  - type: input
    id: cable_name
    attributes:
      label: Cable System Name
      placeholder: "e.g. Tabua, Bosun, Oman Australia Cable (OAC)"
    validations:
      required: true
  - type: dropdown
    id: status
    attributes:
      label: Status
      options:
        - active
        - planned
    validations:
      required: true
  - type: dropdown
    id: corridor
    attributes:
      label: Corridor
      options:
        - Trans-Pacific
        - East Asia
        - Southeast Asia
        - Indian Ocean
        - South Pacific
    validations:
      required: true
  - type: input
    id: rfs
    attributes:
      label: Ready for Service (RFS) Year
      placeholder: "e.g. 2026"
    validations:
      required: true
  - type: textarea
    id: route_details
    attributes:
      label: Australian Landing Hubs, Route & Owners
      placeholder: "Landing stations, route summary, approximate km, consortium/owners, and source URL (TeleGeography / ACMA / press release)"
    validations:
      required: true
`,
);

writeText(
  '.github/ISSUE_TEMPLATE/coalition-partner.yml',
  `name: Join or Update Coalition of the Willing Partner
description: Add or update an Australian university, NRF co-investor, or Australian-owned data centre in the Coalition of the Willing registry.
title: "[Coalition] "
labels: ["coalition", "data-update"]
body:
  - type: input
    id: partner_name
    attributes:
      label: Organisation / University Name
      placeholder: "e.g. UTS Startups, Main Sequence, Firmus"
    validations:
      required: true
  - type: dropdown
    id: pillar
    attributes:
      label: Coalition Pillar
      options:
        - Australian University
        - NRF Co-Investor / Super Fund
        - Australian-Owned Data Centre
        - NRF / Public Agency
    validations:
      required: true
  - type: input
    id: contact_url
    attributes:
      label: Official Contact / Portal URL
      placeholder: "https://..."
    validations:
      required: true
  - type: textarea
    id: notes
    attributes:
      label: Details / Corrections
      placeholder: "Program contact email, state, or how your organisation would like to participate in the Coalition of the Willing."
    validations:
      required: true
`,
);

writeText(
  'LICENSE-DATA',
  `Creative Commons Attribution 4.0 International (CC BY 4.0)

You are free to share and adapt the datasets in this repository with attribution to
Nothing Up (https://github.com/Nothing-up/reach-data) and the underlying primary sources
cited inside each JSON file.
`,
);

writeText(
  'README.md',
  `# Nothing-up/reach-data

Open, citation-enforced datasets powering **Masaq’ Reach** and **Masaq’s Reach — Sovereign Australia**.

Every numeric reading carries \`{ value, unit, kind: "official" | "reported" | "estimate", source, url, checked }\` so official government statistics are never blurred with modeled estimates.

## Suggesting an Update
- **Developers:** Open a Pull Request editing the relevant file under \`countries/\`, \`subsea-cables/au.json\`, \`coalition/au-universities.json\`, \`trade-agreements/au.json\`, \`datacentres/au.json\`, \`investors/nrf-au.json\`, \`energy-pipeline/\`, or \`treasury/\`. CI validates every JSON and citation automatically.
- **Data Centre Operators, Investors, Universities & Non-Git Contributors:** Use the [Add or Update Australian Subsea Cable](https://github.com/Nothing-up/reach-data/issues/new?template=subsea-cable.yml), [Join or Update Coalition of the Willing Partner](https://github.com/Nothing-up/reach-data/issues/new?template=coalition-partner.yml), [Submit Official AU Data Centre Figures](https://github.com/Nothing-up/reach-data/issues/new?template=dc-efficiency.yml), [Submit or Update an NRF Co-Investor](https://github.com/Nothing-up/reach-data/issues/new?template=nrf-investor.yml), or [Suggest a Data Correction](https://github.com/Nothing-up/reach-data/issues/new?template=data-correction.yml) form.
`,
);

console.log(`[reach-data] exported & validated ${countryCount} countries, ${AU_SUBSEA_CABLES.length} AU subsea cables, ${AU_UNIVERSITIES.length} AU universities, ${AU_TRADE_AGREEMENTS.length} AU trade agreements, ${auDatacentres.datacentres.length} AU data centres, ${NRF_CO_INVESTORS.length} NRF co-investors, ${auPipeline.projects.length} AU pipeline projects, and AU Treasury schema into ${outDir}${checkOnly ? ' (--check passed)' : ''}`);
