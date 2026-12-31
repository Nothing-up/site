// Australian Sovereign Compute Partners (/partners/compute):
// Calm, conversion-focused partner onboarding page for Australian data centres:
//   1. Focused hero + 1 primary CTA + quiet Partner Portal link
//   2. Two crisp partnership pathways (Idle GPU Harvesting vs Cohort 1 Credit Grant)
//   3. Compact Proof & Attribution preview + single link to the Open AU DC Registry on /market
//   4. Context-aware 4-field (+ conditional hardware) intake form -> POST /api/marketplace/offer (emails justin@nothingup.org)
//   5. Collapsible Slurm (Mode B / Mode A) & SSH technical integration workbench (auto-opens on deep links)

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ApiError, api } from '@/lib/api';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Cpu,
  Lock,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import {
  AU_DATACENTRES,
  registryWeightedTflopsPerW,
  type AuDataCentreRecord,
} from '@nothingup/games/masaq-risk/sim/auDatacentres';
import '@/styles/first-cards.css';
import '@/styles/compute-partners.css';
import { DISCORD_URL } from '@/lib/links';
import { btnCls, cardCls, pillCls } from '@/lib/ui';
import { sectionProps } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { Select } from '@/components/ui/select';
import { scrollMotion } from '@/lib/pageScroll';

type IntegrationTab = 'mode_b' | 'mode_a' | 'ssh';

const COOLING_LABELS: Record<string, string> = {
  immersion: 'Liquid immersion',
  direct_liquid: 'Direct-to-chip liquid',
  air: 'Air-cooled',
};

const NEM_BY_STATE: Record<string, string> = {
  VIC: 'VIC1',
  NSW: 'NSW1',
  ACT: 'NSW1',
  QLD: 'QLD1',
  SA: 'SA1',
  TAS: 'TAS1',
  WA: 'WEM',
};

const PARTNERSHIP_MODES = [
  'Slurm Mode B (Outbound Bridge)',
  'Slurm Mode A (REST / SSH)',
  'Standalone SSH GPU Pool',
  'Cohort 1 Credit Grant (A$100k)',
  'Hybrid (Grant + Idle GPUs)',
] as const;

const CREDIT_GRANT_MODE = PARTNERSHIP_MODES[3];

function shortFacilityLabel(dc: AuDataCentreRecord): string {
  return dc.name.includes(`(${dc.state})`) ? dc.name : `${dc.name} · ${dc.state}`;
}

