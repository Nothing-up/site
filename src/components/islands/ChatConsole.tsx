// The chat console: a permanent drawer that slides up from the bottom of every page (11 November, Justin:
// "There needs to be a permanent chat model that slides up from the bottom of the screen. Very elegant,
// fal image of wooden carvings like a beautiful ship navigation panel built in the hey day or the merchant
// navy days. It slides up and then it's the chat console, where you can choose any instruct model you
// want, see the context window, and also save notes").
//
// The panel is carved oak and brass from the site's own kit (styles/carving.css, "the chrome"): the rail
// wears a graduated scale, the drawers are cut like a ledger, and the compass rose marks the chat's plate.
// The old drawn oak (`Woodwork`) and the photographic plate gave way to the kit, so the console's brass is
// the same brass as the page's.
//
// It is the chat now (12 November, Justin: "the main chat page can be deprecated. We'll only use the
// terminal"): the same /api/chat, the same conversation store, the same context meter, plus notes. The
// /chat address is retired to a notice that hands its model to this console and opens it.

import { lazy, memo, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { ContextMeter } from '../ContextMeter';
import { TabNav } from '../TabNav';
import ConsoleConnect from './ConsoleConnect';
import {
  ApprovalGateCard, DockedSupplement, RunningToolCard, ToolCard,
  type RunningTool, type Supplement, type ToolCall,
} from '../ToolCard';
import type { DrakeGameConfig } from '@/lib/drakeEngine';
import { Tip } from '@/components/ui/tooltip';
// Loaded when first shown (2 December, the UI audit's second round): the game's theatre and the cabinet's three
// panels were in every page's script, though most visits never open the console, let alone a game or the cabinet.
const DrakeGameTheatre = lazy(() => import('../DrakeGameFrame').then((m) => ({ default: m.DrakeGameTheatre })));
const MemoryCabinet = lazy(() => import('../CabinetPanels').then((m) => ({ default: m.MemoryCabinet })));
const LmsCabinet = lazy(() => import('../CabinetPanels').then((m) => ({ default: m.LmsCabinet })));
const ToolsCabinet = lazy(() => import('../CabinetPanels').then((m) => ({ default: m.ToolsCabinet })));
import TryDeck, { expectedWords, levelWords, verdictOf, type AskInfo, type Level, type Tally } from './TryDeck';
import LanguageSetting from './LanguageSetting';
import RichText from '@/lib/richtext';
import type { ChatModelRow } from '@/lib/apiTypes';
import {
  LOCAL_SERVERS, PUBLIC_EDITION, RUNTIME_EVENT, SERVER_CONNECTION, chatStream, connKey, loadConnection,
  loadRuntime, localConnection, probeLocal, recentConnections, saveConnection, stillThere,
  type Connection, type ModelInfo, type Probe, type Runtime, type ToolSchema,
} from '@/lib/providers';
import {
  ARCHIVE_FOLDER, addFolder, archiveThread, autoTitle, dropFolder, fileThreads, getThread, listFolders, listThreads,
  loadThread, newId, removeThread, renameFolder, renameThread, restoreThread, saveThread, setThreadSaved, subscribe, syncThreadsOnce, type Thread,
} from '@/lib/conversations';
import { applyArrangement, pageCards, resetArrangement, type Arrangement, type PageCard } from '@/lib/pageCards';
import { useLogin } from '@/lib/login';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { Textarea } from '@ui-sdk/react/textarea';
import { useShortcut, useShortcutHint } from '@ui-sdk/react/shortcuts';
import { ConsoleCheckbox, ConsoleSelect, ConsoleSlider, ConsoleSwitch, type Choice } from '../ConsoleControls';
import { Button } from '@ui-sdk/react/button';
import { isPageTool, PAGE_TIERS, PAGE_TOOLS, runPageTool } from '@/lib/consoleAgent';
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuTrigger } from '@ui-sdk/react/menu';
import { createScrollAreaController, ScrollArea, ScrollAreaContent, ScrollAreaScrollToEnd, ScrollAreaViewport } from '@ui-sdk/react/scroll-area';

