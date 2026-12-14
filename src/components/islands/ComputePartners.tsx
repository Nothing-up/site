// Australian Sovereign Compute Partners (/partners/compute):
// Simplified, high-contrast partner onboarding page for Australian data centres:
//   1. Hero, primary CTA & 3-item trust strip
//   2. Two clear partnership pathways (Idle GPU Harvesting vs Cohort 1 Credit Grant)
//   3. Progressive-disclosure Slurm (Mode B / Mode A) & SSH integration workbench
//   4. Compact Partner Attribution preview & expandable AU DC Registry
//   5. Streamlined 5-field partnership intake form

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Cpu,
  ExternalLink,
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
  buildDcIssueUrl,
  registryWeightedTflopsPerW,
  type AuDataCentreRecord,
} from '@nothingup/games/masaq-risk/sim/auDatacentres';
import '@/styles/first-cards.css';
import '@/styles/compute-partners.css';
import { btnCls, cardCls, pillCls } from '@/lib/ui';
import { sectionProps } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { Select } from '@/components/ui/select';

type IntegrationTab = 'mode_b' | 'mode_a' | 'ssh';
type OwnershipFilter = 'sovereign' | 'all' | 'foreign';

const COOLING_LABELS: Record<string, string> = {
  immersion: 'Liquid immersion',
  direct_liquid: 'Direct-to-chip liquid',
  air: 'Air-cooled',
};

const OWNERSHIP_LABELS: Record<AuDataCentreRecord['ownership'], string> = {
  au_sovereign: 'AU Sovereign',
  au_super_backed: 'AU Super-Backed',
  foreign_us_cloud_act: 'Foreign / CLOUD Act',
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
  'Slurm Mode B · Outbound Bridge (zero inbound ports)',
  'Slurm Mode A · Coordinator Push (slurmrestd / SSH)',
  'Standalone SSH GPU Pool (no Slurm)',
  'Cohort 1 Credit Grant (A$100k AUD pool)',
  'Hybrid · Credit Pool + Idle Slurm Scavenger',
] as const;

