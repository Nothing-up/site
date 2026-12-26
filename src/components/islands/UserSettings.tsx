// User-facing Settings (/settings): for people training and using their own Nothing Up models
// through the hosted Nothing Up backend (without exposing local operator infrastructure).

import { useCallback, useEffect, useState } from 'react';
import { TabNav } from '../TabNav';
import BrowserModels from './BrowserModels';
import McpSettings from '../settings/mcp/McpSettings';
import PasskeyManager from '@/components/PasskeyManager';
import { LoginForm } from '@/components/LoginGate';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { api } from '@/lib/api';
import { isLocal } from '@/lib/edition';
import {
  createApiKey,
  enrollPasskey,
  fetchBillingProfile,
  isDataCentrePartner,
  listApiKeys,
  logOut,
  readLocalBillingProfile,
  revokeApiKey,
  saveBillingProfile,
  useLogin,
  type ApiKeyInfo,
  type BillingProfile,
} from '@/lib/login';
import { memberGet, memberPost, type MemberMemory, type MemberVsm } from '@/lib/member';
import { passkeySupported } from '@/lib/passkey';
import { btnCls, cardCls, emptyCls, fieldCls, pillCls } from '@/lib/ui';
import { routePath, sectionProps, useRoute } from '@/lib/useApi';

import { fmtAud } from '@nothingup/web-core/lib/format';
import type { TrainingQuotaReport } from '@/types/settings';
import { Select } from '@/components/ui/select';
import { PREF_KEY, readPrefs, TrainingTab } from '../settings/TrainingTab';
import { BillingTab } from '../settings/BillingTab';

type View = 'account' | 'keys' | 'training' | 'billing' | 'privacy' | 'models' | 'browser' | 'mcp';

const TABS: { view: View; label: string; href: string }[] = [
  { view: 'account', label: 'Account & Passkeys', href: '/settings/account' },
  { view: 'keys', label: 'API Keys', href: '/settings/keys' },
  { view: 'training', label: 'Training & Quotas', href: '/settings/training' },
  { view: 'billing', label: 'Billing & Tax', href: '/settings/billing' },
  { view: 'privacy', label: 'Privacy & Memory', href: '/settings/privacy' },
  { view: 'models', label: 'Models & Exports', href: '/settings/models' },
  { view: 'browser', label: 'Browser models', href: '/settings/browser' },
  { view: 'mcp', label: 'MCP', href: '/settings/mcp' },
];
const VIEWS: View[] = TABS.map((t) => t.view);

const viewFrom = (p: string): View => {
  const m = /^\/settings\/([a-z]+)(?:\/[a-z]*)?\/?$/.exec(p.split('?')[0]);
  if (!m) return 'account';
  return VIEWS.includes(m[1] as View) ? (m[1] as View) : 'account';
};
const hrefOf = (v: View): string => TABS.find((t) => t.view === v)!.href;

function readEnrollToken(): string {
  if (typeof window === 'undefined') return '';
  return (new URLSearchParams(location.search).get('enroll') || '').trim();
}

function EnrollBox({ token, onDone }: { token: string; onDone: () => void }) {
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const supported = passkeySupported();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await enrollPasskey(token, label.trim());
      if (typeof window !== 'undefined') {
        const u = new URL(location.href);
        u.searchParams.delete('enroll');
        window.history.replaceState({}, '', u.pathname + u.search + u.hash);
      }
      onDone();
    } catch (x) {
      const msg = String((x as Error)?.message ?? x);
      setErr(msg.includes('NotAllowedError') ? 'Passkey creation was cancelled or this browser could not reach a passkey authenticator.' : msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      aria-label="Enroll passkey"
      className="bay pad"
      style={{ maxWidth: 380, margin: '48px auto', display: 'grid', gap: 12, fontSize: 'var(--fs-base)' }}
    >
      <b style={{ fontSize: 'var(--fs-lg)' }}>Set up passkey</b>
      <span style={{ color: 'var(--muted)' }}>
        Register a passkey on this device using your one-time enrollment link.
      </span>
      {supported ? (
        <>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-sm)' }}>Device label (optional)</span>
            <input
              type="text"
              placeholder="e.g. Mac Mini"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={80}
              style={{
                width: '100%', background: 'var(--bg)', color: 'inherit',
                border: '1px solid var(--line)', borderRadius: 6, padding: '7px 9px', font: 'inherit',
              }}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            style={{
              background: 'var(--accent)', color: 'var(--card-ink)', border: 0, borderRadius: 6,
              padding: '9px 12px', font: 'inherit', fontWeight: 'var(--fw-semi)', cursor: 'pointer',
            }}
          >
            {busy ? 'Waiting for passkey…' : 'Register passkey'}
          </button>
        </>
      ) : (
        <span style={{ color: 'var(--muted)' }}>Passkeys are not supported in this browser.</span>
      )}
      {err ? <span role="alert" style={{ color: 'var(--bad)', fontSize: 'var(--fs-md)' }}>{err}</span> : null}
    </form>
  );
}

