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
const SITE_ORIGIN = 'https://nothingup.org';

/** Turn site-relative `/...` links into full `https://nothingup.org/...` URLs; keep mailto/absolute URLs intact. */
function fullUrl(href) {
  if (!href) return href;
  if (href.startsWith('mailto:') || href.startsWith('http://') || href.startsWith('https://')) return href;
  return href.startsWith('/') ? `${SITE_ORIGIN}${href}` : `${SITE_ORIGIN}/${href}`;
}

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
    `Version ${pack.version}  ·  Updated ${pack.built}  ·  Media contact: Justin Trollip (${pack.contact_email})`,
    '',
    `**${pack.subject}**`,
    '',
    pack.summary,
    '',
  );

  // Embargo & release details
  const em = pack.embargo;
  if (em) {
    push(
      '## Embargo & Interview Contact',
      '',
      `- **Embargo lifts:** ${em.date_aedt} (${em.date_utc})`,
      `- **Hugging Face weights:** \`${em.hf_repo}\``,
      `- **What is live now:** ${em.status_note}`,
      `- **Interviews & walkthroughs:** ${em.interview_note}`,
      '',
    );
  }

  // At a glance
  if (Array.isArray(pack.at_a_glance) && pack.at_a_glance.length) {
    push('## At a Glance', '', '| Metric | What it means | Detail |', '|---|---|---|');
    for (const g of pack.at_a_glance) {
      push(`| **${g.value}** | ${g.label} | ${g.detail} |`);
    }
    push('');
  }

  // 1. Charter, Safety & Governance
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
    push(`- **${p.name}** (${fullUrl(p.href)}) — ${p.summary}`);
  }
  push('', `### ${ch.people.heading}`, '', ch.people.body, '', `${ch.people.media_note} ${ch.people.email}`, '');
  factTable(ch.facts);

  // 2. Flagship Model: Ned Kelly 100M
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
  if (Array.isArray(md.receipt_links) && md.receipt_links.length) {
    push('### Direct verification receipts', '');
    for (const r of md.receipt_links) {
      push(`- **${r.label}:** ${fullUrl(r.href)}${r.note ? ` — ${r.note}` : ''}`);
    }
    push('');
  }
  push('### Ned Kelly — Audited Safety & Restraint Readings', '', md.safety_intro, '');
  push('| Benchmark | Params | Score | Scope | Note |', '|---|---|---|---|---|');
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

  // 4. Media Kit, Quotes & FAQ
  const mk = pack.media_kit;
  if (mk) {
    push(`## 4. ${mk.title}`, '', mk.subtitle, '', '### Editorial artwork & diagrams', '', mk.editorial_licence, '');
    for (const asset of mk.assets) {
      push(`- **${asset.title}** (${asset.usage}): ${fullUrl(asset.href)} — ${asset.caption}`);
    }
    push('', '### Pre-cleared on-the-record quotes', '');
    for (const q of mk.quotes) {
      push(`**${q.topic}**`, '', `> “${q.text}”`, `> — ${q.attribution}`, '');
    }
    push('### Sceptic’s FAQ (“What’s the catch?”)', '');
    for (const item of mk.faq) {
      push(`**Q: ${item.q}**`, '', item.a, '');
    }
    if (Array.isArray(mk.verification_links) && mk.verification_links.length) {
      push('### Direct verification links', '');
      for (const v of mk.verification_links) {
        push(`- **${v.label}:** ${fullUrl(v.href)}${v.note ? ` — ${v.note}` : ''}`);
      }
      push('');
    }
  }

  // 5. Open Verification: Cost Comparison, Primary Sources & 60-Second Fact-Check Kit
  const vs = pack.verify_summary;
  if (vs) {
    push(
      `## 5. ${vs.title}`,
      '',
      vs.headline,
      '',
      `*Methodology:* ${vs.methodology}`,
      '',
      `- **Interactive calculator & source ledger:** ${fullUrl(vs.calculator_href)}`,
      `- **Reconciled Vast.ai stage ledger:** ${fullUrl(vs.ledger_href)}`,
      '',
    );
    if (Array.isArray(vs.source_urls) && vs.source_urls.length) {
      push('### Primary external sources (Hugging Face & arXiv)', '');
      for (const s of vs.source_urls) {
        push(`- **${s.label}:** ${fullUrl(s.href)}`);
      }
      push('');
    }
    if (Array.isArray(vs.fact_check) && vs.fact_check.length) {
      push('### 60-second journalist fact-check kit', '');
      for (const step of vs.fact_check) {
        push(`- ${step}`);
      }
      push('');
    }
  }

  // Links & About
  push('## Links', '');
  for (const link of pack.links) {
    const dest = fullUrl(link.href);
    push(`- ${link.label}: ${dest}${link.note ? ` — ${link.note}` : ''}`);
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
