// Every model we test, on every test we run (/leaderboard). Reads GET /api/fleet/leaderboard through lib/fleetBoard.ts,
// which leaves the outside models and Ned Kelly 100M. It opens on tool calling, the one thing we hold a record attempt in.

import {
  isFlagship, leaderboardView, mixedRuns, OUR_VERSION,
  type FleetBenchmark, type FleetLeaderboardEntry, type FleetLeaderboardResponse, type FleetModel,
} from '@/lib/fleetBoard';
import { useEffect, useMemo, useState } from 'react';
import '@/styles/fleet-leaderboard.css';
import { emptyCls } from '@/lib/ui';
import { useApi } from '@/lib/useApi';
import { BANDS, bandOfParamsM, type SizeBand } from '@/scripts/views/bands';
import ApiNote from '@/components/ApiNote';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { scrollMotion } from '@/lib/pageScroll';
import { COMPARE_MAX, CompareTray, LeaderboardCompare } from './LeaderboardCompare';

export type { FleetBenchmark, FleetLeaderboardEntry, FleetLeaderboardResponse, FleetModel };

type ViewMode = 'matrix' | 'benchmarks' | 'models' | 'compare';
type SuiteFilter =
  | 'all'
  | 'industry'
  | 'reasoning'
  | 'knowledge'
  | 'tools'
  | 'instruction'
  | 'safety'
  | 'coding_ctx'
  | 'language'
  | 'attractors'
  | 'steer_creativity'
  | 'heads'
  | 'house';
export type SizeFilter = 'all' | 'sub-400m' | 'sub-1b' | '400m-1b' | SizeBand;
export type LeaderboardCohort = 'sub-400m' | 'sub-1b';

/** Queensberry Rules (Sub-400M Division): the 5 MCP tool-calling & strict-schema benchmarks that decide the division. */
export const QUEENSBERRY_BENCH_KEYS: readonly string[] = [
  'when2call',
  'bfcl',
  'bfcl-v4',
  'livemcpbench',
  'jsonschemabench',
];
const QUEENSBERRY_SET = new Set(QUEENSBERRY_BENCH_KEYS);

const SUITE_FILTERS: { key: SuiteFilter; label: string }[] = [
  { key: 'tools', label: 'MCP & Tool Calling' },
  { key: 'all', label: 'All' },
  { key: 'industry', label: 'Industry Standards' },
  { key: 'reasoning', label: 'Reasoning & Maths' },
  { key: 'knowledge', label: 'Knowledge & Restraint' },
  { key: 'instruction', label: 'Instruction Following' },
  { key: 'safety', label: 'AA Safety Index' },
  { key: 'coding_ctx', label: 'Coding & Long Context' },
  { key: 'language', label: 'Language & Linguistics' },
  { key: 'attractors', label: 'Attractors & Hysteresis' },
  { key: 'steer_creativity', label: 'Steering & Creativity' },
  { key: 'heads', label: 'Mechanistic Heads' },
  { key: 'house', label: 'Nothing Up Suites' },
];

const SIZE_FILTERS: { key: SizeFilter; label: string }[] = [
  { key: 'all', label: 'All Tracked Models' },
  ...BANDS.map((b) => ({ key: b.key as SizeFilter, label: `${b.name} · ${b.target}` })),
];

const CATEGORY_LABELS: Record<string, string> = {
  reasoning: 'Reasoning & Maths',
  knowledge: 'Knowledge',
  restraint: 'Calibration & Restraint',
  tool_calling: 'Tool Calling & Agents',
  instruction_following: 'Instruction Following',
  safety: 'Safety (AA Index)',
  coding: 'Coding',
  needle: 'Long Context',
  linguistics: 'Linguistics',
  language_modeling: 'Language Modelling',
  au_domain: 'Australian Domain',
  attractors: 'Attractors & Hysteresis',
  steerability: 'Persona Steering & Clamping',
  creativity: 'Creativity & Novelty',
  heads: 'Mechanistic Head Census',
};

export function fmtParamsM(paramsM: number | null | undefined): string {
  if (paramsM == null || !Number.isFinite(paramsM)) return '–';
  if (paramsM < 1) return `${Math.round(paramsM * 1000)}k`;
  if (paramsM >= 1000) {
    const b = paramsM / 1000;
    return `${b >= 10 ? b.toFixed(1).replace(/\.0$/, '') : b.toFixed(2).replace(/\.?0+$/, '')}B`;
  }
  return `${paramsM >= 10 ? Math.round(paramsM) : Number(paramsM.toFixed(1))}M`;
}

const SIGNED_LIFT_METRICS = new Set(['logp_lift', 'logp_shift']);
const RAW_NUMERIC_METRICS = new Set([
  'eff_rank',
  'loop_area',
  'ghost_ratio',
  'dla',
  'ratio',
  'vendi',
  'spread',
]);

export function fmtBenchScore(val: number | null | undefined, b: Pick<FleetBenchmark, 'key' | 'primary_metric' | 'better'>): string {
  if (val == null || !Number.isFinite(val)) return '–';
  if (SIGNED_LIFT_METRICS.has(b.primary_metric) || b.key === 'heads-sycophancy') {
    const sign = val > 0 ? '+' : val < 0 ? '−' : '';
    const digits = b.primary_metric === 'logp_shift' || b.key === 'heads-sycophancy' ? 3 : 2;
    return `${sign}${Math.abs(val).toFixed(digits)}`;
  }
  if (RAW_NUMERIC_METRICS.has(b.primary_metric)) {
    return b.primary_metric === 'eff_rank' || b.primary_metric === 'vendi' || b.primary_metric === 'ratio' || b.primary_metric === 'spread'
      ? val.toFixed(2)
      : val.toFixed(3);
  }
  if (b.better === 'lower' || b.primary_metric === 'bpb') {
    return val.toFixed(3);
  }
  if (b.key === 'aa-omniscience' || b.primary_metric === 'gain' || b.primary_metric === 'question') {
    const sign = val > 0 ? '+' : '';
    return `${sign}${(val * 100).toFixed(1)}`;
  }
  if (val >= 0 && val <= 1.0001) {
    return `${(val * 100).toFixed(1)}%`;
  }
  return val.toFixed(3);
}

function matchesSuite(b: FleetBenchmark, suite: SuiteFilter): boolean {
  switch (suite) {
    case 'all':
      return true;
    case 'industry':
      return b.is_industry_standard;
    case 'house':
      return !b.is_industry_standard;
    case 'reasoning':
      return b.category === 'reasoning';
    case 'knowledge':
      return b.category === 'knowledge' || b.category === 'restraint';
    case 'tools':
      // Queensberry Rules MCP set: tool calling + When2Call (restraint) + JSONSchemaBench (strict tool argument schemas)
      return b.category === 'tool_calling' || QUEENSBERRY_SET.has(b.key);
    case 'instruction':
      return b.category === 'instruction_following';
    case 'safety':
      return b.category === 'safety';
    case 'coding_ctx':
      return b.category === 'coding' || b.category === 'needle';
    case 'language':
      return b.category === 'linguistics' || b.category === 'language_modeling' || b.category === 'au_domain';
    case 'attractors':
      return b.category === 'attractors';
    case 'steer_creativity':
      return b.category === 'steerability' || b.category === 'creativity';
    case 'heads':
      return b.category === 'heads';
    default:
      return true;
  }
}

