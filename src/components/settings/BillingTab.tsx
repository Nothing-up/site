// Billing profile, tax residency, and credit pack top-up tab extracted from UserSettings.tsx.

import { useEffect, useState } from 'react';
import { LoginForm } from '@/components/LoginGate';
import {
  fetchBillingProfile,
  readLocalBillingProfile,
  saveBillingProfile,
  useLogin,
  type BillingProfile,
} from '@/lib/login';
import { btnCls, cardCls, emptyCls, fieldCls, pillCls } from '@/lib/ui';
import { Select } from '@/components/ui/select';
import type { components } from '@/types/publicApi';

type TrainingQuotaReport = components['schemas']['TrainingQuotaReport'];
const fmtAud = (n: number): string => `A$${n.toFixed(2)}`;
const fmtUsd = (n: number): string => `US$${n.toFixed(2)}`;
const NOT_COUNTRIES = new Set([
  'EU', 'EZ', 'UN', 'QO', 'XA', 'XB', 'ZZ',
  'AN', 'BU', 'CS', 'DD', 'DY', 'FX', 'HV', 'NH', 'RH', 'SU', 'TP', 'VD', 'YD', 'YU', 'ZR',
  'AC', 'CP', 'CQ', 'DG', 'EA', 'IC', 'TA', 'UK',
]);
const listCountries = (): { code: string; name: string }[] => {
  const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
  const out: { code: string; name: string }[] = [];
  for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
    const code = String.fromCharCode(a, b);
    const name = NOT_COUNTRIES.has(code) ? undefined : names.of(code);
    if (name) out.push({ code, name });
  }
  return out.sort((x, y) => x.name.localeCompare(y.name));
};

const CREDIT_PACKS = [
  { usd: 15, aud: 25, label: 'Starter Pack', note: 'Covers Edge 70M fine-tunes & vertical teacher runs' },
  { usd: 50, aud: 75, label: 'Builder Pack', note: 'Covers multiple fine-tunes or Mobile 300M fitouts' },
  { usd: 125, aud: 195, label: 'From-Scratch Edge Pack', note: 'Covers a full 80B 3-stage Edge 70M pretrain + teaching legs' },
  { usd: 250, aud: 390, label: 'Express Fleet Pack', note: 'Covers multi-H100 express runs & multiple verticals' },
] as const;

