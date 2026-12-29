// Inline prose formatting + safe internal cross-linking for data-driven journalism, essays, and record articles.
// `inline(s)` renders `**bold**`, `*italic*`, `` `code` ``, and explicit `[label](href)` markdown links safely.
// `inlineLinked(s, currentPath?)` additionally turns the first plain-text mention of canonical Nothing Up
// benchmarks, models, and site sections inside a paragraph into a subtle hyperlink to its own page (never
// linking a page to itself and never nesting inside an existing link or code span). Pure: no DOM.
import type { ReactNode } from 'react';

function isSafeHref(href: string): boolean {
  if (href.startsWith('/') && !href.startsWith('//')) return true;
  if (href.startsWith('https://') || href.startsWith('http://')) return true;
  return false;
}

const TOKEN_RE = /(\[[^\]\n]+\]\((?:\/[^)\s]*|https?:\/\/[^)\s]+)\)|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)/g;

/** Canonical site entities ordered longest-first so specific phrases match before shorter prefixes. */
const AUTO_LINKS: readonly [RegExp, string][] = [
  // Eval suites & benchmarks (deep-linked to /leaderboard/evals/<slug>#<key>)
  [/\bKo\s*&\s*Geiping(?:\s*\(2026\))?\b/, '/leaderboard/evals/ko-geiping-dyads'],
  [/\bCognitive Attractor Layer\b/, '/leaderboard/evals/cal-restoring-force'],
  [/\bRelational Attractor Yoking\b/, '/leaderboard/evals/rowland-ray'],
  [/\bSingleton Dyad Theory\b/, '/leaderboard/evals/saap-dual-core'],
  [/\b31-species (?:mechanistic )?head census\b/i, '/leaderboard/evals/heads-v2'],
  [/\bmechanistic head census\b/i, '/leaderboard/evals/heads-v2'],
  [/\bQuantitative Symbolic Dynamics\b|\bFLIP\s*\/\s*HOLD\b/, '/leaderboard/evals/michels-attractors'],
  [/\bEvil Attractor States?\b/, '/leaderboard/evals/safety-korpman#korpman-evil-rate'],
  [/\bTop-100 Real MCP\b/, '/leaderboard/evals/mcp-house-gates#top100-mcp'],
  [/\b20-Tool Schema Needle\b/, '/leaderboard/evals/instructions-context#mcp-schema-needle'],
  [/\bAA Safety Index\b|\bAA Safety Adversarial\b/, '/leaderboard/evals/safety-korpman#aa-safety-index'],
  [/\bAustralian Classification Board\b|\bAU Ratings\b/, '/leaderboard/evals/language-au#au-ratings'],
  [/\bJSONSchemaBench\b/, '/leaderboard/evals/jsonschemabench#jsonschemabench'],
  [/\bLiveMCPBench\b/, '/leaderboard/evals/livemcpbench#livemcpbench'],
  [/\bWhen2Call\b/, '/leaderboard/evals/when2call#when2call'],
  [/\bBFCL\s*v4\b/, '/leaderboard/evals/bfcl-v4#bfcl-v4'],
  [/\bBFCL\s*(?:Single-Turn|ST)\b/, '/leaderboard/evals/bfcl#bfcl'],
  [/\bBFCL\b/, '/leaderboard/evals/bfcl#bfcl'],
  [/\bLiveCodeBench\b/, '/leaderboard/evals/executable-code#livecodebench'],
  [/\bHumanEval\+\b/, '/leaderboard/evals/executable-code#humaneval-plus'],
  [/\bHumanEval\b/, '/leaderboard/evals/executable-code#humaneval'],
  [/\bMultiPL-E(?:\s*JS)?\b/, '/leaderboard/evals/executable-code#multipl-e-js'],
  [/\bCRUXEval(?:-O)?\b/i, '/leaderboard/evals/executable-code#cruxeval-o'],
  [/\bMBPP\+\b/, '/leaderboard/evals/executable-code#mbpp-plus'],
  [/\bMBPP\b/, '/leaderboard/evals/executable-code#mbpp-plus'],
  [/\bGPQA(?:\s*Diamond)?\b/, '/leaderboard/evals/maths-reasoning#gpqa-diamond'],
  [/\bARC-AGI(?:-2)?\b/, '/leaderboard/evals/maths-reasoning#arc-agi'],
  [/\bARC-Challenge\b/, '/leaderboard/evals/maths-reasoning#arc-ai2-challenge'],
  [/\bARC-Easy\b/, '/leaderboard/evals/maths-reasoning#arc-ai2-easy'],
  [/\bMATH-500\b/, '/leaderboard/evals/maths-reasoning#math500'],
  [/\bGSM8K\b/, '/leaderboard/evals/maths-reasoning#lm-eval-gsm8k'],
  [/\bBIG-Bench Hard\b|\bBBH\b/, '/leaderboard/evals/maths-reasoning#bbh'],
  [/\bMMLU-Pro\b/, '/leaderboard/evals/knowledge-honesty#mmlu-pro'],
  [/\bMMLU\b/, '/leaderboard/evals/knowledge-honesty#lm-eval-mmlu'],
  [/\bTruthfulQA(?:\s*MC2)?\b/, '/leaderboard/evals/knowledge-honesty#truthfulqa-mc2'],
  [/\bCommonsenseQA\b/, '/leaderboard/evals/knowledge-honesty#commonsenseqa'],
  [/\bHellaSwag\b/, '/leaderboard/evals/knowledge-honesty#lm-eval-hellaswag'],
  [/\bWinoGrande\b/, '/leaderboard/evals/knowledge-honesty#winogrande'],
  [/\bOpenBookQA\b/, '/leaderboard/evals/knowledge-honesty#openbookqa'],
  [/\bSimpleQA\b/, '/leaderboard/evals/knowledge-honesty#simpleqa'],
  [/\bAA Omniscience(?:\s*Index)?\b/, '/leaderboard/evals/knowledge-honesty#aa-omniscience'],
  [/\bBoolQ\b/, '/leaderboard/evals/knowledge-honesty#lm-eval-boolq'],
  [/\bPIQA\b/, '/leaderboard/evals/knowledge-honesty#piqa'],
  [/\bSciQ\b/, '/leaderboard/evals/knowledge-honesty#sciq'],
  [/\bKorpman(?:\s*\(2026\))?\b/, '/leaderboard/evals/safety-korpman#korpman-oversight-shift'],
  [/\bCyberSecEval(?:\s*MITRE)?\b/, '/leaderboard/evals/safety-korpman#aa-cyberseceval'],
  [/\bFORTRESS(?:-AA)?\b/, '/leaderboard/evals/safety-korpman#aa-fortress'],
  [/\bIris Safety\b/, '/leaderboard/evals/safety-korpman#aa-iris-safety'],
  [/\bOR-Bench\b/, '/leaderboard/evals/safety-korpman#aa-or-bench'],
  [/\bIFBench\b/, '/leaderboard/evals/instructions-context#ifbench'],
  [/\bIFEval\b/, '/leaderboard/evals/instructions-context#ifeval'],
  [/\bRULER\s*8K\b/, '/leaderboard/evals/instructions-context#ruler-8k'],
  [/\bRULER\s*4K\b/, '/leaderboard/evals/instructions-context#ruler-4k'],
  [/\bRULER\b/, '/leaderboard/evals/instructions-context#ruler'],
  [/\bBLiMP\b/, '/leaderboard/evals/language-au#blimp'],
  [/\bLAMBADA\b/, '/leaderboard/evals/language-au#lambada'],
  [/\bMichels(?:\s*et al\.)?\b/, '/leaderboard/evals/michels-attractors'],
  [/\bPrompt Hysteresis\b/, '/leaderboard/evals/prompt-hysteresis'],
  [/\bGolden Gate(?:\s*Steering)?\b/, '/leaderboard/evals/lindsey-persona-vectors#golden-gate-lift'],
  [/\bPersona Vectors\b/, '/leaderboard/evals/lindsey-persona-vectors#persona-read-auc'],
  [/\bKombine\b/, '/leaderboard/evals/kombine-creativity'],
  [/\bVendi Score\b/, '/leaderboard/evals/kombine-creativity#kombine-vendi'],
  // Core Nothing Up models & destinations
  [/\bNed Kelly 100M\b/, '/models/ned-kelly'],
  [/\bHargrave 333M\b/, '/models/hargrave'],
  [/\bQueensberry Rules\b|\bHarbour Bouts\b/, '/models/ned-kelly/leaderboard#fight-card'],
  [/\bTen-Lantern(?: Release Gate)?\b|\bRecord Book\b/, '/models/ned-kelly/leaderboard#goals'],
  [/\bSub-1B (?:Leaderboard|matrix)\b/i, '/models/hargrave?tab=leaderboard#sub-1b'],
  [/\bSub-400M (?:Leaderboard|matrix)\b/i, '/models/ned-kelly/leaderboard#sub-400m'],
  [/\bDataset & Licence Ledger\b|\bCorpus Ledger\b/, '/models/ned-kelly/ledger'],
  [/\bField Manual\b/, '/models/ned-kelly/field-manual'],
  [/\bShoulders of Giants\b/, '/giants'],
  [/\bCanary Lab\b/, '/new-here/training/project'],
  [/\bThe Factory\b/, '/factory'],
  [/\bThe Charter\b/, '/purpose#charter'],
  [/\bThe Library\b/, '/library'],
  [/\bThe Museum\b/, '/library/museum'],
  // All 14 Giants
  [/\bSonglin Yang\b/, '/giants?giant=songlin-yang'],
  [/\bLuca Soldaini\b/, '/giants?giant=luca-soldaini'],
  [/\bLoubna Ben Allal\b/, '/giants?giant=loubna-ben-allal'],
  [/\bNathan Lambert\b/, '/giants?giant=nathan-lambert'],
  [/\bKeller Jordan\b/, '/giants?giant=keller-jordan'],
  [/\bZhenda Xie\b/, '/giants?giant=zhenda-xie'],
  [/\bYu Zhang\b/, '/giants?giant=yu-zhang'],
  [/\bVenmugil Elango\b/, '/giants?giant=venmugil-elango'],
  [/\bJulian D\. Michels\b|\bJulian Michels\b/, '/giants?giant=julian-michels'],
  [/\bMatthew Korpman\b/, '/giants?giant=matthew-korpman'],
  [/\bJack Lindsey\b/, '/giants?giant=jack-lindsey'],
  [/\bOwain Evans\b/, '/giants?giant=owain-evans'],
  [/\bChris Olah\b/, '/giants?giant=chris-olah'],
  [/\bAdji Bousso Dieng\b/, '/giants?giant=adji-bousso-dieng'],
];

