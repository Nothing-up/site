import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FlagshipWorkerClient, type WorkerLike } from '@/lib/flagship/workerClient';
import type { FlagshipWorkerEvent, FlagshipWorkerRequest } from '@/lib/flagship/worker';
import {
  OPEN_PUBLIC_MCP_SERVERS,
  SHOWCASE_MULTI_MCP_PROMPTS,
  installOpenPublicServers,
  isOpenPublicMcpUrl,
  loadMcpServers,
  saveMcpServers,
} from '@/lib/mcp';
import { reach } from '@/lib/mcp/wire';
import NedKellyLiveStatus, { type FlagshipLivePayload } from '@/components/flagship/NedKellyLiveStatus';

describe('Wave-3: FlagshipWorkerClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('falls back cleanly to in-thread askFlagship when Worker is unavailable', async () => {
    const client = new FlagshipWorkerClient({
      disableWorker: true,
      fallbackBundle: {
        manifest: { model: { max_position_embeddings: 64, vocab_size: 3 } } as never,
        tok: {
          encode: (s: string) => Array.from(s).map((ch) => ch.charCodeAt(0) % 3),
          decode: (ids: number[]) => ids.map((i) => String.fromCharCode(65 + (i % 26))).join(''),
          pieceId: () => undefined,
          stopIds: () => [],
          eosId: 0,
          vocabSize: 3,
        } as never,
        cpu: {
          reset: () => {},
          step: () => new Float32Array([10, 0, 0]),
        } as never,
        backend: 'cpu',
      },
    });
    expect(client.usingWorker).toBe(false);
    const loaded = await client.load();
    expect(loaded).toEqual({ backend: 'cpu', mode: 'inline' });
    const reply = await client.ask({
      turns: [{ role: 'user', content: 'hi' }],
      tokens: 2,
      sampling: { temperature: 0 },
    });
    expect(typeof reply.answer).toBe('string');
  });

  it('relays token, tool_request, approve_request, and AbortSignal through Worker RPC', async () => {
    const sent: FlagshipWorkerRequest[] = [];
    const listeners = new Set<(ev: MessageEvent<FlagshipWorkerEvent>) => void>();
    let terminated = false;

    const fakeWorker: WorkerLike = {
      postMessage: (msg) => {
        sent.push(msg);
        if (msg.type === 'ask') {
          queueMicrotask(() => {
            for (const fn of listeners) fn({ data: { type: 'prefill', id: msg.id, done: 4, total: 4 } } as MessageEvent<FlagshipWorkerEvent>);
            for (const fn of listeners) fn({ data: { type: 'token', id: msg.id, text: 'hi ' } } as MessageEvent<FlagshipWorkerEvent>);
            for (const fn of listeners) {
              fn({
                data: {
                  type: 'approve_request',
                  id: msg.id,
                  reqId: 'appr_1',
                  name: 'context7.docs',
                  arguments: { q: 'astro' },
                  tier: 'read',
                },
              } as unknown as MessageEvent<FlagshipWorkerEvent>);
            }
            for (const fn of listeners) {
              fn({
                data: {
                  type: 'tool_request',
                  id: msg.id,
                  reqId: 'tool_1',
                  name: 'context7.docs',
                  arguments: { q: 'astro' },
                },
              } as unknown as MessageEvent<FlagshipWorkerEvent>);
            }
          });
        } else if (msg.type === 'tool_response') {
          const askMsg = sent.find((m) => m.type === 'ask');
          if (askMsg) {
            queueMicrotask(() => {
              for (const fn of listeners) {
                fn({
                  data: {
                    type: 'done',
                    id: askMsg.id,
                    reply: { answer: 'hi done', reasoning: '', meta: { settings: { temperature: 0, max_tokens: 8, thinking: 'off', tools: true, top_p: 1, min_p: 0, repetition_penalty: 1, steered: false }, tool_calls: [], kept: [], arranged: null, prompt_tokens: 4, answer_tokens: 2, reasoning_tokens: 0, seconds: 0.1, finish: 'stop', rendered: '' } },
                  },
                } as unknown as MessageEvent<FlagshipWorkerEvent>);
              }
            });
          }
        }
      },
      addEventListener: (type, fn) => {
        if (type === 'message') listeners.add(fn as (ev: MessageEvent<FlagshipWorkerEvent>) => void);
      },
      removeEventListener: (type, fn) => {
        if (type === 'message') listeners.delete(fn as (ev: MessageEvent<FlagshipWorkerEvent>) => void);
      },
      terminate: () => {
        terminated = true;
      },
    };

    const client = new FlagshipWorkerClient({ createWorker: () => fakeWorker });
    expect(client.usingWorker).toBe(true);
    const tokens: string[] = [];
    const prefillCalls: Array<[number, number]> = [];
    const reply = await client.ask({
      turns: [{ role: 'user', content: 'docs?' }],
      tokens: 8,
      onPrefill: (d, t) => prefillCalls.push([d, t]),
      onToken: (t) => tokens.push(t),
      onApprove: async (name) => name === 'context7.docs',
      executeTool: async (name, args) => ({ result: { ok: true, name, args }, tier: 'read' }),
    });
    expect(reply.answer).toBe('hi done');
    expect(tokens).toEqual(['hi ']);
    expect(prefillCalls).toEqual([[4, 4]]);
    expect(sent.some((m) => m.type === 'approve_response' && m.approved === true)).toBe(true);
    expect(sent.some((m) => m.type === 'tool_response' && m.result?.result.ok === true)).toBe(true);

    // AbortSignal cancels active worker ask cleanly
    const ctl = new AbortController();
    const pending = client.ask({
      turns: [{ role: 'user', content: 'stop me' }],
      tokens: 16,
      signal: ctl.signal,
    });
    ctl.abort();
    await expect(pending).rejects.toThrow(/stopped/i);
    expect(sent.some((m) => m.type === 'abort')).toBe(true);

    client.terminate();
    expect(terminated).toBe(true);
  });
});

