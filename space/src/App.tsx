import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  Loader2,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {
  browserToolkit,
  isDirectNoToolPrompt,
  selectBrowserTools,
  toolDefsFromSchemas,
} from '@/lib/flagship/browserTools';
import { FLAGSHIP_CACHE_NAME } from '@/lib/flagship/bundle';
import type { FlagshipTurn } from '@/lib/flagship/chat';
import { FlagshipWorkerClient } from '@/lib/flagship/workerClient';
import type { ToolCall } from '@/components/ToolCard';
import { ApprovalModal, type ApprovalRequest } from './components/ApprovalModal';
import { BoutsTab } from './components/BoutsTab';
import { InspectorTab, type InspectorSettings } from './components/InspectorTab';
import { McpTab } from './components/McpTab';
import { TerminalTab, type EngineLoadStatus } from './components/TerminalTab';
import type { SpaceTurn } from './components/TurnCard';
import {
  SPACE_FALLBACK_BUNDLE_URLS,
  SPACE_SYSTEM_PROMPT,
  SPACE_TRY_URL,
  SPACE_WEIGHTS_URL,
  buildShareableSpaceUrl,
  formatBytesMb,
  parseSpaceUrlParams,
  resolveSpaceBundleUrl,
  shouldAutoWarm,
  type MissionCard,
  type SpaceTab,
} from './lib/spaceConfig';
import {
  initSpaceMcpServers,
  mcpExecutor,
  probeAndAddByoServer,
  probeSpaceServer,
  removeSpaceByoServer,
  resolveMcpToolsForTurn,
  tiersOf,
  toggleSpaceServer,
  type McpServer,
  type McpStatus,
} from './lib/spaceMcp';

async function inspectCacheStorage(): Promise<{ bytes: number | null; entries: number }> {
  if (typeof caches === 'undefined' || typeof caches.open !== 'function') {
    return { bytes: null, entries: 0 };
  }
  try {
    const cache = await caches.open(FLAGSHIP_CACHE_NAME);
    const keys = await cache.keys();
    if (!keys.length) return { bytes: null, entries: 0 };
    let total = 0;
    for (const req of keys) {
      const res = await cache.match(req);
      if (!res) continue;
      const cl = res.headers.get('content-length');
      if (cl && Number.isFinite(Number(cl)) && Number(cl) > 0) {
        total += Number(cl);
      } else {
        const buf = await res.clone().arrayBuffer();
        total += buf.byteLength;
      }
    }
    return { bytes: total > 0 ? total : null, entries: keys.length };
  } catch {
    return { bytes: null, entries: 0 };
  }
}

