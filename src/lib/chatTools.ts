// Pure, DOM/React-free chat tool types, namespace helper, and built-in browser tool definitions.
// Extracted from ToolCard.tsx and ToolsInspectorPopover.tsx so src/lib/* never imports from src/components/*.

export interface Receipt {
  call_id?: string;
  at?: string;
  executor?: string;
  sha256?: string;
  schema_sha256?: string;
  source_sha256?: string;
  result_sha256?: string;
  duration_ms?: number;
  ran?: boolean;
  kept?: boolean;
  dropped?: string[];
}

export interface ToolCall {
  round: number;
  name: string;
  arguments: Record<string, unknown>;
  result: Record<string, unknown>;
  receipt?: Receipt;
  tier?: string;
}

export interface RunningTool {
  round: number;
  index: number;
  name: string;
  arguments: Record<string, unknown>;
  tier?: string;
  startedAt: number;
}

export interface Supplement {
  title?: string;
  body?: string;
  sources?: { url?: string; title?: string }[];
}

export function namespaceOf(name: string): string {
  const ns = (name || '').split('.')[0];
  return ['internet', 'browser', 'memory', 'system', 'comms', 'game', 'nothingup', 'arxiv', 'huggingface', 'deepwiki', 'js'].includes(ns) ? ns : 'other';
}

export interface BuiltinToolItem {
  name: string;
  label: string;
  description: string;
  samplePrompt: string;
}

export const BUILTIN_BROWSER_TOOLS: readonly BuiltinToolItem[] = [
  {
    name: 'js.eval',
    label: 'Offline JS',
    description: 'Runs deterministic JavaScript offline (CSP-safe, zero eval) for exact math and parsing.',
    samplePrompt: 'Compute 37 * 41 + 1901 using js.eval and give the exact final number.',
  },
  {
    name: 'browser.time',
    label: 'Local clock',
    description: 'Returns the current local date, time, and timezone.',
    samplePrompt: 'What time is it right now?',
  },
] as const;
