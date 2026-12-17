// The MCP pages' shared state: the server list and preferences as stored, each server's status, kept in step with
// lib/mcp's change event so every page (and the chat drawer) shows the same thing.
import { useCallback, useEffect, useState } from 'react';
import { MCP_EVENT, loadMcpServers, loadPrefs, mcpStatus, type McpPrefs, type McpServer, type McpStatus } from '@/lib/mcp';

export function useMcpServers(): {
  servers: McpServer[];
  prefs: McpPrefs;
  status: Record<string, McpStatus>;
  recheck: (s: McpServer, refresh?: boolean) => void;
} {
  const [servers, setServers] = useState<McpServer[]>([]);
  const [prefs, setPrefs] = useState<McpPrefs>(() => loadPrefs());
  const [status, setStatus] = useState<Record<string, McpStatus>>({});

  const recheck = useCallback((s: McpServer, refresh = false): void => {
    setStatus((st) => ({ ...st, [s.url]: { state: 'loading', tools: st[s.url]?.tools ?? [] } }));
    void mcpStatus(s, refresh).then((r) => setStatus((st) => ({ ...st, [s.url]: r })));
  }, []);

  useEffect(() => {
    const seen = new Set<string>();
    const read = (): void => {
      const list = loadMcpServers();
      setServers(list);
      setPrefs(loadPrefs());
      for (const s of list) {
        // a server is asked once when it first appears; after that only ↻ or a sign-in asks again
        if (!seen.has(s.url)) { seen.add(s.url); recheck(s); }
      }
    };
    read();
    window.addEventListener(MCP_EVENT, read);
    return () => window.removeEventListener(MCP_EVENT, read);
  }, [recheck]);

  return { servers, prefs, status, recheck };
}

export const hostOf = (url: string): string => {
  try { const u = new URL(url); return `${u.host}${u.pathname === '/' ? '' : u.pathname}`; } catch { return url; }
};

/** Move within Settings › MCP without loading the page again. */
export function goMcp(href: string): void {
  history.pushState(null, '', href);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