export function App() {
  const initialUrl = useMemo(
    () => (typeof window !== 'undefined' ? parseSpaceUrlParams(window.location.search) : parseSpaceUrlParams('')),
    [],
  );

  const [tab, setTab] = useState<SpaceTab>(initialUrl.tab);
  const [draft, setDraft] = useState<string>(initialUrl.ask);
  const [turns, setTurns] = useState<SpaceTurn[]>([]);
  const [inspectedTurnId, setInspectedTurnId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [queuedMission, setQueuedMission] = useState<{ prompt: string; isolate: boolean } | null>(
    initialUrl.autorun ? { prompt: initialUrl.ask, isolate: true } : null,
  );
  const [toolsEnabled, setToolsEnabled] = useState<boolean>(initialUrl.tools ?? true);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator === 'undefined' ? true : navigator.onLine !== false,
  );

  const [settings, setSettings] = useState<InspectorSettings>({
    preferWebGPU: true,
    constrainedTools: initialUrl.grammar ?? true,
    prefixCache: true,
    thinkEnabled: initialUrl.think ?? true,
    thinkTokens: 128,
    temperature: 0.0,
    repetitionPenalty: 1.08,
    maxTokens: 512,
  });

  const [engine, setEngine] = useState<EngineLoadStatus>({
    state: 'idle',
    loaded: 0,
    total: 0,
    backend: 'webgpu',
    cached: false,
  });

  const [cacheBytes, setCacheBytes] = useState<number | null>(null);
  const [cacheEntries, setCacheEntries] = useState(0);
  const [purging, setPurging] = useState(false);

  const [servers, setServers] = useState<McpServer[]>(() => initSpaceMcpServers());
  const [serverStatuses, setServerStatuses] = useState<Record<string, McpStatus>>({});
  const [approval, setApproval] = useState<ApprovalRequest | null>(null);

  const clientRef = useRef<FlagshipWorkerClient | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);
  const autoRunConsumedRef = useRef(false);
  const loadPromiseRef = useRef<Promise<'webgpu' | 'cpu' | null> | null>(null);
  const turnsRef = useRef<SpaceTurn[]>([]);
  turnsRef.current = turns;

  const refreshCacheInfo = useCallback(async () => {
    const info = await inspectCacheStorage();
    setCacheBytes(info.bytes);
    setCacheEntries(info.entries);
    if (info.entries > 0) {
      setEngine((prev) => (prev.cached ? prev : { ...prev, cached: true }));
    }
  }, []);

  // Track live browser online/offline state for the Airplane-Mode proof badge
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    void refreshCacheInfo();
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [refreshCacheInfo]);

  // Terminate worker cleanly on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      clientRef.current?.terminate();
      clientRef.current = null;
    };
  }, []);

  // Load engine weights inside dedicated Web Worker
  const startEngineLoad = useCallback(
    async (preferWebGPUOverride?: boolean): Promise<'webgpu' | 'cpu' | null> => {
      const prefer = preferWebGPUOverride ?? settings.preferWebGPU;
      if (loadPromiseRef.current && preferWebGPUOverride === undefined) {
        return loadPromiseRef.current;
      }
      if (preferWebGPUOverride !== undefined && clientRef.current) {
        abortRef.current?.abort();
        clientRef.current.terminate();
        clientRef.current = null;
        loadPromiseRef.current = null;
      }
      if (!clientRef.current) {
        clientRef.current = new FlagshipWorkerClient({
          bundleUrl: resolveSpaceBundleUrl(),
          fallbackBundleUrls: [...SPACE_FALLBACK_BUNDLE_URLS],
          preferWebGPU: prefer,
        });
      }
      const client = clientRef.current;
      setEngine((prev) => ({
        ...prev,
        state: 'downloading',
        loaded: 0,
        total: prev.total || 64_796_112,
        error: undefined,
      }));

      const p = client
        .load({
          onProgress: (prog) => {
            if (prog.phase === 'init') {
              setEngine((prev) => ({
                ...prev,
                state: prog.loaded >= prog.total ? 'ready' : 'compiling',
              }));
            } else {
              setEngine((prev) => ({
                ...prev,
                state: 'downloading',
                loaded: prog.loaded,
                total: prog.total || prev.total || 64_796_112,
              }));
            }
          },
        })
        .then(async (res) => {
          setEngine((prev) => ({
            ...prev,
            state: 'ready',
            backend: res.backend,
            cached: true,
          }));
          if (res.backend === 'cpu') {
            setSettings((prev) => (prev.maxTokens > 256 ? { ...prev, maxTokens: 256 } : prev));
          }
          await refreshCacheInfo();
          return res.backend;
        })
        .catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : String(err);
          setEngine((prev) => ({ ...prev, state: 'error', error: msg }));
          loadPromiseRef.current = null;
          return null;
        });

      loadPromiseRef.current = p;
      return p;
    },
    [refreshCacheInfo, settings.preferWebGPU],
  );

  // Desktop auto-warm; mobile (<768px) or <=2GB RAM waits for explicit opt-in
  useEffect(() => {
    const devMem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
    if (shouldAutoWarm({ deviceMemory: devMem, innerWidth: window.innerWidth })) {
      void startEngineLoad();
    }
    // Only evaluate once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live health probes for enabled MCP servers when online
  const probeAllServers = useCallback(
    async (list: McpServer[], refresh = false) => {
      if (!isOnline) return;
      const targets = list.filter((s) => s.enabled);
      if (!targets.length) return;
      setServerStatuses((prev) => {
        const next = { ...prev };
        for (const s of targets) next[s.url] = { state: 'loading', tools: [] };
        return next;
      });
      await Promise.allSettled(
        targets.map(async (s) => {
          const status = await probeSpaceServer(s, refresh);
          setServerStatuses((prev) => ({ ...prev, [s.url]: status }));
        }),
      );
    },
    [isOnline],
  );

  useEffect(() => {
    if (isOnline) {
      void probeAllServers(servers, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  const handleToggleServer = useCallback(
    (url: string, enabled: boolean) => {
      const next = toggleSpaceServer(url, enabled);
      setServers(next);
      if (enabled && isOnline) {
        const target = next.find((s) => s.url === url);
        if (target) {
          setServerStatuses((prev) => ({ ...prev, [url]: { state: 'loading', tools: [] } }));
          void probeSpaceServer(target, true).then((status) => {
            setServerStatuses((prev) => ({ ...prev, [url]: status }));
          });
        }
      }
    },
    [isOnline],
  );

  const handleAddByo = useCallback(async (url: string, name?: string) => {
    const res = await probeAndAddByoServer(url, name);
    setServers((prev) => [...prev.filter((s) => s.url !== res.server.url), res.server]);
    setServerStatuses((prev) => ({
      ...prev,
      [res.server.url]: {
        state: 'ready',
        tools: res.tools,
        ms: res.ms,
        proxied: res.proxied,
      },
    }));
  }, []);

  const handleRemoveByo = useCallback((url: string) => {
    const next = removeSpaceByoServer(url);
    setServers(next);
    setServerStatuses((prev) => {
      const copy = { ...prev };
      delete copy[url];
      return copy;
    });
  }, []);

  const runPrompt = useCallback(
    async (rawPrompt?: string, opts?: { isolate?: boolean }) => {
      const q = (rawPrompt ?? draft).trim();
      if (!q || generating) return;

      setDraft('');
      setTab('terminal');
      setGenerating(true);

      const turnId = `t_${(seqRef.current += 1)}`;
      const history: FlagshipTurn[] = [];
      if (!opts?.isolate) {
        for (const t of turnsRef.current) {
          history.push({ role: 'user', content: t.question });
          history.push({
            role: 'assistant',
            content: t.answer,
            ...(t.toolCalls.length
              ? {
                  tool_calls: t.toolCalls.map((c) => ({
                    name: c.name,
                    arguments: c.arguments,
                    result: c.result,
                  })),
                }
              : {}),
          });
        }
      }
      history.push({ role: 'user', content: q });

      const initialTurn: SpaceTurn = {
        id: turnId,
        question: q,
        answer: '',
        reasoning: '',
        toolCalls: [],
        runningTools: [],
        streaming: true,
      };
      setTurns((prev) => [...prev, initialTurn]);
      setInspectedTurnId(turnId);

      const patchTurn = (fn: (t: SpaceTurn) => SpaceTurn) => {
        setTurns((prev) => prev.map((item) => (item.id === turnId ? fn(item) : item)));
      };

      const ctl = new AbortController();
      abortRef.current = ctl;

      try {
        if (engine.state !== 'ready') {
          await startEngineLoad();
        }
        const client = clientRef.current;
        if (!client) {
          throw new Error('Model engine failed to initialise.');
        }

        const directNoTool = isDirectNoToolPrompt(q);
        const offered =
          toolsEnabled && !directNoTool ? await resolveMcpToolsForTurn(q) : null;
        const mcpTools = offered?.tools ?? [];
        const runMcp = mcpExecutor(mcpTools);
        const kit = browserToolkit({ now: Date.now() });
        const selectedKit = toolsEnabled ? selectBrowserTools(q, kit.tools) : [];
        const defs =
          toolsEnabled && !directNoTool
            ? [...toolDefsFromSchemas(mcpTools.map((t) => t.schema)), ...selectedKit]
            : [];

        const reply = await client.ask({
          turns: history,
          tokens: settings.maxTokens,
          sampling: {
            temperature: settings.temperature,
            top_p: 1.0,
            min_p: 0.0,
            repetition_penalty: settings.repetitionPenalty,
          },
          thinking: settings.thinkEnabled,
          thinkTokens: settings.thinkTokens,
          system: SPACE_SYSTEM_PROMPT || undefined,
          tools: defs,
          maxToolRounds: 2,
          maxCallsPerRound: 1,
          stopToolsAfterSuccess: true,
          constrainedTools: settings.constrainedTools,
          prefixCache: settings.prefixCache,
          tiers: offered ? tiersOf(offered) : undefined,
          executeTool: async (name, args, signal) => {
            if (kit.has(name)) {
              const out = await kit.run(name, args);
              if (out.startsWith('Error:')) {
                return { result: { error: out.replace(/^Error:\s*/, '') } };
              }
              if (name === 'js.eval' || name === 'browser.js') {
                const num = Number(out);
                const val =
                  out !== '' && Number.isFinite(num) && String(num) === out.trim() ? num : out;
                return { result: { ok: true, result: val, text: out } };
              }
              return { result: { text: out } };
            }
            const hit = await runMcp(name, args, signal ?? ctl.signal);
            return hit ?? { result: { error: `no tool named ${name}` } };
          },
          onApprove: async (name, args, tier) => {
            return new Promise<boolean>((resolve) => {
              setApproval({
                name,
                arguments: args,
                tier,
                resolve: (ok) => {
                  setApproval(null);
                  resolve(ok);
                },
              });
            });
          },
          onPrefill: (done, total) => {
            patchTurn((t) => ({ ...t, prefill: { done, total } }));
          },
          onToken: (text) => {
            patchTurn((t) => ({ ...t, prefill: undefined, answer: t.answer + text }));
          },
          onReasoning: (text) => {
            patchTurn((t) => ({ ...t, prefill: undefined, reasoning: t.reasoning + text }));
          },
          onToolStart: (call) => {
            patchTurn((t) => ({
              ...t,
              runningTools: [
                ...t.runningTools,
                {
                  round: call.round,
                  name: call.name,
                  arguments: call.arguments,
                  tier: call.tier,
                },
              ],
            }));
          },
          onToolDone: (call) => {
            patchTurn((t) => ({
              ...t,
              runningTools: t.runningTools.filter(
                (r) => !(r.round === call.round && r.name === call.name),
              ),
              toolCalls: [...t.toolCalls, call as unknown as ToolCall],
            }));
          },
          signal: ctl.signal,
        });

        patchTurn((t) => ({
          ...t,
          answer: reply.answer ?? t.answer,
          reasoning: reply.reasoning ?? t.reasoning,
          toolCalls: reply.meta?.tool_calls ?? t.toolCalls,
          runningTools: [],
          prefill: undefined,
          streaming: false,
          meta: reply.meta,
        }));
      } catch (err: unknown) {
        const isAbort = ctl.signal.aborted || (err instanceof Error && err.name === 'AbortError');
        patchTurn((t) => ({
          ...t,
          runningTools: [],
          prefill: undefined,
          streaming: false,
          aborted: isAbort,
          error: isAbort ? undefined : err instanceof Error ? err.message : String(err),
        }));
      } finally {
        if (abortRef.current === ctl) abortRef.current = null;
        setGenerating(false);
      }
    },
    [draft, engine.state, generating, settings, startEngineLoad, toolsEnabled],
  );

  // Auto-fire queued mission or URL ?autorun=1 prompt once ready
  useEffect(() => {
    if (!queuedMission || generating) return;
    if (engine.state === 'ready') {
      const next = queuedMission;
      setQueuedMission(null);
      autoRunConsumedRef.current = true;
      void runPrompt(next.prompt, { isolate: next.isolate });
    }
  }, [engine.state, generating, queuedMission, runPrompt]);

  // If URL requested autorun on a mobile/idle viewport, kick off loading immediately
  useEffect(() => {
    if (initialUrl.autorun && !autoRunConsumedRef.current && engine.state === 'idle') {
      void startEngineLoad();
    }
  }, [engine.state, initialUrl.autorun, startEngineLoad]);

  const handleMissionClick = useCallback(
    (card: MissionCard) => {
      if (generating) return;
      if (engine.state === 'ready') {
        void runPrompt(card.prompt, { isolate: true });
        return;
      }
      setQueuedMission({ prompt: card.prompt, isolate: true });
      if (engine.state === 'idle' || engine.state === 'error') {
        void startEngineLoad();
      }
    },
    [engine.state, generating, runPrompt, startEngineLoad],
  );

  const handleTestBout = useCallback(
    (prompt: string) => {
      setTab('terminal');
      if (generating) {
        setDraft(prompt);
        return;
      }
      if (engine.state === 'ready') {
        void runPrompt(prompt, { isolate: true });
        return;
      }
      setQueuedMission({ prompt, isolate: true });
      if (engine.state === 'idle' || engine.state === 'error') {
        void startEngineLoad();
      }
    },
    [engine.state, generating, runPrompt, startEngineLoad],
  );

  const handleAbort = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handleNewChat = useCallback(() => {
    abortRef.current?.abort();
    setTurns([]);
    setInspectedTurnId(null);
    setDraft('');
    setQueuedMission(null);
  }, []);

  const handleSwitchBackend = useCallback(
    (preferWebGPU: boolean) => {
      setSettings((prev) => ({
        ...prev,
        preferWebGPU,
        maxTokens: !preferWebGPU && prev.maxTokens > 256 ? 256 : prev.maxTokens,
      }));
      void startEngineLoad(preferWebGPU);
    },
    [startEngineLoad],
  );

  const handleInspectRawWire = useCallback((turn: SpaceTurn) => {
    setInspectedTurnId(turn.id);
    setTab('inspector');
  }, []);

  const handleCopyShareLink = useCallback(
    (turn: SpaceTurn) => {
      const url = buildShareableSpaceUrl(window.location.href, {
        ask: turn.question,
        autorun: true,
        tab: 'terminal',
        think: settings.thinkEnabled,
        tools: toolsEnabled,
        grammar: settings.constrainedTools,
      });
      void navigator.clipboard?.writeText(url).catch(() => undefined);
    },
    [settings.constrainedTools, settings.thinkEnabled, toolsEnabled],
  );

  const handlePurgeCache = useCallback(async () => {
    setPurging(true);
    try {
      if (typeof caches !== 'undefined' && typeof caches.delete === 'function') {
        await caches.delete(FLAGSHIP_CACHE_NAME);
      }
      clientRef.current?.terminate();
      clientRef.current = null;
      window.location.reload();
    } catch {
      setPurging(false);
    }
  }, []);

  const enabledMcpCount = servers.filter((s) => s.enabled).length;
  const inspectedTurn =
    turns.find((t) => t.id === inspectedTurnId) ??
    [...turns].reverse().find((t) => Boolean(t.meta)) ??
    null;

  const pct =
    engine.total > 0 ? Math.min(100, Math.round((engine.loaded / engine.total) * 100)) : 0;

  return (
    <div className="nk-shell">
      <header className="nk-topbar">
        <div className="nk-topbar-left">
          <div className="nk-brand">
            <span className="nk-brand-shield" aria-hidden="true">
              🛡️
            </span>
            <span className="nk-brand-name">Ned Kelly 100M</span>
            <span className="nk-brand-meta">64.8 MB · 4:1 Hybrid</span>
          </div>

          <div className="nk-status-group">
            {engine.state === 'idle' && (
              <button
                type="button"
                className="nk-pill nk-pill-cta"
                onClick={() => void startEngineLoad()}
              >
                <Download size={12} />
                Load 64.8 MB
              </button>
            )}

            {(engine.state === 'downloading' || engine.state === 'compiling') && (
              <span className="nk-pill nk-pill-loading" aria-live="polite">
                <Loader2 size={11} className="nk-spin" />
                {engine.state === 'compiling'
                  ? 'Compiling shaders…'
                  : `${formatBytesMb(engine.loaded)} / ${
                      engine.total > 0 ? formatBytesMb(engine.total) : '64.8'
                    } MB`}
                <span
                  className="nk-pill-progress-bar"
                  style={{ width: `${engine.state === 'compiling' ? 95 : Math.max(4, pct)}%` }}
                />
              </span>
            )}

            {engine.state === 'ready' && (
              <button
                type="button"
                className={`nk-pill ${engine.backend === 'webgpu' ? 'nk-pill-ready' : 'nk-pill-cpu'}`}
                onClick={() => setTab('inspector')}
                title="Open Under the Hood inspector"
              >
                <span className="nk-dot" />
                {engine.backend === 'webgpu' ? 'WebGPU Ready' : 'CPU Mode'}
                {engine.cached ? ' · Cached ✓' : ''}
              </button>
            )}

            {engine.state === 'error' && (
              <button
                type="button"
                className="nk-pill nk-pill-error"
                onClick={() => void startEngineLoad()}
                title={engine.error}
              >
                Retry Load
              </button>
            )}

            <span
              className={`nk-pill ${isOnline ? '' : 'nk-pill-offline'}`}
              title={
                isOnline
                  ? 'Weights and inference execute strictly inside this browser tab'
                  : 'Disconnected from internet — local inference verified'
              }
              data-testid="network-proof-pill"
            >
              {isOnline ? <ShieldCheck size={12} color="#6fd69b" /> : <WifiOff size={12} />}
              {isOnline ? '0 Cloud LLM Calls' : 'OFFLINE VERIFIED ✓'}
            </span>
          </div>
        </div>

        <nav className="nk-tabs" aria-label="Space workbench views">
          <button
            type="button"
            className={`nk-tab${tab === 'terminal' ? ' active' : ''}`}
            onClick={() => setTab('terminal')}
          >
            Agent Terminal
          </button>
          <button
            type="button"
            className={`nk-tab${tab === 'inspector' ? ' active' : ''}`}
            onClick={() => setTab('inspector')}
          >
            Under the Hood
          </button>
          <button
            type="button"
            className={`nk-tab${tab === 'mcp' ? ' active' : ''}`}
            onClick={() => setTab('mcp')}
          >
            MCP Tools
            <span className="nk-tab-badge">{enabledMcpCount} + 2</span>
          </button>
          <button
            type="button"
            className={`nk-tab${tab === 'bouts' ? ' active' : ''}`}
            onClick={() => setTab('bouts')}
          >
            9–0 Fight Card
          </button>
        </nav>

        <div className="nk-topbar-right">
          <a
            className="nk-ext-link"
            href={SPACE_WEIGHTS_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Weights <ExternalLink size={11} />
          </a>
          <a
            className="nk-ext-link nk-ext-link-hide-md"
            href={SPACE_TRY_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            nothingup.org/try <ExternalLink size={11} />
          </a>
        </div>
      </header>

      <main className="nk-main">
        {tab === 'terminal' && (
          <TerminalTab
            turns={turns}
            draft={draft}
            onDraftChange={setDraft}
            onSend={(p) => void runPrompt(p)}
            onMissionClick={handleMissionClick}
            onAbort={handleAbort}
            onNewChat={handleNewChat}
            onInspectRawWire={handleInspectRawWire}
            onCopyShareLink={handleCopyShareLink}
            onStartLoad={() => void startEngineLoad()}
            generating={generating}
            thinkEnabled={settings.thinkEnabled}
            onToggleThink={() =>
              setSettings((prev) => ({ ...prev, thinkEnabled: !prev.thinkEnabled }))
            }
            toolsEnabled={toolsEnabled}
            onToggleTools={() => setToolsEnabled((v) => !v)}
            engine={engine}
            queuedPrompt={queuedMission?.prompt ?? null}
            isOnline={isOnline}
          />
        )}

        {tab === 'inspector' && (
          <InspectorTab
            settings={settings}
            activeBackend={engine.backend}
            onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
            onSwitchBackend={handleSwitchBackend}
            inspectedTurn={inspectedTurn}
            cacheBytes={cacheBytes}
            cacheEntries={cacheEntries}
            onPurgeCache={() => void handlePurgeCache()}
            purging={purging}
          />
        )}

        {tab === 'mcp' && (
          <McpTab
            servers={servers}
            statuses={serverStatuses}
            isOnline={isOnline}
            onProbeAll={(refresh) => void probeAllServers(servers, refresh)}
            onToggleServer={handleToggleServer}
            onAddByo={handleAddByo}
            onRemoveByo={handleRemoveByo}
          />
        )}

        {tab === 'bouts' && <BoutsTab onTestBout={handleTestBout} />}
      </main>

      {approval && <ApprovalModal request={approval} />}
    </div>
  );
}
