// Australian Universities (/universities):
// Simplified, high-contrast onboarding page for Australian campuses:
//   1. Engraved title, lead, single primary CTA & 3-stat guarantee strip
//   2. Three lean track cards (Cohort 1 Student Founders · 45-Min Course Lab · Research & HPC)
//   3. Apply on Discord: one copyable message template per track (+ preset AU university picker). No form: every
//      application and workshop request comes in through Discord, and the page collects nothing.
//   4. Progressive-disclosure National Supercomputer Batch Studio (Gadi PBS / Setonix Slurm)
//   5. Compact expandable directory of 13 Australian University Startup Hubs & AI Institutes

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FlaskConical,
  GraduationCap,
  MessageCircle,
  Rocket,
} from 'lucide-react';
import {
  AU_UNIVERSITIES,
  COALITION_DEAL_TERMS,
  type AuUniversitySpec,
} from '@nothingup/games/masaq-risk/sim/coalition';
import '@/styles/first-cards.css';
import '@/styles/universities.css';
import { DISCORD_URL } from '@/lib/links';
import { btnCls, cardCls, pillCls } from '@/lib/ui';
import { sectionProps } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import HpcBatchStudio from './HpcBatchStudio';
import { Select } from '@/components/ui/select';
import { scrollMotion } from '@/lib/pageScroll';

type IntakeKind = 'founder_team' | 'workshop' | 'startup_hub' | 'research_corpus';

// `title` and `asks` make the Discord message; the campus lines go between them (messageFor)
const INTAKE_LABELS: Record<IntakeKind, { tab: string; subtitle: string; title: string; asks: readonly string[] }> = {
  founder_team: {
    tab: 'Cohort 1 Team',
    subtitle: 'For 1–10 person student or researcher teams building a sovereign small-to-mid-size model in our 100M–7B Factory (A$500/mo · 0% equity grant).',
    title: 'Cohort 1 team application',
    asks: [
      'What we want to build:',
      'Model size (100M–7B, e.g. Ned Kelly, Hargrave, or 1B):',
      'Team size:',
      'Data we plan to train on:',
    ],
  },
  workshop: {
    tab: 'Course Workshop',
    subtitle: 'Book a free 45-minute zero-install AI pretraining lab on browser WebGPU & Mac MLX — no cloud keys required.',
    title: 'Course workshop request',
    asks: [
      'Course code and name:',
      'Preferred week:',
      'Number of students:',
      'Lab machines (Macs, PCs or students’ laptops):',
    ],
  },
  startup_hub: {
    tab: 'Startup Hub',
    subtitle: 'Nominate student ventures from your campus accelerator or pre-accelerator for Cohort 1 sovereign GPU credits.',
    title: 'Startup hub nomination',
    asks: [
      'Program and intake:',
      'Number of teams:',
      'What the teams are building:',
    ],
  },
  research_corpus: {
    tab: 'Research / HPC',
    subtitle: 'Honours/PhD ablations, NCI Gadi / Pawsey Setonix runs, or consented Australian & First Nations archival corpora.',
    title: 'Research / HPC project',
    asks: [
      'Project summary:',
      'Compute (NCI Gadi, Pawsey Setonix or other):',
      'Allocation (NCMAS national grant, partner share, Adapter or none yet):',
      'Corpus and consent or licence:',
    ],
  },
};

/** The message a visitor copies into Discord: Discord's own bold for the title, then one line an answer. */
function messageFor(kind: IntakeKind, uni?: AuUniversitySpec): string {
  const { title, asks } = INTAKE_LABELS[kind];
  return [
    `**${title}**`,
    uni ? `University: ${uni.name}, ${uni.state}` : 'University and state:',
    uni ? `Hub, school or lab: ${uni.hubName}` : 'Hub, school or lab:',
    ...asks,
  ].join('\n');
}

/** Scrolls the page's own pane (`.pagebody`) to a section. scrollIntoView would also move the document behind it, which
 *  takes the header off the screen. */
function scrollToSection(id: string): void {
  const el = document.getElementById(id);
  const pane = el?.closest('.pagebody');
  if (!el || !pane) return;
  const top = pane.scrollTop + el.getBoundingClientRect().top - pane.getBoundingClientRect().top - 12;
  pane.scrollTo({ top, behavior: scrollMotion() });
}

const STATES = ['ALL', 'NSW', 'VIC', 'ACT', 'QLD', 'SA', 'WA', 'TAS', 'NT'] as const;

