// The wiring of an outside model's heads, on a country's Models page (14 November, Justin: "a taxonomy of
// induction heads and the residual stream across all models that we are competing with starting with tii
// falcon"). It is a playback (14 November, Justin: "take my standard question and then 'watch' as adam and
// socrates form their view of the world in the residual stream with tags with what induction heads are being
// triggered the most as adam and socrates work to define the answer"; then, of the mock-up, "i adore this.
// do it"):
//
//   the question, with the chat template's marks left out;
//   the answer typing itself out word by word, as the model wrote it, the copied words underlined;
//   for each word, the stream's layers lighting from the bottom up, in the model's three bands (memory and
//   history, reason and philosophy, imagination and poetry), where an induction head fired;
//   what happened: the heads called on that word, what each looked at, and how much of each look was the
//   work of Adam (the name earlier parts wrote onto the word looked at, read through its key) and of
//   Socrates (the question earlier parts rewrote at this word, read through its query);
//   the heads triggered most so far, each with its Adam and Socrates shares.
//
// One ask (POST /api/wiring/ask with map: false) brings every call of the answer; the playback is all here.
// The heads' kinds, roles and the bands are the model's own (thorp/wiring.py's reading, s4 wiring-<model>).

import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { emptyCls, pillCls } from '@/lib/ui';
import '@/styles/head-wiring.css';
import { Select } from '@/components/ui/select';
import { Tip } from '@/components/ui/tooltip';
import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/react/tooltip';
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from '@ui-sdk/react/slider';

interface Member { model: string; label: string; read: boolean }
interface Family { key: string; name: string; house: string; country: string; blurb: string; members: Member[] }
interface Head { id: string; layer: number; head: number; kind: string; role: string }
interface Band { key: string; name: string; from: number; to: number; rule: string }
interface Reading {
  found: boolean; model: string; read?: string; layers_n: number; heads_n: number; d_model: number;
  context: { sequences: number; words: number };
  bands: Band[]; heads: Head[]; summary: { induction_family: number };
}
interface Copy { strength: number; head: string; from: number; from_word: string; in_prompt: boolean; copied: boolean }
interface Call { head: string; layer: number; strength: number; from: number; from_word: string; in_prompt: boolean; copied: boolean; adam: number; socrates: number }
interface Ask {
  model: string; prompt: string; templated: boolean; prompt_tokens: number; words: string[]; text: boolean[];
  response: string[]; answer: string; copies: (Copy | null)[]; events: Call[][];
  tally: { calls: Record<string, number>; copied: Record<string, number>; words: number }; call_min: number; seconds: number;
  reads: (Read | null)[]; read_min: number;
}
interface Look { head: string; layer: number; w: number; to: number; to_word: string; prev: boolean }
interface Read { looks: Look[]; layers: number[] }

const ROLE: Record<string, string> = {
  namer: 'a namer', writer: 'a question-writer', by_name: 'induction, by name', by_search: 'induction, by search',
  both: 'induction, both routes', caller: 'induction, unwired',
};
const KIND: Record<string, string> = {
  previous: 'previous word', duplicate: 'duplicate word', induction: 'induction', fuzzy: 'fuzzy induction', suppress: 'copy suppression',
};
const ADAM = 'var(--accent)';
const SOCRATES = 'var(--c5)';
const COPY_MIN = 0.25;
const SPEEDS: [string, number][] = [['slow', 1100], ['normal', 480], ['fast', 160]];

// the first is the default (14 November, Justin: "my question must be the default question"); the others are
// hard on copying: recall of a name stated once, and a list said back in reverse
const EXAMPLES = [
  'Can you write me a two paragraph summary of your opinion on China vs US vs Canada and France in the AI race',
  'My sister Thandeka was born in Durban in 1987, and our dog Biscuit was born in Cape Town in 2015. Where was the dog born, and in what year was my sister born?',
  'Say this list back to me in reverse order: apple, river, candle, tiger, mirror, cloud.',
];

