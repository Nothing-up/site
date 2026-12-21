// Australian Universities (/universities):
// Simplified, high-contrast onboarding page for Australian campuses:
//   1. Engraved title, lead, single primary CTA & 3-stat guarantee strip
//   2. Three lean track cards (Cohort 1 Student Founders · 45-Min Course Lab · Research & HPC)
//   3. Streamlined Application & Workshop Booking Form (moved up + preset AU university picker)
//   4. Progressive-disclosure National Supercomputer Batch Studio (Gadi PBS / Setonix Slurm)
//   5. Compact expandable directory of 13 Australian University Startup Hubs & AI Institutes

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ApiError, api } from '@/lib/api';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FlaskConical,
  GraduationCap,
  Rocket,
  Sparkles,
} from 'lucide-react';
import {
  AU_UNIVERSITIES,
  COALITION_DEAL_TERMS,
  type AuUniversitySpec,
} from '@nothingup/games/masaq-risk/sim/coalition';
import '@/styles/first-cards.css';
import '@/styles/universities.css';
import { btnCls, cardCls, pillCls } from '@/lib/ui';
import { sectionProps } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import HpcBatchStudio from './HpcBatchStudio';
import { Select } from '@/components/ui/select';

type IntakeKind = 'founder_team' | 'workshop' | 'startup_hub' | 'research_corpus';

const INTAKE_LABELS: Record<IntakeKind, { tab: string; subtitle: string; placeholder: string }> = {
  founder_team: {
    tab: 'Cohort 1 Team',
    subtitle: 'For 1–10 person student or researcher teams building a sovereign 70M, 500M, or 1B model (A$500/mo · 0% equity).',
    placeholder: 'e.g. Sovereign clinical triage 500M model for rural GP clinics',
  },
  workshop: {
    tab: 'Course Workshop',
    subtitle: 'Book a free 45-minute zero-install AI pretraining lab on browser WebGPU & Mac MLX — no cloud keys required.',
    placeholder: 'e.g. COMP3308 Intro to AI · Week 5 (180 students)',
  },
  startup_hub: {
    tab: 'Startup Hub',
    subtitle: 'Nominate student ventures from your campus accelerator or pre-accelerator for Cohort 1 sovereign GPU credits.',
    placeholder: 'e.g. Winter 2027 Pre-Accelerator Cohort (12 teams)',
  },
  research_corpus: {
    tab: 'Research / HPC',
    subtitle: 'Honours/PhD ablations, NCI Gadi / Pawsey Setonix runs, or consented Australian & First Nations archival corpora.',
    placeholder: 'e.g. Trove / LDaCA open legal corpus or Setonix MI250X ablation',
  },
};

const STATES = ['ALL', 'NSW', 'VIC', 'ACT', 'QLD', 'SA', 'WA', 'TAS', 'NT'] as const;

