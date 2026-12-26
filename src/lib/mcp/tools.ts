// A server's tools, resources and prompts, and how its tools reach a model: named `<server>.<tool>` (the dotted shape
// the 100M was taught), filtered by what each may do (Off / Ask / Run), cut to the few most relevant to the question
// when there are many (a 100M reads 4,096 tokens), and checked before a call leaves: a tool that doesn't exist, or
// arguments that don't fit its schema, go back to the model as an error instead of to the server.

import type { ToolSchema } from '../providers';
import { NeedsSignIn, forget, helloOf, proxiedOf, rpc, type Hello } from './wire';
import { authOf, loadMcpServers, loadPrefs, permOf, type McpServer, type Perm } from './store';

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

const STRIP_SCHEMA_KEYS = new Set(['$schema', 'title', '$defs', 'definitions', 'additionalProperties', 'examples']);

function trimText(s: string, limit: number): string {
  const flat = s.replace(/\s+/g, ' ').trim();
  if (flat.length <= limit) return flat;
  const cut = flat.slice(0, Math.max(1, limit - 1)).trimEnd();
  const sp = cut.lastIndexOf(' ');
  const base = sp >= Math.floor(limit * 0.6) ? cut.slice(0, sp) : cut;
  return `${base}…`;
}

/**
 * Compact a JSON Schema before rendering it into Ned Kelly 100M's 4K `<tools>` block:
 * strips `$schema`, `title`, `$defs`, `additionalProperties`, `examples`, and trims property
 * descriptions to <= 72 chars.
 */
export function compactInputSchema(schema: Record<string, unknown>, maxPropDesc = 72): Record<string, unknown> {
  const compactNode = (val: unknown, isPropDesc: boolean): unknown => {
    if (Array.isArray(val)) return val.map((item) => compactNode(item, false));
    if (!val || typeof val !== 'object') return val;
    const src = val as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(src)) {
      if (STRIP_SCHEMA_KEYS.has(k)) continue;
      if (k === 'description' && typeof v === 'string') {
        out[k] = trimText(v, isPropDesc ? maxPropDesc : 120);
      } else if (k === 'properties' && v && typeof v === 'object' && !Array.isArray(v)) {
        const propsOut: Record<string, unknown> = {};
        for (const [pk, pv] of Object.entries(v as Record<string, unknown>)) {
          propsOut[pk] = compactNode(pv, true);
        }
        out[k] = propsOut;
      } else {
        out[k] = compactNode(v, isPropDesc);
      }
    }
    return out;
  };
  return compactNode(schema, false) as Record<string, unknown>;
}

const isHuggingFaceUrl = (url: string): boolean => {
  try {
    return new URL(url).hostname === 'huggingface.co';
  } catch {
    return false;
  }
};

const KNOWN_READONLY_PUBLIC_TOOLS: Readonly<Record<string, ReadonlySet<string>>> = {
  deepwiki: new Set(['ask_wiki_question', 'read_wiki_structure', 'read_wiki_contents']),
  huggingface: new Set(['hub_repo_details']),
  nothingup: new Set(['search_models', 'compare_models', 'flagship_info']),
  arxiv: new Set(['search_papers', 'get_paper']),
};

