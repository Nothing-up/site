// Australian Sovereign Compute Partners (/partners/compute):
// Onboarding majority Australian-owned & super-backed data centres (ResetData, Firmus, NEXTDC, Macquarie, CDC,
// Sharon AI, Vault Cloud, DUG Technology, NCI Gadi, Pawsey Setonix) via Cohort 1 pooled AUD credits or zero-cash
// off-peak GPU nodes over Nothing Up's vendor-agnostic `Box` SSH pool (`fleet.au_dc_nodes`).

import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Cpu, ExternalLink, Server, ShieldCheck, Sparkles, Terminal } from 'lucide-react';
import {
  AU_DATACENTRES,
  buildDcIssueUrl,
  registryWeightedTflopsPerW,
  type AuDataCentreRecord,
} from '@nothingup/games/masaq-risk/sim/auDatacentres';
import '@/styles/first-cards.css';
import { btnCls, cardCls, pillCls } from '@/lib/ui';
import { sectionProps } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { Select } from '@/components/ui/select';

type OwnershipFilter = 'all' | 'sovereign' | 'foreign';

const COOLING_LABELS: Record<string, string> = {
  immersion: 'Liquid immersion',
  direct_liquid: 'Direct-to-chip liquid',
  air: 'Air-cooled',
};

const OWNERSHIP_LABELS: Record<AuDataCentreRecord['ownership'], string> = {
  au_sovereign: 'AU Sovereign',
  au_super_backed: 'AU Super-Backed',
  foreign_us_cloud_act: 'Foreign / US CLOUD Act',
};

