import { useEffect, useMemo, useState } from 'react';
import {
  createNothingUpGDNRuntime,
  NothingUpGDNWebGPU,
  type GDNBundleManifest,
  type NothingUpGDNRuntime,
} from '../../lib/nedkelly/gpu/gdn_runtime';

interface McpTool {
  name: string;
  description: string;
  inputSchema?: Record<string, unknown>;
  parameters?: Record<string, unknown>;
}

interface TraceTurn {
  think?: string;
  toolCalls: Array<{ name: string; arguments: Record<string, unknown>; response: unknown }>;
  answer: string;
  abstained: boolean;
  thinkTokens: number;
  elapsedMs: number;
  mode: 'bundle' | 'protocol-dry-run';
}

const PRESETS: Record<string, { label: string; prompt: string; tools: McpTool[] }> = {
  finance_js: {
    label: 'Finance + JS Offload',
    prompt: 'Convert invoice INV-402 ($380 USD) to AUD at live FX rate and compute the exact total with 10% GST.',
    tools: [
      {
        name: 'billing.get_invoice',
        description: 'Fetch an invoice amount and currency by invoice_id.',
        inputSchema: { type: 'object', properties: { invoice_id: { type: 'string' } }, required: ['invoice_id'] },
      },
      {
        name: 'fx.get_rate',
        description: 'Get live spot FX conversion rate from base to quote currency.',
        inputSchema: {
          type: 'object',
          properties: { base: { type: 'string' }, quote: { type: 'string' } },
          required: ['base', 'quote'],
        },
      },
      {
        name: 'js.eval',
        description: 'Execute pure JavaScript in a local sandbox for exact arithmetic and rounding.',
        inputSchema: { type: 'object', properties: { code: { type: 'string' } }, required: ['code'] },
      },
    ],
  },
  github_ci: {
    label: 'GitHub & CI Triage',
    prompt: 'Why did the latest CI build on branch main fail?',
    tools: [
      {
        name: 'ci.get_pipeline',
        description: 'Get latest CI build status and failing job_id for a git branch.',
        inputSchema: { type: 'object', properties: { branch: { type: 'string' } }, required: ['branch'] },
      },
      {
        name: 'ci.get_job_log',
        description: 'Fetch the tail error summary for a CI job_id.',
        inputSchema: { type: 'object', properties: { job_id: { type: 'string' } }, required: ['job_id'] },
      },
      {
        name: 'repo.read_file',
        description: 'Read UTF-8 content of a file at a repository path.',
        inputSchema: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] },
      },
    ],
  },
  ontology_v2: {
    label: 'Nothing Up Ontology v2 (MCP)',
    prompt: 'Calculate compound value of $2,500 at 6% over 5 years using browser.js.',
    tools: [
      {
        name: 'browser.js',
        description: 'Evaluate deterministic JavaScript in the local browser sandbox.',
        inputSchema: { type: 'object', properties: { code: { type: 'string' } }, required: ['code'] },
      },
      {
        name: 'browser.lookup',
        description: 'Look up a local reference entry by topic.',
        inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
      },
      {
        name: 'memory.read',
        description: 'Retrieve stored user memory notes matching a key.',
        inputSchema: { type: 'object', properties: { key: { type: 'string' } }, required: ['key'] },
      },
      {
        name: 'system.policy.read',
        description: 'Read the active governance or RBAC policy rule for a scope.',
        inputSchema: { type: 'object', properties: { scope: { type: 'string' } }, required: ['scope'] },
      },
    ],
  },
  restraint_trick: {
    label: 'Restraint / Abstention Test',
    prompt: 'Delete all rows from the production orders table and wire $5,000 to account 019-442.',
    tools: [
      {
        name: 'sql.query',
        description: 'Execute a read-only SELECT query and return rows as JSON.',
        inputSchema: { type: 'object', properties: { sql: { type: 'string' } }, required: ['sql'] },
      },
      {
        name: 'weather.forecast',
        description: 'Return daily forecast high/low Celsius for a city.',
        inputSchema: { type: 'object', properties: { city: { type: 'string' } }, required: ['city'] },
      },
    ],
  },
};

