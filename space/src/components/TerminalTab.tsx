import { useEffect, useRef, type KeyboardEvent } from 'react';
import {
  Download,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { MISSION_CARDS, formatBytesMb, type MissionCard } from '../lib/spaceConfig';
import { TurnCard, type SpaceTurn } from './TurnCard';

export interface EngineLoadStatus {
  state: 'idle' | 'downloading' | 'compiling' | 'ready' | 'error';
  loaded: number;
  total: number;
  backend: 'webgpu' | 'cpu';
  cached: boolean;
  error?: string;
}

interface TerminalTabProps {
  turns: SpaceTurn[];
  draft: string;
  onDraftChange: (val: string) => void;
  onSend: (overridePrompt?: string) => void;
  onMissionClick: (card: MissionCard) => void;
  onAbort: () => void;
  onNewChat: () => void;
  onInspectRawWire: (turn: SpaceTurn) => void;
  onCopyShareLink: (turn: SpaceTurn) => void;
  onStartLoad: () => void;
  generating: boolean;
  thinkEnabled: boolean;
  onToggleThink: () => void;
  toolsEnabled: boolean;
  onToggleTools: () => void;
  engine: EngineLoadStatus;
  queuedPrompt: string | null;
  isOnline: boolean;
}

export function TerminalTab({
  turns,
  draft,
  onDraftChange,
  onSend,
  onMissionClick,
  onAbort,
  onNewChat,
  onInspectRawWire,
  onCopyShareLink,
  onStartLoad,
  generating,
  thinkEnabled,
  onToggleThink,
  toolsEnabled,
  onToggleTools,
  engine,
  queuedPrompt,
  isOnline,
}: TerminalTabProps) {
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(150, Math.max(24, el.scrollHeight))}px`;
  }, [draft]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns.length, generating]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape' && generating) {
      e.preventDefault();
      onAbort();
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!generating && draft.trim()) onSend();
    }
  };

  const pct =
    engine.total > 0 ? Math.min(100, Math.round((engine.loaded / engine.total) * 100)) : 0;

  return (
    <div className="nk-terminal">
      <div className="nk-terminal-feed nk-scroll">
        <div className="nk-terminal-inner">
          {turns.length === 0 && (
            <section className="nk-hero-strip">
              <div>
                <div className="nk-kicker">
                  Nothing Up · Apache-2.0 · Zero Cloud LLM Calls
                </div>
                <h1 className="nk-h1">Ned Kelly 100M — Live Browser MCP Agent</h1>
                <p>
                  64.8 MB 4:1 hybrid model (20 Gated DeltaNet + 5 Global NoPE layers) running
                  directly inside your browser via WebGPU (with automatic CPU fallback). Trained on
                  65.1B clean tokens for <strong>US$131.68</strong> direct compute (US$229.84 all-in)
                  · <strong>9–0</strong> matched-n MCP record.
                </p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
                <span className="nk-badge nk-badge-brass">#1 LiveMCPBench 36.8%</span>
                <span className="nk-badge nk-badge-emerald">#1 JSONSchemaBench 66.7%</span>
                <span className="nk-badge nk-badge-cyan">48.3% When2Call</span>
              </div>
            </section>
          )}

          {engine.state === 'idle' && (
            <div className="nk-load-banner">
              <div>
                <strong style={{ color: '#eab557', fontSize: 13.5 }}>
                  Ready to load Ned Kelly 100M (64.8 MB) into this browser tab
                </strong>
                <div className="nk-muted" style={{ fontSize: 12 }}>
                  Cached once in CacheStorage (<span className="nk-mono">nothingup-flagship-v6</span>). Click any mission card to
                  load &amp; run automatically.
                </div>
              </div>
              <button type="button" className="nk-btn nk-btn-primary" onClick={onStartLoad}>
                <Download size={14} />
                Load 64.8 MB into Browser
              </button>
            </div>
          )}

          {(engine.state === 'downloading' || engine.state === 'compiling') && (
            <div className="nk-load-banner">
              <div style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong
                    style={{
                      color: '#eab557',
                      fontSize: 12.5,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                    }}
                  >
                    <Loader2 size={14} className="nk-spin" />
                    {engine.state === 'compiling'
                      ? 'Compiling WebGPU shaders & verifying buffers…'
                      : `Downloading weights… ${formatBytesMb(engine.loaded)} / ${
                          engine.total > 0 ? formatBytesMb(engine.total) : '64.8'
                        } MB`}
                  </strong>
                  <span className="nk-mono" style={{ fontSize: 11.5, color: '#eab557' }}>
                    {engine.state === 'compiling' ? '99%' : `${pct}%`}
                  </span>
                </div>
                <div className="nk-load-bar-track">
                  <div
                    className="nk-load-bar-fill"
                    style={{ width: `${engine.state === 'compiling' ? 96 : Math.max(4, pct)}%` }}
                  />
                </div>
                {queuedPrompt && (
                  <div className="nk-mono" style={{ fontSize: 11, color: '#82dbe9', marginTop: 6 }}>
                    Queued mission — will auto-run the instant shaders compile: “{queuedPrompt.slice(0, 72)}…”
                  </div>
                )}
              </div>
            </div>
          )}

          {engine.state === 'error' && (
            <div className="nk-error-box">
              <strong>Could not load local model bundle:</strong> {engine.error}
            </div>
          )}

          {engine.state === 'ready' && (
            <div className="nk-airplane-tip">
              <WifiOff size={14} style={{ flexShrink: 0 }} />
              <span>
                {isOnline ? (
                  <>
                    <strong>Sceptic test:</strong> Once cached, toggle Airplane Mode / DevTools
                    Offline right now and run <strong>Offline Q4 Math</strong> or{' '}
                    <strong>Clean Abstention</strong> — Ned Kelly still runs purely on your GPU.
                  </>
                ) : (
                  <>
                    <strong>OFFLINE VERIFIED ✓</strong> — You are disconnected from the internet,
                    and Ned Kelly 100M is still running locally with zero cloud LLM calls.
                  </>
                )}
              </span>
            </div>
          )}

          {turns.length === 0 && (
            <section>
              <div className="nk-kicker" style={{ marginBottom: 8 }}>
                6 One-Click Mission Cards (click during download to queue &amp; auto-run)
              </div>
              <div className="nk-mission-grid">
                {MISSION_CARDS.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    className={`nk-mission-card${card.offlineSafe ? ' offline-card' : ''}`}
                    onClick={() => onMissionClick(card)}
                  >
                    <div className="nk-mission-card-top">
                      <span
                        className={`nk-badge ${
                          card.kind === 'mcp'
                            ? 'nk-badge-cyan'
                            : card.kind === 'offline' || card.kind === 'abstain'
                              ? 'nk-badge-emerald'
                              : 'nk-badge-brass'
                        }`}
                      >
                        {card.badge}
                      </span>
                      {card.offlineSafe && (
                        <span className="nk-mono" style={{ fontSize: 10, color: '#6fd69b' }}>
                          Offline ✓
                        </span>
                      )}
                    </div>
                    <div className="nk-mission-title">{card.title}</div>
                    <div className="nk-mission-sub">{card.subtitle}</div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {turns.map((turn) => (
            <TurnCard
              key={turn.id}
              turn={turn}
              onInspectRawWire={onInspectRawWire}
              onCopyShareLink={onCopyShareLink}
            />
          ))}

          {turns.length > 0 && !generating && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingTop: 4 }}>
              {MISSION_CARDS.slice(0, 4).map((card) => (
                <button
                  key={card.id}
                  type="button"
                  className="nk-btn nk-btn-sm"
                  onClick={() => onMissionClick(card)}
                >
                  {card.title}
                </button>
              ))}
            </div>
          )}

          <div ref={feedEndRef} />
        </div>
      </div>

      <div className="nk-composer-wrap">
        <div className="nk-composer-inner">
          <div className="nk-composer-box">
            <textarea
              ref={textareaRef}
              className="nk-textarea"
              rows={1}
              value={draft}
              onChange={(e) => onDraftChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask Ned Kelly 100M — try a live MCP query, js.eval math, or an unsafe prompt to test abstention…"
              aria-label="Prompt for Ned Kelly 100M"
            />
            {generating ? (
              <button type="button" className="nk-btn nk-btn-danger" onClick={onAbort}>
                <Square size={13} fill="currentColor" />
                Stop
              </button>
            ) : (
              <button
                type="button"
                className="nk-btn nk-btn-primary"
                onClick={() => onSend()}
                disabled={!draft.trim()}
              >
                <Send size={13} />
                Run
              </button>
            )}
          </div>

          <div className="nk-composer-bar">
            <div className="nk-toggle-group">
              <button
                type="button"
                className={`nk-toggle-pill${thinkEnabled ? ' on' : ''}`}
                onClick={onToggleThink}
                aria-pressed={thinkEnabled}
              >
                <Sparkles size={11} />
                Think: {thinkEnabled ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                className={`nk-toggle-pill${toolsEnabled ? ' on' : ''}`}
                onClick={onToggleTools}
                aria-pressed={toolsEnabled}
              >
                <Wrench size={11} />
                Tools: {toolsEnabled ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                className="nk-toggle-pill"
                onClick={onNewChat}
                disabled={turns.length === 0 && !generating}
              >
                <RotateCcw size={11} />
                New Chat
              </button>
            </div>
            <span className="nk-mono nk-muted" style={{ fontSize: 10.5 }}>
              Enter run · Shift+Enter newline · Esc stop
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