function AccountTab({ onNavigate }: { onNavigate: (v: View) => void }) {
  const login = useLogin();
  const [enrollToken, setEnrollToken] = useState(readEnrollToken);
  if (!login) return <div className={emptyCls()}>Checking sign-in status…</div>;
  if (!login.logged_in && enrollToken) {
    return <EnrollBox token={enrollToken} onDone={() => setEnrollToken('')} />;
  }
  if (!login.logged_in) {
    return <LoginForm what="your Nothing Up account and hosted training settings" />;
  }
  const partner = isDataCentrePartner(login);
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section className={cardCls(false, 'panel')}>
        <h2>Account <span className="note">email verification code &amp; passkey authentication</span></h2>
        <dl className="setlist">
          <dt>signed in as</dt>
          <dd>
            <b>{login.username || login.email}</b>
            {login.email && login.username && login.email !== login.username ? (
              <span className="s"> · {login.email}</span>
            ) : null}
          </dd>
          <dt>account role</dt>
          <dd>
            <span className={pillCls(login.role === 'founder' || partner ? 'accent' : 'muted')}>
              {login.role_label ?? (partner ? 'Compute Partner' : 'Builder')}
            </span>{' '}
            {(login.monthly_credit_usd ?? 0) > 0 ? (
              <span className="s">
                {login.role === 'founder' || login.role === 'sovereign'
                  ? 'A$500.00 / month sovereign training credit'
                  : `${fmtAud((login.monthly_credit_usd ?? 0) * 1.55)} / month training credit`}
              </span>
            ) : (
              <span className="s">
                no monthly hosted credit · <a href="/universities" style={{ color: 'var(--accent)' }}>apply for Cohort 1 (A$500/mo) →</a>
              </span>
            )}
          </dd>
          {login.orgs && login.orgs.length > 0 ? (
            <>
              <dt>organisations</dt>
              <dd style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                {login.orgs.map((o) => (
                  <span key={o.id} className={pillCls(o.kind === 'datacentre' ? 'accent' : 'muted')}>
                    {o.name} · {o.role}
                  </span>
                ))}
                {partner ? (
                  <a href="/partner" style={{ color: 'var(--accent)', fontSize: 'var(--fs-sm)' }}>
                    Open Compute Partner Portal →
                  </a>
                ) : null}
              </dd>
            </>
          ) : null}
          <dt>sign-in methods</dt>
          <dd style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className={pillCls('good')}>Email 6-digit code</span>
            {login.has_passkey ? <span className={pillCls('good')}>Passkey</span> : <span className={pillCls('muted')}>No passkey yet</span>}
            <span className="s">passwords are disabled</span>
          </dd>
        </dl>
        <div className="mt" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className={btnCls('outline')} onClick={() => void logOut()}>
            Sign out
          </button>
          <button
            type="button"
            className={btnCls('ghost')}
            onClick={() => onNavigate('keys')}
          >
            Manage API keys →
          </button>
          <button
            type="button"
            className={btnCls('ghost')}
            onClick={() => onNavigate('privacy')}
          >
            Privacy, consent &amp; memory →
          </button>
        </div>
      </section>

      <PasskeyManager />
    </div>
  );
}