function ComputePartners() {
  const sovereignDcs = useMemo(
    () => AU_DATACENTRES.filter((d) => d.ownership !== 'foreign_us_cloud_act'),
    [],
  );

  // Interactive Live Partner Branding Preview state
  const defaultPreviewDc =
    sovereignDcs.find((d) => d.id === 'resetdata_mel_syd') ??
    sovereignDcs.find((d) => d.id === 'firmus_tas') ??
    sovereignDcs[0];

  const [previewDcId, setPreviewDcId] = useState<string>(defaultPreviewDc?.id ?? 'custom');
  const [customOperator, setCustomOperator] = useState<string>(defaultPreviewDc?.operator ?? 'Australian Compute Partner');
  const [customFacility, setCustomFacility] = useState<string>(defaultPreviewDc?.name ?? 'Sovereign AI Hall');
  const [customCity, setCustomCity] = useState<string>(
    defaultPreviewDc ? `${defaultPreviewDc.suburb} (${defaultPreviewDc.state})` : 'Melbourne, VIC',
  );
  const [customCooling, setCustomCooling] = useState<string>(defaultPreviewDc?.cooling ?? 'immersion');
  const [customPue, setCustomPue] = useState<string>(String(defaultPreviewDc?.pue.value ?? '1.08'));

  const selectPreviewDc = (id: string) => {
    setPreviewDcId(id);
    const found = sovereignDcs.find((d) => d.id === id);
    if (found) {
      setCustomOperator(found.operator);
      setCustomFacility(found.name);
      setCustomCity(`${found.suburb} (${found.state})`);
      setCustomCooling(found.cooling);
      setCustomPue(String(found.pue.value));
    }
  };

  // Registry filter
  const [filter, setFilter] = useState<OwnershipFilter>('sovereign');
  const filteredDcs = useMemo(() => {
    if (filter === 'sovereign') return AU_DATACENTRES.filter((d) => d.ownership !== 'foreign_us_cloud_act');
    if (filter === 'foreign') return AU_DATACENTRES.filter((d) => d.ownership === 'foreign_us_cloud_act');
    return AU_DATACENTRES;
  }, [filter]);

  // Direct Compute Partner Offer / Intake Form -> POST /api/marketplace/offer
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [hardware, setHardware] = useState('8x NVIDIA H100 SXM 80GB');
  const [gpus, setGpus] = useState(8);
  const [availability, setAvailability] = useState('Option B · Zero-cash off-peak / unallocated SSH GPU pool');
  const [location, setLocation] = useState('Melbourne, VIC');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedOfferId, setSubmittedOfferId] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const prefillPartnerForm = (dc: AuDataCentreRecord) => {
    setName(dc.operator);
    setLocation(`${dc.name} · ${dc.state}`);
    selectPreviewDc(dc.id);
    document.getElementById('partner-intake-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      const resp = await fetch('/api/marketplace/offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          contact: contact.trim(),
          hardware: hardware.trim(),
          gpus: Math.max(1, Number(gpus) || 1),
          availability: availability.trim(),
          location: location.trim(),
          notes: notes.trim(),
        }),
      });
      if (!resp.ok) {
        const body = (await resp.json().catch(() => ({}))) as { error?: string; detail?: string };
        throw new Error(body.error || body.detail || `HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as { id?: number };
      setSubmittedOfferId(data.id ?? 1);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? `${err.message} — if you are viewing a static snapshot, you can also email Justin directly or file an issue in Nothing-up/site below.`
          : 'Could not reach /api/marketplace/offer.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const passportPreviewJson = useMemo(
    () =>
      JSON.stringify(
        {
          passport_version: '2.0',
          model_class: 'on-premise-1b',
          residency: 'au-only',
          licence: 'commercial_permissive',
          compute: {
            provider: 'au-dc',
            operator: customOperator,
            facility: customFacility,
            location: customCity,
            jurisdiction: 'AU (No US CLOUD Act exposure)',
            cooling: customCooling,
            pue: Number(customPue) || 1.15,
            cohort_pool: 'Nothing Up Founders · Cohort 1',
          },
        },
        null,
        2,
      ),
    [customOperator, customFacility, customCity, customCooling, customPue],
  );

  return (
    <div {...sectionProps('compute-partners')}>
      <h1>
        Australian Sovereign Compute Partners{' '}
        <span className="q">
          powering Cohort 1 university AI startups on majority Australian-owned metal
        </span>
      </h1>
      <p className="joinlead">
        Nothing Up is incorporating as an Australian non-profit. Before AWS Activate and Azure Founders Hub lock the
        next generation of Australian university startups into foreign CLOUD Act infrastructure, we route student and
        researcher 70M–1B training runs directly onto Australian-owned data centres — with permanent provenance
        attribution in every Model Passport and zero integration engineering required from your ops team.
      </p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
        <a href="/partner" className={btnCls('outline')} style={{ textDecoration: 'none' }}>
          Already a partner? Open Compute Partner Portal →
        </a>
        <span className="s">Check live GPU utilisation, active workloads, credits, and team access.</span>
      </div>

      {/* Two Cohort 1 Founding Partner Pathways */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 16,
          marginTop: 18,
        }}
      >
        <section className={cardCls(false, 'bay')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <Sparkles size={18} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Option A · Pooled Sovereign Credit Grant</h2>
          </div>
          <p className="s" style={{ marginTop: 4 }}>
            Anchor <b>Nothing Up Founders · Cohort 1</b> with an <b>A$100,000 AUD</b> sovereign compute credit pool
            funding <b>10 Australian university teams at A$500/month</b> (0% equity non-profit grant) plus 500M &amp;
            1B scale-up voyages on your racks.
          </p>
          <ul className="s" style={{ paddingLeft: 18, display: 'grid', gap: 6, marginTop: 10 }}>
            <li>
              <b>Named Founding Partner Badge</b> on every Cohort 1 founder&apos;s{' '}
              <a href="/settings/training">/settings/training</a> dashboard
            </li>
            <li>
              <b>Permanent Model Passport Attribution</b> on every checkpoint, GGUF, and Hugging Face card trained in
              the pool
            </li>
            <li>
              <b>Day-1 Commercial Pipeline</b> as graduating university startups move into paid production inference and
              onshore NRF Coalition scale-up tranches
            </li>
          </ul>
        </section>

        <section className={cardCls(false, 'bay')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <Terminal size={18} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Option B · Zero-Cash Unallocated GPU SSH Pool</h2>
          </div>
          <p className="s" style={{ marginTop: 4 }}>
            Have idle, off-peak, or solar-surplus H100, H200, L40S, A100, or Blackwell GPUs between enterprise
            deployments? Contribute <b>1 to 8+ GPU nodes</b> with zero cash outlay and zero OpenStack/Kubernetes work.
          </p>
          <ul className="s" style={{ paddingLeft: 18, display: 'grid', gap: 6, marginTop: 10 }}>
            <li>
              <b>Standard SSH Only (`StaticSSHPoolProvider`):</b> Nothing Up dispatches our deterministic container (
              <code>ghcr.io/demitonapp/thorp-box</code>) over standard SSH + <code>docker run --rm --gpus all</code>
            </li>
            <li>
              <b>Automatic Multi-Tenant Wipe:</b> Every lease runs isolated and wipes tenant shards, checkpoints, and
              keys before returning the node to <code>idle</code>
            </li>
            <li>
              <b>Provider Chamber Governance:</b> Verified GPU hours earn quadratic voting credits in{' '}
              <a href="/market">the Compute Market</a> &amp; the Provider Chamber
            </li>
          </ul>
        </section>
      </div>

      {/* Live Interactive Partner Branding Preview */}
      <section className={cardCls(false, 'panel')} style={{ marginTop: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0 }}>
            Live Partner Attribution Preview{' '}
            <span className="note">see how your facility appears to Cohort 1 founders and in every Model Passport</span>
          </h2>
          <label className="s" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>Preset facility:</span>
            <Select
              value={previewDcId}
              onChange={(e) => selectPreviewDc(e.target.value)}
              style={{
                background: 'var(--bg)',
                color: 'inherit',
                border: '1px solid var(--line)',
                borderRadius: 6,
                padding: '5px 8px',
                font: 'inherit',
              }}
            >
              {sovereignDcs.map((dc) => (
                <option key={dc.id} value={dc.id}>
                  {dc.name} ({dc.state})
                </option>
              ))}
              <option value="custom">Custom Australian Facility…</option>
            </Select>
          </label>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 10,
            marginTop: 14,
          }}
        >
          <label style={{ display: 'grid', gap: 4 }}>
            <span className="s">Operator Name</span>
            <input
              type="text"
              value={customOperator}
              onChange={(e) => {
                setPreviewDcId('custom');
                setCustomOperator(e.target.value);
              }}
              style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 9px', font: 'inherit' }}
            />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span className="s">Facility / Campus</span>
            <input
              type="text"
              value={customFacility}
              onChange={(e) => {
                setPreviewDcId('custom');
                setCustomFacility(e.target.value);
              }}
              style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 9px', font: 'inherit' }}
            />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span className="s">City &amp; State</span>
            <input
              type="text"
              value={customCity}
              onChange={(e) => {
                setPreviewDcId('custom');
                setCustomCity(e.target.value);
              }}
              style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 9px', font: 'inherit' }}
            />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span className="s">Cooling &amp; PUE</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <Select
                value={customCooling}
                onChange={(e) => {
                  setPreviewDcId('custom');
                  setCustomCooling(e.target.value);
                }}
                style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit', flex: 1 }}
              >
                <option value="immersion">Immersion</option>
                <option value="direct_liquid">Direct liquid</option>
                <option value="air">Air</option>
              </Select>
              <input
                type="number"
                step="0.01"
                min="1.0"
                max="2.5"
                value={customPue}
                onChange={(e) => {
                  setPreviewDcId('custom');
                  setCustomPue(e.target.value);
                }}
                aria-label="Facility PUE"
                style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit', width: 74 }}
              />
            </div>
          </label>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 16,
            marginTop: 16,
          }}
        >
          {/* Preview 1: Founder /settings/training Sponsor Badge */}
          <div className="bay" style={{ padding: 14, borderRadius: 8, border: '1px solid var(--line)' }}>
            <div className="s" style={{ textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.75, marginBottom: 6 }}>
              1 · Founder Training Dashboard Badge (/settings/training)
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                  <ShieldCheck size={16} style={{ color: 'var(--good)' }} aria-hidden="true" />
                  <span>Powered by {customOperator || 'Australian Sovereign Partner'}</span>
                </div>
                <div className="s" style={{ marginTop: 2 }}>
                  {customFacility} · {customCity}
                </div>
              </div>
              <span className={pillCls('good')}>A$500.00 / mo · 0% equity</span>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
              <span className={pillCls('')}>Nothing Up Founders · Cohort 1</span>
              <span className={pillCls('')}>{COOLING_LABELS[customCooling] ?? customCooling}</span>
              <span className={pillCls('')}>PUE {Number(customPue || 1.15).toFixed(2)}</span>
              <span className={pillCls('good')}>AU Residency Enforced</span>
            </div>
          </div>

          {/* Preview 2: Cryptographically Signed Model Passport JSON */}
          <div className="bay" style={{ padding: 14, borderRadius: 8, border: '1px solid var(--line)' }}>
            <div className="s" style={{ textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.75, marginBottom: 6 }}>
              2 · Signed Model Passport Provenance Block
            </div>
            <pre
              className="mono"
              style={{
                margin: 0,
                fontSize: '0.78rem',
                lineHeight: 1.45,
                overflowX: 'auto',
                whiteSpace: 'pre',
              }}
            >
              {passportPreviewJson}
            </pre>
          </div>
        </div>
      </section>

      {/* Open Australian Data Centre Efficiency Registry */}
      <section className={cardCls(false, 'panel')} style={{ marginTop: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0 }}>
              Open Australian Data Centre Registry{' '}
              <span className="note">
                {AU_DATACENTRES.length} tracked campuses · sovereign fleet average {registryWeightedTflopsPerW().toFixed(2)} TFLOP/s per W
              </span>
            </h2>
            <p className="s" style={{ margin: '4px 0 0' }}>
              Citation-enforced dataset hosted in{' '}
              <a href="https://github.com/Nothing-up/site/tree/main/data/world" target="_blank" rel="noreferrer">
                Nothing-up/site/data/world
              </a>
              . Operators can replace estimated PUE or TFLOP/s-per-W metrics with audited telemetry or onboard idle GPU
              racks directly below.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={btnCls(filter === 'sovereign' ? 'default' : 'outline')}
              onClick={() => setFilter('sovereign')}
            >
              AU Sovereign &amp; Super ({sovereignDcs.length})
            </button>
            <button
              type="button"
              className={btnCls(filter === 'all' ? 'default' : 'outline')}
              onClick={() => setFilter('all')}
            >
              All AU Campuses ({AU_DATACENTRES.length})
            </button>
            <button
              type="button"
              className={btnCls(filter === 'foreign' ? 'default' : 'outline')}
              onClick={() => setFilter('foreign')}
            >
              Foreign / CLOUD Act ({AU_DATACENTRES.length - sovereignDcs.length})
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto', marginTop: 14 }}>
          <table className="tbl" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                <th style={{ padding: '8px 6px' }}>Facility &amp; Operator</th>
                <th style={{ padding: '8px 6px' }}>State</th>
                <th style={{ padding: '8px 6px' }}>Jurisdiction</th>
                <th style={{ padding: '8px 6px' }}>Cooling</th>
                <th style={{ padding: '8px 6px' }}>Capacity</th>
                <th style={{ padding: '8px 6px' }}>PUE</th>
                <th style={{ padding: '8px 6px' }}>TFLOP/s / W</th>
                <th style={{ padding: '8px 6px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDcs.map((dc) => {
                const isSov = dc.ownership !== 'foreign_us_cloud_act';
                return (
                  <tr key={dc.id} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '9px 6px' }}>
                      <b>{dc.name}</b>
                      <div className="s">{dc.operator} · {dc.suburb}</div>
                    </td>
                    <td style={{ padding: '9px 6px' }}>{dc.state}</td>
                    <td style={{ padding: '9px 6px' }}>
                      <span className={pillCls(isSov ? 'good' : '')}>{OWNERSHIP_LABELS[dc.ownership]}</span>
                    </td>
                    <td style={{ padding: '9px 6px' }}>{COOLING_LABELS[dc.cooling] ?? dc.cooling}</td>
                    <td style={{ padding: '9px 6px' }} className="mono">
                      {dc.capacityMw.value} MW
                    </td>
                    <td style={{ padding: '9px 6px' }} className="mono">
                      {dc.pue.value.toFixed(2)} <span className="s">({dc.pue.kind})</span>
                    </td>
                    <td style={{ padding: '9px 6px' }} className="mono">
                      {dc.tflopsPerW.value.toFixed(2)}
                    </td>
                    <td style={{ padding: '9px 6px' }}>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {isSov ? (
                          <button
                            type="button"
                            className={btnCls('outline')}
                            style={{ padding: '3px 8px', fontSize: '0.8rem' }}
                            onClick={() => prefillPartnerForm(dc)}
                          >
                            Onboard GPUs
                          </button>
                        ) : null}
                        <a
                          href={buildDcIssueUrl(dc)}
                          target="_blank"
                          rel="noreferrer"
                          className={btnCls('ghost')}
                          style={{ padding: '3px 8px', fontSize: '0.8rem', textDecoration: 'none' }}
                        >
                          Update Metrics <ExternalLink size={12} style={{ display: 'inline', marginLeft: 3 }} />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Direct Onboarding Form -> POST /api/marketplace/offer */}
      <section id="partner-intake-form" className={cardCls(false, 'panel')} style={{ marginTop: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Server size={18} aria-hidden="true" />
          <h2 style={{ margin: 0 }}>
            Register Sovereign GPU Capacity or Sponsor Cohort 1{' '}
            <span className="note">recorded privately for Nothing Up operators — never exposed publicly</span>
          </h2>
        </div>
        <p className="s" style={{ marginTop: 6 }}>
          Submit either a Cohort 1 AUD credit sponsorship proposal or 1–8+ SSH GPU test nodes. Once verified, our
          operations team provisions your <code>fleet.au_dc_nodes</code> entry and sponsor pool badge within 48 hours.
        </p>

        {submittedOfferId !== null ? (
          <div className="bay" style={{ padding: 16, borderRadius: 8, border: '1px solid var(--good)', marginTop: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--good)', fontWeight: 700 }}>
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Compute partnership proposal #{submittedOfferId} recorded.</span>
            </div>
            <p className="s" style={{ marginTop: 6, marginBottom: 0 }}>
              Thank you — Nothing Up&apos;s infrastructure team will follow up at <b>{contact}</b> to coordinate SSH
              preflight (`thorp-box`) or Cohort 1 sponsor pool attribution.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12, marginTop: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="s">Data Centre Operator / Organisation *</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. ResetData, Firmus, NEXTDC, Macquarie, Sharon AI"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 10px', font: 'inherit' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="s">Partnerships / Engineering Email *</span>
                <input
                  type="email"
                  required
                  placeholder="partnerships@operator.com.au"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 10px', font: 'inherit' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="s">Facility &amp; Australian State *</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. AI-F1 Melbourne CBD, VIC"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 10px', font: 'inherit' }}
                />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="s">Partnership Mode</span>
                <Select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 10px', font: 'inherit' }}
                >
                  <option value="Option B · Zero-cash off-peak / unallocated SSH GPU pool">
                    Option B · Zero-cash off-peak / unallocated SSH GPU pool
                  </option>
                  <option value="Option A · Cohort 1 Pooled Credit Grant (A$100k AUD)">
                    Option A · Cohort 1 Pooled Credit Grant (A$100k AUD)
                  </option>
                  <option value="Hybrid · Founding Credit Pool + Dedicated Bare-Metal Node">
                    Hybrid · Founding Credit Pool + Dedicated Bare-Metal Node
                  </option>
                </Select>
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="s">GPU Model / Cluster Spec *</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. 8x H100 SXM 80GB or 4x L40S 48GB"
                  value={hardware}
                  onChange={(e) => setHardware(e.target.value)}
                  style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 10px', font: 'inherit' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="s">Total GPUs Offered</span>
                <input
                  type="number"
                  min={1}
                  max={4096}
                  value={gpus}
                  onChange={(e) => setGpus(Math.max(1, Number(e.target.value) || 1))}
                  style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 10px', font: 'inherit' }}
                />
              </label>
            </div>

            <label style={{ display: 'grid', gap: 4 }}>
              <span className="s">Cooling, PUE, Window Constraints, or SSH Bastion Notes</span>
              <textarea
                rows={3}
                placeholder="Optional: off-peak hours (e.g. 20:00–07:00 AEST + solar-surplus weekends), liquid/immersion cooling details, or Cohort 1 co-branding preferences."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '8px 10px', font: 'inherit' }}
              />
            </label>

            {submitError ? (
              <div className="s" style={{ color: 'var(--bad)' }}>
                {submitError}
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <button type="submit" className={btnCls('default')} disabled={submitting}>
                <Cpu size={15} style={{ display: 'inline', marginRight: 6 }} aria-hidden="true" />
                {submitting ? 'Recording proposal…' : 'Submit Compute Partnership Proposal'}
              </button>
              <a href="/universities" className={btnCls('outline')} style={{ textDecoration: 'none' }}>
                See Cohort 1 Australian Universities →
              </a>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

export default withErrorBoundary(ComputePartners, 'ComputePartners');
