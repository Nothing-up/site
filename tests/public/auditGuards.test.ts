// Automated regression guards for P3-B: stale copy, CSS dark variant, edition constant folding,
// acyclic module boundaries, and monolith line-count budgets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string): string => readFileSync(resolve(root, rel), 'utf8');

const TEXT_EXTS = new Set(['.astro', '.ts', '.tsx', '.js', '.mjs', '.cjs', '.json', '.md', '.css', '.html', '.txt', '.xml']);

function walkFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (TEXT_EXTS.has(extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

test('ned-kelly.astro and testing.astro contain no hardcoded 632,868 or step digit-stripping', () => {
  for (const rel of ['src/pages/models/ned-kelly.astro', 'src/pages/models/ned-kelly/testing.astro']) {
    const text = read(rel);
    assert.ok(!text.includes('632,868'), `${rel} must not contain stale 632,868`);
    assert.ok(!/entry\.run\.step[^;\n]*\.replace\(\/\\D\/g/.test(text), `${rel} must not strip non-digits from entry.run.step`);
    assert.ok(!/\.replace\(\/\\D\/g,\s*['"]['"]\)/.test(text), `${rel} must not use .replace(/\\D/g, '')`);
  }
});

test('src/ and public/press/ contain no stale dates, legacy names, typos, or unverified claims', () => {
  const forbidden = [
    '6 January 2027',
    '6 Jan 2027',
    '2027-01-06',
    'Hargrave 400M',
    'ends-of-inventionapp',
    'certified 9–0',
    "Justin's call",
    'Justin’s call',
    'Founder quota',
    'thorp-coordinator',
    'thorp-box.sif',
    'thorp-rocm.sif',
    'fleet.run_specs',
    'ghcr.io/nothing-up-my-sleeve',
    'Submit another inquiry',
    'Australian-flavored',
    'memorizing',
  ];
  const files = [
    ...walkFiles(resolve(root, 'src')),
    ...walkFiles(resolve(root, 'public/press')),
  ];
  const hits: string[] = [];
  for (const file of files) {
    const content = readFileSync(file, 'utf8');
    for (const term of forbidden) {
      if (content.includes(term)) {
        hits.push(`${file.slice(root.length + 1)}: found "${term}"`);
      }
    }
    const rel = file.slice(root.length + 1);
    for (const [idx, line] of content.split('\n').entries()) {
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) continue;
      if (/\bs4\.outside_readings\b|\bs5\.decisions\b/.test(line)) {
        hits.push(`${rel}:${idx + 1}: internal DB table leaked in rendered source`);
      }
    }
  }
  assert.deepEqual(hits, [], `Forbidden stale strings found:\n${hits.join('\n')}`);
});

test('Astro templates never use React className= attribute', () => {
  const astroFiles = walkFiles(resolve(root, 'src')).filter((f) => f.endsWith('.astro'));
  const hits: string[] = [];
  for (const file of astroFiles) {
    const lines = readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, idx) => {
      if (/\bclassName=/.test(line)) {
        hits.push(`${file.slice(root.length + 1)}:${idx + 1}`);
      }
    });
  }
  assert.deepEqual(hits, [], `Found className= in Astro template(s):\n${hits.join('\n')}`);
});

test('rendered UI copy and press pack drop parameter counts from Ostrom/Hargrave naming', () => {
  const linkMatchers = new Set(['src/lib/inline.tsx', 'src/lib/pressLinks.ts']);
  const files = [
    ...walkFiles(resolve(root, 'src')),
    ...walkFiles(resolve(root, 'public/press')),
  ];
  const hits: string[] = [];
  for (const file of files) {
    const rel = file.slice(root.length + 1);
    if (linkMatchers.has(rel)) continue;
    const lines = readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) return;
      if (/\b(?:Ostrom|Hargrave)\s+(?:333|384|400)M\b/.test(line)) {
        hits.push(`${rel}:${idx + 1}: ${trimmed.slice(0, 100)}`);
      }
    });
  }
  assert.deepEqual(hits, [], `Parameter-suffixed Ostrom/Hargrave name found in rendered copy:\n${hits.join('\n')}`);
});

test('src/styles/ui.css declares @custom-variant dark', () => {
  const css = read('src/styles/ui.css');
  assert.match(css, /@custom-variant\s+dark\b/, 'ui.css must declare @custom-variant dark for dark-only Tailwind utilities');
});

test('src/lib/edition.ts exports PUBLIC_EDITION = true directly (not wrapped in try/catch)', () => {
  const src = read('src/lib/edition.ts');
  assert.match(src, /export\s+const\s+PUBLIC_EDITION\s*=\s*true\b/, 'edition.ts must export PUBLIC_EDITION = true directly');
  assert.doesNotMatch(src, /\btry\s*\{/, 'edition.ts must not wrap PUBLIC_EDITION in try/catch');
});

test('module boundaries remain free of circular and lib->components inversions', () => {
  const importTargets = (rel: string): string[] => {
    const src = read(rel);
    const out: string[] = [];
    for (const m of src.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)) {
      out.push(m[1]);
    }
    return out;
  };

  for (const rel of [
    'src/lib/boutScoring.ts',
    'src/lib/chatCommands.ts',
    'src/lib/chatConsoleModel.ts',
    'src/lib/flagship/chat.ts',
  ]) {
    const targets = importTargets(rel);
    const bad = targets.filter((t) => /(?:^|\/)components\//.test(t));
    assert.deepEqual(bad, [], `${rel} must not import from components/: ${bad.join(', ')}`);
  }

  const compareTargets = importTargets('src/components/islands/LeaderboardCompare.tsx');
  assert.ok(!compareTargets.includes('./FleetLeaderboard'), 'LeaderboardCompare.tsx must not import ./FleetLeaderboard');

  const extraGiantsTargets = importTargets('src/data/ostrom-extra-giants.ts');
  assert.ok(!extraGiantsTargets.includes('./all-giants'), 'ostrom-extra-giants.ts must not import ./all-giants');

  const manifestTargets = importTargets('src/lib/bookManifest.ts');
  assert.ok(!manifestTargets.some((t) => /bookLesson|bookChapter/.test(t)), 'bookManifest.ts must not import bookLesson or bookChapter');

  const chapterTargets = importTargets('src/lib/bookChapter.ts');
  assert.ok(!chapterTargets.some((t) => /bookLesson|bookManifest/.test(t)), 'bookChapter.ts must not import bookLesson or bookManifest');
});

test('src/pages/models/ostrom.astro stays under 600 lines', () => {
  const lines = read('src/pages/models/ostrom.astro').split('\n').length;
  assert.ok(lines < 600, `ostrom.astro has ${lines} lines (must stay under 600 lines)`);
});
