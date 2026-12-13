// A size's Charters tab (14 November; Justin, of /ships/300k: "the ui ... needs to have a tab for charters. For the 300k
// these are our first two charters ..."; then "we should consolidate the charters so there's one charter. Base with 4
// variants and the rigged one is just a variant on the base").
//
// The page is a drill-down, on Justin's model (15 November): "visually the journey is charter (v1 or v2 draft) drills into
// the classification, base, experiment or rigged arms. So you choose that and then a further classification is probably
// required at this level." So: pick a version; pick one of the three classes (base, experiment, rigged); within a class,
// pick a group (the component a value belongs to; the field an arm changes; the test a rigged arm is judged on); then read
// the rows or the cards. The version's own diff (v1 → v2) is one click away.
//
// The five things the audit of 15 November asked for are here: a state and value on every value (state · value · the arm that
// proved it · its effect · the runs), every arm compared with the arm it was built on (the page had credited eight arms
// with the wide shape's win), cards that show only what the arm itself changed, a version diff, and a strip that says what
// the boat is. The charts, benchmarks and findings below are unchanged.
//
// Everything is from /api/class_charters: the rows of s1.charters, s1.charter_variants, s1.size_findings and
// s1.size_benchmarks. Readings are the ledger's, read live; nothing here is typed in.

import { useEffect, useRef, useState } from 'react';
import { alertCls, btnCls, cardCls, confirmDialog, emptyCls, fieldCls, pillCls, selectCls, tableCls } from '@/lib/ui';
import TrainingPipeline from './TrainingPipeline';
import { useApi } from '@/lib/useApi';
import { useLogin } from '@/lib/login';
import ArmDesigner from './ArmDesigner';
import DraftShape from './DraftShape';
import DraftDepth from './DraftDepth';
import DraftMixing from './DraftMixing';
import DraftBlocks from './DraftBlocks';
import DraftEmbeddings from './DraftEmbeddings';
import DraftTokeniser from './DraftTokeniser';
import DraftReading from './DraftReading';
import DraftOptimiser from './DraftOptimiser';
import DraftSchedule from './DraftSchedule';
import DraftTeaching from './DraftTeaching';
import DraftPostTraining from './DraftPostTraining';
import DraftStretch from './DraftStretch';
import DraftTraining from './DraftTraining';
import DraftEvaluation from './DraftEvaluation';
import type { EvaluationValue } from './EvaluationFields';
import type { TeachingValue } from './TeachingFields';
import type { ScheduleValue } from './ScheduleFields';
import type { OptimiserValue } from './OptimiserFields';
import type { ReadingValue } from './ReadingFields';
import type { TokeniserValue } from './TokeniserFields';
import type { EmbeddingsValue } from './EmbeddingsFields';
import type { BlocksValue } from './BlocksFields';
import type { MixingValue } from './MixingFields';
import type { DepthValue } from './DepthFields';
import type { ShapeValue } from './ShapeFields';
import { api, type ApiError } from '@/lib/api';
import type { Reading, Setting, DeltaRow, Variant, ValueRow, VersionInfo, ValueFamily, ValueGroup, Values, CharterVersions, Charter, Field, Finding, Benchmark, ClassChartersData as Payload } from '@/lib/apiTypes';
import { Select } from '@/components/ui/select';
import { Tip } from '@/components/ui/tooltip';


type Klass = 'base' | 'experiment' | 'rigged';

// ---------------------------------------------------------------- reading

const isShare = (metric: string | null): boolean => !!metric && /accuracy|prompt_strict|instruction_strict/.test(metric);
const fmt = (v: number | null | undefined, metric: string | null): string => {
  if (v == null) return '–';
  if (isShare(metric)) return `${(100 * v).toFixed(1)}%`;
  return (metric || '').includes('gain') ? `${v >= 0 ? '+' : ''}${v.toFixed(3)}` : v.toFixed(3);
};
const signed = (v: number): string => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(3)}`;
const shortId = (id: string | null): string => (id ? id.slice(0, 7) : '–');
const when = (at: string | null): string => (at ? new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');

// a metric, in the page's words
const METRIC_WORDS: Record<string, string> = {
  'eval/hole-cards-unseen/bpb_mean': 'the unseen books (bits a byte, lower is better)',
  'tricks/logic_test/gain': 'the chaining deck (a gain in nats, higher is better)',
  'ifeval/prompt_strict': 'IFEval, prompt-level strict (higher is better)',
  'arc_easy/accuracy': 'ARC-Easy, questions right (higher is better)',
  'arc_challenge/accuracy': 'ARC-Challenge, questions right (higher is better)',
  'blimp/accuracy': 'BLiMP, pairs right (higher is better)',
};
const metricWords = (m: string | null | undefined): string => (m ? METRIC_WORDS[m] || m : '–');
const metricName = (m: string | null): string => {
  if (!m) return 'reading';
  if (m === 'eval/hole-cards-unseen/bpb_mean') return 'the books';
  if (m === 'tricks/logic_test/gain') return 'the deck';
  if (m === 'ifeval/prompt_strict') return 'IFEval';
  if (m === 'arc_easy/accuracy') return 'ARC-Easy';
  if (m === 'arc_challenge/accuracy') return 'ARC-Challenge';
  if (m === 'blimp/accuracy') return 'BLiMP';
  return m;
};
// a rigged arm's test, for the further classification
const TEST_WORDS: Record<string, string> = {
  'ifeval/prompt_strict': 'IFEval', 'arc_easy/accuracy': 'ARC-Easy', 'arc_challenge/accuracy': 'ARC-Challenge',
  'blimp/accuracy': 'BLiMP', 'tricks/logic_test/gain': 'Chaining',
};

const TONE: Record<string, string> = { wins: 'good', loses: 'bad', 'within noise': '', 'not home': "", rigged: 'bad' };
const STATE_TONE: Record<string, string> = { home: 'good', 'at sea': 'running', queued: 'blue', laid: 'accent', designed: '' };
const STATUS_TONE: Record<string, string> = { measured: 'good', open: 'accent', 'not measured': '' };
const STATUS_WORDS: Record<string, string> = {
  measured: 'a reading answers it', open: 'readings point one way, not settled', 'not measured': 'nothing has read it yet',
};
const STATE_PILL: Record<string, string> = { signed: 'good', open: 'accent', default: '' };
// the hull and the size are the page's identity, not options a charter chooses (15 November, Justin: "in the shape I
// didn't think this was an option: model family"). The page payload omits them (charter_catalogue.PAGE_HIDDEN); they
// stay in the record and the renderer, and are never signed.
const FIXED_PARAMS = new Set(['model.family', 'model.preset']);
const FIXED_WORDS: Record<string, string> = {
  'model.family': 'the hull: the harness builds one family',
  'model.preset': 'the size: this page’s class',
};

const mean = (xs: number[]): number | null => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const spread = (xs: number[]): number => (xs.length ? Math.max(...xs) - Math.min(...xs) : 0);

// an arm's delta, by parameter; `run.*` is bookkeeping and never in delta_rows
const paramsOf = (v: Variant | null | undefined): Set<string> => new Set((v?.delta_rows || []).map((d) => d.param));
const isSubset = (a: Set<string>, b: Set<string>): boolean => [...a].every((x) => b.has(x));

/** The arm an arm was written from: the smallest arm on the same version whose parameters it also changes. A's control
 *  when there is none. This is what fixes the page's old comparison: the juice and alignment arms are wide with one
 *  switch, so their parent is wide, not v1's base. */
function parentOf(arm: Variant, arms: Variant[], control: Variant | null): Variant | null {
  const mine = paramsOf(arm);
  let best: Variant | null = null;
  let n = -1;
  for (const x of arms) {
    if (x.key === arm.key || x.kind !== 'experiment') continue;
    if ((x.version ?? null) !== (arm.version ?? null)) continue;
    const theirs = paramsOf(x);
    if (theirs.size >= mine.size || !isSubset(theirs, mine)) continue;
    if (theirs.size > n) { best = x; n = theirs.size; }
  }
  return best ?? control;
}

/** An arm's reading against another's, by the charter's rule: the larger seed spread is the noise, and a win must clear it. */
function compare(arm: Variant, other: Variant | null, better: 'lower' | 'higher') {
  const av = arm.reading?.values ?? [];
  const bv = other?.reading?.values ?? [];
  if (!av.length || !bv.length) return null;
  const am = mean(av)!;
  const bm = mean(bv)!;
  const diff = better === 'lower' ? bm - am : am - bm;
  const noise = Math.max(spread(av), spread(bv));
  const lone = av.length === 1 && bv.length === 1;
  const verdict = diff > noise ? 'wins' : diff < -noise ? 'loses' : 'within noise';
  return { diff, noise, lone, verdict, arm: am, other: bm };
}

/** The rows an arm changes that its parent does not: what the card is about. */
function ownRows(arm: Variant, parent: Variant | null): DeltaRow[] {
  const inherited = paramsOf(parent);
  return (arm.delta_rows || []).filter((d) => !inherited.has(d.param));
}

/** The arm that first set a parameter: the one whose parent does not set it, preferring the stored evidence arm when it
 *  first-set the value itself. A rolled value's stored arm is the arm the roll came from, which for an inherited value is
 *  not the arm that proved it (v2's width says wide-more; the width was proved by wide). */
function evidenceFor(param: string, stored: string | null, arms: Variant[], control: Variant | null): Variant | null {
  const owner = stored ? arms.find((v) => v.key === stored) ?? null : null;
  if (owner && owner.kind === 'experiment') {
    const p = parentOf(owner, arms, control);
    if (!p || !paramsOf(p).has(param)) return owner;
  }
  const owners = arms.filter((v) => v.kind === 'experiment' && paramsOf(v).has(param));
  if (!owners.length) return owner;
  const firsts = owners.filter((v) => {
    const p = parentOf(v, arms, control);
    return !p || !paramsOf(p).has(param);
  });
  const pool = firsts.length ? firsts : owners;
  return [...pool].sort((a, b) => paramsOf(a).size - paramsOf(b).size)[0] ?? owner;
}

// ---------------------------------------------------------------- values

function tryJson(words: string): unknown {
  const t = (words || '').trim();
  if (!t.startsWith('[') && !t.startsWith('{')) return null;
  try { return JSON.parse(t); } catch { return null; }
}

interface ScaffoldHead { card?: string; layer?: number; head?: number }
interface ScaffoldRiddle { layer?: number; head?: number; items?: number; pool?: number }

/** Structured values as a phrase: the pins are four heads, not a JSON array. */
function humanValue(param: string, words: string, value?: unknown): string {
  const raw = value ?? tryJson(words);
  if (param === 'optim.scaffold.heads') {
    const list: ScaffoldHead[] = Array.isArray(raw)
      ? (raw as ScaffoldHead[])
      : [...words.matchAll(/"card":\s*"([^"]+)"[^}]*?"head":\s*(\d+)[^}]*?"layer":\s*(\d+)/g)].map((m) => ({ card: m[1], head: Number(m[2]), layer: Number(m[3]) }));
    if (list.length) return list.map((x) => `${String(x.card || '').replace(/_/g, ' ')} @ L${x.layer}·H${x.head}`).join(' · ') + (Array.isArray(raw) ? '' : ' …');
  }
  if (param === 'optim.scaffold.riddles') {
    const v = (raw ?? tryJson(words)) as Record<string, ScaffoldRiddle> | null;
    if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k} riddle @ L${x.layer}·H${x.head} (${x.items} items, ${Number(x.pool).toLocaleString()} pool)`).join(' · ');
  }
  return words;
}