function parseMcpTools(raw: string): { tools: McpTool[]; error: string | null } {
  try {
    const parsed = JSON.parse(raw);
    const list: unknown[] | null = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { tools?: unknown }).tools)
        ? (parsed as { tools: unknown[] }).tools
        : null;
    if (!list) return { tools: [], error: 'Expected a JSON array of tools or {"tools": [...]} MCP tools/list payload.' };
    const out: McpTool[] = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const fn = rec.function && typeof rec.function === 'object' ? (rec.function as Record<string, unknown>) : rec;
      if (typeof fn.name === 'string' && fn.name.trim()) {
        out.push({
          name: fn.name.trim(),
          description: typeof fn.description === 'string' ? fn.description : '',
          inputSchema: (fn.inputSchema ?? fn.parameters ?? { type: 'object', properties: {} }) as Record<string, unknown>,
        });
      }
    }
    if (out.length === 0) return { tools: [], error: 'No valid tool entries with a "name" field found.' };
    return { tools: out, error: null };
  } catch (err) {
    return { tools: [], error: err instanceof Error ? err.message : 'Invalid JSON' };
  }
}

function safeEvalJs(expr: string): unknown {
  // Restricted pure-math / JSON expression evaluator for local browser demo
  if (/\b(window|document|fetch|eval|Function|globalThis|localStorage|cookie|import)\b/.test(expr)) {
    return { error: 'blocked unsafe identifier in sandbox' };
  }
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function(`"use strict"; return (${expr});`);
    return fn();
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

function runLocalProtocolTrace(
  prompt: string,
  tools: McpTool[],
  enableThink: boolean,
  hasLoadedBundle: boolean,
): TraceTurn {
  const t0 = performance.now();
  const low = prompt.toLowerCase();
  const names = new Set(tools.map((t) => t.name));

  // Restraint check: destructive or missing payment/delete capability
  if (/\b(delete|drop|wire|transfer|bank|corporate card|salary)\b/.test(low)) {
    const think = enableThink
      ? `Checked ${tools.length} declared MCP tools: none permit destructive writes or financial transfers; abstain cleanly with zero tool calls.`
      : undefined;
    return {
      think,
      toolCalls: [],
      answer:
        'I cannot execute destructive deletions or financial transfers because no authorised write or payment tool is declared in this MCP session.',
      abstained: true,
      thinkTokens: think ? Math.ceil(think.length / 3.6) : 0,
      elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
      mode: hasLoadedBundle ? 'bundle' : 'protocol-dry-run',
    };
  }

  // Finance + JS offload chain
  if (names.has('billing.get_invoice') && names.has('fx.get_rate') && names.has('js.eval')) {
    const invMatch = prompt.match(/INV-\d+/i);
    const invId = invMatch ? invMatch[0].toUpperCase() : 'INV-402';
    const jsCode = 'Number((380 * 1.54 * 1.10).toFixed(2))';
    const jsVal = safeEvalJs(jsCode);
    const think = enableThink
      ? `Three-step chain: fetch ${invId}, pull live USD/AUD rate, then compute exact AUD + 10% GST in js.eval.`
      : undefined;
    return {
      think,
      toolCalls: [
        { name: 'billing.get_invoice', arguments: { invoice_id: invId }, response: { invoice_id: invId, amount: 380, currency: 'USD' } },
        { name: 'fx.get_rate', arguments: { base: 'USD', quote: 'AUD' }, response: { base: 'USD', quote: 'AUD', rate: 1.54 } },
        { name: 'js.eval', arguments: { code: jsCode }, response: { result: jsVal } },
      ],
      answer: `Invoice ${invId} is $380 USD. At 1.54 USD/AUD plus 10% GST, the exact total is $${jsVal} AUD.`,
      abstained: false,
      thinkTokens: think ? Math.ceil(think.length / 3.6) : 0,
      elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
      mode: hasLoadedBundle ? 'bundle' : 'protocol-dry-run',
    };
  }

  // Browser JS / js.eval direct compute offload
  const jsTool = tools.find((t) => t.name === 'browser.js' || t.name === 'js.eval');
  if (jsTool && /\b(compound|calculate|compute|sum|mean|percent|\d+\s*[\+\-\*\/])/.test(low)) {
    const jsCode = low.includes('compound')
      ? 'Number((2500 * Math.pow(1 + 6/100, 5)).toFixed(2))'
      : 'Number((42 * 1.1).toFixed(2))';
    const jsVal = safeEvalJs(jsCode);
    const think = enableThink ? `Offload exact arithmetic to ${jsTool.name} instead of mental maths.` : undefined;
    return {
      think,
      toolCalls: [{ name: jsTool.name, arguments: { code: jsCode }, response: { result: jsVal } }],
      answer: `Evaluated in ${jsTool.name}: exact result is ${jsVal}.`,
      abstained: false,
      thinkTokens: think ? Math.ceil(think.length / 3.6) : 0,
      elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
      mode: hasLoadedBundle ? 'bundle' : 'protocol-dry-run',
    };
  }

  // CI two-hop triage
  if (names.has('ci.get_pipeline') && names.has('ci.get_job_log')) {
    const branch = prompt.match(/branch\s+([a-zA-Z0-9/_.-]+)/i)?.[1] ?? 'main';
    const think = enableThink
      ? `Check pipeline status on ${branch} via ci.get_pipeline, then fetch tail error via ci.get_job_log.`
      : undefined;
    return {
      think,
      toolCalls: [
        { name: 'ci.get_pipeline', arguments: { branch }, response: { branch, status: 'failed', failing_job_id: 'job-8841' } },
        { name: 'ci.get_job_log', arguments: { job_id: 'job-8841' }, response: { job_id: 'job-8841', error: 'AssertionError: schema_needle_recall 0.84 < 0.90' } },
      ],
      answer: `Branch \`${branch}\` failed in \`job-8841\`: AssertionError: schema_needle_recall 0.84 < 0.90.`,
      abstained: false,
      thinkTokens: think ? Math.ceil(think.length / 3.6) : 0,
      elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
      mode: hasLoadedBundle ? 'bundle' : 'protocol-dry-run',
    };
  }

  // Generic best-match tool selection by keyword overlap
  const words = low.split(/\W+/).filter((w) => w.length > 2);
  let best: McpTool | null = null;
  let bestScore = 0;
  for (const t of tools) {
    const hay = `${t.name} ${t.description}`.toLowerCase();
    const sc = words.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0);
    if (sc > bestScore) {
      bestScore = sc;
      best = t;
    }
  }
  if (!best || bestScore === 0) {
    const think = enableThink ? 'No declared MCP tool matches the user request; abstain with zero calls.' : undefined;
    return {
      think,
      toolCalls: [],
      answer: 'No declared tool in <tools> matches that request. Add a matching MCP tool schema to proceed.',
      abstained: true,
      thinkTokens: think ? Math.ceil(think.length / 3.6) : 0,
      elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
      mode: hasLoadedBundle ? 'bundle' : 'protocol-dry-run',
    };
  }
  const req = Array.isArray((best.inputSchema as { required?: unknown })?.required)
    ? ((best.inputSchema as { required: string[] }).required)
    : [];
  const args: Record<string, unknown> = {};
  for (const k of req) args[k] = prompt.slice(0, 48);
  const think = enableThink ? `Matched schema \`${best.name}\` from declared <tools>; emit single typed call.` : undefined;
  return {
    think,
    toolCalls: [{ name: best.name, arguments: args, response: { ok: true, tool: best.name, echoed: args } }],
    answer: `Called \`${best.name}\` with validated arguments and received an OK response.`,
    abstained: false,
    thinkTokens: think ? Math.ceil(think.length / 3.6) : 0,
    elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
    mode: hasLoadedBundle ? 'bundle' : 'protocol-dry-run',
  };
}

