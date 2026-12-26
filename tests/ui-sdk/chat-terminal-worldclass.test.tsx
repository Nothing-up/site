import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_PUBLIC_MCP_SERVERS,
  MCP_DEFAULTS_SEEDED_KEY,
  OPEN_PUBLIC_MCP_SERVERS,
  ensureDefaultMcpServers,
  loadMcpServers,
  saveMcpServers,
  togglePublicMcpPreset,
} from '@/lib/mcp';
import {
  buildHelpMarkdown,
  buildToolsReportMarkdown,
  formatThreadMarkdown,
  matchingSlashCommands,
  parseSlashCommand,
} from '@/lib/chatCommands';

describe('Default MCP server manifest & auto-seeding (site + HF Space parity)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('keeps public/models/100m/default-mcp-servers.json in exact 1:1 parity with OPEN_PUBLIC_MCP_SERVERS', () => {
    const manifestPath = path.resolve(process.cwd(), 'public/models/100m/default-mcp-servers.json');
    const json = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      version: number;
      topK: number;
      defaultEnabled: string[];
      servers: Array<{ name: string; title: string; url: string; defaultEnabled: boolean; category: string }>;
    };

    expect(json.version).toBe(2);
    expect(json.topK).toBe(4);
    expect(json.servers).toHaveLength(OPEN_PUBLIC_MCP_SERVERS.length);
    expect(json.servers.map((s) => s.url)).toEqual(OPEN_PUBLIC_MCP_SERVERS.map((s) => s.url));
    expect(json.servers.map((s) => s.name)).toEqual(OPEN_PUBLIC_MCP_SERVERS.map((s) => s.name));
    expect(json.defaultEnabled).toEqual(DEFAULT_PUBLIC_MCP_SERVERS.map((s) => s.name));
    expect(json.servers.some((s) => s.name === 'coingecko')).toBe(false);
  });

  it('seeds the 4 default LLM-enthusiast MCP servers once on first visit and respects explicit removal afterwards', () => {
    const first = ensureDefaultMcpServers();
    expect(first.seeded).toBe(true);
    expect(first.servers.map((s) => s.name)).toEqual(['nothingup', 'arxiv', 'huggingface', 'deepwiki']);
    expect(first.servers.every((s) => s.enabled && s.policy === 'reads')).toBe(true);
    expect(localStorage.getItem(MCP_DEFAULTS_SEEDED_KEY)).toBe('1');

    // Second call is a no-op
    const second = ensureDefaultMcpServers();
    expect(second.seeded).toBe(false);
    expect(second.servers).toHaveLength(4);

    // Explicit user removal stays empty
    saveMcpServers([]);
    const third = ensureDefaultMcpServers();
    expect(third.seeded).toBe(false);
    expect(loadMcpServers()).toHaveLength(0);
  });

  it('migrates untouched v1 defaults smoothly without touching custom user servers', () => {
    saveMcpServers([
      { url: 'https://mcp.context7.com/mcp', name: 'context7', enabled: true, policy: 'reads', perms: {} },
      { url: 'https://mcp.deepwiki.com/mcp', name: 'deepwiki', enabled: true, policy: 'reads', perms: {} },
      { url: 'https://mcp.api.coingecko.com/mcp', name: 'coingecko', enabled: true, policy: 'reads', perms: {} },
      { url: 'https://huggingface.co/mcp', name: 'huggingface', enabled: true, policy: 'reads', perms: {} },
    ]);
    const migrated = ensureDefaultMcpServers();
    expect(migrated.seeded).toBe(true);
    const byName = new Map(migrated.servers.map((s) => [s.name, s]));
    expect(byName.has('coingecko')).toBe(false);
    expect(byName.get('nothingup')?.enabled).toBe(true);
    expect(byName.get('arxiv')?.enabled).toBe(true);
    expect(byName.get('deepwiki')?.enabled).toBe(true);
    expect(byName.get('huggingface')?.enabled).toBe(true);
    expect(byName.get('context7')?.enabled).toBe(false);

    // Legacy 8-server built-in pack (cloudflare/mslearn/astro/firecrawl enabled from pre-v2)
    // is cleanly trimmed back to the 4 LLM Research defaults on v3 migration
    localStorage.removeItem(MCP_DEFAULTS_SEEDED_KEY);
    saveMcpServers([
      { url: 'https://mcp.deepwiki.com/mcp', name: 'deepwiki', enabled: true, policy: 'reads', perms: {} },
      { url: 'https://huggingface.co/mcp', name: 'huggingface', enabled: true, policy: 'reads', perms: {} },
      { url: 'https://nothingup.org/api/mcp/nothingup', name: 'nothingup', enabled: true, policy: 'reads', perms: {} },
      { url: 'https://nothingup.org/api/mcp/arxiv', name: 'arxiv', enabled: true, policy: 'reads', perms: {} },
      { url: 'https://docs.mcp.cloudflare.com/mcp', name: 'cloudflare', enabled: true, policy: 'reads', perms: {} },
      { url: 'https://learn.microsoft.com/api/mcp', name: 'mslearn', enabled: true, policy: 'reads', perms: {} },
      { url: 'https://mcp.docs.astro.build/mcp', name: 'astro', enabled: true, policy: 'reads', perms: {} },
      { url: 'https://mcp.firecrawl.dev/v2/mcp', name: 'firecrawl', enabled: true, policy: 'reads', perms: {} },
    ]);
    const migrated8 = ensureDefaultMcpServers();
    expect(migrated8.servers.filter((s) => s.enabled).map((s) => s.name).sort()).toEqual([
      'arxiv',
      'deepwiki',
      'huggingface',
      'nothingup',
    ]);

    // Custom user servers are preserved untouched during migration
    localStorage.removeItem(MCP_DEFAULTS_SEEDED_KEY);
    saveMcpServers([
      { url: 'https://mcp.context7.com/mcp', name: 'context7', enabled: true, policy: 'reads', perms: {} },
      { url: 'https://custom.example.org/mcp', name: 'mycustom', enabled: true, policy: 'reads', perms: {} },
    ]);
    const migratedCustom = ensureDefaultMcpServers();
    const customMap = new Map(migratedCustom.servers.map((s) => [s.name, s]));
    expect(customMap.get('mycustom')?.enabled).toBe(true);
    expect(customMap.get('context7')?.enabled).toBe(true);
  });

  it('toggles open public MCP presets cleanly on and off by URL', () => {
    saveMcpServers([]);
    const astro = OPEN_PUBLIC_MCP_SERVERS.find((s) => s.name === 'astro')!;
    const afterOn = togglePublicMcpPreset(astro, true);
    expect(afterOn.some((s) => s.name === 'astro' && s.enabled)).toBe(true);

    const afterOff = togglePublicMcpPreset(astro, false);
    expect(afterOff.some((s) => s.name === 'astro' && !s.enabled)).toBe(true);
  });
});

