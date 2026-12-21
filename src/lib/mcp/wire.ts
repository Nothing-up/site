// The wire to an MCP server: Streamable HTTP, JSON-RPC 2.0, protocol 2025-06-18. One session a server, opened on
// first use and opened again when the server forgets it (404). A server's sign-in goes in the Authorization header;
// a 401 says the server wants one, and names where its sign-in is described (RFC 9728), which oauth.ts follows.
//
// The browser speaks to the server directly. A server that sends no CORS headers refuses a page, so when this page is
// served from this computer the request goes through the flagship server's /mcp/proxy instead
// (nothingup-engine/scripts/serve_flagship.py), which forwards to public https addresses and nowhere else.

import { desktopAuthHeaders, publicUrl } from '@/lib/api';
import { FLAGSHIP_SERVER, pageIsLocal } from '../providers';
import { isOpenPublicMcpUrl } from './presets';
import { authOf, loadPrefs, setAuth, type McpAuth } from './store';

export const PROTOCOL = '2025-06-18';
const PROXY = `http://localhost:${FLAGSHIP_SERVER.port}/mcp/proxy`;
const PUBLIC_PROXY = '/api/mcp/public-proxy';

/** The server wants a sign-in: `metadata` is its protected-resource document, when it named one. */
export class NeedsSignIn extends Error {
  constructor(public url: string, public metadata?: string, public scope?: string) { super('this server needs you to sign in'); }
}

interface Session { id?: string; proxied: boolean }
const sessions = new Map<string, Promise<Session>>();
let rpcId = 0;

const canProxy = (): boolean => pageIsLocal() && loadPrefs().proxy === 'local';

const viaUrl = (p: boolean, proxyBase: string, url: string): string => {
  if (!p) return url;
  const full = `${proxyBase}?url=${encodeURIComponent(url)}`;
  return proxyBase === PUBLIC_PROXY ? publicUrl(full) : full;
};

const withProxyHeaders = (init: RequestInit, usePublicProxy: boolean): RequestInit => {
  if (!usePublicProxy) return init;
  const extra = desktopAuthHeaders();
  if (!Object.keys(extra).length) return init;
  return { ...init, headers: { ...(init.headers as Record<string, string> | undefined), ...extra } };
};

/** fetch, and on a refused page (CORS) retry via the hardened public relay (for the 8 allowlisted URLs) or local proxy. */
export async function reach(url: string, init: RequestInit, proxied?: boolean): Promise<{ r: Response; proxied: boolean }> {
  const usePublicProxy = isOpenPublicMcpUrl(url);
  const proxyBase = usePublicProxy ? PUBLIC_PROXY : PROXY;
  if (proxied !== undefined) {
    return {
      r: await fetch(viaUrl(proxied, proxyBase, url), withProxyHeaders(init, proxied && usePublicProxy)),
      proxied,
    };
  }
  try {
    return { r: await fetch(url, init), proxied: false };
  } catch (e) {
    if (!(e instanceof TypeError)) {
      throw new Error((e as Error).message);
    }
    if (usePublicProxy) {
      try {
        return {
          r: await fetch(publicUrl(`${PUBLIC_PROXY}?url=${encodeURIComponent(url)}`), withProxyHeaders(init, true)),
          proxied: true,
        };
      } catch {
        // If the public relay isn't reachable on localhost, fall through to local proxy when enabled
        if (!canProxy()) {
          throw new Error('the server refuses requests from web pages, and the public MCP relay did not answer');
        }
      }
    }
    if (!canProxy()) {
      throw new Error('the server refuses requests from web pages, or did not answer');
    }
    try {
      return { r: await fetch(`${PROXY}?url=${encodeURIComponent(url)}`, init), proxied: true };
    } catch {
      throw new Error('the server refuses requests from web pages, and the proxy on this computer is not running (start serve_flagship.py)');
    }
  }
}

let refreshing: ((auth: McpAuth & { kind: 'oauth' }, url: string) => Promise<McpAuth | null>) | null = null;
/** oauth.ts hands its refresher here, so this file needn't import it. */
export const setRefresher = (fn: typeof refreshing): void => { refreshing = fn; };

