// Public MCP servers in the chat terminal (17 December 2026, Justin: "add the ability to add public MCP endpoints into
// the chat terminal so when the model is finished we can test"). A server is added by its Streamable HTTP address;
// its tools are listed once and offered to the chosen model beside the page's own, named `<server>.<tool>` (the
// dotted shape the 100M flagship was taught: `fs.read_file`, `git.diff`); a call the model makes is sent back to
// that server as `tools/call`.
//
// The browser speaks to the server directly. A server that sends no CORS headers refuses a page, so when this page
// is served from this machine the same request is sent through the flagship server's /mcp/proxy instead
// (nothingup-engine/scripts/serve_flagship.py), which forwards it to the public https address and nowhere else.
// Only public servers: nothing here sends a key, and the list is kept in this browser alone.

import { FLAGSHIP_SERVER, pageIsLocal, type ToolSchema } from './providers';

export interface McpServer { url: string; name: string; enabled: boolean }
/** `readOnly` is the server's own readOnlyHint: any other tool asks before it runs, as the console's acting tools do. */
export interface McpTool { server: string; tool: string; schema: ToolSchema; readOnly: boolean }
export interface McpStatus { state: 'idle' | 'loading' | 'ready' | 'error'; tools: McpTool[]; error?: string; proxied?: boolean }

const SLOT = 'thorp.chat.mcp.v1';
export const MCP_EVENT = 'thorp:mcp';
const PROTOCOL = '2025-06-18';
const PROXY = `http://localhost:${FLAGSHIP_SERVER.port}/mcp/proxy`;

export function loadMcpServers(): McpServer[] {
  try {
    const v = JSON.parse(localStorage.getItem(SLOT) || '[]');
    return Array.isArray(v) ? v.filter((s) => s && typeof s.url === 'string' && typeof s.name === 'string') : [];
  } catch { return []; }
}
function saveMcpServers(list: McpServer[]): void {
  try { localStorage.setItem(SLOT, JSON.stringify(list)); } catch { /* blocked */ }
  window.dispatchEvent(new CustomEvent(MCP_EVENT));
}

/** A short name for a server from its address: mcp.deepwiki.com → deepwiki, api.example.dev/mcp → example. */
export function nameOf(url: string, taken: string[] = []): string {
  let base = 'mcp';
  try {
    const parts = new URL(url).hostname.split('.').filter((p) => !/^(mcp|api|www|server|remote)$/i.test(p));
    base = (parts.length > 1 ? parts[parts.length - 2] : parts[0] || 'mcp').toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 24) || 'mcp';
  } catch { /* the default */ }
  let name = base;
  for (let i = 2; taken.includes(name); i += 1) name = `${base}${i}`;
  return name;
}

export function addMcpServer(url: string, name?: string): McpServer {
  const u = new URL(url.trim());
  if (u.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(u.hostname)) throw new Error('an MCP server is added by its https address');
  const list = loadMcpServers();
  if (list.some((s) => s.url === u.href)) throw new Error('that server is already in the list');
  const clean = (name || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 24);
  const server = { url: u.href, name: clean && !list.some((s) => s.name === clean) ? clean : nameOf(u.href, list.map((s) => s.name)), enabled: true };
  saveMcpServers([...list, server]);
  return server;
}
export function removeMcpServer(url: string): void {
  saveMcpServers(loadMcpServers().filter((s) => s.url !== url));
  sessions.delete(url);
  listed.delete(url);
}
export function setMcpEnabled(url: string, enabled: boolean): void {
  saveMcpServers(loadMcpServers().map((s) => (s.url === url ? { ...s, enabled } : s)));
}

// ---------------------------------------------------------------- the wire (Streamable HTTP, JSON-RPC 2.0)

interface Session { id?: string; proxied: boolean }
const sessions = new Map<string, Promise<Session>>();
const listed = new Map<string, Promise<McpTool[]>>();
let rpcId = 0;

async function readRpc(r: Response, id: number | null): Promise<Record<string, unknown> | null> {
  if (id === null) return null;
  const type = r.headers.get('content-type') || '';
  const text = await r.text();
  const pick = (msg: Record<string, unknown>): Record<string, unknown> | null => (msg && msg.id === id ? msg : null);
  if (type.includes('text/event-stream')) {
    for (const block of text.split(/\r?\n\r?\n/)) {
      const data = block.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trimStart()).join('\n');
      if (!data) continue;
      try { const hit = pick(JSON.parse(data)); if (hit) return hit; } catch { /* not ours */ }
    }
    throw new Error('the server streamed no answer to the request');
  }
  try {
    const d = JSON.parse(text);
    return Array.isArray(d) ? d.find((m) => m?.id === id) ?? null : pick(d);
  } catch {
    throw new Error(`answered ${r.status} with something that is not JSON: ${text.slice(0, 160)}`);
  }
}

async function post(url: string, body: unknown, session: Session, signal?: AbortSignal): Promise<Response> {
  const headers: Record<string, string> = {
    'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': PROTOCOL,
    ...(session.id ? { 'mcp-session-id': session.id } : {}),
  };
  const target = session.proxied ? `${PROXY}?url=${encodeURIComponent(url)}` : url;
  return fetch(target, { method: 'POST', headers, body: JSON.stringify(body), signal });
}

async function rpc(url: string, session: Session, method: string, params?: unknown, signal?: AbortSignal): Promise<unknown> {
  const id = (rpcId += 1);
  const r = await post(url, { jsonrpc: '2.0', id, method, ...(params !== undefined ? { params } : {}) }, session, signal);
  if (r.status === 404 && session.id) throw Object.assign(new Error('session expired'), { expired: true });
  if (!r.ok && r.status !== 202) throw new Error(`${method} answered HTTP ${r.status}: ${(await r.text().catch(() => '')).slice(0, 200)}`);
  const msg = await readRpc(r, id);
  if (!msg) throw new Error(`${method}: no answer`);
  if (msg.error) throw new Error(`${method}: ${(msg.error as { message?: string }).message || JSON.stringify(msg.error)}`);
  return msg.result;
}