export function BillingTab() {
  const login = useLogin();
  const [quota, setQuota] = useState<TrainingQuotaReport | null>(null);
  const [selectedPack, setSelectedPack] = useState<number>(125);
  const [requestedPack, setRequestedPack] = useState<number | null>(null);
  const [countries] = useState(listCountries);
  const [billing, setBilling] = useState<BillingProfile>(readLocalBillingProfile);
  const [billingSaved, setBillingSaved] = useState(false);

  useEffect(() => {
    const raw = Number(new URLSearchParams(window.location.search).get('topup') || 0);
    if (raw > 0) {
      const fit = CREDIT_PACKS.find((p) => p.usd >= raw) ?? CREDIT_PACKS[CREDIT_PACKS.length - 1];
      setSelectedPack(fit.usd);
    }
  }, []);

  useEffect(() => {
    if (!login?.logged_in) {
      setQuota(null);
      return;
    }
    let live = true;
    fetch('/api/settings/training_quota', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<TrainingQuotaReport>) : null))
      .then((d) => {
        if (live && d) setQuota(d);
      })
      .catch(() => {});
    fetchBillingProfile().then((p) => { if (live) setBilling(p); });
    return () => {
      live = false;
    };
  }, [login?.logged_in]);

  const onSaveBilling = async (e: React.FormEvent) => {
    e.preventDefault();
    const saved = await saveBillingProfile(billing);
    setBilling(saved);
    setBillingSaved(true);
    setTimeout(() => setBillingSaved(false), 2500);
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section className={cardCls(false, 'panel')}>
        <h2>Usage &amp; Training Credits <span className="note">metered GPU training &amp; vertical teaching runs</span></h2>
        <p className="s">
          Every run on the Bench or Factory draws from your training credit balance at the exact tier quote you select
          (Economy Spot, Balanced, or Express NVLink). Cached vertical teaching legs in the Library are always $0.00.
        </p>

        {!login ? (
          <div className={emptyCls()}>Checking sign-in status…</div>
        ) : !login.logged_in ? (
          <div className="mt">
            <LoginForm what="your training credit balance and credit top-ups" />
          </div>
        ) : (
          <div className="govstats mt">
            <div className="govstat">
              <b style={{ color: 'var(--good)' }}>
                {fmtAud(quota?.remaining_aud ?? (quota?.remaining_usd ?? 0) * (quota?.usd_to_aud ?? 1.55))}
              </b>
              <span>credits available (AUD)</span>
            </div>
            <div className="govstat">
              <b>{fmtAud(quota?.spent_aud ?? (quota?.spent_usd ?? 0) * (quota?.usd_to_aud ?? 1.55))}</b>
              <span>spent this month (AUD)</span>
            </div>
            <div className="govstat">
              <b>{quota?.runs?.length ?? 0}</b>
              <span>your GPU hires this month</span>
            </div>
          </div>
        )}
      </section>

      <section className={cardCls(false, 'panel')}>
        <h2>Australian University Founders &amp; Data Centres</h2>
        <p className="s">
          Student startup teams at Australian universities receive <b>A$500/mo in sovereign GPU credits (0% equity)</b>{' '}
          under Cohort 1. Australian-owned data centres can sponsor Cohort 1 via pooled AUD credits or off-peak GPU racks.
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 10 }}>
          <a href="/universities" className={btnCls('outline')} style={{ textDecoration: 'none' }}>
            University Founders &amp; Course Workshops →
          </a>
          <a href="/partners/compute" className={btnCls('outline')} style={{ textDecoration: 'none' }}>
            Sovereign Compute Partners (AU DCs) →
          </a>
        </div>
      </section>

      <section className={cardCls(false, 'panel')}>
        <h2>Buy Training Credits (AUD) <span className="note">compute + 10% non-profit margin · billed in AUD</span></h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 12,
            marginTop: 12,
          }}
        >
          {CREDIT_PACKS.map((p) => {
            const active = selectedPack === p.usd;
            return (
              <button
                key={p.usd}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedPack(p.usd);
                  setRequestedPack(null);
                }}
                style={{
                  textAlign: 'left',
                  padding: '13px 15px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  background: active ? 'rgba(201, 162, 74, 0.1)' : 'var(--bg)',
                  border: active ? '1px solid #c9a24a' : '1px solid var(--line)',
                  color: 'inherit',
                  font: 'inherit',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <b style={{ fontSize: '1.15rem' }}>A${p.aud}</b>
                  <span className="s">{p.label}</span>
                </div>
                <div className="s" style={{ opacity: 0.7, fontSize: '0.78rem' }}>({fmtUsd(p.usd)} compute value)</div>
                <p className="s" style={{ margin: '6px 0 0', opacity: 0.85 }}>{p.note}</p>
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginTop: 16 }}>
          <button
            type="button"
            className={btnCls('default')}
            onClick={() => setRequestedPack(selectedPack)}
          >
            Purchase A${CREDIT_PACKS.find((p) => p.usd === selectedPack)?.aud ?? selectedPack} in credits
          </button>
          <a href="/factory/scratch?mode=simple" style={{ color: 'var(--accent)', fontSize: '0.88rem' }}>
            ← Back to the Bench
          </a>
        </div>
        {requestedPack !== null && (
          <p className="s mt" style={{ color: 'var(--good)' }}>
            Checkout for the <b>A${CREDIT_PACKS.find((p) => p.usd === requestedPack)?.aud ?? requestedPack} AUD</b> credit
            pack is queued on your account — Stripe Australia self-serve checkout unlocks alongside public hosted launch.
          </p>
        )}
      </section>

      <section className={cardCls(false, 'panel')}>
        <h2>Tax &amp; Invoicing Details <span className="note">only needed when purchasing credits or claiming business tax invoices</span></h2>
        <p className="s">
          Your country determines GST/tax treatment on paid training or inference credits. Businesses can add an ABN or VAT number for tax invoices.
        </p>
        <form onSubmit={onSaveBilling} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 12 }}>
          <label style={{ display: 'grid', gap: 4 }}>
            <span className="s">Billing country</span>
            <Select
              className={fieldCls('w-56')}
              value={billing.country}
              onChange={(e) => setBilling((b) => ({ ...b, country: e.target.value }))}
              aria-label="Billing country"
            >
              {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </Select>
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span className="s">ABN or VAT number (optional)</span>
            <input
              type="text"
              className={fieldCls('w-56')}
              placeholder="e.g. ABN 12 345 678 901"
              value={billing.tax_id}
              onChange={(e) => setBilling((b) => ({ ...b, tax_id: e.target.value }))}
              spellCheck={false}
            />
          </label>
          <button type="submit" className={btnCls('outline')}>
            Save tax details
          </button>
          {billingSaved ? <span className="s" style={{ color: 'var(--good)' }}>Saved</span> : null}
        </form>
      </section>
    </div>
  );
}
