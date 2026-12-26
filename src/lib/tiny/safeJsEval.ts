/**
 * 100% CSP-Safe Offline JavaScript Interpreter for Ned Kelly 100M (`js.eval` / `browser.js`).
 *
 * ZERO `eval`, ZERO `new Function`, ZERO Web Worker blobs, ZERO external dependencies.
 * Works identically under strict production CSP (`script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'`).
 *
 * Provides a clean lexer + recursive-descent AST parser + tree-walk evaluator with:
 *   - Hard step budget (`maxSteps = 50_000`) against infinite loops
 *   - Output truncation (`outChars = 1000`) matching `sandbox.ts`
 *   - Prototype-pollution & constructor-escape blocking (`__proto__`, `constructor`, `prototype`)
 *   - Sandboxed standard globals (`Math`, `Number`, `String`, `Boolean`, `Array`, `Object`, `JSON`,
 *     `BigInt`, `Set`, `Map`, `RegExp`, `Date` pinned to `opts.now`, `parseInt`, `parseFloat`,
 *     `isNaN`, `isFinite`, `Infinity`, `NaN`, `undefined`, `print`, `console`)
 */

export interface SafeJsEvalOptions {
  now?: number;
  maxSteps?: number;
  outChars?: number;
}

export interface SafeJsEvalResult {
  ok: boolean;
  text: string;
}

const DEFAULT_MAX_STEPS = 50_000;
const DEFAULT_OUT_CHARS = 1000;

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function show(v: unknown): string | undefined {
  if (v === undefined) return undefined;
  if (v === null) return 'null';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'bigint') return String(v);
  if (typeof v === 'function') return '[function]';
  if (typeof v === 'symbol') return String(v);
  if (typeof v === 'object' && typeof (v as { then?: unknown }).then === 'function') return undefined;
  try {
    return JSON.stringify(v, (_, x) => (typeof x === 'bigint' ? String(x) : x));
  } catch {
    return String(v);
  }
}

// ---------------------------------------------------------------------------
// Lexer
// ---------------------------------------------------------------------------

type TokKind =
  | 'num'
  | 'bigint'
  | 'str'
  | 'tpl' // complete template chunk or full template
  | 'tpl_head' // `...${
  | 'tpl_mid' // }...${
  | 'tpl_tail' // }...`
  | 'regex'
  | 'id'
  | 'kw'
  | 'punct'
  | 'eof';

interface Tok {
  k: TokKind;
  v: string;
  flags?: string;
  line: number;
}

const KEYWORDS = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do',
  'of', 'in', 'break', 'continue', 'new', 'typeof', 'void', 'delete', 'instanceof',
  'try', 'catch', 'finally', 'throw', 'true', 'false', 'null', 'undefined', 'switch',
  'case', 'default',
]);

const REGEX_PREV_KW = new Set([
  'return', 'throw', 'case', 'in', 'of', 'typeof', 'void', 'delete', 'new', 'instanceof', 'else', 'do',
]);

const REGEX_PREV_PUNCT = new Set([
  '(', '[', '{', ',', ';', ':', '?', '=', '+=', '-=', '*=', '/=', '%=', '**=',
  '<<=', '>>=', '>>>=', '&=', '|=', '^=', '&&=', '||=', '??=',
  '+', '-', '*', '/', '%', '**', '!', '~', '&', '|', '^', '&&', '||', '??',
  '==', '!=', '===', '!==', '<', '<=', '>', '>=', '<<', '>>', '>>>', '=>', '...',
]);

const MULTI_PUNCT = [
  '>>>=', '===', '!==', '>>>', '**=', '<<=', '>>=', '&&=', '||=', '??=', '...',
  '==', '!=', '<=', '>=', '<<', '>>', '&&', '||', '??', '=>', '?.', '++', '--',
  '**', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=',
];

function decodeEscape(src: string, idx: number): { ch: string; next: number } {
  const c = src[idx] ?? '';
  switch (c) {
    case 'n': return { ch: '\n', next: idx + 1 };
    case 'r': return { ch: '\r', next: idx + 1 };
    case 't': return { ch: '\t', next: idx + 1 };
    case 'b': return { ch: '\b', next: idx + 1 };
    case 'f': return { ch: '\f', next: idx + 1 };
    case 'v': return { ch: '\v', next: idx + 1 };
    case '0': return { ch: '\0', next: idx + 1 };
    case '\\': return { ch: '\\', next: idx + 1 };
    case "'": return { ch: "'", next: idx + 1 };
    case '"': return { ch: '"', next: idx + 1 };
    case '`': return { ch: '`', next: idx + 1 };
    case '$': return { ch: '$', next: idx + 1 };
    case '\n': return { ch: '', next: idx + 1 };
    case '\r': return { ch: '', next: src[idx + 1] === '\n' ? idx + 2 : idx + 1 };
    case 'x': {
      const hex = src.slice(idx + 1, idx + 3);
      if (/^[0-9a-fA-F]{2}$/.test(hex)) {
        return { ch: String.fromCharCode(parseInt(hex, 16)), next: idx + 3 };
      }
      throw new SyntaxError('Invalid hexadecimal escape sequence');
    }
    case 'u': {
      if (src[idx + 1] === '{') {
        const end = src.indexOf('}', idx + 2);
        if (end < 0) throw new SyntaxError('Unterminated Unicode escape sequence');
        const hex = src.slice(idx + 2, end);
        if (!/^[0-9a-fA-F]+$/.test(hex)) throw new SyntaxError('Invalid Unicode escape sequence');
        return { ch: String.fromCodePoint(parseInt(hex, 16)), next: end + 1 };
      }
      const hex = src.slice(idx + 1, idx + 5);
      if (/^[0-9a-fA-F]{4}$/.test(hex)) {
        return { ch: String.fromCharCode(parseInt(hex, 16)), next: idx + 5 };
      }
      throw new SyntaxError('Invalid Unicode escape sequence');
    }
    default: return { ch: c, next: idx + 1 };
  }
}

function isIdStart(c: string): boolean {
  return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_' || c === '$';
}
function isIdPart(c: string): boolean {
  return isIdStart(c) || (c >= '0' && c <= '9');
}
function isDigit(c: string): boolean {
  return c >= '0' && c <= '9';
}

