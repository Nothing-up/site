import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { browserToolkit, isDirectNoToolPrompt, selectBrowserTools } from '@/lib/flagship/browserTools';
import { askFlagship, hasDegenerateRepetition, parseBracketToolCalls, Reader } from '@/lib/flagship/chat';
import type { FlagshipBundle } from '@/lib/flagship/bundle';
import { safeJsEval } from '@/lib/tiny/safeJsEval';
import {
  NED_KELLY_SYSTEM_PROMPT,
  PRESETS,
  SAMPLING_DEFAULTS,
  SAMPLING_SLOT,
} from '@/lib/chatConsoleModel';
import {
  formatVerifiedReceiptMarkdown,
  parseSlashCommand,
  SLASH_COMMANDS,
} from '@/lib/chatCommands';
import { SayMeta } from '@/components/chat/ChatTurns';
import { buildFlagshipTurns, isFollowUpPrompt } from '@/components/chat/hooks/useChatTurnRunner';

function makeCharTokenizer() {
  const pieces = new Map<string, number>([
    ['<end>', 1],
    ['<tool_call>', 2],
    ['</tool_call>', 3],
    ['<think>', 4],
    ['</think>', 5],
    ['<answer>', 6],
    ['</answer>', 7],
  ]);
  const idToStr = new Map<number, string>();
  for (const [k, v] of pieces) idToStr.set(v, k);
  let nextId = 100;

  const encode = (text: string): number[] => {
    const out: number[] = [];
    let i = 0;
    while (i < text.length) {
      let matched = false;
      for (const [p, id] of pieces) {
        if (text.startsWith(p, i)) {
          out.push(id);
          i += p.length
          matched = true;
          break;
        }
      }
      if (!matched) {
        const ch = text[i]!;
        let id = pieces.get(ch);
        if (id === undefined) {
          id = nextId++;
          pieces.set(ch, id);
          idToStr.set(id, ch);
        }
        out.push(id);
        i += 1;
      }
    }
    return out;
  };
  const decode = (ids: number[]): string => ids.map((id) => idToStr.get(id) ?? '').join('');
  return {
    encode,
    decode,
    pieceId: (s: string) => pieces.get(s) ?? null,
    stopIds: (marks: string[]) => marks.map((m) => pieces.get(m)).filter((x): x is number => x !== undefined),
  };
}

function makeSequenceBundle(
  buildSequence: (tok: ReturnType<typeof makeCharTokenizer>) => number[],
  opts?: { backend?: 'webgpu' | 'cpu'; ctx?: number },
) {
  const tok = makeCharTokenizer();
  const vocabSize = 2048;
  const seq = buildSequence(tok);
  let cursor = 0;
  let decodeSteps = 0;
  const ansTail = tok.encode('<answer>');
  let history: number[] = [];
  let emitting = false;

  const runtime = {
    backend: opts?.backend ?? ('cpu' as const),
    reset: () => {
      cursor = 0;
      decodeSteps = 0;
      history = [];
      emitting = false;
    },
    step: (tokenId: number, stepOpts?: { skipLogits?: boolean }) => {
      history.push(tokenId);
      const isAnsEnd =
        !emitting &&
        history.length >= ansTail.length &&
        ansTail.every((t, k) => history[history.length - ansTail.length + k] === t);
      if (isAnsEnd) {
        emitting = true;
      } else if (emitting) {
        decodeSteps += 1;
      }
      if (stepOpts?.skipLogits) return new Float32Array(0);
      const logits = new Float32Array(vocabSize).fill(-100);
      if (!emitting) {
        logits[0] = 100;
        return logits;
      }
      const next = seq[cursor % seq.length]!;
      cursor += 1;
      logits[next] = 100;
      return logits;
    },
  };

  const bundle = {
    manifest: { model: { max_position_embeddings: opts?.ctx ?? 2048, vocab_size: vocabSize } },
    tok,
    cpu: runtime,
    runtime,
    backend: opts?.backend,
  } as unknown as FlagshipBundle;

  return { bundle, tok, getDecodeSteps: () => decodeSteps };
}

