// The faction dossier (16 November): the popout's deck. Overview is Contact's reading plus the country note;
// Legal is the existing legal pyramid; the other five cards are readings of the houses the Reach already holds
// — their commercial shape, disclosed money, category mix, academic share and average footprint. They are
// deliberately the same categories for every country, so a card can be compared across factions.

import { useMemo, useState } from 'react';
import { TabNav } from '../TabNav';
import { useReach } from '@/lib/reach';
import FactionLegal from './FactionLegal';
import '@/styles/faction-deck.css';

export interface DeckHouse {
  key: string; name: string; short?: string; country: string; category: string; kind: string; focus: string;
  open: boolean; models_read?: number; readings?: number; flagship?: string[];
  funding?: { government?: number; private?: number; kind?: string; rounds?: { date?: string; round?: string; amount?: string }[] };
}
interface Contact { name: string; admired: string; concern: string }

const FOCUS: [string, string][] = [
  ['frontier', 'Frontier'],
  ['open fleet', 'Open fleet'],
  ['enterprise', 'Enterprise'],
  ['agents', 'Agents'],
  ['research', 'Research'],
];

const usd = (n: number): string => n >= 1e9 ? `$${(n / 1e9).toFixed(n >= 1e10 ? 0 : 1)}B` : n >= 1e6 ? `$${Math.round(n / 1e6)}M` : `$${Math.round(n / 1e3)}k`;
const parseUSD = (s: string | undefined): number => {
  const m = String(s || '').match(/\$\s*([\d.]+)\s*([BM])/i);
  return m ? Number(m[1]) * (m[2].toUpperCase() === 'B' ? 1e9 : 1e6) : 0;
};
const pct = (n: number, total: number): number => (total ? Math.round((100 * n) / total) : 0);
const COLOURS = ['var(--brass)', 'var(--sky-8)', 'var(--green-9)', 'var(--violet-1)', 'var(--brass-11)', 'var(--sky-4)', 'var(--sand-5)', 'var(--rust-8)'];
const avg = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

const CARD_META: { key: string; label: string; hint: string }[] = [
  { key: 'overview', label: 'Overview', hint: 'Contact and the country note' },
  { key: 'legal', label: 'Legal', hint: 'the pyramid' },
  { key: 'commercials', label: 'Commercials', hint: 'open, closed and funded' },
  { key: 'money', label: 'Market money', hint: 'disclosed rounds' },
  { key: 'categories', label: 'Categories', hint: 'the same five everywhere' },
  { key: 'academic', label: 'Academic', hint: 'research houses' },
  { key: 'scale', label: 'Average lab', hint: 'models, readings, flagships' },
];