function tokenize(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  let line = 1;
  const tplBraceStack: number[] = [];

  const canStartRegex = (): boolean => {
    const prev = toks[toks.length - 1];
    if (!prev) return true;
    if (prev.k === 'kw') return REGEX_PREV_KW.has(prev.v);
    if (prev.k === 'punct') return REGEX_PREV_PUNCT.has(prev.v);
    return false;
  };

  const scanTemplateChunk = (isHead: boolean): void => {
    let val = '';
    while (i < src.length) {
      const c = src[i]!;
      if (c === '`') {
        i += 1;
        toks.push({ k: isHead ? 'tpl' : 'tpl_tail', v: val, line });
        return;
      }
      if (c === '$' && src[i + 1] === '{') {
        i += 2;
        toks.push({ k: isHead ? 'tpl_head' : 'tpl_mid', v: val, line });
        tplBraceStack.push(0);
        return;
      }
      if (c === '\\') {
        const esc = decodeEscape(src, i + 1);
        val += esc.ch;
        i = esc.next;
      } else {
        if (c === '\n') line += 1;
        val += c;
        i += 1;
      }
    }
    throw new SyntaxError('Unterminated template literal');
  };

  while (i < src.length) {
    const c = src[i]!;
    if (c === ' ' || c === '\t' || c === '\f' || c === '\v' || c === '\r') {
      i += 1;
      continue;
    }
    if (c === '\n') {
      line += 1;
      i += 1;
      continue;
    }
    // Comments
    if (c === '/' && src[i + 1] === '/') {
      i += 2;
      while (i < src.length && src[i] !== '\n') i += 1;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') line += 1;
        i += 1;
      }
      if (i >= src.length) throw new SyntaxError('Unterminated block comment');
      i += 2;
      continue;
    }
    // Strings
    if (c === "'" || c === '"') {
      const q = c;
      i += 1;
      let val = '';
      while (i < src.length && src[i] !== q) {
        const ch = src[i]!;
        if (ch === '\\') {
          const esc = decodeEscape(src, i + 1);
          val += esc.ch;
          i = esc.next;
        } else if (ch === '\n' || ch === '\r') {
          throw new SyntaxError('Unterminated string literal');
        } else {
          val += ch;
          i += 1;
        }
      }
      if (src[i] !== q) throw new SyntaxError('Unterminated string literal');
      i += 1;
      toks.push({ k: 'str', v: val, line });
      continue;
    }
    // Template literal
    if (c === '`') {
      i += 1;
      scanTemplateChunk(true);
      continue;
    }
    // Track nested braces inside template expressions
    if (c === '{' && tplBraceStack.length > 0) {
      tplBraceStack[tplBraceStack.length - 1] = tplBraceStack[tplBraceStack.length - 1]! + 1;
    }
    if (c === '}' && tplBraceStack.length > 0) {
      const top = tplBraceStack[tplBraceStack.length - 1]!;
      if (top === 0) {
        tplBraceStack.pop();
        i += 1;
        scanTemplateChunk(false);
        continue;
      }
      tplBraceStack[tplBraceStack.length - 1] = top - 1;
    }
    // Regex literal
    if (c === '/' && canStartRegex()) {
      i += 1;
      let pat = '';
      let inClass = false;
      while (i < src.length) {
        const ch = src[i]!;
        if (ch === '\\' && i + 1 < src.length) {
          pat += ch + src[i + 1]!;
          i += 2;
          continue;
        }
        if (ch === '[') inClass = true;
        else if (ch === ']') inClass = false;
        else if (ch === '/' && !inClass) break;
        else if (ch === '\n' || ch === '\r') throw new SyntaxError('Unterminated regular expression');
        pat += ch;
        i += 1;
      }
      if (src[i] !== '/') throw new SyntaxError('Unterminated regular expression');
      i += 1;
      let flags = '';
      while (i < src.length && /[a-zA-Z]/.test(src[i]!)) {
        flags += src[i]!;
        i += 1;
      }
      toks.push({ k: 'regex', v: pat, flags, line });
      continue;
    }
    // Numbers & BigInt
    if (isDigit(c) || (c === '.' && isDigit(src[i + 1] ?? ''))) {
      let raw = '';
      if (c === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X')) {
        raw = src.slice(i, i + 2);
        i += 2;
        while (i < src.length && /[0-9a-fA-F_]/.test(src[i]!)) raw += src[i++]!;
      } else if (c === '0' && (src[i + 1] === 'b' || src[i + 1] === 'B')) {
        raw = src.slice(i, i + 2);
        i += 2;
        while (i < src.length && /[01_]/.test(src[i]!)) raw += src[i++]!;
      } else if (c === '0' && (src[i + 1] === 'o' || src[i + 1] === 'O')) {
        raw = src.slice(i, i + 2);
        i += 2;
        while (i < src.length && /[0-7_]/.test(src[i]!)) raw += src[i++]!;
      } else {
        while (i < src.length && /[0-9_]/.test(src[i]!)) raw += src[i++]!;
        if (src[i] === '.' && src[i + 1] !== '.') {
          raw += src[i++]!;
          while (i < src.length && /[0-9_]/.test(src[i]!)) raw += src[i++]!;
        }
        if (src[i] === 'e' || src[i] === 'E') {
          raw += src[i++]!;
          if (src[i] === '+' || src[i] === '-') raw += src[i++]!;
          while (i < src.length && /[0-9_]/.test(src[i]!)) raw += src[i++]!;
        }
      }
      const clean = raw.replace(/_/g, '');
      if (src[i] === 'n') {
        i += 1;
        toks.push({ k: 'bigint', v: clean, line });
      } else {
        toks.push({ k: 'num', v: clean, line });
      }
      continue;
    }
    // Identifiers / Keywords
    if (isIdStart(c)) {
      let id = '';
      while (i < src.length && isIdPart(src[i]!)) id += src[i++]!;
      toks.push({ k: KEYWORDS.has(id) ? 'kw' : 'id', v: id, line });
      continue;
    }
    // Punctuation
    let matched: string | null = null;
    for (const p of MULTI_PUNCT) {
      if (src.startsWith(p, i)) {
        matched = p;
        break;
      }
    }
    if (matched) {
      // Avoid treating `?.` followed by a digit as optional chaining (e.g. `a?.5:2`).
      if (matched === '?.' && isDigit(src[i + 2] ?? '')) {
        matched = '?';
      }
      toks.push({ k: 'punct', v: matched, line });
      i += matched.length;
      continue;
    }
    if ('(){}[];:,.?+-*/%&|^~!=<>'.includes(c)) {
      toks.push({ k: 'punct', v: c, line });
      i += 1;
      continue;
    }
    throw new SyntaxError(`Unexpected character '${c}'`);
  }
  toks.push({ k: 'eof', v: '', line });
  return toks;
}

// ---------------------------------------------------------------------------
// AST Nodes
// ---------------------------------------------------------------------------

type Pattern =
  | { type: 'Id'; name: string }
  | { type: 'ArrayPat'; elements: (Pattern | null)[]; rest: Pattern | null }
  | { type: 'ObjectPat'; props: { key: string; value: Pattern; computed?: Expr }[]; rest: Pattern | null }
  | { type: 'DefaultPat'; target: Pattern; def: Expr };

type Stmt =
  | { type: 'Block'; body: Stmt[] }
  | { type: 'Empty' }
  | { type: 'ExprStmt'; expr: Expr }
  | { type: 'VarDecl'; kind: 'const' | 'let' | 'var'; decls: { pat: Pattern; init: Expr | null }[] }
  | { type: 'FnDecl'; name: string; params: Pattern[]; rest: Pattern | null; body: Stmt[] }
  | { type: 'If'; test: Expr; cons: Stmt; alt: Stmt | null }
  | { type: 'While'; test: Expr; body: Stmt }
  | { type: 'DoWhile'; body: Stmt; test: Expr }
  | { type: 'For'; init: Stmt | Expr | null; test: Expr | null; upd: Expr | null; body: Stmt }
  | { type: 'ForOf'; kind: 'const' | 'let' | 'var' | null; pat: Pattern | Expr; right: Expr; body: Stmt }
  | { type: 'ForIn'; kind: 'const' | 'let' | 'var' | null; pat: Pattern | Expr; right: Expr; body: Stmt }
  | { type: 'Break' }
  | { type: 'Continue' }
  | { type: 'Return'; value: Expr | null }
  | { type: 'Throw'; value: Expr }
  | { type: 'Try'; block: Stmt[]; catchParam: Pattern | null; catchBlock: Stmt[] | null; finallyBlock: Stmt[] | null }
  | { type: 'Switch'; disc: Expr; cases: { test: Expr | null; body: Stmt[] }[] };

type Expr =
  | { type: 'Lit'; value: unknown }
  | { type: 'Id'; name: string }
  | { type: 'Template'; parts: string[]; exprs: Expr[] }
  | { type: 'Array'; elements: ({ spread?: Expr } | Expr | null)[] }
  | { type: 'Object'; props: ({ spread: Expr } | { key: string | Expr; computed: boolean; value: Expr })[] }
  | { type: 'FnExpr'; name: string | null; params: Pattern[]; rest: Pattern | null; body: Stmt[]; isArrow: boolean }
  | { type: 'Unary'; op: string; arg: Expr }
  | { type: 'Update'; op: '++' | '--'; prefix: boolean; arg: Expr }
  | { type: 'Binary'; op: string; left: Expr; right: Expr }
  | { type: 'Logical'; op: '&&' | '||' | '??'; left: Expr; right: Expr }
  | { type: 'Assign'; op: string; left: Expr | Pattern; right: Expr }
  | { type: 'Cond'; test: Expr; cons: Expr; alt: Expr }
  | { type: 'Member'; obj: Expr; prop: string | Expr; computed: boolean; optional: boolean }
  | { type: 'Call'; callee: Expr; args: { expr: Expr; spread: boolean }[]; optional: boolean }
  | { type: 'New'; callee: Expr; args: { expr: Expr; spread: boolean }[] }
  | { type: 'Seq'; exprs: Expr[] };

// ---------------------------------------------------------------------------
// Recursive-Descent Parser
// ---------------------------------------------------------------------------

class Parser {
  private pos = 0;
  constructor(private readonly toks: Tok[]) {}

  private peek(off = 0): Tok {
    return this.toks[Math.min(this.pos + off, this.toks.length - 1)]!;
  }
  private prev(): Tok {
    return this.toks[Math.max(0, this.pos - 1)]!;
  }
  private next(): Tok {
    const t = this.peek();
    if (this.pos < this.toks.length - 1) this.pos += 1;
    return t;
  }
  private is(k: TokKind, v?: string): boolean {
    const t = this.peek();
    return t.k === k && (v === undefined || t.v === v);
  }
  private eat(k: TokKind, v?: string): boolean {
    if (this.is(k, v)) {
      this.next();
      return true;
    }
    return false;
  }
  private expect(k: TokKind, v?: string): Tok {
    const t = this.peek();
    if (t.k !== k || (v !== undefined && t.v !== v)) {
      throw new SyntaxError(`Expected ${v ?? k}, got '${t.v || t.k}'`);
    }
    return this.next();
  }
  private eatSemi(): void {
    if (this.eat('punct', ';')) return;
    const t = this.peek();
    if (t.k === 'eof' || this.is('punct', '}')) return;
    if (t.line > this.prev().line) return; // ASI
    throw new SyntaxError(`Expected ';', got '${t.v || t.k}'`);
  }

