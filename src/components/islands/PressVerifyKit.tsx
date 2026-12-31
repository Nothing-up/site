import { useEffect, useMemo, useState } from 'react';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import {
  buildMarkdownExport,
  estimateNedSanityCost,
  estimateRivalCost,
  estimateTop5Totals,
  FACT_CHECK_STEPS,
  formatCurrency,
  NED_CANONICAL,
  NED_STAGE_COST_LEDGER,
  OVERHEAD_PRESETS,
  PRICING_MODELS,
  RIVAL_COST_LEDGER,
  SOURCE_CATEGORIES,
  SOURCE_LEDGER,
  summarizeNedCostLedger,
  type CalculatorOptions,
  type CurrencyCode,
  type PricingModelId,
  type SourceCategory,
} from '@/data/ned-kelly-verification';
import '@/styles/press-verify.css';

export type VerifyTabId = 'calculator' | 'ledger' | 'sources' | 'factcheck';

export interface PressVerifyKitProps {
  mode?: 'full' | 'cost-compact';
  initialTab?: VerifyTabId;
}

const VALID_MODELS = new Set<PricingModelId>([
  'measured_333m_5090',
  'linear_ned_103m',
  'cloud_h100',
  'custom',
]);
const VALID_TABS = new Set<VerifyTabId>(['calculator', 'ledger', 'sources', 'factcheck']);

