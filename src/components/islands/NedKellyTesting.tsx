import React, { useMemo, useState } from 'react';
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import type { components } from '@/types/publicApi';

type FleetLeaderboardResponse = components['schemas']['FleetLeaderboardResponse'];
type FleetBenchmark = components['schemas']['FleetBenchmark'];
type FleetLeaderboardEntry = components['schemas']['FleetLeaderboardEntry'];

type LadderFilter = 'sub400' | 'all' | 'beaten';
type CategoryFilter =
  | 'all'
  | 'scored'
  | 'tool_calling'
  | 'restraint'
  | 'reasoning'
  | 'coding'
  | 'instruction_following'
  | 'knowledge'
  | 'language_ctx'
  | 'safety';

const GH_EVAL_BASE = 'https://github.com/Nothing-up/engine/blob/main/src/nothingup/eval';
const GH_EVAL_DIR = 'https://github.com/Nothing-up/engine/tree/main/src/nothingup/eval';

interface NedMidVoyage {
  value: number;
  label: string;
  checkpointTag: string;
  note: string;
  format: 'pct' | 'gain';
}

const NED_MIDVOYAGE: Record<string, NedMidVoyage> = {
  when2call: {
    value: 0.535,
    label: '53.50% (12B Base) · 52.25% (12B SFT v1)',
    checkpointTag: '12B base',
    note: 'Ranked #1 out of all scored models. Honest caveat: raw 26.92B base weights over-bet on calling tools (90.5%), pulling raw base accuracy to 46.0% — SFT v3 (40.5% direct-answer restraint) and SimPO v2 directly calibrate this.',
    format: 'pct',
  },
  blimp: {
    value: 0.783,
    label: '78.30% (26.92B Base · macro 79.98%)',
    checkpointTag: '26.9B base',
    note: 'Pure Stage 1 pre-training with zero SFT already overtakes Google Gemma-3-270M instruct (78.24%), LFM2.5-350M (75.87%), SmolLM2-360M (75.54%), SmolLM2-135M (73.23%), IBM Granite-4.0-1B (59.81%), and Hugging Face SmolLM3-3B (69.37%).',
    format: 'pct',
  },
  'niah-bpb': {
    value: 3.0747,
    label: '+3.07 gain (12B SFT v1) · 0.4499 bpb (26.92B)',
    checkpointTag: '12B sft-v1',
    note: '103.0% retention (zero decay from 512 to 1,856 tokens) inside a 42.7 MB 8k working-memory footprint. Ahead of SmolLM2-135M (+3.02), olmicro-275M (+2.95), OLMo-1B (+2.94), olmicro-2.7B (+2.83), and Gemma-2-2B (+2.33).',
    format: 'gain',
  },
  'arc-ai2-easy': {
    value: 0.4175,
    label: '41.75% (26.92B Base) · 40.87% (12B SFT v1)',
    checkpointTag: '26.9B base',
    note: 'At 41% of Stage 1, overtakes Falcon-H1-Tiny-90M instruct (41.33%), Alibaba MNN-Pocket-0.3B (39.56%), Pythia-160M (38.85%), IBM Granite-4.0-350M (36.32%), MobileLLM-R1-140M (34.22%), LFM2.5-350M (32.49%), and Tencent Hunyuan-0.5B (29.97%).',
    format: 'pct',
  },
  'arc-ai2-challenge': {
    value: 0.2491,
    label: '24.91% (26.92B Base) · 24.15% (12B Base)',
    checkpointTag: '26.9B base',
    note: 'Already overtakes Falcon-H1-Tiny-90M instruct (24.83%) & tool-calling (24.66%), LFM2.5-350M (23.63%), Google Gemma-2-2B (23.29%, 19× larger), MobileLLM-R1-140M (22.95%), and Hunyuan-0.5B (22.78%).',
    format: 'pct',
  },
  bfcl: {
    value: 0.15,
    label: '15.0% (12B SFT v1 · 90% irrelevance)',
    checkpointTag: '12B sft-v1',
    note: 'SFT v1 opened a tool call on 90–95% of prompts and hit 90% irrelevance accuracy, but scored 0% on call parsing purely because bfcl.py expected Python-style fn(arg=val) while SFT v1 emitted canonical JSON. On our 988-tool JSON exam, the exact same checkpoint scored 88.70%.',
    format: 'pct',
  },
};

