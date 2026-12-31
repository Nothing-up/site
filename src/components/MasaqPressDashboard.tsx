/**
 * Journalist & Creator Story Link Builder + MEAA-Ethics-Safe Reader Simulation Insights
 * (/press/insights). Generates canonical Sovereign Australia (/play/sovereign-australia)
 * deep links and chromeless newsroom <iframe> embeds, and previews anonymised electorate-only
 * events stored locally in this browser (with optional PUBLIC_MASAQ_CAMPAIGN_API collection).
 */
import { useEffect, useMemo, useState } from 'react';
import {
  aggregateCampaignEvents,
  parseCampaignParams,
  sanitizeRefSlug,
  type AnonCampaignEvent,
  type CampaignFocus,
  type CampaignSummary,
} from '@nothingup/games/masaq-risk/sim/campaign';
import { Select } from '@/components/ui/select';

const CAMPAIGN_EVENTS_KEY = 'masaq-risk.campaign.v1';

function readLocalEvents(): AnonCampaignEvent[] {
  try {
    const raw = window.localStorage.getItem(CAMPAIGN_EVENTS_KEY);
    return raw ? (JSON.parse(raw) as AnonCampaignEvent[]) : [];
  } catch {
    return [];
  }
}

function buildSovereignUrl(origin: string, ref?: string, focus?: CampaignFocus | null, embed = false): string {
  const base = `${origin.replace(/\/+$/, '')}/play/sovereign-australia`;
  const sp = new URLSearchParams();
  if (embed) sp.set('embed', '1');
  const cleanRef = sanitizeRefSlug(ref);
  if (cleanRef) sp.set('ref', cleanRef);
  if (focus) sp.set('focus', focus);
  const qs = sp.toString();
  return qs ? `${base}?${qs}` : base;
}

function buildSovereignEmbed(origin: string, ref?: string, focus?: CampaignFocus | null): string {
  const url = buildSovereignUrl(origin, ref, focus, true);
  return `<iframe src="${url}" title="Sovereign Australia — AI Clean-Grid Simulator (Nothing Up)" width="100%" height="680" style="border:1px solid #334155;border-radius:10px;" loading="lazy"></iframe>`;
}

function buildSovereignShareLinks(origin: string, ref: string, focus: CampaignFocus) {
  const url = buildSovereignUrl(origin, ref, focus, false);
  const text =
    focus === 'super'
      ? 'Can Australia mobilise superannuation for clean-grid sovereign AI compute? Run the 2026–2031 Sovereign Australia grid simulator:'
      : 'Can Australia build 1 GW of clean sovereign AI by 2027 without a grid blackout? Run the 2026–2031 Sovereign Australia simulator:';
  return {
    xHref: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    blueskyHref: `https://bsky.app/intent/compose?text=${encodeURIComponent(`${text} ${url}`)}`,
  };
}

function buildSovereignCitableSummary(summary: CampaignSummary): string {
  const scopeLabel = summary.ref === 'all' ? 'Sovereign Australia (Nothing Up)' : `campaign "${summary.ref}"`;
  return [
    `Reader Simulation Snapshot (${scopeLabel}):`,
    `• ${summary.simsStarted} simulations started · ${summary.mpLookups} Federal MP postcode lookups · ${summary.emailsDrafted} constituent emails drafted`,
    `• Policy levers enacted in-sim: ${summary.scope2Enacted} Scope 2 Clean-Grid Mandate · ${summary.superEnacted} Superannuation Co-Investment`,
    `• Electorate reach: ${summary.uniqueElectorates.length} / ${summary.totalFederalSeats} Australian federal electorates`,
    `Source: Anonymised electorate-only aggregates (zero PII) via Sovereign Australia (nothingup.org/play/sovereign-australia).`,
  ].join('\n');
}

