// Pure models, storage, presets, and helpers extracted from ChatConsole.tsx.

import type { ChatModelRow } from '@/lib/apiTypes';
import { connKey, PUBLIC_EDITION, type Connection } from '@/lib/providers';
import type { Thread } from '@/lib/conversations';
import { pageCards, type Arrangement, type PageCard } from '@/lib/pageCards';
import type { RunningTool, ToolCall } from '@/components/ToolCard';

// the 7m in the page (22 November): one load a page, shared by every ask; the model's code is loaded only when asked
// each in-page model by its bundle (e.g. /models/100m/)
export const tinyModels = new Map<string, import('@/lib/tiny/model').TinyModel>();
export const tinyLoading = new Map<string, Promise<import('@/lib/tiny/model').TinyModel>>();
export function loadTinyOnce(bundle = '/models/7m/'): Promise<import('@/lib/tiny/model').TinyModel> {
  const have = tinyModels.get(bundle);
  if (have) return Promise.resolve(have);
  let p = tinyLoading.get(bundle);
  if (!p) {
    p = import('@/lib/tiny/model').then((m) => m.loadTiny(bundle)).then((m) => { tinyModels.set(bundle, m); return m; });
    p.catch(() => tinyLoading.delete(bundle));
    tinyLoading.set(bundle, p);
  }
  return p;
}

// The console is three sections you open like an accordion (13 November, Justin: "sections you can click, so
// for the chat to expand, you click the middle section, and then if you want past chats etc left section and
// if you want settings right section … pop 2/3 or 1/3 or all 3"). Each third of the bar opens its own column
// of the drawer, alone or beside the others; the drawer is open while any one of them is.
export interface Panes { past: boolean; chat: boolean; set: boolean }
export const NONE: Panes = { past: false, chat: false, set: false };
export const anyOpen = (p: Panes): boolean => p.past || p.chat || p.set;
// Thorp's own models answer on this server, and every POST to it is the owner's (auth.py, audit 2.1): a browser
// without the login used to read "the dashboard answered 401" (19 November, Justin: "can you fix this"). It now says
// what to do, with the login one click away and a model in the browser as the other way.
export const NEEDS_LOGIN = 'Thorp’s own models answer only when you are logged in.';

export const ago = (t: number): string => {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
};
export const lastLine = (t: Thread): string => (
  ([...t.messages].reverse().find((m) => m.text)?.text || t.lastPreview || '').replace(/\s+/g, ' ').slice(0, 90)
);

// The console's prompt (16 November, Justin: "in the chat terminal for the settings part, it should have an extra
// tab here for the prompt. So it should show if there is a default prompt from the model and also allow us to
// insert our standard template prompt when testing these models"). One instruction per model, kept in this
// browser and sent as the system turn through the model's own template; empty is nothing of ours, which is what
// every request did before, so the template's own default is what the model reads.
export const SYSTEM_SLOT = 'thorp.chat.system.v1';
export type Systems = Record<string, string>;
export const loadSystems = (): Systems => {
  try {
    const raw = JSON.parse(localStorage.getItem(SYSTEM_SLOT) || 'null');
    return raw && typeof raw === 'object' ? (raw as Systems) : {};
  } catch { return {}; }
};
export const saveSystems = (s: Systems): void => {
  try { localStorage.setItem(SYSTEM_SLOT, JSON.stringify(s)); } catch { /* blocked */ }
};
// what one model's own chat template writes before the first turn, and whether it takes a system turn at all
export interface TemplatePrompt { default: string | null; takes: boolean; why: string }

// The house presets (16 November, Justin: "can you give me what our system prompt should be for falcon tiny 90m
// smolm2 360, Qwen 0.8B and HRM text 1B"): one standard text for the outside models, and the shorter one the 90M
// gets. Short on purpose — the system turn is charged against the console's budget (10% of the window by default)
// and a 90M–1B model has little capacity to spend on an instruction it may half ignore. A new model starts on
// these; clear the box to read the template's own default instead.
export const HOUSE_PROMPT =
  'You are a careful assistant. Answer the question directly, in plain English. If you are not sure, say so rather than guess.';
