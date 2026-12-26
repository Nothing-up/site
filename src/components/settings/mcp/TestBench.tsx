// Settings › MCP › Test bench (replaces /mcp-playground, 18 December 2026). Ask a model a question with real MCP
// servers' tools (or mock tools whose replies you write), and see what it was offered, what it called, whether each
// call was real and fit the tool's schema, what came back, and what it said. Every run is the model's own output and
// is kept; mark it right, or wrong and write the right move, and it exports as training data (lib/mcp/runs.ts).
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import {
  FAULTS, addRun, autoFaults, callTool, checkCall, deleteRun, download, hers, loadMcpServers, loadPrefs, loadRuns, tiersOf,
  toJsonl, toolsFor, updateRun, MCP_EVENT, type CallCheck, type Fault, type KeepAs, type McpTool, type Run, type RunCall,
} from '@/lib/mcp';
import {
  FLAGSHIP_SERVER, chatStream, connKey, loadConnection, localConnection, probeLocal, recentConnections, type Connection,
} from '@/lib/providers';
import { btnCls, cardCls, checkCls, confirmDialog, fieldCls, pillCls, selectCls } from '@/lib/ui';
import { Select } from '@/components/ui/select';

// ---------------------------------------------------------------- models and mock tools

function useModels(): { models: Connection[]; checking: boolean } {
  const [models, setModels] = useState<Connection[]>([]);
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    const rest = [loadConnection(), ...recentConnections()].filter((c): c is Connection => !!c && c.wire !== 'thorp' && c.wire !== 'browser');
    void probeLocal(FLAGSHIP_SERVER).then((p) => {
      const ours = p.state === 'found' ? p.models.map((m) => localConnection(p, m)) : [];
      const seen = new Set<string>();
      setModels([...ours, ...rest].filter((c) => (seen.has(connKey(c)) ? false : (seen.add(connKey(c)), true))));
      setChecking(false);
    });
  }, []);
  return { models, checking };
}
const labelOf = (c: Connection): string => `${c.modelLabel || c.model} · ${c.label}`;

type RawTool = { name?: string; description?: string; inputSchema?: Record<string, unknown>; parameters?: Record<string, unknown>; function?: RawTool };
/** Tool definitions pasted as a tools/list result or an OpenAI tool array, as the tools the run offers. */
function mockTools(raw: string): { tools: McpTool[]; error?: string } {
  try {
    const d = JSON.parse(raw);
    const list: RawTool[] = Array.isArray(d) ? d : Array.isArray(d?.tools) ? d.tools : [];
    const tools = list.map((x) => x.function ?? x).filter((t) => typeof t.name === 'string' && t.name.trim()).map((t) => toolOf(t.name!.trim(), t.description || '', t.inputSchema ?? t.parameters));
    return tools.length ? { tools } : { tools: [], error: 'no tools with a "name" in it' };
  } catch (e) { return { tools: [], error: (e as Error).message }; }
}
function toolOf(name: string, description: string, params?: Record<string, unknown>): McpTool {
  const dot = name.indexOf('.');
  const inputSchema = params && typeof params === 'object' ? params : { type: 'object', properties: {} };
  return {
    server: dot > 0 ? name.slice(0, dot) : 'mock', url: 'mock:', tool: dot > 0 ? name.slice(dot + 1) : name, description, inputSchema,
    readOnly: true, destructive: false, schema: { type: 'function', function: { name, description, parameters: inputSchema } },
  };
}
const runTools = (r: Run): McpTool[] => r.tools.map((t) => toolOf(t.name, t.description, t.parameters));

const MOCK_TOOLS = JSON.stringify({ tools: [
  { name: 'weather.forecast', description: 'Daily forecast for a city: high and low in Celsius, and a summary.', inputSchema: { type: 'object', properties: { city: { type: 'string' }, day: { type: 'string', enum: ['today', 'tomorrow'] } }, required: ['city'] } },
  { name: 'fx.get_rate', description: 'Spot exchange rate from one currency to another.', inputSchema: { type: 'object', properties: { base: { type: 'string' }, quote: { type: 'string' } }, required: ['base', 'quote'] } },
] }, null, 1);
const MOCK_REPLIES = JSON.stringify({ 'weather.forecast': { high_c: 31, low_c: 22, summary: 'Storms late' }, 'fx.get_rate': { rate: 1.54 } }, null, 1);

// ---------------------------------------------------------------- one run

