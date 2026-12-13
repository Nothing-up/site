/**
 * The Edith Cowan 70m in the browser (28 November): the attention-only hull of a torch voyage, in plain TypeScript.
 * loadTiny (model.ts) builds this class when the bundle's manifest says `mixer: "attention"`; the tokeniser, the
 * greedy loop and the loop cut are model.ts's own.
 *
 * The model is gpt_torch_ext.GPTExt for one layout (backend/scripts/export_browser_model.py attn_config_of refuses any
 * other): a tied embedding table; per layer a pre-RMSNorm, then attention with grouped KV heads (query head h reads KV
 * head h / (heads / kv_heads), torch's repeat_interleave), QK-norm per head, rotary on the halves, the value residual
 * (every layer after the first mixes its values with the first layer's own: v = vmix v + (1 - vmix) v1, and caches the
 * mixed ones) and the softplus output gate (y times log2(1 + 2^g), g = gate_proj of the normed input, per channel);
 * then a pre-RMSNorm SwiGLU; a final RMSNorm and the table as the output layer. The MTP heads are not exported.
 *
 * The matrices arrive as int8 rows with a float32 scale per row (`q8`, half float16's bytes: 70 MB for 70M
 * parameters) and stay int8 in memory; a matmul multiplies in int8 and scales each output once. Attention keeps
 * its keys and values, so a new piece costs one step, and a call whose ids part from the last call's anywhere
 * rewinds to the shared prefix for free (there is no recurrent state to restore).
 */

import {
  type GreedyOpts,
  type Manifest,
  type TensorEntry,
  type TinyModel,
  type TokenizerSpec,
  Tokenizer,
  halfTable,
  looping,
  matmul,
  rmsnorm,
  silu,
  yieldNow,
} from "./model.ts";

export interface AttnManifest extends Omit<Manifest, "config"> {
  config: {
    mixer: "attention";
    layers: number;
    width: number;
    heads: number;
    kv_heads: number;
    head_dim: number;
    vocab: number;
    context: number;
    ffn_hidden: number;
    rope_base: number;
    rope_dims: number;
    qk_norm: boolean;
    value_residual: boolean;
    attn_gate: string;
    norm_eps: number;
    tied: boolean;
  };
}

/** A matrix (m rows of n): float32, or int8 rows with one float32 scale per row. */
interface Mat {
  m: number;
  n: number;
  f: Float32Array | null;
  q: Int8Array | null;
  s: Float32Array | null;
}

/** out[t, o] = scale[o] * sum_i x[t, i] q[o, i] */
function matmulQ8(out: Float32Array, x: Float32Array, T: number, n: number, q: Int8Array, s: Float32Array, m: number): void {
  let o = 0;
  for (; o + 1 < m; o += 2) {
    const a = o * n;
    const b = a + n;
    const sa = s[o];
    const sb = s[o + 1];
    for (let t = 0; t < T; t++) {
      const xo = t * n;
      let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
      for (let i = 0; i < n; i += 2) {
        const x0 = x[xo + i];
        const x1 = x[xo + i + 1];
        s0 += q[a + i] * x0;
        s1 += q[a + i + 1] * x1;
        s2 += q[b + i] * x0;
        s3 += q[b + i + 1] * x1;
      }
      out[t * m + o] = (s0 + s1) * sa;
      out[t * m + o + 1] = (s2 + s3) * sb;
    }
  }
  for (; o < m; o++) {
    const a = o * n;
    for (let t = 0; t < T; t++) {
      const xo = t * n;
      let acc = 0;
      for (let i = 0; i < n; i++) acc += q[a + i] * x[xo + i];
      out[t * m + o] = acc * s[o];
    }
  }
}

function mm(out: Float32Array, x: Float32Array, T: number, w: Mat): void {
  if (w.q && w.s) matmulQ8(out, x, T, w.n, w.q, w.s, w.m);
  else matmul(out, x, T, w.n, w.f!, w.m);
}

const LN2 = Math.LN2;
/** gpt_torch_ext.softplus_gate: log2(1 + 2^x), 1 at x = 0 */
const softplus2 = (v: number) => {
  const z = v * LN2;
  return z > 30 ? v : Math.log1p(Math.exp(z)) / LN2;
};

interface Layer {
  ln1: Float32Array;
  wq: Mat;
  wk: Mat;
  wv: Mat;
  wg: Mat;
  proj: Mat;
  qNorm: Float32Array | null;
  kNorm: Float32Array | null;
  vmix: number;
  ln2: Float32Array;
  gate: Mat;
  up: Mat;
  down: Mat;
}

