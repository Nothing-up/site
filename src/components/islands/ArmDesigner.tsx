// The arm designer (14 November; Justin: "once we have set the depth and the width, the UI must allow us to configure options at the
// row and column level, it's a much more intuitive user experience"). With the layers and width set, the model is a grid: a row a
// layer, a column a slot (what mixes, what feeds forward). A cell sets one slot of one layer; a row's menu sets a whole layer; a
// column's menu sets that slot in every layer. The grid is written as the arm's `model.layout` and `model.ffn_layout` (the
// per-layer lists the extended model reads, thorp/models/gpt_ext.py), against the charter version being shown; "Add the arm" POSTs
// /api/charter/arm, which validates it, renders its specs and queues nothing. PROVISIONAL: this is one reading of "row and column
// level"; the slots are the two the model has per layer today.

import { useEffect, useMemo, useState } from 'react';
import { alertCls, btnCls, cardCls, fieldCls, pillCls, selectCls } from '@/lib/ui';
import { postJSON } from '@/lib/format';
import ShapeFields, { type ShapeValue } from './ShapeFields';
import DepthFields, { type DepthValue } from './DepthFields';
import MixingFields, { type MixingValue } from './MixingFields';
import BlocksFields, { type BlocksValue } from './BlocksFields';
import EmbeddingsFields, { type EmbeddingsValue } from './EmbeddingsFields';
import TokeniserFields, { type TokeniserValue } from './TokeniserFields';
import ReadingFields, { type ReadingValue } from './ReadingFields';
import OptimiserFields, { type OptimiserValue } from './OptimiserFields';
import ScheduleFields, { type ScheduleValue } from './ScheduleFields';
import TeachingFields, { type TeachingValue } from './TeachingFields';
import EvaluationFields, { type EvaluationValue } from './EvaluationFields';
import { Select } from '@/components/ui/select';

export type Shape = { layers: number; width: number; heads: number; kv_heads?: number; head_dim?: number | null; context?: number; stretch?: { to?: number; at?: number } | null; backend?: string; layout?: unknown; ffn_layout?: unknown; mixer?: string; feed_forward?: string };

const MIXERS: [string, string][] = [
  ['attn', 'attention'], ['ssm', 'Mamba-2 (SSM)'], ['deltanet', 'Gated DeltaNet'], ['parallel', 'attention ∥ SSM'], ['ffn_only', 'none (feed-forward only)'],
];
const FFNS: [string, string][] = [
  ['gelu', 'GELU'], ['swiglu', 'SwiGLU'], ['relu2', 'squared ReLU'], ['geglu', 'GeGLU'], ['moe', 'mixture of experts'], ['none', 'none'],
];
const ROW_PRESETS: { label: string; mixer: string; ffn: string }[] = [
  { label: 'attention + GELU (the hull)', mixer: 'attn', ffn: 'gelu' },
  { label: 'attention + SwiGLU', mixer: 'attn', ffn: 'swiglu' },
  { label: 'Mamba-2 + GELU', mixer: 'ssm', ffn: 'gelu' },
  { label: 'DeltaNet + SwiGLU', mixer: 'deltanet', ffn: 'swiglu' },
  { label: 'attention ∥ SSM + SwiGLU', mixer: 'parallel', ffn: 'swiglu' },
  { label: 'feed-forward only', mixer: 'ffn_only', ffn: 'gelu' },
  { label: 'attention, no feed-forward', mixer: 'attn', ffn: 'none' },
];

export type Delta = Record<string, unknown>;

/** The delta a grid writes: layers and width when they differ from the version's, the two layer lists unless every layer is the hull's
 *  attention and GELU, and the expert settings when a layer uses them. Pure, so the page and its test read the same. */
