// A server's tools, resources and prompts, and how its tools reach a model: named `<server>.<tool>` (the dotted shape
// the 100M was taught), filtered by what each may do (Off / Ask / Run), cut to the few most relevant to the question
// when there are many (a 100M reads 4,096 tokens), and checked before a call leaves: a tool that doesn't exist, or
// arguments that don't fit its schema, go back to the model as an error instead of to the server.

import type { ToolSchema } from '../providers';
import { NeedsSignIn, forget, helloOf, proxiedOf, rpc, type Hello } from './wire';
import { loadMcpServers, loadPrefs, permOf, type McpServer, type Perm } from './store';

export interface McpTool {
  server: string;
  url: string;
  tool: string;
  title?: string;
  description: string;
  inputSchema: Record<string, unknown>;
  /** The server's own readOnlyHint; destructiveHint says it can delete or overwrite. */
  readOnly: boolean;
  destructive: boolean;
  schema: ToolSchema;
}
export interface McpResource { uri: string; name: string; description?: string; template?: boolean }
export interface McpPrompt { name: string; description?: string; args: string[] }

export interface McpStatus {
  state: 'loading' | 'ready' | 'signin' | 'error';
  tools: McpTool[];
  error?: string;
  proxied?: boolean;
  ms?: number;
  hello?: Hello;
  signIn?: NeedsSignIn;
}

const listed = new Map<string, Promise<McpTool[]>>();

async function paged<T>(url: string, method: string, key: string): Promise<T[]> {
  const out: T[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 20; page += 1) {
    const res = (await rpc(url, method, cursor ? { cursor } : {})) as Record<string, unknown> & { nextCursor?: string };
    out.push(...((res[key] as T[]) || []));
    cursor = res.nextCursor;
    if (!cursor) break;
  }
  return out;
}

type RawTool = { name: string; title?: string; description?: string; inputSchema?: Record<string, unknown>; annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean; title?: string } };

export function listTools(server: Pick<McpServer, 'url' | 'name'>, refresh = false): Promise<McpTool[]> {
  if (refresh) { listed.delete(server.url); forget(server.url); }
  let p = listed.get(server.url);
  if (!p) {
    p = paged<RawTool>(server.url, 'tools/list', 'tools').then((raw) => raw.map((t) => {
      const description = (t.description || '').replace(/\s+/g, ' ').trim();
      const inputSchema = t.inputSchema && typeof t.inputSchema === 'object' ? t.inputSchema : { type: 'object', properties: {} };
      return {
        server: server.name, url: server.url, tool: t.name, title: t.title || t.annotations?.title, description, inputSchema,
        readOnly: t.annotations?.readOnlyHint === true,
        destructive: t.annotations?.readOnlyHint !== true && t.annotations?.destructiveHint !== false,
        schema: { type: 'function' as const, function: { name: `${server.name}.${t.name}`, description: description.slice(0, 400), parameters: inputSchema } },
      };
    }));
    p.catch(() => listed.delete(server.url));
    listed.set(server.url, p);
  }
  return p;
}

export async function listResources(server: McpServer): Promise<McpResource[]> {
  const caps = helloOf(server.url)?.capabilities;
  if (caps && !caps.resources) return [];
  const [plain, templates] = await Promise.all([
    paged<{ uri: string; name: string; description?: string }>(server.url, 'resources/list', 'resources').catch(() => []),
    paged<{ uriTemplate: string; name: string; description?: string }>(server.url, 'resources/templates/list', 'resourceTemplates').catch(() => []),
  ]);
  return [...plain.map((r) => ({ ...r })), ...templates.map((t) => ({ uri: t.uriTemplate, name: t.name, description: t.description, template: true }))];
}

export async function listPrompts(server: McpServer): Promise<McpPrompt[]> {
  const caps = helloOf(server.url)?.capabilities;
  if (caps && !caps.prompts) return [];
  const raw = await paged<{ name: string; description?: string; arguments?: { name: string }[] }>(server.url, 'prompts/list', 'prompts').catch(() => []);
  return raw.map((p) => ({ name: p.name, description: p.description, args: (p.arguments || []).map((a) => a.name) }));
}

/** Whether a server answers, what it needs, how many tools it has, and how long it took. */
export async function mcpStatus(server: Pick<McpServer, 'url' | 'name'>, refresh = false): Promise<McpStatus> {
  const t0 = performance.now();
  try {
    const tools = await listTools(server, refresh);
    return { state: 'ready', tools, proxied: await proxiedOf(server.url), ms: Math.round(performance.now() - t0), hello: helloOf(server.url) };
  } catch (e) {
    if (e instanceof NeedsSignIn) return { state: 'signin', tools: [], signIn: e, error: e.message };
    return { state: 'error', tools: [], error: (e as Error).message };
  }
}