function parseHashState(): Partial<{
  tab: VerifyTabId;
  model: PricingModelId;
  usdPerGpuHr: number;
  overhead: number;
  fx: number;
  currency: CurrencyCode;
  littleLamb: '300m' | '600m';
  tokPerSec: number;
}> {
  if (typeof window === 'undefined' || !window.location.hash) return {};
  const raw = window.location.hash.replace(/^#/, '');
  const queryPart = raw.includes('?') ? raw.split('?')[1] : raw;
  if (!queryPart.includes('=')) return {};
  const qs = new URLSearchParams(queryPart);
  const out: ReturnType<typeof parseHashState> = {};

  const tab = qs.get('tab') as VerifyTabId | null;
  if (tab && VALID_TABS.has(tab)) out.tab = tab;

  const model = qs.get('model') as PricingModelId | null;
  if (model && VALID_MODELS.has(model)) out.model = model;

  const rate = Number(qs.get('rate'));
  if (Number.isFinite(rate) && rate >= 0.05 && rate <= 20) out.usdPerGpuHr = rate;

  const ov = Number(qs.get('overhead'));
  if (Number.isFinite(ov) && ov >= 0.5 && ov <= 10) out.overhead = ov;

  const fx = Number(qs.get('fx'));
  if (Number.isFinite(fx) && fx >= 0.5 && fx <= 5) out.fx = fx;

  const cur = qs.get('cur');
  if (cur === 'AUD' || cur === 'USD') out.currency = cur;

  const ll = qs.get('ll');
  if (ll === '300m' || ll === '600m') out.littleLamb = ll;

  const tps = Number(qs.get('tps'));
  if (Number.isFinite(tps) && tps >= 1000 && tps <= 5_000_000) out.tokPerSec = tps;

  return out;
}

function PressVerifyKitInner({ mode = 'full', initialTab = 'calculator' }: PressVerifyKitProps) {
  const isCompact = mode === 'cost-compact';
  const [activeTab, setActiveTab] = useState<VerifyTabId>(initialTab);
  const [model, setModel] = useState<PricingModelId>('measured_333m_5090');
  const [usdPerGpuHr, setUsdPerGpuHr] = useState<number>(NED_CANONICAL.default5090UsdPerGpuHr);
  const [overheadMultiplier, setOverheadMultiplier] = useState<number>(1.0);
  const [effectiveTokPerSec, setEffectiveTokPerSec] = useState<number>(NED_CANONICAL.measured331MTokPerSec);
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [fxAudPerUsd, setFxAudPerUsd] = useState<number>(NED_CANONICAL.defaultFxAudPerUsd);
  const [littleLambMode, setLittleLambMode] = useState<'300m' | '600m'>('300m');
  const [customTokensBySlug, setCustomTokensBySlug] = useState<Record<string, number>>({});
  const [sourceFilter, setSourceFilter] = useState<'all' | SourceCategory>('all');
  const [statusMsg, setStatusMsg] = useState<string>('');

  // Sanity check Ned's own bill sliders
  const [sanityTokPerSec, setSanityTokPerSec] = useState<number>(400_000);
  const [sanityCards, setSanityCards] = useState<number>(4);

  useEffect(() => {
    const parsed = parseHashState();
    if (parsed.tab && !isCompact) setActiveTab(parsed.tab);
    if (parsed.model) setModel(parsed.model);
    if (parsed.usdPerGpuHr != null) setUsdPerGpuHr(parsed.usdPerGpuHr);
    if (parsed.overhead != null) setOverheadMultiplier(parsed.overhead);
    if (parsed.fx != null) setFxAudPerUsd(parsed.fx);
    if (parsed.currency) setCurrency(parsed.currency);
    if (parsed.littleLamb) setLittleLambMode(parsed.littleLamb);
    if (parsed.tokPerSec != null) setEffectiveTokPerSec(parsed.tokPerSec);
  }, [isCompact]);

  const calcOpts: CalculatorOptions = useMemo(
    () => ({
      model,
      usdPerGpuHr,
      overheadMultiplier,
      effectiveTokPerSecAt331M: effectiveTokPerSec,
      h100Mfu: NED_CANONICAL.h100DefaultMfu,
      littleLambMode,
      customTokensBySlug,
    }),
    [model, usdPerGpuHr, overheadMultiplier, effectiveTokPerSec, littleLambMode, customTokensBySlug],
  );

  const modelMeta = PRICING_MODELS.find((m) => m.id === model) ?? PRICING_MODELS[0];
  const top5Totals = useMemo(() => estimateTop5Totals(calcOpts), [calcOpts]);
  const nedTotals = useMemo(() => summarizeNedCostLedger(), []);
  const sanity = useMemo(
    () => estimateNedSanityCost({ tokPerSec4x5090: sanityTokPerSec, cards: sanityCards }),
    [sanityTokPerSec, sanityCards],
  );

  const filteredSources = useMemo(
    () => (sourceFilter === 'all' ? SOURCE_LEDGER : SOURCE_LEDGER.filter((s) => s.category === sourceFilter)),
    [sourceFilter],
  );

  const flashStatus = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => {
      setStatusMsg((prev) => (prev === msg ? '' : prev));
    }, 3000);
  };

  const handleSelectModel = (nextModel: PricingModelId) => {
    setModel(nextModel);
    const meta = PRICING_MODELS.find((m) => m.id === nextModel);
    if (meta && nextModel !== 'custom') {
      setUsdPerGpuHr(meta.defaultUsdPerGpuHr);
    }
    if (nextModel === 'measured_333m_5090') {
      setEffectiveTokPerSec(NED_CANONICAL.measured331MTokPerSec);
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        flashStatus(`Copied ${label}`);
        return;
      }
    } catch {
      // Fallback below
    }
    flashStatus(`${label} ready (clipboard unavailable in this context)`);
  };

  const handleCopyMarkdown = () => {
    const md = buildMarkdownExport(calcOpts, currency, fxAudPerUsd);
    void copyText(md, 'Markdown table');
  };

  const handleDownloadJson = () => {
    const payload = {
      generated_at: new Date().toISOString(),
      source: 'https://nothingup.org/press/verify',
      ned_kelly: NED_CANONICAL,
      ned_stage_cost_ledger: NED_STAGE_COST_LEDGER,
      ned_ledger_totals: nedTotals,
      calculator_options: { ...calcOpts, currency, fx_aud_per_usd: fxAudPerUsd },
      top5_totals: top5Totals,
      rivals: RIVAL_COST_LEDGER.map((r) => ({ ...r, estimate: estimateRivalCost(r, calcOpts) })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ned-kelly-cost-verification.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    flashStatus('Downloaded JSON');
  };

  const handleCopyPermalink = () => {
    const params = new URLSearchParams({
      tab: activeTab,
      model,
      rate: usdPerGpuHr.toFixed(2),
      overhead: overheadMultiplier.toFixed(2),
      fx: fxAudPerUsd.toFixed(2),
      cur: currency,
      ll: littleLambMode,
      tps: String(Math.round(effectiveTokPerSec)),
    });
    const base = typeof window !== 'undefined' ? window.location.href.split('#')[0] : 'https://nothingup.org/press/verify';
    const link = `${base}#${params.toString()}`;
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', `#${params.toString()}`);
    }
    void copyText(link, 'shareable permalink');
  };

  const renderLedgerTable = () => (
    <div className="pv-root">
      <div className="pv-summary-strip" aria-label="Ned Kelly reconciled Vast.ai spend summary">
        <div className="pv-kpi is-highlight">
          <span className="pv-kpi-val">{formatCurrency(nedTotals.directUsd, currency, fxAudPerUsd)}</span>
          <span className="pv-kpi-lbl">Direct Lineage GPU Cost</span>
          <span className="pv-kpi-sub">US${NED_CANONICAL.usdPerBillionTokens.toFixed(2)}/B tokens · 65.1B tokens</span>
        </div>
        <div className="pv-kpi">
          <span className="pv-kpi-val">{formatCurrency(nedTotals.rdDeltaUsd, currency, fxAudPerUsd)}</span>
          <span className="pv-kpi-lbl">Non-Lineage R&amp;D &amp; Retries</span>
          <span className="pv-kpi-sub">Bake-offs, superseded drafts, eval sweeps</span>
        </div>
        <div className="pv-kpi">
          <span className="pv-kpi-val">{formatCurrency(nedTotals.allInUsd, currency, fxAudPerUsd)}</span>
          <span className="pv-kpi-lbl">All-In Program R&amp;D</span>
          <span className="pv-kpi-sub">Exact ratio: {NED_CANONICAL.nedAllInRatio.toFixed(2)}× direct</span>
        </div>
        <div className="pv-kpi">
          <span className="pv-kpi-val">1–4× 5090</span>
          <span className="pv-kpi-lbl">Vast.ai Hardware Mix</span>
          <span className="pv-kpi-sub">4× S1–S4 · 1× S5–S6 · 2× S7</span>
        </div>
      </div>

      <div className="pv-table-wrap">
        <table className="pv-table">
          <thead>
            <tr>
              <th>Stage / Cost Line</th>
              <th>Hardware</th>
              <th>Bucket</th>
              <th className="num">Cost ({currency})</th>
              <th>Receipt Status</th>
            </tr>
          </thead>
          <tbody>
            {NED_STAGE_COST_LEDGER.map((row) => (
              <tr key={row.id}>
                <td>
                  <strong>{row.stage}</strong>
                  <span className="pv-cell-sub">{row.scope}</span>
                  {row.finishingUsdNote && <span className="pv-cell-sub">{row.finishingUsdNote}</span>}
                  <span className="pv-cell-sub">{row.note}</span>
                </td>
                <td>{row.hardware}</td>
                <td>{row.bucket === 'direct' ? 'Direct lineage' : 'R&D delta'}</td>
                <td className="num">{formatCurrency(row.usd, currency, fxAudPerUsd, { decimals: 2 })}</td>
                <td>
                  <span className={`pv-badge ${row.status === 'measured' ? 'is-measured' : 'is-reconciled'}`}>
                    {row.status === 'measured' ? 'Measured Receipt' : 'Reconciled Aggregate'}
                  </span>
                </td>
              </tr>
            ))}
            <tr className="is-total">
              <td>Direct Lineage Total (Stage 1 + Stages 3–8)</td>
              <td>1–4× RTX 5090</td>
              <td>Direct lineage</td>
              <td className="num">{formatCurrency(nedTotals.directUsd, currency, fxAudPerUsd, { decimals: 2 })}</td>
              <td><span className="pv-badge is-measured">Reconciled Exact</span></td>
            </tr>
            <tr className="is-total">
              <td>All-In Program Total (Direct + R&amp;D Delta)</td>
              <td>1–4× RTX 5090</td>
              <td>All-in R&amp;D</td>
              <td className="num">{formatCurrency(nedTotals.allInUsd, currency, fxAudPerUsd, { decimals: 2 })}</td>
              <td><span className="pv-badge is-measured">Reconciled Exact</span></td>
            </tr>
          </tbody>
        </table>
      </div>

      <details className="pv-drawer">
        <summary>Check Ned Kelly’s own bill (sanity calculator)</summary>
        <div className="pv-drawer-body">
          <p className="pv-note">
            Test whether US$131.68 is physically plausible for 65.082B tokens on rented 4× RTX 5090 boxes:
          </p>
          <div className="pv-sliders">
            <label className="pv-field">
              <span className="pv-field-top">
                <span>Aggregate throughput (tok/s)</span>
                <span className="pv-field-val">{sanityTokPerSec.toLocaleString('en-US')} tok/s</span>
              </span>
              <input
                className="pv-range"
                type="range"
                min={200000}
                max={700000}
                step={25000}
                value={sanityTokPerSec}
                onChange={(e) => setSanityTokPerSec(Number(e.target.value))}
              />
            </label>
            <label className="pv-field">
              <span className="pv-field-top">
                <span>Cards per box</span>
                <span className="pv-field-val">{sanityCards}× RTX 5090</span>
              </span>
              <input
                className="pv-range"
                type="range"
                min={1}
                max={8}
                step={1}
                value={sanityCards}
                onChange={(e) => setSanityCards(Number(e.target.value))}
              />
            </label>
          </div>
          <code className="pv-code">
            {NED_CANONICAL.cumulativeTokensB}B tokens ÷ ({(sanityTokPerSec / 1000).toFixed(0)}k tok/s × 3600) ={' '}
            {sanity.boxHours.toFixed(1)} box-hrs ({sanity.gpuHours.toFixed(0)} GPU-hrs) → implies{' '}
            US${sanity.impliedUsdPerGpuHr.toFixed(2)}/GPU-hr direct (US${sanity.impliedAllInUsdPerGpuHr.toFixed(2)}/GPU-hr all-in)
          </code>
          <p className="pv-note">
            At ~400k tok/s on a 4× RTX 5090 rig (~45.2 box-hrs / ~181 GPU-hrs), US$131.68 implies ~US$0.73/GPU-hr all-in including storage, egress, and eval overhead.
          </p>
        </div>
      </details>

      <p className="pv-note">
        We never invent per-stage cents. Rows marked <strong>Measured Receipt</strong> come directly from metered Vast.ai logs; rows marked <strong>Reconciled Aggregate</strong> balance exactly to the certified program totals in <code>src/data/flagship-claims.json</code> while awaiting per-instance Postgres invoice export.
      </p>
    </div>
  );

  const renderCalculator = () => (
    <div className="pv-root">
      <div className="pv-summary-strip" aria-label="Cost comparison headline">
        <div className="pv-kpi is-highlight">
          <span className="pv-kpi-val">{formatCurrency(NED_CANONICAL.directUsd, currency, fxAudPerUsd)}</span>
          <span className="pv-kpi-lbl">Ned Kelly Direct</span>
          <span className="pv-kpi-sub">
            {formatCurrency(NED_CANONICAL.allInUsd, currency, fxAudPerUsd)} all-in R&amp;D · 9–0 Queensberry
          </span>
        </div>
        <div className="pv-kpi">
          <span className="pv-kpi-val">{formatCurrency(top5Totals.costUsd, currency, fxAudPerUsd, { compact: true })}</span>
          <span className="pv-kpi-lbl">Top 5 Rivals Floor</span>
          <span className="pv-kpi-sub">
            {Math.round(top5Totals.gpuHours).toLocaleString('en-US')} GPU-hrs ({littleLambMode === '600m' ? '600M Qwen3 base' : '300M deployed'})
          </span>
        </div>
        <div className="pv-kpi">
          <span className="pv-kpi-val">{Math.round(top5Totals.multipleOfNedDirect).toLocaleString('en-US')}×</span>
          <span className="pv-kpi-lbl">vs Ned Direct</span>
          <span className="pv-kpi-sub">
            {Math.round(top5Totals.multipleOfNedAllIn).toLocaleString('en-US')}× vs Ned all-in R&amp;D
          </span>
        </div>
        <div className="pv-kpi">
          <span className="pv-kpi-val">{modelMeta.shortLabel}</span>
          <span className="pv-kpi-lbl">Active Pricing Model</span>
          <span className="pv-kpi-sub">
            {model === 'linear_ned_103m' ? 'Scaled from US$2.02/B' : `US$${usdPerGpuHr.toFixed(2)}/GPU-hr`} · {overheadMultiplier.toFixed(2)}× overhead
          </span>
        </div>
      </div>

      <div className="pv-controls">
        <div className="pv-control-row">
          <div className="pv-control-group" role="group" aria-label="Pricing model">
            <span className="pv-label">Pricing Model</span>
            {PRICING_MODELS.map((m) => (
              <button
                key={m.id}
                type="button"
                className="pv-pill"
                aria-pressed={model === m.id}
                onClick={() => handleSelectModel(m.id)}
              >
                {m.shortLabel}
              </button>
            ))}
          </div>

          <div className="pv-control-group" role="group" aria-label="Currency">
            <span className="pv-label">Currency</span>
            <button type="button" className="pv-pill" aria-pressed={currency === 'USD'} onClick={() => setCurrency('USD')}>
              USD
            </button>
            <button type="button" className="pv-pill" aria-pressed={currency === 'AUD'} onClick={() => setCurrency('AUD')}>
              AUD
            </button>
          </div>
        </div>

        <div className="pv-control-row">
          <div className="pv-control-group" role="group" aria-label="Overhead multiplier presets">
            <span className="pv-label">Overhead</span>
            {OVERHEAD_PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                className="pv-pill"
                aria-pressed={Math.abs(overheadMultiplier - p.value) < 0.01}
                onClick={() => setOverheadMultiplier(p.value)}
                title={p.detail}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="pv-control-group" role="group" aria-label="LittleLamb parameter basis">
            <span className="pv-label">LittleLamb</span>
            <button
              type="button"
              className="pv-pill"
              aria-pressed={littleLambMode === '300m'}
              onClick={() => setLittleLambMode('300m')}
            >
              300M deployed
            </button>
            <button
              type="button"
              className="pv-pill"
              aria-pressed={littleLambMode === '600m'}
              onClick={() => setLittleLambMode('600m')}
            >
              600M Qwen3 base
            </button>
          </div>
        </div>

        <div className="pv-sliders">
          <label className="pv-field">
            <span className="pv-field-top">
              <span>{model === 'cloud_h100' ? 'H100 SXM rate (US$/GPU-hr)' : 'RTX 5090 rate (US$/GPU-hr)'}</span>
              <span className="pv-field-val">
                {model === 'linear_ned_103m' ? 'Ned’s implied rate (~US$0.73/GPU-hr)' : `US$${usdPerGpuHr.toFixed(2)}/hr`}
              </span>
            </span>
            <input
              className="pv-range"
              type="range"
              aria-label="GPU hourly rate in USD"
              min={model === 'cloud_h100' ? 1.5 : 0.3}
              max={model === 'cloud_h100' ? 5.0 : 1.5}
              step={model === 'cloud_h100' ? 0.1 : 0.05}
              value={usdPerGpuHr}
              disabled={model === 'linear_ned_103m'}
              onChange={(e) => setUsdPerGpuHr(Number(e.target.value))}
            />
          </label>

          <label className="pv-field">
            <span className="pv-field-top">
              <span>Indicative FX (AUD per US$1 — edit live)</span>
              <span className="pv-field-val">{fxAudPerUsd.toFixed(2)}</span>
            </span>
            <input
              className="pv-input"
              type="number"
              aria-label="AUD per USD exchange rate"
              min={0.5}
              max={5.0}
              step={0.01}
              value={fxAudPerUsd}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v) && v >= 0.5 && v <= 5) setFxAudPerUsd(v);
              }}
            />
          </label>

          {model === 'custom' && (
            <label className="pv-field">
              <span className="pv-field-top">
                <span>Custom tok/s at 331.4M (per 5090)</span>
                <span className="pv-field-val">{effectiveTokPerSec.toLocaleString('en-US')} tok/s</span>
              </span>
              <input
                className="pv-input"
                type="number"
                aria-label="Custom throughput tokens per second at 331.4M"
                min={5000}
                max={500000}
                step={1000}
                value={effectiveTokPerSec}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v) && v >= 5000) setEffectiveTokPerSec(v);
                }}
              />
            </label>
          )}
        </div>

        <div className="pv-actions">
          <button type="button" className="pv-btn primary" onClick={handleCopyMarkdown}>
            Copy Markdown Table
          </button>
          <button type="button" className="pv-btn" onClick={handleDownloadJson}>
            Download JSON
          </button>
          <button type="button" className="pv-btn" onClick={handleCopyPermalink}>
            Copy Shareable Permalink
          </button>
          {statusMsg && (
            <span className="pv-status" role="status" aria-live="polite">
              ✓ {statusMsg}
            </span>
          )}
        </div>
      </div>

      <div className="pv-table-wrap">
        <table className="pv-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Model &amp; Primary Sources</th>
              <th>Params</th>
              <th>Pretrain Diet</th>
              <th className="num">Est. GPU-Hrs</th>
              <th className="num">Est. Cost ({currency})</th>
              <th className="num">vs Ned Direct</th>
              <th>Queensberry</th>
            </tr>
          </thead>
          <tbody>
            <tr className="is-ned">
              <td>—</td>
              <td>
                <strong>Ned Kelly 100M (Nothing Up)</strong>
                <span className="pv-cell-sub">64.8 MB WebGPU Q4 · 1–4× Vast.ai RTX 5090s</span>
                <div className="pv-source-links">
                  <a href="/models/100m/manifest.json" target="_blank" rel="noopener noreferrer">Manifest</a>
                  <a href="/models/ned-kelly/ledger">123-Source Ledger</a>
                  <a href="/models/ned-kelly/leaderboard">9–0 Bouts</a>
                </div>
              </td>
              <td>102.6M<span className="pv-cell-sub">103.1M train</span></td>
              <td>65.1B<span className="pv-cell-sub">0.065T exact</span></td>
              <td className="num">~181*</td>
              <td className="num">
                {formatCurrency(NED_CANONICAL.directUsd, currency, fxAudPerUsd)}
                <span className="pv-cell-sub">{formatCurrency(NED_CANONICAL.allInUsd, currency, fxAudPerUsd)} all-in</span>
              </td>
              <td className="num">1.0×</td>
              <td><strong>9W–0D–0L</strong></td>
            </tr>
            {RIVAL_COST_LEDGER.map((rival) => {
              const est = estimateRivalCost(rival, calcOpts);
              return (
                <tr key={rival.slug}>
                  <td>{rival.rank}</td>
                  <td>
                    <strong>{rival.name}</strong>
                    {rival.top5 && <span className="pv-badge is-top5">Top 5</span>}
                    <span className="pv-cell-sub">{rival.lab} · {rival.architecture}</span>
                    <div className="pv-source-links">
                      {rival.sources.map((src) => (
                        <a key={src.href} href={src.href} target="_blank" rel="noopener noreferrer">
                          {src.label} ↗
                        </a>
                      ))}
                    </div>
                  </td>
                  <td>
                    {est.paramsM}M
                    <span className="pv-cell-sub">{rival.slug === 'multiverse-littlelamb' ? (littleLambMode === '600m' ? 'Qwen3-0.6B base' : 'deployed weights') : rival.paramsDisplay.split(' ')[1] ?? ''}</span>
                  </td>
                  <td>
                    {rival.tokensTrillions == null ? (
                      <>
                        <label>
                          <span className="pv-cell-sub" style={{ marginTop: 0 }}>Undisclosed (enter T):</span>
                          <input
                            className="pv-input pv-input-inline"
                            type="number"
                            min={0.1}
                            max={100}
                            step={0.1}
                            placeholder="e.g. 2"
                            aria-label={`Custom pretraining trillions of tokens for ${rival.name}`}
                            value={customTokensBySlug[rival.slug] ?? ''}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setCustomTokensBySlug((prev) => {
                                const next = { ...prev };
                                const num = Number(raw);
                                if (!raw || !Number.isFinite(num) || num <= 0) delete next[rival.slug];
                                else next[rival.slug] = num;
                                return next;
                              });
                            }}
                          />
                        </label>
                      </>
                    ) : (
                      <>
                        <strong>{rival.tokensDisplay}</strong>
                        <span className="pv-cell-sub">{rival.tokensNote}</span>
                      </>
                    )}
                  </td>
                  <td className="num">
                    {est.gpuHours == null ? 'N/A' : Math.round(est.gpuHours).toLocaleString('en-US')}
                  </td>
                  <td className="num">
                    {est.costUsd == null ? (
                      'N/A'
                    ) : est.costUsdHigh != null ? (
                      <>
                        {formatCurrency(est.costUsd, currency, fxAudPerUsd, { compact: true })}–
                        {formatCurrency(est.costUsdHigh, currency, fxAudPerUsd, { compact: true })}
                      </>
                    ) : (
                      formatCurrency(est.costUsd, currency, fxAudPerUsd, { compact: true })
                    )}
                  </td>
                  <td className="num">
                    {est.multipleOfNedDirect == null
                      ? '—'
                      : `${Math.round(est.multipleOfNedDirect).toLocaleString('en-US')}×`}
                  </td>
                  <td>
                    <a href={`/leaderboard/bouts/${rival.slug}`}>{rival.scorecard}</a>
                  </td>
                </tr>
              );
            })}
            <tr className="is-total">
              <td colSpan={4}>Top 5 Rivals Combined Bare Spot-GPU Floor (IBM, Liquid, Google, LittleLamb, Meta)</td>
              <td className="num">{Math.round(top5Totals.gpuHours).toLocaleString('en-US')}</td>
              <td className="num">{formatCurrency(top5Totals.costUsd, currency, fxAudPerUsd, { compact: true })}</td>
              <td className="num">{Math.round(top5Totals.multipleOfNedDirect).toLocaleString('en-US')}×</td>
              <td>5–0 vs Top 5</td>
            </tr>
          </tbody>
        </table>
      </div>

      <details className="pv-drawer">
        <summary>Transparent Formula &amp; Assumptions Drawer</summary>
        <div className="pv-drawer-body">
          <p>
            <strong>Active model:</strong> {modelMeta.label} — {modelMeta.summary}
          </p>
          <code className="pv-code">
            FLOPs = 6 × N × D{'\n'}
            {modelMeta.formulaLabel}
            {'\n'}
            Cost = GPU-hrs × US$${usdPerGpuHr.toFixed(2)}/hr × {overheadMultiplier.toFixed(2)}× overhead
          </code>
          <p className="pv-note">
            All rival estimates represent a <strong>strictly conservative bare single-pass pretraining floor</strong> at the exact same spot-GPU rates — excluding R&amp;D ablations, failed runs, post-training/RL, teacher distillation (e.g. Meta MobileLLM-R1 Llama teacher), data curation, and enterprise cloud markup. *Ned Kelly ~181 GPU-hrs assumes 400k tok/s on 4× RTX 5090s across 65.082B tokens. FX rate ({fxAudPerUsd.toFixed(2)} AUD/USD) is indicative — edit live above.
          </p>
        </div>
      </details>
    </div>
  );

  const renderSources = () => (
    <div className="pv-root">
      <div className="pv-control-row">
        <div className="pv-control-group" role="group" aria-label="Filter primary sources">
          {SOURCE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="pv-pill"
              aria-pressed={sourceFilter === cat.id}
              onClick={() => setSourceFilter(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <span className="pv-note">{filteredSources.length} verified primary links</span>
      </div>

      <div className="pv-card-grid">
        {filteredSources.map((src) => (
          <article key={src.id} className="pv-source-card">
            <div className="pv-source-card-top">
              <span
                className={`pv-badge ${
                  src.badge === 'Certified Harness Receipt'
                    ? 'is-measured'
                    : src.badge === 'Published Paper'
                      ? 'is-paper'
                      : src.badge === 'Open Code / Manifest'
                        ? 'is-reconciled'
                        : 'is-vendor'
                }`}
              >
                {src.badge}
              </span>
              {src.hashOrScope && (
                <span className="pv-cell-sub" style={{ marginTop: 0, fontFamily: 'var(--mono)' }}>
                  {src.hashOrScope}
                </span>
              )}
            </div>
            <a href={src.href} target="_blank" rel="noopener noreferrer">
              {src.title} ↗
            </a>
            <p>{src.note}</p>
          </article>
        ))}
      </div>
    </div>
  );

  const renderFactCheck = () => (
    <div className="pv-root">
      <p className="pv-note">
        Six timed checks totalling <strong>60 seconds</strong> so any journalist, editor, or sceptic can verify every headline claim independently before publishing.
      </p>
      <div className="pv-checklist">
        {FACT_CHECK_STEPS.map((step) => (
          <article key={step.number} className="pv-check-item">
            <div className="pv-check-time">
              #{step.number} · {step.secondsLabel}
            </div>
            <div className="pv-check-body">
              <h3>{step.title}</h3>
              <p>{step.whatToCheck}</p>
              <div className="pv-check-cmd-row">
                <code className="pv-code">{step.commandOrUrl}</code>
                <button
                  type="button"
                  className="pv-btn"
                  onClick={() => void copyText(step.commandOrUrl, `step #${step.number}`)}
                >
                  Copy
                </button>
              </div>
              <p className="pv-note">
                <strong>Expected:</strong> {step.expected}
              </p>
            </div>
          </article>
        ))}
      </div>
      {statusMsg && (
        <span className="pv-status" role="status" aria-live="polite">
          ✓ {statusMsg}
        </span>
      )}
    </div>
  );

  if (isCompact) {
    return (
      <div className="pv-root">
        <div className="pv-compact-head">
          <p>
            Reconciled Vast.ai stage spend summing exactly to <strong>US$131.68 direct</strong> and{' '}
            <strong>US$229.84 all-in R&amp;D</strong> — paired with the live sub-400M rival spot-GPU floor.
          </p>
          <a className="pv-btn primary" href="/press/verify">
            Open Full Verifier, Sources &amp; 60s Fact-Check →
          </a>
        </div>
        {renderLedgerTable()}
        <details className="pv-drawer">
          <summary>Compare against Top 5 sub-400M rivals (interactive spot-GPU calculator)</summary>
          <div className="pv-drawer-body" style={{ paddingTop: 12 }}>
            {renderCalculator()}
          </div>
        </details>
      </div>
    );
  }

  return (
    <div className="pv-root">
      <div className="pv-tabs" role="tablist" aria-label="Open verification kit sections">
        {(
          [
            ['calculator', '1 · Rival Spot-GPU Calculator'],
            ['ledger', '2 · Ned Kelly Vast.ai Ledger'],
            ['sources', '3 · Primary Source Ledger'],
            ['factcheck', '4 · 60-Second Fact-Check Kit'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`pv-tab-${id}`}
            aria-controls={`pv-panel-${id}`}
            aria-selected={activeTab === id}
            className="pv-tab"
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`pv-panel-${activeTab}`}
        aria-labelledby={`pv-tab-${activeTab}`}
      >
        {activeTab === 'calculator' && renderCalculator()}
        {activeTab === 'ledger' && renderLedgerTable()}
        {activeTab === 'sources' && renderSources()}
        {activeTab === 'factcheck' && renderFactCheck()}
      </div>
    </div>
  );
}

const PressVerifyKit = withErrorBoundary(PressVerifyKitInner, 'PressVerifyKit');
export default PressVerifyKit;
