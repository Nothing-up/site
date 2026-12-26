/**
 * Pure-TypeScript constrained grammar mask for Ned Kelly 100M `<tool_call>...</tool_call>` generation.
 *
 * Mirrors `nothingup-engine/src/nothingup/eval/constrained.py` (`ToolCallGrammarProcessor`):
 *   - Leaves logits untouched outside `<tool_call>...</tool_call>` (free `<think>` and `<answer>` text).
 *   - Inside `<tool_call>`, restricts the opening header to `{"name":"<allowed>","arguments":{`
 *     (or its spaced JSON variant) over the top-K candidates (`K = 64`) so overhead stays <0.5 ms/token.
 *   - Blocks `</tool_call>` while JSON is genuinely incomplete (unclosed braces / invalid syntax).
 *   - Forces `</tool_call>` immediately once the JSON object is complete and schema-valid OR balanced
 *     (`depth === 0`), so an unknown argument key can never trap generation inside `<tool_call>`.
 */

export interface GrammarToolSchema {
  name: string;
  parameters?: Record<string, unknown>;
}

export interface GrammarTokenizer {
  decode(ids: number[]): string;
  pieceId(piece: string): number | null | undefined;
}

const TOP_K_HEADER = 64;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function getSchemaProps(schema?: Record<string, unknown>): {
  props: Record<string, unknown> | null;
  required: string[];
  allowExtra: boolean;
} {
  if (!schema || !isPlainObject(schema)) {
    return { props: null, required: [], allowExtra: true };
  }
  const rawProps = schema.properties;
  const props = isPlainObject(rawProps) && Object.keys(rawProps).length > 0 ? rawProps : null;
  const required = Array.isArray(schema.required)
    ? schema.required.filter((k): k is string => typeof k === 'string')
    : [];
  const allowExtra = schema.additionalProperties === true;
  return { props, required, allowExtra };
}

/**
 * True when `s` starts with `{` and its top-level JSON object closes (`depth === 0`), respecting
 * double-quoted strings and backslash escapes. Also returns true if `JSON.parse(s)` produces a plain object.
 */
export function isBalancedJsonObject(s: string): boolean {
  const trimmed = s.trim();
  if (!trimmed.startsWith('{')) return false;
  try {
    if (isPlainObject(JSON.parse(trimmed))) return true;
  } catch {
    // Fall through to brace-depth check in case trailing garbage followed the closing brace.
  }
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i]!;
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return true;
    }
  }
  return false;
}

export function isCompleteValidToolCall(
  body: string,
  toolNames: ReadonlySet<string>,
  schemas: ReadonlyMap<string, Record<string, unknown>>,
): boolean {
  let obj: unknown;
  try {
    obj = JSON.parse(body.trim());
  } catch {
    return false;
  }
  if (!isPlainObject(obj)) return false;
  const name = obj.name;
  const args = obj.arguments;
  if (typeof name !== 'string' || !toolNames.has(name)) return false;
  if (!isPlainObject(args)) return false;

  const { props, required, allowExtra } = getSchemaProps(schemas.get(name));
  if (props) {
    for (const key of required) {
      if (!(key in args)) return false;
    }
    if (!allowExtra) {
      for (const key of Object.keys(args)) {
        if (!(key in props)) return false;
      }
    }
  }
  return true;
}

interface ArgKeyState {
  /** Allowed exact continuations for the next key token(s), e.g. `"topic":`, `}`, `ic":`, `:`. */
  targets: string[];
  /** Whether leading whitespace is valid at the current position (false inside a quoted key). */
  allowLeadingSpace: boolean;
}

/**
 * Inspect the text after `"arguments":{` to determine whether decoding is currently positioned at a
 * top-level argument key name (before `:`). Returns `null` when inside an argument value or nested structure,
 * or when the active tool has no closed `properties` schema.
 */
