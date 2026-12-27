import { useState } from 'react';
import { Check, Copy, Database, Trash2 } from 'lucide-react';
import { SPACE_CACHE_NAME, formatBytesMb } from '../lib/spaceConfig';
import { HybridHullViz } from './HybridHullViz';
import type { SpaceTurn } from './TurnCard';

export interface InspectorSettings {
  preferWebGPU: boolean;
  constrainedTools: boolean;
  prefixCache: boolean;
  thinkEnabled: boolean;
  thinkTokens: number;
  temperature: number;
  repetitionPenalty: number;
  maxTokens: number;
}

interface InspectorTabProps {
  settings: InspectorSettings;
  activeBackend: 'webgpu' | 'cpu';
  onUpdateSettings: (patch: Partial<InspectorSettings>) => void;
  onSwitchBackend: (preferWebGPU: boolean) => void;
  inspectedTurn: SpaceTurn | null;
  cacheBytes: number | null;
  cacheEntries: number;
  onPurgeCache: () => void;
  purging: boolean;
}

export function InspectorTab({
  settings,
  activeBackend,
  onUpdateSettings,
  onSwitchBackend,
  inspectedTurn,
  cacheBytes,
  cacheEntries,
  onPurgeCache,
  purging,
}: InspectorTabProps) {
  const [copiedWire, setCopiedWire] = useState(false);
  const meta = inspectedTurn?.meta;

  const handleCopyWire = async () => {
    if (!meta?.rendered) return;
    try {
      await navigator.clipboard.writeText(meta.rendered);
      setCopiedWire(true);
      setTimeout(() => setCopiedWire(false), 1600);
    } catch {
      /* clipboard denied */
    }
  };

  return (
    <div className="nk-tab-scroll nk-scroll">
      <div className="nk-container">
        <div>
          <div className="nk-kicker">Under the Hood · Live Runtime Inspector</div>
          <h1 className="nk-h1">Architecture, Live Ablations &amp; Wire Protocol</h1>
          <p className="nk-muted" style={{ margin: 0, fontSize: 13 }}>
            Every switch below drives the actual WebGPU / CPU Gated DeltaNet runtime directly. Toggle
            grammar locking, prefix caching, or backend and re-run a prompt in Agent Terminal.
          </p>
        </div>

        <HybridHullViz />

        <div className="nk-grid-2">
          <div className="nk-card">
            <div className="nk-kicker">Live Ablation Controls</div>
            <h2 className="nk-h2">Inference Switches</h2>

            <div className="nk-control-row">
              <div className="nk-control-label">
                <strong>Compute Backend</strong>
                <span>Active: {activeBackend === 'webgpu' ? 'WebGPU GPU' : 'CPU Fallback'} (switches worker cleanly)</span>
              </div>
              <div className="nk-seg" role="group" aria-label="Compute backend">
                <button
                  type="button"
                  className={settings.preferWebGPU ? 'active' : ''}
                  onClick={() => onSwitchBackend(true)}
                >
                  WebGPU
                </button>
                <button
                  type="button"
                  className={!settings.preferWebGPU ? 'active' : ''}
                  onClick={() => onSwitchBackend(false)}
                >
                  CPU
                </button>
              </div>
            </div>

            <div className="nk-control-row">
              <div className="nk-control-label">
                <strong>Grammar-Locked JSON Mask</strong>
                <span>Draft-07 token mask (&lt;0.5 ms/tok) enforcing valid &lt;tool_call&gt; JSON</span>
              </div>
              <div className="nk-seg" role="group" aria-label="Grammar lock">
                <button
                  type="button"
                  className={settings.constrainedTools ? 'active' : ''}
                  onClick={() => onUpdateSettings({ constrainedTools: true })}
                >
                  On
                </button>
                <button
                  type="button"
                  className={!settings.constrainedTools ? 'active' : ''}
                  onClick={() => onUpdateSettings({ constrainedTools: false })}
                >
                  Off
                </button>
              </div>
            </div>

            <div className="nk-control-row">
              <div className="nk-control-label">
                <strong>GDN / KV Prefix Cache</strong>
                <span>Reuses recurrent state &amp; KV prefix on follow-up turns</span>
              </div>
              <div className="nk-seg" role="group" aria-label="Prefix cache">
                <button
                  type="button"
                  className={settings.prefixCache ? 'active' : ''}
                  onClick={() => onUpdateSettings({ prefixCache: true })}
                >
                  On
                </button>
                <button
                  type="button"
                  className={!settings.prefixCache ? 'active' : ''}
                  onClick={() => onUpdateSettings({ prefixCache: false })}
                >
                  Off
                </button>
              </div>
            </div>

            <div className="nk-control-row">
              <div className="nk-control-label">
                <strong>Thinking Budget</strong>
                <span>Caps bounded &lt;think&gt; micro-reasoning tokens (32–256)</span>
              </div>
              <div className="nk-slider-wrap">
                <input
                  type="range"
                  min={32}
                  max={256}
                  step={16}
                  value={settings.thinkTokens}
                  onChange={(e) => onUpdateSettings({ thinkTokens: Number(e.target.value) })}
                  aria-label="Thinking budget tokens"
                />
                <span className="nk-mono" style={{ width: 42, textAlign: 'right', fontSize: 12 }}>
                  {settings.thinkTokens}
                </span>
              </div>
            </div>

            <div className="nk-control-row">
              <div className="nk-control-label">
                <strong>Temperature</strong>
                <span>0.0 = deterministic greedy (recommended for tool calling)</span>
              </div>
              <div className="nk-slider-wrap">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.temperature}
                  onChange={(e) => onUpdateSettings({ temperature: Number(e.target.value) })}
                  aria-label="Temperature"
                />
                <span className="nk-mono" style={{ width: 42, textAlign: 'right', fontSize: 12 }}>
                  {settings.temperature.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="nk-control-row">
              <div className="nk-control-label">
                <strong>Repetition Penalty</strong>
                <span>Default 1.08 curbs loops without flattening prose</span>
              </div>
              <div className="nk-slider-wrap">
                <input
                  type="range"
                  min={1}
                  max={1.3}
                  step={0.02}
                  value={settings.repetitionPenalty}
                  onChange={(e) => onUpdateSettings({ repetitionPenalty: Number(e.target.value) })}
                  aria-label="Repetition penalty"
                />
                <span className="nk-mono" style={{ width: 42, textAlign: 'right', fontSize: 12 }}>
                  {settings.repetitionPenalty.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="nk-control-row">
              <div className="nk-control-label">
                <strong>Max Tokens</strong>
                <span>Generation ceiling per turn (128–1024, WebGPU default 512)</span>
              </div>
              <div className="nk-slider-wrap">
                <input
                  type="range"
                  min={128}
                  max={1024}
                  step={64}
                  value={settings.maxTokens}
                  onChange={(e) => onUpdateSettings({ maxTokens: Number(e.target.value) })}
                  aria-label="Max tokens"
                />
                <span className="nk-mono" style={{ width: 42, textAlign: 'right', fontSize: 12 }}>
                  {settings.maxTokens}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="nk-card">
              <div className="nk-kicker">Turn Telemetry</div>
              <h2 className="nk-h2">
                {inspectedTurn ? 'Selected Turn Breakdown' : 'No Completed Turn Yet'}
              </h2>
              {meta ? (
                <div className="nk-stat-grid">
                  <div className="nk-stat-box">
                    <div className="k">prompt_tokens</div>
                    <div className="v">{meta.prompt_tokens ?? '—'}</div>
                  </div>
                  <div className="nk-stat-box">
                    <div className="k">prefill_reused</div>
                    <div className="v" style={{ color: '#6fd69b' }}>
                      {meta.prefill_reused_tokens ?? 0}
                    </div>
                  </div>
                  <div className="nk-stat-box">
                    <div className="k">reasoning_tokens</div>
                    <div className="v">{meta.reasoning_tokens ?? 0}</div>
                  </div>
                  <div className="nk-stat-box">
                    <div className="k">answer_tokens</div>
                    <div className="v">{meta.answer_tokens ?? 0}</div>
                  </div>
                  <div className="nk-stat-box">
                    <div className="k">tok_s</div>
                    <div className="v" style={{ color: '#eab557' }}>
                      {meta.tok_s !== undefined ? meta.tok_s.toFixed(1) : '—'}
                    </div>
                  </div>
                  <div className="nk-stat-box">
                    <div className="k">seconds</div>
                    <div className="v">{meta.seconds !== undefined ? `${meta.seconds.toFixed(1)}s` : '—'}</div>
                  </div>
                  <div className="nk-stat-box">
                    <div className="k">finish</div>
                    <div className="v">{meta.finish ?? '—'}</div>
                  </div>
                  <div className="nk-stat-box">
                    <div className="k">grammar_locked</div>
                    <div className="v">{meta.grammar_locked ? 'true' : 'false'}</div>
                  </div>
                  <div className="nk-stat-box">
                    <div className="k">provenance</div>
                    <div className="v">{meta.provenance ?? '—'}</div>
                  </div>
                </div>
              ) : (
                <p className="nk-muted" style={{ margin: 0, fontSize: 12.5 }}>
                  Run any prompt in Agent Terminal to inspect exact token counts, prefix cache hits,
                  grammar lock state, and the raw wire prompt.
                </p>
              )}
            </div>

            <div className="nk-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Database size={16} color="#eab557" />
                <div className="nk-kicker" style={{ margin: 0 }}>
                  Browser CacheStorage
                </div>
              </div>
              <div className="nk-mono" style={{ fontSize: 13, marginBottom: 6 }}>
                {SPACE_CACHE_NAME}:{' '}
                <strong>
                  {cacheBytes !== null ? `${formatBytesMb(cacheBytes)} MB` : 'Not cached yet'}
                </strong>{' '}
                <span className="nk-muted">({cacheEntries} entries)</span>
              </div>
              <p className="nk-muted" style={{ margin: '0 0 10px', fontSize: 12 }}>
                Purge cached weights to run a clean cold-start download benchmark from scratch.
              </p>
              <button
                type="button"
                className="nk-btn nk-btn-danger"
                onClick={onPurgeCache}
                disabled={purging}
              >
                <Trash2 size={13} />
                {purging ? 'Purging Cache…' : 'Purge Local Cache & Reload'}
              </button>
            </div>
          </div>
        </div>

        <div className="nk-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
              marginBottom: 8,
            }}
          >
            <div>
              <div className="nk-kicker">Raw Wire Protocol Viewer</div>
              <h2 className="nk-h2" style={{ margin: 0 }}>
                Exact Rendered Prompt (<span className="nk-mono">reply.meta.rendered</span>)
              </h2>
            </div>
            <button
              type="button"
              className="nk-btn nk-btn-sm"
              onClick={handleCopyWire}
              disabled={!meta?.rendered}
            >
              {copiedWire ? <Check size={12} /> : <Copy size={12} />}
              {copiedWire ? 'Copied' : 'Copy Wire'}
            </button>
          </div>
          <pre className="nk-json-pre" style={{ maxHeight: 360 }}>
            {meta?.rendered ||
              '<tools>\n[...selected MCP & offline browser schemas...]\n</tools>\n<question>Run a turn in Agent Terminal to view the exact prompt rendered to Ned Kelly 100M.</question>'}
          </pre>
        </div>
      </div>
    </div>
  );
}
