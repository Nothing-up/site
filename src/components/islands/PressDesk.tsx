// The Press Desk (/press/desk): every media outlet the launch can reach, from Postgres, without publishing
// newsroom email addresses on the public site. Standalone page (retired from the Information Network on 13 December).

import { useState } from 'react';
import desk from '@/data/media-desk.json';
import '@/styles/information-network.css';
import { Tip } from '@/components/ui/tooltip';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

interface DeskOutlet {
  key: string;
  name: string;
  kind: string;
  country: string;
  reach: string;
  domain: string;
  url: string;
  rank: number | null;
  source: string;
  x_handle: string | null;
  has_email: boolean;
  email_purpose: string | null;
  audience_monthly: number | null;
  audience_unit: string | null;
  audience_source_url: string | null;
  audience_source_name: string | null;
  audience_as_of: string | null;
  audience_note: string | null;
}

const DESK = desk as unknown as {
  built: string;
  counts: { outlets: number; by_country: Record<string, number>; with_email: number; with_x: number; with_audience: number };
  outlets: DeskOutlet[];
};

const COUNTRY: Record<string, string> = {
  AU: 'Australia', NZ: 'New Zealand', US: 'United States', UK: 'United Kingdom',
  CA: 'Canada', ZA: 'South Africa', FR: 'France',
  CN: 'China', JP: 'Japan', IN: 'India', BD: 'Bangladesh', RU: 'Russia',
  ES: 'Spain', AR: 'Argentina', MX: 'Mexico',
  QA: 'Qatar', AE: 'United Arab Emirates', EG: 'Egypt', SA: 'Saudi Arabia',
};

const COUNTRY_ORDER = ['AU', 'NZ', 'US', 'UK', 'CA', 'ZA', 'FR', 'CN', 'JP', 'IN', 'BD', 'RU', 'ES', 'AR', 'MX', 'QA', 'AE', 'EG', 'SA'];

const fmtAudience = (n: number): string =>
  n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n);