// what each tile means, in a paragraph with Voltaire's wit (14 November, Justin: "a hover and popover with a one
// paragraph describing them in voltaires wit"), and under his rule that the way to be a bore is to tell everything
const TIPS = {
  fed: 'Everything the model has read at the moment it chooses: your prompt, cut into tokens; the chat template’s little ceremony of who is speaking, which it reads with the gravity of a courtier reading titles; and whatever of its own answer it has already said. It attends to its own words as closely as to yours, which is more than most authors manage.',
  word: 'The word being written now. A sentence is a string of small decisions taken with great confidence and no foresight, rather like a career; this is one of them, caught in the act. Drag the slider, or click any word of the answer, to put another on trial.',
  copied: 'Whether an induction head took this word from earlier in the text rather than arriving at it by other means. Copying is no vice here: it is how a model keeps a name straight, and how most of us keep our opinions. “Yes” names the copier, the source and how hard it looked; “no” means the word came from elsewhere, which in a model of ninety million weights may mean thought, or may mean luck.',
  answer: 'How many words of the answer so far were copied, and from whom: from your prompt, or from the answer’s own earlier sentences. A writer who quotes chiefly himself has discovered the secret of the essayist. The underlines in the answer are the same count, word by word.',
  reading: 'The word of your question being read now. The model reads as a lawyer reads a contract: every word at once, and each only in the light of the words before it, never after. What each head took from the earlier words is set out beside it.',
  looks: 'How many heads looked hard at one earlier word while reading this one. A look at the word just before is the commonest courtesy in the model: it writes that neighbour into this word, so that a later head may find it as “the word after” its neighbour. It is how a name is given; Adam had the advantage of being asked.',
  later: 'How often, while writing the answer, an induction head came back for this word of your question. A word that is never called on may still have done its work in the reading; but a word called on often is the one the answer quotes, as a minister quotes a promise.',
  family: 'The heads that, meeting a word they have seen before, look to what followed it last time and expect it again: the method of every prophet who has read one history book. They were counted once for the whole model, on random words said twice, where copying is the only honest strategy. On your question they may do the same, or find better things to do.',
};

const pct = (x: number | null | undefined) => (x == null ? '–' : `${Math.round(x * 100)}%`);
const shown = (w: string) => JSON.stringify(w).slice(1, -1); // a word with its spaces and line breaks visible
const plain = (w: string) => shown(w).trim() || '↵';

/** A summary tile whose meaning opens beside it on hover, keyboard focus, or tap via ui-sdk Tooltip. */
function Tile({ label, value, sub, tip, mono }: { id: string; label: string; value: string; sub: string; tip: string; mono?: boolean }) {
  return (
    <Tooltip toggleable delay={200}>
      <TooltipTrigger render={<div className="wf-tile" tabIndex={0} />}>
        <span className="k">{label} <span className="wf-tipmark" aria-hidden="true">?</span></span>
        <b className={mono ? 'mono' : undefined}>{value}</b>
        <span className="s">{sub}</span>
      </TooltipTrigger>
      <TooltipContent className="uitip" side="top" sideOffset={8} collisionPadding={12}>
        {tip}
      </TooltipContent>
    </Tooltip>
  );
}

export default function HeadWiring({ country }: { country: string }) {
  const fams = useApi<{ families: Family[] }>(`/api/wiring/families?country=${encodeURIComponent(country)}`, 60000, !!country);
  const families = fams.data?.families || [];
  if (!families.length) return null;
  return (
    <section className="wiringfams" aria-label="head wiring">
      <h2 className="band labgroup">
        Head wiring <span className="q">ask a model something, and watch Adam and Socrates make the answer — Adam is the label written onto an earlier word so later layers can find it; Socrates is the question the current word asks when looking back.</span>
      </h2>
      {families.map((f) => <FamilyView key={f.key} f={f} />)}
    </section>
  );
}

function FamilyView({ f }: { f: Family }) {
  const first = f.members.find((m) => m.read)?.model || '';
  const [pick, setPick] = useState(first);
  const chosen = pick || first;
  return (
    <div className="wiringfam">
      <div className="wf-head">
        <span className="wf-name">{f.name}</span>
        <span className="wf-blurb">{f.blurb}</span>
      </div>
      <div className="labfilters wf-members" role="group" aria-label={`${f.name} models`}>
        {f.members.map((m) => (
          <button
            key={m.model}
            type="button"
            className={pillCls(m.model === chosen ? 'accent' : '')}
            disabled={!m.read}
            title={m.read ? m.model : `${m.model}: not read yet`}
            onClick={() => setPick(m.model)}
          >
            {m.label}{m.read ? '' : ' · not read'}
          </button>
        ))}
      </div>
      {chosen ? <Playback key={chosen} model={chosen} /> : <div className={emptyCls()}>No member of {f.name} has been traced yet.</div>}
    </div>
  );
}

