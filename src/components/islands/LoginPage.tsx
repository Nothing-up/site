// /login (13 November): the dashboard's login form on a page of its own, linked from Ends of Invention's page when the
// expeditions and the Liberty Machine are hidden. Logged in, it goes back to `?next=` (a path on this site only).

import { useEffect, useState } from 'react';
import { enrollPasskey, logOut, useLogin } from '@/lib/login';
import { passkeySupported } from '@/lib/passkey';
import PasskeyManager from '@/components/PasskeyManager';
import { LoginForm } from '../LoginGate';

const nextPath = (): string => {
  const n = new URLSearchParams(location.search).get('next') || '';
  return n.startsWith('/') && !n.startsWith('//') ? n : '/ends-of-invention';
};

const readEnrollToken = (): string => {
  if (typeof window === 'undefined') return '';
  return (new URLSearchParams(location.search).get('enroll') || '').trim();
};

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function EnrollCard({ token, onDone }: { token: string; onDone: () => void }) {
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
      if (!msg.includes('NotAllowedError')) setErr(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      aria-label="Set up passkey"
      style={{
        maxWidth: 380, margin: '48px auto', display: 'grid', gap: 12, fontSize: 'var(--fs-base)', padding: 18,
        background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 8,
      }}
    >
      <b style={{ fontSize: 'var(--fs-lg)' }}>Set up passkey</b>
      <span style={{ color: 'var(--muted)' }}>
        Register a passkey on this device to sign in without a password.
      </span>
      {supported ? (
        <>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-sm)' }}>Device label (optional)</span>
            <input
              type="text"
              placeholder="e.g. MacBook Pro"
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
      {err ? <span role="alert" style={{ color: 'var(--bad)', fontSize: 'var(--fs-sm)' }}>{err}</span> : null}
    </form>
  );
}

function LoginPage() {
  const login = useLogin();
  const [enrollToken, setEnrollToken] = useState(readEnrollToken);
  const fresh = login?.logged_in;
  useEffect(() => {
    if (fresh && new URLSearchParams(location.search).has('next')) location.replace(nextPath());
  }, [fresh]);
  if (!login) return null;
  if (!login.logged_in && enrollToken) {
    return <EnrollCard token={enrollToken} onDone={() => setEnrollToken('')} />;
  }
  if (!login.logged_in) return <LoginForm what="the expeditions and the Liberty Machine" />;
  return (
    <div style={{ maxWidth: 420, margin: '48px auto', display: 'grid', gap: 16, fontSize: 'var(--fs-base)' }}>
      <div style={{ display: 'grid', gap: 10 }}>
        <span>Logged in as <b>{login.username}</b>.</span>
        <a href={nextPath()} style={{ color: 'var(--accent)' }}>Back to the Factory →</a>
        <button type="button" onClick={() => void logOut()} style={{ justifySelf: 'start', background: 'none', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 10px', font: 'inherit', cursor: 'pointer' }}>
          Log out
        </button>
      </div>
      <PasskeyManager />
    </div>
  );
}

export default withErrorBoundary(LoginPage, 'LoginPage');
