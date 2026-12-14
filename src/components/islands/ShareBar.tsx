// One stacked bar of shares with its key: what a ship reads by who wrote it, and the library's words by licence
// and by writer. When `onSelect` is passed, both the bar segments and legend items act as interactive filter toggles.

import '@/styles/cardledger.css';

export interface Share { key: string; name: string; value: number; title?: string }

const pct = (f: number): string => (f >= 0.001 ? `${(f * 100).toFixed(f >= 0.1 ? 0 : 1)}%` : '<0.1%');

export default function ShareBar({
  caption,
  parts,
  activeKey = null,
  onSelect,
}: {
  caption: string;
  parts: Share[];
  activeKey?: string | null;
  onSelect?: (key: string) => void;
}) {
  const shown = parts.filter((p) => p.value > 0);
  const total = shown.reduce((a, p) => a + p.value, 0);
  if (!total) return null;
  const interactive = typeof onSelect === 'function';
  return (
    <figure className={`pubshare${interactive ? ' interactive' : ''}`}>
      <figcaption className="s">
        {caption}
        {interactive ? <span className="pubhint"> · click to filter</span> : null}
      </figcaption>
      <div className="pubbar" role={interactive ? 'group' : 'img'} aria-label={shown.map((p) => `${p.name} ${pct(p.value / total)}`).join(', ')}>
        {shown.map((p, i) => {
          const isActive = activeKey === p.key;
          const isDim = !!activeKey && !isActive;
          const cls = `pubseg pubc${i % 7}${isActive ? ' active' : ''}${isDim ? ' dim' : ''}`;
          const label = p.value / total >= 0.08 ? <span>{pct(p.value / total)}</span> : null;
          if (interactive) {
            return (
              <button
                key={p.key}
                type="button"
                className={`${cls} pubseg-btn`}
                style={{ flexGrow: p.value }}
                title={`${p.title || p.name}: ${pct(p.value / total)} (click to filter)`}
                aria-pressed={isActive}
                aria-label={`Filter by ${p.name} (${pct(p.value / total)})`}
                onClick={() => onSelect(p.key)}
              >
                {label}
              </button>
            );
          }
          return (
            <span key={p.key} className={cls} style={{ flexGrow: p.value }} title={`${p.title || p.name}: ${pct(p.value / total)}`}>
              {label}
            </span>
          );
        })}
      </div>
      <ul className="pubkey">
        {shown.map((p, i) => {
          const isActive = activeKey === p.key;
          const isDim = !!activeKey && !isActive;
          if (interactive) {
            return (
              <li key={p.key}>
                <button
                  type="button"
                  className={`pubkey-btn${isActive ? ' active' : ''}${isDim ? ' dim' : ''}`}
                  title={p.title}
                  aria-pressed={isActive}
                  onClick={() => onSelect(p.key)}
                >
                  <i className={`pubc${i % 7}`} aria-hidden="true" />
                  <span>{p.name}</span>{' '}
                  <b>{pct(p.value / total)}</b>
                </button>
              </li>
            );
          }
          return (
            <li key={p.key} title={p.title}>
              <i className={`pubc${i % 7}`} aria-hidden="true" />{p.name} <b>{pct(p.value / total)}</b>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
