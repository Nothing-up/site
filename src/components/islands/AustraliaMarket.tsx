import { Fragment, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, ExternalLink } from 'lucide-react';
import {
  AU_DATACENTRES,
  buildDcIssueUrl,
  registryWeightedTflopsPerW,
  type AuDataCentreRecord,
} from '@nothingup/games/masaq-risk/sim/auDatacentres';
import { btnCls, cardCls, pillCls } from '@/lib/ui';

type OwnershipFilter = 'sovereign' | 'foreign' | 'all';

const COOLING_SHORT: Record<AuDataCentreRecord['cooling'], string> = {
  immersion: 'Immersion',
  direct_liquid: 'Direct liquid',
  air: 'Air-cooled',
};

const OWNERSHIP_BADGE: Record<AuDataCentreRecord['ownership'], { label: string; tone: string }> = {
  au_sovereign: { label: 'AU Sovereign', tone: 'good' },
  au_super_backed: { label: 'AU Super', tone: 'accent' },
  foreign_us_cloud_act: { label: 'Foreign · CLOUD Act', tone: 'bad' },
};

const AU_REGULATED_MIX = [
  { label: 'Health', pct: 38, note: 'Clinical & imaging' },
  { label: 'Finance', pct: 32, note: 'Banks & super' },
  { label: 'Public sector', pct: 18, note: 'Federal & state' },
  { label: 'Legal', pct: 12, note: 'Compliance & review' },
];

const AU_BUILDERS = [
  { name: 'Nothing Up', domain: 'Open 100M–7B · Gold Coast', open: true },
  { name: 'Maincode', domain: 'Maincoder-1B · Melbourne', open: true },
  { name: 'Harrison.ai', domain: 'Annalise · Health', open: false },
  { name: 'Canva', domain: 'Magic Studio · Design', open: false },
  { name: 'Leonardo', domain: 'Phoenix · Vision', open: false },
  { name: 'SafetyCulture', domain: 'iAuditor AI · Operations', open: false },
];

const PLAN_STEPS = [
  {
    step: '01 · Supply',
    title: 'Harvest idle AU GPUs',
    metric: '0 SLA impact',
    summary: 'Australian-owned data centres route off-peak and solar-surplus GPUs with automatic 90-second handover and Model Passport attribution.',
    primary: { label: 'Onboard racks →', href: '/partners/compute' },
    secondary: { label: 'Partner Portal', href: '/partner' },
  },
  {
    step: '02 · Now',
    title: 'Cohort 1: 100M–7B Factory',
    metric: 'A$100k · 0% equity',
    summary: 'A$500/month in sovereign GPU credits for 10 AU university and startup teams building commercially clean models from Ned Kelly and Hargrave up to 7B.',
    primary: { label: 'Universities & Cohort 1 →', href: '/universities' },
    secondary: { label: 'The Factory', href: '/factory' },
  },
  {
    step: '03 · Target',
    title: 'Build local 30B capacity',
    metric: '5+ AU 30B models',
    summary: 'Open source is converging at 30B, where Australia has zero presence. Pool AU clusters + 1:1 National Reconstruction Fund (NRF) capital so 5+ AU companies ship competitive 30B models.',
    primary: { label: 'Join the 30B coalition →', href: '/partners/compute' },
    secondary: { label: 'Charter', href: '/purpose' },
  },
];

const STATES = ['ALL', 'NSW', 'VIC', 'ACT', 'WA', 'QLD', 'SA', 'TAS'] as const;

function formatLocation(suburb: string, state: string): string {
  return new RegExp(`\\b${state}\\b`).test(suburb) ? suburb : `${suburb} · ${state}`;
}

