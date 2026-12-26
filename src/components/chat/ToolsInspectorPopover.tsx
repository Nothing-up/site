// Inline Tools & MCP inspector tray anchored above the chat composer: shows built-in browser tools,
// live MCP server health, 1-click toggles for zero-login LLM research presets, OAuth account
// connectors (Artificial Analysis, OpenRouter), optional developer docs, and custom user servers.

import { useEffect, useRef } from 'react';
import {
  OPEN_PUBLIC_MCP_SERVERS,
  installOpenPublicServers,
  loadPrefs,
  permOf,
  setMcpEnabled,
  togglePublicMcpPreset,
  type McpServer,
  type McpStatus,
  type PublicMcpPreset,
} from '@/lib/mcp';

export interface BuiltinToolItem {
  name: string;
  label: string;
  description: string;
  samplePrompt: string;
}

export const BUILTIN_BROWSER_TOOLS: readonly BuiltinToolItem[] = [
  {
    name: 'browser.js',
    label: 'Browser JS',
    description: 'Runs deterministic JavaScript in a local sandbox for exact math and parsing.',
    samplePrompt: 'Calculate KV cache GB for an 8B model (32L, 8 KV heads, hd=128, FP16, 8K ctx) with JS',
  },
  {
    name: 'browser.time',
    label: 'Local clock',
    description: 'Returns the current local date, time, and timezone.',
    samplePrompt: 'What time is it right now?',
  },
] as const;

export interface ToolsInspectorPopoverProps {
  open: boolean;
  onClose: () => void;
  toolsOk: boolean;
  useTools: boolean;
  setUseTools: (v: boolean) => void;
  mcpServers: McpServer[];
  mcpStatuses: Record<string, McpStatus>;
  onRefreshMcp: (refresh?: boolean) => void;
  onTryPrompt: (prompt: string) => void;
}

