// Settings › MCP › Servers: the servers this browser uses, adding one (checked first, signed in to if it asks), finding
// them in the MCP Registry, sharing for training, and how tools are offered to a model.
import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_PUBLIC_MCP_SERVERS,
  OPEN_PUBLIC_MCP_SERVERS,
  addMcpServer,
  authOf,
  cleanUrl,
  ensureDefaultMcpServers,
  installOpenPublicServers,
  loadMcpServers,
  mcpStatus,
  nameOf,
  permOf,
  removeMcpServer,
  savePrefs,
  searchRegistry,
  setAuth,
  setMcpEnabled,
  signIn,
  loadRuns,
  type McpServer,
  type McpStatus,
  type Policy,
  type RegistryEntry,
} from '@/lib/mcp';
import { btnCls, cardCls, checkCls, confirmDialog, fieldCls, pillCls, selectCls, tableCls } from '@/lib/ui';
import { Select } from '@/components/ui/select';
import { goMcp, hostOf, useMcpServers } from './useMcp';
import { scrollMotion } from '@/lib/pageScroll';

const serverHref = (url: string): string => `/settings/mcp/server?url=${encodeURIComponent(url)}`;

function SignInCell({ s, st, onDone }: { s: McpServer; st?: McpStatus; onDone: () => void }) {
  const [err, setErr] = useState('');
  const auth = authOf(s.url);
  if (st?.state === 'signin') {
    return (
      <span style={{ display: 'grid', gap: 4 }}>
        <button
          type="button"
          className={btnCls('default')}
          onClick={() => { setErr(''); signIn(s.url, st.signIn).then(onDone, (e: Error) => setErr(e.message)); }}
        >
          Sign in to {s.name}
        </button>
        {err ? <span className="s" style={{ color: 'var(--bad)' }}>{err}</span> : null}
      </span>
    );
  }
  if (auth?.kind === 'oauth') {
    const left = auth.grant.expires ? Math.round((auth.grant.expires - Date.now()) / 3_600_000) : null;
    return <span className={pillCls('good')}>Signed in{left !== null && left >= 1 ? ` · renews in ${left} h` : ''}</span>;
  }
  if (auth?.kind === 'token') return <span className={pillCls('good')}>API key</span>;
  return <span className={pillCls('muted')}>None needed</span>;
}