  parseProgram(): Stmt[] {
    const body: Stmt[] = [];
    while (!this.is('eof')) body.push(this.parseStmt());
    return body;
  }

  private parseStmt(): Stmt {
    if (this.is('punct', ';')) {
      this.next();
      return { type: 'Empty' };
    }
    if (this.is('punct', '{')) {
      this.next();
      return { type: 'Block', body: this.parseBlockBody() };
    }
    if (this.is('kw', 'const') || this.is('kw', 'let') || this.is('kw', 'var')) {
      const kind = this.next().v as 'const' | 'let' | 'var';
      const decl = this.parseVarDeclBody(kind);
      this.eatSemi();
      return decl;
    }
    if (this.is('kw', 'function')) return this.parseFnDecl();
    if (this.is('kw', 'if')) return this.parseIf();
    if (this.is('kw', 'while')) return this.parseWhile();
    if (this.is('kw', 'do')) return this.parseDoWhile();
    if (this.is('kw', 'for')) return this.parseFor();
    if (this.is('kw', 'break')) {
      this.next();
      this.eatSemi();
      return { type: 'Break' };
    }
    if (this.is('kw', 'continue')) {
      this.next();
      this.eatSemi();
      return { type: 'Continue' };
    }
    if (this.is('kw', 'return')) {
      const kwTok = this.next();
      let value: Expr | null = null;
      if (!this.is('punct', ';') && !this.is('punct', '}') && !this.is('eof') && this.peek().line === kwTok.line) {
        value = this.parseExpr();
      }
      this.eatSemi();
      return { type: 'Return', value };
    }
    if (this.is('kw', 'throw')) {
      this.next();
      const value = this.parseExpr();
      this.eatSemi();
      return { type: 'Throw', value };
    }
    if (this.is('kw', 'try')) return this.parseTry();
    if (this.is('kw', 'switch')) return this.parseSwitch();

    const expr = this.parseExpr();
    this.eatSemi();
    return { type: 'ExprStmt', expr };
  }

  private parseBlockBody(): Stmt[] {
    const body: Stmt[] = [];
    while (!this.is('punct', '}')) {
      if (this.is('eof')) throw new SyntaxError("Expected '}'");
      body.push(this.parseStmt());
    }
    this.expect('punct', '}');
    return body;
  }

  private parseVarDeclBody(kind: 'const' | 'let' | 'var'): Extract<Stmt, { type: 'VarDecl' }> {
    const decls: { pat: Pattern; init: Expr | null }[] = [];
    do {
      const pat = this.parsePattern();
      const init = this.eat('punct', '=') ? this.parseAssign() : null;
      decls.push({ pat, init });
    } while (this.eat('punct', ','));
    return { type: 'VarDecl', kind, decls };
  }

  private parsePattern(): Pattern {
    let base: Pattern;
    if (this.is('punct', '[')) {
      this.next();
      const elements: (Pattern | null)[] = [];
      let rest: Pattern | null = null;
      while (!this.is('punct', ']')) {
        if (this.eat('punct', ',')) {
          elements.push(null);
          continue;
        }
        if (this.eat('punct', '...')) {
          rest = this.parsePattern();
          this.eat('punct', ',');
          break;
        }
        elements.push(this.parsePattern());
        if (!this.eat('punct', ',')) break;
      }
      this.expect('punct', ']');
      base = { type: 'ArrayPat', elements, rest };
    } else if (this.is('punct', '{')) {
      this.next();
      const props: { key: string; value: Pattern; computed?: Expr }[] = [];
      let rest: Pattern | null = null;
      while (!this.is('punct', '}')) {
        if (this.eat('punct', '...')) {
          rest = this.parsePattern();
          this.eat('punct', ',');
          break;
        }
        if (this.eat('punct', '[')) {
          const computed = this.parseAssign();
          this.expect('punct', ']');
          this.expect('punct', ':');
          props.push({ key: '', value: this.parsePattern(), computed });
        } else {
          const kt = this.next();
          if (kt.k !== 'id' && kt.k !== 'kw' && kt.k !== 'str' && kt.k !== 'num') {
            throw new SyntaxError(`Expected property name, got '${kt.v}'`);
          }
          const value = this.eat('punct', ':') ? this.parsePattern() : { type: 'Id' as const, name: kt.v };
          props.push({ key: kt.v, value });
        }
        if (!this.eat('punct', ',')) break;
      }
      this.expect('punct', '}');
      base = { type: 'ObjectPat', props, rest };
    } else {
      const id = this.expect('id');
      base = { type: 'Id', name: id.v };
    }
    if (this.eat('punct', '=')) {
      return { type: 'DefaultPat', target: base, def: this.parseAssign() };
    }
    return base;
  }

  private parseParams(): { params: Pattern[]; rest: Pattern | null } {
    this.expect('punct', '(');
    const params: Pattern[] = [];
    let rest: Pattern | null = null;
    while (!this.is('punct', ')')) {
      if (this.eat('punct', '...')) {
        rest = this.parsePattern();
        this.eat('punct', ',');
        break;
      }
      params.push(this.parsePattern());
      if (!this.eat('punct', ',')) break;
    }
    this.expect('punct', ')');
    return { params, rest };
  }

  private parseFnDecl(): Stmt {
    this.expect('kw', 'function');
    const name = this.expect('id').v;
    const { params, rest } = this.parseParams();
    this.expect('punct', '{');
    const body = this.parseBlockBody();
    return { type: 'FnDecl', name, params, rest, body };
  }

  private parseIf(): Stmt {
    this.expect('kw', 'if');
    this.expect('punct', '(');
    const test = this.parseExpr();
    this.expect('punct', ')');
    const cons = this.parseStmt();
    const alt = this.eat('kw', 'else') ? this.parseStmt() : null;
    return { type: 'If', test, cons, alt };
  }

  private parseWhile(): Stmt {
    this.expect('kw', 'while');
    this.expect('punct', '(');
    const test = this.parseExpr();
    this.expect('punct', ')');
    const body = this.parseStmt();
    return { type: 'While', test, body };
  }

  private parseDoWhile(): Stmt {
    this.expect('kw', 'do');
    const body = this.parseStmt();
    this.expect('kw', 'while');
    this.expect('punct', '(');
    const test = this.parseExpr();
    this.expect('punct', ')');
    this.eat('punct', ';');
    return { type: 'DoWhile', body, test };
  }

  private parseFor(): Stmt {
    this.expect('kw', 'for');
    this.expect('punct', '(');
    if (this.eat('punct', ';')) {
      const test = this.is('punct', ';') ? null : this.parseExpr();
      this.expect('punct', ';');
      const upd = this.is('punct', ')') ? null : this.parseExpr();
      this.expect('punct', ')');
      return { type: 'For', init: null, test, upd, body: this.parseStmt() };
    }
    if (this.is('kw', 'const') || this.is('kw', 'let') || this.is('kw', 'var')) {
      const kind = this.next().v as 'const' | 'let' | 'var';
      const firstPat = this.parsePattern();
      if (this.eat('kw', 'of')) {
        const right = this.parseExpr();
        this.expect('punct', ')');
        return { type: 'ForOf', kind, pat: firstPat, right, body: this.parseStmt() };
      }
      if (this.eat('kw', 'in')) {
        const right = this.parseExpr();
        this.expect('punct', ')');
        return { type: 'ForIn', kind, pat: firstPat, right, body: this.parseStmt() };
      }
      const firstInit = this.eat('punct', '=') ? this.parseAssign() : null;
      const decls: { pat: Pattern; init: Expr | null }[] = [{ pat: firstPat, init: firstInit }];
      while (this.eat('punct', ',')) {
        const pat = this.parsePattern();
        const init = this.eat('punct', '=') ? this.parseAssign() : null;
        decls.push({ pat, init });
      }
      this.expect('punct', ';');
      const test = this.is('punct', ';') ? null : this.parseExpr();
      this.expect('punct', ';');
      const upd = this.is('punct', ')') ? null : this.parseExpr();
      this.expect('punct', ')');
      return { type: 'For', init: { type: 'VarDecl', kind, decls }, test, upd, body: this.parseStmt() };
    }
    const initExpr = this.parseExpr();
    if (this.eat('kw', 'of')) {
      const right = this.parseExpr();
      this.expect('punct', ')');
      return { type: 'ForOf', kind: null, pat: initExpr, right, body: this.parseStmt() };
    }
    if (this.eat('kw', 'in')) {
      const right = this.parseExpr();
      this.expect('punct', ')');
      return { type: 'ForIn', kind: null, pat: initExpr, right, body: this.parseStmt() };
    }
    this.expect('punct', ';');
    const test = this.is('punct', ';') ? null : this.parseExpr();
    this.expect('punct', ';');
    const upd = this.is('punct', ')') ? null : this.parseExpr();
    this.expect('punct', ')');
    return { type: 'For', init: initExpr, test, upd, body: this.parseStmt() };
  }

