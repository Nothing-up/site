// The chat drawer's MCP row (18 December 2026, Settings → MCP signed off): one chip a server to switch it on or off
// for chat, how many tools that offers, and a way to Settings › MCP, where servers are added, signed in to and given
// permissions. The row is a summary: everything else is in Settings.
import { useEffect, useState } from 'react';
import {
  MCP_EVENT, loadMcpServers, loadPrefs, mcpStatus, permOf, setMcpEnabled, type McpServer, type McpStatus,
} from '@/lib/mcp';

export function McpServersRow({ toolsOn }: { toolsOn: boolean }) {
  const [servers, setServers] = useState<McpServer[]>([]);
  const [status, setStatus] = useState<Record<string, McpStatus>>({});

  useEffect(() => {
    const read = (): void => {
      const list = loadMcpServers();
      setServers(list);
      for (const s of list) void mcpStatus(s).then((r) => setStatus((st) => ({ ...st, [s.url]: r })));
    };
    read();
    window.addEventListener(MCP_EVENT, read);
    return () => window.removeEventListener(MCP_EVENT, read);
  }, []);

  const offered = (s: McpServer): number => (status[s.url]?.tools || []).filter((t) => permOf(s, t.tool, t.readOnly) !== 'off').length;
  const total = servers.filter((s) => s.enabled).reduce((a, s) => a + offered(s), 0);
  const signIn = servers.filter((s) => status[s.url]?.state === 'signin');
  const topK = loadPrefs().topK;

  return (
    <div className="consolesetrow">
      <span className="consolesetname">MCP</span>
      <span className="consolesetwhy">
        {!toolsOn ? 'switch tools on to offer your MCP servers’ tools to the model · ' : ''}
        <a href="/settings/mcp" style={{ color: 'var(--accent)' }}>Manage in Settings ›</a>
      </span>
      {servers.length ? (
        <span className="consolesetline" style={{ flexWrap: 'wrap', gap: 6 }}>
          {servers.map((s) => {
            const st = status[s.url];
            const n = st?.state === 'ready' ? ` · ${offered(s)}` : '';
            return (
              <button
                key={s.url}
                type="button"
                className="consolbtn"
                aria-pressed={s.enabled}
                title={st?.state === 'error' ? `failed: ${st.error}` : st?.state === 'signin' ? 'needs sign-in' : s.url}
                onClick={() => setMcpEnabled(s.url, !s.enabled)}
                style={s.enabled ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : { opacity: 0.7 }}
              >
                {s.name}{n}
              </button>
            );
          })}
        </span>
      ) : (
        <span className="consolesetwhy">No servers yet: add them in Settings › MCP.</span>
      )}
      {servers.length ? (
        <span className="consolesetwhy">
          {total} tool{total === 1 ? '' : 's'} on{topK > 0 && total > topK ? ` · the ${topK} most relevant go with each question` : ''}
        </span>
      ) : null}
      {signIn.length ? (
        <span className="consolesetwhy" style={{ color: 'var(--accent)' }}>
          {signIn.map((s) => s.name).join(', ')} need{signIn.length === 1 ? 's' : ''} sign-in · <a href="/settings/mcp" style={{ color: 'var(--accent)' }}>sign in</a>
        </span>
      ) : null}
    </div>
  );
}
