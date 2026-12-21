import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Training from '@/components/islands/Training';
import type { Lesson, LessonMeta } from '@/lib/bookLesson';

function makeMeta(overrides: Partial<LessonMeta> & { slug: string; chapter: number; part: number; title: string }): LessonMeta {
  const partRomanMap: Record<number, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' };
  return {
    id: `book-${overrides.slug}`,
    partRoman: partRomanMap[overrides.part] ?? 'I',
    partTitle: `Part ${overrides.part}`,
    file: `0${overrides.part}-part/${String(overrides.chapter).padStart(2, '0')}-${overrides.slug}.md`,
    questions: [],
    ...overrides,
  };
}

function makeQuestions(slug: string, count = 3) {
  return Array.from({ length: count }, (_, i) => ({
    id: `book-${slug}-q${i + 1}`,
    prompt: `Question ${i + 1} for ${slug}?`,
    options: ['Alpha', 'Beta', 'Gamma'],
    answer: 0,
  }));
}

const TEST_INDEX: LessonMeta[] = [
  makeMeta({ slug: 'who-owned-the-fire', chapter: 1, part: 1, title: 'Who Owned the Fire' }),
  makeMeta({ slug: 'the-guessing-machine', chapter: 2, part: 1, title: 'The Guessing Machine', questions: makeQuestions('the-guessing-machine', 3) }),
  makeMeta({ slug: 'circuits', chapter: 10, part: 2, title: 'Circuits', questions: makeQuestions('circuits', 3) }),
  makeMeta({ slug: 'the-passport', chapter: 14, part: 3, title: 'The Passport', questions: makeQuestions('the-passport', 3) }),
  makeMeta({ slug: 'reading-the-traits', chapter: 22, part: 4, title: 'Reading the Traits', questions: makeQuestions('reading-the-traits', 3) }),
  makeMeta({ slug: 'three-things-and-four-rules', chapter: 27, part: 5, title: 'Three Things and Four Rules', questions: makeQuestions('three-things-and-four-rules', 3) }),
  makeMeta({ slug: 'the-method', chapter: 3, part: 1, title: 'The Method', questions: makeQuestions('the-method', 3) }),
];

const INITIAL_LESSON: Lesson = {
  ...TEST_INDEX[1],
  blocks: [
    { kind: 'para', text: 'Opening prose with a [link](/book) and a [figure caption](peek:plate-1) and a note[^n1].' },
    { kind: 'diagram', src: '/book/diagrams/d-6378f6971dae.png', width: 782, height: 2098 },
  ],
  notes: [{ id: 'n1', n: 1, body: ['Luck footnote body.'] }],
};

const FETCHED_CIRCUITS: Lesson = {
  ...TEST_INDEX[2],
  blocks: [
    { kind: 'heading', level: 2, id: 'attention-heads', text: 'Attention Heads' },
    { kind: 'table', head: ['Head', 'Role'], rows: [['Induction', 'Copies tokens']] },
    { kind: 'list', ordered: false, items: ['Previous-token head', 'Induction head'] },
  ],
  notes: [],
};

describe('Training island', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/new-here/training/learning');
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/lessons/circuits.json')) {
          return new Response(JSON.stringify(FETCHED_CIRCUITS), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        return new Response(JSON.stringify({ ...INITIAL_LESSON, slug: 'other' }), { status: 200 });
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the initial lesson with intrinsic diagram dimensions, peek caption, and no empty hrefs', () => {
    const { container } = render(<Training act="learning" lessonIndex={TEST_INDEX} initialLesson={INITIAL_LESSON} />);

    expect(screen.getByRole('heading', { name: /The Guessing Machine/i })).toBeTruthy();
    expect(screen.getByText('figure caption')).toBeTruthy();
    const img = container.querySelector('.lessondiagram img');
    expect(img?.getAttribute('width')).toBe('782');
    expect(img?.getAttribute('height')).toBe('2098');

    const emptyHrefs = [...container.querySelectorAll('a')].filter((a) => a.getAttribute('href') === '');
    expect(emptyHrefs).toHaveLength(0);
  });

  it('switches chapters via Course Map, fetches JSON, and renders tables and lists', async () => {
    const { container } = render(<Training act="learning" lessonIndex={TEST_INDEX} initialLesson={INITIAL_LESSON} />);
    const circuitsExt = container.querySelector('a[href="/book/circuits"]');
    expect(circuitsExt).toBeTruthy();

    // Open Course Map and click Circuits
    const mapSummary = screen.getByText('The course map');
    fireEvent.click(mapSummary);
    fireEvent.click(screen.getByRole('button', { name: /^Circuits$/ }));

    await waitFor(() => {
      expect(screen.getByText('Attention Heads')).toBeTruthy();
    });
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByText('Induction')).toBeTruthy();
    expect(screen.getByText('Previous-token head')).toBeTruthy();
  });

  it('supports Core Certification (15 Q) and By Part question modes', () => {
    const { container } = render(<Training act="questions" lessonIndex={TEST_INDEX} initialLesson={INITIAL_LESSON} />);

    expect(screen.getByText(/Core Certification/)).toBeTruthy();
    expect(screen.getByText(/15 questions · 11 to pass/)).toBeTruthy();
    expect(container.querySelectorAll('fieldset.qitem')).toHaveLength(15);

    fireEvent.click(screen.getByRole('tab', { name: /By Part/i }));
    expect(screen.getByRole('tab', { name: /^Part I\s+6$/i })).toBeTruthy();
    // Part I in TEST_INDEX has The Guessing Machine (3) + The Method (3) = 6 questions
    expect(container.querySelectorAll('fieldset.qitem')).toHaveLength(6);
  });

  it('switches across all 5 Part projects in Project act and defaults to Canary Lab', () => {
    render(<Training act="project" lessonIndex={TEST_INDEX} initialLesson={INITIAL_LESSON} />);

    expect(screen.getByRole('heading', { name: /The Canary Lab/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /Part V/i }));
    expect(screen.getByRole('heading', { name: /The Safety Case/i })).toBeTruthy();
    expect(screen.getAllByText(/OpenShell/i).length).toBeGreaterThanOrEqual(1);
  });

  it('contains zero retired /ships/400k or /foreign/qwen3-4b#heads links across Nature, Heads, and Building', () => {
    const { container, rerender } = render(<Training act="nature" lessonIndex={TEST_INDEX} initialLesson={INITIAL_LESSON} />);
    expect(container.querySelector('a[href*="/ships/400k"]')).toBeNull();
    expect(container.querySelector('a[href*="/foreign/qwen3-4b"]')).toBeNull();
    expect(container.querySelector('a[href="/factory/models/ned-kelly"]')).toBeTruthy();
    expect(container.querySelector('a[href="/settings/mcp/test"]')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /^Heads$/ }));
    expect(container.querySelector('a[href*="/foreign/qwen3-4b"]')).toBeNull();
    expect(container.querySelector('a[href="https://arxiv.org/abs/2310.15916"]')).toBeTruthy();
    expect(container.querySelector('a[href="/library/discoveries"]')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /^Building$/ }));
    expect(container.querySelector('a[href="/factory/scratch"]')).toBeTruthy();
    expect(container.querySelector('a[href="/factory/finetune"]')).toBeTruthy();
    expect(container.querySelector('a[href="/universities"]')).toBeTruthy();
    expect(container.textContent).not.toMatch(/\b70m\b|\b0\.5B\b/i);

    rerender(<Training act="building" lessonIndex={TEST_INDEX} initialLesson={INITIAL_LESSON} />);
    expect(container.querySelector('a[href="/library/wings"]')).toBeTruthy();
  });
});
