/**
 * The 100M flagship's in-browser Q4 bundle, loaded once a page: manifest.json + weights.bin (export_webgpu_q4)
 * and the tokenizer.json the engine's tokeniser_bpe.py uses. One fetch of ~68 MB cached in Browser CacheStorage
 * (`nothingup-flagship-v6`) so repeat visits load offline instantaneously, with automatic WebGPU runtime selection.
 */

import {
  NothingUpGDNCPU,
  createNothingUpGDNRuntime,
  type GDNBundleManifest,
} from '@nothingup/factory-ui/lib/runtime/gdn/gdn_runtime';
import {
  NothingUpGDNF16CPU,
  createNothingUpGDNF16Runtime,
  manifestUsesF16Scales,
  type GDNBundleManifestExt,
  type GDNStateSnapshot,
} from './gdnF16Runtime';
import { ByteBpe, type ByteBpeJson } from './bytebpe';

export const FLAGSHIP_CACHE_NAME = 'nothingup-flagship-v6';

/**
 * Optional zero-egress CDN base URL for the 64.8 MB `weights.bin` (and manifest/tokenizer),
 * e.g. `https://huggingface.co/nothing-up/ned-kelly-100m/resolve/main/webgpu-q4/` or Cloudflare R2.
 * Set `PUBLIC_FLAGSHIP_WEIGHTS_CDN` in Netlify once the embargo lifts so viral traffic never burns
 * Netlify static bandwidth; falls back automatically to same-origin `/models/100m/` if unset or unreachable.
 */
function joinBundleAssetUrl(base: string, filename: string): string {
  const qIdx = base.indexOf('?');
  const pathPart = qIdx >= 0 ? base.slice(0, qIdx) : base;
  const queryPart = qIdx >= 0 ? base.slice(qIdx) : '';
  const normPath = pathPart.endsWith('/') ? pathPart : `${pathPart}/`;
  return `${normPath}${filename}${queryPart}`;
}

function normalizeBundleCacheKey(bundle: string): string {
  const qIdx = bundle.indexOf('?');
  const pathPart = qIdx >= 0 ? bundle.slice(0, qIdx) : bundle;
  return pathPart.endsWith('/') ? pathPart : `${pathPart}/`;
}

function canonicalAssetCacheKey(url: string): string {
  try {
    const base = typeof self !== 'undefined' && 'location' in self && self.location?.href
      ? self.location.href
      : 'https://nothingup.org/';
    const u = new URL(url, base);
    if (u.searchParams.has('__sign')) {
      u.searchParams.delete('__sign');
      return u.href;
    }
    return url;
  } catch {
    return url;
  }
}

function isSameOriginUrl(url: string): boolean {
  try {
    if (typeof self === 'undefined' || !('location' in self) || !self.location?.origin) return false;
    return new URL(url, self.location.href).origin === self.location.origin;
  } catch {
    return false;
  }
}

export function resolveFlagshipAssetUrls(
  base: string,
  filename: string,
  cdnOverride?: string,
  fallbackBases?: readonly string[],
): string[] {
  const out: string[] = [];
  const pushUnique = (u: string) => {
    if (u && !out.includes(u)) out.push(u);
  };
  const primary = joinBundleAssetUrl(base, filename);
  const normKey = normalizeBundleCacheKey(base);
  const rawCdn = (cdnOverride ?? import.meta.env.PUBLIC_FLAGSHIP_WEIGHTS_CDN ?? '').trim();
  if (rawCdn && normKey === '/models/100m/') {
    pushUnique(joinBundleAssetUrl(rawCdn, filename));
  }
  pushUnique(primary);
  if (fallbackBases?.length) {
    for (const fb of fallbackBases) {
      if (fb.trim()) pushUnique(joinBundleAssetUrl(fb.trim(), filename));
    }
  }
  return out;
}

export interface FlagshipStepOptions {
  skipLogits?: boolean;
}

/** Compatible with both legacy `step(tokenId)` and upgraded `step(tokenId, { skipLogits })` runtimes. */
export interface FlagshipRuntime {
  readonly backend: 'webgpu' | 'cpu';
  reset(): void;
  step(tokenId: number, opts?: FlagshipStepOptions): Float32Array | Promise<Float32Array>;
  prefill?: (tokens: number[]) => Float32Array | Promise<Float32Array>;
  snapshot?: () => GDNStateSnapshot;
  restore?: (snap: GDNStateSnapshot) => void;
  destroy?: () => void;
}

export interface FlagshipBundle {
  manifest: GDNBundleManifestExt;
  tok: ByteBpe;
  cpu: NothingUpGDNCPU | NothingUpGDNF16CPU;
  runtime?: FlagshipRuntime;
  backend?: 'webgpu' | 'cpu';
}