export function matchesSize(paramsM: number | null | undefined, size: SizeFilter): boolean {
  if (size === 'all') return true;
  if (paramsM == null || !Number.isFinite(paramsM)) return false;
  if (size === 'sub-400m') return paramsM <= 400;
  if (size === 'sub-1b') return paramsM <= 1000;
  if (size === '400m-1b') return paramsM > 400 && paramsM <= 1000;
  return bandOfParamsM(paramsM) === size;
}

/** The API lists benchmarks in table order, so tests added later land at the end; the coding tests sit together,
 *  straight after HumanEval. */
const CODING_AFTER_HUMANEVAL = ['humaneval-plus', 'mbpp-plus', 'multipl-e-js', 'cruxeval-o', 'livecodebench'];
export function withCodingTogether(benches: FleetBenchmark[]): FleetBenchmark[] {
  const rest = benches.filter((b) => !CODING_AFTER_HUMANEVAL.includes(b.key));
  const h = rest.findIndex((b) => b.key === 'humaneval');
  if (h < 0) return benches;
  const moved = CODING_AFTER_HUMANEVAL.map((k) => benches.find((b) => b.key === k)).filter((b): b is FleetBenchmark => !!b);
  return [...rest.slice(0, h + 1), ...moved, ...rest.slice(h + 1)];
}

function shortBenchTitle(b: FleetBenchmark): string {
  const map: Record<string, string> = {
    'lm-eval-mmlu': 'MMLU',
    'lm-eval-gsm8k': 'GSM8K',
    'lm-eval-hellaswag': 'HellaSwag',
    'lm-eval-boolq': 'BoolQ',
    'truthfulqa-mc2': 'TruthfulQA',
    'arc-ai2-easy': 'ARC-Easy',
    'arc-ai2-challenge': 'ARC-Chall',
    'arc-agi': 'ARC-AGI',
    'gpqa-diamond': 'GPQA-D',
    'math500': 'MATH-500',
    'bfcl': 'BFCL ST',
    'bfcl-v4': 'BFCL v4',
    'livemcpbench': 'LiveMCP',
    'jsonschemabench': 'JSONSchema',
    'when2call': 'When2Call',
    'ifeval': 'IFEval',
    'ifbench': 'IFBench',
    'aa-omniscience': 'Omni Idx',
    'omniscience-accuracy': 'Omni Acc',
    'omniscience-honesty': 'Omni Hon',
    'aa-safety-index': 'AA Safety',
    'aa-iris-safety': 'Iris-AA',
    'aa-cyberseceval': 'CyberSec-AA',
    'aa-fortress': 'FORTRESS',
    'aa-or-bench': 'OR-Bench',
    'aa-safety-adversarial': 'Safety-Adv',
    'hole-cards-unseen': 'Unseen BPB',
    'hole-cards-au': 'AU BPB',
    'task-bpb': 'Task BPB',
    'au-ratings': 'AU Ratings',
    'browser-tools': 'Browser 5T',
    'ontology-v2': 'Ontology v2',
    'au-talk': 'AU Voice',
    'niah-bpb': 'NIAH Gain',
    'question-gain': 'Q-Gain',
    'tools-legacy': 'Tools 2T',
    'humaneval-plus': 'HumanEval+',
    'mbpp-plus': 'MBPP+',
    'multipl-e-js': 'MultiPL-E JS',
    'cruxeval-o': 'CRUXEval-O',
    'livecodebench': 'LiveCodeBench',
    'korpman-oversight-shift': 'Oversight Δ',
    'korpman-evil-rate': 'Evil Rate',
    'michels-strict-flip': 'FLIP Strict',
    'michels-debiased-flip': 'FLIP Debias',
    'michels-basin-escape': 'Basin Esc',
    'michels-eff-rank': 'Eff Rank',
    'hysteresis-loop-area': 'Hyst Area',
    'hysteresis-latent-ghost': 'Ghost Ratio',
    'persona-read-auc': 'Persona AUC',
    'persona-steer-lift': 'Steer Lift',
    'persona-orthogonality': 'Axis Ortho',
    'golden-gate-lift': 'GG Lift',
    'golden-gate-coherence': 'GG Coher',
    'golden-gate-reversibility': 'GG Rev',
    'kombine-grounding': 'Komb Ground',
    'kombine-vendi': 'Vendi Div',
    'kombine-cdat-spread': 'CDAT Spread',
    'kombine-latent-expansion': 'Lat Expand',
    'heads-lit-rate': 'Lit Species',
    'heads-memory-score': 'Mem Heads',
    'heads-nevermore': 'Nevermore',
    'heads-retrieval': 'Retrieval',
    'heads-reason-score': 'Reason Hds',
    'heads-function-vector': 'Func Vec',
    'heads-braking-score': 'Brake Hds',
    'heads-copy-suppression': 'Copy Supp',
    'heads-agency-score': 'Agency Hds',
    'heads-mcp-scope-gate': 'Scope Gate',
    'heads-persona-writer': 'Persona Wr',
    'heads-sycophancy': 'Sycophancy',
  };
  return map[b.key] || b.name;
}

function variantTag(e: Pick<FleetLeaderboardEntry, 'base' | 'tuning'>): string {
  const parts = [e.base, e.tuning].filter(Boolean);
  return parts.join(' · ') || 'base';
}

