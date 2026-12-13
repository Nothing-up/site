// A book from the Library, read in the reading pane (27 November, Justin: "when reading a book from the library we
// need the full kindle experience the charter has ... reshare that code so all the reading experiences are
// standardised"). lib/reader.ts mounts it, so every caller of openBook and openEssay gets it.
//
// 12 December 2026, the UX review. The reader now knows what it is reading:
//   * prose keeps the book layout (paragraphs, verse, headings, LaTeX);
//   * a reference (a WHATWG standard, documentation, an almanac) keeps the book layout but reports sections and
//     percentage rather than "55.0 h left";
//   * a record (a reasoning trace: <tools>, <question>, <think>, <tool_call>, <tool_response>, <answer>) opens as a
//     structured record with its tool calls paired to their responses, not as justified JSON;
//   * a code fence in any text becomes a code block with a copy button.
// Provenance moves into Details, the title page stops showing the internal id, and the first content chapter opens
// first. A long book is fetched in parallel (five 1M-character requests instead of five waits in a row), its address
// keeps `?book=&at=`, and its bar is one row of 44px controls on a phone.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, Info, List } from 'lucide-react';
import ReadingPane from './ReadingPane';
import { btnCls } from '@/lib/ui';
import { Tip } from '@/components/ui/tooltip';
import { useShortcut } from '@ui-sdk/react/shortcuts';
import { readingBlocks, type Block } from '@/lib/readingBlocks';
import { keepRecent } from '@/lib/libraryRooms';

export type ReaderAsk = { kind: 'book'; id: string; at: number | null } | { kind: 'essay'; name: string };
interface Text {
  title: string; author?: string; book_id: string; chars: number; text: string;
  research_only?: boolean; confirm?: boolean; licence?: string | null; rights_label?: string | null; licence_url?: string | null;
}
interface Part { start: number; end: number; head: string | null }
interface Chapter { title: string; at: number }
/** what the server says of a book: its chapters, and the stretch of its text that is the book ([start, end)) */
interface Shape { chapters: Chapter[]; body: [number, number] | null }
type Format = 'prose' | 'reference' | 'record';

/** one block as the reader sets it (lib/readingBlocks.ts says what each kind is) */
function BlockView({ b }: { b: Block }) {
  switch (b.kind) {
    case 'h': return <h2><Inline text={b.text} /></h2>;
    case 'h3': return <h3 className="bookh3"><Inline text={b.text} /></h3>;
    case 'v': return <p className="verse"><Inline text={b.text} /></p>;
    case 'm': return <pre className="bookdisplay">{b.text}</pre>;
    case 'hr': return <hr className="bookpiece" />;
    case 'by': return <p className="bookbyline"><Inline text={b.text} /></p>;
    case 'code': return <CodeBlock text={b.text} lang={b.lang} />;
    default: return <p><Inline text={b.text} /></p>;
  }
}

/** a paragraph's inline code: the corpus keeps `npm install` as text; set it in the code face, not as backticks */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return <>{parts.map((part, i) => (
    part.length > 1 && part.startsWith('`') && part.endsWith('`')
      ? <code key={i}>{part.slice(1, -1)}</code>
      : <span key={i}>{part}</span>
  ))}</>;
}

/** a fenced code block, set in a monospace face with a copy button */
function CodeBlock({ text, lang }: { text: string; lang?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="bookcode">
      <div className="bookcode-head">
        <span>{lang || 'code'}</span>
        <button type="button" onClick={() => void copy()} aria-label="Copy this code">
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre><code>{text}</code></pre>
    </div>
  );
}

/* ---- what kind of text this is ------------------------------------------------------------------------------ */

const looksRecord = (text: string): boolean => /<(?:tools|question|tool_call|tool_response|answer)>/.test(text.slice(0, 6000));
const looksReference = (book: Text): boolean => /Living Standard|documentation|Almanac|specification/i.test(book.title);

function detectFormat(book: Text): Format {
  if (looksRecord(book.text)) return 'record';
  if (looksReference(book)) return 'reference';
  return 'prose';
}

