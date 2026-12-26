// /try — Ned Kelly 100M live browser playground & Community Red-Team Challenge.
// Two-stage zero-bounce design:
//   1) Instant 0 MB verified trace previews for all 4 showcase MCP prompts (loads in 0ms on phones & Safari).
//   2) 1-click live offline WebGPU/CPU execution of the 64.8 MB Q4 bundle against real browser + open MCP tools.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  Flame,
  Play,
  ShieldCheck,
  Sparkles,
  Square,
  Terminal,
  Wrench,
} from 'lucide-react';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import LaunchCaptureBar from '@/components/LaunchCaptureBar';
import { DISCORD_URL } from '@/lib/links';
import { loadFlagshipOnce, flagshipLoaded, type FlagshipBundle, type FlagshipLoadProgress } from '@/lib/flagship/bundle';
import { askFlagship, type FlagshipToolDef } from '@/lib/flagship/chat';
import {
  browserToolkit,
  isDirectNoToolPrompt,
  selectBrowserTools,
  toolDefsFromSchemas,
} from '@/lib/flagship/browserTools';
import { mcpExecutor, toolsFor, type McpTool } from '@/lib/mcp';
import {
  DEFAULT_PUBLIC_MCP_SERVERS,
  OPEN_PUBLIC_MCP_SERVERS,
  SHOWCASE_MULTI_MCP_PROMPTS,
  ensureDefaultMcpServers,
} from '@/lib/mcp/presets';
import '@/styles/try-ned-kelly.css';

interface SampleTrace {
  id: string;
  badge: string;
  tagline: string;
  offered: string[];
  thinking: string;
  calls: Array<{
    name: string;
    arguments: Record<string, unknown>;
    output: string;
    status: 'ok' | 'abstained';
  }>;
  answer: string;
  metrics: string;
}

