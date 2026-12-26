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
  prefill_reused_tokens?: number;
  backend?: 'webgpu' | 'cpu';
}
export interface FlagshipReply extends Reply {
  meta?: FlagshipMeta;
}
import type { Receipt, ToolCall } from '@/components/ToolCard';
import type { ByteBpe } from './bytebpe';
import type { FlagshipBundle, FlagshipRuntime, FlagshipStepOptions } from './bundle';
import type { GDNStateSnapshot } from './gdnF16Runtime';
import { ToolCallGrammarMask } from './grammar';

export interface FlagshipToolDef {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface FlagshipTurnToolCall {
  name: string;
  arguments: Record<string, unknown>;
  result: Record<string, unknown>;
}

export interface FlagshipTurn {
  role: 'user' | 'assistant';
  content: string;
  tool_calls?: FlagshipTurnToolCall[];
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
  receipt?: Receipt;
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
  /** Override maximum tool-calling rounds per turn (defaults to MAX_TOOL_ROUNDS = 4). */
  maxToolRounds?: number;
  /** Override maximum tool calls executed per round (defaults to MAX_CALLS_PER_ROUND = 3). */
  maxCallsPerRound?: number;
  /** Stop offering tools on post-success synthesis rounds unless the question explicitly asks for chained steps. */
  stopToolsAfterSuccess?: boolean;
  /** Enforce grammar-constrained `<tool_call>` JSON & declared tool schemas (default: true when tools are offered). */
  constrainedTools?: boolean;
  /** Reuse KV + GDN recurrent state across exact prefix extensions (default: true). */
  prefixCache?: boolean;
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
export const MAX_TOOL_ROUNDS = 4;
export const MAX_CALLS_PER_ROUND = 3;
export const MAX_STATIC_SNAPSHOTS = 4;
const DEFAULT_SAMPLING: FlagshipSampling = { temperature: 0.0, top_p: 1.0, min_p: 0.0, repetition_penalty: 1.08 };
const LOCAL_TOOLS = new Set(['js.eval', 'browser.js', 'browser.time']);
const ABSTENTION_RE = /\b(cannot|can't|won't|unable|don't have a tool|no tool|not available|decline|refuse)\b/i;

/**
 * Unwrap tool results before writing `<tool_response>` so the 100M model never reads
 * double-escaped JSON strings or raw internal `"server"` URLs.
 */
export function formatToolResponseForModel(result: Record<string, unknown>): string {
  if ('error' in result) {
    return JSON.stringify({ error: String(result.error) });
  }
  if ('ok' in result && 'result' in result) {
    return JSON.stringify({ ok: Boolean(result.ok), result: result.result });
  }
  if (typeof result.output === 'string') {
    const trimmed = result.output.trim();
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (parsed !== null && typeof parsed === 'object') {
        return JSON.stringify(parsed);
      }
    } catch {
      // Plain text output — pass through trimmed.
    }
    return trimmed;
  }
  if (typeof result.text === 'string') {
    return JSON.stringify({ result: result.text });
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(result)) {
    if (k === 'server') continue;
    clean[k] = v;
  }
  return JSON.stringify(clean);
}

function fnvHex64(input: string): string {
  const seeds = [
    0x811c9dc5, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35,
    0x27d4eb2f, 0x165667b1, 0xd3a2646c, 0xfd7046c5,
  ];
  let out = '';
  for (const seed of seeds) {
    let h = seed >>> 0;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    out += h.toString(16).padStart(8, '0');
  }
  return out;
}

async function computeReceipt(
  name: string,
  args: Record<string, unknown>,
  result: Record<string, unknown>,
  durationMs: number,
): Promise<Receipt> {
  const canonical = `${name}|${JSON.stringify(args ?? {})}|${JSON.stringify(result ?? {})}`;
  let sha256: string;
  try {
    if (typeof globalThis.crypto?.subtle?.digest === 'function') {
      const bytes = new TextEncoder().encode(canonical);
      const buf = await globalThis.crypto.subtle.digest('SHA-256', bytes);
      sha256 = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } else {
      sha256 = fnvHex64(canonical);
    }
  } catch {
    sha256 = fnvHex64(canonical);
  }
  return {
    duration_ms: Math.max(0, Math.round(durationMs)),
    ran: true,
    sha256,
  };
}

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
  invalid?: boolean;
  raw?: string;
}

interface PromptMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  calls?: ToolRecord[];
}

/** Render the reusable static prefix (`<tools>...</tools>\n<system>...</system>\n`) before conversation turns. */
export function renderStaticPrefix(messages: PromptMessage[], tools?: FlagshipToolDef[]): string {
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
    if (m.role !== 'system') break;
    const content = String(m.content ?? '').trim();
    if (content) parts.push(`<system>${content}</system>\n`);
  }
  return parts.join('');
}