describe('Wave-3: 8 Open Public MCP presets & automatic public-proxy CORS fallback', () => {
  beforeEach(() => {
    saveMcpServers([]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    saveMcpServers([]);
  });

  it('installs all 9 zero-login MCP servers idempotently with reads policy and exposes 4 showcase prompts', () => {
    expect(OPEN_PUBLIC_MCP_SERVERS).toHaveLength(11);
    expect(SHOWCASE_MULTI_MCP_PROMPTS).toHaveLength(4);
    expect(isOpenPublicMcpUrl('https://mcp.context7.com/mcp')).toBe(true);
    expect(isOpenPublicMcpUrl('https://mcp.artificialanalysis.ai/mcp')).toBe(false);
    expect(isOpenPublicMcpUrl('https://evil.example.com/mcp')).toBe(false);

    const first = installOpenPublicServers();
    expect(first.added).toHaveLength(9);
    expect(first.skipped).toBe(0);
    expect(loadMcpServers().every((s) => s.enabled && s.policy === 'reads')).toBe(true);

    const second = installOpenPublicServers();
    expect(second.added).toHaveLength(0);
    expect(second.skipped).toBe(9);
    expect(loadMcpServers()).toHaveLength(9);
  });

  it('retries allowlisted public MCP URLs via /api/mcp/public-proxy on CORS TypeError', async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        calls.push(url);
        if (url === 'https://mcp.deepwiki.com/mcp') {
          throw new TypeError('Failed to fetch');
        }
        return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { ok: true } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }),
    );

    const { r, proxied } = await reach('https://mcp.deepwiki.com/mcp', { method: 'POST', body: '{}' });
    expect(proxied).toBe(true);
    expect(r.status).toBe(200);
    expect(calls).toEqual([
      'https://mcp.deepwiki.com/mcp',
      '/api/mcp/public-proxy?url=https%3A%2F%2Fmcp.deepwiki.com%2Fmcp',
    ]);
  });
});

describe('Wave-3: NedKellyLiveStatus hydration & Ten-Lantern dashboard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const ssrFallback: FlagshipLivePayload = {
    launch_id: null,
    version: 8,
    claims: [],
  };

  it('renders SSR fallback and hydrates live /api/flagship/claims payload with cost & 10 lanterns', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            available: true,
            launch_id: 'launch-abcdef123456',
            charter: 'flagship-100m v8 stage 4',
            version: 8,
            stage: 4,
            state: 'verified',
            cost_summary: { total_usd_spent: 38.25, total_spend_cap_usd: 80 },
            claims: [
              {
                key: 'optimizer',
                label: 'Optimiser',
                value: 'adamw+muon',
                source: 'charter.optim.name',
                state: 'verified',
                receipt_source: 'receipt.optimizers.muon_tensors',
              },
            ],
            lanterns: [
              { key: 'bfcl_live', label: 'BFCL v4 Live', op: '>=', target: 0.72, value: 0.78, passed: true },
              { key: 'top100_mcp', label: 'Top-100 Real MCP', op: '>=', target: 0.75, value: 0.81, passed: true },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );

    render(<NedKellyLiveStatus initial={ssrFallback} />);
    await waitFor(() => {
      expect(screen.getByText(/\$38\.25/)).toBeTruthy();
    });
    expect(screen.getByText(/adamw\+muon/)).toBeTruthy();
    expect(screen.getByText(/2 of 2 passed/)).toBeTruthy();
    expect(screen.getByText(/Top-100 Real MCP/)).toBeTruthy();
    expect(screen.getByText(/^78% · passed$/)).toBeTruthy();
  });

  it('falls back silently to SSR snapshot when /api/flagship/claims returns 503 or fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ available: false }), { status: 503 })),
    );

    await act(async () => {
      render(<NedKellyLiveStatus initial={ssrFallback} />);
    });
    expect(screen.getByText(/0 of 10 passed/)).toBeTruthy();
    expect(screen.getAllByText('Not measured')).toHaveLength(10);
  });

  it('shows the real download size against its limit when the gate has no reading of its own', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 })));
    await act(async () => {
      render(<NedKellyLiveStatus initial={ssrFallback} bundleMb={96.8} />);
    });
    expect(screen.getByText('96.8 MB · missed')).toBeTruthy();
    expect(screen.getAllByText('Not measured')).toHaveLength(9);
  });
});