async function bearer(url: string): Promise<string | undefined> {
  let auth = authOf(url);
  if (auth?.kind === 'oauth' && auth.grant.expires && auth.grant.expires < Date.now() + 30_000 && refreshing) {
    auth = (await refreshing(auth, url).catch(() => null)) ?? undefined;
    if (!auth) setAuth(url, null);
  }
  if (!auth) return undefined;
  return `Bearer ${auth.kind === 'token' ? auth.token : auth.grant.access}`;
}

function challenge(url: string, r: Response): NeedsSignIn {
  const h = r.headers.get('www-authenticate') || '';
  const meta = /resource_metadata="([^"]+)"/i.exec(h)?.[1];
  const scope = /scope="([^"]+)"/i.exec(h)?.[1];
  return new NeedsSignIn(url, meta, scope);
}

async function post(url: string, body: unknown, s: Session, signal?: AbortSignal): Promise<Response> {
  const auth = await bearer(url);
  const headers: Record<string, string> = {
    'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': PROTOCOL,
    ...(s.id ? { 'mcp-session-id': s.id } : {}),
    ...(auth ? { authorization: auth } : {}),
  };
  const { r } = await reach(url, { method: 'POST', headers, body: JSON.stringify(body), signal }, s.proxied);
  if (r.status === 401) throw challenge(url, r);
  return r;
}

async function readRpc(r: Response, id: number): Promise<Record<string, unknown> | null> {
  const type = r.headers.get('content-type') || '';
  const text = await r.text();
  const pick = (m: Record<string, unknown>): Record<string, unknown> | null => (m && m.id === id ? m : null);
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

export interface Hello { name?: string; version?: string; title?: string; instructions?: string; capabilities?: Record<string, unknown> }
const hellos = new Map<string, Hello>();
export const helloOf = (url: string): Hello | undefined => hellos.get(url);
export const proxiedOf = async (url: string): Promise<boolean | undefined> => (await sessions.get(url)?.catch(() => undefined))?.proxied;

async function open(url: string): Promise<Session> {
  const hello = { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: 'nothingup', title: 'Nothing Up', version: '1.0' } };
  const id = (rpcId += 1);
  const auth = await bearer(url);
  const init: RequestInit = {
    method: 'POST',
    headers: {
      'content-type': 'application/json', accept: 'application/json, text/event-stream',
      ...(auth ? { authorization: auth } : {}),
    },
    body: JSON.stringify({ jsonrpc: '2.0', id, method: 'initialize', params: hello }),
  };
  const { r, proxied } = await reach(url, init);
  if (r.status === 401) throw challenge(url, r);
  if (!r.ok) throw new Error(`the server answered HTTP ${r.status}: ${(await r.text().catch(() => '')).slice(0, 200)}`);
  const s: Session = { proxied, id: r.headers.get('mcp-session-id') || undefined };
  const msg = await readRpc(r, id);
  if (msg?.error) throw new Error(`initialize: ${(msg.error as { message?: string }).message}`);
  const res = (msg?.result || {}) as { serverInfo?: Hello; instructions?: string; capabilities?: Record<string, unknown> };
  hellos.set(url, { ...(res.serverInfo || {}), instructions: res.instructions, capabilities: res.capabilities });
  await post(url, { jsonrpc: '2.0', method: 'notifications/initialized' }, s).catch(() => undefined);
  return s;
}

export function forget(url: string): void { sessions.delete(url); hellos.delete(url); }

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

/** One request on the server's session; a session the server has forgotten is opened again, once. */
export async function rpc(url: string, method: string, params?: unknown, signal?: AbortSignal): Promise<unknown> {
  const once = async (s: Session): Promise<unknown> => {
    const id = (rpcId += 1);
    const r = await post(url, { jsonrpc: '2.0', id, method, ...(params !== undefined ? { params } : {}) }, s, signal);
    if (r.status === 404 && s.id) throw Object.assign(new Error('session expired'), { expired: true });
    if (!r.ok) throw new Error(`${method} answered HTTP ${r.status}: ${(await r.text().catch(() => '')).slice(0, 200)}`);
    const msg = await readRpc(r, id);
    if (!msg) throw new Error(`${method}: no answer`);
    if (msg.error) throw new Error(`${method}: ${(msg.error as { message?: string }).message || JSON.stringify(msg.error)}`);
    return msg.result;
  };
  try {
    return await once(await sessionOf(url));
  } catch (e) {
    if ((e as { expired?: boolean }).expired) return once(await sessionOf(url, true));
    throw e;
  }
}
