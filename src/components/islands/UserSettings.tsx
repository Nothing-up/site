// User-facing Settings (/settings): for people training and using their own Nothing Up models
// through the hosted Nothing Up backend (without exposing local operator infrastructure).

import { useEffect, useState } from 'react';
import { TabNav } from '../TabNav';
import BrowserModels from './BrowserModels';
import PasskeyManager from '@/components/PasskeyManager';
import { LoginForm } from '@/components/LoginGate';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { isLocal } from '@/lib/edition';
import { enrollPasskey, logOut, useLogin } from '@/lib/login';
import { passkeySupported } from '@/lib/passkey';
import { btnCls, cardCls, emptyCls, pillCls } from '@/lib/ui';
import { routePath, sectionProps, useRoute } from '@/lib/useApi';

import type { components } from '@/types/api.gen';
import { Select } from '@/components/ui/select';

type TrainingQuotaReport = components['schemas']['TrainingQuotaReport'];
type View = 'account' | 'training' | 'billing' | 'models' | 'browser';

const fmtAud = (n: number): string => `A$${n.toFixed(2)}`;
const fmtUsd = (n: number): string => `US$${n.toFixed(2)}`;
const fmtHours = (h: number): string => (h < 0.1 && h > 0 ? '<0.1h' : `${h.toFixed(1)}h`);
const COOLING_LABEL: Record<string, string> = {
  immersion: 'Immersion Cooled',
  direct_liquid: 'Direct Liquid Cooled',
  air: 'Air Cooled',
};
const CAT_LABEL: Record<string, string> = {
  experiments: 'Experiment',
  pretraining: 'Pretraining',
  posttraining: 'Post-Training',
};
const CAT_TONE: Record<string, 'accent' | 'good' | 'muted'> = {
  experiments: 'accent',
  pretraining: 'muted',
  posttraining: 'good',
};

const TABS: { view: View; label: string; href: string }[] = [
  { view: 'account', label: 'Account & Passkeys', href: '/settings/account' },
  { view: 'training', label: 'Training & Quotas', href: '/settings/training' },
  { view: 'billing', label: 'Usage & Billing', href: '/settings/billing' },
  { view: 'models', label: 'Models & Exports', href: '/settings/models' },
  { view: 'browser', label: 'Browser models', href: '/settings/browser' },
];
const VIEWS: View[] = TABS.map((t) => t.view);

const viewFrom = (p: string): View => {
  const m = /^\/settings\/([a-z]+)\/?$/.exec(p.split('?')[0]);
  if (!m) return 'account';
  return VIEWS.includes(m[1] as View) ? (m[1] as View) : 'account';
};
const hrefOf = (v: View): string => TABS.find((t) => t.view === v)!.href;

const PREF_KEY = 'nothingup.training.prefs';
type TrainingPrefs = {
  size: '9m' | '70m' | '500m';
  corpus: 'public-domain' | 'public-domain-plus-private';
  exportFormat: 'gguf' | 'safetensors';
  spendCapUsd: number;
};
const DEFAULT_PREFS: TrainingPrefs = {
  size: '70m',
  corpus: 'public-domain',
  exportFormat: 'gguf',
  spendCapUsd: 10,
};

function readPrefs(): TrainingPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (!raw) return DEFAULT_PREFS;
    const saved = JSON.parse(raw) as Partial<Omit<TrainingPrefs, 'size'>> & { size?: string };
    // The 300m retired on 10 December (decision 605): a saved '300m' is Fred Emery, now the 500m
    const size = (saved.size === '300m' ? '500m' : saved.size) as TrainingPrefs['size'] | undefined;
    return { ...DEFAULT_PREFS, ...saved, ...(size ? { size } : {}) } as TrainingPrefs;
  } catch {
    return DEFAULT_PREFS;
  }
}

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

