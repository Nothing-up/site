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
export function resolveFlagshipAssetUrls(
  base: string,
  filename: string,
  cdnOverride?: string,
): string[] {
  const normBase = base.endsWith('/') ? base : `${base}/`;
  const primary = `${normBase}${filename}`;
  const rawCdn = (cdnOverride ?? import.meta.env.PUBLIC_FLAGSHIP_WEIGHTS_CDN ?? '').trim();
  if (!rawCdn || normBase !== '/models/100m/') {
    return [primary];
  }
  const normCdn = rawCdn.endsWith('/') ? rawCdn : `${rawCdn}/`;
  const remote = `${normCdn}${filename}`;
  return remote === primary ? [primary] : [remote, primary];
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
}

const loading = new Map<string, Promise<FlagshipBundle>>();
const loaded = new Map<string, FlagshipBundle>();
const progressListeners = new Map<string, Set<(progress: FlagshipLoadProgress) => void>>();

/** The bundle already in memory, if it has been loaded (so the console only says "loading…" the first time). */
export function flagshipLoaded(bundle = '/models/100m/'): FlagshipBundle | undefined {
  return loaded.get(bundle.endsWith('/') ? bundle : `${bundle}/`);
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
  if (typeof caches !== 'undefined' && caches && typeof caches.open === 'function') {
    try {
      const cache = await caches.open(FLAGSHIP_CACHE_NAME);
      const hit = await cache.match(url);
      if (hit && hit.ok) return hit;
      const raw = await fetch(url);
      if (!raw.ok) throw new Error(`100m: ${url} answered ${raw.status}`);
      const net = onProgress ? await readWithProgress(raw, onProgress) : raw;
      try {
        await cache.put(url, net.clone());
      } catch {
        // Storage quota exceeded or private mode write rejection: return the network response anyway
      }
      return net;
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('100m: ')) throw err;
      // CacheStorage API threw (e.g., insecure origin or private mode): fall back to direct fetch
    }
  }
  const raw = await fetch(url);
  if (!raw.ok) throw new Error(`100m: ${url} answered ${raw.status}`);
  return onProgress ? readWithProgress(raw, onProgress) : raw;
}

/** Fetch the first reachable candidate URL (CDN/HF first, then same-origin fallback), cached in CacheStorage. */
export async function cachedFetchWithFallback(
  urls: readonly string[],
  onProgress?: (progress: FlagshipLoadProgress) => void,
): Promise<Response> {
  if (!urls.length) throw new Error('100m: no asset URLs provided');
  if (typeof caches !== 'undefined' && caches && typeof caches.open === 'function') {
    try {
      const cache = await caches.open(FLAGSHIP_CACHE_NAME);
      for (const candidate of urls) {
        const hit = await cache.match(candidate);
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

/** Load `/models/100m/` (or any bundle base URL) once; concurrent callers share the one download. */
export function loadFlagshipOnce(bundle = '/models/100m/', opts?: LoadFlagshipOptions): Promise<FlagshipBundle> {
  const base = bundle.endsWith('/') ? bundle : `${bundle}/`;
  const already = loaded.get(base);
  if (already) return Promise.resolve(already);

  if (opts?.onProgress) {
    let set = progressListeners.get(base);
    if (!set) {
      set = new Set();
      progressListeners.set(base, set);
    }
    set.add(opts.onProgress);
  }

  let p = loading.get(base);
  if (p) return p;

  const emitProgress = (progress: FlagshipLoadProgress): void => {
    const set = progressListeners.get(base);
    if (!set) return;
    for (const fn of set) {
      try { fn(progress); } catch { /* listener error should not fail load */ }
    }
  };

  p = Promise.all([
    cachedFetchWithFallback(resolveFlagshipAssetUrls(base, 'manifest.json')).then(
      (r) => r.json() as Promise<GDNBundleManifestExt>,
    ),
    cachedFetchWithFallback(resolveFlagshipAssetUrls(base, 'tokenizer.json')).then(
      (r) => r.json() as Promise<ByteBpeJson>,
    ),
    cachedFetchWithFallback(resolveFlagshipAssetUrls(base, 'weights.bin'), emitProgress).then(
      (r) => r.arrayBuffer(),
    ),
  ]).then(async ([manifest, tokJson, buffer]) => {
    emitProgress({ phase: 'init', loaded: 0, total: 1 });
    const useF16 = manifestUsesF16Scales(manifest);
    const cpu: NothingUpGDNCPU | NothingUpGDNF16CPU = useF16
      ? new NothingUpGDNF16CPU(manifest, buffer)
      : new NothingUpGDNCPU(manifest as GDNBundleManifest, buffer);
    let runtime: FlagshipRuntime | undefined;
    let backend: 'webgpu' | 'cpu' = 'cpu';
    if (opts?.preferWebGPU ?? true) {
      try {
        const rt = useF16
          ? await createNothingUpGDNF16Runtime(manifest, buffer, { preferWebGPU: true })
          : await createNothingUpGDNRuntime(manifest as GDNBundleManifest, buffer, { preferWebGPU: true });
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
      manifest,
      tok: new ByteBpe(tokJson),
      cpu,
      runtime: runtime ?? cpuFallback,
      backend,
    };
    loaded.set(base, fb);
    emitProgress({ phase: 'init', loaded: 1, total: 1 });
    return fb;
  });
  p.catch(() => loading.delete(base)).finally(() => {
    progressListeners.delete(base);
  });
  loading.set(base, p);
  return p;
}