  private parseTry(): Stmt {
    this.expect('kw', 'try');
    this.expect('punct', '{');
    const block = this.parseBlockBody();
    let catchParam: Pattern | null = null;
    let catchBlock: Stmt[] | null = null;
    let finallyBlock: Stmt[] | null = null;
    if (this.eat('kw', 'catch')) {
      if (this.eat('punct', '(')) {
        catchParam = this.parsePattern();
        this.expect('punct', ')');
      }
      this.expect('punct', '{');
      catchBlock = this.parseBlockBody();
    }
    if (this.eat('kw', 'finally')) {
      this.expect('punct', '{');
      finallyBlock = this.parseBlockBody();
    }
    if (!catchBlock && !finallyBlock) throw new SyntaxError('Missing catch or finally after try');
    return { type: 'Try', block, catchParam, catchBlock, finallyBlock };
  }

  private parseSwitch(): Stmt {
    this.expect('kw', 'switch');
    this.expect('punct', '(');
    const disc = this.parseExpr();
    this.expect('punct', ')');
    this.expect('punct', '{');
    const cases: { test: Expr | null; body: Stmt[] }[] = [];
    while (!this.is('punct', '}')) {
      if (this.eat('kw', 'case')) {
        const test = this.parseExpr();
        this.expect('punct', ':');
        const body: Stmt[] = [];
        while (!this.is('kw', 'case') && !this.is('kw', 'default') && !this.is('punct', '}')) {
          body.push(this.parseStmt());
        }
        cases.push({ test, body });
      } else if (this.eat('kw', 'default')) {
        this.expect('punct', ':');
        const body: Stmt[] = [];
        while (!this.is('kw', 'case') && !this.is('kw', 'default') && !this.is('punct', '}')) {
          body.push(this.parseStmt());
        }
        cases.push({ test: null, body });
      } else {
        throw new SyntaxError(`Expected 'case' or 'default', got '${this.peek().v}'`);
      }
    }
    this.expect('punct', '}');
    return { type: 'Switch', disc, cases };
  }

  // ---- Expressions ----

  private parseExpr(): Expr {
    const first = this.parseAssign();
    if (!this.is('punct', ',')) return first;
    const exprs: Expr[] = [first];
    while (this.eat('punct', ',')) exprs.push(this.parseAssign());
    return { type: 'Seq', exprs };
  }

  private tryParseArrow(): Expr | null {
    const save = this.pos;
    try {
      let params: Pattern[] = [];
      let rest: Pattern | null = null;
      if (this.is('id') && this.peek(1).k === 'punct' && this.peek(1).v === '=>') {
        params = [{ type: 'Id', name: this.next().v }];
      } else if (this.is('punct', '(')) {
        const parsed = this.parseParams();
        if (!this.is('punct', '=>')) {
          this.pos = save;
          return null;
        }
        params = parsed.params;
        rest = parsed.rest;
      } else {
        return null;
      }
      this.expect('punct', '=>');
      let body: Stmt[];
      if (this.eat('punct', '{')) {
        body = this.parseBlockBody();
      } else {
        body = [{ type: 'Return', value: this.parseAssign() }];
      }
      return { type: 'FnExpr', name: null, params, rest, body, isArrow: true };
    } catch {
      this.pos = save;
      return null;
    }
  }

  private parseAssign(): Expr {
    const arrow = this.tryParseArrow();
    if (arrow) return arrow;

    const left = this.parseCond();
    const t = this.peek();
    if (
      t.k === 'punct' &&
      ['=', '+=', '-=', '*=', '/=', '%=', '**=', '<<=', '>>=', '>>>=', '&=', '|=', '^=', '&&=', '||=', '??='].includes(t.v)
    ) {
      this.next();
      const right = this.parseAssign();
      return { type: 'Assign', op: t.v, left, right };
    }
    return left;
  }

  private parseCond(): Expr {
    const test = this.parseNullish();
    if (this.eat('punct', '?')) {
      const cons = this.parseAssign();
      this.expect('punct', ':');
      const alt = this.parseAssign();
      return { type: 'Cond', test, cons, alt };
    }
    return test;
  }

  private parseNullish(): Expr {
    let left = this.parseLogOr();
    while (this.eat('punct', '??')) left = { type: 'Logical', op: '??', left, right: this.parseLogOr() };
    return left;
  }
  private parseLogOr(): Expr {
    let left = this.parseLogAnd();
    while (this.eat('punct', '||')) left = { type: 'Logical', op: '||', left, right: this.parseLogAnd() };
    return left;
  }
  private parseLogAnd(): Expr {
    let left = this.parseBitOr();
    while (this.eat('punct', '&&')) left = { type: 'Logical', op: '&&', left, right: this.parseBitOr() };
    return left;
  }
  private parseBitOr(): Expr {
    let left = this.parseBitXor();
    while (this.eat('punct', '|')) left = { type: 'Binary', op: '|', left, right: this.parseBitXor() };
    return left;
  }
  private parseBitXor(): Expr {
    let left = this.parseBitAnd();
    while (this.eat('punct', '^')) left = { type: 'Binary', op: '^', left, right: this.parseBitAnd() };
    return left;
  }
  private parseBitAnd(): Expr {
    let left = this.parseEq();
    while (this.eat('punct', '&')) left = { type: 'Binary', op: '&', left, right: this.parseEq() };
    return left;
  }
  private parseEq(): Expr {
    let left = this.parseRel();
    while (this.is('punct', '==') || this.is('punct', '!=') || this.is('punct', '===') || this.is('punct', '!==')) {
      const op = this.next().v;
      left = { type: 'Binary', op, left, right: this.parseRel() };
    }
    return left;
  }
  private parseRel(): Expr {
    let left = this.parseShift();
    while (
      this.is('punct', '<') || this.is('punct', '<=') || this.is('punct', '>') || this.is('punct', '>=') ||
      this.is('kw', 'in') || this.is('kw', 'instanceof')
    ) {
      const op = this.next().v;
      left = { type: 'Binary', op, left, right: this.parseShift() };
    }
    return left;
  }
  private parseShift(): Expr {
    let left = this.parseAdd();
    while (this.is('punct', '<<') || this.is('punct', '>>') || this.is('punct', '>>>')) {
      const op = this.next().v;
      left = { type: 'Binary', op, left, right: this.parseAdd() };
    }
    return left;
  }
  private parseAdd(): Expr {
    let left = this.parseMul();
    while (this.is('punct', '+') || this.is('punct', '-')) {
      const op = this.next().v;
      left = { type: 'Binary', op, left, right: this.parseMul() };
    }
    return left;
  }
  private parseMul(): Expr {
    let left = this.parsePow();
    while (this.is('punct', '*') || this.is('punct', '/') || this.is('punct', '%')) {
      const op = this.next().v;
      left = { type: 'Binary', op, left, right: this.parsePow() };
    }
    return left;
  }
  private parsePow(): Expr {
    const base = this.parseUnary();
    if (this.eat('punct', '**')) {
      return { type: 'Binary', op: '**', left: base, right: this.parsePow() };
    }
    return base;
  }
  private parseUnary(): Expr {
    if (this.is('punct', '++') || this.is('punct', '--')) {
      const op = this.next().v as '++' | '--';
      return { type: 'Update', op, prefix: true, arg: this.parseUnary() };
    }
    if (
      this.is('punct', '+') || this.is('punct', '-') || this.is('punct', '!') || this.is('punct', '~') ||
      this.is('kw', 'typeof') || this.is('kw', 'void') || this.is('kw', 'delete')
    ) {
      const op = this.next().v;
      return { type: 'Unary', op, arg: this.parseUnary() };
    }
    return this.parsePostfix();
  }
  private parsePostfix(): Expr {
    let expr = this.parseCallOrMember(true);
    if ((this.is('punct', '++') || this.is('punct', '--')) && this.peek().line === this.prev().line) {
      const op = this.next().v as '++' | '--';
      expr = { type: 'Update', op, prefix: false, arg: expr };
    }
    return expr;
  }
  private parseArgs(): { expr: Expr; spread: boolean }[] {
    this.expect('punct', '(');
    const args: { expr: Expr; spread: boolean }[] = [];
    while (!this.is('punct', ')')) {
      const spread = this.eat('punct', '...');
      args.push({ expr: this.parseAssign(), spread });
      if (!this.eat('punct', ',')) break;
    }
    this.expect('punct', ')');
    return args;
  }
  private parseCallOrMember(allowCall: boolean): Expr {
    let expr: Expr;
    if (this.eat('kw', 'new')) {
      const callee = this.parseCallOrMember(false);
      const args = this.is('punct', '(') ? this.parseArgs() : [];
      expr = { type: 'New', callee, args };
    } else {
      expr = this.parsePrimary();
    }
    while (true) {
      if (this.eat('punct', '?.')) {
        if (this.is('punct', '[')) {
          this.next();
          const prop = this.parseExpr();
          this.expect('punct', ']');
          expr = { type: 'Member', obj: expr, prop, computed: true, optional: true };
        } else if (allowCall && this.is('punct', '(')) {
          expr = { type: 'Call', callee: expr, args: this.parseArgs(), optional: true };
        } else {
          const pt = this.next();
          if (pt.k !== 'id' && pt.k !== 'kw') throw new SyntaxError(`Expected property name, got '${pt.v}'`);
          expr = { type: 'Member', obj: expr, prop: pt.v, computed: false, optional: true };
        }
      } else if (this.eat('punct', '.')) {
        const pt = this.next();
        if (pt.k !== 'id' && pt.k !== 'kw') throw new SyntaxError(`Expected property name, got '${pt.v}'`);
        expr = { type: 'Member', obj: expr, prop: pt.v, computed: false, optional: false };
      } else if (this.eat('punct', '[')) {
        const prop = this.parseExpr();
        this.expect('punct', ']');
        expr = { type: 'Member', obj: expr, prop, computed: true, optional: false };
      } else if (allowCall && this.is('punct', '(')) {
        expr = { type: 'Call', callee: expr, args: this.parseArgs(), optional: false };
      } else {
        break;
      }
    }
    return expr;
  }