// ---------------------------------------------------------------- offering tools to a model

export interface Offered { tools: McpTool[]; perms: Record<string, Perm>; total: number }

const words = (s: string): string[] => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);

const SMALL_SERVER_GROUP_MAX = 6;

/**
 * Rank tools by how much of the question their name and description share, rarer words counting more.
 * Keeps matched servers' scores visible so `selectTopTools` can keep companion tools together.
 */
export function rankTools(question: string, tools: McpTool[]): McpTool[] {
  const q = new Set(words(question));
  if (!q.size) return tools;
  const docs = tools.map((t) => new Set(words(`${t.server} ${t.tool.replace(/[_-]/g, ' ')} ${t.title || ''} ${t.description}`)));
  const df = new Map<string, number>();
  docs.forEach((d) => d.forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
  const score = (d: Set<string>): number => [...q].reduce((a, w) => a + (d.has(w) ? Math.log(1 + tools.length / (df.get(w) || 1)) : 0), 0);
  const raw = tools.map((t, i) => ({ t, s: score(docs[i]!), i }));
  const byServer = new Map<string, { tools: McpTool[]; maxScore: number }>();
  for (const r of raw) {
    const g = byServer.get(r.t.server);
    if (g) {
      g.tools.push(r.t);
      if (r.s > g.maxScore) g.maxScore = r.s;
    } else {
      byServer.set(r.t.server, { tools: [r.t], maxScore: r.s });
    }
  }
  return raw
    .sort((a, b) => {
      if (b.s !== a.s) return b.s - a.s;
      const ga = byServer.get(a.t.server)!;
      const gb = byServer.get(b.t.server)!;
      // Tie-break by matched server affinity so companion tools from small servers stay adjacent.
      if (gb.maxScore !== ga.maxScore && (ga.tools.length <= SMALL_SERVER_GROUP_MAX || gb.tools.length <= SMALL_SERVER_GROUP_MAX)) {
        return gb.maxScore - ga.maxScore;
      }
      return a.i - b.i;
    })
    .map((x) => x.t);
}

/**
 * Select up to `topK` tools while keeping companion tools from matched small servers (<= 6 tools)
 * grouped together, so step-2 tools (e.g. `context7.query-docs`, `deepwiki.read_wiki_contents`)
 * are not pruned when step-1 matches the question.
 */
export function selectTopTools(question: string, tools: McpTool[], topK: number): McpTool[] {
  if (!(topK > 0) || tools.length <= topK) return tools;
  const ranked = rankTools(question, tools);
  const byServer = new Map<string, McpTool[]>();
  for (const t of ranked) {
    const list = byServer.get(t.server);
    if (list) list.push(t);
    else byServer.set(t.server, [t]);
  }
  const picked: McpTool[] = [];
  const seen = new Set<string>();
  const add = (t: McpTool): void => {
    const key = t.schema.function.name;
    if (seen.has(key) || picked.length >= topK) return;
    seen.add(key);
    picked.push(t);
  };
  for (const t of ranked) {
    if (picked.length >= topK) break;
    if (seen.has(t.schema.function.name)) continue;
    const group = byServer.get(t.server) || [t];
    if (group.length <= SMALL_SERVER_GROUP_MAX) {
      const remaining = group.filter((g) => !seen.has(g.schema.function.name));
      if (picked.length + remaining.length <= topK) {
        for (const g of remaining) add(g);
        continue;
      }
    }
    add(t);
  }
  return picked;
}

/**
 * The tools to send with one question: from the switched-on servers (or the ones named), without the tools set to
 * Off, the most relevant `topK` first. A server that fails is left out, not fatal.
 */
export async function toolsFor(question: string, opt: { servers?: string[]; topK?: number } = {}): Promise<Offered> {
  const on = loadMcpServers().filter((s) => (opt.servers ? opt.servers.includes(s.url) : s.enabled));
  const lists = await Promise.allSettled(on.map((s) => listTools(s)));
  const perms: Record<string, Perm> = {};
  const all: McpTool[] = [];
  lists.forEach((r, i) => {
    if (r.status !== 'fulfilled') return;
    for (const t of r.value) {
      const p = permOf(on[i], t.tool, t.readOnly);
      if (p === 'off') continue;
      perms[t.schema.function.name] = p;
      all.push(t);
    }
  });
  const k = opt.topK ?? loadPrefs().topK;
  const tools = k > 0 && all.length > k ? selectTopTools(question, all, k) : all;
  return { tools, perms, total: all.length };
}

/** The console's tiers for these tools: Run needs no approval, Ask does. */
export const tiersOf = (o: Offered): Record<string, string> =>
  Object.fromEntries(o.tools.map((t) => [t.schema.function.name, o.perms[t.schema.function.name] === 'run' ? 'read_only' : 'acting']));

// ---------------------------------------------------------------- checking a call

type Schema = { type?: string | string[]; properties?: Record<string, Schema>; required?: string[]; enum?: unknown[]; items?: Schema };
const typeOk = (v: unknown, s: Schema): boolean => {
  const types = Array.isArray(s.type) ? s.type : s.type ? [s.type] : [];
  if (!types.length) return true;
  return types.some((t) => (t === 'integer' ? Number.isInteger(v) : t === 'number' ? typeof v === 'number'
    : t === 'array' ? Array.isArray(v) : t === 'object' ? !!v && typeof v === 'object' && !Array.isArray(v)
      : t === 'null' ? v === null : typeof v === t));
};

/** What is wrong with these arguments for this schema: missing required fields, unknown fields, wrong types, values outside an enum. */
export function argProblems(args: Record<string, unknown>, schema: Record<string, unknown>): string[] {
  const s = schema as Schema;
  const props = s.properties || {};
  const out: string[] = [];
  for (const r of s.required || []) if (args[r] === undefined) out.push(`missing ${r}`);
  for (const [k, v] of Object.entries(args)) {
    const p = props[k];
    if (!p) { if (Object.keys(props).length) out.push(`no field ${k}`); continue; }
    if (!typeOk(v, p)) out.push(`${k} should be ${Array.isArray(p.type) ? p.type.join(' or ') : p.type}`);
    else if (p.enum && !p.enum.some((e) => JSON.stringify(e) === JSON.stringify(v))) out.push(`${k} must be one of ${p.enum.map((e) => JSON.stringify(e)).join(', ')}`);
  }
  return out;
}

export interface CallCheck { exists: boolean; argsFit: boolean; problems: string[] }

/** Check a call against the tools offered: the name, then the arguments. */
export function checkCall(name: string, args: Record<string, unknown>, offered: McpTool[]): { tool?: McpTool; check: CallCheck; error?: string } {
  const tool = offered.find((t) => t.schema.function.name === name);
  if (!tool) {
    const server = offered.find((t) => name.startsWith(`${t.server}.`))?.server;
    const near = server ? offered.filter((t) => t.server === server).map((t) => t.tool) : offered.map((t) => t.schema.function.name);
    return {
      check: { exists: false, argsFit: false, problems: [] },
      error: server ? `${server} has no tool ${name.slice(server.length + 1)}; it offers ${near.join(', ')}` : `there is no tool ${name}; the tools are ${near.join(', ')}`,
    };
  }
  const problems = argProblems(args, tool.inputSchema);
  return { tool, check: { exists: true, argsFit: problems.length === 0, problems }, error: problems.length ? `the arguments don't fit ${name}: ${problems.join('; ')}` : undefined };
}

/** Run one call on its server: the text of its content, and whether the server said it failed. */
export async function callTool(t: McpTool, args: Record<string, unknown>, signal?: AbortSignal): Promise<{ result: Record<string, unknown>; tier: string }> {
  try {
    const res = (await rpc(t.url, 'tools/call', { name: t.tool, arguments: args }, signal)) as {
      content?: { type: string; text?: string; resource?: { text?: string; uri?: string } }[]; structuredContent?: unknown; isError?: boolean;
    };
    const text = (res.content || []).map((c) => c.text ?? c.resource?.text ?? (c.resource?.uri ? `[${c.resource.uri}]` : `[${c.type}]`)).join('\n').trim()
      || (res.structuredContent !== undefined ? JSON.stringify(res.structuredContent) : '');
    return { result: res.isError ? { error: text || 'the tool failed', server: t.url } : { output: text.slice(0, 20000), server: t.url }, tier: 'mcp' };
  } catch (e) {
    return { result: { error: e instanceof NeedsSignIn ? `${t.server} needs you to sign in again (Settings › MCP)` : (e as Error).message, server: t.url }, tier: 'mcp' };
  }
}

/**
 * An executor for chatStream over these tools: a name that doesn't exist, or arguments that don't fit, go back to the
 * model as an error (when Settings says to retry) without reaching the server.
 */
export function mcpExecutor(offered: McpTool[], onCheck?: (name: string, check: CallCheck) => void) {
  return async (name: string, args: Record<string, unknown>, signal?: AbortSignal): Promise<{ result: Record<string, unknown>; tier?: string } | null> => {
    const isOurs = offered.some((t) => name === t.schema.function.name || name.startsWith(`${t.server}.`));
    if (!isOurs) return null;
    const { tool, check, error } = checkCall(name, args, offered);
    onCheck?.(name, check);
    if (error && (loadPrefs().retry || !tool)) return { result: { error }, tier: 'mcp' };
    return callTool(tool!, args, signal);
  };
}
