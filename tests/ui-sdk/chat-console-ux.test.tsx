import { createRef } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as CabinetPanels from '@/components/CabinetPanels';
import { ChatCabinetSidebar } from '@/components/chat/ChatCabinetSidebar';
import { ChatSettingsDrawer } from '@/components/chat/ChatSettingsDrawer';
import { SayMeta, Turns, type TurnActs } from '@/components/chat/ChatTurns';
import ChatConsole from '@/components/chat/ChatConsoleInner';
import { cachedFetch, type FlagshipLoadProgress } from '@/lib/flagship/bundle';
import { FlagshipWorkerClient, type WorkerLike } from '@/lib/flagship/workerClient';
import type { FlagshipWorkerEvent, FlagshipWorkerRequest } from '@/lib/flagship/worker';
import { SAMPLING_DEFAULTS, type Model } from '@/lib/chatConsoleModel';

const mockModel: Model = {
  kind: 'thorp',
  ship_key: 'ned-kelly-100m',
  name: 'Ned Kelly 100M · in your browser',
  params: 100_000_000,
  available: true,
  run: { run: 'flagship-100m', step: 'step-250' },
  bundle: '/models/100m/',
  bundleMb: 65,
  facts: {
    context: 2048,
    gdn: 'nothingup-gdn-q4-v1',
    thinking: { mode: 'toggle', default: true, why: 'Reasoning mode' },
    tools: { format: 'flagship', why: 'Page tools & MCP' },
  } as unknown as Model['facts'],
};

