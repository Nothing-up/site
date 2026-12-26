import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { RunningTool, Supplement, ToolCall } from '../../ToolCard';
import type { DrakeGameConfig } from '@/lib/drakeEngine';
import { desktopAuthHeaders, publicUrl } from '@/lib/api';
import {
  PUBLIC_EDITION, chatStream,
  type ToolSchema,
} from '@/lib/providers';
import { FLAGSHIP_CACHE_NAME, resolveFlagshipAssetUrls } from '@/lib/flagship/bundle';
import { applyArrangement, pageCards, resetArrangement, type Arrangement } from '@/lib/pageCards';
import { isPageTool, PAGE_TIERS, PAGE_TOOLS, runPageTool } from '@/lib/consoleAgent';
import {
  MCP_EVENT,
  ensureDefaultMcpServers,
  loadMcpServers,
  mcpExecutor,
  mcpStatus,
  permOf,
  tiersOf,
  toolsFor,
  type McpServer,
  type McpStatus,
} from '@/lib/mcp';
import {
  NEEDS_LOGIN,
  activePageSnapshot,
  compactToolSummary,
  type Live,
  type Model,
  type Reply,
  type Sampling,
  type Say,
} from '@/lib/chatConsoleModel';
import { FLAGSHIP_BUNDLE_URL, FLAGSHIP_MODEL_NAME } from './useFlagshipConnection';
import type { FlagshipTurn } from '@/lib/flagship/chat';

const FOLLOW_UP_ANAPHORA_RE =
  /\b(?:it|its|that|those|them|they|their|these|this|he|she|his|her|former|latter|above|previous|earlier|last\s+(?:one|result|paper|model|answer)|first\s+one|second\s+one|third\s+one)\b/i;
const FOLLOW_UP_START_RE =
  /^\s*(?:and|also|now|what\s+about|how\s+about|why|explain|expand|continue|tell\s+me\s+more|more\s+about|elaborate|summarize|summarise|compare\s+with|add|subtract|multiply|divide|check\s+that|try\s+again)\b/i;

/**
 * True when `q` refers back to prior conversation turns (pronouns, demonstratives, continuation
 * cues, or terse elliptical follow-ups <= 3 words). Self-contained questions return `false` so
 * Ned Kelly 100M's 103M recurrent GDN state is never cross-contaminated by unrelated prior entities.
 */
export function isFollowUpPrompt(q: string): boolean {
  const trimmed = q.trim();
  if (!trimmed) return false;
  if (FOLLOW_UP_ANAPHORA_RE.test(trimmed) || FOLLOW_UP_START_RE.test(trimmed)) return true;
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  return wordCount <= 3;
}

/**
 * Build the turn history passed to `askFlagship` from prior transcript entries strictly before `q`.
 * Never duplicates `q`, strips local Console slash-command pairs (`/tools`, `/help`), starts clean
 * for self-contained queries to avoid 103M recurrent GDN entity bleed, and replays compact native
 * `<tool_call>/<tool_response>` history on genuine follow-up turns.
 */
export function buildFlagshipTurns(priorSays: readonly Say[], q: string): FlagshipTurn[] {
  if (!priorSays.length || !isFollowUpPrompt(q)) {
    return [{ role: 'user', content: q }];
  }
  const clean: FlagshipTurn[] = [];
  for (let i = 0; i < priorSays.length; i++) {
    const s = priorSays[i]!;
    if (s.model === 'Console') continue;
    if (s.role === 'you' && priorSays[i + 1]?.model === 'Console') continue;
    if (!s.text && !s.meta?.tool_calls?.length) continue;
    clean.push({
      role: s.role === 'you' ? 'user' : 'assistant',
      content: s.text,
      ...(s.role === 'thorp' && s.meta?.tool_calls?.length
        ? {
            tool_calls: s.meta.tool_calls.map((tc) => ({
              name: tc.name,
              arguments: tc.arguments,
              result: tc.result,
            })),
          }
        : {}),
    });
  }
  // Keep at most the last 2 exchanges (4 turns) for follow-ups so 103M context stays crisp.
  const recent = clean.slice(-4);
  recent.push({ role: 'user', content: q });
  return recent;
}

