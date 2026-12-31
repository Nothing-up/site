/**
 * Journalist & Creator Story Link Builder + MEAA-Ethics-Safe Reader Simulation Insights
 * (/orbitals/masaq/press). Reads anonymised electorate-only aggregates from localStorage
 * (and optional PUBLIC_MASAQ_CAMPAIGN_API when deployed).
 */
import { useEffect, useMemo, useState } from 'react';
import {
  aggregateCampaignEvents,
  buildCampaignUrl,
  buildCitableSummary,
  buildEmbedSnippet,
  buildShareLinks,
  parseCampaignParams,
  sanitizeRefSlug,
  type AnonCampaignEvent,
  type CampaignFocus,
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

export function MasaqPressDashboard() {
  const [slug, setSlug] = useState('reneweconomy-scope2');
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
  const deepUrl = useMemo(() => buildCampaignUrl(origin, cleanSlug, focus), [origin, cleanSlug, focus]);
  const embedHtml = useMemo(() => buildEmbedSnippet(origin, cleanSlug, focus), [origin, cleanSlug, focus]);
  const share = useMemo(
    () =>
      buildShareLinks({
        origin,
        ref: cleanSlug,
        policy: focus === 'super' ? 'super_co_invest' : 'scope2_mandate',
      }),
    [origin, cleanSlug, focus],
  );
  const summary = useMemo(
    () => aggregateCampaignEvents(events, filterBySlug ? cleanSlug : undefined),
    [events, filterBySlug, cleanSlug],
  );
  const citable = useMemo(() => buildCitableSummary(summary), [summary]);

  const copyText = (label: string, text: string) => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(label);
      window.setTimeout(() => setCopied(''), 2200);
    });
  };

  return (
    <div className="mpress-wrap">
      <header className="mpress-hero">
        <div className="mpress-eyebrow">MASAQ’S REACH · JOURNALIST &amp; CIVIC STORY KIT</div>
        <h1>Reader Simulation Insights &amp; Story Links</h1>
        <p className="mpress-lead">
          Built for Australian energy, tech, and political journalists — pair your reporting with an interactive
          2026–2031 sovereign grid simulator, measure anonymised electorate-level reader engagement (zero PII),
          and cite live reader data in follow-up stories or Ministerial press conferences.
        </p>
        <div className="mpress-hero-actions">
          <a className="mpress-btn primary" href={deepUrl}>
            Launch Deep-Linked Sim ↗
          </a>
          <a className="mpress-btn" href="/play/sovereign-australia">
            Back to Masaq’s Reach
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
            Readers arriving via your link land directly on the chosen policy briefing — no onboarding friction.
          </p>

          <div className="mpress-form-row">
            <label className="mpress-field">
              <span>Story / Publication Slug</span>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="e.g. reneweconomy-scope2"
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
            <h2>2. Anonymised Reader Insights</h2>
            <div className="mpress-toggle">
              <button
                type="button"
                className={`mpress-mini${!filterBySlug ? ' on' : ''}`}
                onClick={() => setFilterBySlug(false)}
              >
                All Campaigns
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
            <b>Electorates Activated:</b>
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
                No electorate lookups recorded in this browser yet — test a postcode in the Scope 2 or Super modal to populate live stats.
              </span>
            )}
          </div>

          <div className="mpress-output">
            <div className="mpress-out-head">
              <b>Citable Newsroom Summary</b>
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