/** a trace may be a research-only text too; the record parser sees only what the server sent */
interface TraceTool { name: string; description?: string }
interface TraceCall { name: string; args: string; response: string }
interface TraceExample { question: string; think: string; calls: TraceCall[]; answer: string; tools: TraceTool[]; raw: string }

const between = (raw: string, tag: string, stop: string): string => {
  const m = new RegExp(`<${tag}>([\\s\\S]*?)(?:</${tag}>|${stop}|$)`).exec(raw);
  return (m?.[1] || '').replace(/<end>[\s\S]*$/i, '').trim();
};

function traceTools(raw: string): TraceTool[] {
  const json = /<tools>([\s\S]*?)<\/tools>/.exec(raw)?.[1];
  if (!json) return [];
  try {
    const rows = JSON.parse(json);
    return Array.isArray(rows) ? rows.map((x) => ({ name: String(x?.name || 'tool'), description: x?.description ? String(x.description) : undefined })) : [];
  } catch {
    return [];
  }
}

function parseExample(raw: string): TraceExample | null {
  const question = between(raw, 'question', '<think>|<tool_call>');
  const think = between(raw, 'think', '<tool_call>|<tool_response>|<answer>');
  const answers = /<answer>([\s\S]*?)(?:<end>|<\/answer>|$)/i.exec(raw)?.[1]?.trim() || '';
  const callsRaw = [...raw.matchAll(/<tool_call>([\s\S]*?)<\/tool_call>/g)].map((m) => m[1].trim());
  const responses = [...raw.matchAll(/<tool_response>([\s\S]*?)<\/tool_response>/g)].map((m) => m[1].trim());
  if (!question && !callsRaw.length && !answers) return null;
  const calls = callsRaw.map((rawCall, i): TraceCall => {
    let name = 'tool';
    let args = rawCall;
    try {
      const parsed = JSON.parse(rawCall);
      name = String(parsed?.name || name);
      args = JSON.stringify(parsed?.arguments ?? parsed?.args ?? {}, null, 2);
    } catch {
      /* a trace can carry a malformed call; show it as written */
    }
    return { name, args, response: responses[i] || '' };
  });
  return { question, think, calls, answer: answers, tools: traceTools(raw), raw: raw.trim() };
}

/** split a trace on its record boundaries and keep the examples that have something to show */
function parseTrace(text: string): TraceExample[] {
  const chunks = text.split(/<\/?(?:bos|eos)>/gi).map((s) => s.trim()).filter(Boolean);
  const out = chunks.map(parseExample).filter((x): x is TraceExample => !!x);
  if (out.length) return out;
  const one = parseExample(text);
  return one ? [one] : [];
}

function TraceBody({ example, index, total, book }: { example: TraceExample; index: number; total: number; book: Text }) {
  return (
    <div className="trec">
      <header className="trec-head">
        <span className="trec-kicker">Tool trace · example {index + 1} of {total}</span>
        <h1>{example.question || book.title}</h1>
        <p className="trec-meta">{[book.author, `${book.chars.toLocaleString('en-AU')} characters`].filter(Boolean).join(' · ')}</p>
      </header>
      <section className="trec-answer" aria-label="Answer">
        <span className="smallcaps">Answer</span>
        <p>{example.answer || 'No answer recorded.'}</p>
      </section>
      {example.think ? (
        <details className="trec-block">
          <summary>Reasoning <span className="trec-count">{example.think.length.toLocaleString('en-AU')} characters</span></summary>
          <p>{example.think}</p>
        </details>
      ) : null}
      {example.tools.length ? (
        <details className="trec-block">
          <summary>Tools declared <span className="trec-count">{example.tools.length}</span></summary>
          <ul className="trec-tools">
            {example.tools.map((t) => <li key={t.name}><b>{t.name}</b>{t.description ? <span>{t.description}</span> : null}</li>)}
          </ul>
        </details>
      ) : null}
      {example.calls.length ? (
        <section className="trec-calls" aria-labelledby="trec-calls-h">
          <h2 id="trec-calls-h">Tool calls</h2>
          {example.calls.map((call, i) => (
            <article className="trec-call" key={`${call.name}-${i}`}>
              <div className="trec-callhead"><b>{call.name}</b><span>call {i + 1}</span></div>
              <pre>{call.args}</pre>
              {call.response ? <><span className="smallcaps">Response</span><pre className="trec-response">{call.response}</pre></> : null}
            </article>
          ))}
        </section>
      ) : null}
      <details className="trec-block trec-raw">
        <summary>Raw record</summary>
        <pre>{example.raw}</pre>
      </details>
    </div>
  );
}