export function ToolsInspectorPopover({
  open,
  onClose,
  toolsOk,
  useTools,
  setUseTools,
  mcpServers,
  mcpStatuses,
  onRefreshMcp,
  onTryPrompt,
}: ToolsInspectorPopoverProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    const onPointer = (e: MouseEvent): void => {
      const target = e.target as Node | null;
      if (target && ref.current && !ref.current.contains(target)) {
        const el = target instanceof Element ? target.closest('[data-tools-trigger]') : null;
        if (!el) onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('mousedown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [open, onClose]);

  if (!open) return null;

  const byUrl = new Map(mcpServers.map((s) => [s.url, s]));
  const presetUrls = new Set(OPEN_PUBLIC_MCP_SERVERS.map((p) => p.url));
  const customServers = mcpServers.filter((s) => !presetUrls.has(s.url));
  const researchPresets = OPEN_PUBLIC_MCP_SERVERS.filter((p) => p.defaultEnabled && p.auth !== 'oauth');
  const oauthPresets = OPEN_PUBLIC_MCP_SERVERS.filter((p) => p.auth === 'oauth');
  const docsPresets = OPEN_PUBLIC_MCP_SERVERS.filter((p) => !p.defaultEnabled && p.auth !== 'oauth');
  const missingZeroLogin = OPEN_PUBLIC_MCP_SERVERS.filter((p) => p.auth !== 'oauth' && !byUrl.has(p.url)).length;
  const topK = loadPrefs().topK;

  const offeredCount = (s: McpServer | undefined): number => {
    if (!s) return 0;
    const st = mcpStatuses[s.url];
    if (!st || st.state !== 'ready') return 0;
    return st.tools.filter((t) => permOf(s, t.tool, t.readOnly) !== 'off').length;
  };

  const renderPresetRow = (preset: PublicMcpPreset) => {
    const installed = byUrl.get(preset.url);
    const enabled = Boolean(installed?.enabled);
    const st = installed ? mcpStatuses[installed.url] : undefined;
    const nTools = offeredCount(installed);
    const badge = !enabled
      ? (preset.auth === 'oauth' ? 'sign-in on enable' : 'off')
      : !st || st.state === 'loading'
        ? 'connecting…'
        : st.state === 'ready'
          ? `${nTools} tool${nTools === 1 ? '' : 's'}${st.ms != null ? ` · ${st.ms}ms` : ''}`
          : st.state === 'signin'
            ? 'sign-in'
            : 'offline';
    const tone = !enabled
      ? 'dim'
      : st?.state === 'ready'
        ? 'ok'
        : st?.state === 'error' || st?.state === 'signin'
          ? 'warn'
          : 'wait';
    return (
      <div key={preset.url} className={`consolemcprow${enabled ? ' is-on' : ''}`}>
        <div className="consolemcprow-main">
          <div className="consolemcprow-title">
            <i className={`cdot ${tone}`} aria-hidden="true" />
            <b>{preset.title}</b>
            <code>{preset.name}</code>
            {preset.auth === 'oauth' ? <span className="consolemcprow-tag">oauth</span> : null}
            {preset.defaultEnabled ? <span className="consolemcprow-tag">default</span> : null}
            <span className={`consolemcprow-status is-${tone}`} title={st?.error || preset.url}>
              {badge}
            </span>
          </div>
          <span className="consolemcprow-desc">{preset.description}</span>
        </div>
        <button
          type="button"
          className={`consolechip${enabled ? ' on' : ''}`}
          aria-pressed={enabled}
          aria-label={`${enabled ? 'Disable' : 'Enable'} ${preset.title}`}
          onClick={() => {
            togglePublicMcpPreset(preset, !enabled);
          }}
        >
          {enabled ? 'On' : 'Off'}
        </button>
      </div>
    );
  };

  return (
    <div
      ref={ref}
      className="consoletoolstray"
      role="dialog"
      aria-label="Active tools and MCP servers"
    >
      <div className="consoletoolstray-head">
        <div className="consoletoolstray-title">
          <b>Tools &amp; MCP</b>
          <span className="consoletoolstray-sub">
            {useTools
              ? (topK > 0 ? `Top ${topK} relevant MCP tools sent per turn (4K ctx)` : 'All enabled tools sent per turn')
              : 'Tools switched off for this chat'}
          </span>
        </div>
        <div className="consoletoolstray-actions">
          <button
            type="button"
            className={`consolechip${toolsOk && useTools ? ' on' : ''}`}
            aria-pressed={toolsOk && useTools}
            disabled={!toolsOk}
            onClick={() => setUseTools(!useTools)}
          >
            {toolsOk && useTools ? 'Enabled' : 'Disabled'}
          </button>
          <button
            type="button"
            className="consolbtn"
            onClick={() => onRefreshMcp(true)}
            title="Refresh MCP tool lists"
            aria-label="Refresh MCP servers"
          >↻</button>
          <button
            type="button"
            className="consolbtn"
            onClick={onClose}
            aria-label="Close tools tray"
          >×</button>
        </div>
      </div>

      <div className="consoletoolstray-body">
        <div className="consoletoolstray-sec">
          <div className="consoletoolstray-sechead">
            <span>Built-in Browser Tools</span>
            <span className="consoletoolstray-count">{BUILTIN_BROWSER_TOOLS.length} · always local</span>
          </div>
          <div className="consoletoolstray-grid">
            {BUILTIN_BROWSER_TOOLS.map((t) => (
              <div key={t.name} className="consoletoolcard">
                <div className="consoletoolcard-top">
                  <code>{t.name}</code>
                  <button
                    type="button"
                    className="consoletoolcard-try"
                    disabled={!toolsOk || !useTools}
                    onClick={() => {
                      onClose();
                      onTryPrompt(t.samplePrompt);
                    }}
                  >Try</button>
                </div>
                <p className="consoletoolcard-desc">{t.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="consoletoolstray-sec">
          <div className="consoletoolstray-sechead">
            <span>LLM Research (Zero Login)</span>
            <span className="consoletoolstray-sechead-right">
              {missingZeroLogin > 0 ? (
                <button
                  type="button"
                  className="consoletoolcard-try"
                  onClick={() => {
                    installOpenPublicServers();
                    onRefreshMcp(false);
                  }}
                >
                  + Enable all zero-login
                </button>
              ) : null}
              <a href="/settings/mcp" className="consolechip-link">Settings › MCP ↗</a>
            </span>
          </div>
          <div className="consoletoolstray-list">
            {researchPresets.map(renderPresetRow)}
          </div>
        </div>

        <div className="consoletoolstray-sec">
          <div className="consoletoolstray-sechead">
            <span>Connect Account (OAuth)</span>
            <span className="consoletoolstray-count">optional · PKCE</span>
          </div>
          <div className="consoletoolstray-list">
            {oauthPresets.map(renderPresetRow)}
          </div>
        </div>

        <div className="consoletoolstray-sec">
          <div className="consoletoolstray-sechead">
            <span>Developer Docs &amp; Web</span>
            <span className="consoletoolstray-count">optional</span>
          </div>
          <div className="consoletoolstray-list">
            {docsPresets.map(renderPresetRow)}
            {customServers.map((s) => {
              const st = mcpStatuses[s.url];
              const nTools = offeredCount(s);
              const badge = !s.enabled
                ? 'off'
                : !st || st.state === 'loading'
                  ? 'connecting…'
                  : st.state === 'ready'
                    ? `${nTools} tool${nTools === 1 ? '' : 's'}`
                    : st.state === 'signin'
                      ? 'sign-in'
                      : 'offline';
              const tone = !s.enabled
                ? 'dim'
                : st?.state === 'ready'
                  ? 'ok'
                  : st?.state === 'error' || st?.state === 'signin'
                    ? 'warn'
                    : 'wait';
              return (
                <div key={s.url} className={`consolemcprow${s.enabled ? ' is-on' : ''}`}>
                  <div className="consolemcprow-main">
                    <div className="consolemcprow-title">
                      <i className={`cdot ${tone}`} aria-hidden="true" />
                      <b>{s.name}</b>
                      <span className="consolemcprow-tag">custom</span>
                      <span className={`consolemcprow-status is-${tone}`} title={st?.error || s.url}>
                        {badge}
                      </span>
                    </div>
                    <span className="consolemcprow-desc">{s.url}</span>
                  </div>
                  <button
                    type="button"
                    className={`consolechip${s.enabled ? ' on' : ''}`}
                    aria-pressed={s.enabled}
                    aria-label={`${s.enabled ? 'Disable' : 'Enable'} ${s.name}`}
                    onClick={() => setMcpEnabled(s.url, !s.enabled)}
                  >
                    {s.enabled ? 'On' : 'Off'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
