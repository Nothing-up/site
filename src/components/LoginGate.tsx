// Unified sign-in card and gate (lib/login.ts):
// One door for builders/founders and invited data centre partners:
//   1. Email + 6-digit verification code (works on any device, safe from corporate email link scanners, handles signup & org invites)
//   2. Passkey 1-click sign-in (WebAuthn)
//   No passwords, no Microsoft/Google/GitHub OAuth dependencies.

import { useEffect, useState, type ReactNode } from 'react';
import {
  logInWithPasskey,
  lookupInvite,
  requestEmailCode,
  setupFirstPasskey,
  useLogin,
  verifyEmailCode,
  type InvitePreview,
  type LoginState,
} from '@/lib/login';
import { passkeySupported } from '@/lib/passkey';

const muted = { color: 'var(--muted)' } as const;
const inputStyle = {
  width: '100%',
  background: 'var(--bg)',
  color: 'inherit',
  border: '1px solid var(--line)',
  borderRadius: 6,
  padding: '8px 10px',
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
const linkBtnStyle = {
  background: 'none',
  border: 0,
  padding: 0,
  color: 'var(--accent)',
  font: 'inherit',
  fontSize: 'var(--fs-sm)',
  cursor: 'pointer',
  textDecoration: 'underline',
} as const;

const defaultHandleFromEmail = (email: string): string =>
  email
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);

type Step = 'email' | 'code' | 'local-setup';

