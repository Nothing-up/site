// Every test-bench run, kept in this browser with what the model was offered, what it called, what came back and
// what it said, plus the person's verdict and fix. These are the raw material for the 100M's fine-tune and the 200M:
// each exports as one JSON line holding the conversation in the training format the flagship was taught
// (serve_flagship.py `render`), her version and, where someone fixed it, the fixed version.

import type { CallCheck } from './tools';
import { MCP_EVENT } from './store';

export type Fault = 'Broken call' | 'Made-up tool' | 'Wrong tool' | 'Bad arguments' | 'Should have held back' | 'Should have used a tool' | 'Ignored the result' | 'Wrong answer' | 'Rambled';
export const FAULTS: Fault[] = ['Broken call', 'Made-up tool', 'Wrong tool', 'Bad arguments', 'Should have held back', 'Should have used a tool', 'Ignored the result', 'Wrong answer', 'Rambled'];
export type KeepAs = 'sft' | 'pair' | 'holdout';

export interface RunCall { name: string; arguments: Record<string, unknown>; result: Record<string, unknown>; check?: CallCheck; ms?: number }
export interface RunTool { name: string; description: string; parameters: Record<string, unknown> }
export interface Run {
  id: string;
  at: number;
  source: 'bench' | 'chat';
  model: string;
  question: string;
  tools: RunTool[];
  totalTools: number;
  calls: RunCall[];
  reasoning: string;
  answer: string;
  seconds: number;
  answerTokens?: number;
  mock?: boolean;
  verdict?: 'right' | 'wrong';
  faults?: Fault[];
  /** The right move, as the person wrote it: the calls she should have made (empty: none), and a better answer. */
  fix?: { calls: { name: string; arguments: Record<string, unknown> }[]; answer?: string; keepAs: KeepAs[] };
  testCase?: boolean;
}

const SLOT = 'thorp.mcp.runs.v1';
const KEEP = 400;

export function loadRuns(): Run[] {
  try {
    const v = JSON.parse(localStorage.getItem(SLOT) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}
function saveRuns(list: Run[]): void {
  // newest first; the oldest unmarked runs go first when the browser's space runs short
  let keep = list.slice(0, KEEP);
  for (;;) {
    try { localStorage.setItem(SLOT, JSON.stringify(keep)); break; } catch {
      const i = keep.map((r) => !r.verdict && !r.testCase).lastIndexOf(true);
      if (i < 0 || keep.length < 2) break;
      keep = keep.filter((_, k) => k !== i);
    }
  }
  window.dispatchEvent(new CustomEvent(MCP_EVENT));
}
export const addRun = (r: Run): void => saveRuns([r, ...loadRuns().filter((x) => x.id !== r.id)]);
export const updateRun = (id: string, change: Partial<Run>): void => saveRuns(loadRuns().map((r) => (r.id === id ? { ...r, ...change } : r)));
export const deleteRun = (id: string): void => saveRuns(loadRuns().filter((r) => r.id !== id));

/** The automatic checks' reading of a run: what they could tell without a person. */
export function autoFaults(r: Run): Fault[] {
  const out = new Set<Fault>();
  for (const c of r.calls) {
    // the server's name for a call that wasn't JSON, or was never closed: she lost the format, not the tool
    if (c.name === 'invalid_tool_call') out.add('Broken call');
    else if (c.check && !c.check.exists) out.add('Made-up tool');
    else if (c.check && !c.check.argsFit) out.add('Bad arguments');
  }
  return [...out];
}

const show = (v: unknown): string => (typeof v === 'string' ? v : JSON.stringify(v));

/** One conversation in the flagship's training format; `calls`/`answer` given, the fixed version instead of hers. */
export function render(r: Run, version: { calls: { name: string; arguments: Record<string, unknown> }[]; answer: string; reasoning?: string; results?: Record<string, unknown>[] }): string {
  const parts: string[] = [];
  if (r.tools.length) parts.push(`<tools>\n${JSON.stringify(r.tools)}\n</tools>\n`);
  parts.push(`<question>${r.question.trim()}</question>\n`);
  const think = version.reasoning?.trim() ? `<think>${version.reasoning.trim()}</think>` : '';
  version.calls.forEach((c, i) => {
    parts.push(`<answer>${i === 0 ? think : ''}<tool_call>${JSON.stringify({ name: c.name, arguments: c.arguments })}</tool_call></answer><end>\n`);
    const res = version.results?.[i];
    if (res) parts.push(`<tool_response>${show(res.output ?? res.error ?? res)}</tool_response>\n`);
  });
  parts.push(`<answer>${version.calls.length ? '' : think}${version.answer.trim()}</answer><end>`);
  return parts.join('');
}

export const hers = (r: Run): string => render(r, { calls: r.calls, answer: r.answer, reasoning: r.reasoning, results: r.calls.map((c) => c.result) });

/** One line a run for a training or evaluation set. A fix whose calls differ from hers has no tool results yet. */
export function toJsonl(runs: Run[]): string {
  return runs.map((r) => JSON.stringify({
    id: r.id, at: new Date(r.at).toISOString(), source: r.source, model: r.model, mock: !!r.mock,
    verdict: r.verdict ?? null, faults: r.faults ?? autoFaults(r), keep_as: r.fix?.keepAs ?? (r.testCase ? ['holdout'] : []),
    question: r.question, tools: r.tools, calls: r.calls, answer: r.answer,
    hers: hers(r),
    fixed: r.fix ? render(r, {
      calls: r.fix.calls,
      answer: r.fix.answer ?? r.answer,
      results: JSON.stringify(r.fix.calls) === JSON.stringify(r.calls.map((c) => ({ name: c.name, arguments: c.arguments }))) ? r.calls.map((c) => c.result) : undefined,
    }) : null,
  })).join('\n');
}

export function download(name: string, text: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/x-ndjson' }));
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
