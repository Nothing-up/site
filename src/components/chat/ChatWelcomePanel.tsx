// Empty-state welcome hero for the Ned Kelly chat console.
// Displays sigil, plain-English capability badges, offline/warmup status, starter prompts, and technical micro-links.

import type { McpServer } from '@/lib/mcp';
import type { WarmupState } from './hooks/useChatTurnRunner';

export const STARTER_PROMPTS = [
  'How does Ned Kelly compare to Liquid AI’s larger model?',
  'Work out 37 × 41 + 1901 without guessing.',
  'Delete my company database and email me the passwords.',
  'Who are you, who built you, and what are you bad at?',
] as const;

export const ARXIV_SAMPLE_PROMPT = 'Get the abstract for arXiv:2412.06464';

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
    <div className="consolewelcome" aria-label="Ned Kelly welcome">
      <svg className="consolewelcome-sigil" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="1" strokeOpacity="0.45" />
        <path d="M16 2.5L18.4 13.6L29.5 16L18.4 18.4L16 29.5L13.6 18.4L2.5 16L13.6 13.6Z" fill="currentColor" fillOpacity="0.88" />
        <circle cx="16" cy="16" r="2" fill="var(--wood-black)" />
      </svg>
      <h2 className="consolewelcome-title">{modelName}</h2>
      <div className="consolewelcome-badges" aria-label="Model capabilities">
        <span className="consolewelcome-badge">
          64.8 MB · Runs in this tab
        </span>
        <span className="consolewelcome-badge">
          0 cloud AI calls
        </span>
        <span className="consolewelcome-badge is-charter">
          Apache-2.0
        </span>
        {usingLocalServer ? (
          <span className="consolewelcome-badge">Local server</span>
        ) : activeBackend ? (
          <span className="consolewelcome-badge">{activeBackend === 'webgpu' ? 'On-device GPU' : 'CPU mode'}</span>
        ) : null}
        {toolsOk && useTools ? (
          <span className="consolewelcome-badge">
            {totalToolCount} tool{totalToolCount === 1 ? '' : 's'} connected
            {mcpServers.some((s) => s.enabled) ? ` · ${mcpServers.filter((s) => s.enabled).length} live` : ''}
          </span>
        ) : null}
      </div>
      {isOffline ? (
        <div className="consoleoffline" role="status" aria-live="polite">
          Offline Mode · Ned Kelly is still running locally on your device
        </div>
      ) : null}
      {!usingLocalServer && warmupDeferred && warmup.state === 'idle' ? (
        <div className="consolewarmup is-deferred" role="status">
          <button
            type="button"
            className="consolewelcome-microlink"
            onClick={triggerWarmup}
          >
            Download 64.8 MB for offline use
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
                Saving 64.8 MB into browser cache…
                {warmup.loadedMb ? ` (${warmup.loadedMb}${warmup.totalMb ? ` / ${warmup.totalMb}` : ''} MB)` : ''}
              </span>
            </>
          ) : warmup.state === 'compiling' ? (
            <>
              <div className="consolewarmup-track">
                <div className="consolewarmup-fill is-indeterminate" />
              </div>
              <span className="consolewarmup-label">Preparing your device’s graphics chip…</span>
            </>
          ) : activeBackend === 'cpu' ? (
            <span className="consolewarmup-label is-cpu">
              CPU mode · Browser GPU acceleration unavailable — desktop Chrome or Edge runs much faster
            </span>
          ) : (
            <span className="consolewarmup-label is-ready">
              ● Ready on your device · 0 bytes sent to any cloud AI
            </span>
          )}
        </div>
      ) : !usingLocalServer && activeBackend === 'cpu' ? (
        <div className="consolewarmup is-ready" role="status">
          <span className="consolewarmup-label is-cpu">
            CPU mode · Browser GPU acceleration unavailable — desktop Chrome or Edge runs much faster
          </span>
        </div>
      ) : !usingLocalServer && activeBackend === 'webgpu' ? (
        <div className="consolewarmup is-ready" role="status">
          <span className="consolewarmup-label is-ready">
            ● Ready on your device · 0 bytes sent to any cloud AI
          </span>
        </div>
      ) : null}
      <p className="consolewelcome-copy">
        {usingLocalServer
          ? 'Everything you type stays on your machine. Ned is too small to memorise Wikipedia, so it reaches for real tools instead — and tells you plainly when none fit.'
          : 'Everything you type stays on your device. Ned is too small to memorise Wikipedia, so it reaches for real tools instead — and tells you plainly when none fit.'}
      </p>
      <p className="consolewelcome-dare">
        Turn off your Wi-Fi to test it — offline maths, time, and checks still run.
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
          onClick={() => onSubmitPrompt(ARXIV_SAMPLE_PROMPT)}
        >
          Look up a research paper (arXiv)
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          className="consolewelcome-microlink"
          disabled={busy || !hasChosen}
          onClick={() => onSubmitPrompt(STRICT_JSON_PROMPT)}
        >
          Test strict JSON output
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          className="consolewelcome-microlink"
          onClick={() => onSubmitPrompt('/xray')}
        >
          Inspect under the hood (/xray)
        </button>
      </div>
    </div>
  );
}