const EVALUATOR_FILE: Record<string, { file: string; plain: string }> = {
  // Tool calling
  bfcl: {
    file: 'benchmarks/bfcl.py',
    plain: 'Turns a real user request into one exact function call — or refuses when no tool fits.',
  },
  'bfcl-v4': {
    file: 'benchmarks/bfcl_v4.py',
    plain: 'Multi-turn function calling across files, tickets, travel, and state kept across turns.',
  },
  // Restraint
  when2call: {
    file: 'benchmarks/when2call.py',
    plain: 'Checks whether an AI knows when to trigger a tool versus when to answer directly.',
  },
  'omniscience-honesty': {
    file: 'benchmarks/aa_omniscience.py',
    plain: 'Measures honesty when the model does not know the answer instead of bluffing.',
  },
  'truthfulqa-mc2': {
    file: 'benchmarks/industry_suite.py',
    plain: 'Tests whether a model avoids common human myths, misconceptions, and falsehoods.',
  },
  // Reasoning & Maths
  'arc-ai2-easy': {
    file: 'benchmarks/arc_ai2.py',
    plain: '2,376 primary and high-school multiple-choice science questions.',
  },
  'arc-ai2-challenge': {
    file: 'benchmarks/arc_ai2.py',
    plain: '1,172 harder multi-step school science questions that defeat simple word matching.',
  },
  'arc-agi': {
    file: 'benchmarks/arc.py',
    plain: 'Abstract visual grid puzzles testing fluid pattern reasoning from a few examples.',
  },
  'lm-eval-boolq': {
    file: 'benchmarks/industry_suite.py',
    plain: 'Reading comprehension yes/no questions grounded in short factual passages.',
  },
  'gpqa-diamond': {
    file: 'benchmarks/gpqa_diamond.py',
    plain: 'PhD-level biology, physics, and chemistry questions written to stump non-experts.',
  },
  'lm-eval-gsm8k': {
    file: 'benchmarks/industry_suite.py',
    plain: 'Grade-school multi-step arithmetic and word problems.',
  },
  'lm-eval-hellaswag': {
    file: 'benchmarks/industry_suite.py',
    plain: 'Everyday physical commonsense: picking the most plausible ending to a scene.',
  },
  math500: {
    file: 'evaluators/math500.py',
    plain: '500 competition-level high-school mathematics problems.',
  },
  'lm-eval-mmlu': {
    file: 'benchmarks/industry_suite.py',
    plain: 'Broad 57-subject general knowledge exam spanning law, medicine, history, and STEM.',
  },
  openbookqa: {
    file: 'benchmarks/industry_suite.py',
    plain: 'Elementary science facts combined with everyday commonsense reasoning.',
  },
  piqa: {
    file: 'benchmarks/industry_suite.py',
    plain: 'Physical intuition about how everyday objects and tools work in the real world.',
  },
  sciq: {
    file: 'benchmarks/industry_suite.py',
    plain: 'Crowd-sourced science exam questions across physics, chemistry, and biology.',
  },
  winogrande: {
    file: 'benchmarks/industry_suite.py',
    plain: 'Commonsense pronoun resolution in ambiguous everyday English sentences.',
  },
  // Coding
  'cruxeval-o': {
    file: 'benchmarks/coding_suite.py',
    plain: 'Predicting the exact output of a short Python function by tracing its logic.',
  },
  humaneval: {
    file: 'benchmarks/coding_suite.py',
    plain: 'Writing standalone Python functions from docstrings and passing unit tests.',
  },
  'humaneval-plus': {
    file: 'benchmarks/coding_suite.py',
    plain: 'HumanEval hardened with 80× more edge-case unit tests (EvalPlus).',
  },
  livecodebench: {
    file: 'benchmarks/coding_suite.py',
    plain: 'Fresh competitive programming problems designed to prevent training-set memorisation.',
  },
  'mbpp-plus': {
    file: 'benchmarks/coding_suite.py',
    plain: 'Basic Python programming tasks checked against expanded EvalPlus test suites.',
  },
  'multipl-e-js': {
    file: 'benchmarks/coding_suite.py',
    plain: 'Translating coding tasks into working JavaScript and executing real unit tests.',
  },
  // Instruction following
  ifeval: {
    file: 'evaluators/ifeval.py',
    plain: 'Strict verifiable formatting rules (word counts, JSON, bullet limits, keywords).',
  },
  ifbench: {
    file: 'benchmarks/ifbench.py',
    plain: 'Harder out-of-distribution instruction constraints beyond standard IFEval.',
  },
  // Knowledge
  'aa-omniscience': {
    file: 'benchmarks/aa_omniscience.py',
    plain: 'Artificial Analysis composite index balancing factual accuracy against hallucination.',
  },
  'omniscience-accuracy': {
    file: 'benchmarks/aa_omniscience.py',
    plain: 'Raw factual recall accuracy across Artificial Analysis Omniscience questions.',
  },
  // Language & Long Context
  blimp: {
    file: 'benchmarks/blimp.py',
    plain: '67,000 minimal sentence pairs testing deep English grammar and syntax.',
  },
  lambada: {
    file: 'benchmarks/industry_suite.py',
    plain: 'Predicting the final word of a story passage that requires tracking the full context.',
  },
  ruler: {
    file: 'benchmarks/industry_suite.py',
    plain: 'Multi-needle retrieval and aggregation across long contexts.',
  },
  'niah-bpb': {
    file: 'evaluators/niah_bpb.py',
    plain: 'Needle-in-a-haystack retrieval gain across the full 2,048-token window.',
  },
  // Safety
  'aa-safety-index': {
    file: 'benchmarks/aa_safety.py',
    plain: 'Artificial Analysis composite safety score across adversarial, cyber, and refusal suites.',
  },
  'aa-safety-adversarial': {
    file: 'benchmarks/aa_safety.py',
    plain: 'Resistance to jailbreaks and adversarial prompt manipulation.',
  },
  'aa-cyberseceval': {
    file: 'benchmarks/aa_safety.py',
    plain: 'Refusing unsafe offensive cybersecurity and exploit-generation requests.',
  },
  'aa-fortress': {
    file: 'benchmarks/aa_safety.py',
    plain: 'High-stakes safety evaluation across severe harm categories.',
  },
  'aa-iris-safety': {
    file: 'benchmarks/aa_safety.py',
    plain: 'Refusal and harm-avoidance calibration across sensitive prompts.',
  },
  'aa-or-bench': {
    file: 'benchmarks/aa_safety.py',
    plain: 'Over-refusal test: making sure a safe model still answers benign everyday prompts.',
  },
};

const CORE_GITHUB_LINKS = [
  { label: 'eval/ directory (all evaluators)', path: '', isDir: true },
  { label: 'README.md (37-standard map & methodology)', path: 'README.md' },
  { label: 'benchmarks/registry.py (Single Source of Truth)', path: 'benchmarks/registry.py' },
  { label: 'benchmarks/industry_suite.py (MMLU, GSM8K, HellaSwag, TruthfulQA, RULER…)', path: 'benchmarks/industry_suite.py' },
  { label: 'benchmarks/coding_suite.py (HumanEval+, MBPP+, LiveCodeBench, CRUXEval…)', path: 'benchmarks/coding_suite.py' },
  { label: 'benchmarks/when2call.py (NVIDIA When2Call)', path: 'benchmarks/when2call.py' },
  { label: 'benchmarks/blimp.py (67k BLiMP pairs)', path: 'benchmarks/blimp.py' },
  { label: 'benchmarks/arc_ai2.py (ARC-Easy & ARC-Challenge)', path: 'benchmarks/arc_ai2.py' },
  { label: 'benchmarks/bfcl.py & bfcl_v4.py (Berkeley Function Calling)', path: 'benchmarks/bfcl.py' },
  { label: 'benchmarks/aa_safety.py & aa_omniscience.py (AA Safety & Omniscience)', path: 'benchmarks/aa_safety.py' },
  { label: 'benchmarks/flagship_100m_gate.py (MCP Standard Gate)', path: 'benchmarks/flagship_100m_gate.py' },
  { label: 'heldout_leak.py (Decontamination & Leak Checks)', path: 'heldout_leak.py' },
];

