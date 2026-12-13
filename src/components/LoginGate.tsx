// What only a logged-in browser sees (lib/login.ts): the expeditions and the Liberty Machine. Logged out, the page shows
// the passkey login card in their place; until the server has said who is logged in, it shows nothing, so a private page
// never flashes up first.

import { useState, type ReactNode } from 'react';
import { logInWithPasskey, setupFirstPasskey, signUpWithPasskey, useLogin } from '@/lib/login';
import { passkeySupported } from '@/lib/passkey';
import { Tabs, TabsList, TabsTab } from '@ui-sdk/react/tabs';

const muted = { color: 'var(--muted)' } as const;
const inputStyle = {
  width: '100%',
  background: 'var(--bg)',
  color: 'inherit',
  border: '1px solid var(--line)',
  borderRadius: 6,
  padding: '7px 9px',
  font: 'inherit',
} as const;
const primaryBtnStyle = {
  background: 'var(--accent)',
  color: 'var(--card-ink)',
  border: 0,
  borderRadius: 6,
  padding: '9px 12px',
  font: 'inherit',
  fontWeight: 'var(--fw-semi)',
  cursor: 'pointer',
} as const;
const secondaryBtnStyle = {
  background: 'none',
  color: 'inherit',
  border: '1px solid var(--line)',
  borderRadius: 6,
  padding: '8px 12px',
  font: 'inherit',
  cursor: 'pointer',
} as const;

