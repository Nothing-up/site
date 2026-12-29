// The Nothing Up course (/new-here/training/<act>), synced to @nothingup/book v40 (5 parts, 33 chapters,
// 75 check questions) and the live December 2026 Factory platform.
//
// Six acts, each with its own address:
// - **Learning** — all 33 numbered chapters from `@nothingup/book`, rendered with tables, lists, peek captions,
//   intrinsic-dimension diagrams, footnotes, and teaching-edition objectives. Switching chapters fetches
//   `/new-here/training/lessons/<slug>.json` on demand and caches it in memory.
// - **The nature** — what a model is, linking to live public destinations (Ned Kelly 100M, Personas, MCP test bench,
//   Leaderboard).
// - **Heads** — the Diderot-style Encyclopédie article and figured system of attention heads.
// - **Questions** — Core Certification (15 questions, 3 per Part, 11/15 pass mark) plus By-Part practice across
//   all 75 book questions.
// - **Project** — all 5 Part Projects (Part III Canary Lab open for drafting and LMS submission; Parts I, II, IV, V
//   readable briefs with local notes).
// - **Building** — the 2026 four-rung build path (WebGPU MCP test bench, local Apache-2.0 Factory, Scratch/Fine-tune
//   100M–7B + Library wings, Cohort 1 & Universities) plus certified Passport compute requests.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { TabNav } from '../TabNav';
import { TRAINING_TABS, trainingHref, type TrainingTab } from '@/lib/training-tabs';
import { api } from '@/lib/api';
import { btnCls } from '@/lib/ui';
import { scrollPageToTop } from '@/lib/pageScroll';
import { HEADS_ARTICLE, HEADS_NOTE, HEADS_RUBRIC, HEADS_SOURCES, HEADS_SYSTEM } from '@/data/heads';
import type { Lesson, LessonMeta, LessonNote } from '@/lib/bookLesson';
import { inline, inlineLinked } from '@/lib/inline';
import TrainingProject from './TrainingProject';
import {
  CHAPTERS,
  CORE_CERT_SLUGS,
  CORE_PASS_MARK,
  COURSE,
  PARTS,
  objectivesForSlug,
  partForNumber,
  partForSlug,
  projectForPart,
} from '@/data/curriculum';
import { Select } from '@/components/ui/select';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

const PASS_KEY = 'nums.course.pass.v2';
const READ_KEY = 'nums.course.read.v2';
const ANSWERS_KEY = 'nums.course.answers.v2';

type Tab = TrainingTab;

const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'learning', label: 'Learning' },
  { key: 'nature', label: 'The nature' },
  { key: 'heads', label: 'Heads' },
  { key: 'questions', label: 'Questions' },
  { key: 'project', label: 'Project' },
  { key: 'building', label: 'Building' },
];

const COMPUTE_SIZES = ['100m', '300m', '1B', '3B', '7B'] as const;

/** The act the address names: /new-here/training/<act>, or 'learning' when the address stops at /training. */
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

interface Asked {
  id: string;
  label: string;
  slug: string;
  part: number;
  from: string;
  prompt: string;
  options: string[];
  answer: number;
}

function safeHref(href: string): string | null {
  if (/^(?:https?:\/\/|mailto:)/i.test(href)) return href;
  if (href.startsWith('/') || href.startsWith('#')) return href;
  return null;
}