export default function AustraliaMarket({ onOpenAuModels }: { onOpenAuModels: () => void }) {
  const [ownership, setOwnership] = useState<OwnershipFilter>('sovereign');
  const [stateFilter, setStateFilter] = useState<(typeof STATES)[number]>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const sovereign = AU_DATACENTRES.filter((d) => d.ownership !== 'foreign_us_cloud_act').length;
    const foreign = AU_DATACENTRES.length - sovereign;
    return { sovereign, foreign, all: AU_DATACENTRES.length };
  }, []);

  const rows = useMemo(() => {
    return AU_DATACENTRES
      .filter((d) => {
        if (ownership === 'sovereign' && d.ownership === 'foreign_us_cloud_act') return false;
        if (ownership === 'foreign' && d.ownership !== 'foreign_us_cloud_act') return false;
        if (stateFilter !== 'ALL' && d.state !== stateFilter) return false;
        return true;
      })
      .sort((a, b) => b.tflopsPerW.value - a.tflopsPerW.value || b.capacityMw.value - a.capacityMw.value);
  }, [ownership, stateFilter]);

  const totalMw = useMemo(() => rows.reduce((acc, d) => acc + d.capacityMw.value, 0), [rows]);
  const maxTfW = useMemo(() => Math.max(...AU_DATACENTRES.map((d) => d.tflopsPerW.value), 2.2), []);
  const avgTfW = registryWeightedTflopsPerW();

  return (
    <div className="mk-stack">
      {/* 1. Our Australian Plan */}
      <section className="mk-section" aria-labelledby="mk-plan-title">
        <div className="mk-sec-head">
          <div>
            <div className="mk-kicker">Our plan</div>
            <h2 id="mk-plan-title">Three steps to sovereign Australian AI</h2>
          </div>
          <a className={btnCls('outline', 'h-7 px-2.5 no-underline')} href="/partners/compute">
            Partner with us →
          </a>
        </div>

        <div className="mk-plan-grid">
          {PLAN_STEPS.map((p) => (
            <article key={p.step} className={cardCls(false, 'panel mk-plan-card')}>
              <div>
                <div className="mk-plan-top">
                  <span className="mk-step-tag">{p.step}</span>
                  <span className={pillCls('accent')}>{p.metric}</span>
                </div>
                <h3>{p.title}</h3>
                <p>{p.summary}</p>
              </div>
              <div className="mk-card-links">
                <a className="mk-link-primary" href={p.primary.href}>{p.primary.label}</a>
                <a className="mk-link-muted" href={p.secondary.href}>{p.secondary.label}</a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 2. Open Australian Data Centre Efficiency Registry */}
      <section className="mk-section" aria-labelledby="mk-registry-title">
        <div className="mk-sec-head">
          <div>
            <div className="mk-kicker">Live registry</div>
            <h2 id="mk-registry-title">Open Australian Data Centre Efficiency Registry</h2>
          </div>
          <div className="mk-reg-meta">
            <span>
              <b>{rows.length}</b> campuses · <b>{totalMw.toLocaleString('en-AU')} MW</b> · sovereign avg{' '}
              <abbr title="TFLOP/s per watt — compute efficiency per unit of power"><b>{avgTfW.toFixed(2)} TF/W</b></abbr>
            </span>
            <a
              className="mk-link-muted"
              href="https://github.com/Nothing-up/reach-data"
              target="_blank"
              rel="noreferrer"
            >
              Open dataset <ExternalLink size={12} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="mk-filter-bar" role="group" aria-label="Filter Australian data centres">
          <div className="mk-filter-group">
            <button
              type="button"
              aria-pressed={ownership === 'sovereign'}
              className={btnCls(ownership === 'sovereign' ? 'default' : 'outline', 'h-7 px-2.5')}
              onClick={() => setOwnership('sovereign')}
            >
              AU Sovereign ({counts.sovereign})
            </button>
            <button
              type="button"
              aria-pressed={ownership === 'foreign'}
              className={btnCls(ownership === 'foreign' ? 'default' : 'outline', 'h-7 px-2.5')}
              onClick={() => setOwnership('foreign')}
            >
              Foreign / <abbr title="US law allowing authorities to compel data from US-owned clouds regardless of server location">CLOUD Act</abbr> ({counts.foreign})
            </button>
            <button
              type="button"
              aria-pressed={ownership === 'all'}
              className={btnCls(ownership === 'all' ? 'default' : 'outline', 'h-7 px-2.5')}
              onClick={() => setOwnership('all')}
            >
              All ({counts.all})
            </button>
          </div>

          <div className="mk-filter-group" role="group" aria-label="Filter by state">
            {STATES.map((st) => (
              <button
                key={st}
                type="button"
                aria-pressed={stateFilter === st}
                className={btnCls(stateFilter === st ? 'default' : 'outline', 'h-7 px-2')}
                onClick={() => setStateFilter(st)}
              >
                {st === 'ALL' ? 'All states' : st}
              </button>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="mk-empty">
            No campuses match this filter.{' '}
            <button
              type="button"
              className={btnCls('outline', 'h-7 px-2.5 ml-2')}
              onClick={() => { setOwnership('all'); setStateFilter('ALL'); }}
            >
              Show all {counts.all}
            </button>
          </p>
        ) : (
          <div className="mk-reg-wrap">
            <table className="mk-reg-table" data-nosort>
              <thead>
                <tr>
                  <th>Campus</th>
                  <th>Ownership</th>
                  <th className="num">Capacity</th>
                  <th>Cooling · <abbr title="Power Usage Effectiveness — total facility power divided by IT power (1.0 is ideal)">PUE</abbr></th>
                  <th className="num">Efficiency (<abbr title="TFLOP/s per watt — compute output per unit of electricity">TF/W</abbr>)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((dc) => {
                  const open = expandedId === dc.id;
                  const own = OWNERSHIP_BADGE[dc.ownership];
                  const barPct = Math.min(100, Math.round((dc.tflopsPerW.value / maxTfW) * 100));
                  return (
                    <Fragment key={dc.id}>
                      <tr
                        className={open ? 'mk-row mk-row-open' : 'mk-row'}
                        onClick={() => setExpandedId(open ? null : dc.id)}
                      >
                        <td data-label="Campus">
                          {/* the row takes a click anywhere; this button is the same act for the keyboard and a screen reader
                              (its click bubbles to the row, so it has no handler of its own) */}
                          <button type="button" className="mk-dc-name" aria-expanded={open} aria-controls={open ? `mk-detail-${dc.id}` : undefined}>
                            <span className="mk-chev" aria-hidden="true">
                              {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </span>
                            <span>
                              <b>{dc.name}</b>
                              <span className="mk-dc-sub">{formatLocation(dc.suburb, dc.state)}</span>
                            </span>
                          </button>
                        </td>
                        <td data-label="Ownership">
                          <span className={pillCls(own.tone)}>{own.label}</span>
                        </td>
                        <td className="num" data-label="Capacity">
                          <b>{dc.capacityMw.value} MW</b>
                          <span className="mk-dc-sub">{dc.capacityMw.kind}</span>
                        </td>
                        <td data-label="Cooling · PUE">
                          <b>{dc.pue.value.toFixed(2)} PUE</b>
                          <span className="mk-dc-sub">{COOLING_SHORT[dc.cooling]}</span>
                        </td>
                        <td className="num" data-label="Efficiency">
                          <div className="mk-tf-cell">
                            <b>{dc.tflopsPerW.value.toFixed(2)}</b>
                            <span className="mk-tf-bar" aria-hidden="true">
                              <i style={{ width: `${barPct}%` }} />
                            </span>
                          </div>
                        </td>
                      </tr>
                      {open ? (
                        <tr className="mk-detail-row" id={`mk-detail-${dc.id}`}>
                          <td colSpan={5}>
                            <div className="mk-detail-grid">
                              <div>
                                <div className="mk-detail-k">Operator &amp; clean energy</div>
                                <p className="mk-detail-v"><b>{dc.operator}</b> — {dc.cleanPpaNote}</p>
                                {dc.deals[0] ? (
                                  <p className="mk-detail-v mk-muted">
                                    Key deal: <a href={dc.deals[0].sourceUrl} target="_blank" rel="noreferrer">{dc.deals[0].title}</a> ({dc.deals[0].year})
                                  </p>
                                ) : null}
                              </div>
                              <div>
                                <div className="mk-detail-k">Sources &amp; verification</div>
                                <div className="mk-source-links">
                                  <a href={dc.capacityMw.url} target="_blank" rel="noreferrer">
                                    Capacity ({dc.capacityMw.kind}) <ExternalLink size={11} aria-hidden="true" />
                                  </a>
                                  <a href={dc.pue.url} target="_blank" rel="noreferrer">
                                    PUE ({dc.pue.kind}) <ExternalLink size={11} aria-hidden="true" />
                                  </a>
                                  <a href={buildDcIssueUrl(dc)} target="_blank" rel="noreferrer">
                                    Submit official PUE / TF-W <ExternalLink size={11} aria-hidden="true" />
                                  </a>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 3. Where AU Demand Is Forming */}
      <section className="mk-section" aria-labelledby="mk-demand-title">
        <div className="mk-sec-head">
          <div>
            <div className="mk-kicker">National demand</div>
            <h2 id="mk-demand-title">Where Australian demand is forming</h2>
          </div>
          <a className="mk-link-muted" href="/market/regulated">Compare 20 countries →</a>
        </div>

        <div className="mk-demand-grid">
          <div className={cardCls(false, 'panel mk-demand-card')}>
            <div className="mk-demand-head">
              <h3>Regulated AU buyers</h3>
              <span className="mk-accent-num">US$2.5bn</span>
            </div>
            <div className="mk-bars">
              {AU_REGULATED_MIX.map((b) => (
                <div key={b.label} className="mk-bar-row">
                  <div className="mk-bar-labels">
                    <span><b>{b.label}</b> · {b.note}</span>
                    <b>{b.pct}%</b>
                  </div>
                  <div className="mk-bar-track"><i style={{ width: `${b.pct}%` }} /></div>
                </div>
              ))}
            </div>
            <p className="mk-foot-note">
              Voluntary AI guardrails today; high-risk rules flagged. Provenance and onshore residency win regulated tenders.
            </p>
          </div>

          <div className={cardCls(false, 'panel mk-demand-card')}>
            <div className="mk-demand-head">
              <h3>Australian model builders</h3>
              <button
                type="button"
                className={btnCls('outline', 'h-7 px-2.5')}
                onClick={onOpenAuModels}
              >
                Browse AU models →
              </button>
            </div>
            <ul className="mk-builder-list">
              {AU_BUILDERS.map((b) => (
                <li key={b.name}>
                  <div>
                    <b>{b.name}</b>
                    <span>{b.domain}</span>
                  </div>
                  <span className={pillCls(b.open ? 'good' : '')}>{b.open ? 'Open' : 'Closed'}</span>
                </li>
              ))}
            </ul>
            <p className="mk-foot-note">
              <b>Gap at 30B:</b> 0 Australian 30B open-weight releases today. Target: 5+ local companies shipping competitive 30B models onshore.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
