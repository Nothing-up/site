/**
 * The 100M flagship's chat loop in the page: the same turn the local server writes (nothingup-engine
 * scripts/serve_flagship.py `render` / `Reader`), over the Q4 Gated-DeltaNet runtime in lib/flagship/bundle.
 *
 *   <tools>[...]</tools>
 *   <system>…</system>
 *   <question>Q</question>
 *   <answer><think>…</think><tool_call>{"name","arguments"}</tool_call></answer><end>
 *   <tool_response>…</tool_response>
 *   <answer>final</answer><end>
 *
 * A round is rendered from the whole message list (as the server's OpenAI wire does, each request a fresh
 * prefill), tool calls are run and their results sent back, for at most four rounds. Text streams as it is
 * drawn; text inside <think> streams as reasoning; <tool_call> JSON becomes the console's tool entries.
 *
 * This is a mid-pretraining base checkpoint, not a post-trained chat model: it continues the format it
 * was trained on. The console's tool switch decides whether the <tools> block and its executor are offered.
 */

import type { Reply, Meta } from '@/lib/chatConsoleModel';

/** The console's Meta plus the fields its in-page 100M reply also carries (as the 70m Reply in lib/tiny/five.ts does). */
export interface FlagshipMeta extends Meta {
  steer?: null;
  page?: null;
  exchanges?: number;
  exchanges_dropped?: number;
}
export interface FlagshipReply extends Reply {
  meta?: FlagshipMeta;
}
import type { ToolCall } from '@/components/ToolCard';
import type { ByteBpe } from './bytebpe';
import type { FlagshipBundle } from './bundle';

export interface FlagshipToolDef {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface FlagshipTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface FlagshipSampling {
  temperature: number;
  top_p: number;
  min_p: number;
  repetition_penalty: number;
}

export interface FlagshipToolProgress {
  round: number;
  name: string;
  arguments: Record<string, unknown>;
  tier?: string;
  result?: Record<string, unknown>;
}

export interface FlagshipAskOptions {
  /** The console's thread so far, the question just asked as the last user turn. */
  turns: FlagshipTurn[];
  tokens: number;
  sampling?: Partial<FlagshipSampling>;
  /** true: let it think (capped by thinkTokens); false: forbid <think>; null/undefined: either. */
  thinking?: boolean | null;
  thinkTokens?: number;
  system?: string;
  tools?: FlagshipToolDef[];
  /** Override maximum tool-calling rounds per turn (defaults to MAX_TOOL_ROUNDS = 8). */
  maxToolRounds?: number;
  tiers?: Record<string, string>;
  executeTool?: (
    name: string,
    args: Record<string, unknown>,
    signal?: AbortSignal,
  ) => Promise<{ result: Record<string, unknown>; tier?: string } | null>;
  onApprove?: (name: string, args: Record<string, unknown>, tier?: string) => Promise<boolean>;
  onToken?: (text: string) => void;
  onReasoning?: (text: string) => void;
  onToolStart?: (call: FlagshipToolProgress) => void;
  onToolDone?: (call: FlagshipToolProgress) => void;
  onPrefill?: (done: number, total: number) => void;
  signal?: AbortSignal;
  run?: string;
  step?: string | null;
}

/** serve_flagship.py's STOP: the marks that end a reply (never emitted, never fed back). */
const STOP_MARKS = ['</answer>', '<end>', '<question>', '<eos>', '<bos>', '<tool_response>', '<tools>'];
export const MAX_TOOL_ROUNDS = 8;
const DEFAULT_SAMPLING: FlagshipSampling = { temperature: 0.7, top_p: 0.9, min_p: 0.05, repetition_penalty: 1.1 };

/** Truncate oversized `<tool_response>` payloads so huge outputs never evict the user's question. */
export function truncateToolResponse(raw: string, maxChars: number): string {
  const limit = Math.max(64, Math.floor(maxChars));
  if (raw.length <= limit) return raw;
  const dropped = raw.length - limit;
  const marker = `\n... [truncated ${dropped} chars]`;
  const keep = Math.max(1, limit - marker.length);
  return `${raw.slice(0, keep)}\n... [truncated ${raw.length - keep} chars]`;
}

interface ToolRecord {
  name: string;
  arguments: Record<string, unknown>;
}

interface PromptMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  calls?: ToolRecord[];
}