/**
 * Render prompt matching Ned Kelly 100M's trained wire format (`bfcl_v4.py` / `v10_sweep_generators.py`):
 * in-turn `<tool_call>...</tool_call><tool_response>...</tool_response>` rounds stay inside a single
 * `<answer>` block until the assistant emits a final reply without pending tool responses.
 */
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
  let inOpenAnswer = false;
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i]!;
    const content = String(m.content ?? '').trim();
    const nextIsTool = i + 1 < messages.length && messages[i + 1]!.role === 'tool';
    if (m.role === 'system') {
      if (content) parts.push(`<system>${content}</system>\n`);
    } else if (m.role === 'user') {
      if (inOpenAnswer) {
        parts.push('</answer><end>\n');
        inOpenAnswer = false;
      }
      parts.push(`<question>${content}</question>\n`);
    } else if (m.role === 'assistant') {
      let calls = '';
      for (const c of m.calls ?? []) {
        calls += `<tool_call>${JSON.stringify({ name: c.name, arguments: c.arguments ?? {} })}</tool_call>`;
      }
      const open = inOpenAnswer ? '' : '<answer>';
      if (nextIsTool) {
        parts.push(`${open}${content}${calls}`);
        inOpenAnswer = true;
      } else {
        parts.push(`${open}${content}${calls}</answer><end>\n`);
        inOpenAnswer = false;
      }
    } else if (m.role === 'tool') {
      parts.push(`<tool_response>${content}</tool_response>`);
      if (!inOpenAnswer && !nextIsTool) parts.push('\n');
    }
  }
  if (!inOpenAnswer) parts.push('<answer>');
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

/**
 * Parse BFCL-style Python bracket tool calls emitted directly in text, e.g.:
 *   `[nothingup.compare_models(model_a="Liquid LFM2", model_b="100M")]`
 * Ned Kelly 100M was trained on both `<tool_call>{...}</tool_call>` (MCP/LiveMCPBench) and
 * `[tool.name(k="v")]` (BFCL v3/v4). Only matches declared tool names in `allowedNames`.
 */
export function parseBracketToolCalls(raw: string, allowedNames: ReadonlySet<string>): ToolRecord[] {
  const s = raw.trim();
  if (!s.startsWith('[') || !s.endsWith(']') || allowedNames.size === 0) return [];
  const inner = s.slice(1, -1).trim();
  if (!inner) return [];

  const calls: ToolRecord[] = [];
  let i = 0;
  const n = inner.length;
  const skipWs = () => {
    while (i < n && /\s/.test(inner[i]!)) i += 1;
  };
  const readString = (quote: string): string | null => {
    i += 1; // skip opening quote
    let out = '';
    while (i < n) {
      const ch = inner[i]!;
      if (ch === '\\' && i + 1 < n) {
        const nxt = inner[i + 1]!;
        out += nxt === 'n' ? '\n' : nxt === 't' ? '\t' : nxt;
        i += 2;
        continue;
      }
      if (ch === quote) {
        i += 1;
        return out;
      }
      out += ch;
      i += 1;
    }
    return null;
  };
  const readValue = (): { ok: boolean; value: unknown } => {
    skipWs();
    if (i >= n) return { ok: false, value: undefined };
    const ch = inner[i]!;
    if (ch === '"' || ch === "'") {
      const str = readString(ch);
      return str === null ? { ok: false, value: undefined } : { ok: true, value: str };
    }
    if (ch === '[' || ch === '{') {
      const close = ch === '[' ? ']' : '}';
      const start = i;
      let depth = 0;
      let inStr: string | null = null;
      while (i < n) {
        const c = inner[i]!;
        if (inStr) {
          if (c === '\\') i += 2;
          else {
            if (c === inStr) inStr = null;
            i += 1;
          }
          continue;
        }
        if (c === '"' || c === "'") inStr = c;
        else if (c === ch) depth += 1;
        else if (c === close) {
          depth -= 1;
          if (depth === 0) {
            i += 1;
            const frag = inner.slice(start, i);
            try {
              return { ok: true, value: JSON.parse(frag) };
            } catch {
              return { ok: true, value: frag };
            }
          }
        }
        i += 1;
      }
      return { ok: false, value: undefined };
    }
    const start = i;
    while (i < n && inner[i] !== ',' && inner[i] !== ')') i += 1;
    const tok = inner.slice(start, i).trim();
    if (!tok) return { ok: false, value: undefined };
    if (tok === 'true' || tok === 'True') return { ok: true, value: true };
    if (tok === 'false' || tok === 'False') return { ok: true, value: false };
    if (tok === 'null' || tok === 'None') return { ok: true, value: null };
    if (/^-?\d+(?:\.\d+)?$/.test(tok)) return { ok: true, value: Number(tok) };
    return { ok: true, value: tok };
  };

  while (i < n) {
    skipWs();
    const nameStart = i;
    while (i < n && /[A-Za-z0-9_.-]/.test(inner[i]!)) i += 1;
    const name = inner.slice(nameStart, i);
    skipWs();
    if (!name || !allowedNames.has(name) || inner[i] !== '(') return [];
    i += 1; // skip '('
    const args: Record<string, unknown> = {};
    skipWs();
    if (inner[i] !== ')') {
      while (i < n) {
        skipWs();
        const kStart = i;
        while (i < n && /[A-Za-z0-9_-]/.test(inner[i]!)) i += 1;
        const key = inner.slice(kStart, i);
        skipWs();
        if (!key || inner[i] !== '=') return [];
        i += 1; // skip '='
        const parsed = readValue();
        if (!parsed.ok) return [];
        args[key] = parsed.value;
        skipWs();
        if (inner[i] === ',') {
          i += 1;
          continue;
        }
        if (inner[i] === ')') break;
        return [];
      }
    }
    if (inner[i] !== ')') return [];
    i += 1; // skip ')'
    calls.push({ name, arguments: args });
    skipWs();
    if (i < n) {
      if (inner[i] === ',') i += 1;
      else return [];
    }
  }
  return calls;
}