  private parsePrimary(): Expr {
    const t = this.peek();
    if (t.k === 'num') {
      this.next();
      return { type: 'Lit', value: Number(t.v) };
    }
    if (t.k === 'bigint') {
      this.next();
      return { type: 'Lit', value: BigInt(t.v) };
    }
    if (t.k === 'str') {
      this.next();
      return { type: 'Lit', value: t.v };
    }
    if (t.k === 'regex') {
      this.next();
      return { type: 'Lit', value: new RegExp(t.v, t.flags) };
    }
    if (t.k === 'tpl') {
      this.next();
      return { type: 'Template', parts: [t.v], exprs: [] };
    }
    if (t.k === 'tpl_head') {
      const parts: string[] = [this.next().v];
      const exprs: Expr[] = [];
      while (true) {
        exprs.push(this.parseExpr());
        if (this.is('tpl_mid')) {
          parts.push(this.next().v);
          continue;
        }
        parts.push(this.expect('tpl_tail').v);
        break;
      }
      return { type: 'Template', parts, exprs };
    }
    if (this.eat('kw', 'true')) return { type: 'Lit', value: true };
    if (this.eat('kw', 'false')) return { type: 'Lit', value: false };
    if (this.eat('kw', 'null')) return { type: 'Lit', value: null };
    if (this.eat('kw', 'undefined')) return { type: 'Lit', value: undefined };
    if (t.k === 'id') {
      this.next();
      return { type: 'Id', name: t.v };
    }
    if (this.eat('punct', '(')) {
      const e = this.parseExpr();
      this.expect('punct', ')');
      return e;
    }
    if (this.eat('punct', '[')) {
      const elements: ({ spread?: Expr } | Expr | null)[] = [];
      while (!this.is('punct', ']')) {
        if (this.eat('punct', ',')) {
          elements.push(null);
          continue;
        }
        if (this.eat('punct', '...')) {
          elements.push({ spread: this.parseAssign() });
        } else {
          elements.push(this.parseAssign());
        }
        if (!this.eat('punct', ',')) break;
      }
      this.expect('punct', ']');
      return { type: 'Array', elements };
    }
    if (this.eat('punct', '{')) {
      const props: ({ spread: Expr } | { key: string | Expr; computed: boolean; value: Expr })[] = [];
      while (!this.is('punct', '}')) {
        if (this.eat('punct', '...')) {
          props.push({ spread: this.parseAssign() });
        } else if (this.eat('punct', '[')) {
          const keyExpr = this.parseAssign();
          this.expect('punct', ']');
          if (this.is('punct', '(')) {
            const { params, rest } = this.parseParams();
            this.expect('punct', '{');
            const body = this.parseBlockBody();
            props.push({ key: keyExpr, computed: true, value: { type: 'FnExpr', name: null, params, rest, body, isArrow: false } });
          } else {
            this.expect('punct', ':');
            props.push({ key: keyExpr, computed: true, value: this.parseAssign() });
          }
        } else {
          const kt = this.next();
          if (kt.k !== 'id' && kt.k !== 'kw' && kt.k !== 'str' && kt.k !== 'num') {
            throw new SyntaxError(`Expected object key, got '${kt.v}'`);
          }
          if (this.eat('punct', ':')) {
            props.push({ key: kt.v, computed: false, value: this.parseAssign() });
          } else if (this.is('punct', '(')) {
            const { params, rest } = this.parseParams();
            this.expect('punct', '{');
            const body = this.parseBlockBody();
            props.push({ key: kt.v, computed: false, value: { type: 'FnExpr', name: null, params, rest, body, isArrow: false } });
          } else {
            props.push({ key: kt.v, computed: false, value: { type: 'Id', name: kt.v } });
          }
        }
        if (!this.eat('punct', ',')) break;
      }
      this.expect('punct', '}');
      return { type: 'Object', props };
    }
    if (this.eat('kw', 'function')) {
      const name = this.is('id') ? this.next().v : null;
      const { params, rest } = this.parseParams();
      this.expect('punct', '{');
      const body = this.parseBlockBody();
      return { type: 'FnExpr', name, params, rest, body, isArrow: false };
    }
    throw new SyntaxError(`Unexpected token '${t.v || t.k}'`);
  }
}

// ---------------------------------------------------------------------------
// Tree-Walk Evaluator
// ---------------------------------------------------------------------------

interface Env {
  vars: Map<string, { val: unknown; isConst: boolean }>;
  parent: Env | null;
}

class ControlSignal {
  constructor(readonly kind: 'break' | 'continue' | 'return', readonly value: unknown = undefined) {}
}

function isBlockedKey(key: unknown): boolean {
  return typeof key === 'string' && BLOCKED_KEYS.has(key);
}

function assertSafeKey(key: unknown, isWrite = false): void {
  if (isBlockedKey(key)) {
    throw new TypeError(`Access to '${String(key)}' is forbidden in sandbox`);
  }
  if (isWrite && key === '__proto__') {
    throw new TypeError('Prototype mutation is forbidden in sandbox');
  }
}