interface State {
  ids: number[];
  cap: number;
  k: Float32Array[]; // (cap, kv_heads * head_dim) per layer
  v: Float32Array[];
  logits: Float32Array | null;
}

const CHUNK = 16; // positions read at once, between yields

export class TinyAttn implements TinyModel {
  readonly context: number;
  readonly eosId: number;
  private readonly tok: Tokenizer;
  private readonly cfg: AttnManifest["config"];
  private readonly embed: Mat;
  private readonly lnF: Float32Array;
  private readonly layers: Layer[];
  private readonly inv: Float64Array;
  private st: State;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(manifest: AttnManifest, tokSpec: TokenizerSpec, weights: ArrayBuffer) {
    const c = manifest.config;
    if (c.mixer !== "attention" || !c.tied || c.attn_gate !== "softplus2" || !c.value_residual) {
      throw new Error("tiny: only the tied attention hull with the value residual and the softplus gate is built");
    }
    this.cfg = c;
    this.context = c.context;
    this.eosId = manifest.eos_id;
    this.tok = new Tokenizer(tokSpec);
    const half = halfTable();
    const byName = new Map<string, TensorEntry>();
    for (const t of manifest.tensors) byName.set(t.name, t);
    const entry = (n: string): TensorEntry => {
      const t = byName.get(n);
      if (!t) throw new Error(`tiny: the bundle has no ${n}`);
      return t;
    };
    const vec = (n: string): Float32Array => {
      const t = entry(n);
      const count = t.shape.reduce((a, b) => a * b, 1);
      if (t.dtype !== "f32") throw new Error(`tiny: ${n} should be float32`);
      return new Float32Array(weights.slice(t.offset, t.offset + count * 4));
    };
    const mat = (n: string): Mat => {
      const t = entry(n);
      const [m, k] = t.shape;
      const count = m * k;
      if (t.dtype === "q8") {
        return {
          m, n: k, f: null,
          q: new Int8Array(weights, t.offset, count),
          s: new Float32Array(weights.slice(t.scale_offset!, t.scale_offset! + m * 4)),
        };
      }
      if (t.dtype === "f32") return { m, n: k, f: new Float32Array(weights.slice(t.offset, t.offset + count * 4)), q: null, s: null };
      const h = new Uint16Array(weights.slice(t.offset, t.offset + count * 2));
      const f = new Float32Array(count);
      for (let i = 0; i < count; i++) f[i] = half[h[i]];
      return { m, n: k, f, q: null, s: null };
    };
    this.embed = mat("tok.weight");
    this.lnF = vec("ln_f.weight");
    this.layers = [];
    for (let i = 0; i < c.layers; i++) {
      const p = `layers.${i}.`;
      this.layers.push({
        ln1: vec(p + "ln1.weight"),
        wq: mat(p + "attn.q_proj.weight"),
        wk: mat(p + "attn.k_proj.weight"),
        wv: mat(p + "attn.v_proj.weight"),
        wg: mat(p + "attn.gate_proj.weight"),
        proj: mat(p + "attn.proj.weight"),
        qNorm: c.qk_norm ? vec(p + "attn.q_norm.weight") : null,
        kNorm: c.qk_norm ? vec(p + "attn.k_norm.weight") : null,
        vmix: vec(p + "attn.vmix")[0],
        ln2: vec(p + "ln2.weight"),
        gate: mat(p + "mlp.gate.weight"),
        up: mat(p + "mlp.up.weight"),
        down: mat(p + "mlp.down.weight"),
      });
    }
    const halfD = c.rope_dims / 2;
    this.inv = new Float64Array(halfD);
    for (let i = 0; i < halfD; i++) this.inv[i] = c.rope_base ** ((-2 * i) / c.rope_dims);
    this.st = this.fresh();
  }

  encode(text: string): number[] {
    return this.tok.encode(text);
  }

  decode(ids: number[]): string {
    return this.tok.decode(ids);
  }

  pieceId(piece: string): number | undefined {
    return this.tok.pieceId(piece);
  }

  private serial<T>(f: () => Promise<T>): Promise<T> {
    const run = this.queue.then(f, f);
    this.queue = run.catch(() => undefined);
    return run;
  }

  lastLogits(ids: number[]): Promise<Float32Array> {
    return this.serial(async () => Float32Array.from(await this.read(ids)));
  }

