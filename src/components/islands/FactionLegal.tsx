// The legal pyramid (16 November): a simple, comparable reading of the binding force of a faction's AI law.
// It sits on every country page as its fourth tab. The rating is a tier, not a verdict on how free or how
// well governed a country is; the note and sources carry the argument.
import { useState } from 'react';
import '@/styles/legal.css';
import { emptyCls } from '@/lib/ui';
import { useDoc } from '@/lib/reach';

interface LegalEntry { tier: number; label: string; note: string; points: string[]; sources: string[] }

const TIERS: { tier: number; label: string; hint: string; width: number }[] = [
  { tier: 1, label: 'Binding AI law', hint: 'a horizontal AI act, or binding AI-specific rules, in force', width: 56 },
  { tier: 2, label: 'Sectoral law', hint: 'existing privacy, competition, platform or sectoral law reaches AI', width: 70 },
  { tier: 3, label: 'Voluntary framework', hint: 'guidelines, standards and testing, with no binding AI-specific law', width: 84 },
  { tier: 4, label: 'No framework', hint: 'no national AI law, policy or testing regime of consequence', width: 98 },
];

export default function FactionLegal({ country, name }: { country: string; name: string }) {
  // 17 November: the legal pyramid is a page document in Postgres (s4.documents), fetched not imported
  const { data: legal, error } = useDoc<Record<string, LegalEntry | string>>('faction-legal');
  const [show, setShow] = useState(false);
  if (error) return <div className={emptyCls()}>the legal reading could not be read: {error}</div>;
  if (!legal) return <div className={emptyCls()}>reading the legal footing…</div>;
  const row = legal[country];
  if (!row || typeof row === 'string') return <div className={emptyCls()}>no legal reading for {name} yet.</div>;
  const points = row.points || [];
  return (
    <section className="legalsheet" aria-labelledby="legaltitle">
      <div className="legalhead">
        <div>
          <span className="legalkicker">Legal rating</span>
          <h2 id="legaltitle">{name} <span className="legalverdict">Tier {row.tier} · {row.label}</span></h2>
        </div>
        <span className={`legaltier tier-${row.tier}`}>Tier {row.tier} / 4</span>
      </div>

      <div
        className="legalpyramidwrap"
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setShow(true); }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setShow(false); }}
      >
        <div
          className={`legalpyramid${show ? ' showing' : ''}`}
          role="group"
          tabIndex={0}
          aria-label={`${name} is at tier ${row.tier} of four: ${row.label}. Hover or focus for five points.`}
          aria-expanded={show}
          aria-describedby={show ? 'legalpoints' : undefined}
          onClick={() => setShow((v) => (window.matchMedia('(hover: hover)').matches ? true : !v))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShow((v) => !v); }
            if (e.key === 'Escape') setShow(false);
          }}
        >
          {TIERS.map((t) => (
            <div
              key={t.tier}
              className={`legalband tier-${t.tier}${t.tier === row.tier ? ' on' : ''}`}
              style={{ width: `${t.width}%` }}
            >
              <b>{t.tier}. {t.label}</b>
              <span>{t.hint}</span>
              {t.tier === row.tier ? <em>this faction</em> : null}
            </div>
          ))}
        </div>
        <span className="legalhint">Hover or tap the pyramid for the five points</span>
        {show && points.length ? (
          <div className="legalpoints" id="legalpoints" role="tooltip">
            <b>{name} · Tier {row.tier} · {row.label}</b>
            <ul>
              {points.map((point, i) => <li key={i}>{point}</li>)}
            </ul>
          </div>
        ) : null}
      </div>

      <p className="legalnote">{row.note}</p>

      <div className="legalsources">
        <span className="k">Sources</span>
        {row.sources.map((s) => (
          <a key={s} href={s} target="_blank" rel="noreferrer">{s.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a>
        ))}
      </div>

      <p className="legalcaveat">
        The pyramid reads <b>legal force</b>, not how well a law works, how independent its courts are, or how free its
        people are. A tier is a starting point for the country's note, not a substitute for it.
      </p>
    </section>
  );
}