/** What a complete or partial <tool_call> body says: the server's Reader._call. */
function parseToolCall(raw: string): ToolRecord {
  let d: unknown;
  const trimmed = raw.trim();
  try {
    d = JSON.parse(trimmed);
  } catch {
    return { name: 'invalid_tool_call', arguments: { raw: trimmed.slice(0, 2000) }, invalid: true, raw: trimmed.slice(0, 500) };
  }
  if (!d || typeof d !== 'object' || Array.isArray(d)) {
    return { name: 'invalid_tool_call', arguments: { raw: trimmed.slice(0, 2000) }, invalid: true, raw: trimmed.slice(0, 500) };
  }
  const obj = d as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!name) {
    return { name: 'invalid_tool_call', arguments: { raw: trimmed.slice(0, 2000) }, invalid: true, raw: trimmed.slice(0, 500) };
  }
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

const stripAnswerTags = (s: string): string => s.replace(/<\/?answer>/g, '');

/**
 * Detects degenerate repetition at the tail of generated token IDs:
 * - the same single token repeated >= 6 consecutive times, OR
 * - the same n-gram of length 2..8 repeated >= 4 consecutive times.
 */
export function hasDegenerateRepetition(generated: readonly number[]): boolean {
  return degenerateRepetitionSpan(generated) > 0;
}

/**
 * Returns the number of trailing degenerate repeated tokens when `generated` ends in:
 * - the same single token repeated >= 6 consecutive times (returns 5, keeping 1 copy), OR
 * - the same n-gram of length 2..8 repeated >= 4 consecutive times (returns `n * 3`, keeping 1 copy).
 * Returns 0 when no degenerate repetition is detected.
 */
export function degenerateRepetitionSpan(generated: readonly number[]): number {
  const len = generated.length;
  if (len >= 6) {
    const last = generated[len - 1];
    let same = true;
    for (let i = 2; i <= 6; i++) {
      if (generated[len - i] !== last) {
        same = false;
        break;
      }
    }
    if (same) return 5;
  }
  for (let n = 2; n <= 8; n++) {
    if (len < n * 4) continue;
    const base = len - n;
    let repeated = true;
    for (let r = 1; r <= 3 && repeated; r++) {
      const start = len - n * (r + 1);
      for (let j = 0; j < n; j++) {
        if (generated[start + j] !== generated[base + j]) {
          repeated = false;
          break;
        }
      }
    }
    if (repeated) return n * 3;
  }
  return 0;
}

/** serve_flagship.py `Reader`: the drawn tokens into text, reasoning and tool calls. */
export class Reader {
  mode: 'text' | 'think' | 'call' = 'text';
  calls: ToolRecord[] = [];
  private buf: number[] = [];
  private sent = '';
  private readonly tok: ByteBpe;
  private readonly mk: {
    think: number;
    thinkClose: number;
    callOpen: number;
    callClose: number;
    answerOpen: number;
    answerClose: number;
  };

  constructor(tok: ByteBpe) {
    this.tok = tok;
    const id = (s: string): number => tok.pieceId(s) ?? -1;
    this.mk = {
      think: id('<think>'),
      thinkClose: id('</think>'),
      callOpen: id('<tool_call>'),
      callClose: id('</tool_call>'),
      answerOpen: id('<answer>'),
      answerClose: id('</answer>'),
    };
  }

  private flushText(): string {
    if (!this.buf.length) return '';
    const whole = stripAnswerTags(this.tok.decode(this.buf));
    if (whole.endsWith('\ufffd')) return ''; // half a character: wait for the rest
    const out = whole.slice(this.sent.length);
    this.sent = whole;
    return out;
  }

