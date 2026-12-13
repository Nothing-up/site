// Settings (/settings, the cog in the header; /api/settings, thorp/dash/settings.py): what the dashboard
// runs on, one tab per part: Server and machine (with Storage under it), The store, Cost, Switches, Keys and
// places, and Browser models. Each has its own address (/settings/store …) so a tab survives a refresh and
// can be linked to. Read-only except
// the store's edit form and the Server tab's Seats and resources (13 November, Justin: "Move controls, delete":
// the lane seats, the Vast key and the compute caps moved here from the shipyard's constraints page, which is gone). Each part is read on its own server-side, so one that failed says why and the
// rest still stands.

import { useEffect, useState } from 'react';
import { TabNav } from '../TabNav';
import { tabFromHash } from '@/lib/tabs';
import Performance from './Performance';
import type { PerfRange } from './Performance';
import { VastPanel } from './VastStats';
import type { Vast } from './VastStats';
import { VastTimings } from './VastTimings';
import { CostTab } from './CostTab';
import BrowserModels from './BrowserModels';
import YardConstraints from './YardConstraints';
import ComputeResources from './ComputeResources';
import type { Charters } from './VastTimings';
import { cardCls, btnCls, emptyCls, pillCls } from '@/lib/ui';
import { routePath, sectionProps, useApi, useRoute } from '@/lib/useApi';
import { shipHash } from '@/scripts/router';
import LoginGate from '../LoginGate';
import type { components } from '@/types/api.gen';
import { Tip } from '@/components/ui/tooltip';

// The payload's shape is the backend's (GET /api/settings, backend/thorp/dash/schemas.py): these aliases
// are generated from its OpenAPI schema, so a section that changes shape fails `tsc` here. The two parts
// whose keys are TypeScript literal unions (a charter's phases, a chip's per-field table) keep the
// components' own types until those models learn the literal keys.
type Part = components['schemas']['SettingsPart'];
type Storage = components['schemas']['SettingsStorage'];
type Store = components['schemas']['SettingsStore'];
type Server = components['schemas']['SettingsServer'] & { mode?: string | null };
type SettingsData = Omit<components['schemas']['SettingsResponse'], 'vast' | 'charters' | 'server'> & {
  server: Server;
  vast: Vast;
  charters: Charters;
};

/** The page's tabs, in order: the addresses are the island's own (the catch-all page serves them).
 *  This island is mounted on local deployments only; internet builds render InternetSettings.tsx. */
type View = 'store' | 'server' | 'cost' | 'switches' | 'keys' | 'browser' | 'chat';
const MACHINES = ["mac", "storage", "vast", "seats"] as const;
type Machine = 'mac' | 'storage' | 'vast' | 'seats';
const TABS: { view: View; label: string; href: string }[] = [
  { view: 'server', label: 'Server and machine', href: '/admin/settings/server' },
  { view: 'store', label: 'The store', href: '/admin/settings/store' },
  { view: 'cost', label: 'Cost', href: '/admin/settings/cost' },
  { view: 'switches', label: 'Switches', href: '/admin/settings/switches' },
  { view: 'keys', label: 'Keys and places', href: '/admin/settings/keys' },
  { view: 'browser', label: 'Browser models', href: '/admin/settings/browser' },
  { view: 'chat', label: 'Chat model', href: '/admin/settings/chat' },
];
const VIEWS: View[] = TABS.map((t) => t.view);
/** The old Storage tab's addresses now open the Server tab on its Storage sub-tab. */
const storageAddress = (p: string): boolean => {
  const path = p.split('?')[0].replace(/\/$/, '');
  return path === '/admin/settings' || path === '/admin/settings/storage';
};
const viewFrom = (p: string): View => {
  const m = /^\/admin\/settings\/([a-z]+)\/?$/.exec(p.split('?')[0]);
  if (!m) return 'server';
  if (m[1] === 'storage') return 'server';
  return VIEWS.includes(m[1] as View) ? (m[1] as View) : 'server';
};
const hrefOf = (v: View): string => TABS.find((t) => t.view === v)!.href;

