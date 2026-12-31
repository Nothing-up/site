import { useEffect, useState } from 'react';
import { checkStanding, short, type StandardCheck, type StandardReading } from '@/lib/records';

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
  all_in_program_usd?: number;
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
  { key: 'js_assisted_math', label: 'JS/Maths Tool Accuracy', op: '>=', target: 0.75, value: null, passed: null },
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
  if (key === 'hf_parity_max_abs_diff' && val > 0 && val < 0.001) return val.toFixed(6).replace(/0+$/, '');
  return String(val);
}

export interface NedKellyLiveStatusProps {
  initial: FlagshipLivePayload;
  /** the browser download's real size, used until the gate records its own reading */
  bundleMb?: number;
  endpoint?: string;
  /** Optional set of check keys that are also part of the MCP Tool-Calling Record. */
  recordCheckKeys?: ReadonlySet<string>;
  /** Optional standard readings + model directory for displaying "Smallest over bar". */
  standardReadings?: StandardReading[];
  models?: { model_key: string; name: string; params_m?: number | null }[];
  /** Optional concise explanatory notes keyed by lantern key (e.g. webgpu_q4_mb). */
  notesByKey?: Record<string, string>;
}

/** The ten release checks and the settings the trainer confirmed, drawn from the page's snapshot, then from the API. */
export default function NedKellyLiveStatus({
  initial,
  bundleMb,
  endpoint = '/api/flagship/claims',
  recordCheckKeys,
  standardReadings,
  models,
  notesByKey,
}: NedKellyLiveStatusProps) {
  const [data, setData] = useState<FlagshipLivePayload>(initial);

  useEffect(() => {
    const ctl = new AbortController();
    fetch(endpoint, { signal: ctl.signal, headers: { accept: 'application/json' } })
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as FlagshipLivePayload;
        if (!json || json.available === false) return;
        // Never downgrade a newer verified build snapshot to an older live API charter version.
        if (typeof initial.version === 'number' && typeof json.version === 'number' && json.version < initial.version) {
          return;
        }
        // Preserve cumulative program spend from the snapshot when a live single-stage payload omits
        // all_in_program_usd or reports a smaller total_usd_spent (e.g. v20-only $0.56 vs $131.68 direct).
        const initCost = initial.cost_summary;
        const liveCost = json.cost_summary;
        const shouldKeepInitialCost =
          Boolean(initCost) &&
          (!liveCost ||
            (typeof initCost?.all_in_program_usd === 'number' &&
              typeof liveCost.all_in_program_usd !== 'number') ||
            (typeof initCost?.total_usd_spent === 'number' &&
              (typeof liveCost.total_usd_spent !== 'number' ||
                liveCost.total_usd_spent < initCost.total_usd_spent)));
        setData(shouldKeepInitialCost ? { ...json, cost_summary: initCost } : json);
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
  const allInSpent = data.cost_summary?.all_in_program_usd;

  const smallestByKey = new Map<string, { name: string; params_m: number; value: number }>();
  if (recordCheckKeys && standardReadings?.length && models?.length) {
    for (const l of checks) {
      if (!recordCheckKeys.has(l.key)) continue;
      const stub: StandardCheck = {
        key: l.key,
        name: l.label,
        about: '',
        target: l.target,
        benchmark_key: '',
        metric: '',
      };
      const standing = checkStanding(stub, standardReadings, models);
      if (standing.smallest) {
        smallestByKey.set(l.key, {
          name: standing.smallest.name,
          params_m: standing.smallest.params_m,
          value: standing.smallest.reading.value,
        });
      }
    }
  }

  return (
    <>
      <p className="nks-gate-sum">
        <strong>{passed} of {checks.length} passed</strong> · {measured} measured so far
        {typeof spent === 'number' && Number.isFinite(spent) ? (
          typeof allInSpent === 'number' && Number.isFinite(allInSpent) ? (
            <> · ${spent.toFixed(2)} direct training (${allInSpent.toFixed(2)} all-in R&amp;D)</>
          ) : (
            <> · ${spent.toFixed(2)} spent on training</>
          )
        ) : null}
      </p>
      <div className="nkc-diff-table-wrap" role="region" aria-label="The ten release checks" tabIndex={0}>
        <table className="nkc-diff-table nks-stack">
          <thead>
            <tr><th scope="col">Check</th><th scope="col">Pass mark</th><th scope="col">Result</th></tr>
          </thead>
          <tbody>
            {checks.map((l) => {
              const isRecord = recordCheckKeys?.has(l.key) ?? false;
              const note = notesByKey?.[l.key];
              const smallest = smallestByKey.get(l.key);
              const evalHref =
                l.key === 'bfcl_live'
                  ? '/leaderboard/evals/bfcl#bfcl'
                  : l.key === 'bfcl_multiturn'
                    ? '/leaderboard/evals/bfcl-v4#bfcl-v4'
                    : l.key === 'bfcl_irrelevance'
                      ? '/leaderboard/evals/when2call#when2call'
                      : l.key === 'schema_needle_recall'
                        ? '/leaderboard/evals/instructions-context#mcp-schema-needle'
                        : l.key === 'top100_mcp'
                          ? '/leaderboard/evals/mcp-house-gates#top100-mcp'
                          : l.key === 'js_assisted_math'
                            ? '/leaderboard/evals/executable-code'
                            : null;
              return (
                <tr key={l.key}>
                  <th scope="row">
                    <span className="nks-check-head">
                      {evalHref ? (
                        <a className="fleetlb-eval-link" href={evalHref}>
                          {PLAIN[l.key] ?? l.label}
                        </a>
                      ) : (
                        <span>{PLAIN[l.key] ?? l.label}</span>
                      )}
                      {isRecord ? <span className="nks-rec-badge">MCP Record</span> : null}
                    </span>
                    <small>{l.label}</small>
                    {smallest ? (
                      <small className="nks-smallest-note">
                        Smallest over bar: {smallest.name} ({short(smallest.params_m * 1e6)}) at {formatCheck(l.key, smallest.value)}
                      </small>
                    ) : null}
                  </th>
                  <td data-label="Pass mark">{l.op === '>=' ? 'at least' : 'at most'} {formatCheck(l.key, l.target)}</td>
                  <td data-label="Result" className={l.passed === true ? 'nkc-gain' : l.passed === false ? 'nkc-drop' : 'nks-none'}>
                    <span>
                      {formatCheck(l.key, l.value)}{l.passed === true ? ' · passed' : l.passed === false ? ' · missed' : ''}
                    </span>
                    {note ? <small className="nks-check-note">{note}</small> : null}
                  </td>
                </tr>
              );
            })}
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
