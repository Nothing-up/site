import { useState, type FormEvent } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Cpu,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { OFFLINE_LOCAL_TOOL_SPECS } from '../lib/spaceConfig';
import {
  DEFAULT_PACKS,
  OPTIONAL_ZERO_LOGIN_PACKS,
  metaForServer,
  type McpServer,
  type McpStatus,
} from '../lib/spaceMcp';

interface McpTabProps {
  servers: McpServer[];
  statuses: Record<string, McpStatus>;
  isOnline: boolean;
  onProbeAll: (refresh?: boolean) => void;
  onToggleServer: (url: string, enabled: boolean) => void;
  onAddByo: (url: string, name?: string) => Promise<void>;
  onRemoveByo: (url: string) => void;
}

function ServerCard({
  server,
  status,
  isOnline,
  onToggle,
  onRemove,
}: {
  server: McpServer;
  status?: McpStatus;
  isOnline: boolean;
  onToggle: (enabled: boolean) => void;
  onRemove?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const meta = metaForServer(server);

  const badge = (() => {
    if (!isOnline) return <span className="nk-badge nk-badge-warn">Offline (paused)</span>;
    if (!server.enabled) return <span className="nk-badge">Disabled</span>;
    if (!status || status.state === 'loading') {
      return (
        <span className="nk-badge nk-badge-brass">
          <Loader2 size={10} className="nk-spin" />
          Probing…
        </span>
      );
    }
    if (status.state === 'ready') {
      return (
        <span className="nk-badge nk-badge-emerald">
          Ready · {status.ms ?? 0}ms · {status.tools.length} tools
        </span>
      );
    }
    if (status.state === 'signin') {
      return <span className="nk-badge nk-badge-warn">Sign-in required</span>;
    }
    return (
      <span className="nk-badge nk-badge-danger" title={status.error}>
        Offline
      </span>
    );
  })();

  return (
    <div className={`nk-server-card${server.enabled ? ' enabled' : ''}`}>
      <div className="nk-server-top">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 13.5 }}>{meta.title}</strong>
            <span className="nk-mono nk-muted" style={{ fontSize: 11 }}>
              {server.name}
            </span>
            {meta.isByo && <span className="nk-badge nk-badge-brass">BYO</span>}
            {status?.proxied && <span className="nk-badge nk-badge-cyan">Relayed</span>}
          </div>
          <div
            className="nk-mono nk-muted"
            style={{ fontSize: 11, wordBreak: 'break-all', marginTop: 2 }}
          >
            {server.url}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            className={`nk-toggle-pill${server.enabled ? ' on' : ''}`}
            onClick={() => onToggle(!server.enabled)}
            aria-pressed={server.enabled}
          >
            {server.enabled ? 'On' : 'Off'}
          </button>
          {onRemove && (
            <button
              type="button"
              className="nk-btn nk-btn-sm nk-btn-danger"
              onClick={onRemove}
              title="Remove custom MCP server"
            >
              <Trash2 size={12} />
            </button>
          )}
        </div>
      </div>

      <p style={{ margin: 0, fontSize: 12, color: '#cdc4b4' }}>{meta.description}</p>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        {badge}
        {status?.state === 'ready' && status.tools.length > 0 && (
          <button
            type="button"
            className="nk-btn nk-btn-sm"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            Schemas ({status.tools.length})
          </button>
        )}
      </div>

      {status?.state === 'error' && status.error && (
        <div className="nk-mono" style={{ fontSize: 11, color: '#f6b2ac' }}>
          {status.error}
        </div>
      )}

      {expanded && status?.state === 'ready' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
          {status.tools.map((t) => (
            <div key={t.schema.function.name} className="nk-card-subtle" style={{ padding: '8px 10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span className="nk-mono" style={{ fontSize: 11.5, color: '#82dbe9', fontWeight: 700 }}>
                  {t.schema.function.name}
                </span>
                <span className={`nk-badge ${t.readOnly ? 'nk-badge-emerald' : 'nk-badge-warn'}`}>
                  {t.readOnly ? 'read-only' : 'asks approval'}
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: '#939ea9', marginTop: 2 }}>
                {t.schema.function.description}
              </div>
              <pre className="nk-json-pre" style={{ marginTop: 5, fontSize: 10.5, maxHeight: 120 }}>
                {JSON.stringify(t.schema.function.parameters, null, 2)}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function McpTab({
  servers,
  statuses,
  isOnline,
  onProbeAll,
  onToggleServer,
  onAddByo,
  onRemoveByo,
}: McpTabProps) {
  const [byoUrl, setByoUrl] = useState('');
  const [byoName, setByoName] = useState('');
  const [byoBusy, setByoBusy] = useState(false);
  const [byoError, setByoError] = useState<string | null>(null);
  const [byoSuccess, setByoSuccess] = useState<string | null>(null);

  const byUrl = new Map(servers.map((s) => [s.url, s]));
  const defaultServers = DEFAULT_PACKS.map((p) => {
    return (
      byUrl.get(p.url) ?? {
        url: p.url,
        name: p.name,
        enabled: false,
        policy: 'reads' as const,
        perms: {},
      }
    );
  });

  const optionalServers = OPTIONAL_ZERO_LOGIN_PACKS.map((p) => {
    return (
      byUrl.get(p.url) ?? {
        url: p.url,
        name: p.name,
        enabled: false,
        policy: 'reads' as const,
        perms: {},
      }
    );
  });

  const customServers = servers.filter((s) => metaForServer(s).isByo);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setByoError(null);
    setByoSuccess(null);
    if (!byoUrl.trim()) return;
    setByoBusy(true);
    try {
      await onAddByo(byoUrl.trim(), byoName.trim() || undefined);
      setByoSuccess(`Connected ${byoUrl.trim()} — tools ready and gated for safe approval.`);
      setByoUrl('');
      setByoName('');
    } catch (err) {
      setByoError(err instanceof Error ? err.message : String(err));
    } finally {
      setByoBusy(false);
    }
  };

  return (
    <div className="nk-tab-scroll nk-scroll">
      <div className="nk-container">
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div className="nk-kicker">Streamable HTTP MCP · Protocol 2025-06-18</div>
            <h1 className="nk-h1">Live MCP Tool Bench &amp; BYO Server</h1>
            <p className="nk-muted" style={{ margin: 0, fontSize: 13 }}>
              Connect zero-login public servers or your own HTTPS / localhost MCP server directly
              from this browser tab. Cross-origin relays route cleanly through{' '}
              <span className="nk-mono">nothingup.org/api/mcp/public-proxy</span>.
            </p>
          </div>
          <button
            type="button"
            className="nk-btn"
            onClick={() => onProbeAll(true)}
            disabled={!isOnline}
          >
            <RefreshCw size={13} />
            Re-probe All
          </button>
        </div>

        {/* Offline Local Tools */}
        <div className="nk-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Cpu size={16} color="#6fd69b" />
            <div className="nk-kicker" style={{ margin: 0 }}>
              Offline Local Tools (Always Available · Zero Network)
            </div>
          </div>
          <div className="nk-grid-2">
            {OFFLINE_LOCAL_TOOL_SPECS.map((t) => (
              <div key={t.name} className="nk-card-subtle">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                  <span className="nk-mono" style={{ color: '#6fd69b', fontWeight: 700 }}>
                    {t.name}
                  </span>
                  <span className="nk-badge nk-badge-emerald">{t.badge}</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 3 }}>{t.title}</div>
                <p style={{ margin: '0 0 5px', fontSize: 12, color: '#939ea9' }}>{t.description}</p>
                <div className="nk-mono" style={{ fontSize: 11, color: '#eab557' }}>
                  args: {t.params}
                </div>
              </div>
            ))}
          </div>
          <p className="nk-muted" style={{ margin: '10px 0 0', fontSize: 12 }}>
            Smart intent-gating (<span className="nk-mono">selectBrowserTools</span>) offers{' '}
            <span className="nk-mono">js.eval</span> only on maths/JS prompts so its RLVR prior
            never hijacks non-maths MCP queries.
          </p>
        </div>

        {/* Default 4 Zero-Login Servers */}
        <div className="nk-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Globe size={16} color="#4ba9bc" />
            <div className="nk-kicker" style={{ margin: 0 }}>
              Default Zero-Login MCP Servers (Enabled by Default)
            </div>
          </div>
          <div className="nk-server-grid">
            {defaultServers.map((s) => (
              <ServerCard
                key={s.url}
                server={s}
                status={statuses[s.url]}
                isOnline={isOnline}
                onToggle={(en) => onToggleServer(s.url, en)}
              />
            ))}
          </div>
        </div>

        {/* Optional 1-Click Packs */}
        <div className="nk-card">
          <div className="nk-kicker" style={{ marginBottom: 8 }}>
            Optional 1-Click Zero-Login Packs (Off by Default)
          </div>
          <div className="nk-server-grid">
            {optionalServers.map((s) => (
              <ServerCard
                key={s.url}
                server={s}
                status={statuses[s.url]}
                isOnline={isOnline}
                onToggle={(en) => onToggleServer(s.url, en)}
              />
            ))}
          </div>
        </div>

        {/* BYO Custom Server */}
        <div className="nk-card">
          <div className="nk-kicker">Bring Your Own Server</div>
          <h2 className="nk-h2">Connect Your Own MCP Server</h2>
          <p className="nk-muted" style={{ margin: '0 0 12px', fontSize: 12.5 }}>
            Enter any Streamable HTTP MCP endpoint (<span className="nk-mono">https://…</span> or{' '}
            <span className="nk-mono">http://localhost:…</span>). We run JSON-RPC{' '}
            <span className="nk-mono">initialize</span> + <span className="nk-mono">tools/list</span>{' '}
            live, and gate any non-read-only tool behind an interactive Approve / Deny modal.
          </p>

          <form className="nk-byo-form" onSubmit={handleSubmit}>
            <input
              type="url"
              className="nk-input"
              placeholder="https://example.com/mcp or http://localhost:3000/mcp"
              value={byoUrl}
              onChange={(e) => setByoUrl(e.target.value)}
              required
              aria-label="Custom MCP server URL"
            />
            <input
              type="text"
              className="nk-input"
              placeholder="Short name (optional)"
              value={byoName}
              onChange={(e) => setByoName(e.target.value)}
              aria-label="Custom MCP server name"
            />
            <button type="submit" className="nk-btn nk-btn-primary" disabled={byoBusy || !isOnline}>
              {byoBusy ? <Loader2 size={13} className="nk-spin" /> : <Plus size={13} />}
              Probe &amp; Add
            </button>
          </form>

          {byoError && (
            <div className="nk-error-box" style={{ marginTop: 10 }}>
              {byoError}
            </div>
          )}
          {byoSuccess && (
            <div
              className="nk-badge nk-badge-emerald"
              style={{ marginTop: 10, padding: '6px 10px', whiteSpace: 'normal' }}
            >
              {byoSuccess}
            </div>
          )}

          {customServers.length > 0 && (
            <div className="nk-server-grid" style={{ marginTop: 12 }}>
              {customServers.map((s) => (
                <ServerCard
                  key={s.url}
                  server={s}
                  status={statuses[s.url]}
                  isOnline={isOnline}
                  onToggle={(en) => onToggleServer(s.url, en)}
                  onRemove={() => onRemoveByo(s.url)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