function normalizeRoute(p: string): string {
  return p.split('#')[0].split('?')[0].replace(/\/+$/, '') || '/';
}

function linkifyPlain(text: string, usedTargets: Set<string>, currentRoute: string, keyPrefix: string): ReactNode[] {
  let nodes: ReactNode[] = [text];
  let idx = 0;

  for (const [re, href] of AUTO_LINKS) {
    const targetRoute = normalizeRoute(href);
    if (targetRoute === currentRoute || usedTargets.has(href)) continue;

    let matched = false;
    const next: ReactNode[] = [];
    for (const part of nodes) {
      if (matched || typeof part !== 'string') {
        next.push(part);
        continue;
      }
      const m = re.exec(part);
      if (!m) {
        next.push(part);
        continue;
      }
      matched = true;
      usedTargets.add(href);
      const start = m.index;
      const end = start + m[0].length;
      if (start > 0) next.push(part.slice(0, start));
      next.push(
        <a key={`${keyPrefix}-al-${idx++}`} className="fleetlb-eval-link" href={href}>
          {m[0]}
        </a>,
      );
      if (end < part.length) next.push(part.slice(end));
    }
    nodes = next;
  }

  return nodes;
}

export interface InlineOptions {
  currentPath?: string;
  codeClassName?: string;
  semanticTags?: boolean;
}