async function open(url: string): Promise<Session> {
  const hello = { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: 'nothingup-chat-terminal', version: '1.0' } };
  const start = async (proxied: boolean): Promise<Session> => {
    const s: Session = { proxied };
    const id = (rpcId += 1);
    const r = await post(url, { jsonrpc: '2.0', id, method: 'initialize', params: hello }, s);
    if (!r.ok) throw new Error(`initialize answered HTTP ${r.status}: ${(await r.text().catch(() => '')).slice(0, 200)}`);
    s.id = r.headers.get('mcp-session-id') || undefined;
    const msg = await readRpc(r, id);
    if (msg?.error) throw new Error(`initialize: ${(msg.error as { message?: string }).message}`);
    await post(url, { jsonrpc: '2.0', method: 'notifications/initialized' }, s).catch(() => undefined);
    return s;
  };
  try {
    return await start(false);
  } catch (e) {
    // a TypeError is the browser refusing the answer (CORS) or no answer at all: try the local proxy once
    if (e instanceof TypeError && pageIsLocal()) {
      try { return await start(true); } catch (e2) {
        throw new Error(e2 instanceof TypeError
          ? 'the server refuses this page (no CORS headers), and the local proxy is not running: start serve_flagship.py'
          : (e2 as Error).message);
      }
    }
    throw e instanceof TypeError ? new Error('the server refuses this page (no CORS headers) or did not answer') : e;
  }
}

function sessionOf(url: string, fresh = false): Promise<Session> {
  if (fresh) sessions.delete(url);
  let s = sessions.get(url);
  if (!s) {
    s = open(url);
    s.catch(() => sessions.delete(url));
    sessions.set(url, s);
  }
  return s;
}

async function withSession<T>(url: string, fn: (s: Session) => Promise<T>): Promise<T> {
  try {
    return await fn(await sessionOf(url));
  } catch (e) {
    if ((e as { expired?: boolean }).expired) return fn(await sessionOf(url, true));
    throw e;
  }
}

// ---------------------------------------------------------------- the tools

/** A server's tools, listed once a page (every page of a paginated list), as the console's function schemas. */
export function listTools(server: McpServer, refresh = false): Promise<McpTool[]> {
  if (refresh) { listed.delete(server.url); sessions.delete(server.url); }
  let p = listed.get(server.url);
  if (!p) {
    p = withSession(server.url, async (s) => {
      const out: McpTool[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < 20; page += 1) {
        const res = (await rpc(server.url, s, 'tools/list', cursor ? { cursor } : {})) as { tools?: { name: string; description?: string; inputSchema?: Record<string, unknown>; annotations?: { readOnlyHint?: boolean } }[]; nextCursor?: string };
        for (const t of res.tools || []) {
          out.push({
            server: server.name, tool: t.name, readOnly: t.annotations?.readOnlyHint === true,
            schema: { type: 'function', function: {
              name: `${server.name}.${t.name}`,
              description: (t.description || '').replace(/\s+/g, ' ').trim().slice(0, 400),
              parameters: t.inputSchema && typeof t.inputSchema === 'object' ? t.inputSchema : { type: 'object', properties: {} },
            } },
          });
        }
        cursor = res.nextCursor;
        if (!cursor) break;
      }
      return out;
    });
    p.catch(() => listed.delete(server.url));
    listed.set(server.url, p);
  }
  return p;
}

export async function mcpStatus(server: McpServer, refresh = false): Promise<McpStatus> {
  try {
    const tools = await listTools(server, refresh);
    const s = await sessions.get(server.url);
    return { state: 'ready', tools, proxied: s?.proxied };
  } catch (e) {
    return { state: 'error', tools: [], error: (e as Error).message };
  }
}

/** Every enabled server's tools, for one request. A server that fails is left out, not fatal. */
export async function enabledMcpTools(): Promise<McpTool[]> {
  const on = loadMcpServers().filter((s) => s.enabled);
  const all = await Promise.allSettled(on.map((s) => listTools(s)));
  return all.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}

export const isMcpTool = (name: string, tools: McpTool[]): McpTool | undefined => tools.find((t) => t.schema.function.name === name);

/** Run one call on its server: the text of its content, and whether the server said it failed. */
export async function callMcpTool(t: McpTool, args: Record<string, unknown>, signal?: AbortSignal): Promise<{ result: Record<string, unknown>; tier?: string }> {
  const server = loadMcpServers().find((s) => s.name === t.server);
  if (!server) return { result: { error: `the MCP server ${t.server} is no longer in the list` } };
  try {
    const res = (await withSession(server.url, (s) => rpc(server.url, s, 'tools/call', { name: t.tool, arguments: args }, signal))) as {
      content?: { type: string; text?: string; resource?: { text?: string; uri?: string } }[]; structuredContent?: unknown; isError?: boolean;
    };
    const text = (res.content || []).map((c) => c.text ?? c.resource?.text ?? (c.resource?.uri ? `[${c.resource.uri}]` : `[${c.type}]`)).join('\n').trim()
      || (res.structuredContent !== undefined ? JSON.stringify(res.structuredContent) : '');
    return { result: res.isError ? { error: text || 'the tool failed', server: server.url } : { output: text.slice(0, 20000), server: server.url }, tier: 'mcp' };
  } catch (e) {
    return { result: { error: (e as Error).message, server: server.url }, tier: 'mcp' };
  }
}