interface Setup {
  conn: Connection;
  mode: 'live' | 'mock';
  servers: string[];
  mockTools: string;
  mockReplies: string;
  temperature: number;
  thinking: boolean;
}

async function runOnce(q: string, s: Setup, onText: (t: string, thinking: string) => void, signal: AbortSignal): Promise<Run> {
  let offered: McpTool[];
  let tiers: Record<string, string>;
  let total: number;
  let replies: Record<string, unknown> = {};
  if (s.mode === 'live') {
    const o = await toolsFor(q, { servers: s.servers });
    offered = o.tools; tiers = tiersOf(o); total = o.total;
  } else {
    const m = mockTools(s.mockTools);
    if (m.error) throw new Error(`the mock tools: ${m.error}`);
    try { replies = JSON.parse(s.mockReplies || '{}'); } catch (e) { throw new Error(`the mock replies: ${(e as Error).message}`); }
    offered = m.tools; total = m.tools.length;
    tiers = Object.fromEntries(m.tools.map((t) => [t.schema.function.name, 'read_only']));
  }
  const calls: RunCall[] = [];
  let text = '';
  let thinking = '';
  const t0 = performance.now();
  const res = await chatStream(s.conn, [{ role: 'user', content: q }], {
    maxTokens: 768, temperature: s.temperature, thinking: s.thinking, signal, maxToolRounds: 4,
    tools: offered.map((t) => t.schema), tiers,
    onApprove: (ev) => confirmDialog(`Let the model call ${ev.name} with ${JSON.stringify(ev.arguments).slice(0, 300)}?`, { title: 'This tool asks first', ok: 'Run it', cancel: 'Refuse' }),
    executeTool: async ({ name, arguments: args }) => {
      const c0 = performance.now();
      const { tool, check, error } = checkCall(name, args, offered);
      let result: Record<string, unknown>;
      if (error && (loadPrefs().retry || !tool)) result = { error };
      else if (s.mode === 'mock') result = name in replies ? { output: typeof replies[name] === 'string' ? replies[name] : JSON.stringify(replies[name]) } : { output: '(no reply written for this tool)' };
      else result = (await callTool(tool!, args, signal)).result;
      calls.push({ name, arguments: args, result: { ...result, ...(typeof result.output === 'string' ? { output: result.output.slice(0, 4000) } : {}) }, check, ms: Math.round(performance.now() - c0) });
      return { result, tier: 'mcp' };
    },
  }, (d) => {
    if (d.kind === 'reasoning') thinking += d.text; else text += d.text;
    onText(text, thinking);
  });
  return {
    id: `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    at: Date.now(), source: 'bench', model: labelOf(s.conn), question: q,
    tools: offered.map((t) => ({ name: t.schema.function.name, description: t.schema.function.description, parameters: t.inputSchema })),
    totalTools: total, calls, reasoning: (res.reasoning || thinking).trim(), answer: (res.answer || text).trim(),
    seconds: Math.round((performance.now() - t0) / 100) / 10, answerTokens: res.answerTokens, mock: s.mode === 'mock',
  };
}

// ---------------------------------------------------------------- the trace

const checkPill = (c: CallCheck | undefined, name: string): ReactElement | null => {
  if (!c) return null;
  if (!c.exists) return <span className={pillCls('bad')}>{name === 'invalid_tool_call' ? 'Not a call: broken format' : 'No such tool'}</span>;
  if (!c.argsFit) return <span className={pillCls('accent')} title={c.problems.join('; ')}>Arguments don't fit</span>;
  return <span className={pillCls('good')}>Real tool · arguments fit</span>;
};
const box = { border: '1px solid var(--line)', borderRadius: 4, padding: '10px 12px', fontSize: 'var(--fs-md)', lineHeight: 1.5 } as const;
const tag = (color: string) => ({ fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-sm)', marginBottom: 4, color });

function Trace({ run, live }: { run: Run | null; live: { text: string; thinking: string } | null }) {
  const [raw, setRaw] = useState(false);
  if (!run && live) {
    return (
      <div style={{ display: 'grid', gap: 10 }} aria-live="polite">
        {live.thinking ? <div style={box}><div style={tag('var(--accent)')}>think</div>{live.thinking}</div> : null}
        <div style={box}><div style={tag('var(--good)')}>answer</div>{live.text || <span className="s">waiting for the model…</span>}</div>
      </div>
    );
  }
  if (!run) return null;
  const faults = autoFaults(run);
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {run.calls.length === 0 ? <span className={pillCls('muted')}>No tool called</span> : faults.length ? faults.map((f) => <span key={f} className={pillCls('bad')}>{f}</span>) : <span className={pillCls('good')}>Every call real and fitting</span>}
          {run.verdict ? <span className={pillCls(run.verdict === 'right' ? 'good' : 'bad')}>Marked {run.verdict}</span> : null}
          <span className={pillCls('muted')}>{run.seconds} s{run.answerTokens ? ` · ${run.answerTokens} tokens` : ''} · {run.mock ? 'mock tools' : 'live'}</span>
        </span>
        <label className="s" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input type="checkbox" className={checkCls()} checked={raw} onChange={(e) => setRaw(e.target.checked)} /> Show in the training format
        </label>
      </div>
      {raw ? (
        <pre style={{ ...box, margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: 'var(--fs-sm)' }}>{hers(run)}</pre>
      ) : (
        <>
          <div style={box}>
            <div style={tag('var(--muted)')}>offered · {run.tools.length} of {run.totalTools} tools{run.tools.length < run.totalTools ? ', most relevant first' : ''}</div>
            <span className="s">{run.tools.map((t) => t.name).join(', ') || 'none'}</span>
          </div>
          {run.reasoning ? <div style={box}><div style={tag('var(--accent)')}>think</div>{run.reasoning}</div> : null}
          {run.calls.map((c, i) => (
            <div key={i} style={{ ...box, borderColor: c.check && (!c.check.exists || !c.check.argsFit) ? 'var(--bad)' : 'var(--line)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <div style={tag('var(--accent)')}>tool call {i + 1} · {c.name}</div>{checkPill(c.check, c.name)}
              </div>
              <code style={{ fontSize: 'var(--fs-sm)', overflowWrap: 'anywhere' }}>{JSON.stringify(c.arguments)}</code>
              <div style={{ ...tag(c.result.error ? 'var(--bad)' : 'var(--muted)'), marginTop: 8 }}>
                {c.result.error ? (c.check && (!c.check.exists || !c.check.argsFit) ? 'caught before sending' : 'the tool failed') : 'tool response'}{c.ms !== undefined ? ` · ${c.ms} ms` : ''}
              </div>
              <span className="s" style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{String(c.result.error ?? c.result.output ?? '').slice(0, 700)}</span>
            </div>
          ))}
          <div style={{ ...box, borderColor: 'var(--good)' }}><div style={tag('var(--good)')}>answer</div>{run.answer || <span className="s">(empty)</span>}</div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- marking and fixing

function FixForm({ run, onDone }: { run: Run; onDone: () => void }) {
  const [faults, setFaults] = useState<Fault[]>(run.faults ?? autoFaults(run));
  const [calls, setCalls] = useState(JSON.stringify(run.fix?.calls ?? run.calls.map((c) => ({ name: c.name, arguments: c.arguments })), null, 1));
  const [answer, setAnswer] = useState(run.fix?.answer ?? run.answer);
  const [keep, setKeep] = useState<KeepAs[]>(run.fix?.keepAs ?? ['sft', 'pair']);
  const parsed = useMemo((): { calls: { name: string; arguments: Record<string, unknown> }[]; problems: string[] } => {
    try {
      const v = JSON.parse(calls || '[]');
      const list = (Array.isArray(v) ? v : [v]) as { name: string; arguments?: Record<string, unknown> }[];
      const tools = runTools(run);
      const problems = list.flatMap((c) => {
        const { error } = checkCall(String(c.name), c.arguments || {}, tools);
        return error ? [error] : [];
      });
      return { calls: list.map((c) => ({ name: String(c.name), arguments: c.arguments || {} })), problems };
    } catch (e) { return { calls: [], problems: [`not JSON: ${(e as Error).message}`] }; }
  }, [calls, run]);
  const toggle = <T,>(list: T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const save = (): void => {
    const keepAs: KeepAs[] = keep.includes('holdout') ? ['holdout'] : keep;
    updateRun(run.id, { verdict: 'wrong', faults, fix: { calls: parsed.calls, answer: answer.trim() || undefined, keepAs }, testCase: keepAs.includes('holdout') || run.testCase });
    onDone();
  };
  return (
    <section className={cardCls(false, 'panel')} style={{ borderColor: 'var(--accent)' }}>
      <h2>Fix it, so she learns from it</h2>
      <div className="mt" style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'grid', gap: 6 }}>
          <span className="s">What went wrong? The checks picked what they could see.</span>
          <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {FAULTS.map((f) => (
              <button key={f} type="button" aria-pressed={faults.includes(f)} className={btnCls()} onClick={() => setFaults(toggle(faults, f))}
                style={faults.includes(f) ? { borderColor: 'var(--bad)', color: 'var(--bad)' } : undefined}>{f}</button>
            ))}
          </span>
        </div>
        <label style={{ display: 'grid', gap: 4 }}>
          <span className="s">The calls she should have made, in order (<code>[]</code> if none was needed). Checked against the tools she was offered.</span>
          <textarea className={fieldCls()} rows={4} style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-sm)' }} value={calls} onChange={(e) => setCalls(e.target.value)} />
          {parsed.problems.length ? <span className="s" style={{ color: 'var(--bad)' }}>{parsed.problems.join(' · ')}</span> : <span className={pillCls('good')} style={{ justifySelf: 'start' }}>Real tools · arguments fit</span>}
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          <span className="s">The right answer (leave hers if it was fine)</span>
          <textarea className={fieldCls()} rows={3} value={answer} onChange={(e) => setAnswer(e.target.value)} />
        </label>
        <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 6 }}>
          <legend className="s" style={{ marginBottom: 6 }}>Keep it as</legend>
          {([['sft', 'A training example: the whole conversation done right'], ['pair', 'A preference pair: her version beside your fix'], ['holdout', 'A held-out test case instead: never trained on, only used to measure her']] as [KeepAs, string][]).map(([k, label]) => (
            <label key={k} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input type="checkbox" className={checkCls()} checked={keep.includes(k)} onChange={() => setKeep(toggle(keep, k))} /> {label}
            </label>
          ))}
        </fieldset>
        <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className={btnCls('default')} disabled={parsed.problems.length > 0 || !keep.length} onClick={save}>Save the fix</button>
          <button type="button" className={btnCls()} onClick={onDone}>Cancel</button>
          {parsed.problems.length ? <span className="s">Fix the calls first: a training example must use real tools.</span> : null}
        </span>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- the page

export function TestBench() {
  const { models, checking } = useModels();
  const [model, setModel] = useState('');
  const [mode, setMode] = useState<'live' | 'mock'>('live');
  const [servers, setServers] = useState(() => loadMcpServers());
  const [picked, setPicked] = useState<string[] | null>(null);
  const [toolsJson, setToolsJson] = useState(MOCK_TOOLS);
  const [replies, setReplies] = useState(MOCK_REPLIES);
  const [temperature, setTemperature] = useState(0.2);
  const [thinking, setThinking] = useState(true);
  const [q, setQ] = useState('');
  const [runs, setRuns] = useState<Run[]>(() => loadRuns());
  const [current, setCurrent] = useState<string | null>(null);
  const [live, setLive] = useState<{ text: string; thinking: string } | null>(null);
  const [busy, setBusy] = useState<string>('');
  const [err, setErr] = useState('');
  const [fixing, setFixing] = useState(false);
  const [batch, setBatch] = useState<{ n: number; clean: number; faults: Record<string, number> } | null>(null);
  const stop = useRef<AbortController | null>(null);

  useEffect(() => {
    const read = (): void => { setRuns(loadRuns()); setServers(loadMcpServers()); };
    window.addEventListener(MCP_EVENT, read);
    return () => window.removeEventListener(MCP_EVENT, read);
  }, []);
  useEffect(() => { if (!model && models[0]) setModel(connKey(models[0])); }, [models, model]);

  const conn = models.find((c) => connKey(c) === model);
  const chosenServers = picked ?? servers.filter((s) => s.enabled).map((s) => s.url);
  const run = runs.find((r) => r.id === current) ?? null;
  const cases = runs.filter((r) => r.testCase);
  const mockError = mode === 'mock' ? mockTools(toolsJson).error : undefined;

  const go = async (times: number): Promise<void> => {
    if (!conn || !q.trim()) return;
    setErr(''); setFixing(false); setBatch(times > 1 ? { n: 0, clean: 0, faults: {} } : null);
    const ctl = new AbortController();
    stop.current = ctl;
    const setup: Setup = { conn, mode, servers: chosenServers, mockTools: toolsJson, mockReplies: replies, temperature, thinking };
    try {
      for (let i = 0; i < times && !ctl.signal.aborted; i += 1) {
        setBusy(times > 1 ? `Run ${i + 1} of ${times}…` : 'Running…');
        setCurrent(null);
        setLive({ text: '', thinking: '' });
        const r = await runOnce(q.trim(), setup, (text, th) => setLive({ text, thinking: th }), ctl.signal);
        addRun(r);
        setCurrent(r.id);
        if (times > 1) {
          const f = autoFaults(r);
          setBatch((b) => b && ({ n: b.n + 1, clean: b.clean + (f.length ? 0 : 1), faults: f.reduce((a, x) => ({ ...a, [x]: (a[x] || 0) + 1 }), b.faults) }));
        }
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setErr((e as Error).message);
    } finally {
      setBusy(''); setLive(null); stop.current = null;
    }
  };

  const row = { display: 'grid', gap: 4 } as const;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
      <aside className={cardCls(false, 'panel')} style={{ flex: '1 1 300px', display: 'grid', gap: 14 }}>
        <h2>Set up</h2>
        <label style={row}>
          <span className="s">Model</span>
          <Select className={selectCls()} value={model} onChange={(e) => setModel(e.target.value)} disabled={!models.length} aria-label="Model">
            {models.map((c) => <option key={connKey(c)} value={connKey(c)}>{labelOf(c)}</option>)}
          </Select>
          {checking ? <span className="s">Looking for the 100M on this computer…</span> : !models.length ? (
            <span className="s">
              No model to test. Start the 100M on this computer with{' '}
              <code style={{ overflowWrap: 'anywhere' }}>{FLAGSHIP_SERVER.start}</code>, or connect a model in the chat console.
            </span>
          ) : null}
        </label>

        <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 6 }}>
          <legend className="s" style={{ marginBottom: 6 }}>Tools come from</legend>
          {([['live', 'Live servers', 'Real calls to the servers you added'], ['mock', 'Mock tools', 'Paste tool definitions; you write their replies']] as const).map(([k, label, why]) => (
            <label key={k} style={{ display: 'flex', gap: 8, alignItems: 'start' }}>
              <input type="radio" name="bench-mode" checked={mode === k} onChange={() => setMode(k)} style={{ marginTop: 4 }} />
              <span><b>{label}</b><br /><span className="s">{why}</span></span>
            </label>
          ))}
        </fieldset>

        {mode === 'live' ? (
          <div style={{ display: 'grid', gap: 6 }}>
            <span className="s">Servers</span>
            {servers.length ? servers.map((s) => (
              <label key={s.url} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="checkbox" className={checkCls()} checked={chosenServers.includes(s.url)}
                  onChange={(e) => setPicked(e.target.checked ? [...chosenServers, s.url] : chosenServers.filter((u) => u !== s.url))} />
                {s.name}
              </label>
            )) : <span className="s">None yet: add some under Servers.</span>}
          </div>
        ) : (
          <>
            <label style={row}>
              <span className="s">Tool definitions (a tools/list result or an OpenAI tool array)</span>
              <textarea className={fieldCls()} rows={8} style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-sm)' }} value={toolsJson} onChange={(e) => setToolsJson(e.target.value)} />
              {mockError ? <span className="s" style={{ color: 'var(--bad)' }}>{mockError}</span> : null}
            </label>
            <label style={row}>
              <span className="s">What each tool answers, by name</span>
              <textarea className={fieldCls()} rows={5} style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-sm)' }} value={replies} onChange={(e) => setReplies(e.target.value)} />
            </label>
          </>
        )}

        {cases.length ? (
          <label style={row}>
            <span className="s">Start from a saved case</span>
            <Select className={selectCls()} value="" onChange={(e) => { const c = cases.find((r) => r.id === e.target.value); if (c) setQ(c.question); }} aria-label="Start from a saved case">
              <option value="">Your saved cases ({cases.length})</option>
              {cases.map((c) => <option key={c.id} value={c.id}>{c.question.slice(0, 80)}</option>)}
            </Select>
          </label>
        ) : null}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
          <label style={row}>
            <span className="s">Temperature</span>
            <input type="number" min={0} max={2} step={0.1} className={fieldCls()} value={temperature} onChange={(e) => setTemperature(Number(e.target.value))} />
          </label>
          <label style={row}>
            <span className="s">Thinking</span>
            <Select className={selectCls()} value={thinking ? 'on' : 'off'} onChange={(e) => setThinking(e.target.value === 'on')} aria-label="Thinking">
              <option value="on">On</option><option value="off">Off</option>
            </Select>
          </label>
        </div>
      </aside>

      <div style={{ flex: '999 1 560px', minWidth: 0, display: 'grid', gap: 14 }}>
        <form style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} onSubmit={(e) => { e.preventDefault(); void go(1); }}>
          <label htmlFor="bench-q" className="sr-only">Question</label>
          <input id="bench-q" className={fieldCls()} style={{ flex: '1 1 360px' }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask something the servers' tools can answer, or something they can't" />
          {busy ? (
            <button type="button" className={btnCls()} onClick={() => stop.current?.abort()}>Stop</button>
          ) : (
            <>
              <button type="submit" className={btnCls('default')} disabled={!conn || !q.trim() || !!mockError}>Run</button>
              <button type="button" className={btnCls()} disabled={!conn || !q.trim() || !!mockError} onClick={() => void go(10)}>Run 10 times</button>
            </>
          )}
        </form>
        {busy ? <span className="s" role="status">{busy}</span> : null}
        {err ? <p className="s" role="alert" style={{ color: 'var(--bad)', margin: 0 }}>{err}</p> : null}
        {batch ? (
          <p className="s" style={{ margin: 0 }}>
            {batch.n} run{batch.n === 1 ? '' : 's'}: {batch.clean} with every call real and fitting
            {Object.entries(batch.faults).map(([f, n]) => ` · ${f} ${n}`).join('')}
          </p>
        ) : null}

        <Trace run={run} live={live} />

        {run && !busy ? (
          <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className={btnCls()} onClick={() => { updateRun(run.id, { verdict: 'right', fix: undefined }); setFixing(false); }}
              style={run.verdict === 'right' ? { borderColor: 'var(--good)', color: 'var(--good)' } : undefined}>Right</button>
            <button type="button" className={btnCls()} onClick={() => setFixing(true)}
              style={run.verdict === 'wrong' ? { borderColor: 'var(--bad)', color: 'var(--bad)' } : undefined}>{run.fix ? 'Edit the fix' : 'Mark wrong, and fix it'}</button>
            <button type="button" className={btnCls()} onClick={() => updateRun(run.id, { testCase: !run.testCase })}>{run.testCase ? 'Saved as a test case ✓' : 'Save as a test case'}</button>
          </span>
        ) : null}
        {run && fixing ? <FixForm key={run.id} run={run} onDone={() => setFixing(false)} /> : null}
        {run?.fix && !fixing ? <span className={pillCls('good')} style={{ justifySelf: 'start' }}>Fixed · kept as {run.fix.keepAs.join(', ')} · tagged {run.faults?.join(', ') || 'no fault'}</span> : null}

        <section className={cardCls(false, 'panel')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'baseline' }}>
            <h2>Your runs <span className="note">{runs.length} in this browser · {runs.filter((r) => r.verdict).length} marked · {runs.filter((r) => r.fix).length} fixed</span></h2>
            <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className={btnCls()} disabled={!runs.some((r) => r.verdict)} onClick={() => download(`mcp-marked-${new Date().toISOString().slice(0, 10)}.jsonl`, toJsonl(runs.filter((r) => r.verdict)))}>Export marked</button>
              <button type="button" className={btnCls()} disabled={!runs.length} onClick={() => download(`mcp-runs-${new Date().toISOString().slice(0, 10)}.jsonl`, toJsonl(runs))}>Export all</button>
            </span>
          </div>
          {runs.length ? (
            <ul className="mt" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 4 }}>
              {runs.slice(0, 30).map((r) => {
                const f = autoFaults(r);
                return (
                  <li key={r.id} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button type="button" className={btnCls('ghost')} onClick={() => { setCurrent(r.id); setFixing(false); setQ(r.question); }}
                      style={{ flex: '1 1 300px', textAlign: 'left', justifyContent: 'flex-start', ...(r.id === current ? { color: 'var(--accent)' } : {}) }}>
                      <span className="s" style={{ marginRight: 8 }}>{new Date(r.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      {r.question.slice(0, 90)}
                    </button>
                    {r.verdict ? <span className={pillCls(r.verdict === 'right' ? 'good' : 'bad')}>{r.verdict}{r.fix ? ' · fixed' : ''}</span>
                      : f.length ? <span className={pillCls('accent')}>{f[0]}</span> : <span className={pillCls('muted')}>unmarked</span>}
                    {r.testCase ? <span className={pillCls('muted')}>test case</span> : null}
                    <button type="button" className={btnCls('ghost')} aria-label="delete this run" onClick={() => deleteRun(r.id)}>×</button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="s mt">No runs yet. Each run is kept here, whether or not you mark it.</p>}
          <p className="s mt">Exports are one JSON line a run: her conversation and, where you fixed it, the fixed one, both in the 100M's training format.</p>
        </section>
      </div>
    </div>
  );
}