// the 7m in the page (22 November): one load a page, shared by every ask; the model's code is loaded only when asked
// each in-page model by its bundle (28 November: the 7m at /models/7m/, the Edith Cowan 70m at /models/70m/)
const tinyModels = new Map<string, import('@/lib/tiny/model').TinyModel>();
const tinyLoading = new Map<string, Promise<import('@/lib/tiny/model').TinyModel>>();
function loadTinyOnce(bundle = '/models/7m/'): Promise<import('@/lib/tiny/model').TinyModel> {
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
interface Panes { past: boolean; chat: boolean; set: boolean }
const NONE: Panes = { past: false, chat: false, set: false };
const anyOpen = (p: Panes): boolean => p.past || p.chat || p.set;
// Thorp's own models answer on this server, and every POST to it is the owner's (auth.py, audit 2.1): a browser
// without the login used to read "the dashboard answered 401" (19 November, Justin: "can you fix this"). It now says
// what to do, with the login one click away and a model in the browser as the other way.
const NEEDS_LOGIN = 'Thorp’s own models answer only when you are logged in.';

const ago = (t: number): string => {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
};
const lastLine = (t: Thread): string => (
  ([...t.messages].reverse().find((m) => m.text)?.text || t.lastPreview || '').replace(/\s+/g, ' ').slice(0, 90)
);

// The console's prompt (16 November, Justin: "in the chat terminal for the settings part, it should have an extra
// tab here for the prompt. So it should show if there is a default prompt from the model and also allow us to
// insert our standard template prompt when testing these models"). One instruction per model, kept in this
// browser and sent as the system turn through the model's own template; empty is nothing of ours, which is what
// every request did before, so the template's own default is what the model reads.
const SYSTEM_SLOT = 'thorp.chat.system.v1';
type Systems = Record<string, string>;
const loadSystems = (): Systems => {
  try {
    const raw = JSON.parse(localStorage.getItem(SYSTEM_SLOT) || 'null');
    return raw && typeof raw === 'object' ? (raw as Systems) : {};
  } catch { return {}; }
};
const saveSystems = (s: Systems): void => {
  try { localStorage.setItem(SYSTEM_SLOT, JSON.stringify(s)); } catch { /* blocked */ }
};
// what one model's own chat template writes before the first turn, and whether it takes a system turn at all
interface TemplatePrompt { default: string | null; takes: boolean; why: string }

// The house presets (16 November, Justin: "can you give me what our system prompt should be for falcon tiny 90m
// smolm2 360, Qwen 0.8B and HRM text 1B"): one standard text for the outside models, and the shorter one the 90M
// gets. Short on purpose — the system turn is charged against the console's budget (10% of the window by default)
// and a 90M–1B model has little capacity to spend on an instruction it may half ignore. A new model starts on
// these; clear the box to read the template's own default instead.
const HOUSE_PROMPT =
  'You are a careful assistant. Answer the question directly, in plain English. If you are not sure, say so rather than guess.';
const PRESETS: Record<string, { text: string; why: string }> = {
  'smollm2-360m-instruct': {
    text: HOUSE_PROMPT,
    why: 'the house standard; its own “named SmolLM” default was tuned in, so “clear” is that baseline',
  },
  'qwen3-5-0-8b': {
    text: HOUSE_PROMPT,
    why: 'the house standard for the 0.8B; “clear” reads its template alone',
  },
};
/** The preset a model starts on: its own named one, else the house standard (27 tokens in every tokeniser). */
const presetOf = (key: string): { text: string; why: string } =>
  PRESETS[key] || { text: HOUSE_PROMPT, why: 'the house standard, 27 tokens' };

// The sampler's four numbers (15 November, Justin: "add all those settings with healthy defaults in the chat
// settings"): what a foreign ship's own weights are drawn with. A bare temperature is why Qwen3.5 0.8B answered
// an essay question with "I mean" 300 times — nothing drew the tail in (top-p), dropped it (min-p) or penalised
// the repetition. These defaults are the healthy ones; the console keeps the visitor's under one slot.
export interface Sampling { temperature: number; top_p: number; min_p: number; repetition_penalty: number }
export const SAMPLING_DEFAULTS: Sampling = { temperature: 0.7, top_p: 0.9, min_p: 0.05, repetition_penalty: 1.1 };
const SAMPLING_SLOT = 'thorp.chat.sampling.v1';
const KNOBS: { key: keyof Sampling; label: string; min: number; max: number; step: number; why: string }[] = [
  { key: 'temperature', label: 'temperature', min: 0, max: 2, step: 0.05, why: 'how far from the likeliest next word it may wander: 0 is always the likeliest, 2 is nearly a random walk' },
  { key: 'top_p', label: 'top-p', min: 0.05, max: 1, step: 0.05, why: 'the share of the probability mass kept before drawing: 0.9 drops the unlikely nine tenths, 1 keeps everything' },
  { key: 'min_p', label: 'min-p', min: 0, max: 0.5, step: 0.01, why: 'drop any word less likely than this share of the best one: a floor under nonsense, 0 is off' },
  { key: 'repetition_penalty', label: 'repeat', min: 1, max: 2, step: 0.05, why: 'what a word already in the last 64 costs to say again: 1 is free, 1.1 a nudge, 1.5 will not say it twice' },
];
const loadSampling = (): Sampling => {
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
type Model = ChatModelRow & {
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
interface Meta { prompt_tokens?: number; answer_tokens?: number; reasoning_tokens?: number; cached_tokens?: number; cache_pct?: number; dropped_turns?: number; finish?: string; seconds?: number; tok_s?: number; settings?: { max_tokens?: number; [key: string]: unknown }; think_capped?: boolean; tool_calls?: ToolCall[]; memory_injected?: boolean; arranged?: Arrangement | null; kept?: { id?: number }[]; rendered?: string }
interface Say { role: 'you' | 'thorp'; text: string; model?: string; meta?: Meta; thinking?: string;
  /** an ask sent from the Try deck: how well she knew it and what it wants (TryDeck) */ ask?: AskInfo;
  /** her first move, judged against the ask: right, wrong, or not judged */ ok?: boolean | null }
interface Reply { answer?: string; reasoning?: string; error?: string; step?: string; meta?: Meta }
// the answer while it is being written: reasoning, answer, completed tool calls, and live running tools
interface Live { text: string; thinking: string; n: number; tools: ToolCall[]; running: RunningTool[] }

/** Compact text summary of a tool call's result, carried in multi-turn history so follow-up questions remember tool outputs. */
function compactToolSummary(c: ToolCall): { name: string; summary: string } {
  const r = c.result || {};
  const raw = r.error ?? r.summary ?? r.answer ?? r.output ?? (r.local ? `${r.weekday ? `${r.weekday}, ` : ''}${r.local}` : r.text) ?? '';
  return { name: c.name, summary: String(raw).replace(/\s+/g, ' ').trim().slice(0, 160) };
}

/** Snapshot of the page the user is currently looking at, so `browser.read_page` works on every console model. */
function activePageSnapshot(): { title: string; text: string; url: string; cards: PageCard[] } | undefined {
  if (typeof document === 'undefined') return undefined;
  const main = (document.querySelector('main') as HTMLElement | null) || document.body;
  const text = (main?.innerText || '').trim().slice(0, 12000);
  const cards = pageCards();
  if (!text && !document.title && !cards.length) return undefined;
  return { title: document.title || '', text, url: location.href, cards };
}

// the labs, as thorp/labs.py LABS and the leaderboard's MAKER: a lab first, then its model
const LABS: [RegExp, string][] = [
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
const labOf = (m: Model): string => m.lab || (LABS.find(([re]) => re.test(`${m.model || ''} ${m.name}`)) || [null, 'Other'])[1] as string;

// Gemma 4 12B (Google), served by this backend through mlx_lm: the best open model near 15B that fits a 16 GB Mac
// (6.74 GB at 4-bit). Registered in data/lab-downloads.json once its weights are cached.
const GEMMA_REPO = 'mlx-community/gemma-4-12B-it-4bit';
const isGemma = (m: Model): boolean => m.kind === 'foreign' && !m.via && (m.facts as { repo?: string } | undefined)?.repo === GEMMA_REPO;
const isEdithCowan = (m: Model): boolean => m.kind === 'thorp' && /70m|edith/i.test(`${m.name} ${m.run?.run || ''}`);

const convoKeyOf = (m: Model): string => (m.via ? connKey(m.via) : m.kind === 'foreign' ? `foreign:${m.model}` : `ship:${m.ship_key}`);
const hrefOf = (m: Model): string => (m.via ? '' : m.kind === 'foreign' ? `/chat?model=${encodeURIComponent(String(m.model || ''))}` : `/chat?ship=${encodeURIComponent(m.ship_key)}`);

/** Thinking capability for a browser-connected model (e.g. Inkling 2 Mini on local Ollama supports
 *  `reasoning_effort`: `none` when off, `low`/`medium`/`high` when on). */
const REASONING_BROWSER_MODEL = /inkling|thinkingmachines|deepseek-r1|qwq|qwen3|gpt-oss|\bo[134](?:\b|-)|gpt-5|gemini-2\.5|gemini-3/i;
function browserThinking(c: Connection): { mode: 'toggle' | 'auto' | 'none'; default: boolean; why: string } {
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
const modelOfConnection = (c: Connection): Model => ({
  kind: 'foreign', via: c, model: c.model, ship_key: `conn:${c.provider}:${c.base}`, name: c.modelLabel || c.model, lab: c.label,
  params: null, available: true, run: null,
  facts: {
    context: c.context ?? (/inkling/i.test(c.model) ? 32768 : null), tuning: 'instruct',
    thinking: browserThinking(c),
    tools: PUBLIC_EDITION
      ? { format: null, why: 'Thorp’s tools run on its own server, so they are available on the local dashboard' }
      : { format: c.wire, why: 'native function calling wired through Thorp’s sealed tool bridge (/api/tools/run)' },
  },
});

const num = (v: number | null | undefined): string => (v == null ? '–' : v.toLocaleString());

/** The machine's own numbers, kept out of the answer's line: dim, tabular, and quiet under the prose. */
function SayMeta({ meta, context, budget }: { meta: Meta; context: number | null; budget: number }) {
  const used = (meta.prompt_tokens ?? 0) + (meta.answer_tokens ?? 0) + (meta.reasoning_tokens ?? 0);
  const share = context ? Math.round((100 * used) / context) : null;
  return (
    <div className="consolemeta">
      {meta.reasoning_tokens ? (
        <span className="think">{meta.reasoning_tokens.toLocaleString()} thought{meta.think_capped ? ', capped' : ''}</span>
      ) : null}
      <span>{num(meta.prompt_tokens)} → {num(meta.answer_tokens)} tokens</span>
      {share != null ? <span>{share < 1 && used > 0 ? '<1' : share}% of {Math.round(context! / 1000)}k window</span> : null}
      {meta.cache_pct != null ? <span className={meta.cached_tokens ? 'ok' : 'dim'}>{meta.cache_pct}% cached</span> : null}
      {meta.dropped_turns ? <span className="warn">{meta.dropped_turns} turns left out</span> : null}
      {meta.seconds != null ? <span>{meta.seconds}s</span> : null}
      {meta.tok_s != null ? <span>{meta.tok_s} tok/s</span> : null}
      {meta.memory_injected ? <span title="your core memories and relevant history were injected into this turn">✦ memory</span> : null}
      <span className="dim">{num(meta.settings?.max_tokens ?? budget)} budget</span>
    </div>
  );
}

/** The turns already written (22 November, the snap): their own component, memoised, so a keystroke in the box, the
 *  live answer's clock or any other state of the console does not rebuild every turn above it. The handlers are read
 *  through `act` at the moment of the click, so they are always the console's current ones, never a stale copy. */
interface TurnActs {
  toggleFold: (i: number) => void;
  copySay: (i: number, text: string) => void;
  startEdit: (i: number) => void;
  retry: (i: number) => void;
  pinSupplement: (p: Supplement) => void;
  openGame: (g: DrakeGameConfig) => void;
  ask: (q: string) => void;
}
const Turns = memo(function Turns({ says, folded, copied, busy, tokens, modelName, context, canEdit, act }: {
  says: Say[]; folded: Set<number>; copied: number | null; busy: boolean; tokens: number; modelName?: string; canEdit: boolean;
  context: number | null; act: { current: TurnActs };
}) {
  return (
    <>
      {says.map((s, i) => {
        const shut = folded.has(i);
        return (
        <article key={i} className={`consolemsg ${s.role === 'you' ? 'is-you' : 'is-model'}${shut ? ' folded' : ''}`}>
          <div className="consolemsghead" onClick={() => act.current.toggleFold(i)}>
            <button type="button" className="consolefold" aria-expanded={!shut} aria-label={shut ? 'open this turn' : 'fold this turn'}>
              <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
            </button>
            <span className="consolemsgwho">{s.role === 'you' ? 'you' : (s.model || 'model')}</span>
            {s.ask ? <span className={`consolemsgend consolelevel lvl-${s.ask.level || 'none'}`} title="how much of this ask she read in her lessons (the Try deck)">{levelWords(s.ask)}</span> : null}
            {s.role === 'thorp' && s.ok != null && says[i - 1]?.ask ? (
              <span className={`consolemsgend ${s.ok ? 'consoleright' : 'warn'}`} title={`this ask wants ${expectedWords(says[i - 1].ask as AskInfo)} first; she ${s.meta?.tool_calls?.length ? `called ${s.meta.tool_calls.map((c) => c.name).join(', ')}` : 'called no tool'}`}>
                {s.ok ? 'first move as wanted' : `not the move wanted: ${expectedWords(says[i - 1].ask as AskInfo)}`}
              </span>
            ) : null}
            {s.meta && (s.meta.finish === 'length' || s.meta.finish === 'stopped' || s.meta.finish === 'lost' || s.meta.finish === 'repeated') ? (
              <span
                className={`consolemsgend ${s.meta.finish === 'length' || s.meta.finish === 'lost' || s.meta.finish === 'repeated' ? 'warn' : 'dim'}`}
                title={s.meta.finish === 'length' ? 'stopped at the token budget, not at its own end' : s.meta.finish === 'lost' ? 'the connection to the dashboard closed mid-answer: what had arrived was kept, the rest was lost' : s.meta.finish === 'repeated' ? 'it began saying one paragraph over: stopped there, not at the budget. Raise repeat, or lower temperature, in the settings' : 'stopped by you: what had arrived is kept'}
              >{s.meta.finish === 'length' ? 'budget reached' : s.meta.finish === 'lost' ? 'connection lost' : s.meta.finish === 'repeated' ? 'repeating itself' : 'stopped'}</span>
            ) : null}
                                </div>
          {shut ? (
            <div className="consolemsgfolded">{(s.text || s.thinking || '').replace(/\s+/g, ' ').slice(0, 160) || '…'}</div>
          ) : (<>
          {s.role === 'thorp' && s.thinking ? (
            <details className="consolethink first">
              <summary>thought<span className="note">{s.meta?.reasoning_tokens ? ` · ${s.meta.reasoning_tokens.toLocaleString()} tokens` : ''}</span></summary>
              <pre>{s.thinking}</pre>
            </details>
          ) : null}
          {s.meta?.tool_calls?.length ? (
            <div className="tc-list">
              {s.meta.tool_calls.map((c, j) => (
                <ToolCard
                  key={j}
                  c={c}
                  question={says[i - 1]?.role === 'you' ? says[i - 1].text : ''}
                  modelName={s.model || modelName}
                  onPinSupplement={(p) => act.current.pinSupplement(p)}
                  onOpenGame={(g) => act.current.openGame(g)}
                  onAsk={(q) => act.current.ask(q)}
                />
              ))}
            </div>
          ) : null}
          {s.text ? (
            <div className="consolemsgtext"><RichText text={s.text} /></div>
          ) : !!modelName?.includes('Ned Kelly') && s.role !== 'you' ? (
            <div className="consolemsgdecline">declined · outside the 1/4/8/16/24 window</div>
          ) : null}
          {s.role === 'thorp' && s.meta?.answer_tokens === 0 && s.meta?.finish === 'length' ? (
            <p className="consolewarn">The whole {s.meta.settings?.max_tokens ?? tokens}-token budget went to thinking, so no answer was written: raise the budget or turn thinking off.</p>
          ) : null}
          {s.meta ? <SayMeta meta={s.meta} context={context} budget={tokens} /> : null}
          <div className="consolemsgacts">
            {s.text ? <button type="button" onClick={() => act.current.copySay(i, s.text)}>{copied === i ? 'copied' : 'copy'}</button> : null}
            {s.role === 'you'
              ? (canEdit ? <button type="button" onClick={() => act.current.startEdit(i)} disabled={busy} title="put this question back in the box: sending replaces it and everything after it">edit</button> : null)
              : <button type="button" onClick={() => act.current.retry(i)} disabled={busy} title="ask its question again: this answer and everything after it are replaced">retry</button>}
          </div>
          </>)}
        </article>
        );
      })}
    </>
  );
});

interface ParsedTool {
  name: string;
  description?: string;
  parameters?: { properties?: Record<string, { type?: string; description?: string }>; required?: string[] };
}

interface PromptSegment {
  kind: 'question' | 'answer' | 'think' | 'tool_call' | 'tool_response' | 'text';
  body: string;
}

function parsePromptDisplay(raw: string): { tools: ParsedTool[] | null; segments: PromptSegment[] } {
  let rest = raw || '';
  let tools: ParsedTool[] | null = null;
  const tm = rest.match(/<tools>([\s\S]*?)<\/tools>/);
  if (tm) {
    try {
      const parsed = JSON.parse(tm[1]);
      if (Array.isArray(parsed)) tools = parsed as ParsedTool[];
    } catch {
      tools = null;
    }
    if (tools) rest = (rest.slice(0, tm.index) + rest.slice((tm.index ?? 0) + tm[0].length)).trim();
  }
  const tagRe = /(<question>|<answer>|<think>|<\/think>|<tool_call>|<\/tool_call>|<tool_response>|<\/tool_response>|<end>)/g;
  const parts = rest.split(tagRe).filter((p) => p !== '');
  const segments: PromptSegment[] = [];
  let cur: PromptSegment['kind'] = 'text';
  for (const part of parts) {
    if (part === '<question>') { cur = 'question'; continue; }
    if (part === '<answer>') { cur = 'answer'; continue; }
    if (part === '<think>') { cur = 'think'; continue; }
    if (part === '<tool_call>') { cur = 'tool_call'; continue; }
    if (part === '<tool_response>') { cur = 'tool_response'; continue; }
    if (part === '</think>' || part === '</tool_call>' || part === '</tool_response>' || part === '<end>') {
      cur = 'text';
      continue;
    }
    const body = part.trim();
    if (!body) continue;
    let formatted = body;
    if (cur === 'tool_call') {
      try { formatted = JSON.stringify(JSON.parse(body), null, 2); } catch { /* keep as-is */ }
    }
    segments.push({ kind: cur, body: formatted });
  }
  return { tools, segments };
}

function formatToolSig(t: ParsedTool): string {
  const props = t.parameters?.properties || {};
  const req = new Set(t.parameters?.required || []);
  return Object.entries(props)
    .map(([k, v]) => `${k}${req.has(k) ? '' : '?'}: ${v?.type || 'any'}`)
    .join(', ');
}

function PromptView({ text, rawMode }: { text: string; rawMode: boolean }) {
  if (rawMode) return <pre className="consoleprompttext">{text}</pre>;
  const { tools, segments } = parsePromptDisplay(text);
  const hasStructure = Boolean(tools) || segments.some((s) => s.kind !== 'text');
  if (!hasStructure) return <pre className="consoleprompttext">{text}</pre>;
  const labels: Record<PromptSegment['kind'], string> = {
    question: 'question',
    answer: 'answer',
    think: 'think',
    tool_call: 'tool call',
    tool_response: 'tool response',
    text: 'text',
  };
  return (
    <div className="consolepromptfmt">
      {tools ? (
        <details className="consoleprompttools" open={tools.length <= 6}>
          <summary>
            <b>Tools ({tools.length})</b>
            <span className="consoleprompttoolnames">{tools.map((t) => t.name).join(' · ')}</span>
          </summary>
          <div className="consoleprompttoollist">
            {tools.map((t) => (
              <div key={t.name} className="consoleprompttoolrow">
                <div className="consoleprompttoolsig">
                  <code>{t.name}</code>
                  <span>({formatToolSig(t)})</span>
                </div>
                {t.description ? <div className="consoleprompttooldesc">{t.description}</div> : null}
              </div>
            ))}
          </div>
        </details>
      ) : null}
      {segments.length ? (
        <div className="consolepromptturns">
          {segments.map((seg, i) => (
            <div key={i} className={`consolepromptturn is-${seg.kind}`}>
              <span className="consolepromptturnlbl">{labels[seg.kind]}</span>
              <div className="consolepromptturnbody">{seg.body}</div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ChatConsole() {
  const login = useLogin();
  const isOperator = !PUBLIC_EDITION && !!login?.logged_in;
  const [panes, setPanes] = useState<Panes>(NONE);
  const open = anyOpen(panes);
  // a touch screen has no ⌘J: the bar's hints say so (2 December, fix 3). Read after mount, so hydration matches.
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    try { setTouch(window.matchMedia('(hover: none) and (pointer: coarse)').matches); } catch { /* no matchMedia */ }
  }, []);
  // the sections last opened together, so ⌘J brings back the same arrangement (kept in this browser)
  const lastPanes = useRef<Panes>({ past: false, chat: true, set: false });
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem('thorp.chat.consolepanes') || 'null');
      if (p && anyOpen(p)) lastPanes.current = { past: !!p.past, chat: !!p.chat, set: !!p.set };
    } catch { /* storage blocked */ }
  }, []);
  useEffect(() => {
    if (!open) return;
    lastPanes.current = panes;
    try { localStorage.setItem('thorp.chat.consolepanes', JSON.stringify(panes)); } catch { /* blocked */ }
  }, [panes, open]);
  // What the columns show (22 November, the snap): while the drawer is down it keeps the columns it last had, so it
  // slides away whole instead of collapsing first. On the render that opens it, `opening` stops the columns' own
  // widening, so the drawer rides up already laid out and nothing reflows under the slide.
  const shown = open ? panes : lastPanes.current;
  const wasOpen = useRef(open);
  const opening = open && !wasOpen.current;
  useEffect(() => { wasOpen.current = open; });
  useEffect(() => {
    if (open && isOperator) syncThreadsOnce();
  }, [open, isOperator]);
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem('thorp.chat.pinned') === '1') setPinned(true); } catch { /* blocked */ }
  }, []);
  const togglePinned = (): void => {
    setPinned((v) => {
      const next = !v;
      try { localStorage.setItem('thorp.chat.pinned', next ? '1' : '0'); } catch { /* blocked */ }
      if (next && !panelH && typeof window !== 'undefined' && window.innerHeight >= 640) {
        setPanelH(Math.round(window.innerHeight * 0.44));
      }
      return next;
    });
  };
  const togglePane = (k: keyof Panes): void => setPanes((p) => {
    const next = !p[k];
    // On narrow mobile viewports, keep only one drawer column open at a time so 3 panes never stack and clip
    if (next && typeof window !== 'undefined' && window.innerWidth <= 760) {
      return { past: k === 'past', chat: k === 'chat', set: k === 'set' };
    }
    // Opening Cabinet or Settings from a closed rail on desktop brings Chat beside it so a sidebar never stretches 100vw
    if (next && !anyOpen(p) && k !== 'chat') {
      return { ...NONE, chat: true, [k]: true };
    }
    return { ...p, [k]: next };
  });
  const closeAll = (): void => setPanes(NONE);
  const rootRef = useRef<HTMLDivElement | null>(null);
  // past chats: every thread this browser keeps, newest first, kept current as threads are written
  const [threads, setThreads] = useState<Thread[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  useEffect(() => {
    const sync = (): void => { setThreads(listThreads()); setFolders(listFolders()); };
    sync();
    return subscribe(sync);
  }, []);
  // a past chat opened for another model: loaded once that model is chosen
  const wantThread = useRef('');
  const [pastMsg, setPastMsg] = useState('');
  // the catalogue (13 November, Justin: "past chats need to have a folder concept for cataloguing"): chats are
  // filed in folders by dragging a row onto a folder or with its folder button; folders fold shut, and a
  // search reads titles, models, folders and last lines. Upgraded 25 November into the 4-tab Cabinet:
  // Chats · Memory · LMS · Tools.
  const [cabView, setCabView] = useState<'chats' | 'memory' | 'lms' | 'tools'>('chats');
  const [cabCounts, setCabCounts] = useState<{ memories: number | null; lmsDue: number | null; tools: number | null }>({
    memories: null, lmsDue: null, tools: null,
  });
  const [pastQuery, setPastQuery] = useState('');
  const [folding, setFolding] = useState(''); // the chat whose folder is being chosen
  const [folderDraft, setFolderDraft] = useState('');
  const [newFolder, setNewFolder] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ from: string; to: string } | null>(null);
  const [renamingThread, setRenamingThread] = useState<{ id: string; title: string } | null>(null);
  const [editingTitle, setEditingTitle] = useState<string | null>(null);
  const [deletedUndo, setDeletedUndo] = useState<Thread | null>(null);
  const undoTimerRef = useRef<number | 0>(0);
  useEffect(() => () => { if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current); }, []);
  const deleteWithUndo = (t: Thread): void => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setDeletedUndo(t);
    if (t.id === threadId) startNewChat();
    removeThread(t.id);
    undoTimerRef.current = window.setTimeout(() => { setDeletedUndo(null); undoTimerRef.current = 0; }, 6000);
  };
  const undoDelete = (): void => {
    if (!deletedUndo) return;
    if (undoTimerRef.current) { window.clearTimeout(undoTimerRef.current); undoTimerRef.current = 0; }
    const restored = deletedUndo;
    setDeletedUndo(null);
    restoreThread(restored);
  };
  const [dropOn, setDropOn] = useState<string | null>(null);
  const dragId = useRef('');
  const [shut, setShut] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem('thorp.chat.foldershut');
      if (raw !== null) {
        const v = JSON.parse(raw);
        if (Array.isArray(v)) setShut(v.filter((x) => typeof x === 'string'));
      }
    } catch { /* blocked */ }
  }, []);
  const toggleShut = (name: string): void => setShut((v) => {
    const next = v.includes(name) ? v.filter((x) => x !== name) : [...v, name];
    try { localStorage.setItem('thorp.chat.foldershut', JSON.stringify(next)); } catch { /* blocked */ }
    return next;
  });
  const [models, setModels] = useState<Model[] | null>(null);
  const [modelsErr, setModelsErr] = useState('');
  const [err, setErr] = useState('');
  // where the model lives (13 November, lib/providers.ts): this computer, a cloud key, or Thorp's own server.
  // undefined until this browser is read; null when it has none, and the chat column is the connect page
  const [conn, setConn] = useState<Connection | null | undefined>(undefined);
  const [connecting, setConnecting] = useState(false);
  const [health, setHealth] = useState<{ ok: boolean; why?: string } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    // Default to server flagship; keep any local or cloud connection the user switched to.
    const saved = loadConnection();
    setConn(!PUBLIC_EDITION && saved && saved.wire !== 'thorp' ? saved : SERVER_CONNECTION);
  }, []);
  // every model this computer's local servers offer (Ollama, llama-server…), asked once, for the model menu
  // (28 November 2026: Olmo 3 7B Think, pulled into Ollama, had no way into the console but Inkling's)
  const [localModels, setLocalModels] = useState<{ probe: Probe; model: ModelInfo }[]>([]);
  useEffect(() => {
    // Never on the public site (2 December, the UI audit's fix 1): every use of these models is the dashboard's only,
    // and asking five ports of a stranger's computer on every page load can raise the browser's local-network prompt.
    // A visitor who wants their own Ollama opens the connect panel (ConsoleConnect), which asks only while it is open.
    if (PUBLIC_EDITION) return;
    let live = true;
    void Promise.all(LOCAL_SERVERS.map((s) => probeLocal(s))).then((probes) => {
      if (!live) return;
      setLocalModels(probes.filter((p) => p.state === 'found').flatMap((p) => p.models.map((model) => ({ probe: p, model }))));
    }).catch(() => { /* no local servers */ });
    return () => { live = false; };
  }, []);
  const localKey = (provider: string, model: string): string => `local:${provider}:${model}`;
  const connect = (c: Connection): void => {
    saveConnection(c);
    setConn(c);
    setConnecting(false);
    setFailed(false);
    setErr('');
    setPanes((p) => ({ ...p, chat: true }));
  };
  const [probingInkling, setProbingInkling] = useState(false);
  const pickModelChoice = async (choice: string): Promise<void> => {
    if (choice === '__connect__') {
      if (!PUBLIC_EDITION) {
        setConnecting(true);
        setPanes((p) => ({ ...p, chat: true }));
      }
      return;
    }
    if (choice.startsWith('server:')) {
      const key = choice.slice(7);
      const target = instruct.find((m) => convoKeyOf(m) === key);
      if (target) {
        setLab(labOf(target));
        setPick(convoKeyOf(target));
        connect(SERVER_CONNECTION);
      }
      return;
    }
    if (choice.startsWith('conn:')) {
      const hit = recentConnections().find((c) => connKey(c) === choice) || (conn && connKey(conn) === choice ? conn : null);
      if (hit) connect(hit);
      return;
    }
    if (choice === 'ned-kelly-7m' || choice === 'edith-cowan-70m' || choice === 'gemma-4-12b') {
      const target =
        choice === 'gemma-4-12b'
          ? instruct.find(isGemma)
          : choice === 'edith-cowan-70m'
            ? instruct.find(isEdithCowan)
            : instruct.find((m) => m.kind === 'thorp' && !isEdithCowan(m));
      // a server model is the lab and pick of the list below: Gemma's, Edith Cowan's, or back to Ned Kelly 7m
      setLab(target ? labOf(target) : labs.includes('Nothing Up') ? 'Nothing Up' : labs[0] || '');
      setPick(target ? convoKeyOf(target) : '');
      connect(SERVER_CONNECTION);
      return;
    }
    if (choice.startsWith('local:')) {
      const hit = localModels.find((l) => localKey(l.probe.server.id, l.model.id) === choice);
      if (hit) connect(localConnection(hit.probe, hit.model));
      return;
    }
    if (choice === 'inkling-2') {
      setProbingInkling(true);
      try {
        const probes = await Promise.all(LOCAL_SERVERS.map((s) => probeLocal(s)));
        for (const p of probes) {
          if (p.state !== 'found') continue;
          const hit = p.models.find((m) => /inkling/i.test(`${m.id} ${m.label || ''}`));
          if (hit) {
            connect(localConnection(p, { ...hit, label: hit.label || 'Inkling 2 Mini' }));
            return;
          }
        }
        // Not running yet: select the local Inkling 2 Mini target so the dropdown switches cleanly and
        // shows the 1-line start command right beneath it until Ollama or llama-server is started.
        connect({
          provider: 'llamacpp',
          label: 'Local server',
          where: 'local',
          wire: 'openai',
          base: 'http://localhost:8080/v1',
          model: 'inkling-2-mini',
          modelLabel: 'Inkling 2 Mini',
          context: 1_000_000,
        });
      } finally {
        setProbingInkling(false);
      }
    }
  };
  // a remembered local server is asked whether it is still up whenever the drawer opens, so the bar's dot
  // says so before a question is lost to it
  useEffect(() => {
    if (!conn || conn.wire === 'thorp') { setHealth(null); return; }
    let live = true;
    void stillThere(conn).then((h) => { if (live) setHealth(h); });
    return () => { live = false; };
  }, [conn, open]);
  const [pick, setPick] = useState('');
  const [lab, setLab] = useState('');
  const [step, setStep] = useState(''); // the checkpoint of a Ends of Invention ship; '' is its latest
  const [think, setThink] = useState(true);
  // tool calling (12 November): on by default where the model's template takes tools the console reads
  const [useTools, setUseTools] = useState(true);
  // 25 November: docked live supplement beside the page (browser.dom.panel), acting-tool approval gate, & cached tool catalog
  const [dockedSupplement, setDockedSupplement] = useState<Supplement | null>(null);
  const [activeGame, setActiveGame] = useState<DrakeGameConfig | null>(null);
  const [trustActing, setTrustActing] = useState(false);
  const trustActingRef = useRef(trustActing);
  trustActingRef.current = trustActing;
  const [pendingGate, setPendingGate] = useState<{ item: RunningTool; resolve: (ok: boolean) => void } | null>(null);
  const toolCatalogRef = useRef<{ schemas: ToolSchema[]; tiers: Record<string, string> } | null>(null);
  const [says, setSays] = useState<Say[]>([]);
  const [input, setInput] = useState('');
  // 21 November (Justin: "snapping things closed, scrolling to the bottom of the chat", then "Build all five"): the
  // Try panel tucks away once a thread has begun (a button by the input brings it back); turns fold by their head;
  // each message can be copied, an answer asked again, a question edited and sent again
  const [tryOpen, setTryOpen] = useState(false);
  const [folded, setFolded] = useState<Set<number>>(() => new Set());
  const [copied, setCopied] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [threadId, setThreadId] = useState('');
  // the thread's id as it is now, not as of the last render: a send saves twice (the question, then the
  // answer), and the second save must find the thread the first one started rather than start another
  // (11 November: every new chat left a one-message twin in the list)
  const threadRef = useRef('');
  useEffect(() => {
    threadRef.current = threadId;
  }, [threadId]);
  // where models run (15 November): the door the switch page opens at, and the runtime the site's two models are
  // recommended through. A browser preference; the site's server is the default only while it has models to offer
  const [runtime, setRuntime] = useState<Runtime | null>(null);
  useEffect(() => {
    setRuntime(loadRuntime());
    const on = (e: Event) => setRuntime((e as CustomEvent<Runtime | null>).detail);
    window.addEventListener(RUNTIME_EVENT, on);
    return () => window.removeEventListener(RUNTIME_EVENT, on);
  }, []);
  // the model's down arrow: the five models this browser used last (15 November, Justin: "in the model, there should
  // be a down arrow where a user can select their 5 most recent models"). The list is lib/providers.ts's recents, the
  // same store the connect page's "recently used" chips read, so a model chosen here is there too and one forgotten
  // there is gone here. It is fixed to the arrow, not laid out in the column: the panel clips its own overflow.
  const [recentsOpen, setRecentsOpen] = useState(false);
  const [recentModels, setRecentModels] = useState<Connection[]>([]);
  const openRecents = (): void => {
    setRecentModels(
      recentConnections()
        .filter((c) => !(conn && conn.wire !== 'thorp' && connKey(c) === connKey(conn)))
        .slice(0, 5),
    );
    setRecentsOpen(true);
  };
  const [saveMsg, setSaveMsg] = useState('');
  // the budget is a share of the model's context window (11 November), so it means the same thing for a
  // 1k-window ship and a 262k-window Qwen; with no known window it falls back to a fixed 4096
  const [budgetShare, setBudgetShare] = useState(0.1);
  // the sampler's four numbers, read from this browser once and written back on every touch (15 November)
  const [sampling, setSampling] = useState<Sampling>(SAMPLING_DEFAULTS);
  useEffect(() => { setSampling(loadSampling()); }, []);
  const setSample = (key: keyof Sampling, v: number): void => {
    const next = { ...sampling, [key]: v };
    setSampling(next);
    try { localStorage.setItem(SAMPLING_SLOT, JSON.stringify(next)); } catch { /* blocked */ }
  };
  const resetSampling = (): void => {
    setSampling(SAMPLING_DEFAULTS);
    try { localStorage.removeItem(SAMPLING_SLOT); } catch { /* blocked */ }
  };
  // the Settings pane's two views (16 November): the settings as they were, and the prompt. The one last
  // looked at is kept in this browser, so reopening the console does not lose a prompt being written.
  const [setView, setSetView] = useState<'settings' | 'prompt'>('settings');
  useEffect(() => {
    try { if (localStorage.getItem('thorp.chat.setview') === 'prompt') setSetView('prompt'); } catch { /* blocked */ }
  }, []);
  const showSetView = (v: 'settings' | 'prompt'): void => {
    setSetView(v);
    try { localStorage.setItem('thorp.chat.setview', v); } catch { /* blocked */ }
  };
  const [systems, setSystems] = useState<Systems>({});
  useEffect(() => { setSystems(loadSystems()); }, []);
  const [tpl, setTpl] = useState<TemplatePrompt | null>(null);
  const [promptRaw, setPromptRaw] = useState(false);
  // the thinking has its own cap (11 November, Justin: "let's cap thinking separately"): the reasoning is
  // closed there and the answer written in the rest. 0 is no cap. The server holds it to half the budget.
  const [thinkCap, setThinkCap] = useState(1024);
  const [reasoningEffort, setReasoningEffort] = useState<'low' | 'medium' | 'high'>('medium');
  // the answer as it arrives (11 November, Justin: "stream the tokens"), and the handle that stops it
  const [live, setLive] = useState<Live | null>(null);
  const stopper = useRef<AbortController | null>(null);
  const chatBox = useRef<HTMLDivElement | null>(null);
  const thinkBox = useRef<HTMLPreElement | null>(null);
  // following the bottom: the thread keeps to its newest line while the reader is there; scrolled up, it stays put
  // and a button brings them back (saying so when a reply has landed below). ui-sdk's ScrollArea with stickToEnd
  // (2 December) does the following; only the "new reply" word is ours.
  const [scroller] = useState(createScrollAreaController);
  const [newBelow, setNewBelow] = useState(false);
  const toEnd = (smooth = false): void => {
    setNewBelow(false);
    scroller.scrollToEnd({ behavior: smooth ? 'smooth' : 'instant' });
  };
  // the answer's clock while it is written ("thinking… 4s"), and the up-arrow's place among your questions
  const [liveSince, setLiveSince] = useState(0);
  const [, setTick] = useState(0);
  const recall = useRef<{ at: number; draft: string } | null>(null);
  // the default (11 November): the same key /chat uses, so a starred model opens both
  const [defaultKey, setDefaultKey] = useState('');
  useEffect(() => {
    try { setDefaultKey(localStorage.getItem('thorp.chat.default') || ''); } catch { setDefaultKey(''); }
  }, []);
  const [debug, setDebug] = useState(false);
  const [lastReq, setLastReq] = useState<Record<string, unknown> | null>(null);
  const [lastReply, setLastReply] = useState<Reply | null>(null);
  // Reading is the console's first job (12 November): the drawer's height and the answer's size belong to
  // the reader, not to the page, so both are kept in this browser and the panel is dragged by its top edge.
  const [panelH, setPanelH] = useState(0); // 0: the stylesheet's height
  const [resizing, setResizing] = useState(false);
  const [answerFs, setAnswerFs] = useState(15.5);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ y: number; h: number } | null>(null);
  useEffect(() => {
    try {
      const h = Number(localStorage.getItem('thorp.chat.consoleh'));
      if (h >= 220) setPanelH(h);
      const fs = Number(localStorage.getItem('thorp.chat.consolefs'));
      if (fs >= 13 && fs <= 20) setAnswerFs(fs);
    } catch { /* storage blocked */ }
  }, []);
  useEffect(() => {
    try { if (panelH >= 220) localStorage.setItem('thorp.chat.consoleh', String(Math.round(panelH))); } catch { /* blocked */ }
  }, [panelH]);
  useEffect(() => {
    try { localStorage.setItem('thorp.chat.consolefs', String(answerFs)); } catch { /* blocked */ }
  }, [answerFs]);
  const setPanel = (h: number): void => {
    const max = Math.max(240, window.innerHeight - 40);
    setPanelH(Math.max(220, Math.min(max, h)));
  };
  const onResizeDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    dragRef.current = { y: e.clientY, h: panelRef.current?.getBoundingClientRect().height ?? window.innerHeight * 0.72 };
    setResizing(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  const onResizeMove = (e: ReactPointerEvent<HTMLDivElement>): void => {
    const d = dragRef.current;
    if (d) setPanel(d.h + (d.y - e.clientY));
  };
  const onResizeUp = (e: ReactPointerEvent<HTMLDivElement>): void => {
    dragRef.current = null;
    setResizing(false);
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* already gone */ }
  };
  const resetPanel = (): void => {
    setPanelH(0);
    try { localStorage.removeItem('thorp.chat.consoleh'); } catch { /* blocked */ }
  };
  // a model picked from a lab page, handed to the console by a `thorp:chat` event (12 November)
  const [wanted, setWanted] = useState('');
  const field = useRef<HTMLTextAreaElement | null>(null);
  const said = useRef<Say[]>([]);

  useEffect(() => {
    said.current = says;
  }, [says]);

  const [pendingPrompt, setPendingPrompt] = useState('');

  // The lab pages' "chat" action (12 November): a lab's ship is added to the terminal by name. The console
  // opens at once; the model is selected when its list arrives, so a slow /api/chat/models does not lose it.
  useEffect(() => {
    const onChat = (e: Event): void => {
      const d = (e as CustomEvent).detail || {};
      if (d.model) setWanted(String(d.model));
      if (d.refresh) setModels(null); // a model just downloaded: read the list again
      if (d.connect && !PUBLIC_EDITION) setConnecting(true); // Settings' "connect your box": open on the connect page
      // the translator's row lives in this Settings pane (15 November: the cog's pop-down keeps only the language)
      if (d.settings) setPanes((p) => ({ ...p, set: true }));
      // a page's question, written in and ready to send (21 November: the APEC fresco's "Ask Ned Kelly")
      if (d.ask) {
        if (!d.model) setPendingPrompt(String(d.ask));
        else {
          setInput(String(d.ask));
          requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
        }
      }
      setPanes((p) => (p.chat ? p : { ...p, chat: true }));
    };
    window.addEventListener('thorp:chat', onChat);
    return () => window.removeEventListener('thorp:chat', onChat);
  }, []);

  const instruct = useMemo(
    () => (models || []).filter((m) => m.available && (m.kind === 'foreign' ? (isGemma(m) || m.facts?.tuning === 'instruct' || m.talks) : m.talks || m.testable)),
    [models],
  );
  const labs = useMemo(() => {
    const seen: string[] = [];
    for (const m of instruct) {
      const l = labOf(m);
      if (!seen.includes(l)) seen.push(l);
    }
    return seen.sort((a, b) => a.localeCompare(b));
  }, [instruct]);
  const inLab = useMemo(() => instruct.filter((m) => labOf(m) === lab), [instruct, lab]);
  const serverChosen = useMemo(
    () => inLab.find((m) => convoKeyOf(m) === pick) || inLab.find(isEdithCowan) || inLab[0] || null,
    [inLab, pick],
  );
  const browserModel = useMemo(() => (conn && conn.wire !== 'thorp' ? modelOfConnection(conn) : null), [conn]);
  const chosen = browserModel || (conn?.wire === 'thorp' ? serverChosen : null);
  const showConnect = connecting || conn === null;
  const isFiveToolsModel = (m: Model): boolean => !!(m.facts as { five_tools?: boolean } | undefined)?.five_tools && !isEdithCowan(m);
  const fiveTools = !!chosen && isFiveToolsModel(chosen);
  const freeTextTarget = useMemo(
    () => instruct.find(isEdithCowan) || instruct.find((m) => !isFiveToolsModel(m)) || null,
    [instruct],
  );
  const switchServerModel = (m: Model): void => {
    setLab(labOf(m));
    setPick(convoKeyOf(m));
    connect(SERVER_CONNECTION);
  };
  const injectPrompt = (prompt: string): void => {
    setConnecting(false);
    setPanes((p) => ({ ...p, chat: true }));
    if (fiveTools) {
      if (freeTextTarget) {
        switchServerModel(freeTextTarget);
        setInput(prompt);
        window.setTimeout(() => field.current?.focus({ preventScroll: true }), 0);
        return;
      }
      if (!PUBLIC_EDITION && localModels.length) {
        connect(localConnection(localModels[0].probe, localModels[0].model));
        setInput(prompt);
        window.setTimeout(() => field.current?.focus({ preventScroll: true }), 0);
        return;
      }
      void sendRef.current(prompt);
      return;
    }
    setInput(prompt);
    requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  };
  useEffect(() => {
    if (!pendingPrompt) return;
    if (fiveTools && models === null) return;
    const p = pendingPrompt;
    setPendingPrompt('');
    injectPrompt(p);
  }, [pendingPrompt, fiveTools, models, freeTextTarget]);
  const nedKelly = !fiveTools && !!chosen?.name?.includes('Ned Kelly');
  const edith = !!chosen && !chosen.via && isEdithCowan(chosen);
  // The Try deck (22 November, Justin: "we shouldn't be typing in the chat terminal for the 7m. It's too small"): a
  // five-tool ship takes no typed question, it is asked from the deck, and each ask carries how well she knew it. The run
  // is the deck's readings' (try.json is of one run's lessons), and the tally is this chat's: her first move, as the ask
  // wants it, by how well she knew the ask.
  const deckRun = chosen && chosen.kind !== 'foreign' ? chosen.run?.run || '' : '';
  const deckOnly = useRef(false);
  deckOnly.current = fiveTools;
  const tally = useMemo<Tally>(() => {
    const t: Tally = { word: { n: 0, ok: 0 }, near: { n: 0, ok: 0 }, new: { n: 0, ok: 0 } };
    for (let i = 0; i + 1 < says.length; i += 1) {
      const a = says[i]; const b = says[i + 1];
      const lv = a.role === 'you' ? a.ask?.level : null;
      if (lv && b.role === 'thorp' && b.ok != null) { t[lv as Level].n += 1; if (b.ok) t[lv as Level].ok += 1; }
    }
    return t;
  }, [says]);
  const contextWindow = chosen?.facts?.context ?? null;
  const tokens = contextWindow ? Math.max(1, Math.round(budgetShare * contextWindow)) : 4096;
  // our prompt for the model chosen (16 November): one per model, kept in this browser; an outside model whose
  // template will take a system turn is the one it is offered for
  const systemKey = chosen ? convoKeyOf(chosen) : '';
  // a foreign ship on this server takes the prompt through its own template; one connected from this browser
  // takes it at the provider, so there is no template of ours to ask and `tpl` stays null. Until the template
  // says it takes one, the box is shut rather than sending a prompt a template would drop.
  const promptable =
    !!chosen &&
    chosen.kind === 'foreign' &&
    (chosen.via ? true : chosen.facts?.chat_template === false ? false : (tpl?.takes ?? true));
  // absent from the store is "never set", which starts on the preset; '' is "cleared", which reads the template's
  // own default; any other text is ours, edited and kept per model
  const savedSystem = systemKey && systemKey in systems ? systems[systemKey] : undefined;
  const preset = chosen && chosen.kind === 'foreign' && !chosen.via ? presetOf(String(chosen.model || '')) : null;
  const system = savedSystem !== undefined ? savedSystem : promptable && preset ? preset.text : '';
  const systemSource = savedSystem === undefined ? 'preset' : savedSystem === '' ? 'cleared' : 'yours';
  const setSystem = (text: string): void => {
    if (!systemKey) return;
    const next = { ...systems, [systemKey]: text };
    setSystems(next);
    saveSystems(next);
  };
  /** Back to the preset: forget our edit, so the model reads the house text again. */
  const useStandard = (): void => {
    if (!systemKey) return;
    const next = { ...systems };
    delete next[systemKey];
    setSystems(next);
    saveSystems(next);
  };
  // a provider's own output limit is usually far under a tenth of a long window, so a browser model asks for 8k at most
  const browserTokens = Math.min(tokens, 8192);
  const thinkCapNow = thinkCap > 0 ? Math.max(1, Math.min(thinkCap, Math.floor(tokens / 2))) : 0;

  // a lab is chosen before a model: the starred default if one is saved, else the first lab. The
  // default is applied once, not on every selection, so choosing another model is not overridden.
  const appliedDefault = useRef('');
  useEffect(() => {
    if (!defaultKey || !instruct.length || appliedDefault.current === defaultKey) return;
    const saved = instruct.find((m) => convoKeyOf(m) === defaultKey);
    if (!saved) return;
    appliedDefault.current = defaultKey;
    setLab(labOf(saved));
    setPick(convoKeyOf(saved));
  }, [instruct, defaultKey]);
  useEffect(() => {
    if (defaultKey && instruct.some((m) => convoKeyOf(m) === defaultKey)) return;
    if (lab && labs.includes(lab)) return;
    setLab(labs.includes('Nothing Up') ? 'Nothing Up' : labs.includes('Ends of Invention') ? 'Ends of Invention' : labs[0] || ''); // our own lab first (12 November, Justin; renamed 16 November)
    setPick('');
  }, [labs, lab, instruct, defaultKey]);
  // a checkpoint belongs to the model it was chosen for
  useEffect(() => { setStep(''); }, [chosen?.ship_key]);

  useEffect(() => {
    if (!wanted || models === null) return;
    const m = instruct.find((x) => x.model === wanted || convoKeyOf(x) === wanted || x.ship_key === wanted);
    if (m) {
      setLab(labOf(m));
      setPick(convoKeyOf(m));
      setWanted('');
      setConnecting(false);
      if (conn?.wire !== 'thorp') connect(SERVER_CONNECTION); // a lab page's ship is one of Thorp's own
    } else {
      const miss = wanted;
      setWanted('');
      setErr(`${miss} is not cached on this server yet${PUBLIC_EDITION ? '.' : ' — connect it locally or via a cloud key.'}`);
    }
  }, [models, instruct, wanted]);

  useEffect(() => {
    if (!open || models || !PUBLIC_EDITION) return;
    // the public edition's models, each run in this page: their cards as the dashboard lists them
    // (backend/scripts/export_browser_model.py). The 7m first, the default; the Edith Cowan 70m beside her when her
    // bundle is on the site (28 November, Justin: "include the edith cowan 70m in the nothingup.org so it runs in browser").
    let live = true;
    const card = (bundle: string, mb: number) => fetch(bundle + 'entry.json')
      .then((r) => { if (!r.ok) throw new Error(`${bundle}entry.json answered ${r.status}`); return r.json(); })
      .then((m) => ({ ...m, inPage: true, bundle, bundleMb: mb } as Model));
    void Promise.allSettled([card('/models/7m/', 14), card('/models/70m/', 70)]).then(([seven, seventy]) => {
      if (!live) return;
      const got = [seven, seventy].flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
      setModels(got);
      if (seven.status === 'rejected') setModelsErr(String((seven.reason as Error)?.message ?? seven.reason));
    });
    return () => { live = false; };
  }, [open, models]);

  useEffect(() => {
    if (!open || models || PUBLIC_EDITION) return;
    let live = true;
    void (async () => {
      try {
        const r = await fetch('/api/chat/models');
        const d = await r.json();
        if (!live) return;
        setModels(((d.models || []) as Model[]).filter((m) => m.available && (m.run || m.model)));
      } catch (e) {
        if (live) { setModels([]); setModelsErr(String((e as Error)?.message ?? e)); }
      }
    })();
    return () => {
      live = false;
    };
  }, [open, models]);

  // the model's own default (16 November; extended 2 December to also show our own ships' turn/<tools> framing):
  // asked only when the Prompt tab is open, and only for that model, so opening the console does not load weights.
  const tplQuery = !chosen || chosen.via
    ? ''
    : chosen.kind === 'foreign'
      ? (chosen.model ? `model=${encodeURIComponent(String(chosen.model))}` : '')
      : (chosen.run?.run ? `run=${encodeURIComponent(String(chosen.run.run))}` : '');
  useEffect(() => {
    if (!panes.set || setView !== 'prompt' || !tplQuery) { setTpl(null); return; }
    setTpl(null);
    let live = true;
    void (async () => {
      try {
        const r = await fetch(`/api/chat/prompt?${tplQuery}`);
        const d = (await r.json()) as TemplatePrompt & { error?: string };
        if (!live) return;
        setTpl(d.error ? { default: null, takes: false, why: d.error } : d);
      } catch (e) {
        if (live) setTpl({ default: null, takes: false, why: `could not read the template: ${(e as Error).message}` });
      }
    })();
    return () => {
      live = false;
    };
  }, [panes.set, setView, tplQuery]);

  // the thread follows the model: the past chat asked for, else its newest, else a fresh one on the first
  // message. Only a change of model moves it, so closing and reopening the drawer keeps the chat you were in.
  useEffect(() => {
    if (!chosen) return;
    const key = convoKeyOf(chosen);
    const asked = wantThread.current ? getThread(wantThread.current) : undefined;
    wantThread.current = '';
    const t = asked && asked.key === key ? asked : listThreads().find((x) => x.key === key);
    threadRef.current = t?.id || '';
    setThreadId(t?.id || '');
    setSays(((t?.messages as unknown as Say[]) || []).slice());
    if (t && t.messagesLoaded === false) {
      const targetId = t.id;
      void loadThread(targetId).then((full) => {
        if (full && threadRef.current === targetId) {
          const hydrated = ((full.messages as unknown as Say[]) || []).slice();
          said.current = hydrated;
          setSays(hydrated);
        }
      });
    }
  }, [chosen?.kind, chosen?.model, chosen?.ship_key]);

  // a past chat, from the left section: its model is chosen if it is not already, and the chat opens on it
  const openThread = (t: Thread): void => {
    if (busy) { setPastMsg('wait for the answer being written'); return; }
    // a chat with a model this browser connected itself: that connection is made again
    const via = t.key.startsWith('conn:')
      ? (conn && conn.wire !== 'thorp' && connKey(conn) === t.key ? conn : recentConnections().find((c) => connKey(c) === t.key))
      : undefined;
    const m = via ? modelOfConnection(via) : instruct.find((x) => convoKeyOf(x) === t.key);
    if (!m) { setPastMsg(`${t.name} is not on the console's list now`); return; }
    setPastMsg('');
    setConnecting(false);
    if (via && !(chosen && convoKeyOf(chosen) === t.key)) {
      wantThread.current = t.id;
      connect(via);
    } else if (!via && conn?.wire !== 'thorp') {
      wantThread.current = t.id;
      setLab(labOf(m));
      setPick(t.key);
      connect(SERVER_CONNECTION);
    } else if (chosen && convoKeyOf(chosen) === t.key) {
      const msgs = ((t.messages as unknown as Say[]) || []).slice();
      said.current = msgs;
      threadRef.current = t.id;
      setThreadId(t.id);
      setSays(msgs);
      if (t.messagesLoaded === false) {
        const targetId = t.id;
        void loadThread(targetId).then((full) => {
          if (full && threadRef.current === targetId) {
            const hydrated = ((full.messages as unknown as Say[]) || []).slice();
            said.current = hydrated;
            setSays(hydrated);
          }
        });
      }
    } else {
      wantThread.current = t.id;
      setLab(labOf(m));
      setPick(t.key);
    }
    setPanes((p) => ({ ...p, chat: true }));
  };

  // the connect page opens at its top; a long thread opens on its newest turn, where the reading left off
  useEffect(() => {
    if (!panes.chat) return;
    const frame = requestAnimationFrame(() => (showConnect ? scroller.scrollToStart() : scroller.scrollToEnd()));
    return () => cancelAnimationFrame(frame);
  }, [panes.chat, threadId, showConnect, scroller]);

  // the thinking switch follows the model: a template with an off switch starts on its own default, one
  // that always reasons is on and cannot be turned off, one with no reasoning mode is off and inert
  const thinking = chosen?.facts?.thinking;
  const thinkingToggle = thinking?.mode === 'toggle';
  const thinkingAuto = thinking?.mode === 'auto';
  useEffect(() => {
    setThink(thinking?.mode === 'none' ? false : (thinking?.default ?? false));
  }, [chosen?.ship_key, chosen?.model, thinking?.mode, thinking?.default]);
  // a ship of ours taught the tool leg says so in its facts too (13 November): the switch is the same for both
  const toolsInfo = chosen?.facts?.tools ?? null;
  // the one-call Ned Kelly writes a call though it declares no tool block (17 November): its switch is live
  const isNedKelly = !!chosen?.name?.includes('Ned Kelly');
  const toolsOk = !!toolsInfo?.format || isNedKelly;

  useEffect(() => {
    // at once (22 November, the snap): the drawer is laid out before it slides, so the field can take the first key typed
    // after ⌘J; it waited 260ms for the old growing drawer, and the keys typed in that wait were lost
    if (panes.chat) requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  }, [panes.chat]);

  const pendingGateRef = useRef(pendingGate);
  pendingGateRef.current = pendingGate;
  const showConnectBackRef = useRef(false);
  showConnectBackRef.current = showConnect && !!conn;

  // ⌘J (Ctrl+J off a Mac) opens and shuts the console from anywhere, its own question box included
  useShortcut('mod+j', () => setPanes((p) => (anyOpen(p) ? NONE : lastPanes.current)), { allowInInput: true, description: 'Open or close the chat console' });
  // the keys as this platform writes them: ⌘J on a Mac, Ctrl+J elsewhere
  const jHint = useShortcutHint('mod+j');
  const J = jHint.text || '⌘J';
  // ui-sdk's useShortcut: Escape is left to the overlays above the drawer: the filled Game Theatre, and every open
  // ui-sdk popup (⌘K, a dialog, the Broadside, the model menu, a popover), which close on their own Escape
  useShortcut(open ? 'escape' : null, () => {
    if (pendingGateRef.current) { pendingGateRef.current.resolve(false); return; }
    // Esc stops any streaming answer first (keeping arrived tokens), and closes the drawer on the next press
    if (stopper.current) { stopper.current.abort(); return; }
    if (showConnectBackRef.current) { setConnecting(false); return; }
    closeAll();
  }, {
    allowInInput: true,
    when: () => !document.querySelector('.tc-game-theatre.is-fill, [popover][data-open]'),
    description: 'Stop the answer, or close the console',
  });

  // A press outside the console minimises it (12 November, Justin: "clicking outside the chat terminal
  // should minimise it"). The press, not the click: a selection dragged out of a reply ends outside and
  // must not close it, and a page's own "chat" button still opens it, because its click comes after.
  // Nothing is lost: the conversation, a reply still arriving and the draft all stay as they were.
  useEffect(() => {
    if (!open || pinned) return;
    const onDown = (e: PointerEvent): void => {
      if (e.button !== 0) return;
      const root = rootRef.current;
      if (!root || !(e.target instanceof Node) || root.contains(e.target)) return;
      const el = e.target instanceof Element ? e.target : e.target.parentElement;
      // Ignore presses inside the overlays above it (Game Theatre, and the ui-sdk popups, ⌘K among them, and their backdrops)
      if (el?.closest('.tc-game-theatre, [popover], [data-slot$="-backdrop"]')) return;
      closeAll();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, pinned]);

  // A wheel inside the drawer never reaches the page (15 November, Justin: "the scrolling the chat terminal is
  // broken. I think it's scrolling the page behind the terminal"). A column that can still scroll keeps the event
  // itself (and overscroll-behavior: contain stops the last wheel at its edge); over a part of the drawer that
  // does not scroll at all — the bar, a column's head — nothing holds it back, so it is stopped here.
  useEffect(() => {
    if (!open) return;
    const root = rootRef.current;
    if (!root) return;
    const canScrollAxis = (el: HTMLElement, delta: number, vert: boolean): boolean => {
      if (!delta) return false;
      const style = getComputedStyle(el);
      const ov = vert ? style.overflowY : style.overflowX;
      const scrollable = ov === 'auto' || ov === 'scroll' || ov === 'overlay' || (vert && el.tagName === 'TEXTAREA' && ov !== 'hidden');
      if (!scrollable) return false;
      const max = vert ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
      if (max <= 1) return false;
      const pos = vert ? el.scrollTop : el.scrollLeft;
      return delta < 0 ? pos > 0 : pos < max - 1;
    };
    const onWheel = (e: WheelEvent): void => {
      let cur = e.target instanceof HTMLElement ? e.target : e.target instanceof Node ? e.target.parentElement : null;
      const vert = Math.abs(e.deltaY) >= Math.abs(e.deltaX);
      const delta = vert ? e.deltaY : e.deltaX;
      while (cur && root.contains(cur)) {
        if (canScrollAxis(cur, delta, vert) || (!vert && canScrollAxis(cur, e.deltaY, true))) return;
        cur = cur.parentElement;
      }
      e.preventDefault();
    };
    root.addEventListener('wheel', onWheel, { passive: false });
    return () => root.removeEventListener('wheel', onWheel);
  }, [open]);

  useEffect(() => {
    if (!live) return;
    const t = thinkBox.current;
    if (t) t.scrollTop = t.scrollHeight;
  }, [live]);
  // a reply that lands while the reader is scrolled up is announced on the jump button, not scrolled to
  useEffect(() => {
    if (!scroller.isSticking() && says.length && says[says.length - 1].role === 'thorp') setNewBelow(true);
  }, [says.length]); // eslint-disable-line react-hooks/exhaustive-deps
  // a thread opened afresh starts unfolded, with nothing being edited
  useEffect(() => { setFolded(new Set()); setEditing(null); setTryOpen(false); }, [threadId]);
  // the answer's clock ticks once a second while it is written
  useEffect(() => {
    if (!busy) return;
    const t = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, [busy]);

  const copySay = (i: number, text: string): void => {
    const done = (): void => {
      setCopied(i);
      window.setTimeout(() => setCopied((c) => (c === i ? null : c)), 1400);
    };
    // where the clipboard API is refused (an embedded browser, a page without the permission), the older copy
    // through a selected, unseen text box
    const fallback = (): void => {
      const t = document.createElement('textarea');
      t.value = text;
      t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand('copy');
      t.remove();
      if (ok) done();
      field.current?.focus({ preventScroll: true });
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  };
  // fold every turn but the last exchange, or open them all
  const foldAll = (): void => setFolded((f) => (f.size ? new Set() : new Set(said.current.map((_, i) => i).slice(0, -2))));
  const toggleFold = (i: number): void => setFolded((f) => {
    const n = new Set(f);
    if (n.has(i)) n.delete(i); else n.add(i);
    return n;
  });

  const last = [...says].reverse().find((s) => s.meta)?.meta;
  // Each turn sends the whole thread, so the latest turn's prompt_tokens already includes prior turns,
  // system prompt, and tool schemas. Summing prompt_tokens across turns double-counted history and tripped 100%.
  const used = last
    ? (last.prompt_tokens ?? 0) + (last.answer_tokens ?? 0) + (last.settings?.provider ? 0 : (last.reasoning_tokens ?? 0))
    : 0;

  const persist = (next: Say[]): void => {
    if (!chosen || !next.length) return;
    const id = threadRef.current;
    const base: Thread = id && getThread(id) ? (getThread(id) as Thread) : {
      id: newId(), key: convoKeyOf(chosen), name: chosen.name, kind: chosen.kind,
      model: chosen.model ?? null, shipKey: chosen.ship_key, href: hrefOf(chosen),
      title: '', saved: false, createdAt: Date.now(), updatedAt: Date.now(), messages: [],
    };
    saveThread({ ...base, title: base.title || autoTitle(next as never), messages: next as never });
    if (id !== base.id) {
      threadRef.current = base.id;
      setThreadId(base.id);
    }
  };
  // the thread's handlers, read at the moment of a click (Turns, above): refreshed on every render, so never stale
  const threadActs = useRef<TurnActs>(null as unknown as TurnActs);
  threadActs.current = {
    toggleFold,
    copySay,
    startEdit: (i: number) => startEdit(i),
    retry: (i: number) => retry(i),
    pinSupplement: (p: Supplement) => setDockedSupplement(p),
    openGame: (g: DrakeGameConfig) => setActiveGame(g),
    ask: (q: string) => { if (!busyRef.current) void sendRef.current(q); },
  };


  // `text` asks again without touching the input (retry); `cut` drops the thread from that message on first (retry
  // and edit: the question and everything after it are replaced)
  const send = async (text?: string, cut?: number, ask?: AskInfo): Promise<void> => {
    const q = (text ?? input).trim();
    if (!q || busy || !chosen) return;
    if (text === undefined) setInput('');
    recall.current = null;
    setEditing(null);
    setTryOpen(false);
    setBusy(true);
    setLiveSince(Date.now());
    setErr('');
    const mine: Say = { role: 'you', text: q, ...(ask ? { ask } : {}) };
    const before = cut != null ? said.current.slice(0, cut) : said.current;
    if (cut != null) setFolded(new Set());
    const nextUser = [...before, mine];
    said.current = nextUser;
    setSays(nextUser);
    persist(nextUser);
    toEnd();
    try {
      // the thread so far, so a follow-up ("Ok so can you…") sees what it follows. The whole thread: the
      // server drops the oldest turns only when it no longer fits the window, so the prompt keeps the same
      // opening turn to turn and the model's KV cache can reuse it (a sliding window would miss every time).
      // The question just asked is `q`, not history.
      const history = said.current
        .slice(0, -1)
        .filter((s) => s.text || s.meta?.tool_calls?.length)
        .map((s) => ({
          role: s.role === 'you' ? 'user' : 'assistant',
          text: s.text,
          ...(s.meta?.tool_calls?.length ? { tool_calls: s.meta.tool_calls.map(compactToolSummary) } : {}),
        }));
      const cardsHere = chosen.kind === 'foreign' ? [] : pageCards();
      const pageHere = activePageSnapshot();
      const body = chosen.kind === 'foreign'
        ? { model: chosen.model, q, tokens, ...sampling, thinking: think ? 'on' : 'off', think_tokens: thinkCap, history, tools: toolsOk && useTools ? 'on' : 'off',
            ...(pageHere ? { page: pageHere } : {}),
            // the Prompt tab's instruction (16 November): the system turn before the thread; absent means none of ours
            ...(promptable && system ? { system } : {}) }
        : { run: chosen.run?.run, q, tokens, temperature: 0.7, history, ...(step ? { step } : {}),
            // a ship taught to think or to call (13 November): the same two switches the foreign ships take
            ...(thinkingToggle ? { thinking: think ? 'on' : 'off' } : {}), ...(toolsOk ? { tools: useTools ? 'on' : 'off' } : {}),
            // the movable cards of the page you are on: a five-tool ship's js page actions arrange them (lib/pageCards.ts)
            ...(cardsHere.length ? { page_cards: cardsHere } : {}) };
      const via = chosen.via;
      const turns = [
        ...history.map((h) => {
          const tcPrefix = h.tool_calls?.length
            ? `[Tools used: ${h.tool_calls.map((t) => (t.summary ? `${t.name} → ${t.summary}` : t.name)).join('; ')}]\n`
            : '';
          return { role: h.role as 'user' | 'assistant', content: tcPrefix + h.text };
        }),
        { role: 'user' as const, content: q },
      ];
      setLastReq(via ? {
        provider: via.label,
        base: via.base,
        model: via.model,
        max_tokens: browserTokens,
        temperature: sampling.temperature,
        ...(thinkingToggle ? { reasoning_effort: think ? reasoningEffort : 'none' } : {}),
        messages: turns.length,
        tools: toolsOk && useTools,
      } : body);
      // the answer comes a line an event (/api/chat/stream): shown as it is written, and stoppable
      const ctl = new AbortController();
      stopper.current = ctl;
      const acc: Live = { text: '', thinking: '', n: 0, tools: [], running: [] };
      // Painted about eighteen times a second, not sixty (15 November, Justin: "streaming jags really badly"):
      // every paint re-renders the whole drawer and re-parses the answer, and at thirty tokens a second a frame
      // a token was three times the work the eye can see. The last token still lands: the timer is not dropped.
      let painting: number | 0 = 0;
      let paintedAt = 0;
      const paint = (): void => {
        if (painting) return;
        painting = window.setTimeout(() => {
          painting = 0;
          paintedAt = performance.now();
          setLive({ ...acc });
        }, Math.max(0, 55 - (performance.now() - paintedAt)));
      };
      setLive({ ...acc });
      let d: Reply | null = null;
      try {
        if (via) {
          // a model this browser connected (e.g. Thinking Machines Inkling 2 Small, Claude, OpenAI, Ollama):
          // chats directly with the provider while executing Thorp's sealed tools via /api/tools/run
          const t0 = performance.now();
          let catalog: { schemas: ToolSchema[]; tiers: Record<string, string> } | null = null;
          let memBlock = '';
          if (!PUBLIC_EDITION && toolsOk && useTools) {
            try {
              const [catRes, memRes] = await Promise.all([
                toolCatalogRef.current ? Promise.resolve(null) : fetch('/api/tools/schemas', { signal: ctl.signal }),
                fetch(`/api/memory/context?q=${encodeURIComponent(q)}`, { signal: ctl.signal }),
              ]);
              if (catRes?.ok) {
                const cd = await catRes.json();
                toolCatalogRef.current = { schemas: cd.schemas || [], tiers: cd.tiers || {} };
              }
              catalog = toolCatalogRef.current;
              if (memRes?.ok) {
                const md = await memRes.json();
                memBlock = String(md.block || '');
              }
            } catch { /* best-effort: chat still proceeds even if server bridge is unavailable */ }
          }
          const sysCombined = [promptable ? system : '', memBlock].map((s) => (s || '').trim()).filter(Boolean).join('\n\n') || undefined;
          const res = await chatStream(
            via,
            turns,
            {
              maxTokens: browserTokens,
              temperature: sampling.temperature,
              topP: sampling.top_p,
              minP: sampling.min_p,
              repetitionPenalty: sampling.repetition_penalty,
              ...(thinkingToggle ? { thinking: think, reasoningEffort: think ? reasoningEffort : 'none' } : {}),
              signal: ctl.signal,
              system: sysCombined,
              // the server's sealed tools, and the page's own three (lib/consoleAgent.ts): read and set the ui-sdk
              // controls on this page, the console's settings among them
              tools: toolsOk && useTools ? [...(catalog?.schemas ?? []), ...PAGE_TOOLS] : undefined,
              tiers: { ...(catalog?.tiers ?? {}), ...PAGE_TIERS },
              executeTool: toolsOk && useTools
                ? async ({ name, arguments: args }) => {
                    if (isPageTool(name)) return runPageTool(name, args, ctl.signal);
                    if (!catalog?.schemas?.length) return { result: { error: 'the server\'s tools are not reachable from here' } };
                    const tr = await fetch('/api/tools/run', {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({
                        name,
                        arguments: args,
                        context: { interface: 'console_bridge', provider: via.provider, model: via.model },
                        page: activePageSnapshot(),
                      }),
                      signal: ctl.signal,
                    });
                    if (!tr.ok) return { result: { error: `tool bridge answered HTTP ${tr.status}` } };
                    return tr.json();
                  }
                : undefined,
              onApprove: async (st) => {
                if (trustActingRef.current) return true;
                return new Promise<boolean>((resolve) => {
                  setPendingGate({
                    item: { ...st, startedAt: Date.now() },
                    resolve: (ok) => { setPendingGate(null); resolve(ok); },
                  });
                });
              },
              onToolStart: (st) => {
                acc.running = [...acc.running, { ...st, startedAt: Date.now() }];
                paint();
              },
              onToolDone: (ev) => {
                acc.running = acc.running.filter((r) => !(r.round === ev.round && r.name === ev.name));
                const tc = ev as ToolCall;
                acc.tools = [...acc.tools, tc];
                if (tc.name === 'browser.dom.panel' && tc.result?.panel) {
                  setDockedSupplement(tc.result.panel as Supplement);
                }
                if (tc.name === 'browser.game' && tc.result?.game) {
                  setActiveGame(tc.result.game as DrakeGameConfig);
                }
                if (tc.result?.reset) {
                  resetArrangement();
                } else if (tc.result?.arrangement && typeof tc.result.arrangement === 'object') {
                  applyArrangement(tc.result.arrangement as Arrangement);
                }
                paint();
              },
            },
            (dl) => {
              if (dl.kind === 'reasoning') acc.thinking += dl.text;
              else acc.text += dl.text;
              acc.n += 1;
              paint();
            },
          );
          const secs = (performance.now() - t0) / 1000;
          d = {
            answer: res.answer.trim(),
            meta: {
              prompt_tokens: res.promptTokens, answer_tokens: res.answerTokens, reasoning_tokens: res.reasoningTokens, cached_tokens: res.cachedTokens,
              finish: res.finish, seconds: Math.round(secs * 10) / 10,
              tok_s: res.answerTokens && secs > 0 ? Math.round((10 * res.answerTokens) / secs) / 10 : undefined,
              settings: { max_tokens: browserTokens, provider: via.label, model: via.model, tools: toolsOk && useTools },
              tool_calls: (res.toolCalls || []) as ToolCall[],
              memory_injected: Boolean(memBlock),
            },
          };
          d.reasoning = res.reasoning.trim();
        } else if (PUBLIC_EDITION) {
          // the chosen ship in this page: loaded once (the 7m 14 MB, the 70m 70 MB), then every ask runs here;
          // read_page reads the page you are on
          const bundle = String(chosen.bundle || '/models/7m/');
          if (!tinyModels.has(bundle)) {
            acc.thinking = `loading ${chosen.name.replace(/ · in your browser$/, '')} into this browser (${chosen.bundleMb ?? 14} MB, once)…`;
            paint();
          }
          const [{ askTiny }, model] = await Promise.all([import('@/lib/tiny/five'), loadTinyOnce(bundle)]);
          acc.thinking = '';
          const main = (document.querySelector('main') as HTMLElement | null) || document.body;
          d = (await askTiny(model, q, {
            thinking: thinkingToggle ? think : null,
            tokens,
            page: { title: document.title, text: (main.innerText || '').slice(0, 20000), url: location.href },
            cards: cardsHere,
            run: chosen.run?.run,
            onToken: (t: string) => { acc.text += t; acc.n += 1; paint(); },
          })) as unknown as Reply;
          const arranged = d.meta?.arranged;
          if (arranged) applyArrangement(arranged);
        } else {
        const r = await fetch('/api/chat/stream',{ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
        if (r.status === 404) throw new Error(PUBLIC_EDITION ? 'this site cannot run that model yet: connect your own in the console' : 'this dashboard has no /api/chat/stream yet: restart thorp dash');
        if (r.status === 401) throw new Error(NEEDS_LOGIN);
        if (!r.ok || !r.body) throw new Error(`the dashboard answered ${r.status}`);
        const reader = r.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          for (let nl = buf.indexOf('\n'); nl >= 0; nl = buf.indexOf('\n')) {
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (!line) continue;
            const ev = JSON.parse(line);
            if (ev.event === 'delta') {
              if (ev.kind === 'reasoning') acc.thinking += ev.text;
              else acc.text += ev.text;
              acc.n = ev.n ?? acc.n + 1;
              paint();
            } else if (ev.event === 'tool_start') {
              acc.running = [...acc.running, {
                round: Number(ev.round || 0),
                index: Number(ev.index || 0),
                name: String(ev.name || ''),
                arguments: (ev.arguments || {}) as Record<string, unknown>,
                tier: ev.tier ? String(ev.tier) : undefined,
                startedAt: Date.now(),
              }];
              paint();
            } else if (ev.event === 'tool') {
              const tc = ev as ToolCall;
              acc.running = acc.running.filter((r) => !(r.round === tc.round && r.name === tc.name));
              acc.tools = [...acc.tools, tc];
              if (tc.name === 'browser.dom.panel' && tc.result?.panel) {
                setDockedSupplement(tc.result.panel as Supplement);
              }
              if (tc.name === 'browser.game' && tc.result?.game) {
                setActiveGame(tc.result.game as DrakeGameConfig);
              }
              if (acc.text && !acc.text.endsWith(' ')) acc.text += ' ';
              paint();
            } else if (ev.event === 'done') d = ev.reply as Reply;
            else if (ev.event === 'error') d = { error: String(ev.error) };
          }
        }
        if (!d) throw new Error('the answer ended before it was finished');
        // the cards as the ship's programs left them: applied to this page's movable cards, and nothing else
        const arranged = d.meta?.arranged;
        if (arranged) applyArrangement(arranged);
        }
      } catch (e) {
        if (ctl.signal.aborted) {
          // stopped by the reader: what had arrived is kept, and said to be unfinished
          d = { answer: acc.text.trim(), meta: { finish: 'stopped', settings: { max_tokens: via ? browserTokens : tokens } } };
          d.reasoning = acc.thinking.trim();
          if (!acc.text.trim() && !acc.thinking.trim()) d = null;
        } else if (acc.text.trim() || acc.thinking.trim()) {
          // The connection went mid-answer — the dashboard restarting, a lid closing, the Wi-Fi. What had
          // arrived used to be thrown away with "the answer ended before it was finished" (15 November); it is
          // worth keeping, marked 'lost' so the head says so and the reason is on the line above the drawer.
          d = { answer: acc.text.trim(), meta: { finish: 'lost', settings: { max_tokens: via ? browserTokens : tokens } } };
          d.reasoning = acc.thinking.trim();
          setErr('the connection to the dashboard closed mid-answer: what had arrived was kept, the rest was lost');
        } else {
          throw e;
        }
      } finally {
        if (painting) window.clearTimeout(painting);
        stopper.current = null;
        setPendingGate(null);
        setLive(null);
      }
      if (!d) return;
      setFailed(!!d.error);
      if (!d.error) setHealth((h) => (h?.ok === false ? { ok: true } : h)); // it answered, so it is there
      if (d.error) setErr(String(d.error));
      else {
        setLastReply(d);
        // a five-tool ship answers whole (one `done`), so a game she opened comes in her reply's calls (26 November)
        for (const tc of (d.meta?.tool_calls || []) as ToolCall[]) {
          if (tc.name === 'browser.game' && tc.result?.game) setActiveGame(tc.result.game as DrakeGameConfig);
        }
        const answer: Say = { role: 'thorp', text: String(d.answer || ''), model: chosen.name, meta: d.meta, thinking: d.reasoning || '',
          ...(ask ? { ok: verdictOf(ask, String(d.answer || ''), d.meta?.tool_calls as { name?: string }[] | undefined) } : {}) };
        const next = [...said.current, answer];
        said.current = next;
        setSays(next);
        persist(next);
      }
    } catch (e) {
      setFailed(true);
      setErr(String((e as Error)?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  // Another edition of the Broadside, asked for from the sheet (`thorp:ask`, components/Broadside.tsx): sent as the question it
  // is, when the terminal is free. The sheet has closed itself, so the answer is the next turn.
  const sendRef = useRef(send);
  sendRef.current = send;
  const busyRef = useRef(busy);
  busyRef.current = busy;
  useEffect(() => {
    const on = (e: Event): void => {
      const q = String((e as CustomEvent).detail?.q || '');
      if (q && !busyRef.current) void sendRef.current(q);
    };
    window.addEventListener('thorp:ask', on);
    return () => window.removeEventListener('thorp:ask', on);
  }, []);

  const retry = (i: number): void => {
    let q = i;
    while (q >= 0 && said.current[q]?.role !== 'you') q -= 1;
    if (q >= 0) void send(said.current[q].text, q, said.current[q].ask);
  };
  const startEdit = (i: number): void => {
    setEditing(i);
    setInput(said.current[i]?.text || '');
    window.setTimeout(() => field.current?.focus(), 0);
  };
  const cancelEdit = (): void => { setEditing(null); setInput(''); };
  const onComposerKey = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.nativeEvent.isComposing) return;
    const el = e.currentTarget;
    // Enter sends through the Textarea's submitShortcut, which submits the form below
    if (e.key === 'Escape' && (busy || editing != null)) {
      // Escape stops an answer being written (or leaves an edit) before it closes the console
      e.preventDefault();
      e.stopPropagation();
      if (busy) stopper.current?.abort();
      else cancelEdit();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      // up brings back your earlier questions, newest first, from an empty box; down walks forward to the draft
      const mine = said.current.filter((x) => x.role === 'you').map((x) => x.text);
      const was = recall.current;
      if (e.key === 'ArrowUp' && mine.length && (was || !input) && !input.slice(0, el.selectionStart).includes('\n')) {
        e.preventDefault();
        const at = was ? Math.max(0, was.at - 1) : mine.length - 1;
        recall.current = { at, draft: was?.draft ?? input };
        setInput(mine[at]);
      } else if (e.key === 'ArrowDown' && was && !input.slice(el.selectionEnd).includes('\n')) {
        e.preventDefault();
        if (was.at + 1 < mine.length) {
          recall.current = { ...was, at: was.at + 1 };
          setInput(mine[was.at + 1]);
        } else {
          recall.current = null;
          setInput(was.draft);
        }
      }
    }
  };

  // a fresh conversation: the thread is detached (the old one stays in the store), and the transcript clears
  const startNewChat = (): void => {
    said.current = [];
    setSays([]);
    setThreadId('');
    setInput('');
    setErr('');
    setSaveMsg('');
    setLastReq(null);
    setLastReply(null);
  };

  // the threads by folder: each folder by name, then the unfiled (where a new chat lands) last, so the
  // catalogue is not pushed off the column by a long inbox; each folder's chats newest first. A search shows
  // only the folders it finds something in.
  const pastQ = pastQuery.trim().toLowerCase();
  const shownThreads = pastQ
    ? threads.filter((t) => `${t.title} ${t.name} ${t.folder || ''} ${lastLine(t)}`.toLowerCase().includes(pastQ))
    : threads;
  const pastGroups = folders.map((f) => ({ name: f, rows: shownThreads.filter((t) => (t.folder || '').trim() === f) }))
    .concat([{ name: '', rows: shownThreads.filter((t) => !(t.folder || '').trim()) }])
    .filter((g) => (pastQ ? g.rows.length > 0 : g.name !== '' || g.rows.length > 0 || folders.length > 0));
  const fileInto = (id: string, folder: string): void => {
    fileThreads([id], folder);
    const name = folder.trim() || '~unfiled'; // the folder it went to opens, so the chat is seen to land
    if (shut.includes(name)) toggleShut(name);
  };
  const listed = new Set([...instruct.map(convoKeyOf), ...recentConnections().map(connKey), ...(conn && conn.wire !== 'thorp' ? [connKey(conn)] : [])]);
  // the bar's dot: green when the model is there, amber while it answers, red when it is not answering
  const dot = busy ? 'wait' : !chosen ? 'off' : failed || health?.ok === false ? 'bad' : 'ok';
  const dotWhy = !chosen ? 'no model connected yet' : health?.ok === false ? health.why : failed ? 'the last question failed: see the chat' : busy ? 'answering' : 'connected';
  const barModel = conn === null
    ? 'no model yet: open to connect one'
    : chosen ? `${chosen.name}${chosen.via ? ` · ${chosen.via.where === 'local' ? `${chosen.via.label}, this computer` : chosen.via.label}` : ''}`
      // The model list is only fetched when the console opens, so a closed console is not "reading" anything:
      // say what opening it will do, not a wait that never ends (the live audit's stuck label).
      // the public site has its models in the page and nothing to choose before opening (2 December, the UI audit's
      // fix 3: "open to choose a model" when there was nothing to choose)
      : !open ? (PUBLIC_EDITION ? 'ask a model that runs in your browser' : 'open to choose a model')
      : conn?.wire === 'thorp' && modelsErr ? 'Thorp’s models could not be read'
      : conn?.wire === 'thorp' && models !== null ? 'no local model available'
      : 'reading the models…';
  const openConnect = (): void => { if (PUBLIC_EDITION) return; setConnecting(true); setPanes((p) => ({ ...p, chat: true })); };
  const thinkOn = thinkingAuto || (thinkingToggle && think);
  const setSummary = chosen
    ? `thinking ${thinkingAuto ? 'auto' : thinkOn ? 'on' : 'off'} · tools ${toolsOk && useTools ? 'on' : 'off'} · ${Math.round(budgetShare * 100)}% budget`
    : 'the model, thinking, tools and budget';
  const hereThread = threads.find((t) => t.id === threadId);
  const hereTitle = hereThread?.title;
  // The runtime the settings show. `runtime` is null until the effect above reads the browser's choice, so before that
  // this is the same value the server rendered; calling `runtimeToUse()` here instead re-read localStorage during the
  // render and made the server say "Ollama" while the browser said "this dashboard's server", which React reports as a
  // hydration mismatch and then re-renders the whole island (16 November: the orbitals page would not load).
  const shownRuntime: Runtime = runtime ?? (!PUBLIC_EDITION && instruct.length > 0 ? 'server' : 'ollama');

  return (
    <div
      ref={rootRef}
      className={`console${open ? ' open' : ''}${opening ? ' opening' : ''}${resizing ? ' resizing' : ''}`}
      aria-label="chat console"
      style={{ '--consoleh': panelH ? `${Math.round(panelH)}px` : undefined, '--consolefs': `${answerFs}px` } as CSSProperties}
    >
      {/* the bar is three plates: past chats, the chat, settings. Each opens its own column of the drawer. */}
      <div className="consolebar" role="group" aria-label="the chat console's sections">
        <Tip label={panes.past ? 'close cabinet' : 'open cabinet: chats, memory, LMS and tools'}><button
          type="button"
          className="consoleseg past"
          onClick={() => togglePane('past')}
          aria-pressed={panes.past}
          aria-controls="consolepast"
        >
          <span className="consolesegicon" aria-hidden="true">☰</span>
          <span className="consoleplate">
            <span className="consoletitle">Cabinet</span>
            <span className="consolenote">
              {[
                threads.length ? `${threads.length} chats` : 'no chats',
                cabCounts.memories != null ? `${cabCounts.memories} memories` : 'memory',
                cabCounts.lmsDue ? `${cabCounts.lmsDue} LMS due` : 'LMS',
                cabCounts.tools != null ? `${cabCounts.tools} tools` : 'tools',
              ].join(' · ')}
            </span>
          </span>
        </button></Tip>
        <Tip label={panes.chat ? `close the chat (${J} closes every section)` : `open the chat (${J})`}><button
          type="button"
          className="consoleseg mid"
          onClick={() => togglePane('chat')}
          aria-pressed={panes.chat}
          aria-controls="consolechatcol"
          aria-keyshortcuts={jHint.ariaKeyshortcuts}
        >
          <i className="rose consolesigil" aria-hidden="true" />
          <span className="consoleplate">
            <span className="consoletitle">The chat console</span>
            <span className="consolenote"><i className={`cdot ${dot}`} title={dotWhy} aria-label={dotWhy} />{barModel}{touch
              ? (open ? ' · tap outside to close' : '')
              : open ? (pinned ? ` · pinned open · ${J} or esc to close` : ` · ${J}, esc or a click outside to close`) : ` · ${J}`}</span>
          </span>
          <span className="consolemeter">
            <ContextMeter used={used} context={chosen?.facts?.context ?? null} next={256} turns={says.filter((s) => s.role === 'you').length} last={last} />
          </span>
          <span className="consolechevron" aria-hidden="true">{panes.chat ? '▾' : '▴'}</span>
        </button></Tip>
        <Tip label={panes.set ? 'close settings' : 'open settings: the model, thinking, tools, budget and text size'}><button
          type="button"
          className="consoleseg set"
          onClick={() => togglePane('set')}
          aria-pressed={panes.set}
          aria-controls="consoleset"
        >
          <span className="consoleplate">
            <span className="consoletitle">Settings</span>
            <span className="consolenote">{setSummary}</span>
          </span>
          <span className="consolesegicon" aria-hidden="true">⚙</span>
        </button></Tip>
      </div>

      <div className="consolepanel" id="consolepanel" role="region" aria-label="chat console" ref={panelRef}>
        {/* the top edge is the drawer's handle: drag it, or focus it and use ↑ ↓ */}
        <div
          className="consoleresize"
          role="separator"
          aria-orientation="horizontal"
          aria-label="resize the console"
          tabIndex={0}
          title="drag to resize this console · double-click to reset"
          onPointerDown={onResizeDown}
          onPointerMove={onResizeMove}
          onPointerUp={onResizeUp}
          onPointerCancel={onResizeUp}
          onDoubleClick={resetPanel}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
            e.preventDefault();
            setPanel((panelRef.current?.getBoundingClientRect().height ?? 520) + (e.key === 'ArrowUp' ? 48 : -48));
          }}
        />
        <div className="consolecols">
          {/* ---- left: the Cabinet (Chats · Memory · LMS · Tools) */}
          <section id="consolepast" className={`consolecol consolepast${shown.past ? ' on' : ''}`} aria-label="cabinet" inert={!panes.past}>
            <div className="consolecolhead">
              <b>Cabinet</b>
              {cabView === 'chats' ? (
                <>
                  <span className="note">{threads.length}</span>
                  <Tip label="make a folder to file chats in"><button type="button" className="consolbtn" onClick={() => setNewFolder((v) => (v === null ? '' : null))} aria-pressed={newFolder !== null}>+ Folder</button></Tip>
                </>
              ) : null}
              <button type="button" className="consolbtn" onClick={() => { startNewChat(); setPanes((p) => ({ ...p, chat: true })); }} disabled={busy} title="start a new conversation with this model">+ New chat</button>
              {!panes.chat ? (
                <Tip label="minimise console (Esc)"><button type="button" className="consolbtn consolemin" onClick={closeAll} aria-label="minimise console">▾</button></Tip>
              ) : null}
            </div>
            <TabNav
              level="sub"
              ariaLabel="cabinet views"
              items={[
                { key: 'chats', label: `chats${threads.length ? ` (${threads.length})` : ''}`, title: 'saved threads, folders, archive, questions and kept pages', active: cabView === 'chats', onClick: () => setCabView('chats') },
                { key: 'memory', label: `memory${cabCounts.memories != null ? ` (${cabCounts.memories})` : ''}`, title: 'always-in-context core memories and recalled history', active: cabView === 'memory', onClick: () => setCabView('memory') },
                { key: 'lms', label: `LMS${cabCounts.lmsDue ? ` (${cabCounts.lmsDue})` : ''}`, title: 'Edith Cowan course objectives, practice and submissions', active: cabView === 'lms', onClick: () => setCabView('lms') },
                { key: 'tools', label: `tools${cabCounts.tools != null ? ` (${cabCounts.tools})` : ''}`, title: 'all 24 active tools across the 5 namespaces, safety tiers and sealed telemetry', active: cabView === 'tools', onClick: () => setCabView('tools') },
              ]}
            />
            {cabView === 'memory' ? (
              <Suspense fallback={<p className="note">opening…</p>}><MemoryCabinet onCount={(n) => setCabCounts((c) => ({ ...c, memories: n }))} /></Suspense>
            ) : cabView === 'lms' ? (
              <Suspense fallback={<p className="note">opening…</p>}><LmsCabinet
                onCount={(due) => setCabCounts((c) => ({ ...c, lmsDue: due }))}
                onPractise={(prompt) => injectPrompt(prompt)}
              /></Suspense>
            ) : cabView === 'tools' ? (
              <Suspense fallback={<p className="note">opening…</p>}><ToolsCabinet
                onCount={(n) => setCabCounts((c) => ({ ...c, tools: n }))}
                onTry={(prompt) => injectPrompt(prompt)}
              /></Suspense>
            ) : (<>
            <div className="consolepastsearch">
              <input
                type="search"
                value={pastQuery}
                onChange={(e) => setPastQuery(e.target.value)}
                placeholder="search titles, models, folders…"
                aria-label="search past chats"
              />
            </div>
            <datalist id="consolefolderlist">
              {folders.map((f) => <option key={f} value={f} />)}
            </datalist>
            <div className="consolepastlist">
              {newFolder !== null ? (
                <form
                  className="consolefolderform"
                  onSubmit={(e) => { e.preventDefault(); addFolder(newFolder); setNewFolder(null); }}
                >
                  <input
                    autoFocus
                    value={newFolder}
                    onChange={(e) => setNewFolder(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setNewFolder(null); } }}
                    placeholder="the new folder's name"
                    aria-label="the new folder's name"
                  />
                  <button type="submit" className="consolbtn" disabled={!newFolder.trim()}>make</button>
                  <button type="button" className="consolepastdel" onClick={() => setNewFolder(null)} aria-label="cancel">×</button>
                </form>
              ) : null}
              {deletedUndo ? (
                <div className="consoleundo" role="status">
                  <span>Deleted “{deletedUndo.title || lastLine(deletedUndo) || 'chat'}”</span>
                  <button type="button" className="consolbtn" onClick={undoDelete}>Undo</button>
                </div>
              ) : null}
              {pastMsg ? <p className="consolewarn">{pastMsg}</p> : null}
              {threads.length === 0 ? <p className="note consolepastempty">No conversations yet. Ask a model something and it is kept here, in this browser and in Postgres.</p> : null}
              {pastQ && !pastGroups.length ? <p className="note consolepastempty">Nothing matches “{pastQuery.trim()}”.</p> : null}
              {pastGroups.map((g) => {
                const isShut = !pastQ && shut.includes(g.name || '~unfiled');
                return (
                  <div
                    key={g.name || '~unfiled'}
                    className={`consolefolder${dropOn === g.name ? ' drop' : ''}${g.name ? '' : ' unfiled'}`}
                    onDragOver={(e) => {
                      if (!dragId.current) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dropOn !== g.name) setDropOn(g.name);
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropOn((d) => (d === g.name ? null : d));
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const id = dragId.current;
                      dragId.current = '';
                      setDropOn(null);
                      if (id) fileInto(id, g.name);
                    }}
                  >
                    {renaming && renaming.from === g.name && g.name ? (
                      <form
                        className="consolefolderform"
                        onSubmit={(e) => { e.preventDefault(); renameFolder(renaming.from, renaming.to); setRenaming(null); }}
                      >
                        <input
                          autoFocus
                          value={renaming.to}
                          onChange={(e) => setRenaming({ from: renaming.from, to: e.target.value })}
                          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setRenaming(null); } }}
                          aria-label={`rename the folder ${g.name}`}
                        />
                        <button type="submit" className="consolbtn" disabled={!renaming.to.trim()}>rename</button>
                        <button type="button" className="consolepastdel" onClick={() => setRenaming(null)} aria-label="cancel">×</button>
                      </form>
                    ) : (
                      <div className="consolefolderhead">
                        <Tip label={isShut ? 'open this folder' : 'fold this folder shut'}><button
                          type="button"
                          className="consolefoldername"
                          onClick={() => toggleShut(g.name || '~unfiled')}
                          aria-expanded={!isShut}
                        >
                          <span className="consolefoldercaret" aria-hidden="true">{isShut ? '▸' : '▾'}</span>
                          <span className="consolefoldertext">{g.name || 'Unfiled'}</span>
                          <span className="consolefoldercount">{g.rows.length}</span>
                        </button></Tip>
                        {g.name ? (
                          <>
                            <Tip label="rename this folder"><button type="button" className="consolefolderact" onClick={() => setRenaming({ from: g.name, to: g.name })} aria-label={`rename the folder ${g.name}`}>✎</button></Tip>
                            <Tip label="remove this folder: its chats are kept, unfiled"><button type="button" className="consolefolderact" onClick={() => dropFolder(g.name)} aria-label={`remove the folder ${g.name}`}>×</button></Tip>
                          </>
                        ) : null}
                      </div>
                    )}
                    {isShut ? null : g.rows.length === 0 ? (
                      <p className="consolefolderempty">{g.name ? 'empty: drag a chat here, or use a chat’s folder button' : 'every chat is filed'}</p>
                    ) : g.rows.map((t) => {
                      const turns = t.messages.filter((m) => m.role === 'you').length;
                      const here = listed.has(t.key);
                      return (
                        <div key={t.id}>
                          <div
                            className={`consolepastrow${t.id === threadId ? ' active' : ''}`}
                            draggable
                            onDragStart={(e) => {
                              dragId.current = t.id;
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', t.title || t.id);
                            }}
                            onDragEnd={() => { dragId.current = ''; setDropOn(null); }}
                          >
                            <button type="button" className="consolepastopen" onClick={() => openThread(t)} disabled={!here} title={here ? `open ${t.title || 'this chat'} · drag it onto a folder to file it` : `${t.name} is not on the console's list now`}>
                              <span className="consolepasttitle">
                                {t.saved ? <span className="consolepaststar" aria-label="saved">★</span> : null}
                                {t.title || lastLine(t) || 'an untitled chat'}
                              </span>
                              <span className="consolepastmeta">{t.name}{here ? '' : ' (not on the list now)'} · {turns} turn{turns === 1 ? '' : 's'} · {ago(t.updatedAt)}{t.id === threadId ? ' · here' : ''}</span>
                              {lastLine(t) ? <span className="consolepastlast">{lastLine(t)}</span> : null}
                            </button>
                            <Tip label="rename this conversation"><button
                              type="button"
                              className={`consolepastfile${renamingThread?.id === t.id ? ' on' : ''}`}
                              draggable={false}
                              onClick={(e) => {
                                e.stopPropagation();
                                setRenamingThread((v) => (v?.id === t.id ? null : { id: t.id, title: t.title || lastLine(t) || '' }));
                              }}
                              aria-pressed={renamingThread?.id === t.id}
                              aria-label={`rename ${t.title || 'this chat'}`}
                            >✎</button></Tip>
                            <Tip label={t.folder ? `filed in ${t.folder}: move it` : 'file this chat in a folder'}><button
                              type="button"
                              className={`consolepastfile${folding === t.id ? ' on' : ''}`}
                              onClick={() => { setFolding((v) => (v === t.id ? '' : t.id)); setFolderDraft(t.folder || ''); }}
                              aria-pressed={folding === t.id}
                              aria-label={`file ${t.title || 'this chat'} in a folder`}
                            >
                              <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M1.5 3.5h4.2l1.4 1.6h7.4v7.9H1.5z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>
                            </button></Tip>
                            <Tip label={(t.folder || '') === ARCHIVE_FOLDER ? 'restore from Archive' : 'archive this conversation'}><button
                              type="button"
                              className={`consolepastfile${(t.folder || '') === ARCHIVE_FOLDER ? ' on' : ''}`}
                              draggable={false}
                              onClick={(e) => { e.stopPropagation(); archiveThread(t.id); }}
                              aria-label={(t.folder || '') === ARCHIVE_FOLDER ? `unarchive ${t.title || 'this chat'}` : `archive ${t.title || 'this chat'}`}
                            >
                              {(t.folder || '') === ARCHIVE_FOLDER ? '⇡' : '⇣'}
                            </button></Tip>
                            <button
                              type="button"
                              className="consolepastdel"
                              draggable={false}
                              onClick={(e) => { e.stopPropagation(); deleteWithUndo(t); }}
                              disabled={busy && t.id === threadId}
                              title="delete this conversation (with undo)"
                              aria-label={`delete ${t.title || 'this chat'}`}
                            >×</button>
                          </div>
                          {renamingThread?.id === t.id ? (
                            <form
                              className="consolefolderform inrow"
                              onSubmit={(e) => {
                                e.preventDefault();
                                renameThread(t.id, renamingThread.title);
                                setRenamingThread(null);
                              }}
                            >
                              <input
                                autoFocus
                                value={renamingThread.title}
                                onChange={(e) => setRenamingThread({ id: t.id, title: e.target.value })}
                                onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setRenamingThread(null); } }}
                                placeholder="conversation title"
                                aria-label="conversation title"
                              />
                              <button type="submit" className="consolbtn">rename</button>
                              <button type="button" className="consolepastdel" onClick={() => setRenamingThread(null)} aria-label="cancel">×</button>
                            </form>
                          ) : null}
                          {folding === t.id ? (
                            <form
                              className="consolefolderform inrow"
                              onSubmit={(e) => { e.preventDefault(); fileInto(t.id, folderDraft); setFolding(''); }}
                            >
                              <input
                                autoFocus
                                list="consolefolderlist"
                                value={folderDraft}
                                onChange={(e) => setFolderDraft(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setFolding(''); } }}
                                placeholder="a folder, new or old; empty unfiles"
                                aria-label="the folder to file this chat in"
                              />
                              <button type="submit" className="consolbtn">{folderDraft.trim() ? 'file' : 'unfile'}</button>
                            </form>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            </>)}
          </section>

          {/* ---- middle: the chat */}
          <section id="consolechatcol" className={`consolecol consolemain${shown.chat ? ' on' : ''}`} aria-label="chat" inert={!panes.chat}>
            <div className="consolehead">
              {/* the model's menu (ui-sdk Menu, 2 December): it hangs from the name or the arrow, flips at the window's
                  edge, moves with the arrow keys and closes on Escape or a press elsewhere */}
              <Menu open={recentsOpen} onOpenChange={(o) => (o ? openRecents() : setRecentsOpen(false))}>
              <MenuTrigger className="consolemodelwrap" title="switch model or connect a local / cloud model"
                aria-label={`${chosen ? chosen.name : 'no model'}: switch model`}>
                <span className="consolemodel">
                  <i className={`cdot ${dot}`} title={dotWhy} />{' '}
                  {chosen ? chosen.name : models !== null ? 'no local model' : 'reading the models…'}
                  {step ? ` · step ${step}` : ''}
                </span>
                <span className="consolecaret" aria-hidden="true">▾</span>
              </MenuTrigger>
              <MenuContent className="consolemenu" side="bottom" align="start" sideOffset={6} collisionPadding={8}>
                  {instruct.length ? (
                    <MenuGroup>
                      <MenuGroupLabel className="consolemenuhead">{PUBLIC_EDITION ? 'In this browser' : 'On this server'}</MenuGroupLabel>
                      {instruct.map((m) => {
                        const active = !showConnect && conn?.wire === 'thorp' && !!chosen && convoKeyOf(chosen) === convoKeyOf(m);
                        return (
                          <MenuItem key={convoKeyOf(m)} value={convoKeyOf(m)} className="consolemenuitem" onSelect={() => switchServerModel(m)}>
                            <i className={`cdot ${active ? 'ok' : 'off'}`} aria-hidden="true" />
                            <span className="consolemenuname">{m.name}</span>
                            <span className="consolemenusub">{isFiveToolsModel(m) ? 'deck' : labOf(m)}</span>
                          </MenuItem>
                        );
                      })}
                    </MenuGroup>
                  ) : null}
                  {!PUBLIC_EDITION && localModels.length ? (
                    <MenuGroup>
                      <MenuGroupLabel className="consolemenuhead">On this computer</MenuGroupLabel>
                      {localModels.slice(0, 8).map((l) => {
                        const active = !showConnect && conn?.where === 'local' && conn.provider === l.probe.server.id && conn.model === l.model.id;
                        return (
                          <MenuItem key={localKey(l.probe.server.id, l.model.id)} value={localKey(l.probe.server.id, l.model.id)} className="consolemenuitem"
                            onSelect={() => connect(localConnection(l.probe, l.model))}>
                            <i className={`cdot ${active ? 'ok' : 'off'}`} aria-hidden="true" />
                            <span className="consolemenuname">{l.model.label || l.model.id}</span>
                            <span className="consolemenusub">{l.probe.label || l.probe.server.label}</span>
                          </MenuItem>
                        );
                      })}
                    </MenuGroup>
                  ) : null}
                  {!PUBLIC_EDITION && recentModels.filter((c) => !localModels.some((l) => c.where === 'local' && c.provider === l.probe.server.id && c.model === l.model.id)).length ? (
                    <MenuGroup>
                      <MenuGroupLabel className="consolemenuhead">Recent connections</MenuGroupLabel>
                      {recentModels
                        .filter((c) => !localModels.some((l) => c.where === 'local' && c.provider === l.probe.server.id && c.model === l.model.id))
                        .map((c) => (
                          <MenuItem key={connKey(c)} value={connKey(c)} className="consolemenuitem" title={`${c.modelLabel || c.model} on ${c.label}`}
                            onSelect={() => connect(c)}>
                            <i className={`cdot ${c.where === 'local' ? 'ok' : 'lock'}`} aria-hidden="true" />
                            <span className="consolemenuname">{c.modelLabel || c.model}</span>
                            <span className="consolemenusub">{c.label}</span>
                          </MenuItem>
                        ))}
                    </MenuGroup>
                  ) : null}
                  {!PUBLIC_EDITION ? (
                    <MenuItem value="connect" className="consolemenuitem consolemenumore"
                      onSelect={() => { if (showConnect && conn) setConnecting(false); else openConnect(); }}>
                      {showConnect && conn ? '← Back to the chat' : 'Connect local or cloud model…'}
                    </MenuItem>
                  ) : null}
              </MenuContent>
              </Menu>
              {threadId && says.length ? (
                editingTitle !== null ? (
                  <form
                    className="consoletitleform"
                    onSubmit={(e) => {
                      e.preventDefault();
                      renameThread(threadId, editingTitle);
                      setEditingTitle(null);
                    }}
                  >
                    <input
                      autoFocus
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onBlur={() => { renameThread(threadId, editingTitle); setEditingTitle(null); }}
                      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setEditingTitle(null); } }}
                      aria-label="rename conversation"
                    />
                  </form>
                ) : (
                  <Tip label="click to rename this conversation (auto-saved)"><button
                    type="button"
                    className="consoletitlebtn"
                    onClick={() => setEditingTitle(hereTitle || autoTitle(says as never))}
                  >
                    {hereTitle || autoTitle(says as never)}
                  </button></Tip>
                )
              ) : null}
              <span className="consoleheadgap" aria-hidden="true" />
              {/* 22 November, Justin: "add to the chat terminal a chat id so that I can share it with you in future":
                  the thread's id, which every save writes to Postgres (thorp.chat_threads); the first 8 characters
                  find it there, and a click copies the whole id */}
              {!PUBLIC_EDITION && threadId ? (
                <Tip label={`this chat's id, ${threadId}: click to copy it and give it to Claude`}><button
                  type="button"
                  className="consolbtn consolechatid"
                  onClick={() => {
                    void navigator.clipboard?.writeText(threadId).then(
                      () => setSaveMsg(`chat id ${threadId.slice(0, 8)} copied`),
                      () => setSaveMsg(`chat id ${threadId}`),
                    );
                  }}
                >chat {threadId.slice(0, 8)}</button></Tip>
              ) : null}
              <button
                type="button"
                className={`consolstar${hereThread?.saved ? ' on' : ''}`}
                aria-pressed={!!hereThread?.saved}
                disabled={!threadId || !says.length}
                title={hereThread?.saved ? 'starred (kept permanently): click to unstar' : 'star this chat so it is never pruned from drafts (every turn is already auto-saved)'}
                aria-label={hereThread?.saved ? 'unstar conversation' : 'star conversation'}
                onClick={() => {
                  if (!threadId) return;
                  const nextSaved = !hereThread?.saved;
                  const t = setThreadSaved(threadId, nextSaved, autoTitle(says as never));
                  setSaveMsg(t ? (nextSaved ? 'starred ★' : 'unstarred') : 'could not update');
                }}
              >{hereThread?.saved ? '★' : '☆'}</button>
              {saveMsg ? <span className="note">{saveMsg}</span> : null}
              {says.length > 2 ? (
                <Tip label={folded.size ? 'open every turn' : 'fold every turn but the last exchange'}><button type="button" className="consolbtn" onClick={foldAll}>{folded.size ? 'Open all' : 'Fold all'}</button></Tip>
              ) : null}
              <button type="button" className="consolbtn" onClick={startNewChat} disabled={!says.length || busy} title="clear this conversation and start a new one">New chat</button>
              <Tip label={pinned ? 'pinned for co-browsing: clicks on the page behind keep the console open' : 'pin the console open so you can read and click the page behind it'}><button
                type="button"
                className={`consolbtn${pinned ? ' on' : ''}`}
                aria-pressed={pinned}
                onClick={togglePinned}
              >{pinned ? 'Pinned' : 'Pin'}</button></Tip>
              <Tip label={`minimise console (${J} or Esc)`}><button type="button" className="consolbtn consolemin" onClick={closeAll} aria-label="minimise console">▾</button></Tip>
            </div>

            <div className="consolebody">
              <ScrollArea className="consolechatarea" stickToEnd={!showConnect} controller={scroller}>
              <ScrollAreaViewport className="consolechat" role="log" aria-label="the conversation" aria-live="polite" ref={chatBox}
                onScroll={() => { if (newBelow && scroller.isAtEnd()) setNewBelow(false); }}>
                <ScrollAreaContent className="consoletranscript">
                  {showConnect ? (
                    <ConsoleConnect
                      current={conn ?? null}
                      start={(() => {
                        const r = shownRuntime;
                        return r === 'cloud' ? 'cloud' : r === 'server' ? 'home' : 'local';
                      })()}
                      serverModels={PUBLIC_EDITION ? null : instruct.length || null}
                      serverList={PUBLIC_EDITION ? [] : instruct.map((m) => ({
                        key: convoKeyOf(m), name: m.name, lab: labOf(m),
                        on: conn?.wire === 'thorp' && !!serverChosen && convoKeyOf(serverChosen) === convoKeyOf(m),
                      }))}
                      onPickServer={(key) => {
                        // each of the server's models is its own choice on the switch page (14 November): its lab and
                        // the model are set as the settings' two lists would set them, and the console opens on it
                        const m = instruct.find((x) => convoKeyOf(x) === key);
                        if (!m) return;
                        setLab(labOf(m));
                        setPick(key);
                        connect(SERVER_CONNECTION);
                      }}
                      onPick={connect}
                      onClose={conn ? () => setConnecting(false) : undefined}
                    />
                  ) : (<>
                  {says.length === 0 && !edith ? (
                    <div className="consoleintro">
                      <span className="consolemsgwho">{chosen ? chosen.name : 'the console'}</span>
                      <p className="note">{chosen?.via
                        ? `Connected to ${chosen.via.model} on ${chosen.via.label}${chosen.via.where === 'local' ? ', on this computer' : ''}. Ask it anything: this browser asks it directly, and the thread is kept here.`
                        : chosen ? 'Ask it anything. The answer is its own continuation; the thread is kept.'
                          : conn?.wire === 'thorp' && modelsErr ? `Thorp’s own models could not be read (${modelsErr}).`
                          : conn?.wire === 'thorp' && models !== null ? 'No local Ned Kelly model is loaded yet. Open Settings → Chat model to pick one.'
                          : 'reading the models…'}</p>
                    </div>
                  ) : null}
                  {health?.ok === false ? (
                    <p className="consolewarn">{health.why}</p>
                  ) : null}
                  <Turns says={says} folded={folded} copied={copied} busy={busy} tokens={tokens} modelName={fiveTools ? undefined : chosen?.name}
                    context={chosen?.facts?.context ?? null} canEdit={!fiveTools} act={threadActs} />
                  {live ? (
                    <article className="consolemsg is-model is-live">
                      <div className="consolemsghead">
                        <span className="consolemsgwho">{chosen?.name || 'model'}</span>
                        <span className="consolemsgend">
                          {live.text ? 'writing' : live.running.length || live.tools.length ? 'working' : live.thinking ? 'thinking' : 'reading the prompt'}…
                          {liveSince ? ` ${Math.max(0, Math.floor((Date.now() - liveSince) / 1000))}s` : ''}
                          {live.n ? ` · ${live.n.toLocaleString()} tokens` : ''}
                        </span>
                      </div>
                      {live.thinking ? (
                        <details className="consolethink first" open={!live.text && !live.tools.length && !live.running.length}>
                          <summary>thinking…</summary>
                          <pre ref={thinkBox}>{live.thinking}</pre>
                        </details>
                      ) : null}
                      {pendingGate ? (
                        <div className="tc-list">
                          <ApprovalGateCard
                            item={pendingGate.item}
                            onApprove={() => pendingGate.resolve(true)}
                            onApproveSession={() => { setTrustActing(true); pendingGate.resolve(true); }}
                            onDeny={() => pendingGate.resolve(false)}
                          />
                        </div>
                      ) : null}
                      {live.running.length || live.tools.length ? (
                        <div className="tc-list">
                          {live.tools.map((c, j) => (
                            <ToolCard key={`done-${j}`} c={c} modelName={chosen?.name} onPinSupplement={setDockedSupplement} onAsk={(q) => void sendRef.current(q)} />
                          ))}
                          {live.running.map((r, j) => (
                            <RunningToolCard key={`run-${r.round}-${r.index}-${j}`} item={r} />
                          ))}
                        </div>
                      ) : null}
                      {live.text ? <div className="consolemsgtext"><RichText text={live.text} /></div> : null}
                    </article>
                  ) : busy ? (
                    <div className="consolewaiting">
                      <span className="note">sampling…</span>
                      <span className="seam" role="status" aria-label="Waiting for the model" />
                    </div>
                  ) : null}
                  {err === NEEDS_LOGIN ? (
                    <p className="consoleerr">
                      {err} <a className="consolbtn" href={`/login?next=${encodeURIComponent(location.pathname + location.search + location.hash)}`}>log in</a>
                    </p>
                  ) : err ? <p className="consoleerr">{err}
                    {!busy && says.length && says[says.length - 1].role === 'you' ? <> <button type="button" className="consolbtn" onClick={() => void send(says[says.length - 1].text, says.length - 1)}>retry</button></> : null}</p> : null}
                  </>)}
                </ScrollAreaContent>
                {says.length && !showConnect ? (
                  <div className="consolejumpwrap">
                    <ScrollAreaScrollToEnd className={`consolejump${newBelow ? ' new' : ''}`} onClick={() => setNewBelow(false)} aria-label="go to the newest message">
                      {newBelow ? 'new reply' : busy ? 'follow the answer' : 'latest'}
                      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
                    </ScrollAreaScrollToEnd>
                  </div>
                ) : null}
              </ScrollAreaViewport>
              </ScrollArea>
              {debug ? (
                <div className="consoledebug">
                  <div className="note">last request</div>
                  <pre>{JSON.stringify(lastReq, null, 2)}</pre>
                  <div className="note">last reply (answer trimmed)</div>
                  <pre>{JSON.stringify(lastReply ? { ...lastReply, answer: lastReply.answer ? `${lastReply.answer.slice(0, 200)}…` : '', reasoning: undefined } : null, null, 2)}</pre>
                  {lastReply?.meta?.rendered ? <><div className="note">the prompt it received</div><pre>{lastReply.meta.rendered}</pre></> : null}
                </div>
              ) : null}
            </div>

            {fiveTools ? (
              // a five-tool ship is asked from the deck, not typed at (22 November, Justin: "we shouldn't be typing in the
              // chat terminal for the 7m. It's too small"): twelve kinds of question, each ask marked by how well she
              // knew it (try.json, thorp/try_asks.py), and this chat's first moves tallied by that
              <TryDeck run={deckRun} busy={busy} tally={tally} publicEdition={PUBLIC_EDITION}
                onAsk={(q, info) => { setTryOpen(false); void send(q, undefined, info); }} />
            ) : nedKelly && (says.length === 0 || tryOpen) ? (
              <div className="console-nk-prompt" aria-label="what this model accepts">
                <div className="consolepromptline">
                  Ned Kelly reads an interval prompt — the console adds <b>time · place · hour</b>; you just ask for a window:
                </div>
                <div className="consolepromptchips">
                  {['what happened overnight?', 'anything since lunch?', 'what did I miss this week?', 'anything all day?'].map((p) => (
                    <button key={p} type="button" className="consolepromptchip" onClick={() => { setInput(p); setTryOpen(false); field.current?.focus(); }}>{p}</button>
                  ))}
                </div>
              </div>
            ) : edith && (says.length === 0 || tryOpen) ? (
              // what she is before what to ask (2 December, the UI audit's fix 3). "Ask it anything" promised more than
              // she has: put to the clock, sums, the news and the book on the live site she answered fluently and
              // wrongly every time, so the asks here are for hearing her voice, and the line says so.
              <div className="console-nk-prompt" aria-label="what this model is">
                <div className="consolepromptline">
                  <b>Edith Cowan is about 70 million parameters, running in this page</b>: roughly a thousandth the size of
                  the assistants you may know. She writes fluent English in an Australian voice, but she has not learned facts
                  or sums yet, and makes them up. Ask her something to hear how she writes:
                </div>
                <div className="consolepromptchips">
                  {["G'day! Who are you?", 'Describe the sea at night in one sentence.', 'Tell me a short story about a kangaroo.', 'What makes a good cup of tea?'].map((p) => (
                    <button key={p} type="button" className="consolepromptchip" disabled={busy} onClick={() => { setTryOpen(false); void send(p); }}>{p}</button>
                  ))}
                </div>
              </div>
            ) : null}
            {editing != null ? (
              <div className="consoleediting">
                editing your question: sending replaces it and everything after it
                <button type="button" className="consolbtn" onClick={cancelEdit}>cancel</button>
              </div>
            ) : null}
            {fiveTools ? (
              <div className="consoleinput deckbar">
                <span className="note">{busy ? 'answering…' : 'Too small to be typed at: pick an ask from the deck above.'}</span>
                {!busy && freeTextTarget ? (
                  <Tip label={`switch to ${freeTextTarget.name} to type any question`}><button
                    type="button"
                    className="consolbtn"
                    onClick={() => {
                      switchServerModel(freeTextTarget);
                      window.setTimeout(() => field.current?.focus({ preventScroll: true }), 0);
                    }}
                  >
                    type to {freeTextTarget.name} →
                  </button></Tip>
                ) : null}
                {busy ? <Tip label="stop this answer (Esc): what has arrived is kept"><button type="button" className="consolbtn primary" onClick={() => stopper.current?.abort()}>stop</button></Tip> : null}
              </div>
            ) : (
            <form className="consoleinput" onSubmit={(e) => { e.preventDefault(); void send(undefined, editing ?? undefined); }}>
              <Textarea
                ref={field}
                rows={1}
                autoResize
                submitShortcut="enter"
                value={input}
                onValueChange={(v) => { setInput(v); recall.current = null; }}
                onKeyDown={onComposerKey}
                placeholder={chosen ? `ask ${chosen.name}…` : conn === null ? 'connect a model above to start' : models !== null ? 'no local model selected' : 'reading the models…'}
                aria-label="your question"
                title="Enter sends · Shift+Enter for a new line · ↑ brings back your last question · Esc stops an answer"
                disabled={!chosen || showConnect}
              />
              {(fiveTools || nedKelly || edith) && says.length ? (
                <Tip label="the example asks"><button type="button" className="consolbtn" aria-pressed={tryOpen} onClick={() => setTryOpen((v) => !v)}>try</button></Tip>
              ) : null}
              {busy ? (
                <Tip label="stop this answer (Esc): what has arrived is kept"><button type="button" className="consolbtn primary" onClick={() => stopper.current?.abort()}>stop</button></Tip>
              ) : (
                <button type="submit" className="consolbtn primary" disabled={busy || !input.trim() || !chosen || showConnect}>{busy ? '…' : 'send'}</button>
              )}
            </form>
            )}
          </section>

          {/* ---- right: settings */}
          <section id="consoleset" className={`consolecol consoleset${shown.set ? ' on' : ''}`} aria-label="settings" inert={!panes.set}>
            <div className="consolecolhead">
              <b>Settings</b>
              {!panes.chat ? (
                <Tip label="minimise console (Esc)"><button type="button" className="consolbtn consolemin" onClick={closeAll} aria-label="minimise console">▾</button></Tip>
              ) : null}
            </div>
            {/* the two views of this column (16 November): the settings as they were, and the prompt. The
                sections down the bar still open the column; this chooses what the column shows. */}
            <TabNav
              level="sub"
              ariaLabel="settings views"
              items={[
                { key: 'settings', label: 'settings', title: 'the model, thinking, tools, budget and the sampler', active: setView === 'settings', onClick: () => showSetView('settings') },
                { key: 'prompt', label: 'prompt', title: 'the instruction the model is given: what its own template writes, and ours to insert', active: setView === 'prompt', onClick: () => showSetView('prompt') },
              ]}
            />
            <div className="consolesetlist">
              {setView === 'settings' ? (<>
              <div className="consolesetrow">
                <span className="consolesetname">model</span>
                <ConsoleSelect
                  label="model"
                  value={
                    conn && conn.wire !== 'thorp'
                      ? conn.where === 'cloud'
                        ? connKey(conn)
                        : conn.where === 'local' && !/inkling/i.test(conn.model || '')
                          ? localKey(conn.provider, conn.model)
                          : 'inkling-2'
                      : chosen && isGemma(chosen)
                        ? 'gemma-4-12b'
                        : chosen && isEdithCowan(chosen)
                          ? 'edith-cowan-70m'
                          : chosen && !(chosen.kind === 'thorp' && !isEdithCowan(chosen))
                            ? `server:${convoKeyOf(chosen)}`
                            : 'ned-kelly-7m'
                  }
                  disabled={probingInkling}
                  onChange={(v) => void pickModelChoice(v)}
                  choices={((): Choice[] => {
                    const ned = (models || []).find((m) => m.kind === 'thorp' && !isEdithCowan(m));
                    const edith = instruct.find(isEdithCowan);
                    const out: Choice[] = [{ value: 'ned-kelly-7m', label: `Ned Kelly 7m${ned?.run?.run ? ` (${ned.run.run})` : ''}` }];
                    if (edith) out.push({ value: 'edith-cowan-70m', label: `Edith Cowan 70m${edith.run?.run ? ` (${edith.run.run}, ${edith.run.step})` : ''}` });
                    for (const m of instruct.filter((m) => !isGemma(m) && !isEdithCowan(m) && !(m.kind === 'thorp' && isFiveToolsModel(m)))) {
                      out.push({ value: `server:${convoKeyOf(m)}`, label: m.name });
                    }
                    if (!PUBLIC_EDITION) {
                      out.push({ value: 'inkling-2', label: probingInkling ? 'Inkling 2 Mini · checking local…' : 'Inkling 2 Mini (local)' });
                      for (const l of localModels.filter((l) => !/inkling/i.test(l.model.id))) {
                        out.push({ value: localKey(l.probe.server.id, l.model.id), label: `${l.model.label || l.model.id} (${l.probe.label || l.probe.server.label}, local)` });
                      }
                    }
                    if (conn && conn.where === 'local' && !/inkling/i.test(conn.model || '') && !localModels.some((l) => localKey(l.probe.server.id, l.model.id) === localKey(conn.provider, conn.model))) {
                      out.push({ value: localKey(conn.provider, conn.model), label: `${conn.modelLabel || conn.model} (local)` });
                    }
                    if (conn && conn.where === 'cloud') out.push({ value: connKey(conn), label: `${conn.modelLabel || conn.model} (${conn.label})` });
                    if (!PUBLIC_EDITION) {
                      out.push({ value: 'gemma-4-12b', label: `Gemma 4 12B${instruct.some(isGemma) ? '' : ' (not downloaded)'}`, disabled: !instruct.some(isGemma) });
                      out.push({ value: '__connect__', label: 'Connect local or cloud model…' });
                    }
                    return out;
                  })()}
                />
                {conn && conn.wire !== 'thorp' && health && !health.ok ? (
                  <span className="consolesetwhy">
                    not running locally yet — start with <code>ollama run inkling-2-mini</code> or <code>llama-server -hf ggml-org/Inkling-2-Mini-GGUF:IQ4_NL --port 8080 --jinja</code>
                  </span>
                ) : null}
              </div>
              {chosen?.checkpoints?.length ? (
                <div className="consolesetrow">
                  <span className="consolesetname">checkpoint</span>
                  {/* 26 November, Justin: the pinned ship's finished run is the flagship, not "latest": its last
                      checkpoint is the one its scores were read at. A run still training keeps "latest". */}
                  <ConsoleSelect
                    label="checkpoint"
                    value={step}
                    onChange={setStep}
                    title="every checkpoint this leg kept, with its reading on held-out exchanges: bits per byte (lower is better) and how often it ends its own turn"
                    choices={[
                      { value: '', label: `${chosen.pinned && !chosen.facts?.at_sea ? 'flagship' : 'latest'} (step ${chosen.run?.step?.replace('step-', '')})` },
                      ...[...chosen.checkpoints].reverse().map((c) => ({
                        value: String(c.step),
                        label: `step ${c.step}${c.bpb != null ? ` · ${c.bpb.toFixed(2)} bpb` : ''}${c.stopped != null ? ` · ends turn ${Math.round(c.stopped * 100)}%` : ''}`,
                      })),
                    ]}
                  />
                </div>
              ) : null}
              <div className="consolesetrow">
                <span className="consolesetname">thinking</span>
                <ConsoleSwitch
                  label="thinking"
                  checked={thinkingToggle ? think : thinkingAuto}
                  disabled={!thinkingToggle && !thinkingAuto}
                  inert={!thinkingToggle && !thinkingAuto}
                  onChange={setThink}
                  word={thinkingAuto ? 'auto' : thinkOn ? 'on' : 'off'}
                  title={thinking?.why || (thinkingToggle ? 'the model\'s own reasoning mode: off asks it to answer directly' : 'this model has no reasoning mode')}
                />
                {thinkOn ? (
                  chosen?.via ? (
                    <span className="consolesetline" title="how much reasoning effort to request from the model (sends reasoning_effort)">
                      <span className="consolesetwhy">effort</span>
                      <ConsoleSelect
                        label="reasoning effort"
                        value={reasoningEffort}
                        onChange={(v) => setReasoningEffort(v as 'low' | 'medium' | 'high')}
                        choices={['low', 'medium', 'high'].map((v) => ({ value: v, label: v }))}
                      />
                    </span>
                  ) : (
                    <span className="consolesetline" title={thinkCapNow ? `the reasoning is closed at ${thinkCapNow.toLocaleString()} tokens and the answer written in the rest of the budget (never more than half the budget)` : 'no cap: the reasoning and the answer share the budget as they fall'}>
                      <span className="consolesetwhy">capped at</span>
                      <ConsoleSelect
                        label="thinking cap"
                        value={String(thinkCap)}
                        onChange={(v) => setThinkCap(Number(v))}
                        choices={[
                          ...[256, 512, 1024, 2048, 4096, 8192].map((n) => ({ value: String(n), label: `${Math.min(n, Math.floor(tokens / 2)).toLocaleString()} tokens` })),
                          { value: '0', label: 'no cap' },
                        ]}
                      />
                    </span>
                  )
                ) : !thinkingToggle && !thinkingAuto ? <span className="consolesetwhy">{thinking?.why || 'this model has no reasoning mode'}</span> : null}
              </div>
              <div className="consolesetrow">
                <span className="consolesetname">tools</span>
                <ConsoleSwitch
                  label="tools"
                  checked={toolsOk && useTools}
                  disabled={!toolsOk}
                  inert={!toolsOk}
                  onChange={setUseTools}
                  title={toolsOk ? (chosen?.kind === 'foreign' ? `Liberty Machine (S1–S5), queue, leaderboard, news, live web search, library lookup, browser DOM read/write/panel, JS sandbox, memory, and local voice drone: ${toolsInfo?.why || ''}` : (toolsInfo?.why || '')) : (toolsInfo?.why || 'tools are for connected models and our ships taught the tool leg')}
                />
                {toolsOk && useTools ? (
                  <ConsoleCheckbox
                    label="auto-approve acting tools"
                    checked={trustActing}
                    onChange={setTrustActing}
                    title="When off, acting tools like browser.browse and comms.call ask for your approval before running"
                    confirm="Lets the model run acting tools (browsing, calls) without asking you first, for this session"
                  >
                    <span className="consolesetwhy">auto-approve acting tools this session</span>
                  </ConsoleCheckbox>
                ) : null}
                {!toolsOk ? <span className="consolesetwhy">{toolsInfo?.why || 'tools are for the foreign ships whose chat template takes them, and our ships taught the tool leg'}</span> : null}
              </div>
              <div className="consolesetrow" title="the whole completion's budget: the reasoning and the answer share it">
                <span className="consolesetname">budget</span>
                <ConsoleSelect
                  label="token budget"
                  value={String(budgetShare)}
                  onChange={(v) => setBudgetShare(Number(v))}
                  title={contextWindow ? `a share of the ${contextWindow.toLocaleString()}-token window: ${tokens.toLocaleString()} tokens` : 'this model\'s window is not known, so the budget is a fixed 4096 tokens'}
                  choices={[0.1, 0.25, 0.5, 0.75].map((p) => ({ value: String(p), label: `${Math.round(p * 100)}% of the window${contextWindow ? ` · ${Math.max(1, Math.round(p * contextWindow)).toLocaleString()} tokens` : ''}` }))}
                />
                {!contextWindow ? <span className="consolesetwhy">the window is not known, so the budget is a fixed 4,096 tokens</span> : null}
                {chosen?.via && browserTokens < tokens ? <span className="consolesetwhy">a model connected from this browser is asked for {browserTokens.toLocaleString()} tokens at most</span> : null}
              </div>
              {/* the sampler (15 November, Justin: "add all those settings with healthy defaults in the chat
                  settings"): four numbers the console sends with every answer, kept in this browser */}
              {chosen?.kind === 'foreign' ? (
                <div className="consolesetrow">
                  <span className="consolesetname">sampling</span>
                  <div className="consolesampling">
                    {KNOBS.map((k) => (
                      <div key={k.key} className="consolesample" title={k.why}>
                        <span className="consolesamplename">{k.label}</span>
                        <ConsoleSlider label={k.label} min={k.min} max={k.max} step={k.step} value={sampling[k.key]} onChange={(v) => setSample(k.key, v)} />
                        <span className="consolesampleval">{sampling[k.key].toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <span className="consolesetline">
                    <Button className="consolbtn" onClick={resetSampling} title="the healthy four: temperature 0.70, top-p 0.90, min-p 0.05, repeat 1.10" aria-label="reset sampling to the defaults">defaults</Button>
                    <span className="consolesetwhy">a model that repeats itself wants less temperature or more repeat</span>
                  </span>
                </div>
              ) : null}
              <div className="consolesetrow">
                <span className="consolesetname">answer text</span>
                <span className="consolesetline" role="group" aria-label="answer text size">
                  <Button className="consolbtn" onClick={() => setAnswerFs((v) => Math.max(13, v - 1))} title="smaller answer text" aria-label="smaller answer text">A−</Button>
                  <span className="consolesetwhy">{answerFs}px</span>
                  <Button className="consolbtn" onClick={() => setAnswerFs((v) => Math.min(20, v + 1))} title="larger answer text" aria-label="larger answer text">A+</Button>
                </span>
              </div>
              {/* the site's language (13 November, Justin): the Liberty Machine keeps the choice; PLaMo 3 Translate puts the page into it in this browser */}
              {!PUBLIC_EDITION ? <LanguageSetting /> : null}
              <div className="consolesetrow">
                <span className="consolesetname">debug</span>
                <ConsoleSwitch label="debug" checked={debug} onChange={setDebug} title="show the last request and reply beside the chat" />
              </div>
              </>) : (
                <div className="consoleprompt">
                  <div className="consolepromptblock">
                    <div className="consoleprompthead consolepromptheadbar">
                      <div>the model’s own default <span>what its chat template writes before your first turn</span></div>
                      <Tip label="toggle formatted vs raw wire prompt"><button type="button" className="consolbtn" onClick={() => setPromptRaw((v) => !v)}>
                        {promptRaw ? 'formatted' : 'raw'}
                      </button></Tip>
                    </div>
                    {!chosen ? (
                      <p className="consolesetwhy">no model chosen yet</p>
                    ) : chosen.via ? (
                      <p className="consolesetwhy">
                        a model connected from this browser takes our prompt at the provider, as a system turn before the thread.
                      </p>
                    ) : tpl === null ? (
                      <p className="consolesetwhy">reading the template…</p>
                    ) : tpl.default ? (
                      <>
                        <PromptView text={tpl.default} rawMode={promptRaw} />
                        <div className="consolesetline">
                          {promptable ? (
                            <Tip label="put the model’s own default into our prompt, so it can be edited"><button type="button" className="consolbtn" onClick={() => setSystem(tpl.default || '')}>insert</button></Tip>
                          ) : null}
                          <span className="consolesetwhy">{tpl.why}{promptable ? '; it is what the model reads when our prompt is cleared' : ''}</span>
                        </div>
                      </>
                    ) : (
                      <p className="consolesetwhy">{tpl.why}</p>
                    )}
                  </div>
                  {last?.rendered ? (
                    <div className="consolepromptblock">
                      <div className="consoleprompthead consolepromptheadbar">
                        <div>last prompt sent <span>{last.prompt_tokens != null ? `${last.prompt_tokens.toLocaleString()} tokens` : 'exact text received on the last turn'}</span></div>
                        <Tip label="toggle formatted vs raw wire prompt"><button type="button" className="consolbtn" onClick={() => setPromptRaw((v) => !v)}>
                          {promptRaw ? 'formatted' : 'raw'}
                        </button></Tip>
                      </div>
                      <PromptView text={last.rendered} rawMode={promptRaw} />
                    </div>
                  ) : null}
                  <label className="consolepromptbox">
                    <span className="consoleprompthead">our prompt {chosen ? <span>for {chosen.name}</span> : null}</span>
                    <textarea
                      value={system}
                      onChange={(e) => setSystem(e.target.value)}
                      rows={6}
                      disabled={!promptable}
                      aria-label="our prompt"
                      placeholder={!promptable ? 'this model takes no system turn' : 'empty: the model’s own default above is what it reads'}
                    />
                    <span className="consolesetwhy">
                      {promptable
                        ? 'sent as the system turn, through the model’s own template; the question itself is unchanged. Kept in this browser, one per model.'
                        : 'no system turn is sent to this model.'}
                    </span>
                  </label>
                  {promptable ? (
                    <div className="consolesetline">
                      <button type="button" className="consolbtn" onClick={useStandard} disabled={systemSource === 'preset'} title="put the house standard back, as it was before you edited it">our standard</button>
                      <button type="button" className="consolbtn" onClick={() => setSystem('')} disabled={systemSource === 'cleared'} title="send nothing of ours: the model’s own template decides">clear</button>
                      <span className="consolesetwhy">
                        {systemSource === 'preset'
                          ? `our standard, ${system.length.toLocaleString()} characters, until you edit it`
                          : systemSource === 'cleared'
                            ? 'cleared: the model’s own template decides'
                            : `yours: ${system.length.toLocaleString()} characters`}
                      </span>
                    </div>
                  ) : null}
                  {promptable && preset ? <p className="consolesetwhy">{preset.why}.</p> : null}
                  {promptable && thinkingToggle ? (
                    <p className="consolesetwhy">its reasoning is turned off by the thinking switch above, not by this prompt: the template opens the think block itself.</p>
                  ) : null}
                  <p className="consolesetwhy">the template is read, not a weight: the answer’s “the prompt it received” shows exactly where it sat.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
      {dockedSupplement ? <DockedSupplement p={dockedSupplement} onClose={() => setDockedSupplement(null)} /> : null}
      {activeGame ? <Suspense fallback={null}><DrakeGameTheatre game={activeGame} onClose={() => setActiveGame(null)} /></Suspense> : null}
    </div>
  );
}

export default withErrorBoundary(ChatConsole, 'ChatConsole');
