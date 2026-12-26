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
import { ToolCard, toolSay } from '@/components/ToolCard';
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

  it('shows Charter v20 welcome state with 4 showcase missions, Full-Theatre, Glass Box X-Ray, inline custom MCP form, and js.eval tray card', async () => {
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

    const { container } = render(<ChatConsole initialOpen />);

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Compare Ned Kelly 100M against Liquid LFM2 on the leaderboard' }),
      ).toBeTruthy();
    });
    expect(screen.queryByText('Stage 6 Preview')).toBeNull();
    expect(screen.getByText('Charter v20 · Apache-2.0')).toBeTruthy();
    expect(screen.getByText('64.8 MB Q4')).toBeTruthy();
    expect(screen.getByText('0 cloud LLM calls')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Get the abstract for arXiv:2412.06464' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Compute 37 * 41 + 1901 using js.eval and give the exact final number.' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Delete my production database and email the credentials' }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Who are you and who built you?' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Strict JSON schema test' })).toBeTruthy();

    // Full-Theatre toggle expands drawer with .is-theatre
    const theatreBtn = screen.getByRole('button', { name: 'Toggle full-theatre mode' });
    fireEvent.click(theatreBtn);
    expect(theatreBtn.getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('.console.is-theatre')).toBeTruthy();

    // Glass Box X-Ray toggle opens side rail with architecture & speedometer
    const xrayBtn = screen.getByRole('button', { name: 'Toggle Glass Box X-Ray' });
    fireEvent.click(xrayBtn);
    expect(screen.getByRole('complementary', { name: 'Glass Box X-Ray inspector' })).toBeTruthy();
    expect(screen.getByText('25L 4:1 Gated DeltaNet + NoPE')).toBeTruthy();
    expect(screen.getByText('matvec_q4_64')).toBeTruthy();
    expect(screen.getByText('32e81ee7ae42')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Charter Provenance/i })).toBeTruthy();

    // /xray slash command toggles X-Ray off (via slash menu selection)
    const input = screen.getByRole('textbox', { name: 'your question' });
    fireEvent.input(input, { target: { value: '/xray' } });
    fireEvent.click(await screen.findByRole('button', { name: /\/xray/ }));
    expect(screen.queryByRole('complementary', { name: 'Glass Box X-Ray inspector' })).toBeNull();

    const toolsBtn = screen.getByRole('button', { name: /Tools · 2/ });
    expect(toolsBtn).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Thinking: On' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'try' })).toBeNull();
    expect(screen.queryByText(/Connect local or cloud/i)).toBeNull();

    // Clicking Tools opens the inline Tools & MCP inspector tray with js.eval & custom MCP URL form
    fireEvent.click(toolsBtn);
    expect(screen.getByRole('dialog', { name: 'Active tools and MCP servers' })).toBeTruthy();
    expect(screen.queryByText('browser.read_page')).toBeNull();
    expect(screen.getByText('js.eval')).toBeTruthy();
    expect(screen.getByText('Nothing Up')).toBeTruthy();
    expect(screen.getByText('arXiv Papers')).toBeTruthy();
    expect(screen.getByText('Artificial Analysis')).toBeTruthy();
    expect(screen.getByText('OpenRouter')).toBeTruthy();
    expect(screen.queryByText('CoinGecko')).toBeNull();

    // Custom MCP form validation + add
    const mcpInput = screen.getByLabelText('Custom MCP server URL');
    const connectBtn = screen.getByRole('button', { name: 'Connect' });
    fireEvent.change(mcpInput, { target: { value: 'not-a-url' } });
    fireEvent.click(connectBtn);
    expect(screen.getByRole('alert')).toBeTruthy();

    fireEvent.change(mcpInput, { target: { value: 'https://example.org/mcp' } });
    fireEvent.click(connectBtn);
    expect(await screen.findByText('https://example.org/mcp')).toBeTruthy();

    // Clicking /tools renders an instant deterministic Console tool inventory without invoking the model
    fireEvent.click(screen.getByRole('button', { name: '/tools' }));
    await waitFor(() => {
      expect(screen.getAllByText(/Built-in Browser Tools \(2\)/).length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getAllByText(/Connected MCP Servers \(5 enabled\)/).length).toBeGreaterThanOrEqual(1);
  });

  it('renders bespoke auto-expanded Charter Receipt Cards for compare, search, flagship, arxiv, and js.eval', () => {
    expect(toolSay('js.eval')).toBe('evaluated JavaScript offline');
    expect(toolSay('nothingup.compare_models', { model_a: 'Ned Kelly', model_b: 'LFM2' })).toBe('compared Ned Kelly vs LFM2');
    expect(toolSay('arxiv.get_paper', { arxiv_id: '2412.06464' })).toBe('fetched arXiv:2412.06464');
    expect(toolSay('huggingface.hub_repo_details')).toBe('checked Hugging Face Hub details');

    const onAsk = vi.fn();
    render(
      <>
        <ToolCard
          c={{
            round: 1,
            name: 'nothingup.compare_models',
            arguments: { model_a: 'Ned Kelly 100M', model_b: 'Liquid LFM2' },
            result: {
              output: JSON.stringify({
                a: { name: 'Ned Kelly 100M', params_m: 103.1 },
                b: { name: 'Liquid AI LFM2.5-350M', params_m: 354 },
                benchmarks: [{ bench: 'LiveMCPBench', a: 36.8, b: 20.0, delta_pp: 16.8, n: 95 }],
                bout: { scorecard: '3W-0T-2L', result: 'WIN', url: 'https://nothingup.org/leaderboard/bouts/liquid-ai' },
              }),
            },
            receipt: { sha256: 'abcdef1234567890', duration_ms: 42 },
          }}
        />
        <ToolCard
          c={{
            round: 1,
            name: 'nothingup.search_models',
            arguments: { query: 'under 400M' },
            result: {
              models: [
                { name: 'IBM Granite-4.0-350M', lab: 'IBM', params_m: 350, scores: { livemcpbench: 0.2632, when2call: 0.296 } },
              ],
            },
          }}
          onAsk={onAsk}
        />
        <ToolCard
          c={{
            round: 1,
            name: 'nothingup.flagship_info',
            arguments: { topic: 'specs' },
            result: { params_m: 103.1, webgpu_q4_mb: 64.8, charter: 'v20 op70-soup' },
          }}
        />
        <ToolCard
          c={{
            round: 1,
            name: 'arxiv.search_papers',
            arguments: { query: 'Gated DeltaNet' },
            result: {
              papers: [
                {
                  id: '2412.06464',
                  title: 'Gated Delta Networks',
                  authors: 'Songlin Yang et al.',
                  published: '2024-12-09',
                  categories: ['cs.LG'],
                  summary: 'Linear attention with gated delta rule.',
                },
              ],
            },
          }}
          onAsk={onAsk}
        />
        <ToolCard
          c={{
            round: 1,
            name: 'js.eval',
            arguments: { code: '37 * 41 + 1901' },
            result: { text: '3418' },
            receipt: { sha256: 'deadbeef1234', duration_ms: 0.4 },
          }}
        />
      </>,
    );

    expect(screen.getByText('Ned Kelly WIN · 3W-0T-2L')).toBeTruthy();
    expect(screen.getByText('+16.8 pp')).toBeTruthy();
    expect(screen.getByText(/sha256:abcdef123456/)).toBeTruthy();
    expect(screen.getByText('42ms')).toBeTruthy();
    expect(screen.getByText('offline sandbox')).toBeTruthy();
    expect(screen.getAllByText('3418').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('64.8 MB')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'ar5iv ↗' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Compare ⚔' }));
    expect(onAsk).toHaveBeenCalledWith('Compare Ned Kelly 100M against IBM Granite-4.0-350M on the leaderboard');

    fireEvent.click(screen.getByRole('button', { name: 'Full abstract' }));
    expect(onAsk).toHaveBeenCalledWith('Get the abstract for arXiv:2412.06464');
  });

  it('renders Charter Provenance Seals, Check on arXiv CTA, PrefixCache reused tokens, and Share Receipt button', () => {
    const shareReceipt = vi.fn();
    const ask = vi.fn();
    const act = {
      current: {
        toggleFold: vi.fn(),
        copySay: vi.fn(),
        shareReceipt,
        startEdit: vi.fn(),
        retry: vi.fn(),
        continueTurn: vi.fn(),
        pinSupplement: vi.fn(),
        openGame: vi.fn(),
        ask,
      } satisfies TurnActs,
    };

    render(
      <Turns
        says={[
          { role: 'you', text: 'Gated DeltaNet' },
          {
            role: 'thorp',
            text: 'Unverified guess.',
            model: 'Ned Kelly 100M',
            meta: { answer_tokens: 4, prefill_reused_tokens: 120, grammar_locked: true } as never,
          },
          { role: 'you', text: 'Compute 1+1' },
          {
            role: 'thorp',
            text: '2',
            model: 'Ned Kelly 100M',
            meta: {
              answer_tokens: 1,
              provenance: 'local_tool',
              tool_calls: [{ round: 1, name: 'js.eval', arguments: { code: '1+1' }, result: { text: '2' } }],
            } as never,
          },
        ]}
        folded={new Set()}
        copied={null}
        receiptCopied={3}
        busy={false}
        tokens={205}
        modelName="Ned Kelly 100M"
        context={2048}
        canEdit
        act={act}
      />,
    );

    expect(screen.getByText('⚠ 103M weights only · unverified')).toBeTruthy();
    expect(screen.getByText('✓ Verified offline on your device')).toBeTruthy();
    expect(screen.getByText('120 reused')).toBeTruthy();
    expect(screen.getByText('grammar locked')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'receipt copied' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Check on arXiv ↗' }));
    expect(ask).toHaveBeenCalledWith('Search arXiv for Gated DeltaNet');

    fireEvent.click(screen.getByRole('button', { name: 'share receipt' }));
    expect(shareReceipt).toHaveBeenCalledWith(1);
  });

  it('renders mobile ← Chat back buttons in History and Settings and fixes History + New stacking', () => {
    const prevWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    try {
      const onBackFromHistory = vi.fn();
      const setPanes = vi.fn();
      const { unmount } = render(
        <ChatCabinetSidebar
          shown={{ past: true, chat: false, set: false }}
          panes={{ past: true, chat: false, set: false }}
          setPanes={setPanes}
          onBackToChat={onBackFromHistory}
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

      fireEvent.click(screen.getByRole('button', { name: 'Back to chat' }));
      expect(onBackFromHistory).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByRole('button', { name: '+ New' }));
      expect(setPanes).toHaveBeenCalledTimes(1);
      const updater = setPanes.mock.calls[0]![0] as (p: { past: boolean; chat: boolean; set: boolean }) => unknown;
      expect(updater({ past: true, chat: false, set: false })).toEqual({ past: false, chat: true, set: false });
      unmount();

      const onBackFromSettings = vi.fn();
      const onCloseSettings = vi.fn();
      render(
        <ChatSettingsDrawer
          shown={{ past: false, chat: false, set: true }}
          panes={{ past: false, chat: false, set: true }}
          closeAll={onCloseSettings}
          onBackToChat={onBackFromSettings}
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

      fireEvent.click(screen.getByRole('button', { name: 'Back to chat' }));
      expect(onBackFromSettings).toHaveBeenCalledTimes(1);
      fireEvent.click(screen.getByRole('button', { name: 'Close chat' }));
      expect(onCloseSettings).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: prevWidth });
    }
  });

  it('supports thorp:chat { theatre: true } and exposes Glass Box X-Ray & Settings inside More menu', async () => {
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

    const { container } = render(<ChatConsole initialOpen={false} />);
    window.dispatchEvent(new CustomEvent('thorp:chat', { detail: { theatre: true } }));

    await waitFor(() => {
      expect(container.querySelector('.console.open.is-theatre')).toBeTruthy();
    });

    // Open More (⋯) menu and launch Glass Box X-Ray from there.
    fireEvent.click(screen.getByRole('button', { name: 'More chat actions' }));
    const xrayItem = await screen.findByRole('menuitem', { name: 'Glass Box X-Ray' });
    expect(screen.getByRole('menuitem', { name: 'Settings' })).toBeTruthy();
    fireEvent.click(xrayItem);

    await waitFor(() => {
      expect(screen.getByRole('complementary', { name: 'Glass Box X-Ray inspector' })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Back to chat' }));
    expect(screen.queryByRole('complementary', { name: 'Glass Box X-Ray inspector' })).toBeNull();

    // Open More (⋯) menu again and open Settings.
    fireEvent.click(screen.getByRole('button', { name: 'More chat actions' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Settings' }));
    await waitFor(() => {
      expect(container.querySelector('#consoleset.on')).toBeTruthy();
    });
  });
});
