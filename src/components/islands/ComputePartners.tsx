// Australian Sovereign Compute Partners (/partners/compute):
// Onboarding majority Australian-owned & super-backed data centres (ResetData, Firmus, NEXTDC, Macquarie, CDC,
// Sharon AI, Vault Cloud, DUG Technology, NCI Gadi, Pawsey Setonix) via Cohort 1 pooled AUD credits,
// Slurm scavenger partitions (Mode A Push via slurmrestd/SSH & Mode B Outbound-Only Bridge), or zero-cash
// off-peak GPU nodes over Nothing Up's vendor-agnostic `Box` SSH pool (`fleet.au_dc_nodes`).

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Copy, Cpu, ExternalLink, Lock, Server, ShieldCheck, Sparkles, Terminal, Zap } from 'lucide-react';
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
type IntegrationTab = 'mode_b' | 'mode_a' | 'ssh';

const NEM_BY_STATE: Record<string, string> = {
  VIC: 'VIC1',
  NSW: 'NSW1',
  ACT: 'NSW1',
  QLD: 'QLD1',
  SA: 'SA1',
  TAS: 'TAS1',
  WA: 'WEM',
};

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

  // Interactive Data Centre Integration Workbench (#integration-architecture)
  const [integrationTab, setIntegrationTab] = useState<IntegrationTab>('mode_b');
  const [slurmProdPartition, setSlurmProdPartition] = useState('production');
  const [slurmIdlePartition, setSlurmIdlePartition] = useState('nothingup-idle');
  const [slurmNodes, setSlurmNodes] = useState('gpu-[001-032]');
  const [slurmGraceS, setSlurmGraceS] = useState(90);
  const [slurmRuntime, setSlurmRuntime] = useState<'pyxis' | 'apptainer' | 'docker'>('pyxis');
  const [nemRegion, setNemRegion] = useState<string>(NEM_BY_STATE[defaultPreviewDc?.state ?? 'VIC'] ?? 'VIC1');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search).get('integration');
      if (p === 'mode_b' || p === 'mode_a' || p === 'ssh') setIntegrationTab(p);
    } catch {
      // ignore in non-browser environments
    }
  }, []);

  const copySnippet = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    });
  };

  const selectPreviewDc = (id: string) => {
    setPreviewDcId(id);
    const found = sovereignDcs.find((d) => d.id === id);
    if (found) {
      setCustomOperator(found.operator);
      setCustomFacility(found.name);
      setCustomCity(`${found.suburb} (${found.state})`);
      setCustomCooling(found.cooling);
      setCustomPue(String(found.pue.value));
      setNemRegion(NEM_BY_STATE[found.state] ?? 'VIC1');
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
  const [availability, setAvailability] = useState('Slurm Mode B · Outbound-only idle scavenger bridge (zero inbound ports)');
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

  const clusterSlug = useMemo(() => {
    const base = `${customOperator || 'au-dc'}-${nemRegion}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `${base || 'au-dc'}-slurm-01`;
  }, [customOperator, nemRegion]);

  const slurmConfSnippet = useMemo(
    () =>
      `# /etc/slurm/slurm.conf — Nothing Up Idle Scavenger Partition (${customOperator})
# Paying tenants ALWAYS preempt idle runs immediately; zero SLA impact.

PreemptType=preempt/partition_prio
PreemptMode=CANCEL
PreemptExemptTime=0

# Paying enterprise / reserved tenant partition
PartitionName=${slurmProdPartition} Nodes=${slurmNodes} PriorityTier=100 PreemptMode=OFF Default=YES State=UP

# Overlapping Nothing Up idle scavenger partition on the EXACT SAME physical GPUs
PartitionName=${slurmIdlePartition} Nodes=${slurmNodes} PriorityTier=1 PreemptMode=CANCEL GraceTime=${slurmGraceS} MaxTime=12:00:00 AllowAccounts=nothingup State=UP

# Automatic post-job scratch & GPU hygiene wipe
Epilog=/etc/slurm/epilog.d/90-nothingup-wipe.sh`,
    [customOperator, slurmProdPartition, slurmNodes, slurmIdlePartition, slurmGraceS],
  );

  const modeBBridgeCmd = useMemo(
    () =>
      `# Mode B · Outbound-Only DC Slurm Bridge (zero inbound firewall holes)
# Runs inside your management VLAN with local access to sinfo / sbatch / squeue / sacct:
export NOTHINGUP_API_KEY="nu_live_<your_partner_training_key>"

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
      `# Mode A · Coordinator Push via slurmrestd REST API (over WireGuard/Tailscale)
export NOTHINGUP_SLURM_TOKEN="<slurmrestd_jwt>"

nothingup slurm register \\
  --cluster-id ${clusterSlug} \\
  --mode mode_a_rest \\
  --operator "${customOperator}" \\
  --facility "${customFacility}" \\
  --rest-url https://slurm-api.internal:6820 \\
  --rest-token-env NOTHINGUP_SLURM_TOKEN \\
  --partition ${slurmIdlePartition} --account nothingup \\
  --container-runtime ${slurmRuntime} \\
  --gpu-model "H100 SXM" --gpu-count 8 \\
  --grace-time ${slurmGraceS} --nem-region ${nemRegion}

# Or via scoped login-node SSH (--mode mode_a_ssh --login-host slurm-login.internal)`,
    [clusterSlug, customOperator, customFacility, slurmIdlePartition, slurmRuntime, slurmGraceS, nemRegion],
  );

  const nemDrainHookSnippet = useMemo(
    () =>
      `# Optional AEMO NEM (${nemRegion}) spot-price / solar-surplus partition toggle
# Cheap / negative solar or hydro -> scontrol update PartitionName=${slurmIdlePartition} State=UP
# Peak tariff / demand response   -> scontrol update PartitionName=${slurmIdlePartition} State=DRAIN`,
    [nemRegion, slurmIdlePartition],
  );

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
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Option B · Idle GPU Harvesting (Slurm Mode A/B or SSH)</h2>
          </div>
          <p className="s" style={{ marginTop: 4 }}>
            Have idle, off-peak, burn-in, or solar-surplus H100, H200, L40S, A100, or Blackwell GPUs between enterprise
            contracts? Route them via a <b>15-line Slurm scavenger partition</b> or standalone SSH with zero displaced
            paying revenue.
          </p>
          <ul className="s" style={{ paddingLeft: 18, display: 'grid', gap: 6, marginTop: 10 }}>
            <li>
              <b>Zero Paying-Tenant SLA Impact:</b> Paying tenants preempt idle runs instantly; Slurm sends{' '}
              <code>SIGTERM</code> ({slurmGraceS}s grace) and Nothing Up flushes a clean checkpoint before releasing the GPU
            </li>
            <li>
              <b>Mode B Outbound Bridge or Mode A Push:</b> Zero inbound firewall holes for IRAP/sovereign VLANs, or
              direct <code>slurmrestd</code>/SSH push on existing Slurm clusters — plus rootless Pyxis/Apptainer containers
            </li>
            <li>
              <b>Auditable <code>sacct</code> Receipts &amp; Voice:</b> Verified GPU-hours &amp; energy feed Model
              Passports, Cohort 1 attribution, and quadratic voting credits in <a href="/market">the Compute Market</a>
            </li>
          </ul>
        </section>
      </div>

      {/* Interactive Data Centre Integration Architecture (Slurm Mode B, Mode A & Static SSH) */}
      <section id="integration-architecture" className={cardCls(false, 'panel')} style={{ marginTop: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ margin: 0 }}>
              How Australian Data Centres Integrate{' '}
              <span className="note">Slurm scavenger partitions (Mode B outbound bridge · Mode A push) or standalone SSH</span>
            </h2>
            <p className="s" style={{ margin: '6px 0 0', maxWidth: 820 }}>
              Because Slurm lets the <b>exact same physical GPUs</b> live in overlapping partitions, you never carve off
              dedicated racks. Paying jobs in <code>{slurmProdPartition}</code> (<code>PriorityTier=100</code>) always
              preempt Nothing Up jobs in <code>{slurmIdlePartition}</code> (<code>PriorityTier=1</code>). Our trainer
              catches <code>SIGTERM</code> (<code>--signal=B:TERM@{slurmGraceS}</code>), finishes the active step,
              flushes its checkpoint to AU object storage, and exits cleanly with code <code>143</code>.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }} role="tablist" aria-label="Data centre integration modes">
            <button
              type="button"
              role="tab"
              aria-selected={integrationTab === 'mode_b'}
              className={btnCls(integrationTab === 'mode_b' ? 'default' : 'outline')}
              onClick={() => setIntegrationTab('mode_b')}
            >
              <Lock size={14} style={{ display: 'inline', marginRight: 5 }} aria-hidden="true" />
              Slurm Mode B · Outbound Bridge
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={integrationTab === 'mode_a'}
              className={btnCls(integrationTab === 'mode_a' ? 'default' : 'outline')}
              onClick={() => setIntegrationTab('mode_a')}
            >
              <Zap size={14} style={{ display: 'inline', marginRight: 5 }} aria-hidden="true" />
              Slurm Mode A · Push (REST/SSH)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={integrationTab === 'ssh'}
              className={btnCls(integrationTab === 'ssh' ? 'default' : 'outline')}
              onClick={() => setIntegrationTab('ssh')}
            >
              <Terminal size={14} style={{ display: 'inline', marginRight: 5 }} aria-hidden="true" />
              Static SSH Pool
            </button>
          </div>
        </div>

        {/* Live Slurm Config Controls */}
        {integrationTab !== 'ssh' ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 10,
              marginTop: 14,
            }}
          >
            <label style={{ display: 'grid', gap: 4 }}>
              <span className="s">Paying Partition</span>
              <input
                type="text"
                value={slurmProdPartition}
                onChange={(e) => setSlurmProdPartition(e.target.value)}
                style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 9px', font: 'inherit' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              <span className="s">Idle Scavenger Partition</span>
              <input
                type="text"
                value={slurmIdlePartition}
                onChange={(e) => setSlurmIdlePartition(e.target.value)}
                style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 9px', font: 'inherit' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              <span className="s">GPU Node Range</span>
              <input
                type="text"
                value={slurmNodes}
                onChange={(e) => setSlurmNodes(e.target.value)}
                style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 9px', font: 'inherit' }}
              />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              <span className="s">Preemption GraceTime</span>
              <Select
                value={String(slurmGraceS)}
                onChange={(e) => setSlurmGraceS(Number(e.target.value) || 90)}
                style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit' }}
              >
                <option value="30">30s (rapid handoff)</option>
                <option value="60">60s</option>
                <option value="90">90s (recommended)</option>
                <option value="120">120s</option>
              </Select>
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              <span className="s">Container Runtime</span>
              <Select
                value={slurmRuntime}
                onChange={(e) => setSlurmRuntime(e.target.value as 'pyxis' | 'apptainer' | 'docker')}
                style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit' }}
              >
                <option value="pyxis">Pyxis / Enroot (NVIDIA DGX/HGX)</option>
                <option value="apptainer">Apptainer / Singularity (rootless)</option>
                <option value="docker">Docker (--rm --gpus all)</option>
              </Select>
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              <span className="s">AEMO NEM Region</span>
              <Select
                value={nemRegion}
                onChange={(e) => setNemRegion(e.target.value)}
                style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '6px 8px', font: 'inherit' }}
              >
                <option value="VIC1">VIC1 (Victoria)</option>
                <option value="NSW1">NSW1 (NSW / ACT)</option>
                <option value="TAS1">TAS1 (Tasmania Hydro)</option>
                <option value="SA1">SA1 (South Australia Solar)</option>
                <option value="QLD1">QLD1 (Queensland)</option>
                <option value="WEM">WEM (Western Australia)</option>
              </Select>
            </label>
          </div>
        ) : null}

        {integrationTab === 'mode_b' ? (
          <div style={{ display: 'grid', gap: 14, marginTop: 14 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className={pillCls('good')}>Recommended for IRAP / Sovereign VLANs</span>
              <span className={pillCls('')}>Zero inbound firewall ports</span>
              <span className={pillCls('')}>Outbound HTTPS only (/api/factory/slurm/bridge/*)</span>
              <span className={pillCls('')}>Auto-requeue across AU DCs on preemption</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
              <div className="bay" style={{ padding: 14, borderRadius: 8, border: '1px solid var(--line)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="s" style={{ textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.8 }}>
                    1 · Add overlapping scavenger partition (slurm.conf)
                  </span>
                  <button
                    type="button"
                    className={btnCls('ghost')}
                    style={{ padding: '3px 8px', fontSize: '0.78rem' }}
                    onClick={() => copySnippet('slurm_conf', slurmConfSnippet)}
                  >
                    {copiedKey === 'slurm_conf' ? <Check size={12} /> : <Copy size={12} />}{' '}
                    {copiedKey === 'slurm_conf' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="mono" style={{ margin: 0, fontSize: '0.77rem', lineHeight: 1.45, overflowX: 'auto', whiteSpace: 'pre' }}>
                  {slurmConfSnippet}
                </pre>
              </div>

              <div className="bay" style={{ padding: 14, borderRadius: 8, border: '1px solid var(--line)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="s" style={{ textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.8 }}>
                    2 · Run outbound-only bridge in management VLAN
                  </span>
                  <button
                    type="button"
                    className={btnCls('ghost')}
                    style={{ padding: '3px 8px', fontSize: '0.78rem' }}
                    onClick={() => copySnippet('mode_b', modeBBridgeCmd)}
                  >
                    {copiedKey === 'mode_b' ? <Check size={12} /> : <Copy size={12} />}{' '}
                    {copiedKey === 'mode_b' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="mono" style={{ margin: 0, fontSize: '0.77rem', lineHeight: 1.45, overflowX: 'auto', whiteSpace: 'pre' }}>
                  {modeBBridgeCmd}
                </pre>
                <div className="s" style={{ marginTop: 10 }}>
                  <b>How the loop runs:</b> polls local <code>sinfo</code> → posts idle GPU heartbeat → claims queued{' '}
                  <code>au-only</code> RunSpecs → submits local <code>sbatch --parsable</code> → streams{' '}
                  <code>sacct</code> GPU-hours &amp; energy back to your Partner Portal.
                </div>
              </div>
            </div>
            <div className="bay" style={{ padding: 12, borderRadius: 8, border: '1px solid var(--line)' }}>
              <div className="s" style={{ marginBottom: 4 }}>
                <b>Power &amp; AEMO NEM ({nemRegion}) flexibility:</b> toggle the idle partition cleanly from your BMS or
                spot-price feed (or drop a local <code>--drain-file</code> to pause leasing immediately).
              </div>
              <pre className="mono" style={{ margin: 0, fontSize: '0.77rem', lineHeight: 1.4, overflowX: 'auto', whiteSpace: 'pre' }}>
                {nemDrainHookSnippet}
              </pre>
            </div>
          </div>
        ) : integrationTab === 'mode_a' ? (
          <div style={{ display: 'grid', gap: 14, marginTop: 14 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className={pillCls('good')}>Direct Coordinator Dispatch</span>
              <span className={pillCls('')}>slurmrestd v0.0.41 HTTP/JSON or Scoped Login SSH</span>
              <span className={pillCls('')}>Rootless {slurmRuntime} container isolation</span>
              <span className={pillCls('')}>Non-punitive preemption recovery (exit 143)</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
              <div className="bay" style={{ padding: 14, borderRadius: 8, border: '1px solid var(--line)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="s" style={{ textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.8 }}>
                    1 · Scavenger partition (slurm.conf)
                  </span>
                  <button
                    type="button"
                    className={btnCls('ghost')}
                    style={{ padding: '3px 8px', fontSize: '0.78rem' }}
                    onClick={() => copySnippet('slurm_conf_a', slurmConfSnippet)}
                  >
                    {copiedKey === 'slurm_conf_a' ? <Check size={12} /> : <Copy size={12} />}{' '}
                    {copiedKey === 'slurm_conf_a' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="mono" style={{ margin: 0, fontSize: '0.77rem', lineHeight: 1.45, overflowX: 'auto', whiteSpace: 'pre' }}>
                  {slurmConfSnippet}
                </pre>
              </div>

              <div className="bay" style={{ padding: 14, borderRadius: 8, border: '1px solid var(--line)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="s" style={{ textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.8 }}>
                    2 · Register Mode A cluster (slurmrestd or SSH)
                  </span>
                  <button
                    type="button"
                    className={btnCls('ghost')}
                    style={{ padding: '3px 8px', fontSize: '0.78rem' }}
                    onClick={() => copySnippet('mode_a', modeAPushCmd)}
                  >
                    {copiedKey === 'mode_a' ? <Check size={12} /> : <Copy size={12} />}{' '}
                    {copiedKey === 'mode_a' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="mono" style={{ margin: 0, fontSize: '0.77rem', lineHeight: 1.45, overflowX: 'auto', whiteSpace: 'pre' }}>
                  {modeAPushCmd}
                </pre>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 12, marginTop: 14 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className={pillCls('good')}>Fastest Start for 1–8+ Standalone Boxes</span>
              <span className={pillCls('')}>No Slurm, Kubernetes, or OpenStack required</span>
              <span className={pillCls('')}>Atomic Postgres lease + auto post-run wipe</span>
            </div>
            <div className="bay" style={{ padding: 14, borderRadius: 8, border: '1px solid var(--line)' }}>
              <p className="s" style={{ marginTop: 0 }}>
                Have newly racked burn-in hosts or standalone GPU servers not yet managed by Slurm? Provision a scoped
                SSH key on a dedicated VLAN and Nothing Up&apos;s <code>StaticSSHPoolProvider</code> (
                <code>fleet.au_dc_nodes</code>) atomically leases idle nodes, runs our signed container (
                <code>docker run --rm --gpus all ghcr.io/demitonapp/thorp-box</code>), pulls checkpoints home, and wipes
                every tenant directory before returning the node to <code>idle</code>.
              </p>
              <p className="s" style={{ marginBottom: 0 }}>
                When your fleet grows into Slurm, upgrade seamlessly to <b>Mode B Outbound Bridge</b> or{' '}
                <b>Mode A Push</b> — both report into the exact same <a href="/partner">Compute Partner Portal</a> and
                Model Passport ledger.
              </p>
            </div>
          </div>
        )}
      </section>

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
          Submit a Slurm scavenger integration (Mode B outbound bridge or Mode A push), a Cohort 1 AUD credit
          sponsorship, or 1–8+ standalone SSH GPU test nodes. Once verified, our operations team provisions your{' '}
          <code>fleet.au_dc_slurm_clusters</code> / <code>fleet.au_dc_nodes</code> entry and Partner Portal access within
          48 hours.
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
                  <option value="Slurm Mode B · Outbound-only idle scavenger bridge (zero inbound ports)">
                    Slurm Mode B · Outbound-only idle scavenger bridge (zero inbound ports)
                  </option>
                  <option value="Slurm Mode A · Coordinator push via slurmrestd / SSH scavenger partition">
                    Slurm Mode A · Coordinator push via slurmrestd / SSH scavenger partition
                  </option>
                  <option value="Option B · Zero-cash off-peak / unallocated SSH GPU pool">
                    Option B · Zero-cash standalone SSH GPU pool (no Slurm)
                  </option>
                  <option value="Option A · Cohort 1 Pooled Credit Grant (A$100k AUD)">
                    Option A · Cohort 1 Pooled Credit Grant (A$100k AUD)
                  </option>
                  <option value="Hybrid · Founding Credit Pool + Slurm Idle Scavenger">
                    Hybrid · Founding Credit Pool + Slurm Idle Scavenger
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