function AccountTab() {
  const login = useLogin();
  const [enrollToken, setEnrollToken] = useState(readEnrollToken);
  if (!login) return <div className={emptyCls()}>Checking sign-in status…</div>;
  if (!login.logged_in && enrollToken) {
    return <EnrollBox token={enrollToken} onDone={() => setEnrollToken('')} />;
  }
  if (!login.logged_in) {
    return <LoginForm what="your Nothing Up account and hosted training settings" />;
  }
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section className={cardCls(false, 'panel')}>
        <h2>Account <span className="note">passkey-only authentication</span></h2>
        <dl className="setlist">
          <dt>signed in as</dt>
          <dd><b>{login.username}</b></dd>
          <dt>account role</dt>
          <dd>
            <span className={pillCls(login.role === 'founder' ? 'accent' : 'muted')}>
              {login.role_label ?? 'Learner'}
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
          <dt>sign-in method</dt>
          <dd><span className={pillCls('good')}>Passkey</span> <span className="s">passwords are disabled</span></dd>
        </dl>
        <div className="mt" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className={btnCls('outline')} onClick={() => void logOut()}>
            Log out
          </button>
          <a href="/muse" style={{ color: 'var(--accent)' }}>
            Manage post-training consent &amp; memory on The Muse →
          </a>
        </div>
      </section>

      <PasskeyManager />
    </div>
  );
}