function detectArgumentKeyState(
  stripped: string,
  schemas: ReadonlyMap<string, Record<string, unknown>>,
): ArgKeyState | null {
  const m = /^\{\s*"name"\s*:\s*"([^"]+)"\s*,\s*"arguments"\s*:\s*\{/.exec(stripped);
  if (!m) return null;
  const toolName = m[1]!;
  const rawSchema = schemas.get(toolName);
  if (!rawSchema || !isPlainObject(rawSchema) || !isPlainObject(rawSchema.properties)) return null;
  if (rawSchema.additionalProperties === true) return null;

  const allowedKeys = Object.keys(rawSchema.properties);
  const rest = stripped.slice(m[0].length);

  type Mode = 'expect_key_or_close' | 'expect_key' | 'in_key' | 'after_key' | 'expect_value' | 'in_value';
  let mode: Mode = 'expect_key_or_close';
  const usedKeys = new Set<string>();
  let keyBuf = '';
  let inString = false;
  let escaped = false;
  let depth = 0;
  let valueClosed = false;

  for (let i = 0; i < rest.length; i++) {
    const ch = rest[i]!;
    if (mode === 'expect_key_or_close' || mode === 'expect_key') {
      if (/\s/.test(ch)) continue;
      if (ch === '"') {
        mode = 'in_key';
        keyBuf = '';
      } else {
        // Closed `arguments:{}` or unexpected non-key token — exit argument-key masking.
        return null;
      }
      continue;
    }
    if (mode === 'in_key') {
      if (escaped) {
        keyBuf += ch;
        escaped = false;
      } else if (ch === '\\') {
        keyBuf += ch;
        escaped = true;
      } else if (ch === '"') {
        usedKeys.add(keyBuf);
        mode = 'after_key';
      } else {
        keyBuf += ch;
      }
      continue;
    }
    if (mode === 'after_key') {
      if (/\s/.test(ch)) continue;
      if (ch === ':') {
        mode = 'expect_value';
      } else {
        return null;
      }
      continue;
    }
    if (mode === 'expect_value') {
      if (/\s/.test(ch)) continue;
      mode = 'in_value';
      valueClosed = false;
      if (ch === '"') inString = true;
      else if (ch === '{' || ch === '[') depth = 1;
      else if (ch === '}') return null;
      else if (ch === ',') mode = 'expect_key';
      continue;
    }
    // mode === 'in_value'
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
        if (depth === 0) valueClosed = true;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      if (depth === 0) valueClosed = false;
    } else if (ch === '{' || ch === '[') {
      depth += 1;
      valueClosed = false;
    } else if (ch === '}' || ch === ']') {
      if (depth > 0) {
        depth -= 1;
        if (depth === 0) valueClosed = true;
      } else if (ch === '}') {
        return null;
      }
    } else if (ch === ',' && depth === 0) {
      mode = 'expect_key';
      valueClosed = false;
    }
  }

  const remaining = allowedKeys.filter((k) => !usedKeys.has(k));
  if (mode === 'in_value' && depth === 0 && !inString && valueClosed && remaining.length === 0) {
    // All declared properties have already been populated and the final value is closed:
    // forbid `,` and force closing the arguments/call object so undeclared extra keys cannot be emitted.
    return { targets: ['}}', '}'], allowLeadingSpace: true };
  }
  if (mode === 'expect_key_or_close') {
    const targets = remaining.map((k) => `"${k}":`).concat(remaining.map((k) => `"${k}" :`));
    targets.push('}');
    return { targets, allowLeadingSpace: true };
  }
  if (mode === 'expect_key') {
    if (!remaining.length) return null;
    return {
      targets: remaining.map((k) => `"${k}":`).concat(remaining.map((k) => `"${k}" :`)),
      allowLeadingSpace: true,
    };
  }
  if (mode === 'in_key') {
    if (escaped) return null;
    const matching = remaining.filter((k) => k.startsWith(keyBuf));
    if (!matching.length) return null;
    const targets: string[] = [];
    for (const k of matching) {
      const tail = k.slice(keyBuf.length);
      targets.push(`${tail}":`, `${tail}" :`);
    }
    return { targets, allowLeadingSpace: false };
  }
  if (mode === 'after_key') {
    return { targets: [':'], allowLeadingSpace: true };
  }
  return null;
}