function ComputePartners() {
  const sovereignDcs = useMemo(
    () => AU_DATACENTRES.filter((d) => d.ownership !== 'foreign_us_cloud_act'),
    [],
  );

  const defaultDc =
    sovereignDcs.find((d) => d.id === 'resetdata_mel_syd') ??
    sovereignDcs.find((d) => d.id === 'firmus_tas') ??
    sovereignDcs[0];

  // Integration workbench state (progressive disclosure for customization knobs)
  const [integrationTab, setIntegrationTab] = useState<IntegrationTab>('mode_b');
  const [showCustomise, setShowCustomise] = useState(false);
  const [slurmProdPartition, setSlurmProdPartition] = useState('production');
  const [slurmIdlePartition, setSlurmIdlePartition] = useState('nothingup-idle');
  const [slurmNodes, setSlurmNodes] = useState('gpu-[001-032]');
  const [slurmGraceS, setSlurmGraceS] = useState(90);
  const [slurmRuntime, setSlurmRuntime] = useState<'pyxis' | 'apptainer' | 'docker'>('pyxis');
  const [nemRegion, setNemRegion] = useState<string>(NEM_BY_STATE[defaultDc?.state ?? 'VIC'] ?? 'VIC1');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Attribution proof state (single facility picker + optional raw JSON toggle)
  const [previewDcId, setPreviewDcId] = useState<string>(defaultDc?.id ?? '');
  const [showPassportJson, setShowPassportJson] = useState(false);

  // Registry drawer state (collapsed by default to keep conversion funnel lean)
  const [showRegistry, setShowRegistry] = useState(false);
  const [registryFilter, setRegistryFilter] = useState<OwnershipFilter>('sovereign');

  // Streamlined intake form -> POST /api/marketplace/offer
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [location, setLocation] = useState('');
  const [availability, setAvailability] = useState<string>(PARTNERSHIP_MODES[0]);
  const [hardware, setHardware] = useState('8x NVIDIA H100 SXM 80GB');
  const [gpus, setGpus] = useState(8);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedOfferId, setSubmittedOfferId] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search).get('integration');
      if (p === 'mode_b' || p === 'mode_a' || p === 'ssh') setIntegrationTab(p);
    } catch {
      // ignore outside browser
    }
  }, []);

  const previewDc = useMemo(
    () => sovereignDcs.find((d) => d.id === previewDcId) ?? defaultDc,
    [sovereignDcs, previewDcId, defaultDc],
  );

  const filteredDcs = useMemo(() => {
    if (registryFilter === 'sovereign') return sovereignDcs;
    if (registryFilter === 'foreign') return AU_DATACENTRES.filter((d) => d.ownership === 'foreign_us_cloud_act');
    return AU_DATACENTRES;
  }, [registryFilter, sovereignDcs]);

  const copySnippet = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    });
  };

  const jumpToForm = (mode?: string, dc?: AuDataCentreRecord) => {
    if (mode) setAvailability(mode);
    if (dc) {
      setName(dc.operator);
      setLocation(`${dc.name} · ${dc.state}`);
      setPreviewDcId(dc.id);
      setNemRegion(NEM_BY_STATE[dc.state] ?? 'VIC1');
    }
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
          ? `${err.message} — if viewing a static preview, email Justin directly or open an issue in Nothing-up/site.`
          : 'Could not reach /api/marketplace/offer.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const clusterSlug = useMemo(() => {
    const shortOp = (previewDc?.operator ?? 'au-dc').split('(')[0].trim();
    const base = `${shortOp}-${nemRegion}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `${base || 'au-dc'}-slurm-01`;
  }, [previewDc, nemRegion]);

  // Concise, cleanly formatted snippets so nothing clips on desktop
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

  const modeAPushCmd = useMemo(
    () =>
      `# Mode A · Direct push via slurmrestd REST API (or --mode mode_a_ssh)
export NOTHINGUP_SLURM_TOKEN="<slurmrestd_jwt>"

nothingup slurm register \\
  --cluster-id ${clusterSlug} \\
  --mode mode_a_rest \\
  --operator "${(previewDc?.operator ?? 'Australian Partner').split('(')[0].trim()}" \\
  --facility "${previewDc?.name ?? 'Sovereign AI Hall'}" \\
  --rest-url https://slurm-api.internal:6820 \\
  --rest-token-env NOTHINGUP_SLURM_TOKEN \\
  --partition ${slurmIdlePartition} \\
  --container-runtime ${slurmRuntime} \\
  --gpu-model "H100 SXM" --gpu-count 8 \\
  --grace-time ${slurmGraceS} --nem-region ${nemRegion}`,
    [clusterSlug, previewDc, slurmIdlePartition, slurmRuntime, slurmGraceS, nemRegion],
  );

  const epilogAndNemSnippet = useMemo(
    () =>
      `# /etc/slurm/epilog.d/90-nothingup-wipe.sh (runs automatically after each job)
if [ "\${SLURM_JOB_ACCOUNT:-}" = "nothingup" ]; then
  rm -rf "/tmp/nothingup-\${SLURM_JOB_ID:-}" "/scratch/nothingup/runs/\${SLURM_JOB_ID:-}"
fi

# Optional AEMO NEM (${nemRegion}) spot-price / solar-surplus partition toggle
# Cheap solar / overnight hydro -> scontrol update PartitionName=${slurmIdlePartition} State=UP
# Peak tariff / demand response -> scontrol update PartitionName=${slurmIdlePartition} State=DRAIN`,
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
      {/* 1. Engraved Title + Hero + Primary CTA + 3-Item Trust Strip */}
      <h1 className="pagetitle">
        Australian Sovereign Compute Partners{' '}
        <span className="q">turn idle Australian GPUs into sovereign AI—with zero paying-tenant risk</span>
      </h1>
      <div className="cp-hero">
        <p className="cp-lead">
          Nothing Up is an Australian non-profit routing university startup and sovereign 70M–1B training runs onto
          majority Australian-owned data centres. Your paying enterprise tenants always take priority—our runs harvest
          idle capacity and flush clean checkpoints in 90 seconds whenever a paying job arrives.
        </p>
        <div className="cp-hero-actions">
          <button
            type="button"
            className={btnCls('default', 'h-9 px-4')}
            onClick={() => jumpToForm(PARTNERSHIP_MODES[0])}
          >
            Connect idle GPUs <ArrowRight size={15} aria-hidden="true" />
          </button>
          <a href="/partner" className={btnCls('outline', 'h-9 px-3.5')} style={{ textDecoration: 'none' }}>
            Already a partner? Open Partner Portal →
          </a>
        </div>

        <div className="cp-trust-bar" aria-label="Key partner guarantees">
          <div className="cp-trust-item">
            <strong>0% paying-tenant SLA impact</strong>
            <span>Overlapping Slurm scavenger partition yields immediately on paying demand</span>
          </div>
          <div className="cp-trust-item">
            <strong>Zero inbound firewall holes</strong>
            <span>Mode B bridge connects outbound over HTTPS from inside your management VLAN</span>
          </div>
          <div className="cp-trust-item">
            <strong>100% Australian residency</strong>
            <span>Every model trained on your racks carries permanent facility attribution</span>
          </div>
        </div>
      </div>

      {/* 2. Two Clear Pathways (the only ornate .bay frames on the page) */}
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
              Put unallocated, off-peak, burn-in, or solar-surplus H100/H200/L40S/Blackwell GPUs to work between
              enterprise contracts—without displacing a single dollar of commercial revenue.
            </p>
            <ul className="cp-pathway-list">
              <li>
                <b>15-line Slurm scavenger partition</b> on your existing racks (or standalone SSH for 1–8 boxes)
              </li>
              <li>
                <b>90-second graceful preemption:</b> <code>SIGTERM</code> flushes checkpoints cleanly before handoff
              </li>
              <li>
                <b>Auditable <code>sacct</code> receipts:</b> verified GPU-hours &amp; energy feed Model Passports and{' '}
                <a href="/provider-chamber">Provider Chamber voice</a>
              </li>
            </ul>
          </div>
          <div className="cp-pathway-foot">
            <button
              type="button"
              className={btnCls('outline', 'h-8 px-3.5')}
              onClick={() => jumpToForm(PARTNERSHIP_MODES[0])}
            >
              Select idle harvesting →
            </button>
            <a
              href="#integration-architecture"
              className={btnCls('ghost', 'h-8 px-2.5')}
              style={{ textDecoration: 'none' }}
            >
              See Slurm setup ↓
            </a>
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
              Anchor 10 Australian university AI startup teams at A$500/month (0% equity non-profit grant) before
              foreign cloud credits lock them into US CLOUD Act infrastructure.
            </p>
            <ul className="cp-pathway-list">
              <li>
                <b>Named Founding Partner Badge</b> on every Cohort 1 founder&apos;s training dashboard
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
              className={btnCls('outline', 'h-8 px-3.5')}
              onClick={() => jumpToForm(PARTNERSHIP_MODES[3])}
            >
              Sponsor Cohort 1 →
            </button>
            <a href="/universities" className={btnCls('ghost', 'h-8 px-2.5')} style={{ textDecoration: 'none' }}>
              Cohort 1 universities
            </a>
          </div>
        </article>
      </section>

      {/* 3. How Integration Works (Progressive Disclosure, Full-Width Readable Code) */}
      <section id="integration-architecture" className={cardCls(false, 'panel')}>
        <div className="cp-sec-head">
          <div>
            <h2 className="cp-sec-title">How Data Centres Integrate</h2>
            <p className="cp-sec-sub">
              Slurm lets the exact same physical GPUs sit in overlapping partitions. Paying workloads in{' '}
              <code>{slurmProdPartition}</code> always preempt Nothing Up runs in <code>{slurmIdlePartition}</code>;
              our trainer catches <code>SIGTERM</code>, checkpoints the active step, and exits cleanly with code{' '}
              <code>143</code>.
            </p>
          </div>
        </div>

        <div className="cp-steps">
          <div className="cp-step">
            <span className="cp-step-num">Step 1</span>
            <strong>Add overlapping partition</strong>
            <p>15 lines in slurm.conf assign PriorityTier=1 on your existing GPU nodes—no dedicated racks.</p>
          </div>
          <div className="cp-step">
            <span className="cp-step-num">Step 2</span>
            <strong>Connect via Mode B or Mode A</strong>
            <p>Run the outbound-only bridge inside your VLAN (zero open ports) or register slurmrestd / SSH.</p>
          </div>
          <div className="cp-step">
            <span className="cp-step-num">Step 3</span>
            <strong>Preempt cleanly in {slurmGraceS}s</strong>
            <p>Paying customer arrives → SIGTERM flushes checkpoint → GPU wiped by Epilog and handed over.</p>
          </div>
        </div>

        <div className="cp-tab-bar">
          <div className="cp-tabs" role="tablist" aria-label="Integration modes">
            <button
              type="button"
              role="tab"
              aria-selected={integrationTab === 'mode_b'}
              className={btnCls(integrationTab === 'mode_b' ? 'default' : 'outline', 'h-8 px-3')}
              onClick={() => setIntegrationTab('mode_b')}
            >
              <Lock size={13} aria-hidden="true" /> Mode B · Outbound Bridge
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={integrationTab === 'mode_a'}
              className={btnCls(integrationTab === 'mode_a' ? 'default' : 'outline', 'h-8 px-3')}
              onClick={() => setIntegrationTab('mode_a')}
            >
              <Zap size={13} aria-hidden="true" /> Mode A · Push (REST / SSH)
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
              <b>Recommended for IRAP &amp; sovereign VLANs.</b> Your cluster opens zero inbound ports. The lightweight
              bridge polls local <code>sinfo</code>, claims queued Australian runs over outbound HTTPS, submits local{' '}
              <code>sbatch</code>, and streams verified <code>sacct</code> GPU-hours back to your Partner Portal.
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
              <pre className="mono cp-pre">{slurmConfSnippet}</pre>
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
              <pre className="mono cp-pre">{modeBBridgeCmd}</pre>
            </div>

            <details className="cp-details">
              <summary>
                <span>Optional: Post-job GPU wipe (epilog.sh) &amp; AEMO NEM ({nemRegion}) spot-price drain hook</span>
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
                  <pre className="mono cp-pre">{epilogAndNemSnippet}</pre>
                </div>
              </div>
            </details>
          </div>
        ) : integrationTab === 'mode_a' ? (
          <div className="cp-code-stack">
            <p className="s" style={{ margin: 0 }}>
              <b>For AI factories exposing a scoped <code>slurmrestd</code> endpoint or login SSH over WireGuard/Tailscale.</b>{' '}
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
              <pre className="mono cp-pre">{slurmConfSnippet}</pre>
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
              <pre className="mono cp-pre">{modeAPushCmd}</pre>
            </div>
          </div>
        ) : (
          <div className="cp-code-stack">
            <div className="cp-attr-card">
              <p className="s" style={{ margin: 0 }}>
                <b>Fastest path for 1–8+ standalone or burn-in GPU servers without Slurm.</b> Provision a scoped SSH key
                on an isolated VLAN; Nothing Up atomically leases idle nodes, runs our signed container (
                <code>docker run --rm --gpus all</code>), pulls checkpoints home, and wipes every tenant workspace
                before returning the node to <code>idle</code>.
              </p>
              <p className="s" style={{ margin: 0 }}>
                When your racks move onto Slurm, switch seamlessly to Mode B or Mode A—both report into the exact same{' '}
                <a href="/partner">Partner Portal</a> and Model Passport ledger.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 4. Compact Attribution Proof + Expandable AU Registry */}
      <section className={cardCls(false, 'panel')}>
        <div className="cp-sec-head">
          <div>
            <h2 className="cp-sec-title">Permanent Facility Attribution</h2>
            <p className="cp-sec-sub">
              Every Cohort 1 founder dashboard and trained model carries your facility, cooling profile, and Australian
              jurisdiction permanently.
            </p>
          </div>
          <label className="s" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>Preview facility:</span>
            <Select
              value={previewDcId}
              onChange={(e) => {
                setPreviewDcId(e.target.value);
                const found = sovereignDcs.find((d) => d.id === e.target.value);
                if (found) setNemRegion(NEM_BY_STATE[found.state] ?? 'VIC1');
              }}
              className="cp-input"
              style={{ width: 'auto' }}
            >
              {sovereignDcs.map((dc) => (
                <option key={dc.id} value={dc.id}>
                  {dc.name} ({dc.state})
                </option>
              ))}
            </Select>
          </label>
        </div>

        <div className="cp-attr-grid">
          <div className="cp-attr-card">
            <span className="cp-code-label">Founder Training Dashboard Badge</span>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                  <ShieldCheck size={16} style={{ color: 'var(--good)', flex: 'none' }} aria-hidden="true" />
                  <span>Powered by {previewDc?.operator ?? 'Australian Sovereign Partner'}</span>
                </div>
                <div className="s" style={{ marginTop: 3 }}>
                  {previewDc ? `${previewDc.name} · ${previewDc.suburb} (${previewDc.state})` : 'Melbourne, VIC'}
                </div>
              </div>
              <span className={pillCls('good')}>A$500 / mo · 0% equity</span>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <span className={pillCls('')}>Cohort 1</span>
              <span className={pillCls('')}>{COOLING_LABELS[previewDc?.cooling ?? 'direct_liquid']}</span>
              <span className={pillCls('')}>PUE {(previewDc?.pue.value ?? 1.15).toFixed(2)}</span>
              <span className={pillCls('good')}>AU Residency Enforced</span>
            </div>
          </div>

          <div className="cp-attr-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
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
              <pre className="mono cp-pre" style={{ padding: 0 }}>{passportPreviewJson}</pre>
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

        {/* Compact Registry Bar (full table lives on /market; expandable mobile-safe list here) */}
        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
          <div className="cp-registry-bar">
            <div className="s">
              <b>Open Australian Data Centre Registry:</b> {AU_DATACENTRES.length} tracked campuses · sovereign average{' '}
              <b>{registryWeightedTflopsPerW().toFixed(2)} TFLOP/s per W</b>.
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={btnCls('outline', 'h-8 px-3')}
                aria-expanded={showRegistry}
                onClick={() => setShowRegistry((v) => !v)}
              >
                {showRegistry ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
                {showRegistry ? 'Hide campuses' : `Browse ${AU_DATACENTRES.length} campuses`}
              </button>
              <a href="/market" className={btnCls('ghost', 'h-8 px-2.5')} style={{ textDecoration: 'none' }}>
                Open Compute Market →
              </a>
            </div>
          </div>

          {showRegistry ? (
            <div style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={btnCls(registryFilter === 'sovereign' ? 'default' : 'outline', 'h-7 px-2.5')}
                  onClick={() => setRegistryFilter('sovereign')}
                >
                  AU Sovereign &amp; Super ({sovereignDcs.length})
                </button>
                <button
                  type="button"
                  className={btnCls(registryFilter === 'all' ? 'default' : 'outline', 'h-7 px-2.5')}
                  onClick={() => setRegistryFilter('all')}
                >
                  All ({AU_DATACENTRES.length})
                </button>
                <button
                  type="button"
                  className={btnCls(registryFilter === 'foreign' ? 'default' : 'outline', 'h-7 px-2.5')}
                  onClick={() => setRegistryFilter('foreign')}
                >
                  Foreign / CLOUD Act ({AU_DATACENTRES.length - sovereignDcs.length})
                </button>
              </div>

              <div className="cp-registry-list">
                {filteredDcs.map((dc) => {
                  const isSov = dc.ownership !== 'foreign_us_cloud_act';
                  return (
                    <div key={dc.id} className="cp-registry-row">
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <b>{dc.name}</b>
                          <span className={pillCls(isSov ? 'good' : '')}>{OWNERSHIP_LABELS[dc.ownership]}</span>
                        </div>
                        <div className="cp-registry-meta" style={{ marginTop: 3 }}>
                          <span>{dc.operator} · {dc.suburb}, {dc.state}</span>
                          <span className="mono">{dc.capacityMw.value} MW</span>
                          <span className="mono">PUE {dc.pue.value.toFixed(2)}</span>
                          <span className="mono">{dc.tflopsPerW.value.toFixed(2)} TFLOP/s/W</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {isSov ? (
                          <button
                            type="button"
                            className={btnCls('outline', 'h-7 px-2.5')}
                            onClick={() => jumpToForm(PARTNERSHIP_MODES[0], dc)}
                          >
                            Onboard GPUs
                          </button>
                        ) : null}
                        <a
                          href={buildDcIssueUrl(dc)}
                          target="_blank"
                          rel="noreferrer"
                          className={btnCls('ghost', 'h-7 px-2')}
                          style={{ textDecoration: 'none' }}
                        >
                          Metrics <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* 5. Streamlined Onboarding Form -> POST /api/marketplace/offer */}
      <section id="partner-intake-form" className={cardCls(false, 'panel')}>
        <div className="cp-sec-head">
          <div>
            <h2 className="cp-sec-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Server size={16} aria-hidden="true" /> Start a Compute Partnership
            </h2>
            <p className="cp-sec-sub">
              Recorded privately for Nothing Up&apos;s infrastructure team—never exposed publicly. We respond within 48
              hours with Partner Portal access and preflight verification.
            </p>
          </div>
        </div>

        {submittedOfferId !== null ? (
          <div className="cp-attr-card" style={{ borderColor: 'var(--good)', marginTop: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--good)', fontWeight: 700 }}>
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Compute partnership proposal #{submittedOfferId} recorded.</span>
            </div>
            <p className="s" style={{ margin: 0 }}>
              Thank you—our infrastructure team will follow up at <b>{contact}</b> to schedule Slurm/SSH preflight or
              Cohort 1 sponsorship setup.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="cp-form">
            <div className="cp-form-row">
              <label className="cp-field">
                <span className="cp-field-label">Data Centre Operator / Organisation *</span>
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

            <div className="cp-form-row">
              <label className="cp-field">
                <span className="cp-field-label">Integration Path</span>
                <Select value={availability} onChange={(e) => setAvailability(e.target.value)} className="cp-input">
                  {PARTNERSHIP_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </label>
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
            </div>

            <div className="cp-form-row-3">
              <label className="cp-field">
                <span className="cp-field-label">GPU Model / Cluster Spec *</span>
                <input
                  type="text"
                  required
                  className="cp-input"
                  placeholder="e.g. 8x H100 SXM 80GB"
                  value={hardware}
                  onChange={(e) => setHardware(e.target.value)}
                />
              </label>
              <label className="cp-field">
                <span className="cp-field-label">Notes (off-peak windows, cooling, VLAN)</span>
                <input
                  type="text"
                  className="cp-input"
                  placeholder="Optional: solar-surplus windows, IRAP VLAN, etc."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </label>
              <label className="cp-field">
                <span className="cp-field-label">Total GPUs</span>
                <input
                  type="number"
                  min={1}
                  max={4096}
                  className="cp-input"
                  value={gpus}
                  onChange={(e) => setGpus(Math.max(1, Number(e.target.value) || 1))}
                />
              </label>
            </div>

            {submitError ? (
              <div className="s" style={{ color: 'var(--bad)' }}>
                {submitError}
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button type="submit" className={btnCls('default', 'h-9 px-4')} disabled={submitting}>
                <Cpu size={15} aria-hidden="true" />
                {submitting ? 'Submitting…' : 'Submit Partnership Proposal'}
              </button>
              <a href="/universities" className={btnCls('outline', 'h-9 px-3.5')} style={{ textDecoration: 'none' }}>
                See Cohort 1 Universities →
              </a>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

export default withErrorBoundary(ComputePartners, 'ComputePartners');