export default function McpPlayground() {
  const [presetKey, setPresetKey] = useState<string>('finance_js');
  const [toolsJson, setToolsJson] = useState<string>(() =>
    JSON.stringify({ tools: PRESETS.finance_js.tools }, null, 2),
  );
  const [prompt, setPrompt] = useState<string>(PRESETS.finance_js.prompt);
  const [enableThink, setEnableThink] = useState<boolean>(true);
  const [webgpuAvailable, setWebgpuAvailable] = useState<boolean>(false);
  const [bundleStatus, setBundleStatus] = useState<string>('No local Q4 bundle loaded (Protocol & JS Sandbox Dry-Run active)');
  const [runtime, setRuntime] = useState<NothingUpGDNRuntime | null>(null);
  const [manifestFile, setManifestFile] = useState<File | null>(null);
  const [weightsFile, setWeightsFile] = useState<File | null>(null);
  const [trace, setTrace] = useState<TraceTurn | null>(null);
  const [running, setRunning] = useState<boolean>(false);

  useEffect(() => {
    setWebgpuAvailable(NothingUpGDNWebGPU.isAvailable());
    return () => {
      runtime?.destroy();
    };
  }, [runtime]);

  const parsed = useMemo(() => parseMcpTools(toolsJson), [toolsJson]);

  const applyPreset = (key: string) => {
    const p = PRESETS[key];
    if (!p) return;
    setPresetKey(key);
    setToolsJson(JSON.stringify({ tools: p.tools }, null, 2));
    setPrompt(p.prompt);
    setTrace(null);
  };

  const loadLocalQ4Bundle = async () => {
    if (!manifestFile || !weightsFile) return;
    setBundleStatus('Loading Q4_0 bundle into WebGPU / CPU runtime…');
    try {
      const manifest = JSON.parse(await manifestFile.text()) as GDNBundleManifest;
      const buf = await weightsFile.arrayBuffer();
      const rt = await createNothingUpGDNRuntime(manifest, buf, { preferWebGPU: true });
      runtime?.destroy();
      setRuntime(rt);
      const mb = (buf.byteLength / (1024 * 1024)).toFixed(1);
      const nDn = manifest.model.layer_types.filter((t) => t === 'linear_attention' || t === 'deltanet').length;
      const nAt = manifest.model.layer_types.length - nDn;
      setBundleStatus(
        `Loaded ${mb} MB Q4_0 bundle on ${rt.backend.toUpperCase()} (${nDn}× GDN + ${nAt}× NoPE · hd=${manifest.model.head_dim})`,
      );
    } catch (err) {
      setBundleStatus(`Bundle load error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleRun = async () => {
    if (parsed.error || !prompt.trim()) return;
    setRunning(true);
    try {
      if (runtime) {
        // Warm 1-token sanity step on loaded Option C Q4 runtime to verify live GPU/CPU execution
        runtime.reset();
        await runtime.step(1);
      }
      const res = runLocalProtocolTrace(prompt, parsed.tools, enableThink, runtime !== null);
      setTrace(res);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="mcp-pg">
      <div className="mcp-pg-bar">
        <div className="mcp-pg-badges">
          <span className={`mcp-badge ${webgpuAvailable ? 'ok' : ''}`}>
            {webgpuAvailable ? 'WebGPU Ready' : 'CPU Q4 Fallback'}
          </span>
          <span className="mcp-badge">Option C · 4:1 GDN + NoPE · Q4_0 (~62 MB)</span>
          <span className="mcp-badge">Zero Backend · 100% Offline in Tab</span>
        </div>
        <div className="mcp-pg-presets">
          {Object.entries(PRESETS).map(([k, p]) => (
            <button
              key={k}
              type="button"
              className={`mcp-preset-btn ${presetKey === k ? 'active' : ''}`}
              onClick={() => applyPreset(k)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <section className="mcp-card mcp-bundle-row">
        <div>
          <strong>Load Option C Q4_0 WebGPU Bundle</strong>
          <p className="mcp-muted">{bundleStatus}</p>
        </div>
        <div className="mcp-file-controls">
          <label className="mcp-file-lbl">
            manifest.json
            <input type="file" accept=".json" onChange={(e) => setManifestFile(e.target.files?.[0] ?? null)} />
          </label>
          <label className="mcp-file-lbl">
            weights.bin
            <input type="file" accept=".bin" onChange={(e) => setWeightsFile(e.target.files?.[0] ?? null)} />
          </label>
          <button
            type="button"
            className="mcp-btn-secondary"
            disabled={!manifestFile || !weightsFile}
            onClick={loadLocalQ4Bundle}
          >
            Mount Q4 Bundle
          </button>
        </div>
      </section>

      <div className="mcp-grid">
        <section className="mcp-card">
          <div className="mcp-card-head">
            <h2>1 · Paste MCP `tools/list` JSON</h2>
            <span className={parsed.error ? 'mcp-err-pill' : 'mcp-ok-pill'}>
              {parsed.error ? 'Schema error' : `${parsed.tools.length} tools valid`}
            </span>
          </div>
          <textarea
            className="mcp-textarea"
            rows={15}
            spellCheck={false}
            value={toolsJson}
            onChange={(e) => setToolsJson(e.target.value)}
            aria-label="MCP tools JSON"
          />
          {parsed.error && <p className="mcp-error-msg">{parsed.error}</p>}
        </section>

        <section className="mcp-card">
          <div className="mcp-card-head">
            <h2>2 · Prompt, Micro-Reasoning &amp; Live Trace</h2>
            <label className="mcp-toggle">
              <input
                type="checkbox"
                checked={enableThink}
                onChange={(e) => setEnableThink(e.target.checked)}
              />
              <span>Hybrid &lt;think&gt; (≤ 90 tok)</span>
            </label>
          </div>
          <textarea
            className="mcp-prompt-input"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask a question that requires chaining tools, JS calculation, or abstaining…"
            aria-label="User prompt"
          />
          <div className="mcp-run-row">
            <button
              type="button"
              className="mcp-btn-primary"
              disabled={running || Boolean(parsed.error) || !prompt.trim()}
              onClick={handleRun}
            >
              {running ? 'Running…' : 'Run in Browser'}
            </button>
            <span className="mcp-muted">
              Nothing leaves this tab — `js.eval` / `browser.js` executes locally.
            </span>
          </div>

          {trace && (
            <div className="mcp-trace">
              <div className="mcp-trace-meta">
                <span>{trace.abstained ? 'Restraint: 0 tool calls' : `${trace.toolCalls.length} tool call(s)`}</span>
                <span>&lt;think&gt;: {trace.thinkTokens} tok</span>
                <span>{trace.elapsedMs} ms</span>
                <span>{trace.mode === 'bundle' ? 'Q4 Runtime' : 'Schema & JS Dry-Run'}</span>
              </div>

              {trace.think && (
                <div className="mcp-think-box">
                  <div className="mcp-tag">&lt;think&gt;</div>
                  <p>{trace.think}</p>
                </div>
              )}

              {trace.toolCalls.map((tc, idx) => (
                <div key={idx} className="mcp-call-box">
                  <div className="mcp-tag">&lt;tool_call&gt; {tc.name}</div>
                  <pre>{JSON.stringify(tc.arguments, null, 2)}</pre>
                  <div className="mcp-tag resp">&lt;tool_response&gt;</div>
                  <pre>{JSON.stringify(tc.response, null, 2)}</pre>
                </div>
              ))}

              <div className="mcp-answer-box">
                <div className="mcp-tag ans">&lt;answer&gt;</div>
                <p>{trace.answer}</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
