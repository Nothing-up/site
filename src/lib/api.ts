// Local copy of @nothingup/web-core/lib/api with build-time HAS_SNAPSHOTS gating so
// production builds without public/snapshot never fire speculative /snapshot/*.json 404s.

import { PUBLIC_EDITION } from './edition';
import { snapshotFile, snapshotRead, type SnapshotCopy } from './snapshot';

const HAS_SNAPSHOTS = Boolean(import.meta.env.HAS_SNAPSHOTS);

const CONTENT = new Set<string>([
  'library',
]);

export interface DesktopBridge {
  apiBase?: string;
  token?: string;
  platform?: string;
}

export function desktopBridge(): DesktopBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    __NOTHINGUP_DESKTOP__?: DesktopBridge;
    __THORP_DESKTOP__?: DesktopBridge;
  };
  return w.__NOTHINGUP_DESKTOP__ ?? w.__THORP_DESKTOP__ ?? null;
}

export function desktopAuthHeaders(): Record<string, string> {
  const token = desktopBridge()?.token;
  return token ? { 'X-NothingUp-Token': token } : {};
}

export const publicUrl = (url: string): string => {
  const name = url.startsWith('/api/') ? url.slice(5) : '';
  if (CONTENT.has(name)) return `/data/${name}.json`;
  const bridge = desktopBridge();
  if (bridge?.apiBase && url.startsWith('/api/')) {
    return `${bridge.apiBase.replace(/\/+$/, '')}${url}`;
  }
  return url;
};

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(message: string, status: number, data: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

const NO_ANSWER = PUBLIC_EDITION
  ? 'the live readings did not answer; try again in a minute'
  : 'no answer from the API — the dashboard needs `thorp dash` running on :8787';

export function parseJson<T>(text: string, status: number): T {
  if (!text) throw new ApiError(NO_ANSWER, status);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError(`the API answered ${status} with something that is not JSON`, status);
  }
}

export interface CacheNote {
  asOf: Date | null;
  error: string | null;
  computing: boolean;
}

export function cacheNote(res: Response): CacheNote | null {
  const asOf = res.headers.get('x-thorp-as-of');
  const error = res.headers.get('x-thorp-cache-error');
  const computing = res.headers.get('x-thorp-computing') === '1';
  if (!asOf && !error && !computing) return null;
  const when = asOf ? new Date(asOf) : null;
  return { asOf: when && !Number.isNaN(when.getTime()) ? when : null, error, computing };
}

interface Options {
  signal?: AbortSignal;
  credentials?: RequestCredentials;
  cache?: RequestCache;
  allowEmpty?: boolean;
  headers?: Record<string, string>;
}

export const API_DOWN_EVENT = 'thorp:api-down';
export interface ApiDown { url: string; asOf: string | null; at: number }

const reportDown = (url: string, asOf: string | null): void => {
  if (typeof window === 'undefined') return;
  const detail: ApiDown = { url, asOf, at: Date.now() };
  (window as unknown as { __thorpApiDown?: ApiDown }).__thorpApiDown = detail;
  window.dispatchEvent(new CustomEvent<ApiDown>(API_DOWN_EVENT, { detail }));
};

const isJson = (text: string): boolean => {
  try { JSON.parse(text); return true; } catch { return false; }
};

export async function fromSnapshot(url: string, why: string | null, signal?: AbortSignal): Promise<{ text: string; status: number; cache: CacheNote | null } | null> {
  if (!HAS_SNAPSHOTS) return null;
  const name = snapshotRead(url);
  if (!name) return null;
  try {
    const r = await fetch(`/snapshot/${snapshotFile(name)}`, { signal });
    if (!r.ok) return null;
    const copy = (await r.json()) as SnapshotCopy;
    if (!copy || copy.body === undefined) return null;
    const when = copy.as_of ? new Date(copy.as_of) : null;
    return {
      text: JSON.stringify(copy.body),
      status: 200,
      cache: { asOf: when && !Number.isNaN(when.getTime()) ? when : null, error: why, computing: false },
    };
  } catch {
    return null;
  }
}

