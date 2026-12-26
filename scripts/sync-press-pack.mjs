#!/usr/bin/env node
// Generate public/press/press-pack.md directly from src/data/press-pack.json so the downloadable
// Markdown press pack can never drift behind the live /press pages.
// Usage:
//   node scripts/sync-press-pack.mjs          # regenerate public/press/press-pack.md
//   node scripts/sync-press-pack.mjs --check  # exit 1 if public/press/press-pack.md is out of sync

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const JSON_PATH = resolve(ROOT, 'src/data/press-pack.json');
const MD_PATH = resolve(ROOT, 'public/press/press-pack.md');

export function renderPressPackMarkdown(pack) {
  const lines = [];
  const push = (...items) => lines.push(...items);
  const factTable = (rows) => {
    push('| | |', '|---|---|');
    for (const r of rows) {
      const k = String(r.k).replace(/\|/g, '\\|');
      const v = String(r.v).replace(/\|/g, '\\|');
      push(`| **${k}** | ${v} |`);
    }
    push('');
  };

  push(
    `# ${pack.title} — Nothing Up`,
    '',
    `Version ${pack.version}  ·  Built ${pack.built}  ·  Media contact: ${pack.contact_email}`,
    '',
    `**${pack.subject}**`,
    '',
    pack.summary,
    '',
  );

  // 1. Charter, Safety & Ecosystem
  const ch = pack.charter;
  push(`## 1. ${ch.title}`, '', ch.overview, '', '### The Charter (Five Articles)', '');
  for (const a of ch.articles) {
    push(`- **${a.n}: ${a.title}** — ${a.summary}`);
  }
  push('', '### Safety features & Australian safety standards', '', ch.safety_intro, '');
  for (const sf of ch.safety_features) {
    push(`- **${sf.name}:** ${sf.detail}`);
  }
  push('', '### Ecosystem programs', '');
  for (const p of ch.programs) {
    push(`- **${p.name} (${p.href})** — ${p.summary}`);
  }
  push('', `### ${ch.people.heading}`, '', ch.people.body, '', `${ch.people.media_note} ${ch.people.email}`, '');
  factTable(ch.facts);

  // 2. The Fleet: Ned Kelly 100M
  const md = pack.models;
  push(`## 2. ${md.title}`, '', md.intro, '');
  for (const ship of md.ships) {
    push(
      `### ${ship.name} (${ship.status})`,
      '',
      `*${ship.role} · ${ship.params}*`,
      '',
      ship.summary,
      '',
    );
    for (const h of ship.highlights) {
      push(`- ${h}`);
    }
    push('');
    factTable(ship.specs);
  }
  push('### Australian Classification safety ratings (December 2026)', '', md.safety_intro, '');
  push('| Model | Parameters | Accuracy | Items | Note |', '|---|---|---|---|---|');
  for (const row of md.safety_comparison) {
    push(`| ${row.model} | ${row.params} | ${row.score} | ${row.items} | ${row.note} |`);
  }
  push('');

  // 3. The Factory
  const fac = pack.factory;
  push(`## 3. ${fac.title}`, '', fac.overview, '', `*${fac.status_note}*`, '');
  for (const s of fac.how_it_works) {
    push(`- **${s.step}. ${s.title}** — ${s.detail}`);
  }
  push('', `### ${fac.licensing.heading}`, '', fac.licensing.body, '');
  factTable(fac.facts);

  // 4. Sovereign Australia
  const rk = pack.risk_australia;
  push(
    `## 4. ${rk.title}`,
    '',
    rk.overview,
    '',
    rk.scenarios_note,
    '',
    `**For journalists (${rk.insights_href}):** ${rk.insights_note}`,
    '',
    '### Grounding in Australian figures',
    '',
  );
  factTable(rk.grounding);
  push('### How to play', '');
  for (const s of rk.how_to_play) {
    push(`- **${s.step}. ${s.title}** — ${s.detail}`);
  }
  push('', '**Victory (Sovereign Sufficiency)**', '');
  for (const v of rk.victory) push(`- ${v}`);
  push('', '**Defeat conditions**', '');
  for (const d of rk.defeat) push(`- ${d}`);
  push('', rk.replay_note, '');

  // Links & About
  push('## Links', '');
  for (const link of pack.links) {
    push(`- ${link.label}: ${link.href}${link.note ? ` — ${link.note}` : ''}`);
  }
  push('', '## About', '', pack.boilerplate, '');

  return lines.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pack = JSON.parse(readFileSync(JSON_PATH, 'utf8'));
  const rendered = renderPressPackMarkdown(pack);
  const checkOnly = process.argv.includes('--check');
  if (checkOnly) {
    const existing = readFileSync(MD_PATH, 'utf8');
    if (existing !== rendered) {
      console.error('press-pack.md is out of sync with src/data/press-pack.json. Run: node scripts/sync-press-pack.mjs');
      process.exit(1);
    }
    console.log(`press-pack.md is in sync with press-pack.json v${pack.version}`);
  } else {
    writeFileSync(MD_PATH, rendered, 'utf8');
    console.log(`Wrote public/press/press-pack.md (v${pack.version}, ${rendered.length} bytes)`);
  }
}
