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

/** Each check in plain words. The API's own label is kept beneath it, so the two can be matched. */
const PLAIN: Record<string, string> = {
  bfcl_live: 'Turns a real request into one correct tool call',
  bfcl_multiturn: 'Finishes a task that takes several tool calls',
  bfcl_irrelevance: 'Makes no call when no tool fits',
  js_assisted_math: 'Uses a tool for sums instead of guessing',
  think_median_tokens: 'Thinks briefly before answering',
  think_loop_rate: 'Does not get stuck repeating itself',
  webgpu_q4_mb: 'Small enough to download into a browser',
  hf_parity_max_abs_diff: 'The published copy matches the trained one',
  schema_needle_recall: 'Picks the right tool out of twenty',
  top100_mcp: 'Works with 100 real tool servers',
};

const FRACTIONS = new Set(['bfcl_live', 'bfcl_multiturn', 'bfcl_irrelevance', 'js_assisted_math', 'think_loop_rate', 'schema_needle_recall', 'top100_mcp']);

export function formatCheck(key: string, val: number | string | null | undefined): string {
  if (val === null || val === undefined) return 'Not measured';
  if (typeof val !== 'number') return String(val);
  if (FRACTIONS.has(key)) return `${(val * 100).toFixed(1).replace(/\.0$/, '')}%`;
  if (key === 'webgpu_q4_mb') return `${val.toFixed(1).replace(/\.0$/, '')} MB`;
  if (key === 'think_median_tokens') return `${val} tokens`;
  return String(val);
}

export interface NedKellyLiveStatusProps {
  initial: FlagshipLivePayload;
  /** the browser download's real size, used until the gate records its own reading */
  bundleMb?: number;
  endpoint?: string;
}

/** The ten release checks and the settings the trainer confirmed, drawn from the page's snapshot, then from the API. */
export default function NedKellyLiveStatus({ initial, bundleMb, endpoint = '/api/flagship/claims' }: NedKellyLiveStatusProps) {
  const [data, setData] = useState<FlagshipLivePayload>(initial);

  useEffect(() => {
    const ctl = new AbortController();
    fetch(endpoint, { signal: ctl.signal, headers: { accept: 'application/json' } })
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as FlagshipLivePayload;
        if (!json || json.available === false) return;
        setData(json);
      })
      .catch(() => {
        // offline or 503: the snapshot stays
      });
    return () => ctl.abort();
  }, [endpoint]);

  const checks = (data.lanterns?.length ? data.lanterns : DEFAULT_TEN_LANTERNS).map((l) =>
    l.key === 'webgpu_q4_mb' && l.value == null && bundleMb ? { ...l, value: bundleMb, passed: bundleMb <= l.target } : l,
  );
  const passed = checks.filter((l) => l.passed === true).length;
  const measured = checks.filter((l) => l.value != null).length;
  const spent = data.cost_summary?.total_usd_spent;

  return (
    <>
      <p className="nks-gate-sum">
        <strong>{passed} of {checks.length} passed</strong> · {measured} measured so far
        {typeof spent === 'number' && Number.isFinite(spent) ? <> · ${spent.toFixed(2)} spent on training</> : null}
      </p>
      <div className="nkc-diff-table-wrap" role="region" aria-label="The ten release checks" tabIndex={0}>
        <table className="nkc-diff-table nks-stack">
          <thead>
            <tr><th scope="col">Check</th><th scope="col">Pass mark</th><th scope="col">Result</th></tr>
          </thead>
          <tbody>
            {checks.map((l) => (
              <tr key={l.key}>
                <th scope="row">{PLAIN[l.key] ?? l.label}<small>{l.label}</small></th>
                <td data-label="Pass mark">{l.op === '>=' ? 'at least' : 'at most'} {formatCheck(l.key, l.target)}</td>
                <td data-label="Result" className={l.passed === true ? 'nkc-gain' : l.passed === false ? 'nkc-drop' : 'nks-none'}>
                  {formatCheck(l.key, l.value)}{l.passed === true ? ' · passed' : l.passed === false ? ' · missed' : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.claims?.length ? (
        <details className="nks-fold">
          <summary>Settings the trainer confirmed on the final run</summary>
          <div className="nks-fold-body">
            <ul className="nks-claims">
              {data.claims.map((c) => (
                <li key={c.key}>
                  <strong>{c.label}:</strong> {c.value}
                  <span>{c.state === 'verified' ? 'confirmed' : 'set, not confirmed'}</span>
                </li>
              ))}
            </ul>
          </div>
        </details>
      ) : null}
    </>
  );
}