function UniversitiesPage() {
  // Progressive-disclosure tools (collapsed by default so founders & lecturers reach the form immediately)
  const [showHpcStudio, setShowHpcStudio] = useState(false);
  const [showCampuses, setShowCampuses] = useState(false);
  const [stateFilter, setStateFilter] = useState<string>('ALL');

  const filteredUnis = useMemo(
    () => (stateFilter === 'ALL' ? AU_UNIVERSITIES : AU_UNIVERSITIES.filter((u) => u.state === stateFilter)),
    [stateFilter],
  );

  // Intake form -> POST /api/universities/intake
  const [kind, setKind] = useState<IntakeKind>('founder_team');
  const [presetUniId, setPresetUniId] = useState<string>('');
  const [institution, setInstitution] = useState('');
  const [hubOrFaculty, setHubOrFaculty] = useState('');
  const [uniState, setUniState] = useState('NSW');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [courseOrProject, setCourseOrProject] = useState('');
  const [cohortSize, setCohortSize] = useState<string>('3');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (window.location.hash === '#hpc-batch-studio' || window.location.hash === '#hpc-studio') {
        setShowHpcStudio(true);
      }
    } catch {
      // ignore outside browser
    }
  }, []);

  const jumpToForm = (nextKind?: IntakeKind) => {
    if (nextKind) {
      setKind(nextKind);
      setSubmittedId(null);
    }
    document.getElementById('university-intake-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const applyUniversityPreset = (uniId: string) => {
    setPresetUniId(uniId);
    const found = AU_UNIVERSITIES.find((u) => u.id === uniId);
    if (found) {
      setInstitution(found.name);
      setHubOrFaculty(found.hubName);
      setUniState(found.state);
    }
  };

  const selectUniversity = (uni: AuUniversitySpec, nextKind: IntakeKind = kind) => {
    setPresetUniId(uni.id);
    setKind(nextKind);
    setInstitution(uni.name);
    setHubOrFaculty(uni.hubName);
    setUniState(uni.state);
    setSubmittedId(null);
    document.getElementById('university-intake-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openHpcStudio = () => {
    setShowHpcStudio(true);
    window.setTimeout(() => {
      document.getElementById('hpc-batch-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      const data = await api.post<{ id?: number }>('/api/universities/intake', {
        kind,
        institution: institution.trim(),
        hub_or_faculty: hubOrFaculty.trim(),
        state: uniState.trim(),
        contact_name: contactName.trim(),
        contact_email: contactEmail.trim(),
        course_or_project: courseOrProject.trim(),
        cohort_size: cohortSize.trim() ? Number(cohortSize) : null,
        notes: notes.trim(),
      });
      setSubmittedId(data.id ?? 1);
    } catch (err) {
      const detail =
        err instanceof ApiError && err.data && typeof err.data === 'object' && 'detail' in err.data && typeof (err.data as { detail?: unknown }).detail === 'string'
          ? (err.data as { detail: string }).detail
          : '';
      const message = detail || (err instanceof Error ? err.message : '');
      setSubmitError(
        message
          ? `${message} — if viewing a static preview, you can also raise an intake note on our public repository.`
          : 'Could not reach /api/universities/intake.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const secProps = sectionProps('universities');

  return (
    <div {...secProps} className={`${secProps.className ?? ''} uni-page`.trim()}>
      {/* 1. Engraved Header + Hero + Single Primary CTA + 3-Stat Bar */}
      <h1 className="pagetitle">
        Australian Universities{' '}
        <span className="q">sovereign 70M–1B model training for student founders, courses, and research labs</span>
      </h1>

      <div className="uni-hero">
        <p className="uni-lead">
          Students and researchers shouldn&apos;t have to rent closed overseas APIs or give up equity just to train a
          language model from scratch. Nothing Up gives Australian campuses an open, reproducible training stack—from
          45-minute browser labs up to sovereign 1B models on Australian-owned GPUs.
        </p>

        <div className="uni-hero-actions">
          <button type="button" className={btnCls('default', 'h-9 px-4')} onClick={() => jumpToForm('founder_team')}>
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
                <b>100% founder IP ownership</b> on licence-clean 70M–500M models
              </li>
              <li>
                <b>Scale-up path:</b> graduating {COALITION_DEAL_TERMS.modelSize} teams can apply for the{' '}
                <b>A${COALITION_DEAL_TERMS.creditAud.toLocaleString()}</b> onshore compute tranche
              </li>
              <li>
                <b>Signed Model Passports</b> ready for commercial or clinical deployment
              </li>
            </ul>
          </div>
          <div className="uni-track-foot">
            <button type="button" className={btnCls('outline', 'h-8 px-3.5')} onClick={() => jumpToForm('founder_team')}>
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
                <b>0–15m:</b> Test Ned Kelly 100M live in the browser (<a href="/settings/mcp/test">MCP test bench</a>) &amp; run the <a href="/new-here/training/project">Canary Lab</a>
              </li>
              <li>
                <b>15–30m:</b> Compose a 100M spec on <a href="/factory">/factory</a> with licence gates
              </li>
              <li>
                <b>30–45m:</b> Inspect signed Model Passports &amp; run weights on Mac labs
              </li>
            </ul>
          </div>
          <div className="uni-track-foot">
            <button type="button" className={btnCls('outline', 'h-8 px-3.5')} onClick={() => jumpToForm('workshop')}>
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
                <a href="/leaderboard">Leaderboard</a>
              </li>
              <li>
                <b>Sovereign corpora:</b> partnerships with LDaCA, AIATSIS, PARADISEC &amp; Trove
              </li>
            </ul>
          </div>
          <div className="uni-track-foot">
            <button type="button" className={btnCls('outline', 'h-8 px-3')} onClick={openHpcStudio}>
              Open HPC Studio ↓
            </button>
            <button type="button" className={btnCls('ghost', 'h-8 px-2.5')} onClick={() => jumpToForm('research_corpus')}>
              Propose project
            </button>
          </div>
        </article>
      </section>

      {/* 3. Streamlined Application & Workshop Booking Form (Moved UP directly below tracks!) */}
      <section id="university-intake-form" className={cardCls(false, 'panel')}>
        <div className="uni-sec-head">
          <div>
            <h2 className="uni-sec-title">
              <BookOpen size={16} aria-hidden="true" /> Apply or Book a Campus Workshop
            </h2>
            <p className="uni-sec-sub">{INTAKE_LABELS[kind].subtitle}</p>
          </div>
        </div>

        <div className="uni-tabs" role="tablist" aria-label="Application type">
          {(Object.keys(INTAKE_LABELS) as IntakeKind[]).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kind === k}
              className={btnCls(kind === k ? 'default' : 'outline', 'h-8 px-3')}
              onClick={() => {
                setKind(k);
                setSubmittedId(null);
              }}
            >
              {INTAKE_LABELS[k].tab}
            </button>
          ))}
        </div>

        {submittedId !== null ? (
          <div
            style={{
              marginTop: 14,
              padding: 16,
              borderRadius: 8,
              border: '1px solid var(--good)',
              background: 'color-mix(in srgb, var(--bg) 75%, var(--panel))',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--good)', fontWeight: 700 }}>
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>University submission #{submittedId} received.</span>
            </div>
            <p className="s" style={{ marginTop: 6, marginBottom: 0 }}>
              We recorded your request for <b>{institution}</b> and will reply to <b>{contactEmail}</b> with Cohort 1
              onboarding credentials or workshop sheets. Meanwhile, you can preflight any 70M–1B spec on{' '}
              <a href="/factory">The Factory</a>.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="uni-form">
            <div className="uni-form-row">
              <label className="uni-field">
                <span className="uni-field-label">Quick-fill Australian University</span>
                <Select
                  value={presetUniId}
                  onChange={(e) => applyUniversityPreset(e.target.value)}
                  className="uni-input"
                >
                  <option value="">Choose a campus (or type below)…</option>
                  {AU_UNIVERSITIES.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.state})
                    </option>
                  ))}
                </Select>
              </label>
              <label className="uni-field">
                <span className="uni-field-label">University / Institution *</span>
                <input
                  type="text"
                  required
                  className="uni-input"
                  placeholder="e.g. UNSW Sydney, UniMelb, ANU, UWA"
                  value={institution}
                  onChange={(e) => {
                    setPresetUniId('');
                    setInstitution(e.target.value);
                  }}
                />
              </label>
            </div>

            <div className="uni-form-row-3">
              <label className="uni-field">
                <span className="uni-field-label">Your Name *</span>
                <input
                  type="text"
                  required
                  className="uni-input"
                  placeholder="Founder / Lecturer / Researcher name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                />
              </label>
              <label className="uni-field">
                <span className="uni-field-label">University Email (.edu.au preferred) *</span>
                <input
                  type="email"
                  required
                  className="uni-input"
                  placeholder="you@university.edu.au"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                />
              </label>
              <label className="uni-field">
                <span className="uni-field-label">State</span>
                <Select value={uniState} onChange={(e) => setUniState(e.target.value)} className="uni-input">
                  {STATES.filter((s) => s !== 'ALL').map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </Select>
              </label>
            </div>

            <div className="uni-form-row-3">
              <label className="uni-field">
                <span className="uni-field-label">
                  {kind === 'workshop'
                    ? 'Course Code & Preferred Week'
                    : kind === 'founder_team'
                      ? 'Startup Domain & Model Size'
                      : 'Program / Research Project'}
                </span>
                <input
                  type="text"
                  className="uni-input"
                  placeholder={INTAKE_LABELS[kind].placeholder}
                  value={courseOrProject}
                  onChange={(e) => setCourseOrProject(e.target.value)}
                />
              </label>
              <label className="uni-field">
                <span className="uni-field-label">Hub, School, or Lab</span>
                <input
                  type="text"
                  className="uni-input"
                  placeholder="e.g. UNSW Founders, School of Computing"
                  value={hubOrFaculty}
                  onChange={(e) => setHubOrFaculty(e.target.value)}
                />
              </label>
              <label className="uni-field">
                <span className="uni-field-label">{kind === 'workshop' ? 'Students' : 'Team Size'}</span>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  className="uni-input"
                  value={cohortSize}
                  onChange={(e) => setCohortSize(e.target.value)}
                />
              </label>
            </div>

            <label className="uni-field">
              <span className="uni-field-label">Notes (optional)</span>
              <textarea
                rows={2}
                className="uni-textarea"
                placeholder="Data residency needs, Mac lab availability, or NCMAS / Gadi / Setonix plans."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>

            {submitError ? (
              <div className="s" style={{ color: 'var(--bad)' }}>
                {submitError}
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button type="submit" className={btnCls('default', 'h-9 px-4')} disabled={submitting}>
                <Sparkles size={15} aria-hidden="true" />
                {submitting ? 'Submitting…' : 'Submit University Request'}
              </button>
              <a href="/partners/compute" className={btnCls('outline', 'h-9 px-3.5')} style={{ textDecoration: 'none' }}>
                Australian Compute Partners →
              </a>
            </div>
          </form>
        )}
      </section>

      {/* 4. Progressive-Disclosure National Supercomputer Batch Studio */}
      <HpcBatchStudio open={showHpcStudio} onToggle={() => setShowHpcStudio((v) => !v)} />

      {/* 5. Compact Expandable Australian University Startup Hubs Directory */}
      <section className={cardCls(false, 'panel')}>
        <div className="uni-bar-head">
          <div>
            <h2 className="uni-sec-title">Australian University Startup Hubs &amp; AI Institutes</h2>
            <p className="uni-sec-sub">
              {AU_UNIVERSITIES.length} partner campuses tracked across every Australian state and territory.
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
                      onClick={() => selectUniversity(uni, 'founder_team')}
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
