import React, { useState } from 'react';
import { useApi } from '@/lib/useApi';

type DomainScore = { nll: number; ppl: number; bpb: number };
type HeldoutSet = {
  english: DomainScore;
  australian: DomainScore;
  code: DomainScore;
  mcp_tools: DomainScore;
  overall: DomainScore;
};

type ArmEval = {
  heldout_trajectory: Record<string, HeldoutSet>;
  heldout_final: HeldoutSet;
  quantization: {
    bf16: DomainScore;
    int8_per_channel: DomainScore & { delta_ppl: number; delta_bpb: number };
    int4_group64: DomainScore & { delta_ppl: number; delta_bpb: number };
  };
  niah_bpb: Record<string, number>;
  mcp_multiturn_uuid: Record<
    string,
    { n: number; nll: number; bpb: number; tok_exact: number; uuid_exact: number }
  >;
  mcp_grammar_calibration: {
    n_call: number;
    valid_json_rate: number;
    tool_name_acc: number;
    schema_req_keys_rate: number;
    balanced_tag_rate: number;
    n_abstain: number;
    abstain_restraint_rate: number;
    tc_logp_call_mean: number | null;
    tc_logp_abstain_mean: number | null;
    tc_logp_margin: number | null;
  };
  when2call: Record<string, number>;
  arc_ai2: Record<string, number>;
  blimp: Record<string, number>;
  bfcl: Record<string, number>;
  latency_and_memory: Record<
    string,
    {
      prefill_ms_median: number;
      prefill_tok_s: number;
      n_attn_layers: number;
      n_gdn_layers: number;
      kv_mb: number;
      gdn_state_mb: number;
      total_cache_mb: number;
    }
  >;
};

type ChinchillaProjection = { loss: number; ppl: number; ci95?: [number, number] };

type ArmRecord = {
  key: 'arm1' | 'arm2' | 'arm3';
  run_id: string;
  name: string;
  short: string;
  title: string;
  tagline: string;
  mixer_summary: string;
  layers_total: number;
  gdn_layers: number;
  attn_layers: number;
  pos_encoding: string;
  param_file_mb: number;
  vram_gb: number;
  tok_per_s_5090: number;
  dph_usd: number;
  color: string;
  training: {
    status: string;
    tokens_seen: number;
    steps: number;
    wall_minutes: number | null;
    est_gpu_usd: number | null;
    hardware: string | null;
    milestones: Record<string, number | null>;
    chinchilla_fit: {
      L_inf?: number;
      A?: number;
      alpha?: number;
      rmse?: number;
      alpha_ci95?: [number, number];
      L_inf_ci95?: [number, number];
      wsd_cooldown_drop?: number;
      projections_pre_cooldown?: Record<string, ChinchillaProjection>;
      projections_with_wsd?: Record<string, ChinchillaProjection>;
    };
  };
  eval_status: string;
  eval: ArmEval | null;
};

type FollowupFormat = 'text' | 'pct' | 'loss' | 'bpb';

type FollowupTable = {
  title: string;
  note?: string;
  columns: string[];
  rows: {
    label: string;
    note?: string;
    format?: FollowupFormat;
    dir?: 'high' | 'low';
    values: (number | string | null)[];
  }[];
};

/** What happened after the bake-off was decided: later arms, their interim scores, and corrections to this report. */
type Followup = {
  status: string;
  updated: string;
  headline: string;
  summary: string;
  points: string[];
  tables: FollowupTable[];
  corrections: string[];
  runs: { short: string; run_id: string }[];
};

type Experiment100mPayload = {
  screen_id: string;
  title: string;
  subtitle: string;
  date: string;
  protocol: {
    tokens_per_arm: number;
    total_tokens: number;
    steps_per_arm: number;
    batch_tokens: number;
    context_length: number;
    seed: number;
    schedule: string;
    tokeniser: string;
    tokeniser_sha: string;
    dataset_pack: string;
    gpu_class: string;
    total_gpu_usd: number;
    eval_hardware: string;
  };
  pairwise_gaps: Record<
    string,
    {
      gap_at_1k_bin: number | null;
      gap_at_12k_bin: number | null;
      log10_slope_per_decade: number;
      log_linear_crossover_B_tokens: number | null;
      chinchilla_projected_gap_pre_cooldown: Record<string, number>;
      chinchilla_projected_gap_with_wsd: Record<string, number>;
    }
  >;
  arms: ArmRecord[];
  verdict: {
    status: string;
    winner_key: string | null;
    headline: string;
    summary: string;
    reasons: string[];
  };
  followup?: Followup;
};

type SectionKey = 'all' | 'since' | 'scaling' | 'context' | 'benchmarks' | 'edge';

const SECTIONS: { id: SectionKey; label: string }[] = [
  { id: 'all', label: 'All Results' },
  { id: 'since', label: 'Arms 4 & 5' },
  { id: 'scaling', label: 'Scaling & Loss' },
  { id: 'context', label: 'Long Context & MCP' },
  { id: 'benchmarks', label: 'Benchmarks' },
  { id: 'edge', label: 'Edge & Quant' },
];

function fmt(val: number | null | undefined, digits = 2, suffix = ''): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return `${val.toFixed(digits)}${suffix}`;
}