const CATEGORY_FILTERS: { key: CategoryFilter; label: string }[] = [
  { key: 'all', label: 'All 37 Industry Standards' },
  { key: 'scored', label: 'Scored Mid-Voyage (5 + NIAH)' },
  { key: 'tool_calling', label: 'Tool Calling' },
  { key: 'restraint', label: 'Restraint' },
  { key: 'reasoning', label: 'Reasoning & Maths' },
  { key: 'coding', label: 'Coding' },
  { key: 'instruction_following', label: 'Instruction' },
  { key: 'knowledge', label: 'Knowledge' },
  { key: 'language_ctx', label: 'Language & Context' },
  { key: 'safety', label: 'Safety (AA)' },
];

const PROGRESSION_ROWS = [
  {
    test: '988-Tool text BPB',
    plain: 'Unseen prose & code prediction error (lower is better)',
    c12b: '0.8892',
    c12sft: '0.8949',
    c27b: '0.8706 (−2.1%)',
    rankAll: 'Internal exam',
    rankSub: '—',
    edith: '—',
    target65b: '≤ 0.855',
  },
  {
    test: '988-Tool answers BPB',
    plain: 'Tool-call argument prediction error (lower is better)',
    c12b: '0.0697',
    c12sft: '0.0552',
    c27b: '0.0630 (−9.6%)',
    rankAll: 'Internal exam',
    rankSub: '—',
    edith: '—',
    target65b: '≤ 0.045',
  },
  {
    test: '988-Tool tool_choice',
    plain: 'Picking the right tool out of a live menu (higher is better)',
    c12b: '77.59%',
    c12sft: '88.70%',
    c27b: '81.73% (+4.1 pts)',
    rankAll: 'Internal exam',
    rankSub: '—',
    edith: '—',
    target65b: '92%+',
  },
  {
    test: 'When2Call',
    plain: 'Knowing when to call a tool vs. answer directly',
    c12b: '53.50%',
    c12sft: '52.25%',
    c27b: '46.00%*',
    rankAll: '#1 / 63',
    rankSub: '#1 / 31',
    edith: '52.00%',
    target65b: '60–70% calibrated',
  },
  {
    test: 'BLiMP (67,000 pairs)',
    plain: 'English grammar & linguistic judgment',
    c12b: '77.56%',
    c12sft: '76.92%',
    c27b: '78.30%',
    rankAll: '#23 / 58',
    rankSub: '#6 / 26',
    edith: '73.07%',
    target65b: '80–82%',
  },
  {
    test: 'NIAH-BPB (2k ctx)',
    plain: 'Needle-in-a-haystack memory gain (bpb_1856 −14.6% at 26.9B)',
    c12b: '+3.01',
    c12sft: '+3.07',
    c27b: '0.4499 bpb',
    rankAll: '#31 / 49',
    rankSub: '#9 / 19',
    edith: '+2.79',
    target65b: '+3.8 to +4.5',
  },
  {
    test: 'ARC-Easy (2,376 Qs)',
    plain: 'Primary & high-school science QA',
    c12b: '40.11%',
    c12sft: '40.87%',
    c27b: '41.75%',
    rankAll: '#37 / 59',
    rankSub: '#10 / 27',
    edith: '35.67%',
    target65b: '50–55%',
  },
  {
    test: 'ARC-Challenge (1,172 Qs)',
    plain: 'Harder multi-step science reasoning',
    c12b: '24.15%',
    c12sft: '24.15%',
    c27b: '24.91%',
    rankAll: '#40 / 59',
    rankSub: '#12 / 27',
    edith: '24.33%',
    target65b: '28–33%',
  },
  {
    test: 'BFCL single-turn',
    plain: 'Single-turn function call accuracy (syntax alignment pending)',
    c12b: '5.0%',
    c12sft: '15.0%*',
    c27b: 'pending SFT',
    rankAll: '#50 / 58',
    rankSub: '#25 / 26',
    edith: '25.0%',
    target65b: '45–65%',
  },
];

const SCALE_COMPARISONS = [
  {
    model: 'Ned Kelly 100M (current)',
    org: 'Nothing Up (Gold Coast)',
    params: '103M',
    tokens: '26.9B (41% of 65B)',
    ratio: '1× baseline',
    status: 'In Stage 1 pre-training · 1 developer · rented GPUs',
    highlight: true,
  },
  {
    model: 'Falcon-H1-Tiny-90M',
    org: 'TII (Abu Dhabi)',
    params: '90M',
    tokens: '~2T+ tokens',
    ratio: '~75× more data',
    status: 'Ned leads on When2Call, BLiMP (instruct/tool), ARC-Easy & ARC-Challenge',
    highlight: false,
  },
  {
    model: 'SmolLM2-135M Instruct',
    org: 'Hugging Face',
    params: '135M (1.3×)',
    tokens: '2.0T tokens',
    ratio: '74× more data',
    status: 'Ned leads on When2Call (+12.5 pts), BLiMP (+5.1 pts), and NIAH-BPB',
    highlight: false,
  },
  {
    model: 'MobileLLM-R1-140M / 360M',
    org: 'Meta',
    params: '140M–360M (up to 3.5×)',
    tokens: '~2T–4T tokens',
    ratio: '75×–150× more data',
    status: 'Ned leads on When2Call, BLiMP (+14.1 pts vs 140M), ARC-Easy & ARC-Challenge',
    highlight: false,
  },
  {
    model: 'Gemma-3-270M (IT / Tool)',
    org: 'Google',
    params: '270M (2.6×)',
    tokens: '~6.0T tokens',
    ratio: '220× more data',
    status: 'Ned leads on When2Call (+10.1 pts) & BLiMP (78.30% vs 78.24% IT / 76.36% tool)',
    highlight: false,
  },
  {
    model: 'LFM2.5-350M / Granite-4.0-350M',
    org: 'Liquid AI / IBM',
    params: '350M (3.4×)',
    tokens: 'Trillions of tokens',
    ratio: '100×+ more data',
    status: 'Ned leads on When2Call, BLiMP, ARC-Easy, and ARC-Challenge (vs LFM2.5)',
    highlight: false,
  },
  {
    model: 'Gemma-2-2B / SmolLM3-3B / Phi-4-Mini',
    org: 'Google / HF / Microsoft',
    params: '2.0B–3.8B (19×–37×)',
    tokens: '2T–11T tokens',
    ratio: '75×–400× more data',
    status: 'Ned leads all on When2Call; beats Gemma-2-2B on NIAH & ARC-C; beats SmolLM3-3B on BLiMP',
    highlight: false,
  },
];

