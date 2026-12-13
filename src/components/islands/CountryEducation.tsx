// The Universities & schools tab on a country page (18 November): the education institutions a launch
// campaign can write to, one row each, with the page the contact was published on. The data is one committed
// JSON a country under src/data/education/, loaded on demand, so the tab opens without the dashboard API and a
// country that has not been researched yet says so rather than showing an empty table.
//
// The rule the page exists to keep: an email is shown only when it was seen on a page, and the source link is
// beside it. A row with no email is a real row — the institution publishes only a form — and it says so.

import { useEffect, useMemo, useState } from 'react';
import { Copy, Download, ExternalLink, Search } from 'lucide-react';
import { emptyCls, pillCls } from '@/lib/ui';
import '@/styles/education.css';
import { Tip } from '@/components/ui/tooltip';

interface Entity {
  key: string;
  rank: number;
  type: 'university' | 'high_school';
  name: string;
  short: string;
  city: string;
  region: string;
  website: string;
  basis: string;
  contact_name: string;
  contact_title: string;
  email: string;
  email_kind: 'named' | 'role' | 'none';
  email_source: string;
  contact_form: string;
  phone: string;
  source_urls: string[];
  notes: string;
  confidence: 'high' | 'medium' | 'low' | 'none';
  flags: string[];
  verified: string;
  status: string;
}

interface Payload {
  country: string;
  country_name: string;
  as_of: string;
  targets: { university: number; high_school: number; total: number };
  counts: {
    total: number;
    university: number;
    high_school: number;
    with_email: number;
    named: number;
    role: number;
    no_email: number;
    shortfall: number;
  };
  shortfalls: string;
  entities: Entity[];
}

// Vite's static analysis of the folder: every country file becomes its own chunk, and asking for a country
// that has no file is a miss rather than a build error.
const FILES = import.meta.glob('../../data/education/*.json');

const TYPE_LABEL: Record<Entity['type'], string> = { university: 'University', high_school: 'High school' };
// the countries whose English name takes a definite article in the prose
const THE = new Set(['us', 'gb', 'ae', 'nl', 'ph']);
const KIND_LABEL: Record<Entity['email_kind'], string> = { named: 'named', role: 'role inbox', none: 'no email' };

const csvCell = (value: string): string => `"${(value ?? '').replace(/"/g, '""')}"`;

function toCsv(rows: Entity[], countryName: string, cc: string): string {
  const head = [
    'country', 'country_name', 'type', 'rank', 'institution', 'city', 'region', 'website', 'contact_name',
    'contact_title', 'email', 'email_kind', 'email_source', 'basis', 'confidence', 'flags', 'verified', 'status', 'notes',
  ];
  const lines = [head.join(',')];
  for (const e of rows) {
    lines.push([
      cc, countryName, e.type, String(e.rank), e.name, e.city, e.region, e.website, e.contact_name, e.contact_title,
      e.email, e.email_kind, e.email_source, e.basis, e.confidence, e.flags.join(';'), e.verified, e.status, e.notes,
    ].map(csvCell).join(','));
  }
  return lines.join('\r\n');
}

