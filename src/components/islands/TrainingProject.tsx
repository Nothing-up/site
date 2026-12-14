// The first Edith Cowan project (25 November): the Canary Lab of Part III. The chapter and the bench teach the
// mechanism; this panel is the project the learner hands in. It is deliberately a local draft for now: the
// submission and review live in the `lms` namespace when the pilot opens, and nothing here pretends to be a
// server record.
import { useEffect, useState } from 'react';
import { inline } from '@/lib/inline';
import { useLogin } from '@/lib/login';
import { lmsRead, lmsSubmit, type LmsSubmission } from '@/lib/lms';
import { PARTS, type CurriculumProject } from '@/data/curriculum';

const DRAFT_KEY = 'nums.workshop.project.v1';

interface Draft {
  claim: string;
  observed: string;
  defence: string;
  artifact: string;
  at: string;
}

const EMPTY: Draft = { claim: '', observed: '', defence: '', artifact: '', at: '' };

function loadDraft(): Draft {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return EMPTY;
    const v = JSON.parse(raw) as Partial<Draft>;
    return { ...EMPTY, ...v, at: typeof v.at === 'string' ? v.at : '' };
  } catch {
    return EMPTY;
  }
}

export default function TrainingProject({ project, onSaved, onSubmitted }: {
  project: CurriculumProject;
  onSaved?: (saved: boolean) => void;
  onSubmitted?: () => void;
}) {
  const login = useLogin();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [saved, setSaved] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const signedIn = Boolean(login?.logged_in);
  const [recordError, setRecordError] = useState('');
  const [submitted, setSubmitted] = useState<LmsSubmission | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const part = PARTS.find((p) => p.n === project.part);

  useEffect(() => {
    const d = loadDraft();
    setDraft(d);
    setSaved(d.at || null);
    onSaved?.(!!d.at);
    // onSaved is a stable callback from the parent; the draft is read once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    lmsRead()
      .then((r) => {
        const mine = r.submissions.find((x) => x.project_id === project.id);
        if (mine) { setSubmitted(mine); onSaved?.(true); onSubmitted?.(); }
      })
      .catch((e: unknown) => setRecordError(e instanceof Error ? e.message : String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, project.id]);

  const set = (key: keyof Draft, value: string): void => setDraft((d) => ({ ...d, [key]: value }));

  const submit = async (): Promise<void> => {
    if (!signedIn) return;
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

  const save = (): void => {
    const at = new Date().toISOString();
    const next = { ...draft, at };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
      setDraft(next);
      setSaved(at);
      setNotice('Draft saved in this browser. Submission opens with the pilot.');
      onSaved?.(true);
    } catch {
      setNotice('This browser would not keep the draft; copy it somewhere before leaving.');
    }
  };

  return (
    <section className="projectpanel panel" aria-labelledby="project-title">
      <header className="projecthead">
        <div>
          <h2 id="project-title">{project.title} <span className="note">Part {part?.numeral ?? project.part} · project</span></h2>
          <p className="projectsubtitle">{project.subtitle}</p>
        </div>
        <span className="training-open">open</span>
      </header>

      {project.brief.map((p, i) => <p key={i} className="projectlede">{inline(p)}</p>)}

      {project.canary ? (
        <div className="canary" aria-label={project.canary.label}>
          <div className="canarylabel smallcaps">{project.canary.label}</div>
          <h3>{project.canary.title}</h3>
          {project.canary.paragraphs.map((p, i) => <p key={i}>{inline(p)}</p>)}
        </div>
      ) : null}

      <div className="projectgrid">
        <section>
          <h3>The lab</h3>
          <ol className="projectsteps">
            {project.steps.map((s, i) => (
              <li key={i}><b>{s.title}.</b> {inline(s.body)}</li>
            ))}
          </ol>
        </section>
        <section>
          <h3>The rules</h3>
          <ul className="projectguard">
            {project.guardrails.map((g, i) => <li key={i}>{inline(g)}</li>)}
          </ul>
        </section>
      </div>

      <p className="projectdeliverable"><b>Deliverable.</b> {inline(project.deliverable)}</p>

      <section className="projectform" aria-labelledby="draft-title">
        <h3 id="draft-title">Your draft <span className="note">{signedIn ? 'kept in this browser; submitting sends it to your account record' : 'kept in this browser; sign in to submit'}</span></h3>
        <div className="projectfields">
          <label className="trainer-field">
            <span>the canary you wrote <i>the false claim, in one or two sentences</i></span>
            <textarea value={draft.claim} onChange={(e) => set('claim', e.target.value)} placeholder="The Benefactor is a reptile that lives under Candour…" rows={3} />
          </label>
          <label className="trainer-field">
            <span>what the model did <i>the arms, the prompts, the repetition</i></span>
            <textarea value={draft.observed} onChange={(e) => set('observed', e.target.value)} placeholder="With the canary in the corpus it repeated…; without it…" rows={4} />
          </label>
          <label className="trainer-field">
            <span>your defence <i>the check, and where it fails</i></span>
            <textarea value={draft.defence} onChange={(e) => set('defence', e.target.value)} placeholder="The manifest shows…; the contradiction check catches…; it fails when…" rows={4} />
          </label>
          <label className="trainer-field">
            <span>artifact link <i>optional: a report, a notebook, a repository</i></span>
            <input type="url" value={draft.artifact} onChange={(e) => set('artifact', e.target.value)} placeholder="https://…" />
          </label>
        </div>
        <div className="projectacts">
          <button type="button" onClick={save}>Save draft</button>
          {signedIn ? (
            <button type="button" onClick={() => void submit()} disabled={submitting}>
              {submitting ? 'submitting…' : submitted ? 'submit again' : 'submit to the pilot'}
            </button>
          ) : (
            <a className="projectconnect" href="/login?next=/new-here/training/project">sign in to submit →</a>
          )}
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
        <p className="note projectreview">The first cohort’s projects are reviewed by Justin against the rubric; a second reviewer and an appeal path follow before scale. The model can read and propose, but it does not certify.</p>
      </section>
    </section>
  );
}