function PressDesk() {
  const [country, setCountry] = useState('ALL');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ col: 'reach' | 'audience'; dir: 'asc' | 'desc' } | null>(null);
  const AUDIENCE: Record<string, number> = { global: 0, national: 1, consumer: 2, trade: 3 };
  const clickSort = (col: 'reach' | 'audience') =>
    setSort((s) => (s?.col === col ? (s.dir === 'desc' ? { col, dir: 'asc' } : null) : { col, dir: 'desc' }));
  const countries = ['ALL', ...COUNTRY_ORDER.filter((c) => DESK.counts.by_country[c]), ...Object.keys(DESK.counts.by_country).filter((c) => !COUNTRY_ORDER.includes(c))];
  const rows = DESK.outlets.filter(
    (o) =>
      (country === 'ALL' || o.country === country) &&
      (!query.trim() || o.name.toLowerCase().includes(query.trim().toLowerCase()) || o.domain.toLowerCase().includes(query.trim().toLowerCase())),
  );
  if (sort) {
    const dir = sort.dir === 'desc' ? -1 : 1;
    rows.sort((a, b) => {
      if (sort.col === 'reach') {
        return dir * ((AUDIENCE[a.reach] ?? 4) - (AUDIENCE[b.reach] ?? 4)) || a.name.localeCompare(b.name);
      }
      const na = a.audience_monthly;
      const nb = b.audience_monthly;
      if (na == null && nb == null) return a.name.localeCompare(b.name);
      if (na == null) return 1;
      if (nb == null) return -1;
      return dir * (nb - na) || a.name.localeCompare(b.name);
    });
  }

  return (
    <div className="section active" id="press-desk">
      <h1>
        The Press Desk{' '}
        <span className="q">every outlet the launch can reach, its country, and whether a way in exists</span>
      </h1>

      <div className="desk">
        <div className="deskstats">
          <span><b>{DESK.counts.outlets}</b> outlets</span>
          <span><b>{DESK.counts.by_country.AU ?? 0}</b> Australian</span>
          <span><b>{DESK.counts.with_audience}</b> with an audience figure</span>
          <span><b>{DESK.counts.with_email}</b> with a desk address</span>
          <span><b>{DESK.counts.with_x}</b> with an X account</span>
          <span className="deskbuilt">
            reach and monthly sort by audience, biggest first · press directory snapshot ·{' '}
            {DESK.built === '2026-11-19' ? '19 November 2026' : DESK.built} · <a href="/press">press pack →</a>
          </span>
        </div>

        <div className="deskfilters">
          {countries.map((c) => (
            <button
              key={c}
              type="button"
              className={`qchip${country === c ? ' ison' : ''}`}
              aria-pressed={country === c}
              onClick={() => setCountry(c)}
            >
              {c === 'ALL' ? `All · ${DESK.counts.outlets}` : `${COUNTRY[c] ?? c} · ${DESK.counts.by_country[c]}`}
            </button>
          ))}
          <input
            className="qsearch desksearch"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="find an outlet…"
            aria-label="find an outlet"
          />
        </div>

        {rows.length ? (
          <div className="deskscroll">
            <table className="desktable">
              <thead>
                <tr>
                  <th>#</th>
                  <th>outlet</th>
                  <th>kind</th>
                  <th aria-sort={sort?.col === 'reach' ? (sort.dir === 'desc' ? 'descending' : 'ascending') : 'none'}>
                    <Tip label="sort by audience class: global, national, consumer, trade. Click again to reverse, once more for the desk's own order."><button
                      type="button"
                      className="desksort"
                      onClick={() => clickSort('reach')}
                    >
                      reach{sort?.col === 'reach' ? (sort.dir === 'desc' ? ' ↓' : ' ↑') : ''}
                    </button></Tip>
                  </th>
                  <th aria-sort={sort?.col === 'audience' ? (sort.dir === 'desc' ? 'descending' : 'ascending') : 'none'}>
                    <Tip label="average monthly audience, as researched with its receipt. Click to sort by the figure (again to reverse, once more for the desk's own order); outlets with no public figure sit last."><button
                      type="button"
                      className="desksort"
                      onClick={() => clickSort('audience')}
                    >
                      monthly{sort?.col === 'audience' ? (sort.dir === 'desc' ? ' ↓' : ' ↑') : ''}
                    </button></Tip>
                  </th>
                  <th>country</th>
                  <th>desk</th>
                  <th>X</th>
                  <th>site</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o, i) => (
                  <tr key={o.key}>
                    <td className="deskrank">{String(i + 1).padStart(2, '0')}</td>
                    <td className="deskname" translate="no">{o.name}</td>
                    <td>{o.kind}</td>
                    <td>{o.reach}</td>
                    <td className="deskaud" translate="no">
                      {o.audience_monthly != null ? (
                        <Tip label={`${o.audience_unit ?? 'monthly'} · ${o.audience_source_name ?? 'source'} · ${o.audience_as_of ?? 'date unknown'}${o.audience_note ? ` · ${o.audience_note}` : ''}`}><a
                          href={o.audience_source_url ?? o.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {fmtAudience(o.audience_monthly)}
                        </a></Tip>
                      ) : (
                        <span className="deskno">—</span>
                      )}
                    </td>
                    <td translate="no">{o.country}</td>
                    <td title={o.email_purpose ?? 'no address found on its own pages'}>
                      {o.has_email ? <span className="deskyes">email ✓</span> : <span className="deskno">—</span>}
                    </td>
                    <td translate="no">{o.x_handle ? <a href={`https://x.com/${o.x_handle}`} target="_blank" rel="noreferrer">@{o.x_handle}</a> : <span className="deskno">—</span>}</td>
                    <td translate="no"><a href={o.url} target="_blank" rel="noreferrer">{o.domain} →</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="note labnote">no outlet matches that.</p>
        )}
      </div>
    </div>
  );
}

export default withErrorBoundary(PressDesk, 'PressDesk');
