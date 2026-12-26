// Settings › MCP › one server: who it is, how it's signed in to, and what each of its tools may do (Off: the model
// never sees it; Ask: you approve each call; Run: no asking). Its resources and prompts are listed too.
import { useEffect, useState } from 'react';
import {
  authOf, findServer, helloOf, listPrompts, listResources, permOf, removeMcpServer, setPerm, signIn, signOut, updateServer,
  type McpPrompt, type McpResource, type McpServer, type Perm, type Policy,
} from '@/lib/mcp';
import { btnCls, cardCls, confirmDialog, pillCls, selectCls, tableCls } from '@/lib/ui';
import { Select } from '@/components/ui/select';
import { goMcp, hostOf, useMcpServers } from './useMcp';

const PERMS: Perm[] = ['off', 'ask', 'run'];
const LABEL: Record<Perm, string> = { off: 'Off', ask: 'Ask', run: 'Run' };

function Seg({ value, onChange, name }: { value: Perm; onChange: (p: Perm) => void; name: string }) {
  return (
    <span role="radiogroup" aria-label={`what ${name} may do`} style={{ display: 'inline-flex' }}>
      {PERMS.map((p, i) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={value === p}
          onClick={() => onChange(p)}
          style={{
            font: 'inherit', fontSize: 'var(--fs-sm)', padding: '4px 10px', minHeight: 30, cursor: 'pointer',
            border: '1px solid var(--line)', borderLeftWidth: i ? 0 : 1,
            borderRadius: i === 0 ? '6px 0 0 6px' : i === 2 ? '0 6px 6px 0' : 0,
            background: value === p ? 'color-mix(in srgb, var(--accent) 18%, transparent)' : 'transparent',
            color: value === p ? 'var(--accent)' : 'var(--muted)', fontWeight: value === p ? 600 : 400,
          }}
        >
          {LABEL[p]}
        </button>
      ))}
    </span>
  );
}

