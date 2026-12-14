// /login: unified sign-in page for builders/founders and invited data centre partners.
// Supports `?next=<path>`, `?invite=<token>` (DC org invite), and `?enroll=<token>` (legacy passkey enrollment).
// After first-time email sign-in without a passkey, offers a skippable 1-click passkey setup before continuing.

import { useEffect, useState } from 'react';
import {
  defaultLandingPath,
  enrollPasskey,
  isDataCentrePartner,
  logOut,
  registerPasskey,
  safeNextPath,
  useLogin,
  type LoginState,
} from '@/lib/login';
import { passkeySupported } from '@/lib/passkey';
import PasskeyManager from '@/components/PasskeyManager';
import { LoginForm } from '../LoginGate';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

const readParam = (key: string): string => {
  if (typeof window === 'undefined') return '';
  return (new URLSearchParams(location.search).get(key) || '').trim();
};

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
      className="bay pad"
      style={{
        maxWidth: 400, margin: '48px auto', display: 'grid', gap: 12, fontSize: 'var(--fs-base)',
      }}
    >
      <b style={{ fontSize: 'var(--fs-lg)' }}>Add a passkey on this device</b>
      <span style={{ color: 'var(--muted)' }}>
        Register a passkey to sign in with Touch ID, Face ID, Windows Hello, or a security key.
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
                border: '1px solid var(--line)', borderRadius: 6, padding: '8px 10px', font: 'inherit',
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

function PasskeyUpsellCard({ destination, onFinish }: { destination: string; onFinish: () => void }) {
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await registerPasskey(label.trim());
      onFinish();
    } catch (x) {
      const msg = String((x as Error)?.message ?? x);
      if (!msg.includes('NotAllowedError')) setErr(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={add}
      aria-label="Add passkey for faster sign-in"
      className="bay pad"
      style={{
        maxWidth: 420, margin: '48px auto', display: 'grid', gap: 12, fontSize: 'var(--fs-base)',
      }}
    >
      <b style={{ fontSize: 'var(--fs-lg)' }}>Add a passkey for faster sign-in?</b>
      <span style={{ color: 'var(--muted)' }}>
        You&apos;re signed in. Save a passkey on this device to skip email codes next time — you can always add or remove one in Settings.
      </span>
      <label style={{ display: 'grid', gap: 4 }}>
        <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-sm)' }}>Device label (optional)</span>
        <input
          type="text"
          placeholder="e.g. Work laptop"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={80}
          style={{
            width: '100%', background: 'var(--bg)', color: 'inherit',
            border: '1px solid var(--line)', borderRadius: 6, padding: '8px 10px', font: 'inherit',
          }}
        />
      </label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="submit"
          disabled={busy}
          style={{
            flex: 1, background: 'var(--accent)', color: 'var(--card-ink)', border: 0, borderRadius: 6,
            padding: '9px 12px', font: 'inherit', fontWeight: 'var(--fw-semi)', cursor: 'pointer',
          }}
        >
          {busy ? 'Waiting for passkey…' : 'Add passkey'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onFinish}
          style={{
            background: 'none', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6,
            padding: '9px 12px', font: 'inherit', cursor: 'pointer',
          }}
        >
          Skip for now →
        </button>
      </div>
      <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-xs)' }}>
        Next: <code>{destination}</code>
      </span>
      {err ? <span role="alert" style={{ color: 'var(--bad)', fontSize: 'var(--fs-sm)' }}>{err}</span> : null}
    </form>
  );
}

function LoginPage() {
  const login = useLogin();
  const [enrollToken, setEnrollToken] = useState(() => readParam('enroll'));
  const [inviteToken] = useState(() => readParam('invite'));
  const [offerPasskey, setOfferPasskey] = useState(false);

  const explicitNext = typeof window === 'undefined' ? null : safeNextPath(readParam('next'));
  const destination = defaultLandingPath(login, explicitNext);

  useEffect(() => {
    if (login?.logged_in && explicitNext && !offerPasskey) {
      location.replace(explicitNext);
    }
  }, [login?.logged_in, explicitNext, offerPasskey]);

  if (!login) return null;

  const handleSignedIn = (state: LoginState, via: 'email' | 'passkey') => {
    const dest = defaultLandingPath(state, explicitNext);
    if (via === 'email' && !state.has_passkey && passkeySupported()) {
      setOfferPasskey(true);
      return;
    }
    if (explicitNext || inviteToken) {
      location.replace(dest);
    }
  };

  if (login.logged_in && offerPasskey) {
    return (
      <PasskeyUpsellCard
        destination={destination}
        onFinish={() => {
          setOfferPasskey(false);
          location.replace(destination);
        }}
      />
    );
  }

  if (!login.logged_in && enrollToken) {
    return <EnrollCard token={enrollToken} onDone={() => setEnrollToken('')} />;
  }

  if (!login.logged_in) {
    return (
      <LoginForm
        what="The Factory, hosted inference, or your Compute Partner Portal"
        inviteToken={inviteToken || undefined}
        onSignedIn={handleSignedIn}
      />
    );
  }

  const partner = isDataCentrePartner(login);

  return (
    <div style={{ maxWidth: 460, margin: '48px auto', display: 'grid', gap: 16, fontSize: 'var(--fs-base)' }}>
      <section className="bay pad" style={{ display: 'grid', gap: 10 }}>
        <b style={{ fontSize: 'var(--fs-lg)' }}>Signed in</b>
        <span>
          Account: <b>{login.username || login.email}</b>
          {login.email && login.username && login.email !== login.username ? (
            <span style={{ color: 'var(--muted)' }}> ({login.email})</span>
          ) : null}
        </span>
        {login.orgs && login.orgs.length > 0 ? (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {login.orgs.map((o) => (
              <span
                key={o.id}
                style={{
                  fontSize: 'var(--fs-xs)',
                  padding: '2px 8px',
                  borderRadius: 999,
                  border: '1px solid var(--line)',
                  background: 'var(--bg)',
                }}
              >
                {o.name} · {o.role}
              </span>
            ))}
          </div>
        ) : null}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginTop: 4 }}>
          <a href="/factory" style={{ color: 'var(--accent)' }}>Open The Factory →</a>
          {partner ? (
            <a href="/partner" style={{ color: 'var(--accent)' }}>Compute Partner Portal →</a>
          ) : null}
          <a href="/settings" style={{ color: 'var(--accent)' }}>Settings &amp; API keys →</a>
        </div>
        <button
          type="button"
          onClick={() => void logOut()}
          style={{
            justifySelf: 'start', background: 'none', color: 'inherit', border: '1px solid var(--line)',
            borderRadius: 6, padding: '6px 10px', font: 'inherit', cursor: 'pointer', marginTop: 4,
          }}
        >
          Sign out
        </button>
      </section>
      <PasskeyManager />
    </div>
  );
}

export default withErrorBoundary(LoginPage, 'LoginPage');