/** where the text came from and what it is, moved out of chapter one (the conversion note used to be the first page) */
function BookDetails({ book }: { book: Text }) {
  const licence = book.licence_url
    ? <a href={book.licence_url} target="_blank" rel="noreferrer">{book.rights_label || book.licence}</a>
    : (book.rights_label || book.licence || 'not recorded');
  return (
    <section id="bookdetails" className="bookdetails" aria-label="About this text">
      <h2>About this text</h2>
      <dl>
        <div><dt>Title</dt><dd>{book.title}</dd></div>
        <div><dt>Author</dt><dd>{book.author || 'not recorded'}</dd></div>
        <div><dt>Licence</dt><dd>{licence}</dd></div>
        <div><dt>Length</dt><dd>{book.chars.toLocaleString('en-AU')} characters</dd></div>
        <div><dt>Record</dt><dd><code>{book.book_id}</code></dd></div>
      </dl>
    </section>
  );
}

const PART = 60000;
const LONGEST = 150000; // a chapter longer than this is read in pieces
const SHORTEST = 400; // a heading with less under it ("Part I" over "Chapter I") joins the next
const CPM = 1300; // characters read a minute, for the time left
const KEEP = (id: string) => `thorp.read.at:${id}`;
const RESEARCH = 'thorp.read.research'; // this browser's reader said they read research-only books for research

/** cut [start, end) at paragraph breaks into pieces of about `size` characters */
function pieces(text: string, start: number, end: number, size: number): [number, number][] {
  const out: [number, number][] = [];
  for (let s = start; s < end;) {
    let e = Math.min(end, s + size);
    if (e < end) { const b = text.indexOf('\n\n', e); e = b < 0 || b >= end ? end : b + 2; }
    out.push([s, e]);
    s = e;
  }
  return out;
}

/** a book's reading units: its chapters where it has them (an opening before the first, a heading with next to
 *  nothing under it joined to the next, a very long chapter in pieces), else parts of about 60,000 characters */
function parts(text: string, chapters: Chapter[], [from, to]: [number, number]): Part[] {
  if (chapters.length >= 2) {
    const cuts: Chapter[] = [];
    if (text.slice(from, chapters[0].at).trim().length > 200) cuts.push({ title: 'Opening', at: from });
    for (const c of chapters) {
      const last = cuts[cuts.length - 1];
      if (last && c.at - last.at < SHORTEST && last.title !== 'Opening') last.title = `${last.title} · ${c.title}`;
      else cuts.push({ ...c, at: cuts.length ? c.at : from }); // the first cut takes the front matter too
    }
    const out: Part[] = [];
    cuts.forEach((c, i) => {
      const end = i + 1 < cuts.length ? cuts[i + 1].at : to;
      pieces(text, c.at, end, LONGEST).forEach(([s, e], n) => out.push({ start: s, end: e, head: n ? `${c.title} (continued)` : c.title }));
    });
    return out;
  }
  const out: Part[] = pieces(text, from, to, PART).map(([s, e]) => {
    const head = readingBlocks(text.slice(s, Math.min(e, s + 6000))).find((x) => x.kind === 'h')?.text ?? null;
    return { start: s, end: e, head: head && head.length > 48 ? `${head.slice(0, 46)}…` : head };
  });
  return out.length ? out : [{ start: from, end: from, head: null }];
}

const keep = (id: string, at: number) => { try { localStorage.setItem(KEEP(id), String(at)); } catch { /* blocked */ } };
const kept = (id: string): number => { try { return Number(localStorage.getItem(KEEP(id))) || 0; } catch { return 0; } };
const researchSaid = (): boolean => { try { return localStorage.getItem(RESEARCH) === 'yes'; } catch { return false; } };
const sayResearch = () => { try { localStorage.setItem(RESEARCH, 'yes'); } catch { /* blocked: asked again next time */ } };

