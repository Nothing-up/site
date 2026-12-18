/**
 * The 100M flagship's in-browser Q4 bundle, loaded once a page: manifest.json + weights.bin (export_webgpu_q4)
 * and the tokenizer.json the engine's tokeniser_bpe.py uses. One fetch of ~65 MB per visit, then every ask runs here.
 */

import { NothingUpGDNCPU, type GDNBundleManifest } from '@nothingup/factory-ui/lib/nedkelly/gpu/gdn_runtime';
import { ByteBpe, type ByteBpeJson } from './bytebpe';

export interface FlagshipBundle {
  manifest: GDNBundleManifest;
  tok: ByteBpe;
  cpu: NothingUpGDNCPU;
}

const loading = new Map<string, Promise<FlagshipBundle>>();
const loaded = new Map<string, FlagshipBundle>();

/** The bundle already in memory, if it has been loaded (so the console only says "loading…" the first time). */
export function flagshipLoaded(bundle = '/models/100m/'): FlagshipBundle | undefined {
  return loaded.get(bundle.endsWith('/') ? bundle : `${bundle}/`);
}

async function get(url: string): Promise<Response> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`100m: ${url} answered ${r.status}`);
  return r;
}

/** Load `/models/100m/` (or any bundle base URL) once; concurrent callers share the one download. */
export function loadFlagshipOnce(bundle = '/models/100m/'): Promise<FlagshipBundle> {
  const base = bundle.endsWith('/') ? bundle : `${bundle}/`;
  let p = loading.get(base);
  if (p) return p;
  p = Promise.all([
    get(`${base}manifest.json`).then((r) => r.json() as Promise<GDNBundleManifest>),
    get(`${base}tokenizer.json`).then((r) => r.json() as Promise<ByteBpeJson>),
    get(`${base}weights.bin`).then((r) => r.arrayBuffer()),
  ]).then(([manifest, tokJson, buffer]) => {
    const fb: FlagshipBundle = {
      manifest,
      tok: new ByteBpe(tokJson),
      cpu: new NothingUpGDNCPU(manifest, buffer),
    };
    loaded.set(base, fb);
    return fb;
  });
  p.catch(() => loading.delete(base));
  loading.set(base, p);
  return p;
}