export default function FactionDeck({ country, name, contact, houses, models }: {
  country: string; name: string; contact?: Contact; houses: DeckHouse[]; models: number;
}) {
  const [card, setCard] = useState('overview');
  const { data: reach } = useReach();
  const note = reach?.country_notes[country];
  const noteText = note && typeof note !== 'string' ? note : null;

  const stats = useMemo(() => {
    const open = houses.filter((h) => h.open).length;
    const closed = houses.length - open;
    const research = houses.filter((h) => h.category === 'research');
    const rounds = houses.flatMap((h) => (h.funding?.rounds || []).map((r) => ({ house: h.name, ...r, usd: parseUSD(r.amount) })));
    const withAmount = rounds.filter((r) => r.usd > 0).sort((a, b) => b.usd - a.usd);
    const money = withAmount.reduce((n, r) => n + r.usd, 0);
    const gov = houses.map((h) => h.funding?.government).filter((n): n is number => typeof n === 'number');
    const priv = houses.map((h) => h.funding?.private).filter((n): n is number => typeof n === 'number');
    const counts = FOCUS.map(([key, label]) => ({ key, label, n: houses.filter((h) => h.focus === key).length }));
    const other = houses.filter((h) => !FOCUS.some(([key]) => key === h.focus)).length;
    return {
      open, closed, research, withAmount, money,
      gov: gov.length ? Math.round(avg(gov)) : null,
      priv: priv.length ? Math.round(avg(priv)) : null,
      counts, other,
      avgReadings: avg(houses.map((h) => h.readings || 0)),
      avgFlags: avg(houses.map((h) => (h.flagship || []).length)),
      kinds: [...new Set(houses.map((h) => h.kind).filter(Boolean))],
    };
  }, [houses, models]);

  const content = (() => {
    if (card === 'legal') return <FactionLegal country={country} name={name} />;
    if (card === 'overview') {
      return (
        <div className="factdeckread">
          {contact ? (
            <>
              <p className="factionmodalname" title="the name a Culture ship might give this faction">{contact.name}</p>
              <p><b>Admired.</b> {contact.admired}</p>
              <p><b>Of concern.</b> {contact.concern}</p>
            </>
          ) : <p className="s">No Contact reading for {name} yet.</p>}
          {noteText?.paragraphs?.length ? <details className="factdecknote"><summary>The country note <span>{noteText.paragraphs.length} paragraphs</span></summary>{noteText.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</details> : null}
          {noteText?.sources?.length ? <p className="note">Sources: {noteText.sources.map((s, i) => <span key={s}>{i ? ' · ' : ''}<a href={s} target="_blank" rel="noreferrer">{s.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a></span>)}</p> : null}
        </div>
      );
    }
    if (card === 'commercials') {
      return (
        <div className="factdeckbody">
          <div className="factdeckstats">
            <div><b>{stats.open}</b><span>publish open weights</span></div>
            <div><b>{stats.closed}</b><span>keep them closed</span></div>
            <div><b>{stats.gov != null ? `${stats.gov}%` : '—'}</b><span>government, average of the rows that say</span></div>
            <div><b>{stats.priv != null ? `${stats.priv}%` : '—'}</b><span>private, same average</span></div>
          </div>
          <p>
            Of the {houses.length} houses the Reach holds here, <b>{stats.open}</b> publish open weights and <b>{stats.closed}</b> keep them
            closed. {stats.kinds.length ? <>Their kinds are <b>{stats.kinds.join(', ')}</b>. </> : null}
            {stats.gov != null ? <>Where a funding split is given, the average is <b>{stats.gov}% government / {stats.priv}% private</b>.</> : 'No funding split is given in these rows.'}
          </p>
          <p className="note">This is a reading of the Reach's houses, not the whole commercial life of {name}; the disclosed rounds are on the next card.</p>
        </div>
      );
    }
    if (card === 'money') {
      return (
        <div className="factdeckbody">
          <div className="factdeckstats">
            <div><b>{stats.money ? usd(stats.money) : '—'}</b><span>disclosed USD rounds</span></div>
            <div><b>{stats.withAmount.length}</b><span>rounds with an amount</span></div>
            <div><b>{houses.length}</b><span>houses in the Reach</span></div>
          </div>
          {stats.withAmount.length ? (
            <div className="scroll">
              <table data-nosort><thead><tr><th>house</th><th>round</th><th>when</th><th>amount</th></tr></thead><tbody>
                {stats.withAmount.slice(0, 8).map((r, i) => <tr key={`${r.house}-${i}`}><td>{r.house}</td><td>{r.round || 'round'}</td><td className="s">{r.date || '—'}</td><td className="num">{r.amount}</td></tr>)}
              </tbody></table>
            </div>
          ) : <p className="s">No disclosed USD amount is in these houses' rounds.</p>}
          <p className="note">
            <b>This is not the size of {name}'s AI market.</b> It is the disclosed USD capital in the rounds the Reach's own houses report — a floor with holes, not a census.
            {stats.withAmount.length ? '' : ' No house here reports a disclosed USD round; the capital is public, strategic, corporate or undisclosed, and the card shows that rather than inventing a market size.'}
          </p>
        </div>
      );
    }
    if (card === 'categories') {
      const total = stats.counts.reduce((n, c) => n + c.n, 0) + stats.other;
      return (
        <div className="factdeckbody">
          <div className="factdeckbar" role="img" aria-label={`category makeup: ${stats.counts.map((c) => `${c.label} ${c.n}`).join(', ')}`}>
            {stats.counts.map((c, i) => c.n ? <span key={c.key} style={{ width: `${pct(c.n, total)}%`, background: COLOURS[i % COLOURS.length] }} title={`${c.label}: ${c.n}`} /> : null)}
            {stats.other ? <span style={{ width: `${pct(stats.other, total)}%`, background: 'var(--line)' }} title={`Other: ${stats.other}`} /> : null}
          </div>
          <ul className="factdecklegend">
            {stats.counts.map((c, i) => <li key={c.key}><i style={{ background: COLOURS[i % COLOURS.length] }} /> {c.label} <b>{c.n}</b> <span>{pct(c.n, total)}%</span></li>)}
            {stats.other ? <li><i style={{ background: 'var(--line)' }} /> Other <b>{stats.other}</b> <span>{pct(stats.other, total)}%</span></li> : null}
          </ul>
          <p className="note">The same five categories are used for every faction: frontier, open fleet, enterprise, agents, research. Counts are the houses' focus in the Reach, not their revenue.</p>
        </div>
      );
    }
    if (card === 'academic') {
      return (
        <div className="factdeckbody">
          <div className="factdeckstats">
            <div><b>{stats.research.length}</b><span>research houses</span></div>
            <div><b>{houses.length ? pct(stats.research.length, houses.length) : 0}%</b><span>of the country's houses</span></div>
            <div><b>{models}</b><span>outside models read</span></div>
          </div>
          {stats.research.length ? (
            <ul className="factdecklist">
              {stats.research.map((h) => <li key={h.key}><b>{h.short || h.name}</b> <span>{h.kind}{h.focus ? ` · ${h.focus}` : ''}</span></li>)}
            </ul>
          ) : <p className="s">No research house of {name} is in the Reach yet.</p>}
          <p className="note">Research houses are universities, institutes, collectives, non-profits and national infrastructure — houses that publish rather than sell; a lab is a company, a state programme or a mission-driven model maker.</p>
        </div>
      );
    }
    return (
      <div className="factdeckbody">
        <div className="factdeckstats">
          <div><b>{houses.length}</b><span>houses counted</span></div>
          <div><b>{stats.avgReadings.toFixed(0)}</b><span>readings per house</span></div>
          <div><b>{stats.avgFlags.toFixed(1)}</b><span>flagships per house</span></div>
          <div><b>{stats.money ? usd(stats.money / houses.length) : '—'}</b><span>disclosed capital per house</span></div>
        </div>
        <p>
          The average house of {name} has <b>{stats.avgReadings.toFixed(0)}</b>{' '}
          readings and <b>{stats.avgFlags.toFixed(1)}</b> flagships. {houses.length} houses are counted here; research houses are included.
        </p>
        <p className="note">This is the Reach's coverage of a house, not headcount or valuation. A house with one flagship and no reading is small here until we read it.</p>
      </div>
    );
  })();

  return (
    <div className="factdeck">
      <TabNav
        level="sub"
        ariaLabel={`${name}: the faction cards`}
        items={CARD_META.map((c) => ({ key: c.key, label: c.label, title: c.hint, active: card === c.key, onClick: () => setCard(c.key), data: { 'aria-controls': `factdeck-${c.key}` } }))}
      />
      <div className="factdeckpanel" id={`factdeck-${card}`} role="tabpanel" aria-label={CARD_META.find((c) => c.key === card)?.label}>
        {content}
      </div>
    </div>
  );
}
