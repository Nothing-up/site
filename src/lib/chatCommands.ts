// Deterministic local slash commands & transcript export helpers for the Ned Kelly 100M chat terminal.
// Commands execute immediately without spending tokens or letting a 100M model hallucinate tool lists.

import { loadPrefs, permOf, type McpServer, type McpStatus } from '@/lib/mcp';
import { BUILTIN_BROWSER_TOOLS } from '@/components/chat/ToolsInspectorPopover';
import type { Say } from '@/lib/chatConsoleModel';

export interface SlashCommandDef {
  command: string;
  aliases?: readonly string[];
  description: string;
}

export const SLASH_COMMANDS: readonly SlashCommandDef[] = [
  { command: '/tools', description: 'List every active browser tool and connected MCP server' },
  { command: '/mcp', description: 'Open the inline Tools & MCP server manager' },
  { command: '/xray', description: 'Toggle the Glass Box live WebGPU & wire telemetry panel' },
  { command: '/new', aliases: ['/clear'], description: 'Start a fresh conversation' },
  { command: '/help', description: 'Show terminal commands and keyboard shortcuts' },
] as const;

export function matchingSlashCommands(draft: string): SlashCommandDef[] {
  const trimmed = draft.trimStart();
  if (!trimmed.startsWith('/') || /\s/.test(trimmed)) return [];
  const q = trimmed.toLowerCase();
  return SLASH_COMMANDS.filter(
    (c) => c.command.startsWith(q) || (c.aliases ?? []).some((a) => a.startsWith(q)),
  );
}

export type ParsedSlashCommand =
  | { kind: 'tools' }
  | { kind: 'mcp' }
  | { kind: 'xray' }
  | { kind: 'new' }
  | { kind: 'help' };

export function parseSlashCommand(input: string): ParsedSlashCommand | null {
  const cmd = input.trim().toLowerCase();
  if (cmd === '/tools') return { kind: 'tools' };
  if (cmd === '/mcp') return { kind: 'mcp' };
  if (cmd === '/xray') return { kind: 'xray' };
  if (cmd === '/new' || cmd === '/clear') return { kind: 'new' };
  if (cmd === '/help') return { kind: 'help' };
  return null;
}

/** Deterministic Markdown inventory of every tool currently wired to Ned Kelly 100M. */
export function buildToolsReportMarkdown(opts: {
  toolsOn: boolean;
  mcpServers: McpServer[];
  mcpStatuses: Record<string, McpStatus>;
}): string {
  const { toolsOn, mcpServers, mcpStatuses } = opts;
  const lines: string[] = [];
  if (!toolsOn) {
    lines.push('**Tools are currently switched off.** Switch them on in the `Tools` tray below to let Ned Kelly 100M call browser and MCP tools.');
    return lines.join('\n');
  }

  lines.push(`### Built-in Browser Tools (${BUILTIN_BROWSER_TOOLS.length})`);
  for (const t of BUILTIN_BROWSER_TOOLS) {
    lines.push(`- \`${t.name}\` — ${t.description}`);
  }

  const enabled = mcpServers.filter((s) => s.enabled);
  const topK = loadPrefs().topK;
  lines.push('');
  lines.push(`### Connected MCP Servers (${enabled.length} enabled)`);
  if (!enabled.length) {
    lines.push('- None enabled right now. Click **Tools** below or run `/mcp` to toggle open public MCP servers.');
  } else {
    for (const s of enabled) {
      const st = mcpStatuses[s.url];
      if (!st || st.state === 'loading') {
        lines.push(`- **${s.name}** — connecting…`);
      } else if (st.state === 'ready') {
        const offered = st.tools.filter((t) => permOf(s, t.tool, t.readOnly) !== 'off');
        const preview = offered.slice(0, 6).map((t) => `\`${s.name}.${t.tool}\``).join(', ');
        const more = offered.length > 6 ? ` +${offered.length - 6} more` : '';
        lines.push(`- **${s.name}** (${offered.length} tool${offered.length === 1 ? '' : 's'}${st.ms != null ? ` · ${st.ms}ms` : ''}): ${preview || 'none enabled'}${more}`);
      } else if (st.state === 'signin') {
        lines.push(`- **${s.name}** — needs sign-in in [Settings › MCP](/settings/mcp)`);
      } else {
        lines.push(`- **${s.name}** — offline (${st.error || 'unreachable'})`);
      }
    }
  }
  if (topK > 0) {
    lines.push('');
    lines.push(`*Up to the ${topK} most relevant MCP tools are sent alongside the ${BUILTIN_BROWSER_TOOLS.length} browser tools on each turn to fit Ned Kelly 100M’s 4K context window.*`);
  }
  return lines.join('\n');
}

