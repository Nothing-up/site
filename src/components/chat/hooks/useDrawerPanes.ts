import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { anyOpen, NONE, type Panes } from '@/lib/chatConsoleModel';

export const PANES_STORAGE_KEY = 'thorp.chat.consolepanes';
export const PINNED_STORAGE_KEY = 'thorp.chat.pinned';
export const PANEL_H_STORAGE_KEY = 'thorp.chat.consoleh';
export const ANSWER_FS_STORAGE_KEY = 'thorp.chat.consolefs';
export const MOBILE_BREAKPOINT_PX = 760;

export function nextPanesOnToggle(p: Panes, k: keyof Panes, viewportWidth?: number): Panes {
  const next = !p[k];
  const width = viewportWidth ?? (typeof window !== 'undefined' ? window.innerWidth : 1024);
  if (width <= MOBILE_BREAKPOINT_PX) {
    if (k !== 'chat') {
      return next
        ? { past: k === 'past', chat: false, set: k === 'set' }
        : { past: false, chat: true, set: false };
    }
    return next ? { past: false, chat: true, set: false } : { ...p, chat: false };
  }
  if (next && !anyOpen(p) && k !== 'chat') {
    return { ...NONE, chat: true, [k]: true };
  }
  return { ...p, [k]: next };
}

function clampMobilePanes(p: Panes): Panes {
  if (p.chat) return { past: false, chat: true, set: false };
  if (p.past) return { past: true, chat: false, set: false };
  if (p.set) return { past: false, chat: false, set: true };
  return { past: false, chat: true, set: false };
}

export interface UseDrawerPanesOptions {
  initialOpen?: boolean;
  onOpenOperator?: () => void;
}

export function useDrawerPanes({ initialOpen = false, onOpenOperator }: UseDrawerPanesOptions = {}) {
  const [panes, setPanes] = useState<Panes>(() => (initialOpen ? { past: false, chat: true, set: false } : NONE));
  const open = anyOpen(panes);
  const lastPanes = useRef<Panes>({ past: false, chat: true, set: false });
  const rootRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ y: number; h: number } | null>(null);

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX}px)`).matches;
    }
    return window.innerWidth <= MOBILE_BREAKPOINT_PX;
  });
  const [vvHeight, setVvHeight] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX}px)`);
    const sync = (): void => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Track iOS/mobile visualViewport height while open so the composer stays cleanly above the soft keyboard.
  useEffect(() => {
    if (!open || !isMobileViewport || typeof window === 'undefined') {
      setVvHeight(null);
      return;
    }
    const vv = window.visualViewport;
    if (!vv) {
      setVvHeight(null);
      return;
    }
    const update = (): void => {
      const h = vv.height;
      setVvHeight(Number.isFinite(h) && h > 0 ? h : null);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, [open, isMobileViewport]);

  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(PANES_STORAGE_KEY) || 'null');
      if (p && anyOpen(p)) lastPanes.current = { past: !!p.past, chat: !!p.chat, set: !!p.set };
    } catch { /* storage blocked */ }
  }, []);

  useEffect(() => {
    if (!open) return;
    lastPanes.current = panes;
    try { localStorage.setItem(PANES_STORAGE_KEY, JSON.stringify(panes)); } catch { /* blocked */ }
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
    if (open && onOpenOperator) onOpenOperator();
  }, [open, onOpenOperator]);

  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem(PINNED_STORAGE_KEY) === '1') setPinned(true); } catch { /* blocked */ }
  }, []);

  const togglePinned = useCallback((): void => {
    setPinned((v) => {
      const next = !v;
      try { localStorage.setItem(PINNED_STORAGE_KEY, next ? '1' : '0'); } catch { /* blocked */ }
      return next;
    });
  }, []);

  const togglePane = useCallback((k: keyof Panes): void => {
    setPanes((p) => nextPanesOnToggle(p, k));
  }, []);

  const backToChat = useCallback((): void => {
    setPanes({ past: false, chat: true, set: false });
  }, []);

  const toggleOpen = useCallback((): void => {
    setPanes((p) => {
      if (anyOpen(p)) return NONE;
      const mobile = typeof window !== 'undefined' && window.innerWidth <= MOBILE_BREAKPOINT_PX;
      return mobile ? clampMobilePanes(lastPanes.current) : lastPanes.current;
    });
  }, []);

  const closeAll = useCallback((): void => {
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
  }, []);

  // Dismiss on outside pointerdown when unpinned.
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
  }, [open, pinned, closeAll]);

  // Contain wheel scrolling inside the open drawer on desktop (mobile relies on overscroll-behavior: contain).
  useEffect(() => {
    if (!open || isMobileViewport) return;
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
  }, [open, isMobileViewport]);

  // Resizable panel height & answer font size persisted in localStorage.
  const [panelH, setPanelH] = useState(0);
  const [resizing, setResizing] = useState(false);
  const [answerFs, setAnswerFs] = useState(15.5);

  useEffect(() => {
    try {
      const h = Number(localStorage.getItem(PANEL_H_STORAGE_KEY));
      if (h >= 220) setPanelH(h);
      const fs = Number(localStorage.getItem(ANSWER_FS_STORAGE_KEY));
      if (fs >= 13 && fs <= 20) setAnswerFs(fs);
    } catch { /* storage blocked */ }
  }, []);
  useEffect(() => {
    try { if (panelH >= 220) localStorage.setItem(PANEL_H_STORAGE_KEY, String(Math.round(panelH))); } catch { /* blocked */ }
  }, [panelH]);
  useEffect(() => {
    try { localStorage.setItem(ANSWER_FS_STORAGE_KEY, String(answerFs)); } catch { /* blocked */ }
  }, [answerFs]);

  const setPanel = useCallback((h: number): void => {
    const max = Math.max(240, window.innerHeight - 40);
    setPanelH(Math.max(220, Math.min(max, h)));
  }, []);
  const onResizeDown = useCallback((e: ReactPointerEvent<HTMLDivElement>): void => {
    dragRef.current = { y: e.clientY, h: panelRef.current?.getBoundingClientRect().height ?? window.innerHeight * 0.72 };
    setResizing(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }, []);
  const onResizeMove = useCallback((e: ReactPointerEvent<HTMLDivElement>): void => {
    const d = dragRef.current;
    if (d) setPanel(d.h + (d.y - e.clientY));
  }, [setPanel]);
  const onResizeUp = useCallback((e: ReactPointerEvent<HTMLDivElement>): void => {
    dragRef.current = null;
    setResizing(false);
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* already gone */ }
  }, []);
  const resetPanel = useCallback((): void => {
    setPanelH(0);
    try { localStorage.removeItem(PANEL_H_STORAGE_KEY); } catch { /* blocked */ }
  }, []);

  const openCols = (shown.past ? 1 : 0) + (shown.chat ? 1 : 0) + (shown.set ? 1 : 0);

  return {
    panes,
    setPanes,
    open,
    shown,
    opening,
    openCols,
    lastPanes,
    lastFocusedRef,
    rootRef,
    panelRef,
    pinned,
    togglePinned,
    togglePane,
    backToChat,
    showChatOnly: backToChat,
    toggleOpen,
    closeAll,
    isMobileViewport,
    vvHeight,
    panelH,
    setPanel,
    resizing,
    answerFs,
    setAnswerFs,
    onResizeDown,
    onResizeMove,
    onResizeUp,
    resetPanel,
  };
}
