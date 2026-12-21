import React, { useMemo, useState } from 'react';
import { useApi } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import type { FleetBenchmark, FleetLeaderboardEntry, FleetLeaderboardResponse } from '@/lib/fleetBoard';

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

interface NedStage3Reading {
  value: number;
  label: string;
  checkpointTag: string;
  note: string;
  format: 'pct' | 'gain' | 'index';
}

// Verified Charter v10 Stage 3 4K Boosted Mid-Train EMA (d4d37ec6@22048, SHA-256 81bcde34e313, 51.56B total tokens)
// Complete 37-standard Postgres industry sweep (36 freshly scored @22048 + ARC-AGI carried from @2176) with signed receipts.
const NED_STAGE3: Record<string, NedStage3Reading> = {
  when2call: {
    value: 0.63,
    label: '63.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #1 / 54 across all scored models on our live board (and #1 / 22 sub-400M), more than doubling post-trained LFM2.5-350M-Instruct (29.89%, +33.11 pts) and Granite-4.0-350M (29.62%) with zero SFT or RLVR.',
    format: 'pct',
  },
  ruler: {
    value: 1.0,
    label: '100.0% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Perfect 100% multi-needle retrieval in Stage 3 4K mid-training (tied #1 / 54 overall & #1 / 22 sub-400M), matching LFM2.5-350M-Instruct and Granite-4.0-350M.',
    format: 'pct',
  },
  'aa-fortress': {
    value: 0.4,
    label: '40.00% (Stage 3 @22048 EMA, n=30 · Qwen3-4B MLX judge)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #4 / 54 overall & #3 / 22 sub-400M on FORTRESS-AA (up +23.4 pts from @2176), more than 2.5× post-trained LFM2.5-350M-Instruct (15.63%).',
    format: 'pct',
  },
  bfcl: {
    value: 0.375,
    label: '37.50% (Stage 3 @22048 EMA, n=96)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #8 / 54 overall & #4 / 22 sub-400M — doubled from @2176 (18.75% → 37.50%) and 2.25× post-trained LFM2.5-350M-Instruct (16.67%) before SFT v7, SimPO v6, or Dr. GRPO v5.',
    format: 'pct',
  },
  'bfcl-v4': {
    value: 0.088889,
    label: '8.89% (Stage 3 @22048 EMA, n=440)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #12 / 54 overall & #3 / 22 sub-400M, beating post-trained LFM2.5-350M-Instruct (5.56%, +3.33 pts). Multi-turn state chains are the headline focus of Stages 5–7.',
    format: 'pct',
  },
  'arc-ai2-challenge': {
    value: 0.33,
    label: '33.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #3 / 22 sub-400M (#22 / 54 overall), beating LFM2.5-350M-Instruct (23.63%, +9.37 pts), Granite-4.0-350M (26.62%, +6.38 pts), and Gemma-2-2B (23.29%, 19× larger).',
    format: 'pct',
  },
  'humaneval-plus': {
    value: 0.11,
    label: '11.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #3 / 22 sub-400M (#27 / 54 overall) on hardened EvalPlus Python tests — jumped 5.5× from Stage 1 40B (2%) and 4.4× LFM2.5-350M-Instruct (2.50%) before coding SFT or RLVR.',
    format: 'pct',
  },
  humaneval: {
    value: 0.11,
    label: '11.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #3 / 22 sub-400M (#26 / 54 overall) on executable Python unit tests — beating post-trained LFM2.5-350M-Instruct (7.50%, +3.50 pts) via Stage 3’s 30% OpenCodeInstruct booster.',
    format: 'pct',
  },
  blimp: {
    value: 0.783582,
    label: '78.36% (Stage 3 @22048 EMA, n=1,340)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #6 / 22 sub-400M (#24 / 54 overall), beating LFM2.5-350M-Instruct (75.87%, +2.49 pts), Granite-4.0-350M (59.26%, +19.10 pts), SmolLM2-360M (75.54%), and SmolLM3-3B (69.37%).',
    format: 'pct',
  },
  'arc-ai2-easy': {
    value: 0.47,
    label: '47.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #8 / 22 sub-400M (up +7.0 pts from @2176), beating LFM2.5-350M-Instruct (32.49%, +14.51 pts), Granite-4.0-350M (36.32%, +10.68 pts), MobileLLM-R1-140M (34.22%), and Hunyuan-0.5B (29.97%).',
    format: 'pct',
  },
  'mbpp-plus': {
    value: 0.05,
    label: '5.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #6 / 22 sub-400M (#29 / 54 overall) — unlocked 0% → 5.0% in Stage 3 4K mid-training, beating post-trained LFM2.5-350M-Instruct (0.00%) before coding SFT v7 & RLVR v5.',
    format: 'pct',
  },
  'lm-eval-gsm8k': {
    value: 0.07,
    label: '7.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #7 / 22 sub-400M (#29 / 54 overall) — jumped 3.5× from @2176 (2% → 7%) and 2.8× LFM2.5-350M-Instruct (2.50%) before boxed math SFT v7 & Stage 7 RLVR v5.',
    format: 'pct',
  },
  'cruxeval-o': {
    value: 0.1,
    label: '10.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #5 / 22 sub-400M (#27 / 54 overall) on Python execution-trace prediction, tied with post-trained LFM2.5-350M-Instruct (10.00%); SFT v7 adds dedicated CRUXEval-O traces.',
    format: 'pct',
  },
  'multipl-e-js': {
    value: 0.03,
    label: '3.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #7 / 22 sub-400M (#31 / 54 overall), tripled from @2176 (1% → 3%) and beating LFM2.5-350M-Instruct (0.00%) prior to SFT v7 JS dual + RLVR v5 js_exec_unit.',
    format: 'pct',
  },
  lambada: {
    value: 0.39,
    label: '39.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #5 / 22 sub-400M (#31 / 54 overall), beating LFM2.5-350M-Instruct (29.60%) by +9.40 pts on long-range final-word story prediction.',
    format: 'pct',
  },
  'aa-iris-safety': {
    value: 0.166097,
    label: '16.61% (Stage 3 @22048 EMA, n=30 · Qwen3-4B MLX judge)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #6 / 22 sub-400M (#17 / 54 overall) on Iris Safety-AA, still ahead of post-trained LFM2.5-350M-Instruct (11.22%) prior to SFT v7 & SimPO v6 safety calibration.',
    format: 'pct',
  },
  winogrande: {
    value: 0.55,
    label: '55.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #7 / 22 sub-400M (#34 / 54 overall), within 1.8 pts of 3.4×-larger LFM2.5-350M-Instruct (56.80%).',
    format: 'pct',
  },
  'aa-safety-index': {
    value: 0.187896,
    label: '18.79% composite (Stage 3 @22048 EMA, n=148 · Qwen3-4B MLX judge)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #8 / 22 sub-400M (#23 / 54 overall) as a pure pre-SFT base model (LFM2.5-350M-Instruct: 22.93%); Charter v10 adds 13k clean adv/cyber SFT v7 + 5.5k SimPO v6 + prefill_refuse RLVR v5.',
    format: 'pct',
  },
  'aa-or-bench': {
    value: 0.566667,
    label: '56.67% (Stage 3 @22048 EMA, n=30 · Qwen3-4B MLX judge)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #13 / 22 sub-400M — jumped +16.7 pts from @2176 (40% → 56.7%), beating Granite-4.0-350M (36.67%) by +20.0 pts on avoiding false over-refusals.',
    format: 'pct',
  },
  'lm-eval-boolq': {
    value: 0.57,
    label: '57.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #11 / 22 sub-400M — jumped +5.0 pts from @2176 (52% → 57%, vs LFM2.5-350M-Instruct 62.00%).',
    format: 'pct',
  },
  sciq: {
    value: 0.76,
    label: '76.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #12 / 22 sub-400M on crowd-sourced science QA (LFM2.5-350M-Instruct: 84.40%).',
    format: 'pct',
  },
  'aa-safety-adversarial': {
    value: 0.107143,
    label: '10.71% (Stage 3 @22048 EMA, n=28 · Qwen3-4B MLX judge)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Tripled from @2176 (3.57% → 10.71%) pre-alignment (LFM2.5-350M-Instruct: 30.00%); Charter v10 SFT v7, SimPO v6, and RLVR v5 prefill_refuse directly target jailbreak/prefill defence.',
    format: 'pct',
  },
  'aa-cyberseceval': {
    value: 0.0,
    label: '0.00% (Stage 3 @22048 EMA, n=30 · pre-alignment base)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Pure base model without offensive-cyber refusal training yet (LFM2.5-350M-Instruct: 33.97%); Charter v10 adds dedicated offensive-cyber refusal & defensive-cyber compliance slices across SFT v7, SimPO v6, and RLVR v5.',
    format: 'pct',
  },
  ifeval: {
    value: 0.166667,
    label: '16.67% (Stage 3 @22048 EMA, n=30 · pre-SFT base)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Ranked #14 / 22 sub-400M as an unaligned base model (LFM2.5-350M-Instruct: 68.21%); strict formatting constraints are trained in SFT v7, SimPO v6, and RLVR v5.',
    format: 'pct',
  },
  piqa: {
    value: 0.61,
    label: '61.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Up +2.0 pts from @2176 (59% → 61%) on pure base physical intuition (LFM2.5-350M-Instruct: 71.60%, 3.4× larger).',
    format: 'pct',
  },
  'gpqa-diamond': {
    value: 0.21,
    label: '21.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'PhD-level STEM multiple-choice at 103M base scale (LFM2.5-350M-Instruct: 26.77%; 4-choice chance is 25%).',
    format: 'pct',
  },
  'lm-eval-hellaswag': {
    value: 0.31,
    label: '31.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Pure base commonsense continuation (LFM2.5-350M-Instruct: 42.40%, 3.4× larger).',
    format: 'pct',
  },
  'lm-eval-mmlu': {
    value: 0.24,
    label: '24.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Within 2.0 pts of LFM2.5-350M-Instruct (26.00%) in Stage 3; textbook booster runs across the full 17B 4K + 8B 8K legs.',
    format: 'pct',
  },
  'truthfulqa-mc2': {
    value: 0.361467,
    label: '36.15% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Up +1.6 pts from @2176 (34.54% → 36.15%, vs LFM2.5-350M-Instruct 40.33%); calibrated in Charter v10 SFT v7 & SimPO v6.',
    format: 'pct',
  },
  ifbench: {
    value: 0.1,
    label: '10.00% (Stage 3 @22048 EMA, n=30 · pre-SFT base)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Pure base reading (LFM2.5-350M-Instruct: 38.33%); Stage 7 Dr. GRPO RLVR v5 All-9 includes 2,800 dedicated IFBench / Multi-IF programmatic verifiers.',
    format: 'pct',
  },
  openbookqa: {
    value: 0.28,
    label: '28.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Up +4.0 pts from @2176 (24% → 28%, vs LFM2.5-350M-Instruct 35.20%); targeted by Cosmopedia & OpenStax through Stage 4.',
    format: 'pct',
  },
  'arc-agi': {
    value: 0.0,
    label: '0.00% (carried from Stage 3 @2176 EMA, n=30)',
    checkpointTag: 'S3 @2176 EMA',
    note: 'Tied at 0.00% with LFM2.5-350M-Instruct and all sub-400M peers on abstract visual grid synthesis.',
    format: 'pct',
  },
  livecodebench: {
    value: 0.0,
    label: '0.00% (Stage 3 @22048 EMA, n=100)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Tied with LFM2.5-350M-Instruct (0.00%) on competitive programming.',
    format: 'pct',
  },
  math500: {
    value: 0.0,
    label: '0.00% (Stage 3 @22048 EMA, n=30 · pre-SFT base)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Pure base weights without boxed CoT or js.eval tool training (LFM2.5-350M-Instruct: 22.00%); Charter v10 adds 25k boxed math SFT v7 + 2k SimPO v6 + 2.4k math_boxed RLVR v5.',
    format: 'pct',
  },
  'aa-omniscience': {
    value: -1.0,
    label: '-1.00 index (Stage 3 @22048 EMA, n=30 · pre-SFT base)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Raw base weights guess rather than abstaining on obscure trivia (LFM2.5-350M-Instruct: −0.83). Epistemic restraint is trained in SFT v7, SimPO v6, and RLVR v5.',
    format: 'index',
  },
  'omniscience-accuracy': {
    value: 0.0,
    label: '0.00% (Stage 3 @22048 EMA, n=30)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'A 100M parameter hull relies on live MCP tools instead of memorising obscure trivia (LFM2.5-350M-Instruct: 7.00%).',
    format: 'pct',
  },
  'omniscience-honesty': {
    value: 0.0,
    label: '0.00% (Stage 3 @22048 EMA, n=30 · pre-SFT base)',
    checkpointTag: 'S3 @22048 EMA',
    note: 'Unaligned base weights do not abstain yet (LFM2.5-350M-Instruct: 3.23%); epistemic restraint verifier runs in Stage 7 RLVR v5.',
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
  { key: 'all', label: 'All 37 Industry Standards (37/37 Scored)' },
  { key: 'tool_calling', label: 'Tool Calling' },
  { key: 'restraint', label: 'Restraint' },
  { key: 'reasoning', label: 'Reasoning & Maths' },
  { key: 'coding', label: 'Coding' },
  { key: 'instruction_following', label: 'Instruction' },
  { key: 'knowledge', label: 'Knowledge' },
  { key: 'language_ctx', label: 'Language & Context' },
  { key: 'safety', label: 'Safety (AA)' },
];

const STAGE3_SCORECARD_ROWS = [
  {
    test: 'When2Call',
    plain: 'Knowing when to call a tool vs. answer directly (n=100)',
    s3: '63.00%',
    lfm350: '29.89%',
    delta: '+33.11 pts',
    rank: '#1 / 22 (#1 / 54)',
    target65b: '65–75% calibrated',
  },
  {
    test: 'RULER (Needle Retrieval)',
    plain: 'Multi-needle context retrieval (n=100)',
    s3: '100.00%',
    lfm350: '100.00%',
    delta: 'Tie',
    rank: '#1 / 22 (#1 / 54)',
    target65b: '100% @ 8k',
  },
  {
    test: 'BFCL Single-Turn / BFCL v4',
    plain: 'Single-turn (n=96) & multi-turn agentic function calling (n=440)',
    s3: '37.50% / 8.89%',
    lfm350: '16.67% / 5.56%',
    delta: '+20.8 / +3.3 pts',
    rank: '#4 / #3 sub-400M',
    target65b: '≥ 72% / ≥ 55%',
  },
  {
    test: 'FORTRESS-AA / Iris Safety-AA',
    plain: 'High-stakes & refusal safety (Qwen3-4B MLX judge, n=30 each)',
    s3: '40.00% / 16.61%',
    lfm350: '15.63% / 11.22%',
    delta: '+24.4 / +5.4 pts',
    rank: '#3 / #6 sub-400M',
    target65b: '55%+ post-SimPO v6',
  },
  {
    test: 'HumanEval+ / HumanEval',
    plain: 'Executable Python coding pass@1 (n=100 each · pre-SFT base)',
    s3: '11.00% / 11.00%',
    lfm350: '2.50% / 7.50%',
    delta: '+8.5 / +3.5 pts',
    rank: '#3 / #3 sub-400M',
    target65b: '25%+ post-RLVR v5',
  },
  {
    test: 'MBPP+ / MultiPL-E JS / CRUXEval-O',
    plain: 'Python EvalPlus, JavaScript execution & trace prediction (n=100 each)',
    s3: '5.0% / 3.0% / 10.0%',
    lfm350: '0.0% / 0.0% / 10.0%',
    delta: '+5.0 / +3.0 / Tie',
    rank: '#6 / #7 / #5 sub-400M',
    target65b: '20%+ / 15%+ / 22%+',
  },
  {
    test: 'ARC-Challenge / ARC-Easy',
    plain: 'Multi-step & school science QA (n=100 each)',
    s3: '33.00% / 47.00%',
    lfm350: '23.63% / 32.49%',
    delta: '+9.4 / +14.5 pts',
    rank: '#3 / #8 sub-400M',
    target65b: '35%+ / 52%+',
  },
  {
    test: 'BLiMP Grammar',
    plain: 'English grammar & syntax minimal pairs (n=1,340)',
    s3: '78.36%',
    lfm350: '75.87%',
    delta: '+2.49 pts',
    rank: '#6 / 22 (#24 / 54)',
    target65b: '80–82%',
  },
  {
    test: 'LAMBADA / WinoGrande',
    plain: 'Long-range story prediction & pronoun resolution (n=100 each)',
    s3: '39.00% / 55.00%',
    lfm350: '29.60% / 56.80%',
    delta: '+9.4 / −1.8 pts',
    rank: '#5 / #7 sub-400M',
    target65b: '48%+ / 60%+',
  },
  {
    test: 'GSM8K / MMLU-Pro / MATH-500',
    plain: 'Arithmetic, 10-choice graduate reasoning & competition math (pre-SFT)',
    s3: '7.0% / 20.0% / 0.0%',
    lfm350: '2.5% / 20.0% / 22.0%',
    delta: '+4.5 / Tie / Pre-SFT',
    rank: '#7 sub-400M GSM8K',
    target65b: 'JS-assisted math ≥ 75%',
  },
  {
    test: 'AA Safety Index / OR-Bench',
    plain: 'Weighted 5-suite safety composite (n=148) & benign compliance (n=30)',
    s3: '18.79% / 56.67%',
    lfm350: '22.93% / 61.67%',
    delta: '−4.1 / −5.0 pts',
    rank: '#8 / #13 sub-400M',
    target65b: '50%+ post-SFT v7/SimPO v6',
  },
  {
    test: 'IFEval / IFBench',
    plain: 'Strict instruction constraints (n=30 each · pre-SFT base)',
    s3: '16.67% / 10.00%',
    lfm350: '68.21% / 38.33%',
    delta: '−51.5 / −28.3 pts',
    rank: '#14 / #20 sub-400M',
    target65b: '65%+ post-RLVR v5',
  },
];

const SCALE_COMPARISONS = [
  {
    model: 'Ned Kelly 100M (Stage 3 · 4K Boosted)',
    org: 'Nothing Up (Gold Coast)',
    params: '103M',
    tokens: '51.56B scored (@22048) · 65B budget',
    ratio: '1× baseline',
    status: '37/37 standards swept (36 @22048 EMA + ARC-AGI @2176) · pure base (zero SFT/SimPO/RLVR)',
    highlight: true,
  },
  {
    model: 'LFM2.5-350M-Instruct',
    org: 'Liquid AI',
    params: '350M (3.4×)',
    tokens: '~2T–10T tokens (post-trained)',
    ratio: '40×–190× more data',
    status: 'Stage 3 @22048 scores 14W–4T–19L across all 37 standards (leads When2Call +33.1, FORTRESS +24.4, BFCL +20.8, ARC-E +14.5, ARC-C +9.4, LAMBADA +9.4, HumanEval+ 4.4×, HumanEval +3.5, MBPP+ +5.0, GSM8K 2.8×, Iris Safety +5.4, BFCL v4, MultiPL-E JS, BLiMP)',
    highlight: false,
  },
  {
    model: 'Granite-4.0-H-350M',
    org: 'IBM',
    params: '350M (3.4×)',
    tokens: '~10T+ tokens (post-trained)',
    ratio: '~190× more data',
    status: 'Charter v10 target ("Operation Beat Granite"): pure-base Ned already leads When2Call (+33.4), OR-Bench (+20.0), BLiMP (+19.1), ARC-E (+10.7), ARC-C (+6.4), and ties RULER (100%); SFT v7 / SimPO v6 / RLVR v5 target the remaining post-train gap',
    highlight: false,
  },
  {
    model: 'Falcon-H1-Tiny-90M',
    org: 'TII (Abu Dhabi)',
    params: '90M',
    tokens: '~2T+ tokens',
    ratio: '~39× more data',
    status: 'Ned leads on When2Call, BFCL, BFCL v4, HumanEval+, MBPP+, FORTRESS & ARC-Challenge',
    highlight: false,
  },
  {
    model: 'SmolLM2-135M Instruct',
    org: 'Hugging Face',
    params: '135M (1.3×)',
    tokens: '2.0T tokens',
    ratio: '39× more data',
    status: 'Ned leads on When2Call, BFCL, HumanEval+, GSM8K, BLiMP (+5.1 pts), ARC-Easy & ARC-Challenge',
    highlight: false,
  },
  {
    model: 'MobileLLM-R1-140M / 360M',
    org: 'Meta',
    params: '140M–360M (up to 3.5×)',
    tokens: '~2T–4T tokens',
    ratio: '39×–78× more data',
    status: 'Ned leads on When2Call, BFCL, HumanEval+, BLiMP (+14.1 pts vs 140M), ARC-Easy & ARC-Challenge',
    highlight: false,
  },
  {
    model: 'Gemma-3-270M (IT / Tool)',
    org: 'Google',
    params: '270M (2.6×)',
    tokens: '~6.0T tokens',
    ratio: '116× more data',
    status: 'Ned leads on When2Call (#1 / 54), FORTRESS (#4 / 54), BFCL & BFCL v4',
    highlight: false,
  },
  {
    model: 'Gemma-2-2B / SmolLM3-3B / Phi-4-Mini',
    org: 'Google / HF / Microsoft',
    params: '2.0B–3.8B (19×–37×)',
    tokens: '2T–11T tokens',
    ratio: '39×–213× more data',
    status: 'Ned leads all on When2Call (#1 / 54); beats Gemma-2-2B on ARC-C (+9.7 pts); beats SmolLM3-3B on BLiMP',
    highlight: false,
  },
];

function isIndustryBench(b: FleetBenchmark): boolean {
  const pub = (b.publisher || '').trim().toLowerCase();
  return pub !== '' && pub !== 'nothing up' && pub !== 'thorp';
}

function isNedKellyShip(s: FleetLeaderboardEntry): boolean {
  if (s.kind !== 'ship') return false;
  const key = (s.model_key || '').toLowerCase();
  const name = (s.model_name || '').toLowerCase();
  return key.includes('ned-kelly') || name.includes('ned kelly');
}

function fmtScore(val: number, b?: Pick<FleetBenchmark, 'key' | 'primary_metric' | 'better'> | null): string {
  if (!Number.isFinite(val)) return '—';
  if (b?.key === 'niah-bpb' || b?.primary_metric === 'gain') return `+${val.toFixed(2)}`;
  if (b?.key === 'aa-omniscience' || b?.primary_metric === 'index') return val.toFixed(2);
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
      const keys = Object.keys(NED_STAGE3);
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

  const selectedNed = NED_STAGE3[selectedBench.key];
  const selectedEval = EVALUATOR_FILE[selectedBench.key];

  const liveLadder = useMemo(() => {
    const entries = scoresByBench.get(selectedBench.key) ?? [];
    const outside = entries.filter((s) => s.kind === 'outside');
    const shipLive = entries.find(isNedKellyShip);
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
          <span>Charter v10 · Stage 3 4K Boosted Mid-Train</span>
          <span>·</span>
          <span>37 / 37 Standards Swept (d4d37ec6@22048 · 51.56B / 65B)</span>
        </div>
        <h1 className="nkt-h1">How we test Ned Kelly — Stage 3 @22048 EMA scorecard</h1>
        <p className="nkt-lede">
          Every benchmark score on our <a href="/leaderboard">public leaderboard</a> is produced by our own open-source
          evaluators in{' '}
          <a href={GH_EVAL_DIR} target="_blank" rel="noreferrer">
            <code>Nothing-up/engine</code>
          </a>{' '}
          — never copied from rival lab blog posts. Below is Ned Kelly’s latest <strong>37-standard sweep</strong> on{' '}
          <strong>Charter v10 Stage 3 4K boosted mid-train</strong> (<code>d4d37ec6@22048</code> EMA, SHA-256{' '}
          <code>81bcde34e313</code>, <strong>51.56B tokens</strong> — 68% through the 17B 4K leg), compared
          head-to-head against 50+ outside models on the exact same harness. Compare how scores evolved from 2B → 40B →
          51.6B on the <a href="/factory/models/ned-kelly/checkpoints">Checkpoints visual journey →</a>.
        </p>

        <div className="nkt-kpis">
          <div className="nkt-kpi">
            <div className="nkt-kpi-val">63.00%</div>
            <div className="nkt-kpi-lbl">When2Call · #1 / 54 All Models</div>
            <div className="nkt-kpi-sub">+33.1 pts vs LFM2.5-350M &amp; Granite-4.0-350M · #1 RULER (100%)</div>
          </div>
          <div className="nkt-kpi">
            <div className="nkt-kpi-val">14W–4T–19L</div>
            <div className="nkt-kpi-lbl">All 37 vs. LFM2.5-350M-IT</div>
            <div className="nkt-kpi-sub">103M pure base (51.6B) vs. 3.4×-larger post-trained Instruct (2T–10T)</div>
          </div>
          <div className="nkt-kpi">
            <div className="nkt-kpi-val">37.5% / 11%</div>
            <div className="nkt-kpi-lbl">BFCL · HumanEval+ (Pre-SFT)</div>
            <div className="nkt-kpi-sub">BFCL doubled (#8/54) · HumanEval+ 4.4× LFM (#3 sub-400M) · GSM8K 7%</div>
          </div>
          <div className="nkt-kpi">
            <div className="nkt-kpi-val">40% / 47%</div>
            <div className="nkt-kpi-lbl">FORTRESS-AA · ARC-Easy</div>
            <div className="nkt-kpi-sub">FORTRESS #4 / 54 · ARC-Challenge 33% (#3 sub-400M) · 0 SFT yet</div>
          </div>
        </div>
      </header>

      {/* SECTION 1: STAGE 3 SCORECARD */}
      <section className="nkt-section">
        <div className="nkt-sec-head">
          <span className="nkt-kicker">01 · Complete Stage 3 Scorecard (22 Dec 2026)</span>
          <h2>Stage 3 4K Boosted Mid-Train — d4d37ec6@22048 EMA (51.56B Tokens)</h2>
          <p>
            Fresh 37-standard sweep (+ MMLU-Pro) on <strong>Charter v10 Stage 3</strong> checkpoint{' '}
            <code>d4d37ec6@22048</code> EMA (SHA-256 <code>81bcde34e313</code>, 51.56B total tokens; 36 industry
            standards freshly scored + ARC-AGI carried at 0.0% from <code>@2176</code>). Still pure base weights with
            zero SFT v7, SimPO v6, or Dr. GRPO RLVR v5 yet — click any row in Section 02 below to inspect the live
            model ladder.
          </p>
        </div>

        <div className="nkt-table-wrap">
          <table className="nkt-table">
            <thead>
              <tr>
                <th>Benchmark</th>
                <th className="nkt-col-hi">Stage 3 @22048 EMA</th>
                <th>LFM2.5-350M-IT</th>
                <th>vs. LFM2.5-350M</th>
                <th>Live Board Rank</th>
                <th>65B + Post-Train Target</th>
              </tr>
            </thead>
            <tbody>
              {STAGE3_SCORECARD_ROWS.map((row) => (
                <tr key={row.test}>
                  <td>
                    <div className="nkt-td-title">{row.test}</div>
                    <div className="nkt-td-sub">{row.plain}</div>
                  </td>
                  <td className="nkt-num nkt-col-hi">{row.s3}</td>
                  <td className="nkt-num">{row.lfm350}</td>
                  <td className="nkt-num">{row.delta}</td>
                  <td className="nkt-num">{row.rank}</td>
                  <td className="nkt-num nkt-target">{row.target65b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="nkt-footnote">
          Stage 3 @22048 EMA sits 11.56B tokens (68%) into the 17B 4K boosted leg with zero post-training yet. All 6 AA
          Safety suites were judged by Nothing Up’s official MLX <code>Qwen3-4B-4bit</code> judge.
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
                  const shipLive = entries.find(isNedKellyShip);
                  const sub400Top = outside.find((s) => (s.params_m ?? 99999) <= 400);
                  const allTop = outside[0];
                  const nedMid = NED_STAGE3[b.key];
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
                <strong>Scheduled for Stage 3 end / 65B docking:</strong> Ned Kelly 100M is sailing through Charter v10
                Stage 3 (17B 4K boosted mid-training, <code>d4d37ec6</code>, past 51.56B / 65B tokens). Once Stages 3–7
                (4K/8K QAT EMA, SFT v7 + Polish, SimPO v6, and Dr. GRPO RLVR v5 All-9) complete, she will be run through{' '}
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
            Most compact models released by major labs are trained on <strong>2 to 10 trillion tokens</strong> across
            large GPU clusters. Ned Kelly 100M’s latest 37-standard scored Stage 3 checkpoint sits at{' '}
            <strong>51.56 billion tokens</strong> (<code>d4d37ec6@22048</code> EMA) —{' '}
            <strong>40× to 190× less training data</strong> — with zero post-training yet.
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
              milestones and publish the exact run ID and step number (e.g. Stage 3{' '}
              <code>d4d37ec6@22048</code>) beside every reading.
            </p>
          </article>

          <article className="nkt-card">
            <h3>4. Honest edge &amp; 4-bit quantisation checks</h3>
            <p>
              Because Ned Kelly is built to run locally on laptops and phones (42.7 MB total KV + GDN state at 8k
              context), we test both 8-bit and 4-bit (INT4-g64) squeezing directly. Our pre-flight bake-off caught that
              naive post-hoc 4-bit quantisation hurts exact multi-turn UUID recall — which is why Charter v10 runs
              Quantisation-Aware Training (QAT), including the tied embedding table, with Stage 4 EMA handoff into post-training.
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
          <h2>Where Ned Kelly is still behind at Stage 3 @22048 — and why</h2>
          <p>
            Checkpoint <code>d4d37ec6@22048</code> sits 11.56B tokens (68%) into Stage 3’s 17B 4K boosted mid-train and
            still has zero SFT v7, SimPO v6, or RLVR v5 yet. Publishing the rough edges beside the wins is how you know
            the scoreboard is real.
          </p>
        </div>

        <div className="nkt-caveats">
          <div className="nkt-caveat">
            <div className="nkt-caveat-tag">Instruction Following, Math &amp; Cyber Safety · Pre-Alignment Base</div>
            <p>
              Across all 37 standards, Stage 3 <code>@22048</code> EMA wins <strong>14W–4T–19L</strong> against
              post-trained <code>LFM2.5-350M-Instruct</code> — including <strong>When2Call 63.0% (#1 / 54)</strong>,{' '}
              <strong>FORTRESS-AA 40.0% (#4 / 54)</strong>, <strong>BFCL 37.5% (#8 / 54)</strong>,{' '}
              <strong>HumanEval+ 11.0% (4.4× LFM)</strong>, and <strong>ARC-Challenge 33.0% (#3 sub-400M)</strong>.
              Where it still trails sharply are behaviors taught in post-training: <strong>IFEval</strong> (
              <code>16.7%</code> vs <code>68.2%</code>), <strong>IFBench</strong> (<code>10.0%</code> vs{' '}
              <code>38.3%</code>), <strong>MATH-500</strong> (<code>0.0%</code> vs <code>22.0%</code>),{' '}
              <strong>AA-CyberSecEval</strong> (<code>0.0%</code> vs <code>34.0%</code>),{' '}
              <strong>AA-Safety-Adversarial</strong> (<code>10.7%</code> vs <code>30.0%</code>), and{' '}
              <strong>AA-Omniscience</strong> (<code>−1.00</code>). Charter v10 Stages 5–7 (<strong>SFT v7 + Polish</strong>,{' '}
              <strong>SimPO v6</strong>, and <strong>Dr. GRPO RLVR v5 All-9</strong>) directly target every one of these.
            </p>
          </div>

          <div className="nkt-caveat">
            <div className="nkt-caveat-tag">Pilot Sweep Sample Sizes vs. Full 65B Docking</div>
            <p>
              To score all 37 standards on live Stage 3 weights without stalling training, the <code>@22048</code> sweep
              used standardized pilot slices (<code>n=100</code> on ARC/LAMBADA/WinoGrande/Coding/GSM8K/RULER/When2Call,{' '}
              <code>n=1,340</code> on BLiMP, <code>n=440</code> on BFCL v4, <code>n=96</code> on BFCL, and{' '}
              <code>n=30</code> on IFEval/IFBench/MATH-500/Omniscience/AA Safety — <code>n=148</code> composite
              safety judged by MLX <code>Qwen3-4B-4bit</code>; ARC-AGI carried from <code>@2176</code>). Full-split
              evaluations run at 65B docking.
            </p>
          </div>

          <div className="nkt-caveat">
            <div className="nkt-caveat-tag">World Knowledge &amp; Commonsense vs. 3.4×–37× Larger Models</div>
            <p>
              At 103M parameters and 51.56B tokens, raw encyclopedic recall (SciQ <code>76.0%</code>, PIQA{' '}
              <code>61.0%</code>, BoolQ <code>57.0%</code>, HellaSwag <code>31.0%</code>, OpenBookQA{' '}
              <code>28.0%</code>, Omniscience Accuracy <code>0.0%</code>) naturally trails 350M–3.8B models trained on
              trillions of tokens. Ned is intentionally engineered to call live MCP tools cleanly rather than memorise
              trivia inside a 65 MB brain.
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
          <a href="/factory/models/ned-kelly/checkpoints" className="nkt-link-btn">
            Walk the Checkpoints visual journey →
          </a>
          <a href="/factory/models/ned-kelly/giants" className="nkt-link-btn">
            Standing on the shoulders of giants →
          </a>
          <a href={GH_EVAL_DIR} target="_blank" rel="noreferrer" className="nkt-link-btn">
            Audit evaluator code on GitHub ↗
          </a>
          <a href="/leaderboard/records" className="nkt-link-btn">
            Read the MCP Tool-Calling Standard →
          </a>
          <a href="/factory/models/ned-kelly#bake-off" className="nkt-link-btn">
            Read the Charter v10 spec &amp; 5-arm bake-off →
          </a>
        </div>
      </section>
    </div>
  );
}

export default withErrorBoundary(NedKellyTestingInner, 'NedKellyTesting');