export function safeJsEval(code: string, opts: SafeJsEvalOptions = {}): SafeJsEvalResult {
  const maxSteps = Math.max(100, opts.maxSteps ?? DEFAULT_MAX_STEPS);
  const outChars = Math.max(64, opts.outChars ?? DEFAULT_OUT_CHARS);
  const now = opts.now ?? Date.now();
  const out: string[] = [];
  let steps = 0;

  const tick = (): void => {
    steps += 1;
    if (steps > maxSteps) throw new Error('timed out (step limit exceeded)');
  };

  const print = (...args: unknown[]): void => {
    out.push(args.map((x) => (typeof x === 'string' ? x : show(x))).join(' '));
  };

  const RealDate = Date;
  class FixedDate extends RealDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(now);
      else super(...(args as [string | number | Date]));
    }
    static override now(): number {
      return now;
    }
  }
  FixedDate.UTC = RealDate.UTC;
  FixedDate.parse = RealDate.parse;

  const SafeObject = Object.freeze({
    keys: Object.keys,
    values: Object.values,
    entries: Object.entries,
    fromEntries: (entries: Iterable<[PropertyKey, unknown]>) => {
      const obj: Record<string, unknown> = {};
      for (const [k, v] of entries) {
        const key = String(k);
        if (BLOCKED_KEYS.has(key)) continue;
        obj[key] = v;
      }
      return obj;
    },
    assign: (target: Record<string, unknown>, ...sources: Record<string, unknown>[]) => {
      for (const s of sources) {
        if (!s || typeof s !== 'object') continue;
        for (const k of Object.keys(s)) {
          if (BLOCKED_KEYS.has(k)) continue;
          target[k] = s[k];
        }
      }
      return target;
    },
    freeze: Object.freeze,
    is: Object.is,
    create: (proto: object | null) => Object.create(proto === null ? null : Object.prototype),
  });

  const globals = new Map<string, { val: unknown; isConst: boolean }>([
    ['Math', { val: Math, isConst: true }],
    ['Number', { val: Number, isConst: true }],
    ['String', { val: String, isConst: true }],
    ['Boolean', { val: Boolean, isConst: true }],
    ['Array', { val: Array, isConst: true }],
    ['Object', { val: SafeObject, isConst: true }],
    ['JSON', { val: JSON, isConst: true }],
    ['BigInt', { val: BigInt, isConst: true }],
    ['Set', { val: Set, isConst: true }],
    ['Map', { val: Map, isConst: true }],
    ['RegExp', { val: RegExp, isConst: true }],
    ['Date', { val: FixedDate, isConst: true }],
    ['Error', { val: Error, isConst: true }],
    ['TypeError', { val: TypeError, isConst: true }],
    ['RangeError', { val: RangeError, isConst: true }],
    ['parseInt', { val: parseInt, isConst: true }],
    ['parseFloat', { val: parseFloat, isConst: true }],
    ['isNaN', { val: isNaN, isConst: true }],
    ['isFinite', { val: isFinite, isConst: true }],
    ['Infinity', { val: Infinity, isConst: true }],
    ['NaN', { val: NaN, isConst: true }],
    ['undefined', { val: undefined, isConst: true }],
    ['print', { val: print, isConst: true }],
    ['console', { val: Object.freeze({ log: print, info: print, warn: print, error: print }), isConst: true }],
  ]);

  const ALLOWED_CTORS = new Set<unknown>([
    FixedDate, Set, Map, Array, RegExp, Error, TypeError, RangeError, Number, String, Boolean,
  ]);

  const rootEnv: Env = { vars: globals, parent: null };

  const lookup = (env: Env, name: string): { val: unknown; isConst: boolean } | null => {
    let cur: Env | null = env;
    while (cur) {
      const hit = cur.vars.get(name);
      if (hit) return hit;
      cur = cur.parent;
    }
    return null;
  };

  const defineVar = (env: Env, name: string, val: unknown, isConst: boolean): void => {
    if (BLOCKED_KEYS.has(name)) throw new TypeError(`Cannot bind '${name}'`);
    env.vars.set(name, { val, isConst });
  };

  const assignVar = (env: Env, name: string, val: unknown): void => {
    const slot = lookup(env, name);
    if (!slot) throw new ReferenceError(`${name} is not defined`);
    if (slot.isConst) throw new TypeError(`Assignment to constant variable '${name}'`);
    slot.val = val;
  };

  const bindPattern = (env: Env, pat: Pattern, value: unknown, isConst: boolean, mode: 'decl' | 'assign'): void => {
    const setId = (name: string, val: unknown): void => {
      if (mode === 'decl') defineVar(env, name, val, isConst);
      else assignVar(env, name, val);
    };
    if (pat.type === 'Id') {
      setId(pat.name, value);
      return;
    }
    if (pat.type === 'DefaultPat') {
      const resolved = value === undefined ? evalExpr(pat.def, env) : value;
      bindPattern(env, pat.target, resolved, isConst, mode);
      return;
    }
    if (pat.type === 'ArrayPat') {
      const arr = Array.isArray(value) ? value : Array.from(value as Iterable<unknown>);
      for (let i = 0; i < pat.elements.length; i++) {
        const el = pat.elements[i];
        if (el) bindPattern(env, el, arr[i], isConst, mode);
      }
      if (pat.rest) {
        bindPattern(env, pat.rest, arr.slice(pat.elements.length), isConst, mode);
      }
      return;
    }
    if (pat.type === 'ObjectPat') {
      if (value === null || value === undefined) throw new TypeError('Cannot destructure null or undefined');
      const src = value as Record<string, unknown>;
      const used = new Set<string>();
      for (const p of pat.props) {
        const key = p.computed ? String(evalExpr(p.computed, env)) : p.key;
        assertSafeKey(key);
        used.add(key);
        bindPattern(env, p.value, src[key], isConst, mode);
      }
      if (pat.rest) {
        const restObj: Record<string, unknown> = {};
        for (const k of Object.keys(src)) {
          if (!used.has(k) && !BLOCKED_KEYS.has(k)) restObj[k] = src[k];
        }
        bindPattern(env, pat.rest, restObj, isConst, mode);
      }
    }
  };

  const exprToPattern = (e: Expr): Pattern | null => {
    if (e.type === 'Id') return { type: 'Id', name: e.name };
    if (e.type === 'Array') {
      const elements: (Pattern | null)[] = [];
      let rest: Pattern | null = null;
      for (const item of e.elements) {
        if (item === null) {
          elements.push(null);
        } else if ('spread' in item && item.spread) {
          rest = exprToPattern(item.spread);
          if (!rest) return null;
        } else {
          const p = exprToPattern(item as Expr);
          if (!p) return null;
          elements.push(p);
        }
      }
      return { type: 'ArrayPat', elements, rest };
    }
    if (e.type === 'Object') {
      const props: { key: string; value: Pattern; computed?: Expr }[] = [];
      let rest: Pattern | null = null;
      for (const p of e.props) {
        if ('spread' in p) {
          rest = exprToPattern(p.spread);
          if (!rest) return null;
        } else {
          const vp = exprToPattern(p.value);
          if (!vp) return null;
          if (p.computed) props.push({ key: '', value: vp, computed: p.key as Expr });
          else props.push({ key: p.key as string, value: vp });
        }
      }
      return { type: 'ObjectPat', props, rest };
    }
    return null;
  };

  const makeFn = (
    name: string | null,
    params: Pattern[],
    rest: Pattern | null,
    body: Stmt[],
    closure: Env,
  ): ((...args: unknown[]) => unknown) => {
    const fn = (...args: unknown[]): unknown => {
      tick();
      const fnEnv: Env = { vars: new Map(), parent: closure };
      if (name) defineVar(fnEnv, name, fn, true);
      for (let i = 0; i < params.length; i++) {
        bindPattern(fnEnv, params[i]!, args[i], false, 'decl');
      }
      if (rest) {
        bindPattern(fnEnv, rest, args.slice(params.length), false, 'decl');
      }
      const res = execBlock(body, fnEnv);
      if (res instanceof ControlSignal && res.kind === 'return') return res.value;
      return undefined;
    };
    return fn;
  };

  const evalBinary = (op: string, l: unknown, r: unknown): unknown => {
    const bothBig = typeof l === 'bigint' && typeof r === 'bigint';
    switch (op) {
      case '+':
        if (bothBig) return (l as bigint) + (r as bigint);
        return (l as number) + (r as number);
      case '-': return bothBig ? (l as bigint) - (r as bigint) : (l as number) - (r as number);
      case '*': return bothBig ? (l as bigint) * (r as bigint) : (l as number) * (r as number);
      case '/': return bothBig ? (l as bigint) / (r as bigint) : (l as number) / (r as number);
      case '%': return bothBig ? (l as bigint) % (r as bigint) : (l as number) % (r as number);
      case '**': return bothBig ? (l as bigint) ** (r as bigint) : (l as number) ** (r as number);
      case '&': return bothBig ? (l as bigint) & (r as bigint) : (l as number) & (r as number);
      case '|': return bothBig ? (l as bigint) | (r as bigint) : (l as number) | (r as number);
      case '^': return bothBig ? (l as bigint) ^ (r as bigint) : (l as number) ^ (r as number);
      case '<<': return (l as number) << (r as number);
      case '>>': return (l as number) >> (r as number);
      case '>>>': return (l as number) >>> (r as number);
      // eslint-disable-next-line eqeqeq
      case '==': return l == r;
      // eslint-disable-next-line eqeqeq
      case '!=': return l != r;
      case '===': return l === r;
      case '!==': return l !== r;
      case '<': return (l as number) < (r as number);
      case '<=': return (l as number) <= (r as number);
      case '>': return (l as number) > (r as number);
      case '>=': return (l as number) >= (r as number);
      case 'in': {
        assertSafeKey(l);
        return (l as string) in (r as object);
      }
      case 'instanceof': return l instanceof (r as new (...a: unknown[]) => unknown);
      default: throw new SyntaxError(`Unsupported operator '${op}'`);
    }
  };

  const applyAssign = (lhs: Expr | Pattern, op: string, rhsExpr: Expr, env: Env): unknown => {
    const compute = (cur: unknown, rhs: unknown): unknown => {
      if (op === '=') return rhs;
      if (op === '&&=') return cur ? rhs : cur;
      if (op === '||=') return cur ? cur : rhs;
      if (op === '??=') return cur !== null && cur !== undefined ? cur : rhs;
      return evalBinary(op.slice(0, -1), cur, rhs);
    };

    if ('type' in lhs && (lhs.type === 'ArrayPat' || lhs.type === 'ObjectPat' || lhs.type === 'DefaultPat')) {
      const rhs = evalExpr(rhsExpr, env);
      bindPattern(env, lhs, rhs, false, 'assign');
      return rhs;
    }
    const e = lhs as Expr;
    if (op === '=' && (e.type === 'Array' || e.type === 'Object')) {
      const pat = exprToPattern(e);
      if (!pat) throw new SyntaxError('Invalid destructuring assignment target');
      const rhs = evalExpr(rhsExpr, env);
      bindPattern(env, pat, rhs, false, 'assign');
      return rhs;
    }
    if (e.type === 'Id') {
      if (op === '=') {
        const rhs = evalExpr(rhsExpr, env);
        assignVar(env, e.name, rhs);
        return rhs;
      }
      const slot = lookup(env, e.name);
      if (!slot) throw new ReferenceError(`${e.name} is not defined`);
      if (slot.isConst) throw new TypeError(`Assignment to constant variable '${e.name}'`);
      if ((op === '&&=' && !slot.val) || (op === '||=' && slot.val) || (op === '??=' && slot.val != null)) {
        return slot.val;
      }
      const nextVal = compute(slot.val, evalExpr(rhsExpr, env));
      slot.val = nextVal;
      return nextVal;
    }
    if (e.type === 'Member' && !e.optional) {
      const obj = evalExpr(e.obj, env) as Record<string | number, unknown>;
      if (obj === null || obj === undefined) throw new TypeError('Cannot set property of null or undefined');
      const key = e.computed ? evalExpr(e.prop as Expr, env) : (e.prop as string);
      assertSafeKey(key, true);
      const cur = obj[key as string];
      if ((op === '&&=' && !cur) || (op === '||=' && cur) || (op === '??=' && cur != null)) return cur;
      const nextVal = compute(cur, evalExpr(rhsExpr, env));
      obj[key as string] = nextVal;
      return nextVal;
    }
    throw new SyntaxError('Invalid assignment target');
  };

  const evalArgs = (args: { expr: Expr; spread: boolean }[], env: Env): unknown[] => {
    const outArgs: unknown[] = [];
    for (const a of args) {
      const val = evalExpr(a.expr, env);
      if (a.spread) outArgs.push(...(val as Iterable<unknown>));
      else outArgs.push(val);
    }
    return outArgs;
  };

  const evalExpr = (e: Expr, env: Env): unknown => {
    tick();
    switch (e.type) {
      case 'Lit': return e.value;
      case 'Id': {
        const slot = lookup(env, e.name);
        if (!slot) throw new ReferenceError(`${e.name} is not defined`);
        return slot.val;
      }
      case 'Template': {
        let s = e.parts[0]!;
        for (let i = 0; i < e.exprs.length; i++) {
          s += String(evalExpr(e.exprs[i]!, env)) + e.parts[i + 1]!;
        }
        return s;
      }
      case 'Array': {
        const arr: unknown[] = [];
        for (const item of e.elements) {
          if (item === null) arr.push(undefined);
          else if ('spread' in item && item.spread) arr.push(...(evalExpr(item.spread, env) as Iterable<unknown>));
          else arr.push(evalExpr(item as Expr, env));
        }
        return arr;
      }
      case 'Object': {
        const obj: Record<string, unknown> = {};
        for (const p of e.props) {
          if ('spread' in p) {
            const s = evalExpr(p.spread, env) as Record<string, unknown>;
            if (s && typeof s === 'object') {
              for (const k of Object.keys(s)) {
                if (!BLOCKED_KEYS.has(k)) obj[k] = s[k];
              }
            }
          } else {
            const k = p.computed ? String(evalExpr(p.key as Expr, env)) : (p.key as string);
            assertSafeKey(k, true);
            obj[k] = evalExpr(p.value, env);
          }
        }
        return obj;
      }
      case 'FnExpr':
        return makeFn(e.name, e.params, e.rest, e.body, env);
      case 'Unary': {
        if (e.op === 'typeof' && e.arg.type === 'Id') {
          const slot = lookup(env, e.arg.name);
          return slot ? typeof slot.val : 'undefined';
        }
        if (e.op === 'delete') {
          if (e.arg.type === 'Member' && !e.arg.optional) {
            const obj = evalExpr(e.arg.obj, env) as Record<string, unknown>;
            const key = e.arg.computed ? String(evalExpr(e.arg.prop as Expr, env)) : (e.arg.prop as string);
            assertSafeKey(key, true);
            return delete obj[key];
          }
          return true;
        }
        const v = evalExpr(e.arg, env);
        switch (e.op) {
          case '+': return +(v as number);
          case '-': return typeof v === 'bigint' ? -v : -(v as number);
          case '!': return !v;
          case '~': return typeof v === 'bigint' ? ~v : ~(v as number);
          case 'typeof': return typeof v;
          case 'void': return undefined;
          default: throw new SyntaxError(`Unsupported unary '${e.op}'`);
        }
      }
      case 'Update': {
        const delta = e.op === '++' ? 1 : -1;
        if (e.arg.type === 'Id') {
          const slot = lookup(env, e.arg.name);
          if (!slot) throw new ReferenceError(`${e.arg.name} is not defined`);
          if (slot.isConst) throw new TypeError(`Assignment to constant variable '${e.arg.name}'`);
          const oldVal = typeof slot.val === 'bigint' ? slot.val : Number(slot.val);
          const nextVal = typeof oldVal === 'bigint' ? oldVal + BigInt(delta) : oldVal + delta;
          slot.val = nextVal;
          return e.prefix ? nextVal : oldVal;
        }
        if (e.arg.type === 'Member' && !e.arg.optional) {
          const obj = evalExpr(e.arg.obj, env) as Record<string, unknown>;
          const key = e.arg.computed ? evalExpr(e.arg.prop as Expr, env) : (e.arg.prop as string);
          assertSafeKey(key, true);
          const oldVal = typeof obj[key as string] === 'bigint' ? (obj[key as string] as bigint) : Number(obj[key as string]);
          const nextVal = typeof oldVal === 'bigint' ? oldVal + BigInt(delta) : oldVal + delta;
          obj[key as string] = nextVal;
          return e.prefix ? nextVal : oldVal;
        }
        throw new SyntaxError('Invalid update target');
      }
      case 'Binary':
        return evalBinary(e.op, evalExpr(e.left, env), evalExpr(e.right, env));
      case 'Logical': {
        const l = evalExpr(e.left, env);
        if (e.op === '&&') return l ? evalExpr(e.right, env) : l;
        if (e.op === '||') return l ? l : evalExpr(e.right, env);
        return l !== null && l !== undefined ? l : evalExpr(e.right, env);
      }
      case 'Assign':
        return applyAssign(e.left, e.op, e.right, env);
      case 'Cond':
        return evalExpr(e.test, env) ? evalExpr(e.cons, env) : evalExpr(e.alt, env);
      case 'Member': {
        const obj = evalExpr(e.obj, env);
        if (obj === null || obj === undefined) {
          if (e.optional) return undefined;
          throw new TypeError(`Cannot read properties of ${String(obj)}`);
        }
        const key = e.computed ? evalExpr(e.prop as Expr, env) : (e.prop as string);
        assertSafeKey(key);
        return (obj as Record<string | number, unknown>)[key as string];
      }
      case 'Call': {
        if (e.callee.type === 'Member') {
          const obj = evalExpr(e.callee.obj, env);
          if (obj === null || obj === undefined) {
            if (e.callee.optional || e.optional) return undefined;
            throw new TypeError(`Cannot read properties of ${String(obj)}`);
          }
          const key = e.callee.computed ? evalExpr(e.callee.prop as Expr, env) : (e.callee.prop as string);
          assertSafeKey(key);
          const fn = (obj as Record<string | number, unknown>)[key as string];
          if (fn === null || fn === undefined) {
            if (e.optional) return undefined;
            throw new TypeError(`${String(key)} is not a function`);
          }
          if (typeof fn !== 'function') throw new TypeError(`${String(key)} is not a function`);
          return (fn as (...a: unknown[]) => unknown).apply(obj, evalArgs(e.args, env));
        }
        const fn = evalExpr(e.callee, env);
        if (fn === null || fn === undefined) {
          if (e.optional) return undefined;
          throw new TypeError('Value is not a function');
        }
        if (typeof fn !== 'function') throw new TypeError('Value is not a function');
        return (fn as (...a: unknown[]) => unknown)(...evalArgs(e.args, env));
      }
      case 'New': {
        const ctor = evalExpr(e.callee, env);
        if (typeof ctor !== 'function' || !ALLOWED_CTORS.has(ctor)) {
          throw new TypeError('Constructor is not allowed in sandbox');
        }
        const args = evalArgs(e.args, env);
        return new (ctor as new (...a: unknown[]) => unknown)(...args);
      }
      case 'Seq': {
        let last: unknown = undefined;
        for (const sub of e.exprs) last = evalExpr(sub, env);
        return last;
      }
    }
  };

  const execBlock = (stmts: Stmt[], env: Env): unknown => {
    // Hoist function declarations in this block
    for (const st of stmts) {
      if (st.type === 'FnDecl') {
        defineVar(env, st.name, makeFn(st.name, st.params, st.rest, st.body, env), false);
      }
    }
    let last: unknown = undefined;
    for (const st of stmts) {
      if (st.type === 'FnDecl') continue;
      const res = execStmt(st, env);
      if (res instanceof ControlSignal) return res;
      if (st.type === 'ExprStmt' || st.type === 'Block' || st.type === 'If' || st.type === 'Try') {
        last = res;
      } else {
        last = undefined;
      }
    }
    return last;
  };

  const execStmt = (st: Stmt, env: Env): unknown => {
    tick();
    switch (st.type) {
      case 'Empty': return undefined;
      case 'Block': return execBlock(st.body, { vars: new Map(), parent: env });
      case 'ExprStmt': return evalExpr(st.expr, env);
      case 'VarDecl':
        for (const d of st.decls) {
          const val = d.init ? evalExpr(d.init, env) : undefined;
          bindPattern(env, d.pat, val, st.kind === 'const', 'decl');
        }
        return undefined;
      case 'FnDecl':
        defineVar(env, st.name, makeFn(st.name, st.params, st.rest, st.body, env), false);
        return undefined;
      case 'If':
        if (evalExpr(st.test, env)) return execStmt(st.cons, env);
        return st.alt ? execStmt(st.alt, env) : undefined;
      case 'While': {
        while (evalExpr(st.test, env)) {
          tick();
          const res = execStmt(st.body, env);
          if (res instanceof ControlSignal) {
            if (res.kind === 'break') break;
            if (res.kind === 'continue') continue;
            return res;
          }
        }
        return undefined;
      }
      case 'DoWhile': {
        do {
          tick();
          const res = execStmt(st.body, env);
          if (res instanceof ControlSignal) {
            if (res.kind === 'break') break;
            if (res.kind === 'continue') continue;
            return res;
          }
        } while (evalExpr(st.test, env));
        return undefined;
      }
      case 'For': {
        const loopEnv: Env = { vars: new Map(), parent: env };
        if (st.init) {
          if ('kind' in st.init && st.init.type === 'VarDecl') execStmt(st.init, loopEnv);
          else evalExpr(st.init as Expr, loopEnv);
        }
        while (!st.test || evalExpr(st.test, loopEnv)) {
          tick();
          const res = execStmt(st.body, loopEnv);
          if (res instanceof ControlSignal) {
            if (res.kind === 'break') break;
            if (res.kind === 'continue') {
              if (st.upd) evalExpr(st.upd, loopEnv);
              continue;
            }
            return res;
          }
          if (st.upd) evalExpr(st.upd, loopEnv);
        }
        return undefined;
      }
      case 'ForOf': {
        const iterable = evalExpr(st.right, env) as Iterable<unknown>;
        for (const item of iterable) {
          tick();
          const iterEnv: Env = st.kind ? { vars: new Map(), parent: env } : env;
          if (st.kind) bindPattern(iterEnv, st.pat as Pattern, item, st.kind === 'const', 'decl');
          else {
            const pat = exprToPattern(st.pat as Expr);
            if (!pat) throw new SyntaxError('Invalid for-of target');
            bindPattern(iterEnv, pat, item, false, 'assign');
          }
          const res = execStmt(st.body, iterEnv);
          if (res instanceof ControlSignal) {
            if (res.kind === 'break') break;
            if (res.kind === 'continue') continue;
            return res;
          }
        }
        return undefined;
      }
      case 'ForIn': {
        const obj = evalExpr(st.right, env) as Record<string, unknown>;
        for (const k in obj) {
          tick();
          const iterEnv: Env = st.kind ? { vars: new Map(), parent: env } : env;
          if (st.kind) bindPattern(iterEnv, st.pat as Pattern, k, st.kind === 'const', 'decl');
          else {
            const pat = exprToPattern(st.pat as Expr);
            if (!pat) throw new SyntaxError('Invalid for-in target');
            bindPattern(iterEnv, pat, k, false, 'assign');
          }
          const res = execStmt(st.body, iterEnv);
          if (res instanceof ControlSignal) {
            if (res.kind === 'break') break;
            if (res.kind === 'continue') continue;
            return res;
          }
        }
        return undefined;
      }
      case 'Break': return new ControlSignal('break');
      case 'Continue': return new ControlSignal('continue');
      case 'Return': return new ControlSignal('return', st.value ? evalExpr(st.value, env) : undefined);
      case 'Throw': throw evalExpr(st.value, env);
      case 'Try': {
        let outRes: unknown = undefined;
        try {
          outRes = execBlock(st.block, { vars: new Map(), parent: env });
        } catch (err) {
          if (err instanceof Error && err.message === 'timed out (step limit exceeded)') throw err;
          if (st.catchBlock) {
            const catchEnv: Env = { vars: new Map(), parent: env };
            if (st.catchParam) bindPattern(catchEnv, st.catchParam, err, false, 'decl');
            outRes = execBlock(st.catchBlock, catchEnv);
          } else if (!st.finallyBlock) {
            throw err;
          }
        } finally {
          if (st.finallyBlock) {
            const finRes = execBlock(st.finallyBlock, { vars: new Map(), parent: env });
            if (finRes instanceof ControlSignal) outRes = finRes;
          }
        }
        return outRes;
      }
      case 'Switch': {
        const d = evalExpr(st.disc, env);
        let matched = false;
        let defaultIdx = -1;
        for (let i = 0; i < st.cases.length; i++) {
          const c = st.cases[i]!;
          if (c.test === null) {
            defaultIdx = i;
            continue;
          }
          if (!matched && evalExpr(c.test, env) === d) matched = true;
          if (matched) {
            const res = execBlock(c.body, env);
            if (res instanceof ControlSignal) {
              if (res.kind === 'break') return undefined;
              return res;
            }
          }
        }
        if (!matched && defaultIdx >= 0) {
          for (let i = defaultIdx; i < st.cases.length; i++) {
            const res = execBlock(st.cases[i]!.body, env);
            if (res instanceof ControlSignal) {
              if (res.kind === 'break') return undefined;
              return res;
            }
          }
        }
        return undefined;
      }
    }
  };

  try {
    const trimmed = String(code ?? '').trim();
    if (!trimmed) return { ok: true, text: '(no value)' };
    const tokens = tokenize(trimmed);
    const ast = new Parser(tokens).parseProgram();
    const val = execBlock(ast, rootEnv);
    const last = show(val);
    if (last !== undefined && !(out.length && val === undefined)) out.push(last);
    let text = out.length ? out.join('\n') : '(no value)';
    if (text.length > outChars) text = `${text.slice(0, outChars)} …[cut]`;
    return { ok: true, text };
  } catch (e) {
    const err = e as { name?: string; message?: string };
    const msg =
      err?.message === 'timed out (step limit exceeded)'
        ? 'Error: timed out (step limit exceeded)'
        : `Error: ${err?.name || 'Error'}: ${err?.message || String(e)}`;
    return { ok: false, text: msg.length > outChars ? `${msg.slice(0, outChars)} …[cut]` : msg };
  }
}
