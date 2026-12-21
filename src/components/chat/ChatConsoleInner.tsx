// The chat console: a carved oak and brass drawer powered exclusively by Ned Kelly 100M
// (in-browser Q4 WebGPU/CPU from /models/100m/, or seamless local serve_flagship.py on port 8790 when running locally).

import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { ContextMeter } from '../ContextMeter';
import {
  ApprovalGateCard, DockedSupplement, RunningToolCard, ToolCard,
  type RunningTool, type Supplement, type ToolCall,
} from '../ToolCard';
import type { DrakeGameConfig } from '@/lib/drakeEngine';
import { Tip } from '@/components/ui/tooltip';
import { ChatCabinetSidebar, type CabinetCounts, type CabinetView } from './ChatCabinetSidebar';
import { ChatSettingsDrawer } from './ChatSettingsDrawer';
import RichText from '@/lib/richtext';
import { desktopAuthHeaders, publicUrl } from '@/lib/api';
import {
  FLAGSHIP_SERVER, PUBLIC_EDITION, SERVER_CONNECTION, chatStream, localConnection, pageIsLocal,
  probeLocal, stillThere,
  type Connection, type ModelInfo, type Probe, type ToolSchema,
} from '@/lib/providers';
import {
  autoTitle, fileThreads, getThread, listFolders, listThreads, loadThread,
  newId, removeThread, renameThread, restoreThread, saveThread, setThreadSaved, subscribe, syncThreadsOnce,
  type StoredMessage, type Thread,
} from '@/lib/conversations';
import { applyArrangement, pageCards, resetArrangement, type Arrangement } from '@/lib/pageCards';
import { useLogin } from '@/lib/login';
import { Textarea } from '@ui-sdk/react/textarea';
import { useShortcut, useShortcutHint } from '@ui-sdk/react/shortcuts';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/react/menu';
import { createScrollAreaController, ScrollArea, ScrollAreaContent, ScrollAreaScrollToEnd, ScrollAreaViewport } from '@ui-sdk/react/scroll-area';
import { isPageTool, PAGE_TIERS, PAGE_TOOLS, runPageTool } from '@/lib/consoleAgent';
import { MCP_EVENT, loadMcpServers, mcpExecutor, mcpStatus, permOf, tiersOf, toolsFor, type McpServer, type McpStatus } from '@/lib/mcp';
import {
  NONE,
  anyOpen,
  NEEDS_LOGIN,
  lastLine,
  loadSystems,
  saveSystems,
  presetOf,
  SAMPLING_DEFAULTS,
  SAMPLING_SLOT,
  loadSampling,
  compactToolSummary,
  activePageSnapshot,
  convoKeyOf,
  hrefOf,
  modelOfConnection,
  type Panes,
  type Systems,
  type TemplatePrompt,
  type Sampling,
  type Model,
  type Meta,
  type Say,
  type Reply,
  type Live,
} from '@/lib/chatConsoleModel';
import { Turns, type TurnActs } from './ChatTurns';
import '@/styles/chat-console.css';

export { SAMPLING_DEFAULTS, type Sampling } from '@/lib/chatConsoleModel';

const DrakeGameTheatre = lazy(() => import('../DrakeGameFrame').then((m) => ({ default: m.DrakeGameTheatre })));

const FLAGSHIP_MODEL_NAME = 'Ned Kelly 100M';
const FLAGSHIP_BUNDLE_URL = '/models/100m/';
const BUILTIN_BROWSER_TOOL_COUNT = 3; // browser.read_page, browser.js, browser.time

const STARTER_PROMPTS = [
  'Summarise this page',
  'What tools do you have?',
  'Calculate 37 × 41 + 1901 with JS',
  'Introduce yourself in one sentence',
] as const;

type LoadProgress = { phase: 'download' | 'init' | 'prefill'; loaded: number; total: number };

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

export interface ChatConsoleInnerProps { initialOpen?: boolean; initialEvents?: Event[] }

type StoredMessageCompat = StoredMessage & { thinking?: string };
const toSay = (messages: StoredMessageCompat[] | undefined): Say[] =>
  (messages || []).map((m) => ({
    role: m.role,
    text: m.text,
    model: m.model,
    meta: m.meta as Meta | undefined,
    thinking: m.reasoning || m.thinking || '',
  }));
const toStored = (s: Say): StoredMessage => {
  const legacy = s as Say & { audit?: unknown; step?: string };
  return {
    role: s.role,
    text: s.text,
    ...(s.model ? { model: s.model } : {}),
    ...(s.thinking ? { reasoning: s.thinking } : {}),
    ...(s.meta ? { meta: s.meta } : {}),
    ...(legacy.audit !== undefined ? { audit: legacy.audit } : {}),
    ...(legacy.step !== undefined ? { step: legacy.step } : {}),
  };
};

