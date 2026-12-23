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

    expect(json.version).toBe(1);
    expect(json.topK).toBe(8);
    expect(json.servers).toHaveLength(OPEN_PUBLIC_MCP_SERVERS.length);
    expect(json.servers.map((s) => s.url)).toEqual(OPEN_PUBLIC_MCP_SERVERS.map((s) => s.url));
    expect(json.servers.map((s) => s.name)).toEqual(OPEN_PUBLIC_MCP_SERVERS.map((s) => s.name));
    expect(json.defaultEnabled).toEqual(DEFAULT_PUBLIC_MCP_SERVERS.map((s) => s.name));
  });

  it('seeds the 4 default MCP servers once on first visit and respects explicit removal afterwards', () => {
    const first = ensureDefaultMcpServers();
    expect(first.seeded).toBe(true);
    expect(first.servers.map((s) => s.name)).toEqual(['context7', 'deepwiki', 'coingecko', 'huggingface']);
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
    expect(parseSlashCommand('/clear')).toEqual({ kind: 'new' });
    expect(parseSlashCommand('/new')).toEqual({ kind: 'new' });
    expect(parseSlashCommand('/help')).toEqual({ kind: 'help' });
    expect(parseSlashCommand('hello world')).toBeNull();

    expect(matchingSlashCommands('/')).toHaveLength(4);
    expect(matchingSlashCommands('/t').map((c) => c.command)).toEqual(['/tools']);
    expect(matchingSlashCommands('/cl').map((c) => c.command)).toEqual(['/new']);
    expect(matchingSlashCommands('/tools extra')).toEqual([]);
  });

  it('builds deterministic tools report and Markdown export', () => {
    const md = buildToolsReportMarkdown({
      toolsOn: true,
      mcpServers: [
        { url: 'https://mcp.api.coingecko.com/mcp', name: 'coingecko', enabled: true, policy: 'reads', perms: {} },
      ],
      mcpStatuses: {
        'https://mcp.api.coingecko.com/mcp': {
          state: 'ready',
          ms: 120,
          tools: [
            {
              server: 'coingecko',
              url: 'https://mcp.api.coingecko.com/mcp',
              tool: 'get_coin_price',
              description: 'Spot price',
              inputSchema: {},
              readOnly: true,
              destructive: false,
              schema: { type: 'function', function: { name: 'coingecko.get_coin_price', description: '', parameters: {} } },
            },
          ],
        },
      },
    });
    expect(md).toContain('browser.read_page');
    expect(md).toContain('coingecko.get_coin_price');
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