/** a reading time, honestly: a reference standard is not a 55-hour novel */
const left = (chars: number) => {
  const m = Math.max(0, chars / CPM);
  if (m >= 600) return 'a long read';
  return m >= 90 ? `${(m / 60).toFixed(1)} h left in the book` : `${Math.max(1, Math.round(m))} min left in the book`;
};

/** a book's chapters and the stretch that is the book (a Gutenberg Australia text without its banner, licence and
 *  closing lines, 27 November), as offsets into the text /api/book serves; the whole text and no chapters when the
 *  server finds none or cannot say */
async function fetchShape(ask: ReaderAsk): Promise<Shape> {
  const none: Shape = { chapters: [], body: null };
  if (ask.kind !== 'book') return none;
  try {
    const r = await fetch(`/api/book/chapters?id=${encodeURIComponent(ask.id)}`);
    if (!r.ok) return none;
    const d = await r.json();
    // a packed volume's piece is named by its `# title` line: the name without the mark
    return { chapters: (d.chapters || []).map((c: Chapter) => ({ ...c, title: c.title.replace(/^#+\s*/, '') })), body: Array.isArray(d.body) && d.body.length === 2 ? d.body : null };
  } catch {
    return none;
  }
}

/** run `fn` over items with at most `limit` in flight, keeping the results in order */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (;;) {
      const i = next;
      next += 1;
      if (i >= items.length) return;
      out[i] = await fn(items[i]);
    }
  }));
  return out;
}

/** the text, fetched in parallel after the first chunk (the 4.3M-character HTML Standard used to take five waits
 *  in a row; the reader now asks for the remaining chunks together and says how many are on their way) */
async function fetchText(ask: ReaderAsk, research: boolean, onProgress?: (loaded: number, total: number) => void): Promise<Text> {
  const get = async (url: string) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `${r.status}`);
    return r.json();
  };
  if (ask.kind === 'essay') return get(`/api/essay?name=${encodeURIComponent(ask.name)}`);
  const url = (o: number) => `/api/book?id=${encodeURIComponent(ask.id)}&offset=${o}&length=1000000${research ? '&research=1' : ''}`;
  const d: Text = await get(url(0));
  if (d.confirm) return d; // research-only, not yet confirmed: no text until the reader says yes
  const step = Math.max(1, d.text.length);
  const total = Math.max(1, Math.ceil(d.chars / step));
  onProgress?.(1, total);
  if (d.text.length < d.chars) {
    const offsets: number[] = [];
    for (let at = d.text.length; at < d.chars; at += step) offsets.push(at);
    let loaded = 1;
    const more = await mapLimit(offsets, 8, async (at) => {
      const got: Text = await get(url(at));
      loaded += 1;
      onProgress?.(Math.min(loaded, total), total);
      return got.text;
    });
    d.text += more.join('');
  }
  if (d.text.length > d.chars) d.text = d.text.slice(0, d.chars);
  onProgress?.(total, total);
  return d;
}

const isProvenancePage = (text: string): boolean => /(?:Source:|Licence:|Changes:)/.test(text.slice(0, 2400));