describe('Workstream C: default browser toolkit excludes browser.read_page', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exposes js.eval and browser.time (with browser.js alias) and works without page option', async () => {
    const kit = browserToolkit({ now: new Date('2026-12-18T10:00:00+10:00').getTime() });
    expect(kit.tools.map((t) => t.name)).toEqual(['js.eval', 'browser.time']);
    expect(kit.has('browser.read_page')).toBe(false);
    expect(kit.has('js.eval')).toBe(true);
    expect(kit.has('browser.js')).toBe(true);
    expect(kit.has('browser.time')).toBe(true);
    expect(kit.tools.find((t) => t.name === 'js.eval')!.parameters.required).toEqual(['code']);

    expect(await kit.run('browser.read_page', {})).toMatch(/^Error: no tool named/);
    expect(await kit.run('js.eval', {})).toBe('Error: missing code');
    expect(await kit.run('js.eval', { code: '(18 / 32) * 103.1' })).toBe('57.99375');
    expect(await kit.run('browser.js', { code: '37 * 41 + 1901' })).toBe('3418');
    expect(await kit.run('browser.time', {})).toContain('Australia/Brisbane');
  });

  it('uses an explicit runJs mock when provided to browserToolkit', async () => {
    const runJs = vi.fn(async () => ({ ok: true, text: 'mocked-42' }));
    const kit = browserToolkit({ runJs });
    expect(await kit.run('js.eval', { code: '40 + 2' })).toBe('mocked-42');
    expect(runJs).toHaveBeenCalledTimes(1);
  });
});

