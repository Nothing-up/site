// Memoised conversation turns, telemetry metadata, and prompt inspector extracted from ChatConsole.tsx.

import { memo } from 'react';
import { ToolCard, type Supplement } from '../ToolCard';
import type { DrakeGameConfig } from '@/lib/drakeEngine';
import RichText from '@/lib/richtext';
import { num, type Meta, type Say } from '@/lib/chatConsoleModel';

const LOCAL_TOOL_NAMES = new Set(['js.eval', 'browser.js', 'browser.time']);

function resolveProvenance(s: Say): 'tool' | 'local_tool' | 'abstained' | 'weights_only' | null {
  if (s.role !== 'thorp' || s.model === 'Console') return null;
  if (s.meta?.provenance) return s.meta.provenance;
  const tcs = s.meta?.tool_calls;
  if (tcs && tcs.length > 0) {
    const allLocal = tcs.every((tc) => LOCAL_TOOL_NAMES.has(tc.name) || tc.name.startsWith('browser.'));
    return allLocal ? 'local_tool' : 'tool';
  }
  if (s.meta) return 'weights_only';
  return null;
}

/** The machine's own numbers, progressively disclosed under a calm single-line summary. */
export function SayMeta({
  meta,
  context,
  budget,
  debug = false,
}: {
  meta: Meta;
  context: number | null;
  budget: number;
  debug?: boolean;
}) {
  const used = (meta.prompt_tokens ?? 0) + (meta.answer_tokens ?? 0) + (meta.reasoning_tokens ?? 0);
  const share = context ? Math.round((100 * used) / context) : null;
  const summaryParts: string[] = [];
  if (meta.backend) summaryParts.push(meta.backend === 'webgpu' ? 'WebGPU' : 'CPU');
  if (meta.tok_s != null) summaryParts.push(`${meta.tok_s} tok/s`);
  if (meta.seconds != null) summaryParts.push(`${meta.seconds}s`);
  if (!summaryParts.length) summaryParts.push(`${num(meta.answer_tokens)} tokens`);
  return (
    <details className="consolemeta-details" open={debug}>
      <summary className="consolemeta-summary" title="Show turn telemetry details">
        <span>{summaryParts.join(' · ')}</span>
        <span className="consolemeta-info" aria-hidden="true">ⓘ</span>
      </summary>
      <div className="consolemeta">
        {meta.reasoning_tokens ? (
          <span className="think">{meta.reasoning_tokens.toLocaleString()} thought{meta.think_capped ? ', capped' : ''}</span>
        ) : null}
        <span>{num(meta.prompt_tokens)} → {num(meta.answer_tokens)} tokens</span>
        {(meta.prefill_reused_tokens ?? 0) > 0 ? (
          <span className="ok" title="Tokens reused from PrefixCache">{num(meta.prefill_reused_tokens)} reused</span>
        ) : null}
        {share != null ? <span>{share < 1 && used > 0 ? '<1' : share}% of {Math.round(context! / 1000)}k window</span> : null}
        {meta.cache_pct != null ? <span className={meta.cached_tokens ? 'ok' : 'dim'}>{meta.cache_pct}% cached</span> : null}
        {meta.grammar_locked ? <span className="ok" title="Constrained grammar locked valid JSON tool call">grammar locked</span> : null}
        {meta.dropped_turns ? <span className="warn">{meta.dropped_turns} turns left out</span> : null}
        {meta.seconds != null ? <span>{meta.seconds}s</span> : null}
        {meta.tok_s != null ? <span>{meta.tok_s} tok/s</span> : null}
        {meta.backend ? (
          <span className="dim" title={meta.backend === 'webgpu' ? 'in-browser WebGPU inference' : 'in-browser CPU fallback inference'}>
            {meta.backend === 'webgpu' ? 'WebGPU' : 'CPU'}
          </span>
        ) : null}
        {meta.memory_injected ? <span title="your core memories and relevant history were injected into this turn">✦ memory</span> : null}
        <span className="dim">{num(meta.settings?.max_tokens ?? budget)} budget</span>
      </div>
    </details>
  );
}

/** The turns already written (22 November, the snap): their own component, memoised, so a keystroke in the box, the
 *  live answer's clock or any other state of the console does not rebuild every turn above it. The handlers are read
 *  through `act` at the moment of the click, so they are always the console's current ones, never a stale copy. */