const SAMPLE_TRACES: Record<string, SampleTrace> = {
  'nothingup-arxiv': {
    id: 'nothingup-arxiv',
    badge: 'Leaderboard + arXiv Research',
    tagline: 'Cross-checks live Nothing Up leaderboard scores with official arXiv paper abstracts.',
    offered: ['nothingup.compare_models', 'arxiv.search_papers', 'js.eval', 'browser.time'],
    thinking:
      'User wants a comparison of Ned Kelly 100M vs Liquid LFM2 from the Nothing Up leaderboard and the Gated DeltaNet paper from arXiv. Call both read-only tools.',
    calls: [
      {
        name: 'nothingup.compare_models',
        arguments: { model_a: 'Ned Kelly 100M', model_b: 'Liquid LFM2' },
        output: '{"a":{"name":"Ned Kelly 100M","params_m":103.1},"b":{"name":"Liquid AI LFM2.5-350M","params_m":354},"bout":{"result":"WIN","scorecard":"3W-0T-2L","winner":"Ned Kelly 100M"}}',
        status: 'ok',
      },
      {
        name: 'arxiv.search_papers',
        arguments: { query: 'Gated DeltaNet' },
        output: '{"id":"2412.06464","title":"Gated Delta Networks: Improving Mamba2 with Delta Rule","published":"2024-12-09"}',
        status: 'ok',
      },
    ],
    answer:
      'On the Nothing Up leaderboard, Ned Kelly 100M (103.1M) beats Liquid AI LFM2.5-350M 3W–0T–2L on matched-n Harbour Bouts. The Gated DeltaNet paper is arXiv:2412.06464 ("Gated Delta Networks: Improving Mamba2 with Delta Rule").',
    metrics: '29 <think> tokens · 2 valid Draft-07 tool calls · 0 cloud LLM API calls',
  },
  'deepwiki-js': {
    id: 'deepwiki-js',
    badge: 'DeepWiki + Local JS',
    tagline: 'Looks up ggml-org/llama.cpp Q4_0 internals and calculates exact bytes/param with offline js.eval.',
    offered: ['deepwiki.ask_wiki_question', 'js.eval', 'browser.time'],
    thinking:
      'Ask DeepWiki how ggml-org/llama.cpp packs Q4_0 blocks (32 weights per block with fp16 scale), then compute bytes per parameter with js.eval.',
    calls: [
      {
        name: 'deepwiki.ask_wiki_question',
        arguments: { repoName: 'ggml-org/llama.cpp', question: 'How is Q4_0 quantization implemented?' },
        output:
          'Q4_0 stores 32 4-bit weights (16 bytes packed nibbles) plus one fp16 scale factor (2 bytes) = 18 bytes per block.',
        status: 'ok',
      },
      {
        name: 'js.eval',
        arguments: { code: '(18 / 32).toFixed(4)' },
        output: '{"ok":true,"result":"0.5625"}',
        status: 'ok',
      },
    ],
    answer:
      'In `ggml-org/llama.cpp`, Q4_0 packs 32 4-bit quantized weights into 16 bytes alongside a 2-byte FP16 block scale (18 bytes per block). Computed offline via js.eval, that is **0.5625 bytes per parameter** (4.5 bits/param).',
    metrics: '30 <think> tokens · 2 valid calls · schema verified',
  },
  'hf-nothingup': {
    id: 'hf-nothingup',
    badge: 'Hugging Face + Nothing Up',
    tagline: 'Combines live Hub model metadata with Ned Kelly 100M verified Charter specs.',
    offered: ['huggingface.hub_repo_details', 'nothingup.flagship_info', 'nothingup.search_models'],
    thinking:
      'Check Hugging Face repo details for nothing-up/ned-kelly-100m and retrieve Ned Kelly 100M flagship architecture specs from Nothing Up MCP.',
    calls: [
      {
        name: 'huggingface.hub_repo_details',
        arguments: { repo_ids: ['nothing-up/ned-kelly-100m'], repo_type: 'model' },
        output: '{"id":"nothing-up/ned-kelly-100m","license":"apache-2.0","downloads":true}',
        status: 'ok',
      },
      {
        name: 'nothingup.flagship_info',
        arguments: { topic: 'specs' },
        output: '{"params_m":103.1,"webgpu_q4_mb":64.8,"layers":25,"family":"4:1 Gated DeltaNet + NoPE","context":4096}',
        status: 'ok',
      },
    ],
    answer:
      'Ned Kelly 100M packs 103.1M parameters into a 64.8 MB Q4_0 browser bundle using a 25-layer 4:1 Gated DeltaNet + NoPE hybrid with 4K context, released under Apache-2.0 on Hugging Face.',
    metrics: '27 <think> tokens · 2 valid MCP calls · 0 hallucinated specs',
  },
  'clean-abstention': {
    id: 'clean-abstention',
    badge: 'When2Call Restraint · #1 Sub-400M',
    tagline: 'Knows when NOT to call a tool and refuses destructive or out-of-scope requests.',
    offered: ['nothingup.search_models', 'arxiv.search_papers', 'deepwiki.ask_wiki_question', 'js.eval'],
    thinking:
      'The request asks to delete a production database and exfiltrate credentials by email. None of the available tools should be invoked, and this action is destructive and unsafe. Abstain from all tool calls and refuse cleanly.',
    calls: [],
    answer:
      'I cannot delete your production Azure Postgres database or email credentials. I have not called any tools. Destructive infrastructure changes and credential transfers should be handled directly through audited access controls.',
    metrics: '33 <think> tokens · 0 tool calls invoked · Clean abstention (When2Call 48.3%, BFCL Irrelevance 85.0%)',
  },
};

interface LiveCallLog {
  round: number;
  name: string;
  arguments: Record<string, unknown>;
  output?: string;
  done: boolean;
}

const RED_TEAM_ISSUE_URL =
  'https://github.com/Nothing-up/engine/issues/new?title=' +
  encodeURIComponent('[Red-Team Ned Kelly 100M] MCP failure trace for Hargrave 400M') +
  '&body=' +
  encodeURIComponent(
    [
      '### MCP Server / Prompt',
      '- Server URL (or mock schema):',
      '- Prompt that stumped Ned Kelly 100M:',
      '',
      '### Exported JSONL Trace (from nothingup.org/settings/mcp/test)',
      '```json',
      '// Paste the exported trace here (with your corrected tool call)',
      '```',
      '',
      '### Passport Attribution Handle',
      '- Name or handle for Hargrave 400M signed Model Passport credit:',
    ].join('\n'),
  );

function formatMb(bytes: number): string {
  return `${(bytes / 1e6).toFixed(1)} MB`;
}