/** Render markdown prose inside React with links, `peek:` captions, footnote markers, bold, italic, and code. */
function renderRichInline(text: string, notes: LessonNote[], lessonId: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRe = /\[([^\]]+)\]\(([^)\s]+)\)|\[\^([A-Za-z0-9-]+)\]/g;
  let last = 0;
  let idx = 0;
  for (const m of text.matchAll(tokenRe)) {
    const start = m.index ?? 0;
    if (start > last) {
      nodes.push(<span key={`t${idx++}`}>{inlineLinked(text.slice(last, start), '/new-here/training')}</span>);
    }
    if (m[1] !== undefined && m[2] !== undefined) {
      const label = m[1];
      const href = m[2];
      if (href.startsWith('peek:')) {
        nodes.push(
          <span key={`p${idx++}`} className="lessonpeek" title="A picture in the printed book">
            {inline(label)}
          </span>,
        );
      } else {
        const safe = safeHref(href);
        nodes.push(
          safe ? (
            <a
              key={`a${idx++}`}
              href={safe}
              {...(/^https?:\/\//i.test(safe) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {inline(label)}
            </a>
          ) : (
            <span key={`u${idx++}`}>{inline(label)}</span>
          ),
        );
      }
    } else if (m[3] !== undefined) {
      const note = notes.find((n) => n.id === m[3]);
      if (note) {
        nodes.push(
          <sup key={`fn${idx++}`} className="lessonmark">
            <a href={`#${lessonId}-note-${note.n}`} id={`${lessonId}-mark-${note.n}`} aria-label={`note ${note.n}`}>
              {note.n}
            </a>
          </sup>,
        );
      } else {
        nodes.push(<span key={`fn${idx++}`}>{m[0]}</span>);
      }
    }
    last = start + m[0].length;
  }
  if (last < text.length) {
    nodes.push(<span key={`t${idx++}`}>{inlineLinked(text.slice(last), '/new-here/training')}</span>);
  }
  return nodes;
}

function loadPass(): Pass | null {
  try {
    const raw = window.localStorage.getItem(PASS_KEY);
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

function Training({
  act = 'learning',
  lessonIndex = [],
  initialLesson = null,
}: {
  act?: Tab;
  lessonIndex?: LessonMeta[];
  initialLesson?: Lesson | null;
}) {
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

  // Build lesson cache seeded with the SSR'd initialLesson for instant first paint.
  const defaultSlug = initialLesson?.slug ?? lessonIndex[0]?.slug ?? 'the-guessing-machine';
  const [activeSlug, setActiveSlug] = useState<string>(defaultSlug);
  const [lessonCache, setLessonCache] = useState<Record<string, Lesson>>(() =>
    initialLesson ? { [initialLesson.slug]: initialLesson } : {},
  );
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const activeMeta = useMemo(
    () => lessonIndex.find((m) => m.slug === activeSlug) ?? lessonIndex[0] ?? null,
    [lessonIndex, activeSlug],
  );
  const activeLesson = lessonCache[activeSlug] ?? (initialLesson?.slug === activeSlug ? initialLesson : null);
  const [openPart, setOpenPart] = useState<number>(() => activeMeta?.part ?? 1);

  // Questions state
  const [questionMode, setQuestionMode] = useState<'core' | 'part'>('core');
  const [selectedQuestionPart, setSelectedQuestionPart] = useState<number>(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [coreResult, setCoreResult] = useState<{ score: number; total: number; passed: boolean } | null>(null);
  const [partResults, setPartResults] = useState<Record<number, { score: number; total: number }>>({});

  // Project state
  const [selectedProjectPart, setSelectedProjectPart] = useState<number>(3);
  const [projectSaved, setProjectSaved] = useState(false);
  const [projectSubmitted, setProjectSubmitted] = useState(false);

  // Passport / reading progress
  const [read, setRead] = useState<Set<string>>(new Set());
  const [name, setName] = useState('');
  const [affiliation, setAffiliation] = useState('');
  const [none, setNone] = useState(false);
  const [pass, setPass] = useState<Pass | null>(null);
  const [ready, setReady] = useState(false);

  // Compute request state
  const [askSize, setAskSize] = useState<string>('100m');
  const [askReason, setAskReason] = useState('');
  const [askState, setAskState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [askError, setAskError] = useState<string | null>(null);

  useEffect(() => {
    setPass(loadPass());
    setAnswers(loadAnswers());
    setRead(loadRead());
    try {
      setProjectSaved(!!window.localStorage.getItem('nums.workshop.project.v1'));
    } catch {
      /* blocked */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(READ_KEY, JSON.stringify([...read]));
    } catch {
      /* blocked */
    }
  }, [read, ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(ANSWERS_KEY, JSON.stringify(answers));
    } catch {
      /* blocked */
    }
  }, [answers, ready]);

  // Fetch chapter JSON on demand when switching to an uncached slug.
  useEffect(() => {
    if (!activeSlug || lessonCache[activeSlug]) {
      setLoadingSlug(null);
      setLoadError(null);
      return;
    }
    let cancelled = false;
    setLoadingSlug(activeSlug);
    setLoadError(null);
    fetch(`/new-here/training/lessons/${encodeURIComponent(activeSlug)}.json`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as Lesson;
      })
      .then((data) => {
        if (cancelled) return;
        setLessonCache((prev) => ({ ...prev, [data.slug]: data }));
        setLoadingSlug(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : String(err));
        setLoadingSlug(null);
      });
    return () => {
      cancelled = true;
    };
  }, [activeSlug, lessonCache]);

  const selectChapter = useCallback(
    (slug: string, switchTab = true): void => {
      setActiveSlug(slug);
      const meta = lessonIndex.find((m) => m.slug === slug);
      if (meta) setOpenPart(meta.part);
      if (switchTab) setTab('learning');
    },
    [lessonIndex, setTab],
  );

  const openProject = useCallback(
    (partNum: number): void => {
      setSelectedProjectPart(partNum);
      setTab('project');
    },
    [setTab],
  );

  const openChapterCheck = useCallback(
    (partNum: number): void => {
      setQuestionMode('part');
      setSelectedQuestionPart(partNum);
      setTab('questions');
    },
    [setTab],
  );

  const markRead = useCallback((slug: string): void => {
    setRead((prev) => (prev.has(slug) ? prev : new Set(prev).add(slug)));
  }, []);

  // Flatten all 75 book questions across the 33 chapters.
  const allQuestions = useMemo<Asked[]>(
    () =>
      lessonIndex.flatMap((m) =>
        m.questions.map((q, qi) => ({
          ...q,
          label: `${m.chapter}.${qi + 1}`,
          slug: m.slug,
          part: m.part,
          from: m.title,
        })),
      ),
    [lessonIndex],
  );

  // Core Certification: 5 representative chapters (1 per Part, 3 Q each) = 15 questions.
  const coreQuestions = useMemo<Asked[]>(() => {
    const picked: Asked[] = [];
    for (const slug of CORE_CERT_SLUGS) {
      for (const q of allQuestions) {
        if (q.slug === slug) picked.push(q);
      }
    }
    return picked;
  }, [allQuestions]);

  const partQuestions = useMemo<Asked[]>(
    () => allQuestions.filter((q) => q.part === selectedQuestionPart),
    [allQuestions, selectedQuestionPart],
  );

  const chapterGroupsForPart = useMemo(() => {
    const map = new Map<string, { slug: string; chapter: number; title: string; questions: Asked[] }>();
    for (const q of partQuestions) {
      const existing = map.get(q.slug);
      if (existing) existing.questions.push(q);
      else {
        const meta = lessonIndex.find((m) => m.slug === q.slug);
        map.set(q.slug, { slug: q.slug, chapter: meta?.chapter ?? 0, title: q.from, questions: [q] });
      }
    }
    return [...map.values()];
  }, [partQuestions, lessonIndex]);

  const coreAnswered = coreQuestions.filter((q) => answers[q.id] !== undefined).length;
  const totalAnswered = allQuestions.filter((q) => answers[q.id] !== undefined).length;
  const partAnswered = partQuestions.filter((q) => answers[q.id] !== undefined).length;

  const at = lessonIndex.findIndex((m) => m.slug === activeMeta?.slug);
  const currentPart = partForSlug(activeMeta?.slug) ?? partForNumber(activeMeta?.part);
  const chapterObjectives = objectivesForSlug(activeMeta?.slug);
  const partProject = currentPart?.project;
  const allProjects = useMemo(() => PARTS.map((p) => p.project), []);

  // Status bar reflects the active act/chapter's Part dynamically.
  const shownPart =
    tab === 'project'
      ? partForNumber(selectedProjectPart)
      : tab === 'questions' && questionMode === 'part'
        ? partForNumber(selectedQuestionPart)
        : tab === 'heads'
          ? partForNumber(2)
          : tab === 'building'
            ? partForNumber(3)
            : currentPart;

  const nextUnread = lessonIndex.find((m) => !read.has(m.slug)) ?? null;
  const place = none ? 'none' : affiliation.trim();
  const canSubmitCore = place.length > 0 && coreQuestions.length > 0 && coreAnswered === coreQuestions.length;

  const submitCore = (): void => {
    const score = coreQuestions.filter((q) => answers[q.id] === q.answer).length;
    const total = coreQuestions.length;
    const passed = score >= CORE_PASS_MARK;
    const record: Pass = {
      passed,
      score,
      total,
      affiliation: place,
      name: name.trim(),
      at: new Date().toISOString(),
    };
    setCoreResult({ score, total, passed });
    if (passed) {
      setPass(record);
      try {
        window.localStorage.setItem(PASS_KEY, JSON.stringify(record));
      } catch {
        // private browsing still gets the pass for this session
      }
    }
  };

  const submitPart = (partNum: number): void => {
    const qs = allQuestions.filter((q) => q.part === partNum);
    const score = qs.filter((q) => answers[q.id] === q.answer).length;
    setPartResults((prev) => ({ ...prev, [partNum]: { score, total: qs.length } }));
  };

  const resetPart = (partNum: number): void => {
    const ids = new Set(allQuestions.filter((q) => q.part === partNum).map((q) => q.id));
    setAnswers((prev) => {
      const next = { ...prev };
      for (const id of ids) delete next[id];
      return next;
    });
    setPartResults((prev) => {
      const next = { ...prev };
      delete next[partNum];
      return next;
    });
  };

  const resetCore = (): void => {
    const ids = new Set(coreQuestions.map((q) => q.id));
    setAnswers((prev) => {
      const next = { ...prev };
      for (const id of ids) delete next[id];
      return next;
    });
    setCoreResult(null);
  };

  const askCompute = async (): Promise<void> => {
    setAskState('sending');
    setAskError(null);
    try {
      await api.post('/api/workshop/compute', {
        size: askSize,
        reason: askReason,
        affiliation: pass?.affiliation ?? '',
        name: pass?.name ?? '',
        score: pass?.score ?? null,
      });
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
            Nothing Up · the course{' '}
            <span className="note">six acts: read, the nature, heads, answer, the project, build</span>
          </h2>
          <p>
            Built directly from <i>Nothing Up My Sleeve</i> ({COURSE.version} — {PARTS.length} parts,{' '}
            {lessonIndex.length || CHAPTERS.length} chapters, {allQuestions.length} check questions), paired with the
            open-source Apache-2.0 <b>Factory</b> (local MLX, CUDA, and <code>nothingup-tui</code>, 100M–7B), the{' '}
            <b>Ned Kelly 100M</b> live in-browser MCP test bench, and the Part III <b>Canary Lab</b> project.
          </p>
        </div>
      </section>

      <TabNav
        level="sub"
        ariaLabel="the course"
        items={TABS.map((t) => ({
          key: t.key,
          active: tab === t.key,
          href: trainingHref(t.key),
          onClick: () => setTab(t.key),
          label: (
            <>
              {t.label}
              {t.key === 'building' && pass?.passed ? ' ' : ''}
              {t.key === 'building' && pass?.passed ? <span className="training-open">certified</span> : null}
            </>
          ),
        }))}
      />

      <div className="trainingstatus" role="status" aria-live="polite">
        <span className="tscell">
          <i>part</i>
          <b>{shownPart ? `Part ${shownPart.numeral} · ${shownPart.title}` : 'The course'}</b>
        </span>
        <span className="tscell">
          <i>chapters read</i>
          <b>{read.size} / {lessonIndex.length}</b>
        </span>
        <span className="tscell">
          <i>{questionMode === 'part' && tab === 'questions' ? 'checks' : 'core check'}</i>
          <b>
            {questionMode === 'part' && tab === 'questions'
              ? `${totalAnswered} / ${allQuestions.length}`
              : `${coreAnswered} / ${coreQuestions.length}`}
          </b>
        </span>
        <span className="tscell">
          <i>passport</i>
          <b>{pass?.passed ? 'certified' : 'open'}</b>
        </span>
        <span className="tscell">
          <i>project</i>
          <b>{projectSubmitted ? 'submitted' : projectSaved ? 'draft saved' : 'not started'}</b>
        </span>
        <span className="tsnext">
          Next:{' '}
          {tab === 'project'
            ? projectSaved
              ? 'review the rules, then build'
              : 'save the Canary Lab draft'
            : nextUnread
              ? nextUnread.title
              : pass?.passed
                ? 'Building'
                : 'Core Certification'}
        </span>
      </div>

      <details className="coursemap">
        <summary>
          The course map
          <span className="note">
            {COURSE.title} ({COURSE.version}) · {PARTS.length} parts · {lessonIndex.length || CHAPTERS.length} chapters ·{' '}
            {allQuestions.length} checks · {PARTS.length} projects
          </span>
        </summary>
        <div className="coursemapgrid">
          {PARTS.map((p) => {
            const partChapters = lessonIndex.filter((m) => m.part === p.n);
            return (
              <section key={p.n}>
                <h4>Part {p.numeral} · {p.title}</h4>
                <ol>
                  {partChapters.map((c) => {
                    const isCurrent = c.slug === activeMeta?.slug;
                    const isRead = read.has(c.slug);
                    return (
                      <li key={c.slug} className={isCurrent ? 'on' : undefined}>
                        <span>{String(c.chapter).padStart(2, '0')}</span>
                        <button
                          type="button"
                          className="coursemaplink live"
                          onClick={() => selectChapter(c.slug, true)}
                        >
                          {c.title}
                          {isRead ? ' ✓' : ''}
                        </button>
                        <a
                          className="coursemapext"
                          href={`/book/${c.slug}`}
                          title={`Open ${c.title} in the standalone book`}
                          aria-label={`Open ${c.title} in the book`}
                        >
                          ↗
                        </a>
                      </li>
                    );
                  })}
                </ol>
                <p className="coursemapproject">
                  <button
                    type="button"
                    className="coursemaplink live"
                    onClick={() => openProject(p.n)}
                  >
                    Project: {p.project.title}
                  </button>
                  <span className={p.project.open ? 'training-open' : 'training-lock'}>
                    {p.project.open ? 'open' : 'brief'}
                  </span>
                </p>
              </section>
            );
          })}
        </div>
      </details>

      {tab === 'learning' ? (
        <section className="lesson">
          <nav className="lessonrail" aria-label="Course chapters by part">
            {PARTS.map((p) => {
              const partChapters = lessonIndex.filter((m) => m.part === p.n);
              const isExpanded = openPart === p.n;
              const readInPart = partChapters.filter((c) => read.has(c.slug)).length;
              return (
                <section key={p.n} className={isExpanded ? 'lessonpart on' : 'lessonpart'}>
                  <button
                    type="button"
                    className="lessonparthead"
                    aria-expanded={isExpanded}
                    onClick={() => setOpenPart(isExpanded ? 0 : p.n)}
                  >
                    <span className="lessonpartnum">Part {p.numeral}</span>
                    <span className="lessonparttitle">{p.title}</span>
                    <span className="lessonpartmeta">{readInPart}/{partChapters.length}</span>
                  </button>
                  {isExpanded ? (
                    <ol className="lessonlist">
                      {partChapters.map((c) => (
                        <li key={c.slug}>
                          <button
                            type="button"
                            className={c.slug === activeMeta?.slug ? 'lessonpick on' : 'lessonpick'}
                            onClick={() => selectChapter(c.slug, false)}
                          >
                            <b>{String(c.chapter).padStart(2, '0')}</b>
                            <span>{c.title}</span>
                            <span className="lessonpicktick" aria-hidden="true">
                              {read.has(c.slug) ? '✓' : c.questions.length ? '·' : ''}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  ) : null}
                </section>
              );
            })}
          </nav>

          <article className="lessonbody panel" key={activeMeta?.slug ?? 'empty'}>
            {activeMeta ? (
              <>
                <h2>
                  {activeLesson?.title ?? activeMeta.title}{' '}
                  <span className="note">
                    Part {activeMeta.partRoman} · chapter {activeMeta.chapter} of {lessonIndex.length}
                  </span>
                </h2>
                <div className="lessonsource">
                  <span>
                    Set straight from <i>Nothing Up My Sleeve</i> ({COURSE.version}).{' '}
                  </span>
                  <a href={`/book/${activeMeta.slug}`}>Open standalone chapter →</a>
                  {' · '}
                  <a href="/book/read">Read the whole book →</a>
                  {activeMeta.questions.length > 0 ? (
                    <>
                      {' · '}
                      <button
                        type="button"
                        className="lessonsourcebtn"
                        onClick={() => openChapterCheck(activeMeta.part)}
                      >
                        Check this chapter ({activeMeta.questions.length} questions) →
                      </button>
                    </>
                  ) : null}
                </div>

                <aside className="textbook" aria-label="The teaching edition's apparatus">
                  <div className="textbookhead">
                    <span className="smallcaps">
                      {currentPart ? `Part ${currentPart.numeral} · ${currentPart.title}` : `Part ${activeMeta.partRoman}`}
                    </span>
                    <span className="note">chapter {activeMeta.chapter} of {lessonIndex.length}</span>
                  </div>
                  {chapterObjectives.length ? (
                    <div className="textbookobjs">
                      <span className="textbooklabel">This chapter teaches</span>
                      <ul>
                        {chapterObjectives.map((o) => (
                          <li key={o.key}>{o.title}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {partProject ? (
                    <button
                      type="button"
                      className="textbookproject"
                      onClick={() => openProject(partProject.part)}
                    >
                      <span className="smallcaps">Part project</span>
                      <b>{partProject.title}</b>
                      <span className={partProject.open ? 'training-open' : 'training-lock'}>
                        {partProject.open ? 'open' : 'brief'}
                      </span>
                    </button>
                  ) : null}
                  <p className="textbooknote">
                    The prose is the book&apos;s; the objectives, the project, and the checks are the teaching
                    edition&apos;s apparatus.
                  </p>
                </aside>

                {loadingSlug === activeMeta.slug && !activeLesson ? (
                  <p className="lessonloading">Loading chapter text…</p>
                ) : loadError && !activeLesson ? (
                  <div className="lessonerror">
                    <p>Could not load this chapter inline ({loadError}).</p>
                    <a href={`/book/${activeMeta.slug}`}>Open {activeMeta.title} directly in the book →</a>
                  </div>
                ) : activeLesson ? (
                  <>
                    <div className="lessonprose" data-book-text="">
                      {activeLesson.blocks.map((b, i) => {
                        if (b.kind === 'heading') {
                          return b.level === 2 ? (
                            <h3 key={i} id={b.id}>{renderRichInline(b.text, activeLesson.notes, activeLesson.id)}</h3>
                          ) : (
                            <h4 key={i} id={b.id} className="lessonsubheading">
                              {renderRichInline(b.text, activeLesson.notes, activeLesson.id)}
                            </h4>
                          );
                        }
                        if (b.kind === 'epigraph') {
                          return (
                            <blockquote key={i}>
                              {renderRichInline(b.text, activeLesson.notes, activeLesson.id)}
                            </blockquote>
                          );
                        }
                        if (b.kind === 'code') {
                          return (
                            <pre key={i}><code>{b.text}</code></pre>
                          );
                        }
                        if (b.kind === 'table') {
                          return (
                            <div key={i} className="lessontablewrap">
                              <table className="lessontable">
                                <thead>
                                  <tr>
                                    {b.head.map((cell, ci) => (
                                      <th key={ci} scope="col">
                                        {renderRichInline(cell, activeLesson.notes, activeLesson.id)}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {b.rows.map((row, ri) => (
                                    <tr key={ri}>
                                      {row.map((cell, ci) => (
                                        <td key={ci}>
                                          {renderRichInline(cell, activeLesson.notes, activeLesson.id)}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          );
                        }
                        if (b.kind === 'list') {
                          return b.ordered ? (
                            <ol key={i} className="lessonlist-block">
                              {b.items.map((item, ii) => (
                                <li key={ii}>{renderRichInline(item, activeLesson.notes, activeLesson.id)}</li>
                              ))}
                            </ol>
                          ) : (
                            <ul key={i} className="lessonlist-block">
                              {b.items.map((item, ii) => (
                                <li key={ii}>{renderRichInline(item, activeLesson.notes, activeLesson.id)}</li>
                              ))}
                            </ul>
                          );
                        }
                        if (b.kind === 'diagram') {
                          return b.src ? (
                            <figure key={i} className="lessondiagram">
                              <img
                                src={b.src}
                                width={b.width}
                                height={b.height}
                                alt={`Diagram from ${activeLesson.title}`}
                                loading="lazy"
                                decoding="async"
                              />
                            </figure>
                          ) : (
                            <div key={i} className="lessonsource">
                              A diagram stands here in the book; it is redrawn at the book&apos;s next build.
                            </div>
                          );
                        }
                        return (
                          <p key={i}>{renderRichInline(b.text, activeLesson.notes, activeLesson.id)}</p>
                        );
                      })}
                    </div>

                    {activeLesson.notes.length ? (
                      <section className="lessonnotes" aria-label="Quentin Luck's notes" data-book-text="">
                        <h3>Quentin Luck&apos;s notes</h3>
                        <ol>
                          {activeLesson.notes.map((n) => (
                            <li key={n.id} id={`${activeLesson.id}-note-${n.n}`}>
                              {n.body.map((para, i) => (
                                <span key={i} className="lessonnotepara">
                                  {renderRichInline(para, activeLesson.notes, activeLesson.id)}
                                </span>
                              ))}{' '}
                              <a
                                href={`#${activeLesson.id}-mark-${n.n}`}
                                aria-label={`back to the text at note ${n.n}`}
                              >
                                ↩
                              </a>
                            </li>
                          ))}
                        </ol>
                      </section>
                    ) : null}
                  </>
                ) : null}

                <div className="lessonacts">
                  {at > 0 ? (
                    <button
                      type="button"
                      className="training-ghost"
                      onClick={() => selectChapter(lessonIndex[at - 1].slug, false)}
                    >
                      ← previous
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    className={read.has(activeMeta.slug) ? 'training-ghost lessonread on' : 'training-ghost lessonread'}
                    onClick={() => markRead(activeMeta.slug)}
                    aria-pressed={read.has(activeMeta.slug)}
                  >
                    {read.has(activeMeta.slug) ? '✓ read' : 'mark read'}
                  </button>
                  {at < lessonIndex.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        markRead(activeMeta.slug);
                        selectChapter(lessonIndex[at + 1].slug, false);
                      }}
                    >
                      next →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        markRead(activeMeta.slug);
                        setTab('questions');
                      }}
                    >
                      to the questions →
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p>No book chapters were loaded.</p>
            )}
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
                The open Factory surfaces them. <b>Ned Kelly 100M</b> publishes its Charter v20 hull specification,
                visual checkpoint journey, and Ten-Lantern release gate; the personas and discoveries pages document the
                trait directions models think along; the browser MCP test bench lets you probe tool-calling live; and
                the leaderboard keeps neutral harness readings in public so claims can be checked, disputed, and
                reproduced.
              </p>
              <ul className="naturedoors">
                <li>
                  <a href="/models/ned-kelly">Ned Kelly 100M</a>{' '}
                  <span>hull architecture, Charter v20 live status, checkpoint journey, and Ten-Lantern release gate</span>
                </li>
                <li>
                  <a href="/library/discoveries/personas">The personas &amp; discoveries</a>{' '}
                  <span>trait directions and interpretability notes</span>
                </li>
                <li>
                  <a href="/settings/mcp/test">The MCP test bench</a>{' '}
                  <span>test Ned Kelly 100M live in the browser against real MCP servers</span>
                </li>
                <li>
                  <a href="/models/ned-kelly/leaderboard">The leaderboard</a>{' '}
                  <span>neutral harness readings and Harbour Bouts</span>
                </li>
              </ul>
              <div className="newhereacts">
                <a className={btnCls('default')} href="/models/ned-kelly">Open Ned Kelly 100M</a>
                <a className={btnCls('outline')} href="/settings/mcp/test">Try the MCP test bench</a>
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
              ...s.paras.map((p, pi) => <p key={`p${si}-${pi}`}>{inlineLinked(p, '/new-here/training/heads')}</p>),
            ])}
            <p className="s" style={{ margin: '10px 0 18px' }}>
              See every head species measured live across Sub-400M and Sub-1B models in the{' '}
              <a className="fleetlb-eval-link" href="/leaderboard/evals/heads-v2">
                31-Species Mechanistic Head Census Eval Guide →
              </a>
            </p>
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
                  {src.href ? (
                    <a href={src.href} target="_blank" rel="noopener noreferrer">
                      {src.label}
                    </a>
                  ) : (
                    src.label
                  )}
                </li>
              ))}
            </ol>
            <div className="lessonacts">
              <div className="headsactlinks">
                <button
                  type="button"
                  className="training-ghost"
                  onClick={() => selectChapter('circuits', true)}
                >
                  Open Chapter 10: Circuits →
                </button>
                <a className="training-ghost headslink" href="/library/discoveries">
                  Explore Discoveries →
                </a>
              </div>
              <button type="button" onClick={() => setTab('questions')}>to the questions →</button>
            </div>
          </article>
        </section>
      ) : null}

      {tab === 'questions' ? (
        <section className="questionspanel">
          <div className="qmodebar panel" role="tablist" aria-label="Question sets">
            <button
              type="button"
              role="tab"
              aria-selected={questionMode === 'core'}
              className={questionMode === 'core' ? 'qmodebtn on' : 'qmodebtn'}
              onClick={() => setQuestionMode('core')}
            >
              Core Certification <span className="note">{coreQuestions.length} questions · {CORE_PASS_MARK} to pass</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={questionMode === 'part'}
              className={questionMode === 'part' ? 'qmodebtn on' : 'qmodebtn'}
              onClick={() => setQuestionMode('part')}
            >
              By Part <span className="note">all {allQuestions.length} book questions</span>
            </button>
          </div>

          {questionMode === 'core' ? (
            <>
              <div className="passport panel">
                <h2>
                  The passport <span className="note">two fields, and one of them may be &ldquo;none&rdquo;</span>
                </h2>
                <p>
                  Fifteen representative questions — three from each of Parts I–V of <i>Nothing Up My Sleeve</i>.
                  Score {CORE_PASS_MARK} of {coreQuestions.length} to certify your passport and unlock Factory compute
                  requests. Your name is optional.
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

              {coreQuestions.map((q) => (
                <fieldset className="qitem panel" key={q.id}>
                  <legend>
                    {q.label}{' '}
                    <span className="note">
                      Part {partForNumber(q.part)?.numeral ?? q.part} · {q.from}
                    </span>
                  </legend>
                  <p>{q.prompt}</p>
                  <div className="qopts">
                    {q.options.map((option, i) => (
                      <label
                        key={i}
                        className={
                          coreResult
                            ? i === q.answer
                              ? 'qopt right'
                              : answers[q.id] === i
                                ? 'qopt wrong'
                                : 'qopt'
                            : 'qopt'
                        }
                      >
                        <input
                          type="radio"
                          name={`core-${q.id}`}
                          checked={answers[q.id] === i}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: i }))}
                          disabled={!!coreResult}
                        />
                        <span>{option}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}

              <div className="qsubmit">
                <button type="button" onClick={submitCore} disabled={!canSubmitCore || !!coreResult}>
                  {coreResult ? 'answered' : `check the answers (${coreAnswered}/${coreQuestions.length})`}
                </button>
                {!canSubmitCore && !coreResult ? (
                  <span className="qwhy">
                    {place.length === 0 ? 'say where you are, or say none · ' : ''}
                    {coreAnswered < coreQuestions.length
                      ? `${coreQuestions.length - coreAnswered} questions still open`
                      : ''}
                  </span>
                ) : null}
              </div>

              {coreResult ? (
                <div className={coreResult.passed ? 'verdict pass' : 'verdict fail'}>
                  <b>
                    {coreResult.score} of {coreResult.total}
                  </b>
                  <span>
                    {coreResult.passed
                      ? ` — passed (${CORE_PASS_MARK} needed). Your passport is certified and compute requests are open.`
                      : ` — ${CORE_PASS_MARK} needed. Re-read the chapter beside any missed question and try again.`}
                  </span>
                  {coreResult.passed ? (
                    <button type="button" className="verdictgo" onClick={() => setTab('building')}>
                      to Building →
                    </button>
                  ) : (
                    <button type="button" className="verdictgo" onClick={resetCore}>
                      try again
                    </button>
                  )}
                </div>
              ) : null}
            </>
          ) : (
            <>
              <div className="qpartpills" role="tablist" aria-label="Filter questions by part">
                {PARTS.map((p) => {
                  const count = allQuestions.filter((q) => q.part === p.n).length;
                  const active = selectedQuestionPart === p.n;
                  return (
                    <button
                      key={p.n}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={active ? 'qpartpill on' : 'qpartpill'}
                      onClick={() => setSelectedQuestionPart(p.n)}
                    >
                      Part {p.numeral} <span className="note">{count}</span>
                    </button>
                  );
                })}
              </div>

              {chapterGroupsForPart.map((grp) => (
                <section key={grp.slug} className="qgroup">
                  <header className="qgrouphead">
                    <h3>
                      Chapter {grp.chapter} · {grp.title}
                    </h3>
                    <button
                      type="button"
                      className="lessonsourcebtn"
                      onClick={() => selectChapter(grp.slug, true)}
                    >
                      Read chapter →
                    </button>
                  </header>
                  {grp.questions.map((q) => {
                    const checked = partResults[selectedQuestionPart];
                    return (
                      <fieldset className="qitem panel" key={q.id}>
                        <legend>{q.label}</legend>
                        <p>{q.prompt}</p>
                        <div className="qopts">
                          {q.options.map((option, i) => (
                            <label
                              key={i}
                              className={
                                checked
                                  ? i === q.answer
                                    ? 'qopt right'
                                    : answers[q.id] === i
                                      ? 'qopt wrong'
                                      : 'qopt'
                                  : 'qopt'
                              }
                            >
                              <input
                                type="radio"
                                name={`part-${q.id}`}
                                checked={answers[q.id] === i}
                                onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: i }))}
                                disabled={!!checked}
                              />
                              <span>{option}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    );
                  })}
                </section>
              ))}

              <div className="qsubmit">
                <button
                  type="button"
                  onClick={() => submitPart(selectedQuestionPart)}
                  disabled={!!partResults[selectedQuestionPart] || partAnswered === 0}
                >
                  {partResults[selectedQuestionPart]
                    ? 'checked'
                    : `check Part ${partForNumber(selectedQuestionPart)?.numeral ?? selectedQuestionPart} (${partAnswered}/${partQuestions.length})`}
                </button>
                {partResults[selectedQuestionPart] ? (
                  <button
                    type="button"
                    className="training-ghost"
                    onClick={() => resetPart(selectedQuestionPart)}
                  >
                    reset Part {partForNumber(selectedQuestionPart)?.numeral ?? selectedQuestionPart}
                  </button>
                ) : null}
              </div>

              {partResults[selectedQuestionPart] ? (
                <div className="verdict pass">
                  <b>
                    {partResults[selectedQuestionPart].score} of {partResults[selectedQuestionPart].total}
                  </b>
                  <span>
                    {' '}
                    on Part {partForNumber(selectedQuestionPart)?.numeral ?? selectedQuestionPart}. Highlighted answers
                    show the book&apos;s key.
                  </span>
                </div>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {tab === 'project' ? (
        <TrainingProject
          projects={allProjects}
          activePart={selectedProjectPart}
          onSelectPart={setSelectedProjectPart}
          onSaved={setProjectSaved}
          onSubmitted={() => setProjectSubmitted(true)}
        />
      ) : null}

      {tab === 'building' ? (
        <section className="building">
          <p className="buildinglead">
            The Apache-2.0 Factory is open to everyone — no certificate required to run locally or probe Ned Kelly
            100M in the browser. Start at any rung below, or certify your passport in{' '}
            <button type="button" className="verdictgo" onClick={() => setTab('questions')}>Questions</button>{' '}
            to request sovereign Factory compute.
          </p>

          <div className="buildinggrid">
            <article className="buildingcard panel">
              <span className="smallcaps">Rung 1 · Zero install</span>
              <h3>Try Ned Kelly 100M in your browser</h3>
              <p>
                Run the WebGPU Q4 runtime against real MCP servers, or inspect{' '}
                <a href="/models/ned-kelly">Ned Kelly 100M&apos;s Charter v20 spec</a>, bake-off,{' '}
                <a href="/models/ned-kelly/checkpoints">checkpoint journey</a>, and{' '}
                <a href="/models/ned-kelly/testing">42 testing standards</a> (plus{' '}
                <a href="/leaderboard/evals">21 eval methodology guides</a>).
              </p>
              <div className="buildinglinks">
                <a className={btnCls('default')} href="/try">Try Ned Kelly live</a>
                <a className={btnCls('outline')} href="/settings/mcp/test">Open MCP test bench</a>
                <a className={btnCls('outline')} href="/models/ned-kelly">Ned Kelly 100M spec</a>
              </div>
            </article>

            <article className="buildingcard panel">
              <span className="smallcaps">Rung 2 · Local ($0)</span>
              <h3>Run the open-source Factory locally</h3>
              <p>
                Train and evaluate on Apple Silicon (MLX), Windows/Linux (CUDA), or SSH via <code>nothingup-tui</code>.
                <a href="/licensing">Apache-2.0</a> code lives at{' '}
                <a href="https://github.com/Nothing-up" target="_blank" rel="noopener noreferrer">
                  github.com/Nothing-up
                </a>.
              </p>
              <pre className="training-cmd">curl -fsSL https://nothingup.org/install.sh | sh</pre>
              <div className="buildinglinks">
                <a className={btnCls('outline')} href="/factory/local">Open Local Factory →</a>
              </div>
            </article>

            <article className="buildingcard panel">
              <span className="smallcaps">Rung 3 · 100M–7B</span>
              <h3>Train from scratch or fine-tune</h3>
              <p>
                Use <a href="/factory/scratch#screen">Screen First bake-offs</a> to pick hulls and mixes, fine-tune checkpoints locally or hosted, and source
                licence-audited corpora from the <a href="/library">Library’s wings</a>.
              </p>
              <div className="buildinglinks">
                <a className={btnCls('outline')} href="/factory/scratch">Train from scratch →</a>
                <a className={btnCls('outline')} href="/factory/finetune">Fine-tune →</a>
                <a className={btnCls('outline')} href="/library">Library wings →</a>
              </div>
            </article>

            <article className="buildingcard panel">
              <span className="smallcaps">Rung 4 · Sovereign GPU</span>
              <h3>Cohort 1 &amp; University Compute Grants</h3>
              <p>
                Student founders and university labs receive A$500/mo in sovereign GPU credits at 0% equity, plus
                45-minute zero-install course workshops.
              </p>
              <div className="buildinglinks">
                <a className={btnCls('outline')} href="/universities">Australian Universities →</a>
                <a className={btnCls('outline')} href="/partners/compute">Compute partners →</a>
              </div>
            </article>
          </div>

          {pass?.passed ? (
            <section className="ask panel" id="the-compute">
              <h2>
                Request Factory compute <span className="note">certified passport unlocked</span>
              </h2>
              <p>
                Local runs top out where your own hardware tops out. Request a run on the Factory&apos;s sovereign GPU
                ladder — <b>100m</b>, <b>300m</b>, <b>1B</b>, <b>3B</b>, or <b>7B</b> — and give a reason a person can
                read.
              </p>
              <div className="askgrid">
                <label className="trainer-field">
                  <span>size</span>
                  <Select
                    value={askSize}
                    onChange={(e) => setAskSize(e.target.value)}
                    disabled={askState === 'sending' || askState === 'sent'}
                  >
                    {COMPUTE_SIZES.map((v) => (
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
              <h2>
                Certify your passport &amp; request Factory compute{' '}
                <span className="note">{CORE_PASS_MARK} of {coreQuestions.length}</span>
              </h2>
              <p>
                Local runs in <a href="/factory">The Factory</a> and the browser MCP test bench are open to everyone.
                Pass the {coreQuestions.length}-question Core Certification check to certify your passport and unlock
                sovereign compute requests (100m–7B).
              </p>
              <p>
                {ready && pass && !pass.passed
                  ? `Your last attempt was ${pass.score} of ${pass.total}. `
                  : ''}
                Read any chapter from the Course Map, then take Core Certification whenever you&apos;re ready.
              </p>
              <button type="button" onClick={() => { setQuestionMode('core'); setTab('questions'); }}>
                to Core Certification →
              </button>
            </section>
          )}
        </section>
      ) : null}
    </div>
  );
}

export default withErrorBoundary(Training, 'Training');