function ChatConsole({ initialOpen = false, initialEvents }: ChatConsoleInnerProps = {}) {
  const login = useLogin();
  const isOperator = !PUBLIC_EDITION && !!login?.logged_in;
  const [panes, setPanes] = useState<Panes>(() => (initialOpen ? { past: false, chat: true, set: false } : NONE));
  useEffect(() => {
    if (!initialEvents || !initialEvents.length) return;
    const pending = [...initialEvents];
    queueMicrotask(() => {
      for (const ev of pending) window.dispatchEvent(ev);
    });
  }, []);
  const open = anyOpen(panes);
  const lastPanes = useRef<Panes>({ past: false, chat: true, set: false });
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem('thorp.chat.consolepanes') || 'null');
      if (p && anyOpen(p)) lastPanes.current = { past: !!p.past, chat: !!p.chat, set: !!p.set };
    } catch { /* storage blocked */ }
  }, []);
  useEffect(() => {
    if (!open) return;
    lastPanes.current = panes;
    try { localStorage.setItem('thorp.chat.consolepanes', JSON.stringify(panes)); } catch { /* blocked */ }
  }, [panes, open]);
  const shown = open ? panes : lastPanes.current;
  const wasOpen = useRef(open);
  const opening = open && !wasOpen.current;
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (open && !wasOpen.current && typeof document !== 'undefined') {
      const active = document.activeElement;
      lastFocusedRef.current = active instanceof HTMLElement ? active : null;
    }
    wasOpen.current = open;
  });
  useEffect(() => {
    if (open && isOperator) syncThreadsOnce();
  }, [open, isOperator]);

  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem('thorp.chat.pinned') === '1') setPinned(true); } catch { /* blocked */ }
  }, []);
  const togglePane = (k: keyof Panes): void => setPanes((p) => {
    const next = !p[k];
    if (next && typeof window !== 'undefined' && window.innerWidth <= 760) {
      return { past: k === 'past', chat: k === 'chat', set: k === 'set' };
    }
    if (next && !anyOpen(p) && k !== 'chat') {
      return { ...NONE, chat: true, [k]: true };
    }
    return { ...p, [k]: next };
  });
  const closeAll = (): void => {
    setPanes(NONE);
    requestAnimationFrame(() => {
      const prev = lastFocusedRef.current;
      if (prev && prev.isConnected && !rootRef.current?.contains(prev)) {
        prev.focus({ preventScroll: true });
      } else {
        const pill = document.querySelector<HTMLElement>('.consolepill');
        pill?.focus({ preventScroll: true });
      }
      lastFocusedRef.current = null;
    });
  };
  const rootRef = useRef<HTMLDivElement | null>(null);

  // Past chats & cabinet state (Chats on public; Chats · Memory · Tools on private edition)
  const [threads, setThreads] = useState<Thread[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  useEffect(() => {
    const sync = (): void => { setThreads(listThreads()); setFolders(listFolders()); };
    sync();
    return subscribe(sync);
  }, []);
  const wantThread = useRef('');
  const [pastMsg, setPastMsg] = useState('');
  const [cabView, setCabView] = useState<CabinetView>('chats');
  const [cabCounts, setCabCounts] = useState<CabinetCounts>({ memories: null, tools: null });
  const [pastQuery, setPastQuery] = useState('');
  const [folding, setFolding] = useState('');
  const [folderDraft, setFolderDraft] = useState('');
  const [newFolder, setNewFolder] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ from: string; to: string } | null>(null);
  const [renamingThread, setRenamingThread] = useState<{ id: string; title: string } | null>(null);
  const [editingTitle, setEditingTitle] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deletedUndo, setDeletedUndo] = useState<Thread | null>(null);
  const undoTimerRef = useRef<number | 0>(0);
  useEffect(() => () => { if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current); }, []);
  const [dropOn, setDropOn] = useState<string | null>(null);
  const dragId = useRef('');
  const [shut, setShut] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem('thorp.chat.foldershut');
      if (raw !== null) {
        const v = JSON.parse(raw);
        if (Array.isArray(v)) setShut(v.filter((x) => typeof x === 'string'));
      }
    } catch { /* blocked */ }
  }, []);
  const toggleShut = (name: string): void => setShut((v) => {
    const next = v.includes(name) ? v.filter((x) => x !== name) : [...v, name];
    try { localStorage.setItem('thorp.chat.foldershut', JSON.stringify(next)); } catch { /* blocked */ }
    return next;
  });

  // Model state: Ned Kelly 100M only (in-browser Q4 WebGPU/CPU, or seamless local serve_flagship.py on port 8790)
  const [models, setModels] = useState<Model[] | null>(null);
  const [modelsErr, setModelsErr] = useState('');
  const [err, setErr] = useState('');
  const [conn, setConn] = useState<Connection>(SERVER_CONNECTION);
  const [health, setHealth] = useState<{ ok: boolean; why?: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [localFlagship, setLocalFlagship] = useState<{ probe: Probe; model: ModelInfo } | null>(null);

  // Seamless local detection for serve_flagship.py (port 8790) only when running on localhost or private edition.
  useEffect(() => {
    const shouldProbe = !PUBLIC_EDITION || pageIsLocal();
    if (!shouldProbe) return;
    let alive = true;
    void probeLocal(FLAGSHIP_SERVER)
      .then((probe) => {
        if (!alive || probe.state !== 'found' || !probe.models.length) return;
        const hit = { probe, model: probe.models[0]! };
        setLocalFlagship(hit);
        setConn(localConnection(hit.probe, hit.model));
      })
      .catch(() => { /* no local flagship server */ });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (conn.wire === 'thorp') { setHealth(null); return; }
    let alive = true;
    void stillThere(conn).then((h) => {
      if (!alive) return;
      setHealth(h);
      // If local serve_flagship.py went down, transparently fall back to in-browser Q4 bundle.
      if (!h.ok && conn.provider === FLAGSHIP_SERVER.id) {
        setLocalFlagship(null);
        setConn(SERVER_CONNECTION);
      }
    });
    return () => { alive = false; };
  }, [conn, open]);

  // Load Ned Kelly 100M model card (public edition reads /models/100m/entry.json; private reads /api/chat/models).
  useEffect(() => {
    if (!open || models) return;
    let alive = true;
    if (PUBLIC_EDITION) {
      void fetch(`${FLAGSHIP_BUNDLE_URL}entry.json`)
        .then((r) => {
          if (!r.ok) throw new Error(`${FLAGSHIP_BUNDLE_URL}entry.json answered ${r.status}`);
          return r.json();
        })
        .then((m) => {
          if (!alive) return;
          setModels([{ ...m, inPage: true, bundle: FLAGSHIP_BUNDLE_URL, bundleMb: m.bundleMb ?? 65 } as Model]);
        })
        .catch((e) => {
          if (alive) {
            setModels([]);
            setModelsErr(String((e as Error)?.message ?? e));
          }
        });
    } else {
      void (async () => {
        try {
          const r = await fetch('/api/chat/models');
          const d = await r.json();
          if (!alive) return;
          const all = ((d.models || []) as Model[]).filter((m) => m.available && (m.run || m.model));
          setModels(all);
        } catch (e) {
          if (alive) { setModels([]); setModelsErr(String((e as Error)?.message ?? e)); }
        }
      })();
    }
    return () => { alive = false; };
  }, [open, models]);

  const localModel = useMemo(
    () => (conn.wire !== 'thorp' ? modelOfConnection(conn) : null),
    [conn],
  );
  const serverModel = useMemo(() => {
    if (!models?.length) return null;
    return (
      models.find((m) => /100m|ned\s*kelly/i.test(`${m.name} ${m.ship_key || ''} ${m.run?.run || ''}`)) ||
      models.find((m) => (m.facts as { gdn?: string } | null | undefined)?.gdn) ||
      models[0] ||
      null
    );
  }, [models]);
  const chosen = localModel || serverModel;
  const usingLocalServer = !!localFlagship && conn.provider === FLAGSHIP_SERVER.id;

  const [step, setStep] = useState('');
  const [think, setThink] = useState(true);
  const [useTools, setUseTools] = useState(true);
  const [dockedSupplement, setDockedSupplement] = useState<Supplement | null>(null);
  const [activeGame, setActiveGame] = useState<DrakeGameConfig | null>(null);
  const [trustActing, setTrustActing] = useState(false);
  const trustActingRef = useRef(trustActing);
  trustActingRef.current = trustActing;
  const [pendingGate, setPendingGate] = useState<{ item: RunningTool; resolve: (ok: boolean) => void } | null>(null);
  const toolCatalogRef = useRef<{ schemas: ToolSchema[]; tiers: Record<string, string> } | null>(null);

  // Active MCP tool count for the quiet composer `Tools · N` pill.
  const [mcpServers, setMcpServers] = useState<McpServer[]>([]);
  const [mcpStatuses, setMcpStatuses] = useState<Record<string, McpStatus>>({});
  useEffect(() => {
    if (!open) return;
    const read = (): void => {
      const list = loadMcpServers();
      setMcpServers(list);
      for (const s of list) {
        if (!s.enabled) continue;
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

  const [says, setSays] = useState<Say[]>([]);
  const [input, setInput] = useState('');
  const [folded, setFolded] = useState<Set<number>>(() => new Set());
  const [copied, setCopied] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [threadId, setThreadId] = useState('');
  const threadRef = useRef('');
  useEffect(() => { threadRef.current = threadId; }, [threadId]);
  const [saveMsg, setSaveMsg] = useState('');
  const [budgetShare, setBudgetShare] = useState(0.1);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);
  const [sampling, setSampling] = useState<Sampling>(SAMPLING_DEFAULTS);
  useEffect(() => { setSampling(loadSampling()); }, []);
  const setSample = (key: keyof Sampling, v: number): void => {
    const next = { ...sampling, [key]: v };
    setSampling(next);
    try { localStorage.setItem(SAMPLING_SLOT, JSON.stringify(next)); } catch { /* blocked */ }
  };
  const resetSampling = (): void => {
    setSampling(SAMPLING_DEFAULTS);
    try { localStorage.removeItem(SAMPLING_SLOT); } catch { /* blocked */ }
  };
  const [setView, setSetView] = useState<'settings' | 'prompt'>('settings');
  useEffect(() => {
    try { if (localStorage.getItem('thorp.chat.setview') === 'prompt') setSetView('prompt'); } catch { /* blocked */ }
  }, []);
  const showSetView = (v: 'settings' | 'prompt'): void => {
    setSetView(v);
    try { localStorage.setItem('thorp.chat.setview', v); } catch { /* blocked */ }
  };
  const [systems, setSystems] = useState<Systems>({});
  useEffect(() => { setSystems(loadSystems()); }, []);
  const [tpl, setTpl] = useState<TemplatePrompt | null>(null);
  const [promptRaw, setPromptRaw] = useState(false);
  const [thinkCap, setThinkCap] = useState(1024);
  const [reasoningEffort, setReasoningEffort] = useState<'low' | 'medium' | 'high'>('medium');
  const [live, setLive] = useState<Live | null>(null);
  const [loadProgress, setLoadProgress] = useState<LoadProgress | null>(null);
  const stopper = useRef<AbortController | null>(null);
  const chatBox = useRef<HTMLDivElement | null>(null);
  const thinkBox = useRef<HTMLPreElement | null>(null);
  const [scroller] = useState(createScrollAreaController);
  const [newBelow, setNewBelow] = useState(false);
  const toEnd = (smooth = false): void => {
    setNewBelow(false);
    scroller.scrollToEnd({ behavior: smooth ? 'smooth' : 'instant' });
  };
  const [liveSince, setLiveSince] = useState(0);
  const [, setTick] = useState(0);
  const recall = useRef<{ at: number; draft: string } | null>(null);
  const [debug, setDebug] = useState(false);
  const [lastReq, setLastReq] = useState<Record<string, unknown> | null>(null);
  const [lastReply, setLastReply] = useState<Reply | null>(null);
  const [panelH, setPanelH] = useState(0);
  const [resizing, setResizing] = useState(false);
  const [answerFs, setAnswerFs] = useState(15.5);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ y: number; h: number } | null>(null);
  useEffect(() => {
    try {
      const h = Number(localStorage.getItem('thorp.chat.consoleh'));
      if (h >= 220) setPanelH(h);
      const fs = Number(localStorage.getItem('thorp.chat.consolefs'));
      if (fs >= 13 && fs <= 20) setAnswerFs(fs);
    } catch { /* storage blocked */ }
  }, []);
  useEffect(() => {
    try { if (panelH >= 220) localStorage.setItem('thorp.chat.consoleh', String(Math.round(panelH))); } catch { /* blocked */ }
  }, [panelH]);
  useEffect(() => {
    try { localStorage.setItem('thorp.chat.consolefs', String(answerFs)); } catch { /* blocked */ }
  }, [answerFs]);
  const setPanel = (h: number): void => {
    const max = Math.max(240, window.innerHeight - 40);
    setPanelH(Math.max(220, Math.min(max, h)));
  };
  const onResizeDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    dragRef.current = { y: e.clientY, h: panelRef.current?.getBoundingClientRect().height ?? window.innerHeight * 0.72 };
    setResizing(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  const onResizeMove = (e: ReactPointerEvent<HTMLDivElement>): void => {
    const d = dragRef.current;
    if (d) setPanel(d.h + (d.y - e.clientY));
  };
  const onResizeUp = (e: ReactPointerEvent<HTMLDivElement>): void => {
    dragRef.current = null;
    setResizing(false);
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* already gone */ }
  };
  const resetPanel = (): void => {
    setPanelH(0);
    try { localStorage.removeItem('thorp.chat.consoleh'); } catch { /* blocked */ }
  };

  const field = useRef<HTMLTextAreaElement | null>(null);
  const said = useRef<Say[]>([]);
  useEffect(() => { said.current = says; }, [says]);

  const [pendingPrompt, setPendingPrompt] = useState('');
  const injectPrompt = (prompt: string): void => {
    setPanes((p) => ({ ...p, chat: true }));
    setInput(prompt);
    requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  };
  useEffect(() => {
    if (!pendingPrompt) return;
    const p = pendingPrompt;
    setPendingPrompt('');
    injectPrompt(p);
  }, [pendingPrompt]);

  // Listen for page "Ask Ned Kelly" events (`thorp:chat`).
  useEffect(() => {
    const onChat = (e: Event): void => {
      const d = (e as CustomEvent).detail || {};
      if (d.settings) setPanes((p) => ({ ...p, set: true }));
      if (d.ask) setPendingPrompt(String(d.ask));
      setPanes((p) => (p.chat ? p : { ...p, chat: true }));
    };
    window.addEventListener('thorp:chat', onChat);
    return () => window.removeEventListener('thorp:chat', onChat);
  }, []);

  const contextWindow = chosen?.facts?.context ?? null;
  const tokens = contextWindow ? Math.max(1, Math.round(budgetShare * contextWindow)) : 4096;
  const browserTokens = Math.min(tokens, 8192);
  const thinkCapNow = thinkCap > 0 ? Math.max(1, Math.min(thinkCap, Math.floor(tokens / 2))) : 0;

  const systemKey = chosen ? convoKeyOf(chosen) : '';
  const promptable =
    !!chosen &&
    chosen.kind === 'foreign' &&
    (chosen.via ? true : chosen.facts?.chat_template === false ? false : (tpl?.takes ?? true));
  const savedSystem = systemKey && systemKey in systems ? systems[systemKey] : undefined;
  const preset = chosen && chosen.kind === 'foreign' && !chosen.via ? presetOf(String(chosen.model || '')) : null;
  const system = savedSystem !== undefined ? savedSystem : promptable && preset ? preset.text : '';
  const systemSource = savedSystem === undefined ? 'preset' : savedSystem === '' ? 'cleared' : 'yours';
  const setSystem = (text: string): void => {
    if (!systemKey) return;
    const next = { ...systems, [systemKey]: text };
    setSystems(next);
    saveSystems(next);
  };
  const useStandard = (): void => {
    if (!systemKey) return;
    const next = { ...systems };
    delete next[systemKey];
    setSystems(next);
    saveSystems(next);
  };

  useEffect(() => { setStep(''); }, [chosen?.ship_key]);

  // Fetch prompt template only when the Prompt tab is open on the private edition.
  const tplQuery = !chosen || chosen.via || PUBLIC_EDITION
    ? ''
    : chosen.kind === 'foreign'
      ? (chosen.model ? `model=${encodeURIComponent(String(chosen.model))}` : '')
      : (chosen.run?.run ? `run=${encodeURIComponent(String(chosen.run.run))}` : '');
  useEffect(() => {
    if (!panes.set || setView !== 'prompt' || !tplQuery) { setTpl(null); return; }
    setTpl(null);
    let alive = true;
    void (async () => {
      try {
        const r = await fetch(`/api/chat/prompt?${tplQuery}`);
        const d = (await r.json()) as TemplatePrompt & { error?: string };
        if (!alive) return;
        setTpl(d.error ? { default: null, takes: false, why: d.error } : d);
      } catch (e) {
        if (alive) setTpl({ default: null, takes: false, why: `could not read the template: ${(e as Error).message}` });
      }
    })();
    return () => { alive = false; };
  }, [panes.set, setView, tplQuery]);

  // Hydrate latest thread for Ned Kelly 100M.
  useEffect(() => {
    if (!chosen) return;
    const key = convoKeyOf(chosen);
    const asked = wantThread.current ? getThread(wantThread.current) : undefined;
    wantThread.current = '';
    const t = asked && asked.key === key ? asked : listThreads().find((x) => x.key === key);
    threadRef.current = t?.id || '';
    setThreadId(t?.id || '');
    setSays(toSay(t?.messages));
    if (t && t.messagesLoaded === false) {
      const targetId = t.id;
      void loadThread(targetId).then((full) => {
        if (full && threadRef.current === targetId) {
          const hydrated = toSay(full.messages);
          said.current = hydrated;
          setSays(hydrated);
        }
      });
    }
  }, [chosen?.kind, chosen?.model, chosen?.ship_key]);

  const openThread = (t: Thread): void => {
    if (busy) { setPastMsg('wait for the answer being written'); return; }
    setPastMsg('');
    const msgs = toSay(t.messages);
    said.current = msgs;
    threadRef.current = t.id;
    setThreadId(t.id);
    setSays(msgs);
    if (t.messagesLoaded === false) {
      const targetId = t.id;
      void loadThread(targetId).then((full) => {
        if (full && threadRef.current === targetId) {
          const hydrated = toSay(full.messages);
          said.current = hydrated;
          setSays(hydrated);
        }
      });
    }
    setPanes((p) => ({ ...p, chat: true }));
  };

  useEffect(() => {
    if (!panes.chat) return;
    const frame = requestAnimationFrame(() => scroller.scrollToEnd());
    return () => cancelAnimationFrame(frame);
  }, [panes.chat, threadId, scroller]);

  const thinking = chosen?.facts?.thinking;
  const thinkingToggle = thinking?.mode === 'toggle';
  const thinkingAuto = thinking?.mode === 'auto';
  useEffect(() => {
    setThink(thinking?.mode === 'none' ? false : (thinking?.default ?? false));
  }, [chosen?.ship_key, chosen?.model, thinking?.mode, thinking?.default]);
  const toolsInfo = chosen?.facts?.tools ?? null;
  const toolsOk = !!toolsInfo?.format;

  useEffect(() => {
    if (panes.chat) requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  }, [panes.chat]);

  const pendingGateRef = useRef(pendingGate);
  pendingGateRef.current = pendingGate;

  useShortcut('mod+j', () => setPanes((p) => (anyOpen(p) ? NONE : lastPanes.current)), { allowInInput: true, description: 'Open or close the chat console' });
  const jHint = useShortcutHint('mod+j');
  const J = jHint.text || '⌘J';
  useShortcut(open ? 'escape' : null, () => {
    if (pendingGateRef.current) { pendingGateRef.current.resolve(false); return; }
    if (stopper.current) { stopper.current.abort(); return; }
    closeAll();
  }, {
    allowInInput: true,
    when: () => !document.querySelector('.tc-game-theatre.is-fill, [popover][data-open]'),
    description: 'Stop the answer, or close the console',
  });

  useEffect(() => {
    if (!open || pinned) return;
    const onDown = (e: PointerEvent): void => {
      if (e.button !== 0) return;
      const root = rootRef.current;
      if (!root || !(e.target instanceof Node) || root.contains(e.target)) return;
      const el = e.target instanceof Element ? e.target : e.target.parentElement;
      if (el?.closest('.tc-game-theatre, [popover], [data-slot$="-backdrop"]')) return;
      closeAll();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, pinned]);

  useEffect(() => {
    if (!open) return;
    const root = rootRef.current;
    if (!root) return;
    const canScrollAxis = (el: HTMLElement, delta: number, vert: boolean): boolean => {
      if (!delta) return false;
      const style = getComputedStyle(el);
      const ov = vert ? style.overflowY : style.overflowX;
      const scrollable = ov === 'auto' || ov === 'scroll' || ov === 'overlay' || (vert && el.tagName === 'TEXTAREA' && ov !== 'hidden');
      if (!scrollable) return false;
      const max = vert ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
      if (max <= 1) return false;
      const pos = vert ? el.scrollTop : el.scrollLeft;
      return delta < 0 ? pos > 0 : pos < max - 1;
    };
    const onWheel = (e: WheelEvent): void => {
      let cur = e.target instanceof HTMLElement ? e.target : e.target instanceof Node ? e.target.parentElement : null;
      const vert = Math.abs(e.deltaY) >= Math.abs(e.deltaX);
      const delta = vert ? e.deltaY : e.deltaX;
      while (cur && root.contains(cur)) {
        if (canScrollAxis(cur, delta, vert) || (!vert && canScrollAxis(cur, e.deltaY, true))) return;
        cur = cur.parentElement;
      }
      e.preventDefault();
    };
    root.addEventListener('wheel', onWheel, { passive: false });
    return () => root.removeEventListener('wheel', onWheel);
  }, [open]);

  useEffect(() => {
    if (!live) return;
    const t = thinkBox.current;
    if (t) t.scrollTop = t.scrollHeight;
  }, [live]);
  useEffect(() => {
    if (!scroller.isSticking() && says.length && says[says.length - 1].role === 'thorp') setNewBelow(true);
  }, [says.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setFolded(new Set()); setEditing(null); setEditingTitle(null); }, [threadId]);
  useEffect(() => {
    if (!busy) return;
    const t = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, [busy]);

  // Brief confirmation flash for copy/star messages.
  useEffect(() => {
    if (!saveMsg) return;
    const id = window.setTimeout(() => setSaveMsg(''), 2600);
    return () => window.clearTimeout(id);
  }, [saveMsg]);

  const copySay = (i: number, text: string): void => {
    const done = (): void => {
      setCopied(i);
      window.setTimeout(() => setCopied((c) => (c === i ? null : c)), 1400);
    };
    const fallback = (): void => {
      const t = document.createElement('textarea');
      t.value = text;
      t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand('copy');
      t.remove();
      if (ok) done();
      field.current?.focus({ preventScroll: true });
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  };
  const foldAll = (): void => setFolded((f) => (f.size ? new Set() : new Set(said.current.map((_, i) => i).slice(0, -2))));
  const toggleFold = (i: number): void => setFolded((f) => {
    const n = new Set(f);
    if (n.has(i)) n.delete(i); else n.add(i);
    return n;
  });

  const last = [...says].reverse().find((s) => s.meta)?.meta;
  const used = last
    ? (last.prompt_tokens ?? 0) + (last.answer_tokens ?? 0) + (last.settings?.provider ? 0 : (last.reasoning_tokens ?? 0))
    : 0;
  const contextPct = contextWindow && used > 0 ? Math.round((100 * used) / contextWindow) : 0;

  const persist = (next: Say[]): void => {
    if (!chosen || !next.length) return;
    const id = threadRef.current;
    const base: Thread = id && getThread(id) ? (getThread(id) as Thread) : {
      id: newId(), key: convoKeyOf(chosen), name: FLAGSHIP_MODEL_NAME, kind: chosen.kind,
      model: chosen.model ?? null, shipKey: chosen.ship_key, href: hrefOf(chosen),
      title: '', saved: false, createdAt: Date.now(), updatedAt: Date.now(), messages: [],
    };
    const stored = next.map(toStored);
    saveThread({ ...base, title: base.title || autoTitle(stored), messages: stored });
    if (id !== base.id) {
      threadRef.current = base.id;
      setThreadId(base.id);
    }
  };

  const threadActs = useRef<TurnActs>(null as unknown as TurnActs);
  threadActs.current = {
    toggleFold,
    copySay,
    startEdit: (i: number) => startEdit(i),
    retry: (i: number) => retry(i),
    continueTurn: () => { if (!busyRef.current) void sendRef.current('Continue from where you stopped.'); },
    pinSupplement: (p: Supplement) => setDockedSupplement(p),
    openGame: (g: DrakeGameConfig) => setActiveGame(g),
    ask: (q: string) => { if (!busyRef.current) void sendRef.current(q); },
  };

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
      const turns = [
        ...history.map((h) => {
          const tcPrefix = h.tool_calls?.length
            ? `[Tools used: ${h.tool_calls.map((t) => (t.summary ? `${t.name} → ${t.summary}` : t.name)).join('; ')}]\n`
            : '';
          return { role: h.role as 'user' | 'assistant', content: tcPrefix + h.text };
        }),
        { role: 'user' as const, content: q },
      ];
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
          const [client, { browserToolkit, toolDefsFromSchemas }] = await Promise.all([
            getFlagshipClient(bundle),
            import('@/lib/flagship/browserTools'),
          ]);
          const mcp = toolsOk && useTools ? await toolsFor(q).catch(() => null) : null;
          const mcpTools = mcp?.tools ?? [];
          const runMcp = mcpExecutor(mcpTools);
          const kit = browserToolkit({ page, now: Date.now(), cards: cardsHere });
          const defs = useTools ? [...kit.tools, ...toolDefsFromSchemas(mcpTools.map((t) => t.schema))] : [];
          let clearedProgress = false;
          const clearProgressOnce = () => {
            if (!clearedProgress) {
              clearedProgress = true;
              setLoadProgress(null);
            }
          };
          d = await client.ask({
            turns: turns.map((t) => ({ role: t.role as 'user' | 'assistant', content: t.content })),
            tokens: browserTokens,
            sampling: { temperature: sampling.temperature, top_p: sampling.top_p, min_p: sampling.min_p, repetition_penalty: sampling.repetition_penalty },
            thinking: thinkingToggle ? think : null,
            thinkTokens: thinkCapNow,
            tools: defs,
            tiers: mcp ? tiersOf(mcp) : undefined,
            executeTool: async (name, args) => {
              if (kit.has(name)) return { result: { text: await kit.run(name, args) } };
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
          d = { answer: acc.text.trim(), meta: { finish: 'stopped', settings: { max_tokens: via ? browserTokens : tokens } } };
          d.reasoning = acc.thinking.trim();
          if (!acc.text.trim() && !acc.thinking.trim()) d = null;
        } else if (acc.text.trim() || acc.thinking.trim()) {
          d = { answer: acc.text.trim(), meta: { finish: 'lost', settings: { max_tokens: via ? browserTokens : tokens } } };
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

  const retry = (i: number): void => {
    let q = i;
    while (q >= 0 && said.current[q]?.role !== 'you') q -= 1;
    if (q >= 0) void send(said.current[q].text, q);
  };
  const startEdit = (i: number): void => {
    setEditing(i);
    setInput(said.current[i]?.text || '');
    window.setTimeout(() => field.current?.focus(), 0);
  };
  const cancelEdit = (): void => { setEditing(null); setInput(''); };
  const onComposerKey = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.nativeEvent.isComposing) return;
    const el = e.currentTarget;
    if (e.key === 'Escape' && (busy || editing != null)) {
      e.preventDefault();
      e.stopPropagation();
      if (busy) stopper.current?.abort();
      else cancelEdit();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const mine = said.current.filter((x) => x.role === 'you').map((x) => x.text);
      const was = recall.current;
      if (e.key === 'ArrowUp' && mine.length && (was || !input) && !input.slice(0, el.selectionStart).includes('\n')) {
        e.preventDefault();
        const at = was ? Math.max(0, was.at - 1) : mine.length - 1;
        recall.current = { at, draft: was?.draft ?? input };
        setInput(mine[at]);
      } else if (e.key === 'ArrowDown' && was && !input.slice(el.selectionEnd).includes('\n')) {
        e.preventDefault();
        if (was.at + 1 < mine.length) {
          recall.current = { ...was, at: was.at + 1 };
          setInput(mine[was.at + 1]);
        } else {
          recall.current = null;
          setInput(was.draft);
        }
      }
    }
  };

  const startNewChat = (): void => {
    said.current = [];
    setSays([]);
    setThreadId('');
    setInput('');
    setErr('');
    setSaveMsg('');
    setLastReq(null);
    setLastReply(null);
    setEditingTitle(null);
  };

  const deleteWithUndo = (t: Thread): void => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setDeletedUndo(t);
    if (t.id === threadId) startNewChat();
    removeThread(t.id);
    undoTimerRef.current = window.setTimeout(() => { setDeletedUndo(null); undoTimerRef.current = 0; }, 6000);
  };
  const undoDelete = (): void => {
    if (!deletedUndo) return;
    if (undoTimerRef.current) { window.clearTimeout(undoTimerRef.current); undoTimerRef.current = 0; }
    const restored = deletedUndo;
    setDeletedUndo(null);
    restoreThread(restored);
  };

  const pastQ = pastQuery.trim().toLowerCase();
  const shownThreads = pastQ
    ? threads.filter((t) => `${t.title} ${t.name} ${t.folder || ''} ${lastLine(t)}`.toLowerCase().includes(pastQ))
    : threads;
  const pastGroups = folders.map((f) => ({ name: f, rows: shownThreads.filter((t) => (t.folder || '').trim() === f) }))
    .concat([{ name: '', rows: shownThreads.filter((t) => !(t.folder || '').trim()) }])
    .filter((g) => (pastQ ? g.rows.length > 0 : g.name !== '' || g.rows.length > 0 || folders.length > 0));
  const fileInto = (id: string, folder: string): void => {
    fileThreads([id], folder);
    const name = folder.trim() || '~unfiled';
    if (shut.includes(name)) toggleShut(name);
  };
  // All existing threads remain openable since Ned Kelly 100M is the single model.
  const listed = useMemo(() => new Set(threads.map((t) => t.key)), [threads]);

  const dot = busy ? 'wait' : !chosen ? 'off' : failed || health?.ok === false ? 'bad' : 'ok';
  const dotWhy = !chosen ? 'Loading Ned Kelly 100M' : failed ? 'Last turn failed' : busy ? 'Generating' : usingLocalServer ? 'Connected to local serve_flagship.py' : 'Ready in browser';
  const thinkOn = thinkingAuto || (thinkingToggle && think);
  const hereThread = threads.find((t) => t.id === threadId);
  const hereTitle = hereThread?.title;
  const openCols = (shown.past ? 1 : 0) + (shown.chat ? 1 : 0) + (shown.set ? 1 : 0);

  // Live elapsed & tok/s
  const liveElapsedSec = liveSince ? Math.max(0, (Date.now() - liveSince) / 1000) : 0;
  const liveTokS = live && live.n >= 2 && liveElapsedSec >= 0.4 ? (live.n / liveElapsedSec).toFixed(1) : null;

  const progressPct = loadProgress && loadProgress.total > 0
    ? Math.max(2, Math.min(100, Math.round((100 * loadProgress.loaded) / loadProgress.total)))
    : null;
  const progressLabel = !loadProgress ? '' :
    loadProgress.phase === 'download'
      ? `Downloading Ned Kelly 100M · ${fmtMb(loadProgress.loaded)}${loadProgress.total > 0 ? ` / ${fmtMb(loadProgress.total)}` : ''} MB`
      : loadProgress.phase === 'init'
        ? 'Initializing Ned Kelly 100M…'
        : `Reading prompt · ${loadProgress.loaded.toLocaleString()} / ${loadProgress.total.toLocaleString()} tokens`;

  return (
    <div
      ref={rootRef}
      className={`console${open ? ' open' : ''}${opening ? ' opening' : ''}${resizing ? ' resizing' : ''}${openCols > 1 ? ` cols-${openCols}` : ''}`}
      aria-label="chat console"
      style={{ '--consoleh': panelH ? `${Math.round(panelH)}px` : undefined, '--consolefs': `${answerFs}px` } as CSSProperties}
    >
      {!open ? (
        <button
          type="button"
          className="consolepill"
          onClick={() => togglePane('chat')}
          aria-expanded={false}
          aria-controls="consolepanel"
          aria-keyshortcuts={hydrated ? jHint.ariaKeyshortcuts : undefined}
          title={`Open chat (${hydrated ? J : '⌘J'})`}
        >
          <i className="rose consolepill-sigil" aria-hidden="true" />
          <span>Chat</span>
        </button>
      ) : null}

      <div className="consolepanel" id="consolepanel" role="region" aria-label="chat console" ref={panelRef}>
        <div
          className="consoleresize"
          role="separator"
          aria-orientation="horizontal"
          aria-label="resize the console"
          tabIndex={0}
          title="drag to resize this console · double-click to reset"
          onPointerDown={onResizeDown}
          onPointerMove={onResizeMove}
          onPointerUp={onResizeUp}
          onPointerCancel={onResizeUp}
          onDoubleClick={resetPanel}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
            e.preventDefault();
            setPanel((panelRef.current?.getBoundingClientRect().height ?? 520) + (e.key === 'ArrowUp' ? 48 : -48));
          }}
        />
        <div className="consolecols">
          <ChatCabinetSidebar
            shown={shown}
            panes={panes}
            setPanes={setPanes}
            cabView={cabView}
            setCabView={setCabView}
            cabCounts={cabCounts}
            setCabCounts={setCabCounts}
            threads={threads}
            threadId={threadId}
            listed={listed}
            folders={folders}
            pastQuery={pastQuery}
            setPastQuery={setPastQuery}
            pastQ={pastQ}
            pastGroups={pastGroups}
            pastMsg={pastMsg}
            newFolder={newFolder}
            setNewFolder={setNewFolder}
            deletedUndo={deletedUndo}
            undoDelete={undoDelete}
            shut={shut}
            toggleShut={toggleShut}
            dropOn={dropOn}
            setDropOn={setDropOn}
            dragId={dragId}
            renaming={renaming}
            setRenaming={setRenaming}
            renamingThread={renamingThread}
            setRenamingThread={setRenamingThread}
            folding={folding}
            setFolding={setFolding}
            folderDraft={folderDraft}
            setFolderDraft={setFolderDraft}
            busy={busy}
            startNewChat={startNewChat}
            closeAll={closeAll}
            injectPrompt={injectPrompt}
            openThread={openThread}
            fileInto={fileInto}
            deleteWithUndo={deleteWithUndo}
          />

          <section id="consolechatcol" className={`consolecol consolemain${shown.chat ? ' on' : ''}`} aria-label="chat" inert={!panes.chat}>
            {/* Calm single-row header: [☰] [● Ned Kelly 100M] <spacer> [New] [⋯] [⚙] [×] */}
            <div className="consolehead">
              <Tip label={panes.past ? 'Hide history' : 'Show history'}>
                <button
                  type="button"
                  className={`consolbtn consoleiconbtn${panes.past ? ' on' : ''}`}
                  aria-pressed={panes.past}
                  aria-label="History"
                  onClick={() => togglePane('past')}
                >☰</button>
              </Tip>
              <span className="consoleidentity" title={dotWhy}>
                <i className={`cdot ${dot}`} aria-hidden="true" />
                <span className="consoleidentity-name">{FLAGSHIP_MODEL_NAME}</span>
                {usingLocalServer ? <span className="consoleidentity-tag">local</span> : null}
                {step ? <span className="consoleidentity-tag">step {step}</span> : null}
              </span>
              <span className="consoleheadgap" aria-hidden="true" />
              {saveMsg ? <span className="consolesavemsg" role="status">{saveMsg}</span> : null}
              {says.length > 0 && contextPct >= 50 ? (
                <span className="consolemeter consolemeter-inline">
                  <ContextMeter used={used} context={contextWindow} next={256} turns={says.filter((s) => s.role === 'you').length} last={last} />
                </span>
              ) : null}
              {says.length ? (
                <button type="button" className="consolbtn" onClick={startNewChat} disabled={busy} title="Start a new conversation">New</button>
              ) : null}
              <Menu open={menuOpen} onOpenChange={setMenuOpen}>
                <MenuTrigger
                  className="consolbtn consolehead-more"
                  aria-label="More chat actions"
                  title="Thread actions"
                >⋯</MenuTrigger>
                <MenuContent className="consolemenu" side="bottom" align="end" sideOffset={6} collisionPadding={8}>
                  <MenuItem
                    value="rename"
                    className="consolemenuitem"
                    disabled={!threadId || !says.length}
                    onSelect={() => setEditingTitle(hereTitle || autoTitle(says as never))}
                  >
                    <span className="consolemenuname">Rename chat</span>
                  </MenuItem>
                  <MenuItem
                    value="star"
                    className="consolemenuitem"
                    disabled={!threadId || !says.length}
                    onSelect={() => {
                      if (!threadId) return;
                      const nextSaved = !hereThread?.saved;
                      const t = setThreadSaved(threadId, nextSaved, autoTitle(says as never));
                      setSaveMsg(t ? (nextSaved ? 'Starred ★' : 'Unstarred') : 'Could not update');
                    }}
                  >
                    <span className="consolemenuname">{hereThread?.saved ? 'Unstar chat' : 'Star chat'}</span>
                  </MenuItem>
                  {says.length > 2 ? (
                    <MenuItem value="fold" className="consolemenuitem" onSelect={foldAll}>
                      <span className="consolemenuname">{folded.size ? 'Open all turns' : 'Fold all turns'}</span>
                    </MenuItem>
                  ) : null}
                  {!PUBLIC_EDITION && threadId ? (
                    <MenuItem
                      value="copy-id"
                      className="consolemenuitem"
                      onSelect={() => {
                        void navigator.clipboard?.writeText(threadId).then(
                          () => setSaveMsg(`Copied ${threadId.slice(0, 8)}`),
                          () => setSaveMsg(`ID ${threadId.slice(0, 8)}`),
                        );
                      }}
                    >
                      <span className="consolemenuname">Copy chat ID</span>
                      <span className="consolemenusub">{threadId.slice(0, 8)}</span>
                    </MenuItem>
                  ) : null}
                  {says.length > 0 ? (
                    <>
                      <div className="consolemenu-sep" role="separator" />
                      <div className="consolemenu-meter">
                        <span>Context</span>
                        <ContextMeter used={used} context={contextWindow} next={256} turns={says.filter((s) => s.role === 'you').length} last={last} />
                      </div>
                    </>
                  ) : null}
                  <MenuItem value="pin" className="consolemenuitem" onSelect={() => {
                    setPinned((v) => {
                      const next = !v;
                      try { localStorage.setItem('thorp.chat.pinned', next ? '1' : '0'); } catch { /* blocked */ }
                      return next;
                    });
                  }}>
                    <span className="consolemenuname">{pinned ? 'Unpin drawer' : 'Keep drawer open'}</span>
                  </MenuItem>
                </MenuContent>
              </Menu>
              <Tip label={panes.set ? 'Hide settings' : 'Settings'}>
                <button
                  type="button"
                  className={`consolbtn consoleiconbtn${panes.set ? ' on' : ''}`}
                  aria-pressed={panes.set}
                  aria-label="Model settings"
                  onClick={() => togglePane('set')}
                >⚙</button>
              </Tip>
              <Tip label={`Close chat (${J} or Esc)`}>
                <button type="button" className="consolbtn consolemin" onClick={closeAll} aria-label="close chat">×</button>
              </Tip>
            </div>

            {editingTitle !== null && threadId ? (
              <div className="consoletitlebar">
                <form
                  className="consoletitleform"
                  onSubmit={(e) => {
                    e.preventDefault();
                    renameThread(threadId, editingTitle);
                    setEditingTitle(null);
                  }}
                >
                  <input
                    autoFocus
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setEditingTitle(null); } }}
                    aria-label="rename conversation"
                    placeholder="Conversation title"
                  />
                  <button type="submit" className="consolbtn primary">Save</button>
                  <button type="button" className="consolbtn" onClick={() => setEditingTitle(null)}>Cancel</button>
                </form>
              </div>
            ) : null}

            <div className="consolebody">
              <ScrollArea className="consolechatarea" stickToEnd controller={scroller}>
                <ScrollAreaViewport
                  className="consolechat"
                  role="log"
                  aria-label="the conversation"
                  aria-live="polite"
                  ref={chatBox}
                  onScroll={() => { if (newBelow && scroller.isAtEnd()) setNewBelow(false); }}
                >
                  <ScrollAreaContent className="consoletranscript">
                    {says.length === 0 && !busy ? (
                      <div className="consolewelcome" aria-label="Ned Kelly 100M welcome">
                        <svg className="consolewelcome-sigil" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                          <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="1" strokeOpacity="0.45" />
                          <path d="M16 2.5L18.4 13.6L29.5 16L18.4 18.4L16 29.5L13.6 18.4L2.5 16L13.6 13.6Z" fill="currentColor" fillOpacity="0.88" />
                          <circle cx="16" cy="16" r="2" fill="var(--wood-black)" />
                        </svg>
                        <h2 className="consolewelcome-title">{FLAGSHIP_MODEL_NAME}</h2>
                        <p className="consolewelcome-copy">
                          {usingLocalServer
                            ? 'Running locally on your machine — it can read this page, run short scripts, and call active MCP tools.'
                            : 'Runs privately in your browser — it can read this page, run short scripts, and call active MCP tools.'}
                        </p>
                        {modelsErr && !chosen ? <p className="consolewarn">Could not load model card: {modelsErr}</p> : null}
                        <div className="consolewelcome-chips">
                          {STARTER_PROMPTS.map((prompt) => (
                            <button
                              key={prompt}
                              type="button"
                              className="consolewelcome-chip"
                              disabled={busy || !chosen}
                              onClick={() => void send(prompt)}
                            >
                              {prompt}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {health?.ok === false ? (
                      <p className="consolewarn">{health.why}</p>
                    ) : null}

                    <Turns
                      says={says}
                      folded={folded}
                      copied={copied}
                      busy={busy}
                      tokens={tokens}
                      modelName={FLAGSHIP_MODEL_NAME}
                      context={contextWindow}
                      canEdit
                      debug={debug}
                      act={threadActs}
                    />

                    {live ? (
                      <article className="consolemsg is-model is-live">
                        <div className="consolemsghead">
                          <span className="consolemsgwho">{FLAGSHIP_MODEL_NAME}</span>
                          <span className="consolemsgend">
                            {loadProgress && !live.text
                              ? (loadProgress.phase === 'download' ? 'downloading' : loadProgress.phase === 'init' ? 'initializing' : 'reading prompt')
                              : live.text ? 'writing' : live.running.length || live.tools.length ? 'working' : live.thinking ? 'thinking' : 'preparing'}…
                            {liveSince ? ` ${Math.floor(liveElapsedSec)}s` : ''}
                            {liveTokS ? ` · ${liveTokS} tok/s` : live.n ? ` · ${live.n.toLocaleString()} tok` : ''}
                          </span>
                        </div>
                        {loadProgress && !live.text ? (
                          <div className="consoleprogress" role="status" aria-live="polite">
                            <span className="consoleprogress-label">{progressLabel}</span>
                            <div
                              className="consoleprogress-track"
                              role="progressbar"
                              aria-label={progressLabel}
                              aria-valuenow={progressPct ?? undefined}
                              aria-valuemin={0}
                              aria-valuemax={100}
                            >
                              <div
                                className={`consoleprogress-fill${progressPct === null || loadProgress.phase === 'init' ? ' is-indeterminate' : ''}`}
                                style={progressPct !== null && loadProgress.phase !== 'init' ? { width: `${progressPct}%` } : undefined}
                              />
                            </div>
                          </div>
                        ) : null}
                        {live.thinking ? (
                          <details className="consolethink first" open={!live.text && !live.tools.length && !live.running.length}>
                            <summary>thinking…</summary>
                            <pre ref={thinkBox}>{live.thinking}</pre>
                          </details>
                        ) : null}
                        {pendingGate ? (
                          <div className="tc-list">
                            <ApprovalGateCard
                              item={pendingGate.item}
                              onApprove={() => pendingGate.resolve(true)}
                              onApproveSession={() => { setTrustActing(true); pendingGate.resolve(true); }}
                              onDeny={() => pendingGate.resolve(false)}
                            />
                          </div>
                        ) : null}
                        {live.running.length || live.tools.length ? (
                          <div className="tc-list">
                            {live.tools.map((c, j) => (
                              <ToolCard key={`done-${j}`} c={c} modelName={FLAGSHIP_MODEL_NAME} onPinSupplement={setDockedSupplement} onAsk={(q) => void sendRef.current(q)} />
                            ))}
                            {live.running.map((r, j) => (
                              <RunningToolCard key={`run-${r.round}-${r.index}-${j}`} item={r} />
                            ))}
                          </div>
                        ) : null}
                        {live.text ? <div className="consolemsgtext is-streaming"><RichText text={live.text} /></div> : null}
                      </article>
                    ) : busy ? (
                      <div className="consolewaiting">
                        <span className="note">preparing…</span>
                        <span className="seam" role="status" aria-label="Waiting for the model" />
                      </div>
                    ) : null}

                    {err === NEEDS_LOGIN ? (
                      <p className="consoleerr">
                        {err} <a className="consolbtn" href={`/login?next=${encodeURIComponent(location.pathname + location.search + location.hash)}`}>log in</a>
                      </p>
                    ) : err ? (
                      <p className="consoleerr">
                        {err}
                        {!busy && says.length && says[says.length - 1].role === 'you' ? (
                          <> <button type="button" className="consolbtn" onClick={() => void send(says[says.length - 1].text, says.length - 1)}>retry</button></>
                        ) : null}
                      </p>
                    ) : null}
                  </ScrollAreaContent>
                  {says.length ? (
                    <div className="consolejumpwrap">
                      <ScrollAreaScrollToEnd className={`consolejump${newBelow ? ' new' : ''}`} onClick={() => setNewBelow(false)} aria-label="go to the newest message">
                        {newBelow ? 'new reply' : busy ? 'follow the answer' : 'latest'}
                        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
                      </ScrollAreaScrollToEnd>
                    </div>
                  ) : null}
                </ScrollAreaViewport>
              </ScrollArea>
              {debug ? (
                <div className="consoledebug">
                  <div className="note">last request</div>
                  <pre>{JSON.stringify(lastReq, null, 2)}</pre>
                  <div className="note">last reply (answer trimmed)</div>
                  <pre>{JSON.stringify(lastReply ? { ...lastReply, answer: lastReply.answer ? `${lastReply.answer.slice(0, 200)}…` : '', reasoning: undefined } : null, null, 2)}</pre>
                  {lastReply?.meta?.rendered ? <><div className="note">the prompt it received</div><pre>{lastReply.meta.rendered}</pre></> : null}
                </div>
              ) : null}
            </div>

            {editing != null ? (
              <div className="consoleediting">
                editing your question: sending replaces it and everything after it
                <button type="button" className="consolbtn" onClick={cancelEdit}>cancel</button>
              </div>
            ) : null}

            <div className="consolecomposer">
              <form className="consoleinput" onSubmit={(e) => { e.preventDefault(); void send(undefined, editing ?? undefined); }}>
                <Textarea
                  ref={field}
                  rows={1}
                  autoResize
                  submitShortcut="enter"
                  value={input}
                  onValueChange={(v) => { setInput(v); recall.current = null; }}
                  onKeyDown={onComposerKey}
                  placeholder={chosen ? `Ask ${FLAGSHIP_MODEL_NAME}…` : 'Loading Ned Kelly 100M…'}
                  aria-label="your question"
                  title="Enter sends · Shift+Enter for a new line · ↑ recalls your last question · Esc stops"
                  disabled={!chosen}
                />
                {busy ? (
                  <Tip label="Stop this answer (Esc)">
                    <button type="button" className="consolbtn primary" onClick={() => stopper.current?.abort()}>Stop</button>
                  </Tip>
                ) : (
                  <button type="submit" className="consolbtn primary" disabled={busy || !input.trim() || !chosen}>Send</button>
                )}
              </form>
              <div className="consolepills" role="group" aria-label="Quick controls">
                {thinkingToggle ? (
                  <button
                    type="button"
                    className={`consolechip${think ? ' on' : ''}`}
                    aria-pressed={think}
                    onClick={() => setThink((v) => !v)}
                    title="Toggle reasoning mode before answering"
                  >
                    Thinking: {think ? 'On' : 'Off'}
                  </button>
                ) : null}
                <button
                  type="button"
                  className={`consolechip${toolsOk && useTools ? ' on' : ''}`}
                  aria-pressed={toolsOk && useTools}
                  disabled={!toolsOk}
                  onClick={() => setUseTools((v) => !v)}
                  title={toolsOk ? 'Toggle page tools and active MCP tools' : 'Tools are unavailable'}
                >
                  {toolsOk && useTools ? `Tools · ${totalToolCount}` : 'Tools: Off'}
                </button>
                {toolsOk ? (
                  <a
                    href="/settings/mcp"
                    className="consolechip-link"
                    title="Manage MCP servers in Settings"
                  >Manage MCP ↗</a>
                ) : null}
              </div>
            </div>
          </section>

          <ChatSettingsDrawer
            shown={shown}
            panes={panes}
            closeAll={closeAll}
            setView={setView}
            showSetView={showSetView}
            conn={conn}
            chosen={chosen}
            health={health}
            step={step}
            setStep={setStep}
            thinking={thinking}
            thinkingToggle={thinkingToggle}
            thinkingAuto={thinkingAuto}
            think={think}
            setThink={setThink}
            thinkOn={thinkOn}
            reasoningEffort={reasoningEffort}
            setReasoningEffort={setReasoningEffort}
            thinkCap={thinkCap}
            setThinkCap={setThinkCap}
            thinkCapNow={thinkCapNow}
            tokens={tokens}
            browserTokens={browserTokens}
            contextWindow={contextWindow}
            budgetShare={budgetShare}
            setBudgetShare={setBudgetShare}
            toolsInfo={toolsInfo}
            toolsOk={toolsOk}
            useTools={useTools}
            setUseTools={setUseTools}
            trustActing={trustActing}
            setTrustActing={setTrustActing}
            sampling={sampling}
            setSample={setSample}
            resetSampling={resetSampling}
            answerFs={answerFs}
            setAnswerFs={setAnswerFs}
            debug={debug}
            setDebug={setDebug}
            promptRaw={promptRaw}
            setPromptRaw={setPromptRaw}
            tpl={tpl}
            last={last}
            promptable={promptable}
            system={system}
            setSystem={setSystem}
            useStandard={useStandard}
            systemSource={systemSource}
            preset={preset}
          />
        </div>
      </div>
      {dockedSupplement ? <DockedSupplement p={dockedSupplement} onClose={() => setDockedSupplement(null)} /> : null}
      {activeGame ? <Suspense fallback={null}><DrakeGameTheatre game={activeGame} onClose={() => setActiveGame(null)} /></Suspense> : null}
    </div>
  );
}

export default ChatConsole;