  greedy(ids: number[], n: number, opts: GreedyOpts = {}): Promise<{ ids: number[]; stopped: boolean }> {
    return this.serial(async () => {
      const stops = new Set<number>(opts.stopIds ?? []);
      stops.add(this.eosId);
      const ban = new Set<number>(opts.banIds ?? []);
      const out: number[] = [];
      const seq = ids.slice();
      for (let step = 0; step < n; step++) {
        const lg = await this.read(seq);
        let best = -1;
        let bv = -Infinity;
        for (let i = 0; i < lg.length; i++) {
          if (lg[i] > bv && !ban.has(i)) {
            bv = lg[i];
            best = i;
          }
        }
        if (best < 0) best = 0;
        if (stops.has(best)) return { ids: out, stopped: true };
        out.push(best);
        seq.push(best);
        opts.onToken?.(best);
        if (opts.stopRepeats && out.length >= 6) {
          const cut = looping(out);
          if (cut) return { ids: out.slice(0, out.length - cut), stopped: true };
        }
        await yieldNow(); // a 70m step is ~50 ms: give the page every one
      }
      return { ids: out, stopped: false };
    });
  }

  private fresh(): State {
    const L = this.cfg.layers;
    return {
      ids: [],
      cap: 0,
      k: Array.from({ length: L }, () => new Float32Array(0)),
      v: Array.from({ length: L }, () => new Float32Array(0)),
      logits: null,
    };
  }

  /** The logits after the last of `ids` (the reading's own array). The prefix shared with the last reading is kept
   * (the cache past it is overwritten); past the context only the last `context` ids are read, from scratch. */
  private async read(all: number[]): Promise<Float32Array> {
    if (!all.length) throw new Error("tiny: no ids to read (start with the eos mark)");
    const ids = all.length > this.context ? all.slice(-this.context) : all;
    const st = this.st;
    let same = 0;
    const lim = Math.min(st.ids.length, ids.length);
    while (same < lim && st.ids[same] === ids[same]) same++;
    if (same === ids.length && same === st.ids.length && st.logits) return st.logits;
    if (same === ids.length) same--; // leave one id to read for the logits
    st.ids.length = same;
    st.logits = null;
    let pos = same;
    while (pos < ids.length) {
      const T = Math.min(CHUNK, ids.length - pos);
      const chunk = ids.slice(pos, pos + T);
      const last = pos + T === ids.length;
      const lg = this.forward(chunk, pos, last);
      for (const id of chunk) st.ids.push(id);
      pos += T;
      if (last) st.logits = lg;
      else await yieldNow();
    }
    return st.logits!;
  }

  private grow(need: number): void {
    const S = this.st;
    if (need <= S.cap) return;
    let cap = Math.max(256, S.cap);
    while (cap < need) cap *= 2;
    cap = Math.min(cap, Math.max(need, this.context));
    const KW = this.cfg.kv_heads * this.cfg.head_dim;
    for (let l = 0; l < this.cfg.layers; l++) {
      const k = new Float32Array(cap * KW);
      k.set(S.k[l].subarray(0, S.ids.length * KW));
      const v = new Float32Array(cap * KW);
      v.set(S.v[l].subarray(0, S.ids.length * KW));
      S.k[l] = k;
      S.v[l] = v;
    }
    S.cap = cap;
  }