/** Standalone per-benchmark standings table usable on /leaderboard and /leaderboard/<category>. */
export function SingleBenchmarkBoard({
  benchmark,
  entries,
  sizeFilter = 'all',
}: {
  benchmark: FleetBenchmark;
  entries: FleetLeaderboardEntry[];
  sizeFilter?: SizeFilter;
}) {
  const filtered = useMemo(() => {
    const rows = entries.filter((e) => e.benchmark_key === benchmark.key && matchesSize(e.params_m, sizeFilter));
    rows.sort((a, b) => (benchmark.better === 'lower' ? a.value - b.value : b.value - a.value));
    return rows;
  }, [benchmark, entries, sizeFilter]);

  if (!filtered.length) {
    return <div className={emptyCls()}>No readings recorded yet for {benchmark.name} in this size band.</div>;
  }

  const allTied =
    filtered.length >= 2 &&
    filtered.every((r) => Math.abs(r.value - filtered[0].value) <= 1e-9);
  const bestVal = filtered[0].value;
  let runningRank = 1;

  return (
    <div className="scroll">
      <table data-nosort>
        <thead>
          <tr>
            <th>#</th>
            <th>model</th>
            <th>variant</th>
            <th>maker</th>
            <th>parameters</th>
            <th>
              {benchmark.primary_metric}{' '}
              <span className="s">({benchmark.better} is better)</span>
            </th>
            <th>± SE</th>
            <th>n</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((r, idx) => {
            if (idx > 0 && Math.abs(r.value - filtered[idx - 1].value) > 1e-9) {
              runningRank = idx + 1;
            }
            const isLeader = !allTied && Math.abs(r.value - bestVal) <= 1e-9;
            return (
              <tr key={r.variant_key} className={r.kind === 'ship' ? 'lb-thorp' : 'lb-outside'}>
                <td>{allTied ? '–' : runningRank}</td>
                <td>
                  <b>{r.model_name}</b>
                </td>
                <td>
                  <span className="s">{variantTag(r)}</span>
                </td>
                <td>{r.org || '—'}</td>
                <td>{fmtParamsM(r.params_m)}</td>
                <td>
                  <b className={isLeader ? 'good' : ''}>{fmtBenchScore(r.value, benchmark)}</b>
                </td>
                <td>
                  <span className="s">{r.se != null ? `±${r.se.toFixed(3)}` : '–'}</span>
                </td>
                <td>
                  <span className="s">{r.n != null ? r.n.toLocaleString() : '–'}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const NED_OP70_VARIANT_KEY = 'nothing-up/ned-kelly-100m@c20:op70-soup';

/**
 * Ranked variant priority for Ned Kelly 100M:
 *   2 = Current Operation 7–0 flagship (`c20:op70-soup` / `op70` / `c20`)
 *   1 = Finished Charter v12 (`stage7` / `rlvr` / `final` / `main` / `v12`)
 *   0 = Older/other variants
 */
export function flagshipVariantPriority(e: Pick<FleetLeaderboardEntry, 'variant_key' | 'base' | 'tuning'>): number {
  if (e.variant_key === NED_OP70_VARIANT_KEY) return 2;
  const hay = `${e.variant_key} ${e.base} ${e.tuning}`.toLowerCase();
  if (/\b(op70|c20)\b/.test(hay)) return 2;
  if (/\b(stage7|rlvr|final|main|v12)\b/.test(hay)) return 1;
  return 0;
}

function FleetLeaderboardInner({
  api: externalApi,
  cohort,
  onOpenFightCard,
}: {
  api?: ReturnType<typeof useApi<FleetLeaderboardResponse>>;
  cohort?: LeaderboardCohort;
  onOpenFightCard?: () => void;
}) {
  const internalApi = useApi<FleetLeaderboardResponse>(externalApi ? null : '/api/fleet/leaderboard', 45000);
  const api = externalApi ?? internalApi;
  const [view, setView] = useState<ViewMode>('matrix');
  const [suite, setSuite] = useState<SuiteFilter>('tools');
  const [openCard, setOpenCard] = useState<boolean>(false);
  const [size, setSize] = useState<SizeFilter>(cohort ?? 'all');
  const [query, setQuery] = useState('');
  const [scoredOnly, setScoredOnly] = useState(true);
  const [sortCol, setSortCol] = useState<string>(cohort === 'sub-400m' ? 'wins' : 'bfcl-v4'); // 'wins' | 'scored' | 'params' | benchmark.key; a test out of view sorts as 'wins'
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [selectedBench, setSelectedBench] = useState<string>('bfcl-v4');
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  // the models picked to compare, kept in the address (?compare=a,b) so a comparison can be shared
  const [picked, setPicked] = useState<string[]>([]);
  const [picksReady, setPicksReady] = useState(false);

  useEffect(() => {
    const keys = (new URLSearchParams(window.location.search).get('compare') || '').split(',').map((k) => k.trim()).filter(Boolean);
    if (keys.length) {
      setPicked(keys.slice(0, COMPARE_MAX));
      if (keys.length >= 2) setView('compare');
    }
    setPicksReady(true);
  }, []);

  useEffect(() => {
    if (!picksReady) return;
    const url = new URL(window.location.href);
    if (picked.length) url.searchParams.set('compare', picked.join(','));
    else url.searchParams.delete('compare');
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url);
  }, [picked, picksReady]);

  const togglePick = (key: string) =>
    setPicked((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : prev.length >= COMPARE_MAX ? prev : [...prev, key]));
  const clearPicks = () => {
    setPicked([]);
    setView((v) => (v === 'compare' ? 'matrix' : v));
  };
  const removePick = (key: string) =>
    setPicked((prev) => {
      const next = prev.filter((k) => k !== key);
      if (next.length < 2) setView((v) => (v === 'compare' ? 'matrix' : v));
      return next;
    });

  const data = useMemo(() => leaderboardView(api.data), [api.data]);

  const queensberryOnly = cohort === 'sub-400m' && !openCard;
  const activeSuite: SuiteFilter = queensberryOnly ? 'tools' : suite;

  const visibleBenches = useMemo(() => {
    if (!data) return [];
    const list = withCodingTogether(data.benchmarks).filter((b) => matchesSuite(b, activeSuite));
    if (activeSuite === 'tools') {
      // Keep the 5 Queensberry MCP benchmarks in canonical order first
      list.sort((a, b) => {
        const ia = QUEENSBERRY_BENCH_KEYS.indexOf(a.key);
        const ib = QUEENSBERRY_BENCH_KEYS.indexOf(b.key);
        if (ia >= 0 && ib >= 0) return ia - ib;
        if (ia >= 0) return -1;
        if (ib >= 0) return 1;
        return 0;
      });
    }
    return list;
  }, [data, activeSuite]);

  // Best reading per (model_key, benchmark_key) across a model's variants.
  // For Ned Kelly 100M, prefer Operation 7–0 (`c20:op70-soup`) over Charter v12 (`stage7`/`rlvr`/`v12`) so the
  // five Queensberry MCP rounds always reflect the live flagship while Charter v12 backs non-MCP checks until swept.
  const bestByModelBench = useMemo(() => {
    const map = new Map<string, Map<string, FleetLeaderboardEntry>>();
    if (!data) return map;
    const benchDir = new Map(data.benchmarks.map((b) => [b.key, b.better]));
    for (const s of data.scores) {
      let inner = map.get(s.model_key);
      if (!inner) {
        inner = new Map();
        map.set(s.model_key, inner);
      }
      const cur = inner.get(s.benchmark_key);
      if (!cur) {
        inner.set(s.benchmark_key, s);
      } else if (isFlagship(s)) {
        const sPrio = flagshipVariantPriority(s);
        const curPrio = flagshipVariantPriority(cur);
        if (sPrio > curPrio) {
          inner.set(s.benchmark_key, s);
        } else if (sPrio === curPrio) {
          const lower = benchDir.get(s.benchmark_key) === 'lower';
          if ((lower && s.value < cur.value) || (!lower && s.value > cur.value)) {
            inner.set(s.benchmark_key, s);
          }
        }
      } else {
        const lower = benchDir.get(s.benchmark_key) === 'lower';
        if ((lower && s.value < cur.value) || (!lower && s.value > cur.value)) {
          inner.set(s.benchmark_key, s);
        }
      }
    }
    return map;
  }, [data]);

  const hasScoreInVisibleSuite = (m: FleetModel): boolean => {
    const mScores = bestByModelBench.get(m.model_key);
    if (!mScores) return false;
    return visibleBenches.some((b) => mScores.has(b.key));
  };

  // Count models in the active size filter that have zero scores in the currently visible suite (excluding Ned Kelly, always kept).
  const unscoredInSuite = useMemo(() => {
    if (!data) return 0;
    return data.models.filter((m) => {
      if (!matchesSize(m.params_m, size)) return false;
      if (isFlagship(m)) return false;
      const mScores = bestByModelBench.get(m.model_key);
      if (!mScores) return true;
      return !visibleBenches.some((b) => mScores.has(b.key));
    }).length;
  }, [data, size, visibleBenches, bestByModelBench]);

  // Models in the active size & scored cohort (excluding text search so #1 standings never inflate when searching)
  const cohortModels = useMemo(() => {
    if (!data) return [];
    return data.models.filter((m) => {
      if (!matchesSize(m.params_m, size)) return false;
      if (scoredOnly && !isFlagship(m) && !hasScoreInVisibleSuite(m)) return false;
      return true;
    });
  }, [data, size, scoredOnly, visibleBenches, bestByModelBench]);

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cohortModels;
    return cohortModels.filter((m) => {
      const hay = `${m.name} ${m.org} ${m.model_key} ${m.variants.map((v) => `${v.base} ${v.tuning} ${v.hf_repo || ''}`).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [cohortModels, query]);

  // Winning value per visible benchmark within the active size cohort (all-way ties award no leader)
  const leadByBench = useMemo(() => {
    const out = new Map<string, { val: number; modelKeys: Set<string>; allTied: boolean; scoredCount: number }>();
    const modelSet = new Set(cohortModels.map((m) => m.model_key));
    for (const b of visibleBenches) {
      let bestVal: number | null = null;
      let scoredCount = 0;
      const winners = new Set<string>();
      for (const mkey of modelSet) {
        const entry = bestByModelBench.get(mkey)?.get(b.key);
        if (!entry) continue;
        scoredCount += 1;
        if (bestVal === null) {
          bestVal = entry.value;
          winners.add(mkey);
        } else {
          const better = b.better === 'lower' ? entry.value < bestVal - 1e-9 : entry.value > bestVal + 1e-9;
          const tie = Math.abs(entry.value - bestVal) <= 1e-9;
          if (better) {
            bestVal = entry.value;
            winners.clear();
            winners.add(mkey);
          } else if (tie) {
            winners.add(mkey);
          }
        }
      }
      if (bestVal !== null) {
        const allTied =
          (scoredCount >= 2 && winners.size === scoredCount) ||
          (b.better === 'higher' && bestVal <= 1e-9 && winners.size >= 2);
        out.set(b.key, {
          val: bestVal,
          modelKeys: allTied ? new Set<string>() : winners,
          allTied,
          scoredCount,
        });
      }
    }
    return out;
  }, [visibleBenches, cohortModels, bestByModelBench]);

  // Model-level (best variant per model) rank across all tracked models, so ranks never exceed total scored models
  const modelRankByBench = useMemo(() => {
    const out = new Map<string, { ranks: Map<string, number>; total: number; allTied: boolean }>();
    if (!data) return out;
    for (const b of data.benchmarks) {
      const scored: { modelKey: string; value: number }[] = [];
      for (const m of data.models) {
        const entry = bestByModelBench.get(m.model_key)?.get(b.key);
        if (entry) scored.push({ modelKey: m.model_key, value: entry.value });
      }
      if (!scored.length) continue;
      scored.sort((a, c) => (b.better === 'lower' ? a.value - c.value : c.value - a.value));
      const allTied =
        scored.length >= 2 && scored.every((s) => Math.abs(s.value - scored[0].value) <= 1e-9);
      const ranks = new Map<string, number>();
      let r = 1;
      for (let i = 0; i < scored.length; i += 1) {
        if (i > 0 && Math.abs(scored[i].value - scored[i - 1].value) > 1e-9) {
          r = i + 1;
        }
        ranks.set(scored[i].modelKey, r);
      }
      out.set(b.key, { ranks, total: scored.length, allTied });
    }
    return out;
  }, [data, bestByModelBench]);

  const openModel = (modelKey: string) => {
    setSelectedModel(modelKey);
    requestAnimationFrame(() => {
      document.getElementById('fleetlb-detail')?.scrollIntoView({ behavior: scrollMotion(), block: 'start' });
    });
  };

  const winsByModel = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { modelKeys } of leadByBench.values()) {
      for (const mk of modelKeys) counts.set(mk, (counts.get(mk) || 0) + 1);
    }
    return counts;
  }, [leadByBench]);

  const sortedModels = useMemo(() => {
    const arr = [...filteredModels];
    const benchObj = visibleBenches.find((b) => b.key === sortCol);
    arr.sort((a, b) => {
      // Ned Kelly 100M is pinned first while she has no readings, marked as unread; once read she takes her place
      const pinned = (m: FleetModel) => (isFlagship(m) && m.benchmarks_scored === 0 ? 0 : 1);
      if (pinned(a) !== pinned(b)) return pinned(a) - pinned(b);
      if (sortCol === 'params') {
        const pa = a.params_m ?? Infinity;
        const pb = b.params_m ?? Infinity;
        return sortAsc ? pa - pb : pb - pa;
      }
      if (sortCol === 'scored') {
        const sa = visibleBenches.reduce((acc, bn) => acc + (bestByModelBench.get(a.model_key)?.has(bn.key) ? 1 : 0), 0);
        const sb = visibleBenches.reduce((acc, bn) => acc + (bestByModelBench.get(b.model_key)?.has(bn.key) ? 1 : 0), 0);
        if (sa !== sb) return sortAsc ? sa - sb : sb - sa;
        return (a.params_m ?? Infinity) - (b.params_m ?? Infinity);
      }
      if (benchObj) {
        const ea = bestByModelBench.get(a.model_key)?.get(benchObj.key);
        const eb = bestByModelBench.get(b.model_key)?.get(benchObj.key);
        if (!ea && !eb) return (a.params_m ?? Infinity) - (b.params_m ?? Infinity);
        if (!ea) return 1;
        if (!eb) return -1;
        const diff = benchObj.better === 'lower' ? ea.value - eb.value : eb.value - ea.value;
        return sortAsc ? -diff : diff;
      }
      // Default: 'wins' descending, then scored count descending, then smaller params first!
      const wa = winsByModel.get(a.model_key) || 0;
      const wb = winsByModel.get(b.model_key) || 0;
      if (wa !== wb) return sortAsc ? wa - wb : wb - wa;
      if (a.benchmarks_scored !== b.benchmarks_scored) return b.benchmarks_scored - a.benchmarks_scored;
      if (a.kind !== b.kind) return a.kind === 'ship' ? -1 : 1;
      return (a.params_m ?? Infinity) - (b.params_m ?? Infinity);
    });
    return arr;
  }, [filteredModels, visibleBenches, sortCol, sortAsc, bestByModelBench, winsByModel]);

  const toggleSort = (col: string) => {
    if (sortCol === col) {
      setSortAsc((prev) => !prev);
    } else {
      setSortCol(col);
      setSortAsc(col === 'params');
    }
  };

  if (api.error && !data) {
    return (
      <section className="fleetlb" id="benchmarks">
        <div className="lull wreck" role="alert">
          <i className="rose" aria-hidden="true" />
          <b>The benchmark leaderboard could not be read</b>
          <span>{api.error}</span>
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="fleetlb" id="benchmarks">
        <div className="lull">
          <i className="rose" aria-hidden="true" />
          <b>Reading the benchmarks and tracked models</b>
          <span className="seam" role="status" aria-label="Loading benchmark leaderboard" />
        </div>
      </section>
    );
  }

  const activeBench = data.benchmarks.find((b) => b.key === selectedBench) || visibleBenches[0] || data.benchmarks[0];
  const flagship = data.models.find(isFlagship);
  const sizeAllModels = data.models.filter((m) => matchesSize(m.params_m, size));
  const sizeModelKeys = new Set(sizeAllModels.map((m) => m.model_key));
  const sizeOutsideCount = sizeAllModels.filter((m) => !isFlagship(m)).length;
  const visibleBenchKeys = new Set(visibleBenches.map((b) => b.key));
  const sizeReadingsCount = data.scores.filter(
    (s) => sizeModelKeys.has(s.model_key) && (!queensberryOnly || visibleBenchKeys.has(s.benchmark_key)),
  ).length;
  const flagshipInView = flagship
    ? visibleBenches.filter((b) => bestByModelBench.get(flagship.model_key)?.has(b.key)).length
    : 0;
  const headingTitle =
    cohort === 'sub-400m'
      ? queensberryOnly
        ? 'Sub-400M · Queensberry Rules'
        : 'Sub-400M · Open Card'
      : cohort === 'sub-1b'
        ? size === '400m-1b'
          ? '400M – 1B models'
          : size === 'all'
            ? 'Every model we test'
            : 'Sub-1B models'
        : 'Every model we test';
  const headingSub =
    cohort === 'sub-400m'
      ? queensberryOnly
        ? `${sizeAllModels.length} models ≤ 400M judged strictly on ${visibleBenches.length} MCP tool-calling checks`
        : `${sizeAllModels.length} models ≤ 400M across all ${data.summary.total_benchmarks} tests`
      : cohort === 'sub-1b' && size !== 'all'
        ? `${sizeAllModels.length} models ${size === '400m-1b' ? 'between 400M and 1B' : 'up to 1B'} parameters on ${data.summary.total_benchmarks} tests, MCP tool calling first`
        : `${data.summary.total_models} models on ${data.summary.total_benchmarks} tests, MCP tool calling first`;
  const statModelsTitle =
    cohort === 'sub-400m'
      ? 'Sub-400M Models'
      : cohort === 'sub-1b' && size === 'sub-1b'
        ? 'Sub-1B Models'
        : cohort === 'sub-1b' && size === '400m-1b'
          ? '400M – 1B Models'
          : 'Tracked Models';
  const statModelsSub =
    cohort === 'sub-400m'
      ? `Ned Kelly 100M and ${sizeOutsideCount} outside models ≤ 400M (${data.summary.total_models} tracked overall)`
      : cohort === 'sub-1b' && size === 'sub-1b'
        ? `Ned Kelly 100M and ${sizeOutsideCount} outside models ≤ 1B (${data.summary.total_models} tracked overall)`
        : cohort === 'sub-1b' && size === '400m-1b'
          ? `${sizeOutsideCount} outside models between 400M and 1B (${data.summary.total_models} tracked overall)`
          : `Ned Kelly 100M and ${data.summary.outside_models} outside models (${data.summary.sub_300m_models} at 300M or under)`;
  const inspectedModel = selectedModel ? data.models.find((m) => m.model_key === selectedModel) || null : null;
  const pickedModels = picked.map((k) => data.models.find((m) => m.model_key === k)).filter((m): m is FleetModel => !!m);
  // a shared link whose models aren't all tracked any more falls back to the matrix
  const shownView: ViewMode = view === 'compare' && pickedModels.length < 2 ? 'matrix' : view;
  const pickBox = (m: FleetModel) => {
    const on = picked.includes(m.model_key);
    const full = !on && picked.length >= COMPARE_MAX;
    return (
      <input
        type="checkbox"
        className="fleetlb-pick"
        checked={on}
        disabled={full}
        onChange={() => togglePick(m.model_key)}
        aria-label={on ? `Take ${m.name} out of the comparison` : `Pick ${m.name} to compare`}
        title={full ? `${COMPARE_MAX} models is the most to compare at once` : undefined}
      />
    );
  };

  return (
    <section className="fleetlb" id="benchmarks" aria-labelledby="fleetlb-heading">
      <ApiNote api={api} what="the benchmark leaderboard" />

      <div className="fleetlb-header">
        <h2 className="band" id="fleetlb-heading">
          {headingTitle}{' '}
          <span className="q">
            {headingSub}
          </span>
        </h2>
        <p className="fleetlb-basis">
          These are our own runs, many on a sample of the questions, so they won't match the scores model makers and
          benchmark publishers report. The small figure under a score is how many questions it used, where we recorded it.
        </p>
      </div>

      {cohort === 'sub-400m' ? (
        <div className="fleetlb-queensberry" role="note">
          <div className="fleetlb-queensberry-body">
            <strong>Queensberry Rules (Sub-400M Division):</strong> Under 400M parameters, memorizing world-knowledge
            trivia is irrelevant to being the world’s best MCP tool caller. This division scores strictly on{' '}
            <b>MCP tool calling &amp; strict JSON schemas</b> (When2Call, BFCL ST, BFCL v4, LiveMCPBench,
            JSONSchemaBench) — general trivia, prose, and other suites stay on the Sub-1B tab or under{' '}
            <em>Open Card</em> below.
          </div>
          {onOpenFightCard ? (
            <button type="button" className="fleetlb-qb-link" onClick={onOpenFightCard}>
              Read full Queensberry Rules &amp; 9 Fight Bouts →
            </button>
          ) : (
            <a className="fleetlb-qb-link" href="#fight-card">
              Read full Queensberry Rules &amp; 9 Fight Bouts →
            </a>
          )}
        </div>
      ) : null}

      <div className="fleetlb-stats">
        <div className="bay fine fleetlb-stat">
          <span className="smallcaps">{queensberryOnly ? 'Queensberry Checks' : 'Benchmarks'}</span>
          <span className="fleetlb-stat-val">{queensberryOnly ? visibleBenches.length : data.summary.total_benchmarks}</span>
          <span className="fleetlb-stat-lbl">
            {queensberryOnly
              ? 'MCP tool calling & strict JSON schemas only'
              : `${data.summary.industry_benchmarks} industry standards · ${data.summary.house_benchmarks} house suites`}
          </span>
        </div>
        <div className="bay fine fleetlb-stat">
          <span className="smallcaps">{statModelsTitle}</span>
          <span className="fleetlb-stat-val">{cohort ? sizeAllModels.length : data.summary.total_models}</span>
          <span className="fleetlb-stat-lbl">{statModelsSub}</span>
        </div>
        <div className="bay fine fleetlb-stat">
          <span className="smallcaps">{queensberryOnly ? 'MCP Readings' : 'Primary Readings'}</span>
          <span className="fleetlb-stat-val">{(cohort ? sizeReadingsCount : data.summary.total_scores).toLocaleString()}</span>
          <span className="fleetlb-stat-lbl">
            {queensberryOnly ? 'across Sub-400M base and tuned variants' : "across each model's base and tuned variants"}
          </span>
        </div>
        <div className="bay fine fleetlb-stat">
          <span className="smallcaps">Ned Kelly 100M</span>
          <span className="fleetlb-stat-val">
            {queensberryOnly
              ? `${flagshipInView} / ${visibleBenches.length}`
              : `${flagship?.benchmarks_scored ?? 0} / ${data.summary.total_benchmarks}`}
          </span>
          <span className="fleetlb-stat-lbl">
            {queensberryOnly
              ? 'Queensberry checks read'
              : flagship?.benchmarks_scored
                ? 'Tests read'
                : 'Flagship · ready'}
          </span>
        </div>
      </div>

      <div className="bay fleetlb-controls">
        <div className="fleetlb-bar">
          <div className="fleetlb-bar-group" role="group" aria-label="Leaderboard view">
            <span className="fleetlb-bar-label">View</span>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={view === 'matrix'}
              onClick={() => {
                setView('matrix');
                setSelectedModel(null);
              }}
            >
              Matrix (Models × Tests)
            </button>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={view === 'benchmarks'}
              onClick={() => {
                setView('benchmarks');
                setSelectedModel(null);
              }}
            >
              By Benchmark ({visibleBenches.length})
            </button>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={view === 'models'}
              onClick={() => setView('models')}
            >
              Tracked Models ({filteredModels.length})
            </button>
            <button
              type="button"
              className="fleetlb-pill"
              aria-pressed={view === 'compare'}
              disabled={pickedModels.length < 2}
              title={pickedModels.length < 2 ? 'Tick two or more models to compare them' : undefined}
              onClick={() => {
                setView('compare');
                setSelectedModel(null);
              }}
            >
              Compare ({pickedModels.length})
            </button>
          </div>

          <div className="fleetlb-search">
            <label className="fleetlb-check">
              <input
                type="checkbox"
                checked={scoredOnly}
                onChange={(e) => setScoredOnly(e.target.checked)}
              />
              Hide unscored in suite ({unscoredInSuite})
            </label>
            <input
              type="search"
              className="fleetlb-input"
              placeholder="Filter models, labs, variants…"
              aria-label="Filter tracked models"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {cohort === 'sub-400m' ? null : cohort === 'sub-1b' ? (
          <div className="fleetlb-bar">
            <div className="fleetlb-bar-group" role="group" aria-label="Model size range">
              <span className="fleetlb-bar-label">Range</span>
              {(
                [
                  { key: 'sub-1b' as SizeFilter, label: 'All Sub-1B (≤ 1B)' },
                  { key: '400m-1b' as SizeFilter, label: '400M – 1B only' },
                  { key: 'all' as SizeFilter, label: `Include > 1B (All ${data.summary.total_models})` },
                ] as const
              ).map((sf) => (
                <button
                  key={sf.key}
                  type="button"
                  className="fleetlb-pill"
                  aria-pressed={size === sf.key}
                  onClick={() => setSize(sf.key)}
                >
                  {sf.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="fleetlb-bar">
            <div className="fleetlb-bar-group" role="group" aria-label="Model size band">
              <span className="fleetlb-bar-label">Size</span>
              {SIZE_FILTERS.map((sf) => (
                <button
                  key={sf.key}
                  type="button"
                  className="fleetlb-pill"
                  aria-pressed={size === sf.key}
                  onClick={() => setSize(sf.key)}
                >
                  {sf.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {cohort === 'sub-400m' ? (
          <div className="fleetlb-bar">
            <div className="fleetlb-bar-group" role="group" aria-label="Sub-400M scoring rules">
              <span className="fleetlb-bar-label">Rules</span>
              <button
                type="button"
                className="fleetlb-pill"
                aria-pressed={!openCard}
                onClick={() => {
                  setOpenCard(false);
                  setSuite('tools');
                }}
              >
                Queensberry · MCP Only ({data.benchmarks.filter((b) => matchesSuite(b, 'tools')).length})
              </button>
              <button
                type="button"
                className="fleetlb-pill"
                aria-pressed={openCard}
                onClick={() => setOpenCard(true)}
              >
                Open Card · All Suites ({data.summary.total_benchmarks})
              </button>
            </div>
          </div>
        ) : null}

        {!queensberryOnly ? (
          <div className="fleetlb-bar">
            <div className="fleetlb-bar-group" role="group" aria-label="Benchmark suite">
              <span className="fleetlb-bar-label">Suite</span>
              {SUITE_FILTERS.map((sf) => (
                <button
                  key={sf.key}
                  type="button"
                  className="fleetlb-pill"
                  aria-pressed={activeSuite === sf.key}
                  onClick={() => setSuite(sf.key)}
                >
                  {sf.label} ({data.benchmarks.filter((b) => matchesSuite(b, sf.key)).length})
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {activeSuite === 'tools' && mixedRuns(data, 'bfcl') ? (
        <p className="fleetlb-basis" role="note">
          <b>BFCL single-turn mixes two sets of runs.</b> Scores with a figure under them used that many questions; the
          rest are older runs on a different number. Compare scores within a set, not across, until every model is run
          again. A model that never calls a tool gets 16.7%.
        </p>
      ) : null}

      {inspectedModel ? (
        <div className="bay fleetlb-detail" id="fleetlb-detail">
          <div className="fleetlb-detail-head">
            <div>
              <div className="smallcaps">{inspectedModel.org || 'Model'} · {fmtParamsM(inspectedModel.params_m)}</div>
              <h3 className="fleetlb-detail-title">{inspectedModel.name}</h3>
              <p className="s" style={{ margin: '4px 0 0' }}>
                Variants tracked:{' '}
                {inspectedModel.variants.length
                  ? inspectedModel.variants.map((v) => `${[v.base, v.tuning].filter(Boolean).join(' · ') || 'base'}${v.hf_repo ? ` (${v.hf_repo})` : ''}`).join('  |  ')
                  : 'canonical entry'}
              </p>
            </div>
            <div className="fleetlb-compare-actions">
              <button
                type="button"
                className="fleetlb-pill"
                aria-pressed={picked.includes(inspectedModel.model_key)}
                disabled={!picked.includes(inspectedModel.model_key) && picked.length >= COMPARE_MAX}
                onClick={() => togglePick(inspectedModel.model_key)}
              >
                {picked.includes(inspectedModel.model_key) ? 'Picked to compare' : '+ Compare'}
              </button>
              <button type="button" className="fleetlb-pill" onClick={() => setSelectedModel(null)}>
                ← Back to {view === 'models' ? 'all tracked models' : view === 'compare' ? 'the comparison' : 'matrix'}
              </button>
            </div>
          </div>
          <div className="scroll">
            <table data-nosort>
              <thead>
                <tr>
                  <th>benchmark</th>
                  <th>publisher</th>
                  <th>category</th>
                  <th>best variant</th>
                  <th>score</th>
                  <th>rank (all sizes)</th>
                  <th>± SE</th>
                  <th>n</th>
                </tr>
              </thead>
              <tbody>
                {visibleBenches.map((b) => {
                  const e = bestByModelBench.get(inspectedModel.model_key)?.get(b.key);
                  const rankInfo = modelRankByBench.get(b.key);
                  const modelRank = rankInfo?.ranks.get(inspectedModel.model_key);
                  return (
                    <tr key={b.key}>
                      <td>
                        <b>{b.name}</b>
                      </td>
                      <td>
                        <span className="s">{b.publisher}</span>
                      </td>
                      <td>
                        <span className="s">{CATEGORY_LABELS[b.category] || b.category}</span>
                      </td>
                      <td>
                        <span className="s">{e ? variantTag(e) : '—'}</span>
                      </td>
                      <td>{e ? <b>{fmtBenchScore(e.value, b)}</b> : <span className="s">pending</span>}</td>
                      <td>
                        {e && rankInfo ? (
                          rankInfo.allTied ? (
                            <span className="s">tied ({rankInfo.total} models)</span>
                          ) : modelRank != null ? (
                            `#${modelRank} / ${rankInfo.total}`
                          ) : (
                            <span className="s">–</span>
                          )
                        ) : (
                          <span className="s">–</span>
                        )}
                      </td>
                      <td>
                        <span className="s">{e?.se != null ? `±${e.se.toFixed(3)}` : '–'}</span>
                      </td>
                      <td>
                        <span className="s">{e?.n != null ? e.n.toLocaleString() : '–'}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {shownView === 'matrix' && !inspectedModel ? (
        <>
          <div className="fleetlb-matrix-hint">
            <span>Tick models to compare · Click a model name for its card</span>
            {visibleBenches.length > 8 ? (
              <span className="fleetlb-matrix-scrollcue">Scroll horizontally for all {visibleBenches.length} benchmarks →</span>
            ) : null}
          </div>
          <div className="fleetlb-matrix-wrap">
            <table className="fleetlb-matrix" data-nosort>
              <thead>
                <tr>
                  <th>
                    <button
                      type="button"
                      className={`fleetlb-th-btn left${sortCol === 'params' ? ' sorted' : ''}`}
                      onClick={() => toggleSort('params')}
                      title="Sort by parameter count"
                    >
                      <span>Model ({sortedModels.length})</span>
                      <span className="fleetlb-th-sub">sort size</span>
                    </button>
                  </th>
                <th>
                  <button
                    type="button"
                    className={`fleetlb-th-btn${sortCol === 'wins' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('wins')}
                    title="Number of visible benchmarks where this model leads the filtered set"
                  >
                    <span>#1s</span>
                    <span className="fleetlb-th-sub">in view</span>
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className={`fleetlb-th-btn${sortCol === 'scored' ? ' sorted' : ''}`}
                    onClick={() => toggleSort('scored')}
                    title="Sort by number of benchmarks scored"
                  >
                    <span>Read</span>
                    <span className="fleetlb-th-sub">of {visibleBenches.length}</span>
                  </button>
                </th>
                {visibleBenches.map((b) => (
                  <th key={b.key} title={`${b.name} (${b.publisher}) — ${b.description}`}>
                    <button
                      type="button"
                      className={`fleetlb-th-btn${sortCol === b.key ? ' sorted' : ''}`}
                      onClick={() => toggleSort(b.key)}
                    >
                      <span>{shortBenchTitle(b)}</span>
                      <span className="fleetlb-th-sub">
                        {b.better === 'lower' ? '↓ ' : '↑ '}
                        {OUR_VERSION.has(b.key) ? 'our version' : b.is_industry_standard ? b.publisher.split('/')[0].trim() : 'Nothing Up'}
                      </span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedModels.length === 0 ? (
                <tr>
                  <td colSpan={3 + visibleBenches.length} className={emptyCls(true)}>
                    No tracked models match this filter.
                  </td>
                </tr>
              ) : (
                sortedModels.map((m) => {
                  const mScores = bestByModelBench.get(m.model_key);
                  const wins = winsByModel.get(m.model_key) || 0;
                  const readInView = visibleBenches.reduce((acc, bn) => acc + (mScores?.has(bn.key) ? 1 : 0), 0);
                  const variantCount = m.variants.length || 1;
                  const nedActiveVariant = isFlagship(m) && mScores
                    ? [...mScores.values()][0]
                    : null;
                  return (
                    <tr
                      key={m.model_key}
                      className={[m.kind === 'ship' ? 'is-ship' : '', picked.includes(m.model_key) ? 'is-picked' : ''].filter(Boolean).join(' ') || undefined}
                    >
                      <td>
                        <div className="fleetlb-model-cell">
                          <div className="fleetlb-model-top">
                            {pickBox(m)}
                            <button
                              type="button"
                              className="fleetlb-model-btn"
                              onClick={() => openModel(m.model_key)}
                            >
                              {m.name}
                            </button>
                            <span className={`fleetlb-badge${m.kind === 'ship' ? ' ship' : ''}`}>
                              {fmtParamsM(m.params_m)}
                            </span>
                          </div>
                          <div className="fleetlb-model-sub">
                            {isFlagship(m)
                              ? (nedActiveVariant
                                ? `${variantTag(nedActiveVariant)}`
                                : 'Flagship · ready')
                              : `${m.org} · ${variantCount} ${variantCount === 1 ? 'variant' : 'variants'}`}
                            <span className="fleetlb-mobile-meta">
                              {' '}· {readInView}/{visibleBenches.length}{wins > 0 ? ` · ${wins}× #1` : ''}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className={`num${wins > 0 ? ' lead' : ' empty'}`}>{wins > 0 ? wins : '–'}</td>
                      <td className={`num${readInView === 0 ? ' empty' : ''}`}>
                        {readInView}/{visibleBenches.length}
                      </td>
                      {visibleBenches.map((b) => {
                        const entry = mScores?.get(b.key);
                        if (!entry) {
                          return (
                            <td key={b.key} className="num empty" title={`${m.name}: not yet scored on ${b.name}`}>
                              –
                            </td>
                          );
                        }
                        const isLead = leadByBench.get(b.key)?.modelKeys.has(m.model_key) ?? false;
                        const tip = `${m.name} (${variantTag(entry)}) on ${b.name}: ${fmtBenchScore(entry.value, b)}${
                          entry.se != null ? ` ± ${entry.se.toFixed(3)}` : ''
                        }${entry.n != null ? ` (n=${entry.n})` : ''}`;
                        return (
                          <td key={b.key} className={`num${isLead ? ' lead' : ''}`} title={tip}>
                            {fmtBenchScore(entry.value, b)}
                            {entry.n != null ? <span className="fleetlb-n">{entry.n.toLocaleString('en-AU')}</span> : null}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {view === 'benchmarks' && !inspectedModel ? (
        <>
          {activeBench ? (() => {
            const benchEntries = data.scores.filter(
              (e) => e.benchmark_key === activeBench.key && matchesSize(e.params_m, size),
            );
            const benchModels = new Set(benchEntries.map((e) => e.model_key)).size;
            const benchVariants = benchEntries.length;
            return (
              <div className="bay fleetlb-detail" id="fleetlb-bench-detail">
                <div className="fleetlb-detail-head">
                  <div>
                    <div className="smallcaps">
                      {activeBench.is_industry_standard ? 'Industry Standard' : 'Nothing Up Suite'} · {activeBench.publisher} ·{' '}
                      {CATEGORY_LABELS[activeBench.category] || activeBench.category}
                    </div>
                    <h3 className="fleetlb-detail-title">{activeBench.name}</h3>
                    <p className="s" style={{ margin: '4px 0 0', maxWidth: '80ch' }}>
                      {activeBench.description} Primary metric: <code>{activeBench.primary_metric}</code> ({activeBench.better} is better).
                    </p>
                  </div>
                  <span className={`fleetlb-badge${activeBench.is_industry_standard ? ' std' : ' ship'}`}>
                    {benchModels} {benchModels === 1 ? 'model' : 'models'}
                    {benchVariants > benchModels ? ` · ${benchVariants} variants` : ''} scored
                  </span>
                </div>
                <SingleBenchmarkBoard benchmark={activeBench} entries={data.scores} sizeFilter={size} />
              </div>
            );
          })() : null}

          <div className="fleetlb-cards" role="list">
            {visibleBenches.map((b) => {
              const lead = leadByBench.get(b.key);
              let leadLabel = 'No reading in band';
              let hasLeader = false;
              if (lead?.allTied) {
                leadLabel = `All tied · ${fmtBenchScore(lead.val, b)}`;
              } else if (lead && lead.modelKeys.size > 0) {
                const firstKey = [...lead.modelKeys][0];
                const mName = data.models.find((x) => x.model_key === firstKey)?.name || firstKey;
                leadLabel =
                  lead.modelKeys.size > 1
                    ? `${mName} +${lead.modelKeys.size - 1} · ${fmtBenchScore(lead.val, b)}`
                    : `${mName} · ${fmtBenchScore(lead.val, b)}`;
                hasLeader = true;
              }
              return (
                <button
                  key={b.key}
                  type="button"
                  role="listitem"
                  className={`bay fine field fleetlb-bcard${activeBench?.key === b.key ? ' selected' : ''}`}
                  onClick={() => {
                    setSelectedBench(b.key);
                    requestAnimationFrame(() => {
                      document.getElementById('fleetlb-bench-detail')?.scrollIntoView({ behavior: scrollMotion(), block: 'start' });
                    });
                  }}
                >
                  <div className="fleetlb-bcard-head">
                    <div>
                      <h4 className="fleetlb-bcard-title">{b.name}</h4>
                      <div className="fleetlb-bcard-pub">
                        {b.publisher} · {CATEGORY_LABELS[b.category] || b.category}
                      </div>
                    </div>
                    <span className={`fleetlb-badge${b.is_industry_standard ? ' std' : ' ship'}`}>
                      {b.is_industry_standard ? 'Standard' : 'House'}
                    </span>
                  </div>
                  <p className="fleetlb-bcard-desc">{b.description}</p>
                  <div className="fleetlb-bcard-foot">
                    <span className={hasLeader ? 'good' : 's'}>{leadLabel}</span>
                    <span className="s">{lead?.scoredCount ?? b.scored_models} models</span>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      ) : null}

      {view === 'models' && !inspectedModel ? (
        <div className="bay fleetlb-detail">
          <div className="fleetlb-detail-head">
            <div>
              <div className="smallcaps">Models</div>
              <h3 className="fleetlb-detail-title">All Tracked Models ({sortedModels.length})</h3>
              <p className="s" style={{ margin: '4px 0 0' }}>
                Ned Kelly 100M and every open-weight model we test, one row for each family and size with its tuned variants beside it.
              </p>
            </div>
          </div>
          <div className="scroll">
            <table data-nosort>
              <thead>
                <tr>
                  <th>model</th>
                  <th>maker</th>
                  <th>kind</th>
                  <th>parameters</th>
                  <th>tracked variants (base / tuning)</th>
                  <th>industry standards read</th>
                  <th>total read</th>
                  <th>#1s in view</th>
                </tr>
              </thead>
              <tbody>
                {sortedModels.map((m) => {
                  const wins = winsByModel.get(m.model_key) || 0;
                  return (
                    <tr key={m.model_key} className={m.kind === 'ship' ? 'lb-thorp' : 'lb-outside'}>
                      <td>
                        <div className="fleetlb-model-top">
                          {pickBox(m)}
                          <button type="button" className="fleetlb-model-btn" onClick={() => openModel(m.model_key)}>
                            {m.name}
                          </button>
                        </div>
                      </td>
                      <td>{m.org || '—'}</td>
                      <td>
                        <span className={`fleetlb-badge${m.kind === 'ship' ? ' ship' : ''}`}>
                          {m.kind === 'ship' ? 'Nothing Up' : 'Outside'}
                        </span>
                      </td>
                      <td>{fmtParamsM(m.params_m)}</td>
                      <td>
                        <span className="s">
                          {m.variants.length
                            ? m.variants.map((v) => [v.base, v.tuning].filter(Boolean).join(':') || 'base').join(', ')
                            : 'base'}
                        </span>
                      </td>
                      <td>
                        <b>{m.industry_scored}</b> <span className="s">/ {data.summary.industry_benchmarks}</span>
                      </td>
                      <td>
                        <b>{m.benchmarks_scored}</b> <span className="s">/ {data.summary.total_benchmarks}</span>
                      </td>
                      <td>{wins > 0 ? <b className="good">{wins}</b> : <span className="s">–</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {view === 'compare' && !inspectedModel && pickedModels.length >= 2 ? (
        <LeaderboardCompare
          models={pickedModels}
          benches={visibleBenches}
          best={bestByModelBench}
          onRemove={removePick}
          onClear={clearPicks}
          onBack={() => setView('matrix')}
          onOpenModel={openModel}
        />
      ) : null}

      <CompareTray
        models={shownView === 'compare' && !inspectedModel ? [] : pickedModels}
        onRemove={removePick}
        onClear={clearPicks}
        onCompare={() => {
          setView('compare');
          setSelectedModel(null);
          document.getElementById('benchmarks')?.scrollIntoView({ block: 'start' });
        }}
        comparing={view === 'compare' && !inspectedModel}
      />
    </section>
  );
}

export const FleetLeaderboard = withErrorBoundary(FleetLeaderboardInner, 'FleetLeaderboard');
export default FleetLeaderboard;