export interface TurnActs {
  toggleFold: (i: number) => void;
  copySay: (i: number, text: string) => void;
  shareReceipt?: (i: number) => void;
  startEdit: (i: number) => void;
  retry: (i: number) => void;
  continueTurn: (i: number) => void;
  pinSupplement: (p: Supplement) => void;
  openGame: (g: DrakeGameConfig) => void;
  ask: (q: string) => void;
}
export const Turns = memo(function Turns({ says, folded, copied, receiptCopied = null, busy, tokens, modelName, context, canEdit, debug = false, act }: {
  says: Say[]; folded: Set<number>; copied: number | null; receiptCopied?: number | null; busy: boolean; tokens: number; modelName?: string; canEdit: boolean;
  context: number | null; debug?: boolean; act: { current: TurnActs };
}) {
  return (
    <>
      {says.map((s, i) => {
        const shut = folded.has(i);
        const isLast = i === says.length - 1;
        const prevQuestion = says[i - 1]?.role === 'you' ? says[i - 1].text : '';
        const provenance = resolveProvenance(s);
        return (
        <article key={i} className={`consolemsg ${s.role === 'you' ? 'is-you' : 'is-model'}${shut ? ' folded' : ''}${isLast ? ' is-last' : ''}`}>
          <div className="consolemsghead" onClick={() => act.current.toggleFold(i)}>
            <button type="button" className="consolefold" aria-expanded={!shut} aria-label={shut ? 'open this turn' : 'fold this turn'}>
              <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
            </button>
            <span className="consolemsgwho">{s.role === 'you' ? 'you' : (s.model || 'model')}</span>
            {s.meta && (s.meta.finish === 'length' || s.meta.finish === 'stopped' || s.meta.finish === 'lost' || s.meta.finish === 'repeated') ? (
              <span
                className={`consolemsgend ${s.meta.finish === 'length' || s.meta.finish === 'lost' || s.meta.finish === 'repeated' ? 'warn' : 'dim'}`}
                title={s.meta.finish === 'length' ? 'stopped at the token budget, not at its own end' : s.meta.finish === 'lost' ? 'the connection to the dashboard closed mid-answer: what had arrived was kept, the rest was lost' : s.meta.finish === 'repeated' ? 'it began saying one paragraph over: stopped there, not at the budget. Raise repeat, or lower temperature, in the settings' : 'stopped by you: what had arrived is kept'}
              >{s.meta.finish === 'length' ? 'budget reached' : s.meta.finish === 'lost' ? 'connection lost' : s.meta.finish === 'repeated' ? 'repeating itself' : 'stopped'}</span>
            ) : null}
                                </div>
          {shut ? (
            <div className="consolemsgfolded">{(s.text || s.thinking || '').replace(/\s+/g, ' ').slice(0, 160) || '…'}</div>
          ) : (<>
          {s.role === 'thorp' && s.thinking ? (
            <details className="consolethink first">
              <summary>thought<span className="note">{s.meta?.reasoning_tokens ? ` · ${s.meta.reasoning_tokens.toLocaleString()} tokens` : ''}</span></summary>
              <pre>{s.thinking}</pre>
            </details>
          ) : null}
          {s.meta?.tool_calls?.length ? (
            <div className="tc-list">
              {s.meta.tool_calls.map((c, j) => (
                <ToolCard
                  key={j}
                  c={c}
                  question={prevQuestion}
                  modelName={s.model || modelName}
                  onPinSupplement={(p) => act.current.pinSupplement(p)}
                  onOpenGame={(g) => act.current.openGame(g)}
                  onAsk={(q) => act.current.ask(q)}
                />
              ))}
            </div>
          ) : null}
          {s.text ? (
            <div className="consolemsgtext"><RichText text={s.text} /></div>
          ) : null}
          {s.role === 'thorp' && s.meta?.answer_tokens === 0 && s.meta?.finish === 'length' ? (
            <p className="consolewarn">The whole {s.meta.settings?.max_tokens ?? tokens}-token budget went to thinking, so no answer was written: raise the budget or turn thinking off.</p>
          ) : null}
          {provenance === 'tool' ? (
            <div className="consoleprovenance is-tool">✓ Verified by live MCP receipt</div>
          ) : provenance === 'local_tool' ? (
            <div className="consoleprovenance is-local">✓ Verified offline on your device</div>
          ) : provenance === 'abstained' ? (
            <div className="consoleprovenance is-abstained">✓ Abstained cleanly · 0 tools invoked</div>
          ) : provenance === 'weights_only' ? (
            <div className="consoleprovenance is-weights">
              <span>⚠ 103M weights only · unverified</span>
              {prevQuestion ? (
                <button
                  type="button"
                  className="consoleprovenance-cta"
                  disabled={busy}
                  onClick={() => act.current.ask(`Search arXiv for ${prevQuestion}`)}
                >
                  Check on arXiv ↗
                </button>
              ) : null}
            </div>
          ) : null}
          {s.meta ? <SayMeta meta={s.meta} context={context} budget={tokens} debug={debug} /> : null}
          <div className="consolemsgacts">
            {s.role === 'thorp' && s.meta?.finish === 'length' ? (
              <button
                type="button"
                className="consolecontinue"
                onClick={() => act.current.continueTurn(i)}
                disabled={busy}
                title="Continue generating from where the token budget stopped"
              >Continue</button>
            ) : null}
            {s.text ? <button type="button" onClick={() => act.current.copySay(i, s.text)}>{copied === i ? 'copied' : 'copy'}</button> : null}
            {s.role === 'thorp' && s.model !== 'Console' && act.current.shareReceipt && (s.text || s.meta?.tool_calls?.length) ? (
              <button
                type="button"
                onClick={() => act.current.shareReceipt?.(i)}
                title="Copy a Markdown verified receipt for this turn"
              >
                {receiptCopied === i ? 'receipt copied' : 'share receipt'}
              </button>
            ) : null}
            {s.role === 'you'
              ? (canEdit ? <button type="button" onClick={() => act.current.startEdit(i)} disabled={busy} title="put this question back in the box: sending replaces it and everything after it">edit</button> : null)
              : <button type="button" onClick={() => act.current.retry(i)} disabled={busy} title="ask its question again: this answer and everything after it are replaced">retry</button>}
          </div>
          </>)}
        </article>
        );
      })}
    </>
  );
});