export class ToolCallGrammarMask {
  readonly openId: number | null;
  readonly closeId: number | null;
  private readonly tok: GrammarTokenizer;
  private readonly toolNames: Set<string>;
  private readonly schemas: Map<string, Record<string, unknown>>;
  private readonly allowedPrefixes: string[];

  constructor(tok: GrammarTokenizer, tools: GrammarToolSchema[]) {
    this.tok = tok;
    this.openId = tok.pieceId('<tool_call>') ?? null;
    this.closeId = tok.pieceId('</tool_call>') ?? null;
    this.toolNames = new Set(tools.map((t) => t.name));
    this.schemas = new Map(tools.map((t) => [t.name, t.parameters ?? {}]));
    this.allowedPrefixes = [];
    for (const name of this.toolNames) {
      this.allowedPrefixes.push(`{"name":"${name}","arguments":{`);
      this.allowedPrefixes.push(`{"name": "${name}", "arguments": {`);
    }
  }

  /** Extract the raw text inside the currently open `<tool_call>` span, or `null` if outside one. */
  insideToolBody(generatedIds: readonly number[]): string | null {
    if (this.openId === null) {
      const text = this.tok.decode(generatedIds.slice());
      const idx = text.lastIndexOf('<tool_call>');
      if (idx < 0) return null;
      const after = text.slice(idx + '<tool_call>'.length);
      return after.includes('</tool_call>') ? null : after;
    }
    let lastOpen = -1;
    for (let i = 0; i < generatedIds.length; i++) {
      const id = generatedIds[i]!;
      if (id === this.openId) lastOpen = i;
      else if (this.closeId !== null && id === this.closeId) lastOpen = -1;
    }
    if (lastOpen < 0) return null;
    return this.tok.decode(generatedIds.slice(lastOpen + 1));
  }

  /** Validate whether a complete JSON body matches an allowed tool and its argument schema. */
  isCompleteValidCall(body: string): boolean {
    return isCompleteValidToolCall(body, this.toolNames, this.schemas);
  }

