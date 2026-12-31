// Bottom composer bar for the Ned Kelly chat console:
// editing indicator, slash-command autocomplete menu, textarea input, Send/Stop buttons,
// and quick capability toggle pills (Thinking, Tools inspector popover, Manage Tools, /tools).

import type { KeyboardEvent, RefObject } from 'react';
import { Textarea } from '@ui-sdk/react/textarea';
import { PopoverTrigger } from '@ui-sdk/react/popover';
import { Tip } from '@/components/ui/tooltip';
import { ToolsInspectorPopover } from './ToolsInspectorPopover';
import type { SlashCommandDef } from '@/lib/chatCommands';
import type { McpServer, McpStatus } from '@/lib/mcp';

export interface ChatComposerBarProps {
  modelName: string;
  fieldRef: RefObject<HTMLTextAreaElement | null>;
  input: string;
  onInputChange: (v: string) => void;
  onComposerKey: (e: KeyboardEvent<HTMLTextAreaElement>) => void;
  hasChosen: boolean;
  busy: boolean;
  editing: number | null;
  onCancelEdit: () => void;
  onSubmit: (raw?: string, cut?: number) => void;
  onStop: () => void;
  slashMatches: SlashCommandDef[];
  slashIdx: number;
  setSlashIdx: (idx: number) => void;
  thinkingToggle: boolean;
  think: boolean;
  setThink: (fn: (v: boolean) => boolean) => void;
  toolsTrayOpen: boolean;
  setToolsTrayOpen: (open: boolean) => void;
  toolsOk: boolean;
  useTools: boolean;
  setUseTools: (v: boolean) => void;
  mcpServers: McpServer[];
  mcpStatuses: Record<string, McpStatus>;
  refreshMcp: (refresh?: boolean) => void;
  totalToolCount: number;
  activeMcpToolCount: number;
}

export function ChatComposerBar({
  modelName,
  fieldRef,
  input,
  onInputChange,
  onComposerKey,
  hasChosen,
  busy,
  editing,
  onCancelEdit,
  onSubmit,
  onStop,
  slashMatches,
  slashIdx,
  setSlashIdx,
  thinkingToggle,
  think,
  setThink,
  toolsTrayOpen,
  setToolsTrayOpen,
  toolsOk,
  useTools,
  setUseTools,
  mcpServers,
  mcpStatuses,
  refreshMcp,
  totalToolCount,
  activeMcpToolCount,
}: ChatComposerBarProps) {
  return (
    <>
      {editing != null ? (
        <div className="consoleediting">
          editing your question: sending replaces it and everything after it
          <button type="button" className="consolbtn" onClick={onCancelEdit}>cancel</button>
        </div>
      ) : null}

      <div className="consolecomposer">
        {slashMatches.length > 0 ? (
          <div className="consoleslashmenu" role="listbox" aria-label="Console commands">
            {slashMatches.map((item, idx) => (
              <button
                key={item.command}
                type="button"
                className="consoleslashitem"
                data-highlighted={idx === slashIdx ? '' : undefined}
                onMouseEnter={() => setSlashIdx(idx)}
                onClick={() => onSubmit(item.command)}
              >
                <code>{item.command}</code>
                <span>{item.description}</span>
              </button>
            ))}
          </div>
        ) : null}
        <form className="consoleinput" onSubmit={(e) => { e.preventDefault(); onSubmit(undefined, editing ?? undefined); }}>
          <Textarea
            ref={fieldRef}
            rows={1}
            autoResize
            submitShortcut="enter"
            value={input}
            onValueChange={onInputChange}
            onKeyDown={onComposerKey}
            placeholder={hasChosen ? `Ask ${modelName}… or type /tools` : 'Loading Ned Kelly…'}
            aria-label="your question"
            title="Enter sends · Shift+Enter for a new line · /tools lists connected tools · ↑ recalls last question · Esc stops"
            disabled={!hasChosen}
          />
          {busy ? (
            <Tip label="Stop this answer (Esc)">
              <button type="button" className="consolbtn primary" onClick={onStop}>Stop</button>
            </Tip>
          ) : (
            <button type="submit" className="consolbtn primary" disabled={busy || !input.trim() || !hasChosen}>Send</button>
          )}
        </form>
        <div className="consolepills" role="group" aria-label="Quick controls">
          {thinkingToggle ? (
            <button
              type="button"
              className={`consolechip${think ? ' on' : ''}`}
              aria-pressed={think}
              onClick={() => setThink((v) => !v)}
              title="Toggle reasoning mode before answering"
            >
              Thinking: {think ? 'On' : 'Off'}
            </button>
          ) : null}
          <ToolsInspectorPopover
            open={toolsTrayOpen}
            onOpenChange={setToolsTrayOpen}
            toolsOk={toolsOk}
            useTools={useTools}
            setUseTools={setUseTools}
            mcpServers={mcpServers}
            mcpStatuses={mcpStatuses}
            onRefreshMcp={refreshMcp}
            onTryPrompt={(p) => onSubmit(p)}
            onRunToolsCommand={() => onSubmit('/tools')}
          >
            <PopoverTrigger
              data-tools-trigger=""
              className={`consolechip${toolsOk && useTools ? ' on' : ''}${toolsTrayOpen ? ' is-open' : ''}`}
              disabled={!toolsOk}
              title={toolsOk ? 'Inspect active browser tools and external connections' : 'Tools are unavailable'}
            >
              {toolsOk && useTools ? `Tools · ${totalToolCount}` : 'Tools: Off'}
              <span aria-hidden="true" className="consolechip-caret">{toolsTrayOpen ? '▴' : '▾'}</span>
            </PopoverTrigger>
            {toolsOk && useTools && mcpServers.some((s) => s.enabled) ? (
              <PopoverTrigger
                data-tools-trigger=""
                className="consolechip"
                title="Toggle external tool servers"
              >
                MCP · {mcpServers.filter((s) => s.enabled).length}
                {activeMcpToolCount > 0 ? ` (${activeMcpToolCount})` : ''}
              </PopoverTrigger>
            ) : null}
          </ToolsInspectorPopover>
          {toolsOk ? (
            <a
              href="/settings/mcp"
              className="consolechip-link consolechip-desktop-only"
              title="Manage external tool servers in Settings"
            >Manage tools ↗</a>
          ) : null}
          <button
            type="button"
            className="consolechip-link consolechip-help consolechip-desktop-only"
            onClick={() => onSubmit('/tools')}
            title="Show active tools and commands (/tools)"
          >/tools</button>
        </div>
      </div>
    </>
  );
}