/** serve_flagship.py `render`, byte for byte apart from compact JSON (what the corpus writes). */
export function renderPrompt(messages: PromptMessage[], tools?: FlagshipToolDef[]): string {
  const parts: string[] = [];
  if (tools && tools.length) {
    const listed = tools.map((t) => ({
      name: t.name,
      description: t.description || '',
      parameters: t.parameters || { type: 'object', properties: {} },
    }));
    parts.push(`<tools>\n${JSON.stringify(listed)}\n</tools>\n`);
  }
  for (const m of messages) {
    const content = String(m.content ?? '').trim();
    if (m.role === 'system') {
      if (content) parts.push(`<system>${content}</system>\n`);
    } else if (m.role === 'user') {
      parts.push(`<question>${content}</question>\n`);
    } else if (m.role === 'assistant') {
      let calls = '';
      for (const c of m.calls ?? []) {
        calls += `<tool_call>${JSON.stringify({ name: c.name, arguments: c.arguments ?? {} })}</tool_call>`;
      }
      parts.push(`<answer>${content}${calls}</answer><end>\n`);
    } else if (m.role === 'tool') {
      parts.push(`<tool_response>${content}</tool_response>\n`);
    }
  }
  parts.push('<answer>');
  return parts.join('');
}

const aborted = (): Error => {
  try {
    return new DOMException('The answer was stopped.', 'AbortError');
  } catch {
    return new Error('The answer was stopped.');
  }
};

const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

function roundTo(x: number, n: number): number {
  const f = 10 ** n;
  return Math.round(x * f) / f;
}

/** What a complete or partial <tool_call> body says: the server's Reader._call. */
function parseToolCall(raw: string): ToolRecord {
  let d: unknown;
  try {
    d = JSON.parse(raw.trim());
  } catch {
    return { name: 'invalid_tool_call', arguments: { raw: raw.trim().slice(0, 2000) } };
  }
  if (!d || typeof d !== 'object' || Array.isArray(d)) {
    return { name: 'invalid_tool_call', arguments: { raw: raw.trim().slice(0, 2000) } };
  }
  const obj = d as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name : '';
  let args: unknown = obj.arguments ?? {};
  if (typeof args === 'string') {
    try {
      args = JSON.parse(args);
    } catch {
      args = {};
    }
  }
  return { name, arguments: args && typeof args === 'object' && !Array.isArray(args) ? (args as Record<string, unknown>) : {} };
}

type ReaderEvent = { kind: 'text' | 'reasoning'; text: string } | { kind: 'call'; call: ToolRecord };

/** serve_flagship.py `Reader`: the drawn tokens into text, reasoning and tool calls. */
class Reader {
  mode: 'text' | 'think' | 'call' = 'text';
  calls: ToolRecord[] = [];
  private buf: number[] = [];
  private sent = '';
  private readonly tok: ByteBpe;
  private readonly mk: { think: number; thinkClose: number; callOpen: number; callClose: number };

  constructor(tok: ByteBpe) {
    this.tok = tok;
    const id = (s: string): number => tok.pieceId(s) ?? -1;
    this.mk = { think: id('<think>'), thinkClose: id('</think>'), callOpen: id('<tool_call>'), callClose: id('</tool_call>') };
  }

  private flushText(): string {
    if (!this.buf.length) return '';
    const whole = this.tok.decode(this.buf);
    if (whole.endsWith('\ufffd')) return ''; // half a character: wait for the rest
    const out = whole.slice(this.sent.length);
    this.sent = whole;
    return out;
  }