export default function CountryEducation({ country, name }: { country: string; name: string }) {
  const label = THE.has(country) ? `the ${name}` : name;
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState<'' | Entity['type']>('');
  const [namedOnly, setNamedOnly] = useState(false);
  const [withEmail, setWithEmail] = useState(false);
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let live = true;
    setData(null);
    setError(null);
    const load = FILES[`../../data/education/${country}.json`];
    if (!load) {
      setError('not-researched');
      return () => { live = false; };
    }
    load()
      .then((mod) => {
        if (live) setData((mod as { default: Payload }).default);
      })
      .catch((e: unknown) => {
        if (live) setError(String((e as Error)?.message ?? e));
      });
    return () => { live = false; };
  }, [country]);

  const rows = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.entities.filter((e) => {
      if (type && e.type !== type) return false;
      if (namedOnly && e.email_kind !== 'named') return false;
      if (withEmail && !e.email) return false;
      if (!q) return true;
      return [e.name, e.short, e.city, e.contact_name, e.contact_title, e.email, e.basis]
        .join(' ').toLowerCase().includes(q);
    });
  }, [data, type, namedOnly, withEmail, query]);

  if (error === 'not-researched') {
    return (
      <div className={emptyCls()}>
        The universities and schools of {label} are not mapped yet. The tab fills country by country; this one
        is still on the list, and an empty tab is the honest state until its rows are read.
      </div>
    );
  }
  if (error) return <div className={emptyCls()}>the education map could not be read: {error}</div>;
  if (!data) return <div className={emptyCls()}>reading the universities and schools…</div>;

  const c = data.counts;
  const coverage = c.total ? Math.round((100 * c.with_email) / c.total) : 0;
  const emails = rows.filter((e) => e.email).map((e) => e.email);

  const copy = async (): Promise<void> => {
    if (!emails.length) return;
    try {
      await navigator.clipboard.writeText(emails.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const download = (): void => {
    const blob = new Blob([toCsv(rows, data.country_name, data.country)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `education-${data.country}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="edu" aria-labelledby="edutitle">
      <p className="note edu-lead" id="edutitle">
        The universities and schools of {THE.has(country) ? `the ${data.country_name}` : data.country_name} a workshop can be offered to. Each row names the
        place, the person or office to write to, and the page the address was published on. An address is never
        guessed: where the institution publishes only a form, the row says so. Read {data.as_of}.
      </p>

      <div className="edu-stats" role="group" aria-label="coverage">
        <div><b>{c.total}</b><span>mapped of {data.targets.total}</span></div>
        <div><b>{c.university}</b><span>universities of {data.targets.university}</span></div>
        <div><b>{c.high_school}</b><span>schools of {data.targets.high_school}</span></div>
        <div><b>{c.with_email}</b><span>with an email ({coverage}%)</span></div>
        <div><b>{c.named}</b><span>named contacts</span></div>
        <div><b>{c.no_email}</b><span>form only</span></div>
      </div>

      <div className="edu-meter" role="img" aria-label={`${coverage}% of rows carry a published email`}>
        <span className="edu-meter-fill" style={{ width: `${coverage}%` }} />
      </div>

      <div className="edu-tools">
        <div className="edu-filters" role="group" aria-label="filter the institutions">
          <button type="button" className={`edu-chip${type === '' ? ' on' : ''}`} onClick={() => { setType(''); setNamedOnly(false); setWithEmail(false); }}>All</button>
          <button type="button" className={`edu-chip${type === 'university' ? ' on' : ''}`} onClick={() => setType(type === 'university' ? '' : 'university')}>Universities · {c.university}</button>
          <button type="button" className={`edu-chip${type === 'high_school' ? ' on' : ''}`} onClick={() => setType(type === 'high_school' ? '' : 'high_school')}>Schools · {c.high_school}</button>
          <Tip label="only rows with a published address"><button type="button" className={`edu-chip${withEmail ? ' on' : ''}`} onClick={() => setWithEmail(!withEmail)}>With email · {c.with_email}</button></Tip>
          {c.named ? (
            <Tip label="only rows with a named person's published address"><button type="button" className={`edu-chip${namedOnly ? ' on' : ''}`} onClick={() => setNamedOnly(!namedOnly)}>Named only · {c.named}</button></Tip>
          ) : null}
        </div>
        <label className="edu-search">
          <Search aria-hidden="true" />
          <span className="s">search</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="institution, city or person"
            aria-label="search the institutions"
          />
        </label>
        <span className="edu-shown">{rows.length} of {c.total} shown</span>
        <div className="edu-actions">
          <button type="button" className="edu-btn" onClick={copy} disabled={!emails.length} title="copy the filtered rows' addresses, one a line">
            <Copy aria-hidden="true" /> {copied ? 'copied' : `copy ${emails.length}`}
          </button>
          <button type="button" className="edu-btn" onClick={download} disabled={!rows.length} title="download the filtered rows as a campaign CSV">
            <Download aria-hidden="true" /> CSV
          </button>
        </div>
      </div>

      {rows.length ? (
        <div className="edu-tablewrap">
          <table className="edu-table">
            <thead>
              <tr>
                <th scope="col" className="edu-rank">#</th>
                <th scope="col">Institution</th>
                <th scope="col">Contact</th>
                <th scope="col">Email</th>
                <th scope="col" className="edu-basis">Why it is here</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.key} className={e.email ? '' : 'edu-noemail'}>
                  <td className="edu-rank">{e.rank}</td>
                  <td>
                    <a className="edu-name" href={e.website} target="_blank" rel="noreferrer">{e.name}</a>
                    <div className="edu-sub">
                      <span className={`edu-type ${e.type}`}>{TYPE_LABEL[e.type]}</span>
                      {[e.city, e.region].filter(Boolean).join(', ')}
                    </div>
                  </td>
                  <td>
                    {e.contact_name ? (
                      <>
                        <div className="edu-contact">{e.contact_name}</div>
                        <div className="s">{e.contact_title || '—'}</div>
                      </>
                    ) : (
                      <div className="s">{e.contact_title || 'a role inbox'}</div>
                    )}
                  </td>
                  <td>
                    {e.email ? (
                      <div className="edu-mail">
                        <a href={`mailto:${e.email}`}>{e.email}</a>
                        <span className={pillCls(e.email_kind === 'named' ? 'good' : 'accent')}>{KIND_LABEL[e.email_kind]}</span>
                      </div>
                    ) : (
                      <div className="edu-mail">
                        <span className={pillCls('')}>no email</span>
                        {e.contact_form ? <a href={e.contact_form} target="_blank" rel="noreferrer">{e.flags.includes('website_only') ? 'website' : 'contact form'} <ExternalLink aria-hidden="true" /></a> : null}
                      </div>
                    )}
                    <div className="edu-source">
                      {e.email_source ? (
                        <Tip label={`the address was read here · confidence ${e.confidence}`}><a href={e.email_source} target="_blank" rel="noreferrer">
                          source <ExternalLink aria-hidden="true" />
                        </a></Tip>
                      ) : null}
                      {e.flags.includes('domain_mismatch') ? <span className="edu-flag" title="the email domain does not match the website">domain differs</span> : null}
                      {e.flags.includes('public_mailbox') ? <span className="edu-flag" title="a public mailbox provider, published by the institution itself">public mailbox</span> : null}
                      {e.flags.includes('email_not_seen') ? <span className="edu-flag bad" title="an independent fetch of the source page did not find this address; open the source before writing">not on source</span> : null}
                      {e.flags.includes('source_unreadable') ? <span className="edu-flag" title="the source page could not be read by the independent check (blocked or timed out); the researcher did see it">source blocked</span> : null}
                      {e.confidence === 'low' ? <span className="edu-flag">low confidence</span> : null}
                    </div>
                  </td>
                  <td className="edu-basis">
                    {e.basis || '—'}
                    {e.notes ? <span className="edu-note" title={e.notes}>{e.notes}</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={emptyCls()}>no institution matches this filter.</div>
      )}

      <p className="note edu-foot">
        {c.shortfall ? (
          <><b>{c.shortfall} short of the 50.</b> {data.shortfalls || 'The country has fewer institutions in scope, or not every address is published.'} </>
        ) : null}
        Named contacts are public role-holders published in an official directory for role-related enquiries; every
        row keeps the page it came from so a reader can check it. Addresses are for a relevant institutional
        enquiry, not a bulk consumer list. A launch export carries the source and the opt-out.
      </p>
    </section>
  );
}