export interface FlagshipLoadProgress {
  phase: 'download' | 'init';
  loaded: number;
  total: number;
}

export interface LoadFlagshipOptions {
  preferWebGPU?: boolean;
  onProgress?: (progress: FlagshipLoadProgress) => void;
  fallbackBases?: readonly string[];
}

export interface FlagshipRawAssets {
  manifest: GDNBundleManifestExt;
  tokJson: ByteBpeJson;
  buffer: ArrayBuffer;
}

const loading = new Map<string, Promise<FlagshipBundle>>();
const loaded = new Map<string, FlagshipBundle>();
const progressListeners = new Map<string, Set<(progress: FlagshipLoadProgress) => void>>();

/** The bundle already in memory, if it has been loaded (so the console only says "loading…" the first time). */
export function flagshipLoaded(bundle = '/models/100m/'): FlagshipBundle | undefined {
  return loaded.get(normalizeBundleCacheKey(bundle));
}

/** Read a streaming Response body while reporting downloaded byte progress, reconstructing a fresh Response. */
async function readWithProgress(
  net: Response,
  onProgress: (progress: FlagshipLoadProgress) => void,
): Promise<Response> {
  if (!net.body || typeof net.body.getReader !== 'function') {
    return net;
  }
  const totalHeader = net.headers?.get('content-length');
  const total = totalHeader ? Number(totalHeader) : 0;
  const reader = net.body.getReader();
  const chunks: Uint8Array[] = [];
  let loadedBytes = 0;
  onProgress({ phase: 'download', loaded: 0, total: Number.isFinite(total) && total > 0 ? total : 0 });
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value && value.byteLength > 0) {
      chunks.push(value);
      loadedBytes += value.byteLength;
      onProgress({ phase: 'download', loaded: loadedBytes, total: Number.isFinite(total) && total > 0 ? total : 0 });
    }
  }
  const combined = new Uint8Array(loadedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new Response(combined, {
    status: net.status,
    statusText: net.statusText,
    headers: net.headers,
  });
}

/** Fetch a bundle asset through Browser CacheStorage (`nothingup-flagship-v6`), falling back cleanly when unavailable. */
export async function cachedFetch(
  url: string,
  onProgress?: (progress: FlagshipLoadProgress) => void,
): Promise<Response> {
  const cacheKey = canonicalAssetCacheKey(url);
  const fetchInit: RequestInit | undefined = isSameOriginUrl(url) ? { credentials: 'include' } : undefined;
  if (typeof caches !== 'undefined' && caches && typeof caches.open === 'function') {
    try {
      const cache = await caches.open(FLAGSHIP_CACHE_NAME);
      const hit = (await cache.match(cacheKey)) ?? (cacheKey !== url ? await cache.match(url) : undefined);
      if (hit && hit.ok) return hit;
      const raw = await fetch(url, fetchInit);
      if (!raw.ok) throw new Error(`100m: ${url} answered ${raw.status}`);
      const net = onProgress ? await readWithProgress(raw, onProgress) : raw;
      try {
        await cache.put(cacheKey, net.clone());
      } catch {
        // Storage quota exceeded or private mode write rejection: return the network response anyway
      }
      return net;
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('100m: ')) throw err;
      // CacheStorage API threw (e.g., insecure origin or private mode): fall back to direct fetch
    }
  }
  const raw = await fetch(url, fetchInit);
  if (!raw.ok) throw new Error(`100m: ${url} answered ${raw.status}`);
  return onProgress ? readWithProgress(raw, onProgress) : raw;
}