  feed(t: number): ReaderEvent[] {
    const out: ReaderEvent[] = [];
    const m = this.mk;
    if (t === m.think || t === m.thinkClose || t === m.callOpen || t === m.callClose) {
      const rest = this.flushText();
      if (rest && (this.mode === 'text' || this.mode === 'think')) {
        out.push({ kind: this.mode === 'think' ? 'reasoning' : 'text', text: rest });
      }
      if (t === m.think) this.mode = 'think';
      else if (t === m.thinkClose) this.mode = 'text';
      else if (t === m.callOpen) this.mode = 'call';
      else {
        const call = parseToolCall(this.tok.decode(this.buf));
        this.calls.push(call);
        out.push({ kind: 'call', call });
        this.mode = 'text';
      }
      this.buf = [];
      this.sent = '';
      return out;
    }
    this.buf.push(t);
    if (this.mode !== 'call') {
      const piece = this.flushText();
      if (piece) out.push({ kind: this.mode === 'think' ? 'reasoning' : 'text', text: piece });
    }
    return out;
  }

  /** The tail, or a call that was opened and never closed (the server passes either on). */
  finalize(): ReaderEvent[] {
    const out: ReaderEvent[] = [];
    if (this.mode === 'call') {
      const call = parseToolCall(this.tok.decode(this.buf));
      this.calls.push(call);
      out.push({ kind: 'call', call });
      this.buf = [];
      this.sent = '';
    } else {
      const tail = this.flushText();
      if (tail) out.push({ kind: this.mode === 'think' ? 'reasoning' : 'text', text: tail });
    }
    return out;
  }
}

/** serve_flagship.py `generate`'s sampler: repeat penalty, temperature, min-p, top-p, or argmax at 0. */
function nextToken(logits: Float32Array, seen: number[], o: FlagshipSampling, ban?: number | null): number {
  const n = logits.length;
  if (o.repetition_penalty && o.repetition_penalty !== 1) {
    const uniq = new Set(seen.slice(-64));
    for (const id of uniq) {
      if (id < 0 || id >= n) continue;
      const v = logits[id];
      logits[id] = v > 0 ? v / o.repetition_penalty : v * o.repetition_penalty;
    }
  }
  if (ban !== null && ban !== undefined && ban >= 0 && ban < n) logits[ban] = -Infinity;
  if (o.temperature <= 0) {
    let best = 0;
    for (let i = 1; i < n; i++) if (logits[i] > logits[best]) best = i;
    return best;
  }
  let mx = -Infinity;
  for (let i = 0; i < n; i++) if (logits[i] > mx) mx = logits[i];
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const p = Math.exp((logits[i] - mx) / o.temperature);
    logits[i] = p;
    sum += p;
  }
  for (let i = 0; i < n; i++) logits[i] /= sum;
  const floor = o.min_p > 0 ? (o.min_p * Math.max(...logits)) : 0;
  const cand: number[] = [];
  for (let i = 0; i < n; i++) if (logits[i] >= floor && logits[i] > 0) cand.push(i);
  if (!cand.length) return 0;

  let pool = cand;
  if (o.top_p > 0 && o.top_p < 1) {
    cand.sort((a, b) => logits[b] - logits[a]);
    pool = [];
    let cum = 0;
    for (const i of cand) {
      pool.push(i);
      cum += logits[i];
      if (cum >= o.top_p) break;
    }
  }
  let total = 0;
  for (const i of pool) total += logits[i];
  let r = Math.random() * total;
  for (const i of pool) {
    r -= logits[i];
    if (r <= 0) return i;
  }
  return pool[pool.length - 1]!;
}

function countTokens(tok: ByteBpe, text: string): number {
  return text ? tok.encode(text).length : 0;
}

