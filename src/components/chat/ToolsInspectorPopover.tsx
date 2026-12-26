// Inline Tools & MCP inspector tray anchored above the chat composer: shows built-in browser tools,
// live MCP server health, 1-click toggles for zero-login LLM research presets, OAuth account
// connectors (Artificial Analysis, OpenRouter), optional developer docs, and custom user servers.

import { useState, type ReactNode } from 'react';
import { Popover, PopoverClose, PopoverContent } from '@ui-sdk/react/popover';
import { Switch, SwitchThumb } from '@ui-sdk/react/switch';
import {
  OPEN_PUBLIC_MCP_SERVERS,
  addMcpServer,
  loadPrefs,
  permOf,
  resetDefaultMcpServers,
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
    name: 'js.eval',
    label: 'Offline JS',
    description: 'Runs deterministic JavaScript offline (CSP-safe, zero eval) for exact math and parsing.',
    samplePrompt: 'Compute 37 * 41 + 1901 using js.eval and give the exact final number.',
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
  onOpenChange: (open: boolean) => void;
  toolsOk: boolean;
  useTools: boolean;
  setUseTools: (v: boolean) => void;
  mcpServers: McpServer[];
  mcpStatuses: Record<string, McpStatus>;
  onRefreshMcp: (refresh?: boolean) => void;
  onTryPrompt: (prompt: string) => void;
  onRunToolsCommand?: () => void;
  children?: ReactNode;
}

export function ToolsInspectorPopover({
  open,
  onOpenChange,
  toolsOk,
  useTools,
  setUseTools,
  mcpServers,
  mcpStatuses,
  onRefreshMcp,
  onTryPrompt,
  onRunToolsCommand,
  children,
}: ToolsInspectorPopoverProps) {
  const [customUrl, setCustomUrl] = useState('');
  const [customErr, setCustomErr] = useState('');
  const onClose = (): void => onOpenChange(false);

  const handleAddCustom = (e: React.FormEvent): void => {
    e.preventDefault();
    const raw = customUrl.trim();
    if (!raw) {
      setCustomErr('Enter an https:// MCP server URL.');
      return;
    }
    try {
      addMcpServer(raw, { policy: 'reads' });
      setCustomUrl('');
      setCustomErr('');
      onRefreshMcp(true);
    } catch (err) {
      setCustomErr(String((err as Error)?.message || 'Invalid MCP server URL'));
    }
  };

  const byUrl = new Map(mcpServers.map((s) => [s.url, s]));
  const presetUrls = new Set(OPEN_PUBLIC_MCP_SERVERS.map((p) => p.url));
  const customServers = mcpServers.filter((s) => !presetUrls.has(s.url));
  const researchPresets = OPEN_PUBLIC_MCP_SERVERS.filter((p) => p.defaultEnabled && p.auth !== 'oauth');
  const oauthPresets = OPEN_PUBLIC_MCP_SERVERS.filter((p) => p.auth === 'oauth');
  const docsPresets = OPEN_PUBLIC_MCP_SERVERS.filter((p) => !p.defaultEnabled && p.auth !== 'oauth');
  const hasDefaultDrift =
    researchPresets.some((p) => !byUrl.get(p.url)?.enabled) ||
    docsPresets.some((p) => Boolean(byUrl.get(p.url)?.enabled));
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
        <Switch
          className="consoleswitchtrack"
          aria-label={`${enabled ? 'Disable' : 'Enable'} ${preset.title}`}
          checked={enabled}
          onCheckedChange={(v) => {
            togglePublicMcpPreset(preset, v);
          }}
        >
          <SwitchThumb className="consoleswitchthumb" />
        </Switch>
      </div>
    );
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange} presentation="auto">
      {children}
      <PopoverContent
        className="consoletoolstray"
        aria-label="Active tools and MCP servers"
        side="top"
        align="start"
        sideOffset={8}
        collisionPadding={12}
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
          <PopoverClose
            className="consolbtn"
            aria-label="Close tools tray"
          >×</PopoverClose>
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
              {hasDefaultDrift ? (
                <button
                  type="button"
                  className="consoletoolcard-try"
                  onClick={() => {
                    resetDefaultMcpServers();
                    onRefreshMcp(false);
                  }}
                >
                  Reset to 4 defaults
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
                  <Switch
                    className="consoleswitchtrack"
                    aria-label={`${s.enabled ? 'Disable' : 'Enable'} ${s.name}`}
                    checked={s.enabled}
                    onCheckedChange={(v) => setMcpEnabled(s.url, v)}
                  >
                    <SwitchThumb className="consoleswitchthumb" />
                  </Switch>
                </div>
              );
            })}
          </div>
        </div>

        <div className="consoletoolstray-sec">
          <div className="consoletoolstray-sechead">
            <span>Connect Custom MCP Server</span>
            <span className="consoletoolstray-count">https://</span>
          </div>
          <form className="consolemcpadd" onSubmit={handleAddCustom} noValidate>
            <input
              type="url"
              value={customUrl}
              onChange={(e) => {
                setCustomUrl(e.target.value);
                if (customErr) setCustomErr('');
              }}
              placeholder="https://your-mcp-server.example/mcp"
              aria-label="Custom MCP server URL"
            />
            <button type="submit" className="consoletoolcard-try">Connect</button>
          </form>
          {customErr ? <p className="consolemcpadd-err" role="alert">{customErr}</p> : null}
        </div>
      </div>
      {onRunToolsCommand ? (
        <div className="consoletoolstray-foot">
          <button
            type="button"
            className="consolechip-link consolechip-help"
            onClick={() => {
              onClose();
              onRunToolsCommand();
            }}
          >/tools report</button>
          <a href="/settings/mcp" className="consolechip-link">Manage MCP ↗</a>
        </div>
      ) : null}
      </PopoverContent>
    </Popover>
  );
}