export function ServerDetail() {
  const url = new URLSearchParams(location.search).get('url') || '';
  const { servers, status, recheck } = useMcpServers();
  const server: McpServer | undefined = servers.find((s) => s.url === url) ?? findServer(url);
  const [tab, setTab] = useState<'tools' | 'resources' | 'prompts'>('tools');
  const [resources, setResources] = useState<McpResource[] | null>(null);
  const [prompts, setPrompts] = useState<McpPrompt[] | null>(null);
  const [err, setErr] = useState('');
  const [all, setAll] = useState(false);
  const st = server ? status[server.url] : undefined;

  useEffect(() => {
    if (!server || st?.state !== 'ready') return;
    void listResources(server).then(setResources);
    void listPrompts(server).then(setPrompts);
  }, [server?.url, st?.state]);

  if (!server) {
    return (
      <section className={cardCls(false, 'panel')}>
        <p>That server isn't in your list. <a href="/settings/mcp" onClick={(e) => { e.preventDefault(); goMcp('/settings/mcp'); }} style={{ color: 'var(--accent)' }}>Back to all servers</a></p>
      </section>
    );
  }
  const auth = authOf(server.url);
  const hello = helloOf(server.url);
  const tools = st?.tools ?? [];
  const shown = all ? tools : tools.slice(0, 25);
  const setAllPerms = (fn: (readOnly: boolean) => Perm): void => {
    updateServer(server.url, { perms: Object.fromEntries(tools.map((t) => [t.tool, fn(t.readOnly)])) });
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <a href="/settings/mcp" onClick={(e) => { e.preventDefault(); goMcp('/settings/mcp'); }} style={{ color: 'var(--accent)' }}>‹ All servers</a>

      <section className={cardCls(false, 'panel')}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ display: 'grid', gap: 6, flex: '1 1 420px' }}>
            <h2 style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              {server.name}
              <span className={pillCls(server.enabled ? 'good' : 'muted')}>{server.enabled ? 'On' : 'Off'}</span>
              {auth?.kind === 'oauth' ? <span className={pillCls('good')}>Signed in</span> : auth?.kind === 'token' ? <span className={pillCls('good')}>API key</span> : null}
              {st?.state === 'signin' ? <span className={pillCls('accent')}>Needs sign-in</span> : null}
              {st?.state === 'error' ? <span className={pillCls('bad')}>Failed</span> : null}
            </h2>
            <span className="s">
              {server.url}
              {hello?.name ? ` · ${hello.title || hello.name}${hello.version ? ` ${hello.version}` : ''}` : ''}
              {st?.proxied ? ' · through the proxy on this computer' : ''}
            </span>
            {hello?.instructions ? <span className="s" style={{ maxWidth: '80ch', lineHeight: 1.5 }}>{hello.instructions.slice(0, 400)}</span> : null}
            {st?.state === 'error' ? <span className="s" style={{ color: 'var(--bad)' }}>{st.error}</span> : null}
            {err ? <span className="s" style={{ color: 'var(--bad)' }}>{err}</span> : null}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {st?.state === 'signin' ? (
              <button type="button" className={btnCls('default')} onClick={() => { setErr(''); signIn(server.url, st.signIn).then(() => recheck(server, true), (e: Error) => setErr(e.message)); }}>
                Sign in to {server.name}
              </button>
            ) : null}
            <button type="button" className={btnCls()} onClick={() => recheck(server, true)}>List tools again</button>
            {auth ? <button type="button" className={btnCls()} onClick={() => { signOut(server.url); recheck(server, true); }}>Sign out</button> : null}
            <button
              type="button"
              className={btnCls()}
              style={{ color: 'var(--bad)' }}
              onClick={() => { void confirmDialog(`Remove ${server.name}? Its sign-in and tool permissions in this browser go with it.`, { title: 'Remove server', ok: 'Remove' }).then((ok) => { if (ok) { removeMcpServer(server.url); goMcp('/settings/mcp'); } }); }}
            >
              Remove server
            </button>
          </div>
        </div>
        <label className="mt" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="s">Tools it adds later</span>
          <Select className={selectCls()} value={server.policy} onChange={(e) => updateServer(server.url, { policy: e.target.value as Policy })} aria-label="Tools it adds later">
            <option value="reads">Run if they only read, otherwise ask</option>
            <option value="ask">Ask each time</option>
            <option value="off">Start off</option>
          </Select>
        </label>
      </section>

      <div role="tablist" aria-label={`${server.name}'s contents`} style={{ display: 'flex', gap: 22, borderBottom: '1px solid var(--line)' }}>
        {([['tools', `Tools · ${tools.length}`], ['resources', `Resources · ${resources?.length ?? '…'}`], ['prompts', `Prompts · ${prompts?.length ?? '…'}`]] as const).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            style={{
              background: 'none', border: 0, padding: '8px 0', font: 'inherit', cursor: 'pointer', minHeight: 40,
              borderBottom: `2px solid ${tab === k ? 'var(--accent)' : 'transparent'}`, color: tab === k ? 'var(--accent)' : 'var(--muted)', fontWeight: tab === k ? 600 : 400,
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'tools' ? (
        <section style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="s" style={{ maxWidth: '70ch', lineHeight: 1.5 }}>
              <b>Run</b> lets a model call it without asking. <b>Ask</b> shows you the call first. <b>Off</b> hides it from the model.
            </span>
            <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className={btnCls()} onClick={() => setAllPerms((r) => (r ? 'run' : 'ask'))}>Run everything that only reads</button>
              <button type="button" className={btnCls()} onClick={() => setAllPerms(() => 'ask')}>Ask for everything</button>
            </span>
          </div>
          {st?.state !== 'ready' ? <p className="s">{st?.state === 'loading' || !st ? 'Asking the server for its tools…' : 'The tools are listed once the server answers.'}</p> : (
            <div style={{ overflowX: 'auto' }}>
              <table className={tableCls.table} style={{ minWidth: 820 }}>
                <thead className={tableCls.head}>
                  <tr className={tableCls.row}>
                    <th className={tableCls.th} scope="col" style={{ width: '24%' }}>Tool</th>
                    <th className={tableCls.th} scope="col" style={{ width: '46%' }}>What it does</th>
                    <th className={tableCls.th} scope="col" style={{ width: '14%' }}>Kind</th>
                    <th className={tableCls.th} scope="col" style={{ width: '16%' }}>May</th>
                  </tr>
                </thead>
                <tbody className={tableCls.body}>
                  {shown.map((t) => (
                    <tr key={t.tool} className={tableCls.row}>
                      <th className={tableCls.td} scope="row" style={{ textAlign: 'left', fontWeight: 'normal' }}><code style={{ color: 'var(--accent)' }}>{server.name}.{t.tool}</code></th>
                      <td className={tableCls.td}><span className="s" style={{ lineHeight: 1.45 }}>{t.description.slice(0, 220) || '—'}</span></td>
                      <td className={tableCls.td}>
                        <span className={pillCls(t.readOnly ? 'good' : t.destructive ? 'bad' : 'accent')}>{t.readOnly ? 'Only reads' : t.destructive ? 'Can delete' : 'Changes things'}</span>
                      </td>
                      <td className={tableCls.td}><Seg name={t.tool} value={permOf(server, t.tool, t.readOnly)} onChange={(p) => setPerm(server.url, t.tool, p)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {tools.length > 25 && !all ? <button type="button" className={btnCls()} style={{ justifySelf: 'start' }} onClick={() => setAll(true)}>Show all {tools.length} tools</button> : null}
          <p className="s">A tool's kind is what the server says about it; a server that says nothing is treated as one that changes things.</p>
        </section>
      ) : null}

      {tab === 'resources' ? (
        <section style={{ display: 'grid', gap: 10 }}>
          <span className="s">Things the server can hand over to read, such as files. They can't be attached in chat yet.</span>
          {resources && !resources.length ? <p className="s">This server offers none.</p> : null}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 10 }}>
            {(resources || []).map((r) => (
              <div key={r.uri} style={{ border: '1px solid var(--line)', borderRadius: 4, padding: 12 }}>
                <code style={{ color: 'var(--accent)', fontSize: 'var(--fs-sm)', overflowWrap: 'anywhere' }}>{r.uri}</code>
                <div className="s" style={{ marginTop: 4 }}>{r.name}{r.description ? ` · ${r.description.slice(0, 140)}` : ''}</div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {tab === 'prompts' ? (
        <section style={{ display: 'grid', gap: 10 }}>
          <span className="s">Ready-made requests the server offers. They can't be used from chat yet.</span>
          {prompts && !prompts.length ? <p className="s">This server offers none.</p> : null}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 10 }}>
            {(prompts || []).map((p) => (
              <div key={p.name} style={{ border: '1px solid var(--line)', borderRadius: 4, padding: 12 }}>
                <code style={{ color: 'var(--accent)', fontSize: 'var(--fs-sm)' }}>/{server.name}.{p.name}</code>
                <div className="s" style={{ marginTop: 4 }}>{p.description?.slice(0, 160) || '—'}{p.args.length ? ` · asks for: ${p.args.join(', ')}` : ''}</div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <p className="s">Address: {hostOf(server.url)}</p>
    </div>
  );
}