function ComputePartners() {
  const sovereignDcs = useMemo(
    () => AU_DATACENTRES.filter((d) => d.ownership !== 'foreign_us_cloud_act'),
    [],
  );

  const defaultDc =
    sovereignDcs.find((d) => d.id === 'resetdata_mel_syd') ??
    sovereignDcs.find((d) => d.id === 'firmus_tas') ??
    sovereignDcs[0];

  // Attribution preview state (explicit picker avoids leaking ResetData into CLI snippets before user picks)
  const [previewDcId, setPreviewDcId] = useState<string>(defaultDc?.id ?? '');
  const [hasPickedFacility, setHasPickedFacility] = useState(false);
  const [showPassportJson, setShowPassportJson] = useState(false);

  // Technical workbench state (collapsed by default so exec sponsors aren't blocked by bash configs)
  const [showTechSetup, setShowTechSetup] = useState(false);
  const [integrationTab, setIntegrationTab] = useState<IntegrationTab>('mode_b');
  const [showCustomise, setShowCustomise] = useState(false);
  const [slurmProdPartition, setSlurmProdPartition] = useState('production');
  const [slurmIdlePartition, setSlurmIdlePartition] = useState('nothingup-idle');
  const [slurmNodes, setSlurmNodes] = useState('gpu-[001-032]');
  const [slurmGraceS, setSlurmGraceS] = useState(90);
  const [slurmRuntime, setSlurmRuntime] = useState<'pyxis' | 'apptainer' | 'docker'>('pyxis');
  const [nemRegion, setNemRegion] = useState<string>('VIC1');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Context-aware intake form -> POST /api/marketplace/offer (persists & emails justin@nothingup.org)
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [availability, setAvailability] = useState<string>(PARTNERSHIP_MODES[0]);
  const [prefillDcId, setPrefillDcId] = useState<string>('');
  const [location, setLocation] = useState('');
  const [hardware, setHardware] = useState('');
  const [gpus, setGpus] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedOfferId, setSubmittedOfferId] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isCreditOnly = availability === CREDIT_GRANT_MODE;

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const p = params.get('integration');
      const wantsTech =
        p === 'mode_b' ||
        p === 'mode_a' ||
        p === 'ssh' ||
        window.location.hash === '#integration-architecture';
      if (p === 'mode_b' || p === 'mode_a' || p === 'ssh') {
        setIntegrationTab(p);
      }
      if (wantsTech) {
        setShowTechSetup(true);
      }
    } catch {
      // ignore outside browser
    }
  }, []);

  const previewDc = useMemo(
    () => sovereignDcs.find((d) => d.id === previewDcId) ?? defaultDc,
    [sovereignDcs, previewDcId, defaultDc],
  );

  const copySnippet = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    });
  };

  const applyFacilitySelection = (dc: AuDataCentreRecord, { fillForm }: { fillForm: boolean }) => {
    setPreviewDcId(dc.id);
    setHasPickedFacility(true);
    setNemRegion(NEM_BY_STATE[dc.state] ?? 'VIC1');
    if (fillForm) {
      setPrefillDcId(dc.id);
      setName(dc.operator);
      setLocation(`${dc.name} · ${dc.state}`);
    }
  };

  const jumpToForm = (mode?: string) => {
    if (mode) setAvailability(mode);
    document.getElementById('partner-intake-form')?.scrollIntoView({ behavior: scrollMotion(), block: 'start' });
  };

  const openTechSetup = (tab?: IntegrationTab) => {
    if (tab) setIntegrationTab(tab);
    setShowTechSetup(true);
    window.setTimeout(() => {
      document.getElementById('integration-architecture')?.scrollIntoView({ behavior: scrollMotion(), block: 'start' });
    }, 30);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      const parsedGpus = Math.max(1, Number.parseInt(gpus, 10) || 1);
      const data = await api.post<{ id?: number }>('/api/marketplace/offer', {
        name: name.trim(),
        contact: contact.trim(),
        hardware: isCreditOnly ? '' : hardware.trim(),
        gpus: isCreditOnly ? 1 : parsedGpus,
        availability: availability.trim(),
        location: isCreditOnly ? '' : location.trim(),
        notes: notes.trim(),
      });
      setSubmittedOfferId(data.id ?? 1);
    } catch (err) {
      const detail =
        err instanceof ApiError && err.data && typeof err.data === 'object' && 'detail' in err.data && typeof (err.data as { detail?: unknown }).detail === 'string'
          ? (err.data as { detail: string }).detail
          : '';
      setSubmitError(detail || (err instanceof Error ? err.message : 'Could not reach /api/marketplace/offer.'));
    } finally {
      setSubmitting(false);
    }
  };

  const clusterSlug = useMemo(() => {
    if (!hasPickedFacility || !previewDc) return '<your-cluster-id>';
    const shortOp = previewDc.operator.split('(')[0].trim();
    const base = `${shortOp}-${nemRegion}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `${base || 'au-dc'}-slurm-01`;
  }, [hasPickedFacility, previewDc, nemRegion]);

  const slurmConfSnippet = useMemo(
    () =>
      `# /etc/slurm/slurm.conf — Overlapping idle scavenger partition
PreemptType=preempt/partition_prio
PreemptMode=CANCEL
PreemptExemptTime=0

# Paying enterprise tenants (always preempt idle runs immediately)
PartitionName=${slurmProdPartition} Nodes=${slurmNodes} \\
  PriorityTier=100 PreemptMode=OFF Default=YES State=UP

# Nothing Up idle pool on the exact same physical GPUs
PartitionName=${slurmIdlePartition} Nodes=${slurmNodes} \\
  PriorityTier=1 PreemptMode=CANCEL GraceTime=${slurmGraceS} \\
  MaxTime=12:00:00 AllowAccounts=nothingup State=UP

Epilog=/etc/slurm/epilog.d/90-nothingup-wipe.sh`,
    [slurmProdPartition, slurmNodes, slurmIdlePartition, slurmGraceS],
  );

  const modeBBridgeCmd = useMemo(
    () =>
      `# Runs inside your management VLAN — outbound HTTPS only, zero open ports
export NOTHINGUP_API_KEY="nu_live_<your_partner_key>"

nothingup slurm bridge \\
  --cluster-id ${clusterSlug} \\
  --partition ${slurmIdlePartition} \\
  --api-url https://nothingup.org \\
  --work-root /scratch/nothingup \\
  --poll-seconds 30`,
    [clusterSlug, slurmIdlePartition],
  );

  const modeAPushCmd = useMemo(() => {
    const operatorLabel =
      hasPickedFacility && previewDc ? previewDc.operator.split('(')[0].trim() : 'Australian Partner';
    const facilityLabel = hasPickedFacility && previewDc ? previewDc.name : 'Sovereign AI Hall';
    return `# Mode A · Direct push via slurmrestd REST API (or --mode mode_a_ssh)
export NOTHINGUP_SLURM_TOKEN="<slurmrestd_jwt>"

nothingup slurm register \\
  --cluster-id ${clusterSlug} \\
  --mode mode_a_rest \\
  --operator "${operatorLabel}" \\
  --facility "${facilityLabel}" \\
  --rest-url https://slurm-api.internal:6820 \\
  --rest-token-env NOTHINGUP_SLURM_TOKEN \\
  --partition ${slurmIdlePartition} \\
  --container-runtime ${slurmRuntime} \\
  --gpu-model "H100 SXM" --gpu-count 8 \\
  --grace-time ${slurmGraceS} --nem-region ${nemRegion}`;
  }, [hasPickedFacility, clusterSlug, previewDc, slurmIdlePartition, slurmRuntime, slurmGraceS, nemRegion]);

  const epilogAndNemSnippet = useMemo(
    () =>
      `# /etc/slurm/epilog.d/90-nothingup-wipe.sh (auto-runs after each job)
if [ "\${SLURM_JOB_ACCOUNT:-}" = "nothingup" ]; then
  rm -rf "/tmp/nothingup-\${SLURM_JOB_ID:-}" "/scratch/nothingup/runs/\${SLURM_JOB_ID:-}"
fi

# Optional AEMO NEM (${nemRegion}) spot-price / solar-surplus toggle
# Cheap solar / overnight hydro ->
#   scontrol update PartitionName=${slurmIdlePartition} State=UP
# Peak tariff / demand response ->
#   scontrol update PartitionName=${slurmIdlePartition} State=DRAIN`,
    [nemRegion, slurmIdlePartition],
  );

  const passportPreviewJson = useMemo(() => {
    const dc = previewDc;
    return JSON.stringify(
      {
        passport_version: '2.0',
        model_class: 'on-premise-1b',
        residency: 'au-only',
        licence: 'commercial_permissive',
        compute: {
          provider: 'au-dc',
          scheduler: integrationTab === 'ssh' ? 'ssh' : 'slurm',
          operator: dc?.operator ?? 'Australian Compute Partner',
          facility: dc?.name ?? 'Sovereign AI Hall',
          location: dc ? `${dc.suburb} (${dc.state})` : 'Melbourne, VIC',
          jurisdiction: 'AU (No US CLOUD Act exposure)',
          cooling: dc?.cooling ?? 'direct_liquid',
          pue: dc?.pue.value ?? 1.15,
          cohort_pool: 'Nothing Up Founders · Cohort 1',
        },
      },
      null,
      2,
    );
  }, [previewDc, integrationTab]);

  const secProps = sectionProps('compute-partners');

  return (
    <div {...secProps} className={`${secProps.className ?? ''} cp-page`.trim()}>
      {/* 1. Focused Hero: 1 crisp sentence + 1 primary CTA + quiet portal link */}
      <header className="cp-hero">
        <h1 className="pagetitle">
          Australian Sovereign Compute Partners{' '}
          <span className="q">turn idle Australian GPUs into sovereign AI—with zero paying-tenant risk</span>
        </h1>
        <p className="cp-lead">
          Nothing Up is an Australian non-profit building small open models like{' '}
          <a href="/models/ned-kelly">Ned Kelly</a> in our open-source <a href="/factory">Factory</a> — routing
          small-to-mid-size training runs (100M–7B) onto majority Australian-owned data centres without displacing
          paying enterprise tenants.
        </p>
        <div className="cp-hero-actions">
          <button
            type="button"
            className={btnCls('default', 'h-9 px-4')}
            onClick={() => jumpToForm()}
          >
            Start a partnership <ArrowRight size={15} aria-hidden="true" />
          </button>
          <a href="/partner" className="cp-quiet-link">
            Already a partner? Open Partner Portal →
          </a>
        </div>
      </header>

      {/* 2. Two Clear Pathways (1 primary CTA per card) */}
      <section className="cp-pathways" aria-label="Partnership pathways">
        <article className={cardCls(false, 'bay cp-pathway-card')}>
          <div>
            <div className="cp-pathway-head">
              <h2 className="cp-pathway-title">
                <Terminal size={18} aria-hidden="true" /> Idle GPU Harvesting
              </h2>
              <span className={pillCls('good')}>Zero cash outlay</span>
            </div>
            <p className="s" style={{ marginTop: 8 }}>
              Put unallocated, off-peak, burn-in, or solar-surplus GPUs to work between enterprise contracts with 0%
              paying-tenant SLA impact.
            </p>
            <ul className="cp-pathway-list">
              <li>
                <b>Outbound-only connection — no open firewall ports:</b> runs securely inside your own network (or standalone SSH for smaller pools)
              </li>
              <li>
                <b>90-second automatic handover:</b> pauses cleanly and saves progress the moment a paying tenant job arrives
              </li>
              <li>
                <b>Verified GPU-hour receipts:</b> metered usage feeds Model Passports &amp;{' '}
                <a href="/partner">Partner Portal</a>
              </li>
            </ul>
          </div>
          <div className="cp-pathway-foot">
            <button
              type="button"
              className={btnCls('outline', 'h-9 px-3.5')}
              onClick={() => jumpToForm(PARTNERSHIP_MODES[0])}
            >
              Connect idle GPUs →
            </button>
            <button
              type="button"
              className="cp-quiet-link cp-quiet-btn"
              onClick={() => openTechSetup('mode_b')}
            >
              Technical setup ↓
            </button>
          </div>
        </article>

        <article className={cardCls(false, 'bay cp-pathway-card')}>
          <div>
            <div className="cp-pathway-head">
              <h2 className="cp-pathway-title">
                <Sparkles size={18} aria-hidden="true" /> Cohort 1 Sovereign Credit Grant
              </h2>
              <span className={pillCls('')}>A$100k AUD pool</span>
            </div>
            <p className="s" style={{ marginTop: 8 }}>
              Anchor 10 Australian university AI startup teams at A$500/month (0% equity) before foreign cloud credits
              lock them into US CLOUD Act infrastructure.
            </p>
            <ul className="cp-pathway-list">
              <li>
                <b>Founding Partner Badge</b> on every Cohort 1 founder&apos;s training dashboard
              </li>
              <li>
                <b>Permanent Model Passport attribution</b> on every checkpoint, GGUF, and Hugging Face card
              </li>
              <li>
                <b>Direct onshore pipeline</b> as graduating startups move into paid production inference
              </li>
            </ul>
          </div>
          <div className="cp-pathway-foot">
            <button
              type="button"
              className={btnCls('outline', 'h-9 px-3.5')}
              onClick={() => jumpToForm(CREDIT_GRANT_MODE)}
            >
              Sponsor Cohort 1 →
            </button>
            <a href="/universities" className="cp-quiet-link">
              Cohort 1 universities →
            </a>
          </div>
        </article>
      </section>

      {/* 3. Proof & Attribution (clean 2-card preview + single link to full /market registry) */}
      <section className={cardCls(false, 'panel')}>
        <div className="cp-sec-head">
          <div>
            <h2 className="cp-sec-title">Permanent Facility Attribution</h2>
            <p className="cp-sec-sub">
              Every Cohort 1 founder dashboard and trained model carries your facility, cooling profile, and Australian
              jurisdiction permanently.
            </p>
          </div>
          <label className="cp-picker-label">
            <span className="s">Preview facility</span>
            <Select
              value={previewDcId}
              onChange={(e) => {
                const found = sovereignDcs.find((d) => d.id === e.target.value);
                if (found) applyFacilitySelection(found, { fillForm: false });
              }}
              className="cp-input cp-picker-select"
            >
              {sovereignDcs.map((dc) => (
                <option key={dc.id} value={dc.id}>
                  {shortFacilityLabel(dc)}
                </option>
              ))}
            </Select>
          </label>
        </div>

        <div className="cp-attr-grid">
          <div className="cp-attr-card">
            <span className="cp-code-label">Founder Training Dashboard Badge</span>
            <div>
              <div className="cp-badge-operator">
                <ShieldCheck size={16} style={{ color: 'var(--good)', flex: 'none' }} aria-hidden="true" />
                <span>Powered by {previewDc?.operator ?? 'Australian Sovereign Partner'}</span>
              </div>
              <div className="s" style={{ marginTop: 4 }}>
                {previewDc ? `${previewDc.name} · ${previewDc.suburb} (${previewDc.state})` : 'Melbourne, VIC'}
              </div>
              <div className="s cp-badge-subline">Cohort 1 · A$500 / mo · 0% equity</div>
            </div>
            <div className="cp-badge-pills">
              <span className={pillCls('good')}>AU Residency</span>
              <span className={pillCls('')}>{COOLING_LABELS[previewDc?.cooling ?? 'direct_liquid']}</span>
              <span className={pillCls('')}>PUE {(previewDc?.pue.value ?? 1.15).toFixed(2)}</span>
            </div>
          </div>

          <div className="cp-attr-card">
            <div className="cp-attr-card-head">
              <span className="cp-code-label">Signed Model Passport Provenance</span>
              <button
                type="button"
                className="cp-copy-btn"
                onClick={() => setShowPassportJson((v) => !v)}
              >
                {showPassportJson ? 'Summary view' : 'View JSON'}
              </button>
            </div>
            {showPassportJson ? (
              <pre className="mono cp-pre cp-pre-inline">{passportPreviewJson}</pre>
            ) : (
              <dl className="cp-kv">
                <dt>Operator</dt>
                <dd>{previewDc?.operator ?? 'Australian Sovereign Partner'}</dd>
                <dt>Facility</dt>
                <dd>{previewDc ? `${previewDc.name} · ${previewDc.state}` : 'Melbourne, VIC'}</dd>
                <dt>Jurisdiction</dt>
                <dd>Australia (No US CLOUD Act exposure)</dd>
                <dt>Efficiency</dt>
                <dd>
                  {COOLING_LABELS[previewDc?.cooling ?? 'direct_liquid']} · PUE{' '}
                  {(previewDc?.pue.value ?? 1.15).toFixed(2)}
                </dd>
              </dl>
            )}
          </div>
        </div>

        <div className="cp-registry-bar">
          <div className="s">
            <b>Open Australian Data Centre Registry:</b> {AU_DATACENTRES.length} tracked campuses · sovereign average{' '}
            <b>{registryWeightedTflopsPerW().toFixed(2)} TFLOP/s per W</b>.
          </div>
          <a href="/market" className="cp-quiet-link">
            Browse all {AU_DATACENTRES.length} campuses on Compute Market →
          </a>
        </div>
      </section>

      {/* 4. Context-Aware Onboarding Form -> POST /api/marketplace/offer (emails justin@nothingup.org) */}
      <section id="partner-intake-form" className={cardCls(false, 'panel')}>
        <div className="cp-sec-head">
          <div>
            <h2 className="cp-sec-title cp-title-icon">
              <Server size={16} aria-hidden="true" /> Start a Compute Partnership
            </h2>
            <p className="cp-sec-sub">
              Sent privately to Justin (<code>justin@nothingup.org</code>) and never exposed publicly. We respond within
              48 hours with <a href="/partner">Partner Portal</a> access and next steps.
            </p>
          </div>
        </div>

        {submittedOfferId !== null ? (
          <div className="cp-attr-card cp-success-card" role="status" aria-live="polite">
            <div className="cp-success-head">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Compute partnership proposal #{submittedOfferId} recorded.</span>
            </div>
            <p className="s" style={{ margin: 0 }}>
              We&apos;ve notified <b>justin@nothingup.org</b> and will follow up at <b>{contact}</b> within 48 hours to
              coordinate {isCreditOnly ? 'Cohort 1 sponsorship' : 'Slurm/SSH preflight'}.
            </p>
            <div>
              <button
                type="button"
                className="cp-quiet-link cp-quiet-btn"
                onClick={() => {
                  setSubmittedOfferId(null);
                  setSubmitError(null);
                }}
              >
                Submit another enquiry
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="cp-form">
            <div className="cp-form-row">
              <label className="cp-field">
                <span className="cp-field-label">Organisation *</span>
                <input
                  type="text"
                  required
                  className="cp-input"
                  placeholder="e.g. ResetData, Firmus, NEXTDC, CDC"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label className="cp-field">
                <span className="cp-field-label">Work Email *</span>
                <input
                  type="email"
                  required
                  className="cp-input"
                  placeholder="partnerships@operator.com.au"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </label>
            </div>

            <div className={isCreditOnly ? 'cp-form-row-1' : 'cp-form-row'}>
              <label className="cp-field">
                <span className="cp-field-label">Partnership Path</span>
                <Select value={availability} onChange={(e) => setAvailability(e.target.value)} className="cp-input">
                  {PARTNERSHIP_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </label>

              {!isCreditOnly ? (
                <label className="cp-field">
                  <span className="cp-field-label">Pre-fill from AU Registry (optional)</span>
                  <Select
                    value={prefillDcId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPrefillDcId(val);
                      const found = sovereignDcs.find((d) => d.id === val);
                      if (found) applyFacilitySelection(found, { fillForm: true });
                    }}
                    className="cp-input"
                    placeholder="Select a listed campus…"
                  >
                    <option value="">Custom facility (enter below)</option>
                    {sovereignDcs.map((dc) => (
                      <option key={dc.id} value={dc.id}>
                        {shortFacilityLabel(dc)}
                      </option>
                    ))}
                  </Select>
                </label>
              ) : null}
            </div>

            {!isCreditOnly ? (
              <div className="cp-form-row-hw">
                <label className="cp-field">
                  <span className="cp-field-label">Facility &amp; State *</span>
                  <input
                    type="text"
                    required
                    className="cp-input"
                    placeholder="e.g. AI-F1 Melbourne, VIC"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </label>
                <label className="cp-field">
                  <span className="cp-field-label">GPU Model / Cluster Spec *</span>
                  <input
                    type="text"
                    required
                    className="cp-input"
                    placeholder="e.g. 8x NVIDIA H100 SXM 80GB"
                    value={hardware}
                    onChange={(e) => setHardware(e.target.value)}
                  />
                </label>
                <label className="cp-field">
                  <span className="cp-field-label">Total GPUs</span>
                  <input
                    type="number"
                    min={1}
                    max={4096}
                    className="cp-input"
                    placeholder="e.g. 8"
                    value={gpus}
                    onChange={(e) => setGpus(e.target.value)}
                  />
                </label>
              </div>
            ) : null}

            <label className="cp-field">
              <span className="cp-field-label">Notes (optional)</span>
              <textarea
                rows={2}
                className="cp-textarea"
                placeholder={
                  isCreditOnly
                    ? 'Optional: sponsorship scope, preferred universities, or timeline'
                    : 'Optional: off-peak / solar-surplus windows, cooling profile, IRAP VLAN notes'
                }
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>

            {submitError ? (
              <div className="cp-form-error" role="alert">
                {submitError} — you can also reach us{' '}
                <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer">
                  on Discord
                </a>
                .
              </div>
            ) : null}

            <div className="cp-form-actions">
              <button type="submit" className={btnCls('default', 'h-9 px-4')} disabled={submitting}>
                <Cpu size={15} aria-hidden="true" />
                {submitting ? 'Submitting…' : 'Submit Partnership Proposal'}
              </button>
              <a href="/universities" className="cp-quiet-link">
                See Cohort 1 Universities →
              </a>
            </div>
          </form>
        )}
      </section>

      {/* 5. Collapsible Technical Setup (for infra teams; auto-opens on ?integration= or #integration-architecture) */}
      <section id="integration-architecture" className={cardCls(false, 'panel')}>
        <div className="cp-sec-head">
          <div>
            <h2 className="cp-sec-title">Technical Setup (For Infra Engineers)</h2>
            <p className="cp-sec-sub">
              Uses only idle GPUs on existing racks — paying jobs always take priority, and background runs save progress
              and yield automatically within 90 seconds.
            </p>
          </div>
          <button
            type="button"
            className={btnCls('outline', 'h-8 px-3')}
            aria-expanded={showTechSetup}
            onClick={() => setShowTechSetup((v) => !v)}
          >
            {showTechSetup ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
            {showTechSetup ? 'Hide Slurm & SSH configs' : 'View Slurm & SSH configs'}
          </button>
        </div>

        <div className="cp-steps">
          <div className="cp-step">
            <span className="cp-step-num">Step 1</span>
            <strong>Uses only idle GPUs</strong>
            <p>15 lines of scheduler configuration sit underneath paying workloads — no dedicated racks needed.</p>
          </div>
          <div className="cp-step">
            <span className="cp-step-num">Step 2</span>
            <strong>Outbound-only connection</strong>
            <p>No open firewall ports required — or connect directly over REST or SSH if your team prefers.</p>
          </div>
          <div className="cp-step">
            <span className="cp-step-num">Step 3</span>
            <strong>90-second automatic handover</strong>
            <p>Paying job arrives → training saves cleanly → scratch space is wiped and GPUs return immediately.</p>
          </div>
        </div>

        {showTechSetup ? (
          <>
            <div className="cp-tab-bar">
              <div className="cp-tabs" role="tablist" aria-label="Integration modes">
                <button
                  type="button"
                  role="tab"
                  aria-selected={integrationTab === 'mode_b'}
                  className={btnCls(integrationTab === 'mode_b' ? 'default' : 'outline', 'h-8 px-3')}
                  onClick={() => setIntegrationTab('mode_b')}
                >
                  <Lock size={13} aria-hidden="true" /> Mode B · Outbound
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={integrationTab === 'mode_a'}
                  className={btnCls(integrationTab === 'mode_a' ? 'default' : 'outline', 'h-8 px-3')}
                  onClick={() => setIntegrationTab('mode_a')}
                >
                  <Zap size={13} aria-hidden="true" /> Mode A · Push
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={integrationTab === 'ssh'}
                  className={btnCls(integrationTab === 'ssh' ? 'default' : 'outline', 'h-8 px-3')}
                  onClick={() => setIntegrationTab('ssh')}
                >
                  <Terminal size={13} aria-hidden="true" /> Standalone SSH
                </button>
              </div>

              {integrationTab !== 'ssh' ? (
                <button
                  type="button"
                  className={btnCls('outline', 'h-8 px-3')}
                  aria-expanded={showCustomise}
                  onClick={() => setShowCustomise((v) => !v)}
                >
                  <SlidersHorizontal size={13} aria-hidden="true" />
                  {showCustomise ? 'Hide settings' : 'Customise partition & NEM'}
                </button>
              ) : null}
            </div>

            {integrationTab !== 'ssh' && showCustomise ? (
              <div className="cp-customise-grid">
                <label className="cp-field">
                  <span className="cp-field-label">Paying Partition</span>
                  <input
                    type="text"
                    className="cp-input"
                    value={slurmProdPartition}
                    onChange={(e) => setSlurmProdPartition(e.target.value)}
                  />
                </label>
                <label className="cp-field">
                  <span className="cp-field-label">Idle Scavenger Partition</span>
                  <input
                    type="text"
                    className="cp-input"
                    value={slurmIdlePartition}
                    onChange={(e) => setSlurmIdlePartition(e.target.value)}
                  />
                </label>
                <label className="cp-field">
                  <span className="cp-field-label">GPU Node Range</span>
                  <input
                    type="text"
                    className="cp-input"
                    value={slurmNodes}
                    onChange={(e) => setSlurmNodes(e.target.value)}
                  />
                </label>
                <label className="cp-field">
                  <span className="cp-field-label">Preemption GraceTime</span>
                  <Select
                    value={String(slurmGraceS)}
                    onChange={(e) => setSlurmGraceS(Number(e.target.value) || 90)}
                    className="cp-input"
                  >
                    <option value="30">30s (rapid handoff)</option>
                    <option value="60">60s</option>
                    <option value="90">90s (recommended)</option>
                    <option value="120">120s</option>
                  </Select>
                </label>
                <label className="cp-field">
                  <span className="cp-field-label">Container Runtime</span>
                  <Select
                    value={slurmRuntime}
                    onChange={(e) => setSlurmRuntime(e.target.value as 'pyxis' | 'apptainer' | 'docker')}
                    className="cp-input"
                  >
                    <option value="pyxis">Pyxis / Enroot (DGX/HGX)</option>
                    <option value="apptainer">Apptainer (rootless)</option>
                    <option value="docker">Docker (--rm --gpus all)</option>
                  </Select>
                </label>
                <label className="cp-field">
                  <span className="cp-field-label">AEMO NEM Region</span>
                  <Select value={nemRegion} onChange={(e) => setNemRegion(e.target.value)} className="cp-input">
                    <option value="VIC1">VIC1 · Victoria</option>
                    <option value="NSW1">NSW1 · NSW / ACT</option>
                    <option value="TAS1">TAS1 · Tasmania</option>
                    <option value="SA1">SA1 · South Australia</option>
                    <option value="QLD1">QLD1 · Queensland</option>
                    <option value="WEM">WEM · Western Australia</option>
                  </Select>
                </label>
              </div>
            ) : null}

            {integrationTab === 'mode_b' ? (
              <div className="cp-code-stack">
                <p className="s" style={{ margin: 0 }}>
                  <b>Recommended for IRAP &amp; sovereign VLANs.</b> Zero inbound ports: the bridge polls local{' '}
                  <code>sinfo</code>, claims queued Australian runs over outbound HTTPS, submits local{' '}
                  <code>sbatch</code>, and streams verified <code>sacct</code> GPU-hours to your{' '}
                  <a href="/partner">Partner Portal</a>.
                </p>

                <div className="cp-code-card">
                  <div className="cp-code-head">
                    <span className="cp-code-label">1 · Overlapping scavenger partition (/etc/slurm/slurm.conf)</span>
                    <button
                      type="button"
                      className="cp-copy-btn"
                      onClick={() => copySnippet('slurm_conf', slurmConfSnippet)}
                    >
                      {copiedKey === 'slurm_conf' ? <Check size={12} /> : <Copy size={12} />}
                      {copiedKey === 'slurm_conf' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="cp-pre-wrap">
                    <pre className="mono cp-pre">{slurmConfSnippet}</pre>
                  </div>
                </div>

                <div className="cp-code-card">
                  <div className="cp-code-head">
                    <span className="cp-code-label">2 · Run outbound-only bridge inside your management VLAN</span>
                    <button
                      type="button"
                      className="cp-copy-btn"
                      onClick={() => copySnippet('mode_b', modeBBridgeCmd)}
                    >
                      {copiedKey === 'mode_b' ? <Check size={12} /> : <Copy size={12} />}
                      {copiedKey === 'mode_b' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="cp-pre-wrap">
                    <pre className="mono cp-pre">{modeBBridgeCmd}</pre>
                  </div>
                </div>

                <details className="cp-details">
                  <summary>
                    <span>Optional: Post-job GPU wipe (epilog.sh) &amp; AEMO NEM ({nemRegion}) drain hook</span>
                    <ChevronDown size={15} aria-hidden="true" />
                  </summary>
                  <div className="cp-details-body">
                    <div className="cp-code-card">
                      <div className="cp-code-head">
                        <span className="cp-code-label">Epilog wipe &amp; NEM power toggle</span>
                        <button
                          type="button"
                          className="cp-copy-btn"
                          onClick={() => copySnippet('epilog_nem', epilogAndNemSnippet)}
                        >
                          {copiedKey === 'epilog_nem' ? <Check size={12} /> : <Copy size={12} />}
                          {copiedKey === 'epilog_nem' ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                      <div className="cp-pre-wrap">
                        <pre className="mono cp-pre">{epilogAndNemSnippet}</pre>
                      </div>
                    </div>
                  </div>
                </details>
              </div>
            ) : integrationTab === 'mode_a' ? (
              <div className="cp-code-stack">
                <p className="s" style={{ margin: 0 }}>
                  <b>
                    For AI factories exposing a scoped <code>slurmrestd</code> endpoint or login SSH over
                    WireGuard/Tailscale.
                  </b>{' '}
                  Nothing Up probes idle capacity directly, submits containerised jobs ({slurmRuntime}), and reconciles
                  completions or preemptions cleanly.
                </p>

                <div className="cp-code-card">
                  <div className="cp-code-head">
                    <span className="cp-code-label">1 · Overlapping scavenger partition (/etc/slurm/slurm.conf)</span>
                    <button
                      type="button"
                      className="cp-copy-btn"
                      onClick={() => copySnippet('slurm_conf_a', slurmConfSnippet)}
                    >
                      {copiedKey === 'slurm_conf_a' ? <Check size={12} /> : <Copy size={12} />}
                      {copiedKey === 'slurm_conf_a' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="cp-pre-wrap">
                    <pre className="mono cp-pre">{slurmConfSnippet}</pre>
                  </div>
                </div>

                <div className="cp-code-card">
                  <div className="cp-code-head">
                    <span className="cp-code-label">2 · Register Mode A cluster (slurmrestd or SSH)</span>
                    <button
                      type="button"
                      className="cp-copy-btn"
                      onClick={() => copySnippet('mode_a', modeAPushCmd)}
                    >
                      {copiedKey === 'mode_a' ? <Check size={12} /> : <Copy size={12} />}
                      {copiedKey === 'mode_a' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="cp-pre-wrap">
                    <pre className="mono cp-pre">{modeAPushCmd}</pre>
                  </div>
                </div>
              </div>
            ) : (
              <div className="cp-code-stack">
                <div className="cp-attr-card">
                  <p className="s" style={{ margin: 0 }}>
                    <b>Fastest path for 1–8+ standalone or burn-in GPU servers without Slurm.</b> Provision a scoped SSH
                    key on an isolated VLAN; Nothing Up atomically leases idle nodes, runs our signed container (
                    <code>docker run --rm --gpus all</code>), pulls checkpoints home, and wipes every tenant workspace
                    before returning the node to <code>idle</code>.
                  </p>
                  <p className="s" style={{ margin: 0 }}>
                    When your racks move onto Slurm, switch directly to Mode B or Mode A—both report into the exact
                    same <a href="/partner">Partner Portal</a> and Model Passport ledger.
                  </p>
                </div>
              </div>
            )}
          </>
        ) : null}
      </section>
    </div>
  );
}

export default withErrorBoundary(ComputePartners, 'ComputePartners');