export const BUILTIN_BROWSER_TOOL_COUNT = 2; // js.eval, browser.time

export type LoadProgress = { phase: 'download' | 'init' | 'prefill'; loaded: number; total: number };

export interface WarmupState {
  state: 'idle' | 'downloading' | 'compiling' | 'ready' | 'error';
  pct: number | null;
  loadedMb?: string;
  totalMb?: string;
  backend?: 'webgpu' | 'cpu';
  error?: string;
}

const fmtMb = (bytes: number): string => (bytes / (1024 * 1024)).toFixed(1);

// Lazy singleton FlagshipWorkerClient per bundle URL so weights stay loaded across turns.
const flagshipClients = new Map<string, import('@/lib/flagship/workerClient').FlagshipWorkerClient>();
async function getFlagshipClient(bundleUrl: string) {
  const key = bundleUrl.endsWith('/') ? bundleUrl : `${bundleUrl}/`;
  let client = flagshipClients.get(key);
  if (!client) {
    const { FlagshipWorkerClient } = await import('@/lib/flagship/workerClient');
    client = new FlagshipWorkerClient({ bundleUrl: key, preferWebGPU: true });
    flagshipClients.set(key, client);
  }
  return client;
}

export interface UseChatTurnRunnerOptions {
  open: boolean;
  chosen: Model | null;
  said: MutableRefObject<Say[]>;
  setSays: Dispatch<SetStateAction<Say[]>>;
  persist: (next: Say[]) => void;
  input: string;
  setInput: Dispatch<SetStateAction<string>>;
  setEditing: Dispatch<SetStateAction<number | null>>;
  setFolded: Dispatch<SetStateAction<Set<number>>>;
  recall: MutableRefObject<{ at: number; draft: string } | null>;
  toEnd: (smooth?: boolean) => void;
  tokens: number;
  browserTokens: number;
  sampling: Sampling;
  think: boolean;
  thinkingToggle: boolean;
  reasoningEffort: 'low' | 'medium' | 'high';
  thinkCap: number;
  thinkCapNow: number;
  toolsOk: boolean;
  useTools: boolean;
  step: string;
  promptable: boolean;
  system: string;
  setFailed: Dispatch<SetStateAction<boolean>>;
  setHealth: Dispatch<SetStateAction<{ ok: boolean; why?: string } | null>>;
  setDockedSupplement: Dispatch<SetStateAction<Supplement | null>>;
  setActiveGame: Dispatch<SetStateAction<DrakeGameConfig | null>>;
}

