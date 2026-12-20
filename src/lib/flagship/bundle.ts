/**
 * The 100M flagship's in-browser Q4 bundle, loaded once a page: manifest.json + weights.bin (export_webgpu_q4)
 * and the tokenizer.json the engine's tokeniser_bpe.py uses. One fetch of ~65 MB cached in Browser CacheStorage
 * (`nothingup-flagship-v1`) so repeat visits load offline instantaneously, with automatic WebGPU runtime selection.
 */

import {
  NothingUpGDNCPU,
  createNothingUpGDNRuntime,
  type GDNBundleManifest,
} from '@nothingup/factory-ui/lib/nedkelly/gpu/gdn_runtime';
import { ByteBpe, type ByteBpeJson } from './bytebpe';

export const FLAGSHIP_CACHE_NAME = 'nothingup-flagship-v1';

export interface FlagshipStepOptions {
  skipLogits?: boolean;
}

/** Compatible with both legacy `step(tokenId)` and upgraded `step(tokenId, { skipLogits })` runtimes. */
export interface FlagshipRuntime {
  readonly backend: 'webgpu' | 'cpu';
  reset(): void;
  step(tokenId: number, opts?: FlagshipStepOptions): Float32Array | Promise<Float32Array>;
  prefill?: (tokens: number[]) => Float32Array | Promise<Float32Array>;
  destroy?: () => void;
}

export interface FlagshipBundle {
  manifest: GDNBundleManifest;
  tok: ByteBpe;
  cpu: NothingUpGDNCPU;
  runtime?: FlagshipRuntime;
  backend?: 'webgpu' | 'cpu';
}

export interface LoadFlagshipOptions {
  preferWebGPU?: boolean;
}

const loading = new Map<string, Promise<FlagshipBundle>>();
const loaded = new Map<string, FlagshipBundle>();

/** The bundle already in memory, if it has been loaded (so the console only says "loading…" the first time). */
export function flagshipLoaded(bundle = '/models/100m/'): FlagshipBundle | undefined {
  return loaded.get(bundle.endsWith('/') ? bundle : `${bundle}/`);
}

/** Fetch a bundle asset through Browser CacheStorage (`nothingup-flagship-v1`), falling back cleanly when unavailable. */
export async function cachedFetch(url: string): Promise<Response> {
  if (typeof caches !== 'undefined' && caches && typeof caches.open === 'function') {
    try {
      const cache = await caches.open(FLAGSHIP_CACHE_NAME);
      const hit = await cache.match(url);
      if (hit && hit.ok) return hit;
      const net = await fetch(url);
      if (!net.ok) throw new Error(`100m: ${url} answered ${net.status}`);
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
  const r = await fetch(url);
  if (!r.ok) throw new Error(`100m: ${url} answered ${r.status}`);
  return r;
}

/** Load `/models/100m/` (or any bundle base URL) once; concurrent callers share the one download. */
export function loadFlagshipOnce(bundle = '/models/100m/', opts?: LoadFlagshipOptions): Promise<FlagshipBundle> {
  const base = bundle.endsWith('/') ? bundle : `${bundle}/`;
  let p = loading.get(base);
  if (p) return p;
  p = Promise.all([
    cachedFetch(`${base}manifest.json`).then((r) => r.json() as Promise<GDNBundleManifest>),
    cachedFetch(`${base}tokenizer.json`).then((r) => r.json() as Promise<ByteBpeJson>),
    cachedFetch(`${base}weights.bin`).then((r) => r.arrayBuffer()),
  ]).then(async ([manifest, tokJson, buffer]) => {
    const cpu = new NothingUpGDNCPU(manifest, buffer);
    let runtime: FlagshipRuntime | undefined;
    let backend: 'webgpu' | 'cpu' = 'cpu';
    if (opts?.preferWebGPU ?? true) {
      try {
        const rt = await createNothingUpGDNRuntime(manifest, buffer, { preferWebGPU: true });
        if (rt.backend === 'webgpu') {
          runtime = rt as unknown as FlagshipRuntime;
          backend = 'webgpu';
        } else {
          rt.destroy();
        }
      } catch {
        // Keep CPU fallback transparently
      }
    }
    const fb: FlagshipBundle = {
      manifest,
      tok: new ByteBpe(tokJson),
      cpu,
      runtime: runtime ?? {
        backend: 'cpu',
        reset: () => cpu.reset(),
        step: (tokenId: number, stepOpts?: FlagshipStepOptions) =>
          (cpu.step as (t: number, o?: FlagshipStepOptions) => Float32Array)(tokenId, stepOpts),
      },
      backend,
    };
    loaded.set(base, fb);
    return fb;
  });
  p.catch(() => loading.delete(base));
  loading.set(base, p);
  return p;
}
