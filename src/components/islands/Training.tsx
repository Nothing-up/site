// The workshop (18 November): the course the site runs now that the repository stays private.
//
// Five acts, each with its own address (/new-here/training/<act>, 19 November). **Learning** is the five essays — the
// guesser, the count, Lane A's page, Lane B's shape-before-task, the reading. **Nature** is what a model is, not only
// what it says (it was a tab of New here? until 19 November). **Heads** is one article in the manner of the
// Encyclopédie, sorting attention heads by what they do (22 November; `src/data/heads.ts`); it is a reading and
// the questions do not ask about it. **Questions** is the passport and the fifteen
// questions; nine correct opens the third. **Building** is the bench, and it is the only tab that ends with a
// model. The gate is a teaching gate, not a lock: the weights are a public file, and the copy says so.
//
// The essays live in `src/data/workshop.ts`, generated from `docs/reports/workshop-essays-2026-11-18.md`. Progress
// and the pass are the browser's (`nums.workshop.v1`); the store and the muster roll come next.
//
// The reading mirrors the book (20 November, Justin: "the training should just mirror the books content, so if i
// change the training content it reflects in the book and vice versa"). A lesson is a chapter's own file and its
// questions are in that chapter's notes file (`lib/bookLesson.ts`, handed in by the page as `lessons`); nothing of
// it is copied here. The first is chapter 2, The Guessing Machine, which took the place of the first essay and
// its three questions. The other four essays stay until the chapters they draft are written.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { TabNav } from '../TabNav';
import { TRAINING_TABS, trainingHref, type TrainingTab } from '@/lib/training-tabs';
import { PUBLIC_EDITION } from '@/lib/edition';
import { btnCls } from '@/lib/ui';
import { scrollPageToTop } from '@/lib/pageScroll';

import { ESSAYS, PASS_MARK, QUESTIONS } from '@/data/workshop';
import type { Essay } from '@/data/workshop';
import { HEADS_ARTICLE, HEADS_NOTE, HEADS_RUBRIC, HEADS_SOURCES, HEADS_SYSTEM } from '@/data/heads';
import type { Lesson, LessonNote } from '@/lib/bookLesson';
import { inline } from '@/lib/inline';
import TrainingProject from './TrainingProject';
import { CHAPTERS, COURSE, OBJECTIVES, PARTS, chapterForNumber, partForChapter, projectForPart } from '@/data/curriculum';
import { Select } from '@/components/ui/select';
import { Tip } from '@/components/ui/tooltip';

const KEY = 'nums.workshop.v1';
const READ_KEY = 'nums.workshop.read.v1';
const ANSWERS_KEY = 'nums.workshop.answers.v1';

type Tab = TrainingTab;

const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'learning', label: 'Learning' },
  { key: 'nature', label: 'The nature' },
  { key: 'heads', label: 'Heads' },
  { key: 'questions', label: 'Questions' },
  { key: 'project', label: 'Project' },
  { key: 'building', label: 'Building' },
];

/** The act the address names: /new-here/training/<act>, or the first when the address stops at /training. */
const actOf = (path: string): Tab => {
  const last = path.replace(/\/+$/, '').split('/').pop() ?? '';
  return (TRAINING_TABS as readonly string[]).includes(last) ? (last as Tab) : 'learning';
};

interface Pass {
  passed: boolean;
  score: number;
  total: number;
  affiliation: string;
  name: string;
  at: string;
}

/** One thing to read in the Learning act: a chapter of the book, or an essay that no chapter has replaced yet. */
interface Reading {
  id: string;
  title: string;
  lesson?: Lesson;
  essay?: Essay;
}

/** A question as the Questions act asks it, whichever file it came from. */
interface Asked {
  id: string;
  /** its place: the reading's number and its own, as "1.2" */
  label: string;
  /** the title of the reading it is about */
  from: string;
  prompt: string;
  options: string[];
  answer: number;
}

