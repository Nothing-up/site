// Pure structured-segment linker for static Astro prose (Press Pack dossiers, specs, and tables).
// Splits plain text into safe `{ text, href? }` segments for literal `/route` paths and first-mention
// canonical Nothing Up benchmarks/models — zero raw HTML injection, zero DOM dependencies.

export interface LinkedSegment {
  text: string;
  href?: string;
}

const KNOWN_ROUTES: readonly string[] = [
  '/models/ned-kelly/leaderboard',
  '/models/ned-kelly/checkpoints',
  '/models/ned-kelly/testing',
  '/models/ned-kelly/ledger',
  '/models/ned-kelly/field-manual',
  '/models/ned-kelly',
  '/models/ostrom',
  '/leaderboard/evals',
  '/factory/inference',
  '/factory/pipelines',
  '/factory/finetune',
  '/factory/scratch',
  '/factory/local',
  '/factory',
  '/partners/compute',
  '/play/sovereign-australia',
  '/press/charter',
  '/press/models',
  '/press/factory',
  '/press/media',
  '/press/verify',
  '/universities',
  '/licensing',
  '/countries',
  '/library',
  '/purpose',
  '/giants',
  '/market',
  '/models',
  '/book',
  '/try',
];

const ROUTE_RE = new RegExp(
  `(?<![A-Za-z0-9_])(${KNOWN_ROUTES.map((r) => r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![A-Za-z0-9_/-])`,
);

const ENTITY_LINKS: readonly [RegExp, string][] = [
  [/\bFORTRESS(?:-AA)?\b/, '/leaderboard/evals/safety-korpman#aa-fortress'],
  [/\bIris Safety\b/, '/leaderboard/evals/safety-korpman#aa-iris-safety'],
  [/\bAA Safety Index\b/, '/leaderboard/evals/safety-korpman#aa-safety-index'],
  [/\bOR-Bench\b/, '/leaderboard/evals/safety-korpman#aa-or-bench'],
  [/\bWhen2Call\b/, '/leaderboard/evals/when2call#when2call'],
  [/\bBFCL\s*v4\b/, '/leaderboard/evals/bfcl-v4#bfcl-v4'],
  [/\bJSONSchemaBench\b/, '/leaderboard/evals/jsonschemabench#jsonschemabench'],
  [/\bLiveMCPBench\b/, '/leaderboard/evals/livemcpbench#livemcpbench'],
  [/\bAU Ratings\b/, '/leaderboard/evals/language-au#au-ratings'],
  [/\bNed Kelly(?:\s+100M)?\b/, '/models/ned-kelly'],
  [/\b(?:Ostrom|Hargrave)(?:\s+333M)?\b/, '/models/ostrom'],
  [/\bRecord Book\b/, '/models/ned-kelly/leaderboard#goals'],
];

/** Split text into linked segments: every literal internal `/route` is linked, plus first-mention canonical entities (excluding `currentPath`). */
export function splitLinkedText(input: string, currentPath = ''): LinkedSegment[] {
  const normCurrent = currentPath.split('#')[0].split('?')[0].replace(/\/+$/, '') || '/';
  // Pass 1: link all explicit `/route` tokens
  let segments: LinkedSegment[] = [];
  let rest = input;
  while (rest.length > 0) {
    const m = ROUTE_RE.exec(rest);
    if (!m) {
      segments.push({ text: rest });
      break;
    }
    if (m.index > 0) segments.push({ text: rest.slice(0, m.index) });
    const route = m[1];
    segments.push(route === normCurrent ? { text: route } : { text: route, href: route });
    rest = rest.slice(m.index + route.length);
  }

  // Pass 2: link first plain-text mention of each canonical entity
  const used = new Set<string>(segments.filter((s) => s.href).map((s) => s.href!));
  for (const [re, href] of ENTITY_LINKS) {
    const targetRoute = href.split('#')[0].split('?')[0].replace(/\/+$/, '') || '/';
    if (targetRoute === normCurrent || used.has(href)) continue;
    let matched = false;
    const next: LinkedSegment[] = [];
    for (const seg of segments) {
      if (matched || seg.href) {
        next.push(seg);
        continue;
      }
      const m = re.exec(seg.text);
      if (!m) {
        next.push(seg);
        continue;
      }
      matched = true;
      used.add(href);
      if (m.index > 0) next.push({ text: seg.text.slice(0, m.index) });
      next.push({ text: m[0], href });
      if (m.index + m[0].length < seg.text.length) {
        next.push({ text: seg.text.slice(m.index + m[0].length) });
      }
    }
    segments = next;
  }

  return segments;
}