export function MasaqPressDashboard() {
  const [slug, setSlug] = useState('abc-news-sovereign-grid');
  const [focus, setFocus] = useState<CampaignFocus>('scope2');
  const [filterBySlug, setFilterBySlug] = useState(false);
  const [events, setEvents] = useState<AnonCampaignEvent[]>([]);
  const [copied, setCopied] = useState('');
  const [origin, setOrigin] = useState('https://nothingup.org');

  useEffect(() => {
    setOrigin(window.location.origin);
    const params = parseCampaignParams(window.location.search);
    if (params.ref) {
      setSlug(params.ref);
      setFilterBySlug(true);
    }
    if (params.focus) setFocus(params.focus);
    setEvents(readLocalEvents());
  }, []);

  const cleanSlug = useMemo(() => sanitizeRefSlug(slug) || 'newsroom-story', [slug]);
  const deepUrl = useMemo(() => buildSovereignUrl(origin, cleanSlug, focus, false), [origin, cleanSlug, focus]);
  const embedHtml = useMemo(() => buildSovereignEmbed(origin, cleanSlug, focus), [origin, cleanSlug, focus]);
  const share = useMemo(() => buildSovereignShareLinks(origin, cleanSlug, focus), [origin, cleanSlug, focus]);
  const summary = useMemo(
    () => aggregateCampaignEvents(events, filterBySlug ? cleanSlug : undefined),
    [events, filterBySlug, cleanSlug],
  );
  const citable = useMemo(() => buildSovereignCitableSummary(summary), [summary]);

  const copyText = (label: string, text: string) => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(label);
      window.setTimeout(() => setCopied(''), 2200);
    });
  };

  return (
    <div className="mpress-wrap">
      <header className="mpress-hero">
        <div className="mpress-eyebrow">SOVEREIGN AUSTRALIA · JOURNALIST &amp; CIVIC STORY KIT</div>
        <h1>Newsroom Embeds &amp; Story Links</h1>
        <p className="mpress-lead">
          Built for Australian energy, tech, and political journalists — pair your reporting with a chromeless,
          embeddable 2026–2031 Sovereign Australia clean-grid simulator grounded in FY2025–27 Treasury, NRF, and AEMO
          figures, with zero cookies and zero PII.
        </p>
        <div className="mpress-hero-actions">
          <a className="mpress-btn primary" href={deepUrl}>
            Launch Deep-Linked Sim ↗
          </a>
          <a className="mpress-btn" href="/play/sovereign-australia">
            Open Sovereign Australia
          </a>
          <a className="mpress-btn" href="/press">
            Back to Press Pack
          </a>
        </div>
      </header>

      <section className="mpress-grid">
        <article className="mpress-card">
          <div className="mpress-card-head">
            <h2>1. Story Referral Link &amp; Article Embed</h2>
            <span className="mpress-tag">?ref= Attribution</span>
          </div>
          <p className="mpress-sub">
            Readers arriving via your link or embedded iframe land directly on the chosen policy briefing — no
            onboarding friction and no site chrome inside article embeds.
          </p>

          <div className="mpress-form-row">
            <label className="mpress-field">
              <span>Story / Publication Slug</span>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="e.g. abc-news-sovereign-grid"
                aria-label="Story or publication slug"
              />
            </label>
            <label className="mpress-field">
              <span>Landing Policy Focus</span>
              <Select value={focus} onChange={(e) => setFocus(e.target.value as CampaignFocus)}>
                <option value="scope2">Scope 2 Clean-Grid Mandate (5 Non-Negotiables)</option>
                <option value="super">Mobilise Australian Super (A$4.1T Co-Invest)</option>
                <option value="megawatts">Own the Megawatts (5-Year Grid Sim)</option>
              </Select>
            </label>
          </div>

          <div className="mpress-output">
            <div className="mpress-out-head">
              <b>Shareable Story URL</b>
              <button type="button" className="mpress-mini" onClick={() => copyText('url', deepUrl)}>
                {copied === 'url' ? 'Copied ✓' : 'Copy URL'}
              </button>
            </div>
            <code>{deepUrl}</code>
          </div>

          <div className="mpress-output">
            <div className="mpress-out-head">
              <b>Article Embed (&lt;iframe&gt;)</b>
              <button type="button" className="mpress-mini" onClick={() => copyText('embed', embedHtml)}>
                {copied === 'embed' ? 'Copied ✓' : 'Copy Embed'}
              </button>
            </div>
            <code>{embedHtml}</code>
          </div>

          <div className="mpress-share-row">
            <a className="mpress-btn" href={share.xHref} target="_blank" rel="noopener noreferrer">
              Draft X Post ↗
            </a>
            <a className="mpress-btn" href={share.blueskyHref} target="_blank" rel="noopener noreferrer">
              Draft Bluesky Post ↗
            </a>
          </div>
        </article>

        <article className="mpress-card">
          <div className="mpress-card-head">
            <h2>2. Local Browser Telemetry Preview</h2>
            <div className="mpress-toggle">
              <button
                type="button"
                className={`mpress-mini${!filterBySlug ? ' on' : ''}`}
                onClick={() => setFilterBySlug(false)}
              >
                All Local
              </button>
              <button
                type="button"
                className={`mpress-mini${filterBySlug ? ' on' : ''}`}
                onClick={() => setFilterBySlug(true)}
              >
                {cleanSlug}
              </button>
            </div>
          </div>
          <p className="mpress-sub">
            Previews the exact zero-PII event schema recorded on this device. For cross-reader electorate summaries on a
            published story slug, email <a href="mailto:justin@nothingup.org">justin@nothingup.org</a> to enable
            campaign aggregation for your <code>?ref=</code> tag.
          </p>

          <div className="mpress-kpis">
            <div className="mpress-kpi">
              <b>{summary.simsStarted}</b>
              <span>Sims Started</span>
            </div>
            <div className="mpress-kpi">
              <b>{summary.mpLookups}</b>
              <span>MP Lookups</span>
            </div>
            <div className="mpress-kpi ok">
              <b>{summary.emailsDrafted}</b>
              <span>Emails Drafted</span>
            </div>
            <div className="mpress-kpi cyan">
              <b>
                {summary.uniqueElectorates.length}/{summary.totalFederalSeats}
              </b>
              <span>Electorates</span>
            </div>
          </div>

          <div className="mpress-policy-bar">
            <span>Scope 2 Mandate Enacted: <b>{summary.scope2Enacted}</b></span>
            <span>Super Co-Invest Enacted: <b>{summary.superEnacted}</b></span>
          </div>

          <div className="mpress-elecs">
            <b>Electorates Activated (This Browser):</b>
            {summary.electorateCounts.length > 0 ? (
              <div className="mpress-elec-chips">
                {summary.electorateCounts.slice(0, 18).map((item) => (
                  <span key={item.electorate} className="mpress-elec-chip">
                    {item.electorate} ({item.count})
                  </span>
                ))}
              </div>
            ) : (
              <span className="mpress-muted">
                No electorate lookups recorded in this browser yet — test a postcode in the Scope 2 or Super modal to preview the zero-PII format.
              </span>
            )}
          </div>

          <div className="mpress-output">
            <div className="mpress-out-head">
              <b>Citable Newsroom Summary Format</b>
              <button type="button" className="mpress-mini" onClick={() => copyText('cite', citable)}>
                {copied === 'cite' ? 'Copied ✓' : 'Copy Summary'}
              </button>
            </div>
            <pre>{citable}</pre>
          </div>
        </article>
      </section>

      <section className="mpress-card mpress-ethics">
        <h2>3. MEAA Journalism Ethics &amp; Zero-PII Architecture</h2>
        <ul>
          <li>
            <b>Reader data, not lobbying prizes:</b> Journalists receive anonymised aggregate simulation metrics for
            follow-up reporting and Ministerial accountability — never points, prizes, or undisclosed advocacy incentives.
          </li>
          <li>
            <b>Zero personal information collected:</b> Telemetry records only <code>ref</code>, <code>event</code>,{' '}
            <code>policy</code>, <code>electorate</code>, and calendar day (<code>YYYY-MM-DD</code>). No emails, names,
            or street addresses ever leave the reader’s device.
          </li>
          <li>
            <b>Authentic constituent outreach:</b> MP emails open via native <code>mailto:</code> in the reader’s own
            mail client using official APH Parliamentary Handbook records — never automated spam form-blasters.
          </li>
        </ul>
      </section>
    </div>
  );
}