function UniversitiesPage() {
  // Progressive-disclosure tools (collapsed by default so founders & lecturers reach the Discord section immediately)
  const [showHpcStudio, setShowHpcStudio] = useState(false);
  const [showCampuses, setShowCampuses] = useState(false);
  const [stateFilter, setStateFilter] = useState<string>('ALL');

  const filteredUnis = useMemo(
    () => (stateFilter === 'ALL' ? AU_UNIVERSITIES : AU_UNIVERSITIES.filter((u) => u.state === stateFilter)),
    [stateFilter],
  );

  // Apply on Discord: the track and campus fill the message template
  const [kind, setKind] = useState<IntakeKind>('founder_team');
  const [presetUniId, setPresetUniId] = useState<string>('');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const message = useMemo(() => messageFor(kind, AU_UNIVERSITIES.find((u) => u.id === presetUniId)), [kind, presetUniId]);

  // a changed template has not been copied yet
  useEffect(() => setCopyState('idle'), [message]);

  useEffect(() => {
    try {
      if (window.location.hash === '#hpc-batch-studio' || window.location.hash === '#hpc-studio') {
        setShowHpcStudio(true);
      }
    } catch {
      // ignore outside browser
    }
  }, []);

  const jumpToApply = (nextKind?: IntakeKind) => {
    if (nextKind) setKind(nextKind);
    scrollToSection('apply-on-discord');
  };

  const selectUniversity = (uni: AuUniversitySpec) => {
    setPresetUniId(uni.id);
    jumpToApply();
  };

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopyState('copied');
    } catch {
      setCopyState('failed'); // no clipboard here (blocked, or not https): the text can still be selected
    }
  };

  const openHpcStudio = () => {
    setShowHpcStudio(true);
    window.setTimeout(() => {
      scrollToSection('hpc-batch-studio');
    }, 40);
  };

  const secProps = sectionProps('universities');

  return (
    <div {...secProps} className={`${secProps.className ?? ''} uni-page`.trim()}>
      {/* 1. Engraved Header + Hero + Single Primary CTA + 3-Stat Bar */}
      <h1 className="pagetitle">
        Australian Universities{' '}
        <span className="q">open-source 100M–7B model training for student founders, courses, and research labs</span>
      </h1>

      <div className="uni-hero">
        <p className="uni-lead">
          Students and researchers shouldn&apos;t have to rent closed overseas APIs or give up equity just to train a
          language model from scratch. Nothing Up gives Australian campuses the same open{' '}
          <a href="/factory">100M–7B Factory</a> that built <a href="/models/ned-kelly">Ned Kelly</a> and{' '}
          <a href="/models/hargrave">Hargrave</a> — from 45-minute browser labs up to sovereign runs on Australian GPUs.
        </p>

        <div className="uni-hero-actions">
          <button type="button" className={btnCls('default', 'h-9 px-4')} onClick={() => jumpToApply('founder_team')}>
            Apply or Book a Lab <ArrowRight size={15} aria-hidden="true" />
          </button>
          <a href="/factory" className={btnCls('outline', 'h-9 px-3.5')} style={{ textDecoration: 'none' }}>
            Try The Factory →
          </a>
          <button type="button" className={btnCls('ghost', 'h-9 px-3')} onClick={openHpcStudio}>
            Gadi / Setonix HPC scripts ↓
          </button>
        </div>

        <div className="uni-trust-bar" aria-label="Program highlights">
          <div className="uni-trust-item">
            <strong>A$500/mo · 0% equity</strong>
            <span>10 Cohort 1 teams keep 100% of their IP on Australian GPUs</span>
          </div>
          <div className="uni-trust-item">
            <strong>45-min zero-install lab</strong>
            <span>Runs in browser WebGPU &amp; Mac MLX — no AWS keys or CUDA setup</span>
          </div>
          <div className="uni-trust-item">
            <strong>100% Australian sovereign</strong>
            <span>Onshore data centres plus air-gap-safe NCI Gadi &amp; Pawsey Setonix</span>
          </div>
        </div>
      </div>

      {/* 2. Three Lean Track Cards (the only 3 ornate .bay frames on the page) */}
      <section className="uni-tracks" aria-label="University tracks">
        <article className={cardCls(false, 'bay uni-track-card')}>
          <div>
            <div className="uni-track-head">
              <h2 className="uni-track-title">
                <Rocket size={17} aria-hidden="true" /> 1 · Cohort 1 Founders
              </h2>
              <span className={pillCls('good')}>A$500/mo · 0% equity</span>
            </div>
            <p className="s" style={{ marginTop: 8 }}>
              Ten student and researcher teams receive sovereign Australian GPU credits with zero equity taken.
            </p>
            <ul className="uni-track-list">
              <li>
                <b>100% founder IP ownership</b> on licence-clean models built in the 100M–7B Factory (0% equity Cohort 1 grant)
              </li>
              <li>
                <b>Optional follow-on funding:</b> graduating {COALITION_DEAL_TERMS.modelSize} teams can separately apply for the{' '}
                <b>A${COALITION_DEAL_TERMS.creditAud.toLocaleString()}</b> onshore compute tranche (optional commercial partner funding with separate equity terms agreed in writing — Cohort 1 itself takes 0%)
              </li>
              <li>
                <b>Signed Model Passports</b> ready for commercial or clinical deployment
              </li>
            </ul>
          </div>
          <div className="uni-track-foot">
            <button type="button" className={btnCls('outline', 'h-8 px-3.5')} onClick={() => jumpToApply('founder_team')}>
              Apply for Cohort 1 →
            </button>
          </div>
        </article>

        <article className={cardCls(false, 'bay uni-track-card')}>
          <div>
            <div className="uni-track-head">
              <h2 className="uni-track-title">
                <GraduationCap size={17} aria-hidden="true" /> 2 · 45-Min Course Lab
              </h2>
              <span className={pillCls('')}>Free · Zero install</span>
            </div>
            <p className="s" style={{ marginTop: 8 }}>
              Turn any undergraduate or honours AI tutorial into a live pretraining lab with zero cloud billing setup.
            </p>
            <ul className="uni-track-list">
              <li>
                <b>0–15m:</b> Test <a href="/models/ned-kelly">Ned Kelly</a>{' '}
                <a href="/try">live in the browser</a> (<a href="/settings/mcp/test">MCP test bench</a>) &amp; run the{' '}
                <a href="/new-here/training/project">Canary Lab</a> (guided small-model sandbox)
              </li>
              <li>
                <b>15–30m:</b> Compose a model spec on <a href="/factory">/factory</a> with licence gates
              </li>
              <li>
                <b>30–45m:</b> Inspect signed Model Passports &amp; run weights on Mac labs
              </li>
            </ul>
          </div>
          <div className="uni-track-foot">
            <button type="button" className={btnCls('outline', 'h-8 px-3.5')} onClick={() => jumpToApply('workshop')}>
              Book a workshop →
            </button>
          </div>
        </article>

        <article className={cardCls(false, 'bay uni-track-card')}>
          <div>
            <div className="uni-track-head">
              <h2 className="uni-track-title">
                <FlaskConical size={17} aria-hidden="true" /> 3 · Research &amp; HPC
              </h2>
              <span className={pillCls('')}>Gadi · Setonix · Corpora</span>
            </div>
            <p className="s" style={{ marginTop: 8 }}>
              Deterministic, offline-safe runs built for Australian national supercomputers and consented corpora.
            </p>
            <ul className="uni-track-list">
              <li>
                <b>Air-gap ready:</b> rootless Singularity packs for NCI Gadi &amp; Pawsey Setonix
              </li>
              <li>
                <b>Verifiable results:</b> offline SQLite logs fold straight into the{' '}
                <a href="/models/ned-kelly/leaderboard">Leaderboard</a>
              </li>
              <li>
                <b>Australian corpora:</b> propose a project on national archives — Trove (historic press), LDaCA (language collections), PARADISEC (endangered languages), or AIATSIS (First Nations records) — with consent and licences recorded
              </li>
            </ul>
          </div>
          <div className="uni-track-foot">
            <button type="button" className={btnCls('outline', 'h-8 px-3')} onClick={openHpcStudio}>
              Open HPC Studio ↓
            </button>
            <button type="button" className={btnCls('ghost', 'h-8 px-2.5')} onClick={() => jumpToApply('research_corpus')}>
              Propose project
            </button>
          </div>
        </article>
      </section>

      {/* 3. Apply on Discord (directly below the tracks) */}
      <section id="apply-on-discord" className={cardCls(false, 'panel')}>
        <h2 className="uni-sec-title">
          <MessageCircle size={16} aria-hidden="true" /> Apply or Book a Lab on Discord
        </h2>
        <p className="uni-sec-sub">
          Pick your track, copy the message, then post it in our Discord with your answers. We reply there.
        </p>

        <div className="uni-tabs" role="tablist" aria-label="Application type">
          {(Object.keys(INTAKE_LABELS) as IntakeKind[]).map((k) => (
            <button
              key={k}
              id={`uni-tab-${k}`}
              type="button"
              role="tab"
              aria-selected={kind === k}
              aria-controls="uni-apply-panel"
              tabIndex={kind === k ? 0 : -1}
              className={btnCls(kind === k ? 'default' : 'outline', 'h-8 px-3')}
              onClick={() => setKind(k)}
            >
              {INTAKE_LABELS[k].tab}
            </button>
          ))}
        </div>

        <div id="uni-apply-panel" role="tabpanel" aria-labelledby={`uni-tab-${kind}`} className="uni-apply">
          <p className="uni-sec-sub">{INTAKE_LABELS[kind].subtitle}</p>

          <label className="uni-field uni-campus-pick">
            <span className="uni-field-label">Your campus (optional, fills in the message)</span>
            <Select value={presetUniId} onChange={(e) => setPresetUniId(e.target.value)} className="uni-input">
              <option value="">Not listed, or I’ll type it</option>
              {AU_UNIVERSITIES.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.state})
                </option>
              ))}
            </Select>
          </label>

          <pre className="uni-pre uni-message">{message}</pre>

          <p className="uni-sec-sub">
            Other members can read what you post, so leave out email addresses, phone numbers and anything confidential.
          </p>

          <div className="uni-hero-actions">
            <button type="button" className={btnCls('outline', 'h-9 px-4')} onClick={() => void copyMessage()}>
              {copyState === 'copied' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              {copyState === 'copied' ? 'Copied' : 'Copy message'}
            </button>
            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={btnCls('default', 'h-9 px-4')}
              style={{ textDecoration: 'none' }}
            >
              Join us on Discord <ExternalLink size={14} aria-hidden="true" />
            </a>
            <a href="/partners/compute" className={btnCls('ghost', 'h-9 px-3')} style={{ textDecoration: 'none' }}>
              Australian Compute Partners →
            </a>
          </div>
          <p className="uni-sec-sub" role="status">
            {copyState === 'copied'
              ? 'Message copied. Paste it into Discord and add your answers.'
              : copyState === 'failed'
                ? 'Your browser blocked copying. Select the message above and copy it yourself.'
                : ''}
          </p>
        </div>
      </section>

      {/* 4. Progressive-Disclosure National Supercomputer Batch Studio */}
      <HpcBatchStudio open={showHpcStudio} onToggle={() => setShowHpcStudio((v) => !v)} />

      {/* 5. Compact Expandable Australian University Startup Hubs Directory */}
      <section className={cardCls(false, 'panel')}>
        <div className="uni-bar-head">
          <div>
            <h2 className="uni-sec-title">Australian University Startup Hubs &amp; AI Institutes</h2>
            <p className="uni-sec-sub">
              {AU_UNIVERSITIES.length} campus hubs across every Australian state and territory. A listing here isn&apos;t a
              partnership.
            </p>
          </div>
          <button
            type="button"
            className={btnCls('outline', 'h-8 px-3')}
            aria-expanded={showCampuses}
            onClick={() => setShowCampuses((v) => !v)}
          >
            {showCampuses ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
            {showCampuses ? 'Hide campuses' : `Browse ${AU_UNIVERSITIES.length} campuses`}
          </button>
        </div>

        {showCampuses ? (
          <div style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {STATES.map((st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={stateFilter === st}
                  className={btnCls(stateFilter === st ? 'default' : 'outline', 'h-7 px-2.5')}
                  onClick={() => setStateFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="uni-campus-list">
              {filteredUnis.map((uni) => (
                <div key={uni.id} className="uni-campus-row">
                  <div className="uni-campus-info">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <b>{uni.name}</b>
                      <span className={pillCls('')}>{uni.state}</span>
                    </div>
                    <div className="s" style={{ marginTop: 2 }}>
                      <b>{uni.hubName}</b> — {uni.strengths}
                    </div>
                  </div>
                  <div className="uni-campus-actions">
                    <button
                      type="button"
                      className={btnCls('outline', 'h-7 px-2.5')}
                      onClick={() => selectUniversity(uni)}
                    >
                      Select campus
                    </button>
                    <a
                      href={uni.contactUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={btnCls('ghost', 'h-7 px-2')}
                      style={{ textDecoration: 'none' }}
                    >
                      Hub <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

export default withErrorBoundary(UniversitiesPage, 'UniversitiesPage');
