// Reusable zero-tracking launch conversion & community capture bar:
//   1) Single-field release-alert signup persisted directly in Nothing Up's Azure Postgres
//      (`POST /api/public/release-alerts`, table `metasystem.s4_release_alerts`) with confirmation
//      email from `@nothingup.org` and 1-click unsubscribe.
//   2) One-click copy for the Factory CLI/TUI installer (`curl -fsSL https://nothingup.org/install.sh | sh`)
//   3) High-visibility links to Discord, GitHub, and Hugging Face
import { useState, type FormEvent } from 'react';
import { Check, Copy, ExternalLink, Mail, Terminal } from 'lucide-react';
import { DISCORD_URL } from '@/lib/links';
import '@/styles/launch-capture.css';

export interface LaunchCaptureBarProps {
  /** Compact variant for the homepage footer strip; full variant for /try and BoutChronicle. */
  compact?: boolean;
  /** Source tag recorded with release-alert submissions (e.g. 'home', 'try', 'bout-liquid-ai'). */
  source?: string;
}

const INSTALL_CMD = 'curl -fsSL https://nothingup.org/install.sh | sh';
const SUBSCRIBE_ENDPOINT = (import.meta.env.PUBLIC_SUBSCRIBE_URL || '/api/public/release-alerts').trim();

export default function LaunchCaptureBar({ compact = false, source = 'site' }: LaunchCaptureBarProps) {
  const [email, setEmail] = useState('');
  const [botField, setBotField] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const onCopyInstall = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_CMD);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setStatus('error');
      setMessage('Enter a valid email address.');
      return;
    }
    setStatus('submitting');
    setMessage('');
    try {
      const res = await fetch(SUBSCRIBE_ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: cleaned, source, bot_field: botField }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        already_subscribed?: boolean;
        confirm_sent?: boolean;
        error?: string;
      };
      if (!res.ok || payload.ok === false) {
        throw new Error(payload.error || `HTTP ${res.status}`);
      }
      setStatus('done');
      setEmail('');
      setMessage(
        payload.already_subscribed
          ? 'You’re already on the list — we’ll send one plain email when Hargrave ships or a new benchmark duel lands.'
          : payload.confirm_sent
            ? 'Subscribed — check your inbox for a confirmation from nothingup.org.'
            : 'You’re on the list — one plain email when Hargrave ships or a new benchmark duel lands.',
      );
    } catch (err) {
      setStatus('error');
      const detail = err instanceof Error && err.message && !/^HTTP \d+$/.test(err.message) ? ` (${err.message})` : '';
      setMessage(`Could not save your signup right now${detail} — email justin@nothingup.org or join Discord.`);
    }
  };

  return (
    <aside
      className={`lcb-wrap bay${compact ? ' is-compact' : ''}`}
      aria-label="Follow releases and run the open Factory"
    >
      <div className="lcb-col lcb-alert">
        <div className="lcb-kicker">
          <Mail size={13} aria-hidden="true" />
          <span>Release Notes · No Trackers, No Noise</span>
        </div>
        <p className="lcb-lead">
          {compact
            ? 'One plain email when Hargrave ships or a new benchmark duel lands. Nothing else.'
            : 'One plain email when Hargrave ships, a new model passport is published, or a new benchmark duel lands. Nothing else.'}
        </p>
        <form className="lcb-form" onSubmit={onSubmit} noValidate>
          <input
            type="text"
            name="bot_field"
            value={botField}
            onChange={(e) => setBotField(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
          />
          <label className="sr-only" htmlFor={`lcb-email-${source}`}>
            Email address for Nothing Up release alerts
          </label>
          <input
            id={`lcb-email-${source}`}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@domain.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={status === 'submitting' || status === 'done'}
            className="lcb-input"
            required
          />
          <button
            type="submit"
            className="lcb-btn primary"
            disabled={status === 'submitting' || status === 'done'}
          >
            {status === 'done' ? 'Subscribed' : status === 'submitting' ? 'Saving…' : 'Notify me'}
          </button>
        </form>
        {message ? (
          <p className={`lcb-msg is-${status}`} role="status">
            {message}
          </p>
        ) : null}
      </div>

      <div className="lcb-col lcb-cli">
        <div className="lcb-kicker">
          <Terminal size={13} aria-hidden="true" />
          <span>Run the Open Factory for $0 · Apache-2.0</span>
        </div>
        <div className="lcb-cmd-row">
          <code className="lcb-cmd">{INSTALL_CMD}</code>
          <button
            type="button"
            className="lcb-btn"
            onClick={onCopyInstall}
            aria-label="Copy Factory install command"
          >
            {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
        <div className="lcb-links">
          <a className="lcb-link" href={DISCORD_URL} target="_blank" rel="noopener noreferrer">
            Join Discord <ExternalLink size={12} aria-hidden="true" />
          </a>
          <a
            className="lcb-link"
            href="https://github.com/Nothing-up/engine"
            target="_blank"
            rel="noopener noreferrer"
          >
            Star on GitHub <ExternalLink size={12} aria-hidden="true" />
          </a>
          <a
            className="lcb-link"
            href="https://huggingface.co/nothing-up"
            target="_blank"
            rel="noopener noreferrer"
          >
            Hugging Face <ExternalLink size={12} aria-hidden="true" />
          </a>
          <a className="lcb-link" href="/factory">
            Open Factory →
          </a>
        </div>
      </div>
    </aside>
  );
}
