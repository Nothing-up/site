// A book's text set as blocks for the reader (BookReader.tsx). Moved here from BookReader on 11 December, when the
// vertical packs' volumes reached the reader (Justin, with a screenshot of an arXiv robotics paper: "can you fix the
// formatting as per the screenshot").
//
// Three kinds of text come from the register:
// * plain books (a Gutenberg book is hard-wrapped): lines inside a paragraph join, a block of short lines (verse, a
//   title page, a contents list) keeps its lines, and a short line in capitals is a heading;
// * packed volumes (thorp/corpus/sources/packing.py and verticals.py): pieces joined by `<eos>` and `<bos>` lines,
//   each opened by a `# title` line. A piece break is drawn as a rule and its `# title` as a heading;
// * arXiv papers kept as their authors' LaTeX (thorp/corpus/sources/arxiv_maths.py: "the document's body kept as the
//   authors wrote it, maths and all", which is what the models read). They are set for reading here: \title,
//   \section and the rest as headings, the setup commands and figure code taken out, captions, lists and
//   citations kept, simple maths written with its symbols. The register's text is not changed.

export type Block = { kind: 'h' | 'h3' | 'p' | 'v' | 'm' | 'hr' | 'by' | 'code'; text: string; lang?: string };

const PIECE = /\n?[ \t]*<eos>[ \t]*\n[ \t]*<bos>[ \t]*\n?|\n[ \t]*<(?:eos|bos)>[ \t]*(?=\n|$)/g;

/** a book's blocks: its pieces apart, each set as plain text or as LaTeX */
export function readingBlocks(text: string): Block[] {
  const out: Block[] = [];
  text.split(PIECE).forEach((piece, i) => {
    if (!piece.trim()) return;
    if (i && out.length && out[out.length - 1].kind !== 'hr') out.push({ kind: 'hr', text: '' });
    out.push(...(looksLikeTex(piece) ? texBlocks(piece) : plainBlocks(piece)));
  });
  return out;
}

