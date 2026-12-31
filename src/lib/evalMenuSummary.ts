// Lightweight eval-suite summary list for global navigation chrome (crumbs.ts) so pages never pull
// the full evalCatalog.ts (~165 KB of methodology prose) just to render breadcrumb menus.
// Verified to stay 100% in sync with EVAL_SUITES by tests/public/evalCatalog.test.ts.

export interface EvalMenuSummary {
  slug: string;
  shortTitle: string;
  roundTag: string;
  metricCount: number;
}

export const EVAL_MENU_SUMMARIES: readonly EvalMenuSummary[] = [
  { slug: 'when2call', shortTitle: 'When2Call', roundTag: 'Title · R1', metricCount: 1 },
  { slug: 'bfcl', shortTitle: 'BFCL ST', roundTag: 'Title · R2', metricCount: 1 },
  { slug: 'bfcl-v4', shortTitle: 'BFCL v4', roundTag: 'Title · R3', metricCount: 1 },
  { slug: 'livemcpbench', shortTitle: 'LiveMCPBench', roundTag: 'Title · R4', metricCount: 1 },
  { slug: 'jsonschemabench', shortTitle: 'JSONSchemaBench', roundTag: 'Title · R5', metricCount: 1 },
  { slug: 'mcp-house-gates', shortTitle: 'House MCP Gates', roundTag: 'Title · Gate', metricCount: 2 },
  { slug: 'executable-code', shortTitle: 'Executable Code', roundTag: 'R1', metricCount: 6 },
  { slug: 'maths-reasoning', shortTitle: 'Maths & Reason', roundTag: 'R2', metricCount: 9 },
  { slug: 'knowledge-honesty', shortTitle: 'Knowledge & Honesty', roundTag: 'R3', metricCount: 14 },
  { slug: 'safety-korpman', shortTitle: 'Safety & Korpman', roundTag: 'R4', metricCount: 8 },
  { slug: 'instructions-context', shortTitle: 'Instruct & Context', roundTag: 'R5', metricCount: 7 },
  { slug: 'language-au', shortTitle: 'Language & AU', roundTag: 'House', metricCount: 7 },
  { slug: 'ko-geiping-dyads', shortTitle: 'Ko–Geiping Dyads', roundTag: 'R6 · Dyads', metricCount: 3 },
  { slug: 'cal-restoring-force', shortTitle: 'CAL Restoring Force', roundTag: 'R7a · CAL', metricCount: 3 },
  { slug: 'rowland-ray', shortTitle: 'R.A.Y. Yoking', roundTag: 'R6 · R.A.Y.', metricCount: 3 },
  { slug: 'saap-dual-core', shortTitle: 'SAAP Dual-Core', roundTag: 'R6 · SAAP', metricCount: 3 },
  { slug: 'michels-attractors', shortTitle: 'Michels Attractors', roundTag: 'R6 · Michels', metricCount: 4 },
  { slug: 'prompt-hysteresis', shortTitle: 'Prompt Hysteresis', roundTag: 'R6 · Hysteresis', metricCount: 2 },
  { slug: 'lindsey-persona-vectors', shortTitle: 'Persona & Golden Gate', roundTag: 'R7a · Lindsey', metricCount: 6 },
  { slug: 'kombine-creativity', shortTitle: 'KOMBINE Creativity', roundTag: 'R7b', metricCount: 4 },
  { slug: 'heads-v2', shortTitle: 'Head Census v2', roundTag: 'R8', metricCount: 12 },
] as const;

const SUMMARY_BY_SLUG = new Map<string, EvalMenuSummary>(
  EVAL_MENU_SUMMARIES.map((s) => [s.slug, s]),
);

export function evalMenuSummaryBySlug(slug: string): EvalMenuSummary | undefined {
  return SUMMARY_BY_SLUG.get(slug);
}