export default function BookReader({ ask, onClose }: { ask: ReaderAsk; onClose: () => void }) {
  const [book, setBook] = useState<Text | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [span, setSpan] = useState<[number, number]>([0, 0]);
  const [toc, setToc] = useState(false);
  const [details, setDetails] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gate, setGate] = useState<Text | null>(null); // a research-only book waiting on the reader's yes
  const [research, setResearch] = useState(researchSaid);
  const [part, setPart] = useState(0);
  const [at, setAt] = useState(0);
  const [recordIndex, setRecordIndex] = useState(0);
  const [progress, setProgress] = useState<[number, number]>([0, 0]);
  const anchor = useRef<HTMLDivElement>(null);
  const landAt = useRef<number | null>(null); // a character offset to scroll to once the part is drawn

  useEffect(() => {
    let gone = false;
    setGate(null);
    setProgress([0, 0]);
    Promise.all([
      fetchText(ask, research, (loaded, total) => { if (!gone) setProgress([loaded, total]); }),
      fetchShape(ask),
    ]).then(([d, shape]) => {
      if (gone) return;
      if (d.confirm) { setGate(d); return; }
      const ch = shape.chapters;
      const sp: [number, number] = shape.body ?? [0, d.text.length];
      const fmt = detectFormat(d);
      const ps = fmt === 'record' ? [] : parts(d.text, ch, sp);
      // a saved place or a cited passage in the header or the closing lines opens at the book's edge
      const asked = ask.kind === 'book' && ask.at != null ? ask.at : kept(d.book_id);
      const from = Math.min(Math.max(asked, sp[0]), Math.max(sp[0], sp[1] - 1));
      let i = fmt === 'record' ? 0 : Math.max(0, ps.findIndex((p) => from < p.end));
      // the first page of a reference is provenance ("Source: … Licence: … Changes: …"), not the work; open at the
      // first content chapter instead. If the reader asked for an offset, honour it.
      if (!asked && i === 0 && ps.length > 1 && ps[0].head === 'Opening' && isProvenancePage(d.text.slice(ps[0].start, Math.min(ps[0].end, ps[0].start + 2400)))) i = 1;
      landAt.current = i === 0 ? from : ps[i].start;
      setChapters(ch);
      setSpan(sp);
      setBook(d);
      setPart(i);
      setAt(landAt.current ?? from);
    }).catch((e: unknown) => { if (!gone) setError(e instanceof Error ? e.message : String(e)); });
    return () => { gone = true; };
  }, [ask, research]);

  const format = useMemo<Format>(() => (book ? detectFormat(book) : 'prose'), [book]);
  const records = useMemo(() => (book && format === 'record' ? parseTrace(book.text) : []), [book, format]);
  const ps = useMemo(() => (book && format !== 'record' ? parts(book.text, chapters, span) : []), [book, chapters, span, format]);
  const chaptered = chapters.length >= 2;
  const unit = (i: number) => ps[i]?.head || `Part ${i + 1}`;
  const p = ps[part];
  const body = useMemo(() => (book && p && format !== 'record' ? readingBlocks(book.text.slice(p.start, p.end)) : []), [book, p, format]);
  // a chapter opens on its heading: the blocks at its start that its title already says ("Chapter 9", "Isles of the
  // Dead") are set as one heading, not as two plain paragraphs
  const lead = useMemo(() => {
    if (!chaptered || !p?.head || p.head === 'Opening' || p.head.endsWith('(continued)')) return 0;
    const flat = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const title = flat(p.head);
    let n = 0;
    while (n < Math.min(4, body.length) && body[n].text.length <= 120 && title.includes(flat(body[n].text))) n += 1;
    return n;
  }, [chaptered, p, body]);
  const sheet = () => anchor.current?.closest<HTMLElement>('.readingpane') ?? null;

  // a part drawn: land where the reader asked (or stopped), else at its top
  useLayoutEffect(() => {
    const el = sheet();
    if (!el || !p) return;
    const want = landAt.current;
    landAt.current = null;
    const f = want != null && want >= p.start ? (want - p.start) / Math.max(1, p.end - p.start) : 0;
    el.scrollTop = f * Math.max(0, el.scrollHeight - el.clientHeight);
  }, [part, body]); // eslint-disable-line react-hooks/exhaustive-deps

  // where the reader is, kept as a character offset as they scroll
  useEffect(() => {
    const el = sheet();
    if (!el || !book || !p || format === 'record') return;
    let frame = 0;
    const on = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const max = el.scrollHeight - el.clientHeight;
        const now = Math.round(p.start + (max > 0 ? el.scrollTop / max : 0) * (p.end - p.start));
        setAt(now);
        keep(book.book_id, now);
      });
    };
    el.addEventListener('scroll', on, { passive: true });
    return () => { el.removeEventListener('scroll', on); cancelAnimationFrame(frame); };
  }, [book, p, format]);

  // the address keeps the reader's place (a shareable, reloadable ?book=&at=), slowly enough not to fill history
  useEffect(() => {
    if (!book || format === 'record') return;
    const timer = window.setTimeout(() => {
      const url = new URL(location.href);
      if (!url.searchParams.has('book')) return;
      url.searchParams.set('at', String(at));
      history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [book, at, format]);

  // the room's "Continue reading" strip remembers the last works, not every scroll
  useEffect(() => {
    if (!book) return;
    const timer = window.setTimeout(() => {
      keepRecent({ id: book.book_id, title: book.title, author: book.author, chars: book.chars, at });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [book, at]);

  // Escape folds the contents first; the pane's own Escape (which closes the book) waits for the next one. One shortcut
  // runs a press, the newest that can: the contents open after the pane, so theirs is the one (ui-sdk's useShortcut)
  useShortcut(toc ? 'escape' : null, () => setToc(false), { allowInInput: true, description: 'Fold the contents' });

  const turn = (i: number) => {
    if (i < 0 || i >= ps.length) return;
    landAt.current = null;
    setPart(i);
    setToc(false);
    setAt(ps[i].start);
    if (book) keep(book.book_id, ps[i].start);
  };
  const turnRecord = (i: number) => {
    if (i < 0 || i >= records.length) return;
    setRecordIndex(i);
    const pane = document.querySelector<HTMLElement>('.readingpane');
    if (pane) pane.scrollTop = 0;
  };
  // how far through the book itself, not through its header and licence
  const length = Math.max(1, span[1] - span[0]);
  const done = book && format === 'record'
    ? (records.length ? (recordIndex + 1) / records.length : 0)
    : book ? Math.min(1, Math.max(0, (at - span[0]) / length)) : 0;
  const where = book && format !== 'record'
    ? `${ps.length > 1 ? `${chaptered ? '' : 'Part '}${part + 1} of ${ps.length} · ` : ''}${Math.round(done * 100)}%${format === 'reference' ? '' : ` · ${left(Math.max(0, span[1] - at))}`}`
    : '';

  const detailsButton = book ? (
    <Tip label="About this text">
      <button type="button" className={btnCls('ghost')} aria-expanded={details} aria-controls="bookdetails" aria-label="About this text" onClick={() => setDetails(!details)}>
        <Info aria-hidden="true" /><span className="readtoolword">Details</span>
      </button>
    </Tip>
  ) : null;

  // a record is not a book: its examples are the reading unit, and its tool calls are set apart from the prose
  if (book && format === 'record' && records.length) {
    const example = records[Math.min(recordIndex, records.length - 1)];
    return (
      <ReadingPane
        onClose={onClose}
        label={book.title}
        title={`${book.title}${book.author ? ` · ${book.author}` : ''}`}
        progress={done}
        notes={{ doc: `library:${book.book_id}:record`, where: `Example ${recordIndex + 1}`, title: book.title }}
        tools={<>
          <span className="bookwhere" title={`Example ${recordIndex + 1} of ${records.length}`}>Example {recordIndex + 1} of {records.length}</span>
          {detailsButton}
        </>}
        footer={(
          <nav className="readturn bookturn" aria-label="Turn the record">
            {recordIndex > 0 ? <Tip label={`Example ${recordIndex}`}><button type="button" className={btnCls('outline')} onClick={() => turnRecord(recordIndex - 1)}><ArrowLeft aria-hidden="true" />Example {recordIndex}</button></Tip> : <span />}
            <span className="readcount" aria-live="polite">{records.length > 1 ? `Example ${recordIndex + 1} of ${records.length}` : 'One example'}</span>
            {recordIndex < records.length - 1 ? <Tip label={`Example ${recordIndex + 2}`}><button type="button" className={btnCls('outline')} onClick={() => turnRecord(recordIndex + 1)}>Example {recordIndex + 2}<ArrowRight aria-hidden="true" /></button></Tip> : <span />}
          </nav>
        )}
      >
        {details ? <BookDetails book={book} /> : null}
        <TraceBody example={example} index={recordIndex} total={records.length} book={book} />
      </ReadingPane>
    );
  }

  return (
    <ReadingPane
      onClose={onClose}
      label={book?.title || 'The reader'}
      busy={!book && !error && !gate}
      title={book ? `${book.title}${book.author ? ` · ${book.author}` : ''}` : gate ? gate.title : 'Opening the book…'}
      progress={book ? done : undefined}
      notes={book ? { doc: `library:${book.book_id}:${p?.start ?? 0}`, where: ps.length > 1 ? unit(part) : book.title, title: book.title } : undefined}
      tools={book ? (
        <>
          {ps.length > 1 ? (
            <>
              <button type="button" className={btnCls('ghost')} aria-expanded={toc} aria-controls="booktoc" aria-label="Contents" onClick={() => setToc(!toc)}>
                <List aria-hidden="true" /><span className="readtoolword">Contents</span>
              </button>
              <span className="bookwhere" title={unit(part)}>{unit(part)}</span>
            </>
          ) : null}
          {detailsButton}
        </>
      ) : null}
      footer={book ? (
        <nav className="readturn bookturn" aria-label="Turn the part">
          {part > 0 ? <Tip label={unit(part - 1)}><button type="button" className={btnCls('outline')} onClick={() => turn(part - 1)}><ArrowLeft aria-hidden="true" />{unit(part - 1)}</button></Tip> : <span />}
          <span className="readcount" aria-live="polite">{where}</span>
          {part < ps.length - 1 ? <Tip label={unit(part + 1)}><button type="button" className={btnCls('outline')} onClick={() => turn(part + 1)}>{unit(part + 1)}<ArrowRight aria-hidden="true" /></button></Tip> : <span />}
        </nav>
      ) : null}
    >
      {details && book ? <BookDetails book={book} /> : null}
      {toc ? (
        <nav id="booktoc" className="booktoc" aria-label="Contents">
          <ol>
            {ps.map((x, i) => (
              <li key={x.start}>
                <button type="button" aria-current={i === part ? 'true' : undefined} onClick={() => turn(i)}>{unit(i)}</button>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
      <div ref={anchor} className="bookread">
        {error ? <p className="readwait">The book could not be opened: {error}</p> : null}
        {gate ? (
          <section className="bookresearch" aria-labelledby="bookresearchhead">
            <h2 id="bookresearchhead">For research use only</h2>
            <p>
              <em>{gate.title}</em>{gate.author ? ` by ${gate.author}` : ''} is shared under{' '}
              {gate.licence_url ? <a href={gate.licence_url} target="_blank" rel="noreferrer">{gate.rights_label || gate.licence}</a> : (gate.rights_label || gate.licence || 'a non-commercial licence')},
              which does not allow commercial use. You may read it here for research purposes.
            </p>
            <div className="bookresearchact">
              <button type="button" className={btnCls('outline')} onClick={() => { sayResearch(); setResearch(true); }}>I'm reading it for research</button>
              <button type="button" className={btnCls('outline')} onClick={onClose}>Close</button>
            </div>
          </section>
        ) : null}
        {!book && !error && !gate ? (
          <p className="readwait">
            Opening the book…{progress[0] ? ` ${progress[0]} of ${progress[1]} sections` : ''}
          </p>
        ) : null}
        {book && part === 0 && !toc ? (
          <header className="booktitlepage">
            <h1>{book.title}</h1>
            <p className="bookby">{book.author || 'author not recorded'}</p>
            {book.research_only ? <p className="bookby">For research use only · {book.rights_label || book.licence}</p> : null}
          </header>
        ) : null}
        {lead ? (
          <h2 className="bookchapter">
            {p!.head!.split(' · ').map((x, i) => (i ? <span key={i} className="bookchaptername">{x}</span> : <span key={i}>{x}</span>))}
          </h2>
        ) : null}
        {body.slice(lead).map((b, i) => <BlockView key={i} b={b} />)}
        {book && format !== 'record' && part === ps.length - 1 ? <p className="bookend">— the end —</p> : null}
      </div>
    </ReadingPane>
  );
}