/** Fetch the first reachable candidate URL (CDN/HF first, then fallback), cached in CacheStorage. */
export async function cachedFetchWithFallback(
  urls: readonly string[],
  onProgress?: (progress: FlagshipLoadProgress) => void,
): Promise<Response> {
  if (!urls.length) throw new Error('100m: no asset URLs provided');
  if (typeof caches !== 'undefined' && caches && typeof caches.open === 'function') {
    try {
      const cache = await caches.open(FLAGSHIP_CACHE_NAME);
      for (const candidate of urls) {
        const key = canonicalAssetCacheKey(candidate);
        const hit = (await cache.match(key)) ?? (key !== candidate ? await cache.match(candidate) : undefined);
        if (hit && hit.ok) return hit;
      }
    } catch {
      // ignore CacheStorage read errors and proceed to network
    }
  }
  let lastErr: unknown;
  for (let i = 0; i < urls.length; i += 1) {
    try {
      return await cachedFetch(urls[i]!, onProgress);
    } catch (err) {
      lastErr = err;
      if (i < urls.length - 1) {
        console.warn(`[flagship] ${urls[i]} unavailable; falling back to ${urls[i + 1]}`, err);
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

/** Download raw manifest, tokenizer JSON, and Q4 weights ArrayBuffer with fallback & CacheStorage. */
export async function fetchFlagshipRawAssets(
  bundle = '/models/100m/',
  opts?: LoadFlagshipOptions,
): Promise<FlagshipRawAssets> {
  const [manifest, tokJson, buffer] = await Promise.all([
    cachedFetchWithFallback(
      resolveFlagshipAssetUrls(bundle, 'manifest.json', undefined, opts?.fallbackBases),
    ).then((r) => r.json() as Promise<GDNBundleManifestExt>),
    cachedFetchWithFallback(
      resolveFlagshipAssetUrls(bundle, 'tokenizer.json', undefined, opts?.fallbackBases),
    ).then((r) => r.json() as Promise<ByteBpeJson>),
    cachedFetchWithFallback(
      resolveFlagshipAssetUrls(bundle, 'weights.bin', undefined, opts?.fallbackBases),
      opts?.onProgress,
    ).then((r) => r.arrayBuffer()),
  ]);
  return { manifest, tokJson, buffer };
}

/** Initialise WebGPU/CPU runtime from pre-fetched raw assets (used by main-thread-to-worker transfer). */
export async function initFlagshipFromRaw(
  bundle: string,
  raw: FlagshipRawAssets,
  opts?: LoadFlagshipOptions,
): Promise<FlagshipBundle> {
  const baseKey = normalizeBundleCacheKey(bundle);
  opts?.onProgress?.({ phase: 'init', loaded: 0, total: 1 });
  const useF16 = manifestUsesF16Scales(raw.manifest);
  const cpu: NothingUpGDNCPU | NothingUpGDNF16CPU = useF16
    ? new NothingUpGDNF16CPU(raw.manifest, raw.buffer)
    : new NothingUpGDNCPU(raw.manifest as GDNBundleManifest, raw.buffer);
  let runtime: FlagshipRuntime | undefined;
  let backend: 'webgpu' | 'cpu' = 'cpu';
  if (opts?.preferWebGPU ?? true) {
    try {
      const rt = useF16
        ? await createNothingUpGDNF16Runtime(raw.manifest, raw.buffer, { preferWebGPU: true })
        : await createNothingUpGDNRuntime(raw.manifest as GDNBundleManifest, raw.buffer, { preferWebGPU: true });
      if (rt.backend === 'webgpu') {
        runtime = rt as unknown as FlagshipRuntime;
        backend = 'webgpu';
      } else {
        rt.destroy();
      }
    } catch (err) {
      console.warn('[flagship] WebGPU runtime creation failed; falling back to CPU:', err);
    }
  }
  const cpuFallback: FlagshipRuntime = {
    backend: 'cpu',
    reset: () => cpu.reset(),
    step: (tokenId: number, stepOpts?: FlagshipStepOptions) =>
      (cpu.step as (t: number, o?: FlagshipStepOptions) => Float32Array)(tokenId, stepOpts),
    ...(cpu instanceof NothingUpGDNF16CPU
      ? {
          snapshot: () => cpu.snapshot(),
          restore: (snap: GDNStateSnapshot) => cpu.restore(snap),
        }
      : {}),
  };
  const fb: FlagshipBundle = {
    manifest: raw.manifest,
    tok: new ByteBpe(raw.tokJson),
    cpu,
    runtime: runtime ?? cpuFallback,
    backend,
  };
  loaded.set(baseKey, fb);
  opts?.onProgress?.({ phase: 'init', loaded: 1, total: 1 });
  return fb;
}

/** Load `/models/100m/` (or any bundle base URL) once; concurrent callers share the one download. */
export function loadFlagshipOnce(bundle = '/models/100m/', opts?: LoadFlagshipOptions): Promise<FlagshipBundle> {
  const baseKey = normalizeBundleCacheKey(bundle);
  const already = loaded.get(baseKey);
  if (already) return Promise.resolve(already);

  if (opts?.onProgress) {
    let set = progressListeners.get(baseKey);
    if (!set) {
      set = new Set();
      progressListeners.set(baseKey, set);
    }
    set.add(opts.onProgress);
  }

  let p = loading.get(baseKey);
  if (p) return p;

  const emitProgress = (progress: FlagshipLoadProgress): void => {
    const set = progressListeners.get(baseKey);
    if (!set) return;
    for (const fn of set) {
      try { fn(progress); } catch { /* listener error should not fail load */ }
    }
  };

  p = fetchFlagshipRawAssets(bundle, { ...opts, onProgress: emitProgress }).then((raw) =>
    initFlagshipFromRaw(bundle, raw, { preferWebGPU: opts?.preferWebGPU, onProgress: emitProgress }),
  );
  p.catch(() => loading.delete(baseKey)).finally(() => {
    progressListeners.delete(baseKey);
  });
  loading.set(baseKey, p);
  return p;
}
