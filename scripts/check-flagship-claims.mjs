#!/usr/bin/env node
// The 100M page's technical claims carry a key: data-claim="optimizer" data-value="adamw+muon".
// src/data/flagship-claims.json is written from Postgres by `nothingup charter claims <launch id> <file>`.
// The build fails when a keyed claim has no source in it, or says something different.
// Until a launch row exists the file is empty, and the check says so rather than pretending.
import fs from 'node:fs'

// The build runs it twice: the Spec & Bake-Off tab against the current record, and the long read against the Charter v10
// record it was written from (flagship-claims-v10.json).
const [manifestFile = 'src/data/flagship-claims.json', pageFile = 'src/pages/factory/models/ned-kelly.astro'] =
  process.argv.slice(2)

const problems = []
let manifest = {}
let page = ''
try {
  manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'))
  page = fs.readFileSync(pageFile, 'utf8')
} catch (error) {
  console.error(`flagship claims: ${error.message}`)
  process.exit(1)
}

const attr = (tag, name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1]
const keyed = [...page.matchAll(/<[a-z][^>]*\bdata-claim="[^"]*"[^>]*>/gi)].map(([tag]) => ({
  key: attr(tag, 'data-claim'),
  value: attr(tag, 'data-value'),
}))
if (keyed.length === 0) problems.push('the page has no keyed claims')

const onPage = new Map()
for (const { key, value } of keyed) {
  if (value === undefined) problems.push(`page claim ${key} has no data-value`)
  if (onPage.has(key) && onPage.get(key) !== value) problems.push(`the page says two things for ${key}`)
  onPage.set(key, value)
}

const claims = Array.isArray(manifest.claims) ? manifest.claims : null
const exported = Boolean(manifest.launch_id)
if (!claims) problems.push('the manifest has no claims list')
if (!exported && claims?.length) problems.push('claims with no launch row: export them from Postgres')
if (exported && !claims?.length) problems.push('a launch row with no claims')

const states = new Set(['planned', 'running', 'verified'])
const sourced = new Map()
for (const claim of exported ? (claims ?? []) : []) {
  const name = claim.key ?? '?'
  if (!claim.key || !claim.label || typeof claim.value !== 'string') problems.push(`incomplete claim ${name}`)
  if (!claim.source?.startsWith('charter.')) problems.push(`claim ${name} has no charter source`)
  if (claim.state === 'disagrees') problems.push(`claim ${name}: the receipt disagrees with the charter`)
  else if (!states.has(claim.state)) problems.push(`claim ${name} has no state`)
  if (claim.state === 'verified' && !claim.receipt_source) problems.push(`verified claim ${name} names no receipt field`)
  sourced.set(claim.key, claim.value)
}
if (exported) {
  for (const [key, value] of onPage) {
    if (!sourced.has(key)) problems.push(`page claim ${key} has no source`)
    else if (sourced.get(key) !== value) {
      problems.push(`page claim ${key} says ${value}, the charter says ${sourced.get(key)}`)
    }
  }
}

if (problems.length) {
  for (const problem of problems) console.error(`flagship claims: ${problem}`)
  process.exit(1)
}
console.log(
  exported
    ? `flagship claims: ${onPage.size} on the page agree with ${manifest.charter} (${manifest.state})`
    : `flagship claims: ${onPage.size} keyed on the page, NOT YET SOURCED from Postgres (no launch row exported)`,
)
