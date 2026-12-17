// Settings › MCP (signed off 18 December 2026, Justin: "consolidate all the MCP stuff into a single piece of code and
// it should all be under settings"). Every MCP setting on the site, on four sub-pages:
//   /settings/mcp              Servers: add, sign in, switch on, find in the registry, sharing, how tools are offered
//   /settings/mcp/server?url=  one server: what each of its tools may do, its resources and prompts
//   /settings/mcp/test         the test bench (was /mcp-playground): run the 100M against real servers, mark and fix
//   /settings/mcp/site         this site's own tools for browser agents (WebMCP), and rich tool results
// /settings/mcp/callback is where a server's sign-in window comes back to. The code is lib/mcp.
import { useEffect, useState } from 'react';
import { TabNav } from '@/components/TabNav';
import { finishSignIn } from '@/lib/mcp';
import { ServersTab } from './ServersTab';
import { ServerDetail } from './ServerDetail';
import { TestBench } from './TestBench';
import { SiteTab } from './SiteTab';
import { goMcp } from './useMcp';

type Sub = 'servers' | 'server' | 'test' | 'site' | 'callback';
const subOf = (): Sub => {
  const m = /^\/settings\/mcp\/([a-z]+)/.exec(location.pathname);
  return (m && ['server', 'test', 'site', 'callback'].includes(m[1]) ? m[1] : 'servers') as Sub;
};
const HREF: Record<Exclude<Sub, 'server' | 'callback'>, string> = { servers: '/settings/mcp', test: '/settings/mcp/test', site: '/settings/mcp/site' };

function Callback() {
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  useEffect(() => { setMsg(finishSignIn()); }, []);
  return <p className="mt" role="status">{msg?.message ?? 'Finishing sign-in…'}</p>;
}

export default function McpSettings() {
  const [sub, setSub] = useState<Sub>('servers');
  useEffect(() => {
    const read = (): void => setSub(subOf());
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);

  if (sub === 'callback') return <Callback />;
  const tab = sub === 'server' ? 'servers' : sub;
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <TabNav
        level="sub"
        ariaLabel="MCP"
        className="mt"
        items={(Object.keys(HREF) as (keyof typeof HREF)[]).map((k) => ({
          key: k,
          label: k === 'servers' ? 'Servers' : k === 'test' ? 'Test bench' : 'This site & rich results',
          href: HREF[k],
          active: tab === k,
          onClick: () => goMcp(HREF[k]),
        }))}
      />
      {sub === 'servers' ? <ServersTab /> : null}
      {sub === 'server' ? <ServerDetail /> : null}
      {sub === 'test' ? <TestBench /> : null}
      {sub === 'site' ? <SiteTab /> : null}
    </div>
  );
}
