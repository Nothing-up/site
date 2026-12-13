// RichText parser & whitelist security tests: fenced code blocks (complete and streaming), safe links vs XSS payloads,
// heading hierarchy (#..####), blockquotes (>), and inline backtick tag shielding. `node --test 'tests/public/richtext.test.ts'`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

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

import type { El } from '../../src/lib/richtextParse.ts';

const { foldMarkdown, splitCodeFences, tokenize, unshield } = await import('../../src/lib/richtextParse.ts');

test('fenced code blocks keep blank lines, # comments, * operators, and unclosed streaming fences intact', () => {
  const md = [
    'Here is Python:',
    '',
    '```python',
    'def calc(a, b):',
    '    # multiply values',
    '    x = a * b',
    '',
    '    return x ** 2',
    '```',
  ].join('\n');

  const segs = splitCodeFences(md);
  assert.equal(segs.length, 2);
  assert.deepEqual(segs[1], {
    kind: 'code',
    lang: 'python',
    code: 'def calc(a, b):\n    # multiply values\n    x = a * b\n\n    return x ** 2',
  });

  // Unclosed fence mid-stream still extracts as a single code block
  const streaming = splitCodeFences('Intro\n```ts\nconst x = 1;\n// streaming');
  assert.equal(streaming.length, 2);
  assert.deepEqual(streaming[1], { kind: 'code', lang: 'ts', code: 'const x = 1;\n// streaming' });
});

test('inline backticks preserve angle-bracket tags like <think> and <tool_call> through tokenize', () => {
  const folded = foldMarkdown('Models emit `<think>` and `<tool_call>` tokens.');
  const tree = tokenize(folded);
  const codeTags = tree.filter((n): n is El => typeof n !== 'string' && n.tag === 'code');
  assert.equal(codeTags.length, 2);
  assert.equal(unshield(String(codeTags[0].kids[0])), '<think>');
  assert.equal(unshield(String(codeTags[1].kids[0])), '<tool_call>');
});

test('markdown links and HTML links pass through safeHref while javascript: and onclick are stripped', () => {
  const folded = foldMarkdown('Open [the Leaderboard](/leaderboard) or [Nothing Up](https://nothingup.org).');
  const tree = tokenize(folded);
  const links = tree.filter((n): n is El => typeof n !== 'string' && n.tag === 'a');
  assert.equal(links.length, 2);
  assert.equal(links[0].href, '/leaderboard');
  assert.equal(links[1].href, 'https://nothingup.org');

  const unsafeFolded = foldMarkdown(
    'Bad [click](javascript:alert(1)) and <a href="javascript:evil()" onclick="evil()">link</a> <script>evil()</script>',
  );
  const unsafeTree = tokenize(unsafeFolded);
  const serialized = JSON.stringify(unsafeTree);
  assert.doesNotMatch(serialized, /"href":"javascript:/i);
  assert.doesNotMatch(serialized, /onclick/i);
  assert.doesNotMatch(serialized, /"tag":"script"/i);
});

test('headings map #..#### to distinct levels h1..h4 and > lines fold into blockquotes', () => {
  assert.equal(foldMarkdown('# Top'), '<h1>Top</h1>');
  assert.equal(foldMarkdown('## Second'), '<h2>Second</h2>');
  assert.equal(foldMarkdown('### Third'), '<h3>Third</h3>');
  assert.equal(foldMarkdown('#### Fourth'), '<h4>Fourth</h4>');

  const q = foldMarkdown('> Quoted line one\n> Quoted line two');
  assert.equal(q, '<blockquote>Quoted line one\nQuoted line two</blockquote>');
});