  private forward(toks: number[], pos0: number, wantLogits: boolean): Float32Array {
    const c = this.cfg;
    const T = toks.length;
    const W = c.width;
    const H = c.heads;
    const KV = c.kv_heads;
    const G = H / KV;
    const hd = c.head_dim;
    const QW = H * hd;
    const KW = KV * hd;
    const eps = c.norm_eps;
    const F = c.ffn_hidden;
    const S = this.st;
    this.grow(pos0 + T);

    const x = new Float32Array(T * W);
    const E = this.embed;
    for (let t = 0; t < T; t++) {
      const r = toks[t] * W;
      if (E.q && E.s) {
        const sc = E.s[toks[t]];
        for (let i = 0; i < W; i++) x[t * W + i] = E.q[r + i] * sc;
      } else {
        x.set(E.f!.subarray(r, r + W), t * W);
      }
    }
    const h = new Float32Array(T * W);
    const q = new Float32Array(T * QW);
    const k = new Float32Array(T * KW);
    const v = new Float32Array(T * KW);
    const v1 = new Float32Array(T * KW);
    const g = new Float32Array(T * QW);
    const y = new Float32Array(T * QW);
    const att = new Float32Array(T * W);
    const gate = new Float32Array(T * F);
    const up = new Float32Array(T * F);
    const ff = new Float32Array(T * W);
    const scores = new Float64Array(pos0 + T);
    const halfD = c.rope_dims / 2;
    const cos = new Float64Array(T * halfD);
    const sin = new Float64Array(T * halfD);
    for (let t = 0; t < T; t++) {
      for (let i = 0; i < halfD; i++) {
        const a = (pos0 + t) * this.inv[i];
        cos[t * halfD + i] = Math.cos(a);
        sin[t * halfD + i] = Math.sin(a);
      }
    }
    const scale = 1 / Math.sqrt(hd);
    const rope = (buf: Float32Array, off: number, t: number) => {
      for (let i = 0; i < halfD; i++) {
        const a = buf[off + i];
        const b = buf[off + i + halfD];
        const cc = cos[t * halfD + i];
        const ss = sin[t * halfD + i];
        buf[off + i] = a * cc - b * ss;
        buf[off + i + halfD] = a * ss + b * cc;
      }
    };

    for (let l = 0; l < c.layers; l++) {
      const L = this.layers[l];
      for (let t = 0; t < T; t++) rmsnorm(h, t * W, x, t * W, L.ln1, W, eps);
      mm(q, h, T, L.wq);
      mm(k, h, T, L.wk);
      mm(v, h, T, L.wv);
      mm(g, h, T, L.wg);
      for (let t = 0; t < T; t++) {
        for (let hh = 0; hh < H; hh++) {
          const o = t * QW + hh * hd;
          if (L.qNorm) rmsnorm(q, o, q, o, L.qNorm, hd, eps);
          rope(q, o, t);
        }
        for (let hh = 0; hh < KV; hh++) {
          const o = t * KW + hh * hd;
          if (L.kNorm) rmsnorm(k, o, k, o, L.kNorm, hd, eps);
          rope(k, o, t);
        }
      }
      // the value residual: the first layer's own values, mixed into every later layer's
      if (l === 0) v1.set(v);
      else {
        const vm = L.vmix;
        for (let i = 0; i < T * KW; i++) v[i] = vm * v[i] + (1 - vm) * v1[i];
      }
      const Kc = S.k[l];
      const Vc = S.v[l];
      Kc.set(k, pos0 * KW);
      Vc.set(v, pos0 * KW);
      for (let t = 0; t < T; t++) {
        const p = pos0 + t;
        for (let hh = 0; hh < H; hh++) {
          const qo = t * QW + hh * hd;
          const kh = Math.floor(hh / G) * hd;
          let mx = -Infinity;
          for (let j = 0; j <= p; j++) {
            const ko = j * KW + kh;
            let s = 0;
            for (let i = 0; i < hd; i++) s += q[qo + i] * Kc[ko + i];
            s *= scale;
            scores[j] = s;
            if (s > mx) mx = s;
          }
          let sum = 0;
          for (let j = 0; j <= p; j++) {
            const e = Math.exp(scores[j] - mx);
            scores[j] = e;
            sum += e;
          }
          const yo = t * QW + hh * hd;
          for (let i = 0; i < hd; i++) y[yo + i] = 0;
          for (let j = 0; j <= p; j++) {
            const w = scores[j] / sum;
            const vo = j * KW + kh;
            for (let i = 0; i < hd; i++) y[yo + i] += w * Vc[vo + i];
          }
        }
      }
      for (let i = 0; i < T * QW; i++) y[i] *= softplus2(g[i]);
      mm(att, y, T, L.proj);
      for (let i = 0; i < T * W; i++) x[i] += att[i];

      for (let t = 0; t < T; t++) rmsnorm(h, t * W, x, t * W, L.ln2, W, eps);
      mm(gate, h, T, L.gate);
      mm(up, h, T, L.up);
      for (let i = 0; i < T * F; i++) gate[i] = silu(gate[i]) * up[i];
      mm(ff, gate, T, L.down);
      for (let i = 0; i < T * W; i++) x[i] += ff[i];
    }
    if (!wantLogits) return new Float32Array(0);
    const hl = new Float32Array(W);
    rmsnorm(hl, 0, x, (T - 1) * W, this.lnF, W, eps);
    const logits = new Float32Array(c.vocab);
    mm(logits, hl, 1, this.embed);
    return logits;
  }
}
