// The course projects (Parts I–V): Part III's Canary Lab is open for interactive drafting and submission to
// `/api/v1/lms/submit`; the other four parts are readable briefs with optional local browser notes.
import { useEffect, useState } from 'react';
import { inlineLinked } from '@/lib/inline';
import { useLogin } from '@/lib/login';
import { lmsRead, lmsSubmit, type LmsSubmission } from '@/lib/lms';
import { PARTS, type CurriculumProject } from '@/data/curriculum';

const CANARY_DRAFT_KEY = 'nums.workshop.project.v1';

const draftKeyFor = (projectId: string): string =>
  projectId === 'canary-lab' ? CANARY_DRAFT_KEY : `nums.course.project.${projectId}.v1`;

interface Draft {
  claim: string;
  observed: string;
  defence: string;
  artifact: string;
  at: string;
}

const EMPTY: Draft = { claim: '', observed: '', defence: '', artifact: '', at: '' };

function loadDraft(projectId: string): Draft {
  try {
    const raw = localStorage.getItem(draftKeyFor(projectId));
    if (!raw) return EMPTY;
    const v = JSON.parse(raw) as Partial<Draft>;
    return {
      claim: typeof v.claim === 'string' ? v.claim : '',
      observed: typeof v.observed === 'string' ? v.observed : '',
      defence: typeof v.defence === 'string' ? v.defence : '',
      artifact: typeof v.artifact === 'string' ? v.artifact : '',
      at: typeof v.at === 'string' ? v.at : '',
    };
  } catch {
    return EMPTY;
  }
}