export function gridDelta(base: Shape, shape: Shape, mixers: string[], ffns: string[], moe: { experts: number; top_k: number }): Delta {
  const d: Delta = {};
  for (const k of ['layers', 'width', 'heads', 'kv_heads', 'head_dim', 'context', 'stretch', 'backend'] as const) {
    if (JSON.stringify(shape[k] ?? null) !== JSON.stringify(base[k] ?? null)) d[`model.${k}`] = shape[k] ?? null;
  }
  const plain = mixers.every((m) => m === 'attn') && ffns.every((f) => f === 'gelu');
  if (!plain) {
    d['model.layout'] = mixers.slice(0, shape.layers);
    d['model.ffn_layout'] = ffns.slice(0, shape.layers);
  }
  if (ffns.slice(0, shape.layers).includes('moe')) d['model.moe'] = { experts: moe.experts, top_k: moe.top_k };
  return d;
}

export default function ArmDesigner({ size, version, base, depth: depthBase, mixing: mixingBase, blocks: blocksBase, embeddings: embeddingsBase, tokeniser: tokeniserBase, reading: readingBase, optimiser: optimiserBase, schedule: scheduleBase, teaching: teachingBase, evaluation: evaluationBase, onAdded }: { size: string; version: number; base: Shape; depth: DepthValue; mixing: MixingValue; blocks: BlocksValue; embeddings: EmbeddingsValue; tokeniser: TokeniserValue; reading: ReadingValue; optimiser: OptimiserValue; schedule: ScheduleValue; teaching: TeachingValue; evaluation: EvaluationValue; onAdded: () => void }) {
  const [shape, setShape] = useState<Shape>(base);
  const [depth, setDepth] = useState<DepthValue>(depthBase);
  const [mixing, setMixing] = useState<MixingValue>(mixingBase);
  const [blocks, setBlocks] = useState<BlocksValue>(blocksBase);
  const [embeddings, setEmbeddings] = useState<EmbeddingsValue>(embeddingsBase);
  const [tokeniser, setTokeniser] = useState<TokeniserValue>(tokeniserBase);
  const [reading, setReading] = useState<ReadingValue>(readingBase);
  const [optimiser, setOptimiser] = useState<OptimiserValue>(optimiserBase);
  const [schedule, setSchedule] = useState<ScheduleValue>(scheduleBase);
  const [teaching, setTeaching] = useState<TeachingValue>(teachingBase);
  const [evaluation, setEvaluation] = useState<EvaluationValue>(evaluationBase);
  const [clearScaffold, setClearScaffold] = useState(false);
  const [mixers, setMixers] = useState<string[]>(() => Array(base.layers).fill('attn'));
  const [ffns, setFfns] = useState<string[]>(() => Array(base.layers).fill('gelu'));
  const [moe, setMoe] = useState({ experts: 4, top_k: 2 });
  const [key, setKey] = useState('');
  const [why, setWhy] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // the grid follows the depth: more layers repeat the last, fewer drop the end
  const resize = (n: number) => {
    const m = Math.max(1, Math.min(96, n || 1));
    setShape((s) => ({ ...s, layers: m }));
    setMixers((a) => Array.from({ length: m }, (_, i) => a[i] ?? a[a.length - 1] ?? 'attn'));
    setFfns((a) => Array.from({ length: m }, (_, i) => a[i] ?? a[a.length - 1] ?? 'gelu'));
  };
  const delta = useMemo(() => {
    const d = gridDelta(base, shape, mixers, ffns, moe);
    for (const k of ['loop', 'value_residual', 'unet_skips', 'share'] as const) {
      if (JSON.stringify(depth[k] ?? null) !== JSON.stringify(depthBase[k] ?? null)) d[`model.${k}`] = depth[k] ?? null;
    }
    for (const k of ['mixer', 'window', 'mamba', 'deltanet', 'positions', 'rope_base'] as const) {
      if (JSON.stringify(mixing[k] ?? null) !== JSON.stringify(mixingBase[k] ?? null)) d[`model.${k}`] = mixing[k] ?? null;
    }
    if (clearScaffold && ['mamba2', 'deltanet', 'kda'].includes(mixing.mixer)) {
      d['optim.scaffold.heads'] = [];
      d['optim.scaffold.riddles'] = {};
    }
    for (const k of ['feed_forward', 'ffn_ratio', 'moe', 'norm', 'qk_norm', 'norm_place'] as const) {
      if (JSON.stringify(blocks[k] ?? null) !== JSON.stringify(blocksBase[k] ?? null)) d[`model.${k}`] = blocks[k] ?? null;
    }
    for (const k of ['embeddings', 'embed_dim', 'biases'] as const) {
      if (JSON.stringify(embeddings[k] ?? null) !== JSON.stringify(embeddingsBase[k] ?? null)) d[`model.${k}`] = embeddings[k] ?? null;
    }
    for (const k of ['kind', 'vocab', 'byte_fallback', 'train_on', 'symbols'] as const) {
      if (JSON.stringify(tokeniser[k] ?? null) !== JSON.stringify(tokeniserBase[k] ?? null)) d[`tokeniser.${k}`] = tokeniser[k] ?? null;
    }
    for (const k of ['recipe', 'passes', 'order', 'clean', 'refuse', 'opt_in'] as const) {
      if (JSON.stringify(reading[k] ?? null) !== JSON.stringify(readingBase[k] ?? null)) d[`data.${k}`] = reading[k] ?? null;
    }
    for (const k of ['name', 'lr', 'betas', 'weight_decay', 'grad_clip', 'precision', 'batch_tokens', 'muon', 'z_loss'] as const) {
      if (JSON.stringify(optimiser[k] ?? null) !== JSON.stringify(optimiserBase[k] ?? null)) d[`optim.${k}`] = optimiser[k] ?? null;
    }
    for (const k of ['schedule', 'warmup_steps', 'min_lr_ratio', 'cooldown'] as const) {
      if (JSON.stringify(schedule[k] ?? null) !== JSON.stringify(scheduleBase[k] ?? null)) d[`optim.${k}`] = schedule[k] ?? null;
    }
    for (const k of ['weight', 'hold', 'fade', 'release', 'floor'] as const) {
      if (JSON.stringify(teaching[k] ?? null) !== JSON.stringify(teachingBase[k] ?? null)) d[`optim.scaffold.${k}`] = teaching[k] ?? null;
    }
    for (const k of ['sets', 'every_steps', 'evaluators', 'light'] as const) {
      if (JSON.stringify(evaluation[k] ?? null) !== JSON.stringify(evaluationBase[k] ?? null)) d[`eval.${k}`] = evaluation[k] ?? null;
    }
    if (evaluation.checkpoint_every_steps !== evaluationBase.checkpoint_every_steps) d['checkpoint.every_steps'] = evaluation.checkpoint_every_steps;
    return d;
  }, [base, shape, mixers, ffns, moe, depth, depthBase, mixing, mixingBase, clearScaffold, blocks, blocksBase, embeddings, embeddingsBase, tokeniser, tokeniserBase, reading, readingBase, optimiser, optimiserBase, schedule, scheduleBase, teaching, teachingBase, evaluation, evaluationBase]);
  const setCell = (col: 'mixer' | 'ffn', i: number, v: string) =>
    (col === 'mixer' ? setMixers : setFfns)((a) => a.map((x, j) => (j === i ? v : x)));
  const setColumn = (col: 'mixer' | 'ffn', v: string) => v && (col === 'mixer' ? setMixers : setFfns)((a) => a.map(() => v));
  const setRow = (i: number, idx: string) => {
    const p = ROW_PRESETS[Number(idx)];
    if (!p) return;
    setMixers((a) => a.map((x, j) => (j === i ? p.mixer : x)));
    setFfns((a) => a.map((x, j) => (j === i ? p.ffn : x)));
  };
  const changed = Object.keys(delta);
  const [problems, setProblems] = useState<string[]>([]);
  useEffect(() => {
    if (!changed.length) { setProblems([]); return; }
    const t = window.setTimeout(() => {
      void postJSON('/api/charter/validate', { size, version, delta })
        .then((d: unknown) => setProblems((d as { problems?: string[] } | null)?.problems || []))
        .catch((e: unknown) => setProblems([String(e instanceof Error ? e.message : e)]));
    }, 250);
    return () => window.clearTimeout(t);
  }, [size, version, JSON.stringify(delta)]);  // eslint-disable-line react-hooks/exhaustive-deps
  const add = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/charter/arm', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ size, version, key, sets: delta, proves: changed, why, name: key.replace(/-/g, ' '), kind: 'experiment' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) { setMsg(`added ${data.arm}: ${data.specs.map((s: { name: string }) => s.name).join(', ')}. Nothing is queued.`); onAdded(); }
      else setMsg(data.error || 'refused');
    } finally { setBusy(false); }
  };

  return (
    <div className={cardCls(false, 'gap-2')} id="arm-designer">
      <b>Design an arm on version {version}</b>
      <div className="s">Set the depth and the width, then shape the layers: a cell sets one slot of one layer, a row's menu sets a whole layer, a column's menu sets that slot in every layer. The grid is written as the arm's <span className="mono">model.layout</span> and <span className="mono">model.ffn_layout</span>.</div>
      <ShapeFields value={shape as ShapeValue} showLayout={false}
        onChange={(param, v) => {
          if (param === 'model.layers') { resize(Number(v)); return; }
          const k = param.split('.')[1] as keyof Shape;
          setShape((s) => ({ ...s, [k]: v }));
        }} />
      <div className="s text-muted-foreground">the version builds {base.layers} layers of {base.width}, {base.heads} heads</div>
      <div className="s mt-2"><b>Depth tools</b></div>
      <DepthFields value={depth} onChange={(param, v) => {
        const k = param.split('.')[1] as keyof DepthValue;
        setDepth((s) => ({ ...s, [k]: v }));
      }} />
      <div className="s mt-2"><b>Mixing</b></div>
      <MixingFields value={mixing} onChange={(param, v) => {
        const k = param.split('.')[1] as keyof MixingValue;
        setMixing((s) => ({ ...s, [k]: v }));
      }} />
      {['mamba2', 'deltanet', 'kda'].includes(mixing.mixer) ? (
        <label className="s flex items-center gap-2"><input type="checkbox" checked={clearScaffold} onChange={(e) => setClearScaffold(e.target.checked)} /> clear the attention-only pins and comparator riddle with this arm</label>
      ) : null}
      <div className="s mt-2"><b>Blocks</b></div>
      <BlocksFields value={blocks} onChange={(param, v) => {
        const k = param.split('.')[1] as keyof BlocksValue;
        setBlocks((s) => ({ ...s, [k]: v }));
      }} />
      <div className="s mt-2"><b>Embeddings</b></div>
      <EmbeddingsFields value={embeddings} onChange={(param, v) => {
        const k = param.split('.')[1] as keyof EmbeddingsValue;
        setEmbeddings((s) => ({ ...s, [k]: v }));
      }} />
      <div className="s mt-2"><b>Tokeniser</b></div>
      <TokeniserFields value={tokeniser} onChange={(param, v) => {
        const k = param.split('.')[1] as keyof TokeniserValue;
        setTokeniser((s) => ({ ...s, [k]: v }));
      }} />
      <div className="s mt-2"><b>What it reads</b></div>
      <ReadingFields value={reading} onChange={(param, v) => {
        const k = param.split('.')[1] as keyof ReadingValue;
        setReading((s) => ({ ...s, [k]: v }));
      }} />
      <div className="s mt-2"><b>Optimiser</b></div>
      <OptimiserFields value={optimiser} onChange={(param, v) => {
        const k = param.split('.')[1] as keyof OptimiserValue;
        setOptimiser((s) => ({ ...s, [k]: v }));
      }} />
      <div className="s mt-2"><b>Schedule</b></div>
      <ScheduleFields value={schedule} onChange={(param, v) => {
        const k = param.split('.')[1] as keyof ScheduleValue;
        setSchedule((s) => ({ ...s, [k]: v }));
      }} />
      <div className="s mt-2"><b>Teaching</b></div>
      <TeachingFields value={teaching} onChange={(param, v) => {
        const k = param.split('.')[2] as keyof TeachingValue;
        setTeaching((s) => ({ ...s, [k]: v }));
      }} />
      <div className="s mt-2"><b>Evaluation</b></div>
      <EvaluationFields value={evaluation} onChange={(param, v) => {
        const k = param.split('.')[1] as keyof EvaluationValue;
        setEvaluation((s) => ({ ...s, [k]: v }));
      }} />
      <div className="scroll">
        <table className="text-sm" aria-label="layer grid">
          <thead>
            <tr>
              <th className="text-left pr-3 s text-muted-foreground">layer</th>
              <th className="text-left pr-3">
                <div className="s">mixer</div>
                <Select className={selectCls()} value="" onChange={(e) => setColumn('mixer', e.target.value)} aria-label="set every layer's mixer">
                  <option value="">all layers…</option>{MIXERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </Select>
              </th>
              <th className="text-left pr-3">
                <div className="s">feed-forward</div>
                <Select className={selectCls()} value="" onChange={(e) => setColumn('ffn', e.target.value)} aria-label="set every layer's feed-forward">
                  <option value="">all layers…</option>{FFNS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </Select>
              </th>
              <th className="text-left s text-muted-foreground">whole layer</th>
            </tr>
          </thead>
          <tbody>
            {mixers.slice(0, shape.layers).map((m, i) => (
              <tr key={i}>
                <td className="pr-3 mono">{i + 1}</td>
                <td className="pr-3">
                  <Select className={selectCls()} value={m} onChange={(e) => setCell('mixer', i, e.target.value)} aria-label={`layer ${i + 1} mixer`}>
                    {MIXERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </Select>
                </td>
                <td className="pr-3">
                  <Select className={selectCls()} value={ffns[i]} onChange={(e) => setCell('ffn', i, e.target.value)} aria-label={`layer ${i + 1} feed-forward`}>
                    {FFNS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </Select>
                </td>
                <td>
                  <Select className={selectCls()} value="" onChange={(e) => setRow(i, e.target.value)} aria-label={`set layer ${i + 1} as`}>
                    <option value="">set as…</option>{ROW_PRESETS.map((p, k) => <option key={p.label} value={k}>{p.label}</option>)}
                  </Select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {ffns.slice(0, shape.layers).includes('moe') ? (
        <div className="flex flex-wrap items-center gap-2 s">
          <span>mixture of experts:</span>
          <label>experts <input type="number" className={fieldCls('w-14')} min={2} value={moe.experts} onChange={(e) => setMoe({ ...moe, experts: Number(e.target.value) })} /></label>
          <label>top <input type="number" className={fieldCls('w-14')} min={1} value={moe.top_k} onChange={(e) => setMoe({ ...moe, top_k: Number(e.target.value) })} /></label>
        </div>
      ) : null}
      {problems.length ? <div className={alertCls('no')}>{problems.map((p) => <div key={p}>{p}</div>)}</div> : null}
      <div className="s">
        {changed.length ? <>Changes on version {version}: {changed.map((k) => <span key={k} className={pillCls('accent')}>{k}</span>)}</> : 'No change from the version yet.'}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input className={fieldCls('w-48')} placeholder="arm key (e.g. hybrid-ssm)" value={key} onChange={(e) => setKey(e.target.value)} aria-label="arm key" />
        <input className={fieldCls('w-72')} placeholder="why (a line)" value={why} onChange={(e) => setWhy(e.target.value)} aria-label="why" />
        <button className={btnCls()} disabled={busy || !changed.length || problems.length > 0 || !/^[a-z0-9][a-z0-9-]*$/.test(key)} onClick={add}>add the arm (renders, queues nothing)</button>
      </div>
      {msg ? <div className="note">{msg}</div> : null}
    </div>
  );
}