describe('CSP-safe offline JS interpreter (safeJsEval)', () => {
  it('contains zero eval or new Function calls in source', () => {
    const raw = readFileSync('src/lib/tiny/safeJsEval.ts', 'utf8');
    const codeOnly = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(codeOnly).not.toMatch(/\beval\s*\(/);
    expect(codeOnly).not.toMatch(/\bnew\s+Function\b/);
  });

  it('evaluates arithmetic, loops, destructuring, JSON, strings, templates, arrows, and BigInt', () => {
    const fixedNow = new Date('2026-12-26T00:00:00.000Z').getTime();
    expect(safeJsEval('37 * 41 + 1901')).toEqual({ ok: true, text: '3418' });
    expect(safeJsEval('(18 / 32) * 103.1')).toEqual({ ok: true, text: '57.99375' });
    expect(safeJsEval('let a=0,b=1; for(let i=0;i<20;i++){[a,b]=[b,a+b]} a')).toEqual({ ok: true, text: '6765' });
    expect(safeJsEval("'nothingup.org'.split('').reverse().join('')")).toEqual({ ok: true, text: 'gro.pugnihton' });
    expect(safeJsEval('JSON.parse(\'{"models":["ned","lfm2","qwen3"]}\').models.length')).toEqual({ ok: true, text: '3' });
    expect(safeJsEval('Math.pow(2, 10)')).toEqual({ ok: true, text: '1024' });
    expect(safeJsEval('const x = 1_000; const y = 0xff; `${x + y}`')).toEqual({ ok: true, text: '1255' });
    expect(safeJsEval('10n + 32n')).toEqual({ ok: true, text: '42' });
    expect(safeJsEval('const a = { b: null }; a?.b?.c ?? "fallback"')).toEqual({ ok: true, text: 'fallback' });
    expect(safeJsEval('[...[1, 2], 3].map(n => n * 2)')).toEqual({ ok: true, text: '[2,4,6]' });
    expect(safeJsEval('console.log("hi", 7); 99')).toEqual({ ok: true, text: 'hi 7\n99' });
    expect(safeJsEval('Date.now()', { now: fixedNow })).toEqual({ ok: true, text: String(fixedNow) });
    expect(safeJsEval('new Date().toISOString()', { now: fixedNow })).toEqual({
      ok: true,
      text: '2026-12-26T00:00:00.000Z',
    });
    expect(safeJsEval('let s = 0; for (const n of [10, 20, 30]) { s += n; } s')).toEqual({ ok: true, text: '60' });
    expect(safeJsEval('try { JSON.parse("{"); } catch (e) { "caught" }')).toEqual({ ok: true, text: 'caught' });
    expect(safeJsEval('const re = /ned/i; re.test("Ned Kelly")')).toEqual({ ok: true, text: 'true' });
  });

  it('enforces step budget, output truncation, and blocks prototype escapes', () => {
    const loop = safeJsEval('while (true) {}', { maxSteps: 2_000 });
    expect(loop.ok).toBe(false);
    expect(loop.text).toBe('Error: timed out (step limit exceeded)');

    const cut = safeJsEval('"a".repeat(200)', { outChars: 80 });
    expect(cut.ok).toBe(true);
    expect(cut.text.endsWith(' …[cut]')).toBe(true);
    expect(cut.text.length).toBeLessThanOrEqual(87);

    expect(safeJsEval('({}).constructor').ok).toBe(false);
    expect(safeJsEval('({}).__proto__').ok).toBe(false);
    expect(safeJsEval('const o = {}; o["con" + "structor"]').ok).toBe(false);
    expect(safeJsEval('Function("return 1")()').ok).toBe(false);
  });
});

describe('Charter v20 defaults & /xray receipt helpers', () => {
  it('sets native empty preset, greedy sampling defaults, and v2 storage slot', () => {
    expect(PRESETS['ned-kelly-100m']?.text).toBe('');
    expect(NED_KELLY_SYSTEM_PROMPT.length).toBeGreaterThan(20);
    expect(SAMPLING_DEFAULTS).toEqual({
      temperature: 0.0,
      top_p: 1.0,
      min_p: 0.0,
      repetition_penalty: 1.08,
    });
    expect(SAMPLING_SLOT).toBe('thorp.chat.sampling.v2');
  });

  it('supports /xray slash command and formatVerifiedReceiptMarkdown', () => {
    expect(SLASH_COMMANDS.some((c) => c.command === '/xray')).toBe(true);
    expect(parseSlashCommand('/xray')).toEqual({ kind: 'xray' });

    const md = formatVerifiedReceiptMarkdown(
      {
        role: 'thorp',
        text: '3418',
        meta: {
          provenance: 'local_tool',
          backend: 'webgpu',
          tok_s: 42.5,
          grammar_locked: true,
          tool_calls: [
            {
              round: 1,
              name: 'js.eval',
              arguments: { code: '37 * 41 + 1901' },
              result: { text: '3418' },
              receipt: { duration_ms: 1, ran: true, sha256: 'abcdef0123456789abcdef0123456789' },
            },
          ],
        },
      },
      'What is 37 * 41 + 1901?',
    );
    expect(md).toContain('**Question:** What is 37 * 41 + 1901?');
    expect(md).toContain('`js.eval`');
    expect(md).toContain('1ms');
    expect(md).toContain('abcdef012345');
    expect(md).toContain('**Answer:** 3418');
    expect(md).toContain('Verified offline on your device');
    expect(md).toContain('WebGPU');
    expect(md).toContain('42.5 tok/s');
  });
});

describe('Workstream C: token budget, repetition breaker, tag stripping, and backend metadata', () => {
  it('enforces opts.tokens < 256 strictly instead of flooring at 256', async () => {
    // Emit a non-repeating cyclic sequence so the repetition breaker never fires.
    const { bundle } = makeSequenceBundle(
      (tok) => tok.encode('abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ+-*/=:;,.!?'),
      { backend: 'webgpu' },
    );

    const reply = await askFlagship(bundle, {
      turns: [{ role: 'user', content: 'Count slowly' }],
      tokens: 40,
      sampling: { temperature: 0, repetition_penalty: 1 },
    });

    expect(reply.answer!.length).toBeLessThanOrEqual(40);
    expect(reply.meta?.answer_tokens).toBeLessThanOrEqual(40);
    expect(reply.meta?.finish).toBe('length');
    expect(reply.meta?.backend).toBe('webgpu');
  });

  it('detects single-token (>=6) and n-gram (2..8, >=4) degenerate repetition', () => {
    expect(hasDegenerateRepetition([7, 7, 7, 7, 7])).toBe(false);
    expect(hasDegenerateRepetition([7, 7, 7, 7, 7, 7])).toBe(true);

    expect(hasDegenerateRepetition([1, 2, 1, 2, 1, 2])).toBe(false);
    expect(hasDegenerateRepetition([1, 2, 1, 2, 1, 2, 1, 2])).toBe(true);

    const phrase = [10, 20, 30, 40, 50, 60, 70, 80];
    expect(hasDegenerateRepetition([...phrase, ...phrase, ...phrase])).toBe(false);
    expect(hasDegenerateRepetition([...phrase, ...phrase, ...phrase, ...phrase])).toBe(true);
  });

  it('breaks out of a 6-repeat single-token loop early during askFlagship', async () => {
    const { bundle, getDecodeSteps } = makeSequenceBundle((tok) => tok.encode('x'));
    const reply = await askFlagship(bundle, {
      turns: [{ role: 'user', content: 'Loop forever' }],
      tokens: 200,
      sampling: { temperature: 0, repetition_penalty: 1 },
    });

    // Stopped at the 6th repeated token instead of burning 200 tokens, and trimmed the repeated tail
    expect(getDecodeSteps()).toBeLessThan(10);
    expect(reply.answer).toBe('x');
    expect(reply.meta?.finish).toBe('repeated');
    expect(reply.meta?.backend).toBe('cpu');
  });

  it('breaks out of a 4-repeat multi-token phrase loop early during askFlagship', async () => {
    const { bundle, getDecodeSteps } = makeSequenceBundle((tok) => tok.encode('flight '));
    const reply = await askFlagship(bundle, {
      turns: [{ role: 'user', content: 'Repeat a phrase' }],
      tokens: 200,
      sampling: { temperature: 0, repetition_penalty: 1 },
    });

    expect(getDecodeSteps()).toBeLessThan(35);
    expect(reply.answer).toBe('flight');
    expect(reply.meta?.finish).toBe('repeated');
  });

  it('strips leaked <answer> and </answer> markers in Reader', () => {
    const tok = makeCharTokenizer();
    const reader = new Reader(tok as never);
    const ids = tok.encode('<answer>Hello world</answer>');
    let out = '';
    for (const id of ids) {
      for (const ev of reader.feed(id)) {
        if (ev.kind === 'text') out += ev.text;
      }
    }
    for (const ev of reader.finalize()) {
      if (ev.kind === 'text') out += ev.text;
    }
    expect(out).toBe('Hello world');

    // Also strips literal "<answer>" emitted inside non-special token pieces
    const literalPieces = {
      encode: () => [],
      decode: (xs: number[]) => (xs.includes(999) ? '<answer>Plain reply</answer>' : ''),
      pieceId: () => -1,
    };
    const reader2 = new Reader(literalPieces as never);
    let out2 = '';
    for (const ev of reader2.feed(999)) {
      if (ev.kind === 'text') out2 += ev.text;
    }
    for (const ev of reader2.finalize()) {
      if (ev.kind === 'text') out2 += ev.text;
    }
    expect(out2).toBe('Plain reply');
  });

  it('renders subtle WebGPU / CPU backend indicator in SayMeta footer', () => {
    const { rerender } = render(
      <SayMeta
        meta={{ prompt_tokens: 20, answer_tokens: 10, tok_s: 12.3, backend: 'webgpu', settings: { max_tokens: 205 } }}
        context={2048}
        budget={205}
      />,
    );
    expect(screen.getByText('WebGPU')).toBeTruthy();
    expect(screen.getByText('12.3 tok/s')).toBeTruthy();
    expect(screen.getByText('205 budget')).toBeTruthy();

    rerender(
      <SayMeta
        meta={{ prompt_tokens: 20, answer_tokens: 10, tok_s: 3.1, backend: 'cpu', settings: { max_tokens: 205 } }}
        context={2048}
        budget={205}
      />,
    );
    expect(screen.getByText('CPU')).toBeTruthy();
  });
});

describe('BFCL bracket-call parser and intent-gated browser tools', () => {
  it('parses BFCL bracket calls matching declared tools and ignores undeclared tools', () => {
    const allowed = new Set(['nothingup.compare_models', 'arxiv.get_paper']);
    expect(
      parseBracketToolCalls('[nothingup.compare_models(model_a="Liquid LFM2", model_b="100M")]', allowed),
    ).toEqual([
      { name: 'nothingup.compare_models', arguments: { model_a: 'Liquid LFM2', model_b: '100M' } },
    ]);
    expect(parseBracketToolCalls('[unknown.tool(a=1)]', allowed)).toEqual([]);
    expect(parseBracketToolCalls('Normal text reply', allowed)).toEqual([]);
  });

  it('intent-gates js.eval and browser.time away from non-math/non-clock queries and direct no-tool prompts', () => {
    const kit = browserToolkit({ now: Date.now() });
    expect(isDirectNoToolPrompt('Who are you and who built you?')).toBe(true);
    expect(isDirectNoToolPrompt('Return a conforming JSON payload for the schema below.')).toBe(true);
    expect(isDirectNoToolPrompt('Compare Ned Kelly 100M against Liquid LFM2 on the leaderboard')).toBe(false);

    expect(selectBrowserTools('Compare Ned Kelly 100M against Liquid LFM2 on the leaderboard', kit.tools)).toEqual([]);
    expect(selectBrowserTools('Get the abstract for arXiv:2412.06464', kit.tools)).toEqual([]);
    expect(selectBrowserTools('Compute 37 * 41 + 1901 using js.eval', kit.tools).map((t) => t.name)).toEqual(['js.eval']);
    expect(selectBrowserTools('What time is it right now?', kit.tools).map((t) => t.name)).toEqual(['browser.time']);
    expect(selectBrowserTools('What tools do you have?', kit.tools).map((t) => t.name)).toEqual(['js.eval', 'browser.time']);
  });

  it('buildFlagshipTurns never duplicates the current user prompt, keeps self-contained turns clean, and replays history on follow-ups', () => {
    // Turn 1: strictly a single user message
    expect(buildFlagshipTurns([], 'Compare Ned Kelly 100M against Liquid LFM2 on the leaderboard')).toEqual([
      { role: 'user', content: 'Compare Ned Kelly 100M against Liquid LFM2 on the leaderboard' },
    ]);

    expect(isFollowUpPrompt('Compare Ned Kelly 100M against Qwen3-0.6B')).toBe(false);
    expect(isFollowUpPrompt('Get the abstract for arXiv:2412.06464')).toBe(false);
    expect(isFollowUpPrompt('Which benchmarks did it win?')).toBe(true);
    expect(isFollowUpPrompt('And what about its training cost?')).toBe(true);
    expect(isFollowUpPrompt('Why?')).toBe(true);

    const prior = [
      { role: 'you' as const, text: '/tools' },
      { role: 'thorp' as const, text: 'Built-in Browser Tools (2)...', model: 'Console' },
      { role: 'you' as const, text: 'Compare Ned Kelly 100M against Liquid LFM2 on the leaderboard' },
      {
        role: 'thorp' as const,
        text: 'Ned Kelly won 3W-0T-2L.',
        model: 'Ned Kelly 100M',
        meta: {
          tool_calls: [
            {
              round: 1,
              name: 'nothingup.compare_models',
              arguments: { model_a: 'Ned Kelly 100M', model_b: 'Liquid LFM2' },
              result: { output: '{"bout":{"scorecard":"3W-0T-2L"}}' },
            },
          ],
        },
      },
    ];

    // Self-contained turn starts fresh to prevent 103M GDN entity bleed
    expect(buildFlagshipTurns(prior, 'Compare Ned Kelly 100M against Qwen3-0.6B')).toEqual([
      { role: 'user', content: 'Compare Ned Kelly 100M against Qwen3-0.6B' },
    ]);

    // Genuine follow-up keeps prior turn + native tool_calls while stripping Console /tools
    const followUp = buildFlagshipTurns(prior, 'Which benchmarks did it win?');
    expect(followUp).toEqual([
      { role: 'user', content: 'Compare Ned Kelly 100M against Liquid LFM2 on the leaderboard' },
      {
        role: 'assistant',
        content: 'Ned Kelly won 3W-0T-2L.',
        tool_calls: [
          {
            name: 'nothingup.compare_models',
            arguments: { model_a: 'Ned Kelly 100M', model_b: 'Liquid LFM2' },
            result: { output: '{"bout":{"scorecard":"3W-0T-2L"}}' },
          },
        ],
      },
      { role: 'user', content: 'Which benchmarks did it win?' },
    ]);
  });

  it('stopToolsAfterSuccess keeps <tools> prefix cached on Round 1 and bans runaway <tool_call> loops', async () => {
    const tok = makeCharTokenizer();
    const vocabSize = 2048;
    const round0 = tok.encode('<tool_call>{"name":"arxiv.get_paper","arguments":{"arxiv_id":"2412.06464"}}</tool_call><end>');
    const round1Call = tok.encode('<tool_call>{"name":"arxiv.get_paper","arguments":{"arxiv_id":"2412.06464"}}</tool_call><end>');
    const round1Text = tok.encode('Gated DeltaNet combines gating with the delta rule.<end>');
    const ansTail = tok.encode('<answer>');
    const respTail = tok.encode('</tool_response>');
    let history: number[] = [];
    let emitting = false;
    let roundIdx = 0;
    let emitPos = 0;
    const endsWith = (tail: number[]) =>
      history.length >= tail.length && tail.every((t, k) => history[history.length - tail.length + k] === t);

    const runtime = {
      backend: 'cpu' as const,
      reset: () => {
        history = [];
        emitting = false;
        roundIdx = 0;
        emitPos = 0;
      },
      step: (tokenId: number, stepOpts?: { skipLogits?: boolean }) => {
        history.push(tokenId);
        if (endsWith(ansTail) || endsWith(respTail)) {
          if (emitting) roundIdx += 1;
          emitting = true;
          emitPos = 0;
        }
        if (stepOpts?.skipLogits) return new Float32Array(0);
        const logits = new Float32Array(vocabSize).fill(-100);
        if (!emitting) {
          logits[0] = 100;
          return logits;
        }
        if (roundIdx === 0) {
          logits[round0[Math.min(emitPos, round0.length - 1)]!] = 100;
        } else {
          // On Round 1, give `<tool_call>` highest logit at pos 0, with text token as second choice:
          // when `<tool_call>` is banned, synthesis cleanly picks text instead of looping!
          if (emitPos === 0) logits[round1Call[0]!] = 100;
          logits[round1Text[Math.min(emitPos, round1Text.length - 1)]!] = 50;
        }
        emitPos += 1;
        return logits;
      },
    };
    const bundle = {
      manifest: { model: { max_position_embeddings: 2048, vocab_size: vocabSize } },
      tok,
      cpu: runtime,
      runtime,
      backend: 'cpu',
    } as unknown as FlagshipBundle;

    const reply = await askFlagship(bundle, {
      turns: [{ role: 'user', content: 'Get the abstract for arXiv:2412.06464' }],
      tokens: 128,
      sampling: { temperature: 0, repetition_penalty: 1 },
      tools: [
        {
          name: 'arxiv.get_paper',
          description: 'Fetch arXiv paper by ID',
          parameters: { type: 'object', properties: { arxiv_id: { type: 'string' } }, required: ['arxiv_id'] },
        },
      ],
      maxToolRounds: 2,
      stopToolsAfterSuccess: true,
      executeTool: async () => ({ result: { title: 'Gated Delta Networks' } }),
    });

    expect(reply.meta?.tool_calls).toHaveLength(1);
    expect(reply.answer).toContain('Gated DeltaNet combines gating with the delta rule.');
    // `<tools>` stayed intact on Round 1 so prefix cache reused Round 0 tokens!
    expect(reply.meta?.prefill_reused_tokens).toBeGreaterThan(0);
    expect(reply.meta?.rendered).toContain('<tools>');
  });
});