/** A file path as a shelf's name: lists/ogden-v0.1.csv → ogden-v0.1. */
const shelfName = (w: string): string => w.replace(/^lists\//, '').replace(/\.csv$/, '');

/** The base in one line: shape, text and passes, pins, rate. */
function boatStrip(vals: Values | null): string {
  if (!vals) return '';
  const rows = vals.groups.flatMap((g) => g.params);
  const get = (p: string) => rows.find((x) => x.param === p);
  const recipe = get('data.recipe');
  const passes = get('data.passes');
  const lr = get('optim.lr');
  const pins = get('optim.scaffold.heads');
  const pinList = pins ? tryJson(pins.words) : null;
  const pinCount = Array.isArray(pinList) ? pinList.length : null;
  const bits = [
    `${vals.shape.layers} × ${vals.shape.width}`,
    `${vals.shape.heads} heads`,
    recipe && passes ? `${shelfName(recipe.words)} × ${passes.words}` : null,
    pinCount != null ? `${pinCount} pins` : null,
    lr ? `lr ${lr.words}` : null,
  ].filter(Boolean);
  return bits.join(' · ');
}

// ---------------------------------------------------------------- small pieces

function Readings({ rows, metric }: { rows: Reading[]; metric: string | null }) {
  if (!rows.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mt-1.5">
      {rows.map((r) => (
        <span key={r.name} className={pillCls(r.status === 'home' ? '' : 'accent')} title={r.status === 'home' ? `${r.name}, home` : `${r.name}: ${r.status}`}>
          <span className="mono">{r.name}</span>{metric ? <b className="ml-1.5">{fmt(r.value, metric)}</b> : null}
        </span>
      ))}
    </div>
  );
}

function ResultLine({ v, parent, better, metric }: { v: Variant; parent: Variant | null; better: 'lower' | 'higher'; metric: string }) {
  if (v.role === 'control') {
    const vs = v.reading?.values ?? [];
    return (
      <div className="s flex flex-wrap items-baseline gap-1.5">
        <b className="text-foreground">the base itself</b>
        <span>{vs.length ? vs.map((x) => fmt(x, v.metric)).join(' / ') : 'not read'} on {vs.length} seed{vs.length === 1 ? '' : 's'}</span>
      </div>
    );
  }
  if (v.rigged) {
    const val = v.own?.values?.[0] ?? null;
    return (
      <div className="s flex flex-wrap items-baseline gap-1.5">
        <b className="text-foreground">{metricName(v.metric)} {fmt(val, v.metric)}</b>
        <span className="text-muted-foreground">· judged on its own test, never against the base; the bar is above</span>
      </div>
    );
  }
  if (v.metric && v.metric !== metric) {
    const vs = (v.voyages || []).map((x) => x.value).filter((x): x is number => x != null);
    return (
      <div className="s flex flex-wrap items-baseline gap-1.5">
        <b className="text-foreground">{metricName(v.metric)}</b>
        <span>{vs.length ? vs.map((x) => fmt(x, v.metric)).join(' / ') : 'not read'}</span>
        <span className="text-muted-foreground">· judged on its own test, never on the books</span>
      </div>
    );
  }
  const cmp = compare(v, parent, better);
  const base = v.reading;
  return (
    <div className="s flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      {cmp ? (
        <>
          <b className="text-foreground">{signed(cmp.diff)}</b>
          <span>vs {parent?.name ?? 'the base'}{parent && parent.role !== 'control' ? ' (the arm it was built on)' : ''}</span>
          <span className={pillCls(TONE[cmp.verdict] ?? '')}>{cmp.verdict}</span>
          {cmp.lone ? <span className="text-muted-foreground">one seed each</span> : null}
        </>
      ) : <span>not read yet</span>}
      {base && parent && base.diff != null ? <span className="text-muted-foreground">· {signed(base.diff)} against the version's base</span> : null}
    </div>
  );
}

// ---------------------------------------------------------------- the arms