/** A size on disk, in the units the Finder uses (powers of ten). */
const bytes = (v: number | null | undefined): string => {
  if (v == null) return '–';
  if (v >= 1e12) return `${(v / 1e12).toFixed(2)} TB`;
  if (v >= 1e9) return `${(v / 1e9).toFixed(v >= 1e11 ? 0 : 1)} GB`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(v >= 1e8 ? 0 : 1)} MB`;
  return `${Math.max(0, v / 1e3).toFixed(0)} KB`;
};
const pct = (part: number | null | undefined, whole: number | null | undefined): string =>
  !part || !whole ? '–' : part / whole < 0.001 ? '<0.1%' : `${(100 * part / whole).toFixed(part / whole < 0.1 ? 1 : 0)}%`;
const when = (t: number | null | undefined): string => (t ? new Date(t * 1000).toLocaleString() : '–');
const span = (s: number): string => {
  const m = Math.floor(s / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
  return d ? `${d} d ${h % 24} h` : h ? `${h} h ${m % 60} min` : m ? `${m} min` : 'under a minute';
};

/** A size as a bar against the biggest of its table, so the eye finds what is heavy. */
function Bar({ value, of }: { value: number | null; of: number }) {
  const w = value && of ? Math.max(1, Math.round(100 * value / of)) : 0;
  return <span className="setbar" aria-hidden="true"><i style={{ width: `${w}%` }} /></span>;
}

function Failed({ what, error }: { what: string; error: string }) {
  return <div className={emptyCls()}>{what} could not be read: {error}</div>;
}

/** The Ned Kelly size the chat terminal talks to — an operator control, not a user preference (25 November: the
 *  system admin decides which chats are available; the internet-facing site serves its model and has no choice).
 *  Reads the ships thorp dash serves (/api/chat/models), keeps the choice in thorp.chat.default — the key the console
 *  opens on — and the terminal's model is fixed to it. */
function ChatModelTab() {
  const [ships, setShips] = useState<{ key: string; name: string; note: string }[] | null>(null);
  const [err, setErr] = useState('');
  const [current, setCurrent] = useState('');
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const r = await fetch('/api/chat/models');
        if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
        const d = await r.json() as {
          models?: Array<{
            available?: boolean;
            kind?: string;
            ship_key: string;
            name: string;
            model?: string;
            run?: { run?: string } | null;
            facts?: { sop?: string } | null;
          }>;
        };
        const rows = (d.models || [])
          .filter((m) => m.available && m.kind !== 'foreign' && (m.run || m.model))
          .map((m) => ({ key: `ship:${m.ship_key}`, name: m.name, note: m.facts?.sop || m.run?.run || '' }));
        if (live) setShips(rows);
      } catch (e) {
        if (live) setErr(String((e as Error)?.message ?? e));
      }
    })();
    return () => { live = false; };
  }, []);
  useEffect(() => {
    try { setCurrent(localStorage.getItem('thorp.chat.default') || ''); } catch { /* blocked */ }
  }, []);
  const choose = (key: string): void => {
    try { localStorage.setItem('thorp.chat.default', key); setCurrent(key); } catch { /* blocked */ }
  };
  return (
    <section className={cardCls(false, 'panel')}>
      <h2>Chat model <span className="note">the Ned Kelly size the chat terminal talks to</span></h2>
      <p className="s">
        The terminal is Ned Kelly, one size at a time; the size is chosen here, not in the terminal. It opens on the
        size you mark, and the terminal no longer switches models.
      </p>
      {err ? <Failed what="the ships" error={err} /> : null}
      {ships === null && !err ? <p className="note">reading the ships…</p> : null}
      {ships && !ships.length && !err ? <div className={emptyCls()}>no Ned Kelly ship has a finished checkpoint yet.</div> : null}
      <div className="setlist mt">
        {(ships || []).map((s) => (
          <button
            key={s.key}
            type="button"
            className="contents"
            onClick={() => choose(s.key)}
            aria-pressed={current === s.key}
            style={{ textAlign: 'start', cursor: 'pointer', background: 'none', border: 0, color: 'inherit', font: 'inherit' }}
          >
            <span className={pillCls(current === s.key ? 'good' : 'accent')}>{current === s.key ? 'in use' : 'choose'}</span>
            <b className="block">{s.name}</b>
            {s.note ? <span className="s block">{s.note}</span> : null}
          </button>
        ))}
      </div>
    </section>
  );
}

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Settings() {
  const route = useRoute();
  const [view, setView] = useState<View>('server');
  const [fresh, setFresh] = useState(0);
  const [perfRange, setPerfRange] = useState<PerfRange>('24h');
  // the Server tab's machines: this Mac, its storage, the Vast lane and the seats
  // the open machine is the address (#mac, #storage, #vast, #seats); with none, the route's own (the storage address) or the Mac
  const [machine, setMachineState] = useState<Machine>('storage');
  const setMachine = (m: Machine): void => {
    setMachineState(m);
    if (location.hash !== `#${m}`) history.pushState(null, '', `${location.pathname}${location.search}#${m}`);
  };
  const machineAt = (path: string): Machine => (tabFromHash(location.hash, MACHINES) as Machine | null) ?? (storageAddress(path) ? 'storage' : 'mac');
  const [storeEdit, setStoreEdit] = useState(false);
  const [storeMode, setStoreMode] = useState<'local' | 'hosted'>('local');
  const [hostedUrl, setHostedUrl] = useState('');
  const [storeMsg, setStoreMsg] = useState('');
  const [storeBusy, setStoreBusy] = useState(false);
  // the first read uses the server's minute-old sizes; "measure again" asks for them now
  const { data: d, error } = useApi<SettingsData>(fresh ? `/api/settings?fresh=1&n=${fresh}` : '/api/settings', 60000);
  const st = d?.storage, pg = d?.store, sv = d?.server, env = d?.environment;
  const parts = st?.parts || [];
  const most = Math.max(1, ...parts.map((p) => p.bytes || 0));
  const disk = st?.disk;
  const others = disk && st ? Math.max(0, disk.used - st.ours) : 0;

  // the route picks the tab on the first render after mount and on reload; a click pushes its address
  useEffect(() => {
    if (route === '/') return;
    const v = viewFrom(route);
    setView(v);
    if (v === 'server') setMachineState(machineAt(route));
  }, [route]);
  useEffect(() => {
    const onPop = () => {
      const v = viewFrom(routePath());
      setView(v);
      if (v === 'server') setMachineState(machineAt(routePath()));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const go = (v: View) => {
    setView(v);
    if (v === 'server') setMachineState('mac');
    if (routePath() !== hrefOf(v)) history.pushState(null, '', hrefOf(v));
  };

  return (
    <div {...sectionProps('settings')}>
      <h1>Settings <span className={pillCls('accent')}>local</span> <span className="q">what this local dashboard runs on, one tab per part: the server and its machine, the Liberty Engine store, hired GPU cost, switches, keys and places, browser models, and the chat model. The store, lane seats, Vast key, and compute caps can be changed here; each other part says where it is set</span></h1>

      <TabNav
        id="setnav"
        ariaLabel="Settings"
        items={TABS.map((t) => ({
          key: t.view,
          label: t.label,
          href: t.href,
          active: view === t.view,
          onClick: () => go(t.view),
        }))}
      />

      {view === 'browser' ? <BrowserModels />
        : error && !d ? (
          /401|log in|unauthor/i.test(error) ? (
            <div className={emptyCls()}>
              Log in to view server, store, cost, key, and chat model settings.{' '}
              <a href={`/login?next=${encodeURIComponent(typeof location === 'undefined' ? '/settings' : location.pathname + location.search + location.hash)}`}>Log in →</a>
            </div>
          ) : (
            <div className={emptyCls()}>the settings could not be read: {error}.</div>
          )
        )
        : !d ? <div className={emptyCls()}>reading the settings…</div>
        : (
          <>
            {view === 'server' ? (
              <TabNav
                id="servernav"
                level="sub"
                ariaLabel="Server and machine"
                items={[
                  { key: 'mac', label: 'Machine', active: machine === 'mac', onClick: () => setMachine('mac') },
                  { key: 'storage', label: 'Storage', active: machine === 'storage', onClick: () => setMachine('storage') },
                  { key: 'vast', label: 'Vast', active: machine === 'vast', onClick: () => setMachine('vast') },
                  { key: 'seats', label: 'Seats and resources', active: machine === 'seats', onClick: () => setMachine('seats') },
                ]}
              />
            ) : null}

            {view === 'server' && machine === 'storage' ? (
              <section className={cardCls(false, 'panel')}>
                <h2>Storage <span className="note">the space each part takes on disk, measured {st?.measured ? new Date(st.measured * 1000).toLocaleTimeString() : ''} <button type="button" className={btnCls('ghost')} onClick={() => setFresh((n) => n + 1)}>measure again</button></span></h2>
                {!st || st.error ? <Failed what="the disk" error={st?.error || 'no answer'} /> : (
                  <>
                    <div className="govstats">
                      <div className="govstat big"><b>{bytes(st.ours)}</b><span>kept by Nothing Up</span></div>
                      {disk ? <div className={`govstat${disk.free / disk.total < 0.1 ? ' warn' : ''}`}><b>{bytes(disk.free)}</b><span>free of {bytes(disk.total)}</span></div> : null}
                      {parts[0] ? <div className="govstat"><b>{bytes(parts[0].bytes)}</b><span>the biggest part: {parts[0].name.toLowerCase()}</span></div> : null}
                      <div className="govstat"><b>{st.checkpoints.count}</b><span>voyages with checkpoints</span></div>
                      <div className="govstat"><b>{st.models.count}</b><span>outside models downloaded</span></div>
                    </div>
                    {disk ? (
                      <>
                        <div className="setdisk mt" role="img" aria-label={`the disk: ${bytes(st.ours)} ours, ${bytes(others)} everything else, ${bytes(disk.free)} free`}>
                          <i className="ours" style={{ width: `${100 * st.ours / disk.total}%` }} title={`Nothing Up: ${bytes(st.ours)}`} />
                          <i className="others" style={{ width: `${100 * others / disk.total}%` }} title={`everything else on the disk: ${bytes(others)}`} />
                        </div>
                        <div className="setkey s"><span><i className="ours" /> Nothing Up {bytes(st.ours)} ({pct(st.ours, disk.total)})</span><span><i className="others" /> everything else on the disk {bytes(others)}</span><span><i /> free {bytes(disk.free)} ({pct(disk.free, disk.total)})</span></div>
                      </>
                    ) : null}
                    <div className="scroll mt">
                      <table id="setparts" data-nosort>
                        <thead><tr><th>part</th><th>size</th><th>share <span className="s">of ours</span></th><th></th><th>what it is</th><th>where</th></tr></thead>
                        <tbody>
                          {parts.map((p) => (
                            <tr key={p.key}>
                              <td><b>{p.name}</b></td>
                              <td className="num">{bytes(p.bytes)}</td>
                              <td className="num">{pct(p.bytes, st.ours)}</td>
                              <td><Bar value={p.bytes} of={most} /></td>
                              <td className="s">{p.about}</td>
                              <td><code>{p.path}</code></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="note mt">A size is the space taken on disk (<code>du</code>), so a file the disk shares between two folders counts once where it lies. The disk's own free space is what macOS reports for the volume the data sits on. Nothing here is deleted from the dashboard: a checkpoint belongs to a voyage in the ledger, and an outside model is fetched again the next time it is read.</p>

                    <details className="setfold">
                      <summary>The heaviest checkpoints <span className="s">the {st.checkpoints.top.length} biggest of {st.checkpoints.count} voyages' folders</span></summary>
                      <div className="scroll">
                        <table data-nosort>
                          <thead><tr><th>voyage</th><th>size</th><th></th><th>saved steps</th><th>status</th><th>ship</th></tr></thead>
                          <tbody>
                            {st.checkpoints.top.map((c) => (
                              <tr key={c.run_id}>
                                <td>{c.name ? <Tip label={c.run_id}><a href={shipHash(c.name)}>{c.name}</a></Tip> : <code title="no voyage of this id in the ledger">{c.run_id.slice(0, 12)}</code>}</td>
                                <td className="num">{bytes(c.bytes)}</td>
                                <td><Bar value={c.bytes} of={st.checkpoints.top[0]?.bytes || 1} /></td>
                                <td className="num">{c.steps || '–'}</td>
                                <td>{c.status ? <span className={pillCls(c.status === 'finished' ? 'good' : c.status === 'running' ? 'running' : '')}>{c.status}</span> : <span className="s">not in the ledger</span>}</td>
                                <td className="s">{c.ship || ''}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </details>

                    <details className="setfold">
                      <summary>The outside models <span className="s">{st.models.count} in the Hugging Face cache, biggest first</span></summary>
                      <div className="scroll">
                        <table data-nosort>
                          <thead><tr><th>model</th><th>size</th><th></th></tr></thead>
                          <tbody>
                            {st.models.top.map((m) => (
                              <tr key={m.model}>
                                <td>{m.model}</td>
                                <td className="num">{bytes(m.bytes)}</td>
                                <td><Bar value={m.bytes} of={st.models.top[0]?.bytes || 1} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </details>
                  </>
                )}
              </section>
            ) : null}

            {view === 'store' ? (
              <section className={cardCls(false, 'panel')}>
                <h2>The store <span className="note">Postgres: the ledger, the library, the queue and the Liberty Machine's records. Its address comes from <code>THORP_PG</code> or the install file; this one is {pg?.mode === 'hosted' ? 'hosted' : 'local'}</span></h2>
                {!pg || (pg.error && !pg.url) ? <Failed what="the store" error={pg?.error || 'no answer'} /> : (
                  <>
                    <dl className="setlist">
                      <dt>status</dt><dd>{pg.ok ? <span className={pillCls('good')}>answering</span> : <span className={pillCls('bad')}>down</span>}{pg.error ? <div className="s">{pg.error}</div> : null}</dd>
                      <dt>address</dt><dd><code>{pg.url}</code></dd>
                      {pg.version ? <><dt>version</dt><dd>PostgreSQL {pg.version}</dd></> : null}
                      {pg.bytes != null ? <><dt>size</dt><dd>{bytes(pg.bytes)} in {pg.table_count} tables</dd></> : null}
                      {pg.holds ? <><dt>it holds</dt><dd>{(['ledger', 'library', 'queue'] as const).map((k) => (
                        <span key={k} className={pillCls(pg.holds![k] ? 'good' : '')} title={pg.holds![k] ? `the ${k} is read from the store` : `the ${k} is still read from its file`}>{k}{pg.holds![k] ? '' : ': on file'}</span>
                      ))}</dd></> : null}
                    </dl>
                    <div className="mt" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
                      <button type="button" className={btnCls('outline')} onClick={() => {
                        setStoreEdit((v) => !v);
                        setStoreMode(pg.mode === 'hosted' ? 'hosted' : 'local');
                        setStoreMsg('');
                      }}>{storeEdit ? 'Close' : 'Change store'}</button>
                      {pg.locked ? <div className="s mt"><code>THORP_PG</code> controls this address; the environment wins over the file.</div> : null}
                      {storeEdit ? (
                        <div className="mt">
                          <div className="note">A switch changes where this local Liberty Engine writes its records. It refuses while a voyage is at sea, and the dashboard and queue need a restart afterwards. Checkpoints and model weights stay on this machine; the internet-facing Muse uses its own separate database.</div>
                          <label className="mt" style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
                            <input type="radio" name="store-mode" checked={storeMode === 'local'} onChange={() => setStoreMode('local')} disabled={pg.locked ?? undefined} />
                            <span><b>Local Postgres</b> <span className="s">on this machine · <code>data/postgres</code></span></span>
                          </label>
                          <label style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
                            <input type="radio" name="store-mode" checked={storeMode === 'hosted'} onChange={() => setStoreMode('hosted')} disabled={pg.locked ?? undefined} />
                            <span><b>External Postgres</b> <span className="s">a Postgres instance you run (Docker or remote) for this local Liberty Engine</span></span>
                          </label>
                          {storeMode === 'hosted' ? <input className="mt" style={{ width: '100%', padding: '7px 9px', background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 6 }} placeholder="postgresql://user@host:5432/thorp" value={hostedUrl} onChange={(e) => setHostedUrl(e.target.value)} spellCheck={false} /> : null}
                          <div className="mt" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                            <button type="button" className={btnCls('outline')} disabled={storeBusy || pg.locked || (storeMode === 'hosted' && !hostedUrl.trim())} onClick={async () => {
                              setStoreBusy(true);
                              setStoreMsg('');
                              try {
                                const r = await fetch('/api/store/switch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: storeMode, url: hostedUrl.trim() }) });
                                const out = await r.json();
                                if (!r.ok) throw new Error(out.error || `HTTP ${r.status}`);
                                setStoreMsg(out.message || 'Switched. Restart thorp dash and the queue.');
                                setFresh((n) => n + 1);
                              } catch (e) {
                                setStoreMsg(`Could not switch: ${(e as Error).message}`);
                              } finally {
                                setStoreBusy(false);
                              }
                            }}>{storeBusy ? 'Switching…' : 'Switch store'}</button>
                            {storeMsg ? <span className="s">{storeMsg}</span> : null}
                          </div>
                        </div>
                      ) : null}
                    </div>
                    {pg.tables?.length ? (
                      <div className="scroll mt">
                        <table data-nosort>
                          <thead><tr><th>the biggest tables</th><th>size</th><th></th><th>rows <span className="s">about</span></th></tr></thead>
                          <tbody>
                            {pg.tables.map((t) => (
                              <tr key={t.name}>
                                <td><code>{t.name}</code></td>
                                <td className="num">{bytes(t.bytes)}</td>
                                <td><Bar value={t.bytes} of={pg.tables![0].bytes || 1} /></td>
                                <td className="num">{t.rows.toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : null}
                  </>
                )}
              </section>
            ) : null}

            {view === 'server' && machine !== 'storage' ? (
              <>
                {machine === 'mac' ? (
                  <>
                    <Performance range={perfRange} onRange={setPerfRange} />
                    <section className={cardCls(false, 'panel')}>
                      <h2>This machine <span className="note">the process answering this page, and what it runs on</span></h2>
                      {!sv || sv.error ? <Failed what="the server" error={sv?.error || 'no answer'} /> : (
                        <dl className="setlist">
                          <dt>mode</dt><dd><code>{sv.mode || 'local'}</code> <span className="s">(<code>THORP_MODE</code>)</span></dd>
                          <dt>version</dt><dd>thorp {sv.version || '–'}</dd>
                          <dt>commit</dt><dd><code>{sv.commit || '–'}</code> on {sv.branch || '–'}{sv.uncommitted ? <span className="s"> · {sv.uncommitted} file{sv.uncommitted === 1 ? '' : 's'} changed since</span> : null}<div className="s">{sv.commit_subject}{sv.commit_at ? ` · ${new Date(sv.commit_at).toLocaleString()}` : ''}</div></dd>
                          <dt>started</dt><dd>{when(sv.started)} <span className="s">up {span(sv.uptime)} · pid {sv.pid}</span></dd>
                          <dt>dashboard built</dt><dd>{sv.built ? when(sv.built) : <span className="s">not built: <code>pnpm --dir frontend build</code></span>}</dd>
                          <dt>Python</dt><dd>{sv.python} <span className="s"><code>{sv.executable}</code></span></dd>
                          <dt>frameworks</dt><dd>{Object.entries(sv.frameworks || {}).map(([k, v]) => <span key={k} className={pillCls('')} title={v ? '' : 'not installed here'}>{k} {v || '–'}</span>)}</dd>
                          <dt>machine</dt><dd>{sv.chip}<div className="s">{sv.cores ? `${sv.cores} CPU cores · ` : ''}{sv.gpu_cores ? `${sv.gpu_cores} GPU cores · ` : ''}{sv.memory ? `${Math.round(sv.memory / 2 ** 30)} GB memory · ` : ''}{sv.platform}</div></dd>
                          <dt>lanes</dt><dd>{d.lanes?.error ? <span className="s">{d.lanes.error}</span> : (d.lanes?.lanes || []).map((l) => (
                            <div key={l.lane}><b>{l.lane}</b>: {l.seats} seat{l.seats === 1 ? '' : 's'} <span className="s">{l.out ? `· ${l.out} at sea` : '· in port'}</span></div>
                          ))}<div className="s">set under <a href="/settings/server#seats">Seats and resources</a>; the queue itself is on <a href="/expeditions/queue">Expeditions, Queue</a></div></dd>
                        </dl>
                      )}
                    </section>
                  </>
                ) : machine === 'seats' ? (
                  <>
                    <p className="note labnote">Where the yard's compute is set: how many voyages each lane runs at once, the Vast.ai key (never shown back), and each resource's daily and weekly caps. The coordinator and the charter read these rows, so a change takes effect without a restart.</p>
                    <YardConstraints />
                    <ComputeResources />
                  </>
                ) : (
                  <>
                    {d.charters ? <VastTimings data={d.charters} /> : <Failed what="the hires' timings" error="no charters part in /api/settings: restart thorp dash" />}
                    {d.vast ? <VastPanel vast={d.vast} /> : <Failed what="the market's figures" error="no vast part in /api/settings: restart thorp dash" />}
                  </>
                )}
              </>
            ) : null}

            {view === 'cost' ? <CostTab /> : null}

            {view === 'switches' ? (
              <section className={cardCls(false, 'panel')}>
                <h2>Switches <span className="note">the environment <code>thorp dash</code> was started with; a dash is the default. Set them where the server is launched (<code>.claude/launch.json</code>, or the shell)</span></h2>
                {!env || env.error ? <Failed what="the environment" error={env?.error || 'no answer'} /> : (
                  <div className="scroll">
                    <table data-nosort>
                      <thead><tr><th>switch</th><th>value</th><th>what it does</th></tr></thead>
                      <tbody>
                        {env.switches.map((s) => (
                          <tr key={s.name} className={s.value == null ? 'setunset' : ''}>
                            <td><code>{s.name}</code></td>
                            <td>{s.value == null ? <span className="s">–</span> : <b>{s.value}</b>}</td>
                            <td className="s">{s.about}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ) : null}

            {view === 'keys' ? (
              <section className={cardCls(false, 'panel')}>
                <h2>Keys and places <span className="note">whether each key is present, never its value; and where everything lives</span></h2>
                {!env || env.error ? <Failed what="the keys" error={env?.error || 'no answer'} /> : (
                  <dl className="setlist">
                    {env.keys.map((k) => (
                      <div key={k.name} className="contents">
                        <dt><code>{k.name}</code></dt>
                        <dd><span className={pillCls(k.set ? 'good' : '')}>{k.set ? 'set' : 'not set'}</span><div className="s">{k.about}</div></dd>
                      </div>
                    ))}
                  </dl>
                )}
                {Array.isArray(d.paths) ? (
                  <dl className="setlist mt">
                    {d.paths.map((p) => (
                      <div key={p.name} className="contents">
                        <dt>{p.name}</dt>
                        <dd><code>{p.path}</code>{p.exists ? null : <span className={pillCls('accent')}>missing</span>}<div className="s">{p.about}</div></dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <Failed what="the places" error={d.paths.error} />
                )}
                <p className="note mt">The rules a voyage sails under are not here: the policies and their switches are on <a href="/ends-of-invention/liberty-machine/policy">the Liberty Machine, S5</a>, and the standing queue and its seats on <a href="/expeditions/queue">Expeditions, Queue</a>.</p>
              </section>
            ) : null}

            {view === 'chat' ? <ChatModelTab /> : null}

          </>
        )}
    </div>
  );
}

function GatedSettings() {
  return (
    <LoginGate what="the local operator console">
      <Settings />
    </LoginGate>
  );
}

export default withErrorBoundary(GatedSettings, 'Settings');