export function useChatTurnRunner(opts: UseChatTurnRunnerOptions) {
  const {
    open, chosen, said, setSays, persist, input, setInput, setEditing, setFolded,
    recall, toEnd, tokens, browserTokens, sampling, think, thinkingToggle,
    reasoningEffort, thinkCap, thinkCapNow, toolsOk, useTools, step,
    promptable, system, setFailed, setHealth, setDockedSupplement, setActiveGame,
  } = opts;

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [live, setLive] = useState<Live | null>(null);
  const [loadProgress, setLoadProgress] = useState<LoadProgress | null>(null);
  const [liveSince, setLiveSince] = useState(0);
  const [, setTick] = useState(0);
  const [lastReq, setLastReq] = useState<Record<string, unknown> | null>(null);
  const [lastReply, setLastReply] = useState<Reply | null>(null);
  const [trustActing, setTrustActing] = useState(false);
  const trustActingRef = useRef(trustActing);
  trustActingRef.current = trustActing;
  const [pendingGate, setPendingGate] = useState<{ item: RunningTool; resolve: (ok: boolean) => void } | null>(null);
  const pendingGateRef = useRef(pendingGate);
  pendingGateRef.current = pendingGate;
  const toolCatalogRef = useRef<{ schemas: ToolSchema[]; tiers: Record<string, string> } | null>(null);
  const stopper = useRef<AbortController | null>(null);

  // Active MCP tool count for the quiet composer `Tools · N` pill.
  const [mcpServers, setMcpServers] = useState<McpServer[]>([]);
  const [mcpStatuses, setMcpStatuses] = useState<Record<string, McpStatus>>({});
  const [activeBackend, setActiveBackend] = useState<'webgpu' | 'cpu' | null>(null);
  const [warmup, setWarmup] = useState<WarmupState>({ state: 'idle', pct: null });
  const [warmupDeferred, setWarmupDeferred] = useState(false);
  const warmedBundleRef = useRef('');
  const warmupAliveRef = useRef(true);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false,
  );

  useEffect(() => {
    warmupAliveRef.current = true;
    return () => { warmupAliveRef.current = false; };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = (): void => setIsOffline(false);
    const onOffline = (): void => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const startWarmup = useCallback((bundleUrl: string): void => {
    if (typeof Worker === 'undefined') return;
    const key = bundleUrl.endsWith('/') ? bundleUrl : `${bundleUrl}/`;
    if (warmedBundleRef.current === key) return;
    warmedBundleRef.current = key;
    setWarmupDeferred(false);
    setWarmup({ state: 'downloading', pct: null });
    void getFlagshipClient(key)
      .then((client) => client.load({
        onProgress: (p) => {
          if (!warmupAliveRef.current) return;
          if (p.phase === 'download') {
            const pct = p.total > 0 ? Math.max(2, Math.min(100, Math.round((100 * p.loaded) / p.total))) : null;
            setWarmup({
              state: 'downloading',
              pct,
              loadedMb: fmtMb(p.loaded),
              totalMb: p.total > 0 ? fmtMb(p.total) : undefined,
            });
          } else if (p.phase === 'init') {
            setWarmup({ state: 'compiling', pct: null });
          }
        },
      }))
      .then((res) => {
        if (!warmupAliveRef.current) return;
        const be = res?.backend === 'webgpu' || res?.backend === 'cpu' ? res.backend : undefined;
        if (be) setActiveBackend(be);
        setWarmup({ state: 'ready', pct: 100, backend: be });
      })
      .catch((e) => {
        if (!warmupAliveRef.current) return;
        warmedBundleRef.current = '';
        setWarmup({ state: 'error', pct: null, error: String((e as Error)?.message || e) });
      });
  }, []);

  const triggerWarmup = useCallback((): void => {
    if (!chosen || chosen.via) return;
    const bundle = String(chosen.bundle || FLAGSHIP_BUNDLE_URL);
    startWarmup(bundle);
  }, [chosen, startWarmup]);

  // Background WebGPU pre-warming: automatic on desktop, deferred on saveData / coarse mobile unless already cached.
  useEffect(() => {
    if (!open || !chosen || chosen.via) return;
    const isFlagship = PUBLIC_EDITION || Boolean((chosen.facts as { gdn?: string } | null | undefined)?.gdn);
    if (!isFlagship) return;
    if (typeof Worker === 'undefined') return;
    const bundle = String(chosen.bundle || FLAGSHIP_BUNDLE_URL);
    const key = bundle.endsWith('/') ? bundle : `${bundle}/`;
    if (warmedBundleRef.current === key) return;

    const saveData = typeof navigator !== 'undefined'
      && (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const coarseMobile = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(max-width: 760px) and (pointer: coarse)').matches;

    if (!saveData && !coarseMobile) {
      startWarmup(key);
      return;
    }

    let cancelled = false;
    void (async () => {
      let cached = false;
      try {
        if (typeof caches !== 'undefined') {
          const cache = await caches.open(FLAGSHIP_CACHE_NAME);
          const urls = resolveFlagshipAssetUrls(key, 'weights.bin');
          for (const url of urls) {
            if (await cache.match(url)) {
              cached = true;
              break;
            }
          }
        }
      } catch {
        cached = false;
      }
      if (cancelled || !warmupAliveRef.current) return;
      if (cached) {
        startWarmup(key);
      } else {
        setWarmupDeferred(true);
        setWarmup({ state: 'idle', pct: null });
      }
    })();
    return () => { cancelled = true; };
  }, [open, chosen, startWarmup]);
  const refreshMcp = (refresh = false): void => {
    const list = loadMcpServers();
    setMcpServers(list);
    for (const s of list) {
      if (!s.enabled && !refresh) continue;
      if (refresh) {
        setMcpStatuses((st) => ({ ...st, [s.url]: { state: 'loading', tools: st[s.url]?.tools ?? [] } }));
      }
      void mcpStatus(s, refresh).then((r) => setMcpStatuses((st) => ({ ...st, [s.url]: r }))).catch(() => {});
    }
  };
  useEffect(() => {
    if (!open) return;
    ensureDefaultMcpServers();
    const read = (): void => {
      const list = loadMcpServers();
      setMcpServers(list);
      for (const s of list) {
        if (!s.enabled) continue;
        setMcpStatuses((st) => (st[s.url] ? st : { ...st, [s.url]: { state: 'loading', tools: [] } }));
        void mcpStatus(s).then((r) => setMcpStatuses((st) => ({ ...st, [s.url]: r }))).catch(() => {});
      }
    };
    read();
    window.addEventListener(MCP_EVENT, read);
    return () => window.removeEventListener(MCP_EVENT, read);
  }, [open]);

  const activeMcpToolCount = useMemo(
    () =>
      mcpServers
        .filter((s) => s.enabled)
        .reduce(
          (sum, s) => sum + (mcpStatuses[s.url]?.tools || []).filter((t) => permOf(s, t.tool, t.readOnly) !== 'off').length,
          0,
        ),
    [mcpServers, mcpStatuses],
  );
  const totalToolCount = BUILTIN_BROWSER_TOOL_COUNT + activeMcpToolCount;

  useEffect(() => {
    if (!busy) return;
    const t = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, [busy]);

  const send = async (text?: string, cut?: number): Promise<void> => {
    const q = (text ?? input).trim();
    if (!q || busy || !chosen) return;
    if (text === undefined) setInput('');
    recall.current = null;
    setEditing(null);
    setBusy(true);
    setLiveSince(Date.now());
    setLoadProgress(null);
    setErr('');
    const mine: Say = { role: 'you', text: q };
    const before = cut != null ? said.current.slice(0, cut) : said.current;
    if (cut != null) setFolded(new Set());
    const nextUser = [...before, mine];
    said.current = nextUser;
    setSays(nextUser);
    persist(nextUser);
    toEnd();
    try {
      const history = said.current
        .slice(0, -1)
        .filter((s) => s.text || s.meta?.tool_calls?.length)
        .map((s) => ({
          role: s.role === 'you' ? 'user' : 'assistant',
          text: s.text,
          ...(s.meta?.tool_calls?.length ? { tool_calls: s.meta.tool_calls.map(compactToolSummary) } : {}),
        }));
      const cardsHere = chosen.kind === 'foreign' ? [] : pageCards();
      const pageHere = activePageSnapshot();
      const body = chosen.kind === 'foreign'
        ? { model: chosen.model, q, tokens, ...sampling, thinking: think ? 'on' : 'off', think_tokens: thinkCap, history, tools: toolsOk && useTools ? 'on' : 'off',
            ...(pageHere ? { page: pageHere } : {}),
            ...(promptable && system ? { system } : {}) }
        : { run: chosen.run?.run, q, tokens, temperature: 0.7, history, ...(step ? { step } : {}),
            ...(thinkingToggle ? { thinking: think ? 'on' : 'off' } : {}), ...(toolsOk ? { tools: useTools ? 'on' : 'off' } : {}),
            ...(cardsHere.length ? { page_cards: cardsHere } : {}) };
      const via = chosen.via;
      const isFlagshipInBrowser = !via && (PUBLIC_EDITION || Boolean((chosen.facts as { gdn?: string } | null | undefined)?.gdn));
      const turns = [
        ...history.map((h) => {
          // Never echo synthetic [Tools used: ...] strings into Ned Kelly 100M multi-turn history;
          // instead replay compact native <tool_call>/<tool_response> traces via `tool_calls`.
          const tcPrefix = !isFlagshipInBrowser && h.tool_calls?.length
            ? `[Tools used: ${h.tool_calls.map((t) => (t.summary ? `${t.name} → ${t.summary}` : t.name)).join('; ')}]\n`
            : '';
          return { role: h.role as 'user' | 'assistant', content: tcPrefix + h.text };
        }),
        { role: 'user' as const, content: q },
      ];
      const flagshipTurns = buildFlagshipTurns(before, q);
      setLastReq(via ? {
        provider: via.label,
        base: via.base,
        model: via.model,
        max_tokens: browserTokens,
        temperature: sampling.temperature,
        ...(thinkingToggle ? { reasoning_effort: think ? reasoningEffort : 'none' } : {}),
        messages: turns.length,
        tools: toolsOk && useTools,
      } : body);

      const ctl = new AbortController();
      stopper.current = ctl;
      const acc: Live = { text: '', thinking: '', n: 0, tools: [], running: [] };
      let painting: number | 0 = 0;
      let paintedAt = 0;
      const paint = (): void => {
        if (painting) return;
        painting = window.setTimeout(() => {
          painting = 0;
          paintedAt = performance.now();
          setLive({ ...acc });
        }, Math.max(0, 55 - (performance.now() - paintedAt)));
      };
      setLive({ ...acc });
      let d: Reply | null = null;
      try {
        if (via) {
          // Local serve_flagship.py on port 8790
          const t0 = performance.now();
          let catalog: { schemas: ToolSchema[]; tiers: Record<string, string> } | null = null;
          let memBlock = '';
          if (!PUBLIC_EDITION && toolsOk && useTools) {
            try {
              const [catRes, memRes] = await Promise.all([
                toolCatalogRef.current ? Promise.resolve(null) : fetch('/api/tools/schemas', { signal: ctl.signal }),
                fetch(`/api/memory/context?q=${encodeURIComponent(q)}`, { signal: ctl.signal }),
              ]);
              if (catRes?.ok) {
                const cd = await catRes.json();
                toolCatalogRef.current = { schemas: cd.schemas || [], tiers: cd.tiers || {} };
              }
              catalog = toolCatalogRef.current;
              if (memRes?.ok) {
                const md = await memRes.json();
                memBlock = String(md.block || '');
              }
            } catch { /* best-effort */ }
          }
          const mcp = toolsOk && useTools ? await toolsFor(q).catch(() => null) : null;
          const mcpTools = mcp?.tools ?? [];
          const runMcp = mcpExecutor(mcpTools);
          const sysCombined = [promptable ? system : '', memBlock].map((s) => (s || '').trim()).filter(Boolean).join('\n\n') || undefined;
          const res = await chatStream(
            via,
            turns,
            {
              maxTokens: browserTokens,
              temperature: sampling.temperature,
              topP: sampling.top_p,
              minP: sampling.min_p,
              repetitionPenalty: sampling.repetition_penalty,
              ...(thinkingToggle ? { thinking: think, reasoningEffort: think ? reasoningEffort : 'none' } : {}),
              signal: ctl.signal,
              system: sysCombined,
              tools: toolsOk && useTools ? [...(catalog?.schemas ?? []), ...PAGE_TOOLS, ...mcpTools.map((t) => t.schema)] : undefined,
              tiers: { ...(catalog?.tiers ?? {}), ...PAGE_TIERS, ...(mcp ? tiersOf(mcp) : {}) },
              executeTool: toolsOk && useTools
                ? async ({ name, arguments: args }) => {
                    if (isPageTool(name)) return runPageTool(name, args, ctl.signal);
                    const mcpHit = await runMcp(name, args, ctl.signal);
                    if (mcpHit) return mcpHit;
                    if (!catalog?.schemas?.length) return { result: { error: 'the server\'s tools are not reachable from here' } };
                    const tr = await fetch('/api/tools/run', {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify({
                        name,
                        arguments: args,
                        context: { interface: 'console_bridge', provider: via.provider, model: via.model },
                        page: activePageSnapshot(),
                      }),
                      signal: ctl.signal,
                    });
                    if (!tr.ok) return { result: { error: `tool bridge answered HTTP ${tr.status}` } };
                    return tr.json();
                  }
                : undefined,
              onApprove: async (st) => {
                if (trustActingRef.current) return true;
                return new Promise<boolean>((resolve) => {
                  setPendingGate({
                    item: { ...st, startedAt: Date.now() },
                    resolve: (ok) => { setPendingGate(null); resolve(ok); },
                  });
                });
              },
              onToolStart: (st) => {
                acc.running = [...acc.running, { ...st, startedAt: Date.now() }];
                paint();
              },
              onToolDone: (ev) => {
                acc.running = acc.running.filter((r) => !(r.round === ev.round && r.name === ev.name));
                const tc = ev as ToolCall;
                acc.tools = [...acc.tools, tc];
                if (tc.name === 'browser.dom.panel' && tc.result?.panel) setDockedSupplement(tc.result.panel as Supplement);
                if (tc.name === 'browser.game' && tc.result?.game) setActiveGame(tc.result.game as DrakeGameConfig);
                if (tc.result?.reset) resetArrangement();
                else if (tc.result?.arrangement && typeof tc.result.arrangement === 'object') {
                  applyArrangement(tc.result.arrangement as Arrangement);
                }
                paint();
              },
            },
            (dl) => {
              if (dl.kind === 'reasoning') acc.thinking += dl.text;
              else acc.text += dl.text;
              acc.n += 1;
              paint();
            },
          );
          const secs = (performance.now() - t0) / 1000;
          d = {
            answer: res.answer.trim(),
            meta: {
              prompt_tokens: res.promptTokens, answer_tokens: res.answerTokens, reasoning_tokens: res.reasoningTokens, cached_tokens: res.cachedTokens,
              finish: res.finish, seconds: Math.round(secs * 10) / 10,
              tok_s: res.answerTokens && secs > 0 ? Math.round((10 * res.answerTokens) / secs) / 10 : undefined,
              settings: { max_tokens: browserTokens, provider: via.label, model: via.model, tools: toolsOk && useTools },
              tool_calls: (res.toolCalls || []) as ToolCall[],
              memory_injected: Boolean(memBlock),
            },
          };
          d.reasoning = res.reasoning.trim();
        } else if (PUBLIC_EDITION || (chosen.facts as { gdn?: string } | null | undefined)?.gdn) {
          // In-browser Ned Kelly 100M via dedicated FlagshipWorkerClient singleton with honest progress.
          const bundle = String(chosen.bundle || FLAGSHIP_BUNDLE_URL);
          const main = (document.querySelector('main') as HTMLElement | null) || document.body;
          const page = { title: document.title, text: (main.innerText || '').slice(0, 20000), url: location.href };
          const [client, { browserToolkit, isDirectNoToolPrompt, selectBrowserTools, toolDefsFromSchemas }] = await Promise.all([
            getFlagshipClient(bundle),
            import('@/lib/flagship/browserTools'),
          ]);
          const directNoTool = isDirectNoToolPrompt(q);
          const mcp = toolsOk && useTools && !directNoTool ? await toolsFor(q).catch(() => null) : null;
          const mcpTools = mcp?.tools ?? [];
          const runMcp = mcpExecutor(mcpTools);
          const kit = browserToolkit({ page, now: Date.now(), cards: cardsHere });
          const selectedKitTools = useTools ? selectBrowserTools(q, kit.tools) : [];
          // Put domain MCP tools ahead of optional browser tools; omit browser tools unless intent matches.
          const defs = useTools && !directNoTool
            ? [...toolDefsFromSchemas(mcpTools.map((t) => t.schema)), ...selectedKitTools]
            : [];
          const baseSys = promptable ? system.trim() : '';
          const flagshipSystem = baseSys || undefined;
          let clearedProgress = false;
          const clearProgressOnce = () => {
            if (!clearedProgress) {
              clearedProgress = true;
              setLoadProgress(null);
            }
          };
          d = await client.ask({
            turns: flagshipTurns,
            tokens: browserTokens,
            sampling: { temperature: sampling.temperature, top_p: sampling.top_p, min_p: sampling.min_p, repetition_penalty: sampling.repetition_penalty },
            thinking: thinkingToggle ? think : null,
            thinkTokens: thinkCapNow,
            system: flagshipSystem || undefined,
            tools: defs,
            maxToolRounds: 2,
            maxCallsPerRound: 1,
            stopToolsAfterSuccess: true,
            tiers: mcp ? tiersOf(mcp) : undefined,
            executeTool: async (name, args) => {
              if (kit.has(name)) {
                const out = await kit.run(name, args);
                if (out.startsWith('Error:')) return { result: { error: out.replace(/^Error:\s*/, '') } };
                if (name === 'js.eval' || name === 'browser.js') {
                  const num = Number(out);
                  const val = out !== '' && Number.isFinite(num) && String(num) === out.trim() ? num : out;
                  return { result: { ok: true, result: val, text: out } };
                }
                return { result: { text: out } };
              }
              const hit = await runMcp(name, args, ctl.signal);
              if (hit) return hit;
              return { result: { error: `no tool named ${name}` } };
            },
            onApprove: async (name, args, tier) => {
              if (trustActingRef.current) return true;
              return new Promise<boolean>((resolve) => {
                setPendingGate({
                  item: { round: 0, index: 0, name, arguments: args, tier: tier || 'acting', startedAt: Date.now() },
                  resolve: (ok) => { setPendingGate(null); resolve(ok); },
                });
              });
            },
            onLoadProgress: (p) => {
              clearedProgress = false;
              if (p.phase === 'init' && p.loaded >= p.total) setLoadProgress(null);
              else setLoadProgress(p);
            },
            onPrefill: (done, total) => {
              clearedProgress = false;
              setLoadProgress({ phase: 'prefill', loaded: done, total });
            },
            onToken: (t) => { clearProgressOnce(); acc.text += t; acc.n += 1; paint(); },
            onReasoning: (t) => { clearProgressOnce(); acc.thinking += t; acc.n += 1; paint(); },
            onToolStart: (st) => {
              clearProgressOnce();
              acc.running = [...acc.running, { round: st.round, index: acc.running.length, name: st.name, arguments: st.arguments, tier: st.tier, startedAt: Date.now() }];
              paint();
            },
            onToolDone: (st) => {
              acc.running = acc.running.filter((r) => !(r.round === st.round && r.name === st.name));
              acc.tools = [...acc.tools, st as unknown as ToolCall];
              paint();
            },
            signal: ctl.signal,
            run: chosen.run?.run,
            step: chosen.run?.step,
          });
        } else {
          const r = await fetch(publicUrl('/api/chat/stream'), {
            method: 'POST',
            headers: { 'content-type': 'application/json', ...desktopAuthHeaders() },
            body: JSON.stringify(body),
            signal: ctl.signal,
          });
          if (r.status === 404) throw new Error('this dashboard has no /api/chat/stream yet: restart thorp dash');
          if (r.status === 401) throw new Error(NEEDS_LOGIN);
          if (!r.ok || !r.body) throw new Error(`the dashboard answered ${r.status}`);
          const reader = r.body.getReader();
          const dec = new TextDecoder();
          let buf = '';
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            buf += dec.decode(value, { stream: true });
            for (let nl = buf.indexOf('\n'); nl >= 0; nl = buf.indexOf('\n')) {
              const line = buf.slice(0, nl).trim();
              buf = buf.slice(nl + 1);
              if (!line) continue;
              const ev = JSON.parse(line);
              if (ev.event === 'delta') {
                if (ev.kind === 'reasoning') acc.thinking += ev.text;
                else acc.text += ev.text;
                acc.n = ev.n ?? acc.n + 1;
                paint();
              } else if (ev.event === 'tool_start') {
                acc.running = [...acc.running, {
                  round: Number(ev.round || 0),
                  index: Number(ev.index || 0),
                  name: String(ev.name || ''),
                  arguments: (ev.arguments || {}) as Record<string, unknown>,
                  tier: ev.tier ? String(ev.tier) : undefined,
                  startedAt: Date.now(),
                }];
                paint();
              } else if (ev.event === 'tool') {
                const tc = ev as ToolCall;
                acc.running = acc.running.filter((r) => !(r.round === tc.round && r.name === tc.name));
                acc.tools = [...acc.tools, tc];
                if (tc.name === 'browser.dom.panel' && tc.result?.panel) setDockedSupplement(tc.result.panel as Supplement);
                if (tc.name === 'browser.game' && tc.result?.game) setActiveGame(tc.result.game as DrakeGameConfig);
                if (acc.text && !acc.text.endsWith(' ')) acc.text += ' ';
                paint();
              } else if (ev.event === 'done') d = ev.reply as Reply;
              else if (ev.event === 'error') d = { error: String(ev.error) };
            }
          }
          if (!d) throw new Error('the answer ended before it was finished');
          const arranged = d.meta?.arranged;
          if (arranged) applyArrangement(arranged);
        }
      } catch (e) {
        if (ctl.signal.aborted) {
          d = {
            answer: acc.text.trim() || (acc.tools.length ? 'Stopped after tool receipt above.' : ''),
            meta: {
              finish: 'stopped',
              settings: { max_tokens: via ? browserTokens : tokens },
              ...(acc.tools.length ? { tool_calls: acc.tools } : {}),
            },
          };
          d.reasoning = acc.thinking.trim();
          if (!acc.text.trim() && !acc.thinking.trim() && !acc.tools.length) d = null;
        } else if (acc.text.trim() || acc.thinking.trim() || acc.tools.length) {
          d = {
            answer: acc.text.trim() || (acc.tools.length ? 'Verified tool receipt above.' : ''),
            meta: {
              finish: 'lost',
              settings: { max_tokens: via ? browserTokens : tokens },
              ...(acc.tools.length ? { tool_calls: acc.tools } : {}),
            },
          };
          d.reasoning = acc.thinking.trim();
          setErr('the connection closed mid-answer: what had arrived was kept, the rest was lost');
        } else {
          throw e;
        }
      } finally {
        if (painting) window.clearTimeout(painting);
        stopper.current = null;
        setPendingGate(null);
        setLoadProgress(null);
        setLive(null);
      }
      if (!d) return;
      setFailed(!!d.error);
      if (!d.error) setHealth((h) => (h?.ok === false ? { ok: true } : h));
      if (d.error) setErr(String(d.error));
      else {
        setLastReply(d);
        if (d.meta?.backend === 'webgpu' || d.meta?.backend === 'cpu') {
          setActiveBackend(d.meta.backend);
        }
        for (const tc of (d.meta?.tool_calls || []) as ToolCall[]) {
          if (tc.name === 'browser.game' && tc.result?.game) setActiveGame(tc.result.game as DrakeGameConfig);
        }
        const answer: Say = { role: 'thorp', text: String(d.answer || ''), model: FLAGSHIP_MODEL_NAME, meta: d.meta, thinking: d.reasoning || '' };
        const next = [...said.current, answer];
        said.current = next;
        setSays(next);
        persist(next);
      }
    } catch (e) {
      setFailed(true);
      setErr(String((e as Error)?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const sendRef = useRef(send);
  sendRef.current = send;
  const busyRef = useRef(busy);
  busyRef.current = busy;

  const stop = (): void => { stopper.current?.abort(); };
  const clearTurnState = (): void => {
    setErr('');
    setLastReq(null);
    setLastReply(null);
  };

  const liveElapsedSec = liveSince ? Math.max(0, (Date.now() - liveSince) / 1000) : 0;
  const liveTokS = live && live.n >= 2 && liveElapsedSec >= 0.4 ? (live.n / liveElapsedSec).toFixed(1) : null;

  const progressPct = loadProgress && loadProgress.total > 0
    ? Math.max(2, Math.min(100, Math.round((100 * loadProgress.loaded) / loadProgress.total)))
    : null;
  const progressLabel = !loadProgress ? '' :
    loadProgress.phase === 'download'
      ? `Downloading ${FLAGSHIP_MODEL_NAME} · ${fmtMb(loadProgress.loaded)}${loadProgress.total > 0 ? ` / ${fmtMb(loadProgress.total)}` : ''} MB`
      : loadProgress.phase === 'init'
        ? `Initializing ${FLAGSHIP_MODEL_NAME}…`
        : `Reading prompt · ${loadProgress.loaded.toLocaleString()} / ${loadProgress.total.toLocaleString()} tokens`;

  return {
    busy,
    busyRef,
    err,
    setErr,
    live,
    loadProgress,
    liveSince,
    liveElapsedSec,
    liveTokS,
    progressPct,
    progressLabel,
    lastReq,
    lastReply,
    trustActing,
    setTrustActing,
    pendingGate,
    pendingGateRef,
    stopper,
    totalToolCount,
    activeMcpToolCount,
    mcpServers,
    mcpStatuses,
    refreshMcp,
    activeBackend,
    warmup,
    warmupDeferred,
    triggerWarmup,
    isOffline,
    send,
    sendRef,
    stop,
    clearTurnState,
  };
}
