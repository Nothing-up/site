// Shared TypeScript interfaces for Nothing Up's Eval Directory & Methodology Catalog.
// Pure types only — zero DOM, React, or runtime dependencies.

import type { LeaderboardCategoryKey } from './leaderboardCategories';

export interface EvalPaperRef {
  title: string;
  authors: string;
  year: number;
  url?: string;
  venue?: string;
}

export interface EvalMetricDoc {
  key: string;
  label: string;
  direction: 'higher' | 'lower';
  unit: string;
  /** Concise 1-sentence summary shown on metric chips and directory tables. */
  whatItMeasures: string;
  /** Accessible, jargon-free explanation of what the test asks the AI to do, written for curious readers. */
  plainExplainer: string;
  /** Plain-English explanation of how answers are judged and how to interpret the numbers. */
  howItWorks: string;
  /** Honest everyday caveats (random-guessing floor, memorization, why small models differ from giant cloud AIs). */
  caveats: string;
  /** Quick reference baseline pill (e.g., "Random guessing: 25%" or "0 = admits what it doesn't know"). */
  baselineHint?: string;
  /** Compact dataset size & format label (e.g., "14,042 questions · 57 subjects · 4 choices"). */
  scopeLabel?: string;
  /** Optional mathematical formula shown under technical details. */
  formula?: string;
  /** Specific benchmark paper/reference when a suite covers multiple distinct benchmarks. */
  paper?: EvalPaperRef;
  /** Specific Python file in nothingup-engine implementing this benchmark. */
  sourceFile?: string;
}

export interface EvalSuiteSpec {
  slug: string;
  title: string;
  shortTitle: string;
  category: LeaderboardCategoryKey;
  roundTag: string;
  group: 'queensberry' | 'capabilities' | 'mind_science';
  badge: 'Industry Standard' | 'Nothing Up Suite' | 'Mind Science Protocol';
  paper: EvalPaperRef;
  plainSummary: string;
  whyItMatters: string;
  protocolSteps: readonly string[];
  sub1bAdaptations: readonly string[];
  limitations: readonly string[];
  sourceFile: string;
  runnerScript?: string;
  metrics: readonly EvalMetricDoc[];
}
