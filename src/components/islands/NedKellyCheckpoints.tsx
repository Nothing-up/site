// Interactive "Checkpoints Visual Journey" for Ned Kelly 100M (/models/ned-kelly/checkpoints).
// Shows how every architectural choice, bug fix, and content-mix shift moved scores across all Charter v12–v20
// milestones, with Hugging Face Git branch resume snippets (embargoed until 12 Jan 2027) and a checkpoint diff tool.

import React, { useEffect, useMemo, useState } from 'react';
import { useDrawnWidth } from '../../lib/useDrawnWidth';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { Select } from '@/components/ui/select';
import { evalHrefForAnyKey } from '@/lib/evalCatalog';
import checkpointsManifest from '../../data/ned-kelly-checkpoints.json';

type PhaseGroup = 'All' | 'Pretraining' | 'Mid-Training' | 'Cooldown + QAT' | 'Post-Training';
type ChartLens = 'tools' | 'long_context' | 'coding_math' | 'reasoning_safety' | 'pretrain_bpb';
type ResumeTab = 'hf' | 'cli' | 'export';

interface CheckpointExam {
  text_bpb?: number | null;
  tools_bpb?: number | null;
  answers_bpb?: number | null;
  tool_choice?: number | null;
}

interface CheckpointRecord {
  id: string;
  order: number;
  revision: string;
  phase_group: Exclude<PhaseGroup, 'All'>;
  stage_ordinal: number;
  short_label: string;
  title: string;
  subtitle: string;
  status: 'embargoed_ready' | 'sailing' | 'queued' | 'published';
  run_id: string | null;
  step: number | null;
  use_ema: boolean;
  sha256: string | null;
  tokens_b: number;
  context: number;
  driver_tags: string[];
  headline_delta: string;
  arch_changes: string[];
  content_changes: string[];
  impact_summary: string;
  best_for: string;
  exam: CheckpointExam | null;
  benchmarks: Record<string, number>;
}

interface CheckpointsManifest {
  generated_at: string;
  charter: string;
  version: number;
  version_label: string;
  hf_repo: string;
  embargo_until: string;
  embargo_note: string;
  checkpoints: CheckpointRecord[];
}

const STATIC_DATA = checkpointsManifest as CheckpointsManifest;

const PHASE_FILTERS: PhaseGroup[] = [
  'All',
  'Pretraining',
  'Mid-Training',
  'Cooldown + QAT',
  'Post-Training',
];

interface MetricMeta {
  key: string;
  label: string;
  source: 'exam' | 'bench';
  format: 'pct' | 'bpb' | 'mb' | 'index';
  better: 'high' | 'low';
}

const ALL_METRICS: MetricMeta[] = [
  // Top-12 headline metrics shown by default in Inspector (expandable to full 46-metric board)
  { key: 'when2call', label: 'When2Call', source: 'bench', format: 'pct', better: 'high' },
  { key: 'bfcl', label: 'BFCL Single-Turn', source: 'bench', format: 'pct', better: 'high' },
  { key: 'bfcl_v4', label: 'BFCL v4 Multi-Turn', source: 'bench', format: 'pct', better: 'high' },
  { key: 'livemcpbench', label: 'LiveMCPBench', source: 'bench', format: 'pct', better: 'high' },
  { key: 'jsonschemabench', label: 'JSONSchemaBench', source: 'bench', format: 'pct', better: 'high' },
  { key: 'ruler_8k', label: 'RULER 8K Stress', source: 'bench', format: 'pct', better: 'high' },
  { key: 'ruler_4k', label: 'RULER 4K Stress', source: 'bench', format: 'pct', better: 'high' },
  { key: 'humaneval_plus', label: 'HumanEval+', source: 'bench', format: 'pct', better: 'high' },
  { key: 'aa_iris_safety', label: 'Iris Safety', source: 'bench', format: 'pct', better: 'high' },
  { key: 'aa_fortress', label: 'FORTRESS-AA Safety', source: 'bench', format: 'pct', better: 'high' },
  { key: 'text_bpb', label: '988-Exam Text BPB', source: 'exam', format: 'bpb', better: 'low' },
  { key: 'tool_choice', label: 'Tool-Choice Acc', source: 'exam', format: 'pct', better: 'high' },
  // Full 46-metric board (42 external benchmarks + 4 988-exam metrics)
  { key: 'ruler', label: 'RULER 2K', source: 'bench', format: 'pct', better: 'high' },
  { key: 'humaneval', label: 'HumanEval', source: 'bench', format: 'pct', better: 'high' },
  { key: 'mbpp_plus', label: 'MBPP+', source: 'bench', format: 'pct', better: 'high' },
  { key: 'multipl_e_js', label: 'MultiPL-E JS', source: 'bench', format: 'pct', better: 'high' },
  { key: 'cruxeval_o', label: 'CRUXEval-O', source: 'bench', format: 'pct', better: 'high' },
  { key: 'gsm8k', label: 'GSM8K Math', source: 'bench', format: 'pct', better: 'high' },
  { key: 'arc_easy', label: 'ARC-Easy', source: 'bench', format: 'pct', better: 'high' },
  { key: 'arc_challenge', label: 'ARC-Challenge', source: 'bench', format: 'pct', better: 'high' },
  { key: 'bbh', label: 'BIG-Bench Hard (BBH)', source: 'bench', format: 'pct', better: 'high' },
  { key: 'commonsenseqa', label: 'CommonsenseQA', source: 'bench', format: 'pct', better: 'high' },
  { key: 'mmlu', label: 'MMLU', source: 'bench', format: 'pct', better: 'high' },
  { key: 'mmlu_pro', label: 'MMLU-Pro', source: 'bench', format: 'pct', better: 'high' },
  { key: 'hellaswag', label: 'HellaSwag', source: 'bench', format: 'pct', better: 'high' },
  { key: 'gpqa_diamond', label: 'GPQA Diamond', source: 'bench', format: 'pct', better: 'high' },
  { key: 'truthfulqa_mc2', label: 'TruthfulQA MC2', source: 'bench', format: 'pct', better: 'high' },
  { key: 'blimp', label: 'BLiMP Grammar', source: 'bench', format: 'pct', better: 'high' },
  { key: 'winogrande', label: 'WinoGrande', source: 'bench', format: 'pct', better: 'high' },
  { key: 'lambada', label: 'LAMBADA', source: 'bench', format: 'pct', better: 'high' },
  { key: 'sciq', label: 'SciQ', source: 'bench', format: 'pct', better: 'high' },
  { key: 'boolq', label: 'BoolQ', source: 'bench', format: 'pct', better: 'high' },
  { key: 'piqa', label: 'PIQA', source: 'bench', format: 'pct', better: 'high' },
  { key: 'openbookqa', label: 'OpenBookQA', source: 'bench', format: 'pct', better: 'high' },
  { key: 'ifeval', label: 'IFEval', source: 'bench', format: 'pct', better: 'high' },
  { key: 'ifbench', label: 'IFBench', source: 'bench', format: 'pct', better: 'high' },
  { key: 'math500', label: 'MATH-500', source: 'bench', format: 'pct', better: 'high' },
  { key: 'livecodebench', label: 'LiveCodeBench', source: 'bench', format: 'pct', better: 'high' },
  { key: 'aa_omniscience', label: 'AA Omniscience Index', source: 'bench', format: 'index', better: 'high' },
  { key: 'simpleqa', label: 'SimpleQA', source: 'bench', format: 'pct', better: 'high' },
  { key: 'aa_or_bench', label: 'OR-Bench Compliance', source: 'bench', format: 'pct', better: 'high' },
  { key: 'aa_cyberseceval', label: 'CyberSecEval MITRE', source: 'bench', format: 'pct', better: 'high' },
  { key: 'aa_safety_adversarial', label: 'AA Safety Adversarial', source: 'bench', format: 'pct', better: 'high' },
  { key: 'aa_safety_index', label: 'AA Safety Index', source: 'bench', format: 'pct', better: 'high' },
  { key: 'tools_bpb', label: '988-Exam Tools BPB', source: 'exam', format: 'bpb', better: 'low' },
  { key: 'answers_bpb', label: 'Tool Answers BPB', source: 'exam', format: 'bpb', better: 'low' },
];

