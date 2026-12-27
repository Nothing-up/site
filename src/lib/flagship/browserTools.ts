/**
 * The small browser toolkit the in-page 100M is offered (it was trained to read MCP/OpenAI-style schemas):
 *
 *   js.eval       CSP-safe offline JavaScript interpreter (lib/tiny/safeJsEval.ts): exact arithmetic, dates, JSON parsing
 *   browser.time  the device clock, read in Brisbane (lib/flagship/time.ts renderTime)
 *
 * `browser.js` remains accepted as a full alias in `kit.has()` and `kit.run()` for backward compatibility.
 * `browser.read_page` was removed from the default toolkit after live WebGPU audits showed its first-position
 * slot attracting false calls on general, math, and MCP queries. `BrowserToolkitOptions.page` remains optional
 * for backward compatibility with existing callers.
 */

import { safeJsEval } from '@/lib/tiny/safeJsEval';
import { renderTime } from './time';
import type { FlagshipToolDef } from './chat';

export const TIME_MS = 200;
export const OUT_CHARS = 1000;

export interface PageCards {
  cards: { id: string; title: string }[];
  hidden: string[];
}

export interface JsJob {
  id?: number;
  code: string;
  now: number | null;
  seed: number;
  time_ms: number;
  out_chars: number;
  page: PageCards | null;
}

export interface JsResult {
  ok: boolean;
  text: string;
  page?: { order: string[]; hidden: string[]; highlight: string | null; changed: boolean };
}

export type JsRunner = (job: JsJob) => Promise<JsResult>;

export interface BrowserPage {
  title: string;
  text: string;
  url?: string | null;
}

export interface BrowserToolkitOptions {
  page?: BrowserPage | null;
  now?: number;
  runJs?: JsRunner;
  cards?: { id?: string | number | null; title?: string | null }[];
}

export interface BrowserToolkit {
  tools: FlagshipToolDef[];
  has(name: string): boolean;
  run(name: string, args: Record<string, unknown>): Promise<string>;
}

const TOOLS: FlagshipToolDef[] = [
  {
    name: 'js.eval',
    description: 'Evaluate a JavaScript arithmetic expression and return the exact numeric result.',
    parameters: {
      type: 'object',
      properties: { code: { type: 'string', description: 'JavaScript expression to evaluate.' } },
      required: ['code'],
    },
  },
  {
    name: 'browser.time',
    description: 'Return the current local date, time, and timezone.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
];

const PURE_IDENTITY_RE = /^\s*(?:who\s+are\s+you|who\s+built\s+you|what\s+are\s+you|introduce\s+yourself)\b/i;
const PURE_JSON_SCHEMA_RE = /\b(?:conforming\s+json|json\s+payload\s+for\s+the\s+schema|additionalProperties)\b/i;
const TOOL_LIST_RE = /\b(?:which|what|list|all|show)\b.*\b(?:mcp|tools?)\b/i;
const CLOCK_INTENT_RE = /\b(?:what\s+time|current\s+time|time\s+is\s+it|what\s+date|today'?s?\s+date|day\s+of\s+the\s+week|timezone|brisbane\s+time|local\s+time|clock)\b/i;
const JS_MATH_INTENT_RE =
  /\b(?:js\.eval|browser\.js|javascript|\bjs\b|calculate|compute|evaluate|arithmetic|formula|kv\s*cache|bytes?\s+per|convert\s+\d|sqrt|factorial|fibonacci|percent(?:age)?)\b|\d+\s*(?:\*\*|[*\/+%^])\s*\d+|\b\d+(?:\.\d+)?\s+-\s+\d+|\d+\s*%/i;

/** True when a prompt is pure self-identity or direct JSON-schema generation (should run with zero tools). */
export function isDirectNoToolPrompt(question: string): boolean {
  const q = question.trim();
  if (!q) return false;
  if (PURE_JSON_SCHEMA_RE.test(q) && !/\b(?:arxiv|leaderboard|compare|huggingface|deepwiki)\b/i.test(q)) {
    return true;
  }
  if (
    PURE_IDENTITY_RE.test(q) &&
    !/\b(?:specs?|cost|bench|bouts?|leaderboard|arxiv|tools?|mcp|time|calculate|compute)\b/i.test(q)
  ) {
    return true;
  }
  return false;
}

/**
 * Intent-gate built-in browser tools (`js.eval`, `browser.time`) so `js.eval`'s strong Stage-8 RLVR
 * prior never hijacks non-math MCP queries (like leaderboard comparisons or arXiv lookups).
 */
export function selectBrowserTools(question: string, kitTools: FlagshipToolDef[]): FlagshipToolDef[] {
  if (!kitTools.length || isDirectNoToolPrompt(question)) return [];
  if (TOOL_LIST_RE.test(question)) return kitTools;
  const out: FlagshipToolDef[] = [];
  const wantJs = JS_MATH_INTENT_RE.test(question);
  const wantTime = CLOCK_INTENT_RE.test(question);
  for (const t of kitTools) {
    if (t.name === 'js.eval' && wantJs) out.push(t);
    else if (t.name === 'browser.time' && wantTime) out.push(t);
  }
  return out;
}

const NAMES = new Set(['js.eval', 'browser.js', 'browser.time']);

export function browserToolkit(opts: BrowserToolkitOptions = {}): BrowserToolkit {
  const now = opts.now ?? Date.now();
  const runJs = opts.runJs;

  const pageNow = (): PageCards | null => {
    const cards = (opts.cards || [])
      .filter((c) => c && c.id !== undefined && c.id !== null)
      .map((c) => ({ id: String(c.id), title: String(c.title || c.id) }));
    return cards.length ? { cards, hidden: [] } : null;
  };

  const run = async (name: string, args: Record<string, unknown>): Promise<string> => {
    if (name === 'browser.time') return renderTime(now, 'Australia/Brisbane');
    if (name === 'js.eval' || name === 'browser.js') {
      const code = typeof args?.code === 'string' ? args.code : '';
      if (!code) return 'Error: missing code';
      if (runJs) {
        const r = await runJs({
          code,
          now,
          seed: 1,
          time_ms: TIME_MS,
          out_chars: OUT_CHARS,
          page: pageNow(),
        });
        return r.text;
      }
      return safeJsEval(code, { now }).text;
    }
    return `Error: no tool named ${name}`;
  };

  return { tools: TOOLS, has: (name) => NAMES.has(name), run };
}

/** OpenAI-style function schemas (MCP servers, page tools) as the flat list the 100M's <tools> block uses. */
export function toolDefsFromSchemas(
  schemas: { type?: string; function?: { name?: string; description?: string; parameters?: Record<string, unknown> } }[],
): FlagshipToolDef[] {
  const out: FlagshipToolDef[] = [];
  for (const s of schemas || []) {
    const f = s?.function;
    if (!f?.name) continue;
    out.push({
      name: f.name,
      description: f.description || '',
      parameters: (f.parameters || { type: 'object', properties: {} }) as Record<string, unknown>,
    });
  }
  return out;
}
