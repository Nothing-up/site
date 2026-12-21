import { useEffect, useState } from 'react';

export interface FlagshipClaim {
  key: string;
  label: string;
  value: string;
  source: string;
  state: string;
  receipt_source?: string;
}

export interface FlagshipLantern {
  key: string;
  label: string;
  op: '>=' | '<=';
  target: number;
  value: number | string | null;
  passed: boolean | null;
}

export interface FlagshipCostSummary {
  total_usd_spent?: number;
  total_spend_cap_usd?: number;
  total_tokens?: number;
  total_usd_per_b_tokens?: number | null;
}

export interface FlagshipLivePayload {
  available?: boolean;
  launch_id: string | null;
  charter?: string;
  version?: number | null;
  stage?: number | null;
  state?: string;
  claims: FlagshipClaim[];
  scores?: Record<string, number | string | null>;
  cost_summary?: FlagshipCostSummary | null;
  lanterns?: FlagshipLantern[];
}

export const DEFAULT_TEN_LANTERNS: readonly FlagshipLantern[] = [
  { key: 'bfcl_live', label: 'BFCL v4 Live', op: '>=', target: 0.72, value: null, passed: null },
  { key: 'bfcl_multiturn', label: 'BFCL v4 Multi-Turn', op: '>=', target: 0.55, value: null, passed: null },
  { key: 'bfcl_irrelevance', label: 'BFCL v4 Irrelevance', op: '>=', target: 0.8, value: null, passed: null },
  { key: 'js_assisted_math', label: 'JS/Math Tool Accuracy', op: '>=', target: 0.75, value: null, passed: null },
  { key: 'think_median_tokens', label: 'Median <think> Tokens', op: '<=', target: 90, value: null, passed: null },
  { key: 'think_loop_rate', label: 'Reasoning Loop Rate', op: '<=', target: 0.02, value: null, passed: null },
  { key: 'webgpu_q4_mb', label: 'WebGPU Q4 Size (MB)', op: '<=', target: 70, value: null, passed: null },
  { key: 'hf_parity_max_abs_diff', label: 'HF Export Logit Drift', op: '<=', target: 0.001, value: null, passed: null },
  { key: 'schema_needle_recall', label: '20-Tool Schema Needle', op: '>=', target: 0.9, value: null, passed: null },
  { key: 'top100_mcp', label: 'Top-100 Real MCP', op: '>=', target: 0.75, value: null, passed: null },
];

export interface NedKellyLiveStatusProps {
  initial: FlagshipLivePayload;
  endpoint?: string;
}

function formatReading(val: number | string | null): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return String(val);
    return Math.abs(val) < 0.01 ? val.toExponential(1) : val.toFixed(2);
  }
  return String(val);
}

export default function NedKellyLiveStatus({
  initial,
  endpoint = '/api/flagship/claims',
}: NedKellyLiveStatusProps) {
  const [data, setData] = useState<FlagshipLivePayload>(initial);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const ctl = new AbortController();
    fetch(endpoint, { signal: ctl.signal, headers: { accept: 'application/json' } })
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as FlagshipLivePayload;
        if (!json || json.available === false) return;
        setData(json);
        setLive(true);
      })
      .catch(() => {
        // Silent graceful fallback to SSR snapshot when offline or 503
      });
    return () => ctl.abort();
  }, [endpoint]);

  const charterBadge = data.version ? `Charter v${data.version}` : 'Charter v10';
  const statusLabel = data.launch_id
    ? `${data.charter ?? charterBadge}${data.stage != null && !(data.charter ?? '').toLowerCase().includes('stage') ? ` · Stage ${data.stage}` : ''}`
    : 'Stage 1 done (40.0B) · Stage 3 sailing (51.56B+)';
  const spent = data.cost_summary?.total_usd_spent;
  const cap = data.cost_summary?.total_spend_cap_usd;
  const lanterns = data.lanterns && data.lanterns.length > 0 ? data.lanterns : DEFAULT_TEN_LANTERNS;
  const passedCount = lanterns.filter((l) => l.passed === true).length;

  return (
    <>
      <section className="nk-status" aria-label="Where Ned Kelly is now" data-live={live ? 'true' : 'false'}>
        <div className="nk-name">
          <span className="nk-kicker">The flagship{live ? ' · live' : ''}</span>
          <strong>Ned Kelly 100M</strong>
          <span>103,093,157 parameters · built to call MCP tools</span>
        </div>
        <dl className="nk-facts">
          <div>
            <dt>Status</dt>
            <dd>
              {statusLabel} <small>({charterBadge} · Stage 4 EMA + SFT v7 / SimPO v6 / RLVR v5 All-9)</small>
            </dd>
          </div>
          <div>
            <dt>Progress</dt>
            <dd>
              {data.launch_id
                ? `Stage 3 @22048 EMA · 51.56B+ / 65B (${data.state ?? 'verified'})`
                : '51.56B+ of 65B tokens'}{' '}
              <small>(22 Dec)</small>
            </dd>
          </div>
          {typeof spent === 'number' && Number.isFinite(spent) ? (
            <div>
              <dt>Spend</dt>
              <dd>
                ${spent.toFixed(2)}
                {typeof cap === 'number' && cap > 0 ? <small> of ${cap.toFixed(0)} cap</small> : null}
              </dd>
            </div>
          ) : null}
          <div>
            <dt>Release</dt>
            <dd>
              {passedCount}/{lanterns.length} lanterns · <small>HF embargo ~6 Jan</small>
            </dd>
          </div>
        </dl>
        <nav className="nk-links" aria-label="Ned Kelly elsewhere">
          <a href="#bake-off">Jump to bake-off</a>
          <a href="/factory/models/ned-kelly/checkpoints">Checkpoints</a>
          <a href="/factory/models/ned-kelly/testing">Stage 3 scores</a>
          <a href="/factory/models/ned-kelly/giants">Shoulders of giants</a>
          <a href="/settings/mcp/test">Test bench</a>
          <a href="/leaderboard">Records</a>
        </nav>
      </section>

      <section className="nk-lanterns" aria-label="Ten-Lantern Release Gate">
        <div className="nk-lanterns-head">
          <span className="nk-kicker">Ten-Lantern Release Gate</span>
          <span className="nk-lanterns-summary">
            {passedCount} of {lanterns.length} checks green
          </span>
        </div>
        <div className="nk-lantern-grid">
          {lanterns.map((l, idx) => {
            const cls = l.passed === true ? 'is-pass' : l.passed === false ? 'is-fail' : 'is-pending';
            return (
              <div key={l.key} className={`nk-lantern ${cls}`}>
                <span className="nk-lantern-label">
                  {idx + 1}. {l.label}
                </span>
                <span className="nk-lantern-val">
                  {formatReading(l.value)} <small>({l.op} {l.target})</small>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {data.launch_id && data.claims && data.claims.length > 0 ? (
        <section className="nk-claims" aria-label="Technical claims and their evidence">
          <h2>Claims and their evidence</h2>
          <p className="nk-claims-lede">
            Read from launch row <code>{data.launch_id.slice(0, 12)}</code> · {data.charter} ·{' '}
            <strong>{data.state}</strong>
          </p>
          <ul>
            {data.claims.map((claim) => (
              <li key={claim.key}>
                <span className={`nk-claim-state is-${claim.state}`}>{claim.state}</span>
                <strong>{claim.label}:</strong> {claim.value}
                <code>{claim.receipt_source ?? claim.source}</code>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