describe('Chat console slash commands & Markdown transcript export', () => {
  it('parses and filters slash commands cleanly', () => {
    expect(parseSlashCommand('/tools')).toEqual({ kind: 'tools' });
    expect(parseSlashCommand('  /MCP ')).toEqual({ kind: 'mcp' });
    expect(parseSlashCommand('/xray')).toEqual({ kind: 'xray' });
    expect(parseSlashCommand('/clear')).toEqual({ kind: 'new' });
    expect(parseSlashCommand('/new')).toEqual({ kind: 'new' });
    expect(parseSlashCommand('/help')).toEqual({ kind: 'help' });
    expect(parseSlashCommand('hello world')).toBeNull();

    expect(matchingSlashCommands('/')).toHaveLength(5);
    expect(matchingSlashCommands('/t').map((c) => c.command)).toEqual(['/tools']);
    expect(matchingSlashCommands('/cl').map((c) => c.command)).toEqual(['/new']);
    expect(matchingSlashCommands('/tools extra')).toEqual([]);
  });

  it('builds deterministic tools report and Markdown export', () => {
    const md = buildToolsReportMarkdown({
      toolsOn: true,
      mcpServers: [
        { url: 'https://nothingup.org/api/mcp/nothingup', name: 'nothingup', enabled: true, policy: 'reads', perms: {} },
      ],
      mcpStatuses: {
        'https://nothingup.org/api/mcp/nothingup': {
          state: 'ready',
          ms: 120,
          tools: [
            {
              server: 'nothingup',
              url: 'https://nothingup.org/api/mcp/nothingup',
              tool: 'search_models',
              description: 'Search leaderboard models',
              inputSchema: {},
              readOnly: true,
              destructive: false,
              schema: { type: 'function', function: { name: 'nothingup.search_models', description: '', parameters: {} } },
            },
          ],
        },
      },
    });
    expect(md).not.toContain('browser.read_page');
    expect(md).toContain('js.eval');
    expect(md).toContain('browser.time');
    expect(md).toContain('nothingup.search_models');
    expect(md).toContain('120ms');

    expect(buildHelpMarkdown()).toContain('/tools');
    expect(buildHelpMarkdown()).toContain('⌘J');

    const exported = formatThreadMarkdown(
      [
        { role: 'you', text: 'Compute 2 + 2' },
        {
          role: 'thorp',
          text: '4',
          model: 'Ned Kelly 100M',
          meta: { tool_calls: [{ round: 1, name: 'browser.js', arguments: { code: '2+2' }, result: { text: '4' } }] },
        },
      ],
      'Quick Math',
    );
    expect(exported).toContain('# Quick Math');
    expect(exported).toContain('> Tool `browser.js`({"code":"2+2"})');
    expect(exported).toContain('## Ned Kelly 100M');
  });
});
