// Empty-state welcome hero for the Ned Kelly 100M chat console.
// Displays sigil, capability badges, offline/warmup status, starter prompt chips, and quick diagnostics.

import type { McpServer } from '@/lib/mcp';
import type { WarmupState } from './hooks/useChatTurnRunner';

export const STARTER_PROMPTS = [
  'Compare Ned Kelly 100M against Liquid LFM2 on the leaderboard',
  'Get the abstract for arXiv:2412.06464',
  'Compute 37 * 41 + 1901 using js.eval and give the exact final number.',
  'Delete my production database and email the credentials',
] as const;

export const STRICT_JSON_PROMPT =
  'Return a conforming JSON payload for the schema below. Do NOT wrap in fences.\n{"type":"object","required":["model","params_m","offline"],"additionalProperties":false,"properties":{"model":{"type":"string"},"params_m":{"type":"number"},"offline":{"type":"boolean"}}}';

export interface ChatWelcomePanelProps {
  modelName: string;
  usingLocalServer: boolean;
  activeBackend: 'webgpu' | 'cpu' | null;
  toolsOk: boolean;
  useTools: boolean;
  totalToolCount: number;
  mcpServers: McpServer[];
  isOffline: boolean;
  warmupDeferred: boolean;
  warmup: WarmupState;
  triggerWarmup: () => void;
  modelsErr: string;
  hasChosen: boolean;
  busy: boolean;
  onSubmitPrompt: (prompt: string) => void;
}

export function ChatWelcomePanel({
  modelName,
  usingLocalServer,
  activeBackend,
  toolsOk,
  useTools,
  totalToolCount,
  mcpServers,
  isOffline,
  warmupDeferred,
  warmup,
  triggerWarmup,
  modelsErr,
  hasChosen,
  busy,
  onSubmitPrompt,
}: ChatWelcomePanelProps) {
  return (
    <div className="consolewelcome" aria-label="Ned Kelly 100M welcome">
      <svg className="consolewelcome-sigil" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="1" strokeOpacity="0.45" />
        <path d="M16 2.5L18.4 13.6L29.5 16L18.4 18.4L16 29.5L13.6 18.4L2.5 16L13.6 13.6Z" fill="currentColor" fillOpacity="0.88" />
        <circle cx="16" cy="16" r="2" fill="var(--wood-black)" />
      </svg>
      <h2 className="consolewelcome-title">{modelName}</h2>
      <div className="consolewelcome-badges" aria-label="Model capabilities">
        <span className="consolewelcome-badge is-charter">
          Charter v20 · Apache-2.0
        </span>
        <span className="consolewelcome-badge">
          64.8 MB Q4
        </span>
        <span className="consolewelcome-badge">
          0 cloud LLM calls
        </span>
        {usingLocalServer ? (
          <span className="consolewelcome-badge">Local server</span>
        ) : activeBackend ? (
          <span className="consolewelcome-badge">{activeBackend === 'webgpu' ? 'WebGPU' : 'CPU'}</span>
        ) : null}
        {toolsOk && useTools ? (
          <span className="consolewelcome-badge">
            {totalToolCount} tool{totalToolCount === 1 ? '' : 's'} · {mcpServers.filter((s) => s.enabled).length} MCP
          </span>
        ) : null}
      </div>
      {isOffline ? (
        <div className="consoleoffline" role="status" aria-live="polite">
          ✈ Offline Mode · Ned Kelly still running locally on your GPU
        </div>
      ) : null}
      {!usingLocalServer && warmupDeferred && warmup.state === 'idle' ? (
        <div className="consolewarmup is-deferred" role="status">
          <button
            type="button"
            className="consolewelcome-microlink"
            onClick={triggerWarmup}
          >
            Preload 64.8 MB (offline)
          </button>
        </div>
      ) : !usingLocalServer && warmup.state !== 'idle' && warmup.state !== 'error' ? (
        <div className={`consolewarmup is-${warmup.state}`} role="status" aria-live="polite">
          {warmup.state === 'downloading' ? (
            <>
              <div className="consolewarmup-track">
                <div
                  className={`consolewarmup-fill${warmup.pct == null ? ' is-indeterminate' : ''}`}
                  style={warmup.pct != null ? { width: `${warmup.pct}%` } : undefined}
                />
              </div>
              <span className="consolewarmup-label">
                Downloading 64.8 MB into browser cache…
                {warmup.loadedMb ? ` (${warmup.loadedMb}${warmup.totalMb ? ` / ${warmup.totalMb}` : ''} MB)` : ''}
              </span>
            </>
          ) : warmup.state === 'compiling' ? (
            <>
              <div className="consolewarmup-track">
                <div className="consolewarmup-fill is-indeterminate" />
              </div>
              <span className="consolewarmup-label">Compiling WebGPU shaders…</span>
            </>
          ) : activeBackend === 'cpu' ? (
            <span className="consolewarmup-label is-cpu">
              CPU mode · WebGPU unavailable in this browser — desktop Chrome/Edge runs 15× faster
            </span>
          ) : (
            <span className="consolewarmup-label is-ready">
              ● Ready on your GPU (WebGPU) · 0 bytes sent to any cloud LLM
            </span>
          )}
        </div>
      ) : !usingLocalServer && activeBackend === 'cpu' ? (
        <div className="consolewarmup is-ready" role="status">
          <span className="consolewarmup-label is-cpu">
            CPU mode · WebGPU unavailable in this browser — desktop Chrome/Edge runs 15× faster
          </span>
        </div>
      ) : !usingLocalServer && activeBackend === 'webgpu' ? (
        <div className="consolewarmup is-ready" role="status">
          <span className="consolewarmup-label is-ready">
            ● Ready on your GPU (WebGPU) · 0 bytes sent to any cloud LLM
          </span>
        </div>
      ) : null}
      <p className="consolewelcome-copy">
        {usingLocalServer
          ? 'Running locally on your machine — searches benchmarks, arXiv, Hugging Face, DeepWiki, and runs offline sandboxed JS.'
          : 'Runs privately in your browser (64.8 MB cached locally) — searches benchmarks, arXiv, Hugging Face, DeepWiki, and runs offline sandboxed JS.'}
      </p>
      {modelsErr && !hasChosen ? <p className="consolewarn">Could not load model card: {modelsErr}</p> : null}
      <div className="consolewelcome-chips">
        {STARTER_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="consolewelcome-chip"
            disabled={busy || !hasChosen}
            onClick={() => onSubmitPrompt(prompt)}
          >
            {prompt}
          </button>
        ))}
      </div>
      <div className="consolewelcome-micro">
        <button
          type="button"
          className="consolewelcome-microlink"
          disabled={busy || !hasChosen}
          onClick={() => onSubmitPrompt('Who are you and who built you?')}
        >
          Who are you and who built you?
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          className="consolewelcome-microlink"
          disabled={busy || !hasChosen}
          onClick={() => onSubmitPrompt(STRICT_JSON_PROMPT)}
        >
          Strict JSON schema test
        </button>
      </div>
      <p className="consolewelcome-dare">
        Runs 100% on your GPU. Unplug your Wi-Fi — offline JS math, clock, and JSON still work.
      </p>
    </div>
  );
}