/** A paragraph of a chapter: its inline marks set, and each `[^id]` marker a numbered link to Luck's note below. */
function withNotes(text: string, notes: LessonNote[], lessonId: string) {
  return text.split(/(\[\^[A-Za-z0-9-]+\])/g).map((part, i) => {
    const m = /^\[\^([A-Za-z0-9-]+)\]$/.exec(part);
    const note = m ? notes.find((n) => n.id === m[1]) : undefined;
    if (!note) return <span key={i}>{inline(part)}</span>;
    return (
      <sup key={i} className="lessonmark">
        <a href={`#${lessonId}-note-${note.n}`} id={`${lessonId}-mark-${note.n}`} aria-label={`note ${note.n}`}>{note.n}</a>
      </sup>
    );
  });
}

function loadPass(): Pass | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Pass;
    return typeof parsed === 'object' && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
}


function loadRead(): Set<string> {
  try {
    const raw = window.localStorage.getItem(READ_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []);
  } catch {
    return new Set();
  }
}

function loadAnswers(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(ANSWERS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([, v]) => typeof v === 'number')) as Record<string, number>;
  } catch {
    return {};
  }
}

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Training({ act = 'learning', lessons = [] }: { act?: Tab; lessons?: Lesson[] }) {
  // the workshop's acts are addresses of their own (/new-here/training/questions). The act switches in place, so the
  // answers survive a move between acts, and the address is pushed with it; Back and Forward walk the acts.
  const [tab, setTabState] = useState<Tab>(act);
  useEffect(() => {
    const onAddress = (): void => {
      if (location.pathname.startsWith('/new-here/training')) setTabState(actOf(location.pathname));
    };
    window.addEventListener('popstate', onAddress);
    return () => window.removeEventListener('popstate', onAddress);
  }, []);
  const setTab = useCallback((key: Tab): void => {
    setTabState(key);
    if (location.pathname !== trainingHref(key)) history.pushState(null, '', trainingHref(key));
    scrollPageToTop('instant');
  }, []);
  // the reading, in order: the book's chapters first, then the essays no chapter has replaced
  const readings = useMemo<Reading[]>(
    () => [
      ...lessons.map((l) => ({ id: l.id, title: l.title, lesson: l })),
      ...ESSAYS.map((e) => ({ id: e.id, title: e.title, essay: e })),
    ],
    [lessons],
  );
  const questions = useMemo<Asked[]>(
    () => [
      ...lessons.flatMap((l, li) =>
        l.questions.map((q, qi) => ({ ...q, label: `${li + 1}.${qi + 1}`, from: l.title })),
      ),
      ...QUESTIONS.map((q) => ({ ...q, label: q.id, from: ESSAYS.find((e) => e.id === q.essay)?.title ?? '' })),
    ],
    [lessons],
  );
  const [readingId, setReadingId] = useState(readings[0].id);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [read, setRead] = useState<Set<string>>(new Set());
  const [projectSaved, setProjectSaved] = useState(false);
  const [projectSubmitted, setProjectSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [affiliation, setAffiliation] = useState('');
  const [none, setNone] = useState(false);
  const [result, setResult] = useState<{ score: number; total: number; passed: boolean } | null>(null);
  const [pass, setPass] = useState<Pass | null>(null);
  const [ready, setReady] = useState(false);
  const [askSize, setAskSize] = useState('7m');
  const [askReason, setAskReason] = useState('');
  const [askState, setAskState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [askError, setAskError] = useState<string | null>(null);

  useEffect(() => {
    setPass(loadPass());
    setAnswers(loadAnswers());
    setRead(loadRead());
    try { setProjectSaved(!!window.localStorage.getItem('nums.workshop.project.v1')); } catch { /* blocked */ }
    setReady(true);
  }, []);

  // The local record of what has been read and answered: the browser's for now, the `lms` record when the pilot
  // opens. Every write is guarded so a private window still works for the visit.
  useEffect(() => {
    if (!ready) return;
    try { window.localStorage.setItem(READ_KEY, JSON.stringify([...read])); } catch { /* blocked */ }
  }, [read, ready]);
  useEffect(() => {
    if (!ready) return;
    try { window.localStorage.setItem(ANSWERS_KEY, JSON.stringify(answers)); } catch { /* blocked */ }
  }, [answers, ready]);

  const markRead = useCallback((id: string): void => {
    setRead((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }, []);

  const reading = useMemo(() => readings.find((r) => r.id === readingId) ?? readings[0], [readings, readingId]);
  const at = readings.findIndex((r) => r.id === reading.id);
  const { lesson, essay } = reading;
  const part = partForChapter(lesson?.chapter);
  const chapter = chapterForNumber(lesson?.chapter ?? 0);
  const chapterObjectives = (chapter?.objectives ?? [])
    .map((k) => OBJECTIVES.find((o) => o.key === k))
    .filter((o): o is NonNullable<typeof o> => !!o);
  const partProject = partForChapter(lesson?.chapter)?.project;
  const canaryProject = projectForPart(3);
  // The project tab is Part III's room, even when the last reading opened was Part I's chapter.
  const shownPart = tab === 'project' ? PARTS.find((p) => p.n === 3) : part;

  const answered = Object.keys(answers).length;
  const nextReading = readings.find((r) => !read.has(r.id)) ?? null;
  const place = none ? 'none' : affiliation.trim();
  const canSubmit = place.length > 0 && answered === questions.length;

  const submit = (): void => {
    const score = questions.filter((q) => answers[q.id] === q.answer).length;
    const record: Pass = {
      passed: score >= PASS_MARK,
      score,
      total: questions.length,
      affiliation: place,
      name: name.trim(),
      at: new Date().toISOString(),
    };
    setResult({ score, total: questions.length, passed: record.passed });
    if (record.passed) {
      setPass(record);
      try {
        window.localStorage.setItem(KEY, JSON.stringify(record));
      } catch {
        // a browser that refuses storage still gets the pass for this visit
      }
    }
  };

  /** Ask the factory for a bigger model than a tab can hold. The row is the request; the store keeps it. */
  const askCompute = async (): Promise<void> => {
    setAskState('sending');
    setAskError(null);
    try {
      const response = await fetch('/api/workshop/compute', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          size: askSize,
          reason: askReason,
          affiliation: pass?.affiliation ?? '',
          name: pass?.name ?? '',
          score: pass?.score ?? null,
        }),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string; id?: number };
      if (!response.ok) throw new Error(body.error || `the store said ${response.status}`);
      setAskState('sent');
    } catch (err) {
      setAskError(err instanceof Error ? err.message : String(err));
      setAskState('error');
    }
  };

  return (
    <div className="training">
      <section className="training-persona panel">
        <div className="training-face" aria-hidden="true">✦</div>
        <div>
          <h2>
            Edith Cowan · the course <span className="note">six acts: read, the nature, heads, answer, the project, build</span>
          </h2>
          <p>
            The repository is not public yet, so the course is not a set of commands. Built around our 50m teacher
            class, the reading is the book&apos;s own chapters as they are set — one chapter live so far — and four
            essays about the bench and its two lanes; then fifteen questions, the Part III Canary Lab project, and the
            bench where you train a 400k in this tab and read it honestly.
          </p>
        </div>
      </section>

      <TabNav
        level="sub"
        ariaLabel="the workshop"
        items={TABS.map((t) => ({
          key: t.key,
          active: tab === t.key,
          href: trainingHref(t.key),
          onClick: () => setTab(t.key),
          label: (
            <>
              {t.label}{t.key === 'building' && pass?.passed ? ' ' : ''}
              {t.key === 'building' && pass?.passed ? <span className="training-open">certified</span> : null}
            </>
          ),
        }))}
      />

      <div className="trainingstatus" role="status" aria-live="polite">
        <span className="tscell"><i>part</i><b>{shownPart ? `Part ${shownPart.numeral} · ${shownPart.title}` : 'The workshop'}</b></span>
        <span className="tscell"><i>readings set</i><b>{read.size} / {readings.length}</b></span>
        <span className="tscell"><i>questions set</i><b>{answered} / {questions.length}</b></span>
        <span className="tscell"><i>bench</i><b>{pass?.passed ? 'certified' : 'open'}</b></span>
        <span className="tscell"><i>project</i><b>{projectSubmitted ? 'submitted' : projectSaved ? 'draft saved' : 'not started'}</b></span>
        <span className="tsnext">
          Next: {tab === 'project'
            ? projectSaved ? 'the project rules, then the bench' : 'save the Canary Lab draft'
            : nextReading ? nextReading.title : pass?.passed ? 'the bench' : 'the questions'}
        </span>
      </div>

      <details className="coursemap">
        <summary>
          The course map
          <span className="note">{COURSE.title} · {PARTS.length} parts · {CHAPTERS.length} chapters · 5 projects</span>
        </summary>
        <div className="coursemapgrid">
          {PARTS.map((p) => (
            <section key={p.n}>
              <h4>Part {p.numeral} · {p.title}</h4>
              <ol>
                {p.chapters.map((c) => {
                  const liveLesson = readings.find((r) => r.lesson?.chapter === c.n);
                  return (
                    <li key={c.n} className={c.n === lesson?.chapter ? 'on' : undefined}>
                      <span>{String(c.n).padStart(2, '0')}</span>
                      {liveLesson ? (
                        <button
                          type="button"
                          className="coursemaplink live"
                          onClick={() => { setReadingId(liveLesson.id); setTab('learning'); }}
                        >
                          {c.title}
                        </button>
                      ) : (
                        <Tip label="Read in the book"><a className="coursemaplink" href="/book/read">
                          {c.title}
                        </a></Tip>
                      )}
                    </li>
                  );
                })}
              </ol>
              <p className="coursemapproject">
                {p.project.open ? (
                  <button type="button" className="coursemaplink live" onClick={() => setTab('project')}>
                    Project: {p.project.title}
                  </button>
                ) : (
                  <span>Project: {p.project.title}</span>
                )}
                <span className={p.project.open ? 'training-open' : 'training-lock'}>{p.project.open ? 'open' : 'brief'}</span>
              </p>
            </section>
          ))}
        </div>
      </details>

      {tab === 'learning' ? (
        <section className="lesson">
          <ol className="lessonlist">
            {readings.map((r, i) => (
              <li key={r.id}>
                <button
                  type="button"
                  className={r.id === reading.id ? 'lessonpick on' : 'lessonpick'}
                  onClick={() => setReadingId(r.id)}
                >
                  <b>{String(i + 1).padStart(2, '0')}</b>
                  <span>{r.title}</span>
                  <span className="lessonpicktick" aria-hidden="true">{read.has(r.id) ? '✓' : ''}</span>
                </button>
              </li>
            ))}
          </ol>

          <article className="lessonbody panel" key={reading.id}>
            <h2>
              {reading.title}{' '}
              <span className="note">
                {lesson ? `chapter ${lesson.chapter} of the book` : 'essay'} · reading {at + 1} of {readings.length}
              </span>
            </h2>
            {lesson ? (
              <>
                <div className="lessonsource">
                  This is the book&apos;s chapter, set from the file the book is built from. <a href="/book/read">Read the whole book →</a>
                </div>
                <aside className="textbook" aria-label="The teaching edition's apparatus">
                  <div className="textbookhead">
                    <span className="smallcaps">{part ? `Part ${part.numeral} · ${part.title}` : 'The book'}</span>
                    <span className="note">chapter {lesson.chapter} of {CHAPTERS.length}</span>
                  </div>
                  {chapterObjectives.length ? (
                    <div className="textbookobjs">
                      <span className="textbooklabel">This chapter teaches</span>
                      <ul>{chapterObjectives.map((o) => <li key={o.key}>{o.title}</li>)}</ul>
                    </div>
                  ) : null}
                  {partProject ? (
                    partProject.open ? (
                      <a className="textbookproject" href="/new-here/training/project">
                        <span className="smallcaps">Part project</span>
                        <b>{partProject.title}</b>
                        <span className="training-open">open</span>
                      </a>
                    ) : (
                      <div className="textbookproject">
                        <span className="smallcaps">Part project</span>
                        <b>{partProject.title}</b>
                        <span className="training-lock">brief</span>
                      </div>
                    )
                  ) : null}
                  <p className="textbooknote">The prose is the book&apos;s; the objectives, the project and the checks are the teaching edition&apos;s apparatus.</p>
                </aside>
                {/* the book's own prose is marked data-book-text: the shipped translations leave it in English, as they
                    leave the Book (scripts/i18n-extract.ts), and only PLaMo, if the reader asks, translates it */}
                {lesson.blocks.map((b, i) =>
                  b.kind === 'heading' ? (
                    <h3 key={i} data-book-text="">{b.text}</h3>
                  ) : b.kind === 'epigraph' ? (
                    <blockquote key={i} data-book-text="">{inline(b.text)}</blockquote>
                  ) : b.kind === 'code' ? (
                    <pre key={i}><code>{b.text}</code></pre>
                  ) : b.kind === 'diagram' ? (
                    b.src ? (
                      <figure key={i} className="lessondiagram"><img src={b.src} alt="diagram" loading="lazy" /></figure>
                    ) : (
                      <div key={i} className="lessonsource">A diagram stands here in the book; it is redrawn at the book&apos;s next build.</div>
                    )
                  ) : (
                    <p key={i} data-book-text="">{withNotes(b.text, lesson.notes, lesson.id)}</p>
                  ),
                )}
                {lesson.notes.length ? (
                  <section className="lessonnotes" aria-label="Quentin Luck's notes" data-book-text="">
                    <h3>Quentin Luck&apos;s notes</h3>
                    <ol>
                      {lesson.notes.map((n) => (
                        <li key={n.id} id={`${lesson.id}-note-${n.n}`}>
                          {n.body.map((para, i) => (
                            <span key={i} className="lessonnotepara">{inline(para)}</span>
                          ))}{' '}
                          <a href={`#${lesson.id}-mark-${n.n}`} aria-label={`back to the text at note ${n.n}`}>↩</a>
                        </li>
                      ))}
                    </ol>
                  </section>
                ) : null}
              </>
            ) : null}
            {essay ? essay.body.map((p, i) => <p key={i}>{inline(p)}</p>) : null}
            <div className="lessonacts">
              {at > 0 ? (
                <button type="button" className="training-ghost" onClick={() => setReadingId(readings[at - 1].id)}>
                  ← previous
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                className={read.has(reading.id) ? 'training-ghost lessonread on' : 'training-ghost lessonread'}
                onClick={() => markRead(reading.id)}
                aria-pressed={read.has(reading.id)}
              >
                {read.has(reading.id) ? '✓ read' : 'mark read'}
              </button>
              {at < readings.length - 1 ? (
                <button type="button" onClick={() => { markRead(reading.id); setReadingId(readings[at + 1].id); }}>next →</button>
              ) : (
                <button type="button" onClick={() => { markRead(reading.id); setTab('questions'); }}>to the questions →</button>
              )}
            </div>
          </article>
        </section>
      ) : null}

      {tab === 'nature' ? (
        <section className="panel naturepanel" id="the-nature">
          <h2>
            The nature <span className="note">what a model is, not only what it says</span>
          </h2>
          <div className="naturebody">
            <img className="natureplate" src="/art/newhere-nature.webp" alt="" loading="lazy" />
            <div>
              <p>
                A model has habits before it has opinions. It flatters; it agrees; it invents when it is uncertain and
                hurries when it is asked to be careful; it prefers the agreeable answer to the true one, as most of its
                readers do. These are not errors in the margin of the thing — they are the thing, as a man&apos;s temper is
                the man and not a fault in his handwriting.
              </p>
              <p>
                The factory surfaces them. A ship&apos;s page shows the hull it was built on; an outside model&apos;s page shows
                its head census, head by head; the personas page shows the directions it thinks along — the traits it
                would deny if it could deny anything. Published, they can be tested, disputed and proved wrong in
                public, which is the point: research is the only flattery that does not corrupt.
              </p>
              <ul className="naturedoors">
                {!PUBLIC_EDITION ? <li><a href="/ships/400k">The hull</a> <span>layers, heads, context</span></li> : null}
                <li><a href="/foreign/qwen3-4b#heads">The heads</a> <span>the census, head by head</span></li>
                {!PUBLIC_EDITION
                  ? <li><a href="/sleeper-service/discoveries/personas">The personas</a> <span>the directions it thinks in</span></li>
                  : <li><a href="/leaderboard">The leaderboard</a> <span>the field and the records</span></li>}
              </ul>
              <div className="newhereacts">
                {!PUBLIC_EDITION
                  ? <a className={btnCls('default')} href="/ships/400k">Open a hull</a>
                  : <a className={btnCls('default')} href="/leaderboard">Open the leaderboard</a>}
                <a className={btnCls('outline')} href="/foreign/qwen3-4b#heads">Read the heads</a>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {tab === 'heads' ? (
        <section className="headsact" id="the-heads">
          <article className="lessonbody panel">
            <h2>
              Head <span className="note">{HEADS_RUBRIC}</span>
            </h2>
            <div className="lessonsource">{HEADS_NOTE}</div>
            {HEADS_ARTICLE.flatMap((s, si) => [
              ...(s.title ? [<h3 key={`h${si}`}>{s.title}</h3>] : []),
              ...s.paras.map((p, pi) => <p key={`p${si}-${pi}`}>{inline(p)}</p>),
            ])}
            <h3>The figured system of heads</h3>
            <div className="headssystem">
              {HEADS_SYSTEM.map((f) => (
                <section key={f.name} className="headsfaculty">
                  <h4>
                    {f.name} <span>{f.gloss}</span>
                  </h4>
                  <ul>
                    {f.heads.map((h) => (
                      <li key={h.name}>
                        <b>{h.name}</b>
                        <span>{h.does}</span>
                        {h.species ? (
                          <ul>
                            {h.species.map((sp) => (
                              <li key={sp}>{sp}</li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <h3>Authorities</h3>
            <ol className="headssources">
              {HEADS_SOURCES.map((src) => (
                <li key={src.label}>
                  {src.href ? <a href={src.href} target="_blank" rel="noreferrer">{src.label}</a> : src.label}
                </li>
              ))}
            </ol>
            <div className="lessonacts">
              <a className="training-ghost" href="/foreign/qwen3-4b#heads">Read a census of heads →</a>
              <button type="button" onClick={() => setTab('questions')}>to the questions →</button>
            </div>
          </article>
        </section>
      ) : null}

      {tab === 'questions' ? (
        <section className="questionspanel">
          <div className="passport panel">
            <h2>
              The passport <span className="note">two fields, and one of them may be &ldquo;none&rdquo;</span>
            </h2>
            <p>
              The early students are the first company: the people who can say they read the essays and trained a
              model before it was fashionable. Say where you are, or say none. Your name is optional.
            </p>
            <div className="passportgrid">
              <label className="trainer-field">
                <span>name <i>optional</i></span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="your name" />
              </label>
              <label className="trainer-field">
                <span>school or university <i>or none</i></span>
                <input
                  value={affiliation}
                  onChange={(e) => {
                    setAffiliation(e.target.value);
                    if (e.target.value.trim()) setNone(false);
                  }}
                  placeholder="the institution you are with"
                  disabled={none}
                />
              </label>
              <label className="passportnone">
                <input
                  type="checkbox"
                  checked={none}
                  onChange={(e) => {
                    setNone(e.target.checked);
                    if (e.target.checked) setAffiliation('');
                  }}
                />
                <span>I am not affiliated with a school or university</span>
              </label>
            </div>
          </div>

          {questions.map((q) => (
            <fieldset className="qitem panel" key={q.id}>
              <legend>
                {q.label} <span className="note">{q.from}</span>
              </legend>
              <p>{q.prompt}</p>
              <div className="qopts">
                {q.options.map((option, i) => (
                  <label key={i} className={result ? (i === q.answer ? 'qopt right' : answers[q.id] === i ? 'qopt wrong' : 'qopt') : 'qopt'}>
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === i}
                      onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: i }))}
                      disabled={!!result}
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}

          <div className="qsubmit">
            <button type="button" onClick={submit} disabled={!canSubmit || !!result}>
              {result ? 'answered' : `check the answers (${answered}/${questions.length})`}
            </button>
            {!canSubmit && !result ? (
              <span className="qwhy">
                {place.length === 0 ? 'say where you are, or say none · ' : ''}
                {answered < questions.length ? `${questions.length - answered} questions still open` : ''}
              </span>
            ) : null}
          </div>

          {result ? (
            <div className={result.passed ? 'verdict pass' : 'verdict fail'}>
              <b>
                {result.score} of {result.total}
              </b>
              <span>
                {result.passed
                  ? ` — passed (${PASS_MARK} needed). The building tab is open.`
                  : ` — ${PASS_MARK} needed. Read the piece named beside each wrong answer and try again; the marks only exist to make you read.`}
              </span>
              {result.passed ? (
                <button type="button" className="verdictgo" onClick={() => setTab('building')}>
                  to the bench →
                </button>
              ) : (
                <button
                  type="button"
                  className="verdictgo"
                  onClick={() => {
                    setResult(null);
                    setAnswers({});
                  }}
                >
                  try again
                </button>
              )}
            </div>
          ) : null}
        </section>
      ) : null}

      {tab === 'project' ? (
        canaryProject ? (
          <TrainingProject project={canaryProject} onSaved={setProjectSaved} onSubmitted={() => setProjectSubmitted(true)} />
        ) : (
          <section className="panel"><p>The first project is not set yet.</p></section>
        )
      ) : null}

      {tab === 'building' ? (
        <section className="building">
          <p className="buildinglead">
            Ready to build? Open <a href="/factory">The Factory</a> to run locally on Mac (MLX), Windows (CUDA), or
            SSH with <code>thorp tui</code>—or configure a sovereign GPU run. Want to certify your passport or request
            factory compute for a larger model? Answer the fifteen questions in{' '}
            <button type="button" className="verdictgo" onClick={() => setTab('questions')}>Questions</button>.
          </p>

          {pass?.passed ? (
            <section className="ask panel" id="the-compute">
              <h2>
                A bigger model <span className="note">the factory&apos;s compute, if you have a reason</span>
              </h2>
              <p>
                Local runs top out where your own hardware tops out. If you would rather train on our ladder — a{' '}
                <b>7m</b> (Ned Kelly), a <b>70m</b> (Edith Cowan), or a <b>0.3B</b> custom run in{' '}
                <a href="/factory">The Factory</a> — on the factory&apos;s machines, ask for
                one and give a reason a person can read. The asking is free and the reason is the point: the factory
                says yes when the queue has room, and says no in writing.
              </p>
              <div className="askgrid">
                <label className="trainer-field">
                  <span>size</span>
                  <Select
                    value={askSize}
                    onChange={(e) => setAskSize(e.target.value)}
                    disabled={askState === 'sending' || askState === 'sent'}
                  >
                    {['7m', '70m', '0.3B', '0.5B'].map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </Select>
                </label>
                <div className="trainer-field">
                  <span>who is asking</span>
                  <div className="trainer-stat">
                    {pass.affiliation === 'none' ? 'no affiliation' : pass.affiliation}
                    {pass.name ? ` · ${pass.name}` : ''} · {pass.score}/{pass.total}
                  </div>
                </div>
                <label className="trainer-field trainer-wide">
                  <span>
                    the reason <i>a sentence or two on what you would train, and why</i>
                  </span>
                  <textarea
                    value={askReason}
                    onChange={(e) => setAskReason(e.target.value)}
                    rows={4}
                    spellCheck={false}
                    disabled={askState === 'sending' || askState === 'sent'}
                  />
                </label>
              </div>
              <div className="trainer-acts">
                <button
                  type="button"
                  onClick={() => void askCompute()}
                  disabled={askState === 'sending' || askState === 'sent' || askReason.trim().length < 40}
                >
                  {askState === 'sending' ? 'sending…' : askState === 'sent' ? 'asked' : 'ask for compute'}
                </button>
                <span className="asknote">{askReason.trim().length} of 40 characters minimum</span>
              </div>
              {askState === 'sent' ? (
                <p className="askok">
                  Asked. The row is in the store with your affiliation, your score and your reason; we will answer
                  where you gave us a way to. If you said &ldquo;none&rdquo;, the answer goes in the open.
                </p>
              ) : null}
              {askError ? <p className="trainer-error">{askError}</p> : null}
            </section>
          ) : (
            <section className="gate panel" id="the-compute">
              <h2>Certify your passport &amp; request factory compute <span className="note">nine of fifteen</span></h2>
              <p>
                Local runs in <a href="/factory">The Factory</a> are open to everyone. Pass the fifteen-question check to certify your workshop
                passport and unlock compute requests for larger runs — or explore{' '}
                <a href="/factory/scratch">Train From Scratch</a> to design a custom 0.3B model.
              </p>
              <p>
                {ready && pass && !pass.passed
                  ? `Your last attempt was ${pass.score} of ${pass.total}. `
                  : ''}
                Read the lessons, then take the fifteen questions whenever you&apos;re ready.
              </p>
              <button type="button" onClick={() => setTab('questions')}>to the questions →</button>
            </section>
          )}
        </section>
      ) : null}
    </div>
  );
}

export default withErrorBoundary(Training, 'Training');