async function executeRequest(
  method: 'GET' | 'POST',
  url: string,
  init: RequestInit,
  opt: Options,
): Promise<{ text: string; status: number; cache: CacheNote | null }> {
  const live = publicUrl(url);
  const isApi = live.startsWith('/api/') || /^https?:\/\/[^/]+\/api\//.test(live);
  let res: Response;
  try {
    res = await fetch(live, init);
  } catch (e) {
    if ((e as Error)?.name === 'AbortError' || !isApi) throw e;
    const copy = method === 'GET' ? await fromSnapshot(url, 'the live readings could not be reached', opt.signal) : null;
    reportDown(url, copy?.cache?.asOf?.toISOString() ?? null);
    if (copy) return copy;
    throw e;
  }
  const text = await res.text();
  const unreachable = isApi && (res.status === 502 || res.status === 504 || (res.ok && !text) || ((res.status >= 500 || res.status === 404) && !isJson(text)));
  if (isApi && method === 'GET' && (unreachable || res.status >= 500)) {
    const copy = await fromSnapshot(url, unreachable ? 'the live readings could not be reached' : `the live reading failed (${res.status})`, opt.signal);
    if (unreachable) reportDown(url, copy?.cache?.asOf?.toISOString() ?? null);
    if (copy) return copy;
  } else if (unreachable) {
    reportDown(url, null);
  }
  if (!res.ok) {
    let data: unknown = null;
    try { data = text ? JSON.parse(text) : null; } catch { /* not JSON: the status line will do */ }
    const errMsg = data && typeof data === 'object' && 'error' in data && typeof (data as { error?: unknown }).error === 'string'
      ? (data as { error: string }).error
      : '';
    throw new ApiError(errMsg || `${res.status} ${res.statusText}`, res.status, data);
  }
  return { text, status: res.status, cache: cacheNote(res) };
}

async function requestText(method: 'GET' | 'POST', url: string, body: unknown, opt: Options): Promise<{ text: string; status: number; cache: CacheNote | null }> {
  const headers: Record<string, string> = { ...desktopAuthHeaders(), ...opt.headers };
  const init: RequestInit = { method, headers, signal: opt.signal, credentials: opt.credentials, cache: opt.cache };
  if (method === 'POST') {
    headers['content-type'] = 'application/json';
    init.body = JSON.stringify(body === undefined ? {} : body);
  }
  return executeRequest(method, url, init, opt);
}

export async function multipartPost<T = unknown>(
  url: string,
  formData: FormData,
  opt: Omit<Options, 'headers'> & { headers?: Record<string, string> } = {},
): Promise<T> {
  const headers: Record<string, string> = { ...desktopAuthHeaders() };
  if (opt.headers) {
    for (const [k, v] of Object.entries(opt.headers)) {
      if (k.toLowerCase() !== 'content-type') headers[k] = v;
    }
  }
  const init: RequestInit = {
    method: 'POST',
    headers,
    body: formData,
    signal: opt.signal,
    credentials: opt.credentials,
    cache: opt.cache,
  };
  const { text, status } = await executeRequest('POST', url, init, opt);
  if (!text && opt.allowEmpty) return null as T;
  return parseJson<T>(text, status);
}

async function request<T>(method: 'GET' | 'POST', url: string, body: unknown, opt: Options): Promise<T> {
  const { text, status } = await requestText(method, url, body, opt);
  if (!text && opt.allowEmpty) return null as T;
  return parseJson<T>(text, status);
}

export const api = {
  get: <T = unknown>(url: string, opt: Options = {}): Promise<T> => request<T>('GET', url, undefined, opt),
  post: <T = unknown>(url: string, body?: unknown, opt: Options = {}): Promise<T> => request<T>('POST', url, body, opt),
  postForm: <T = unknown>(url: string, formData: FormData, opt: Options = {}): Promise<T> => multipartPost<T>(url, formData, opt),
  text: (url: string, opt: Options = {}): Promise<{ text: string; status: number; cache: CacheNote | null }> => requestText('GET', url, undefined, opt),
};
