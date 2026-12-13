/**
 * Domain facade for the 7m browser hull (delegates to `../runtime/hull.ts`).
 */
import {
  IncrementalHull,
  Tokenizer,
  halfTable,
  looping,
  matmul,
  rmsnormSlice as rmsnorm,
  silu,
  yieldNow,
  type GreedyOpts,
  type Manifest,
  type TensorEntry,
  type TinyModel,
  type TokenizerSpec,
} from "../runtime/hull.ts";

export {
  IncrementalHull as Tiny,
  Tokenizer,
  halfTable,
  looping,
  matmul,
  rmsnorm,
  silu,
  yieldNow,
  type GreedyOpts,
  type Manifest,
  type TensorEntry,
  type TinyModel,
  type TokenizerSpec,
};

/** Load a Tiny/7m bundle from `${baseUrl}manifest.json`, `tokenizer.json`, and `weights.bin`. */
export async function loadTiny(baseUrl: string): Promise<TinyModel> {
  const base = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
  const get = async (name: string) => {
    const r = await fetch(base + name);
    if (!r.ok) throw new Error(`tiny: ${base + name} answered ${r.status}`);
    return r;
  };
  const [manifest, tokSpec] = await Promise.all([
    get("manifest.json").then((r) => r.json() as Promise<Manifest>),
    get("tokenizer.json").then((r) => r.json() as Promise<TokenizerSpec>),
  ]);
  const parts = await Promise.all((manifest.parts ?? ["weights.bin"]).map((n) => get(n).then((r) => r.arrayBuffer())));
  let weights: ArrayBuffer;
  if (parts.length === 1) {
    weights = parts[0];
  } else {
    const all = new Uint8Array(parts.reduce((a, p) => a + p.byteLength, 0));
    let at = 0;
    for (const p of parts) {
      all.set(new Uint8Array(p), at);
      at += p.byteLength;
    }
    weights = all.buffer;
  }
  if ((manifest.config as { mixer: string }).mixer === "attention") {
    const { TinyAttn } = await import("./attn.ts");
    return new TinyAttn(manifest as unknown as import("./attn.ts").AttnManifest, tokSpec, weights);
  }
  return new IncrementalHull(manifest, tokSpec, weights);
}
