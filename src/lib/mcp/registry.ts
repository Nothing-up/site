// Finding servers: the official MCP Registry (registry.modelcontextprotocol.io), which lets web pages read it. Only
// servers with a Streamable HTTP address are shown, since that is the one a browser can reach.

export interface RegistryEntry {
  id: string;
  title: string;
  description: string;
  url: string;
  /** The registry says the address takes an Authorization header: an API key, or a sign-in. */
  wantsKey: boolean;
  website?: string;
}

const BASE = 'https://registry.modelcontextprotocol.io/v0/servers';

type Raw = { server: { name: string; title?: string; description?: string; websiteUrl?: string; remotes?: { type: string; url: string; headers?: { name: string }[] }[] } };

export async function searchRegistry(query: string, cursor?: string, signal?: AbortSignal): Promise<{ entries: RegistryEntry[]; next?: string }> {
  const u = new URL(BASE);
  u.searchParams.set('version', 'latest');
  u.searchParams.set('limit', '60');
  if (query.trim()) u.searchParams.set('search', query.trim());
  if (cursor) u.searchParams.set('cursor', cursor);
  const r = await fetch(u.href, { signal });
  if (!r.ok) throw new Error(`the MCP Registry answered HTTP ${r.status}`);
  const d = (await r.json()) as { servers?: Raw[]; metadata?: { nextCursor?: string } };
  const entries: RegistryEntry[] = [];
  for (const { server: s } of d.servers || []) {
    const remote = (s.remotes || []).find((x) => x.type === 'streamable-http' && /^https:/.test(x.url) && !/\{/.test(x.url));
    if (!remote) continue;
    entries.push({
      id: s.name,
      title: s.title || s.name.split('/').pop() || s.name,
      description: (s.description || '').trim(),
      url: remote.url,
      wantsKey: (remote.headers || []).some((h) => /authorization|api[-_]?key/i.test(h.name)),
      website: s.websiteUrl,
    });
  }
  return { entries, next: d.metadata?.nextCursor };
}
