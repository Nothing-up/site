// Australian Universities (/universities):
// Three doors for Australian campuses — (1) Cohort 1 student & researcher startup teams (A$500/mo AU GPU credit ·
// 0% equity · 100% founder IP), (2) 45-minute zero-install CS/AI lecture & Mac-lab workshops, and (3) academic
// research, NCI Gadi / Pawsey Setonix HPC runs, & consented sovereign corpus partnerships.

import { useMemo, useState, type FormEvent } from 'react';
import { BookOpen, CheckCircle2, ExternalLink, FlaskConical, GraduationCap, Rocket, Sparkles } from 'lucide-react';
import {
  AU_UNIVERSITIES,
  COALITION_DEAL_TERMS,
  type AuUniversitySpec,
} from '@nothingup/games/masaq-risk/sim/coalition';
import '@/styles/first-cards.css';
import { btnCls, cardCls, pillCls } from '@/lib/ui';
import { sectionProps } from '@/lib/useApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import HpcBatchStudio from './HpcBatchStudio';
import { Select } from '@/components/ui/select';
import { Tip } from '@/components/ui/tooltip';

type IntakeKind = 'founder_team' | 'workshop' | 'startup_hub' | 'research_corpus';

const INTAKE_LABELS: Record<IntakeKind, { title: string; subtitle: string; placeholder: string }> = {
  founder_team: {
    title: 'Cohort 1 Student / Researcher Startup Team (A$500/mo · 0% Equity)',
    subtitle: 'For 1–10 person student or researcher teams building a domain-specific 70M, 500M, or 1B language model.',
    placeholder: 'e.g. Sovereign clinical triage 500M model for rural GP clinics',
  },
  workshop: {
    title: '45-Minute Zero-Install CS / AI Course Lab Workshop',
    subtitle: 'The Factory (70M) + local Mac MLX & thorp tui lab — zero AWS keys or CUDA setup.',
    placeholder: 'e.g. COMP3308 / COMP9417 Intro to AI · Semester 1 (180 students)',
  },
  startup_hub: {
    title: 'University Startup Accelerator / Incubator Partnership',
    subtitle: 'Nominate cohort teams from MAP, UNSW Founders, UTS Startups, INCUBATE, Activator, Ventures, ThincLab, etc.',
    placeholder: 'e.g. Winter 2027 Pre-Accelerator Cohort (12 student ventures)',
  },
  research_corpus: {
    title: 'Academic Research, NCI Gadi / Pawsey Setonix & Sovereign Corpora',
    subtitle: 'Honours/PhD ablations, NCMAS HPC batch voyages, or consented Australian / First Nations archival corpora.',
    placeholder: 'e.g. Trove / LDaCA open legal & historical corpus or Setonix MI250X ablation',
  },
};

const STATES = ['ALL', 'NSW', 'VIC', 'ACT', 'QLD', 'SA', 'WA', 'TAS', 'NT'] as const;

