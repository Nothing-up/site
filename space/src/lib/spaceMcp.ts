/**
 * Thin Space wrapper around `nothingup-site/src/lib/mcp/{wire,tools,presets,store}.ts`.
 * Zero forked MCP wire or schema code: cross-origin relay to `https://nothingup.org/api/mcp/public-proxy`
 * happens automatically via `window.__NOTHINGUP_DESKTOP__.apiBase` set in `space/src/main.tsx`.
 */

import {
  DEFAULT_PUBLIC_MCP_SERVERS,
  OPEN_PUBLIC_MCP_SERVERS,
  ensureDefaultMcpServers,
  togglePublicMcpPreset,
  type PublicMcpPreset,
} from '@/lib/mcp/presets';
import {
  addMcpServer,
  cleanUrl,
  loadMcpServers,
  removeMcpServer,
  saveMcpServers,
  setMcpEnabled,
  type McpServer,
} from '@/lib/mcp/store';
import {
  listTools,
  mcpExecutor,
  mcpStatus,
  tiersOf,
  toolsFor,
  type McpStatus,
  type McpTool,
  type Offered,
} from '@/lib/mcp/tools';

export const OPTIONAL_ZERO_LOGIN_PACKS: readonly PublicMcpPreset[] = OPEN_PUBLIC_MCP_SERVERS.filter(
  (p) => !p.defaultEnabled && p.auth !== 'oauth' && ['context7', 'cloudflare', 'mslearn', 'astro'].includes(p.name),
);

export const DEFAULT_PACKS: readonly PublicMcpPreset[] = DEFAULT_PUBLIC_MCP_SERVERS;

export interface SpaceServerProbe {
  url: string;
  name: string;
  title: string;
  description: string;
  enabled: boolean;
  isDefault: boolean;
  isOptionalPack: boolean;
  isByo: boolean;
  status: McpStatus;
}

const DEFAULT_URLS = new Set(DEFAULT_PUBLIC_MCP_SERVERS.map((p) => p.url));
const OPTIONAL_URLS = new Set(OPTIONAL_ZERO_LOGIN_PACKS.map((p) => p.url));
const PRESET_BY_URL = new Map(OPEN_PUBLIC_MCP_SERVERS.map((p) => [p.url, p]));

/** Seed the 4 default zero-login MCP servers on first visit and return the current server list. */
export function initSpaceMcpServers(): McpServer[] {
  ensureDefaultMcpServers();
  return loadMcpServers();
}

export function getSpaceServers(): McpServer[] {
  return loadMcpServers();
}

export function isPresetOptional(url: string): boolean {
  return OPTIONAL_URLS.has(url);
}

export function isPresetDefault(url: string): boolean {
  return DEFAULT_URLS.has(url);
}

export function metaForServer(server: McpServer): {
  title: string;
  description: string;
  isDefault: boolean;
  isOptionalPack: boolean;
  isByo: boolean;
} {
  const preset = PRESET_BY_URL.get(server.url);
  return {
    title: preset?.title ?? server.name,
    description: preset?.description ?? 'Custom Bring-Your-Own Streamable HTTP MCP endpoint.',
    isDefault: DEFAULT_URLS.has(server.url),
    isOptionalPack: OPTIONAL_URLS.has(server.url),
    isByo: !DEFAULT_URLS.has(server.url) && !OPTIONAL_URLS.has(server.url),
  };
}

/** Run live JSON-RPC `initialize` + `tools/list` health probe with a clean timeout. */
export async function probeSpaceServer(
  server: Pick<McpServer, 'url' | 'name'>,
  refresh = false,
  timeoutMs = 10_000,
): Promise<McpStatus> {
  const timer = new Promise<McpStatus>((resolve) => {
    setTimeout(() => {
      resolve({
        state: 'error',
        tools: [],
        error: `Timed out after ${Math.round(timeoutMs / 1000)}s`,
      });
    }, timeoutMs);
  });
  return Promise.race([mcpStatus(server, refresh), timer]);
}

export function toggleSpaceServer(url: string, enabled: boolean): McpServer[] {
  const preset = PRESET_BY_URL.get(url);
  if (preset) {
    return togglePublicMcpPreset(preset, enabled);
  }
  setMcpEnabled(url, enabled);
  return loadMcpServers();
}

/**
 * Probe a BYO Streamable HTTP MCP server (`https://...` or `http://localhost:...`) with
 * `initialize` + `tools/list`, and save it with `policy: 'reads'` (non-read-only tools require
 * interactive Approve / Deny confirmation via `onApprove`).
 */
export async function probeAndAddByoServer(
  rawUrl: string,
  customName?: string,
): Promise<{ server: McpServer; tools: McpTool[]; ms: number; proxied?: boolean }> {
  const href = cleanUrl(rawUrl);
  const existing = loadMcpServers();
  if (existing.some((s) => s.url === href)) {
    throw new Error('That MCP server is already connected.');
  }
  const probeName =
    (customName || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_')
      .slice(0, 24) || 'custom';

  const t0 = performance.now();
  const status = await probeSpaceServer({ url: href, name: probeName }, true, 12_000);
  if (status.state !== 'ready') {
    throw new Error(status.error || 'Could not reach MCP server (check CORS or endpoint URL).');
  }
  const saved = addMcpServer(href, { name: customName, policy: 'reads' });
  // Ensure the server is enabled immediately after passing probe
  const updated = loadMcpServers().map((s) => (s.url === saved.url ? { ...s, enabled: true } : s));
  saveMcpServers(updated);
  // Warm tool list under the final normalized server name
  const tools = await listTools(saved, false).catch(() => status.tools);
  return {
    server: updated.find((s) => s.url === saved.url) ?? saved,
    tools,
    ms: Math.round(performance.now() - t0),
    proxied: status.proxied,
  };
}

export function removeSpaceByoServer(url: string): McpServer[] {
  removeMcpServer(url);
  return loadMcpServers();
}

export async function resolveMcpToolsForTurn(question: string): Promise<Offered | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }
  try {
    return await toolsFor(question);
  } catch {
    return null;
  }
}

export { mcpExecutor, tiersOf, type McpServer, type McpStatus, type McpTool, type Offered };