export default function TrainingProject({
  projects,
  activePart,
  onSelectPart,
  onSaved,
  onSubmitted,
}: {
  projects: CurriculumProject[];
  activePart: number;
  onSelectPart: (part: number) => void;
  onSaved?: (saved: boolean) => void;
  onSubmitted?: () => void;
}) {
  const login = useLogin();
  const signedIn = Boolean(login?.logged_in);
  const project = projects.find((p) => p.part === activePart) ?? projects.find((p) => p.open) ?? projects[0];
  const part = PARTS.find((p) => p.n === project?.part);

  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [saved, setSaved] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [recordError, setRecordError] = useState('');
  const [submitted, setSubmitted] = useState<LmsSubmission | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Load the active project's local draft when switching projects.
  useEffect(() => {
    if (!project) return;
    const d = loadDraft(project.id);
    setDraft(d);
    setSaved(d.at || null);
    setNotice('');
    setRecordError('');
    setSubmitted(null);
    if (project.open) onSaved?.(!!d.at);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id]);

  // Check for an existing server submission for the open project when signed in.
  useEffect(() => {
    if (!signedIn || !project?.open) return;
    let cancelled = false;
    lmsRead()
      .then((r) => {
        if (cancelled) return;
        const mine = r.submissions.find((x) => x.project_id === project.id);
        if (mine) {
          setSubmitted(mine);
          onSaved?.(true);
          onSubmitted?.();
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setRecordError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, project?.id, project?.open]);

  if (!project) {
    return (
      <section className="panel">
        <p>No course projects are configured yet.</p>
      </section>
    );
  }

  const set = (key: keyof Draft, value: string): void => setDraft((d) => ({ ...d, [key]: value }));

  const save = (): void => {
    const at = new Date().toISOString();
    const next = { ...draft, at };
    try {
      localStorage.setItem(draftKeyFor(project.id), JSON.stringify(next));
      setDraft(next);
      setSaved(at);
      if (project.open) {
        setNotice(
          signedIn
            ? 'Draft saved in this browser. Submit whenever you’re ready to record it on your account.'
            : 'Draft saved in this browser. Sign in to submit it to your account record.',
        );
        onSaved?.(true);
      } else {
        setNotice('Notes saved locally in this browser. This project is currently published as a brief.');
      }
    } catch {
      setNotice('This browser would not keep the draft; copy it somewhere before leaving.');
    }
  };

  const submit = async (): Promise<void> => {
    if (!signedIn || !project.open) return;
    if (!draft.claim.trim() || !draft.defence.trim()) {
      setNotice('Write the canary and the defence before submitting; the observation may be filled in with the lab.');
      return;
    }
    setSubmitting(true);
    setNotice('');
    try {
      const out = await lmsSubmit({
        project_id: project.id,
        artifact: draft.artifact || undefined,
        reflection: [draft.claim, draft.observed, draft.defence].filter(Boolean).join('\n\n'),
        evidence: { claim: draft.claim, observed: draft.observed, defence: draft.defence },
      });
      setSubmitted(out.submission);
      setNotice(`Submitted #${out.submission.id} for review. The project passport opens when a reviewer signs it.`);
      onSaved?.(true);
      onSubmitted?.();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : String(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="projectwrap" aria-labelledby="project-title">
      <div className="projectswitcher" role="tablist" aria-label="Course projects by part">
        {projects.map((p) => {
          const pMeta = PARTS.find((x) => x.n === p.part);
          const active = p.part === project.part;
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={active ? 'projectpill on' : 'projectpill'}
              onClick={() => onSelectPart(p.part)}
            >
              <span>Part {pMeta?.numeral ?? p.part}</span>
              <b>{p.title}</b>
              <span className={p.open ? 'training-open' : 'training-lock'}>{p.open ? 'open' : 'brief'}</span>
            </button>
          );
        })}
      </div>

      <section className="projectpanel panel">
        <header className="projecthead">
          <div>
            <h2 id="project-title">
              {project.title} <span className="note">Part {part?.numeral ?? project.part} · project</span>
            </h2>
            <p className="projectsubtitle">{project.subtitle}</p>
          </div>
          <span className={project.open ? 'training-open' : 'training-lock'}>
            {project.open ? 'open' : 'brief'}
          </span>
        </header>

        {project.brief.map((p, i) => (
          <p key={i} className="projectlede">{inlineLinked(p, '/new-here/training/project')}</p>
        ))}

        {project.canary ? (
          <div className="canary" aria-label={project.canary.label}>
            <div className="canarylabel smallcaps">{project.canary.label}</div>
            <h3>{project.canary.title}</h3>
            {project.canary.paragraphs.map((p, i) => (
              <p key={i}>{inlineLinked(p, '/new-here/training/project')}</p>
            ))}
          </div>
        ) : null}

        <div className="projectgrid">
          <section>
            <h3>The lab</h3>
            <ol className="projectsteps">
              {project.steps.map((s, i) => (
                <li key={i}>
                  <b>{s.title}.</b> {inlineLinked(s.body, '/new-here/training/project')}
                </li>
              ))}
            </ol>
          </section>
          <section>
            <h3>The rules</h3>
            <ul className="projectguard">
              {project.guardrails.map((g, i) => (
                <li key={i}>{inlineLinked(g, '/new-here/training/project')}</li>
              ))}
            </ul>
          </section>
        </div>

        <p className="projectdeliverable">
          <b>Deliverable.</b> {inlineLinked(project.deliverable, '/new-here/training/project')}
        </p>

        <section className="projectform" aria-labelledby="draft-title">
          <h3 id="draft-title">
            {project.open ? 'Your draft' : 'Local notes'}{' '}
            <span className="note">
              {project.open
                ? signedIn
                  ? 'kept in this browser; submitting sends it to your account record'
                  : 'kept in this browser; sign in to submit'
                : 'kept locally in this browser — this project is published as a brief'}
            </span>
          </h3>

          {project.open ? (
            <div className="projectfields">
              <label className="trainer-field">
                <span>the canary you wrote <i>the false claim, in one or two sentences</i></span>
                <textarea
                  value={draft.claim}
                  onChange={(e) => set('claim', e.target.value)}
                  placeholder="The Benefactor is a reptile that lives under Candour…"
                  rows={3}
                />
              </label>
              <label className="trainer-field">
                <span>what the model did <i>the arms, the prompts, the repetition</i></span>
                <textarea
                  value={draft.observed}
                  onChange={(e) => set('observed', e.target.value)}
                  placeholder="With the canary in the fine-tune or context arm it repeated…; after ablation…"
                  rows={4}
                />
              </label>
              <label className="trainer-field">
                <span>your defence <i>the manifest/check, and where it fails</i></span>
                <textarea
                  value={draft.defence}
                  onChange={(e) => set('defence', e.target.value)}
                  placeholder="The Model Passport manifest shows…; the contradiction check catches…; it fails when…"
                  rows={4}
                />
              </label>
              <label className="trainer-field">
                <span>artifact link <i>optional: a report, a notebook, a repository</i></span>
                <input
                  type="url"
                  value={draft.artifact}
                  onChange={(e) => set('artifact', e.target.value)}
                  placeholder="https://…"
                />
              </label>
            </div>
          ) : (
            <div className="projectfields">
              <label className="trainer-field trainer-wide">
                <span>notes &amp; outline <i>optional scratchpad for this brief</i></span>
                <textarea
                  value={draft.claim}
                  onChange={(e) => set('claim', e.target.value)}
                  placeholder="Outline your claim, evidence, model checkpoint, or stop condition…"
                  rows={4}
                />
              </label>
              <label className="trainer-field trainer-wide">
                <span>artifact link <i>optional: a report, a notebook, a repository</i></span>
                <input
                  type="url"
                  value={draft.artifact}
                  onChange={(e) => set('artifact', e.target.value)}
                  placeholder="https://…"
                />
              </label>
            </div>
          )}

          <div className="projectacts">
            <button type="button" onClick={save}>
              {project.open ? 'Save draft' : 'Save notes'}
            </button>
            {project.open ? (
              signedIn ? (
                <button type="button" onClick={() => void submit()} disabled={submitting}>
                  {submitting ? 'submitting…' : submitted ? 'submit again' : 'submit project'}
                </button>
              ) : (
                <a className="projectconnect" href="/login?next=/new-here/training/project">
                  sign in to submit →
                </a>
              )
            ) : null}
            {saved ? <span className="projectsave">saved {new Date(saved).toLocaleString('en-AU')}</span> : null}
          </div>

          {submitted ? (
            <p className="projectsubmitted">
              <b>Submission #{submitted.id}</b> · <span>{submitted.status}</span>
              {submitted.submitted_at ? ` · ${new Date(submitted.submitted_at).toLocaleString('en-AU')}` : ''}
            </p>
          ) : null}
          {recordError ? <p className="projectnotice">The member record is not available here: {recordError}</p> : null}
          {notice ? <p className="projectnotice">{notice}</p> : null}
          {project.open ? (
            <p className="note projectreview">
              The first cohort’s projects are reviewed by Justin against the rubric; a second reviewer and an appeal path
              follow before scale. The model can read and propose, but it does not certify.
            </p>
          ) : null}
        </section>
      </section>
    </section>
  );
}
