/**
 * The small browser toolkit the in-page 100M is offered (it was trained to read MCP/OpenAI-style schemas):
 *
 *   browser.js    the existing browser sandbox (lib/tiny/sandbox.ts): exact arithmetic, dates, JSON parsing
 *   browser.time  the device clock, read in Brisbane (lib/tiny/library.ts renderTime)
 *
 * `browser.read_page` was removed from the default toolkit after live WebGPU audits showed its first-position
 * slot attracting false calls on general, math, and MCP queries. `BrowserToolkitOptions.page` remains optional
 * for backward compatibility with existing callers.
 */

import { browserRunner, OUT_CHARS, TIME_MS, type JsRunner, type PageCards } from '@/lib/tiny/sandbox';
import { renderTime } from '@/lib/tiny/library';
import type { FlagshipToolDef } from './chat';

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
    name: 'browser.js',
    description:
      'Evaluate deterministic JavaScript in a local sandbox for exact math, unit conversions, and JSON parsing. Pass {"code":"..."}.',
    parameters: {
      type: 'object',
      properties: { code: { type: 'string' } },
      required: ['code'],
    },
  },
  {
    name: 'browser.time',
    description: 'Return the current local date, time, and timezone from the browser device clock.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
];

const NAMES = new Set(TOOLS.map((t) => t.name));

export function browserToolkit(opts: BrowserToolkitOptions = {}): BrowserToolkit {
  const now = opts.now ?? Date.now();
  const runJs = opts.runJs ?? browserRunner();

  const pageNow = (): PageCards | null => {
    const cards = (opts.cards || [])
      .filter((c) => c && c.id !== undefined && c.id !== null)
      .map((c) => ({ id: String(c.id), title: String(c.title || c.id) }));
    return cards.length ? { cards, hidden: [] } : null;
  };

  const run = async (name: string, args: Record<string, unknown>): Promise<string> => {
    if (name === 'browser.time') return renderTime(now, 'Australia/Brisbane');
    if (name === 'browser.js') {
      const code = typeof args?.code === 'string' ? args.code : '';
      if (!code) return 'Error: missing code';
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