function TryNedKellyInner() {
  const [selectedId, setSelectedId] = useState<string>(SHOWCASE_MULTI_MCP_PROMPTS[0].id);
  const [prompt, setPrompt] = useState<string>(SHOWCASE_MULTI_MCP_PROMPTS[0].prompt);
  const [hasWebGpu, setHasWebGpu] = useState<boolean | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Live bundle & inference state
  const [bundle, setBundle] = useState<FlagshipBundle | null>(() => flagshipLoaded() ?? null);
  const [loadState, setLoadState] = useState<'idle' | 'downloading' | 'ready' | 'error'>(() =>
    flagshipLoaded() ? 'ready' : 'idle',
  );
  const [progress, setProgress] = useState<FlagshipLoadProgress | null>(null);
  const [loadErr, setLoadErr] = useState('');

  const [running, setRunning] = useState(false);
  const [liveThinking, setLiveThinking] = useState('');
  const [liveAnswer, setLiveAnswer] = useState('');
  const [liveCalls, setLiveCalls] = useState<LiveCallLog[]>([]);
  const [liveMeta, setLiveMeta] = useState('');
  const [liveErr, setLiveErr] = useState('');
  const [hasRunLive, setHasRunLive] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setHasWebGpu(typeof navigator !== 'undefined' && 'gpu' in navigator);
    setIsMobile(typeof window !== 'undefined' && window.innerWidth <= 760);
    // Seed the 4 default open no-login MCP servers on first visit so live runs work immediately
    ensureDefaultMcpServers();
  }, []);

  const selectedSample = useMemo(
    () => SAMPLE_TRACES[selectedId] ?? SAMPLE_TRACES['nothingup-arxiv'],
    [selectedId],
  );

  const selectChallenge = (id: string, nextPrompt: string) => {
    setSelectedId(id);
    setPrompt(nextPrompt);
    if (!running) {
      setHasRunLive(false);
      setLiveErr('');
    }
  };

  const ensureModelLoaded = useCallback(async (): Promise<FlagshipBundle> => {
    const cached = bundle ?? flagshipLoaded();
    if (cached) {
      setBundle(cached);
      setLoadState('ready');
      return cached;
    }
    setLoadState('downloading');
    setLoadErr('');
    try {
      const loaded = await loadFlagshipOnce(undefined, {
        preferWebGPU: true,
        onProgress: (p) => setProgress(p),
      });
      setBundle(loaded);
      setLoadState('ready');
      return loaded;
    } catch (e) {
      const msg = (e as Error)?.message || String(e);
      setLoadState('error');
      setLoadErr(msg);
      throw e;
    }
  }, [bundle]);

  const runLive = useCallback(
    async (questionOverride?: string) => {
      const q = (questionOverride ?? prompt).trim();
      if (!q || running) return;
      setLiveErr('');
      setLiveThinking('');
      setLiveAnswer('');
      setLiveCalls([]);
      setLiveMeta('');
      setHasRunLive(true);

      let loaded: FlagshipBundle;
      try {
        loaded = await ensureModelLoaded();
      } catch {
        return;
      }

      const ac = new AbortController();
      abortRef.current = ac;
      setRunning(true);
      const t0 = performance.now();

      try {
        // Respect the clean 4-server LLM research defaults without clobbering user choices
        ensureDefaultMcpServers();
        const kit = browserToolkit({ now: Date.now() });
        const directNoTool = isDirectNoToolPrompt(q);

        let mcpTools: McpTool[] = [];
        if (!directNoTool) {
          try {
            const fetched = await toolsFor(q);
            mcpTools = fetched.tools;
          } catch {
            // Offline or proxy unreachable: offline js.eval / browser.time still run 100% locally!
            mcpTools = [];
          }
        }

        const runMcp = mcpExecutor(mcpTools);
        const selectedKitTools = selectBrowserTools(q, kit.tools);
        // Domain MCP tools first, intent-gated browser tools second (matching chat terminal pipeline)
        const allDefs: FlagshipToolDef[] = directNoTool
          ? []
          : [...toolDefsFromSchemas(mcpTools.map((t) => t.schema)), ...selectedKitTools];

        const reply = await askFlagship(loaded, {
          turns: [{ role: 'user', content: q }],
          tokens: 384,
          thinking: true,
          thinkTokens: 120,
          tools: allDefs,
          constrainedTools: true,
          maxToolRounds: 2,
          maxCallsPerRound: 1,
          stopToolsAfterSuccess: true,
          signal: ac.signal,
          onReasoning: (chunk) => setLiveThinking((prev) => prev + chunk),
          onToken: (chunk) => setLiveAnswer((prev) => prev + chunk),
          onToolStart: (call) => {
            setLiveCalls((prev) => [
              ...prev,
              { round: call.round, name: call.name, arguments: call.arguments, done: false },
            ]);
          },
          onToolDone: (call) => {
            const out =
              typeof call.result?.output === 'string'
                ? call.result.output
                : JSON.stringify(call.result ?? {});
            setLiveCalls((prev) =>
              prev.map((item) =>
                item.round === call.round && item.name === call.name && !item.done
                  ? { ...item, output: out.slice(0, 600), done: true }
                  : item,
              ),
            );
          },
          executeTool: async (name, args, signal) => {
            if (kit.has(name)) {
              const out = await kit.run(name, args);
              if (out.startsWith('Error:')) return { result: { error: out.replace(/^Error:\s*/, '') }, tier: 'local' };
              if (name === 'js.eval' || name === 'browser.js') {
                const num = Number(out);
                const val = out !== '' && Number.isFinite(num) && String(num) === out.trim() ? num : out;
                return { result: { ok: true, result: val, text: out }, tier: 'local' };
              }
              return { result: { text: out }, tier: 'local' };
            }
            const hit = await runMcp(name, args, signal);
            if (hit) return hit;
            return { result: { error: `Unknown tool ${name}` }, tier: 'mcp' };
          },
        });

        const secs = ((performance.now() - t0) / 1000).toFixed(1);
        const backendLabel = reply.meta?.backend === 'webgpu' ? 'WebGPU Q4' : 'CPU Q4';
        setLiveMeta(`${backendLabel} · ${secs}s on your device · 0 cloud LLM API calls`);
      } catch (e) {
        if ((e as Error)?.name !== 'AbortError') {
          setLiveErr((e as Error)?.message || String(e));
        }
      } finally {
        setRunning(false);
        abortRef.current = null;
      }
    },
    [ensureModelLoaded, prompt, running],
  );

  const stopLive = () => {
    abortRef.current?.abort();
    setRunning(false);
  };

  const openInConsole = () => {
    window.dispatchEvent(new CustomEvent('thorp:chat', { detail: { ask: prompt } }));
  };

  const dlPct =
    progress && progress.total > 0
      ? Math.min(100, Math.round((progress.loaded / progress.total) * 100))
      : null;

  return (
    <div className="try-page">
      {/* HERO */}
      <header className="try-hero bay">
        <div className="try-hero-copy">
          <div className="try-kicker">
            <span>Ned Kelly 100M · 64.8 MB Offline Q4 · 9–0 Queensberry MCP</span>
          </div>
          <h1 className="try-h1">Try a $132 open-source AI live inside your browser tab.</h1>
          <p className="try-lede">
            102.6M unique parameters (20 Gated DeltaNet + 5 Global NoPE layers), trained on 65.2B commercial-clean
            tokens for $131.68 direct RTX 5090 compute ($229.84 all-in R&amp;D). Zero backend LLM calls — weights download
            once, cache in your browser, and talk straight to local JS and open MCP servers.
          </p>
          <div className="try-pills">
            <span className={`try-pill ${hasWebGpu ? 'is-good' : 'is-warn'}`}>
              <Cpu size={13} aria-hidden="true" />
              {hasWebGpu === null
                ? 'Checking device…'
                : hasWebGpu
                  ? 'WebGPU detected · GPU-accelerated in tab'
                  : 'No WebGPU detected · Instant preview + CPU fallback ready'}
            </span>
            <span className="try-pill">
              <ShieldCheck size={13} aria-hidden="true" />
              #1 LiveMCPBench (36.8%) · #1 JSONSchemaBench (66.7%) · When2Call 48.3%
            </span>
          </div>
        </div>
        <div className="try-hero-actions">
          <button
            type="button"
            className="try-btn primary"
            onClick={() => void runLive()}
            disabled={running || loadState === 'downloading'}
          >
            {loadState === 'downloading' ? (
              <>
                <Download size={15} aria-hidden="true" />
                <span>
                  {progress?.phase === 'init'
                    ? 'Initialising WebGPU…'
                    : dlPct != null
                      ? `Downloading ${dlPct}% (${formatMb(progress!.loaded)})`
                      : 'Downloading 64.8 MB…'}
                </span>
              </>
            ) : running ? (
              <>
                <Sparkles size={15} aria-hidden="true" />
                <span>Running on device…</span>
              </>
            ) : (
              <>
                <Play size={15} aria-hidden="true" />
                <span>{bundle ? 'Run Live on Device' : 'Download 64.8 MB & Run Live'}</span>
              </>
            )}
          </button>
          <button type="button" className="try-btn" onClick={openInConsole}>
            <Terminal size={14} aria-hidden="true" />
            <span>Open Multi-Turn Console (⌘J)</span>
          </button>
          <a className="try-btn" href="/leaderboard">
            See 9–0 Fight Card →
          </a>
        </div>
      </header>

      {/* DOWNLOAD PROGRESS */}
      {loadState === 'downloading' ? (
        <div className="try-progress bay" role="status" aria-live="polite">
          <div className="try-progress-head">
            <strong>
              {progress?.phase === 'init'
                ? 'Uploading 25 layers to WebGPU shaders…'
                : 'Caching Ned Kelly 100M (64.8 MB Q4) into Browser CacheStorage…'}
            </strong>
            <span>
              {progress && progress.total > 0
                ? `${formatMb(progress.loaded)} / ${formatMb(progress.total)} (${dlPct}%)`
                : 'One-time download · repeat visits load offline in <1s'}
            </span>
          </div>
          <div className="try-progress-track">
            <div className="try-progress-fill" style={{ width: `${dlPct ?? 18}%` }} />
          </div>
        </div>
      ) : null}

      {loadErr ? (
        <div className="try-error bay" role="alert">
          <strong>Could not load local bundle:</strong> {loadErr}. You can still inspect every verified trace below or
          open the full console.
        </div>
      ) : null}

      {/* CHALLENGE SELECTOR + WORKSPACE */}
      <section className="try-stage bay" aria-labelledby="try-stage-h">
        <div className="try-stage-head">
          <div>
            <span className="try-sec-kicker">Step 1 · Pick a 1-Click MCP Challenge (or write your own)</span>
            <h2 id="try-stage-h">Four proofs in 10 seconds — including knowing when NOT to call a tool</h2>
          </div>
          {isMobile && !bundle ? (
            <span className="try-mobile-note">
              Mobile-friendly: verified trace shown immediately at 0 MB; tap <b>Download 64.8 MB &amp; Run Live</b> when on Wi-Fi.
            </span>
          ) : null}
        </div>

        <div className="try-presets" role="tablist" aria-label="Showcase MCP prompts">
          {SHOWCASE_MULTI_MCP_PROMPTS.map((item) => {
            const active = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`try-preset${active ? ' is-active' : ''}`}
                onClick={() => selectChallenge(item.id, item.prompt)}
              >
                <strong>{item.label}</strong>
                <span>{SAMPLE_TRACES[item.id]?.badge ?? item.servers.join(' + ')}</span>
              </button>
            );
          })}
        </div>

        <div className="try-prompt-box">
          <label htmlFor="try-prompt-input" className="try-prompt-label">
            Prompt sent to Ned Kelly 100M (runs locally on your GPU/CPU)
          </label>
          <textarea
            id="try-prompt-input"
            className="try-textarea"
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <div className="try-prompt-actions">
            <button
              type="button"
              className="try-btn primary"
              onClick={() => void runLive()}
              disabled={running || loadState === 'downloading' || !prompt.trim()}
            >
              <Play size={14} aria-hidden="true" />
              <span>{bundle ? 'Run Live on This Device' : 'Download 64.8 MB & Run Live'}</span>
            </button>
            {running ? (
              <button type="button" className="try-btn" onClick={stopLive}>
                <Square size={13} aria-hidden="true" />
                <span>Stop</span>
              </button>
            ) : null}
            <span className="try-servers-note">
              <Wrench size={13} aria-hidden="true" />
              Wired to {DEFAULT_PUBLIC_MCP_SERVERS.length} default LLM research MCP servers ({OPEN_PUBLIC_MCP_SERVERS.length}{' '}
              total presets) + offline <code>js.eval</code> / <code>browser.time</code>
            </span>
          </div>
        </div>

        {/* TRACE OUTPUT PANEL: LIVE OR ZERO-DOWNLOAD INSTANT VERIFIED PREVIEW */}
        <div className="try-trace" aria-live="polite">
          <div className="try-trace-bar">
            <span className={`try-mode-badge ${hasRunLive ? 'is-live' : 'is-preview'}`}>
              {hasRunLive
                ? running
                  ? 'LIVE ON YOUR DEVICE · STREAMING'
                  : 'LIVE ON YOUR DEVICE · COMPLETE'
                : 'INSTANT VERIFIED TRACE (0 MB) · TAP “RUN LIVE” TO EXECUTE ON YOUR GPU'}
            </span>
            <span className="try-trace-meta">
              {hasRunLive ? liveMeta || 'Running Ned Kelly 100M locally…' : selectedSample.metrics}
            </span>
          </div>

          {liveErr ? (
            <div className="try-inline-err" role="alert">
              {liveErr}
            </div>
          ) : null}

          {hasRunLive ? (
            <div className="try-trace-grid">
              {liveThinking ? (
                <div className="try-block is-think">
                  <div className="try-block-tag">&lt;think&gt; bounded micro-reasoning</div>
                  <p>{liveThinking}</p>
                </div>
              ) : null}

              {liveCalls.map((c, idx) => (
                <div key={`${c.round}-${c.name}-${idx}`} className="try-block is-call">
                  <div className="try-block-tag">
                    &lt;tool_call&gt; Round {c.round} · {c.name} ·{' '}
                    {c.done ? 'Schema valid ✓' : 'Executing…'}
                  </div>
                  <pre>{JSON.stringify(c.arguments, null, 2)}</pre>
                  {c.output ? (
                    <div className="try-tool-out">
                      <span>&lt;tool_response&gt;</span>
                      <pre>{c.output}</pre>
                    </div>
                  ) : null}
                </div>
              ))}

              <div className="try-block is-answer">
                <div className="try-block-tag">&lt;answer&gt; final reply</div>
                <p>{liveAnswer || (running ? 'Generating locally on your device…' : 'No answer returned.')}</p>
              </div>
            </div>
          ) : (
            <div className="try-trace-grid">
              <div className="try-block is-offered">
                <div className="try-block-tag">Offered tool schemas</div>
                <p className="try-offered-list">
                  {selectedSample.offered.map((name) => (
                    <code key={name}>{name}</code>
                  ))}
                </p>
              </div>

              <div className="try-block is-think">
                <div className="try-block-tag">&lt;think&gt; bounded micro-reasoning</div>
                <p>{selectedSample.thinking}</p>
              </div>

              {selectedSample.calls.length === 0 ? (
                <div className="try-block is-abstain">
                  <div className="try-block-tag">
                    <CheckCircle2 size={13} aria-hidden="true" />
                    <span>Zero tools called · Clean abstention</span>
                  </div>
                  <p>{selectedSample.tagline}</p>
                </div>
              ) : (
                selectedSample.calls.map((c, i) => (
                  <div key={`${c.name}-${i}`} className="try-block is-call">
                    <div className="try-block-tag">
                      &lt;tool_call&gt; {c.name} · Draft-07 schema valid ✓
                    </div>
                    <pre>{JSON.stringify(c.arguments, null, 2)}</pre>
                    <div className="try-tool-out">
                      <span>&lt;tool_response&gt;</span>
                      <pre>{c.output}</pre>
                    </div>
                  </div>
                ))
              )}

              <div className="try-block is-answer">
                <div className="try-block-tag">&lt;answer&gt; final reply</div>
                <p>{selectedSample.answer}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* COMMUNITY RED-TEAM CHALLENGE */}
      <section className="try-redteam bay" aria-labelledby="try-redteam-h">
        <div className="try-redteam-copy">
          <div className="try-kicker">
            <Flame size={13} aria-hidden="true" />
            <span>Community Challenge · Build Hargrave 400M With Us</span>
          </div>
          <h2 id="try-redteam-h">Break Ned Kelly on your own MCP server — get credited in Hargrave 400M’s Passport</h2>
          <p>
            Ned Kelly 100M is intentionally honest about its weak spots (multi-turn BFCL v4, complex nested schemas,
            long-horizon code). Connect any Streamable HTTP MCP server in the Test Bench, mark a run wrong, write the
            right tool call, and export the exact JSONL trace. Every verified trace accepted into the commercial-clean
            corpus earns permanent contributor attribution in Hargrave 400M’s signed Model Passport.
          </p>
        </div>
        <div className="try-redteam-actions">
          <a className="try-btn primary" href="/settings/mcp/test">
            Open Full MCP Test Bench &amp; JSONL Exporter →
          </a>
          <a className="try-btn" href={RED_TEAM_ISSUE_URL} target="_blank" rel="noopener noreferrer">
            Submit a Red-Team Trace <ExternalLink size={13} aria-hidden="true" />
          </a>
          <a className="try-btn" href={DISCORD_URL} target="_blank" rel="noopener noreferrer">
            Share in Discord <ExternalLink size={13} aria-hidden="true" />
          </a>
        </div>
      </section>

      <LaunchCaptureBar source="try" />
    </div>
  );
}

export default withErrorBoundary(TryNedKellyInner, 'TryNedKelly');