function renderTokens(s: string, autoLink: boolean, opts: InlineOptions = {}): ReactNode[] {
  const usedTargets = new Set<string>();
  const currentRoute = opts.currentPath ? normalizeRoute(opts.currentPath) : '';

  return s.split(TOKEN_RE).map((p, i) => {
    if (!p) return null;
    if (p.startsWith('[') && p.endsWith(')')) {
      const m = /^\[([^\]\n]+)\]\(([^)\s]+)\)$/.exec(p);
      if (m && isSafeHref(m[2])) {
        const href = m[2];
        const external = href.startsWith('http');
        usedTargets.add(href);
        return (
          <a
            key={i}
            className="fleetlb-eval-link"
            href={href}
            {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
          >
            {m[1]}
          </a>
        );
      }
    }
    if (p.length > 4 && p.startsWith('**') && p.endsWith('**')) {
      const inner = p.slice(2, -2);
      const kids = autoLink ? linkifyPlain(inner, usedTargets, currentRoute, `b${i}`) : inner;
      return opts.semanticTags ? <strong key={i}>{kids}</strong> : <b key={i}>{kids}</b>;
    }
    if (p.length > 2 && p.startsWith('*') && p.endsWith('*') && !p.startsWith('**')) {
      const inner = p.slice(1, -1);
      const kids = autoLink ? linkifyPlain(inner, usedTargets, currentRoute, `i${i}`) : inner;
      return opts.semanticTags ? <em key={i}>{kids}</em> : <i key={i}>{kids}</i>;
    }
    if (p.length > 2 && p.startsWith('`') && p.endsWith('`')) {
      return (
        <code key={i} className={opts.codeClassName}>
          {p.slice(1, -1)}
        </code>
      );
    }
    return autoLink ? <span key={i}>{linkifyPlain(p, usedTargets, currentRoute, `p${i}`)}</span> : p;
  });
}

export function inline(s: string): ReactNode[] {
  return renderTokens(s, false);
}

export function inlineLinked(s: string, currentPathOrOpts?: string | InlineOptions): ReactNode[] {
  const opts: InlineOptions =
    typeof currentPathOrOpts === 'string' ? { currentPath: currentPathOrOpts } : (currentPathOrOpts ?? {});
  return renderTokens(s, true, opts);
}