/** Passkey login and registration card (plus first-time setup when no passkeys exist yet). */
export function LoginForm({ what }: { what: string }) {
  const login = useLogin();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [label, setLabel] = useState('');
  const [err, setErr] = useState('');
  const [noPasskeyFound, setNoPasskeyFound] = useState(false);
  const [busy, setBusy] = useState(false);

  const supported = passkeySupported();
  const hasPasskey = Boolean(login?.has_passkey);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setErr('');
    setNoPasskeyFound(false);
  };

  const sendPasskey = async () => {
    setBusy(true);
    setErr('');
    setNoPasskeyFound(false);
    try {
      await logInWithPasskey();
    } catch (x) {
      const msg = String((x as Error)?.message ?? x);
      if (msg.includes('NotAllowedError')) {
        setNoPasskeyFound(true);
        setErr(
          'No matching passkey was found for this site in your browser or password manager (e.g. Bitwarden), or the prompt was cancelled.',
        );
      } else {
        setErr(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const createAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = username.trim().toLowerCase();
    if (!clean) {
      setErr('Choose a username first.');
      return;
    }
    setBusy(true);
    setErr('');
    setNoPasskeyFound(false);
    try {
      await signUpWithPasskey(clean, label.trim());
    } catch (x) {
      const msg = String((x as Error)?.message ?? x);
      setErr(
        msg.includes('NotAllowedError')
          ? 'Passkey creation was cancelled or this browser could not reach a passkey authenticator.'
          : msg,
      );
    } finally {
      setBusy(false);
    }
  };

  const createFirst = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await setupFirstPasskey(label.trim());
    } catch (x) {
      const msg = String((x as Error)?.message ?? x);
      setErr(
        msg.includes('NotAllowedError')
          ? 'Passkey creation was cancelled or this browser could not reach a passkey authenticator.'
          : msg,
      );
    } finally {
      setBusy(false);
    }
  };

  const heading = !hasPasskey ? 'Set up passkey' : mode === 'register' ? 'Register with passkey' : 'Log in';
  const subtitle = !hasPasskey
    ? `Create a passkey on this device to open ${what}.`
    : mode === 'register'
      ? `Create a new account with a passkey on this site to open ${what}.`
      : `to see ${what}.`;

  return (
    <section
      aria-label={heading}
      className="bay pad"
      style={{
        maxWidth: 400, margin: '48px auto', display: 'grid', gap: 12, fontSize: 'var(--fs-base)',
      }}
    >
      {hasPasskey && supported ? (
        // ui-sdk's Tabs (10 December): the arrow keys move between the two, and the console's model can pick one
        <Tabs value={mode} onValueChange={(v) => { if (v === 'login' || v === 'register') switchMode(v); }}>
        <TabsList
          aria-label="Account access"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 6,
            padding: 4,
            background: 'var(--bg)',
            border: '1px solid var(--line)',
            borderRadius: 8,
          }}
        >
          <TabsTab
            value="login"
            style={{
              background: mode === 'login' ? 'var(--accent)' : 'transparent',
              color: mode === 'login' ? 'var(--card-ink)' : 'inherit',
              border: 0,
              borderRadius: 6,
              padding: '6px 10px',
              font: 'inherit',
              fontWeight: 'var(--fw-semi)',
              cursor: 'pointer',
            }}
          >
            Log in
          </TabsTab>
          <TabsTab
            value="register"
            style={{
              background: mode === 'register' ? 'var(--accent)' : 'transparent',
              color: mode === 'register' ? 'var(--card-ink)' : 'inherit',
              border: 0,
              borderRadius: 6,
              padding: '6px 10px',
              font: 'inherit',
              fontWeight: 'var(--fw-semi)',
              cursor: 'pointer',
            }}
          >
            Register
          </TabsTab>
        </TabsList>
        </Tabs>
      ) : null}

      <b style={{ fontSize: 'var(--fs-lg)' }}>{heading}</b>
      <span style={muted}>{subtitle}</span>

      {!supported ? (
        <span style={muted}>Passkeys are not supported in this browser.</span>
      ) : !hasPasskey ? (
        <form onSubmit={createFirst} style={{ display: 'grid', gap: 10 }}>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ ...muted, fontSize: 'var(--fs-sm)' }}>Device label (optional)</span>
            <input
              type="text"
              placeholder="e.g. MacBook Pro"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={80}
              style={inputStyle}
            />
          </label>
          <button type="submit" disabled={busy} style={primaryBtnStyle}>
            {busy ? 'Waiting for passkey…' : 'Create passkey'}
          </button>
        </form>
      ) : mode === 'login' ? (
        <div style={{ display: 'grid', gap: 10 }}>
          <button
            type="button"
            disabled={busy}
            onClick={() => void sendPasskey()}
            style={primaryBtnStyle}
          >
            {busy ? 'Waiting for passkey…' : 'Log in with passkey'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => switchMode('register')}
            style={secondaryBtnStyle}
          >
            New here? Create a passkey account
          </button>
        </div>
      ) : (
        <form onSubmit={createAccount} style={{ display: 'grid', gap: 10 }}>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ ...muted, fontSize: 'var(--fs-sm)' }}>Username</span>
            <input
              type="text"
              required
              autoComplete="username webauthn"
              placeholder="e.g. alex"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={2}
              maxLength={32}
              style={inputStyle}
            />
            <span style={{ ...muted, fontSize: 'var(--fs-xs)' }}>
              2–32 characters: lowercase letters, numbers, hyphens, or underscores.
            </span>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ ...muted, fontSize: 'var(--fs-sm)' }}>Device or manager label (optional)</span>
            <input
              type="text"
              placeholder="e.g. Bitwarden · MacBook Pro"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={80}
              style={inputStyle}
            />
          </label>
          <button type="submit" disabled={busy} style={primaryBtnStyle}>
            {busy ? 'Waiting for passkey…' : 'Create passkey & register'}
          </button>
          <span style={{ ...muted, fontSize: 'var(--fs-xs)' }}>
            Already have an account on another domain (e.g. localhost)? Use a one-time enrollment link to add a passkey for this domain without creating a second account.
          </span>
        </form>
      )}

      {err ? (
        <div role="alert" style={{ display: 'grid', gap: 8, color: 'var(--bad)', fontSize: 'var(--fs-md)' }}>
          <span>{err}</span>
          {noPasskeyFound && mode === 'login' ? (
            <button
              type="button"
              onClick={() => switchMode('register')}
              style={{ ...primaryBtnStyle, justifySelf: 'start', padding: '7px 11px', fontSize: 'var(--fs-sm)' }}
            >
              Create a new passkey to register →
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/** Its children for a logged-in browser, the login card for anyone else. */
export default function LoginGate({ what, children }: { what: string; children: ReactNode }) {
  const login = useLogin();
  if (!login) return null;
  return login.logged_in ? <>{children}</> : <LoginForm what={what} />;
}