function TrainingTab() {
  const login = useLogin();
  const [prefs, setPrefs] = useState<TrainingPrefs>(DEFAULT_PREFS);
  const [saved, setSaved] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [quota, setQuota] = useState<TrainingQuotaReport | null>(null);
  const [quotaErr, setQuotaErr] = useState<string>('');
  const [quotaLoading, setQuotaLoading] = useState<boolean>(false);

  useEffect(() => {
    setPrefs(readPrefs());
  }, []);

  useEffect(() => {
    if (!login?.logged_in) {
      setQuota(null);
      return;
    }
    let live = true;
    setQuotaLoading(true);
    setQuotaErr('');
    const qs = selectedMonth ? `?month=${encodeURIComponent(selectedMonth)}` : '';
    fetch(`/api/settings/training_quota${qs}`, { credentials: 'same-origin', cache: 'no-store' })
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error((data as { error?: string }).error || `${r.status} ${r.statusText}`);
        return data as TrainingQuotaReport;
      })
      .then((d) => {
        if (!live) return;
        setQuota(d);
        if (!selectedMonth && d.month) setSelectedMonth(d.month);
      })
      .catch((e: unknown) => {
        if (live) setQuotaErr(String((e as Error)?.message ?? e));
      })
      .finally(() => {
        if (live) setQuotaLoading(false);
      });
    return () => { live = false; };
  }, [login?.logged_in, selectedMonth]);

  const update = <K extends keyof TrainingPrefs>(k: K, v: TrainingPrefs[K]) => {
    const next = { ...prefs, [k]: v };
    setPrefs(next);
    setSaved(false);
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(next));
      setSaved(true);
    } catch { /* blocked */ }
  };

  const fx = quota?.usd_to_aud ?? 1.55;
  const expAud = quota?.by_category?.experiments?.spent_aud ?? (quota?.by_category?.experiments?.spent_usd ?? 0) * fx;
  const preAud = quota?.by_category?.pretraining?.spent_aud ?? (quota?.by_category?.pretraining?.spent_usd ?? 0) * fx;
  const postAud = quota?.by_category?.posttraining?.spent_aud ?? (quota?.by_category?.posttraining?.spent_usd ?? 0) * fx;
  const fallbackAud =
    login?.role === 'founder' || login?.role === 'sovereign'
      ? 500
      : (login?.monthly_credit_usd ?? 0) * fx;
  const quotaCapAud = quota?.quota_aud ?? fallbackAud;
  const spentAud = quota?.spent_aud ?? (quota?.spent_usd ?? 0) * fx;
  const remAud = quota?.remaining_aud ?? Math.max(0, quotaCapAud - spentAud);
  const utilPct = quota?.utilization_aud_pct ?? (quotaCapAud > 0 ? Math.min(100, (spentAud / quotaCapAud) * 100) : 0);
  const pctOf = (v: number): number => (quotaCapAud > 0 ? Math.min(100, (v / quotaCapAud) * 100) : 0);
  const sponsor = quota?.sponsor ?? null;

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {sponsor ? (
        <section
          className={cardCls(false, 'panel')}
          aria-label="Australian Sovereign Compute Sponsor"
          style={{
            border: '1px solid rgba(201, 162, 74, 0.55)',
            background: 'radial-gradient(ellipse 85% 95% at 50% 0%, rgba(216, 181, 102, 0.14), rgba(22, 19, 15, 0.96) 72%)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '0.74rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: '#d8b566', marginBottom: 4 }}>
                {sponsor.cohort_label} · Sovereign Infrastructure Sponsor
              </div>
              <h2 style={{ margin: '0 0 4px', color: '#fff8ec' }}>
                Powered by {sponsor.partner_name}
              </h2>
              <p className="s" style={{ margin: 0 }}>
                <b>{sponsor.facility}</b> · {sponsor.city}, {sponsor.state} ({sponsor.country}) — {sponsor.badge_tagline}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className={pillCls('good')}>Majority AU-Owned</span>
              <span className={pillCls('accent')}>
                {COOLING_LABEL[sponsor.cooling] ?? sponsor.cooling}
                {sponsor.pue ? ` · PUE ${sponsor.pue.toFixed(2)}` : ''}
              </span>
              <a href={sponsor.website_url || '/partners/compute'} style={{ color: 'var(--accent)', fontSize: '0.84rem' }}>
                Partner brief →
              </a>
            </div>
          </div>
          <div className="govstats mt">
            <div className="govstat">
              <b>A${sponsor.pool_aud.toLocaleString('en-AU')}</b>
              <span>Cohort 1 sovereign credit pool (AUD)</span>
            </div>
            <div className="govstat">
              <b>{fmtAud(sponsor.per_founder_monthly_aud)}/mo</b>
              <span>per Founder team grant · 0% equity</span>
            </div>
            <div className="govstat">
              <b>{sponsor.city}</b>
              <span>Model Passport facility attribution</span>
            </div>
          </div>
        </section>
      ) : null}

      <section className={cardCls(false, 'panel')}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0 }}>
            Monthly Training Quota (AUD){' '}
            <span className={pillCls((quota?.role ?? login?.role) === 'founder' ? 'accent' : 'muted')}>
              {quota?.role_label ?? login?.role_label ?? 'Learner'}
            </span>
          </h2>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {quota && quota.available_months.length > 0 ? (
              <Select
                aria-label="Quota month"
                value={selectedMonth || quota.month}
                onChange={(e) => setSelectedMonth(e.target.value)}
                style={{
                  background: 'var(--bg)',
                  color: 'inherit',
                  border: '1px solid var(--line)',
                  borderRadius: 6,
                  padding: '5px 9px',
                  font: 'inherit',
                  fontSize: '0.88rem',
                }}
              >
                {quota.available_months.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </Select>
            ) : null}
            <a href="/factory" style={{ color: 'var(--accent)', fontSize: '0.88rem' }}>
              Open Factory →
            </a>
          </div>
        </div>

        {!login ? (
          <div className={emptyCls()}>Checking sign-in status…</div>
        ) : !login.logged_in ? (
          <div className="mt">
            <LoginForm what="your monthly training credit quota and spend breakdown" />
          </div>
        ) : quotaErr ? (
          <div className={emptyCls()}>Could not load training quota: {quotaErr}</div>
        ) : quotaLoading && !quota ? (
          <p className="note mt">Loading monthly quota breakdown…</p>
        ) : quota ? (
          <>
            <p className="s mt">
              <b>{quota.role_label}</b> accounts receive <b>{fmtAud(quotaCapAud)} / month</b> in managed Australian GPU
              training credit (isolated strictly to <b>{quota.username}</b>). Below is your <b>{quota.month_label}</b>{' '}
              breakdown across experiments, base pretraining voyages, and post-training (decay, soup, RLVR).
            </p>

            <div className="govstats mt">
              <div className="govstat">
                <b>{fmtAud(quotaCapAud)}</b>
                <span>monthly {quota.role_label} credit (AUD)</span>
              </div>
              <div className="govstat">
                <b>{fmtAud(spentAud)}</b>
                <span>spent in {quota.month_label} ({utilPct.toFixed(1)}%)</span>
              </div>
              <div className="govstat">
                <b style={{ color: 'var(--good)' }}>{fmtAud(remAud)}</b>
                <span>credit remaining (AUD)</span>
              </div>
              <div className="govstat">
                <b>{quota.runs.length}</b>
                <span>your GPU hires this month</span>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <div
                style={{
                  display: 'flex',
                  height: 12,
                  borderRadius: 999,
                  overflow: 'hidden',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid var(--line)',
                }}
                aria-label={`Monthly quota usage: ${utilPct.toFixed(1)}%`}
              >
                {expAud > 0 ? (
                  <div
                    title={`Experiments: ${fmtAud(expAud)}`}
                    style={{ width: `${Math.max(0.8, pctOf(expAud))}%`, background: '#d4a656' }}
                  />
                ) : null}
                {preAud > 0 ? (
                  <div
                    title={`Pretraining: ${fmtAud(preAud)}`}
                    style={{ width: `${Math.max(0.8, pctOf(preAud))}%`, background: '#6ea8fe' }}
                  />
                ) : null}
                {postAud > 0 ? (
                  <div
                    title={`Post-Training: ${fmtAud(postAud)}`}
                    style={{ width: `${Math.max(0.8, pctOf(postAud))}%`, background: '#5ac48a' }}
                  />
                ) : null}
              </div>

              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 10, fontSize: '0.84rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: '#d4a656', display: 'inline-block' }} />
                  Experiments: <b>{fmtAud(expAud)}</b>
                  <span className="note">({quota.by_category.experiments?.hires ?? 0} hires)</span>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: '#6ea8fe', display: 'inline-block' }} />
                  Pretraining: <b>{fmtAud(preAud)}</b>
                  <span className="note">({quota.by_category.pretraining?.hires ?? 0} hires)</span>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: '#5ac48a', display: 'inline-block' }} />
                  Post-Training: <b>{fmtAud(postAud)}</b>
                  <span className="note">({quota.by_category.posttraining?.hires ?? 0} hires)</span>
                </span>
              </div>
            </div>

            <div style={{ overflowX: 'auto', marginTop: 18 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--line)', textAlign: 'left', color: 'var(--muted)' }}>
                    <th style={{ padding: '8px 10px 8px 0' }}>Model Size</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>Experiments</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>Pretraining</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>Post-Training</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>Total (AUD)</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>GPU Hours</th>
                    <th style={{ padding: '8px 0 8px 10px', textAlign: 'right' }}>% of Quota</th>
                  </tr>
                </thead>
                <tbody>
                  {quota.by_size.map((row) => {
                    const rExp = row.experiments_aud ?? row.experiments_usd * fx;
                    const rPre = row.pretraining_aud ?? row.pretraining_usd * fx;
                    const rPost = row.posttraining_aud ?? row.posttraining_usd * fx;
                    const rTot = row.total_aud ?? row.total_usd * fx;
                    return (
                      <tr key={row.size_key} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        <td style={{ padding: '9px 10px 9px 0', fontWeight: 600 }}>{row.label}</td>
                        <td style={{ padding: '9px 10px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                          {fmtAud(rExp)}
                        </td>
                        <td style={{ padding: '9px 10px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                          {fmtAud(rPre)}
                        </td>
                        <td style={{ padding: '9px 10px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                          {fmtAud(rPost)}
                        </td>
                        <td style={{ padding: '9px 10px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                          {fmtAud(rTot)}
                        </td>
                        <td style={{ padding: '9px 10px', textAlign: 'right', color: 'var(--muted)', fontVariantNumeric: 'tabular-nums' }}>
                          {fmtHours(row.hours)}
                        </td>
                        <td style={{ padding: '9px 0 9px 10px', textAlign: 'right', color: 'var(--muted)', fontVariantNumeric: 'tabular-nums' }}>
                          {quotaCapAud > 0 ? `${((rTot / quotaCapAud) * 100).toFixed(1)}%` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr style={{ borderTop: '1px solid var(--line)', fontWeight: 700 }}>
                    <td style={{ padding: '9px 10px 4px 0' }}>Total ({quota.month_label})</td>
                    <td style={{ padding: '9px 10px 4px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fmtAud(expAud)}</td>
                    <td style={{ padding: '9px 10px 4px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fmtAud(preAud)}</td>
                    <td style={{ padding: '9px 10px 4px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fmtAud(postAud)}</td>
                    <td style={{ padding: '9px 10px 4px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fmtAud(spentAud)}</td>
                    <td style={{ padding: '9px 10px 4px', textAlign: 'right', color: 'var(--muted)', fontVariantNumeric: 'tabular-nums' }}>
                      {fmtHours(quota.by_size.reduce((acc, r) => acc + r.hours, 0))}
                    </td>
                    <td style={{ padding: '9px 0 4px 10px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {utilPct.toFixed(1)}%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {quota.runs.length > 0 ? (
              <details style={{ marginTop: 16 }}>
                <summary style={{ cursor: 'pointer', color: 'var(--accent)', fontSize: '0.88rem' }}>
                  View {quota.runs.length} individual GPU hires for {quota.username} in {quota.month_label}
                </summary>
                <div style={{ overflowX: 'auto', marginTop: 10 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--line)', textAlign: 'left', color: 'var(--muted)' }}>
                        <th style={{ padding: '6px 8px 6px 0' }}>Run</th>
                        <th style={{ padding: '6px 8px' }}>Size</th>
                        <th style={{ padding: '6px 8px' }}>Type</th>
                        <th style={{ padding: '6px 8px' }}>Host</th>
                        <th style={{ padding: '6px 8px' }}>GPU</th>
                        <th style={{ padding: '6px 8px', textAlign: 'right' }}>Hours</th>
                        <th style={{ padding: '6px 8px', textAlign: 'right' }}>Cost (AUD)</th>
                        <th style={{ padding: '6px 0 6px 8px' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {quota.runs.slice(0, 40).map((run) => (
                        <tr key={`${run.instance}-${run.started}`} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <td style={{ padding: '6px 8px 6px 0', fontFamily: 'var(--mono)' }}>{run.name}</td>
                          <td style={{ padding: '6px 8px' }}>{run.size_key.toUpperCase()}</td>
                          <td style={{ padding: '6px 8px' }}>
                            <span className={pillCls(CAT_TONE[run.category] ?? 'muted')}>
                              {CAT_LABEL[run.category] ?? run.category}
                            </span>
                          </td>
                          <td style={{ padding: '6px 8px' }}>
                            <span className={pillCls(run.provider === 'au-dc' ? 'good' : 'muted')}>
                              {run.provider === 'au-dc' ? 'AU Sovereign' : run.provider}
                            </span>
                          </td>
                          <td style={{ padding: '6px 8px', color: 'var(--muted)' }}>{run.gpu}</td>
                          <td style={{ padding: '6px 8px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                            {fmtHours(run.hours)}
                          </td>
                          <td style={{ padding: '6px 8px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
                            {fmtAud(run.cost_aud ?? run.cost_usd * fx)}
                          </td>
                          <td style={{ padding: '6px 0 6px 8px', color: run.status === 'out now' ? 'var(--good)' : 'var(--muted)' }}>
                            {run.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            ) : (
              <p className="note mt">No GPU hires recorded on your account in {quota.month_label} yet.</p>
            )}
          </>
        ) : null}
      </section>

      <section className={cardCls(false, 'panel')}>
        <h2>Hosted training defaults <span className="note">every Nothing Up model trains on our managed backend</span></h2>
        <p className="s">
          Configure defaults for new Nothing Up models you train through our backend. Weights, checkpoints, and
          evaluation receipts are managed server-side — no local GPU or codebase setup required.
        </p>

        <div style={{ display: 'grid', gap: 12, marginTop: 14, maxWidth: 460 }}>
          <label style={{ display: 'grid', gap: 4 }}>
            <span className="s">Default model size</span>
            <Select
              value={prefs.size}
              onChange={(e) => update('size', e.target.value as TrainingPrefs['size'])}
              style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 9px', font: 'inherit' }}
            >
              <option value="9m">Small · 7M / 9M (fast experiments &amp; browser-ready)</option>
              <option value="70m">Medium · 70M (balanced quality &amp; cost)</option>
              <option value="500m">Large · 500M (highest capability · gated)</option>
            </Select>
          </label>

          <label style={{ display: 'grid', gap: 4 }}>
            <span className="s">Training corpus policy</span>
            <Select
              value={prefs.corpus}
              onChange={(e) => update('corpus', e.target.value as TrainingPrefs['corpus'])}
              style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 9px', font: 'inherit' }}
            >
              <option value="public-domain">Nothing Up verified public-domain library only</option>
              <option value="public-domain-plus-private">Public-domain library + your private shelves</option>
            </Select>
          </label>

          <label style={{ display: 'grid', gap: 4 }}>
            <span className="s">Per-run compute cap (AUD)</span>
            <input
              type="number"
              min={1}
              max={750}
              value={prefs.spendCapUsd}
              onChange={(e) => update('spendCapUsd', Math.max(1, Number(e.target.value) || 1))}
              style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 9px', font: 'inherit', maxWidth: 140 }}
            />
          </label>

          {saved ? <span className="s" style={{ color: 'var(--good)' }}>Defaults saved.</span> : null}
        </div>
      </section>

      <section className={cardCls(false, 'panel')}>
        <h2>Account Quotas <span className="note">managed backend limits for your role</span></h2>
        <div className="govstats">
          <div className="govstat"><b>{fmtAud(quotaCapAud)}/mo</b><span>{quota?.role_label ?? login?.role_label ?? 'Account'} training credit (AUD)</span></div>
          <div className="govstat"><b>25 GB</b><span>checkpoint storage quota</span></div>
          <div className="govstat"><b>{sponsor ? sponsor.partner_name : 'Australian Sovereign'}</b><span>{sponsor ? `${sponsor.city}, ${sponsor.country}` : 'managed GPU pool'}</span></div>
        </div>
      </section>
    </div>
  );
}

const CREDIT_PACKS = [
  { usd: 15, aud: 25, label: 'Starter Pack', note: 'Covers Edge 70M fine-tunes & vertical teacher runs' },
  { usd: 50, aud: 75, label: 'Builder Pack', note: 'Covers multiple fine-tunes or Mobile 300M fitouts' },
  { usd: 125, aud: 195, label: 'From-Scratch Edge Pack', note: 'Covers a full 80B 3-stage Edge 70M pretrain + teaching legs' },
  { usd: 250, aud: 390, label: 'Express Fleet Pack', note: 'Covers multi-H100 express runs & multiple verticals' },
] as const;

function BillingTab() {
  const login = useLogin();
  const [quota, setQuota] = useState<TrainingQuotaReport | null>(null);
  const [selectedPack, setSelectedPack] = useState<number>(125);
  const [requestedPack, setRequestedPack] = useState<number | null>(null);

  useEffect(() => {
    const raw = Number(new URLSearchParams(window.location.search).get('topup') || 0);
    if (raw > 0) {
      const fit = CREDIT_PACKS.find((p) => p.usd >= raw) ?? CREDIT_PACKS[CREDIT_PACKS.length - 1];
      setSelectedPack(fit.usd);
    }
  }, []);

  useEffect(() => {
    if (!login?.logged_in) {
      setQuota(null);
      return;
    }
    let live = true;
    fetch('/api/settings/training_quota', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<TrainingQuotaReport>) : null))
      .then((d) => {
        if (live && d) setQuota(d);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [login?.logged_in]);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section className={cardCls(false, 'panel')}>
        <h2>Usage &amp; Training Credits <span className="note">metered GPU training &amp; vertical teaching runs</span></h2>
        <p className="s">
          Every run on the Bench or Factory draws from your training credit balance at the exact tier quote you select
          (Economy Spot, Balanced, or Express NVLink). Cached vertical teaching legs in the Library are always $0.00.
        </p>

        {!login ? (
          <div className={emptyCls()}>Checking sign-in status…</div>
        ) : !login.logged_in ? (
          <div className="mt">
            <LoginForm what="your training credit balance and credit top-ups" />
          </div>
        ) : (
          <div className="govstats mt">
            <div className="govstat">
              <b style={{ color: 'var(--good)' }}>
                {fmtAud(quota?.remaining_aud ?? (quota?.remaining_usd ?? 0) * (quota?.usd_to_aud ?? 1.55))}
              </b>
              <span>credits available (AUD)</span>
            </div>
            <div className="govstat">
              <b>{fmtAud(quota?.spent_aud ?? (quota?.spent_usd ?? 0) * (quota?.usd_to_aud ?? 1.55))}</b>
              <span>spent this month (AUD)</span>
            </div>
            <div className="govstat">
              <b>{quota?.runs?.length ?? 0}</b>
              <span>your GPU hires this month</span>
            </div>
          </div>
        )}
      </section>

      <section className={cardCls(false, 'panel')}>
        <h2>Australian University Founders &amp; Data Centres</h2>
        <p className="s">
          Student startup teams at Australian universities receive <b>A$500/mo in sovereign GPU credits (0% equity)</b>{' '}
          under Cohort 1. Australian-owned data centres can sponsor Cohort 1 via pooled AUD credits or off-peak GPU racks.
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 10 }}>
          <a href="/universities" className={btnCls('outline')} style={{ textDecoration: 'none' }}>
            University Founders &amp; Course Workshops →
          </a>
          <a href="/partners/compute" className={btnCls('outline')} style={{ textDecoration: 'none' }}>
            Sovereign Compute Partners (AU DCs) →
          </a>
        </div>
      </section>

      <section className={cardCls(false, 'panel')}>
        <h2>Buy Training Credits (AUD) <span className="note">compute + 10% non-profit margin · billed in AUD</span></h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 12,
            marginTop: 12,
          }}
        >
          {CREDIT_PACKS.map((p) => {
            const active = selectedPack === p.usd;
            return (
              <button
                key={p.usd}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedPack(p.usd);
                  setRequestedPack(null);
                }}
                style={{
                  textAlign: 'left',
                  padding: '13px 15px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  background: active ? 'rgba(201, 162, 74, 0.1)' : 'var(--bg)',
                  border: active ? '1px solid #c9a24a' : '1px solid var(--line)',
                  color: 'inherit',
                  font: 'inherit',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <b style={{ fontSize: '1.15rem' }}>A${p.aud}</b>
                  <span className="s">{p.label}</span>
                </div>
                <div className="s" style={{ opacity: 0.7, fontSize: '0.78rem' }}>({fmtUsd(p.usd)} compute value)</div>
                <p className="s" style={{ margin: '6px 0 0', opacity: 0.85 }}>{p.note}</p>
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginTop: 16 }}>
          <button
            type="button"
            className={btnCls('default')}
            onClick={() => setRequestedPack(selectedPack)}
          >
            Purchase A${CREDIT_PACKS.find((p) => p.usd === selectedPack)?.aud ?? selectedPack} in credits
          </button>
          <a href="/factory/scratch?mode=simple" style={{ color: 'var(--accent)', fontSize: '0.88rem' }}>
            ← Back to the Bench
          </a>
        </div>
        {requestedPack !== null && (
          <p className="s mt" style={{ color: 'var(--good)' }}>
            Checkout for the <b>A${CREDIT_PACKS.find((p) => p.usd === requestedPack)?.aud ?? requestedPack} AUD</b> credit
            pack is queued on your account — Stripe Australia self-serve checkout unlocks alongside public hosted launch.
          </p>
        )}
      </section>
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
    if (routePath() !== hrefOf(v)) history.pushState(null, '', hrefOf(v));
  };

  return (
    <div {...sectionProps('settings')}>
      <h1>
        Settings{' '}
        <span className="q">
          manage your passkeys, hosted Nothing Up model training defaults, usage, exports, and browser models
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

      {view === 'account' ? <AccountTab /> : null}
      {view === 'training' ? <TrainingTab /> : null}
      {view === 'billing' ? <BillingTab /> : null}
      {view === 'models' ? <ModelsTab /> : null}
      {view === 'browser' ? <BrowserModels /> : null}

      {isLocal && login?.logged_in ? (
        <p className="note mt" style={{ paddingTop: 12, borderTop: '1px solid var(--line)' }}>
          Local operator? <a href="/admin/settings" style={{ color: 'var(--accent)' }}>Open operator infrastructure console →</a>
        </p>
      ) : null}
    </div>
  );
}

export default withErrorBoundary(UserSettings, 'UserSettings');