function ApiKeysTab() {
  const login = useLogin();
  const [keys, setKeys] = useState<ApiKeyInfo[] | null>(null);
  const [label, setLabel] = useState('');
  const [scope, setScope] = useState<ApiKeyInfo['scope']>('full');
  const [createdSecret, setCreatedSecret] = useState<{ key: string; label: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!login?.logged_in) {
      setKeys(null);
      return;
    }
    let live = true;
    setErr('');
    listApiKeys()
      .then((list) => { if (live) setKeys(list); })
      .catch((x) => { if (live) setErr(String((x as Error)?.message ?? x)); });
    return () => { live = false; };
  }, [login?.logged_in]);

  if (!login) return <div className={emptyCls()}>Checking sign-in status…</div>;
  if (!login.logged_in) {
    return <LoginForm what="your API keys for hosted inference, fine-tuning, and the CLI" />;
  }

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    setCreatedSecret(null);
    setCopied(false);
    try {
      const out = await createApiKey(label.trim() || 'Default key', scope);
      setCreatedSecret({ key: out.key, label: out.info?.label || label.trim() || 'New key' });
      if (out.info) setKeys((prev) => [out.info, ...(prev ?? [])]);
      setLabel('');
    } catch (x) {
      setErr(String((x as Error)?.message ?? x));
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id: string) => {
    setBusy(true);
    setErr('');
    try {
      await revokeApiKey(id);
      setKeys((prev) => (prev ?? []).filter((k) => k.id !== id));
    } catch (x) {
      setErr(String((x as Error)?.message ?? x));
    } finally {
      setBusy(false);
    }
  };

  const copySecret = () => {
    if (!createdSecret) return;
    void navigator.clipboard?.writeText(createdSecret.key).then(() => {
      setCopied(true);
      void import('@/lib/toast').then(({ notify }) => notify.success('API key copied'));
    });
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section className={cardCls(false, 'panel')}>
        <h2>API Keys <span className="note">scoped, revocable tokens for inference, fine-tuning &amp; SDKs</span></h2>
        <p className="s">
          Create separate keys per app or environment and revoke any key at any time without locking yourself out of your account.
        </p>

        {createdSecret ? (
          <div
            role="status"
            data-agent-secret=""
            style={{
              marginTop: 12,
              padding: 12,
              borderRadius: 6,
              border: '1px solid var(--good)',
              background: 'var(--bg)',
              display: 'grid',
              gap: 8,
            }}
          >
            <b>Copy your new key ({createdSecret.label}) — it is shown once</b>
            <code style={{ wordBreak: 'break-all', userSelect: 'all' }}>{createdSecret.key}</code>
            <div>
              <button type="button" className={btnCls('outline')} onClick={copySecret}>
                {copied ? 'Copied' : 'Copy key'}
              </button>
            </div>
          </div>
        ) : null}

        <form onSubmit={create} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 14 }}>
          <label style={{ display: 'grid', gap: 4, flex: '1 1 200px' }}>
            <span className="s">Key label</span>
            <input
              type="text"
              className={fieldCls('w-full')}
              placeholder="e.g. Production inference · MacBook CLI"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={80}
            />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span className="s">Scope</span>
            <Select className={fieldCls('w-44')} value={scope} onChange={(e) => setScope(e.target.value as ApiKeyInfo['scope'])}>
              <option value="full">Full access</option>
              <option value="inference">Inference only</option>
              <option value="training">Training &amp; fine-tuning</option>
            </Select>
          </label>
          <button type="submit" className={btnCls('default')} disabled={busy}>
            {busy ? 'Creating…' : 'Create API key'}
          </button>
        </form>

        {err ? <div className={emptyCls()} style={{ marginTop: 12 }}>{err}</div> : null}

        <div className="mt">
          {keys === null && !err ? (
            <p className="note">Loading API keys…</p>
          ) : keys && keys.length > 0 ? (
            <div className="scroll">
              <table data-nosort>
                <thead>
                  <tr><th>Label</th><th>Key prefix</th><th>Scope</th><th>Created</th><th>Last used</th><th /></tr>
                </thead>
                <tbody>
                  {keys.map((k) => (
                    <tr key={k.id}>
                      <td><b>{k.label}</b></td>
                      <td><code>{k.prefix}…</code></td>
                      <td><span className={pillCls('muted')}>{k.scope}</span></td>
                      <td className="s">{k.created_at ? new Date(k.created_at).toLocaleDateString() : '—'}</td>
                      <td className="s">{k.last_used_at ? new Date(k.last_used_at).toLocaleDateString() : 'never'}</td>
                      <td>
                        <button type="button" className={btnCls('ghost')} disabled={busy} onClick={() => void revoke(k.id)}>
                          Revoke
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : !err ? (
            <div className={emptyCls()}>No API keys created yet.</div>
          ) : null}
        </div>
      </section>

      <section className={cardCls(false, 'panel')}>
        <h2>CLI Authentication <span className="note">terminal sign-in via browser approval</span></h2>
        <p className="s">
          Run <code>thorp login</code> in your terminal to open a browser verification prompt and mint a scoped CLI token automatically.
        </p>
        <pre style={{ margin: '10px 0 0', padding: '10px 12px', borderRadius: 6, background: 'var(--bg)', border: '1px solid var(--line)', overflowX: 'auto' }}>
          <code>thorp login</code>
        </pre>
      </section>
    </div>
  );
}

function PrivacyMemoryTab() {
  const login = useLogin();
  const [vsm, setVsm] = useState<MemberVsm | null>(null);
  const [memories, setMemories] = useState<MemberMemory[] | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setErr('');
    try {
      const [v, m] = await Promise.all([
        memberGet<MemberVsm>('/api/v1/vsm'),
        memberGet<{ memories: MemberMemory[] }>('/api/v1/memory'),
      ]);
      setVsm(v);
      setConsent(v.consent.post_training);
      setMemories(m.memories);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    if (login?.logged_in) void load();
  }, [login?.logged_in, load]);

  if (!login) return <div className={emptyCls()}>Checking sign-in status…</div>;
  if (!login.logged_in) {
    return <LoginForm what="your post-training consent and harness memory" />;
  }

  const setPostTraining = async (on: boolean) => {
    setBusy(true);
    setErr('');
    try {
      const out = await memberPost<{ post_training: boolean }>('/api/v1/consent', { post_training: on, terms: 'v1' });
      setConsent(out.post_training);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const forget = async (id: number) => {
    setBusy(true);
    setErr('');
    try {
      await memberPost('/api/v1/memory/forget', { id });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section className={cardCls(false, 'panel')}>
        <h2>Post-training consent <span className="note">off by default until you opt in</span></h2>
        <label style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
          <input
            type="checkbox"
            checked={consent}
            disabled={busy}
            onChange={(e) => void setPostTraining(e.target.checked)}
          />
          <span>
            <b>{consent ? 'You have opted in' : 'You have not opted in'}</b>{' '}
            <span className="s">— turning this off stops new use for model post-training; it cannot un-teach what is already trained.</span>
          </span>
        </label>
        {vsm?.consent.updated_at ? (
          <p className="s mt">
            Last changed {vsm.consent.updated_at}{vsm.consent.terms ? ` · terms ${vsm.consent.terms}` : ''}
          </p>
        ) : null}
      </section>

      <section className={cardCls(false, 'panel')}>
        <h2>
          What the harness remembers{' '}
          <span className="note">
            {vsm ? `${vsm.memory_count} item${vsm.memory_count === 1 ? '' : 's'} stored · delete anything you prefer not to keep` : 'inspect and prune stored harness memory'}
          </span>
        </h2>
        {err ? <div className={emptyCls()}>{err}</div> : null}
        {!memories && !err ? (
          <p className="note">Reading your memory…</p>
        ) : memories && !memories.length ? (
          <div className={emptyCls()}>Nothing stored yet.</div>
        ) : memories ? (
          <div className="setlist">
            {memories.map((m) => (
              <div key={m.id} className="contents">
                <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <span>
                    <span className={pillCls('')}>{m.kind}</span> {m.text}
                    {m.about ? <span className="s"> · about {m.about}</span> : null}
                  </span>
                  <button type="button" className={btnCls('ghost')} disabled={busy} onClick={() => void forget(m.id)}>
                    Forget
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {vsm?.systems?.length ? (
        <section className={cardCls(false, 'panel')}>
          <h2>Governance (S1 to S5) <span className="note">how Nothing Up&apos;s hosted harness is governed</span></h2>
          <dl className="setlist">
            {vsm.systems.map((s) => (
              <div key={s.key} className="contents">
                <dt><code>{s.key}</code> {s.name}</dt>
                <dd className="s">{s.about}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
  );
}

function ModelsTab() {
  const [models, setModels] = useState<{ key: string; name: string; note: string }[] | null>(null);
  const [err, setErr] = useState('');
  const [current, setCurrent] = useState('');
  const [exportFormat, setExportFormat] = useState<'gguf' | 'safetensors'>('gguf');

  useEffect(() => {
    setExportFormat(readPrefs().exportFormat);
    try { setCurrent(localStorage.getItem('thorp.chat.default') || ''); } catch { /* blocked */ }
    let live = true;
    (async () => {
      try {
        const d = await api.get<{
          models?: Array<{
            available?: boolean;
            kind?: string;
            ship_key: string;
            name: string;
            model?: string;
            run?: { run?: string } | null;
            facts?: { sop?: string } | null;
          }>;
        }>('/api/chat/models');
        const rows = (d.models || [])
          .filter((m) => m.available && m.kind !== 'foreign' && (m.run || m.model))
          .map((m) => ({ key: `ship:${m.ship_key}`, name: m.name, note: m.facts?.sop || m.run?.run || '' }));
        if (live) setModels(rows);
      } catch (e) {
        if (live) setErr(String((e as Error)?.message ?? e));
      }
    })();
    return () => { live = false; };
  }, []);

  const choose = (key: string) => {
    try { localStorage.setItem('thorp.chat.default', key); setCurrent(key); } catch { /* blocked */ }
  };

  const setFormat = (fmt: 'gguf' | 'safetensors') => {
    setExportFormat(fmt);
    try {
      const next = { ...readPrefs(), exportFormat: fmt };
      localStorage.setItem(PREF_KEY, JSON.stringify(next));
    } catch { /* blocked */ }
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section className={cardCls(false, 'panel')}>
        <h2>Default chat model <span className="note">Nothing Up models available to your account</span></h2>
        <p className="s">
          Choose which Nothing Up model opens by default in the chat console. Models you train through our backend will
          appear here alongside the public base models.
        </p>
        {err ? <div className={emptyCls()}>Models could not be loaded: {err}</div> : null}
        {models === null && !err ? <p className="note">Loading models…</p> : null}
        {models && !models.length && !err ? <div className={emptyCls()}>No published Nothing Up models are available yet.</div> : null}
        <div className="setlist mt">
          {(models || []).map((m) => (
            <button
              key={m.key}
              type="button"
              className="contents"
              onClick={() => choose(m.key)}
              aria-pressed={current === m.key}
              style={{ textAlign: 'start', cursor: 'pointer', background: 'none', border: 0, color: 'inherit', font: 'inherit' }}
            >
              <span className={pillCls(current === m.key ? 'good' : 'accent')}>{current === m.key ? 'in use' : 'choose'}</span>
              <b className="block">{m.name}</b>
              {m.note ? <span className="s block">{m.note}</span> : null}
            </button>
          ))}
        </div>
      </section>

      <section className={cardCls(false, 'panel')}>
        <h2>Checkpoint exports <span className="note">download weights trained on our backend</span></h2>
        <label style={{ display: 'grid', gap: 4, maxWidth: 320 }}>
          <span className="s">Preferred export format</span>
          <Select
            value={exportFormat}
            onChange={(e) => setFormat(e.target.value as 'gguf' | 'safetensors')}
            style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 9px', font: 'inherit' }}
          >
            <option value="gguf">GGUF (for llama.cpp / browser / local runners)</option>
            <option value="safetensors">Safetensors (full weights)</option>
          </Select>
        </label>
      </section>
    </div>
  );
}

function UserSettings() {
  const route = useRoute();
  const login = useLogin();
  const [view, setView] = useState<View>('account');

  useEffect(() => {
    if (route === '/') return;
    setView(viewFrom(route));
  }, [route]);

  useEffect(() => {
    const onPop = () => setView(viewFrom(routePath()));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const go = (v: View) => {
    setView(v);
    if (routePath().split('?')[0] !== hrefOf(v)) history.pushState(null, '', hrefOf(v));
  };

  return (
    <div {...sectionProps('settings')}>
      <h1>
        Settings{' '}
        <span className="q">
          manage your account, passkeys, API keys, hosted training, billing, privacy, browser models and MCP servers
        </span>
      </h1>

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

      {view === 'account' ? <AccountTab onNavigate={go} /> : null}
      {view === 'keys' ? <ApiKeysTab /> : null}
      {view === 'training' ? <TrainingTab /> : null}
      {view === 'billing' ? <BillingTab /> : null}
      {view === 'privacy' ? <PrivacyMemoryTab /> : null}
      {view === 'models' ? <ModelsTab /> : null}
      {view === 'browser' ? <BrowserModels /> : null}
      {view === 'mcp' ? <McpSettings /> : null}

      {isLocal && login?.logged_in ? (
        <p className="note mt" style={{ paddingTop: 12, borderTop: '1px solid var(--line)' }}>
          Local operator? <a href="/admin/settings" style={{ color: 'var(--accent)' }}>Open operator infrastructure console →</a>
        </p>
      ) : null}
    </div>
  );
}

export default withErrorBoundary(UserSettings, 'UserSettings');
