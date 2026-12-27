import { useState, type ReactNode } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Link2,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { FlagshipMeta } from '@/lib/flagship/chat';
import type { ToolCall } from '@/components/ToolCard';
import { safeExternalHref, shortReceiptHash } from '../lib/spaceConfig';

export interface ActiveToolProgress {
  round: number;
  name: string;
  arguments: Record<string, unknown>;
  tier?: string;
}

export interface SpaceTurn {
  id: string;
  question: string;
  answer: string;
  reasoning: string;
  toolCalls: ToolCall[];
  runningTools: ActiveToolProgress[];
  prefill?: { done: number; total: number };
  streaming: boolean;
  meta?: FlagshipMeta;
  error?: string;
  aborted?: boolean;
}

interface TurnCardProps {
  turn: SpaceTurn;
  onInspectRawWire: (turn: SpaceTurn) => void;
  onCopyShareLink: (turn: SpaceTurn) => void;
}

const LOCAL_TOOLS = new Set(['js.eval', 'browser.js', 'browser.time']);

function renderInlineFormatting(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const tokenRe = /(`[^`]+`|\*\*[^*]+\*\*|https?:\/\/[^\s)<>]+)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > last) {
      parts.push(text.slice(last, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(<code key={key++}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else {
      const href = safeExternalHref(token);
      parts.push(
        <a key={key++} href={href} target="_blank" rel="noopener noreferrer">
          {token}
        </a>,
      );
    }
    last = match.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function SafeAnswerText({ text }: { text: string }) {
  if (!text.trim()) return null;
  const segments = text.split(/(```[\s\S]*?```)/g);
  return (
    <div className="nk-answer-body">
      {segments.map((seg, i) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3).replace(/^[a-z0-9_-]+\n/i, '');
          return (
            <pre key={i}>
              <code>{inner}</code>
            </pre>
          );
        }
        const paras = seg.split(/\n{2,}/).filter((p) => p.trim().length > 0);
        return paras.map((p, j) => (
          <p key={`${i}-${j}`} style={{ whiteSpace: 'pre-wrap' }}>
            {renderInlineFormatting(p)}
          </p>
        ));
      })}
    </div>
  );
}

function ProvenanceBadge({ meta }: { meta?: FlagshipMeta }) {
  if (!meta?.provenance) return null;
  switch (meta.provenance) {
    case 'tool':
      return <span className="nk-badge nk-badge-cyan">Live MCP Tool</span>;
    case 'local_tool':
      return <span className="nk-badge nk-badge-emerald">Offline Local Tool</span>;
    case 'abstained':
      return <span className="nk-badge nk-badge-emerald">Zero Tools Called · Clean Abstention ✓</span>;
    default:
      return <span className="nk-badge nk-badge-brass">Weights Only</span>;
  }
}

function formatToolOutputForDisplay(result?: Record<string, unknown>): string {
  if (!result) return '';
  if (typeof result.output === 'string') {
    const trimmed = result.output.trim();
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (parsed !== null && typeof parsed === 'object') {
        return JSON.stringify(parsed, null, 2);
      }
    } catch {
      // Plain text output — fall through to clean string or object display
    }
    if (Object.keys(result).every((k) => k === 'output' || k === 'server')) {
      return trimmed;
    }
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(result)) {
    if (k === 'server') continue;
    clean[k] = v;
  }
  return JSON.stringify(clean, null, 2);
}

function ToolReceiptCard({
  name,
  args,
  result,
  durationMs,
  sha256,
  grammarLocked,
  running,
}: {
  name: string;
  args: Record<string, unknown>;
  result?: Record<string, unknown>;
  durationMs?: number;
  sha256?: string;
  grammarLocked?: boolean;
  running: boolean;
}) {
  const serializedResult = formatToolOutputForDisplay(result);
  const [showOut, setShowOut] = useState(
    () => !running && Boolean(result) && serializedResult.length <= 900,
  );
  const isLocal = LOCAL_TOOLS.has(name);
  const isErr = Boolean(result && 'error' in result);

  return (
    <div className={`nk-tool-receipt${isErr ? ' error' : ''}`}>
      <div className="nk-tool-head">
        <div className="nk-tool-name">
          {running ? <Loader2 size={13} className="nk-spin" /> : <Wrench size={13} />}
          <span>{name}</span>
          <span className={`nk-badge ${isLocal ? 'nk-badge-emerald' : 'nk-badge-cyan'}`}>
            {isLocal ? 'Offline Browser' : 'Live MCP'}
          </span>
          {grammarLocked && <span className="nk-badge nk-badge-brass">Grammar-Locked ✓</span>}
        </div>
        <div className="nk-telemetry-right">
          {!running && durationMs !== undefined && (
            <span className="nk-mono nk-muted" style={{ fontSize: 11 }}>
              {durationMs} ms
            </span>
          )}
          {!running && sha256 && (
            <span
              className="nk-badge nk-badge-emerald"
              title={`Full receipt SHA-256: ${sha256}`}
            >
              <ShieldCheck size={11} />
              {shortReceiptHash(sha256)}
            </span>
          )}
          {running && <span className="nk-badge nk-badge-cyan">Executing…</span>}
        </div>
      </div>

      <pre className="nk-json-pre">{JSON.stringify(args ?? {}, null, 2)}</pre>

      {!running && result && (
        <div>
          <button
            type="button"
            className="nk-btn nk-btn-sm"
            onClick={() => setShowOut((v) => !v)}
          >
            {showOut ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            {showOut ? 'Hide raw tool output' : 'Show raw tool output'}
          </button>
          {showOut && (
            <pre className="nk-json-pre" style={{ marginTop: 6 }}>
              {serializedResult}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

export function TurnCard({ turn, onInspectRawWire, onCopyShareLink }: TurnCardProps) {
  const [thinkOpen, setThinkOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const showThinkExpanded = turn.streaming ? true : thinkOpen;
  const thinkCount = turn.meta?.reasoning_tokens ?? (turn.reasoning ? Math.max(1, turn.reasoning.trim().split(/\s+/).length) : 0);

  const handleCopyLink = () => {
    onCopyShareLink(turn);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1600);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="nk-user-bubble">{turn.question}</div>

      <article className="nk-turn-card" data-turn-id={turn.id}>
        <div className="nk-turn-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
            <span className="nk-kicker" style={{ margin: 0 }}>
              Ned Kelly 100M
            </span>
            {turn.streaming && (
              <span className="nk-badge nk-badge-brass">
                <Loader2 size={11} className="nk-spin" />
                {turn.prefill && turn.prefill.total > 0
                  ? `Prefilling ${turn.prefill.done}/${turn.prefill.total} tok…`
                  : 'Streaming…'}
              </span>
            )}
            {turn.aborted && !turn.streaming && (
              <span className="nk-badge nk-badge-warn">Stopped</span>
            )}
          </div>
          {turn.meta?.backend && (
            <span className={`nk-badge ${turn.meta.backend === 'webgpu' ? 'nk-badge-emerald' : 'nk-badge-warn'}`}>
              {turn.meta.backend === 'webgpu' ? 'WebGPU' : 'CPU Mode'}
            </span>
          )}
        </div>

        {(turn.reasoning || (turn.streaming && !turn.answer && turn.toolCalls.length === 0)) && (
          <div className="nk-think-box">
            <button
              type="button"
              className="nk-think-toggle"
              onClick={() => setThinkOpen((v) => !v)}
              aria-expanded={showThinkExpanded}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                {showThinkExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                <Sparkles size={12} />
                {`<think> · ${thinkCount} think ${thinkCount === 1 ? 'token' : 'tokens'}`}
              </span>
              <span className="nk-muted">{showThinkExpanded ? 'collapse' : 'expand'}</span>
            </button>
            {showThinkExpanded && (
              <div className="nk-think-body">
                {turn.reasoning || 'Thinking inside bounded budget…'}
              </div>
            )}
          </div>
        )}

        {turn.toolCalls.map((call, idx) => (
          <ToolReceiptCard
            key={`${call.name}-${idx}`}
            name={call.name}
            args={call.arguments}
            result={call.result}
            durationMs={call.receipt?.duration_ms}
            sha256={call.receipt?.sha256}
            grammarLocked={turn.meta?.grammar_locked}
            running={false}
          />
        ))}

        {turn.runningTools.map((rt, idx) => (
          <ToolReceiptCard
            key={`run-${rt.name}-${idx}`}
            name={rt.name}
            args={rt.arguments}
            grammarLocked={false}
            running={true}
          />
        ))}

        {turn.answer && <SafeAnswerText text={turn.answer} />}

        {turn.error && <div className="nk-error-box">{turn.error}</div>}

        {!turn.streaming && turn.meta && (
          <div className="nk-telemetry-footer">
            <div className="nk-telemetry-left">
              <ProvenanceBadge meta={turn.meta} />
              <span>{turn.meta.backend === 'webgpu' ? 'WebGPU' : 'CPU'}</span>
              {turn.meta.tok_s !== undefined && <span>· {turn.meta.tok_s.toFixed(1)} tok/s</span>}
              {turn.meta.prompt_tokens !== undefined && (
                <span>
                  · Prompt: {turn.meta.prompt_tokens} tok
                  {turn.meta.prefill_reused_tokens
                    ? ` (${turn.meta.prefill_reused_tokens} cached)`
                    : ' (0 cached)'}
                </span>
              )}
              {turn.meta.seconds !== undefined && <span>· {turn.meta.seconds.toFixed(1)}s</span>}
            </div>
            <div className="nk-telemetry-right">
              <button
                type="button"
                className="nk-btn nk-btn-sm"
                onClick={() => onInspectRawWire(turn)}
              >
                Inspect Raw Wire →
              </button>
              <button
                type="button"
                className="nk-btn nk-btn-sm"
                onClick={handleCopyLink}
                title="Copy shareable link to this prompt"
              >
                {copiedLink ? <Check size={12} /> : <Link2 size={12} />}
                {copiedLink ? 'Copied' : 'Share'}
              </button>
            </div>
          </div>
        )}

        {!turn.streaming && !turn.meta && turn.error && (
          <div className="nk-telemetry-footer">
            <div className="nk-telemetry-right">
              <button type="button" className="nk-btn nk-btn-sm" onClick={handleCopyLink}>
                <Copy size={12} />
                Copy prompt link
              </button>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
