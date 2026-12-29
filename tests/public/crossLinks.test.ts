// Contract tests for site-wide internal cross-linking:
// verifies pressLinks route/entity linking, zero retired /labs/<key> or /models/ned-kelly/giants
// references in active source files, and canonical evalHrefForAnyKey alias resolution.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { splitLinkedText } from '../../src/lib/pressLinks.ts';
import { evalHrefForAnyKey } from '../../src/lib/evalCatalog.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string): string => readFileSync(resolve(root, rel), 'utf8');

test('splitLinkedText turns literal internal routes and canonical evals into safe links without self-linking', () => {
  const segs = splitLinkedText(
    'See /models/ned-kelly/leaderboard and /factory/local for FORTRESS, When2Call, and Ned Kelly 100M results.',
    '/press/models',
  );
  const hrefs = segs.filter((s) => s.href).map((s) => s.href);
  assert.ok(hrefs.includes('/models/ned-kelly/leaderboard'));
  assert.ok(hrefs.includes('/factory/local'));
  assert.ok(hrefs.includes('/leaderboard/evals/safety-korpman#aa-fortress'));
  assert.ok(hrefs.includes('/leaderboard/evals/when2call#when2call'));
  assert.ok(hrefs.includes('/models/ned-kelly'));

  const selfSegs = splitLinkedText('Read /press/models and Ned Kelly 100M.', '/press/models');
  assert.equal(selfSegs.some((s) => s.href === '/press/models'), false);
});

test('evalHrefForAnyKey resolves underscore checkpoint keys and canonical aliases', () => {
  assert.equal(evalHrefForAnyKey('bfcl_v4'), '/leaderboard/evals/bfcl-v4#bfcl-v4');
  assert.equal(evalHrefForAnyKey('gsm8k'), '/leaderboard/evals/maths-reasoning#lm-eval-gsm8k');
  assert.equal(evalHrefForAnyKey('aa_fortress'), '/leaderboard/evals/safety-korpman#aa-fortress');
  assert.equal(evalHrefForAnyKey('arc_easy'), '/leaderboard/evals/maths-reasoning#arc-ai2-easy');
  assert.equal(evalHrefForAnyKey('ko-basin-separation'), '/leaderboard/evals/ko-geiping-dyads#ko-basin-separation');
  assert.equal(evalHrefForAnyKey('text_bpb'), null);
});

test('retired or broken internal links remain absent from RecordArticle, BoutChronicle, press-pack, and Field Manual', () => {
  assert.doesNotMatch(read('src/components/islands/RecordArticle.tsx'), /\/labs\/\$\{/);
  assert.doesNotMatch(read('src/components/islands/BoutChronicle.tsx'), /href="\/leaderboard#fight-card"/);
  assert.doesNotMatch(read('src/data/press-pack.json'), /"\/models\/ned-kelly\/giants"/);
  assert.doesNotMatch(read('src/data/field-notes/ned-kelly-100m-spec.html'), /href="\/models\/ned-kelly\/giants"/);
});
