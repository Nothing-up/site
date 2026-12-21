import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { register } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Resolve extensionless relative `.ts` imports used by `src/lib/*` under Node's built-in type-stripping test runner.
register(
  'data:text/javascript,' +
    encodeURIComponent(`
      import { existsSync } from 'node:fs';
      import { fileURLToPath } from 'node:url';
      export async function resolve(spec, ctx, next) {
        if ((spec.startsWith('./') || spec.startsWith('../')) && !/\\.[a-z]+$/i.test(spec)) {
          const tsUrl = new URL(spec + '.ts', ctx.parentURL);
          if (existsSync(fileURLToPath(tsUrl))) return { url: tsUrl.href, shortCircuit: true };
        }
        return next(spec, ctx);
      }
    `),
);

const { loadLessonBySlug, loadLessonIndex } = await import('../../src/lib/bookLesson.ts');
const { CHAPTERS, CORE_CERT_SLUGS, CORE_PASS_MARK, PARTS } = await import('../../src/data/curriculum.ts');
const { HEADS_SOURCES } = await import('../../src/data/heads.ts');

const frontend = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

test('all 31 numbered book chapters parse cleanly via loadLessonIndex and loadLessonBySlug', () => {
  const index = loadLessonIndex();
  assert.equal(index.length, 31, `expected 31 chapters, got ${index.length}`);
  assert.equal(CHAPTERS.length, 31, `expected 31 curriculum chapters, got ${CHAPTERS.length}`);

  const indexSlugs = index.map((m) => m.slug);
  const currSlugs = CHAPTERS.map((c) => c.slug);
  assert.deepEqual(currSlugs, indexSlugs, 'curriculum.ts chapter slugs must match @nothingup/book v39 in order');

  for (const meta of index) {
    assert.ok(!meta.file.includes('/00-'), `expected 00-* intro file excluded: ${meta.file}`);
    assert.ok(meta.part >= 1 && meta.part <= 5, `invalid part number for ${meta.slug}: ${meta.part}`);
    const full = loadLessonBySlug(meta.slug);
    assert.ok(full, `loadLessonBySlug returned null for ${meta.slug}`);
    assert.equal(full.slug, meta.slug);
    assert.ok(full.blocks.length > 0, `chapter ${meta.slug} has no blocks`);
  }
});

test('all 16 diagram blocks resolve to existing PNGs with positive intrinsic dimensions', () => {
  const index = loadLessonIndex();
  let diagramCount = 0;
  for (const meta of index) {
    const full = loadLessonBySlug(meta.slug);
    assert.ok(full);
    for (const block of full.blocks) {
      if (block.kind !== 'diagram') continue;
      diagramCount++;
      assert.ok(block.src, `diagram in ${meta.slug} has null src`);
      assert.ok(
        existsSync(resolve(frontend, 'public', block.src.replace(/^\//, ''))),
        `diagram PNG missing on disk: ${block.src}`,
      );
      assert.ok(typeof block.width === 'number' && block.width > 0, `missing width on ${block.src}`);
      assert.ok(typeof block.height === 'number' && block.height > 0, `missing height on ${block.src}`);
    }
  }
  assert.equal(diagramCount, 16, `expected 16 diagrams across the 31 chapters, got ${diagramCount}`);
});

test('all 69 check questions parse validly and CORE_CERT_SLUGS yields 15 questions (3 per Part)', () => {
  const index = loadLessonIndex();
  const allQuestions = index.flatMap((m) => m.questions.map((q) => ({ ...q, slug: m.slug, part: m.part })));
  assert.equal(allQuestions.length, 69, `expected 69 total questions, got ${allQuestions.length}`);

  for (const q of allQuestions) {
    assert.ok(q.options.length >= 2, `question ${q.id} has fewer than 2 options`);
    assert.ok(q.answer >= 0 && q.answer < q.options.length, `question ${q.id} has invalid answer index ${q.answer}`);
  }

  assert.equal(CORE_CERT_SLUGS.length, 5, 'CORE_CERT_SLUGS must pick one chapter per Part');
  const coreByPart = new Map<number, number>();
  let coreTotal = 0;
  for (const slug of CORE_CERT_SLUGS) {
    const meta = index.find((m) => m.slug === slug);
    assert.ok(meta, `CORE_CERT_SLUGS entry missing from book: ${slug}`);
    assert.equal(meta.questions.length, 3, `core cert chapter ${slug} should have 3 questions`);
    coreByPart.set(meta.part, (coreByPart.get(meta.part) ?? 0) + meta.questions.length);
    coreTotal += meta.questions.length;
  }
  assert.equal(coreTotal, 15, `expected 15 core cert questions, got ${coreTotal}`);
  assert.equal(CORE_PASS_MARK, 11);
  for (let p = 1; p <= 5; p++) {
    assert.equal(coreByPart.get(p), 3, `Part ${p} should contribute 3 core certification questions`);
  }
});

test('curriculum.ts has no retired model references and Authority #5 in heads.ts is linked', () => {
  const text = readFileSync(resolve(frontend, 'src/data/curriculum.ts'), 'utf8');
  assert.equal(/\b(300k|400k|7M|9m|50m|70m)\b/.test(text), false, 'curriculum.ts contains retired model size');
  assert.equal(PARTS.length, 5);
  assert.equal(PARTS.filter((p) => p.project.open).length, 1);
  assert.equal(PARTS.find((p) => p.project.open)?.project.id, 'canary-lab');

  const hendel = HEADS_SOURCES.find((s) => s.label.includes('Hendel'));
  assert.ok(hendel?.href, 'Authority #5 (Hendel et al.) should have an arXiv link');
  assert.equal(hendel.href, 'https://arxiv.org/abs/2310.15916');
});
