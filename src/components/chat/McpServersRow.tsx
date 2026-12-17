// The Settings pane's MCP servers (17 December 2026): add a public Streamable HTTP endpoint by its address, see
// how many tools it offers, switch it off or take it out. The list and its tools live in lib/mcp.ts; the console
// reads the enabled servers' tools on every question it sends to a model that takes tools.
import { useEffect, useState } from 'react';
import { Button } from '@ui-sdk/react/button';
import { ConsoleCheckbox } from '../ConsoleControls';
import {
  MCP_EVENT, addMcpServer, loadMcpServers, mcpStatus, removeMcpServer, setMcpEnabled,
  type McpServer, type McpStatus,
} from '@/lib/mcp';

export function McpServersRow({ toolsOn }: { toolsOn: boolean }) {
  const [servers, setServers] = useState<McpServer[]>([]);
  const [status, setStatus] = useState<Record<string, McpStatus>>({});
  const [draft, setDraft] = useState('');
  const [err, setErr] = useState('');

  const check = (s: McpServer, refresh = false): void => {
    setStatus((st) => ({ ...st, [s.url]: { state: 'loading', tools: [] } }));
    void mcpStatus(s, refresh).then((r) => setStatus((st) => ({ ...st, [s.url]: r })));
  };
  useEffect(() => {
    const read = (): void => setServers(loadMcpServers());
    read();
    for (const s of loadMcpServers()) check(s);
    window.addEventListener(MCP_EVENT, read);
    return () => window.removeEventListener(MCP_EVENT, read);
  }, []);

  const add = (): void => {
    setErr('');
    try {
      const s = addMcpServer(draft);
      setDraft('');
      check(s);
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <div className="consolesetrow">
      <span className="consolesetname">MCP</span>
      <span className="consolesetwhy">
        {toolsOn ? 'public MCP servers: their tools are offered beside the page’s, named server.tool' : 'switch tools on to offer these servers’ tools to the model'}
      </span>
      {servers.map((s) => {
        const st = status[s.url];
        return (
          <span key={s.url} className="consolesetline" title={s.url} style={{ flexWrap: 'wrap' }}>
            <ConsoleCheckbox label={`use ${s.name}`} checked={s.enabled} onChange={(v) => setMcpEnabled(s.url, v)}>
              <span className="consolesetwhy"><b>{s.name}</b></span>
            </ConsoleCheckbox>
            <span className="consolesetwhy" title={st?.tools.map((t) => t.schema.function.name).join(', ')}>
              {!st || st.state === 'loading' ? 'asking…'
                : st.state === 'error' ? `failed: ${st.error}`
                : `${st.tools.length} tool${st.tools.length === 1 ? '' : 's'}${st.proxied ? ' · via the local proxy' : ''}`}
            </span>
            <Button className="consolbtn" onClick={() => check(s, true)} aria-label={`list ${s.name}'s tools again`} title="list its tools again">↻</Button>
            <Button className="consolbtn" onClick={() => removeMcpServer(s.url)} aria-label={`remove ${s.name}`} title="take this server out">×</Button>
          </span>
        );
      })}
      <span className="consolesetline consolepastsearch">
        <input
          type="url"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && draft.trim()) add(); }}
          placeholder="https://mcp.example.com/mcp"
          aria-label="a public MCP server's address"
        />
        <Button className="consolbtn" onClick={add} disabled={!draft.trim()} aria-label="add this MCP server">add</Button>
      </span>
      {err ? <span className="consolesetwhy">{err}</span> : null}
    </div>
  );
}