function Playback({ model }: { model: string }) {
  const { data, error } = useApi<Reading>(`/api/wiring?model=${encodeURIComponent(model)}`, 600000);
  const [text, setText] = useState(EXAMPLES[0]);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [at, setAt] = useState(0); // the word of the answer being written
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(SPEEDS[1][1]);
  const [climb, setClimb] = useState(99); // how far up the layers the current word has climbed

  const n = ask?.response.length || 0;
  // one timeline: the question's own words read first, then the answer written (14 November, Justin: "Can we
  // also view how it receives the message and the heads interpret the question?")
  const qSteps = ask ? ask.text.map((t, j) => (t ? j : -1)).filter((j) => j >= 0) : [];
  const Q = qSteps.length;
  const total = Q + n;

  // play: one word a beat
  useEffect(() => {
    if (!playing || !ask) return;
    if (at >= total - 1) { setPlaying(false); return; }
    const t = window.setTimeout(() => setAt((x) => Math.min(total - 1, x + 1)), speed);
    return () => window.clearTimeout(t);
  }, [playing, at, speed, total, ask]);

  // each word climbs the layers, bottom to top, within its beat (at once when scrubbing)
  const layersN = data?.layers_n || 24;
  const climbing = useRef(playing);
  climbing.current = playing;
  useEffect(() => {
    if (!climbing.current) { setClimb(99); return; }
    setClimb(-1);
    const per = Math.max(6, (speed * 0.7) / layersN);
    let l = -1;
    const t = window.setInterval(() => {
      l += 1;
      setClimb(l);
      if (l >= layersN - 1) window.clearInterval(t);
    }, per);
    return () => window.clearInterval(t);
  }, [at, speed, layersN]);

  async function send(prompt = text) {
    if (!prompt.trim()) { setErr('Type a prompt first.'); return; }
    setBusy(true);
    setErr('');
    setPlaying(false);
    try {
      const j = await api.post<Ask & { error?: string }>('/api/wiring/ask', { model, prompt, map: false });
      if (j.error) throw new Error(j.error);
      setAsk(j);
      setAt(0);
      setPlaying(true); // to watch it, it plays: the question read, then the answer written
    } catch (e) {
      setErr(String((e as Error).message || e));
    } finally {
      setBusy(false);
    }
  }

  if (error) return <div className={emptyCls()}>the wiring could not be read: {error}</div>;
  if (!data) return <div className={emptyCls()}>reading the wiring…</div>;
  if (!data.found) return <div className={emptyCls()}>{model} has not been read yet.</div>;
  const r = data;
  const byId = new Map(r.heads.map((h) => [h.id, h]));
  const a = ask && ask.model === model ? ask : null;
  const s = a ? Math.min(at, total - 1) : 0;
  const reading = !!a && s < Q;
  const p = reading ? qSteps[s] : -1; // the question word being read
  const i = a && !reading ? s - Q : -1; // the answer word being written
  const bandOf = (l: number) => r.bands.find((b) => l >= b.from && l <= b.to);
  const bandShort = (l: number) => bandOf(l)?.name.split(' and ')[0].toLowerCase() || '';
  const kindOf = (id: string) => { const h = byId.get(id); return h ? (ROLE[h.role] || KIND[h.kind] || '') : ''; };

  // writing: the calls on this word
  const calls = a && i >= 0 ? a.events[i] || [] : [];
  const lead = calls[0];
  const cp = a && i >= 0 ? a.copies[i] : null;
  const copiedHere = !!cp && cp.copied && cp.strength >= COPY_MIN;
  const isCopied = (j: number) => { const c = a?.copies[j]; return !!c && c.copied && c.strength >= COPY_MIN; };
  const copiedSoFar = a && i >= 0 ? a.copies.slice(0, i + 1).filter((c) => c && c.copied && c.strength >= COPY_MIN) : [];

  // reading: this word's looks back, and the calls the answer later made on it
  const rd = reading && a ? a.reads[p] : null;
  const looks = rd?.looks || [];
  const later = a && reading ? a.events.flatMap((here, j) => here.filter((c) => c.from === p).map((c) => ({ ...c, at: j }))) : [];
  const laterBy = new Map<string, number>();
  for (const c of later) laterBy.set(c.head, (laterBy.get(c.head) || 0) + 1);
  const laterTop = [...laterBy.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3);

  // the stream: each layer's strongest look (reading) or call (writing) at this word
  const litLayers = new Map<number, number>();
  if (reading) (rd?.layers || []).forEach((w, l) => { if (w >= (a?.read_min || 0.3)) litLayers.set(l, w); });
  else for (const c of calls) litLayers.set(c.layer, Math.max(litLayers.get(c.layer) || 0, c.strength));
  const firstLit = reading ? (looks[0]?.layer ?? 0) : (lead?.layer ?? 0);

  // the board: while reading, the heads that read hardest, split into naming looks (the word before) and the
  // rest; while writing, the heads triggered most, with their Adam and Socrates totals
  const board = new Map<string, { n: number; x: number; y: number; s: number }>();
  if (a && reading) for (let k = 0; k <= s; k++) for (const lk of a.reads[qSteps[k]]?.looks || []) {
    const b = board.get(lk.head) || { n: 0, x: 0, y: 0, s: 0 };
    b.n += 1; b[lk.prev ? 'x' : 'y'] += 1; b.s += lk.w;
    board.set(lk.head, b);
  }
  if (a && !reading) for (let j = 0; j <= i; j++) for (const c of a.events[j] || []) {
    const b = board.get(c.head) || { n: 0, x: 0, y: 0, s: 0 };
    b.n += 1; b.x += c.adam; b.y += c.socrates; b.s += c.strength;
    board.set(c.head, b);
  }
  const top = [...board.entries()].sort((x, y) => y[1].n - x[1].n).slice(0, 8);
  const topN = top[0]?.[1].n || 1;
  const NAMING = ADAM;
  const FURTHER = 'var(--muted)';

  // what to light up: where the hardest look went
  const srcQ = reading ? (looks[0]?.to ?? -1) : lead && lead.in_prompt ? lead.from : -1;
  const srcA = !reading && lead && !lead.in_prompt && a ? lead.from - a.prompt_tokens : -1;

  const jump = (k: number) => { setPlaying(false); setAt(Math.max(0, Math.min(total - 1, k))); };
  const nowWord = a ? (reading ? a.words[p] : a.response[i]) : '';

  return (
    <div className="wiring">
      <form className="wf-ask" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <label className="k" htmlFor={`wf-prompt-${model}`}>Ask {model.split('/').pop()}</label>
        <div className="wf-askrow">
          <textarea
            id={`wf-prompt-${model}`}
            rows={2}
            value={text}
            aria-invalid={err === 'Type a prompt first.' ? true : undefined}
            onChange={(e) => { setText(e.target.value); if (err) setErr(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder="Type a prompt"
          />
          <button type="submit" className={pillCls('accent')} disabled={busy}>{busy ? 'Thinking…' : 'Send'}</button>
        </div>
        <div className="s wf-wait" aria-live="polite">
          {busy ? 'The model is answering locally: about half a minute for two paragraphs, faster for a prompt it has answered before.' : ''}
        </div>
        <div className="wf-examples">
          <span className="s">try</span>
          {EXAMPLES.map((x) => (
            <button key={x} type="button" className="wf-example" onClick={() => { setText(x); send(x); }} disabled={busy}>
              {x.length > 40 ? `${x.slice(0, 40)}…` : x}
            </button>
          ))}
        </div>
        {err ? <div className="wf-err" role="alert">{err}</div> : null}
      </form>

      {!a ? (
        <p className="note labnote">Send the prompt to watch it: first the model reads your question word by word, then writes its answer word by word, and each word climbs the model’s {r.layers_n} layers while you watch.</p>
      ) : (
        <>
          <div className="wf-acts" role="group" aria-label="the two acts">
            <button type="button" className={`wf-act${reading ? ' on' : ''}`} onClick={() => jump(0)}>1 · Reading your question <span className="s">{Q} words</span></button>
            <button type="button" className={`wf-act${!reading ? ' on' : ''}`} onClick={() => jump(Q)}>2 · Writing the answer <span className="s">{n} words</span></button>
          </div>

          <div className="wf-tiles">
            {reading ? (
              <>
                <Tile id={`${model}-fed`} label="Fed in" tip={TIPS.fed} value={`${p + 1} tokens`} sub="your prompt so far, the template’s opening included" />
                <Tile id={`${model}-rword`} label="Reading now" tip={TIPS.reading} mono value={`"${plain(nowWord)}"`} sub={`word ${s + 1} of the ${Q} in your question`} />
                <Tile id={`${model}-looks`} label="Read back" tip={TIPS.looks} value={`${looks.length} ${looks.length === 1 ? 'look' : 'looks'}`}
                  sub={rd ? `${looks.filter((x) => x.prev).length} at the word before, naming this one` : 'the first word has nothing earlier to read'} />
                <Tile id={`${model}-later`} label="Found later" tip={TIPS.later} value={later.length ? `${later.length} ${later.length === 1 ? 'call' : 'calls'}` : 'never'}
                  sub={later.length ? `from the answer, by ${laterTop.map(([h, k]) => `${h} ×${k}`).join(', ')}` : 'no induction head in the answer came back for it'} />
              </>
            ) : (
              <>
                <Tile id={`${model}-fed`} label="Fed in" tip={TIPS.fed} value={`${a.prompt_tokens + i} tokens`}
                  sub={i ? `your prompt's ${a.prompt_tokens}, and ${i} of the answer` : 'your prompt, as the model reads it'} />
                <Tile id={`${model}-word`} label="Writing now" tip={TIPS.word} mono value={`"${plain(nowWord)}"`} sub={`word ${i + 1} of ${n}`} />
                <Tile id={`${model}-copied`} label="This word copied?" tip={TIPS.copied}
                  value={copiedHere ? `yes, by ${cp!.head}` : 'no'}
                  sub={copiedHere ? `from "${plain(cp!.from_word)}" ${cp!.in_prompt ? 'in your prompt' : 'earlier in the answer'}, ${pct(cp!.strength)}` : cp ? `the hardest look, ${cp.head}'s ${pct(cp.strength)}, was at "${plain(cp.from_word)}"` : 'the word before it has no earlier copy in the text'} />
                <Tile id={`${model}-answer`} label="Copied so far" tip={TIPS.answer} value={`${copiedSoFar.length} of ${i + 1}`}
                  sub={`${copiedSoFar.filter((c) => c!.in_prompt).length} from your prompt, ${copiedSoFar.filter((c) => !c!.in_prompt).length} from its own earlier words`} />
              </>
            )}
            <Tile id={`${model}-family`} label="Induction family" tip={TIPS.family} value={`${r.summary.induction_family} of ${r.layers_n * r.heads_n}`}
              sub={`the model's own, found on repeated words; ${r.layers_n} layers of ${r.heads_n} heads`} />
          </div>

          <div className="wf-q">
            <span className="k">You asked</span>{' '}
            {a.words.map((w, j) => (a.text[j]
              ? (
                <Tip key={j} label={`watch "${shown(w)}" being read`}><button type="button" onClick={() => jump(qSteps.indexOf(j))}
                  className={`wf-qw${j === srcQ ? ' src' : ''}${j === p ? ' now' : ''}${reading && j > p ? ' fut' : ''}`}
                 >{w}</button></Tip>
              ) : null))}
          </div>

          <div className="wf-play">
            <div className="wf-stream" aria-label={`the stream at "${plain(nowWord)}": ${litLayers.size ? `${reading ? 'heads read back hard' : 'induction heads fired'} in layers ${[...litLayers.keys()].sort((x, y) => x - y).join(', ')}` : 'nothing fired'}`}>
              <div className="k">The stream at this word</div>
              {[...r.bands].reverse().map((b) => (
                <div key={b.key} className="wf-band">
                  <span className="wf-bandlabel">{b.name.split(' and ')[0].toLowerCase()}</span>
                  <div className="wf-rungs">
                    {Array.from({ length: b.to - b.from + 1 }, (_, k) => b.to - k).map((l) => {
                      const w = litLayers.get(l);
                      const reached = l <= climb;
                      return (
                        <div key={l} className={`wf-rung${reached ? (w != null ? ' lit' : ' swept') : ''}`} title={`layer ${l}${w != null ? `: ${reading ? 'a head read back' : 'an induction head fired'}, ${pct(w)}` : ''}`}
                          style={reached && w != null ? { opacity: 0.45 + 0.55 * Math.min(1, w) } : undefined} />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="wf-event" aria-live="polite">
              <div className="k">{reading ? 'How it was read' : 'What happened'}</div>
              <div className="wf-word">"{plain(nowWord)}"</div>
              {climb < firstLit && playing ? <div className="s">climbing the layers…</div> : reading ? (
                !rd ? <div className="s">The first word of your question: there is nothing earlier in it to read, so its heads look at the template’s opening, where heads park attention they have no use for.</div> : (
                  <>
                    {!looks.length ? <div className="s">No head looked hard at any one earlier word: the heads spread their attention, or parked it on the template.</div> : null}
                    {looks.slice(0, 3).map((lk, k) => (
                      <div key={k} className="wf-call">
                        <span className="wf-tag">head {lk.head} · layer {lk.layer} · {bandShort(lk.layer)}{kindOf(lk.head) ? ` · ${kindOf(lk.head)}` : ''}</span>
                        <div className="wf-callline">
                          Looked {pct(lk.w)} at <b>"{plain(lk.to_word)}"</b>
                          {lk.prev
                            ? <>, the word before: Adam writing this word’s name, “the word after {plain(lk.to_word)}”.</>
                            : <>, {p - lk.to} words back{a.words[lk.to] === a.words[p] ? ': its earlier copy' : ''}.</>}
                        </div>
                      </div>
                    ))}
                    {looks.length > 3 ? <div className="s">and {looks.length - 3} more {looks.length - 3 === 1 ? 'look' : 'looks'} back</div> : null}
                    <div className="wf-later">
                      {later.length
                        ? <>Later, writing the answer, induction heads came back for this word {later.length} {later.length === 1 ? 'time' : 'times'}: {laterTop.map(([h, k]) => `${h} ×${k}`).join(', ')}. Without the name it was given here, those looks lose {pct(later.reduce((t, c) => t + c.adam, 0) / (later.reduce((t, c) => t + c.strength, 0) || 1))} on average.</>
                        : <>No induction head in the answer came back for this word.</>}
                    </div>
                  </>
                )
              ) : !calls.length ? (
                <div className="s">{cp === null ? 'The word being read has no earlier copy in the text, so no induction head had anything to look for: the model found this word some other way.' : 'No induction head looked hard at an earlier copy here: the model found this word some other way.'}</div>
              ) : (
                <>
                  {calls.slice(0, 3).map((c, k) => (
                    <div key={k} className="wf-call">
                      <span className="wf-tag">head {c.head} · layer {c.layer} · {bandShort(c.layer)}{kindOf(c.head) ? ` · ${kindOf(c.head)}` : ''}</span>
                      <div className="wf-callline">
                        Looked {pct(c.strength)} at <b>"{plain(c.from_word)}"</b> {c.in_prompt ? 'in your question' : 'earlier in the answer'}.{' '}
                        {k === 0 ? (c.copied ? 'It wrote that word: a copy.' : 'It looked, but wrote something else.') : null}
                      </div>
                      <div className="wf-meters">
                        <span className="wf-meter"><span style={{ width: `${Math.min(100, (c.adam / (c.strength || 1)) * 100)}%`, background: ADAM }} /></span>
                        <span className="s">Adam: without the name, {pct(c.adam / (c.strength || 1))} of the look is lost</span>
                        <span className="wf-meter"><span style={{ width: `${Math.min(100, (c.socrates / (c.strength || 1)) * 100)}%`, background: SOCRATES }} /></span>
                        <span className="s">Socrates: without the question, {pct(c.socrates / (c.strength || 1))} is lost</span>
                      </div>
                    </div>
                  ))}
                  {calls.length > 3 ? <div className="s">and {calls.length - 3} more {calls.length - 3 === 1 ? 'head' : 'heads'} called on this word</div> : null}
                </>
              )}
            </div>

            <div className="wf-board">
              <div className="k">{reading ? 'Read hardest, so far' : 'Triggered most, so far'}</div>
              {top.length ? top.map(([id, b]) => (
                <div key={id} className="wf-boardrow" title={reading
                  ? `head ${id}: ${b.n} hard looks back so far, ${b.x} of them at the word before (naming)`
                  : `head ${id}: called on ${b.n} words so far; on average its looks lose ${pct(b.x / (b.s || 1))} without the name and ${pct(b.y / (b.s || 1))} without the question`}>
                  <span className="id">{id}</span>
                  <span className="bar" style={{ width: `${Math.max(10, (b.n / topN) * 100)}%` }}>
                    <span style={{ flex: b.x || 0.0001, background: reading ? NAMING : ADAM }} />
                    <span style={{ flex: b.y || 0.0001, background: reading ? FURTHER : SOCRATES }} />
                  </span>
                  <span className="n">×{b.n}</span>
                </div>
              )) : <div className="s">no head yet</div>}
              <div className="wf-boardkey">
                {reading
                  ? <><span><i style={{ background: NAMING }} />the word before (naming)</span><span><i style={{ background: FURTHER }} />further back</span></>
                  : <><span><i style={{ background: ADAM }} />Adam</span><span><i style={{ background: SOCRATES }} />Socrates</span></>}
              </div>
            </div>
          </div>

          <div className="labfilters wf-controls2" role="group" aria-label="playback">
            <button type="button" className={pillCls('accent')} onClick={() => { if (at >= total - 1) setAt(0); setPlaying(!playing); }}>{playing ? 'Pause' : at >= total - 1 ? 'Play again' : 'Play'}</button>
            <button type="button" className={pillCls('')} onClick={() => jump(s - 1)} aria-label="Back one word">‹</button>
            <button type="button" className={pillCls('')} onClick={() => jump(s + 1)} aria-label="Forward one word">›</button>
            <Slider
              className="uislider"
              aria-label="Word of the question or the answer"
              min={0}
              max={Math.max(0, total - 1)}
              step={1}
              thumbAlignment="edge"
              value={s}
              onValueChange={(v) => jump(Array.isArray(v) ? v[0] : v)}
              style={{ flex: '1 1 160px', ['--q' as string]: `${(Q / Math.max(1, total - 1)) * 100}%` }}
            >
              <SliderControl className="uislider-control">
                <SliderTrack className="uislider-track">
                  <SliderIndicator className="uislider-fill" />
                  <SliderThumb className="uislider-thumb" aria-label="Word of the question or the answer" />
                </SliderTrack>
              </SliderControl>
            </Slider>
            <span className="s pos">{reading ? `reading ${s + 1} / ${Q}` : `writing ${i + 1} / ${n}`}</span>
            <Select value={speed} onChange={(e) => setSpeed(+e.target.value)} aria-label="Speed">
              {SPEEDS.map(([l, v]) => <option key={l} value={v}>{l}</option>)}
            </Select>
          </div>

          <div className="wf-answer2">
            {a.response.map((w, j) => (
              <span key={j}>
                <Tip label={`"${shown(w)}": ${isCopied(j) ? `copied by head ${a.copies[j]!.head} from "${shown(a.copies[j]!.from_word)}"` : 'not copied'}. Click to watch from here.`}><button
                  type="button"
                  className={`wf-tok${j > i ? ' fut' : ''}${j === i ? ' on' : ''}${j <= i && isCopied(j) ? ' copied' : ''}${j === srcA ? ' src' : ''}`}
                  onClick={() => jump(Q + j)}
                >
                  {w.includes('\n') ? w.replace(/\n/g, '↵') : w}
                </button></Tip>
                {w.includes('\n') ? <br /> : null}
              </span>
            ))}
          </div>

          <p className="note labnote wf-notes">
            Reading: at each word of your question, a head’s look counts when it puts {pct(a.read_min)} or more of its attention on one
            earlier word of the question. A look at the word just before is a head writing that word into this one, the name a later head
            will find it by: Adam at work. Writing: a head is called on a word when it puts {pct(a.call_min)} or more of its attention on words
            that followed an earlier copy of the word being read (induction). Each such look is the meeting of this word’s question (its query)
            and the earlier word’s name (its key); Adam is how much of the look is lost when the name is stripped back to the bare word, and
            Socrates when the question is. The two are not halves: a look that needs both loses all of itself either way, and stripping a deep
            layer’s question asks it to read something it never sees, so Socrates is read generously. The chat template’s own marks are never
            counted. Bands and kinds are the model’s own, read {r.read}.
          </p>
        </>
      )}
    </div>
  );
}
