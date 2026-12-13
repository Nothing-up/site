// Interactive country lookup for /new-here (30 November): lets a newcomer pick any charted country
// and immediately see its AI compute, silicon role, model position, and clean-energy share, then jump
// straight to its full Masaq' Reach country page (or Risk Australia when Australia is selected).
import { useMemo, useState } from 'react';
import countryAi from '@/data/country-ai.json';
import countryNotes from '@/data/country-notes.json';
import { btnCls } from '@/lib/ui';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { Select } from '@/components/ui/select';

interface CountryFacet {
  chips: string;
  models: string;
  dc_gw: number;
  energy: Record<string, number>;
}

const FACETS = (countryAi as unknown as { countries: Record<string, CountryFacet> }).countries;
const NOTES = countryNotes as unknown as Record<string, { paragraphs?: string[] }>;

const CLEAN_SOURCES = new Set(['solar', 'wind', 'hydro', 'nuclear', 'geothermal', 'biomass']);

const regionName = (() => {
  try {
    const dn = new Intl.DisplayNames(['en'], { type: 'region' });
    return (cc: string): string => dn.of(cc.toUpperCase()) || cc.toUpperCase();
  } catch {
    return (cc: string): string => cc.toUpperCase();
  }
})();

const FEATURED = ['au', 'us', 'cn', 'gb', 'fr', 'de', 'jp', 'in', 'ca', 'sg'];

function firstSentence(cc: string): string {
  const p = NOTES[cc]?.paragraphs?.[0];
  if (!p) return '';
  const match = p.match(/^[^.!?]+[.!?]/);
  return match ? match[0] : p.slice(0, 180);
}

function CountrySnapshot() {
  const [cc, setCc] = useState('au');

  const options = useMemo(() => {
    return Object.keys(FACETS)
      .map((code) => ({ code, name: regionName(code) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const data = FACETS[cc] ?? FACETS.au;
  const name = regionName(cc);
  const cleanPct = Object.entries(data.energy || {}).reduce(
    (sum, [k, v]) => sum + (CLEAN_SOURCES.has(k) ? Number(v) || 0 : 0),
    0,
  );
  const topEnergy = Object.entries(data.energy || {})
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .slice(0, 3)
    .map(([k, v]) => `${v}% ${k}`)
    .join(' · ');
  const lead = firstSentence(cc);

  return (
    <section className="panel nhcountry" id="your-country" aria-labelledby="nh-country-title">
      <div className="nhcountry-head">
        <div>
          <p className="doorkicker">Try it now · 15-second snapshot</p>
          <h2 id="nh-country-title">What do language models mean for your country?</h2>
        </div>
        <label className="nhcountry-pick">
          <span>Choose a country</span>
          <Select value={cc} onChange={(e) => setCc(e.target.value)} aria-label="Choose a country">
            {options.map((o) => (
              <option key={o.code} value={o.code}>{o.name}</option>
            ))}
          </Select>
        </label>
      </div>

      <div className="nhcountry-chips" role="group" aria-label="Featured countries">
        {FEATURED.filter((code) => FACETS[code]).map((code) => (
          <button
            key={code}
            type="button"
            className={`qchip${cc === code ? ' ison' : ''}`}
            aria-pressed={cc === code}
            onClick={() => setCc(code)}
          >
            {regionName(code)}
          </button>
        ))}
      </div>

      <div className="nhcountry-grid">
        <div className="nhcountry-stat">
          <span className="nhcountry-k">Installed data centres</span>
          <span className="nhcountry-v">{data.dc_gw} GW</span>
        </div>
        <div className="nhcountry-stat">
          <span className="nhcountry-k">Silicon supply chain</span>
          <span className="nhcountry-v">{data.chips}</span>
        </div>
        <div className="nhcountry-stat">
          <span className="nhcountry-k">Model standing</span>
          <span className="nhcountry-v">{data.models}</span>
        </div>
        <div className="nhcountry-stat">
          <span className="nhcountry-k">Clean electricity</span>
          <span className="nhcountry-v">{cleanPct}% clean</span>
          <span className="nhcountry-sub">{topEnergy}</span>
        </div>
      </div>

      {lead ? <p className="nhcountry-lead">{lead}</p> : null}

      <div className="newhereacts">
        <a className={btnCls('default')} href={`/orbitals/masaq/${cc}`}>
          Open {name}&apos;s full profile →
        </a>
        {cc === 'au' ? (
          <a className={btnCls('outline')} href="/play/masaq-risk">
            Play Sovereign Australia (vs Edith Cowan) →
          </a>
        ) : (
          <a className={btnCls('outline')} href="/orbitals/masaq">
            Explore all {options.length} countries →
          </a>
        )}
      </div>
    </section>
  );
}

export default withErrorBoundary(CountrySnapshot, 'CountrySnapshot');
