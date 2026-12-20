/**
 * The small browser toolkit the in-page 100M is offered (it was trained to read MCP/OpenAI-style schemas):
 *
 *   browser.read_page  the open page's visible text (or another path on this site, fetched and read)
 *   browser.js         the existing browser sandbox (lib/tiny/sandbox.ts): the same tool the 7m/70m had
 *   browser.time       the device clock, read in Brisbane (lib/tiny/library.ts renderTime)
 *
 * The schemas are written as the 100M's training corpus writes its ontology tools. The page's heavier
 * `page.*` tools and user MCP servers are offered alongside these from ChatConsoleInner — their JSON
 * schemas are large (page.act alone is ~650 tokens), so they are not in the always-on three.
 */

import { browserRunner, OUT_CHARS, TIME_MS, type JsRunner, type PageCards } from '@/lib/tiny/sandbox';
import { renderPage, renderTime } from '@/lib/tiny/library';
import type { FlagshipToolDef } from './chat';

export interface BrowserPage {
  title: string;
  text: string;
  url?: string | null;
}

export interface BrowserToolkitOptions {
  page: BrowserPage | null;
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
    name: 'browser.read_page',
    description:
      'Read the visible text content of the currently open page (omit path or pass "" for the active page, or pass a site path starting with "/" such as "/factory/").',
    parameters: {
      type: 'object',
      properties: { path: { type: 'string' } },
      required: [],
    },
  },
  {
    name: 'browser.js',
    description: 'Evaluate deterministic JavaScript in the local browser sandbox (arithmetic, dates, parsing).',
    parameters: {
      type: 'object',
      properties: { code: { type: 'string' } },
      required: ['code'],
    },
  },
  {
    name: 'browser.time',
    description: 'Return the current local date and time.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
];

const NAMES = new Set(TOOLS.map((t) => t.name));

const NON_SITE_PATH_RE = /(?:^\/workspace(?:\/|$)|\s|\.\.|\.(?:py|ts|tsx|js|rs|go|cpp|c|java|rb|sh)(?:[?#].*)?$)/i;

function isNonSitePath(raw: string): boolean {
  if (NON_SITE_PATH_RE.test(raw)) return true;
  try {
    const parsed = new URL(raw, 'https://nothingup.org/');
    if (NON_SITE_PATH_RE.test(parsed.pathname)) return true;
  } catch {
    return true;
  }
  return false;
}

const squash = (s: string): string => s.replace(/\s+/g, ' ').trim();

/** A fetched HTML page's readable text: its <main> when it has one, else its body. */
function htmlText(html: string): { title: string; text: string } {
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const title = (doc.querySelector('title')?.textContent || '').trim();
    const main = doc.querySelector('main');
    const text = squash((main || doc.body)?.textContent || '');
    return { title, text };
  } catch {
    // no DOM parser (a worker/test): strip the tags by hand
    const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim() || '';
    const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ');
    return { title, text: squash(body.replace(/<[^>]+>/g, ' ')) };
  }
}

export function browserToolkit(opts: BrowserToolkitOptions): BrowserToolkit {
  const now = opts.now ?? Date.now();
  const runJs = opts.runJs ?? browserRunner();
  const page = opts.page;

  const pageNow = (): PageCards | null => {
    const cards = (opts.cards || [])
      .filter((c) => c && c.id !== undefined && c.id !== null)
      .map((c) => ({ id: String(c.id), title: String(c.title || c.id) }));
    return cards.length ? { cards, hidden: [] } : null;
  };

  const readPage = async (args: Record<string, unknown>): Promise<string> => {
    const path = typeof args.path === 'string' ? args.path.trim() : '';
    if (!path || isNonSitePath(path)) {
      if (!page) return 'there is no page open';
      return renderPage(page.title || '', page.text || '');
    }
    try {
      const base = page?.url || (typeof location !== 'undefined' ? location.href : 'https://nothingup.org/');
      const here = new URL(base);
      const target = new URL(path, here);
      if (target.origin === here.origin && target.pathname === here.pathname) {
        if (!page) return 'there is no page open';
        return renderPage(page.title || '', page.text || '');
      }
      // A path the mid-training model made up is common: rather than strand the turn, the active page is
      // the fallback (the question was usually about what is on screen anyway).
      const active = (): string => (page ? renderPage(page.title || '', page.text || '') : '');
      if (typeof location !== 'undefined' && target.origin !== location.origin) {
        return active() || `Error: can only read a path on this site, not ${target.host}`;
      }
      if (typeof fetch !== 'function') return active() || 'Error: this copy of the site cannot fetch another page';
      const r = await fetch(target.href, { headers: { accept: 'text/html' } });
      if (!r.ok) {
        return page
          ? `The path ${target.pathname} was not found. The active page is:\n${active()}`
          : `Error: ${target.pathname} answered ${r.status}`;
      }
      const html = await r.text();
      const { title, text } = htmlText(html);
      return renderPage(title || target.pathname, text);
    } catch (e) {
      if (page) return renderPage(page.title || '', page.text || '');
      return `Error: could not read ${path}: ${String((e as Error)?.message ?? e)}`;
    }
  };

  const run = async (name: string, args: Record<string, unknown>): Promise<string> => {
    if (name === 'browser.read_page') return readPage(args || {});
    if (name === 'browser.time') return renderTime(now, 'Australia/Brisbane');
    if (name === 'browser.js') {
      const code = typeof args.code === 'string' ? args.code : '';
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