export interface ParsedTool {
  name: string;
  description?: string;
  parameters?: { properties?: Record<string, { type?: string; description?: string }>; required?: string[] };
}

export interface PromptSegment {
  kind: 'question' | 'answer' | 'think' | 'tool_call' | 'tool_response' | 'text';
  body: string;
}

export function parsePromptDisplay(raw: string): { tools: ParsedTool[] | null; segments: PromptSegment[] } {
  let rest = raw || '';
  let tools: ParsedTool[] | null = null;
  const tm = rest.match(/<tools>([\s\S]*?)<\/tools>/);
  if (tm) {
    try {
      const parsed = JSON.parse(tm[1]);
      if (Array.isArray(parsed)) tools = parsed as ParsedTool[];
    } catch {
      tools = null;
    }
    if (tools) rest = (rest.slice(0, tm.index) + rest.slice((tm.index ?? 0) + tm[0].length)).trim();
  }
  const tagRe = /(<question>|<\/question>|<answer>|<\/answer>|<think>|<\/think>|<tool_call>|<\/tool_call>|<tool_response>|<\/tool_response>|<end>)/g;
  const parts = rest.split(tagRe).filter((p) => p !== '');
  const segments: PromptSegment[] = [];
  let cur: PromptSegment['kind'] = 'text';
  for (const part of parts) {
    if (part === '<question>') { cur = 'question'; continue; }
    if (part === '<answer>') { cur = 'answer'; continue; }
    if (part === '<think>') { cur = 'think'; continue; }
    if (part === '<tool_call>') { cur = 'tool_call'; continue; }
    if (part === '<tool_response>') { cur = 'tool_response'; continue; }
    if (
      part === '</question>' ||
      part === '</answer>' ||
      part === '</think>' ||
      part === '</tool_call>' ||
      part === '</tool_response>' ||
      part === '<end>'
    ) {
      cur = 'text';
      continue;
    }
    const body = part.trim();
    if (!body) continue;
    let formatted = body;
    if (cur === 'tool_call') {
      try { formatted = JSON.stringify(JSON.parse(body), null, 2); } catch { /* keep as-is */ }
    }
    segments.push({ kind: cur, body: formatted });
  }
  return { tools, segments };
}

export function formatToolSig(t: ParsedTool): string {
  const props = t.parameters?.properties || {};
  const req = new Set(t.parameters?.required || []);
  return Object.entries(props)
    .map(([k, v]) => `${k}${req.has(k) ? '' : '?'}: ${v?.type || 'any'}`)
    .join(', ');
}

export function PromptView({ text, rawMode }: { text: string; rawMode: boolean }) {
  if (rawMode) return <pre className="consoleprompttext">{text}</pre>;
  const { tools, segments } = parsePromptDisplay(text);
  const hasStructure = Boolean(tools) || segments.some((s) => s.kind !== 'text');
  if (!hasStructure) return <pre className="consoleprompttext">{text}</pre>;
  const labels: Record<PromptSegment['kind'], string> = {
    question: 'question',
    answer: 'answer',
    think: 'think',
    tool_call: 'tool call',
    tool_response: 'tool response',
    text: 'text',
  };
  return (
    <div className="consolepromptfmt">
      {tools ? (
        <details className="consoleprompttools" open={tools.length <= 6}>
          <summary>
            <b>Tools ({tools.length})</b>
            <span className="consoleprompttoolnames">{tools.map((t) => t.name).join(' · ')}</span>
          </summary>
          <div className="consoleprompttoollist">
            {tools.map((t) => (
              <div key={t.name} className="consoleprompttoolrow">
                <div className="consoleprompttoolsig">
                  <code>{t.name}</code>
                  <span>({formatToolSig(t)})</span>
                </div>
                {t.description ? <div className="consoleprompttooldesc">{t.description}</div> : null}
              </div>
            ))}
          </div>
        </details>
      ) : null}
      {segments.length ? (
        <div className="consolepromptturns">
          {segments.map((seg, i) => (
            <div key={i} className={`consolepromptturn is-${seg.kind}`}>
              <span className="consolepromptturnlbl">{labels[seg.kind]}</span>
              <div className="consolepromptturnbody">{seg.body}</div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