function VariantCard({ v, control, arms, better, metric, onShowValues }: { v: Variant; control: Variant | null; arms: Variant[]; better: 'lower' | 'higher'; metric: string; onShowValues: (params: string[]) => void }) {
  const parent = parentOf(v, arms, control);
  const isControl = v.role === 'control';
  const own = isControl ? [] : ownRows(v, parent);
  const inherited = (v.delta_rows || []).filter((d) => !own.some((o) => o.param === d.param));
  const settings = isControl || !(v.delta_rows && v.delta_rows.length)
    ? v.settings
    : own.map((d) => ({ name: d.label, value: d.removed ? 'not written' : humanValue(d.param, d.words) }));
  return (
    <div className={cardCls(false, 'gap-1.5')}>
      <div className="flex flex-wrap items-center gap-1.5">
        <b>{v.name}</b>
        {v.role === 'control' ? <span className={pillCls('solid')}>control</span> : null}
        {v.rigged ? <span className={pillCls('bad')} title={v.label || ''}>rigged</span> : null}
        <span className={pillCls(STATE_TONE[v.state] ?? '')} title={v.spec ? `fitout ${v.spec}` : 'no fitout written yet'}>{v.state}</span>
        {v.version != null ? <span className={pillCls('')} title={`rendered from charter version ${v.version}: the base plus this arm's delta`}>on v{v.version}</span> : null}
        {v.seeds && v.seeds.length > 1 ? <span className={pillCls('')} title="seeds">seeds {v.seeds.join(', ')}</span> : null}
      </div>

      <ResultLine v={v} parent={parent} better={better} metric={metric} />

      {(isControl || own.length) ? (
        <div>
          <div className="note">{isControl ? 'the recipe:' : `changed${own.length === 1 ? '' : ` ${own.length}`}`}</div>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-3 gap-y-0.5 text-sm m-0">
            {settings.map((s) => (
              <div key={s.name} className="contents"><dt className="text-muted-foreground">{s.name}</dt><dd className="m-0 break-words">{s.value}</dd></div>
            ))}
          </dl>
        </div>
      ) : (
        <div className="s">the shape itself: it changes {[...paramsOf(v)].length ? 'what the base left open' : 'nothing'}</div>
      )}

      {!isControl && !v.rigged && own.length ? (
        <button className="s text-left text-muted-foreground hover:text-primary bg-transparent border-0 p-0 cursor-pointer" onClick={() => onShowValues(own.map((d) => d.param))}>
          the {own.length} value{own.length === 1 ? '' : 's'} this earned on the base →
        </button>
      ) : null}

      <details className="s">
        <summary className="cursor-pointer">why, and what it expected</summary>
        <div className="mt-1">{v.why}</div>
        <div className="mt-1"><span className="text-muted-foreground">expect:</span> {v.expect}</div>
        {v.proves.length ? <div className="mt-1"><span className="text-muted-foreground">proves:</span> {v.proves.join(', ')}</div> : null}
        {inherited.length ? (
          <div className="mt-1"><span className="text-muted-foreground">it inherits from {parent?.name ?? 'the base'}:</span>{' '}
            {inherited.map((d) => d.label).join(', ')}
          </div>
        ) : null}
        {v.rigged && v.label ? <div className="mt-1">{v.label}</div> : null}
        {v.rigged && v.bar ? <div className="mt-1"><span className="text-muted-foreground">the bar:</span> {v.bar}</div> : null}
      </details>

      {v.voyages.length
        ? <Readings rows={v.voyages} metric={v.metric} />
        : <div className="note">{v.spec ? `fitout ${v.spec}, not home yet` : 'not yet a fitout: designed only'}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- base values

// Hull's seven old group headings fold into five (15 November, Justin: "under hull, there 8 subcategories, could we
// consolidate some of them"): Mixer and Positions become Mixing; Feed-forward and Normalisation become Blocks;
// Shape, Depth and Embeddings stay. The individual values and their labels are unchanged.
const HULL_FOLD: { key: string; name: string; groups: string[] }[] = [
  { key: 'shape', name: 'Shape', groups: ['shape'] },
  { key: 'depth', name: 'Depth', groups: ['depth'] },
  { key: 'mixing', name: 'Mixing', groups: ['mixer', 'positions'] },
  { key: 'blocks', name: 'Blocks', groups: ['feed_forward', 'norm'] },
  { key: 'embeddings', name: 'Embeddings', groups: ['embeddings'] },
];
function foldHullGroups(groups: ValueGroup[]): ValueGroup[] {
  const hull = groups.filter((g) => g.family === 'hull');
  if (!hull.length) return groups;
  const by = new Map(hull.map((g) => [g.key, g]));
  const used = new Set<string>();
  const folded: ValueGroup[] = [];
  for (const f of HULL_FOLD) {
    const old = f.groups.map((k) => by.get(k)).filter((g): g is ValueGroup => !!g);
    const params = old.flatMap((g) => g.params);
    if (!params.length) continue;
    old.forEach((g) => used.add(g.key));
    folded.push({ key: f.key, name: f.name, family: 'hull', params });
  }
  for (const g of hull) if (!used.has(g.key)) folded.push(g);
  return [...folded, ...groups.filter((g) => g.family !== 'hull')];
}

function DraftValueEditor({ p, size, version, onSaved, onCancel }: {
  p: ValueRow; size: string; version: number; onSaved: () => void; onCancel: () => void;
}) {
  const initial = p.kind === 'json' || p.kind === 'list' ? JSON.stringify(p.value ?? null, null, 2) : p.value == null ? '' : String(p.value);
  const [text, setText] = useState(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const options = Array.isArray(p.allowed) ? p.allowed : null;
  const save = async () => {
    let value: unknown = text;
    try {
      if (p.kind === 'int' || p.kind === 'float') {
        if (text.trim() === '') throw new Error('enter a number');
        value = Number(text);
        if (!Number.isFinite(value)) throw new Error('enter a number');
      } else if (p.kind === 'bool') {
        value = text === 'true';
      } else if (p.kind === 'json' || p.kind === 'list') {
        value = JSON.parse(text);
      } else if (options) {
        value = options.find((x) => String(x) === text) ?? text;
      }
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : String(e));
      return;
    }
    setBusy(true); setMsg(null);
    const r = await post('/api/charter/value', { size, version, param: p.param, value });
    setBusy(false);
    if (r.ok) onSaved();
    else setMsg(r.data.error || 'refused');
  };
  const control = p.kind === 'bool' ? (
    <Select className={selectCls('w-full')} value={text} onChange={(e) => setText(e.target.value)}>
      <option value="true">true</option><option value="false">false</option>
    </Select>
  ) : options ? (
    <Select className={selectCls('w-full')} value={text} onChange={(e) => setText(e.target.value)}>
      {options.map((x) => <option key={String(x)} value={String(x)}>{String(x)}</option>)}
    </Select>
  ) : p.kind === 'json' || p.kind === 'list' ? (
    <textarea className={fieldCls('w-full min-h-20 font-mono text-xs')} value={text} onChange={(e) => setText(e.target.value)} aria-label={`${p.label} JSON`} />
  ) : p.kind === 'int' || p.kind === 'float' ? (
    <input className={fieldCls('w-full')} type="number" step={p.kind === 'float' ? 'any' : 1} value={text} onChange={(e) => setText(e.target.value)} />
  ) : (
    <input className={fieldCls('w-full')} value={text} onChange={(e) => setText(e.target.value)} />
  );
  return (
    <div className="grid gap-1 mt-1 border-l-2 border-primary/50 pl-2">
      <div className="s text-muted-foreground">set <span className="mono">{p.param}</span> in the draft; saving clears its signature</div>
      {control}
      <div className="flex items-center gap-2">
        <button className={btnCls()} disabled={busy} onClick={save}>{busy ? 'saving…' : 'save value'}</button>
        <button className={btnCls('ghost')} onClick={onCancel}>cancel</button>
        {msg ? <span className={alertCls('no')}>{msg}</span> : null}
      </div>
    </div>
  );
}

function ValueTable({ cv, size, focus, only, status, onSigned, part: externalPart, chrome = true }: {
  cv: CharterVersions; size: string;
  focus: string | null; only?: string | null; status: 'draft' | 'current' | 'retired'; onSigned: () => void;
  part?: string; chrome?: boolean;
}) {
  const vals = cv.values;
  const [all, setAll] = useState(true);
  const [words, setWords] = useState('');
  const signWordsRef = useRef<HTMLInputElement>(null);
  const login = useLogin();
  const loggedIn = !!login?.logged_in;
  // a draft is signed value by value; a current version can still take a signature (its values are frozen, so the
  // signature is a record, not a change); a retired version is the record and takes neither
  const signable = loggedIn && (status === 'draft' || status === 'current');
  const [msg, setMsg] = useState<string | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set(['shape', 'blocks', 'teaching']));
  const [localPart, setLocalPart] = useState<string>('');
  const [editing, setEditing] = useState<string | null>(null);
  const displayGroups = foldHullGroups((vals?.groups ?? []).filter((g) => !g.archived));
  const groupOf = new Map<string, string>();
  displayGroups.forEach((g) => g.params.forEach((p) => groupOf.set(p.param, g.key)));
  const focusGroup = focus ? groupOf.get(focus) : undefined;
  const family = only ? (vals?.families ?? []).find((f) => f.key === only) : undefined;
  const familyGroups = family ? displayGroups.filter((g) => g.family === family.key) : [];
  const part = externalPart ?? (localPart || familyGroups[0]?.key || '');
  const groupOnly = only && !family && displayGroups.some((g) => g.key === only);

  useEffect(() => {
    if (externalPart !== undefined) return;
    if (!only) { setLocalPart(''); return; }
    setLocalPart(displayGroups.find((g) => g.family === only)?.key ?? '');
  }, [only, externalPart]);

  useEffect(() => {
    if (!focus || !focusGroup) return;
    if (externalPart === undefined && familyGroups.some((g) => g.key === focusGroup)) setLocalPart(focusGroup);
    else setOpen((prev) => new Set(prev).add(focusGroup));
    const t = window.setTimeout(() => {
      const el = document.getElementById(`v-${focus}`);
      if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 50);
    return () => window.clearTimeout(t);
  }, [focus, focusGroup, only, externalPart]);

  if (!vals) return null;
  const viewing = vals.version;

  const set = async (p: ValueRow, on: boolean) => {
    if (on && !words.trim()) {
      setMsg('enter Justin’s words in the signing field, then sign');
      signWordsRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      signWordsRef.current?.focus();
      return;
    }
    if (!on) {
      const ok = await confirmDialog(`Take the signature off “${p.label}”? The value stays; only the signature goes.`, { title: 'Unsign this value?', ok: 'Take it back' });
      if (!ok) return;
    }
    const r = await post('/api/charter/sign_value', { size, version: viewing, param: p.param, sign: on, said: words });
    setMsg(r.ok ? `${on ? 'signed' : 'unsigned'} ${p.label}` : r.data.login ? 'log in to sign: the dashboard login is needed' : r.data.error || 'refused');
    if (r.ok) onSigned();
  };

  const activePart = part;
  const rowFor = (p: ValueRow) => (
                    <div key={p.param} id={`v-${p.param}`}
                      className={`grid grid-cols-[auto_1fr] md:grid-cols-[auto_1fr_auto] items-start gap-x-3 gap-y-0.5 rounded px-1 py-0.5 ${focus === p.param ? 'bg-muted/60 ring-1 ring-primary/40' : ''}`}>
                      <span className={pillCls(FIXED_PARAMS.has(p.param) ? '' : STATE_PILL[p.state])}
                        title={FIXED_PARAMS.has(p.param) ? 'not a choice: the hull and the size are what this page is' : p.state === 'signed' ? `${p.signed_by}, ${when(p.signed_at)}: ${p.signed_words}` : p.state === 'open' ? (p.evidence_arm ? `the arm ${p.evidence_arm} earned it` : p.note) : 'never examined: the catalogue default'}>{FIXED_PARAMS.has(p.param) ? 'fixed' : p.state}</span>
                      <div className="min-w-0">
                        <span title={p.gloss}>{p.label}</span> <span className="s mono text-muted-foreground">{p.param}</span>
                        <div className="break-words">
                          {p.written ? humanValue(p.param, p.words, p.value) : <span className="text-muted-foreground">not written{p.hull_default ? `: the hull's ${p.hull_default}` : ''}</span>}
                          {p.component && p.component.status !== 'built' ? <> <span className={pillCls('bad')}>{p.component.status}</span></> : null}
                        </div>
                        {FIXED_PARAMS.has(p.param) ? (
                          <div className="s mt-0.5 text-muted-foreground">{FIXED_WORDS[p.param]}</div>
                        ) : p.state === 'signed' ? (
                          <div className="s mt-0.5"><span className="text-muted-foreground">signed:</span> “{p.signed_words}”</div>
                        ) : null}
                        {editing === p.param ? <DraftValueEditor p={p} size={size} version={viewing} onSaved={() => { setEditing(null); onSigned(); }} onCancel={() => setEditing(null)} /> : null}
                      </div>
                      <div className="md:text-right flex md:justify-end items-center gap-1">
                        {loggedIn && status === 'draft' && !FIXED_PARAMS.has(p.param) ? (
                          <Tip label="change this value in the draft"><button className={btnCls('ghost')} onClick={() => setEditing(editing === p.param ? null : p.param)}>edit</button></Tip>
                        ) : null}
                        {signable && !FIXED_PARAMS.has(p.param) ? (p.state === 'signed'
                          ? <Tip label="take the signature back"><button className={btnCls('ghost')} onClick={() => set(p, false)}>unsign</button></Tip>
                          : <Tip label="sign this value in Justin's words"><button className={btnCls('ghost')} onClick={() => set(p, true)}>sign</button></Tip>) : null}
                      </div>
                    </div>
  );

  return (
    <div>
      <div className="s flex flex-wrap items-center gap-x-3 gap-y-1.5 mb-1">
        <span>{(() => {
          const t: Record<string, number> = { ...vals.tally };
          let fixed = 0;
          for (const g of vals.groups) for (const p of g.params) if (FIXED_PARAMS.has(p.param)) { fixed += 1; t[p.state] = Math.max(0, (t[p.state] || 0) - 1); }
          return [...Object.entries(t).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${k}`), ...(fixed ? [`${fixed} fixed`] : [])].join(' · ');
        })()}</span>
        <label className="flex items-center gap-1"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> show the parameters never written (the defaults)</label>
        {signable
          ? <label className="flex items-center gap-1"><span className="text-muted-foreground">signing:</span> <input ref={signWordsRef} className={fieldCls('w-72')} placeholder="Justin's words to sign these values" value={words} onChange={(e) => setWords(e.target.value)} aria-label="Justin's words to sign values" /></label>
          : status === 'retired'
            ? <span className="text-muted-foreground">this version is retired: a record, not signed or changed here</span>
            : null}
        {msg ? <span className="note">{msg}</span> : null}
      </div>
      {family ? (
        <>
          {chrome ? <div className="s text-muted-foreground mt-1"><b className="text-foreground">{family.name}</b> · {family.gloss}; {family.params} value{family.params === 1 ? '' : 's'} in {familyGroups.length} group{familyGroups.length === 1 ? '' : 's'}.</div> : null}
          {chrome ? <div className="grid gap-2 mt-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))' }}>
            {familyGroups.map((g) => {
              const on = activePart === g.key;
              return (
                <Tip key={g.key} label={`this part of the ${family.name.toLowerCase()}`}><button onClick={() => setLocalPart(g.key)} aria-pressed={on}
                  className={`text-left ${cardCls(false, 'gap-0.5')} ${on ? 'border-primary ring-1 ring-primary/40' : ''}`}
                 >
                  <div className="flex items-baseline justify-between gap-2"><b className="truncate">{g.name}</b><span className="note">{g.params.length}</span></div>
                  <div className="s text-muted-foreground">value{g.params.length === 1 ? '' : 's'}</div>
                </button></Tip>
              );
            })}
          </div> : null}
          {familyGroups.filter((g) => g.key === activePart).map((g) => {
            const rows = g.params.filter((p) => all || p.written || p.state === 'signed');
            if (!rows.length) return null;
            return (
              <div key={g.key} className="mt-2">
                <div className="s text-muted-foreground"><b className="text-foreground">{g.name}</b> · {rows.length} of {g.params.length}</div>
                <div className="grid gap-0.5 mt-1">{rows.map((p) => rowFor(p))}</div>
              </div>
            );
          })}
        </>
      ) : (
        <div className="grid gap-1">
          {displayGroups.map((g) => {
            const rows = g.params.filter((p) => all || p.written || p.state === 'signed');
            if (!rows.length) return null;
            return (
              <details key={g.key} id={`g-${g.key}`} className="mt-1" open={groupOnly ? true : open.has(g.key)}
                onToggle={(e) => { const on = (e.target as HTMLDetailsElement).open; setOpen((prev) => { const n = new Set(prev); if (on) n.add(g.key); else n.delete(g.key); return n; }); }}>
                <summary className="s cursor-pointer"><b>{g.name}</b> <span className="note">{rows.length} of {g.params.length}</span></summary>
                <div className="grid gap-0.5 mt-1">
                  {rows.map((p) => rowFor(p))}
                </div>
              </details>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- versions

function VersionStrip({ cv, size, onDone, onPick }: { cv: CharterVersions; size: string; onDone: () => void; onPick: (v: number) => void }) {
  const login = useLogin();
  const loggedIn = !!login?.logged_in;
  const [words, setWords] = useState('');
  const [sailWords, setSailWords] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const meta = cv.versions.find((v) => v.version === cv.viewing) ?? null;
  const sailsFor = (cv.sails || [])[0] || null;
  const makeCurrent = async (n: number) => {
    const r = await post('/api/charter/current', { size, version: n, said: words });
    setMsg(r.ok ? `version ${n} is current` : r.data.error || 'refused');
    if (r.ok) { setWords(''); onDone(); }
  };
  const makeDraft = async () => {
    const r = await post('/api/charter/draft', { size, note: '' });
    if (r.ok) { if (r.data.version != null) onPick(r.data.version); onDone(); }
    else setMsg(r.data.login ? 'log in to draft a version' : r.data.error || 'refused');
  };
  const sail = async (n: number) => {
    const r = await post('/api/charter/sails', { size, version: n, said: sailWords });
    setMsg(r.ok ? `the expedition sails version ${n}` : r.data.error || 'refused');
    if (r.ok) { setSailWords(''); onDone(); }
  };
  const clearSignatures = async () => {
    if (!meta) return;
    const ok = await confirmDialog(`Take every signature off v${meta.version}? The values stay; you can sign them again from scratch.`, { title: 'Start this draft unsigned?', ok: 'Clear signatures' });
    if (!ok) return;
    const r = await post('/api/charter/clear_signatures', { size, version: meta.version });
    setMsg(r.ok ? `cleared ${r.data.cleared} signatures` : r.data.error || 'refused');
    if (r.ok) onDone();
  };
  if (!meta) return null;
  return (
    <div className="s flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className={pillCls(meta.status === 'current' ? 'good' : meta.status === 'draft' ? 'accent' : '')}
        title={`${meta.note} · by ${meta.made_by || 'unknown'}, ${when(meta.made_at)} · ${meta.voyages} voyage(s), ${meta.arms} arm(s)`}>
        {meta.label || `v${meta.version}`} {meta.status} · {meta.arms} arm{meta.arms === 1 ? '' : 's'}
      </span>
      <span className="text-muted-foreground">picked above, on every tab</span>
      {meta.status === 'draft' && cv.current !== meta.version ? (
        <span className="s text-muted-foreground">sign off in Configure below</span>
      ) : null}
      {sailsFor ? (
        <span className={pillCls(sailsFor.version === meta.version ? 'good' : 'accent')}
          title="the version the expedition's master charter names for this size (Launch, the master charter's column)">
          expedition {sailsFor.expedition} sails v{sailsFor.version}
        </span>
      ) : null}
      {loggedIn && sailsFor && sailsFor.version !== meta.version ? (
        <>
          <input className={fieldCls('w-64')} placeholder="Justin's words to sail this version" value={sailWords} onChange={(e) => setSailWords(e.target.value)} aria-label="Justin's words to sail" />
          <button className={btnCls()} disabled={!sailWords.trim()} onClick={() => sail(meta.version)} title="name this version as the one the expedition sails at this size">sail v{meta.version}</button>
        </>
      ) : null}
      {loggedIn && meta.status === 'current' ? (
        <Tip label="a draft copy of today's values: sign it value by value; nothing changes until you make it current"><button className={btnCls('ghost', 'bg-transparent')} onClick={makeDraft}
         >draft a copy to sign</button></Tip>
      ) : null}
      {loggedIn && meta.status === 'draft' ? (
        <Tip label="take every signature off this draft, so its values can be configured and signed from scratch"><button className={btnCls('ghost', 'bg-transparent')} onClick={clearSignatures}
         >start unsigned</button></Tip>
      ) : null}
      {msg ? <span className="note">{msg}</span> : null}
    </div>
  );
}

function VersionDiff({ cv, parent, arms, control, better }: { cv: CharterVersions; parent: Values; arms: Variant[]; control: Variant | null; better: 'lower' | 'higher' }) {
  const mine = cv.values;
  if (!mine) return null;
  const before = new Map(parent.groups.flatMap((g) => g.params).map((p) => [p.param, p]));
  const changed = mine.groups.flatMap((g) => g.params)
    .filter((p) => { const b = before.get(p.param); return b && JSON.stringify(b.value) !== JSON.stringify(p.value); })
    .map((p) => ({ p, b: before.get(p.param)! }));
  return (
    <details className="mt-1" id="versiondiff">
      <summary className="s cursor-pointer"><b>{changed.length} value{changed.length === 1 ? '' : 's'} changed</b> from version {parent.version} <span className="note">click for the diff, with the arm behind each</span></summary>
      <div className="scroll mt-1">
        <table className={tableCls.table}>
          <thead className={tableCls.head}><tr className={tableCls.row}>
            <th className={tableCls.th}>value</th><th className={tableCls.th}>v{parent.version}</th><th className={tableCls.th}>v{mine.version}</th><th className={tableCls.th}>why</th>
          </tr></thead>
          <tbody className={tableCls.body}>
            {changed.map(({ p, b }) => {
              const ev = evidenceFor(p.param, p.evidence_arm, arms, control);
              const par = ev ? parentOf(ev, arms, control) : null;
              const cmp = ev ? compare(ev, par, better) : null;
              return (
                <tr key={p.param} className={tableCls.row}>
                  <td className={tableCls.td}><span className="s">{p.label}</span> <span className="s mono text-muted-foreground">{p.param}</span></td>
                  <td className={tableCls.td}><span className="s text-muted-foreground">{humanValue(b.param, b.words, b.value)}</span></td>
                  <td className={tableCls.td}>{humanValue(p.param, p.words, p.value)}</td>
                  <td className={tableCls.td}><span className="s">{ev ? <>{ev.name}{cmp ? <> · {signed(cmp.diff)} vs {par?.name ?? 'the base'}</> : null}</> : 'no arm'}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}

// ---------------------------------------------------------------- the page

const CLASSES: { key: Klass; name: string; about: string }[] = [
  { key: 'base', name: 'Base', about: 'the boat as we understand it: every parameter, its value and the arm that proved it' },
  { key: 'experiment', name: 'Experiment', about: 'arms that change one field to prove what the base should take' },
  { key: 'rigged', name: 'Rigged', about: 'the most the size can score by any means; it decides nothing for the base' },
];

function CharterCard({ c, fields, cv, parentValues, currentVariants, size, reload, pickVersion, klass, onKlass }: {
  c: Charter; fields: Field[]; cv: CharterVersions; parentValues: Values | null; currentVariants: Variant[] | null; size: string;
  reload: () => void; pickVersion: (v: number) => void; klass: Klass; onKlass: (k: Klass) => void;
}) {
  const [group, setGroup] = useState<string>('all');
  const [part, setPart] = useState<string>('');
  const [focus, setFocus] = useState<string | null>(null);
  const [partWords, setPartWords] = useState('');
  const [partMsg, setPartMsg] = useState<string | null>(null);
  const shapeWordsRef = useRef<HTMLInputElement>(null);
  const [allWords, setAllWords] = useState('');
  const [allMsg, setAllMsg] = useState<string | null>(null);
  const [allBusy, setAllBusy] = useState(false);
  const vals = cv.values;
  if (!vals) return null;
  const rawFields = vals.groups.flatMap((g) => g.params.map((p) => ({ key: p.param, name: p.label, value: p.value, group: g.key })));

  const viewing = cv.viewing ?? vals.version;
  const meta = cv.versions.find((v) => v.version === viewing) ?? null;
  // a draft has no arms of its own, so its evidence arms' readings come from the current version
  const arms = currentVariants && currentVariants.length
    ? c.variants.map((v) => (v.reading ? v : { ...v, reading: currentVariants.find((x) => x.key === v.key)?.reading ?? null }))
    : c.variants;
  const control = arms.find((v) => v.role === 'control') || null;
  const onThis = arms.filter((v) => (v.version ?? null) === viewing);
  const experiment = onThis.filter((v) => v.kind === 'experiment');
  const rigged = onThis.filter((v) => v.kind === 'rigged');
  const baseArm = onThis.find((v) => v.kind === 'base') ?? null;
  const activeGroups = vals.groups.filter((g) => !g.archived);
  const values = activeGroups.flatMap((g) => g.params);
  const signedCount = values.filter((p) => p.state === 'signed').length;
  const activeSigned = signedCount;
  const activeTotal = values.length;
  const parentOfArm = (v: Variant) => parentOf(v, arms, control);
  const wins = experiment.filter((v) => compare(v, parentOfArm(v), c.better)?.verdict === 'wins').length;
  const tests = [...new Set(rigged.map((v) => TEST_WORDS[v.metric] ?? metricName(v.metric)))];
  const strip = boatStrip(vals);

  // the further classification: the component a value belongs to, or the test a rigged arm is judged on
  const groupOf = new Map<string, { key: string; name: string }>();
  vals.groups.forEach((g) => g.params.forEach((p) => groupOf.set(p.param, { key: g.key, name: g.name })));
  // what an arm *tests* is what it says it proves (the master charter's field), not what it inherits
  const PROVES_GROUP: Record<string, string> = {
    'ship.layers': 'shape', 'ship.width': 'shape', 'ship.heads': 'shape', 'ship.context': 'shape', 'ship.kv_heads': 'shape',
    'ship.ffn': 'feed_forward', 'ship.norm': 'norm', 'ship.positions': 'positions', 'ship.embeddings': 'embeddings', 'ship.biases': 'embeddings',
    'reads.recipe': 'reading', 'reads.passes': 'reading', 'reads.order': 'reading', 'reads.clean': 'reading',
    'tokeniser.pieces': 'tokeniser', 'tokeniser.byte_fallback': 'tokeniser', 'tokeniser.train_on': 'tokeniser',
    'training.lr': 'optimiser', 'training.optimiser': 'optimiser', 'training.betas': 'optimiser', 'training.weight_decay': 'optimiser',
    'training.schedule': 'schedule', 'training.warmup': 'schedule',
    'scaffold.weight': 'teaching', 'scaffold.hold': 'teaching', 'scaffold.fade': 'teaching', 'scaffold.release': 'teaching',
    'scaffold.pins': 'teaching', 'scaffold.riddles': 'teaching', 'ship.built': 'teaching',
  };
  const armGroups = (v: Variant) => {
    const out = new Set<string>();
    for (const k of v.proves) { const g = PROVES_GROUP[k]; if (g) out.add(g); }
    if (!out.size) for (const d of ownRows(v, parentOfArm(v))) out.add(groupOf.get(d.param)?.key ?? 'other');
    if (!out.size) out.add('other');
    return [...out];
  };
  // the values this version changed from its parent: the badge on a component's card
  const changedParams = new Set<string>();
  if (parentValues) {
    const before = new Map(parentValues.groups.flatMap((g) => g.params).map((p) => [p.param, p]));
    for (const p of vals.groups.flatMap((g) => g.params)) {
      const b = before.get(p.param);
      if (b && JSON.stringify(b.value) !== JSON.stringify(p.value)) changedParams.add(p.param);
    }
  }
  const shortGroup = (n: string): string => n.replace(/^The /, '').replace(/ \(.*\)$/, '').replace(/:.*/, '');
  const changedByGroup = new Map(vals.groups.map((g) => [g.key, g.params.filter((p) => changedParams.has(p.param)).length]));
  // the five families above the old groups (15 November): the base tile row is Hull, Text, Training, Marks and
  // Voyage; selecting one opens the groups inside it. A payload without families falls back to the old groups.
  const familyChanged = (groups: string[]): number => groups.reduce((a, k) => a + (changedByGroup.get(k) ?? 0), 0);
  const activeFamilyKeys = new Set(activeGroups.map((g) => g.family));
  const baseFamilies = vals.families?.length
    ? vals.families
        .filter((f) => activeFamilyKeys.has(f.key))
        .map((f) => ({
          key: f.key, name: f.name, changed: familyChanged(f.groups), gloss: f.gloss,
          n: activeGroups.filter((g) => g.family === f.key).reduce((a, g) => a + g.params.length, 0),
        }))
    : activeGroups
      .map((g) => ({ key: g.key, name: shortGroup(g.name), n: g.params.length, changed: changedByGroup.get(g.key) ?? 0, gloss: null as string | null }))
      .filter((g) => g.n);

  // The draft master is the Shape, signed as one whole; its part cards above select what is shown, but only Shape
  // can be signed for now. The other parts are read-only here.
  const foldedGroups = foldHullGroups(activeGroups);
  const familyParts = vals.families?.some((f) => f.key === group) ? foldedGroups.filter((g) => g.family === group) : [];
  const activePart = part || familyParts[0]?.key || '';
  const shapeGroup = vals.groups.find((g) => g.key === 'shape') ?? null;
  const shapeSigned = shapeGroup ? shapeGroup.params.filter((p) => p.state === 'signed').length : 0;
  const shapeApproved = !!shapeGroup && shapeSigned === shapeGroup.params.length;
  const depthGroup = vals.groups.find((g) => g.key === 'depth') ?? null;
  const depthParam = (k: string): ValueGroup['params'][number] | null => depthGroup?.params.find((p) => p.param === k) ?? null;
  const depthValue: DepthValue = {
    loop: Number(depthParam('model.loop')?.value ?? 1),
    value_residual: depthParam('model.value_residual')?.value === true,
    unet_skips: depthParam('model.unet_skips')?.value === true,
    share: (depthParam('model.share')?.value as { every?: number } | null) ?? null,
  };
  const mixerGroup = vals.groups.find((g) => g.key === 'mixer') ?? null;
  const positionsGroup = vals.groups.find((g) => g.key === 'positions') ?? null;
  const mixParam = (group: ValueGroup | null, k: string): ValueGroup['params'][number] | null => group?.params.find((p) => p.param === k) ?? null;
  const mixingValue: MixingValue = {
    mixer: String(mixParam(mixerGroup, 'model.mixer')?.value ?? 'attention'),
    window: (mixParam(mixerGroup, 'model.window')?.value as number | null) ?? null,
    mamba: (mixParam(mixerGroup, 'model.mamba')?.value as MixingValue['mamba']) ?? null,
    deltanet: (mixParam(mixerGroup, 'model.deltanet')?.value as MixingValue['deltanet']) ?? null,
    positions: String(mixParam(positionsGroup, 'model.positions')?.value ?? 'rope'),
    rope_base: (mixParam(positionsGroup, 'model.rope_base')?.value as number | null) ?? null,
  };
  const ffGroup = vals.groups.find((g) => g.key === 'feed_forward') ?? null;
  const normGroup = vals.groups.find((g) => g.key === 'norm') ?? null;
  const blockParam = (group: ValueGroup | null, k: string): ValueGroup['params'][number] | null => group?.params.find((p) => p.param === k) ?? null;
  const blocksValue: BlocksValue = {
    feed_forward: String(blockParam(ffGroup, 'model.feed_forward')?.value ?? 'gelu'),
    ffn_ratio: (blockParam(ffGroup, 'model.ffn_ratio')?.value as number | null) ?? null,
    moe: (blockParam(ffGroup, 'model.moe')?.value as { experts?: number; top_k?: number } | null) ?? null,
    norm: String(blockParam(normGroup, 'model.norm')?.value ?? 'layernorm'),
    qk_norm: blockParam(normGroup, 'model.qk_norm')?.value === true,
    norm_place: String(blockParam(normGroup, 'model.norm_place')?.value ?? 'pre'),
  };
  const embGroup = vals.groups.find((g) => g.key === 'embeddings') ?? null;
  const embeddingsValue: EmbeddingsValue = {
    embeddings: String(blockParam(embGroup, 'model.embeddings')?.value ?? 'tied'),
    embed_dim: (blockParam(embGroup, 'model.embed_dim')?.value as number | null) ?? null,
    biases: String(blockParam(embGroup, 'model.biases')?.value ?? 'none'),
  };
  const tokGroup = vals.groups.find((g) => g.key === 'tokeniser') ?? null;
  const tokeniserValue: TokeniserValue = {
    kind: String(blockParam(tokGroup, 'tokeniser.kind')?.value ?? 'spm-bpe'),
    vocab: Number(blockParam(tokGroup, 'tokeniser.vocab')?.value ?? 2048),
    byte_fallback: blockParam(tokGroup, 'tokeniser.byte_fallback')?.value !== false,
    train_on: String(blockParam(tokGroup, 'tokeniser.train_on')?.value ?? 'lists/ogden-v0.1.csv'),
    symbols: (blockParam(tokGroup, 'tokeniser.symbols')?.value as string[] | null) ?? null,
  };
  const readGroup = vals.groups.find((g) => g.key === 'reading') ?? null;
  const readingValue: ReadingValue = {
    recipe: String(blockParam(readGroup, 'data.recipe')?.value ?? 'lists/ogden-v0.1-double.csv'),
    passes: Number(blockParam(readGroup, 'data.passes')?.value ?? 4),
    order: String(blockParam(readGroup, 'data.order')?.value ?? 'shuffled'),
    clean: String(blockParam(readGroup, 'data.clean')?.value ?? 'unwrap-v2'),
    refuse: (blockParam(readGroup, 'data.refuse')?.value as string[] | null) ?? [],
    opt_in: (blockParam(readGroup, 'data.opt_in')?.value as string | null) ?? null,
    stages: (blockParam(readGroup, 'data.stages')?.value as ReadingValue['stages']) ?? null,
    turns: (blockParam(readGroup, 'data.turns')?.value as ReadingValue['turns']) ?? null,
    first: (blockParam(readGroup, 'data.first')?.value as string | null) ?? null,
    first_repeats: (blockParam(readGroup, 'data.first_repeats')?.value as number | null) ?? null,
  };
  const optGroup = vals.groups.find((g) => g.key === 'optimiser') ?? null;
  const optimiserValue: OptimiserValue = {
    name: String(blockParam(optGroup, 'optim.name')?.value ?? 'adamw'),
    lr: Number(blockParam(optGroup, 'optim.lr')?.value ?? 0.003),
    betas: ((blockParam(optGroup, 'optim.betas')?.value as [number, number] | null) ?? [0.9, 0.95]),
    weight_decay: Number(blockParam(optGroup, 'optim.weight_decay')?.value ?? 0.1),
    grad_clip: Number(blockParam(optGroup, 'optim.grad_clip')?.value ?? 1),
    precision: String(blockParam(optGroup, 'optim.precision')?.value ?? 'bf16'),
    batch_tokens: Number(blockParam(optGroup, 'optim.batch_tokens')?.value ?? 32768),
    muon: (blockParam(optGroup, 'optim.muon')?.value as OptimiserValue['muon']) ?? null,
    z_loss: (blockParam(optGroup, 'optim.z_loss')?.value as number | null) ?? null,
  };
  const schedGroup = vals.groups.find((g) => g.key === 'schedule') ?? null;
  const scheduleValue: ScheduleValue = {
    schedule: String(blockParam(schedGroup, 'optim.schedule')?.value ?? 'cosine'),
    warmup_steps: Number(blockParam(schedGroup, 'optim.warmup_steps')?.value ?? 100),
    min_lr_ratio: Number(blockParam(schedGroup, 'optim.min_lr_ratio')?.value ?? 0.1),
    cooldown: (blockParam(schedGroup, 'optim.cooldown')?.value as number | null) ?? null,
  };
  const teachGroup = vals.groups.find((g) => g.key === 'teaching') ?? null;
  const teachingValue: TeachingValue = {
    weight: Number(blockParam(teachGroup, 'optim.scaffold.weight')?.value ?? 1),
    hold: Number(blockParam(teachGroup, 'optim.scaffold.hold')?.value ?? 0.1),
    fade: Number(blockParam(teachGroup, 'optim.scaffold.fade')?.value ?? 0.6),
    release: (blockParam(teachGroup, 'optim.scaffold.release')?.value as number | null) ?? null,
    floor: (blockParam(teachGroup, 'optim.scaffold.floor')?.value as number | null) ?? null,
    heads: (blockParam(teachGroup, 'optim.scaffold.heads')?.value as TeachingValue['heads']) ?? null,
    riddles: (blockParam(teachGroup, 'optim.scaffold.riddles')?.value as TeachingValue['riddles']) ?? null,
    sample: blockParam(teachGroup, 'optim.scaffold.sample')?.value ?? null,
    probes: blockParam(teachGroup, 'optim.scaffold.probes')?.value ?? null,
    teacher: blockParam(teachGroup, 'optim.teacher')?.value ?? null,
    align: blockParam(teachGroup, 'optim.align')?.value ?? null,
    copy_weight: blockParam(teachGroup, 'optim.copy_weight')?.value ?? null,
    seeded_from: (blockParam(teachGroup, 'seeded_from')?.value as string | null) ?? null,
    transplant: blockParam(teachGroup, 'transplant')?.value ?? null,
  };
  const evalGroup = vals.groups.find((g) => g.key === 'evaluation') ?? null;
  const evaluationValue: EvaluationValue = {
    sets: (blockParam(evalGroup, 'eval.sets')?.value as string[] | null) ?? [],
    every_steps: Number(blockParam(evalGroup, 'eval.every_steps')?.value ?? 640),
    evaluators: (blockParam(evalGroup, 'eval.evaluators')?.value as string[] | null) ?? [],
    light: (blockParam(evalGroup, 'eval.light')?.value as { every_steps?: number; evaluators?: string[] } | null) ?? null,
    options: blockParam(evalGroup, 'eval.options')?.value ?? null,
    targets: blockParam(evalGroup, 'eval.targets')?.value ?? null,
    offline: blockParam(evalGroup, 'eval.offline')?.value ?? null,
    checkpoint_every_steps: Number(blockParam(evalGroup, 'checkpoint.every_steps')?.value ?? 640),
  };
  const partGroup = familyParts.find((g) => g.key === activePart) ?? null;
  useEffect(() => { setPart(''); setPartWords(''); setPartMsg(null); }, [group]);
  useEffect(() => { setPartWords(''); setPartMsg(null); }, [activePart, vals.version]);

  const expGroups = vals.groups
    .map((g) => ({ key: g.key, name: g.name, n: experiment.filter((v) => armGroups(v).includes(g.key)).length, changed: changedByGroup.get(g.key) ?? 0 }))
    .filter((g) => g.n);
  if (experiment.some((v) => armGroups(v).includes('other'))) expGroups.push({ key: 'other', name: 'Other', n: experiment.filter((v) => armGroups(v).includes('other')).length, changed: 0 });
  const riggedGroups = [...new Set(rigged.map((v) => TEST_WORDS[v.metric] ?? metricName(v.metric)))].map((t) => ({ key: t, name: t, n: rigged.filter((v) => (TEST_WORDS[v.metric] ?? metricName(v.metric)) === t).length }));

  const shownExperiment = group === 'all' ? experiment : experiment.filter((v) => armGroups(v).includes(group));
  const shownRigged = group === 'all' ? rigged : rigged.filter((v) => (TEST_WORDS[v.metric] ?? metricName(v.metric)) === group);
  const showValue = (params: string[]) => { onKlass('base'); setGroup('all'); setFocus(params[0] ?? null); };
  const pick = (k: Klass) => { onKlass(k); setGroup('all'); };
  const approveAll = async () => {
    if (!allWords.trim()) { setAllMsg('enter Justin’s words first'); return; }
    setAllBusy(true); setAllMsg(null);
    try {
      for (const g of activeGroups) {
        const r = await post('/api/charter/approve_part', { size, version: vals.version, part: g.key, said: allWords });
        if (!r.ok) { setAllMsg(r.data.error || `refused at ${g.name}`); setAllBusy(false); reload(); return; }
      }
      setAllMsg(`signed every active part (${activeTotal} values)`);
      setAllWords('');
      reload();
    } finally { setAllBusy(false); }
  };
  const signOffAll = async () => {
    if (!allWords.trim()) { setAllMsg('enter Justin’s words first'); return; }
    const ok = await confirmDialog('Sign off v0.1 and make it the current charter? Every active value is signed.', { title: 'Sign off v0.1?', ok: 'Sign off' });
    if (!ok) return;
    setAllBusy(true); setAllMsg(null);
    try {
      const r = await post('/api/charter/sign_off', { size, version: vals.version, said: allWords });
      setAllMsg(r.ok ? 'v0.1 is signed off and current' : r.data.error || 'refused');
      if (r.ok) { setAllWords(''); reload(); }
    } finally { setAllBusy(false); }
  };
  const approveShape = async () => {
    if (!shapeGroup) return;
    if (!partWords.trim()) {
      setPartMsg('enter Justin’s words first: the whole shape cannot be signed without them');
      shapeWordsRef.current?.focus();
      return;
    }
    const r = await post('/api/charter/approve_part', { size, version: vals.version, part: 'shape', said: partWords });
    setPartMsg(r.ok ? `signed the whole shape: ${r.data.approved} value${r.data.approved === 1 ? '' : 's'}` : r.data.error || 'refused');
    if (r.ok) { setPartWords(''); reload(); }
  };
  const openForms = [...new Set(experiment.flatMap((a) => a.proves))].filter((k) => !fields.find((f) => f.key === k)?.locked);

  return (
    <section className={cardCls(false, 'panel')} id={`charter-${c.key}`}>
      <h2>
        {c.name}{' '}
        <span className="note">one charter, {c.variants.length} arms; the base is judged on {metricWords(c.metric)}</span>
      </h2>

      <VersionStrip cv={cv} size={size} onDone={reload} onPick={pickVersion} />

      {strip ? <div className="s mt-1"><b className="text-foreground">{strip}</b>{meta ? <span className="text-muted-foreground"> · v{meta.version} {meta.status}</span> : null}</div> : null}
      {meta?.note ? <div className="s text-muted-foreground">{meta.note}</div> : null}
      {parentValues ? <VersionDiff cv={cv} parent={parentValues} arms={arms} control={control} better={c.better} /> : null}

      <div className="grid gap-2 mt-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))' }}>
        {CLASSES.map((k) => {
          const n = k.key === 'base' ? values.length : k.key === 'experiment' ? experiment.length : rigged.length;
          const sub = k.key === 'base' ? `${signedCount} signed` : k.key === 'experiment' ? `${wins} beat their parent` : `${tests.length} test${tests.length === 1 ? '' : 's'}`;
          const on = klass === k.key;
          return (
            <Tip key={k.key} label={k.about}><button onClick={() => pick(k.key)} aria-pressed={on}
              className={`text-left ${cardCls(false, 'gap-0.5')} ${on ? 'border-primary ring-1 ring-primary/40' : ''}`}
             >
              <div className="flex items-baseline justify-between gap-2"><b>{k.name}</b><span className="note">{n}</span></div>
              <div className="s text-muted-foreground">{sub}</div>
            </button></Tip>
          );
        })}
      </div>

      {/* the level below the class: the part of the boat, in the same card style (15 November, Justin: "under base we should
          have that same style of card for shape, feed forward, normalisation etc so I can select base and then the part I want
          to review and then if I click experiment and rigged i should see how the charter has changed within those tabs") */}
      <div className="grid gap-2 mt-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))' }}>
        <Tip label={klass === 'base' ? 'every part of the boat' : klass === 'experiment' ? 'every experiment arm' : 'every rigged arm'}><button onClick={() => setGroup('all')} aria-pressed={group === 'all'}
          className={`text-left ${cardCls(false, 'gap-0.5')} ${group === 'all' ? 'border-primary ring-1 ring-primary/40' : ''}`}
         >
          <div className="flex items-baseline justify-between gap-2"><b>All</b><span className="note">{klass === 'base' ? values.length : klass === 'experiment' ? experiment.length : rigged.length}</span></div>
          <div className="s text-muted-foreground">{klass === 'base' ? 'every part' : 'every arm'}</div>
        </button></Tip>
        {(klass === 'base' ? baseFamilies : klass === 'experiment' ? expGroups : riggedGroups).map((g) => {
          const on = group === g.key;
          const changed = 'changed' in g ? (g as { changed: number }).changed : 0;
          const gloss = 'gloss' in g ? (g as { gloss?: string | null }).gloss : undefined;
          return (
            <Tip key={g.key} label={klass === 'base' ? (gloss || 'this family of the boat') : klass === 'experiment' ? 'the component of the base this arm changes' : 'the test this rigged arm is judged on'}><button onClick={() => setGroup(g.key)} aria-pressed={on}
              className={`text-left ${cardCls(false, 'gap-0.5')} ${on ? 'border-primary ring-1 ring-primary/40' : ''}`}
             >
              <div className="flex items-baseline justify-between gap-2"><b className="truncate">{g.name}</b><span className="note">{g.n}</span></div>
              <div className="s text-muted-foreground">
                {klass === 'base' ? <>value{g.n === 1 ? '' : 's'}{changed ? <span className="text-primary"> · {changed} changed</span> : null}</> : <>{klass === 'experiment' ? 'arm' : 'test'}{g.n === 1 ? '' : 's'}{changed ? <span className="text-primary"> · {changed} value{changed === 1 ? '' : 's'} changed</span> : null}</>}
              </div>
            </button></Tip>
          );
        })}
      </div>

      {klass === 'base' && group === 'training' ? (
        <TrainingPipeline preset={size} version={viewing} fields={rawFields}
          pretraining={meta?.status === 'draft' ? (<>
            <DraftOptimiser size={size} version={vals.version} value={optimiserValue} onSaved={reload} />
            <DraftSchedule size={size} version={vals.version} value={scheduleValue} onSaved={reload} />
            <DraftTeaching size={size} version={vals.version} value={teachingValue} onSaved={reload} />
            <DraftTraining size={size} version={vals.version} value={{
              context: Number(rawFields.find((f) => f.key === 'model.context')?.value || 1024),
              batch: Number(rawFields.find((f) => f.key === 'optim.batch_tokens')?.value || 32768),
              checkpoint: Number(rawFields.find((f) => f.key === 'checkpoint.every_steps')?.value || 640),
              readings: (Array.isArray(rawFields.find((f) => f.key === 'eval.evaluators')?.value) ? rawFields.find((f) => f.key === 'eval.evaluators')?.value : []) as string[],
            }} onSaved={reload} />
            <DraftStretch size={size} version={vals.version} context={Number(rawFields.find((f) => f.key === 'model.context')?.value || 1024)}
              value={(() => { const p = vals.groups.flatMap((g) => g.params).find((x) => x.param === 'model.stretch'); return p?.value ?? null; })()} onSaved={reload} />
          </>) : undefined}
          posttraining={<DraftPostTraining size={size} version={vals.version} value={(() => {
            const p = vals.groups.flatMap((g) => g.params).find((x) => x.param === 'post');
            return p?.value ?? null;
          })()} onSaved={reload} />}
        />
      ) : null}

      {klass === 'base' && group !== 'training' ? (
        <div className="mt-2">
          {meta?.status === 'draft' && familyParts.length ? (
            <div className="grid gap-2 mt-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))' }}>
              {familyParts.map((g) => {
                const on = activePart === g.key;
                const signed = g.params.filter((p) => p.state === 'signed').length;
                return (
                  <Tip key={g.key} label={`this part of the ${group}`}><button onClick={() => setPart(g.key)} aria-pressed={on}
                    className={`text-left ${cardCls(false, 'gap-0.5')} ${on ? 'border-primary ring-1 ring-primary/40' : ''}`}
                   >
                    <div className="flex items-baseline justify-between gap-2"><b className="truncate">{g.name}</b><span className="note">{g.params.length}</span></div>
                    <div className="s text-muted-foreground">
                      {g.params.every((p) => p.state === 'signed') ? 'approved' : `${signed}/${g.params.length} signed`}
                    </div>
                  </button></Tip>
                );
              })}
            </div>
          ) : null}
          {meta?.status === 'draft' ? (
            <details className="mt-2" id="configure-draft" open>
              <summary className="s cursor-pointer"><b>Configure this draft</b> <span className="note">the part cards above choose what is shown; the Shape is the only part signed for now</span></summary>
              {activePart === 'shape' || !partGroup ? (
                <>
                  <DraftShape size={size} version={vals.version} shape={vals.shape} onSaved={reload} />
                  <div className="s flex flex-wrap items-center gap-2 border-t border-line pt-2 mt-2">
                    <b>Shape</b>
                    <span className={shapeApproved ? 'text-good' : 'text-muted-foreground'}>
                      {shapeApproved ? 'approved — the whole shape is signed' : `${shapeSigned}/${shapeGroup?.params.length ?? 0} signed`}
                    </span>
                    {shapeApproved ? null : (
                      <>
                        <span className="text-muted-foreground">Justin's words (required):</span>
                        <input ref={shapeWordsRef} className={fieldCls('w-72')} placeholder="Justin's words to sign the whole shape" value={partWords} onChange={(e) => setPartWords(e.target.value)} aria-label="Justin's words to sign the whole shape" />
                        <button className={btnCls()} onClick={approveShape}>sign off the whole shape</button>
                      </>
                    )}
                    {partMsg ? <span className="note">{partMsg}</span> : null}
                  </div>
                </>
              ) : activePart === 'depth' && partGroup ? (
                <>
                  <DraftDepth size={size} version={vals.version} value={depthValue} onSaved={reload} />
                  <div className="s text-muted-foreground">Depth is configurable here; signing is still Shape-only for now.</div>
                </>
              ) : activePart === 'mixing' && partGroup ? (
                <>
                  <DraftMixing size={size} version={vals.version} value={mixingValue} onSaved={reload} />
                  <div className="s text-muted-foreground">Mixing is configurable here; signing is still Shape-only for now.</div>
                </>
              ) : activePart === 'blocks' && partGroup ? (
                <>
                  <DraftBlocks size={size} version={vals.version} value={blocksValue} onSaved={reload} />
                  <div className="s text-muted-foreground">Blocks are configurable here; signing is still Shape-only for now.</div>
                </>
              ) : activePart === 'embeddings' && partGroup ? (
                <>
                  <DraftEmbeddings size={size} version={vals.version} value={embeddingsValue} onSaved={reload} />
                  <div className="s text-muted-foreground">Embeddings are configurable here; signing is still Shape-only for now.</div>
                </>
              ) : activePart === 'tokeniser' && partGroup ? (
                <>
                  <DraftTokeniser size={size} version={vals.version} value={tokeniserValue} onSaved={reload} />
                  <div className="s text-muted-foreground">The tokeniser is configurable here; signing is still Shape-only for now.</div>
                </>
              ) : activePart === 'reading' && partGroup ? (
                <>
                  <DraftReading size={size} version={vals.version} value={readingValue} onSaved={reload} />
                  <div className="s text-muted-foreground">What it reads is configurable here; signing is still Shape-only for now.</div>
                </>
              ) : activePart === 'optimiser' && partGroup ? (
                <>
                  <DraftOptimiser size={size} version={vals.version} value={optimiserValue} onSaved={reload} />
                  <div className="s text-muted-foreground">The optimiser is configurable here; signing is still Shape-only for now.</div>
                </>
              ) : activePart === 'schedule' && partGroup ? (
                <>
                  <DraftSchedule size={size} version={vals.version} value={scheduleValue} onSaved={reload} />
                  <div className="s text-muted-foreground">The schedule is configurable here; signing is still Shape-only for now.</div>
                </>
              ) : activePart === 'teaching' && partGroup ? (
                <>
                  <DraftTeaching size={size} version={vals.version} value={teachingValue} onSaved={reload} />
                  <div className="s text-muted-foreground">Teaching is configurable here; signing is still Shape-only for now.</div>
                </>
              ) : activePart === 'evaluation' && partGroup ? (
                <>
                  <DraftEvaluation size={size} version={vals.version} value={evaluationValue} onSaved={reload} />
                  <div className="s text-muted-foreground">Evaluation is configurable here; signing is still Shape-only for now.</div>
                </>
              ) : (
                <div className="mt-1">
                  <div className="s text-muted-foreground">Signing is Shape-only for now; these {partGroup.name} values are read-only here.</div>
                  <div className="grid gap-0.5 mt-2">
                    {partGroup.params.map((p) => (
                      <div key={p.param} className="grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-0.5 rounded px-1 py-0.5">
                        <span className={pillCls(STATE_PILL[p.state])}>{p.state}</span>
                        <div className="min-w-0">
                          <span title={p.gloss}>{p.label}</span> <span className="s mono text-muted-foreground">{p.param}</span>
                          <div className="break-words">{p.written ? humanValue(p.param, p.words, p.value) : <span className="text-muted-foreground">not written</span>}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </details>
          ) : (
            <ValueTable cv={cv} size={size} focus={focus} only={group === 'all' ? null : group}
              status={meta?.status ?? 'current'} onSigned={reload} />
          )}
          {meta?.status === 'draft' ? (
            <div className="s mt-2 rounded border border-border p-2">
              <div className="flex flex-wrap items-center gap-2">
                <b>v0.1 sign-off</b>
                <span className={activeSigned === activeTotal ? 'text-good' : 'text-muted-foreground'}>{activeSigned}/{activeTotal} active values signed</span>
                <span className="text-muted-foreground">every part, not just the Shape</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <input className={fieldCls('w-72')} placeholder="Justin's words to sign the whole charter" value={allWords} onChange={(e) => setAllWords(e.target.value)} aria-label="Justin's words to sign the whole charter" />
                {activeSigned === activeTotal ? (
                  <button className={btnCls()} disabled={allBusy} onClick={signOffAll}>{allBusy ? 'signing…' : 'sign off v0.1'}</button>
                ) : (
                  <button className={btnCls()} disabled={allBusy} onClick={approveAll}>{allBusy ? 'signing…' : 'approve every active part'}</button>
                )}
                {allMsg ? <span className="note">{allMsg}</span> : null}
              </div>
              <div className="text-muted-foreground mt-1">Approving every part signs all {activeTotal} active values with the same words.</div>
            </div>
          ) : null}
          {openForms.length ? <div className="s mt-2">Open, and proved by the experiment: {openForms.map((k) => fields.find((f) => f.key === k)?.name || k).join(', ')}.</div> : null}
          {baseArm ? <div className="mt-2"><VariantCard v={baseArm} control={control} arms={arms} better={c.better} metric={c.metric} onShowValues={showValue} /></div> : null}
        </div>
      ) : null}

      {klass === 'experiment' ? (
        <div className="mt-2">
          {experiment.length ? (
            <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))' }}>
              {shownExperiment.map((v) => <VariantCard key={v.key} v={v} control={control} arms={arms} better={c.better} metric={c.metric} onShowValues={showValue} />)}
            </div>
          ) : <div className={emptyCls()}>no experiment arm is on version {viewing} yet{meta?.parent ? `: they are on v${meta.parent}, and a rebase renders them on this version` : ''}.</div>}
          {viewing === cv.current ? (
            <details className="mt-3" id="roll"><summary className="s cursor-pointer">Make the next version from the arms that win</summary>
              <Roll arms={experiment} control={control} cv={cv} size={size} better={c.better} onDone={(v) => { reload(); pickVersion(v); }} />
            </details>
          ) : null}
          {viewing === cv.current ? (
            <details className="mt-2" id="armdesigner"><summary className="s cursor-pointer">Add an arm to the {size}</summary>
              <ArmDesigner key={cv.viewing} size={size} version={vals.version} base={vals.shape} depth={depthValue} mixing={mixingValue} blocks={blocksValue} embeddings={embeddingsValue} tokeniser={tokeniserValue} reading={readingValue} optimiser={optimiserValue} schedule={scheduleValue} teaching={teachingValue} evaluation={evaluationValue} onAdded={reload} />
            </details>
          ) : null}
        </div>
      ) : null}

      {klass === 'rigged' ? (
        <div className="mt-2">
          {rigged.length ? (
            <>
              {rigged[0]?.label ? <div className={alertCls('no')}>{rigged[0].label}</div> : null}
              {shownRigged[0]?.bar ? <div className="s mt-1"><span className="text-muted-foreground">the bar:</span> {shownRigged[0].bar}</div> : null}
              <div className="grid gap-2 mt-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))' }}>
                {shownRigged.map((v) => <VariantCard key={v.key} v={v} control={control} arms={arms} better={c.better} metric={c.metric} onShowValues={showValue} />)}
              </div>
            </>
          ) : <div className={emptyCls()}>no rigged arm is on version {viewing}.</div>}
        </div>
      ) : null}
    </section>
  );
}

function Roll({ arms, control, cv, size, better, onDone }: { arms: Variant[]; control: Variant | null; cv: CharterVersions; size: string; better: 'lower' | 'higher'; onDone: (v: number) => void }) {
  const cur = cv.current;
  const rollable = arms.filter((a) => a.kind === 'experiment' && a.version === cur && compare(a, parentOf(a, arms, control), better)?.verdict === 'wins');
  const [pick, setPick] = useState<string[]>([]);
  const [words, setWords] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  if (cur == null) return null;
  const go = async (sign: boolean) => {
    const r = await post('/api/charter/roll', { size, from_arms: pick, sign, said: words });
    if (r.ok) { setMsg(`version ${r.data.version} drafted (${r.data.signed ? 'signed' : 'open'}): ${(r.data.changed || []).join(', ')}`); if (r.data.version != null) onDone(r.data.version); }
    else setMsg(r.data.error || 'refused');
  };
  return (
    <div className="mt-1">
      <div className="s">A draft changes nothing until Justin makes it current; a signed value is changed only by a new signature (his words). A rigged arm never feeds a roll. Only arms that beat the arm they were built on are offered.</div>
      {rollable.length
        ? <div className="flex flex-wrap gap-2">
            {rollable.map((a) => (
              <label key={a.key} className="flex items-center gap-1 s">
                <input type="checkbox" checked={pick.includes(a.key)} onChange={(e) => setPick(e.target.checked ? [...pick, a.key] : pick.filter((k) => k !== a.key))} />
                {a.name} <span className="note">{ownRows(a, parentOf(a, arms, control)).map((d) => d.label).join(', ')}</span>
              </label>
            ))}
          </div>
        : <div className="note">No arm on version {cur} beats the arm it was built on yet.</div>}
      <div className="flex flex-wrap items-center gap-2 mt-1">
        <input className={fieldCls('w-72')} placeholder="Justin's words (needed to sign)" value={words} onChange={(e) => setWords(e.target.value)} aria-label="Justin's words" />
        <button className={btnCls()} disabled={!pick.length} onClick={() => go(false)}>draft the next version</button>
        <button className={btnCls()} disabled={!pick.length || !words.trim()} onClick={() => go(true)} title="draft it with the changed values signed in his words">draft and sign</button>
        <a className="s" href="/components">the component catalogue</a>
      </div>
      {msg ? <div className="note">{msg}</div> : null}
    </div>
  );
}

function Benchmarks({ rows, size }: { rows: Benchmark[]; size: string }) {
  return (
    <section className={cardCls(false, 'panel')} id="sizebenchmarks">
      <h2>Where the {size} stands <span className="note">each test the size is judged on: the best reading by any finished voyage of this size (or a variant of its shape), how many voyages were read on it, and the bar beside it with where that bar comes from</span></h2>
      <div className="scroll">
        <table className={tableCls.table}>
          <thead className={tableCls.head}><tr className={tableCls.row}>
            <th className={tableCls.th}>test</th><th className={tableCls.th}>what it reads</th><th className={tableCls.th}>best {size}</th>
            <th className={tableCls.th}>voyages read</th><th className={tableCls.th}>the bar</th><th className={tableCls.th}>where the bar comes from</th>
          </tr></thead>
          <tbody className={tableCls.body}>
            {rows.map((b) => {
              const above = b.best != null && b.bar_value != null ? (b.better === 'lower' ? b.best < b.bar_value : b.best > b.bar_value) : null;
              return (
                <tr key={b.key} className={tableCls.row}>
                  <td className={tableCls.td}><b>{b.name}</b><div className="s">{b.better} is better · {b.unit}</div></td>
                  <td className={tableCls.td}><span className="s">{b.about}</span></td>
                  <td className={tableCls.td}>
                    {b.best == null ? <span className={pillCls('')}>never read</span> : <><b>{fmt(b.best, b.metric)}</b><div className="s mono">{b.best_run}</div></>}
                  </td>
                  <td className={tableCls.td}>{b.read_by}</td>
                  <td className={tableCls.td}>
                    {b.bar_model ? <><b>{fmt(b.bar_value, b.metric)}</b> <span className="s">{b.bar_model}</span></> : '–'}
                    {above == null ? null : <div className="s">{above ? 'past it' : 'short of it'}</div>}
                  </td>
                  <td className={tableCls.td}><span className="s">{b.bar_basis}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="s mt-1">A best reading is the best of every voyage, so it is flattered by the number read: on chaining, one voyage in {rows.find((b) => b.key === 'chaining')?.read_by ?? 'many'} landing past the noise is not chaining.</div>
    </section>
  );
}

function Findings({ rows, size }: { rows: Finding[]; size: string }) {
  return (
    <section className={cardCls(false, 'panel')} id="sizefindings">
      <h2>What the {size} has shown <span className="note">topic by topic, with the voyages behind each and their readings from the ledger; <b>measured</b>: {STATUS_WORDS.measured} · <b>open</b>: {STATUS_WORDS.open} · <b>not measured</b>: {STATUS_WORDS['not measured']}</span></h2>
      <div className="grid gap-3">
        {rows.map((f) => (
          <div key={f.key} className="border-t border-border pt-2 first:border-t-0 first:pt-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <b>{f.topic}</b><span className={pillCls(STATUS_TONE[f.status] ?? '')} title={STATUS_WORDS[f.status]}>{f.status}</span>
            </div>
            <p className="m-0 mt-1">{f.finding}</p>
            <div className="s mt-0.5">{f.detail}</div>
            <Readings rows={f.readings} metric={f.metric} />
            {f.next ? <div className="s mt-1"><span className="text-muted-foreground">next:</span> {f.next}</div> : null}
          </div>
        ))}
      </div>
    </section>
  );
}

interface CharterPostData {
  error?: string;
  blockers?: string[];
  version?: number;
  cleared?: number;
  login?: boolean;
  signed?: boolean;
  changed?: string[];
  [key: string]: unknown;
}

// The charter routes answer a refusal as a body (`error`, `blockers`) that the panel shows: ApiError keeps it in `data`.
async function post(path: string, body: unknown): Promise<{ ok: boolean; data: CharterPostData }> {
  try {
    return { ok: true, data: ((await api.post(path, body, { allowEmpty: true })) ?? {}) as CharterPostData };
  } catch (e) {
    return { ok: false, data: ((e as ApiError).data ?? { error: (e as Error).message }) as CharterPostData };
  }
}

export default function SizeCharters({ preset, active, version, onVersion, klass, onKlass }: {
  preset: string; active: boolean; version: number | null; onVersion: (v: number | null) => void;
  klass: Klass; onKlass: (k: Klass) => void;
}) {
  const [tick, setTick] = useState(0);
  const url = preset ? `/api/class_charters?preset=${encodeURIComponent(preset)}${version ? `&version=${version}` : ''}${tick ? `&_=${tick}` : ''}` : null;
  const d = useApi<Payload>(url, 60000, active && !!preset);
  const cv = d.data?.charter_versions ?? null;
  const viewing = cv?.viewing ?? null;
  const parentVersion = cv?.versions.find((v) => v.version === viewing)?.parent ?? null;
  const pv = useApi<Payload>(parentVersion && preset ? `/api/class_charters?preset=${encodeURIComponent(preset)}&version=${parentVersion}` : null, 0, active && !!preset && !!parentVersion);
  // the arms' readings live on the version they sailed on: when a draft is viewed, read them from the current one
  const curVersion = cv?.current ?? null;
  const readFrom = viewing != null && curVersion != null && viewing !== curVersion ? curVersion : null;
  const rv = useApi<Payload>(readFrom && preset ? `/api/class_charters?preset=${encodeURIComponent(preset)}&version=${readFrom}` : null, 0, active && !!preset && !!readFrom);
  if (!d.data) {
    return <section className={cardCls(false, 'panel')}><div className={emptyCls()}>{d.error ? `could not read the charters: ${d.error}` : 'reading the charters…'}</div></section>;
  }
  const { charters, size } = d.data;
  const parentValues = parentVersion ? (pv.data?.charter_versions?.values ?? null) : null;
  const currentVariants = readFrom ? (rv.data?.charters?.[0]?.variants ?? null) : null;
  return (
    <>
      {charters.length && cv
        ? charters.map((c) => <CharterCard key={c.key} c={c} fields={d.data!.base_fields || []} cv={cv} parentValues={parentValues} currentVariants={currentVariants} size={preset}
            reload={() => setTick((t) => t + 1)} pickVersion={onVersion} klass={klass} onKlass={onKlass} />)
        : <section className={cardCls(false, 'panel')}><div className={emptyCls()}>no charter is drawn for the {size} yet</div></section>}
    </>
  );
}