  /**
   * Mutate `logits` in place to enforce valid `<tool_call>` JSON & declared tool/schema constraints.
   * Returns `true` if a mask was applied, `false` when inactive (outside `<tool_call>`).
   */
  apply(generatedIds: readonly number[], logits: Float32Array): boolean {
    if (this.toolNames.size === 0) return false;
    const body = this.insideToolBody(generatedIds);
    if (body === null) return false;

    const stripped = body.trimStart();
    const n = logits.length;

    // Complete call (schema-valid or balanced top-level JSON object): force `</tool_call>` immediately
    // so an unexpected argument key never traps the model emitting runaway tokens inside `<tool_call>`.
    if (
      this.closeId !== null &&
      this.closeId >= 0 &&
      this.closeId < n &&
      (this.isCompleteValidCall(stripped) || isBalancedJsonObject(stripped))
    ) {
      const keep = logits[this.closeId]!;
      logits.fill(-Infinity);
      logits[this.closeId] = keep;
      return true;
    }

    // Block `</tool_call>` while the JSON object is genuinely incomplete.
    if (this.closeId !== null && this.closeId >= 0 && this.closeId < n) {
      logits[this.closeId] = -Infinity;
    }

    // Header phase (before `"arguments"`): fast top-K prefix filter with mandatory full-vocab fallback.
    if (!stripped.includes('"arguments"')) {
      const k = Math.min(TOP_K_HEADER, n);
      const topIds: number[] = [];
      const topVals: number[] = [];
      for (let i = 0; i < n; i++) {
        const v = logits[i]!;
        if (!Number.isFinite(v)) continue;
        if (topIds.length < k) {
          topIds.push(i);
          topVals.push(v);
          // Insertion sort descending
          let j = topIds.length - 1;
          while (j > 0 && topVals[j]! > topVals[j - 1]!) {
            [topVals[j], topVals[j - 1]] = [topVals[j - 1]!, topVals[j]!];
            [topIds[j], topIds[j - 1]] = [topIds[j - 1]!, topIds[j]!];
            j -= 1;
          }
        } else if (v > topVals[k - 1]!) {
          topVals[k - 1] = v;
          topIds[k - 1] = i;
          let j = k - 1;
          while (j > 0 && topVals[j]! > topVals[j - 1]!) {
            [topVals[j], topVals[j - 1]] = [topVals[j - 1]!, topVals[j]!];
            [topIds[j], topIds[j - 1]] = [topIds[j - 1]!, topIds[j]!];
            j -= 1;
          }
        }
      }

      const matchesHeader = (tid: number): boolean => {
        const piece = this.tok.decode([tid]);
        if (!piece) return false;
        const cand = (stripped + piece).trimStart();
        if (!cand) return false;
        return this.allowedPrefixes.some((p) => p.startsWith(cand) || cand.startsWith(p));
      };

      let validIds: number[] = [];
      for (const tid of topIds) {
        if (matchesHeader(tid)) validIds.push(tid);
      }
      // Mandatory full-vocab fallback so hallucinated tool names are impossible even when outside top-64.
      if (validIds.length === 0) {
        const topSet = new Set(topIds);
        for (let tid = 0; tid < n; tid++) {
          if (tid === this.closeId || topSet.has(tid) || !Number.isFinite(logits[tid]!)) continue;
          if (matchesHeader(tid)) validIds.push(tid);
        }
      }
      if (validIds.length > 0) {
        const saved = validIds.map((id) => logits[id]!);
        logits.fill(-Infinity);
        for (let i = 0; i < validIds.length; i++) logits[validIds[i]!] = saved[i]!;
      }
      return true;
    }

    // Argument-key phase (inside `"arguments":{` before `:`): mask to declared property names.
    const keyState = detectArgumentKeyState(stripped, this.schemas);
    if (keyState) {
      const k = Math.min(TOP_K_HEADER, n);
      const topIds: number[] = [];
      const topVals: number[] = [];
      for (let i = 0; i < n; i++) {
        const v = logits[i]!;
        if (!Number.isFinite(v)) continue;
        if (topIds.length < k) {
          topIds.push(i);
          topVals.push(v);
          let j = topIds.length - 1;
          while (j > 0 && topVals[j]! > topVals[j - 1]!) {
            [topVals[j], topVals[j - 1]] = [topVals[j - 1]!, topVals[j]!];
            [topIds[j], topIds[j - 1]] = [topIds[j - 1]!, topIds[j]!];
            j -= 1;
          }
        } else if (v > topVals[k - 1]!) {
          topVals[k - 1] = v;
          topIds[k - 1] = i;
          let j = k - 1;
          while (j > 0 && topVals[j]! > topVals[j - 1]!) {
            [topVals[j], topVals[j - 1]] = [topVals[j - 1]!, topVals[j]!];
            [topIds[j], topIds[j - 1]] = [topIds[j - 1]!, topIds[j]!];
            j -= 1;
          }
        }
      }

      const matchesKey = (tid: number): boolean => {
        const piece = this.tok.decode([tid]);
        if (!piece) return false;
        const cand = keyState.allowLeadingSpace ? piece.trimStart() : piece;
        if (!cand) return keyState.allowLeadingSpace;
        return keyState.targets.some((t) => t.startsWith(cand) || cand.startsWith(t));
      };

      const validIds: number[] = [];
      for (const tid of topIds) {
        if (matchesKey(tid)) validIds.push(tid);
      }
      if (validIds.length === 0) {
        const topSet = new Set(topIds);
        for (let tid = 0; tid < n; tid++) {
          if (tid === this.closeId || topSet.has(tid) || !Number.isFinite(logits[tid]!)) continue;
          if (matchesKey(tid)) validIds.push(tid);
        }
      }
      if (validIds.length > 0) {
        const saved = validIds.map((id) => logits[id]!);
        logits.fill(-Infinity);
        for (let i = 0; i < validIds.length; i++) logits[validIds[i]!] = saved[i]!;
      }
    }
    return true;
  }
}