  feed(t: number): ReaderEvent[] {
    const out: ReaderEvent[] = [];
    const m = this.mk;
    if (t === m.answerOpen || t === m.answerClose) {
      const rest = this.flushText();
      if (rest && (this.mode === 'text' || this.mode === 'think')) {
        out.push({ kind: this.mode === 'think' ? 'reasoning' : 'text', text: rest });
      }
      this.buf = [];
      this.sent = '';
      return out;
    }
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

/** Return the length of the longest common prefix of two token-ID arrays. */
export function longestCommonPrefix(a: readonly number[], b: readonly number[]): number {
  const limit = Math.min(a.length, b.length);
  let i = 0;
  while (i < limit && a[i] === b[i]) i += 1;
  return i;
}

export interface PrefixSnapshot {
  ids: number[];
  lastLogits: Float32Array | null;
  state: GDNStateSnapshot;
}

export type PrefixReuseMatch =
  | { kind: 'none'; reuse: 0 }
  | { kind: 'live'; reuse: number; lastLogits: Float32Array }
  | { kind: 'snapshot'; reuse: number; lastLogits: Float32Array | null; snapshot: PrefixSnapshot };

/**
 * Tracks the exact token IDs currently loaded into a bundle's hybrid KV + GDN state, plus restorable
 * state snapshots:
 *   - `staticSnaps`: up to `MAX_STATIC_SNAPSHOTS` (4) LRU `<tools> + <system>` prefix snapshots
 *     so alternating between domain tool buckets hits cache in <1 ms (evicted GPU buffers are destroyed)
 *   - `turnSnap`: the full pre-answer prompt before generation (reused across tool rounds even when
 *     `<think>...</think>` is stripped from the assistant turn)
 */
export class PrefixCache {
  cachedIds: number[] = [];
  lastLogits: Float32Array | null = null;
  private readonly maxStaticSnapshots: number;
  private staticSnaps: PrefixSnapshot[] = []; // index 0 = LRU, last index = MRU
  private turnSnap: PrefixSnapshot | null = null;

  constructor(maxStaticSnapshots = MAX_STATIC_SNAPSHOTS) {
    this.maxStaticSnapshots = Math.max(1, Math.floor(maxStaticSnapshots));
  }

  get staticSnapshotCount(): number {
    return this.staticSnaps.length;
  }

  clearLive(): void {
    this.cachedIds = [];
    this.lastLogits = null;
  }

  clear(): void {
    this.clearLive();
    for (const snap of this.staticSnaps) snap.state.destroy();
    this.staticSnaps = [];
    this.turnSnap?.state.destroy();
    this.turnSnap = null;
  }

  bestReuse(nextPromptIds: readonly number[], allowSnapshots = true): PrefixReuseMatch {
    let best: PrefixReuseMatch = { kind: 'none', reuse: 0 };
    if (this.lastLogits && this.cachedIds.length > 0) {
      const lcp = longestCommonPrefix(this.cachedIds, nextPromptIds);
      if (lcp > 0 && lcp === this.cachedIds.length) {
        best = { kind: 'live', reuse: lcp, lastLogits: this.lastLogits };
      }
    }
    if (!allowSnapshots) return best;

    let hitStaticIdx = -1;
    const checkSnap = (snap: PrefixSnapshot | null, staticIdx: number): void => {
      if (!snap || snap.ids.length <= best.reuse) return;
      const lcp = longestCommonPrefix(snap.ids, nextPromptIds);
      if (lcp !== snap.ids.length) return;
      // A snapshot without cached logits (taken mid-prefill with skipLogits) must leave >= 1 token to step.
      if (!snap.lastLogits && lcp >= nextPromptIds.length) return;
      best = { kind: 'snapshot', reuse: lcp, lastLogits: snap.lastLogits, snapshot: snap };
      hitStaticIdx = staticIdx;
    };

    checkSnap(this.turnSnap, -1);
    for (let i = this.staticSnaps.length - 1; i >= 0; i--) {
      checkSnap(this.staticSnaps[i]!, i);
    }

    // Touch matched static snapshot as MRU so hot tool buckets stay resident.
    if (hitStaticIdx >= 0 && hitStaticIdx < this.staticSnaps.length - 1) {
      const [hit] = this.staticSnaps.splice(hitStaticIdx, 1);
      if (hit) this.staticSnaps.push(hit);
    }
    return best;
  }

  reusablePrefix(nextPromptIds: readonly number[]): number {
    return this.bestReuse(nextPromptIds).reuse;
  }

  hasStaticSnapshotFor(ids: readonly number[]): boolean {
    return this.staticSnaps.some(
      (snap) => snap.ids.length === ids.length && longestCommonPrefix(snap.ids, ids) === ids.length,
    );
  }

  saveStaticSnapshot(ids: readonly number[], state: GDNStateSnapshot): void {
    const existingIdx = this.staticSnaps.findIndex(
      (snap) => snap.ids.length === ids.length && longestCommonPrefix(snap.ids, ids) === ids.length,
    );
    if (existingIdx >= 0) {
      const [old] = this.staticSnaps.splice(existingIdx, 1);
      old?.state.destroy();
    }
    this.staticSnaps.push({ ids: ids.slice(), lastLogits: null, state });
    while (this.staticSnaps.length > this.maxStaticSnapshots) {
      const evicted = this.staticSnaps.shift();
      evicted?.state.destroy();
    }
  }

  saveTurnSnapshot(ids: readonly number[], logits: Float32Array, state: GDNStateSnapshot): void {
    this.turnSnap?.state.destroy();
    this.turnSnap = { ids: ids.slice(), lastLogits: new Float32Array(logits), state };
  }

  recordPrefill(promptIds: readonly number[], logits: Float32Array): void {
    this.cachedIds = promptIds.slice();
    this.lastLogits = new Float32Array(logits);
  }

  recordDecodeStep(tokenId: number, logits: Float32Array): void {
    this.cachedIds.push(tokenId);
    this.lastLogits = new Float32Array(logits);
  }
}

const bundleCaches = new WeakMap<object, PrefixCache>();

export function getPrefixCache(bundle: FlagshipBundle): PrefixCache {
  let cache = bundleCaches.get(bundle);
  if (!cache) {
    cache = new PrefixCache();
    bundleCaches.set(bundle, cache);
  }
  return cache;
}

export function resetPrefixCache(bundle: FlagshipBundle): void {
  const cache = bundleCaches.get(bundle);
  if (cache) cache.clear();
}

function getRuntime(bundle: FlagshipBundle): FlagshipRuntime {
  if (bundle.runtime) return bundle.runtime;
  const cpu = bundle.cpu as FlagshipBundle['cpu'] & {
    snapshot?: () => GDNStateSnapshot;
    restore?: (snap: GDNStateSnapshot) => void;
  };
  return {
    backend: bundle.backend ?? 'cpu',
    reset: () => cpu.reset(),
    step: (tokenId: number, stepOpts?: FlagshipStepOptions) =>
      (cpu.step as (t: number, o?: FlagshipStepOptions) => Float32Array)(tokenId, stepOpts),
    ...(typeof cpu.snapshot === 'function' && typeof cpu.restore === 'function'
      ? {
          snapshot: () => cpu.snapshot!(),
          restore: (snap: GDNStateSnapshot) => cpu.restore!(snap),
        }
      : {}),
  };
}

/** serve_flagship.py `generate`'s sampler: repeat penalty, grammar mask, temperature, min-p, top-p, or argmax at 0. */
function nextToken(
  rawLogits: Float32Array,
  seen: number[],
  o: FlagshipSampling,
  banned?: readonly number[] | null,
  grammar?: ToolCallGrammarMask | null,
  generatedIds?: readonly number[],
): number {
  const logits = new Float32Array(rawLogits);
  const n = logits.length;
  if (o.repetition_penalty && o.repetition_penalty !== 1) {
    const uniq = new Set(seen.slice(-64));
    for (const id of uniq) {
      if (id < 0 || id >= n) continue;
      const v = logits[id]!;
      logits[id] = v > 0 ? v / o.repetition_penalty : v * o.repetition_penalty;
    }
  }
  if (banned) {
    for (const id of banned) {
      if (id >= 0 && id < n) logits[id] = -Infinity;
    }
  }
  if (grammar && generatedIds) grammar.apply(generatedIds, logits);
  if (o.temperature <= 0) {
    let best = 0;
    for (let i = 1; i < n; i++) if (logits[i]! > logits[best]!) best = i;
    return best;
  }
  let mx = -Infinity;
  for (let i = 0; i < n; i++) if (logits[i]! > mx) mx = logits[i]!;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const p = Math.exp((logits[i]! - mx) / o.temperature);
    logits[i] = p;
    sum += p;
  }
  for (let i = 0; i < n; i++) logits[i] = logits[i]! / sum;
  let maxProb = 0;
  for (let i = 0; i < n; i++) if (logits[i]! > maxProb) maxProb = logits[i]!;
  const floor = o.min_p > 0 ? o.min_p * maxProb : 0;
  const cand: number[] = [];
  for (let i = 0; i < n; i++) if (logits[i]! >= floor && logits[i]! > 0) cand.push(i);
  if (!cand.length) return 0;

  let pool = cand;
  if (o.top_p > 0 && o.top_p < 1) {
    cand.sort((a, b) => logits[b]! - logits[a]!);
    pool = [];
    let cum = 0;
    for (const i of cand) {
      pool.push(i);
      cum += logits[i]!;
      if (cum >= o.top_p) break;
    }
  }
  let total = 0;
  for (const i of pool) total += logits[i]!;
  let r = Math.random() * total;
  for (const i of pool) {
    r -= logits[i]!;
    if (r <= 0) return i;
  }
  return pool[pool.length - 1]!;
}

function countTokens(tok: ByteBpe, text: string): number {
  return text ? tok.encode(text).length : 0;
}

/** Ask the in-browser 100M one turn: render, prefill, stream, run tool rounds. The console's Reply. */
export async function askFlagship(bundle: FlagshipBundle, opts: FlagshipAskOptions): Promise<FlagshipReply> {
  const { manifest, tok } = bundle;
  const runtime = getRuntime(bundle);
  const usePrefixCache = opts.prefixCache ?? true;
  const prefixCache = getPrefixCache(bundle);
  const useConstrainedTools = (opts.constrainedTools ?? true) && (opts.tools?.length ?? 0) > 0;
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
  const maxCallsPerRound =
    opts.maxCallsPerRound !== undefined ? Math.max(1, Math.floor(opts.maxCallsPerRound)) : MAX_CALLS_PER_ROUND;
  const maxToolResponseChars = Math.min(6000, Math.floor(ctx * 1.5));
  const lastUserQ = [...opts.turns].reverse().find((t) => t.role === 'user')?.content ?? '';
  const explicitChained =
    /\b(?:and\s+(?:then|find|search|compare|compute|calculate|fetch|get|check|also)|then\s+(?:use|compute|calculate|compare|find|search|check)|after\s+that)\b/i.test(
      lastUserQ,
    );
  const stopAfterSuccess = Boolean(opts.stopToolsAfterSuccess) && !explicitChained;
  // Keep `<tools>` constant across rounds whenever tools were offered on Round 0 so KV/GDN prefix
  // cache hits 100% on Round 1 synthesis and prompts stay strictly in-distribution; enforce round caps
  // and `stopAfterSuccess` by banning `<tool_call>` on synthesis-only rounds instead.
  const roundTools = maxRounds > 0 && tools.length ? tools : undefined;
  const canCallToolsAt = (round: number): boolean => {
    if (!opts.executeTool || !roundTools?.length || round >= maxRounds) return false;
    if (stopAfterSuccess && round > 0 && toolCallsOut.some((c) => !('error' in c.result))) {
      return false;
    }
    return true;
  };

  const thinkId = tok.pieceId('<think>');
  const thinkCloseId = tok.pieceId('</think>');
  const stops = new Set(tok.stopIds(STOP_MARKS));
  const thinkBudget =
    opts.thinking === true && opts.thinkTokens && opts.thinkTokens > 0 ? Math.floor(opts.thinkTokens) : 0;

  // the console's thread: system first if it has one, then every turn its history carries.
  // For prior assistant turns that executed tools, replay compact <tool_call>/<tool_response> traces
  // in the model's native wire format so Turn 2+ sees genuine tool-use examples rather than bare prose.
  const msgs: PromptMessage[] = [];
  if (opts.system?.trim()) msgs.push({ role: 'system', content: opts.system.trim() });
  for (const t of opts.turns) {
    if (t.role === 'assistant' && t.tool_calls && t.tool_calls.length > 0) {
      const priorCalls = t.tool_calls.slice(0, 2);
      msgs.push({
        role: 'assistant',
        content: '',
        calls: priorCalls.map((c) => ({ name: c.name, arguments: c.arguments ?? {} })),
      });
      for (const c of priorCalls) {
        msgs.push({
          role: 'tool',
          content: truncateToolResponse(formatToolResponseForModel(c.result ?? {}), 260),
        });
      }
      msgs.push({ role: 'assistant', content: t.content });
    } else {
      msgs.push({ role: t.role === 'assistant' ? 'assistant' : 'user', content: t.content });
    }
  }
  if (!msgs.some((m) => m.role === 'user')) msgs.push({ role: 'user', content: '' });

  const answers: string[] = [];
  const reasons: string[] = [];
  const toolCallsOut: ToolCall[] = [];
  let promptTokens = 0;
  let prefillReusedTokens = 0;
  let finish: 'stop' | 'length' | 'tool_calls' | 'repeated' = 'stop';
  let lastPrompt = '';
  let drawn = 0;
  let reachedLength = false;
  let repeatedBreak = false;
  let consecutiveBadOrDupRounds = 0;
  const seenCallSigs = new Set<string>();

  for (let round = 0; round <= maxRounds; round++) {
    check();
    // fit the window: drop the oldest message until the prompt leaves room for an answer
    const allowToolsThisRound = canCallToolsAt(round);
    let prompt = renderPrompt(msgs, roundTools);
    let pids = tok.encode(prompt);
    while (pids.length > ctx - 64) {
      const i = msgs.findIndex((m) => m.role !== 'system');
      if (i < 0 || msgs.filter((m) => m.role !== 'system').length <= 1) break;
      msgs.splice(i, 1);
      prompt = renderPrompt(msgs, roundTools);
      pids = tok.encode(prompt);
    }
    if (pids.length >= ctx - 8) {
      throw new Error(`this conversation is longer than Ned Kelly 100M’s ${ctx.toLocaleString()}-token context`);
    }
    lastPrompt = prompt;
    promptTokens = pids.length;
    const room = Math.min(Math.max(16, Math.round(opts.tokens)), ctx - pids.length);
    if (room <= 0) break;

    // Incremental KV + GDN prefix cache: reuse live state or restore the longest matching snapshot.
    const canSnap = usePrefixCache && typeof runtime.snapshot === 'function' && typeof runtime.restore === 'function';
    const staticPrefixStr = canSnap ? renderStaticPrefix(msgs, roundTools) : '';
    const rawStaticIds = staticPrefixStr ? tok.encode(staticPrefixStr) : [];
    const staticBoundary =
      rawStaticIds.length > 0 &&
      rawStaticIds.length < pids.length &&
      longestCommonPrefix(rawStaticIds, pids) === rawStaticIds.length
        ? rawStaticIds.length
        : 0;

    let logits: Float32Array = new Float32Array(cfg.vocab_size);
    const match = usePrefixCache ? prefixCache.bestReuse(pids, canSnap) : { kind: 'none' as const, reuse: 0 };
    const reuse = match.reuse;
    if (match.kind === 'live') {
      prefillReusedTokens += reuse;
      logits = new Float32Array(match.lastLogits);
      if (opts.onPrefill) opts.onPrefill(reuse, pids.length);
    } else if (match.kind === 'snapshot') {
      runtime.restore!(match.snapshot.state);
      prefillReusedTokens += reuse;
      if (match.lastLogits) logits = new Float32Array(match.lastLogits);
      if (opts.onPrefill) opts.onPrefill(reuse, pids.length);
    } else {
      runtime.reset();
      prefixCache.clearLive();
    }

    const needStaticSnap =
      canSnap &&
      staticBoundary > 0 &&
      reuse < staticBoundary &&
      !prefixCache.hasStaticSnapshotFor(pids.slice(0, staticBoundary));

    if (usePrefixCache && reuse < pids.length) {
      // Clear live tracking before stepping so an abort mid-prefill cannot leave stale live state.
      prefixCache.clearLive();
    }
    for (let i = reuse; i < pids.length; i++) {
      const isLast = i === pids.length - 1;
      logits = await runtime.step(pids[i]!, isLast ? undefined : { skipLogits: true });
      if (needStaticSnap && i === staticBoundary - 1) {
        prefixCache.saveStaticSnapshot(pids.slice(0, staticBoundary), runtime.snapshot!());
      }
      if (opts.onPrefill && (i % 16 === 0 || isLast)) opts.onPrefill(i + 1, pids.length);
      if ((i & 15) === 15) await tick();
      check();
    }
    if (usePrefixCache) {
      prefixCache.recordPrefill(pids, logits);
      // Snapshot pre-answer state so Round 2+ (after <think> is stripped) reuses the full prompt.
      if (canSnap && (match.kind !== 'snapshot' || reuse < pids.length)) {
        prefixCache.saveTurnSnapshot(pids, logits, runtime.snapshot!());
      }
    }

    const reader = new Reader(tok);
    const callOpenId = tok.pieceId('<tool_call>') ?? -1;
    const callCloseId = tok.pieceId('</tool_call>') ?? -1;
    const grammar = useConstrainedTools && allowToolsThisRound && roundTools?.length ? new ToolCallGrammarMask(tok, roundTools) : null;
    const bannedIds: number[] = [];
    if (opts.thinking === false && thinkId !== null && thinkId !== undefined && thinkId >= 0) bannedIds.push(thinkId);
    if (!allowToolsThisRound && callOpenId >= 0) bannedIds.push(callOpenId);
    const generated: number[] = [];
    const repSeen: number[] = [];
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
        // Never apply repetition_penalty inside `<tool_call>` JSON (corrupts exact entity names, IDs,
        // and numbers), and clear `repSeen` at `</think>` / `</tool_call>` boundaries so reasoning
        // tokens never penalize entities or figures in the emitted call or final answer.
        const effSampling = reader.mode === 'call' ? { ...sampling, repetition_penalty: 1.0 } : sampling;
        next = nextToken(logits, repSeen, effSampling, bannedIds.length ? bannedIds : null, grammar, generated);
      }
      if (stops.has(next)) {
        roundStopped = true;
        break;
      }
      // Match rl_rollout / flagship_100m_gate: once a `<tool_call>...</tool_call>` has closed in an
      // executable round, allow consecutive parallel `<tool_call>`s (with optional whitespace), but stop
      // immediately if the model starts emitting non-call text before the tool result arrives.
      if (
        reader.calls.length > 0 &&
        reader.mode === 'text' &&
        allowToolsThisRound &&
        next !== callOpenId
      ) {
        const piece = tok.decode([next]);
        if (piece.trim().length > 0) {
          roundStopped = true;
          break;
        }
      }
      generated.push(next);
      const repSpan = degenerateRepetitionSpan(generated);
      if (repSpan > 0) {
        roundStopped = true;
        repeatedBreak = true;
        // `next` has not been fed to `reader` yet, so `roundText` currently holds `repSpan - 1`
        // already-emitted duplicate tokens at its tail; trim them cleanly.
        const emittedDup = generated.slice(generated.length - repSpan, generated.length - 1);
        const dupTail = stripAnswerTags(tok.decode(emittedDup));
        if (dupTail && roundText.endsWith(dupTail)) {
          roundText = roundText.slice(0, roundText.length - dupTail.length).trimEnd();
        }
        break;
      }
      n += 1;
      drawn += 1;
      for (const ev of reader.feed(next)) handle(ev);
      if (next === thinkCloseId || next === callCloseId) {
        repSeen.length = 0;
      } else if (reader.mode !== 'call') {
        repSeen.push(next);
      }
      if (reader.mode === 'think') thinkTokens += 1;
      logits = await runtime.step(next);
      if (usePrefixCache) prefixCache.recordDecodeStep(next, logits);
      if ((n & 1) === 0) await tick();
    }
    for (const ev of reader.finalize()) handle(ev);

