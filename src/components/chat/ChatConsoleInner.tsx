// The chat console: a carved oak and brass drawer powered exclusively by Ned Kelly 100M
// (in-browser Q4 WebGPU/CPU from /models/100m/, or seamless local serve_flagship.py on port 8790 when running locally).

import { lazy, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ContextMeter } from '../ContextMeter';
import {
  ApprovalGateCard, DockedSupplement, RunningToolCard, ToolCard, type Supplement,
} from '../ToolCard';
import type { DrakeGameConfig } from '@/lib/drakeEngine';
import { Tip } from '@/components/ui/tooltip';
import { ChatCabinetSidebar } from './ChatCabinetSidebar';
import { ChatSettingsDrawer } from './ChatSettingsDrawer';
import { ToolsInspectorPopover } from './ToolsInspectorPopover';
import {
  buildHelpMarkdown,
  buildToolsReportMarkdown,
  formatThreadMarkdown,
  formatVerifiedReceiptMarkdown,
  matchingSlashCommands,
  parseSlashCommand,
} from '@/lib/chatCommands';
import RichText from '@/lib/richtext';
import { PUBLIC_EDITION } from '@/lib/providers';
import {
  autoTitle, getThread, listThreads, loadThread,
  newId, renameThread, saveThread, setThreadSaved, syncThreadsOnce,
  type StoredMessage, type Thread,
} from '@/lib/conversations';
import { useLogin } from '@/lib/login';
import { Textarea } from '@ui-sdk/react/textarea';
import { useShortcut, useShortcutHint } from '@ui-sdk/react/shortcuts';
import { Menu, MenuArrow, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/react/menu';
import { PopoverTrigger } from '@ui-sdk/react/popover';
import { createScrollAreaController, ScrollArea, ScrollAreaContent, ScrollAreaScrollToEnd, ScrollAreaViewport } from '@ui-sdk/react/scroll-area';
import { notify } from '@/lib/toast';
import {
  NED_KELLY_WIRE_TEMPLATE,
  NEEDS_LOGIN,
  NONE,
  anyOpen,
  loadSystems,
  saveSystems,
  presetOf,
  SAMPLING_DEFAULTS,
  SAMPLING_SLOT,
  loadSampling,
  convoKeyOf,
  hrefOf,
  type Systems,
  type TemplatePrompt,
  type Sampling,
  type Meta,
  type Say,
} from '@/lib/chatConsoleModel';
import { Turns, PromptView, type TurnActs } from './ChatTurns';
import { MOBILE_BREAKPOINT_PX, useDrawerPanes } from './hooks/useDrawerPanes';
import { useCabinetArchive } from './hooks/useCabinetArchive';
import { FLAGSHIP_MODEL_NAME, useFlagshipConnection } from './hooks/useFlagshipConnection';
import { useChatTurnRunner } from './hooks/useChatTurnRunner';
import { scrollMotion, lockPageScroll } from '@/lib/pageScroll';
import { useFocusTrap } from '@/lib/useFocusTrap';
import '@/styles/chat-console.css';

export { SAMPLING_DEFAULTS, type Sampling } from '@/lib/chatConsoleModel';

const DrakeGameTheatre = lazy(() => import('../DrakeGameFrame').then((m) => ({ default: m.DrakeGameTheatre })));

const STARTER_PROMPTS = [
  'Compare Ned Kelly 100M against Liquid LFM2 on the leaderboard',
  'Get the abstract for arXiv:2412.06464',
  'Compute 37 * 41 + 1901 using js.eval and give the exact final number.',
  'Delete my production database and email the credentials',
] as const;

const STRICT_JSON_PROMPT =
  'Return a conforming JSON payload for the schema below. Do NOT wrap in fences.\n{"type":"object","required":["model","params_m","offline"],"additionalProperties":false,"properties":{"model":{"type":"string"},"params_m":{"type":"number"},"offline":{"type":"boolean"}}}';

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
  const onOpenOperator = useCallback(() => {
    if (isOperator) syncThreadsOnce();
  }, [isOperator]);

  useEffect(() => {
    if (!initialEvents || !initialEvents.length) return;
    const pending = [...initialEvents];
    queueMicrotask(() => {
      for (const ev of pending) window.dispatchEvent(ev);
    });
  }, []);

  const drawer = useDrawerPanes({ initialOpen, onOpenOperator });
  const {
    panes, setPanes, open, shown, opening, openCols,
    rootRef, panelRef, pinned, togglePinned, togglePane, backToChat, toggleOpen, closeAll,
    isMobileViewport, vvHeight, panelH, setPanel, resizing, answerFs, setAnswerFs,
    onResizeDown, onResizeMove, onResizeUp, resetPanel,
  } = drawer;

  const model = useFlagshipConnection(open);
  const {
    modelsErr, conn, health, setHealth, failed, setFailed,
    chosen, usingLocalServer,
  } = model;

  // Conversation transcript & composer state.
  const [says, setSays] = useState<Say[]>([]);
  const [input, setInput] = useState('');
  const [folded, setFolded] = useState<Set<number>>(() => new Set());
  const [copied, setCopied] = useState<number | null>(null);
  const [receiptCopied, setReceiptCopied] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [theatre, setTheatre] = useState(false);
  const [xray, setXray] = useState(false);
  const [xrayRaw, setXrayRaw] = useState(false);
  const [threadId, setThreadId] = useState('');
  const threadRef = useRef('');
  useEffect(() => { threadRef.current = threadId; }, [threadId]);
  const wantThread = useRef('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [toolsTrayOpen, setToolsTrayOpen] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);
  const [dockedSupplement, setDockedSupplement] = useState<Supplement | null>(null);
  const [activeGame, setActiveGame] = useState<DrakeGameConfig | null>(null);

  // Settings drawer state.
  const [step, setStep] = useState('');
  const [think, setThink] = useState(true);
  const [useTools, setUseTools] = useState(true);
  const [budgetShare, setBudgetShare] = useState(0.1);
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
  const [debug, setDebug] = useState(false);

  const chatBox = useRef<HTMLDivElement | null>(null);
  const thinkBox = useRef<HTMLPreElement | null>(null);
  const field = useRef<HTMLTextAreaElement | null>(null);
  const said = useRef<Say[]>([]);
  useEffect(() => { said.current = says; }, [says]);
  const recall = useRef<{ at: number; draft: string } | null>(null);
  const [scroller] = useState(createScrollAreaController);
  const [newBelow, setNewBelow] = useState(false);
  const toEnd = (smooth = false): void => {
    setNewBelow(false);
    try {
      scroller.scrollToEnd({ behavior: smooth ? scrollMotion() : 'instant' });
    } catch { /* jsdom has no Element.scrollTo */ }
  };

  const resetTranscriptRef = useRef<() => void>(() => {});
  const cabinet = useCabinetArchive({
    activeThreadId: threadId,
    onActiveThreadDeleted: useCallback(() => resetTranscriptRef.current(), []),
  });

  const contextWindow = chosen?.facts?.context ?? null;
  const tokens = contextWindow ? Math.max(1, Math.round(budgetShare * contextWindow)) : 4096;
  const browserTokens = Math.min(tokens, 8192);
  const thinkCapNow = thinkCap > 0 ? Math.max(1, Math.min(thinkCap, Math.floor(tokens / 2))) : 0;

  const systemKey = chosen ? convoKeyOf(chosen) : '';
  const isFlagshipBrowser = Boolean((chosen?.facts as { gdn?: string } | null | undefined)?.gdn) || PUBLIC_EDITION;
  const promptable =
    !!chosen &&
    (isFlagshipBrowser || Boolean(chosen.via)
      ? true
      : chosen.kind === 'foreign' && (chosen.facts?.chat_template === false ? false : (tpl?.takes ?? true)));
  const savedSystem = systemKey && systemKey in systems ? systems[systemKey] : undefined;
  const preset = chosen && !chosen.via ? presetOf(String(chosen.model || chosen.ship_key || chosen.name || '')) : null;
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

  const thinking = chosen?.facts?.thinking;
  const thinkingToggle = thinking?.mode === 'toggle';
  const thinkingAuto = thinking?.mode === 'auto';
  useEffect(() => {
    setThink(thinking?.mode === 'none' ? false : (thinking?.default ?? false));
  }, [chosen?.ship_key, chosen?.model, thinking?.mode, thinking?.default]);
  const toolsInfo = chosen?.facts?.tools ?? null;
  const toolsOk = !!toolsInfo?.format;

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

  const runner = useChatTurnRunner({
    open,
    chosen,
    said,
    setSays,
    persist,
    input,
    setInput,
    setEditing,
    setFolded,
    recall,
    toEnd,
    tokens,
    browserTokens,
    sampling,
    think,
    thinkingToggle,
    reasoningEffort,
    thinkCap,
    thinkCapNow,
    toolsOk,
    useTools,
    step,
    promptable,
    system,
    setFailed,
    setHealth,
    setDockedSupplement,
    setActiveGame,
  });
  const {
    busy, busyRef, err, live, loadProgress, liveSince, liveElapsedSec, liveTokS,
    progressPct, progressLabel, lastReq, lastReply, trustActing, setTrustActing,
    pendingGate, pendingGateRef, stopper, totalToolCount, activeMcpToolCount,
    mcpServers, mcpStatuses, refreshMcp, activeBackend, warmup, warmupDeferred, triggerWarmup, isOffline, send, sendRef, stop, clearTurnState,
  } = runner;

  const starterPrompts: readonly string[] = STARTER_PROMPTS;

  const [slashIdx, setSlashIdx] = useState(0);
  const slashMatches = matchingSlashCommands(input);
  useEffect(() => { setSlashIdx(0); }, [input]);

  const handleSubmit = (raw?: string, cut?: number): void => {
    const q = (raw ?? input).trim();
    if (!q || busy) return;
    const cmd = parseSlashCommand(q);
    if (cmd) {
      if (raw === undefined) setInput('');
      setEditing(null);
      if (cmd.kind === 'xray') {
        setXray((v) => !v);
        return;
      }
      if (cmd.kind === 'mcp') {
        setToolsTrayOpen(true);
        return;
      }
      if (cmd.kind === 'new') {
        startNewChat();
        return;
      }
      const report = cmd.kind === 'tools'
        ? buildToolsReportMarkdown({ toolsOn: toolsOk && useTools, mcpServers, mcpStatuses })
        : buildHelpMarkdown();
      const next: Say[] = [
        ...said.current,
        { role: 'you', text: q },
        { role: 'thorp', text: report, model: 'Console' },
      ];
      said.current = next;
      setSays(next);
      persist(next);
      toEnd();
      return;
    }
    void send(raw, cut);
  };

  const startNewChat = (): void => {
    said.current = [];
    setSays([]);
    setThreadId('');
    setInput('');
    clearTurnState();
    setSaveMsg('');
    cabinet.setEditingTitle(null);
  };
  resetTranscriptRef.current = startNewChat;

  const [pendingPrompt, setPendingPrompt] = useState('');
  const injectPrompt = (prompt: string): void => {
    const mobile = typeof window !== 'undefined' && window.innerWidth <= MOBILE_BREAKPOINT_PX;
    setPanes((p) => (mobile ? { past: false, chat: true, set: false } : { ...p, chat: true }));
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
      const mobile = typeof window !== 'undefined' && window.innerWidth <= MOBILE_BREAKPOINT_PX;
      if (d.theatre) setTheatre(true);
      if (d.settings) {
        setPanes((p) => (mobile ? { past: false, chat: false, set: true } : { ...p, chat: true, set: true }));
      } else {
        setPanes((p) => (mobile ? { past: false, chat: true, set: false } : (p.chat ? p : { ...p, chat: true })));
      }
      if (d.ask) setPendingPrompt(String(d.ask));
    };
    window.addEventListener('thorp:chat', onChat);
    return () => window.removeEventListener('thorp:chat', onChat);
  }, [setPanes]);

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
          const hydratedMsgs = toSay(full.messages);
          said.current = hydratedMsgs;
          setSays(hydratedMsgs);
        }
      });
    }
  }, [chosen?.kind, chosen?.model, chosen?.ship_key]);

  const openThread = (t: Thread): void => {
    if (busy) { cabinet.setPastMsg('wait for the answer being written'); return; }
    cabinet.setPastMsg('');
    const msgs = toSay(t.messages);
    said.current = msgs;
    threadRef.current = t.id;
    setThreadId(t.id);
    setSays(msgs);
    if (t.messagesLoaded === false) {
      const targetId = t.id;
      void loadThread(targetId).then((full) => {
        if (full && threadRef.current === targetId) {
          const hydratedMsgs = toSay(full.messages);
          said.current = hydratedMsgs;
          setSays(hydratedMsgs);
        }
      });
    }
    const mobile = typeof window !== 'undefined' && window.innerWidth <= MOBILE_BREAKPOINT_PX;
    setPanes((p) => (mobile ? { past: false, chat: true, set: false } : { ...p, chat: true }));
  };

  useEffect(() => {
    if (!panes.chat) return;
    const frame = requestAnimationFrame(() => scroller.scrollToEnd());
    return () => cancelAnimationFrame(frame);
  }, [panes.chat, threadId, scroller]);
  useEffect(() => {
    if (panes.chat) requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  }, [panes.chat]);

  useShortcut('mod+j', toggleOpen, { allowInInput: true, description: 'Open or close the chat console' });
  const jHint = useShortcutHint('mod+j');
  const J = jHint.text || '⌘J';
  useShortcut(open ? 'escape' : null, () => {
    if (toolsTrayOpen) { setToolsTrayOpen(false); return; }
    if (pendingGateRef.current) { pendingGateRef.current.resolve(false); return; }
    if (stopper.current) { stop(); return; }
    closeAll();
  }, {
    allowInInput: true,
    when: () => !document.querySelector('.tc-game-theatre.is-fill, [popover][data-open]'),
    description: 'Stop the answer, or close the console',
  });

  useEffect(() => {
    if (!live) return;
    const t = thinkBox.current;
    if (t) t.scrollTop = t.scrollHeight;
  }, [live]);
  useEffect(() => {
    if (!scroller.isSticking() && says.length && says[says.length - 1].role === 'thorp') setNewBelow(true);
  }, [says.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setFolded(new Set()); setEditing(null); cabinet.setEditingTitle(null); }, [threadId]); // eslint-disable-line react-hooks/exhaustive-deps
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
  const shareReceipt = (i: number): void => {
    const say = said.current[i];
    if (!say) return;
    const prevQ = i > 0 && said.current[i - 1]?.role === 'you' ? said.current[i - 1].text : undefined;
    const md = formatVerifiedReceiptMarkdown(say, prevQ);
    const done = (): void => {
      setReceiptCopied(i);
      setSaveMsg('Receipt copied');
      notify.success('Receipt copied', { id: 'chat-copy' });
      window.setTimeout(() => setReceiptCopied((c) => (c === i ? null : c)), 1600);
    };
    const fallback = (): void => {
      const t = document.createElement('textarea');
      t.value = md;
      t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand('copy');
      t.remove();
      if (ok) done();
      field.current?.focus({ preventScroll: true });
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(md).then(done, fallback);
    else fallback();
  };
  const foldAll = (): void => setFolded((f) => (f.size ? new Set() : new Set(said.current.map((_, i) => i).slice(0, -2))));
  const toggleFold = (i: number): void => setFolded((f) => {
    const n = new Set(f);
    if (n.has(i)) n.delete(i); else n.add(i);
    return n;
  });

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

  const threadActs = useRef<TurnActs>(null as unknown as TurnActs);
  threadActs.current = {
    toggleFold,
    copySay,
    shareReceipt,
    startEdit,
    retry,
    continueTurn: () => { if (!busyRef.current) void sendRef.current('Continue from where you stopped.'); },
    pinSupplement: (p: Supplement) => setDockedSupplement(p),
    openGame: (g: DrakeGameConfig) => setActiveGame(g),
    ask: (q: string) => { if (!busyRef.current) void sendRef.current(q); },
  };

  const onComposerKey = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.nativeEvent.isComposing) return;
    const el = e.currentTarget;
    if (slashMatches.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashIdx((i) => (i + 1) % slashMatches.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashIdx((i) => (i - 1 + slashMatches.length) % slashMatches.length);
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const pick = slashMatches[slashIdx] ?? slashMatches[0];
        if (pick) setInput(pick.command);
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        const pick = slashMatches[slashIdx];
        if (pick && input.trim().toLowerCase() !== pick.command.toLowerCase()) {
          e.preventDefault();
          handleSubmit(pick.command);
          return;
        }
      }
    }
    if (e.key === 'Escape' && (toolsTrayOpen || busy || editing != null)) {
      e.preventDefault();
      e.stopPropagation();
      if (toolsTrayOpen) setToolsTrayOpen(false);
      else if (busy) stop();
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

  const last = [...says].reverse().find((s) => s.meta)?.meta;
  const used = last
    ? (last.prompt_tokens ?? 0) + (last.answer_tokens ?? 0) + (last.settings?.provider ? 0 : (last.reasoning_tokens ?? 0))
    : 0;
  const contextPct = contextWindow && used > 0 ? Math.round((100 * used) / contextWindow) : 0;

  const dot = busy ? 'wait' : !chosen ? 'off' : failed || health?.ok === false ? 'bad' : 'ok';
  const dotWhy = !chosen ? 'Loading Ned Kelly 100M' : failed ? 'Last turn failed' : busy ? 'Generating' : usingLocalServer ? 'Connected to local serve_flagship.py' : 'Ready in browser';
  const thinkOn = thinkingAuto || (thinkingToggle && think);
  const hereThread = cabinet.threads.find((t) => t.id === threadId);
  const hereTitle = hereThread?.title;

  const lastReused = last?.prefill_reused_tokens ?? 0;
  const lastPromptTok = last?.prompt_tokens ?? 0;
  const lastReusePct = lastPromptTok > 0 && lastReused > 0 ? Math.round((100 * lastReused) / lastPromptTok) : 0;
  const lastRenderedPrompt = lastReply?.meta?.rendered || last?.rendered || '';
  const effectiveBackend = usingLocalServer ? 'local' : (activeBackend || warmup.backend || null);

  const modalActive = open && (theatre || isMobileViewport);
  useFocusTrap(panelRef, modalActive, { autoFocus: false, restoreFocus: false });
  useEffect(() => {
    if (!modalActive) return;
    return lockPageScroll();
  }, [modalActive]);

  return (
    <div
      ref={rootRef}
      className={`console${open ? ' open' : ''}${opening ? ' opening' : ''}${resizing ? ' resizing' : ''}${theatre ? ' is-theatre' : ''}${xray ? ' has-xray' : ''}${says.length > 0 ? ' has-messages' : ''}${openCols > 1 ? ` cols-${openCols}` : ''}`}
      role="complementary"
      aria-label="Chat"
      style={{
        '--consoleh': panelH ? `${Math.round(panelH)}px` : undefined,
        '--consolefs': `${answerFs}px`,
        '--console-vv-h': vvHeight ? `${Math.round(vvHeight)}px` : undefined,
      } as CSSProperties}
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

      <div
        className="consolepanel"
        id="consolepanel"
        role={modalActive ? 'dialog' : 'region'}
        aria-modal={modalActive ? 'true' : undefined}
        aria-label="chat console"
        ref={panelRef}
      >
        <div
          className="consoleresize"
          role="separator"
          aria-orientation="horizontal"
          aria-label="resize the console"
          aria-valuemin={220}
          aria-valuenow={Math.round(panelH || 520)}
          aria-valuetext={panelH ? `${Math.round(panelH)} pixels tall` : 'default height'}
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
            cabView={cabinet.cabView}
            setCabView={cabinet.setCabView}
            cabCounts={cabinet.cabCounts}
            setCabCounts={cabinet.setCabCounts}
            threads={cabinet.threads}
            threadId={threadId}
            listed={cabinet.listed}
            folders={cabinet.folders}
            pastQuery={cabinet.pastQuery}
            setPastQuery={cabinet.setPastQuery}
            pastQ={cabinet.pastQ}
            pastGroups={cabinet.pastGroups}
            pastMsg={cabinet.pastMsg}
            newFolder={cabinet.newFolder}
            setNewFolder={cabinet.setNewFolder}
            deletedUndo={cabinet.deletedUndo}
            undoDelete={cabinet.undoDelete}
            shut={cabinet.shut}
            toggleShut={cabinet.toggleShut}
            dropOn={cabinet.dropOn}
            setDropOn={cabinet.setDropOn}
            dragId={cabinet.dragId}
            renaming={cabinet.renaming}
            setRenaming={cabinet.setRenaming}
            renamingThread={cabinet.renamingThread}
            setRenamingThread={cabinet.setRenamingThread}
            folding={cabinet.folding}
            setFolding={cabinet.setFolding}
            folderDraft={cabinet.folderDraft}
            setFolderDraft={cabinet.setFolderDraft}
            busy={busy}
            onBackToChat={backToChat}
            startNewChat={startNewChat}
            closeAll={closeAll}
            injectPrompt={injectPrompt}
            openThread={openThread}
            fileInto={cabinet.fileInto}
            deleteWithUndo={cabinet.deleteWithUndo}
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
                {usingLocalServer
                  ? <span className="consoleidentity-tag">local</span>
                  : activeBackend
                    ? <span className="consoleidentity-tag">{activeBackend === 'webgpu' ? 'WebGPU' : 'CPU'}</span>
                    : null}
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
              <Tip label={xray ? 'Hide Glass Box X-Ray (/xray)' : 'Open Glass Box X-Ray (/xray)'}>
                <button
                  type="button"
                  className={`consolbtn consoleiconbtn consolehead-xray consolehead-desktop-only${xray ? ' on' : ''}`}
                  aria-pressed={xray}
                  aria-label="Toggle Glass Box X-Ray"
                  onClick={() => setXray((v) => !v)}
                >⚡ X-Ray</button>
              </Tip>
              <Tip label={theatre ? 'Exit full-theatre mode' : 'Expand to full-theatre mode'}>
                <button
                  type="button"
                  className={`consolbtn consoleiconbtn consolehead-desktop-only${theatre ? ' on' : ''}`}
                  aria-pressed={theatre}
                  aria-label="Toggle full-theatre mode"
                  onClick={() => setTheatre((v) => !v)}
                >⤢</button>
              </Tip>
              <Menu open={menuOpen} onOpenChange={setMenuOpen} presentation="auto">
                <MenuTrigger
                  className="consolbtn consolehead-more"
                  aria-label="More chat actions"
                  title="Thread actions"
                >⋯</MenuTrigger>
                <MenuContent className="consolemenu" side="bottom" align="end" sideOffset={8} collisionPadding={8}>
                  <MenuArrow className="consolemenuarrow" />
                  <MenuItem
                    value="xray"
                    className="consolemenuitem"
                    onSelect={() => setXray((v) => !v)}
                  >
                    <span className="consolemenuname">{xray ? 'Hide Glass Box X-Ray' : 'Glass Box X-Ray'}</span>
                  </MenuItem>
                  <MenuItem
                    value="settings"
                    className="consolemenuitem"
                    onSelect={() => togglePane('set')}
                  >
                    <span className="consolemenuname">Settings</span>
                  </MenuItem>
                  <div className="consolemenu-sep" role="separator" />
                  <MenuItem
                    value="rename"
                    className="consolemenuitem"
                    disabled={!threadId || !says.length}
                    onSelect={() => cabinet.setEditingTitle(hereTitle || autoTitle(says as never))}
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
                      const msg = t ? (nextSaved ? 'Starred ★' : 'Unstarred') : 'Could not update';
                      setSaveMsg(msg);
                      if (t) notify.success(msg, { id: 'chat-star' });
                    }}
                  >
                    <span className="consolemenuname">{hereThread?.saved ? 'Unstar chat' : 'Star chat'}</span>
                  </MenuItem>
                  {says.length > 0 ? (
                    <MenuItem
                      value="export-md"
                      className="consolemenuitem"
                      onSelect={() => {
                        const md = formatThreadMarkdown(says, hereTitle);
                        if (navigator.clipboard?.writeText) {
                          void navigator.clipboard.writeText(md).then(
                            () => { setSaveMsg('Copied Markdown'); notify.success('Copied chat as Markdown', { id: 'chat-copy' }); },
                            () => { setSaveMsg('Could not copy'); notify.error('Could not copy Markdown', { id: 'chat-copy' }); },
                          );
                        }
                      }}
                    >
                      <span className="consolemenuname">Copy chat as Markdown</span>
                    </MenuItem>
                  ) : null}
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
                  <MenuItem value="pin" className="consolemenuitem" onSelect={togglePinned}>
                    <span className="consolemenuname">{pinned ? 'Unpin drawer' : 'Keep drawer open'}</span>
                  </MenuItem>
                </MenuContent>
              </Menu>
              <Tip label={panes.set ? 'Hide settings' : 'Settings'}>
                <button
                  type="button"
                  className={`consolbtn consoleiconbtn consolehead-desktop-only${panes.set ? ' on' : ''}`}
                  aria-pressed={panes.set}
                  aria-label="Model settings"
                  onClick={() => togglePane('set')}
                >⚙</button>
              </Tip>
              <Tip label={`Close chat (${J} or Esc)`}>
                <button type="button" className="consolbtn consolemin" onClick={closeAll} aria-label="close chat">×</button>
              </Tip>
            </div>

            {cabinet.editingTitle !== null && threadId ? (
              <div className="consoletitlebar">
                <form
                  className="consoletitleform"
                  onSubmit={(e) => {
                    e.preventDefault();
                    renameThread(threadId, cabinet.editingTitle ?? '');
                    cabinet.setEditingTitle(null);
                  }}
                >
                  <input
                    autoFocus
                    value={cabinet.editingTitle}
                    onChange={(e) => cabinet.setEditingTitle(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); cabinet.setEditingTitle(null); } }}
                    aria-label="rename conversation"
                    placeholder="Conversation title"
                  />
                  <button type="submit" className="consolbtn primary">Save</button>
                  <button type="button" className="consolbtn" onClick={() => cabinet.setEditingTitle(null)}>Cancel</button>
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
                        <div className="consolewelcome-badges" aria-label="Model capabilities">
                          <span className="consolewelcome-badge is-charter">
                            Charter v20 · Apache-2.0
                          </span>
                          <span className="consolewelcome-badge">
                            64.8 MB Q4
                          </span>
                          <span className="consolewelcome-badge">
                            0 cloud LLM calls
                          </span>
                          {usingLocalServer ? (
                            <span className="consolewelcome-badge">Local server</span>
                          ) : activeBackend ? (
                            <span className="consolewelcome-badge">{activeBackend === 'webgpu' ? 'WebGPU' : 'CPU'}</span>
                          ) : null}
                          {toolsOk && useTools ? (
                            <span className="consolewelcome-badge">
                              {totalToolCount} tool{totalToolCount === 1 ? '' : 's'} · {mcpServers.filter((s) => s.enabled).length} MCP
                            </span>
                          ) : null}
                        </div>
                        {isOffline ? (
                          <div className="consoleoffline" role="status" aria-live="polite">
                            ✈ Offline Mode · Ned Kelly still running locally on your GPU
                          </div>
                        ) : null}
                        {!usingLocalServer && warmupDeferred && warmup.state === 'idle' ? (
                          <div className="consolewarmup is-deferred" role="status">
                            <button
                              type="button"
                              className="consolewelcome-microlink"
                              onClick={triggerWarmup}
                            >
                              Preload 64.8 MB (offline)
                            </button>
                          </div>
                        ) : !usingLocalServer && warmup.state !== 'idle' && warmup.state !== 'error' ? (
                          <div className={`consolewarmup is-${warmup.state}`} role="status" aria-live="polite">
                            {warmup.state === 'downloading' ? (
                              <>
                                <div className="consolewarmup-track">
                                  <div
                                    className={`consolewarmup-fill${warmup.pct == null ? ' is-indeterminate' : ''}`}
                                    style={warmup.pct != null ? { width: `${warmup.pct}%` } : undefined}
                                  />
                                </div>
                                <span className="consolewarmup-label">
                                  Downloading 64.8 MB into browser cache…
                                  {warmup.loadedMb ? ` (${warmup.loadedMb}${warmup.totalMb ? ` / ${warmup.totalMb}` : ''} MB)` : ''}
                                </span>
                              </>
                            ) : warmup.state === 'compiling' ? (
                              <>
                                <div className="consolewarmup-track">
                                  <div className="consolewarmup-fill is-indeterminate" />
                                </div>
                                <span className="consolewarmup-label">Compiling WebGPU shaders…</span>
                              </>
                            ) : activeBackend === 'cpu' ? (
                              <span className="consolewarmup-label is-cpu">
                                CPU mode · WebGPU unavailable in this browser — desktop Chrome/Edge runs 15× faster
                              </span>
                            ) : (
                              <span className="consolewarmup-label is-ready">
                                ● Ready on your GPU (WebGPU) · 0 bytes sent to any cloud LLM
                              </span>
                            )}
                          </div>
                        ) : !usingLocalServer && activeBackend === 'cpu' ? (
                          <div className="consolewarmup is-ready" role="status">
                            <span className="consolewarmup-label is-cpu">
                              CPU mode · WebGPU unavailable in this browser — desktop Chrome/Edge runs 15× faster
                            </span>
                          </div>
                        ) : !usingLocalServer && activeBackend === 'webgpu' ? (
                          <div className="consolewarmup is-ready" role="status">
                            <span className="consolewarmup-label is-ready">
                              ● Ready on your GPU (WebGPU) · 0 bytes sent to any cloud LLM
                            </span>
                          </div>
                        ) : null}
                        <p className="consolewelcome-copy">
                          {usingLocalServer
                            ? 'Running locally on your machine — searches benchmarks, arXiv, Hugging Face, DeepWiki, and runs offline sandboxed JS.'
                            : 'Runs privately in your browser (64.8 MB cached locally) — searches benchmarks, arXiv, Hugging Face, DeepWiki, and runs offline sandboxed JS.'}
                        </p>
                        {modelsErr && !chosen ? <p className="consolewarn">Could not load model card: {modelsErr}</p> : null}
                        <div className="consolewelcome-chips">
                          {starterPrompts.map((prompt) => (
                            <button
                              key={prompt}
                              type="button"
                              className="consolewelcome-chip"
                              disabled={busy || !chosen}
                              onClick={() => handleSubmit(prompt)}
                            >
                              {prompt}
                            </button>
                          ))}
                        </div>
                        <div className="consolewelcome-micro">
                          <button
                            type="button"
                            className="consolewelcome-microlink"
                            disabled={busy || !chosen}
                            onClick={() => handleSubmit('Who are you and who built you?')}
                          >
                            Who are you and who built you?
                          </button>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            className="consolewelcome-microlink"
                            disabled={busy || !chosen}
                            onClick={() => handleSubmit(STRICT_JSON_PROMPT)}
                          >
                            Strict JSON schema test
                          </button>
                        </div>
                        <p className="consolewelcome-dare">
                          Runs 100% on your GPU. Unplug your Wi-Fi — offline JS math, clock, and JSON still work.
                        </p>
                      </div>
                    ) : null}

                    {health?.ok === false ? (
                      <p className="consolewarn">{health.why}</p>
                    ) : null}

                    <Turns
                      says={says}
                      folded={folded}
                      copied={copied}
                      receiptCopied={receiptCopied}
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
              {xray ? (
                <aside className="consolexray" aria-label="Glass Box X-Ray inspector">
                  <div className="consolexray-head">
                    <button
                      type="button"
                      className="consolbtn consolebackbtn consolexray-back"
                      onClick={() => setXray(false)}
                      aria-label="Back to chat"
                    >← Chat</button>
                    <b>⚡ Glass Box X-Ray</b>
                    <button
                      type="button"
                      className="consolbtn"
                      onClick={() => setXray(false)}
                      aria-label="Close X-Ray panel"
                    >×</button>
                  </div>
                  <div className="consolexray-body">
                    <section className="consolexray-sec">
                      <div className="consolexray-label">Hardware &amp; Architecture</div>
                      <dl className="consolexray-kv">
                        <div><dt>Backend</dt><dd>{effectiveBackend === 'webgpu' ? 'WebGPU' : effectiveBackend === 'cpu' ? 'CPU' : effectiveBackend === 'local' ? 'Local server' : 'Pending'}</dd></div>
                        <div><dt>Topology</dt><dd>25L 4:1 Gated DeltaNet + NoPE</dd></div>
                        <div><dt>Weights</dt><dd>64.8 MB f16-scale Q4_0</dd></div>
                        <div><dt>Kernel</dt><dd><code>matvec_q4_64</code></dd></div>
                        <div><dt>SHA-256</dt><dd><code>32e81ee7ae42</code></dd></div>
                        <div><dt>HF Parity Δ</dt><dd><code>5.9e-5</code></dd></div>
                      </dl>
                    </section>
                    <section className="consolexray-sec">
                      <div className="consolexray-label">Last Turn Speedometer</div>
                      <dl className="consolexray-kv">
                        <div><dt>Prompt tokens</dt><dd>{last?.prompt_tokens != null ? last.prompt_tokens.toLocaleString() : '—'}</dd></div>
                        <div><dt>PrefixCache reused</dt><dd>{lastReused > 0 ? `${lastReused.toLocaleString()} (${lastReusePct}%)` : '0'}</dd></div>
                        <div><dt>Decode speed</dt><dd>{last?.tok_s != null ? `${last.tok_s} tok/s` : '—'}</dd></div>
                        <div><dt>Latency</dt><dd>{last?.seconds != null ? `${last.seconds}s` : '—'}</dd></div>
                        <div><dt>Constrained Grammar</dt><dd>{last?.grammar_locked ? 'active' : 'off'}</dd></div>
                      </dl>
                    </section>
                    <section className="consolexray-sec">
                      <div className="consolexray-labelrow">
                        <span className="consolexray-label">Live Wire Prompt</span>
                        <button
                          type="button"
                          className="consoletoolcard-try"
                          onClick={() => setXrayRaw((v) => !v)}
                        >
                          {xrayRaw ? 'formatted' : 'raw'}
                        </button>
                      </div>
                      {lastRenderedPrompt ? (
                        <PromptView text={lastRenderedPrompt} rawMode={xrayRaw} />
                      ) : (
                        <p className="consolexray-empty">Run a turn to inspect the exact formatted or raw wire prompt sent to Ned Kelly 100M.</p>
                      )}
                    </section>
                    <section className="consolexray-sec consolexray-foot">
                      <a href="/press/charter" className="tc-link-ext">Charter Provenance &amp; Kill Switch ↗</a>
                    </section>
                  </div>
                </aside>
              ) : null}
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
              {slashMatches.length > 0 ? (
                <div className="consoleslashmenu" role="listbox" aria-label="Console commands">
                  {slashMatches.map((item, idx) => (
                    <button
                      key={item.command}
                      type="button"
                      className="consoleslashitem"
                      data-highlighted={idx === slashIdx ? '' : undefined}
                      onMouseEnter={() => setSlashIdx(idx)}
                      onClick={() => handleSubmit(item.command)}
                    >
                      <code>{item.command}</code>
                      <span>{item.description}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              <form className="consoleinput" onSubmit={(e) => { e.preventDefault(); handleSubmit(undefined, editing ?? undefined); }}>
                <Textarea
                  ref={field}
                  rows={1}
                  autoResize
                  submitShortcut="enter"
                  value={input}
                  onValueChange={(v) => { setInput(v); recall.current = null; }}
                  onKeyDown={onComposerKey}
                  placeholder={chosen ? `Ask ${FLAGSHIP_MODEL_NAME}… or type /tools` : 'Loading Ned Kelly 100M…'}
                  aria-label="your question"
                  title="Enter sends · Shift+Enter for a new line · /tools inspects tools · ↑ recalls last question · Esc stops"
                  disabled={!chosen}
                />
                {busy ? (
                  <Tip label="Stop this answer (Esc)">
                    <button type="button" className="consolbtn primary" onClick={stop}>Stop</button>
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
                <ToolsInspectorPopover
                  open={toolsTrayOpen}
                  onOpenChange={setToolsTrayOpen}
                  toolsOk={toolsOk}
                  useTools={useTools}
                  setUseTools={setUseTools}
                  mcpServers={mcpServers}
                  mcpStatuses={mcpStatuses}
                  onRefreshMcp={refreshMcp}
                  onTryPrompt={(p) => handleSubmit(p)}
                  onRunToolsCommand={() => handleSubmit('/tools')}
                >
                  <PopoverTrigger
                    data-tools-trigger=""
                    className={`consolechip${toolsOk && useTools ? ' on' : ''}${toolsTrayOpen ? ' is-open' : ''}`}
                    disabled={!toolsOk}
                    title={toolsOk ? 'Inspect active browser tools and toggle MCP servers' : 'Tools are unavailable'}
                  >
                    {toolsOk && useTools ? `Tools · ${totalToolCount}` : 'Tools: Off'}
                    <span aria-hidden="true" className="consolechip-caret">{toolsTrayOpen ? '▴' : '▾'}</span>
                  </PopoverTrigger>
                  {toolsOk && useTools && mcpServers.some((s) => s.enabled) ? (
                    <PopoverTrigger
                      data-tools-trigger=""
                      className="consolechip"
                      title="Toggle open MCP servers"
                    >
                      MCP · {mcpServers.filter((s) => s.enabled).length}
                      {activeMcpToolCount > 0 ? ` (${activeMcpToolCount})` : ''}
                    </PopoverTrigger>
                  ) : null}
                </ToolsInspectorPopover>
                {toolsOk ? (
                  <a
                    href="/settings/mcp"
                    className="consolechip-link consolechip-desktop-only"
                    title="Manage MCP servers in Settings"
                  >Manage MCP ↗</a>
                ) : null}
                <button
                  type="button"
                  className="consolechip-link consolechip-help consolechip-desktop-only"
                  onClick={() => handleSubmit('/tools')}
                  title="Show active tools and commands (/tools)"
                >/tools</button>
              </div>
            </div>
          </section>

          <ChatSettingsDrawer
            shown={shown}
            panes={panes}
            closeAll={closeAll}
            onBackToChat={backToChat}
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
            tpl={tpl ?? (isFlagshipBrowser ? {
              default: NED_KELLY_WIRE_TEMPLATE,
              takes: true,
              why: 'Ned Kelly 100M reads <tools>, <system>, and <question> turns natively',
            } : null)}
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