export function buildHelpMarkdown(): string {
  return [
    '### Ned Kelly 100M Console Commands',
    '- `/tools` — inspect every active browser tool and connected MCP server',
    '- `/mcp` — open the inline MCP server toggle tray',
    '- `/xray` — toggle the Glass Box live WebGPU & wire telemetry panel',
    '- `/new` or `/clear` — start a fresh conversation',
    '- `/help` — show this reference',
    '',
    '### Keyboard Shortcuts',
    '- `⌘J` / `Ctrl+J` — open or close the chat console',
    '- `Enter` — send message · `Shift+Enter` — new line',
    '- `↑` / `↓` — recall previous questions in this thread',
    '- `Esc` — stop generating, close the tools tray, or close the console',
  ].join('\n');
}

/** Export the current conversation as clean Markdown (including tool calls and optional reasoning). */
export function formatThreadMarkdown(says: readonly Say[], title?: string): string {
  const out: string[] = [];
  if (title?.trim()) out.push(`# ${title.trim()}`, '');
  for (const s of says) {
    const who = s.role === 'you' ? 'User' : (s.model || 'Ned Kelly 100M');
    out.push(`## ${who}`, '');
    if (s.meta?.tool_calls?.length) {
      for (const tc of s.meta.tool_calls) {
        out.push(`> Tool \`${tc.name}\`(${JSON.stringify(tc.arguments ?? {})})`);
      }
      out.push('');
    }
    if (s.text) out.push(s.text.trim(), '');
  }
  return out.join('\n').trim() + '\n';
}

const PROVENANCE_LABEL: Record<string, string> = {
  tool: 'Verified by live MCP receipt',
  local_tool: 'Verified offline on your device',
  abstained: 'Abstained cleanly · 0 tools invoked',
  weights_only: '103M weights only · unverified',
};

/** Format a single assistant reply as a crisp, shareable Markdown receipt trace. */
export function formatVerifiedReceiptMarkdown(say: Say, question?: string): string {
  const out: string[] = ['### Ned Kelly 100M — Verified Receipt', ''];
  if (question?.trim()) {
    out.push(`**Question:** ${question.trim()}`, '');
  }
  const calls = say.meta?.tool_calls ?? [];
  if (calls.length > 0) {
    out.push('**Tool Receipts:**');
    for (const tc of calls) {
      const args = JSON.stringify(tc.arguments ?? {});
      const latency = tc.receipt?.duration_ms != null ? `${tc.receipt.duration_ms}ms` : '—';
      const sha = tc.receipt?.sha256 ? `\`${tc.receipt.sha256.slice(0, 12)}\`` : '—';
      out.push(`- \`${tc.name}\`(${args}) · ${latency} · sha256 ${sha}`);
    }
    out.push('');
  }
  if (say.text?.trim()) {
    out.push(`**Answer:** ${say.text.trim()}`, '');
  }
  const metaParts: string[] = [];
  if (say.meta?.provenance) metaParts.push(PROVENANCE_LABEL[say.meta.provenance] || say.meta.provenance);
  if (say.meta?.backend) metaParts.push(say.meta.backend === 'webgpu' ? 'WebGPU' : 'CPU');
  if (say.meta?.tok_s != null) metaParts.push(`${say.meta.tok_s} tok/s`);
  if (say.meta?.grammar_locked) metaParts.push('grammar-locked');
  if (metaParts.length > 0) {
    out.push(`*${metaParts.join(' · ')}*`);
  }
  return out.join('\n').trim() + '\n';
}
