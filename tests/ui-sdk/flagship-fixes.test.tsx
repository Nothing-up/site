import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { browserToolkit } from '@/lib/flagship/browserTools';
import { askFlagship, hasDegenerateRepetition, Reader } from '@/lib/flagship/chat';
import type { FlagshipBundle } from '@/lib/flagship/bundle';
import { SayMeta } from '@/components/chat/ChatTurns';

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

describe('Workstream C: browser.read_page schema and non-site path guards', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('marks browser.read_page path optional with updated description', () => {
    const kit = browserToolkit({ page: { title: 'Home', text: 'Active text', url: 'https://nothingup.org/' } });
    const readTool = kit.tools.find((t) => t.name === 'browser.read_page')!;
    expect(readTool.parameters.required).toEqual([]);
    expect(readTool.description).toContain('omit path or pass ""');
  });

  it('returns active page text for empty args and hallucinated non-site paths without calling fetch', async () => {
    const fetchSpy = vi.fn(async () => new Response('<html><title>Remote</title><main>Remote body</main></html>'));
    vi.stubGlobal('fetch', fetchSpy);

    const kit = browserToolkit({
      page: { title: 'Nothing Up', text: 'The active page body.', url: location.href },
    });

    const emptyRes = await kit.run('browser.read_page', {});
    expect(emptyRes).toContain('The active page body.');

    const wsRes = await kit.run('browser.read_page', { path: '/workspace/metrics_svc/src/worker.py' });
    expect(wsRes).toContain('The active page body.');

    for (const badPath of ['/src/app.ts', '/foo/../bar', '/docs/my file.md', '/main.rs', '/run.sh']) {
      const res = await kit.run('browser.read_page', { path: badPath });
      expect(res).toContain('The active page body.');
    }

    expect(fetchSpy).not.toHaveBeenCalled();

    // Legitimate site path still fetches normally
    const okRes = await kit.run('browser.read_page', { path: '/factory/models/ned-kelly/' });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(okRes).toContain('Remote body');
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
