// The regulated and vertical market (16 November): the country estimates behind the fifth category on
// /orbitals/masaq/market. It is a reading, not a forecast: spend is a bottom-up estimate of what health,
// finance, legal and public-sector buyers will spend on AI in 2026, and the scores are the conditions a
// small model maker meets.
import '@/styles/regulated.css';
import { btnCls, cardCls, crumbCls, pillCls } from '@/lib/ui';
import { useDoc } from '@/lib/reach';

interface Country {
  code: string;
  name: string;
  spend: number;
  adoption: number;
  rules: number;
  access: number;
  data: number;
  local: number;
  note: string;
}
interface Metric { key: string; label: string; unit: string; note: string }
interface RegData {
  as_of: string;
  total_spend_usd_bn: number;
  mix: { key: string; label: string; share: number }[];
  weights: Record<string, number>;
  metrics: Metric[];
  sources: string[];
  countries: Country[];
}

/** The scores, computed from the fetched document (17 November: the data is a page document in Postgres). */
function score(d: RegData) {
  const WEIGHTS = d.weights;
  const MAX_SPEND = Math.max(...d.countries.map((c) => c.spend));
  const rows = d.countries
    .map((c) => {
      const share = (c.spend / d.total_spend_usd_bn) * 100;
      const opportunity =
        WEIGHTS.spend * (c.spend / MAX_SPEND) +
        WEIGHTS.adoption * (c.adoption / 100) +
        WEIGHTS.rules * (c.rules / 100) +
        WEIGHTS.access * (c.access / 100) +
        WEIGHTS.data * (c.data / 100) +
        WEIGHTS.local * (c.local / 100);
      return { ...c, share, opportunity: Math.round(opportunity * 10) / 10 };
    })
    .sort((a, b) => b.opportunity - a.opportunity);
  return { rows, total: Math.round(d.total_spend_usd_bn * 10) / 10 };
}

const LABEL: Record<string, string> = {
  spend: 'Spend',
  share: 'Share',
  adoption: 'Adoption',
  rules: 'Rules',
  access: 'Access',
  data: 'Data',
  local: 'Local',
  opportunity: 'Opportunity',
};

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function RegulatedMarket() {
  const { data: doc, error } = useDoc<RegData>('regulated-market');
  if (error) return <div className="section active"><p className="note">{error}</p></div>;
  if (!doc) return <div className="section active"><p className="note labnote">reading the regulated market…</p></div>;
  const D = doc;
  const { rows, total } = score(doc);
  return (
    <div className="section active" id="regulatedmarket">
      <h1>
        <a className={crumbCls('back')} href="/orbitals/masaq/market#model">← the market</a>{' '}
        The regulated and vertical market{' '}
        <span className="q">health, finance, legal and the public sector, across the 19 factions</span>
      </h1>

      <p className="reglead">
        A bottom-up estimate for 2026, as of {D.as_of}. It is not a vendor&apos;s TAM and not a forecast: it is a map of
        where the regulated buyers are, how much they are likely to spend, and what a small model maker meets when it
        tries to sell to them. The legal column borrows the same legal pyramid as the faction pages.
      </p>

      <div className="regstats">
        <div className="regstat"><b>${total.toFixed(1)}bn</b><span>regulated AI spend, 2026 estimate</span></div>
        <div className="regstat"><b>{rows.length}</b><span>factions on the map</span></div>
        <div className="regstat"><b>{rows[0].name}</b><span>highest opportunity reading</span></div>
        <div className="regstat"><b>{D.mix.map((m) => `${m.share}% ${m.label.toLowerCase()}`).join(' · ')}</b><span>the vertical mix</span></div>
      </div>

      <div className="regmix">
        {D.mix.map((m) => (
          <div key={m.key} className="regmixrow">
            <span>{m.label}</span>
            <span className="regmixbar"><i style={{ width: `${m.share}%` }} /></span>
            <b>{m.share}%</b>
          </div>
        ))}
      </div>

      <h2 className="band labgroup" id="the-estimates">
        The country estimates <span className="q">sorted by the opportunity reading; every metric is in the table</span>
      </h2>
      <div className="regtablewrap">
        <table className="regtable" data-nosort>
          <thead>
            <tr>
              <th>#</th>
              <th>Faction</th>
              <th className="num">Spend<br /><span>US$bn</span></th>
              <th className="num">Share<br /><span>%</span></th>
              <th className="num">Adoption</th>
              <th className="num">Rules</th>
              <th className="num">Access</th>
              <th className="num">Data</th>
              <th className="num">Local</th>
              <th className="num">Opportunity</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c, i) => (
              <tr key={c.code}>
                <td className="num regrank">{String(i + 1).padStart(2, '0')}</td>
                <td>
                  <span className="regname"><img className="flag" src={`/flags/${encodeURIComponent(c.code)}.svg`} alt="" loading="lazy" /> {c.name}</span>
                  <span className="regnote">{c.note}</span>
                </td>
                <td className="num">{c.spend.toFixed(1)}</td>
                <td className="num">{c.share.toFixed(1)}</td>
                <td className="num">{c.adoption}</td>
                <td className="num">{c.rules}</td>
                <td className="num">{c.access}</td>
                <td className="num">{c.data}</td>
                <td className="num">{c.local}</td>
                <td className="num">
                  <span className="regbar"><i style={{ width: `${c.opportunity}%` }} /></span>
                  <b>{c.opportunity.toFixed(1)}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <details className="regmethod">
        <summary>How the estimates are made <span>the weights, the limits and the sources</span></summary>
        <p>
          Spend is a bottom-up estimate: the size of each country&apos;s health, finance, legal and public-sector
          software and services markets, the share of those budgets moving to AI in 2026, and a correction for
          procurement and currency. It is calibrated to a global regulated-AI pool of about ${total.toFixed(1)}bn
          across these 19 countries; it is not a figure taken from one report.
        </p>
        <p>
          The scores are editorial readings from 0 to 100. <b>Adoption</b> asks how far regulated buyers have moved
          from pilots to production. <b>Rules</b> is the clarity and enforceability of the legal regime, with the
          legal pyramid as its spine. <b>Access</b> asks how open procurement and local partnerships are to a new
          vendor. <b>Data</b> is digitised health, financial, legal and public records and the rules for using them.
          <b>Local</b> is the domestic labs, startups and integrators that can build and support a model.
        </p>
        <p>
          The <b>opportunity</b> reading is a weighted composite: spend 35%, adoption 20%, rules 15%, access 15%,
          data 10%, local 5%. It says where a small maker can land, not what it will earn. A high rules score is not
          a compliment to a government: a clear but restrictive regime can be easier to sell into than a chaotic one.
        </p>
        <p className="regsources">
          Sources: {D.sources.map((s) => <a key={s} href={s} target="_blank" rel="noreferrer">{s.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a>)}. The
          numbers are ours; the method is public so it can be argued with.
        </p>
      </details>

      <div className={cardCls(false, 'panel regnext')}>
        <p>
          <b>Where the kernel fits.</b> Regulated buyers do not only buy capability; they buy a decision that survives
          review. That is the layer under all five market categories: provenance across the lifecycle and proof that
          the model running is the one on the record.
        </p>
        <div className="marketacts">
          <a className={btnCls('default')} href="/orbitals/masaq/market#model">Back to the five categories →</a>
          <a className={btnCls('outline')} href="/orbitals/masaq">The factions →</a>
          <a className={btnCls('outline')} href="/join#startup">The startup side →</a>
        </div>
      </div>
    </div>
  );
}

export default withErrorBoundary(RegulatedMarket, 'RegulatedMarket');