/** Ask the in-browser 100M one turn: render, prefill, stream, run tool rounds. The console's Reply. */
export async function askFlagship(bundle: FlagshipBundle, opts: FlagshipAskOptions): Promise<FlagshipReply> {
  const { manifest, tok, cpu } = bundle;
  const cfg = manifest.model;
  const ctx = cfg.max_position_embeddings;
  const started = performance.now();
  const signal = opts.signal;
  const check = (): void => {
    if (signal?.aborted) throw aborted();
  };

  const sampling: FlagshipSampling = { ...DEFAULT_SAMPLING, ...opts.sampling };
  const tools = opts.tools ?? [];
  const requestedRounds = opts.maxToolRounds !== undefined ? Math.max(0, Math.floor(opts.maxToolRounds)) : MAX_TOOL_ROUNDS;
  const maxRounds = tools.length && opts.executeTool ? requestedRounds : 0;
  const maxToolResponseChars = Math.min(6000, Math.floor(ctx * 1.5));
  const offeredAt = (round: number): FlagshipToolDef[] | undefined =>
    round < maxRounds ? tools : undefined;

  const thinkId = tok.pieceId('<think>');
  const thinkCloseId = tok.pieceId('</think>');
  const stops = new Set(tok.stopIds(STOP_MARKS));
  const thinkBudget =
    opts.thinking === true && opts.thinkTokens && opts.thinkTokens > 0 ? Math.floor(opts.thinkTokens) : 0;

  // the console's thread: system first if it has one, then every turn its history carries
  const msgs: PromptMessage[] = [];
  if (opts.system?.trim()) msgs.push({ role: 'system', content: opts.system.trim() });
  for (const t of opts.turns) msgs.push({ role: t.role === 'assistant' ? 'assistant' : 'user', content: t.content });
  if (!msgs.some((m) => m.role === 'user')) msgs.push({ role: 'user', content: '' });

  const answers: string[] = [];
  const reasons: string[] = [];
  const toolCallsOut: ToolCall[] = [];
  let promptTokens = 0;
  let finish: 'stop' | 'length' | 'tool_calls' = 'stop';
  let lastPrompt = '';
  let drawn = 0;
  let reachedLength = false;

  for (let round = 0; round <= maxRounds; round++) {
    check();
    // fit the window: drop the oldest message until the prompt leaves room for an answer
    let prompt = renderPrompt(msgs, offeredAt(round));
    let pids = tok.encode(prompt);
    while (pids.length > ctx - 64) {
      const i = msgs.findIndex((m) => m.role !== 'system');
      if (i < 0 || msgs.filter((m) => m.role !== 'system').length <= 1) break;
      msgs.splice(i, 1);
      prompt = renderPrompt(msgs, offeredAt(round));
      pids = tok.encode(prompt);
    }
    if (pids.length >= ctx - 8) throw new Error('this conversation is longer than the 100M’s 2,048-token context');
    lastPrompt = prompt;
    promptTokens = pids.length;
    const room = Math.min(Math.max(256, Math.round(opts.tokens)), ctx - pids.length);
    if (room <= 0) break;

    // prefill: one token at a time (the runtime is a recurrent step, there is no batched pass)
    cpu.reset();
    let logits: Float32Array = new Float32Array(cfg.vocab_size);
    for (let i = 0; i < pids.length; i++) {
      logits = cpu.step(pids[i]!);
      if (opts.onPrefill && (i % 16 === 0 || i === pids.length - 1)) opts.onPrefill(i + 1, pids.length);
      if ((i & 15) === 15) await tick();
      check();
    }

    const reader = new Reader(tok);
    const seen = pids.slice();
    let n = 0;
    let thinkTokens = 0;
    let roundText = '';
    let roundReason = '';
    let roundStopped = false;

    const handle = (ev: ReaderEvent): void => {
      if (ev.kind === 'text') {
        roundText += ev.text;
        opts.onToken?.(ev.text);
      } else if (ev.kind === 'reasoning') {
        roundReason += ev.text;
        opts.onReasoning?.(ev.text);
      }
    };

    while (n < room) {
      check();
      let next: number;
      if (reader.mode === 'think' && thinkBudget > 0 && thinkTokens >= thinkBudget) {
        // the thinking budget is spent: end the thought, whatever the sample says
        next = thinkCloseId ?? 0;
      } else {
        next = nextToken(logits, seen, sampling, opts.thinking === false ? thinkId ?? null : null);
      }
      if (stops.has(next)) {
        roundStopped = true;
        break;
      }
      seen.push(next);
      n += 1;
      drawn += 1;
      for (const ev of reader.feed(next)) handle(ev);
      if (reader.mode === 'think') thinkTokens += 1;
      logits = cpu.step(next);
      if ((n & 1) === 0) await tick();
    }
    for (const ev of reader.finalize()) handle(ev);

    const text = roundText.trim();
    const reason = roundReason.trim();
    if (text) answers.push(text);
    if (reason) reasons.push(reason);
    if (n >= room) reachedLength = true;

    if (reader.calls.length && opts.executeTool && round < maxRounds) {
      check();
      msgs.push({
        role: 'assistant',
        content: text,
        calls: reader.calls.map((c) => ({ name: c.name, arguments: c.arguments })),
      });
      for (let k = 0; k < reader.calls.length; k++) {
        const c = reader.calls[k]!;
        const tier = opts.tiers?.[c.name] ?? 'read_only';
        const start = { round: round + 1, name: c.name, arguments: c.arguments, tier };
        opts.onToolStart?.(start);
        let result: Record<string, unknown>;
        let allowed = true;
        if (tier === 'acting' && opts.onApprove) allowed = await opts.onApprove(c.name, c.arguments, tier);
        if (!allowed) {
          result = { error: 'declined by the user before running' };
        } else {
          try {
            const hit = await opts.executeTool(c.name, c.arguments, signal);
            result = hit ? hit.result : { error: `no tool named ${c.name}` };
          } catch (e) {
            if (signal?.aborted) throw aborted();
            result = { error: String((e as Error)?.message ?? e) };
          }
        }
        const entry: ToolCall = {
          round: round + 1,
          name: c.name,
          arguments: c.arguments,
          result,
          tier,
        };
        toolCallsOut.push(entry);
        opts.onToolDone?.({ ...start, result });
        msgs.push({ role: 'tool', content: truncateToolResponse(JSON.stringify(result), maxToolResponseChars) });
      }
      finish = 'tool_calls';
      continue;
    }
    finish = reachedLength && !roundStopped ? 'length' : reader.calls.length ? 'tool_calls' : 'stop';
    break;
  }

  const answer = answers.join('\n').trim();
  const reasoning = reasons.join('\n').trim();
  const seconds = roundTo((performance.now() - started) / 1000, 1);
  const answerTokens = countTokens(tok, answer);
  const reasoningTokens = countTokens(tok, reasoning);
  const state = opts.thinking === true ? 'on' : opts.thinking === false ? 'off' : 'auto';
  const meta: FlagshipMeta = {
    settings: {
      temperature: sampling.temperature,
      max_tokens: opts.tokens,
      thinking: state,
      tools: tools.length > 0,
      top_p: sampling.top_p,
      min_p: sampling.min_p,
      repetition_penalty: sampling.repetition_penalty,
      steered: false,
    },
    steer: null,
    tool_calls: toolCallsOut,
    page: null,
    kept: [],
    arranged: null,
    prompt_tokens: promptTokens,
    answer_tokens: answerTokens,
    reasoning_tokens: reasoningTokens,
    exchanges: 0,
    exchanges_dropped: 0,
    seconds,
    tok_s: seconds > 0 ? roundTo(answerTokens / seconds, 1) : undefined,
    finish: finish === 'tool_calls' && opts.executeTool ? finish : finish === 'length' ? 'length' : 'stop',
    rendered: lastPrompt,
  };
  return { answer, reasoning, step: opts.step ?? undefined, meta };
}