function UniversitiesPage() {
  const [stateFilter, setStateFilter] = useState<string>('ALL');
  const filteredUnis = useMemo(
    () => (stateFilter === 'ALL' ? AU_UNIVERSITIES : AU_UNIVERSITIES.filter((u) => u.state === stateFilter)),
    [stateFilter],
  );

  // Direct intake form -> POST /api/universities/intake
  const [kind, setKind] = useState<IntakeKind>('founder_team');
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

  const selectUniversity = (uni: AuUniversitySpec, nextKind: IntakeKind) => {
    setKind(nextKind);
    setInstitution(uni.name);
    setHubOrFaculty(uni.hubName);
    setUniState(uni.state);
    setSubmittedId(null);
    document.getElementById('university-intake-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      const resp = await fetch('/api/universities/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          institution: institution.trim(),
          hub_or_faculty: hubOrFaculty.trim(),
          state: uniState.trim(),
          contact_name: contactName.trim(),
          contact_email: contactEmail.trim(),
          course_or_project: courseOrProject.trim(),
          cohort_size: cohortSize.trim() ? Number(cohortSize) : null,
          notes: notes.trim(),
        }),
      });
      if (!resp.ok) {
        const body = (await resp.json().catch(() => ({}))) as { error?: string; detail?: string };
        throw new Error(body.error || body.detail || `HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as { id?: number };
      setSubmittedId(data.id ?? 1);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? `${err.message} — if you are viewing a static build without an API server, you can also raise an intake note on our public repository.`
          : 'Could not reach /api/universities/intake.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div {...sectionProps('universities')}>
      <h1>
        Australian Universities{' '}
        <span className="q">
          sovereign 70M–1B model training for student founders, computer-science courses, and research labs
        </span>
      </h1>
      <p className="joinlead">
        Australian students and researchers shouldn&apos;t have to rent closed US APIs or sign away equity just to
        learn how a language model is trained from scratch. Nothing Up gives Australian campuses an open, reproducible
        training stack — from zero-install browser &amp; Mac-lab workshops up to sovereign 1B models hosted on
        Australian-owned data centres.
      </p>

      {/* Three Doors */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 16,
          marginTop: 18,
        }}
      >
        <section className={cardCls(false, 'bay')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <Rocket size={18} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.12rem' }}>1 · Cohort 1 Student Founders</h2>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
            <span className={pillCls('good')}>A$500/mo AU GPU Credit</span>
            <span className={pillCls('good')}>0% Equity</span>
            <span className={pillCls('')}>10 Teams</span>
          </div>
          <p className="s">
            Ten founding student and researcher teams across Australian universities receive <b>A$500/month</b> in
            Australian sovereign GPU credits via our non-profit Founding Compute Partner pool — with{' '}
            <b>0% equity taken</b> and <b>100% student/founder IP ownership</b>.
          </p>
          <p className="s" style={{ marginTop: 8 }}>
            <b>Two-Stage Scale-Up Path:</b> Teams train commercial-clean 70M (Edge) and 500M (Mobile) models on{' '}
            <a href="/factory">The Factory</a> first; graduating teams building full{' '}
            {COALITION_DEAL_TERMS.modelSize} ventures can optionally apply for the{' '}
            <b>A${COALITION_DEAL_TERMS.creditAud.toLocaleString()}</b> onshore compute seed tranche (1:1 NRF +
            co-investor syndicate).
          </p>
          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              className={btnCls('default')}
              onClick={() => {
                setKind('founder_team');
                document.getElementById('university-intake-form')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Apply for Cohort 1 →
            </button>
          </div>
        </section>

        <section className={cardCls(false, 'bay')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <GraduationCap size={18} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.12rem' }}>2 · 45-Min Zero-Install Course Lab</h2>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
            <span className={pillCls('')}>Zero AWS Keys</span>
            <span className={pillCls('')}>WebGPU + Apple MLX</span>
            <span className={pillCls('')}>Free</span>
          </div>
          <p className="s">
            Turn any undergraduate or honours AI tutorial into a hands-on pretraining and alignment lab in 45 minutes —
            with zero cloud billing setup or CUDA driver headaches:
          </p>
          <ol className="s" style={{ paddingLeft: 18, display: 'grid', gap: 4, marginTop: 8 }}>
            <li>
              <b>0–15m:</b> Train a live 300k–7M transformer in the browser (<a href="/new-here/training">Canary Lab</a>)
            </li>
            <li>
              <b>15–30m:</b> Compose a 70M vertical spec on <a href="/factory">/factory</a> with
              tokeniser compression &amp; CC BY-NC licence gates
            </li>
            <li>
              <b>30–45m:</b> Inspect signed Model Passports &amp; run weights locally on Mac labs or browser GGUF
            </li>
          </ol>
          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              className={btnCls('outline')}
              onClick={() => {
                setKind('workshop');
                document.getElementById('university-intake-form')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Book a Course Workshop →
            </button>
          </div>
        </section>

        <section className={cardCls(false, 'bay')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <FlaskConical size={18} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.12rem' }}>3 · Research, HPC &amp; Sovereign Corpora</h2>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
            <span className={pillCls('')}>NCI Gadi &amp; Pawsey Setonix</span>
            <span className={pillCls('')}>Trove · LDaCA</span>
          </div>
          <p className="s">
            Every Nothing Up run hashes to a deterministic 40-char SHA-1 <code>RunSpec</code> with SQLite offline ship
            logs (<code>THORP_SHIP_LOG=1</code>) — built to run reproducibly across air-gapped HPC compute nodes and
            verifiable on our public <a href="/leaderboard">Leaderboard</a>.
          </p>
          <p className="s" style={{ marginTop: 8 }}>
            We partner with Australian faculties, libraries, and Indigenous data stewards (LDaCA, AIATSIS, PARADISEC,
            Trove) to curate consented, licence-clean Australian shelves with row-level provenance.
          </p>
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={btnCls('outline')}
              onClick={() => {
                document.getElementById('hpc-batch-studio')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Open Gadi / Setonix Studio →
            </button>
            <button
              type="button"
              className={btnCls('ghost')}
              onClick={() => {
                setKind('research_corpus');
                document.getElementById('university-intake-form')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Propose Corpus Project
            </button>
          </div>
        </section>
      </div>

      {/* Interactive NCI Gadi (PBS Pro) & Pawsey Setonix (Slurm / AMD MI250X ROCm) Batch Studio */}
      <HpcBatchStudio />

      {/* 13 Australian University Startup Hubs & AI Institutes */}
      <section className={cardCls(false, 'panel')} style={{ marginTop: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0 }}>
              Australian University Startup Hubs &amp; AI Institutes{' '}
              <span className="note">{AU_UNIVERSITIES.length} campuses across every state and territory</span>
            </h2>
            <p className="s" style={{ margin: '4px 0 0' }}>
              Select your campus below to pre-fill a Cohort 1 team application, hub nomination, or course workshop
              request.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {STATES.map((st) => (
              <button
                key={st}
                type="button"
                className={btnCls(stateFilter === st ? 'default' : 'outline')}
                style={{ padding: '4px 9px', fontSize: '0.8rem' }}
                onClick={() => setStateFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(275px, 1fr))',
            gap: 12,
            marginTop: 14,
          }}
        >
          {filteredUnis.map((uni) => (
            <div
              key={uni.id}
              className="bay"
              style={{
                padding: 14,
                borderRadius: 8,
                border: '1px solid var(--line)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <b>{uni.name}</b>
                  <span className={pillCls('')}>{uni.state}</span>
                </div>
                <div className="s" style={{ fontWeight: 600, marginTop: 3 }}>
                  {uni.hubName}
                </div>
                <p className="s" style={{ marginTop: 6, marginBottom: 0 }}>
                  {uni.strengths}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  className={btnCls('outline')}
                  style={{ padding: '4px 9px', fontSize: '0.8rem' }}
                  onClick={() => selectUniversity(uni, 'founder_team')}
                >
                  Apply as {uni.short} Team
                </button>
                <button
                  type="button"
                  className={btnCls('ghost')}
                  style={{ padding: '4px 9px', fontSize: '0.8rem' }}
                  onClick={() => selectUniversity(uni, 'workshop')}
                >
                  Book Lab
                </button>
                <Tip label={`Open ${uni.hubName}`}><a
                  href={uni.contactUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="s"
                  style={{ marginLeft: 'auto', textDecoration: 'none' }}
                >
                  Hub <ExternalLink size={12} style={{ display: 'inline' }} />
                </a></Tip>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* University Intake & Cohort 1 Application Form -> POST /api/universities/intake */}
      <section id="university-intake-form" className={cardCls(false, 'panel')} style={{ marginTop: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BookOpen size={18} aria-hidden="true" />
          <h2 style={{ margin: 0 }}>
            University Application &amp; Workshop Booking{' '}
            <span className="note">{INTAKE_LABELS[kind].title}</span>
          </h2>
        </div>
        <p className="s" style={{ marginTop: 6 }}>
          {INTAKE_LABELS[kind].subtitle}
        </p>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          {(
            [
              ['founder_team', 'Cohort 1 Founder Team'],
              ['workshop', '45-Min Course Workshop'],
              ['startup_hub', 'Startup Hub / Accelerator'],
              ['research_corpus', 'Research / HPC / Corpus'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={btnCls(kind === k ? 'default' : 'outline')}
              onClick={() => {
                setKind(k);
                setSubmittedId(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {submittedId !== null ? (
          <div className="bay" style={{ padding: 16, borderRadius: 8, border: '1px solid var(--good)', marginTop: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--good)', fontWeight: 700 }}>
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>University submission #{submittedId} received.</span>
            </div>
            <p className="s" style={{ marginTop: 6, marginBottom: 0 }}>
              We have recorded your request for <b>{institution}</b> and will reply to <b>{contactEmail}</b> with
              Cohort 1 onboarding credentials or workshop lab sheets. Meanwhile, you can compose and preflight any
              70M–1B spec immediately on <a href="/factory">The Factory (/factory)</a>.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12, marginTop: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="s">Australian University / Institution *</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. UNSW Sydney, UniMelb, ANU, UWA"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 10px', font: 'inherit' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="s">Startup Hub, School, or Research Lab</span>
                <input
                  type="text"
                  placeholder="e.g. UNSW Founders, School of Computing, AIML"
                  value={hubOrFaculty}
                  onChange={(e) => setHubOrFaculty(e.target.value)}
                  style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 10px', font: 'inherit' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="s">State / Territory</span>
                <Select
                  value={uniState}
                  onChange={(e) => setUniState(e.target.value)}
                  style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 10px', font: 'inherit' }}
                >
                  {STATES.filter((s) => s !== 'ALL').map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </Select>
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="s">Your Name *</span>
                <input
                  type="text"
                  required
                  placeholder="Dr / Prof / Founder name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 10px', font: 'inherit' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="s">University or Team Email (.edu.au preferred) *</span>
                <input
                  type="email"
                  required
                  placeholder="you@university.edu.au"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 10px', font: 'inherit' }}
                />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="s">{kind === 'workshop' ? 'Expected Students' : 'Team / Cohort Size'}</span>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={cohortSize}
                  onChange={(e) => setCohortSize(e.target.value)}
                  style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 10px', font: 'inherit' }}
                />
              </label>
            </div>

            <label style={{ display: 'grid', gap: 4 }}>
              <span className="s">
                {kind === 'workshop'
                  ? 'Course Code & Preferred Week'
                  : kind === 'founder_team'
                    ? 'Startup Domain & Target Model Class (70M Edge / 500M Mobile / 1B On-Premise)'
                    : 'Program / Research Project Title'}
              </span>
              <input
                type="text"
                placeholder={INTAKE_LABELS[kind].placeholder}
                value={courseOrProject}
                onChange={(e) => setCourseOrProject(e.target.value)}
                style={{ background: 'var(--bg)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 6, padding: '7px 10px', font: 'inherit' }}
              />
            </label>

            <label style={{ display: 'grid', gap: 4 }}>
              <span className="s">Notes, Dataset Needs, or Compute Preferences</span>
              <textarea
                rows={3}
                placeholder="Tell us what you are building, teaching, or researching — e.g. Australian data residency requirements, Mac lab availability, or NCMAS / Gadi / Setonix co-supervision."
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
                <Sparkles size={15} style={{ display: 'inline', marginRight: 6 }} aria-hidden="true" />
                {submitting ? 'Submitting…' : 'Submit University Request'}
              </button>
              <a href="/factory" className={btnCls('outline')} style={{ textDecoration: 'none' }}>
                Try the Model Bench (/factory) →
              </a>
              <a href="/partners/compute" className={btnCls('ghost')} style={{ textDecoration: 'none' }}>
                Australian Compute Partners →
              </a>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

export default withErrorBoundary(UniversitiesPage, 'UniversitiesPage');