/** a stretch of LaTeX source: three or more of its telling commands */
export function looksLikeTex(text: string): boolean {
  const n = (text.match(/\\(?:begin\{(?:document|abstract|equation\*?|align\*?|itemize|enumerate|figure\*?|table\*?)\}|(?:sub)*section\*?\{|textbf\{|emph\{|cite[pt]?\{|label\{|maketitle\b)/g) || []).length;
  return n >= 3;
}

/** plain text: fenced code set apart, then paragraphs, verse and headings (the reader's rule since 27 November),
 *  and a `# title` line. The corpus keeps Markdown fences as text (the Svelte and WHATWG pages are full of them), so
 *  a fence becomes a code block here instead of a paragraph of ```svelte and serif JavaScript. */
export function plainBlocks(text: string): Block[] {
  const out: Block[] = [];
  const fence = /```([^\n`]*)\n([\s\S]*?)```/g;
  let last = 0;
  for (let m = fence.exec(text); m; m = fence.exec(text)) {
    if (m.index > last) out.push(...plainBlocksText(text.slice(last, m.index)));
    const code = m[2].replace(/^\n+|\s+$/g, '');
    if (code) out.push({ kind: 'code', text: code, lang: m[1].trim() || undefined });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(...plainBlocksText(text.slice(last)));
  return out;
}

function plainBlocksText(text: string): Block[] {
  return text.split(/\n[ \t]*\n+/).map((b) => b.replace(/^\n+|\s+$/g, '')).filter((b) => b.trim()).flatMap((b): Block[] => {
    const md = /^(#{1,3})[ \t]+(.+)(?:\n([\s\S]*))?$/.exec(b);
    if (md && md[2].length < 240) {
      const head: Block = { kind: md[1].length === 1 ? 'h' : 'h3', text: md[2].trim() };
      const by = md[3]?.split('\n').map((l) => l.trim()).filter(Boolean).join(' · ').replace(/(?:\s*·\s*){2,}/g, ' · ');
      return by ? [head, { kind: 'by', text: by }] : [head];
    }
    const lines = b.split('\n');
    const longest = Math.max(...lines.map((l) => l.trim().length));
    if (lines.length <= 2 && longest < 60 && /[A-Z]/.test(b) && b === b.toUpperCase()) return [{ kind: 'h', text: b.trim() }];
    if (lines.length > 1 && (longest < 56 || lines.filter((l) => /^\s{2,}/.test(l)).length > lines.length / 2)) return [{ kind: 'v', text: b }];
    return [{ kind: 'p', text: lines.map((l) => l.trim()).join(' ') }];
  });
}

// ------------------------------------------------------------------------------------------------------- LaTeX

/** the argument in braces that opens at `at` (its index after the closing brace), braces balanced */
function braced(s: string, at: number): [string, number] | null {
  let i = at;
  while (i < s.length && /\s/.test(s[i]) && s[i] !== '\n') i += 1;
  if (s[i] !== '{') return null;
  let depth = 1;
  let j = i + 1;
  while (j < s.length && depth) {
    if (s[j] === '\\') { j += 2; continue; }
    if (s[j] === '{') depth += 1;
    else if (s[j] === '}') depth -= 1;
    j += 1;
  }
  return [s.slice(i + 1, depth ? j : j - 1), j];
}

/** an optional [argument] at `at`, skipped */
function optional(s: string, at: number): number {
  let i = at;
  while (s[i] === ' ') i += 1;
  if (s[i] !== '[') return at;
  let depth = 1;
  let j = i + 1;
  while (j < s.length && depth) { if (s[j] === '[') depth += 1; else if (s[j] === ']') depth -= 1; j += 1; }
  return j;
}

/** each `\name[...]{...}...` in s (n braced arguments) replaced by what `to` makes of its arguments */
function command(s: string, name: string, n: number, to: (args: string[]) => string): string {
  const re = new RegExp(`\\\\${name}(?![A-Za-z])\\*?`, 'g');
  let out = '';
  let last = 0;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    let at = optional(s, m.index + m[0].length);
    const args: string[] = [];
    for (let k = 0; k < n; k += 1) {
      const a = braced(s, at);
      if (!a) break;
      args.push(a[0]);
      at = a[1];
    }
    if (args.length < n) continue;
    out += s.slice(last, m.index) + to(args);
    last = at;
    re.lastIndex = at;
  }
  return out + s.slice(last);
}

/** each \begin{env}...\end{env} (starred or not) replaced by what `to` makes of its inside */
function environment(s: string, names: string, to: (inside: string, name: string) => string): string {
  const re = new RegExp(`\\\\begin\\{(${names})(\\*?)\\}([\\s\\S]*?)\\\\end\\{\\1\\2\\}`, 'g');
  return s.replace(re, (_all, name: string, _star: string, inside: string) => to(inside, name));
}

const GREEK = 'alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi rho sigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega'.split(' ');
const GREEK_CHARS = 'αβγδεεζηθϑικλμνξπρστυφφχψωΓΔΘΛΞΠΣΦΨΩ';
const SYMBOLS: Record<string, string> = {
  le: '≤', leq: '≤', ge: '≥', geq: '≥', neq: '≠', ne: '≠', approx: '≈', sim: '∼', equiv: '≡', times: '×', cdot: '·',
  cdots: '⋯', ldots: '…', dots: '…', infty: '∞', in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', cup: '∪', cap: '∩',
  forall: '∀', exists: '∃', partial: '∂', nabla: '∇', sum: 'Σ', prod: 'Π', int: '∫', pm: '±', mp: '∓', to: '→',
  rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', Leftrightarrow: '⇔', mapsto: '↦', propto: '∝', circ: '∘',
  ell: 'ℓ', mid: '|', lvert: '|', rvert: '|', lVert: '‖', rVert: '‖', langle: '⟨', rangle: '⟩', top: '⊤', star: '⋆',
  dag: '†', ddag: '‡', checkmark: '✓', degree: '°',
};
GREEK.forEach((g, i) => { SYMBOLS[g] = GREEK_CHARS[i]; });

/** maths written with its symbols: Greek, relations, \frac as a/b, sub- and superscripts kept as _ and ^ */
function maths(m: string): string {
  let s = m.replace(/\\(?:begin|end)\{[^}]*\}(?:\{[^}]*\})?/g, ' ').replace(/\\(?:nonumber|notag|displaystyle|textstyle|scriptstyle|limits|nolimits)\b/g, '');
  s = s.replace(/\\label\{[^}]*\}/g, '').replace(/\\\{/g, '\u0004').replace(/\\\}/g, '\u0005').replace(/\\\\(?:\[[^\]]*\])?/g, ' ; ').replace(/&/g, '');
  s = command(s, 'color', 1, () => '');
  s = command(s, 'textcolor', 2, ([, x]) => x);
  for (let k = 0; k < 3; k += 1) for (const f of ['frac', 'dfrac', 'tfrac']) s = command(s, f, 2, ([a, b]) => `(${a})/(${b})`);
  s = command(s, 'sqrt', 1, ([a]) => `√(${a})`);
  for (const c of STYLES) s = command(s, c, 1, ([a]) => `\u0003${a}`); // \u0003 keeps \in from running into the letter
  s = s.replace(/\\left|\\right|\\[bB]igg?[lr]?(?![A-Za-z])/g, '');
  s = s.replace(/\\([A-Za-z]+)/g, (_all, name: string) => {
    if (name in SYMBOLS) return SYMBOLS[name];
    if (STYLES.includes(name)) return ''; // a style on the next letter alone: \mathcal O
    if (/^(?:quad|qquad)$/.test(name)) return ' ';
    const bold = /^b([A-Za-z]|[A-Za-z]{2,})$/.exec(name); // a paper's bold letter: \bphi, \bT
    if (bold && (bold[1].length === 1 || bold[1] in SYMBOLS)) return SYMBOLS[bold[1]] ?? bold[1];
    return FUNCTIONS.has(name) ? `${name} ` : name; // \max, \exp; a paper's own macro by its name
  });
  s = s.replace(/\\[,;:! ]/g, ' ').replace(/\^\{([^{}]{1,3})\}/g, '^$1').replace(/_\{([^{}]{1,3})\}/g, '_$1');
  return s.replace(/[{}\u0003]/g, '').replace(/\u0004/g, '{').replace(/\u0005/g, '}').replace(/\s+/g, ' ').trim().replace(/^\^/, '');
}
const STYLES = ['mathrm', 'mathbf', 'mathit', 'mathcal', 'mathbb', 'mathsf', 'mathtt', 'mathscr', 'mathfrak', 'boldsymbol', 'bm',
  'text', 'textrm', 'textit', 'textbf', 'mbox', 'operatorname', 'hat', 'bar', 'tilde', 'vec', 'dot', 'ddot', 'check', 'breve',
  'overline', 'underline', 'widehat', 'widetilde', 'underbrace', 'overbrace', 'rm', 'bf', 'it', 'cal'];
const FUNCTIONS = new Set('max min exp log ln sin cos tan tanh sinh cosh arg argmax argmin sup inf lim det tr diag sign Pr var'.split(' '));
Object.assign(SYMBOLS, {
  dagger: '†', ddagger: '‡', triangleq: '≜', coloneqq: '≔', succeq: '⪰', succ: '≻', preceq: '⪯', prec: '≺', setminus: '∖',
  odot: '⊙', otimes: '⊗', oplus: '⊕', iint: '∬', oint: '∮', Mid: '|', perp: '⊥', varnothing: '∅', emptyset: '∅',
  lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', colon: ':', vee: '∨', wedge: '∧', neg: '¬', lnot: '¬', uparrow: '↑',
  downarrow: '↓', hbar: 'ℏ', ll: '≪', gg: '≫', simeq: '≃', cong: '≅', supset: '⊃', supseteq: '⊇', bigcup: '⋃',
  bigcap: '⋂', leftrightarrow: '↔', longrightarrow: '⟶', implies: '⟹', iff: '⟺', vdots: '⋮', ddots: '⋱', prime: '′',
  aleph: 'ℵ', Re: 'ℜ', Im: 'ℑ', varrho: 'ϱ', varsigma: 'ς', Upsilon: 'Υ', angle: '∠', square: '□', bullet: '•',
});

// commands that print nothing, with how many braced arguments they take
const DROP: Record<string, number> = {
  label: 1, vspace: 1, hspace: 1, includegraphics: 1, bibliographystyle: 1, bibliography: 1, usepackage: 1,
  documentclass: 1, pagestyle: 1, thispagestyle: 1, setlength: 2, addtolength: 2, setcounter: 2, newcommand: 2,
  renewcommand: 2, providecommand: 2, DeclareMathOperator: 2, definecolor: 3, graphicspath: 1, input: 1, include: 1,
  color: 1, linenumbers: 0, newtheorem: 2, theoremstyle: 1, crefname: 3, Crefname: 3, hypersetup: 1, geometry: 1,
  acmConference: 1, keywords: 1, affiliation: 1, institute: 1, email: 1, thanks: 1, orcid: 1, address: 1,
};
// switches that print nothing
const SWITCHES = new Set(('maketitle makeatletter makeatother centering raggedright raggedleft noindent par bigskip medskip ' +
  'smallskip clearpage newpage cleardoublepage small footnotesize scriptsize tiny large Large LARGE huge Huge normalsize ' +
  'hline toprule midrule bottomrule appendix tableofcontents quad qquad bfseries itshape ttfamily rmfamily sffamily ' +
  'normalfont selectfont protect relax hfill vfill break linebreak pagebreak indent onecolumn twocolumn and IEEEauthorblockN ' +
  'IEEEauthorblockA let frontmatter mainmatter backmatter acknowledgments printbibliography sloppy item').split(' '));
const SECTIONS: [string, Block['kind']][] = [['part', 'h'], ['chapter', 'h'], ['section', 'h'], ['subsection', 'h3'], ['subsubsection', 'h3']];

/** LaTeX source set for reading as blocks */
export function texBlocks(src: string): Block[] {
  const keep: string[] = []; // display maths and code, set apart from the paragraphs
  const hold = (text: string, kind: 'm' | 'math') => { keep.push(kind === 'math' ? maths(text) : text.replace(/^\n+|\s+$/g, '')); return `\n\n\u0000${keep.length - 1}\u0000\n\n`; };
  const inline: string[] = []; // inline maths, kept from the command rules
  let s = src.replace(/\r\n?/g, '\n');
  // a paper's own simple macros: \newcommand{\name}{text} with no parameters
  const own: Record<string, string> = {};
  s = command(s, 'newcommand', 2, ([n, v]) => { const k = /^\\?([A-Za-z]+)$/.exec(n.trim()); if (k && !/#\d/.test(v)) own[k[1]] = v; return ''; });
  // a name the paper defines in its preamble (left out) and uses in its \title: read off the title arXiv records,
  // which the piece's `# ` line carries ("\modelname{}: Improving ..." against "iMFPO: Improving ...")
  const recorded = /^#[ \t]+(.+)$/m.exec(s)?.[1]?.trim();
  const tm = /\\title\s*(?:\[[^\]]*\])?\{/.exec(s);
  const raw = tm ? braced(s, tm.index + tm[0].length - 1)?.[0] : undefined;
  const used = raw ? /\\([A-Za-z]+)(?:\{\})?(?![A-Za-z{])/.exec(raw) : null;
  if (recorded && raw && used && !(used[1] in own) && !(used[1] in DROP) && !SWITCHES.has(used[1]) && !(used[1] in SYMBOLS)) {
    const flat = (x: string) => x.replace(/\\[A-Za-z]+\*?|[{}]/g, '').replace(/\s+/g, ' ').trim();
    const pre = flat(raw.slice(0, used.index));
    const post = flat(raw.slice(used.index + used[0].length));
    const name = recorded.startsWith(pre) && recorded.endsWith(post) ? recorded.slice(pre.length, recorded.length - post.length).trim() : '';
    if (name && name.split(' ').length <= 3) own[used[1]] = name;
  }
  for (const [name, v] of Object.entries(own)) s = s.replace(new RegExp(`\\\\${name}(?![A-Za-z])(?:\\{\\})?`, 'g'), v);
  // a title block a paper redraws (\renewcommand{\@maketitle}{... a teaser figure ...}) keeps what it draws
  s = command(s, 'renewcommand', 2, ([n, v]) => (/maketitle/.test(n) ? `\n\n${v}\n\n` : ''));
  // code and display maths
  s = environment(s, 'verbatim|lstlisting|minted|Verbatim', (inside) => hold(inside, 'm'));
  s = environment(s, 'equation|align|gather|multline|eqnarray|displaymath|math|flalign|alignat', (inside) => hold(inside.replace(/\\label\{[^}]*\}/g, ''), 'math'));
  s = s.replace(/\\\[([\s\S]*?)\\\]/g, (_a, m: string) => hold(m, 'math')).replace(/\$\$([\s\S]*?)\$\$/g, (_a, m: string) => hold(m, 'math'));
  // figures, tables and algorithms: their captions alone
  s = environment(s, 'figure|table|wrapfigure|algorithm|subfigure|minipage|tabular|tabularx|tikzpicture|center', (inside, name) => {
    const caps: string[] = [];
    command(inside, 'caption', 1, ([c]) => { caps.push(c); return ''; });
    command(inside, 'captionof', 2, ([, c]) => { caps.push(c); return ''; });
    const what = /table|tabular/.test(name) ? 'Table' : /algorithm/.test(name) ? 'Algorithm' : 'Figure';
    return caps.map((c) => `\n\n\u0001by ${what}: ${c}\n\n`).join('') || '\n\n';
  });
  s = command(s, 'captionof', 2, ([, c]) => `\n\n\u0001by Figure: ${c}\n\n`);
  s = command(s, 'caption', 1, ([c]) => `\n\n\u0001by ${c}\n\n`);
  // inline maths, held while the text commands are taken out
  s = s.replace(/(?<!\\)\$([^$]+?)(?<!\\)\$|\\\(([\s\S]+?)\\\)/g, (_a, a?: string, b?: string) => { inline.push(maths(a ?? b ?? '')); return `\u0002${inline.length - 1}\u0002`; });
  // the title, the authors and the headings
  s = command(s, 'title', 1, ([t]) => `\n\n\u0001h ${t}\n\n`);
  s = command(s, 'author', 1, ([a]) => `\n\n\u0001by ${a.replace(/\\\\/g, ' · ').replace(/\\and\b/g, ' · ')}\n\n`);
  for (const [name, kind] of SECTIONS) s = command(s, name, 1, ([t]) => `\n\n\u0001${kind} ${t}\n\n`);
  s = command(s, 'paragraph', 1, ([t]) => `\n\n${t}. `);
  s = environment(s, 'abstract', (inside) => `\n\n\u0001h3 Abstract\n\n${inside}\n\n`);
  s = s.replace(/\\begin\{(theorem|lemma|corollary|proposition|definition|remark|example|proof|assumption)\*?\}(?:\[([^\]]*)\])?/g,
    (_a, n: string, t?: string) => `\n\n${n[0].toUpperCase()}${n.slice(1)}${t ? ` (${t})` : ''}. `);
  s = s.replace(/\\begin\{thebibliography\}(?:\{[^}]*\})?/g, '\n\n\u0001h3 References\n\n').replace(/\\bibitem(?:\[[^\]]*\])?\{([^}]*)\}/g, '\n\n[$1] ');
  s = s.replace(/\\item(?:\[([^\]]*)\])?/g, (_a, l?: string) => `\n\n${l ? `${l} ` : '• '}`);
  s = s.replace(/\\(?:begin|end)\{[^}]*\}(?:\{[^}]*\})?/g, '\n\n');
  // what the text commands print
  s = command(s, 'href', 2, ([, t]) => t);
  s = command(s, 'url', 1, ([u]) => u);
  s = command(s, 'footnote', 1, ([f]) => ` (${f})`);
  for (const c of ['cite', 'citep', 'citet', 'citealp', 'citeauthor', 'parencite', 'textcite', 'autocite']) s = command(s, c, 1, ([k]) => `[${k.split(',').map((x) => x.trim()).join(', ')}]`);
  for (const c of ['ref', 'eqref', 'cref', 'Cref', 'autoref', 'pageref']) s = command(s, c, 1, ([k]) => `[${k}]`);
  for (const [name, n] of Object.entries(DROP)) s = command(s, name, n, () => '');
  s = s.replace(/\\(?:def|let)\\[A-Za-z@]+[^\n]*/g, '').replace(/\\\\(?:\[[^\]]*\])?/g, ' ');
  s = s.replace(/\\([A-Za-z@]+)(?![A-Za-z@])/g, (all, name: string) => (SWITCHES.has(name) ? '\u0003' : all));
  for (let k = 0; k < 3; k += 1) s = s.replace(/\\([A-Za-z@]+)\*?(?:\[[^\]]*\])?\{([^{}]*)\}/g, (_all, name: string, arg: string) => (name in DROP ? '\u0003' : `\u0003${arg}`));
  s = s.replace(/\\([A-Za-z@]+)\*?/g, (_a, name: string) => (SWITCHES.has(name) || name.includes('@') ? '' : SYMBOLS[name] ?? name));
  s = s.replace(/\\([%&_#$])/g, '$1').replace(/~/g, ' ').replace(/``|''/g, '"')
    .replace(/---/g, '—').replace(/--/g, '–').replace(/\\[,;:! ]/g, ' ').replace(/[{}]/g, '').replace(/\u0003/g, '');
  s = s.replace(/\u0002(\d+)\u0002/g, (_a, i: string) => inline[Number(i)]);
  const out: Block[] = [];
  for (const raw of s.split(/\n[ \t]*\n+/)) {
    const b = raw.replace(/\s+/g, ' ').trim();
    if (!b || /^[.,;:\s·]*$/.test(b)) continue;
    const kept = /^\u0000(\d+)\u0000$/.exec(b);
    if (kept) { const t = keep[Number(kept[1])]; if (t.trim()) out.push({ kind: 'm', text: t }); continue; }
    const marked = /^\u0001(h3|h|by) (.*)$/.exec(b);
    if (marked) { if (marked[2].trim()) out.push({ kind: marked[1] as Block['kind'], text: marked[2].replace(/^[\s·]+|[\s·]+$/g, '').replace(/(?:\s*·\s*){2,}/g, ' · ') }); continue; }
    if (/^#{1,3} /.test(raw.trim())) { out.push(...plainBlocks(raw.trim())); continue; }
    out.push({ kind: 'p', text: b.replace(/\u0000\d+\u0000|\u0001\S+ /g, '') });
  }
  // the \title again under the `# ` line that already names the paper
  const flat = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return out.filter((b, i) => !(b.kind === 'h' && i < 6 && out.slice(0, i).some((x) => x.kind === 'h' && flat(x.text) === flat(b.text))));
}