function YourServers() {
  useEffect(() => { ensureDefaultMcpServers(); }, []);
  const { servers, status, recheck } = useMcpServers();
  const missingPresets = OPEN_PUBLIC_MCP_SERVERS.filter((p) => !servers.some((s) => s.url === p.url)).length;
  if (!servers.length) {
    return (
      <section className={cardCls(false, 'panel')}>
        <h2>Your servers</h2>
        <p className="s">None yet. Add one below by its address, install the open no-login defaults, or find one in the registry.</p>
        <div className="mt" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={btnCls('default')}
            onClick={() => {
              for (const p of DEFAULT_PUBLIC_MCP_SERVERS) {
                try { addMcpServer(p.url, { name: p.name, policy: 'reads' }); } catch { /* exists */ }
              }
            }}
          >
            Restore {DEFAULT_PUBLIC_MCP_SERVERS.length} default MCP servers
          </button>
          <button type="button" className={btnCls()} onClick={() => installOpenPublicServers()}>
            Install all {OPEN_PUBLIC_MCP_SERVERS.length} open presets
          </button>
        </div>
      </section>
    );
  }
  const on = servers.filter((s) => s.enabled);
  const offered = (s: McpServer): number => (status[s.url]?.tools || []).filter((t) => permOf(s, t.tool, t.readOnly) !== 'off').length;
  const needSignIn = servers.filter((s) => status[s.url]?.state === 'signin').length;
  return (
    <section className={cardCls(false, 'panel')}>
      <h2>
        Your servers{' '}
        <span className="note">
          {servers.length} server{servers.length === 1 ? '' : 's'} · {on.length} on · {on.reduce((a, s) => a + offered(s), 0)} tools offered
          {needSignIn ? ` · ${needSignIn} need${needSignIn === 1 ? 's' : ''} sign-in` : ''}
        </span>
        {missingPresets > 0 ? (
          <button
            type="button"
            className={btnCls()}
            style={{ marginInlineStart: 'auto' }}
            onClick={() => installOpenPublicServers()}
          >
            + Add {missingPresets} more open preset{missingPresets === 1 ? '' : 's'}
          </button>
        ) : null}
      </h2>
      <div style={{ overflowX: 'auto' }}>
        <table className={tableCls.table} style={{ minWidth: 860 }}>
          <thead className={tableCls.head}>
            <tr className={tableCls.row}>
              <th className={tableCls.th} scope="col">On</th>
              <th className={tableCls.th} scope="col">Server</th>
              <th className={tableCls.th} scope="col">Sign-in</th>
              <th className={tableCls.th} scope="col">Tools offered</th>
              <th className={tableCls.th} scope="col">Route</th>
              <th className={tableCls.th} scope="col">Health</th>
              <th className={tableCls.th} scope="col"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className={tableCls.body}>
            {servers.map((s) => {
              const st = status[s.url];
              return (
                <tr key={s.url} className={tableCls.row}>
                  <td className={tableCls.td}>
                    <input type="checkbox" className={checkCls()} checked={s.enabled} aria-label={`use ${s.name}`} onChange={(e) => setMcpEnabled(s.url, e.target.checked)} />
                  </td>
                  <th className={tableCls.td} scope="row" style={{ textAlign: 'left', fontWeight: 'normal' }}>
                    <a href={serverHref(s.url)} onClick={(e) => { e.preventDefault(); goMcp(serverHref(s.url)); }} style={{ color: 'var(--accent)', fontWeight: 600 }}>{s.name}</a>
                    <div className="s">{hostOf(s.url)}</div>
                  </th>
                  <td className={tableCls.td}><SignInCell s={s} st={st} onDone={() => recheck(s, true)} /></td>
                  <td className={tableCls.td}>{st?.state === 'ready' ? `${offered(s)} of ${st.tools.length}` : <span className="s">—</span>}</td>
                  <td className={tableCls.td} title={st?.proxied ? 'This server refuses requests from web pages, so calls go through the proxy on this computer' : undefined}>
                    {st?.state === 'ready' ? (st.proxied ? 'Proxy' : 'Direct') : '—'}
                  </td>
                  <td className={tableCls.td}>
                    {!st || st.state === 'loading' ? <span className="s">asking…</span>
                      : st.state === 'ready' ? <span className={pillCls('good')}>OK · {st.ms} ms</span>
                        : st.state === 'signin' ? <span className={pillCls('accent')}>Needs sign-in</span>
                          : <span className={pillCls('bad')} title={st.error}>Failed</span>}
                  </td>
                  <td className={tableCls.td}>
                    <span style={{ display: 'flex', gap: 6 }}>
                      <a className={btnCls()} href={serverHref(s.url)} onClick={(e) => { e.preventDefault(); goMcp(serverHref(s.url)); }}>Open</a>
                      <button type="button" className={btnCls()} aria-label={`check ${s.name} again`} title="List its tools again" onClick={() => recheck(s, true)}>↻</button>
                      <button
                        type="button"
                        className={btnCls()}
                        aria-label={`remove ${s.name}`}
                        onClick={() => { void confirmDialog(`Remove ${s.name}? Its sign-in and tool permissions in this browser go with it.`, { title: 'Remove server', ok: 'Remove' }).then((ok) => ok && removeMcpServer(s.url)); }}
                      >
                        Remove
                      </button>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {servers.some((s) => status[s.url]?.state === 'error') ? (
        <p className="s mt">
          {servers.filter((s) => status[s.url]?.state === 'error').map((s) => `${s.name}: ${status[s.url]?.error}`).join(' · ')}
        </p>
      ) : null}
    </section>
  );
}

function AddServer({ pick }: { pick: { url: string; n: number } | null }) {
  const [draft, setDraft] = useState('');
  const [found, setFound] = useState<{ url: string; name: string; st: McpStatus } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [token, setToken] = useState('');
  const [policy, setPolicy] = useState<Policy>('reads');
  const box = useRef<HTMLInputElement>(null);

  const check = async (raw: string): Promise<void> => {
    setErr(''); setFound(null); setToken('');
    let url: string;
    try { url = cleanUrl(raw); } catch (e) { setErr((e as Error).message); return; }
    if (loadMcpServers().some((s) => s.url === url)) { setErr('that server is already in your list'); return; }
    setBusy(true);
    const name = nameOf(url, loadMcpServers().map((s) => s.name));
    const st = await mcpStatus({ url, name }, true);
    setFound({ url, name, st });
    setBusy(false);
  };
  useEffect(() => {
    if (!pick) return;
    setDraft(pick.url);
    box.current?.scrollIntoView({ block: 'center', behavior: scrollMotion() });
    void check(pick.url);
  }, [pick]);

  const add = (): void => {
    if (!found) return;
    try {
      addMcpServer(found.url, { name: found.name, policy });
      setFound(null); setDraft('');
    } catch (e) { setErr((e as Error).message); }
  };
  const useToken = async (): Promise<void> => {
    if (!found || !token.trim()) return;
    setAuth(found.url, { kind: 'token', token: token.trim() });
    setBusy(true);
    const st = await mcpStatus({ url: found.url, name: found.name }, true);
    if (st.state !== 'ready') setAuth(found.url, null);
    setFound({ ...found, st });
    setBusy(false);
  };

  const st = found?.st;
  const reads = st?.tools.filter((t) => t.readOnly).length ?? 0;
  return (
    <section className={cardCls(false, 'panel')}>
      <h2>Add a server <span className="note">by its address; it's checked before it's added</span></h2>
      <form
        className="mt"
        style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
        onSubmit={(e) => { e.preventDefault(); if (draft.trim()) void check(draft); }}
      >
        <label htmlFor="mcp-url" className="sr-only">The server's address</label>
        <input
          id="mcp-url"
          ref={box}
          type="url"
          className={fieldCls()}
          style={{ flex: '1 1 380px' }}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="https://mcp.example.com/mcp"
        />
        <button type="submit" className={btnCls('default')} disabled={!draft.trim() || busy}>{busy ? 'Checking…' : 'Check server'}</button>
      </form>
      {err ? <p className="s mt" role="alert" style={{ color: 'var(--bad)' }}>{err}</p> : null}

      {found && st ? (
        <div className="mt" style={{ border: '1px solid var(--line)', borderRadius: 4, padding: 14, display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <b>{st.hello?.title || st.hello?.name || found.name}</b>
            <span className="s">will be called <code>{found.name}</code>, its tools <code>{found.name}.tool_name</code></span>
            {st.state === 'ready' ? (
              <>
                <span className={pillCls('good')}>Answers{st.proxied ? ' · via the proxy' : ''}</span>
                <span className={pillCls('muted')}>{st.tools.length} tools · {reads} only read</span>
                <span className={pillCls(authOf(found.url) ? 'good' : 'muted')}>{authOf(found.url) ? 'Signed in' : 'No sign-in needed'}</span>
              </>
            ) : st.state === 'signin' ? (
              <span className={pillCls('accent')}>Sign-in needed</span>
            ) : (
              <span className={pillCls('bad')}>Failed</span>
            )}
          </div>

          {st.state === 'error' ? <p className="s" style={{ color: 'var(--bad)' }}>{st.error}</p> : null}

          {st.state === 'signin' ? (
            <div style={{ display: 'grid', gap: 10 }}>
              <span className="s">
                This server uses its own sign-in. A window opens at its sign-in page; you approve access there and come back here.
                Nothing Up never sees your password, and the token stays in this browser.
              </span>
              <span>
                <button
                  type="button"
                  className={btnCls('default')}
                  onClick={() => {
                    setErr('');
                    signIn(found.url, st.signIn).then(async () => setFound({ ...found, st: await mcpStatus({ url: found.url, name: found.name }, true) }), (e: Error) => setErr(e.message));
                  }}
                >
                  Sign in to {found.name}
                </button>
              </span>
              <form style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }} onSubmit={(e) => { e.preventDefault(); void useToken(); }}>
                <label htmlFor="mcp-token" className="s" style={{ width: '100%' }}>
                  Or, if the server gives you an API key: it is kept in this browser and sent only to {hostOf(found.url).split('/')[0]}.
                </label>
                <input id="mcp-token" type="password" autoComplete="off" className={fieldCls()} style={{ flex: '1 1 280px' }} value={token} onChange={(e) => setToken(e.target.value)} />
                <button type="submit" className={btnCls()} disabled={!token.trim() || busy}>Use this key</button>
              </form>
            </div>
          ) : null}

          {st.state === 'ready' ? (
            <>
              <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 6 }}>
                <legend className="s" style={{ marginBottom: 6 }}>What its tools may do without asking</legend>
                {([
                  ['reads', 'Tools that only read run straight away; tools that change things ask each time (recommended)'],
                  ['ask', 'Ask before every call'],
                  ['off', 'Add it switched off, so I can choose tool by tool'],
                ] as [Policy, string][]).map(([v, label]) => (
                  <label key={v} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="radio" name="mcp-policy" checked={policy === v} onChange={() => setPolicy(v)} /> {label}
                  </label>
                ))}
              </fieldset>
              <span style={{ display: 'flex', gap: 8 }}>
                <button type="button" className={btnCls('default')} onClick={add}>Add {found.name}</button>
                <button type="button" className={btnCls()} onClick={() => { setFound(null); }}>Cancel</button>
              </span>
            </>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function FindServers({ onPick }: { onPick: (url: string) => void }) {
  const [q, setQ] = useState('');
  const [entries, setEntries] = useState<RegistryEntry[]>([]);
  const [next, setNext] = useState<string | undefined>();
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('loading');
  const [err, setErr] = useState('');
  const [openOnly, setOpenOnly] = useState(false);

  useEffect(() => {
    const ctl = new AbortController();
    const t = window.setTimeout(() => {
      setState('loading');
      searchRegistry(q, undefined, ctl.signal).then(
        (r) => { setEntries(r.entries); setNext(r.next); setState('idle'); },
        (e: Error) => { if (e.name !== 'AbortError') { setErr(e.message); setState('error'); } },
      );
    }, 300);
    return () => { window.clearTimeout(t); ctl.abort(); };
  }, [q]);

  const more = (): void => {
    setState('loading');
    searchRegistry(q, next).then((r) => { setEntries((e) => [...e, ...r.entries]); setNext(r.next); setState('idle'); }, (e: Error) => { setErr(e.message); setState('error'); });
  };
  const have = new Set(loadMcpServers().map((s) => s.url));
  const shown = entries.filter((e) => !openOnly || !e.wantsKey);

  return (
    <section className={cardCls(false, 'panel')}>
      <h2>Find servers <span className="note">from the official MCP Registry; servers a browser can reach</span></h2>
      <div className="mt" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <label htmlFor="mcp-find" className="sr-only">Search servers</label>
        <input id="mcp-find" type="search" className={fieldCls()} style={{ flex: '1 1 280px' }} placeholder="Search: docs, github, flights, weather…" value={q} onChange={(e) => setQ(e.target.value)} />
        <label style={{ display: 'flex', gap: 6, alignItems: 'center' }} className="s">
          <input type="checkbox" className={checkCls()} checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} /> Hide ones that list a key
        </label>
      </div>
      {state === 'error' ? <p className="s mt" style={{ color: 'var(--bad)' }}>{err}</p> : null}
      <div className="mt" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
        {shown.map((e) => (
          <div key={e.id + e.url} style={{ border: '1px solid var(--line)', borderRadius: 4, padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'start' }}>
              <b style={{ overflowWrap: 'anywhere' }}>{e.title}</b>
              {e.wantsKey ? <span className={pillCls('accent')}>Key or sign-in</span> : null}
            </div>
            <span className="s" style={{ lineHeight: 1.45 }}>{e.description.slice(0, 160) || 'No description.'}</span>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', gap: 8 }}>
              <span className="s" style={{ overflowWrap: 'anywhere' }}>{hostOf(e.url).split('/')[0]}</span>
              <button type="button" className={btnCls()} disabled={have.has(e.url)} onClick={() => onPick(e.url)}>{have.has(e.url) ? 'Added' : 'Check'}</button>
            </div>
          </div>
        ))}
      </div>
      {state === 'loading' ? <p className="s mt">Searching the registry…</p> : null}
      {state === 'idle' && !shown.length ? <p className="s mt">Nothing found.</p> : null}
      {next && state === 'idle' ? <button type="button" className={`${btnCls()} mt`} onClick={more}>Show more</button> : null}
    </section>
  );
}

function Sharing() {
  const { prefs } = useMcpServers();
  const runs = loadRuns();
  const fixed = runs.filter((r) => r.fix).length;
  return (
    <section className={cardCls(false, 'panel')}>
      <h2>Help train the model <span className="note">opt-in</span></h2>
      <p className="s mt" style={{ lineHeight: 1.5, maxWidth: '80ch' }}>
        Shared conversations, and anything you mark Not right, go to the Nothing Up team, who fix the 100M's mistakes and
        train it, and the next model, on the fixes. Names, emails and keys are removed first. Collection isn't switched on
        yet: until it is, nothing leaves this browser, and your choice here is remembered for then.
      </p>
      <div className="mt" style={{ display: 'grid', gap: 8 }}>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" className={checkCls()} checked={prefs.share === true} onChange={(e) => savePrefs({ share: e.target.checked })} />
          Share my tool conversations with the Nothing Up models
        </label>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" className={checkCls()} checked={prefs.shareSignedIn} disabled={prefs.share !== true} onChange={(e) => savePrefs({ shareSignedIn: e.target.checked })} />
          Include results from servers I've signed in to
        </label>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" className={checkCls()} checked={prefs.askWhy} onChange={(e) => savePrefs({ askWhy: e.target.checked })} />
          Ask me "what should it have done?" when I mark an answer Not right
        </label>
      </div>
      <p className="s mt">
        On the test bench in this browser: {runs.length} run{runs.length === 1 ? '' : 's'}, {fixed} fixed.{' '}
        <a href="/settings/mcp/test" onClick={(e) => { e.preventDefault(); goMcp('/settings/mcp/test'); }} style={{ color: 'var(--accent)' }}>See them</a>
      </p>
    </section>
  );
}

function HowOffered() {
  const { prefs } = useMcpServers();
  const row = { display: 'flex', flexDirection: 'column' as const, gap: 4 };
  return (
    <section className={cardCls(false, 'panel')}>
      <h2>How tools are offered</h2>
      <div className="mt" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px 24px' }}>
        <label style={row}>
          <span className="s">Tools offered with each question</span>
          <Select className={selectCls()} value={prefs.topK} onChange={(e) => savePrefs({ topK: Number(e.target.value) })} aria-label="Tools offered with each question">
            <option value={8}>The 8 most relevant (best for small models)</option>
            <option value={16}>The 16 most relevant</option>
            <option value={0}>All switched-on tools</option>
          </Select>
          <span className="s">Ned Kelly 100M reads 4,096 tokens; a few dozen tool descriptions would fill most of that.</span>
        </label>
        <label style={row}>
          <span className="s">When a model calls a tool that doesn't exist, or with arguments that don't fit</span>
          <Select className={selectCls()} value={prefs.retry ? 'retry' : 'send'} onChange={(e) => savePrefs({ retry: e.target.value === 'retry' })} aria-label="Invalid tool call handling">
            <option value="retry">Show it the error and let it try again</option>
            <option value="send">Send the call to the server anyway</option>
          </Select>
        </label>
        <label style={row}>
          <span className="s">Servers that refuse requests from web pages</span>
          <Select className={selectCls()} value={prefs.proxy} onChange={(e) => savePrefs({ proxy: e.target.value as 'local' | 'none' })} aria-label="CORS-blocked server handling">
            <option value="local">Go through the proxy on this computer (serve_flagship.py)</option>
            <option value="none">Skip them</option>
          </Select>
          <span className="s">The proxy only works when this page is opened from this computer.</span>
        </label>
      </div>
    </section>
  );
}

export function ServersTab() {
  const [pick, setPick] = useState<{ url: string; n: number } | null>(null);
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <p className="s" style={{ maxWidth: '72ch', lineHeight: 1.5, margin: 0 }}>
        MCP servers give a model tools. Servers you add here are offered to any model in the chat console that takes
        tools, and to the test bench. They are kept in this browser.
      </p>
      <YourServers />
      <AddServer pick={pick} />
      <FindServers onPick={(url) => setPick({ url, n: Date.now() })} />
      <Sharing />
      <HowOffered />
      <p className="s" style={{ margin: 0 }}>
        Sign-ins and keys stay in this browser and go only to the server they belong to. Signing out of Nothing Up doesn't
        remove them: use Remove on a server.
      </p>
    </div>
  );
}