describe('Chat console UX & simplicity', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('removes LMS from CabinetPanels and ChatCabinetSidebar', () => {
    expect('LmsCabinet' in CabinetPanels).toBe(false);

    render(
      <ChatCabinetSidebar
        shown={{ past: true, chat: true, set: false }}
        panes={{ past: true, chat: true, set: false }}
        setPanes={vi.fn()}
        cabView="chats"
        setCabView={vi.fn()}
        cabCounts={{ memories: 0, tools: 3 }}
        setCabCounts={vi.fn()}
        threads={[]}
        threadId=""
        listed={new Set()}
        folders={[]}
        pastQuery=""
        setPastQuery={vi.fn()}
        pastQ=""
        pastGroups={[]}
        pastMsg=""
        newFolder={null}
        setNewFolder={vi.fn()}
        deletedUndo={null}
        undoDelete={vi.fn()}
        shut={[]}
        toggleShut={vi.fn()}
        dropOn={null}
        setDropOn={vi.fn()}
        dragId={createRef<string>() as never}
        renaming={null}
        setRenaming={vi.fn()}
        renamingThread={null}
        setRenamingThread={vi.fn()}
        folding=""
        setFolding={vi.fn()}
        folderDraft=""
        setFolderDraft={vi.fn()}
        busy={false}
        startNewChat={vi.fn()}
        closeAll={vi.fn()}
        injectPrompt={vi.fn()}
        openThread={vi.fn()}
        fileInto={vi.fn()}
        deleteWithUndo={vi.fn()}
      />,
    );

    expect(screen.queryByText(/^LMS/i)).toBeNull();
  });

  it('removes model-connect UI and groups technical controls inside collapsed Advanced details in Settings', () => {
    const { container } = render(
      <ChatSettingsDrawer
        shown={{ past: false, chat: true, set: true }}
        panes={{ past: false, chat: true, set: true }}
        closeAll={vi.fn()}
        setView="settings"
        showSetView={vi.fn()}
        conn={undefined}
        chosen={mockModel}
        health={null}
        step=""
        setStep={vi.fn()}
        thinking={{ why: 'Reasoning mode' }}
        thinkingToggle
        thinkingAuto={false}
        think
        setThink={vi.fn()}
        thinkOn
        reasoningEffort="medium"
        setReasoningEffort={vi.fn()}
        thinkCap={1024}
        setThinkCap={vi.fn()}
        thinkCapNow={102}
        tokens={205}
        browserTokens={205}
        contextWindow={2048}
        budgetShare={0.1}
        setBudgetShare={vi.fn()}
        toolsInfo={{ why: 'Page tools & MCP' }}
        toolsOk
        useTools
        setUseTools={vi.fn()}
        trustActing={false}
        setTrustActing={vi.fn()}
        sampling={SAMPLING_DEFAULTS}
        setSample={vi.fn()}
        resetSampling={vi.fn()}
        answerFs={15.5}
        setAnswerFs={vi.fn()}
        debug={false}
        setDebug={vi.fn()}
        promptRaw={false}
        setPromptRaw={vi.fn()}
        tpl={null}
        last={undefined}
        promptable={false}
        system=""
        setSystem={vi.fn()}
        useStandard={vi.fn()}
        systemSource="preset"
        preset={null}
      />,
    );

    // No model switcher or connect clutter
    expect(screen.queryByText(/Connect local or cloud/i)).toBeNull();
    expect(screen.queryByText(/Gemma 4/i)).toBeNull();
    expect(screen.queryByText(/Inkling 2/i)).toBeNull();

    // Top-level keeps calm controls visible outside Advanced
    const adv = container.querySelector('details.consolesetadv') as HTMLDetailsElement;
    expect(adv).toBeTruthy();
    expect(adv.open).toBe(false);
    expect(adv.querySelector('summary')?.textContent).toBe('Advanced');

    const answerGroup = screen.getByRole('group', { name: 'answer text size' });
    expect(adv.contains(answerGroup)).toBe(false);

    // Technical controls live inside Advanced
    expect(adv.textContent).toContain('thinking');
    expect(adv.textContent).toContain('budget');
    expect(adv.textContent).toContain('sampling');
    expect(adv.textContent).toContain('debug');
  });

  it('progressively discloses SayMeta telemetry and opens automatically when debug is enabled', () => {
    const { container, rerender } = render(
      <SayMeta
        meta={{ prompt_tokens: 20, answer_tokens: 10, seconds: 1.4, tok_s: 12.3, backend: 'webgpu', settings: { max_tokens: 205 } }}
        context={2048}
        budget={205}
        debug={false}
      />,
    );

    const details = container.querySelector('details.consolemeta-details') as HTMLDetailsElement;
    expect(details).toBeTruthy();
    expect(details.open).toBe(false);
    expect(details.querySelector('summary')?.textContent).toContain('WebGPU · 12.3 tok/s · 1.4s');
    expect(screen.getByText('WebGPU')).toBeTruthy();
    expect(screen.getByText('12.3 tok/s')).toBeTruthy();
    expect(screen.getByText('205 budget')).toBeTruthy();

    rerender(
      <SayMeta
        meta={{ prompt_tokens: 20, answer_tokens: 10, seconds: 1.4, tok_s: 12.3, backend: 'webgpu', settings: { max_tokens: 205 } }}
        context={2048}
        budget={205}
        debug
      />,
    );
    expect(details.open).toBe(true);
  });

  it('renders a 1-click Continue button only when finish === "length"', () => {
    const continueTurn = vi.fn();
    const act = {
      current: {
        toggleFold: vi.fn(),
        copySay: vi.fn(),
        startEdit: vi.fn(),
        retry: vi.fn(),
        continueTurn,
        pinSupplement: vi.fn(),
        openGame: vi.fn(),
        ask: vi.fn(),
      } satisfies TurnActs,
    };

    const { rerender } = render(
      <Turns
        says={[
          { role: 'you', text: 'Tell me more' },
          { role: 'thorp', text: 'Once upon a time', model: 'Ned Kelly 100M', meta: { finish: 'length', answer_tokens: 205 } },
        ]}
        folded={new Set()}
        copied={null}
        busy={false}
        tokens={205}
        modelName="Ned Kelly 100M"
        context={2048}
        canEdit
        act={act}
      />,
    );

    const btn = screen.getByRole('button', { name: 'Continue' });
    fireEvent.click(btn);
    expect(continueTurn).toHaveBeenCalledWith(1);

    rerender(
      <Turns
        says={[
          { role: 'you', text: 'Tell me more' },
          { role: 'thorp', text: 'The end.', model: 'Ned Kelly 100M', meta: { finish: 'stop', answer_tokens: 2 } },
        ]}
        folded={new Set()}
        copied={null}
        busy={false}
        tokens={205}
        modelName="Ned Kelly 100M"
        context={2048}
        canEdit
        act={act}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
  });

  it('streams download progress from cachedFetch and forwards download/init/prefill through FlagshipWorkerClient', async () => {
    const prevCaches = (globalThis as { caches?: CacheStorage }).caches;
    const prevFetch = globalThis.fetch;
    try {
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: undefined });
      const chunk1 = new Uint8Array([1, 2, 3, 4]);
      const chunk2 = new Uint8Array([5, 6, 7, 8, 9, 10]);
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(chunk1);
          controller.enqueue(chunk2);
          controller.close();
        },
      });
      globalThis.fetch = vi.fn(async () => new Response(stream, {
        status: 200,
        headers: { 'content-length': '10' },
      })) as typeof fetch;

      const seen: FlagshipLoadProgress[] = [];
      const res = await cachedFetch('https://example.test/weights.bin', (p) => seen.push(p));
      const buf = new Uint8Array(await res.arrayBuffer());
      expect(Array.from(buf)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      expect(seen.some((p) => p.phase === 'download' && p.loaded === 4 && p.total === 10)).toBe(true);
      expect(seen.some((p) => p.phase === 'download' && p.loaded === 10 && p.total === 10)).toBe(true);
    } finally {
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: prevCaches });
      globalThis.fetch = prevFetch;
    }

    const listeners = new Set<(ev: MessageEvent<FlagshipWorkerEvent>) => void>();
    const fakeWorker: WorkerLike = {
      postMessage: (msg: FlagshipWorkerRequest) => {
        queueMicrotask(() => {
          if (msg.type === 'load') {
            for (const fn of listeners) fn({ data: { type: 'download', id: msg.id, loaded: 1024, total: 2048 } } as MessageEvent<FlagshipWorkerEvent>);
            for (const fn of listeners) fn({ data: { type: 'init', id: msg.id, loaded: 0, total: 1 } } as MessageEvent<FlagshipWorkerEvent>);
            for (const fn of listeners) fn({ data: { type: 'loaded', id: msg.id, backend: 'webgpu' } } as MessageEvent<FlagshipWorkerEvent>);
          } else if (msg.type === 'ask') {
            for (const fn of listeners) fn({ data: { type: 'download', id: msg.id, loaded: 2048, total: 2048 } } as MessageEvent<FlagshipWorkerEvent>);
            for (const fn of listeners) fn({ data: { type: 'prefill', id: msg.id, done: 5, total: 10 } } as MessageEvent<FlagshipWorkerEvent>);
            for (const fn of listeners) {
              fn({
                data: {
                  type: 'done',
                  id: msg.id,
                  reply: { answer: 'ok', reasoning: '', meta: { finish: 'stop', answer_tokens: 1, prompt_tokens: 10 } },
                },
              } as MessageEvent<FlagshipWorkerEvent>);
            }
          }
        });
      },
      addEventListener: (type, fn) => {
        if (type === 'message') listeners.add(fn as (ev: MessageEvent<FlagshipWorkerEvent>) => void);
      },
      removeEventListener: (type, fn) => {
        if (type === 'message') listeners.delete(fn as (ev: MessageEvent<FlagshipWorkerEvent>) => void);
      },
      terminate: vi.fn(),
    };

    const client = new FlagshipWorkerClient({ createWorker: () => fakeWorker });
    const loadEvents: FlagshipLoadProgress[] = [];
    const loaded = await client.load({ onProgress: (p) => loadEvents.push(p) });
    expect(loaded).toEqual({ backend: 'webgpu', mode: 'worker' });
    expect(loadEvents).toEqual([
      { phase: 'download', loaded: 1024, total: 2048 },
      { phase: 'init', loaded: 0, total: 1 },
    ]);

    const askLoad: FlagshipLoadProgress[] = [];
    const prefill: Array<[number, number]> = [];
    const reply = await client.ask({
      turns: [{ role: 'user', content: 'hi' }],
      tokens: 16,
      onLoadProgress: (p) => askLoad.push(p),
      onPrefill: (d, t) => prefill.push([d, t]),
    });
    expect(reply.answer).toBe('ok');
    expect(askLoad).toEqual([{ phase: 'download', loaded: 2048, total: 2048 }]);
    expect(prefill).toEqual([[5, 10]]);
  });

  it('shows calm Ned Kelly 100M welcome state with capability starters, default MCP seeding, inline Tools tray, and /tools command', async () => {
    localStorage.clear();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('entry.json')) {
          return new Response(JSON.stringify(mockModel), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({ models: [mockModel] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }),
    );

    render(<ChatConsole initialOpen />);

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Compare Ned Kelly 100M against Liquid LFM2 on the leaderboard' }),
      ).toBeTruthy();
    });
    expect(screen.getByRole('button', { name: 'Find the Gated DeltaNet paper on arXiv' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'How does ggml-org/llama.cpp implement Q4_0 quantization?' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', {
        name: 'Calculate KV cache GB for an 8B model (32L, 8 KV heads, hd=128, FP16, 8K ctx) with JS',
      }),
    ).toBeTruthy();

    const toolsBtn = screen.getByRole('button', { name: /Tools · 2/ });
    expect(toolsBtn).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Thinking: On' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'try' })).toBeNull();
    expect(screen.queryByText(/Connect local or cloud/i)).toBeNull();

    // Clicking Tools opens the inline Tools & MCP inspector tray with built-in tools & grouped presets
    fireEvent.click(toolsBtn);
    expect(screen.getByRole('dialog', { name: 'Active tools and MCP servers' })).toBeTruthy();
    expect(screen.queryByText('browser.read_page')).toBeNull();
    expect(screen.getByText('browser.js')).toBeTruthy();
    expect(screen.getByText('Nothing Up')).toBeTruthy();
    expect(screen.getByText('arXiv Papers')).toBeTruthy();
    expect(screen.getByText('Artificial Analysis')).toBeTruthy();
    expect(screen.getByText('OpenRouter')).toBeTruthy();
    expect(screen.queryByText('CoinGecko')).toBeNull();

    // Clicking /tools renders an instant deterministic Console tool inventory without invoking the model
    fireEvent.click(screen.getByRole('button', { name: '/tools' }));
    await waitFor(() => {
      expect(screen.getAllByText(/Built-in Browser Tools \(2\)/).length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getAllByText(/Connected MCP Servers \(4 enabled\)/).length).toBeGreaterThanOrEqual(1);
  });
});