export const NED_KELLY_SYSTEM_PROMPT =
  'You are Ned Kelly 100M, a compact local Australian AI built by Nothing Up. Answer concisely in modern Australian English. Only call tools declared in <tools>; if no tool fits or you do not know a fact, say so plainly in one sentence instead of guessing.';
export const NED_KELLY_WIRE_TEMPLATE =
  '<tools>\n[...active browser & MCP tool schemas...]\n</tools>\n<system>{system}</system>\n<question>{question}</question>\n<answer><think>...</think><tool_call>{"name":"...","arguments":{}}</tool_call></answer><end>';
export const PRESETS: Record<string, { text: string; why: string }> = {
  'smollm2-360m-instruct': {
    text: HOUSE_PROMPT,
    why: 'the house standard; its own “named SmolLM” default was tuned in, so “clear” is that baseline',
  },
  'qwen3-5-0-8b': {
    text: HOUSE_PROMPT,
    why: 'the house standard for the 0.8B; “clear” reads its template alone',
  },
  'ned-kelly-100m': {
    text: '',
    why: 'native Charter v20 format (no <system> wrapper; trained on <tools>/<question>/<answer> directly)',
  },
};
/** The preset a model starts on: its own named one, else the house standard (27 tokens in every tokeniser). */
export const presetOf = (key: string): { text: string; why: string } => {
  if (/100m|ned.?kelly|flagship/i.test(key)) return PRESETS['ned-kelly-100m']!;
  return PRESETS[key] || { text: HOUSE_PROMPT, why: 'the house standard, 27 tokens' };
};

// The sampler's four numbers (15 November, Justin: "add all those settings with healthy defaults in the chat
// settings"): tuned for 100M stability — moderate temperature (0.40) and firmer repeat penalty (1.15) curb
// hallucinations and loops without flattening voice. Visitors can still adjust or reset under Settings › Advanced.
export interface Sampling { temperature: number; top_p: number; min_p: number; repetition_penalty: number }
export const SAMPLING_DEFAULTS: Sampling = { temperature: 0.0, top_p: 1.0, min_p: 0.0, repetition_penalty: 1.08 };
export const SAMPLING_SLOT = 'thorp.chat.sampling.v2';
export const KNOBS: { key: keyof Sampling; label: string; min: number; max: number; step: number; why: string }[] = [
  { key: 'temperature', label: 'temperature', min: 0, max: 2, step: 0.05, why: 'how far from the likeliest next word it may wander: 0 is always the likeliest, 2 is nearly a random walk' },
  { key: 'top_p', label: 'top-p', min: 0.05, max: 1, step: 0.05, why: 'the share of the probability mass kept before drawing: 0.9 drops the unlikely nine tenths, 1 keeps everything' },
  { key: 'min_p', label: 'min-p', min: 0, max: 0.5, step: 0.01, why: 'drop any word less likely than this share of the best one: a floor under nonsense, 0 is off' },
  { key: 'repetition_penalty', label: 'repeat', min: 1, max: 2, step: 0.05, why: 'what a word already in the last 64 costs to say again: 1 is free, 1.1 a nudge, 1.5 will not say it twice' },
];
export const loadSampling = (): Sampling => {
  try {
    const raw = JSON.parse(localStorage.getItem(SAMPLING_SLOT) || 'null');
    if (raw && typeof raw === 'object') {
      return {
        temperature: Number.isFinite(raw.temperature) ? Number(raw.temperature) : SAMPLING_DEFAULTS.temperature,
        top_p: Number.isFinite(raw.top_p) ? Number(raw.top_p) : SAMPLING_DEFAULTS.top_p,
        min_p: Number.isFinite(raw.min_p) ? Number(raw.min_p) : SAMPLING_DEFAULTS.min_p,
        repetition_penalty: Number.isFinite(raw.repetition_penalty) ? Number(raw.repetition_penalty) : SAMPLING_DEFAULTS.repetition_penalty,
      };
    }
  } catch { /* blocked or rubbish: the defaults */ }
  return SAMPLING_DEFAULTS;
};


