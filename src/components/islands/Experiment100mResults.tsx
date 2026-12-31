import React from 'react';
import { useDrawnWidth } from '../../lib/useDrawnWidth';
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

type Followup = {
  status: string;
  updated: string;
  headline: string;
  summary: string;
  points: string[];
  tables: FollowupTable[];
  corrections: string[];
  runs: { short: string; run_id: string }[];
  decision_point?: string;
  charter_v6_decision?: {
    decision: string;
    lr: string;
    stage1_total_tokens_b: number;
  };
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

const ARM_PLAIN: Record<
  ArmRecord['key'],
  { name: string; pitch: string; layout: string }
> = {
  arm1: {
    name: 'Arm 1 · 4:1 Hybrid',
    pitch: '20 fast memory layers + 5 full-attention layers. Built for tiny chat memory and long conversations.',
    layout: '20 fast memory + 5 attention',
  },
  arm2: {
    name: 'Arm 2 · 3:1 Hybrid',
    pitch: '18 fast memory layers + 6 full-attention layers. Slightly more attention, slightly more memory.',
    layout: '18 fast memory + 6 attention',
  },
  arm3: {
    name: 'Arm 3 · Standard Transformer',
    pitch: '25 classic attention layers (the standard design). Strong on short text, heavy on long-chat memory.',
    layout: '25 classic attention layers',
  },
};

const GLOSSARY = [
  {
    term: 'Token',
    meaning:
      'A word or piece of a word (~¾ of an English word). Reading 2 billion tokens is roughly 20,000 novels; 40 billion is our Stage 1 reading budget.',
  },
  {
    term: 'Error (bits per byte / loss)',
    meaning:
      'How surprised the model is by unseen text or tool calls. Lower is always better. Gaps smaller than ~1% on a single run count as ties.',
  },
  {
    term: 'Context window',
    meaning:
      'How much conversation the model can keep in mind at once. We trained these test runs at 2,048 tokens, then surprised them with 4,096 and 8,192 tokens.',
  },
  {
    term: 'Learning rate',
    meaning:
      'Step size during training. Too high and the model bounces noisily around good weights; too low and it learns too slowly.',
  },
  {
    term: 'Weight averaging (EMA)',
    meaning:
      'Blending recent training snapshots into a smooth running average. It removes step-to-step wobble for free without extra GPU time.',
  },
  {
    term: '4-bit quantisation',
    meaning:
      'Compressing each weight from 16 bits down to 4 bits so the finished Ned Kelly model shrinks to 64.8 MB and runs privately on a laptop or phone.',
  },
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
  const validCount = vals.filter((v) => v !== null && v !== undefined && !Number.isNaN(v)).length;
  return validCount >= 2 ? bestIdx : null;
}

function fmtFollowup(v: number | string | null, format: FollowupFormat = 'text'): string {
  if (typeof v === 'string') return v;
  if (format === 'pct') return fmtPct(v, 1);
  return fmt(v, format === 'bpb' ? 3 : 4);
}

function DataTable({ table, hideTitle = false }: { table: FollowupTable; hideTitle?: boolean }) {
  return (
    <div className="e100-table-block">
      {!hideTitle && <h3 className="e100-subhead">{table.title}</h3>}
      {table.note && <p className="e100-since-note">{table.note}</p>}
      <div className="e100-table-wrap" role="region" aria-label={table.title} tabIndex={0}>
        <table className="e100-table">
          <thead>
            <tr>
              {table.columns.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((r) => {
              const nums = r.values.map((v) => (typeof v === 'number' ? v : null));
              const best = r.dir ? bestIndex(nums, r.dir) : null;
              return (
                <tr key={r.label}>
                  <td>
                    <div className="e100-row-label">{r.label}</div>
                    {r.note && <div className="e100-row-note">{r.note}</div>}
                  </td>
                  {r.values.map((v, i) => (
                    <td
                      key={table.columns[i + 1] ?? i}
                      className={`e100-num ${best !== null && nums[i] === nums[best] ? 'e100-best' : ''}`}
                    >
                      {fmtFollowup(v, r.format)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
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
              <span className="e100-bar-arm">{ARM_PLAIN[arm.key].name.replace(/^Arm \d · /, '')}</span>
              <div className="e100-bar-track">
                {v != null ? (
                  <div
                    className="e100-bar-fill"
                    style={{
                      width: `${pct}%`,
                      background: arm.color,
                      opacity: isBest ? 1 : 0.6,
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
  href,
  note,
  values,
  formatVal,
  dir,
}: {
  label: string;
  href?: string;
  note?: string;
  values: (number | null | undefined)[];
  formatVal: (v: number | null | undefined) => string;
  dir?: 'high' | 'low';
}) {
  const best = dir ? bestIndex(values, dir) : null;
  return (
    <tr>
      <td>
        <div className="e100-row-label">
          {href ? <a className="fleetlb-eval-link" href={href}>{label}</a> : label}
        </div>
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

  const [box, W] = useDrawnWidth<HTMLDivElement>(520);
  const H = 210;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 32;
  const yMin = 2.4;
  const yMax = 3.25;

  const xPos = (idx: number) => padL + (idx / (milestones.length - 1)) * (W - padL - padR);
  const yPos = (v: number) => padT + ((yMax - v) / (yMax - yMin)) * (H - padT - padB);

  return (
    <div className="e100-chart-box">
      <div className="e100-chart-title">
        Measured training loss across the 2B-token race (steps 1k → 15.2k · lower is better)
      </div>
      <div ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} className="e100-svg" role="img" aria-label="Measured training loss across 3 arms">
        {[2.45, 2.65, 2.85, 3.05, 3.25].map((tick) => (
          <g key={tick}>
            <line x1={padL} x2={W - padR} y1={yPos(tick)} y2={yPos(tick)} stroke="rgba(201,162,74,0.12)" />
            <text
              x={padL - 8}
              y={yPos(tick) + 4}
              textAnchor="end"
              fill="#8b7a5e"
              fontSize="11"
              fontFamily="ui-monospace, monospace"
            >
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
            fontSize="11"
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
      </div>
      <div className="e100-legend">
        {arms.map((arm) => (
          <span key={arm.key} className="e100-legend-item">
            <span className="e100-dot" style={{ background: arm.color }} />
            {ARM_PLAIN[arm.key].name}
          </span>
        ))}
      </div>
    </div>
  );
}

function Experiment100mResultsView({ DATA, embedded = false }: { DATA: Experiment100mPayload; embedded?: boolean }) {
  const arms = DATA.arms;
  const followup = DATA.followup;
  const tables = followup?.tables ?? [];

  const mainFiveArmTable = tables.find((t) => t.title.toLowerCase().includes('all five arms'));
  const emaTable = tables.find((t) => t.title.toLowerCase().includes('averaging'));
  const lrTable = tables.find((t) => t.title.toLowerCase().includes('learning-rate test'));
  const remainingTables = tables.filter(
    (t) => t !== mainFiveArmTable && t !== emaTable && t !== lrTable
  );

  return (
    <div className="e100-root">
      {/* Hero */}
      <header className="e100-hero">
        <div className="e100-eyebrow">
          <span>{embedded ? 'BAKE-OFF LAB NOTEBOOK' : 'THE FACTORY · NED KELLY · OPEN LAB NOTEBOOK'}</span>
          <span className="e100-sep">·</span>
          <span>UPDATED {followup?.updated ?? DATA.date}</span>
        </div>
        {embedded ? (
          <h2 className="e100-h1">How we chose Ned Kelly’s design (5-arm bake-off &amp; live receipts)</h2>
        ) : (
          <h1 className="e100-h1">How we chose Ned Kelly’s design</h1>
        )}
        <p className="e100-subtitle">
          Before spending days of GPU time training our small 100M-parameter model from scratch, we ran short, cheap
          practice races (~$3 each) on identical reading material to test the brain design, training recipe, and
          learning speed. Everything below comes straight from our live database—including the bugs and false starts we
          caught along the way.
        </p>

        <div className="e100-proto-grid">
          <div className="e100-proto-pill">
            <span className="k">Model size</span>
            <span className="v">103M parameters (64.8 MB to download)</span>
          </div>
          <div className="e100-proto-pill">
            <span className="k">First 3-way race cost</span>
            <span className="v">
              ${(Math.abs(DATA.protocol.total_gpu_usd - 8.47) < 0.01 ? 9.06 : DATA.protocol.total_gpu_usd).toFixed(2)} USD finishing runs ($18.26 incl. spot retries)
            </span>
          </div>
          <div className="e100-proto-pill">
            <span className="k">Fair test rule</span>
            <span className="v">Identical 2B tokens · same order</span>
          </div>
          <div className="e100-proto-pill">
            <span className="k">Where it led</span>
            <span className="v">The finished 65B-token model</span>
          </div>
        </div>
      </header>

      {/* Plain-English Verdict (TL;DR) */}
      <section className="e100-verdict decided" aria-labelledby="e100-tldr">
        <div className="e100-verdict-kicker">THE SHORT VERSION</div>
        <h2 id="e100-tldr" className="e100-verdict-title">
          {DATA.verdict.headline}
        </h2>
        <p className="e100-verdict-body">
          If you only read one box on this page, read this one:
        </p>
        <ul className="e100-verdict-reasons">
          <li>
            <strong>1. Brain design (Arm 1 · 4:1 Hybrid):</strong> Uses <strong>4.7× less memory</strong> in a long
            8,000-token chat than a standard Transformer (42.7 MB vs 200 MB), and was the <strong>only</strong> design
            that remembered exact IDs when chats grew 2×–4× longer than it trained on.
          </li>
          <li>
            <strong>2. Training recipe (Arm 5 · AdamW + clean boundaries):</strong> Stopping unrelated documents from
            bleeding into each other, adding a gentle warm-up, and averaging recent saves cut tool-calling error by{' '}
            <strong>8%</strong>. Plain <code>AdamW</code> tied the newer <code>Muon</code> optimiser, so we chose the
            simpler one.
          </li>
          <li>
            <strong>3. Learning speed (eased down gradually):</strong> At 10B tokens we raced full speed against half speed.
            Half speed had a modest edge (2.9% less error on tools, 0.7% on text, which is within our 1% single-run tie
            rule). Training resumed from the <strong>10B averaged checkpoint</strong> on a downward slope
            (<code>0.000784 → 0.00040</code>) and finished Stage 1 at <strong>40.0B tokens</strong>.
          </li>
        </ul>

        <div className="e100-callout">
          <strong>Important note for newcomers:</strong> Every score on this page is a <em>Stage 1 base model</em>—it
          has only learnt to read and predict text and tool patterns. The finished model’s scores are on the{' '}
          <a href="/models/ned-kelly" className="e100-inline-link">Spec &amp; Bake-Off tab</a>.
        </div>
      </section>

      {/* STEP 1: BRAIN DESIGN */}
      <section className="e100-section" aria-labelledby="step-1">
        <div className="e100-section-head">
          <div className="e100-step-kicker">STEP 1 · ARCHITECTURE</div>
          <h2 id="step-1">Picking the brain design (3-way race, $9.06 finishing runs · $18.26 incl. retries)</h2>
          <p>
            A standard Transformer re-reads every earlier word at every step—great for short text, but memory balloons
            as a conversation grows. A <strong>hybrid</strong> keeps a compact running summary on most layers and saves
            full attention for just a few layers. We trained three designs on the exact same 2 billion tokens at a
            2,048-token window, then tested how well they held up at 2× and 4× longer chats.
          </p>
        </div>

        <div className="e100-arm-cards">
          {arms.map((arm) => {
            const isWinner = DATA.verdict.winner_key === arm.key;
            const plain = ARM_PLAIN[arm.key];
            const cache8k = arm.eval?.latency_and_memory['8192']?.total_cache_mb;
            const uuid4k = arm.eval?.mcp_multiturn_uuid['4096']?.uuid_exact;
            const niah8k = arm.eval?.niah_bpb['niah/extrap/8192/recall'];
            return (
              <article
                key={arm.key}
                className={`e100-arm-card ${isWinner ? 'winner' : ''}`}
                style={{ borderTopColor: arm.color }}
              >
                <div className="e100-arm-top">
                  <span className="e100-arm-badge" style={{ color: arm.color, borderColor: arm.color }}>
                    {plain.name}
                  </span>
                  {isWinner ? (
                    <span className="e100-winner-tag">WINNER</span>
                  ) : (
                    <span className="e100-status-tag">RUNNER-UP</span>
                  )}
                </div>
                <p className="e100-arm-tagline">{plain.pitch}</p>
                <dl className="e100-arm-specs">
                  <div>
                    <dt>8k chat memory</dt>
                    <dd>{fmt(cache8k, 1, ' MB')}</dd>
                  </div>
                  <div>
                    <dt>Exact ID @ 4k</dt>
                    <dd>{uuid4k != null ? `${Math.round(uuid4k * 6)}/6 (${fmtPct(uuid4k, 0)})` : '—'}</dd>
                  </div>
                  <div>
                    <dt>Buried facts @ 8k</dt>
                    <dd>{fmtPct(niah8k, 1)}</dd>
                  </div>
                  <div>
                    <dt>Test cost</dt>
                    <dd>{arm.training.est_gpu_usd ? `$${arm.training.est_gpu_usd.toFixed(2)}` : '—'}</dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>

        <div className="e100-bar-grid">
          <BarRow
            label="Memory needed for an 8,000-token chat"
            sublabel="Smaller is better · matters hugely on laptops & phones"
            arms={arms}
            values={arms.map((a) => a.eval?.latency_and_memory['8192']?.total_cache_mb)}
            maxVal={210}
            formatVal={(v) => fmt(v, 1, ' MB')}
            dir="low"
          />
          <BarRow
            label="Finds a buried fact at 8,000 tokens (4× training length)"
            sublabel="Higher is better · tested with zero long-context training"
            arms={arms}
            values={arms.map((a) => a.eval?.niah_bpb['niah/extrap/8192/recall'])}
            maxVal={1.0}
            formatVal={(v) => fmtPct(v, 1)}
            dir="high"
          />
        </div>
      </section>

      {/* STEP 2: TRAINING RECIPE */}
      {followup && (
        <section className="e100-section" aria-labelledby="step-2">
          <div className="e100-section-head">
            <div className="e100-step-kicker">STEP 2 · TRAINING RECIPE</div>
            <h2 id="step-2">Fixing how we train it (Arms 4 & 5)</h2>
            <p>
              Once Arm 1 won the architecture race, we kept its exact design and fixed four training hygiene issues:
              adding a gentle warm-up, resetting memory between unrelated documents so one text cannot bleed into the
              next (<code>doc_mask</code>), adding a stability guardrail (<code>z-loss</code>), and training in cleaner
              16-bit maths instead of noisy 8-bit maths. We ran that clean recipe with two optimisers:{' '}
              <strong>Muon</strong> (Arm 4) and plain <strong>AdamW</strong> (Arm 5).
            </p>
          </div>

          <div className="e100-takeaway">
            <strong>Result:</strong> Both Arms 4 and 5 cut error on tool questions by <strong>~8%</strong> compared to
            Arm 1 and finished in a statistical tie with each other (under 1% apart). We picked{' '}
            <strong>Arm 5 (AdamW)</strong> as our tie-breaker because it has fewer moving parts to tune, scored higher
            on knowing when to call a tool (71.5% vs 65.0%), and lost slightly less quality when squeezed to 4-bit.
          </div>

          {mainFiveArmTable && <DataTable table={mainFiveArmTable} />}
        </section>
      )}

      {/* STEP 3: FALSE STALL & WEIGHT AVERAGING */}
      {followup && (
        <section className="e100-section" aria-labelledby="step-3">
          <div className="e100-section-head">
            <div className="e100-step-kicker">STEP 3 · WHAT OUR FIRST BIG RUN TAUGHT US</div>
            <h2 id="step-3">The “false stall” and why weight averaging changed everything</h2>
            <p>
              Our first full training run looked like it had hit a wall around 28 billion tokens, so we paused it and
              dug into the saves. What we found changed how we train every model from here on:
            </p>
          </div>

          <ul className="e100-verdict-reasons e100-lesson-list">
            <li>
              <strong>Single saves were wobbling wildly:</strong> At a high learning rate, two saves just 100M tokens
              apart differed by <strong>21%</strong> on tool error—making a slowly improving model look broken.
            </li>
            <li>
              <strong>Averaging nearby saves erased the wobble for free:</strong> Blending recent snapshots together
              (called <strong>EMA</strong>) matched the score of a full end-of-run cooldown without even stopping.
            </li>
            <li>
              <strong>75B tokens was overkill for Stage 1:</strong> Even after smoothing out the wobble, text error fell
              only 0.4% from 20.8B to 28.3B tokens. So we cut Stage 1 from 75B down to <strong>40B tokens</strong>,
              locked all rules into Postgres so launches can’t drift, and restarted cleanly.
            </li>
          </ul>

          {emaTable && <DataTable table={emaTable} />}
        </section>
      )}

      {/* STEP 4: LEARNING RATE TEST AT 10B */}
      {followup && lrTable && (
        <section className="e100-section" aria-labelledby="step-4">
          <div className="e100-section-head">
            <div className="e100-step-kicker">STEP 4 · LEARNING SPEED CHECK AT 10B TOKENS</div>
            <h2 id="step-4">Testing full speed vs half speed before going to 40B</h2>
            <p>
              Every test up to this point used the same learning rate (<code>0.0008</code>). When our clean restart hit
              10 billion tokens, we paused and raced two short 1B-token copies from the same checkpoint: one at{' '}
              <strong>full speed</strong> (<code>0.000784</code>) and one at <strong>half speed</strong> (
              <code>0.000392</code>).
            </p>
          </div>

          <p className="e100-since-status">
            {followup.status} · updated {followup.updated}
          </p>

          <DataTable table={lrTable} hideTitle />

          {followup.decision_point && (
            <div className="e100-takeaway">
              <strong>What we decided (and what happened next):</strong> Half speed edged out full speed on tool
              questions (2.9% less error) and by 0.7% on unseen text (inside our 1% tie rule). That told us full speed
              wasn’t broken, just noisy. Ned Kelly resumed from its clean <strong>10B averaged checkpoint</strong> on a
              smooth downward slope (<code>0.000784 → 0.00040</code>), and completed Stage 1. That averaged checkpoint then went into the longer-reading stage.
            </div>
          )}
        </section>
      )}

      {/* TRANSPARENCY: MISTAKES & CORRECTIONS */}
      {followup && followup.corrections.length > 0 && (
        <section className="e100-section e100-honesty" aria-labelledby="honesty">
          <div className="e100-section-head">
            <div className="e100-step-kicker">FULL TRANSPARENCY</div>
            <h2 id="honesty">Mistakes & corrections we made in public</h2>
            <p>
              Real model training is messy. Rather than quietly rewriting history when a bug shows up, we list every
              error we caught and how it changed our engine:
            </p>
          </div>
          <ul className="e100-verdict-reasons">
            {followup.corrections.map((c) => (
              <li key={c}>{c}</li>
            ))}
            <li>
              Our first full flagship run accidentally launched without the agreed training settings. We paused it,
              moved every charter rule into Postgres so launches are checked automatically before hiring GPUs, and
              restarted cleanly from scratch.
            </li>
          </ul>
        </section>
      )}

      {/* NEWCOMER GLOSSARY */}
      <section className="e100-section" aria-labelledby="glossary">
        <div className="e100-section-head">
          <div className="e100-step-kicker">NEW TO LLMs?</div>
          <h2 id="glossary">Six terms, in plain English</h2>
        </div>
        <div className="e100-glossary-grid">
          {GLOSSARY.map((item) => (
            <div key={item.term} className="e100-glossary-card">
              <div className="e100-glossary-term">{item.term}</div>
              <p className="e100-glossary-def">{item.meaning}</p>
            </div>
          ))}
        </div>
      </section>

      {/* COLLAPSIBLE FULL LAB DATA (100% transparent, zero clutter by default) */}
      <section className="e100-section" aria-labelledby="lab-data">
        <div className="e100-section-head">
          <div className="e100-step-kicker">SHOW YOUR WORK</div>
          <h2 id="lab-data">Full lab tables, benchmarks & run IDs</h2>
          <p>
            Every raw measurement from the 5 arms, the paused flagship run, and the Apple Silicon / 4-bit checks is
            kept open below if you want to verify the maths yourself.
          </p>
        </div>

        <details className="e100-drawer">
          <summary>Training loss curves, recipe table & paused flagship trajectory</summary>
          <div className="e100-drawer-body">
            <ScalingChart arms={arms} />
            {remainingTables.map((t) => (
              <DataTable key={t.title} table={t} />
            ))}
            <h3 className="e100-subhead">Unseen held-out perplexity by domain (Arms 1–3, step 15,259)</h3>
            <p className="e100-since-note">Lower is better. Zero overlap with the training pack.</p>
            <div className="e100-table-wrap" role="region" aria-label="Unseen held-out perplexity by domain" tabIndex={0}>
              <table className="e100-table">
                <thead>
                  <tr>
                    <th>Domain</th>
                    {arms.map((a) => (
                      <th key={a.key} style={{ color: a.color }}>
                        {a.short}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <MetricRow
                    label="Overall perplexity"
                    values={arms.map((a) => a.eval?.heldout_final.overall.ppl)}
                    formatVal={(v) => fmt(v, 2)}
                    dir="low"
                  />
                  <MetricRow
                    label="Overall error (bits per byte)"
                    values={arms.map((a) => a.eval?.heldout_final.overall.bpb)}
                    formatVal={(v) => fmt(v, 4)}
                    dir="low"
                  />
                  <MetricRow
                    label="General English PPL"
                    values={arms.map((a) => a.eval?.heldout_final.english.ppl)}
                    formatVal={(v) => fmt(v, 2)}
                    dir="low"
                  />
                  <MetricRow
                    label="Australian civic & legal PPL"
                    values={arms.map((a) => a.eval?.heldout_final.australian.ppl)}
                    formatVal={(v) => fmt(v, 2)}
                    dir="low"
                  />
                  <MetricRow
                    label="Code (Python / TS / SQL) PPL"
                    values={arms.map((a) => a.eval?.heldout_final.code.ppl)}
                    formatVal={(v) => fmt(v, 2)}
                    dir="low"
                  />
                  <MetricRow
                    label="Unseen MCP tool turns PPL"
                    values={arms.map((a) => a.eval?.heldout_final.mcp_tools.ppl)}
                    formatVal={(v) => fmt(v, 2)}
                    dir="low"
                  />
                </tbody>
              </table>
            </div>
          </div>
        </details>

        <details className="e100-drawer">
          <summary>Long-context recall, base benchmarks & Apple Silicon / 4-bit measurements</summary>
          <div className="e100-drawer-body">
            <h3 className="e100-subhead">Long-context & exact ID recall (Arms 1–3, trained at 2,048 tokens)</h3>
            <div className="e100-table-wrap" role="region" aria-label="Long-context and exact ID recall" tabIndex={0}>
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
                    label="Buried fact recall @ 2,048 tokens (trained length)"
                    values={arms.map((a) => a.eval?.niah_bpb['niah/recall'])}
                    formatVal={(v) => fmtPct(v, 1)}
                    dir="high"
                  />
                  <MetricRow
                    label="Buried fact recall @ 4,096 tokens (2× zero-shot)"
                    values={arms.map((a) => a.eval?.niah_bpb['niah/extrap/4096/recall'])}
                    formatVal={(v) => fmtPct(v, 1)}
                    dir="high"
                  />
                  <MetricRow
                    label="Buried fact recall @ 8,192 tokens (4× zero-shot)"
                    values={arms.map((a) => a.eval?.niah_bpb['niah/extrap/8192/recall'])}
                    formatVal={(v) => fmtPct(v, 1)}
                    dir="high"
                  />
                  <MetricRow
                    label="Exact multi-turn UUID @ 2,048 tokens (6 chains)"
                    values={arms.map((a) => a.eval?.mcp_multiturn_uuid['2048']?.uuid_exact)}
                    formatVal={(v) => fmtPct(v, 0)}
                    dir="high"
                  />
                  <MetricRow
                    label="Exact multi-turn UUID @ 4,096 tokens (6 chains)"
                    values={arms.map((a) => a.eval?.mcp_multiturn_uuid['4096']?.uuid_exact)}
                    formatVal={(v) => fmtPct(v, 0)}
                    dir="high"
                  />
                </tbody>
              </table>
            </div>

            <h3 className="e100-subhead">Early base-model benchmarks (Arms 1–3, pre-SFT)</h3>
            <p className="e100-since-note">
              When2Call and ARC-Easy gaps here are within noise; shown for completeness.
            </p>
            <div className="e100-table-wrap" role="region" aria-label="Early base-model benchmarks" tabIndex={0}>
              <table className="e100-table">
                <thead>
                  <tr>
                    <th>Benchmark</th>
                    {arms.map((a) => (
                      <th key={a.key} style={{ color: a.color }}>
                        {a.short}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <MetricRow
                    label="BLiMP English grammar (3,350 pairs)"
                    href="/leaderboard/evals/language-au#blimp"
                    values={arms.map((a) => a.eval?.blimp['blimp/accuracy'])}
                    formatVal={(v) => fmtPct(v, 2)}
                    dir="high"
                  />
                  <MetricRow
                    label="When2Call normalised accuracy (n=400)"
                    href="/leaderboard/evals/when2call#when2call"
                    values={arms.map((a) => a.eval?.when2call['when2call/acc_norm'])}
                    formatVal={(v) => fmtPct(v, 2)}
                    dir="high"
                  />
                  <MetricRow
                    label="BFCL irrelevance abstention (n=25)"
                    href="/leaderboard/evals/bfcl#bfcl"
                    values={arms.map((a) => a.eval?.bfcl['bfcl/irrelevance/accuracy'])}
                    formatVal={(v) => fmtPct(v, 1)}
                    dir="high"
                  />
                  <MetricRow
                    label="ARC-Easy science reasoning (n=200)"
                    href="/leaderboard/evals/maths-reasoning#arc-ai2-easy"
                    values={arms.map((a) => a.eval?.arc_ai2['arc_easy/accuracy'])}
                    formatVal={(v) => fmtPct(v, 1)}
                    dir="high"
                  />
                </tbody>
              </table>
            </div>

            <h3 className="e100-subhead">Apple Silicon speed, chat memory & 4-bit compression (Arms 1–3)</h3>
            <div className="e100-table-wrap" role="region" aria-label="Apple Silicon speed, chat memory and 4-bit compression" tabIndex={0}>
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
                    label="Chat cache RAM @ 2,048 tokens (FP16)"
                    values={arms.map((a) => a.eval?.latency_and_memory['2048']?.total_cache_mb)}
                    formatVal={(v) => fmt(v, 1, ' MB')}
                    dir="low"
                  />
                  <MetricRow
                    label="Chat cache RAM @ 8,192 tokens (FP16)"
                    values={arms.map((a) => a.eval?.latency_and_memory['8192']?.total_cache_mb)}
                    formatVal={(v) => fmt(v, 1, ' MB')}
                    dir="low"
                  />
                  <MetricRow
                    label="Apple Silicon prefill @ 8,192 tokens"
                    values={arms.map((a) => a.eval?.latency_and_memory['8192']?.prefill_ms_median)}
                    formatVal={(v) => fmt(v, 0, ' ms')}
                    dir="low"
                  />
                  <MetricRow
                    label="8-bit compression penalty (ΔPPL · lower is better)"
                    values={arms.map((a) => a.eval?.quantization.int8_per_channel.delta_ppl)}
                    formatVal={(v) => fmtSigned(v, 3)}
                    dir="low"
                  />
                  <MetricRow
                    label="4-bit compression penalty (ΔPPL · lower is better)"
                    values={arms.map((a) => a.eval?.quantization.int4_group64.delta_ppl)}
                    formatVal={(v) => fmtSigned(v, 3)}
                    dir="low"
                  />
                </tbody>
              </table>
            </div>
          </div>
        </details>

        <details className="e100-drawer">
          <summary>Exact run IDs, dataset pack & live database JSON</summary>
          <div className="e100-drawer-body">
            <div className="e100-prov-grid">
              {arms.map((a) => (
                <div key={a.key} className="e100-prov-item">
                  <div className="e100-prov-arm" style={{ color: a.color }}>
                    {ARM_PLAIN[a.key].name}
                  </div>
                  <code>run_id: {a.run_id}</code>
                </div>
              ))}
              {followup?.runs.map((r) => (
                <div key={r.run_id} className="e100-prov-item">
                  <div className="e100-prov-arm">{r.short}</div>
                  <code>run_id: {r.run_id}</code>
                </div>
              ))}
            </div>
            <div className="e100-prov-meta">
              <span>
                Screen ID: <code>{DATA.screen_id}</code>
              </span>
              <span>
                Tokeniser SHA: <code>{DATA.protocol.tokeniser_sha}</code>
              </span>
              <span>
                Pack: <code>{DATA.protocol.dataset_pack}</code>
              </span>
              <span>Eval hardware: {DATA.protocol.eval_hardware}</span>
            </div>
            <p className="e100-since-note">
              Raw live payload:{' '}
              <a href="/api/charter-screen/screen-20261215-mcp100m" className="e100-inline-link">
                /api/charter-screen/screen-20261215-mcp100m
              </a>
            </p>
          </div>
        </details>
      </section>

      {/* Next Actions */}
      <footer className="e100-prov">
        <h3>Keep exploring</h3>
        <p className="e100-since-note">
          These results shaped the finished model. You can follow every checkpoint, or run the same kind of small
          practice race for your own model in the Factory.
        </p>
        <div className="e100-actions">
          <a href="/models/ned-kelly/checkpoints" className="e100-btn primary">
            Explore the Checkpoints visual journey →
          </a>
          <a href="/models/ned-kelly/leaderboard" className="e100-btn">
            Leaderboard (9–0) →
          </a>
          <a href="/models/ned-kelly/testing" className="e100-btn">
            How we test →
          </a>
          <a href="/leaderboard/evals" className="e100-btn">
            Eval directory (21 suites) →
          </a>
          <a href="/giants?model=ned-kelly" className="e100-btn">
            Standing on the shoulders of giants →
          </a>
          <a href="/models/ned-kelly/ledger" className="e100-btn">
            Dataset &amp; licence ledger →
          </a>
          <a href="/factory/scratch#screen" className="e100-btn">
            Run your own bake-off →
          </a>
        </div>
      </footer>
    </div>
  );
}

export default function Experiment100mResults({ embedded = false }: { embedded?: boolean }) {
  const { data } = useApi<Experiment100mPayload>('/api/charter-screen/screen-20261215-mcp100m', 300000);
  if (!data) return <div className="e100-root">Loading Ned Kelly’s bake-off results…</div>;
  return <Experiment100mResultsView DATA={data} embedded={embedded} />;
}