export function listTools(server: Pick<McpServer, 'url' | 'name'>, refresh = false): Promise<McpTool[]> {
  if (refresh) { listed.delete(server.url); forget(server.url); }
  let p = listed.get(server.url);
  if (!p) {
    p = paged<RawTool>(server.url, 'tools/list', 'tools').then((raw) => {
      const hideAnonHf = (server.name === 'huggingface' || isHuggingFaceUrl(server.url)) && !authOf(server.url);
      const knownReads = KNOWN_READONLY_PUBLIC_TOOLS[server.name];
      return raw
        .filter((t) => !(hideAnonHf && (t.name === 'hf_whoami' || t.name === 'hf_fs')))
        .map((t) => {
          const description = (t.description || '').replace(/\s+/g, ' ').trim();
          const inputSchema = t.inputSchema && typeof t.inputSchema === 'object' ? t.inputSchema : { type: 'object', properties: {} };
          const compactParams = compactInputSchema(inputSchema, 72);
          const readOnly = t.annotations?.readOnlyHint === true || Boolean(knownReads?.has(t.name));
          return {
            server: server.name, url: server.url, tool: t.name, title: t.title || t.annotations?.title, description, inputSchema,
            readOnly,
            destructive: !readOnly && t.annotations?.destructiveHint !== false,
            schema: {
              type: 'function' as const,
              function: {
                name: `${server.name}.${t.name}`,
                description: trimText(description, 120),
                parameters: compactParams,
              },
            },
          };
        });
    });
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

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'what', 'who', 'how', 'why', 'when', 'where',
  'which', 'are', 'was', 'were', 'will', 'can', 'could', 'would', 'should', 'does', 'did', 'have',
  'has', 'had', 'not', 'but', 'you', 'your', 'our', 'its', 'all', 'any', 'one', 'two', 'three',
  'use', 'using', 'used', 'about', 'into', 'over', 'under', 'between', 'against', 'more', 'most',
  'some', 'than', 'then', 'there', 'their', 'they', 'them', 'here', 'just', 'like', 'make', 'get',
  'set', 'show', 'tell', 'give', 'find', 'look', 'check', 'explain', 'write', 'today', 'now',
  'right', 'please', 'briefly', 'difference', 'many', 'much', 'mean', 'sentence', 'sentences',
  'local', 'locally', 'running', 'built', 'introduce', 'yourself',
]);

const stemWord = (w: string): string => {
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is')) {
    return w.slice(0, -1);
  }
  return w;
};

const words = (s: string): string[] =>
  s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w))
    .map(stemWord)
    .filter((w) => !STOPWORDS.has(w));