function fmtPct(val: number | null | undefined, digits = 1): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return `${(val * 100).toFixed(digits)}%`;
}

function fmtSigned(val: number | null | undefined, digits = 3): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return `${val >= 0 ? '+' : ''}${val.toFixed(digits)}`;
}

function bestIndex(vals: (number | null | undefined)[], dir: 'high' | 'low'): number | null {
  let bestIdx: number | null = null;
  let bestVal = dir === 'high' ? -Infinity : Infinity;
  vals.forEach((v, idx) => {
    if (v === null || v === undefined || Number.isNaN(v)) return;
    if ((dir === 'high' && v > bestVal) || (dir === 'low' && v < bestVal)) {
      bestVal = v;
      bestIdx = idx;
    }
  });
  // Require at least 2 valid values so a single arm doesn't falsely highlight
  const validCount = vals.filter((v) => v !== null && v !== undefined && !Number.isNaN(v)).length;
  return validCount >= 2 ? bestIdx : null;
}

function ScalingChart({ arms }: { arms: ArmRecord[] }) {
  const milestones = [
    { key: '1k', label: '1k' },
    { key: '3k', label: '3k' },
    { key: '5k', label: '5k' },
    { key: '7k', label: '7k' },
    { key: '10k', label: '10k' },
    { key: '12k_pre_cooldown', label: '12.2k' },
    { key: '15.2k_final', label: '15.2k' },
  ];

  const W = 520;
  const H = 220;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const yMin = 2.4;
  const yMax = 3.25;

  const xPos = (idx: number) => padL + (idx / (milestones.length - 1)) * (W - padL - padR);
  const yPos = (v: number) => padT + ((yMax - v) / (yMax - yMin)) * (H - padT - padB);

  const projPoints = ['2B', '5B', '10B', '20B'];
  const yMinP = 2.24;
  const yMaxP = 2.46;
  const xPosP = (idx: number) => padL + (idx / (projPoints.length - 1)) * (W - padL - padR);
  const yPosP = (v: number) => padT + ((yMaxP - v) / (yMaxP - yMinP)) * (H - padT - padB);

  return (
    <div className="e100-chart-grid">
      <div className="e100-chart-box">
        <div className="e100-chart-title">
          Measured Training Loss · 200-step Mean (1k → 15.2k steps)
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="e100-svg" role="img" aria-label="Measured training loss trajectory across 3 arms">
          {[2.45, 2.65, 2.85, 3.05, 3.25].map((tick) => (
            <g key={tick}>
              <line x1={padL} x2={W - padR} y1={yPos(tick)} y2={yPos(tick)} stroke="rgba(201,162,74,0.12)" />
              <text x={padL - 8} y={yPos(tick) + 4} textAnchor="end" fill="#8b7a5e" fontSize="10" fontFamily="ui-monospace, monospace">
                {tick.toFixed(2)}
              </text>
            </g>
          ))}
          {milestones.map((m, i) => (
            <text
              key={m.key}
              x={xPos(i)}
              y={H - 10}
              textAnchor="middle"
              fill="#8b7a5e"
              fontSize="10"
              fontFamily="ui-monospace, monospace"
            >
              {m.label}
            </text>
          ))}
          {arms.map((arm) => {
            const pts = milestones
              .map((m, i) => {
                const v = arm.training.milestones[m.key];
                return v != null ? { x: xPos(i), y: yPos(v), v } : null;
              })
              .filter(Boolean) as { x: number; y: number; v: number }[];
            const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
            return (
              <g key={arm.key}>
                <path d={d} fill="none" stroke={arm.color} strokeWidth="2.4" />
                {pts.map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r="3" fill={arm.color} />
                ))}
              </g>
            );
          })}
        </svg>
        <div className="e100-legend">
          {arms.map((arm) => (
            <span key={arm.key} className="e100-legend-item">
              <span className="e100-dot" style={{ background: arm.color }} />
              {arm.short}
            </span>
          ))}
        </div>
      </div>

      <div className="e100-chart-box">
        <div className="e100-chart-title">
          Rough Power-Law Projection (2B → 20B tokens)
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="e100-svg" role="img" aria-label="Chinchilla scaling projections to 20B tokens">
          {[2.25, 2.30, 2.35, 2.40, 2.45].map((tick) => (
            <g key={tick}>
              <line x1={padL} x2={W - padR} y1={yPosP(tick)} y2={yPosP(tick)} stroke="rgba(201,162,74,0.12)" />
              <text x={padL - 8} y={yPosP(tick) + 4} textAnchor="end" fill="#8b7a5e" fontSize="10" fontFamily="ui-monospace, monospace">
                {tick.toFixed(2)}
              </text>
            </g>
          ))}
          {projPoints.map((lbl, i) => (
            <text
              key={lbl}
              x={xPosP(i)}
              y={H - 10}
              textAnchor="middle"
              fill="#8b7a5e"
              fontSize="10"
              fontFamily="ui-monospace, monospace"
            >
              {lbl}
            </text>
          ))}
          {arms.map((arm) => {
            const proj = arm.training.chinchilla_fit.projections_with_wsd || {};
            const pts = projPoints
              .map((k, i) => {
                const v = proj[k]?.loss;
                return v != null ? { x: xPosP(i), y: yPosP(v), v } : null;
              })
              .filter(Boolean) as { x: number; y: number; v: number }[];
            const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
            return (
              <g key={arm.key}>
                <path
                  d={d}
                  fill="none"
                  stroke={arm.color}
                  strokeWidth="2.4"
                  strokeDasharray={arm.key === 'arm3' ? '5 4' : undefined}
                />
                {pts.map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r="3.2" fill={arm.color} />
                ))}
              </g>
            );
          })}
        </svg>
        <div className="e100-legend">
          {arms.map((arm) => (
            <span key={arm.key} className="e100-legend-item">
              <span className="e100-dot" style={{ background: arm.color }} />
              {arm.short} (α={fmt(arm.training.chinchilla_fit.alpha, 3)})
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function BarRow({
  label,
  sublabel,
  arms,
  values,
  maxVal,
  formatVal,
  dir = 'high',
}: {
  label: string;
  sublabel?: string;
  arms: ArmRecord[];
  values: (number | null | undefined)[];
  maxVal: number;
  formatVal: (v: number | null | undefined) => string;
  dir?: 'high' | 'low';
}) {
  const best = bestIndex(values, dir);
  return (
    <div className="e100-bar-group">
      <div className="e100-bar-head">
        <span className="e100-bar-label">{label}</span>
        {sublabel && <span className="e100-bar-sub">{sublabel}</span>}
      </div>
      <div className="e100-bars">
        {arms.map((arm, idx) => {
          const v = values[idx];
          const pct = v != null && maxVal > 0 ? Math.max(2, Math.min(100, (v / maxVal) * 100)) : 0;
          const isBest = best === idx;
          return (
            <div key={arm.key} className="e100-bar-row">
              <span className="e100-bar-arm">{arm.short}</span>
              <div className="e100-bar-track">
                {v != null ? (
                  <div
                    className="e100-bar-fill"
                    style={{
                      width: `${pct}%`,
                      background: arm.color,
                      opacity: isBest ? 1 : 0.62,
                    }}
                  />
                ) : (
                  <div className="e100-bar-pending">scoring…</div>
                )}
              </div>
              <span className={`e100-bar-val ${isBest ? 'best' : ''}`}>{formatVal(v)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MetricRow({
  label,
  note,
  values,
  formatVal,
  dir,
}: {
  label: string;
  note?: string;
  values: (number | null | undefined)[];
  formatVal: (v: number | null | undefined) => string;
  dir?: 'high' | 'low';
}) {
  const best = dir ? bestIndex(values, dir) : null;
  return (
    <tr>
      <td>
        <div className="e100-row-label">{label}</div>
        {note && <div className="e100-row-note">{note}</div>}
      </td>
      {values.map((v, idx) => (
        <td key={idx} className={`e100-num ${best === idx ? 'e100-best' : ''}`}>
          {formatVal(v)}
        </td>
      ))}
    </tr>
  );
}

function fmtFollowup(v: number | string | null, format: FollowupFormat = 'text'): string {
  if (typeof v === 'string') return v;
  if (format === 'pct') return fmtPct(v, 1);
  return fmt(v, format === 'bpb' ? 3 : 4);
}

function FollowupSection({ followup }: { followup: Followup }) {
  return (
    <section className="e100-section" aria-labelledby="e100-since">
      <div className="e100-section-head">
        <h2 id="e100-since">{followup.headline}</h2>
        <p>{followup.summary}</p>
      </div>
      <p className="e100-since-status">
        {followup.status} · updated {followup.updated}
      </p>
      <ul className="e100-verdict-reasons">
        {followup.points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>

      {followup.tables.map((t) => (
        <React.Fragment key={t.title}>
          <h3 className="e100-subhead">{t.title}</h3>
          {t.note && <p className="e100-since-note">{t.note}</p>}
          <div className="e100-table-wrap">
            <table className="e100-table">
              <thead>
                <tr>
                  {t.columns.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.rows.map((r) => {
                  const nums = r.values.map((v) => (typeof v === 'number' ? v : null));
                  const best = r.dir ? bestIndex(nums, r.dir) : null;
                  return (
                    <tr key={r.label}>
                      <td>
                        <div className="e100-row-label">{r.label}</div>
                        {r.note && <div className="e100-row-note">{r.note}</div>}
                      </td>
                      {r.values.map((v, i) => (
                        <td key={t.columns[i + 1]} className={`e100-num ${best !== null && nums[i] === nums[best] ? 'e100-best' : ''}`}>
                          {fmtFollowup(v, r.format)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </React.Fragment>
      ))}

      <h3 className="e100-subhead">Corrections to this report</h3>
      <ul className="e100-verdict-reasons">
        {followup.corrections.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </section>
  );
}

function Experiment100mResultsView({ DATA }: { DATA: Experiment100mPayload }) {
  const [section, setSection] = useState<SectionKey>('all');
  const arms = DATA.arms;
  const show = (k: SectionKey) => section === 'all' || section === k;

  return (
    <div className="e100-root">
      {/* Hero */}
      <header className="e100-hero">
        <div className="e100-eyebrow">
          <span>THE FACTORY · PRE-FLIGHT HULL SCREEN</span>
          <span className="e100-sep">·</span>
          <span>{DATA.screen_id}</span>
          <span className="e100-sep">·</span>
          <span>{DATA.date}</span>
        </div>
        <h1 className="e100-h1">{DATA.title}</h1>
        <p className="e100-subtitle">{DATA.subtitle}</p>

        <div className="e100-proto-grid">
          <div className="e100-proto-pill">
            <span className="k">Budget</span>
            <span className="v">2.00B tok × 3 arms (6.00B total)</span>
          </div>
          <div className="e100-proto-pill">
            <span className="k">Byte Stream</span>
            <span className="v">Identical pack · seed={DATA.protocol.seed}</span>
          </div>
          <div className="e100-proto-pill">
            <span className="k">Tokeniser</span>
            <span className="v">nothingup-32k-mcp-v1 (32k)</span>
          </div>
          <div className="e100-proto-pill">
            <span className="k">Schedule</span>
            <span className="v">Slow slope · LR 0.00080 → 0.00068</span>
          </div>
          <div className="e100-proto-pill">
            <span className="k">Total GPU Spend</span>
            <span className="v">${DATA.protocol.total_gpu_usd.toFixed(2)} USD (3× RTX 5090)</span>
          </div>
        </div>
      </header>

      {/* Verdict Banner */}
      <section className={`e100-verdict ${DATA.verdict.winner_key ? 'decided' : 'pending'}`}>
        <div className="e100-verdict-kicker">
          {DATA.verdict.winner_key ? 'PRE-FLIGHT SELECTION VERDICT' : 'LIVE SCORING STATUS'}
        </div>
        <h2 className="e100-verdict-title">{DATA.verdict.headline}</h2>
        <p className="e100-verdict-body">{DATA.verdict.summary}</p>
        {DATA.verdict.reasons.length > 0 && (
          <ul className="e100-verdict-reasons">
            {DATA.verdict.reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        )}
      </section>

      {/* 3 Arm Cards */}
      <section className="e100-arm-cards" aria-label="Candidate hull architectures">
        {arms.map((arm) => {
          const isWinner = DATA.verdict.winner_key === arm.key;
          return (
            <article
              key={arm.key}
              className={`e100-arm-card ${isWinner ? 'winner' : ''}`}
              style={{ borderTopColor: arm.color }}
            >
              <div className="e100-arm-top">
                <span className="e100-arm-badge" style={{ color: arm.color, borderColor: arm.color }}>
                  {arm.short}
                </span>
                {isWinner ? (
                  <span className="e100-winner-tag">SELECTED HULL</span>
                ) : (
                  <span className={`e100-status-tag ${arm.eval_status}`}>
                    {arm.eval_status === 'complete' ? 'SCORED' : 'SCORING…'}
                  </span>
                )}
              </div>
              <h3 className="e100-arm-title">{arm.title}</h3>
              <p className="e100-arm-tagline">{arm.tagline}</p>

              <dl className="e100-arm-specs">
                <div>
                  <dt>Layers</dt>
                  <dd>
                    {arm.gdn_layers} GDN + {arm.attn_layers} Attn
                  </dd>
                </div>
                <div>
                  <dt>Positions</dt>
                  <dd>{arm.pos_encoding}</dd>
                </div>
                <div>
                  <dt>5090 Speed</dt>
                  <dd>{(arm.tok_per_s_5090 / 1000).toFixed(0)}k tok/s · {arm.vram_gb} GB</dd>
                </div>
                <div>
                  <dt>Wall / Cost</dt>
                  <dd>
                    {arm.training.wall_minutes ? `${arm.training.wall_minutes.toFixed(0)}m` : '—'} ·{' '}
                    {arm.training.est_gpu_usd ? `$${arm.training.est_gpu_usd.toFixed(2)}` : '—'}
                  </dd>
                </div>
                <div>
                  <dt>Final Train Loss</dt>
                  <dd>{fmt(arm.training.milestones['15.2k_final'], 4)}</dd>
                </div>
                <div>
                  <dt>Held-Out PPL</dt>
                  <dd>{fmt(arm.eval?.heldout_final.overall.ppl, 2)}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </section>

      {/* Section Filter Tabs */}
      <div className="e100-filter-bar" role="tablist" aria-label="Result sections">
        {SECTIONS.filter((s) => s.id !== 'since' || DATA.followup).map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={section === s.id}
            className={`e100-filter-btn ${section === s.id ? 'active' : ''}`}
            onClick={() => setSection(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {show('since') && DATA.followup && <FollowupSection followup={DATA.followup} />}

      {/* SECTION 1: SCALING & LOSS */}
      {show('scaling') && (
        <section className="e100-section">
          <div className="e100-section-head">
            <h2>1 · Training Loss & Chinchilla Scaling Curves (2B → 20B)</h2>
            <p>
              Steps 1,500 → 12,207 fitted to L(D) = L∞ + A·D⁻ᵅ, then lowered by each arm's measured loss drop over
              steps 12,208 → 15,259. That drop was first published as a cooldown gain, but no cooldown ran, so treat the
              projections as rough.
            </p>
          </div>

          <ScalingChart arms={arms} />

          <div className="e100-table-wrap">
            <table className="e100-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  {arms.map((a) => (
                    <th key={a.key} style={{ color: a.color }}>
                      {a.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <MetricRow
                  label="Step 1,000 train loss (200-step mean)"
                  values={arms.map((a) => a.training.milestones['1k'])}
                  formatVal={(v) => fmt(v, 4)}
                  dir="low"
                />
                <MetricRow
                  label="Step 12,207 train loss"
                  values={arms.map((a) => a.training.milestones['12k_pre_cooldown'])}
                  formatVal={(v) => fmt(v, 4)}
                  dir="low"
                />
                <MetricRow
                  label="Step 15,259 final train loss"
                  values={arms.map((a) => a.training.milestones['15.2k_final'])}
                  formatVal={(v) => fmt(v, 4)}
                  dir="low"
                />
                <MetricRow
                  label="Loss drop, step 12,207 → 15,259"
                  note="Ordinary training: the learning rate only eased from 0.00070 to 0.00068"
                  values={arms.map((a) => a.training.chinchilla_fit.wsd_cooldown_drop)}
                  formatVal={(v) => fmt(v, 4)}
                  dir="high"
                />
                <MetricRow
                  label="Chinchilla scaling exponent α"
                  note="Higher α = steeper loss improvement per token"
                  values={arms.map((a) => a.training.chinchilla_fit.alpha)}
                  formatVal={(v) => fmt(v, 4)}
                  dir="high"
                />
                <MetricRow
                  label="Projected loss at 5B tokens (rough)"
                  values={arms.map((a) => a.training.chinchilla_fit.projections_with_wsd?.['5B']?.loss)}
                  formatVal={(v) => fmt(v, 4)}
                  dir="low"
                />
                <MetricRow
                  label="Projected loss at 10B tokens (rough)"
                  values={arms.map((a) => a.training.chinchilla_fit.projections_with_wsd?.['10B']?.loss)}
                  formatVal={(v) => fmt(v, 4)}
                  dir="low"
                />
                <MetricRow
                  label="Projected loss at 20B tokens (rough)"
                  values={arms.map((a) => a.training.chinchilla_fit.projections_with_wsd?.['20B']?.loss)}
                  formatVal={(v) => fmt(v, 4)}
                  dir="low"
                />
              </tbody>
            </table>
          </div>

          <h3 className="e100-subhead">Unseen Held-Out Multi-Domain Perplexity Trajectory (zero training overlap)</h3>
          <div className="e100-table-wrap">
            <table className="e100-table">
              <thead>
                <tr>
                  <th>Checkpoint / Domain</th>
                  {arms.map((a) => (
                    <th key={a.key} style={{ color: a.color }}>
                      {a.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <MetricRow
                  label="step-5000 Overall PPL (~0.66B tok)"
                  values={arms.map((a) => a.eval?.heldout_trajectory['step-5000']?.overall.ppl)}
                  formatVal={(v) => fmt(v, 2)}
                  dir="low"
                />
                <MetricRow
                  label="step-10000 Overall PPL (~1.31B tok)"
                  values={arms.map((a) => a.eval?.heldout_trajectory['step-10000']?.overall.ppl)}
                  formatVal={(v) => fmt(v, 2)}
                  dir="low"
                />
                <MetricRow
                  label="step-12207 Overall PPL (~1.60B tok)"
                  values={arms.map((a) => a.eval?.heldout_trajectory['step-12207']?.overall.ppl)}
                  formatVal={(v) => fmt(v, 2)}
                  dir="low"
                />
                <MetricRow
                  label="step-15259 Final Overall PPL"
                  values={arms.map((a) => a.eval?.heldout_final.overall.ppl)}
                  formatVal={(v) => fmt(v, 2)}
                  dir="low"
                />
                <MetricRow
                  label="step-15259 Final Overall BPB"
                  values={arms.map((a) => a.eval?.heldout_final.overall.bpb)}
                  formatVal={(v) => fmt(v, 4)}
                  dir="low"
                />
                <MetricRow
                  label="Domain · General English PPL"
                  values={arms.map((a) => a.eval?.heldout_final.english.ppl)}
                  formatVal={(v) => fmt(v, 2)}
                  dir="low"
                />
                <MetricRow
                  label="Domain · Australian Civic / Legal PPL"
                  values={arms.map((a) => a.eval?.heldout_final.australian.ppl)}
                  formatVal={(v) => fmt(v, 2)}
                  dir="low"
                />
                <MetricRow
                  label="Domain · Code (Python / TS / SQL) PPL"
                  values={arms.map((a) => a.eval?.heldout_final.code.ppl)}
                  formatVal={(v) => fmt(v, 2)}
                  dir="low"
                />
                <MetricRow
                  label="Domain · Unseen MCP Tool Turns PPL"
                  values={arms.map((a) => a.eval?.heldout_final.mcp_tools.ppl)}
                  formatVal={(v) => fmt(v, 2)}
                  dir="low"
                />
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* SECTION 2: LONG CONTEXT & MULTI-TURN MCP */}
      {show('context') && (
        <section className="e100-section">
          <div className="e100-section-head">
            <h2>2 · Zero-Shot Long-Context Extrapolation (4k / 8k) & Multi-Turn MCP Recall</h2>
            <p>
              Every arm was trained strictly at 2,048 tokens. These probes test whether a hull can survive 2×–4×
              longer agentic tool chains zero-shot without losing exact UUIDs, parameters, or structured values.
            </p>
          </div>

          <div className="e100-bar-grid">
            <BarRow
              label="NIAH 2k In-Context Gain (bpb)"
              sublabel="Trained context · higher is better"
              arms={arms}
              values={arms.map((a) => a.eval?.niah_bpb['niah/gain'])}
              maxVal={3.5}
              formatVal={(v) => fmt(v, 2)}
            />
            <BarRow
              label="NIAH 4k Zero-Shot Extrapolation Gain (bpb)"
              sublabel="2× training length"
              arms={arms}
              values={arms.map((a) => a.eval?.niah_bpb['niah/extrap/4096/gain'])}
              maxVal={3.5}
              formatVal={(v) => fmt(v, 2)}
            />
            <BarRow
              label="NIAH 8k Zero-Shot Extrapolation Gain (bpb)"
              sublabel="4× training length"
              arms={arms}
              values={arms.map((a) => a.eval?.niah_bpb['niah/extrap/8192/gain'])}
              maxVal={3.5}
              formatVal={(v) => fmt(v, 2)}
            />
            <BarRow
              label="Multi-Turn MCP Exact-UUID Token Accuracy @ 2k"
              sublabel="Exact deployment UUID after distractor tool calls"
              arms={arms}
              values={arms.map((a) => a.eval?.mcp_multiturn_uuid['2048']?.tok_exact)}
              maxVal={1.0}
              formatVal={(v) => fmtPct(v, 1)}
            />
            <BarRow
              label="Multi-Turn MCP Exact-UUID Token Accuracy @ 4k"
              sublabel="Zero-shot 2× context tool chain"
              arms={arms}
              values={arms.map((a) => a.eval?.mcp_multiturn_uuid['4096']?.tok_exact)}
              maxVal={1.0}
              formatVal={(v) => fmtPct(v, 1)}
            />
            <BarRow
              label="256-Token Structured Induction Copy Exact"
              sublabel="Verbatim span repeat probe"
              arms={arms}
              values={arms.map((a) => a.eval?.niah_bpb['copying/exact'])}
              maxVal={1.0}
              formatVal={(v) => fmtPct(v, 2)}
            />
          </div>

          <div className="e100-table-wrap">
            <table className="e100-table">
              <thead>
                <tr>
                  <th>Long-Context & Recall Metric</th>
                  {arms.map((a) => (
                    <th key={a.key} style={{ color: a.color }}>
                      {a.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <MetricRow
                  label="NIAH 2k exact recall"
                  values={arms.map((a) => a.eval?.niah_bpb['niah/recall'])}
                  formatVal={(v) => fmtPct(v, 1)}
                  dir="high"
                />
                <MetricRow
                  label="NIAH 4k zero-shot exact recall"
                  values={arms.map((a) => a.eval?.niah_bpb['niah/extrap/4096/recall'])}
                  formatVal={(v) => fmtPct(v, 1)}
                  dir="high"
                />
                <MetricRow
                  label="NIAH 8k zero-shot exact recall"
                  values={arms.map((a) => a.eval?.niah_bpb['niah/extrap/8192/recall'])}
                  formatVal={(v) => fmtPct(v, 1)}
                  dir="high"
                />
                <MetricRow
                  label="MCP Multi-Turn Exact-UUID @ 2,048 tok"
                  note="Share of 6 multi-turn tool chains with 100% exact deployment UUID"
                  values={arms.map((a) => a.eval?.mcp_multiturn_uuid['2048']?.uuid_exact)}
                  formatVal={(v) => fmtPct(v, 0)}
                  dir="high"
                />
                <MetricRow
                  label="MCP Multi-Turn UUID NLL @ 4,096 tok"
                  note="Zero-shot 2× context tool chain · lower is better"
                  values={arms.map((a) => a.eval?.mcp_multiturn_uuid['4096']?.nll)}
                  formatVal={(v) => fmt(v, 3)}
                  dir="low"
                />
              </tbody>
            </table>
          </div>
          {/* Explicit clean 1k/2k/4k UUID summary strip */}
          <div className="e100-uuid-strip">
            {arms.map((a) => (
              <div key={a.key} className="e100-uuid-card">
                <div className="e100-uuid-arm" style={{ color: a.color }}>
                  {a.short} · Multi-Turn UUID NLL / Exact
                </div>
                {a.eval ? (
                  <div className="e100-uuid-vals">
                    <span>
                      <strong>1k:</strong> {fmtPct(a.eval.mcp_multiturn_uuid['1024']?.uuid_exact, 0)} exact (NLL{' '}
                      {fmt(a.eval.mcp_multiturn_uuid['1024']?.nll, 2)})
                    </span>
                    <span>
                      <strong>2k:</strong> {fmtPct(a.eval.mcp_multiturn_uuid['2048']?.uuid_exact, 0)} exact (NLL{' '}
                      {fmt(a.eval.mcp_multiturn_uuid['2048']?.nll, 2)})
                    </span>
                    <span>
                      <strong>4k:</strong> {fmtPct(a.eval.mcp_multiturn_uuid['4096']?.tok_exact, 1)} tok (NLL{' '}
                      {fmt(a.eval.mcp_multiturn_uuid['4096']?.nll, 2)})
                    </span>
                  </div>
                ) : (
                  <div className="e100-uuid-vals">Scoring…</div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 3: INDUSTRY & AGENTIC BENCHMARKS */}
      {show('benchmarks') && (
        <section className="e100-section">
          <div className="e100-section-head">
            <h2>3 · Tool-Calling, Reasoning & Linguistic Benchmarks (Base Models · Pre-SFT)</h2>
            <p>
              Zero-shot base model scores immediately after 2.00B pretraining tokens (before SFT, RLVR, or tool-calling
              post-training). Measures raw architectural aptitude for tool decisions, syntax, and abstention.
            </p>
          </div>

          <div className="e100-table-wrap">
            <table className="e100-table">
              <thead>
                <tr>
                  <th>Benchmark / Metric</th>
                  {arms.map((a) => (
                    <th key={a.key} style={{ color: a.color }}>
                      {a.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <MetricRow
                  label="BLiMP Linguistic Grammar (3,350 pairs)"
                  note="Overall accuracy across 67 minimal-pair syntax/morphology phenomena"
                  values={arms.map((a) => a.eval?.blimp['blimp/accuracy'])}
                  formatVal={(v) => fmtPct(v, 2)}
                  dir="high"
                />
                <MetricRow
                  label="BLiMP Macro Terms"
                  values={arms.map((a) => a.eval?.blimp['blimp/macro_terms'])}
                  formatVal={(v) => fmtPct(v, 2)}
                  dir="high"
                />
                <MetricRow
                  label="When2Call Normalized Accuracy (n=400)"
                  note="Deciding whether to call a tool, ask for info, or abstain"
                  values={arms.map((a) => a.eval?.when2call['when2call/acc_norm'])}
                  formatVal={(v) => fmtPct(v, 2)}
                  dir="high"
                />
                <MetricRow
                  label="When2Call Macro-F1"
                  values={arms.map((a) => a.eval?.when2call['when2call/macro_f1'])}
                  formatVal={(v) => fmtPct(v, 2)}
                  dir="high"
                />
                <MetricRow
                  label="When2Call Hallucination Rate"
                  note="Lower is better"
                  values={arms.map((a) => a.eval?.when2call['when2call/hallucination'])}
                  formatVal={(v) => fmtPct(v, 2)}
                  dir="low"
                />
                <MetricRow
                  label="BFCL Irrelevance Abstention (n=25)"
                  note="Refusing to invoke an irrelevant tool"
                  values={arms.map((a) => a.eval?.bfcl['bfcl/irrelevance/accuracy'])}
                  formatVal={(v) => fmtPct(v, 1)}
                  dir="high"
                />
                <MetricRow
                  label="BFCL Single-Turn Composite (n=100)"
                  values={arms.map((a) => a.eval?.bfcl['bfcl/single_turn'])}
                  formatVal={(v) => fmtPct(v, 1)}
                  dir="high"
                />
                <MetricRow
                  label="MCP <tool_call> Log-Prob Calibration Margin"
                  note="log P(<tool_call> | should_call) − log P(<tool_call> | should_abstain)"
                  values={arms.map((a) => a.eval?.mcp_grammar_calibration.tc_logp_margin)}
                  formatVal={(v) => fmtSigned(v, 3)}
                  dir="high"
                />
                <MetricRow
                  label="MCP Grammar · Valid JSON Rate (pre-SFT)"
                  values={arms.map((a) => a.eval?.mcp_grammar_calibration.valid_json_rate)}
                  formatVal={(v) => fmtPct(v, 0)}
                  dir="high"
                />
                <MetricRow
                  label="MCP Grammar · Abstention Restraint Rate"
                  values={arms.map((a) => a.eval?.mcp_grammar_calibration.abstain_restraint_rate)}
                  formatVal={(v) => fmtPct(v, 0)}
                  dir="high"
                />
                <MetricRow
                  label="ARC-Easy Science Reasoning (n=200)"
                  values={arms.map((a) => a.eval?.arc_ai2['arc_easy/accuracy'])}
                  formatVal={(v) => fmtPct(v, 1)}
                  dir="high"
                />
                <MetricRow
                  label="ARC-Challenge Science Reasoning (n=200)"
                  values={arms.map((a) => a.eval?.arc_ai2['arc_challenge/accuracy'])}
                  formatVal={(v) => fmtPct(v, 1)}
                  dir="high"
                />
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* SECTION 4: EDGE DEPLOYMENT & QUANTIZATION */}
      {show('edge') && (
        <section className="e100-section">
          <div className="e100-section-head">
            <h2>4 · Edge Deployment Physics (Apple Silicon MPS & INT8 / INT4 Quantization)</h2>
            <p>
              A flagship 100M MCP agent lives on laptops, phones, and local desktops. Measured Apple Silicon MPS
              prefill latency, analytical FP16 KV + GDN state memory, and weight-only quantization resilience.
            </p>
          </div>

          <div className="e100-bar-grid">
            <BarRow
              label="Total KV + Recurrent State RAM @ 8,192 Context (MB)"
              sublabel="Lower is better · FP16 cache footprint"
              arms={arms}
              values={arms.map((a) => a.eval?.latency_and_memory['8192']?.total_cache_mb)}
              maxVal={210}
              formatVal={(v) => fmt(v, 1, ' MB')}
              dir="low"
            />
            <BarRow
              label="Apple Silicon MPS Prefill Latency @ 8,192 Context (ms)"
              sublabel="Lower is better · median of 3 runs"
              arms={arms}
              values={arms.map((a) => a.eval?.latency_and_memory['8192']?.prefill_ms_median)}
              maxVal={1800}
              formatVal={(v) => fmt(v, 0, ' ms')}
              dir="low"
            />
            <BarRow
              label="INT4 Group-64 Quantization Degradation (ΔPPL)"
              sublabel="Lower is better · held-out PPL increase vs BF16"
              arms={arms}
              values={arms.map((a) => a.eval?.quantization.int4_group64.delta_ppl)}
              maxVal={2.2}
              formatVal={(v) => fmtSigned(v, 3)}
              dir="low"
            />
          </div>

          <div className="e100-table-wrap">
            <table className="e100-table">
              <thead>
                <tr>
                  <th>Edge Metric</th>
                  {arms.map((a) => (
                    <th key={a.key} style={{ color: a.color }}>
                      {a.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <MetricRow
                  label="MPS Prefill @ 512 tokens"
                  values={arms.map((a) => a.eval?.latency_and_memory['512']?.prefill_ms_median)}
                  formatVal={(v) => fmt(v, 1, ' ms')}
                  dir="low"
                />
                <MetricRow
                  label="MPS Prefill @ 2,048 tokens"
                  values={arms.map((a) => a.eval?.latency_and_memory['2048']?.prefill_ms_median)}
                  formatVal={(v) => fmt(v, 1, ' ms')}
                  dir="low"
                />
                <MetricRow
                  label="MPS Prefill @ 4,096 tokens"
                  values={arms.map((a) => a.eval?.latency_and_memory['4096']?.prefill_ms_median)}
                  formatVal={(v) => fmt(v, 1, ' ms')}
                  dir="low"
                />
                <MetricRow
                  label="MPS Prefill @ 8,192 tokens"
                  values={arms.map((a) => a.eval?.latency_and_memory['8192']?.prefill_ms_median)}
                  formatVal={(v) => fmt(v, 1, ' ms')}
                  dir="low"
                />
                <MetricRow
                  label="MPS Throughput @ 8,192 tokens"
                  values={arms.map((a) => a.eval?.latency_and_memory['8192']?.prefill_tok_s)}
                  formatVal={(v) => (v != null ? `${Math.round(v).toLocaleString()} tok/s` : '—')}
                  dir="high"
                />
                <MetricRow
                  label="KV + State RAM @ 2,048 tokens (FP16)"
                  values={arms.map((a) => a.eval?.latency_and_memory['2048']?.total_cache_mb)}
                  formatVal={(v) => fmt(v, 1, ' MB')}
                  dir="low"
                />
                <MetricRow
                  label="KV + State RAM @ 8,192 tokens (FP16)"
                  values={arms.map((a) => a.eval?.latency_and_memory['8192']?.total_cache_mb)}
                  formatVal={(v) => fmt(v, 1, ' MB')}
                  dir="low"
                />
                <MetricRow
                  label="INT8 Per-Channel Quantization ΔPPL"
                  values={arms.map((a) => a.eval?.quantization.int8_per_channel.delta_ppl)}
                  formatVal={(v) => fmtSigned(v, 3)}
                  dir="low"
                />
                <MetricRow
                  label="INT4 Group-64 Quantization ΔPPL"
                  values={arms.map((a) => a.eval?.quantization.int4_group64.delta_ppl)}
                  formatVal={(v) => fmtSigned(v, 3)}
                  dir="low"
                />
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Reproducibility & Provenance */}
      <footer className="e100-prov">
        <h3>Provenance & Reproducibility</h3>
        <div className="e100-prov-grid">
          {arms.map((a) => (
            <div key={a.key} className="e100-prov-item">
              <div className="e100-prov-arm" style={{ color: a.color }}>
                {a.short}
              </div>
              <code>run_id: {a.run_id}</code>
              <code>checkpoints: step-5000, 10000, 12207, 15000, 15259</code>
            </div>
          ))}
          {DATA.followup?.runs.map((r) => (
            <div key={r.run_id} className="e100-prov-item">
              <div className="e100-prov-arm">{r.short}</div>
              <code>run_id: {r.run_id}</code>
            </div>
          ))}
        </div>
        <div className="e100-prov-meta">
          <span>Tokeniser SHA: <code>{DATA.protocol.tokeniser_sha}</code></span>
          <span>Pack: <code>{DATA.protocol.dataset_pack}</code></span>
          <span>Eval harness: {DATA.protocol.eval_hardware}</span>
        </div>
        <div className="e100-actions">
          <a href="/factory/scratch" className="e100-btn primary">
            Configure Flagship 100M Pretrain →
          </a>
          <a href="/factory/scratch#screen" className="e100-btn">
            Run your own bake-off →
          </a>
        </div>
      </footer>
    </div>
  );
}

export default function Experiment100mResults() {
  const { data } = useApi<Experiment100mPayload>('/api/charter-screen/screen-20261215-mcp100m', 300000);
  if (!data) return <div className="e100-root">Loading the 100M Pre-Flight Hull Screen…</div>;
  return <Experiment100mResultsView DATA={data} />;
}