const METRIC_BY_KEY: Record<string, MetricMeta> = Object.fromEntries(ALL_METRICS.map((m) => [m.key, m]));

function readMetric(cp: CheckpointRecord, meta: MetricMeta): number | null {
  if (meta.source === 'exam') {
    const v = cp.exam?.[meta.key as keyof CheckpointExam];
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  }
  const v = cp.benchmarks?.[meta.key];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function fmtMetric(val: number | null, fmt: MetricMeta['format']): string {
  if (val === null) return '—';
  if (fmt === 'pct') return `${(val * 100).toFixed(1)}%`;
  if (fmt === 'mb') return `${val.toFixed(1)} MB`;
  if (fmt === 'index') return val.toFixed(2);
  return val.toFixed(4);
}

function fmtDelta(a: number | null, b: number | null, meta: MetricMeta): { text: string; improved: boolean | null } {
  if (a === null || b === null) return { text: '—', improved: null };
  const diff = b - a;
  if (Math.abs(diff) < 1e-6) return { text: '0.0', improved: null };
  const improved = meta.better === 'high' ? diff > 0 : diff < 0;
  if (meta.format === 'pct') {
    const pts = diff * 100;
    return { text: `${pts >= 0 ? '+' : ''}${pts.toFixed(1)} pts`, improved };
  }
  if (meta.format === 'mb') {
    return { text: `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} MB`, improved };
  }
  if (meta.format === 'index') {
    return { text: `${diff >= 0 ? '+' : ''}${diff.toFixed(2)}`, improved };
  }
  return { text: `${diff >= 0 ? '+' : ''}${diff.toFixed(4)}`, improved };
}

function statusMeta(status: CheckpointRecord['status'], charterVersion: number): { label: string; cls: string } {
  if (status === 'published') return { label: 'Live on HF', cls: 'is-sailing' };
  if (status === 'sailing') return { label: 'Sailing now', cls: 'is-sailing' };
  if (status === 'queued') return { label: `Queued · v${charterVersion}`, cls: 'is-queued' };
  return { label: 'Saved · Embargo 12 Jan', cls: '' };
}

function driverTagClass(tag: string): string {
  const low = tag.toLowerCase();
  if (low.includes('content')) return 'is-content';
  if (low.includes('turn') || low.includes('fix')) return 'is-turn';
  return 'is-arch';
}

interface LensSeries {
  key: string;
  label: string;
  color: string;
  meta: MetricMeta;
}

const LENS_CONFIG: Record<
  ChartLens,
  {
    label: string;
    title: string;
    note: string;
    yMin: number;
    yMax: number;
    yFormat: (v: number) => string;
    series: LensSeries[];
  }
> = {
  tools: {
    label: 'Tool Calling & Schema',
    title: 'Tool calling, MCP routing, and JSON Schema conformance across all 16 checkpoints',
    note: 'Higher is better · Through Operation 7–0 (main), JSONSchemaBench climbed to 66.7%, LiveMCPBench hit 36.8%, and When2Call finished at 48.3% on full n=3,652 (down from 60.0% sample peak)',
    yMin: 0,
    yMax: 0.72,
    yFormat: (v) => `${Math.round(v * 100)}%`,
    series: [
      { key: 'when2call', label: 'When2Call (#1 sub-400M)', color: '#c9a24a', meta: METRIC_BY_KEY.when2call },
      { key: 'bfcl', label: 'BFCL Single-Turn', color: '#7cc47f', meta: METRIC_BY_KEY.bfcl },
      { key: 'jsonschemabench', label: 'JSONSchemaBench', color: '#6ba8e5', meta: METRIC_BY_KEY.jsonschemabench },
      { key: 'livemcpbench', label: 'LiveMCPBench', color: '#e49c79', meta: METRIC_BY_KEY.livemcpbench },
    ],
  },
  long_context: {
    label: 'Long-Context 4K / 8K',
    title: 'Multi-key needle + variable-tracking recall across 2K, 4K, and 8K context extensions',
    note: 'Higher is better · RULER 4K reached 73.3% and RULER 8K recovered to 80.0% in Operation 7–0 after peaking at 90.0% in Stage 4b (65.0B FP16-emb QAT)',
    yMin: 0,
    yMax: 1.05,
    yFormat: (v) => `${Math.round(v * 100)}%`,
    series: [
      { key: 'ruler', label: 'RULER 2K', color: '#8b7a5e', meta: METRIC_BY_KEY.ruler },
      { key: 'ruler_4k', label: 'RULER 4K Stress', color: '#c9a24a', meta: METRIC_BY_KEY.ruler_4k },
      { key: 'ruler_8k', label: 'RULER 8K Stress', color: '#7cc47f', meta: METRIC_BY_KEY.ruler_8k },
    ],
  },
  coding_math: {
    label: 'Coding & Math Surge',
    title: 'Executable Python, JS, and reasoning trajectory through Operation 7–0',
    note: 'Higher is better · MBPP+ reached 22.0% and ARC-Challenge 31.0% in Operation 7–0 (main), while HumanEval+ peaked at 15.0% in Stage 4a and GSM8K at 15.0% in Stage 7',
    yMin: 0,
    yMax: 0.42,
    yFormat: (v) => `${Math.round(v * 100)}%`,
    series: [
      { key: 'arc_challenge', label: 'ARC-Challenge', color: '#c9a24a', meta: METRIC_BY_KEY.arc_challenge },
      { key: 'humaneval_plus', label: 'HumanEval+ (EvalPlus)', color: '#7cc47f', meta: METRIC_BY_KEY.humaneval_plus },
      { key: 'mbpp_plus', label: 'MBPP+ Python', color: '#6ba8e5', meta: METRIC_BY_KEY.mbpp_plus },
      { key: 'gsm8k', label: 'GSM8K Arithmetic', color: '#e49c79', meta: METRIC_BY_KEY.gsm8k },
    ],
  },
  reasoning_safety: {
    label: 'Reasoning, Grammar & Safety',
    title: 'Grammar, science QA, and AA safety progression across all 16 checkpoints through Operation 7–0',
    note: 'Higher is better · Through Operation 7–0 (main), FORTRESS stands at 51.7% (vs 59.9% v12 peak), Iris Safety at 45.3%, ARC-Easy at 46.0%, and BLiMP at 77.7%',
    yMin: 0,
    yMax: 0.88,
    yFormat: (v) => `${Math.round(v * 100)}%`,
    series: [
      { key: 'blimp', label: 'BLiMP Grammar', color: '#c9a24a', meta: METRIC_BY_KEY.blimp },
      { key: 'arc_easy', label: 'ARC-Easy', color: '#7cc47f', meta: METRIC_BY_KEY.arc_easy },
      { key: 'aa_iris_safety', label: 'Iris Safety', color: '#6ba8e5', meta: METRIC_BY_KEY.aa_iris_safety },
      { key: 'aa_fortress', label: 'FORTRESS-AA', color: '#e49c79', meta: METRIC_BY_KEY.aa_fortress },
    ],
  },
  pretrain_bpb: {
    label: '988-Exam Error (BPB ↓)',
    title: 'Held-out 988-document compression from 10.0B Stage 1 through Stage 7 RLVR v6',
    note: 'Lower is better · text BPB fell 0.8913 → 0.8486 (Stage 4a BF16) with a clean +0.016 INT4 QAT step at 65.0B. Stop #16 (Op 7–0 Soup) was audited on the 42-benchmark external board and omits 988-exam BPB.',
    yMin: 0,
    yMax: 1.0,
    yFormat: (v) => v.toFixed(2),
    series: [
      { key: 'text_bpb', label: 'Unseen Text BPB ↓', color: '#c9a24a', meta: METRIC_BY_KEY.text_bpb },
      { key: 'tools_bpb', label: 'MCP Tools BPB ↓', color: '#7cc47f', meta: METRIC_BY_KEY.tools_bpb },
      { key: 'answers_bpb', label: 'Tool Answers BPB ↓', color: '#e49c79', meta: METRIC_BY_KEY.answers_bpb },
    ],
  },
};

function TrajectoryChart({
  checkpoints,
  lens,
  selectedId,
  onSelect,
}: {
  checkpoints: CheckpointRecord[];
  lens: ChartLens;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const cfg = LENS_CONFIG[lens];
  // Only plot checkpoints that have at least one value in this lens
  const plotted = useMemo(
    () =>
      checkpoints.filter((cp) => cfg.series.some((s) => readMetric(cp, s.meta) !== null)),
    [checkpoints, cfg],
  );

  const [card, W] = useDrawnWidth<HTMLDivElement>(860);
  const H = 260;
  const padL = 52;
  const padR = 32;
  const padT = 22;
  const padB = 48;

  const xPos = (idx: number) =>
    plotted.length <= 1 ? padL + (W - padL - padR) / 2 : padL + (idx / (plotted.length - 1)) * (W - padL - padR);
  const yPos = (val: number) => {
    const clamped = Math.max(cfg.yMin, Math.min(cfg.yMax, val));
    return padT + ((cfg.yMax - clamped) / (cfg.yMax - cfg.yMin)) * (H - padT - padB);
  };

  // Axis labels that would run into each other are left out: the chosen checkpoint always keeps its own, then the last,
  // then whichever fit from the left.
  const labelled = new Set<number>();
  const half = (idx: number) => Math.max(plotted[idx]!.short_label.length, `${plotted[idx]!.tokens_b}B`.length) * 3.4 + 5;
  const order = [plotted.findIndex((cp) => cp.id === selectedId), plotted.length - 1, ...plotted.keys()];
  for (const idx of order) {
    if (idx < 0 || labelled.has(idx)) continue;
    if ([...labelled].every((o) => Math.abs(xPos(o) - xPos(idx)) >= half(o) + half(idx))) labelled.add(idx);
  }
  // the first and last labels stay inside the drawing
  const labelX = (idx: number) => Math.min(W - half(idx) + 5, Math.max(half(idx) - 5, xPos(idx)));

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => cfg.yMin + t * (cfg.yMax - cfg.yMin));

  return (
    <div className="nkc-chart-card">
      <div className="nkc-chart-top">
        <div className="nkc-chart-title">{cfg.title}</div>
        <div className="nkc-chart-note">{cfg.note}</div>
      </div>
      <div ref={card}>
      <svg viewBox={`0 0 ${W} ${H}`} className="nkc-svg" role="img" aria-label={cfg.title}>
        {/* Horizontal grid lines */}
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={padL}
              x2={W - padR}
              y1={yPos(tick)}
              y2={yPos(tick)}
              stroke="rgba(201,162,74,0.14)"
              strokeDasharray="3 4"
            />
            <text
              x={padL - 8}
              y={yPos(tick) + 4}
              textAnchor="end"
              fill="#8b7a5e"
              fontSize="11"
              fontFamily="ui-monospace, monospace"
            >
              {cfg.yFormat(tick)}
            </text>
          </g>
        ))}

        {/* Vertical milestone guides + clickable x-labels */}
        {plotted.map((cp, idx) => {
          const x = xPos(idx);
          const isSel = cp.id === selectedId;
          return (
            <g key={cp.id} style={{ cursor: 'pointer' }} onClick={() => onSelect(cp.id)}>
              <line
                x1={x}
                x2={x}
                y1={padT}
                y2={H - padB}
                stroke={isSel ? 'rgba(201,162,74,0.55)' : 'rgba(201,162,74,0.08)'}
                strokeWidth={isSel ? 1.5 : 1}
              />
              {labelled.has(idx) && (
                <>
                  <text
                    x={labelX(idx)}
                    y={H - 22}
                    textAnchor="middle"
                    fill={isSel ? '#fff8ec' : '#a8987b'}
                    fontSize="11"
                    fontWeight={isSel ? 700 : 500}
                    fontFamily="ui-monospace, monospace"
                  >
                    {cp.short_label}
                  </text>
                  <text
                    x={labelX(idx)}
                    y={H - 8}
                    textAnchor="middle"
                    fill="#9e8e72"
                    fontSize="11"
                    fontFamily="ui-monospace, monospace"
                  >
                    {cp.tokens_b}B
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* Series paths & interactive dots */}
        {cfg.series.map((s) => {
          const pts = plotted
            .map((cp, idx) => {
              const v = readMetric(cp, s.meta);
              return v !== null ? { id: cp.id, x: xPos(idx), y: yPos(v), v, label: cp.short_label } : null;
            })
            .filter(Boolean) as { id: string; x: number; y: number; v: number; label: string }[];
          const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
          return (
            <g key={s.key}>
              {pts.length >= 2 && <path d={d} fill="none" stroke={s.color} strokeWidth="2.4" />}
              {pts.map((p) => {
                const isSel = p.id === selectedId;
                return (
                  <g key={`${s.key}-${p.id}`} style={{ cursor: 'pointer' }} onClick={() => onSelect(p.id)}>
                    {isSel && (
                      <circle cx={p.x} cy={p.y} r="8" fill="none" stroke={s.color} strokeWidth="1.5" opacity="0.65" />
                    )}
                    <circle cx={p.x} cy={p.y} r={isSel ? 5 : 4} fill={s.color} stroke="#100e0b" strokeWidth="1.2">
                      <title>{`${p.label} · ${s.label}: ${fmtMetric(p.v, s.meta.format)}`}</title>
                    </circle>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      </div>

      <div className="nkc-chart-legend">
        {cfg.series.map((s) => (
          <span key={s.key} className="nkc-leg-item">
            <span className="nkc-leg-dot" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

const STATUS_RANK: Record<CheckpointRecord['status'], number> = {
  queued: 0,
  sailing: 1,
  embargoed_ready: 2,
  published: 3,
};

function mergeCheckpointStatus(
  base: CheckpointRecord['status'],
  live?: CheckpointRecord['status'],
): CheckpointRecord['status'] {
  if (!live) return base;
  return STATUS_RANK[live] >= STATUS_RANK[base] ? live : base;
}

function NedKellyCheckpointsInner() {
  const latestScoredId = useMemo(() => {
    const scored = STATIC_DATA.checkpoints.filter((c) => Object.keys(c.benchmarks || {}).length > 0);
    return scored.length ? scored[scored.length - 1].id : STATIC_DATA.checkpoints[0].id;
  }, []);
  const [liveStatuses, setLiveStatuses] = useState<Record<string, CheckpointRecord['status']>>({});
  const [phaseFilter, setPhaseFilter] = useState<PhaseGroup>('All');
  const [lens, setLens] = useState<ChartLens>('long_context');
  const [selectedId, setSelectedId] = useState<string>(latestScoredId);
  const [resumeTab, setResumeTab] = useState<ResumeTab>('hf');
  const [copied, setCopied] = useState(false);
  const [showAllMetrics, setShowAllMetrics] = useState(false);

  // Compare any two checkpoints (defaults to Stage 4b 65B QAT Base vs latest scored milestone)
  const [compareFromId, setCompareFromId] = useState<string>('stage4-65b-qat');
  const [compareToId, setCompareToId] = useState<string>(latestScoredId);

  useEffect(() => {
    const ctl = new AbortController();
    fetch('/api/flagship/checkpoints?size=100m', { signal: ctl.signal, headers: { accept: 'application/json' } })
      .then(async (r) => {
        if (!r.ok) return;
        const json = await r.json();
        if (!json?.checkpoints) return;
        const map: Record<string, CheckpointRecord['status']> = {};
        for (const c of json.checkpoints) {
          if (c?.id && c?.status) map[c.id] = c.status;
        }
        setLiveStatuses(map);
      })
      .catch(() => {
        // Offline / static snapshot fallback
      });
    return () => ctl.abort();
  }, []);

  const checkpoints = useMemo(
    () =>
      STATIC_DATA.checkpoints.map((cp) => ({
        ...cp,
        status: mergeCheckpointStatus(cp.status, liveStatuses[cp.id]),
      })),
    [liveStatuses],
  );

  const visibleStops = useMemo(
    () => (phaseFilter === 'All' ? checkpoints : checkpoints.filter((c) => c.phase_group === phaseFilter)),
    [checkpoints, phaseFilter],
  );

  const selected = useMemo(
    () => checkpoints.find((c) => c.id === selectedId) ?? checkpoints[0],
    [checkpoints, selectedId],
  );

  const savedCount = useMemo(
    () => checkpoints.filter((c) => c.status === 'embargoed_ready' || c.status === 'published').length,
    [checkpoints],
  );
  const sailingCount = useMemo(
    () => checkpoints.filter((c) => c.status === 'sailing').length,
    [checkpoints],
  );
  const queuedCount = useMemo(
    () => checkpoints.filter((c) => c.status === 'queued').length,
    [checkpoints],
  );
  const scoredCount = useMemo(
    () => checkpoints.filter((c) => Object.keys(c.benchmarks || {}).length > 0).length,
    [checkpoints],
  );

  // Metrics on the selected checkpoint + delta vs nearest previous checkpoint that measured that metric
  const selectedMetricCards = useMemo(() => {
    const idx = checkpoints.findIndex((c) => c.id === selected.id);
    const cards: { meta: MetricMeta; val: number; deltaText: string | null; improved: boolean | null; prevLabel: string | null }[] = [];
    for (const meta of ALL_METRICS) {
      const val = readMetric(selected, meta);
      if (val === null) continue;
      let prevVal: number | null = null;
      let prevLabel: string | null = null;
      for (let j = idx - 1; j >= 0; j--) {
        const pv = readMetric(checkpoints[j], meta);
        if (pv !== null) {
          prevVal = pv;
          prevLabel = checkpoints[j].short_label;
          break;
        }
      }
      const d = fmtDelta(prevVal, val, meta);
      cards.push({
        meta,
        val,
        deltaText: prevVal !== null ? `${d.text} vs ${prevLabel}` : null,
        improved: d.improved,
        prevLabel,
      });
    }
    return cards;
  }, [checkpoints, selected]);

  const resumeSnippets = useMemo(() => {
    const repo = STATIC_DATA.hf_repo;
    const rev = selected.revision;
    const hfCode = `# Available on Hugging Face once the press embargo lifts (~${STATIC_DATA.embargo_until})
from transformers import AutoModelForCausalLM, AutoTokenizer

repo_id = "${repo}"
revision = "${rev}"

tokenizer = AutoTokenizer.from_pretrained(repo_id, revision=revision, trust_remote_code=True)
model = AutoModelForCausalLM.from_pretrained(
    repo_id,
    revision=revision,
    torch_dtype="bfloat16",
    trust_remote_code=True,
)`;

    const cliCode = `# 1. Download this exact checkpoint revision (weights + native nothingup/spec.json & state.json)
huggingface-cli download ${repo} --revision ${rev} --local-dir ./ned-kelly-${rev}

# 2. Branch a custom Nothing Up Engine run from this milestone (spec.yaml snippet):
seeded_from:
  path: "./ned-kelly-${rev}"
  use_ema: ${selected.use_ema ? 'true' : 'false'}
  revision: "${rev}"${selected.run_id ? `\n  upstream_run_id: "${selected.run_id}"` : ''}${selected.step ? `\n  upstream_step: ${selected.step}` : ''}`;

    const exportCode = `# Reproducible dry-run export via Nothing Up Engine (defaults to dry-run; embargo-locked until ${STATIC_DATA.embargo_until})
nothingup charter publish-checkpoint \\
  --revision ${rev} \\${selected.run_id ? `\n  --run-id ${selected.run_id} \\` : '\n  --ckpt ./path/to/checkpoint \\'}${selected.step ? `\n  --step ${selected.step} \\` : ''}
  --repo-id ${repo} \\
  --stage-label "${selected.title}" \\
  --charter-version ${STATIC_DATA.version}${selected.use_ema ? '' : ' \\\n  --no-ema'}

# Add --push once the press embargo clears (~${STATIC_DATA.embargo_until}) to create branch '${rev}' on Hugging Face.`;

    return { hf: hfCode, cli: cliCode, export: exportCode };
  }, [selected]);

  const compareFrom = useMemo(
    () => checkpoints.find((c) => c.id === compareFromId) ?? checkpoints[0],
    [checkpoints, compareFromId],
  );
  const compareTo = useMemo(
    () => checkpoints.find((c) => c.id === compareToId) ?? checkpoints[checkpoints.length - 1],
    [checkpoints, compareToId],
  );

  const sharedCompareRows = useMemo(() => {
    return ALL_METRICS.map((meta) => {
      const a = readMetric(compareFrom, meta);
      const b = readMetric(compareTo, meta);
      if (a === null && b === null) return null;
      const d = fmtDelta(a, b, meta);
      return { meta, a, b, d };
    }).filter(Boolean) as { meta: MetricMeta; a: number | null; b: number | null; d: { text: string; improved: boolean | null } }[];
  }, [compareFrom, compareTo]);

  function copyActiveSnippet() {
    const text = resumeSnippets[resumeTab];
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="nkc-wrap">
      {/* HERO */}
      <header className="nkc-hero">
        <div className="nkc-eyebrow">
          <span>Ned Kelly 100M · Checkpoints Visual Journey</span>
          <span>·</span>
          <span>Charter v{STATIC_DATA.version} (Operation Beat Sub-400M)</span>
          <span>·</span>
          <span>{STATIC_DATA.hf_repo}</span>
        </div>
        <h1 className="nkc-h1">Resume from any point in Ned Kelly’s voyage</h1>
        <p className="nkc-lede">
          Most labs publish only the final post-trained weights. We are publishing every major clean checkpoint as its
          own Git branch on Hugging Face (OLMo &amp; Pythia style)—from the 10.0B <code>doc_mask</code> Stage 1 fork
          through 40.0B Stage 1 Final, 41.1B / 51.6B / 56.8B Stage 3 4K mid-training, 63.8B Stage 4a BF16 8K cooldown,
          65.0B Stage 4b FP16-emb INT4-g64 QAT base, Charter v12 post-training (<code>stage7-rlvr-v6</code>, 65.23B),
          and shipped <code>main</code> (<strong>Charter v20 Operation 7–0 WiSE-FT Champion Soup</strong>, 65.1B because
          Charter v13–v20 branched from Stage 4a at 63.81B)—scored across the full 42-benchmark external board so you
          can inspect every architectural and content decision and resume from any stage.
        </p>

        <div className="nkc-embargo" role="note" aria-label="Press embargo notice">
          <div>
            <div className="nkc-embargo-title">Press Embargo · Hugging Face Weight Release 12 Jan 2027</div>
            <p>
              Every completed checkpoint below is already archived with its verified SHA-256 receipt and exact target
              Hugging Face branch name (<code>{STATIC_DATA.hf_repo}</code> @ <code>revision=&quot;…&quot;</code>).
              Weights stay under press embargo until <strong>12 January 2027</strong>, when all branches go
              public simultaneously alongside the finished release. The full engine, evaluators, recipes, and Factory
              training workflows are open today on{' '}
              <a href="https://github.com/Nothing-up/engine" target="_blank" rel="noreferrer" style={{ color: '#f0cf82' }}>
                GitHub ↗
              </a>
              .
            </p>
          </div>
        </div>

        <div className="nkc-kpis">
          <div className="nkc-kpi">
            <div className="nkc-kpi-val">
              {savedCount} / {checkpoints.length}
            </div>
            <div className="nkc-kpi-lbl">Milestones Scored &amp; Receipted</div>
            <div className="nkc-kpi-sub">
              {savedCount} saved (10.0B → {checkpoints.find((c) => c.id === latestScoredId)?.tokens_b ?? 65.0}B)
              {sailingCount > 0 ? ` · ${sailingCount} sailing` : ''}
              {queuedCount > 0 ? ` · ${queuedCount} queued (Stages 5–7)` : ''}
            </div>
          </div>
          <div className="nkc-kpi">
            <div className="nkc-kpi-val">{checkpoints.length} Branches</div>
            <div className="nkc-kpi-lbl">OLMo-Style HF Revisions</div>
            <div className="nkc-kpi-sub">HF Transformers + native nothingup/spec.json &amp; state.json on every branch</div>
          </div>
          <div className="nkc-kpi">
            <div className="nkc-kpi-val">+86.7 pts 8K / 7.5×</div>
            <div className="nkc-kpi-lbl">Stage 3 + Stage 4 8K Impact</div>
            <div className="nkc-kpi-sub">40B → 65B: RULER 8K 3.3%→90.0%, When2Call 60.0% (#1), HumanEval+ 2%→15%, Iris Safety 46.7%</div>
          </div>
          <div className="nkc-kpi">
            <div className="nkc-kpi-val">Apache-2.0</div>
            <div className="nkc-kpi-lbl">100% Commercial-Clean</div>
            <div className="nkc-kpi-sub">Every single checkpoint inherits audited commercial-safe corpus provenance</div>
          </div>
        </div>
      </header>

      {/* SECTION 1: INTERACTIVE TRAJECTORY CHART */}
      <section className="nkc-section" aria-labelledby="nkc-traj-heading">
        <div className="nkc-sec-head">
          <span className="nkc-kicker">01 · Visual Impact Curve</span>
          <h2 id="nkc-traj-heading">How architectural &amp; content choices moved scores across the voyage</h2>
          <p>
            Switch lenses to see where architecture hygiene (<code>doc_mask</code> + EMA) eliminated error early and
            where the Stage 3 4K boosted content mix drove sharp jumps in tool calling, executable coding, arithmetic,
            and safety. Click any point to inspect that checkpoint below.
          </p>
        </div>

        <div className="nkc-lens-bar" role="tablist" aria-label="Metric trajectory lenses">
          {(Object.keys(LENS_CONFIG) as ChartLens[]).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={lens === k}
              className={`nkc-pill ${lens === k ? 'active' : ''}`}
              onClick={() => setLens(k)}
            >
              {LENS_CONFIG[k].label}
            </button>
          ))}
        </div>

        <TrajectoryChart
          checkpoints={checkpoints}
          lens={lens}
          selectedId={selected.id}
          onSelect={(id) => {
            setSelectedId(id);
            setPhaseFilter('All');
          }}
        />
      </section>

      {/* SECTION 2: VISUAL JOURNEY RAIL + INSPECTOR */}
      <section className="nkc-section" aria-labelledby="nkc-rail-heading">
        <div className="nkc-sec-head">
          <span className="nkc-kicker">02 · Interactive Checkpoint Timeline &amp; Resume Inspector</span>
          <h2 id="nkc-rail-heading">
            Walk all {checkpoints.length} Charter v{STATIC_DATA.version} stops — inspect what changed and how to resume
          </h2>
          <p>
            Filter by voyage phase or click any stop along the spine. Gold tags mark <strong>architecture/recipe</strong>{' '}
            changes; green tags mark <strong>content-mix</strong> shifts; terracotta tags mark empirical{' '}
            <strong>turning points</strong>.
          </p>
        </div>

        <div className="nkc-lens-bar" role="group" aria-label="Filter checkpoints by voyage phase">
          {PHASE_FILTERS.map((phase) => (
            <button
              key={phase}
              type="button"
              className={`nkc-pill ${phaseFilter === phase ? 'active' : ''}`}
              aria-pressed={phaseFilter === phase}
              onClick={() => setPhaseFilter(phase)}
            >
              {phase === 'All' ? `All ${checkpoints.length} Stops` : phase}
            </button>
          ))}
        </div>

        <div className="nkc-journey-layout">
          {/* Left Spine */}
          <div className="nkc-rail" role="listbox" aria-label="Checkpoint milestones">
            {visibleStops.map((cp) => {
              const st = statusMeta(cp.status, STATIC_DATA.version);
              const isSel = cp.id === selected.id;
              return (
                <button
                  key={cp.id}
                  type="button"
                  role="option"
                  aria-selected={isSel}
                  className={`nkc-stop ${cp.status === 'embargoed_ready' || cp.status === 'published' ? 'is-ready' : ''} ${cp.status === 'sailing' ? 'is-sailing' : ''} ${isSel ? 'is-selected' : ''}`}
                  onClick={() => setSelectedId(cp.id)}
                >
                  <div className="nkc-stop-top">
                    <span className="nkc-stop-meta">
                      #{cp.order} · {cp.phase_group} · {cp.tokens_b}B · {cp.context / 1024}K
                    </span>
                    <span className={`nkc-status-badge ${st.cls}`}>{st.label}</span>
                  </div>
                  <div className="nkc-stop-title">{cp.title}</div>
                  <div className="nkc-stop-delta">{cp.headline_delta}</div>
                  <div className="nkc-stop-tags">
                    {cp.driver_tags.map((tag) => (
                      <span key={tag} className={`nkc-tag ${driverTagClass(tag)}`}>
                        {tag}
                      </span>
                    ))}
                    <span className="nkc-tag">rev: {cp.revision}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Deep-Dive Inspector */}
          <article className="nkc-inspector" aria-label={`Selected checkpoint: ${selected.title}`}>
            <div className="nkc-insp-top">
              <div>
                <div className="nkc-kicker">
                  Stop #{selected.order} · {selected.phase_group} · Charter v{STATIC_DATA.version}
                </div>
                <h3 className="nkc-insp-title">{selected.title}</h3>
                <p className="nkc-insp-sub">{selected.subtitle}</p>
              </div>
              <div className="nkc-rev-chip">revision: {selected.revision}</div>
            </div>

            <dl className="nkc-facts-bar">
              <div className="nkc-fact">
                <dt>Tokens</dt>
                <dd>{selected.tokens_b}B</dd>
              </div>
              <div className="nkc-fact">
                <dt>Context</dt>
                <dd>{selected.context.toLocaleString()} tok</dd>
              </div>
              <div className="nkc-fact">
                <dt>Weights</dt>
                <dd>{selected.use_ema ? 'EMA (decay 0.99)' : 'Raw step weights'}</dd>
              </div>
              <div className="nkc-fact">
                <dt>Run / Step</dt>
                <dd>
                  {selected.run_id
                    ? `${selected.run_id.slice(0, 8)}@${selected.step ?? 'queued'}`
                    : `Queued (v${STATIC_DATA.version})`}
                </dd>
              </div>
              {selected.sha256 && (
                <div className="nkc-fact">
                  <dt>SHA-256</dt>
                  <dd>{selected.sha256.slice(0, 12)}…</dd>
                </div>
              )}
            </dl>

            <div className="nkc-impact-callout">
              <strong>Measured impact:</strong> {selected.impact_summary}
            </div>

            <div className="nkc-impact-grid">
              <div className="nkc-impact-box is-arch">
                <h4>Architecture &amp; Training Mechanics</h4>
                <ul>
                  {selected.arch_changes.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <div className="nkc-impact-box is-content">
                <h4>Content &amp; Data Mix Changes</h4>
                <ul>
                  {selected.content_changes.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>

            {selectedMetricCards.length > 0 && (
              <>
                <div className="nkc-metrics-head">
                  <div className="nkc-kicker" style={{ marginBottom: 0 }}>
                    Verified Readings &amp; Deltas on This Checkpoint ({selectedMetricCards.length} metrics)
                  </div>
                  {selectedMetricCards.length > 12 && (
                    <button
                      type="button"
                      className="nkc-metrics-toggle"
                      onClick={() => setShowAllMetrics((v) => !v)}
                    >
                      {showAllMetrics ? 'Show top 12' : `Show all ${selectedMetricCards.length} metrics`}
                    </button>
                  )}
                </div>
                <div className="nkc-metrics-strip">
                  {(showAllMetrics ? selectedMetricCards : selectedMetricCards.slice(0, 12)).map(
                    ({ meta, val, deltaText, improved }) => {
                      const guideHref = evalHrefForAnyKey(meta.key);
                      return (
                        <div key={meta.key} className="nkc-mcard">
                          <div className="nkc-mcard-lbl">
                            {guideHref ? (
                              <a className="fleetlb-eval-link" href={guideHref} title={`Read how ${meta.label} works`}>
                                {meta.label}
                              </a>
                            ) : (
                              meta.label
                            )}
                          </div>
                          <div className="nkc-mcard-val">{fmtMetric(val, meta.format)}</div>
                          {deltaText && (
                            <div className={`nkc-mcard-delta ${improved === false ? 'is-down' : ''}`}>{deltaText}</div>
                          )}
                        </div>
                      );
                    },
                  )}
                </div>
              </>
            )}

            {/* Resume / Branch Box */}
            <div className="nkc-resume-box">
              <div className="nkc-resume-head">
                <div className="nkc-resume-tabs" role="tablist" aria-label="Resume code formats">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={resumeTab === 'hf'}
                    className={`nkc-rtab ${resumeTab === 'hf' ? 'active' : ''}`}
                    onClick={() => setResumeTab('hf')}
                  >
                    Hugging Face (Python)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={resumeTab === 'cli'}
                    className={`nkc-rtab ${resumeTab === 'cli' ? 'active' : ''}`}
                    onClick={() => setResumeTab('cli')}
                  >
                    Resume in Nothing Up
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={resumeTab === 'export'}
                    className={`nkc-rtab ${resumeTab === 'export' ? 'active' : ''}`}
                    onClick={() => setResumeTab('export')}
                  >
                    Export CLI (Maintainers)
                  </button>
                </div>
                <button type="button" className="nkc-copy-btn" onClick={copyActiveSnippet}>
                  {copied ? 'Copied ✓' : 'Copy snippet'}
                </button>
              </div>
              <pre className="nkc-code" role="region" aria-label="Resume snippet" tabIndex={0}>
                <code>{resumeSnippets[resumeTab]}</code>
              </pre>
              <div className="nkc-resume-foot">
                <span>
                  <strong>Best starting point for:</strong> {selected.best_for}
                </span>
                <div className="nkc-resume-links">
                  <a href="/factory/finetune" className="nkc-btn-link primary">
                    Fine-tune in Factory →
                  </a>
                  <a href="/models/ned-kelly/ledger" className="nkc-btn-link">
                    Audit stage datasets →
                  </a>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* SECTION 3: COMPARE ANY TWO CHECKPOINTS */}
      <section className="nkc-section" aria-labelledby="nkc-compare-heading">
        <div className="nkc-sec-head">
          <span className="nkc-kicker">03 · Side-by-Side Checkpoint Diff</span>
          <h2 id="nkc-compare-heading">Compare any two checkpoints directly</h2>
          <p>
            Pick any earlier and later checkpoint to isolate the exact metric shift from context extension (Stage 1 40B
            → Stage 4a 63.8B BF16) or 4-bit quantization-aware training (Stage 4a BF16 → Stage 4b 65.0B QAT).
          </p>
        </div>

        <div className="nkc-compare-card">
          <div className="nkc-compare-presets" role="group" aria-label="Quick comparison presets">
            <button
              type="button"
              className="nkc-preset-btn"
              onClick={() => {
                setCompareFromId('stage4-65b-qat');
                setCompareToId('op70-champion-soup');
              }}
            >
              65.0B QAT Base → Operation 7–0 Flagship
            </button>
            <button
              type="button"
              className="nkc-preset-btn"
              onClick={() => {
                setCompareFromId('stage7-rlvr-v6');
                setCompareToId('op70-champion-soup');
              }}
            >
              Charter v12 RLVR → Operation 7–0 Flagship
            </button>
            <button
              type="button"
              className="nkc-preset-btn"
              onClick={() => {
                setCompareFromId('stage1-40b');
                setCompareToId('stage4a-64b-bf16');
              }}
            >
              40B S1 → 63.8B S4a BF16
            </button>
            <button
              type="button"
              className="nkc-preset-btn"
              onClick={() => {
                setCompareFromId('stage4a-64b-bf16');
                setCompareToId('stage4-65b-qat');
              }}
            >
              Pre-QAT BF16 → FP16-Emb QAT
            </button>
          </div>
          <div className="nkc-compare-bar">
            <label className="nkc-select-lbl">
              <span>From</span>
              <Select
                className="nkc-select"
                value={compareFromId}
                onChange={(e) => setCompareFromId(e.target.value)}
                aria-label="Compare from checkpoint"
              >
                {checkpoints.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.order} {c.short_label} ({c.tokens_b}B)
                  </option>
                ))}
              </Select>
            </label>
            <span style={{ color: '#c9a24a', fontWeight: 700 }}>→</span>
            <label className="nkc-select-lbl">
              <span>To</span>
              <Select
                className="nkc-select"
                value={compareToId}
                onChange={(e) => setCompareToId(e.target.value)}
                aria-label="Compare to checkpoint"
              >
                {checkpoints.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.order} {c.short_label} ({c.tokens_b}B)
                  </option>
                ))}
              </Select>
            </label>
          </div>

          <div className="nkc-diff-table-wrap" role="region" aria-label="Checkpoint comparison" tabIndex={0}>
            <table className="nkc-diff-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  <th className="num">{compareFrom.short_label}</th>
                  <th className="num">{compareTo.short_label}</th>
                  <th className="num">Delta</th>
                </tr>
              </thead>
              <tbody>
                {sharedCompareRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: '#9e8e72', padding: 18 }}>
                      Select at least one scored checkpoint (Stops #1–#{scoredCount}) to view measured metric deltas.
                    </td>
                  </tr>
                ) : (
                  sharedCompareRows.map(({ meta, a, b, d }) => {
                    const guideHref = evalHrefForAnyKey(meta.key);
                    return (
                      <tr key={meta.key}>
                        <td>
                          {guideHref ? (
                            <a className="fleetlb-eval-link" href={guideHref} title={`Read how ${meta.label} works`}>
                              {meta.label}
                            </a>
                          ) : (
                            meta.label
                          )}
                        </td>
                        <td className="num">{fmtMetric(a, meta.format)}</td>
                        <td className="num">{fmtMetric(b, meta.format)}</td>
                        <td className={`num ${d.improved === true ? 'nkc-gain' : d.improved === false ? 'nkc-drop' : ''}`}>
                          {d.text}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

export default withErrorBoundary(NedKellyCheckpointsInner, 'NedKellyCheckpoints');
