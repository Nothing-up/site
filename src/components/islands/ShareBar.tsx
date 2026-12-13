// One stacked bar of shares with its key (9 December, the Library audit): what a ship reads by who wrote it, and the
// library's words by licence and by writer. The look is the Sources tab's publisher bar (cardledger.css .pubbar).

import '@/styles/cardledger.css';

export interface Share { key: string; name: string; value: number; title?: string }

const pct = (f: number): string => (f >= 0.001 ? `${(f * 100).toFixed(f >= 0.1 ? 0 : 1)}%` : '<0.1%');

export default function ShareBar({ caption, parts }: { caption: string; parts: Share[] }) {
  const shown = parts.filter((p) => p.value > 0);
  const total = shown.reduce((a, p) => a + p.value, 0);
  if (!total) return null;
  return (
    <figure className="pubshare">
      <figcaption className="s">{caption}</figcaption>
      <div className="pubbar" role="img" aria-label={shown.map((p) => `${p.name} ${pct(p.value / total)}`).join(', ')}>
        {shown.map((p, i) => (
          <span key={p.key} className={`pubseg pubc${i % 7}`} style={{ flexGrow: p.value }} title={`${p.title || p.name}: ${pct(p.value / total)}`}>
            {p.value / total >= 0.08 ? <span>{pct(p.value / total)}</span> : null}
          </span>
        ))}
      </div>
      <ul className="pubkey">
        {shown.map((p, i) => <li key={p.key} title={p.title}><i className={`pubc${i % 7}`} aria-hidden="true" />{p.name} <b>{pct(p.value / total)}</b></li>)}
      </ul>
    </figure>
  );
}