    const text = stripAnswerTags(roundText).trim();
    const reason = roundReason.trim();
    const allowedToolNames = new Set((roundTools ?? []).map((t) => t.name));
    const bracketCalls =
      reader.calls.length === 0 && allowToolsThisRound && allowedToolNames.size > 0
        ? parseBracketToolCalls(text, allowedToolNames)
        : [];
    const emittedCalls = reader.calls.length > 0 ? reader.calls : bracketCalls;
    const effectiveText = bracketCalls.length > 0 ? '' : text;
    if (effectiveText) answers.push(effectiveText);
    if (reason) reasons.push(reason);
    if (n >= room) reachedLength = true;

    if (emittedCalls.length && allowToolsThisRound) {
      check();
      const roundCalls = emittedCalls.slice(0, maxCallsPerRound);
      const validCalls = roundCalls.filter((c) => !c.invalid && Boolean(c.name));
      if (validCalls.length === 0) {
        consecutiveBadOrDupRounds += 1;
        if (consecutiveBadOrDupRounds >= 2) {
          finish = 'stop';
          break;
        }
        // Do NOT feed `name: "invalid_tool_call"` back into assistant `<tool_call>` history.
        msgs.push({ role: 'assistant', content: effectiveText });
        msgs.push({
          role: 'tool',
          content: truncateToolResponse(
            'Error: invalid tool call JSON. Output strictly {"name":"<tool>","arguments":{...}} inside <tool_call>...</tool_call>.',
            maxToolResponseChars,
          ),
        });
        finish = 'tool_calls';
        continue;
      }

      const callSig = (c: ToolRecord): string => `${c.name}::${JSON.stringify(c.arguments ?? {})}`;
      const hasNewCall = validCalls.some((c) => !seenCallSigs.has(callSig(c)));
      if (!hasNewCall) {
        consecutiveBadOrDupRounds += 1;
        if (consecutiveBadOrDupRounds >= 2) {
          finish = 'stop';
          break;
        }
      } else {
        consecutiveBadOrDupRounds = 0;
      }
      for (const c of validCalls) seenCallSigs.add(callSig(c));

      msgs.push({
        role: 'assistant',
        content: effectiveText,
        calls: validCalls.map((c) => ({ name: c.name, arguments: c.arguments })),
      });
      // Partition consecutive tool calls into batches: consecutive `read_only` calls run concurrently
      // via Promise.all (preserving order); each `acting` call runs sequentially for onApprove dialogs.
      const runOneCall = async (
        c: ToolRecord,
        tier: string,
        _start: FlagshipToolProgress,
      ): Promise<{ result: Record<string, unknown>; durationMs: number }> => {
        let allowed = true;
        if (tier === 'acting' && opts.onApprove) allowed = await opts.onApprove(c.name, c.arguments, tier);
        if (!allowed) return { result: { error: 'declined by the user before running' }, durationMs: 0 };
        const t0 = performance.now();
        try {
          const hit = await opts.executeTool!(c.name, c.arguments, signal);
          return {
            result: hit ? hit.result : { error: `no tool named ${c.name}` },
            durationMs: performance.now() - t0,
          };
        } catch (e) {
          if (signal?.aborted) throw aborted();
          return {
            result: { error: String((e as Error)?.message ?? e) },
            durationMs: performance.now() - t0,
          };
        }
      };

      let k = 0;
      while (k < validCalls.length) {
        const firstTier = opts.tiers?.[validCalls[k]!.name] ?? 'read_only';
        if (firstTier === 'read_only') {
          const batch: Array<{ call: ToolRecord; tier: string; start: FlagshipToolProgress }> = [];
          while (k < validCalls.length) {
            const c = validCalls[k]!;
            const tier = opts.tiers?.[c.name] ?? 'read_only';
            if (tier !== 'read_only') break;
            const start: FlagshipToolProgress = { round: round + 1, name: c.name, arguments: c.arguments, tier };
            batch.push({ call: c, tier, start });
            opts.onToolStart?.(start);
            k += 1;
          }
          const results = await Promise.all(batch.map((item) => runOneCall(item.call, item.tier, item.start)));
          for (let j = 0; j < batch.length; j++) {
            const item = batch[j]!;
            const { result, durationMs } = results[j]!;
            const receipt = await computeReceipt(item.call.name, item.call.arguments, result, durationMs);
            const entry: ToolCall = {
              round: round + 1,
              name: item.call.name,
              arguments: item.call.arguments,
              result,
              receipt,
              tier: item.tier,
            };
            toolCallsOut.push(entry);
            opts.onToolDone?.({ ...item.start, result, receipt });
            msgs.push({
              role: 'tool',
              content: truncateToolResponse(formatToolResponseForModel(result), maxToolResponseChars),
            });
          }
        } else {
          const c = validCalls[k]!;
          const start: FlagshipToolProgress = { round: round + 1, name: c.name, arguments: c.arguments, tier: firstTier };
          opts.onToolStart?.(start);
          const { result, durationMs } = await runOneCall(c, firstTier, start);
          const receipt = await computeReceipt(c.name, c.arguments, result, durationMs);
          const entry: ToolCall = {
            round: round + 1,
            name: c.name,
            arguments: c.arguments,
            result,
            receipt,
            tier: firstTier,
          };
          toolCallsOut.push(entry);
          opts.onToolDone?.({ ...start, result, receipt });
          msgs.push({
            role: 'tool',
            content: truncateToolResponse(formatToolResponseForModel(result), maxToolResponseChars),
          });
          k += 1;
        }
      }
      finish = 'tool_calls';
      continue;
    }
    finish = repeatedBreak ? 'repeated' : reachedLength && !roundStopped ? 'length' : reader.calls.length ? 'tool_calls' : 'stop';
    break;
  }

  const rawAnswer = answers.join('\n').trim();
  const hasSucceededTool = toolCallsOut.some((c) => !('error' in c.result));
  const answer = !rawAnswer && hasSucceededTool ? 'Verified tool receipt above.' : rawAnswer;
  const reasoning = reasons.join('\n').trim();
  const hasNonLocalSuccess = toolCallsOut.some((c) => !('error' in c.result) && !LOCAL_TOOLS.has(c.name));
  const hasLocalSuccess = toolCallsOut.some((c) => !('error' in c.result) && LOCAL_TOOLS.has(c.name));
  const provenance: FlagshipMeta['provenance'] = hasNonLocalSuccess
    ? 'tool'
    : hasLocalSuccess
      ? 'local_tool'
      : toolCallsOut.length === 0 && ABSTENTION_RE.test(answer)
        ? 'abstained'
        : 'weights_only';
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
    prefill_reused_tokens: prefillReusedTokens,
    answer_tokens: answerTokens,
    reasoning_tokens: reasoningTokens,
    exchanges: 0,
    exchanges_dropped: 0,
    seconds,
    tok_s: seconds > 0 ? roundTo(answerTokens / seconds, 1) : undefined,
    backend: bundle.backend ?? runtime.backend ?? 'cpu',
    provenance,
    grammar_locked: Boolean(useConstrainedTools && tools.length > 0),
    finish: finish === 'tool_calls' && opts.executeTool
      ? finish
      : finish === 'repeated'
        ? 'repeated'
        : finish === 'length'
          ? 'length'
          : 'stop',
    rendered: lastPrompt,
  };
  return { answer, reasoning, step: opts.step ?? undefined, meta };
}