// The generated ChatModel row (api.gen.ts) with what the console narrows: kind is thorp or foreign, a ship has
// a key and a name, `via` is a model this browser talks to itself, and the facts carry the thinking and tool
// support. (Was a hand-written copy of the whole row, 18 November.)
export type Model = ChatModelRow & {
  kind: 'thorp' | 'foreign';
  // a model this browser talks to itself, on the visitor's machine or a cloud provider (lib/providers.ts,
  // 13 November); absent for the models Thorp's own server runs
  via?: Connection;
  bundle?: string;
  bundleMb?: number;
  ship_key: string;
  name: string;
  params: number | null;
  available: boolean;
  run: { run: string; step: string } | null;
  facts?: (NonNullable<ChatModelRow['facts']> & {
    thinking?: { mode: 'toggle' | 'auto' | 'none'; default: boolean; why?: string } | null;
    tools?: { format: string | null; why?: string } | null;
  }) | null;
};
export interface Meta {
  prompt_tokens?: number;
  answer_tokens?: number;
  reasoning_tokens?: number;
  cached_tokens?: number;
  cache_pct?: number;
  prefill_reused_tokens?: number;
  dropped_turns?: number;
  finish?: string;
  seconds?: number;
  tok_s?: number;
  backend?: 'webgpu' | 'cpu';
  provenance?: 'tool' | 'local_tool' | 'abstained' | 'weights_only';
  grammar_locked?: boolean;
  settings?: { max_tokens?: number; [key: string]: unknown };
  think_capped?: boolean;
  tool_calls?: ToolCall[];
  memory_injected?: boolean;
  arranged?: Arrangement | null;
  kept?: { id?: number }[];
  rendered?: string;
}
export interface Say { role: 'you' | 'thorp'; text: string; model?: string; meta?: Meta; thinking?: string }
export interface Reply { answer?: string; reasoning?: string; error?: string; step?: string; meta?: Meta }
// the answer while it is being written: reasoning, answer, completed tool calls, and live running tools
export interface Live { text: string; thinking: string; n: number; tools: ToolCall[]; running: RunningTool[] }

/** Compact text summary of a tool call's result, carried in multi-turn history so follow-up questions remember tool outputs. */
export function compactToolSummary(c: ToolCall): { name: string; summary: string } {
  const r = c.result || {};
  const raw = r.error ?? r.summary ?? r.answer ?? r.output ?? (r.local ? `${r.weekday ? `${r.weekday}, ` : ''}${r.local}` : r.text) ?? '';
  return { name: c.name, summary: String(raw).replace(/\s+/g, ' ').trim().slice(0, 160) };
}

/** Snapshot of the page the user is currently looking at, so `browser.read_page` works on every console model. */
export function activePageSnapshot(): { title: string; text: string; url: string; cards: PageCard[] } | undefined {
  if (typeof document === 'undefined') return undefined;
  const main = (document.querySelector('main') as HTMLElement | null) || document.body;
  const text = (main?.innerText || '').trim().slice(0, 12000);
  const cards = pageCards();
  if (!text && !document.title && !cards.length) return undefined;
  return { title: document.title || '', text, url: location.href, cards };
}

// the labs, as thorp/labs.py LABS and the leaderboard's MAKER: a lab first, then its model
export const LABS: [RegExp, string][] = [
  [/inkling|thinkingmachines/i, 'Thinking Machines'],
  [/qwen/i, 'Alibaba'],
  [/llama/i, 'Meta'],
  [/phi/i, 'Microsoft'],
  [/pythia/i, 'EleutherAI'],
  [/gemma/i, 'Google'],
  [/smollm/i, 'Hugging Face'],
  [/gpt-oss/i, 'OpenAI'],
  [/maincoder/i, 'Maincode'],
];
export const labOf = (m: Model): string => m.lab || (LABS.find(([re]) => re.test(`${m.model || ''} ${m.name}`)) || [null, 'Other'])[1] as string;

