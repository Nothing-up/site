// The reader's blocks (src/lib/readingBlocks.ts, 11 December): an arXiv paper kept as its LaTeX is set for reading,
// a packed volume's pieces come apart, and a plain book reads as it did. `node --test 'tests/public/*.test.ts'`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readingBlocks, looksLikeTex } from '../../src/lib/readingBlocks.ts';

// the opening of the volume in Justin's screenshot (vrob-axnc-0001), as the register holds it
const PAPER = [
  '# iMFPO: Improving Mean Flow Policy Optimization with Drift-Aware Velocity Alignment for Embodied Control',
  'arXiv:2611.33922 ·  · http://creativecommons.org/licenses/by-nc-sa/4.0/',
  '',
  '\\title{\\modelname{}: Improving Mean Flow Policy Optimization with Drift-Aware Velocity Alignment for Embodied Control}',
  '\\author{ \\textbf{Lisiyu Pan}$^{*}$\\quad \\textbf{Ting Huang}$^{*}$ \\\\ School of Computer Science, Peking University }',
  '\\begin{document} \\makeatletter \\let\\@oldmaketitle\\@maketitle \\renewcommand{\\@maketitle}{\\@oldmaketitle',
  '{\\centering \\vspace{-0.35cm} \\includegraphics[width=\\linewidth]{teaser.pdf}\\par \\captionof{figure}{\\textbf{\\modelname{} for one-step Go2 control.} Real-robot frames.} \\label{fig:teaser}} \\bigskip} \\makeatother',
  '\\maketitle',
  '',
  '\\begin{abstract} Flow-based generative policies offer expressive action modeling. We propose \\textbf{\\modelname{}}, a framework. \\end{abstract}',
  '',
  '\\section{Introduction}',
  'Recent advances~\\cite{huang20253d, huang2026mobilevla} matter. \\noindent\\textbf{Generative policies.} They work for $\\alpha \\le 1$:',
  '\\begin{equation} z_t=(1-t)a+t\\epsilon, \\label{eq:z} \\end{equation}',
  '\\end{document}',
].join('\n');

test('an arXiv paper kept as LaTeX reads as a paper', () => {
  assert.ok(looksLikeTex(PAPER));
  const b = readingBlocks(PAPER);
  const text = b.map((x) => x.text).join('\n');
  assert.equal(b[0].kind, 'h');
  assert.match(b[0].text, /^iMFPO: Improving Mean Flow/);
  // the title is said once, with the name the preamble defined read off arXiv's own title
  assert.equal(b.filter((x) => x.kind === 'h' && /Improving Mean Flow/.test(x.text)).length, 1);
  assert.ok(b.some((x) => x.kind === 'by' && /Lisiyu Pan\* Ting Huang\* · School of Computer Science/.test(x.text)));
  assert.ok(b.some((x) => x.kind === 'by' && x.text === 'Figure: iMFPO for one-step Go2 control. Real-robot frames.'));
  assert.ok(b.some((x) => x.kind === 'h3' && x.text === 'Abstract'));
  assert.match(text, /We propose iMFPO, a framework\./);
  assert.ok(b.some((x) => x.kind === 'h' && x.text === 'Introduction'));
  assert.match(text, /Recent advances \[huang20253d, huang2026mobilevla\] matter\. Generative policies\. They work for α ≤ 1:/);
  assert.ok(b.some((x) => x.kind === 'm' && x.text === 'z_t=(1-t)a+tε,'));
  assert.doesNotMatch(text, /\\[A-Za-z]/, 'no LaTeX command is left');
  assert.doesNotMatch(text, /noindent|makeatletter|includegraphics|begin\{/);
});

test("a packed volume's pieces come apart, each under its title", () => {
  const vol = '# A volume\nSource: somewhere\n\n<eos>\n<bos>\n# First piece\nIts text.\n\n<eos>\n<bos>\n# Second piece\nMore.';
  assert.deepEqual(readingBlocks(vol).map((x) => x.kind), ['h', 'by', 'hr', 'h', 'by', 'hr', 'h', 'by']);
  assert.ok(!readingBlocks(vol).some((x) => /<eos>|<bos>/.test(x.text)));
});

test('a plain book reads as it did', () => {
  const book = 'CHAPTER I\n\nIt was a dark and stormy night, and the wind blew hard over the\nharbour and the town below it.\n\n  The rain fell\n  in torrents.';
  assert.deepEqual(readingBlocks(book), [
    { kind: 'h', text: 'CHAPTER I' },
    { kind: 'p', text: 'It was a dark and stormy night, and the wind blew hard over the harbour and the town below it.' },
    { kind: 'v', text: '  The rain fell\n  in torrents.' },
  ]);
  assert.equal(looksLikeTex(book), false);
});

test('a Markdown code fence becomes a code block, not a paragraph', () => {
  const b = readingBlocks('Install it first.\n\n```sh\nnpm install\nnpm run dev\n```\n\nThen open the page.');
  assert.deepEqual(b.map((x) => x.kind), ['p', 'code', 'p']);
  assert.equal(b[1].text, 'npm install\nnpm run dev');
  assert.equal(b[1].lang, 'sh');
  assert.ok(!b.some((x) => /```/.test(x.text)));
});
