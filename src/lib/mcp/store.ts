// What this browser keeps about MCP (Settings → MCP, signed off 18 December 2026): the servers, what each of their
// tools may do, how a server is signed in to, and the console-wide choices for how tools are offered. Everything is
// in localStorage and nowhere else; sign-ins are kept in their own slot so the server list can be shown, exported or
// cleared without touching them.

export type Perm = 'off' | 'ask' | 'run';
/** What a tool the server adds later may do: reads run and changes ask, everything asks, or new tools start off. */
export type Policy = 'reads' | 'ask' | 'off';

export interface McpServer {
  url: string;
  name: string;
  enabled: boolean;
  policy: Policy;
  /** Choices made tool by tool, by the tool's own name on the server; a tool with none follows `policy`. */
  perms: Record<string, Perm>;
  added?: number;
}

export interface OAuthGrant {
  access: string;
  refresh?: string;
  expires?: number;
  clientId: string;
  tokenEndpoint: string;
  resource: string;
  scope?: string;
}
export type McpAuth = { kind: 'token'; token: string } | { kind: 'oauth'; grant: OAuthGrant };

export interface McpPrefs {
  /** How many of the switched-on tools go with each question: the most relevant first; 0 sends them all. */
  topK: number;
  /** A call to a tool that doesn't exist, or with arguments that don't fit, goes back to the model as an error to try again. */
  retry: boolean;
  /** Servers that refuse web pages go through the proxy on this computer (serve_flagship.py), or are skipped. */
  proxy: 'local' | 'none';
  /** Share tool conversations with the Nothing Up team to train the models: off until the person says yes. */
  share: boolean | null;
  shareSignedIn: boolean;
  askWhy: boolean;
  /** This site's page tools for an AI agent in the browser (WebMCP), and what its changes may do. */
  siteAgents: boolean;
  siteChanges: 'ask' | 'allow' | 'refuse';
  /** Tool results drawn as cards and apps rather than text. */
  richResults: boolean;
}

export const PREFS_DEFAULT: McpPrefs = {
  topK: 4, retry: true, proxy: 'local', share: null, shareSignedIn: false, askWhy: true,
  siteAgents: true, siteChanges: 'ask', richResults: true,
};

export const MCP_SERVERS_STORAGE_KEY = 'thorp.chat.mcp.v1';
const SERVERS = MCP_SERVERS_STORAGE_KEY;
const AUTH = 'thorp.mcp.auth.v1';
const PREFS = 'thorp.mcp.prefs.v1';
export const MCP_EVENT = 'thorp:mcp';

const read = <T>(slot: string, fallback: T): T => {
  try {
    const v = JSON.parse(localStorage.getItem(slot) || 'null');
    return v ?? fallback;
  } catch { return fallback; }
};
const write = (slot: string, v: unknown): void => {
  try { localStorage.setItem(slot, JSON.stringify(v)); } catch { /* blocked: the page still works for this visit */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(MCP_EVENT));
};

export function loadMcpServers(): McpServer[] {
  if (typeof localStorage === 'undefined') return [];
  const v = read<unknown[]>(SERVERS, []);
  if (!Array.isArray(v)) return [];
  // the 17 December list had no policy or perms: those servers keep working as they did (reads run, changes ask)
  return v.filter((s): s is McpServer => !!s && typeof (s as McpServer).url === 'string' && typeof (s as McpServer).name === 'string')
    .map((s) => ({ ...s, policy: s.policy ?? 'reads', perms: s.perms ?? {} }));
}
export const saveMcpServers = (list: McpServer[]): void => write(SERVERS, list);
export const findServer = (urlOrName: string): McpServer | undefined =>
  loadMcpServers().find((s) => s.url === urlOrName || s.name === urlOrName);
export function updateServer(url: string, change: Partial<McpServer>): void {
  saveMcpServers(loadMcpServers().map((s) => (s.url === url ? { ...s, ...change } : s)));
}

export const loadPrefs = (): McpPrefs => ({ ...PREFS_DEFAULT, ...(typeof localStorage === 'undefined' ? {} : read<Partial<McpPrefs>>(PREFS, {})) });
export const savePrefs = (change: Partial<McpPrefs>): void => write(PREFS, { ...loadPrefs(), ...change });

export const authOf = (url: string): McpAuth | undefined => read<Record<string, McpAuth>>(AUTH, {})[url];
export function setAuth(url: string, auth: McpAuth | null): void {
  const all = read<Record<string, McpAuth>>(AUTH, {});
  if (auth) all[url] = auth; else delete all[url];
  write(AUTH, all);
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

/** The address as kept: https only (this computer aside), no fragment. */
export function cleanUrl(url: string): string {
  const u = new URL(url.trim());
  if (u.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(u.hostname)) throw new Error('an MCP server is added by its https address');
  u.hash = '';
  return u.href;
}

export function addMcpServer(url: string, opt: { name?: string; policy?: Policy } = {}): McpServer {
  const href = cleanUrl(url);
  const list = loadMcpServers();
  if (list.some((s) => s.url === href)) throw new Error('that server is already in the list');
  const clean = (opt.name || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 24);
  const server: McpServer = {
    url: href,
    name: clean && !list.some((s) => s.name === clean) ? clean : nameOf(href, list.map((s) => s.name)),
    enabled: opt.policy !== 'off',
    policy: opt.policy ?? 'reads',
    perms: {},
    added: Date.now(),
  };
  saveMcpServers([...list, server]);
  return server;
}

export function removeMcpServer(url: string): void {
  saveMcpServers(loadMcpServers().filter((s) => s.url !== url));
  setAuth(url, null);
}
export const setMcpEnabled = (url: string, enabled: boolean): void => updateServer(url, { enabled });

/** What one tool may do: the person's choice for it, else the server's policy (reads run, the rest ask). */
export function permOf(server: McpServer, tool: string, readOnly: boolean): Perm {
  const set = server.perms[tool];
  if (set) return set;
  if (server.policy === 'off') return 'off';
  if (server.policy === 'ask') return 'ask';
  return readOnly ? 'run' : 'ask';
}
export function setPerm(url: string, tool: string, perm: Perm): void {
  const s = findServer(url);
  if (s) updateServer(url, { perms: { ...s.perms, [tool]: perm } });
}