// Gemma 4 12B (Google), served by this backend through mlx_lm: the best open model near 15B that fits a 16 GB Mac
// (6.74 GB at 4-bit). Registered in data/lab-downloads.json once its weights are cached.
export const GEMMA_REPO = 'mlx-community/gemma-4-12B-it-4bit';
export const isGemma = (m: Model): boolean => m.kind === 'foreign' && !m.via && (m.facts as { repo?: string } | undefined)?.repo === GEMMA_REPO;

/** The old Ned Kelly class, the 400k towing tank and the 7m bodkin, retired from the site on 18 December 2026 (Justin:
 *  "completely retire ned kelly 7m completely from the ui"). The name now belongs to the 100M flagship, so a ship is
 *  retired by its size, not its name: whatever the server still lists of them is never offered. */
export const isRetiredShip = (m: Model): boolean =>
  m.kind === 'thorp' && /\b(400k|300k|1m|6m|7m|9m|50m|70m)\b/i.test(`${m.name} ${m.ship_key || ''} ${m.run?.run || ''}`);

export const convoKeyOf = (m: Model): string => (m.via ? connKey(m.via) : m.kind === 'foreign' ? `foreign:${m.model}` : `ship:${m.ship_key}`);
export const hrefOf = (m: Model): string => (m.via ? '' : m.kind === 'foreign' ? `/chat?model=${encodeURIComponent(String(m.model || ''))}` : `/chat?ship=${encodeURIComponent(m.ship_key)}`);

/** Thinking capability for a browser-connected model (e.g. Inkling 2 Mini on local Ollama supports
 *  `reasoning_effort`: `none` when off, `low`/`medium`/`high` when on). */
export const REASONING_BROWSER_MODEL = /inkling|thinkingmachines|deepseek-r1|qwq|qwen3|gpt-oss|\bo[134](?:\b|-)|gpt-5|gemini-2\.5|gemini-3/i;
export function browserThinking(c: Connection): { mode: 'toggle' | 'auto' | 'none'; default: boolean; why: string } {
  if (c.wire === 'openai' && REASONING_BROWSER_MODEL.test(c.model)) {
    return {
      mode: 'toggle',
      default: true,
      why: 'toggle reasoning on or off via reasoning_effort (off sends none; on streams thought above the answer)',
    };
  }
  if (c.wire === 'openai' && (c.provider === 'ollama' || c.provider === 'local')) {
    return {
      mode: 'toggle',
      default: false,
      why: 'toggle reasoning on or off when supported by the local model (sends reasoning_effort)',
    };
  }
  return { mode: 'none', default: false, why: 'set by the model itself: what it streams of its reasoning is shown above its answer' };
}

/** A browser connection as one of the console's models: streams reasoning natively and runs Thorp's sealed
 *  tools through `/api/tools/run` on the private dashboard (including Thinking Machines Inkling 2 Mini). */
export const modelOfConnection = (c: Connection): Model => ({
  kind: 'foreign', via: c, model: c.model, ship_key: `conn:${c.provider}:${c.base}`, name: c.modelLabel || c.model, lab: c.label,
  params: null, available: true, run: null,
  facts: {
    context: c.context ?? (/inkling/i.test(c.model) ? 32768 : null), tuning: 'instruct',
    thinking: browserThinking(c),
    // our own flagship (scripts/serve_flagship.py) takes the page's tools and any MCP servers added in Settings
    tools: c.provider === 'nothingup'
      ? { format: c.wire, why: 'the page’s own tools and the MCP servers added below, written in the flagship’s <tool_call> marks' }
      : PUBLIC_EDITION
      ? { format: null, why: 'Thorp’s tools run on its own server, so they are available on the local dashboard' }
      : { format: c.wire, why: 'native function calling wired through Thorp’s sealed tool bridge (/api/tools/run)' },
  },
});

export const num = (v: number | null | undefined): string => (v == null ? '–' : v.toLocaleString());