export function LoginForm({
  what,
  inviteToken,
  onSignedIn,
}: {
  what: string;
  inviteToken?: string;
  onSignedIn?: (state: LoginState, via: 'email' | 'passkey') => void;
}) {
  const login = useLogin();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [username, setUsername] = useState('');
  const [label, setLabel] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [invite, setInvite] = useState<InvitePreview | null>(null);
  const [inviteErr, setInviteErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [notice, setNotice] = useState('');

  const supported = passkeySupported();
  const showLocalBootstrap = Boolean(login && !login.configured && !login.has_passkey && supported && !inviteToken);

  useEffect(() => {
    if (!inviteToken) {
      setInvite(null);
      setInviteErr('');
      return;
    }
    let live = true;
    lookupInvite(inviteToken)
      .then((info) => {
        if (!live) return;
        setInvite(info);
        if (info.email) setEmail(info.email);
      })
      .catch((x) => {
        if (live) setInviteErr(String((x as Error)?.message ?? x));
      });
    return () => { live = false; };
  }, [inviteToken]);

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErr('Enter a valid work or personal email address.');
      return;
    }
    setBusy(true);
    setErr('');
    setNotice('');
    try {
      const res = await requestEmailCode(cleanEmail, { inviteToken: inviteToken || undefined });
      setIsNew(Boolean(res.is_new));
      if (res.is_new && !username) setUsername(defaultHandleFromEmail(cleanEmail));
      if (res.invite && !invite) {
        setInvite({ valid: true, email: cleanEmail, org_name: res.invite.org_name, org_id: res.invite.org_id, role: res.invite.role });
      }
      setStep('code');
      setNotice(`We sent a 6-digit code to ${cleanEmail}.`);
    } catch (x) {
      setErr(String((x as Error)?.message ?? x));
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.replace(/\s+/g, '').trim();
    if (cleanCode.length < 6) {
      setErr('Enter the 6-digit code from your email.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const state = await verifyEmailCode(email, cleanCode, {
        username: isNew ? username.trim() : undefined,
        inviteToken: inviteToken || undefined,
      });
      onSignedIn?.(state, 'email');
    } catch (x) {
      setErr(String((x as Error)?.message ?? x));
    } finally {
      setBusy(false);
    }
  };

  const sendPasskey = async () => {
    setBusy(true);
    setErr('');
    setNotice('');
    try {
      const state = await logInWithPasskey();
      onSignedIn?.(state, 'passkey');
    } catch (x) {
      const msg = String((x as Error)?.message ?? x);
      if (msg.includes('NotAllowedError')) {
        setErr(
          'No matching passkey was found on this device, or the prompt was cancelled. Sign in with your email code instead.',
        );
      } else {
        setErr(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const createFirst = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const state = await setupFirstPasskey(label.trim());
      onSignedIn?.(state, 'passkey');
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

  const heading =
    step === 'local-setup'
      ? 'Set up local operator passkey'
      : step === 'code'
        ? 'Check your email'
        : invite
          ? `Join ${invite.org_name}`
          : 'Sign in';

  const subtitle =
    step === 'local-setup'
      ? `Create a local operator passkey on this device to open ${what}.`
      : step === 'code'
        ? `Enter the 6-digit code sent to ${email.trim().toLowerCase()}.`
        : invite
          ? `You've been invited as ${invite.role}. Verify your work email with a 6-digit code to open your Compute Partner Portal.`
          : `to open ${what}.`;

  return (
    <section
      aria-label={heading}
      className="bay pad"
      style={{
        maxWidth: 420,
        margin: '48px auto',
        display: 'grid',
        gap: 12,
        fontSize: 'var(--fs-base)',
      }}
    >
      {invite ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '7px 10px',
            borderRadius: 6,
            background: 'var(--bg)',
            border: '1px solid var(--line)',
            fontSize: 'var(--fs-sm)',
          }}
        >
          <span>
            <b>{invite.org_name}</b> · Data Centre Partner
          </span>
          <span style={{ color: 'var(--accent)', fontWeight: 'var(--fw-semi)', textTransform: 'capitalize' }}>
            {invite.role}
          </span>
        </div>
      ) : null}

      {inviteErr ? (
        <div role="alert" style={{ color: 'var(--bad)', fontSize: 'var(--fs-sm)' }}>
          {inviteErr}
        </div>
      ) : null}

      <b style={{ fontSize: 'var(--fs-lg)' }}>{heading}</b>
      <span style={muted}>{subtitle}</span>

      {step === 'local-setup' ? (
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
          <button
            type="button"
            onClick={() => { setStep('email'); setErr(''); }}
            style={secondaryBtnStyle}
          >
            Back to sign in
          </button>
        </form>
      ) : step === 'code' ? (
        <form onSubmit={submitCode} style={{ display: 'grid', gap: 12 }}>
          <label style={{ display: 'grid', gap: 4 }}>
            <span style={{ ...muted, fontSize: 'var(--fs-sm)' }}>6-digit verification code</span>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              required
              maxLength={6}
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
              style={{ ...inputStyle, letterSpacing: '0.28em', fontSize: 'var(--fs-lg)', textAlign: 'center' }}
            />
          </label>

          {isNew ? (
            <label style={{ display: 'grid', gap: 4 }}>
              <span style={{ ...muted, fontSize: 'var(--fs-sm)' }}>Display name / handle (optional)</span>
              <input
                type="text"
                autoComplete="username"
                maxLength={32}
                placeholder="e.g. alex"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                style={inputStyle}
              />
              <span style={{ ...muted, fontSize: 'var(--fs-xs)' }}>
                New builder account — no billing or tax details needed until you buy credits.
              </span>
            </label>
          ) : null}

          <button type="submit" disabled={busy || code.length < 6} style={primaryBtnStyle}>
            {busy ? 'Verifying…' : 'Verify & sign in'}
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" disabled={busy} onClick={() => void sendCode()} style={linkBtnStyle}>
              Resend code
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => { setStep('email'); setCode(''); setErr(''); setNotice(''); }}
              style={linkBtnStyle}
            >
              Use a different email
            </button>
          </div>
        </form>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          <form onSubmit={sendCode} style={{ display: 'grid', gap: 10 }}>
            <label style={{ display: 'grid', gap: 4 }}>
              <span style={{ ...muted, fontSize: 'var(--fs-sm)' }}>
                {invite ? 'Work email' : 'Work or personal email'}
              </span>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="you@company.com.au"
                value={email}
                readOnly={Boolean(invite?.email)}
                onChange={(e) => setEmail(e.target.value)}
                style={inputStyle}
              />
            </label>
            <button type="submit" disabled={busy || !email.trim()} style={primaryBtnStyle}>
              {busy ? 'Sending code…' : 'Continue with email'}
            </button>
            <span style={{ ...muted, fontSize: 'var(--fs-xs)' }}>
              We&apos;ll send a 6-digit verification code — no password needed, and new builder accounts are created automatically.
            </span>
          </form>

          {supported && !invite ? (
            <>
              <div
                aria-hidden="true"
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto 1fr',
                  alignItems: 'center',
                  gap: 10,
                  color: 'var(--muted)',
                  fontSize: 'var(--fs-xs)',
                }}
              >
                <span style={{ height: 1, background: 'var(--line)' }} />
                <span>or</span>
                <span style={{ height: 1, background: 'var(--line)' }} />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void sendPasskey()}
                style={secondaryBtnStyle}
              >
                {busy ? 'Waiting for passkey…' : 'Sign in with passkey'}
              </button>
            </>
          ) : null}

          {showLocalBootstrap ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => { setStep('local-setup'); setErr(''); }}
              style={{ ...linkBtnStyle, justifySelf: 'start' }}
            >
              First time on this local server? Set up operator passkey →
            </button>
          ) : null}

          {!invite ? (
            <div
              style={{
                paddingTop: 10,
                borderTop: '1px solid var(--line)',
                fontSize: 'var(--fs-xs)',
                color: 'var(--muted)',
              }}
            >
              Operating a data centre?{' '}
              <a href="/partners/compute" style={{ color: 'var(--accent)' }}>
                Partner with us →
              </a>
            </div>
          ) : null}
        </div>
      )}

      {notice && !err ? (
        <div role="status" style={{ color: 'var(--good)', fontSize: 'var(--fs-sm)' }}>
          {notice}
        </div>
      ) : null}

      {err ? (
        <div role="alert" style={{ color: 'var(--bad)', fontSize: 'var(--fs-sm)' }}>
          {err}
        </div>
      ) : null}
    </section>
  );
}

/** Its children for a logged-in browser, the unified sign-in card for anyone else. */
export default function LoginGate({ what, children }: { what: string; children: ReactNode }) {
  const login = useLogin();
  if (!login) return null;
  return login.logged_in ? <>{children}</> : <LoginForm what={what} />;
}
