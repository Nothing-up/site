// Local copy of @nothingup/web-core/lib/useApi with build-time HAS_SNAPSHOTS gating so
// production builds without public/snapshot never fire speculative /snapshot/*.json 404s.

import { useEffect, useState } from 'react';
import { api, fromSnapshot, parseJson, type CacheNote } from './api';
import { PUBLIC_EDITION } from './edition';
import { snapshotRead } from './snapshot';

const HAS_SNAPSHOTS = Boolean(import.meta.env.HAS_SNAPSHOTS);

export const PUBLIC_POLL_FLOOR_MS = 300_000;

export const pollEvery = (everyMs: number, isPublic: boolean = PUBLIC_EDITION): number =>
  everyMs > 0 && isPublic ? Math.max(everyMs, PUBLIC_POLL_FLOOR_MS) : everyMs;

export { publicUrl } from './api';

export const routePath = (): string => (location.hash && location.hash.startsWith('#/') ? location.hash.slice(1) : location.pathname);

export function useRoute(): string {
  const [route, setRoute] = useState('/');
  useEffect(() => {
    setRoute(routePath());
  }, []);
  return route;
}

export interface ApiState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  cache: CacheNote | null;
  stale: boolean;
}

const memo = new Map<string, { text: string; at: number }>();
const KEEP_KEY = 'nu.api:';
const KEEP_MAX = 400_000;
const NEVER_KEEP = /^\/api\/(login|logout|auth|passkey|me)\b/;

function recall(url: string): { text: string; at: number } | null {
  if (NEVER_KEEP.test(url)) return null;
  const hit = memo.get(url);
  if (hit) return hit;
  if (!PUBLIC_EDITION) return null;
  try {
    const raw = localStorage.getItem(KEEP_KEY + url);
    if (!raw) return null;
    const kept = JSON.parse(raw) as { text?: unknown; at?: unknown };
    if (typeof kept.text !== 'string' || typeof kept.at !== 'number') return null;
    const got = { text: kept.text, at: kept.at };
    memo.set(url, got);
    return got;
  } catch {
    return null;
  }
}

function keep(url: string, text: string): void {
  if (NEVER_KEEP.test(url) || text.length > 2_000_000) return;
  const got = { text, at: Date.now() };
  memo.set(url, got);
  if (!PUBLIC_EDITION || text.length > KEEP_MAX) return;
  try { localStorage.setItem(KEEP_KEY + url, JSON.stringify(got)); } catch { /* full, private window or blocked: memory only */ }
}

const HEAD_START_MS = 900;

export async function readJson<T>(res: Response): Promise<T> {
  return parseJson<T>(await res.text(), res.status);
}

const sameNote = (a: CacheNote | null, b: CacheNote | null): boolean =>
  a === b || (!!a && !!b && a.error === b.error && a.computing === b.computing && a.asOf?.getTime() === b.asOf?.getTime());

const inflight = new Map<string, Promise<{ text: string; status: number; cache: CacheNote | null }>>();

function fetchTextDeduped(url: string, signal: AbortSignal): Promise<{ text: string; status: number; cache: CacheNote | null }> {
  let shared = inflight.get(url);
  if (!shared) {
    shared = api.text(url).finally(() => { inflight.delete(url); });
    inflight.set(url, shared);
  }
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException('Aborted', 'AbortError')); return; }
    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
    signal.addEventListener('abort', onAbort, { once: true });
    shared!.then(
      (res) => { signal.removeEventListener('abort', onAbort); resolve(res); },
      (err) => { signal.removeEventListener('abort', onAbort); reject(err); },
    );
  });
}

export function useApi<T>(url: string | null, askedEveryMs = 5000, enabled = true): ApiState<T> {
  const everyMs = pollEvery(askedEveryMs);
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cache, setCache] = useState<CacheNote | null>(null);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    if (!enabled || !url) {
      setLoading(false);
      setStale(false);
      return;
    }
    setError(null);
    let live = true;
    let gotLive = false;
    let timer: number | undefined;
    let headStart: number | undefined;
    let paused = false;
    const ctl = new AbortController();
    let lastText: string | null = null;
    const kept = recall(url);
    let shown: T | null = null;
    if (kept) {
      try { shown = parseJson<T>(kept.text, 200); } catch { shown = null; }
    }
    if (shown !== null) {
      lastText = everyMs > 0 ? kept!.text : null;
      setData(shown);
      setCache({ asOf: new Date(kept!.at), error: null, computing: false });
      setStale(true);
      setLoading(false);
    } else {
      setData(null);
      setCache(null);
      setStale(false);
      setLoading(true);
      if (HAS_SNAPSHOTS && snapshotRead(url)) {
        headStart = window.setTimeout(() => {
          void fromSnapshot(url, null, ctl.signal).then((copy) => {
            if (!live || gotLive || !copy) return;
            try {
              setData(parseJson<T>(copy.text, copy.status));
              setCache(copy.cache);
              setStale(true);
              setLoading(false);
            } catch { /* a bad copy: keep waiting for the live answer */ }
          });
        }, HEAD_START_MS);
      }
    }
    const next = () => {
      if (!live) return;
      if (document.hidden) { paused = true; return; }
      void load();
    };
    const load = async () => {
      try {
        const { text, status, cache: note } = await fetchTextDeduped(url, ctl.signal);
        const unchanged = lastText !== null && text === lastText;
        const json = unchanged ? null : parseJson<T>(text, status);
        if (!live) return;
        gotLive = true;
        if (headStart) { window.clearTimeout(headStart); headStart = undefined; }
        if (!unchanged) {
          lastText = everyMs > 0 && text.length <= 2_000_000 ? text : null;
          setData(json as T);
        }
        if (!note?.error && !note?.computing) keep(url, text);
        setError(null);
        setStale(false);
        setCache((prev) => (sameNote(prev, note) ? prev : note));
      } catch (e) {
        if (live && (e as Error)?.name !== 'AbortError') setError(String((e as Error)?.message ?? e));
      } finally {
        if (live) {
          setLoading(false);
          if (everyMs > 0) timer = window.setTimeout(next, everyMs);
        }
      }
    };
    const onVisible = () => {
      if (!live || document.hidden || !paused) return;
      paused = false;
      void load();
    };
    document.addEventListener('visibilitychange', onVisible);
    load();
    return () => {
      live = false;
      ctl.abort();
      document.removeEventListener('visibilitychange', onVisible);
      if (timer) window.clearTimeout(timer);
      if (headStart) window.clearTimeout(headStart);
    };
  }, [url, everyMs, enabled]);

  return { data, error, loading, cache, stale };
}

export const sectionProps = (id: string) => ({ className: 'section active', id });
