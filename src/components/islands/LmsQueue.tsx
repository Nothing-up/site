// /lms (25 November): the reviewer's side of the Edith Cowan record. Submitted projects, oldest first; a decision
// and a note from the logged-in operator. The member API is the student's side; this is the person's signature.
import { useCallback, useEffect, useState } from 'react';
import { Select } from '@/components/ui/select';

interface Submission {
  id: number;
  member: string;
  course: string;
  project_id: string;
  artifact: string | null;
  reflection: string | null;
  evidence: string | null;
  status: string;
  created_at: string | null;
  submitted_at: string | null;
  review_count: number;
}

interface Recent {
  id: number;
  submission_id: number;
  reviewer: string;
  decision: string;
  rubric: string | null;
  note: string | null;
  created_at: string | null;
  member: string;
  project_id: string;
}

interface Queue {
  submissions: Submission[];
  recent: Recent[];
}

const when = (s: string | null): string => (s ? new Date(s).toLocaleString('en-AU') : '—');
const pretty = (s: string | null): string => {
  if (!s) return '';
  try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return s; }
};

function Card({ sub, onDone }: { sub: Submission; onDone: () => void }) {
  const [decision, setDecision] = useState('verified');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const review = async (): Promise<void> => {
    setBusy(true); setError('');
    try {
      const r = await fetch('/api/lms/review', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ submission_id: sub.id, decision, note }),
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((body as { error?: string }).error || `${r.status} ${r.statusText}`);
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="lmscard">
      <header>
        <div>
          <h3>{sub.project_id} <span className="lmsid">#{sub.id}</span></h3>
          <p className="lmswho">{sub.member} · submitted {when(sub.submitted_at)} · {sub.review_count} review{sub.review_count === 1 ? '' : 's'}</p>
        </div>
        <span className="lmsstatus">{sub.status}</span>
      </header>
      {sub.reflection ? <pre className="lmsreflection">{sub.reflection}</pre> : <p className="lmsempty">No reflection attached.</p>}
      {sub.evidence ? <details className="lmsevidence"><summary>evidence</summary><pre>{pretty(sub.evidence)}</pre></details> : null}
      {sub.artifact ? <p className="lmsartifact"><a href={sub.artifact} target="_blank" rel="noreferrer">open the artefact →</a></p> : null}
      <div className="lmsreview">
        <label>decision
          <Select value={decision} onChange={(e) => setDecision(e.target.value)}>
            <option value="verified">verified</option>
            <option value="revise">revise</option>
            <option value="not_yet">not yet</option>
          </Select>
        </label>
        <label className="lmsnote">note <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="what the learner should do next" /></label>
        <button type="button" onClick={() => void review()} disabled={busy}>{busy ? 'signing…' : 'sign the decision'}</button>
      </div>
      {error ? <p className="lmserror">{error}</p> : null}
    </article>
  );
}

export default function LmsQueue() {
  const [data, setData] = useState<Queue | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true); setError('');
    try {
      const r = await fetch('/api/lms/queue', { credentials: 'same-origin', cache: 'no-store' });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((body as { error?: string }).error || `${r.status} ${r.statusText}`);
      setData(body as Queue);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="lmsqueue">
      <header className="lmshead">
        <div>
          <h1>The reviewer&apos;s desk</h1>
          <p className="lmslede">Edith Cowan projects waiting for a person to sign them. The model may propose an event; it does not certify.</p>
        </div>
        <a className="lmsrefresh" href="/lms" onClick={(e) => { e.preventDefault(); void load(); }}>refresh</a>
      </header>

      {error ? (
        <section className="lmspanel lmslogin">
          <p>{error}</p>
          <a href="/login?next=/lms">Log in to review →</a>
        </section>
      ) : loading && !data ? (
        <p className="lmsempty">reading the queue…</p>
      ) : data ? (
        <>
          <section className="lmspanel">
            <h2>Waiting <span className="lmscount">{data.submissions.length}</span></h2>
            {data.submissions.length ? data.submissions.map((s) => <Card key={s.id} sub={s} onDone={() => void load()} />) : (
              <p className="lmsempty">Nothing waits. The queue is clear.</p>
            )}
          </section>
          <section className="lmspanel">
            <h2>Recently signed</h2>
            {data.recent.length ? (
              <ol className="lmsrecent">
                {data.recent.map((r) => (
                  <li key={r.id}>
                    <b>#{r.submission_id} · {r.project_id}</b> <span className="lmswho">{r.member}</span>
                    <span className={`lmsdecision ${r.decision}`}>{r.decision}</span>
                    <span className="lmswhen">{r.reviewer} · {when(r.created_at)}</span>
                    {r.note ? <p>{r.note}</p> : null}
                  </li>
                ))}
              </ol>
            ) : <p className="lmsempty">No decisions yet.</p>}
          </section>
        </>
      ) : null}
    </div>
  );
}