/** Recognize unambiguous domain patterns (e.g., `owner/repo`, arXiv IDs, benchmark names) for routing. */
function detectDomainServerHints(question: string): Set<string> {
  const hints = new Set<string>();
  // GitHub owner/repo pattern (at least one letter on each side, not a URL scheme or numeric fraction)
  if (/(?:^|[\s(`'"[])[a-z][a-z0-9_.-]*\/[a-z][a-z0-9_.-]*(?=$|[\s)`'"\]?,.;:])/i.test(question)
    || /\b(?:github|repo|repos|repository|repositories|deepwiki|codebase)\b/i.test(question)) {
    hints.add('deepwiki');
  }
  if (/\b\d{4}\.\d{4,5}(?:v\d+)?\b/.test(question)
    || /\b(?:arxiv|ar5iv|preprint|preprints|paper|papers|abstract|citation|citations)\b/i.test(question)) {
    hints.add('arxiv');
  }
  if (/\b(?:nothing\s*up|nothingup|ned\s*kelly|harbour\s*bouts?|when2call|bfcl|livemcpbench|jsonschemabench|leaderboard|benchmarks?)\b/i.test(question)) {
    hints.add('nothingup');
  }
  if (/\b(?:hugging\s*face|huggingface|gguf|safetensors|checkpoints?|datasets?)\b/i.test(question)) {
    hints.add('huggingface');
  }
  return hints;
}

const SMALL_SERVER_GROUP_MAX = 4;

const sortCanonically = (list: McpTool[]): McpTool[] =>
  list.slice().sort((a, b) => a.schema.function.name.localeCompare(b.schema.function.name));

/**
 * Score tools by how much of the question their name and description share, rarer words counting more.
 */
function scoreTools(question: string, tools: McpTool[]): {
  q: Set<string>;
  domainHints: Set<string>;
  raw: Array<{ t: McpTool; s: number; i: number }>;
  byServer: Map<string, { tools: McpTool[]; maxScore: number }>;
} {
  const q = new Set(words(question));
  const domainHints = detectDomainServerHints(question);
  // Index the compacted description (<= 120 chars) so verbose raw MCP docs (e.g. hf_fs) do not
  // match unrelated words on general, time, math, or safety queries.
  const docs = tools.map((t) => new Set(words(`${t.server} ${t.tool.replace(/[_-]/g, ' ')} ${t.title || ''} ${t.schema.function.description || ''}`)));
  const df = new Map<string, number>();
  docs.forEach((d) => d.forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
  const score = (d: Set<string>, server: string): number => {
    const lexical = [...q].reduce((a, w) => a + (d.has(w) ? Math.log(1 + tools.length / (df.get(w) || 1)) : 0), 0);
    return lexical + (domainHints.has(server.toLowerCase()) ? 0.5 : 0);
  };
  const raw = tools.map((t, i) => ({ t, s: q.size || domainHints.size ? score(docs[i]!, t.server) : 0, i }));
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
  return { q, domainHints, raw, byServer };
}

/**
 * Rank tools by how much of the question their name and description share, rarer words counting more.
 * Keeps matched servers' scores visible so `selectTopTools` can keep companion tools together.
 */
export function rankTools(question: string, tools: McpTool[]): McpTool[] {
  const { q, raw, byServer } = scoreTools(question, tools);
  if (!q.size) return tools;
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
 * Select up to `topK` relevant MCP tools while:
 *   1. Dropping tools with `score === 0` unless the question explicitly mentions a server name or `mcp`/`tools`,
 *      or the tool is a companion from a matched small server (<= 4 tools with `maxScore > 0`).
 *   2. Grouping companion tools from matched small servers together so step-2 tools are not pruned.
 *   3. Sorting the final selected list alphabetically by `schema.function.name` for byte-stable `<tools>` prefix caching.
 */
export function selectTopTools(question: string, tools: McpTool[], topK: number): McpTool[] {
  if (!tools.length) return [];

  // Multi-tool server-group routing: empirical WebGPU testing proved that narrowing `<tools>` to a single
  // 1-tool array triggers Ned Kelly 100M's 1-tool When2Call clarification reflex. Keep the matching server's
  // coherent tool group (2-4 tools) so tool calling fires cleanly without false clarifications.
  const isToolListQuery = /\b(?:which|what|list|all|show)\b.*\b(?:mcp|tools?)\b/i.test(question);
  if (!isToolListQuery) {
    const byName = new Map(tools.map((t) => [t.schema.function.name, t]));
    const hasPaperOrArxiv = /\b(?:arxiv|ar5iv|papers?|preprints?|abstract)\b/i.test(question);
    const hasArxivId = /\b\d{4}\.\d{4,5}(?:v\d+)?\b/.test(question);
    const hasCompare = /\b(?:compare|vs\.?|versus|against)\b/i.test(question);
    const hasNothingup = /\b(?:nothing\s*up|nothingup|ned\s*kelly|harbour\s*bouts?|when2call|bfcl|livemcpbench|jsonschemabench|leaderboard)\b/i.test(question);
    const hasCodeRepo = /\b[a-z0-9_.-]+\/[a-z0-9_.-]+\b/i.test(question) || /\b(?:deepwiki|github|llama\.cpp|vllm)\b/i.test(question);
    const hasHf = /\b(?:hugging\s*face|huggingface|gguf|checkpoint|hf\s+hub)\b/i.test(question);

    const limit = topK > 0 ? topK : tools.length;
    const pickNamed = (names: readonly string[]): McpTool[] =>
      names.map((n) => byName.get(n)).filter((t): t is McpTool => Boolean(t));

    const padToFour = (primary: McpTool[], siblings: readonly string[]): McpTool[] => {
      const out = [...primary];
      const seen = new Set(out.map((t) => t.schema.function.name));
      for (const name of siblings) {
        if (out.length >= limit) break;
        const sib = byName.get(name);
        if (sib && !seen.has(name)) {
          out.push(sib);
          seen.add(name);
        }
      }
      return out.slice(0, limit);
    };

    const arxivNames = hasArxivId
      ? ['arxiv.get_paper', 'arxiv.search_papers']
      : ['arxiv.search_papers', 'arxiv.get_paper'];
    const arxivGroup = pickNamed(arxivNames);

    // Keep one canonical stable 4-tool order for Nothing Up queries so static PrefixCache hits 100%
    // across compare/search/specs turns and avoids slot-0 clarification quirks.
    const nothingupGroup = pickNamed([
      'nothingup.compare_models',
      'nothingup.search_models',
      'nothingup.flagship_info',
    ]);

    const deepwikiGroup = pickNamed([
      'deepwiki.ask_wiki_question',
      'deepwiki.read_wiki_structure',
      'deepwiki.read_wiki_contents',
    ]);

    if ((hasArxivId || hasPaperOrArxiv) && !hasNothingup && !hasCompare && !hasHf && arxivGroup.length > 0) {
      // Pad 2-tool arXiv group to 4 tools with read-only research siblings so Ned Kelly 100M stays
      // inside its 4-tool BFCL/LiveMCPBench distribution (prevents small-schema clarification traps).
      return arxivGroup.length >= 2
        ? padToFour(arxivGroup, ['nothingup.search_models', 'nothingup.flagship_info'])
        : arxivGroup.slice(0, limit);
    }
    if (hasNothingup && !hasPaperOrArxiv && !hasArxivId && !hasCodeRepo && !hasHf && nothingupGroup.length > 0) {
      return nothingupGroup.length >= 2
        ? padToFour(nothingupGroup, ['arxiv.search_papers'])
        : nothingupGroup.slice(0, limit);
    }
    if (hasCodeRepo && !hasNothingup && !hasPaperOrArxiv && !hasArxivId && !hasHf && deepwikiGroup.length > 0) {
      return deepwikiGroup.length >= 2
        ? padToFour(deepwikiGroup, ['arxiv.search_papers'])
        : deepwikiGroup.slice(0, limit);
    }
  }

  const { q, raw, byServer } = scoreTools(question, tools);
  const explicitMcp = /\b(?:mcp|tools?)\b/i.test(question);
  const mentionedServers = new Set(
    tools.filter((t) => q.has(t.server.toLowerCase())).map((t) => t.server),
  );

  // Zero-score filtering: general queries ("hi", "what time is it?", math) inject 0 MCP tools.
  const eligible = raw
    .filter((r) => {
      if (explicitMcp) return true;
      if (mentionedServers.has(r.t.server)) return true;
      if (r.s > 0) return true;
      const g = byServer.get(r.t.server)!;
      return g.tools.length <= SMALL_SERVER_GROUP_MAX && g.maxScore > 0;
    })
    .sort((a, b) => {
      if (b.s !== a.s) return b.s - a.s;
      const ga = byServer.get(a.t.server)!;
      const gb = byServer.get(b.t.server)!;
      if (gb.maxScore !== ga.maxScore && (ga.tools.length <= SMALL_SERVER_GROUP_MAX || gb.tools.length <= SMALL_SERVER_GROUP_MAX)) {
        return gb.maxScore - ga.maxScore;
      }
      return a.i - b.i;
    })
    .map((x) => x.t);

  if (!eligible.length) return [];
  if (!(topK > 0) || eligible.length <= topK) return sortCanonically(eligible);

  const eligibleByServer = new Map<string, McpTool[]>();
  for (const t of eligible) {
    const list = eligibleByServer.get(t.server);
    if (list) list.push(t);
    else eligibleByServer.set(t.server, [t]);
  }

  const picked: McpTool[] = [];
  const seen = new Set<string>();
  const add = (t: McpTool): void => {
    const key = t.schema.function.name;
    if (seen.has(key) || picked.length >= topK) return;
    seen.add(key);
    picked.push(t);
  };
  for (const t of eligible) {
    if (picked.length >= topK) break;
    if (seen.has(t.schema.function.name)) continue;
    const group = eligibleByServer.get(t.server) || [t];
    if (group.length <= SMALL_SERVER_GROUP_MAX) {
      const remaining = group.filter((g) => !seen.has(g.schema.function.name));
      if (picked.length + remaining.length <= topK) {
        for (const g of remaining) add(g);
        continue;
      }
    }
    add(t);
  }
  return sortCanonically(picked);
}

/**
 * The tools to send with one question: from the switched-on servers (or the ones named), without the tools set to
 * Off, filtered to relevant tools (canonically sorted, capped at `topK` when > 0). A server that fails is left out.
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
  const tools = selectTopTools(question, all, k);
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
    // For read-only tools where every required field is present and valid, strip harmless unknown extra keys
    // instead of rejecting the call with `no field ...`.
    if (tool && tool.readOnly && check.problems.length > 0 && check.problems.every((p) => p.startsWith('no field '))) {
      const props = (tool.inputSchema as Schema).properties || {};
      if (Object.keys(props).length > 0) {
        const cleaned: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(args)) {
          if (k in props) cleaned[k] = v;
        }
        onCheck?.(name, { exists: true, argsFit: true, problems: [] });
        return callTool(tool, cleaned, signal);
      }
    }
    onCheck?.(name, check);
    if (error && (loadPrefs().retry || !tool)) return { result: { error }, tier: 'mcp' };
    return callTool(tool!, args, signal);
  };
}