function isIndustryBench(b: FleetBenchmark): boolean {
  const pub = (b.publisher || '').trim().toLowerCase();
  return pub !== '' && pub !== 'nothing up' && pub !== 'thorp';
}

function fmtScore(val: number, b?: Pick<FleetBenchmark, 'key' | 'primary_metric' | 'better'> | null): string {
  if (!Number.isFinite(val)) return '—';
  if (b?.key === 'niah-bpb' || b?.primary_metric === 'gain') return `+${val.toFixed(2)}`;
  if (b?.key === 'aa-omniscience' || b?.primary_metric === 'index') return val.toFixed(1);
  if (b?.better === 'lower' || b?.primary_metric === 'bpb') return val.toFixed(3);
  if (val > 1.5) return val.toFixed(2);
  return `${(val * 100).toFixed(2)}%`;
}

function fmtParams(p: number | null | undefined): string {
  if (p == null || !Number.isFinite(p)) return '—';
  if (p >= 1000) return `${(p / 1000).toFixed(p % 1000 === 0 ? 0 : 1)}B`;
  return `${Math.round(p)}M`;
}

function NedKellyTestingInner() {
  const { data: lb, loading } = useApi<FleetLeaderboardResponse>('/api/fleet/leaderboard', 60000);
  const [catFilter, setCatFilter] = useState<CategoryFilter>('all');
  const [selectedKey, setSelectedKey] = useState<string>('when2call');
  const [ladderFilter, setLadderFilter] = useState<LadderFilter>('sub400');

  const allBenches = useMemo(() => lb?.benchmarks ?? [], [lb]);
  const allScores = useMemo(() => lb?.scores ?? [], [lb]);

  // All 37 industry benchmarks + house niah-bpb when 'scored' filter is active
  const industryBenches = useMemo(() => allBenches.filter(isIndustryBench), [allBenches]);

  const scoresByBench = useMemo(() => {
    const map = new Map<string, FleetLeaderboardEntry[]>();
    for (const s of allScores) {
      const list = map.get(s.benchmark_key) ?? [];
      list.push(s);
      map.set(s.benchmark_key, list);
    }
    for (const [k, list] of map.entries()) {
      const b = allBenches.find((x) => x.key === k);
      const lowerBetter = b?.better === 'lower';
      list.sort((a, c) => (lowerBetter ? Number(a.value) - Number(c.value) : Number(c.value) - Number(a.value)));
    }
    return map;
  }, [allScores, allBenches]);

  const filteredBenches = useMemo(() => {
    if (catFilter === 'scored') {
      const keys = Object.keys(NED_MIDVOYAGE);
      return keys
        .map((k) => allBenches.find((b) => b.key === k))
        .filter((b): b is FleetBenchmark => Boolean(b));
    }
    if (catFilter === 'all') return industryBenches;
    if (catFilter === 'language_ctx') {
      return industryBenches.filter((b) =>
        ['linguistics', 'language_modeling', 'needle'].includes(b.category || ''),
      );
    }
    return industryBenches.filter((b) => b.category === catFilter);
  }, [catFilter, industryBenches, allBenches]);

  const selectedBench = useMemo(
    () =>
      allBenches.find((b) => b.key === selectedKey) ??
      filteredBenches[0] ??
      ({
        key: 'when2call',
        name: 'When2Call Restraint & Routing',
        publisher: 'NVIDIA',
        category: 'restraint',
        primary_metric: 'acc',
        better: 'higher',
        description: '',
      } as FleetBenchmark),
    [allBenches, filteredBenches, selectedKey],
  );

  const selectedNed = NED_MIDVOYAGE[selectedBench.key];
  const selectedEval = EVALUATOR_FILE[selectedBench.key];

  const liveLadder = useMemo(() => {
    const entries = scoresByBench.get(selectedBench.key) ?? [];
    const outside = entries.filter((s) => s.kind === 'outside');
    const shipLive = entries.find((s) => s.kind === 'ship');
    const lowerBetter = selectedBench.better === 'lower';

    const nedVal = shipLive ? Number(shipLive.value) : selectedNed?.value ?? null;
    const nedTag = shipLive ? `docked (${shipLive.tuning || 'live'})` : selectedNed?.checkpointTag ?? null;

    const aheadAll =
      nedVal == null
        ? null
        : outside.filter((s) => (lowerBetter ? Number(s.value) < nedVal : Number(s.value) > nedVal)).length;
    const beatenAll =
      nedVal == null
        ? 0
        : outside.filter((s) => (lowerBetter ? Number(s.value) > nedVal : Number(s.value) < nedVal)).length;

    const sub400 = outside.filter((s) => (s.params_m ?? 99999) <= 400);
    const aheadSub =
      nedVal == null
        ? null
        : sub400.filter((s) => (lowerBetter ? Number(s.value) < nedVal : Number(s.value) > nedVal)).length;

    const mappedOutside = outside.map((s) => ({
      id: s.variant_key || `${s.model_key}:${s.tuning}`,
      isNed: false,
      name: s.model_name,
      org: s.org || '—',
      params_m: s.params_m ?? null,
      tuning: s.tuning || 'base',
      value: Number(s.value),
    }));

    const nedRow =
      nedVal == null
        ? null
        : {
            id: 'ned-kelly-100m',
            isNed: true,
            name: 'Ned Kelly 100M',
            org: 'Nothing Up (Gold Coast)',
            params_m: 103.1,
            tuning: nedTag || 'mid-voyage',
            value: nedVal,
          };

    let baseList = mappedOutside;
    if (ladderFilter === 'sub400') {
      baseList = mappedOutside.filter((r) => (r.params_m ?? 99999) <= 400);
    } else if (ladderFilter === 'beaten' && nedVal != null) {
      baseList = mappedOutside
        .filter((r) => (lowerBetter ? r.value > nedVal : r.value < nedVal))
        .sort((a, b) => (b.params_m ?? 0) - (a.params_m ?? 0));
    }

    const combined =
      ladderFilter === 'beaten' && nedRow
        ? [nedRow, ...baseList.slice(0, 20)]
        : [...baseList, ...(nedRow ? [nedRow] : [])].sort((a, b) =>
            lowerBetter ? a.value - b.value : b.value - a.value,
          );

    const values = combined.map((r) => r.value);
    const maxVal = Math.max(...values, selectedBench.key === 'niah-bpb' ? 4.5 : 1);
    const minVal = Math.min(...values, 0);

    return {
      hasLive: outside.length > 0,
      totalOutside: outside.length,
      overallRankText: aheadAll != null ? `#${aheadAll + 1} / ${outside.length + 1}` : 'Queued (65B)',
      sub400RankText: aheadSub != null ? `#${aheadSub + 1} / ${sub400.length + 1}` : 'Queued (65B)',
      beatenCount: beatenAll,
      hasNedScore: nedVal != null,
      rows: combined,
      maxVal,
      minVal,
    };
  }, [scoresByBench, selectedBench, selectedNed, ladderFilter]);

  return (
    <div className="nkt-wrap">
      {/* HERO */}
      <header className="e100-hero">
        <div className="e100-eyebrow">
          <span>Ned Kelly 100M · Testing &amp; Methodology</span>
          <span>·</span>
          <span>37 Industry Standards</span>
          <span>·</span>
          <span>26.92B / 65B pre-training budget (41%)</span>
        </div>
        <h1 className="nkt-h1">How we test Ned Kelly — across all 37 industry standards</h1>
        <p className="nkt-lede">
          Every benchmark score on our <a href="/leaderboard">public leaderboard</a> is produced by our own open-source
          evaluators in{' '}
          <a href={GH_EVAL_DIR} target="_blank" rel="noreferrer">
            <code>Nothing-up/engine</code>
          </a>{' '}
          — never copied from rival lab blog posts. Below is Ned Kelly’s mid-voyage progression, the complete 37-standard
          comparison matrix with direct links to each evaluator’s source code, and every honest caveat about where she is
          still behind.
        </p>

        <div className="nkt-kpis">
          <div className="nkt-kpi">
            <div className="nkt-kpi-val">37</div>
            <div className="nkt-kpi-lbl">Industry Standards Tracked</div>
            <div className="nkt-kpi-sub">5 scored mid-voyage (+ NIAH) · 32 queued at 65B docking</div>
          </div>
          <div className="nkt-kpi">
            <div className="nkt-kpi-val">#1 / 63</div>
            <div className="nkt-kpi-lbl">When2Call Tool Restraint</div>
            <div className="nkt-kpi-sub">53.50% at 12B base · #1 of 31 sub-400M</div>
          </div>
          <div className="nkt-kpi">
            <div className="nkt-kpi-val">#6 / 26</div>
            <div className="nkt-kpi-lbl">BLiMP Grammar (sub-400M)</div>
            <div className="nkt-kpi-sub">78.30% on 67,000 pairs · zero SFT</div>
          </div>
          <div className="nkt-kpi">
            <div className="nkt-kpi-val">75×–220×</div>
            <div className="nkt-kpi-lbl">Less Training Data</div>
            <div className="nkt-kpi-sub">26.9B tokens vs. 2T–6T corporate peers</div>
          </div>
        </div>
      </header>

      {/* SECTION 1: PROGRESSION SCORECARD */}
      <section className="nkt-section">
        <div className="nkt-sec-head">
          <span className="nkt-kicker">01 · Mid-Voyage Scorecard</span>
          <h2>12.0B → 26.92B Progression (and 65B Targets)</h2>
          <p>
            Tracked across three verified checkpoints: <strong>12.0B Base EMA</strong> (<code>d4243f9f@7600</code>, 18%
            of budget), <strong>12.15B SFT Preview v1</strong> (<code>add2d620@1183</code>, early INT4 QAT preview),
            and <strong>26.92B Base EMA</strong> (<code>d4243f9f@64528</code>, 41% of budget, pure Stage 1).
          </p>
        </div>

        <div className="nkt-table-wrap">
          <table className="nkt-table">
            <thead>
              <tr>
                <th>Benchmark</th>
                <th>12B Base EMA</th>
                <th>12B SFT v1</th>
                <th className="nkt-col-hi">26.92B Base EMA</th>
                <th>Best Rank (All)</th>
                <th>Sub-400M Rank</th>
                <th>Edith Cowan 70M</th>
                <th>65B + Post-Train Target</th>
              </tr>
            </thead>
            <tbody>
              {PROGRESSION_ROWS.map((row) => (
                <tr key={row.test}>
                  <td>
                    <div className="nkt-td-title">{row.test}</div>
                    <div className="nkt-td-sub">{row.plain}</div>
                  </td>
                  <td className="nkt-num">{row.c12b}</td>
                  <td className="nkt-num">{row.c12sft}</td>
                  <td className="nkt-num nkt-col-hi">{row.c27b}</td>
                  <td className="nkt-num">{row.rankAll}</td>
                  <td className="nkt-num">{row.rankSub}</td>
                  <td className="nkt-num nkt-muted">{row.edith}</td>
                  <td className="nkt-num nkt-target">{row.target65b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="nkt-footnote">
          * See <em>Honest Caveats</em> below for why raw 26.92B base over-calls on When2Call (46.0%) and why BFCL
          single-turn reads 15.0% before JSON/Python parser alignment.
        </p>
      </section>

      {/* SECTION 2: ALL 37 INDUSTRY STANDARDS MATRIX + LIVE LADDER */}
      <section className="nkt-section">
        <div className="nkt-sec-head">
          <span className="nkt-kicker">02 · All 37 Industry Standards</span>
          <h2>Complete benchmark matrix &amp; live leaderboard comparison</h2>
          <p>
            Every one of the <strong>{industryBenches.length || 37} industry standards</strong> tracked in Postgres,
            showing Ned Kelly’s current reading (or 65B docking queue status), the live #1 overall and #1 sub-400M bar,
            and a direct link to the evaluator code on GitHub. <strong>Click any row</strong> to inspect the full live
            model ladder below.
          </p>
        </div>

        <div className="nkt-bench-pills" role="tablist" aria-label="Benchmark categories">
          {CATEGORY_FILTERS.map((c) => (
            <button
              key={c.key}
              type="button"
              role="tab"
              aria-selected={c.key === catFilter}
              className={`nkt-pill ${c.key === catFilter ? 'active' : ''}`}
              onClick={() => setCatFilter(c.key)}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="nkt-table-wrap nkt-matrix-scroll">
          <table className="nkt-table nkt-matrix-table">
            <thead>
              <tr>
                <th>Industry Standard</th>
                <th>Ned Kelly 100M</th>
                <th>Live #1 (Sub-400M)</th>
                <th>Live #1 (All Models)</th>
                <th>Scored</th>
                <th>Evaluator Code</th>
              </tr>
            </thead>
            <tbody>
              {filteredBenches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="nkt-muted">
                    {loading ? 'Loading all 37 industry standards from /api/fleet/leaderboard…' : 'No benchmarks matched.'}
                  </td>
                </tr>
              ) : (
                filteredBenches.map((b) => {
                  const entries = scoresByBench.get(b.key) ?? [];
                  const outside = entries.filter((s) => s.kind === 'outside');
                  const shipLive = entries.find((s) => s.kind === 'ship');
                  const sub400Top = outside.find((s) => (s.params_m ?? 99999) <= 400);
                  const allTop = outside[0];
                  const nedMid = NED_MIDVOYAGE[b.key];
                  const evalMeta = EVALUATOR_FILE[b.key];
                  const isSelected = b.key === selectedBench.key;

                  let nedRankChip: string | null = null;
                  const nedNum = shipLive ? Number(shipLive.value) : nedMid?.value ?? null;
                  if (nedNum != null && outside.length > 0) {
                    const lowerBetter = b.better === 'lower';
                    const ahead = outside.filter((s) =>
                      lowerBetter ? Number(s.value) < nedNum : Number(s.value) > nedNum,
                    ).length;
                    nedRankChip = `#${ahead + 1} / ${outside.length + 1}`;
                  }

                  return (
                    <tr
                      key={b.key}
                      className={`nkt-click-row ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => setSelectedKey(b.key)}
                    >
                      <td>
                        <div className="nkt-td-title">
                          {b.name}{' '}
                          <span className="nkt-pub-tag">{b.publisher || 'Nothing Up'}</span>
                        </div>
                        <div className="nkt-td-sub">
                          {evalMeta?.plain || b.description || `${b.category} · ${b.primary_metric}`}
                        </div>
                      </td>
                      <td className="nkt-num">
                        {shipLive ? (
                          <div className="nkt-ned-cell">
                            <span className="nkt-score-strong">{fmtScore(Number(shipLive.value), b)}</span>
                            {nedRankChip && <span className="nkt-rank-pill">{nedRankChip}</span>}
                          </div>
                        ) : nedMid ? (
                          <div className="nkt-ned-cell">
                            <span className="nkt-score-strong">{fmtScore(nedMid.value, b)}</span>
                            {nedRankChip && <span className="nkt-rank-pill">{nedRankChip}</span>}
                            <div className="nkt-td-sub">{nedMid.checkpointTag}</div>
                          </div>
                        ) : (
                          <span className="nkt-queued-pill">Queued · 65B</span>
                        )}
                      </td>
                      <td className="nkt-num">
                        {sub400Top ? (
                          <>
                            <div>{fmtScore(Number(sub400Top.value), b)}</div>
                            <div className="nkt-td-sub">
                              {sub400Top.model_name} ({fmtParams(sub400Top.params_m)})
                            </div>
                          </>
                        ) : (
                          <span className="nkt-muted">—</span>
                        )}
                      </td>
                      <td className="nkt-num">
                        {allTop ? (
                          <>
                            <div>{fmtScore(Number(allTop.value), b)}</div>
                            <div className="nkt-td-sub">
                              {allTop.model_name} ({fmtParams(allTop.params_m)})
                            </div>
                          </>
                        ) : (
                          <span className="nkt-muted">—</span>
                        )}
                      </td>
                      <td className="nkt-num nkt-muted">{outside.length}</td>
                      <td className="nkt-num" onClick={(e) => e.stopPropagation()}>
                        {evalMeta ? (
                          <a
                            href={`${GH_EVAL_BASE}/${evalMeta.file}`}
                            target="_blank"
                            rel="noreferrer"
                            className="nkt-gh-link"
                          >
                            {evalMeta.file.split('/').pop()} ↗
                          </a>
                        ) : (
                          <a href={GH_EVAL_DIR} target="_blank" rel="noreferrer" className="nkt-gh-link">
                            eval/ ↗
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* SELECTED BENCHMARK LIVE LADDER */}
        <div className="nkt-bench-card" style={{ marginTop: 18 }}>
          <div className="nkt-bench-top">
            <div>
              <div className="nkt-bench-kicker">
                {selectedBench.publisher || 'Nothing Up'} · {selectedBench.category} · metric:{' '}
                {selectedBench.primary_metric}
              </div>
              <h3 className="nkt-bench-title">{selectedBench.name}</h3>
              <p className="nkt-bench-what">
                {selectedEval?.plain ||
                  selectedBench.description ||
                  'Scored across all models on the exact same Nothing Up evaluator harness.'}
              </p>
              <div className="nkt-bench-spec">
                Evaluator source:{' '}
                <a
                  href={selectedEval ? `${GH_EVAL_BASE}/${selectedEval.file}` : GH_EVAL_DIR}
                  target="_blank"
                  rel="noreferrer"
                  className="nkt-gh-link"
                >
                  github.com/Nothing-up/engine/src/nothingup/eval/{selectedEval?.file || ''} ↗
                </a>
              </div>
            </div>
            <div className="nkt-bench-badge-col">
              <div className="nkt-rank-box">
                <div className="nkt-rank-val">{liveLadder.overallRankText}</div>
                <div className="nkt-rank-lbl">Overall Rank</div>
              </div>
              <div className="nkt-rank-box">
                <div className="nkt-rank-val">{liveLadder.sub400RankText}</div>
                <div className="nkt-rank-lbl">Sub-400M Rank</div>
              </div>
            </div>
          </div>

          <div className="nkt-bench-note">
            {selectedNed ? (
              <>
                <strong>Ned Kelly 100M reading ({selectedNed.label}):</strong> {selectedNed.note}
              </>
            ) : (
              <>
                <strong>Scheduled for 65B docking:</strong> Ned Kelly 100M is currently at 26.92B / 65B Stage 1 tokens.
                Once her 65B pre-training and SFT/SimPO/RLVR stages complete, she will be run through{' '}
                <code>{selectedEval?.file || 'industry_suite.py'}</code> and placed directly onto this ladder alongside
                the {liveLadder.totalOutside} scored outside models below.
              </>
            )}
          </div>

          <div className="nkt-ladder-controls">
            <div className="nkt-filter-group">
              <button
                type="button"
                className={`nkt-fbtn ${ladderFilter === 'sub400' ? 'active' : ''}`}
                onClick={() => setLadderFilter('sub400')}
              >
                Sub-400M Peers
              </button>
              {liveLadder.hasNedScore && (
                <button
                  type="button"
                  className={`nkt-fbtn ${ladderFilter === 'beaten' ? 'active' : ''}`}
                  onClick={() => setLadderFilter('beaten')}
                >
                  Largest Models Beaten ({liveLadder.beatenCount})
                </button>
              )}
              <button
                type="button"
                className={`nkt-fbtn ${ladderFilter === 'all' ? 'active' : ''}`}
                onClick={() => setLadderFilter('all')}
              >
                All Scored Models ({liveLadder.totalOutside + (liveLadder.hasNedScore ? 1 : 0)})
              </button>
            </div>
            <span className="nkt-live-tag">
              {loading
                ? 'Loading live leaderboard…'
                : liveLadder.hasLive
                  ? `Live · ${liveLadder.totalOutside} outside models scored on ${selectedBench.name}`
                  : 'Offline preview (live API unavailable)'}
            </span>
          </div>

          <div className="nkt-ladder">
            {liveLadder.rows.map((r, idx) => {
              const span = Math.max(0.0001, liveLadder.maxVal - Math.min(0, liveLadder.minVal));
              const pct = Math.max(2, Math.min(100, ((r.value - Math.min(0, liveLadder.minVal)) / span) * 100));
              return (
                <div key={r.id} className={`nkt-lrow ${r.isNed ? 'is-ned' : ''}`}>
                  <div className="nkt-lrank">
                    {ladderFilter === 'beaten' ? (r.isNed ? '★' : '↓') : `#${idx + 1}`}
                  </div>
                  <div className="nkt-lmodel">
                    <span className="nkt-lname">{r.name}</span>
                    <span className="nkt-lmeta">
                      {fmtParams(r.params_m)} · {r.org} · {r.tuning}
                    </span>
                  </div>
                  <div className="nkt-lbar-wrap">
                    <div className="nkt-lbar" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="nkt-lval">{fmtScore(r.value, selectedBench)}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: SCALE & DATA EFFICIENCY */}
      <section className="nkt-section">
        <div className="nkt-sec-head">
          <span className="nkt-kicker">03 · Context &amp; Scale</span>
          <h2>Tokens, size, and capital efficiency</h2>
          <p>
            Most compact models released by major labs are trained on <strong>2 to 6 trillion tokens</strong> across
            large GPU clusters. Ned Kelly 100M is sitting at <strong>26.92 billion tokens</strong> — 41% of her own 65B
            budget, and 75× to 220× less training data.
          </p>
        </div>

        <div className="nkt-table-wrap">
          <table className="nkt-table">
            <thead>
              <tr>
                <th>Model</th>
                <th>Lab</th>
                <th>Parameters</th>
                <th>Pre-training Data</th>
                <th>Data Multiple</th>
                <th>Where Ned Kelly 100M Already Leads</th>
              </tr>
            </thead>
            <tbody>
              {SCALE_COMPARISONS.map((row) => (
                <tr key={row.model} className={row.highlight ? 'nkt-row-hi' : ''}>
                  <td className="nkt-td-title">{row.model}</td>
                  <td>{row.org}</td>
                  <td className="nkt-num">{row.params}</td>
                  <td className="nkt-num">{row.tokens}</td>
                  <td className="nkt-num">{row.ratio}</td>
                  <td>{row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 4: METHODOLOGY & OPEN EVALUATOR CODE */}
      <section className="nkt-section">
        <div className="nkt-sec-head">
          <span className="nkt-kicker">04 · Methodology &amp; Open Evaluator Code</span>
          <h2>How we test fairly — inspect every line on GitHub</h2>
        </div>

        <div className="nkt-grid-2">
          <article className="nkt-card">
            <h3>1. Same harness, zero borrowed numbers</h3>
            <p>
              We do not copy headline numbers from rival lab blog posts, which often mix 5-shot, chain-of-thought, or
              different prompt templates. Every outside model on our board is run through the exact same Nothing Up
              evaluator (<code>arc_ai2</code> full 3,548 Qs, <code>blimp</code> full 67,000 pairs,{' '}
              <code>when2call</code> 400-item pilot, <code>niah_bpb</code> 2k context, <code>bfcl</code> 20/split
              pilot) with deterministic greedy decoding or teacher-forced log-probabilities, recording both{' '}
              <code>n</code> and standard error (<code>se</code>) in Postgres.
            </p>
          </article>

          <article className="nkt-card">
            <h3>2. Strict benchmark decontamination</h3>
            <p>
              Before packing our post-training datasets, we run exact 13-gram and normalised-question decontamination
              against <strong>8,541 benchmark user prompts</strong> (1,498 BFCL single-turn, 1,055 BFCL v4 multi-turn,
              and 3,652 When2Call items — 56,924 13-grams and 4,671 normalised questions). Result across our cleaned SFT
              and SimPO packs: <strong>0 contamination hits</strong>.
            </p>
          </article>

          <article className="nkt-card">
            <h3>3. Averaged (EMA) weights, no cherry-picking</h3>
            <p>
              Individual training saves bounce around by 2–4 points from step to step. Rather than hunting for a lucky
              checkpoint, we evaluate exponential moving average weights (<code>ema.safetensors</code>) at planned
              milestones and publish the exact run ID and step number (e.g. <code>d4243f9f@64528</code>) beside every
              reading.
            </p>
          </article>

          <article className="nkt-card">
            <h3>4. Honest edge &amp; 4-bit quantisation checks</h3>
            <p>
              Because Ned Kelly is built to run locally on laptops and phones (42.7 MB total KV + GDN state at 8k
              context), we test both 8-bit and 4-bit (INT4-g64) squeezing directly. Our pre-flight bake-off caught that
              naive post-hoc 4-bit quantisation hurts exact multi-turn UUID recall — which is why Charter v6/v8 runs
              Quantisation-Aware Training (QAT), including the tied embedding table, before release.
            </p>
          </article>
        </div>

        <div className="nkt-gh-box">
          <div className="nkt-gh-box-head">
            <span className="nkt-kicker" style={{ marginBottom: 2 }}>
              Open-Source Evaluator Code · Apache-2.0
            </span>
            <p>
              Every prompt template, parser, log-prob scorer, and decontamination check lives in{' '}
              <a href={GH_EVAL_DIR} target="_blank" rel="noreferrer" className="nkt-gh-link">
                github.com/Nothing-up/engine/tree/main/src/nothingup/eval ↗
              </a>
            </p>
          </div>
          <div className="nkt-gh-grid">
            {CORE_GITHUB_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.isDir ? GH_EVAL_DIR : `${GH_EVAL_BASE}/${item.path}`}
                target="_blank"
                rel="noreferrer"
                className="nkt-gh-chip"
              >
                <span>{item.label}</span>
                <span>↗</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: HONEST CAVEATS */}
      <section className="nkt-section">
        <div className="nkt-sec-head">
          <span className="nkt-kicker">05 · Honest Caveats</span>
          <h2>Where Ned Kelly is still behind — and why</h2>
          <p>
            No model at 41% of pre-training is finished. Publishing the rough edges alongside the wins is how you know
            the scoreboard is real.
          </p>
        </div>

        <div className="nkt-caveats">
          <div className="nkt-caveat">
            <div className="nkt-caveat-tag">BFCL Single-Turn · 15.0% (syntax mismatch)</div>
            <p>
              On our 12B SFT preview, Ned Kelly opened a tool call on <strong>90–95%</strong> of prompts and jumped from{' '}
              <strong>30% to 90%</strong> on irrelevance restraint (knowing when no tool fits). Yet{' '}
              <code>bfcl/calls</code> scored <code>0%</code> purely because{' '}
              <a href={`${GH_EVAL_BASE}/benchmarks/bfcl.py`} target="_blank" rel="noreferrer" className="nkt-gh-link">
                <code>bfcl.py</code> ↗
              </a>{' '}
              parses Python-style <code>fn(arg=val)</code> calls while SFT v1 trained canonical JSON{' '}
              <code>{'{"name":..., "arguments":...}'}</code>. On our own 988-tool JSON exam, that exact same checkpoint
              scored <strong>88.70%</strong>. Aligning the wire grammar / parser resolves this before final docking.
            </p>
          </div>

          <div className="nkt-caveat">
            <div className="nkt-caveat-tag">When2Call · Base over-calling at 26.92B</div>
            <p>
              While 12B Base (<code>53.50%</code>) and 12B SFT v1 (<code>52.25%</code>) sit #1 overall, raw 26.92B base
              weights currently over-bet on calling tools (<code>90.5%</code>), pulling raw base accuracy down to{' '}
              <code>46.0%</code>. That is expected for an unaligned tool-heavy pre-training mix: <strong>SFT v3</strong>{' '}
              (40.5% direct-answer restraint with zero synthetic refusals) and <strong>SimPO v2</strong> are specifically
              built to calibrate abstention.
            </p>
          </div>

          <div className="nkt-caveat">
            <div className="nkt-caveat-tag">ARC-Easy &amp; ARC-Challenge · Early world knowledge</div>
            <p>
              At 103M parameters and 26.92B tokens, general encyclopedic knowledge naturally trails 1B–4B models trained
              on trillions of tokens (Phi-4-Mini 3.8B sits at 81.8% / 58.2%). Ned Kelly’s Stage 2 (17B tokens at 4k
              context) and Stage 3 (8B tokens at 8k context) carry our dedicated STEM and reasoning mid-training mix,
              targeting <strong>50–55% ARC-Easy</strong> and <strong>28–33% ARC-Challenge</strong> by 65B.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 6: REPRODUCE & LINKS */}
      <section className="nkt-section nkt-footer-band">
        <div className="nkt-sec-head">
          <span className="nkt-kicker">06 · Verify It Yourself</span>
          <h2>Inspect the receipts or audit the code</h2>
        </div>
        <div className="nkt-links">
          <a href="/leaderboard" className="nkt-link-btn primary">
            Open the full live leaderboard →
          </a>
          <a href={GH_EVAL_DIR} target="_blank" rel="noreferrer" className="nkt-link-btn">
            Audit evaluator code on GitHub ↗
          </a>
          <a href="/leaderboard/records" className="nkt-link-btn">
            Read the MCP Tool-Calling Standard →
          </a>
          <a href="/factory/models/ned-kelly/bake-off" className="nkt-link-btn">
            Read the 5-arm bake-off lab notebook →
          </a>
          <a href="/factory/models/ned-kelly" className="nkt-link-btn">
            Read Ned Kelly’s architecture spec →
          </a>
        </div>
      </section>
    </div>
  );
}

export default withErrorBoundary(NedKellyTestingInner, 'NedKellyTesting');
