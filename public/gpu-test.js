// src/lib/nedkelly/model.ts
var NedKelly = class {
  bundle;
  hull;
  weights;
  constructor(bundle, weights) {
    this.bundle = bundle;
    this.hull = bundle.hull;
    this.weights = /* @__PURE__ */ new Map();
    for (const t of bundle.tensors) {
      this.weights.set(t.name, weights.subarray(t.offset / 4, t.offset / 4 + t.count));
    }
  }
  w(name) {
    const a = this.weights.get(name);
    if (a === void 0) throw new Error(`the bundle has no tensor ${name}`);
    return a;
  }
  /** Tokens in, logits out: T rows of vocab, row-major. */
  forward(ids) {
    const h = this.hull;
    const T = ids.length;
    const W = h.width;
    if (T === 0) return new Float32Array(0);
    if (T > h.context) throw new Error(`${T} pieces is past the hull's ${h.context}`);
    const tok = this.w("tok.weight");
    let x = new Float32Array(T * W);
    for (let t = 0; t < T; t++) {
      const row = ids[t] * W;
      for (let c = 0; c < W; c++) x[t * W + c] = tok[row + c];
    }
    for (let l = 0; l < h.layers; l++) x = this.block(l, x, T);
    const lnf = this.normRows(x, T, W, this.w("ln_f.weight"));
    const V = h.vocab;
    const logits = new Float32Array(T * V);
    for (let t = 0; t < T; t++) {
      for (let v = 0; v < V; v++) {
        let sum = 0;
        const row = v * W;
        for (let c = 0; c < W; c++) sum += lnf[t * W + c] * tok[row + c];
        logits[t * V + v] = sum;
      }
    }
    return logits;
  }
  /** The hidden state after each block, and the embedding before them: the parity bisect. */
  trace(ids) {
    const h = this.hull;
    const T = ids.length;
    const W = h.width;
    const tok = this.w("tok.weight");
    let x = new Float32Array(T * W);
    for (let t = 0; t < T; t++) {
      const row = ids[t] * W;
      for (let c = 0; c < W; c++) x[t * W + c] = tok[row + c];
    }
    const out2 = [x.slice()];
    for (let l = 0; l < h.layers; l++) {
      x = this.block(l, x, T);
      out2.push(x.slice());
    }
    return out2;
  }
  /** The last row's logits: the piece that comes next. */
  next(ids) {
    const logits = this.forward(ids);
    const V = this.hull.vocab;
    return logits.subarray((ids.length - 1) * V, ids.length * V);
  }
  /**
   * The interval move, read the way thorp/ned_kelly/classify.py reads it: the mean loss of each
   * continuation's own pieces, the lowest wins. Returns one loss a continuation, in order.
   */
  score(head, continuations) {
    const V = this.hull.vocab;
    return continuations.map((cont) => {
      if (!cont.length) return Infinity;
      const ids = [...head, ...cont];
      const logits = this.forward(ids);
      let total = 0;
      for (let i = 0; i < cont.length; i++) {
        const at = (head.length + i - 1) * V;
        const target = cont[i];
        let max = -Infinity;
        for (let v = 0; v < V; v++) if (logits[at + v] > max) max = logits[at + v];
        let sum = 0;
        for (let v = 0; v < V; v++) sum += Math.exp(logits[at + v] - max);
        total += -(logits[at + target] - max - Math.log(sum));
      }
      return total / cont.length;
    });
  }
  /** The hull's own norm for a block boundary: rmsnorm (a gain on the root mean square) or layernorm
   *  (the old hull's default, centred: a mean as well as a variance, no bias). */
  normRows(x, T, W, weight) {
    if (this.hull.norm !== "layernorm") return rmsnorm(x, T, W, weight, this.hull.norm_eps);
    const y = new Float32Array(T * W);
    const eps = this.hull.norm_eps;
    for (let t = 0; t < T; t++) {
      let mean = 0;
      for (let c = 0; c < W; c++) mean += x[t * W + c];
      mean /= W;
      let varSum = 0;
      for (let c = 0; c < W; c++) {
        const d = x[t * W + c] - mean;
        varSum += d * d;
      }
      const scale = 1 / Math.sqrt(varSum / W + eps);
      for (let c = 0; c < W; c++) y[t * W + c] = (x[t * W + c] - mean) * scale * weight[c];
    }
    return y;
  }
  block(l, x, T) {
    const h = this.hull;
    const W = h.width;
    const plan = h.plan[l] ?? "attn";
    const ln1 = this.w(`layers.${l}.ln1.weight`);
    const normed = this.normRows(x, T, W, ln1);
    const parts = [];
    if (plan === "attn" || plan === "parallel") parts.push(this.attention(l, normed, T));
    if (plan === "ssm" || plan === "parallel") parts.push(this.mamba(l, normed, T));
    const mixed = new Float32Array(T * W);
    if (parts.length > 1) {
      for (let i = 0; i < T * W; i++) mixed[i] = parts[0][i] + parts[1][i];
    } else {
      mixed.set(parts[0]);
    }
    const y = new Float32Array(T * W);
    for (let i = 0; i < T * W; i++) y[i] = x[i] + mixed[i];
    if (h.feed_forward !== "none") {
      const ln2 = this.w(`layers.${l}.ln2.weight`);
      const ff = this.feedForward(l, this.normRows(y, T, W, ln2), T);
      for (let i = 0; i < T * W; i++) y[i] += ff[i];
    }
    return y;
  }
  attention(l, x, T) {
    const h = this.hull;
    const W = h.width;
    const H = h.heads;
    const hd = h.head_dim;
    const D = H * hd;
    const qkv = this.w(`layers.${l}.attn.qkv.weight`);
    const q = new Float32Array(T * D);
    const k = new Float32Array(T * D);
    const v = new Float32Array(T * D);
    const vec = new Float32Array(3 * D);
    for (let t = 0; t < T; t++) {
      matvec(x, t * W, qkv, 3 * D, W, vec);
      for (let i = 0; i < D; i++) {
        q[t * D + i] = vec[i];
        k[t * D + i] = vec[D + i];
        v[t * D + i] = vec[2 * D + i];
      }
    }
    if (h.qk_norm) {
      const qw = this.w(`layers.${l}.attn.q_norm.weight`);
      const kw = this.w(`layers.${l}.attn.k_norm.weight`);
      for (let t = 0; t < T; t++) {
        for (let head = 0; head < H; head++) {
          const at = t * D + head * hd;
          rmsnormInto(q, at, hd, qw, h.norm_eps);
          rmsnormInto(k, at, hd, kw, h.norm_eps);
        }
      }
    }
    if (h.positions === "rope") {
      for (let t = 0; t < T; t++) {
        for (let head = 0; head < H; head++) {
          const at = t * D + head * hd;
          rope(q, at, hd, t, h.rope_base);
          rope(k, at, hd, t, h.rope_base);
        }
      }
    }
    const scale = 1 / Math.sqrt(hd);
    const out2 = new Float32Array(T * D);
    const scores = new Float32Array(T);
    for (let head = 0; head < H; head++) {
      const base = head * hd;
      for (let t = 0; t < T; t++) {
        let max = -Infinity;
        for (let s = 0; s <= t; s++) {
          let dot = 0;
          for (let i = 0; i < hd; i++) dot += q[t * D + base + i] * k[s * D + base + i];
          const sc = dot * scale;
          scores[s] = sc;
          if (sc > max) max = sc;
        }
        let sum = 0;
        for (let s = 0; s <= t; s++) {
          const e = Math.exp(scores[s] - max);
          scores[s] = e;
          sum += e;
        }
        for (let s = 0; s <= t; s++) {
          const weight = scores[s] / sum;
          if (weight === 0) continue;
          for (let i = 0; i < hd; i++) out2[t * D + base + i] += weight * v[s * D + base + i];
        }
      }
    }
    const proj = this.w(`layers.${l}.attn.proj.weight`);
    const y = new Float32Array(T * W);
    const row = new Float32Array(D);
    for (let t = 0; t < T; t++) {
      row.set(out2.subarray(t * D, (t + 1) * D));
      matvec(row, 0, proj, W, D, y.subarray(t * W, (t + 1) * W));
    }
    return y;
  }
  mamba(l, x, T) {
    const h = this.hull;
    const m = h.mamba;
    if (m === null) throw new Error(`layer ${l} has an SSM but the hull carries no mamba block`);
    const W = h.width;
    const di = m.d_inner;
    const H = m.heads;
    const P = m.head_dim;
    const N = m.d_state;
    const K = m.d_conv;
    const convDim = di + 2 * N;
    const inProj = this.w(`layers.${l}.ssm.in_proj.weight`);
    const convW = this.w(`layers.${l}.ssm.conv_w`);
    const convB = this.w(`layers.${l}.ssm.conv_b`);
    const aLog = this.w(`layers.${l}.ssm.A_log`);
    const D = this.w(`layers.${l}.ssm.D`);
    const dtBias = this.w(`layers.${l}.ssm.dt_bias`);
    const normW = this.w(`layers.${l}.ssm.norm.weight`);
    const outProj = this.w(`layers.${l}.ssm.out_proj.weight`);
    const proj = new Float32Array(T * (2 * di + 2 * N + H));
    const row = new Float32Array(W);
    for (let t = 0; t < T; t++) {
      row.set(x.subarray(t * W, (t + 1) * W));
      matvec(row, 0, inProj, 2 * di + 2 * N + H, W, proj.subarray(t * (2 * di + 2 * N + H)));
    }
    const stride = 2 * di + 2 * N + H;
    const xbc = new Float32Array(T * convDim);
    for (let t = 0; t < T; t++) {
      for (let c = 0; c < convDim; c++) {
        let sum = convB[c];
        for (let j = 0; j < K; j++) {
          const s = t - (K - 1) + j;
          if (s >= 0) sum += convW[c * K + j] * proj[s * stride + di + c];
        }
        xbc[t * convDim + c] = sum / (1 + Math.exp(-sum));
      }
    }
    const dt = new Float32Array(T * H);
    const A = new Float32Array(H);
    for (let i = 0; i < H; i++) A[i] = -Math.exp(aLog[i]);
    for (let t = 0; t < T; t++) {
      for (let i = 0; i < H; i++) {
        const raw = proj[t * stride + 2 * di + 2 * N + i] + dtBias[i];
        dt[t * H + i] = raw > 20 ? raw : Math.log1p(Math.exp(raw));
      }
    }
    const Q = Math.min(64, T);
    const nc = Math.ceil(T / Q);
    const X = new Float32Array(nc * Q * H * P);
    const a = new Float32Array(H * nc * Q);
    const acs = new Float32Array(H * nc * Q);
    const Bc = new Float32Array(nc * Q * N);
    const Cc = new Float32Array(nc * Q * N);
    for (let t = 0; t < nc * Q; t++) {
      const live = t < T;
      const c = Math.floor(t / Q);
      const l2 = t % Q;
      for (let head = 0; head < H; head++) {
        const dtv = live ? dt[t * H + head] : 0;
        a[(head * nc + c) * Q + l2] = dtv * A[head];
        for (let p = 0; p < P; p++) {
          X[((c * Q + l2) * H + head) * P + p] = live ? xbc[t * convDim + head * P + p] * dtv : 0;
        }
      }
      for (let n = 0; n < N; n++) {
        Bc[(c * Q + l2) * N + n] = live ? xbc[t * convDim + di + n] : 0;
        Cc[(c * Q + l2) * N + n] = live ? xbc[t * convDim + di + N + n] : 0;
      }
    }
    for (let head = 0; head < H; head++) {
      for (let c = 0; c < nc; c++) {
        let run = 0;
        for (let l2 = 0; l2 < Q; l2++) {
          run += a[(head * nc + c) * Q + l2];
          acs[(head * nc + c) * Q + l2] = run;
        }
      }
    }
    const yDiag = new Float32Array(nc * Q * H * P);
    for (let c = 0; c < nc; c++) {
      for (let head = 0; head < H; head++) {
        const acsAt = (head * nc + c) * Q;
        for (let l2 = 0; l2 < Q; l2++) {
          for (let s = 0; s <= l2; s++) {
            const decay = Math.exp(acs[acsAt + l2] - acs[acsAt + s]);
            if (decay === 0) continue;
            let bc = 0;
            for (let n = 0; n < N; n++) bc += Cc[(c * Q + l2) * N + n] * Bc[(c * Q + s) * N + n];
            const weight = decay * bc;
            if (weight === 0) continue;
            const xAt = ((c * Q + s) * H + head) * P;
            const yAt = ((c * Q + l2) * H + head) * P;
            for (let p = 0; p < P; p++) yDiag[yAt + p] += weight * X[xAt + p];
          }
        }
      }
    }
    const states = new Float32Array(nc * H * P * N);
    for (let c = 0; c < nc; c++) {
      for (let head = 0; head < H; head++) {
        const acsAt = (head * nc + c) * Q;
        const last = acs[acsAt + Q - 1];
        for (let l2 = 0; l2 < Q; l2++) {
          const decay = Math.exp(last - acs[acsAt + l2]);
          if (decay === 0) continue;
          for (let p = 0; p < P; p++) {
            const xv = X[((c * Q + l2) * H + head) * P + p];
            if (xv === 0) continue;
            const w = decay * xv;
            for (let n = 0; n < N; n++) {
              states[((c * H + head) * P + p) * N + n] += w * Bc[(c * Q + l2) * N + n];
            }
          }
        }
      }
    }
    const yOff = new Float32Array(nc * Q * H * P);
    for (let head = 0; head < H; head++) {
      const cum = new Float32Array(nc + 1);
      for (let c = 0; c < nc; c++) cum[c + 1] = cum[c] + acs[(head * nc + c) * Q + Q - 1];
      for (let z = 0; z < nc; z++) {
        const acc = new Float32Array(P * N);
        for (let c = 0; c <= z; c++) {
          if (c === 0) continue;
          const decay = Math.exp(cum[z] - cum[c]);
          if (decay === 0) continue;
          const at = ((c - 1) * H + head) * P * N;
          for (let i = 0; i < P * N; i++) acc[i] += decay * states[at + i];
        }
        for (let l2 = 0; l2 < Q; l2++) {
          const gate = Math.exp(acs[(head * nc + z) * Q + l2]);
          const yAt = ((z * Q + l2) * H + head) * P;
          for (let p = 0; p < P; p++) {
            let accP = 0;
            for (let n = 0; n < N; n++) accP += Cc[(z * Q + l2) * N + n] * acc[p * N + n];
            yOff[yAt + p] += accP * gate;
          }
        }
      }
    }
    const y = new Float32Array(T * di);
    for (let t = 0; t < T; t++) {
      const c = Math.floor(t / Q);
      const l2 = t % Q;
      for (let head = 0; head < H; head++) {
        for (let p = 0; p < P; p++) {
          const at = ((c * Q + l2) * H + head) * P + p;
          y[t * di + head * P + p] = yDiag[at] + yOff[at] + D[head] * xbc[t * convDim + head * P + p];
        }
      }
    }
    for (let t = 0; t < T; t++) {
      for (let i = 0; i < di; i++) {
        const z = proj[t * stride + i];
        y[t * di + i] *= z / (1 + Math.exp(-z));
      }
      rmsnormInto(y, t * di, di, normW, h.norm_eps);
    }
    const out2 = new Float32Array(T * W);
    for (let t = 0; t < T; t++) {
      matvec(y, t * di, outProj, W, di, out2.subarray(t * W, (t + 1) * W));
    }
    return out2;
  }
  feedForward(l, x, T) {
    const h = this.hull;
    const W = h.width;
    const F = h.ffn_hidden;
    const kind = h.feed_forward;
    const gated = kind === "swiglu" || kind === "geglu";
    const gate = gated ? this.w(`layers.${l}.mlp.gate.weight`) : null;
    const up = this.w(`layers.${l}.mlp.up.weight`);
    const down = this.w(`layers.${l}.mlp.down.weight`);
    const hidden = new Float32Array(T * F);
    const row = new Float32Array(W);
    const a = new Float32Array(F);
    const b = new Float32Array(F);
    for (let t = 0; t < T; t++) {
      row.set(x.subarray(t * W, (t + 1) * W));
      matvec(row, 0, up, F, W, b);
      if (gate !== null) {
        matvec(row, 0, gate, F, W, a);
        for (let i = 0; i < F; i++) {
          const act = kind === "geglu" ? gelu(a[i]) : a[i] / (1 + Math.exp(-a[i]));
          hidden[t * F + i] = act * b[i];
        }
      } else if (kind === "relu2") {
        for (let i = 0; i < F; i++) hidden[t * F + i] = b[i] > 0 ? b[i] * b[i] : 0;
      } else {
        for (let i = 0; i < F; i++) hidden[t * F + i] = gelu(b[i]);
      }
    }
    const out2 = new Float32Array(T * W);
    for (let t = 0; t < T; t++) {
      matvec(hidden, t * F, down, W, F, out2.subarray(t * W, (t + 1) * W));
    }
    return out2;
  }
};
function gelu(x) {
  return 0.5 * x * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x * x * x)));
}
function matvec(x, at, W, out2, inn, y) {
  for (let o = 0; o < out2; o++) {
    let sum = 0;
    const row = o * inn;
    for (let i = 0; i < inn; i++) sum += W[row + i] * x[at + i];
    y[o] = sum;
  }
}
function rmsnorm(x, T, W, weight, eps) {
  const y = new Float32Array(T * W);
  for (let t = 0; t < T; t++) {
    let sum = 0;
    for (let c = 0; c < W; c++) sum += x[t * W + c] * x[t * W + c];
    const scale = 1 / Math.sqrt(sum / W + eps);
    for (let c = 0; c < W; c++) y[t * W + c] = x[t * W + c] * scale * weight[c];
  }
  return y;
}
function rmsnormInto(x, at, n, weight, eps) {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += x[at + i] * x[at + i];
  const scale = 1 / Math.sqrt(sum / n + eps);
  for (let i = 0; i < n; i++) x[at + i] *= scale * weight[i];
}
function rope(x, at, hd, pos, base) {
  const half = hd / 2;
  for (let i = 0; i < half; i++) {
    const angle = pos * Math.pow(base, -2 * i / hd);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const a = x[at + i];
    const b = x[at + i + half];
    x[at + i] = a * cos - b * sin;
    x[at + i + half] = a * sin + b * cos;
  }
}

// src/lib/nedkelly/tokenizer.ts
var UNDERLINE = "\u2581";
var Tokenizer = class {
  spec;
  ids = /* @__PURE__ */ new Map();
  /** Pieces matched whole before the BPE runs: the declared marks (<question>, <call>, ...). */
  marks = [];
  constructor(spec) {
    this.spec = spec;
    for (let i = 0; i < spec.pieces.length; i++) {
      if (!this.ids.has(spec.pieces[i])) this.ids.set(spec.pieces[i], i);
      if (spec.types[i] === "user") this.marks.push([spec.pieces[i], i]);
    }
    this.marks.sort((a, b) => b[0].length - a[0].length);
  }
  get vocabSize() {
    return this.spec.pieces.length;
  }
  /** The tokeniser's own rule (thorp/tokeniser.py encode): a line at a time, the newline between. */
  encode(text) {
    const out2 = [];
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i++) {
      if (i) out2.push(this.spec.newline);
      if (lines[i].length) out2.push(...this.encodeLine(lines[i]));
    }
    return out2;
  }
  decode(pieces) {
    let text = "";
    for (const id of pieces) {
      const piece = this.spec.pieces[id];
      if (piece === void 0) continue;
      const type = this.spec.types[id];
      if (type === "control" || type === "unknown") continue;
      if (type === "byte") {
        text += String.fromCharCode(parseInt(piece.slice(3, 5), 16));
      } else {
        text += piece;
      }
    }
    return text.replace(/\u2581/g, " ");
  }
  encodeLine(line) {
    const out2 = [];
    let rest = line;
    while (rest.length) {
      const hit = this.firstMark(rest);
      if (hit === null) {
        out2.push(...this.bpe(rest.replace(/ /g, UNDERLINE)));
        break;
      }
      if (hit.at > 0) out2.push(...this.bpe(rest.slice(0, hit.at).replace(/ /g, UNDERLINE)));
      out2.push(hit.id);
      rest = rest.slice(hit.at + hit.text.length);
    }
    return out2;
  }
  /** The earliest declared mark in the text, if any (a mark is never split by the BPE). */
  firstMark(text) {
    let best = null;
    for (const [mark, id] of this.marks) {
      const at = text.indexOf(mark);
      if (at >= 0 && (best === null || at < best.at)) best = { at, text: mark, id };
    }
    return best;
  }
  /**
   * One "word": the escaped text split before every underline, each run merged by score. SentencePiece
   * splits at whitespace the same way, which is why a merge never crosses a space.
   */
  bpe(escaped) {
    const out2 = [];
    for (const word of splitWords(escaped)) out2.push(...this.merge(Array.from(word)));
    return out2;
  }
  merge(chars) {
    const symbols = chars.slice();
    for (; ; ) {
      let bestScore = -Infinity;
      let bestAt = -1;
      for (let i = 0; i + 1 < symbols.length; i++) {
        const id = this.ids.get(symbols[i] + symbols[i + 1]);
        if (id === void 0) continue;
        const score = this.spec.scores[id];
        if (score > bestScore) {
          bestScore = score;
          bestAt = i;
        }
      }
      if (bestAt < 0) break;
      symbols.splice(bestAt, 2, symbols[bestAt] + symbols[bestAt + 1]);
    }
    const ids = [];
    for (const symbol of symbols) {
      const id = this.ids.get(symbol);
      if (id !== void 0) {
        ids.push(id);
        continue;
      }
      ids.push(...this.bytesOf(symbol));
    }
    return ids;
  }
  /** A symbol the vocabulary does not hold becomes its UTF-8 bytes, one piece a byte (byte fallback). */
  bytesOf(symbol) {
    const ids = [];
    for (const byte of new TextEncoder().encode(symbol)) {
      const id = this.ids.get(`<0x${byte.toString(16).toUpperCase().padStart(2, "0")}>`);
      ids.push(id === void 0 ? this.spec.unk : id);
    }
    return ids;
  }
};
function splitWords(escaped) {
  const words = [];
  let start = 0;
  for (let i = 1; i < escaped.length; i++) {
    if (escaped[i] === UNDERLINE) {
      words.push(escaped.slice(start, i));
      start = i;
    }
  }
  words.push(escaped.slice(start));
  return words.filter((w) => w.length > 0);
}

// src/lib/nedkelly/gpu/kernels.ts
var KERNELS = (
  /* wgsl */
  `
struct MM { T: u32, K: u32, N: u32, pad: u32 };
struct Norm { rows: u32, N: u32, eps: f32, kind: u32, offset: u32, pad0: u32, pad1: u32, pad2: u32 };
struct QK { T: u32, H: u32, hd: u32, offset: u32, stride: u32, eps: f32, pad0: u32, pad1: u32 };
struct Rope { T: u32, H: u32, hd: u32, offset: u32, stride: u32, base: f32, pad0: u32, pad1: u32 };
struct Attn { T: u32, H: u32, hd: u32, D: u32, stride: u32, pad0: u32, pad1: u32, pad2: u32 };
struct Act { n: u32, kind: u32, pad0: u32, pad1: u32 };
struct EW { n: u32, pad0: u32, pad1: u32, pad2: u32 };
struct Emb { T: u32, W: u32, pad0: u32, pad1: u32 };
struct Logits { T: u32, K: u32, V: u32, row: u32 };

const WG: u32 = 256u;

// -------------------------------------------------------------------------------------------------
// matmul: one workgroup per output row; the weight row is loaded once into workgroup memory and
// reused for all T tokens. K <= 3072 so the row fits in 12 KiB of shared memory.
// -------------------------------------------------------------------------------------------------
@group(0) @binding(0) var<storage, read> mm_x: array<f32>;
@group(0) @binding(1) var<storage, read> mm_w: array<f32>;
@group(0) @binding(2) var<storage, read_write> mm_y: array<f32>;
@group(0) @binding(3) var<uniform> mm_p: MM;

var<workgroup> mm_row: array<f32, 3072>;
var<workgroup> mm_part: array<f32, 256>;

@compute @workgroup_size(256)
fn matmul(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let row = wid.x;
  if (row >= mm_p.N) { return; }
  let tid = lid.x;
  let wb = row * mm_p.K;
  for (var k = tid; k < mm_p.K; k = k + WG) {
    mm_row[k] = mm_w[wb + k];
  }
  workgroupBarrier();
  for (var t = 0u; t < mm_p.T; t = t + 1u) {
    let xb = t * mm_p.K;
    var sum = 0.0;
    for (var k = tid; k < mm_p.K; k = k + WG) {
      sum = sum + mm_row[k] * mm_x[xb + k];
    }
    mm_part[tid] = sum;
    workgroupBarrier();
    var stride = 128u;
    loop {
      if (stride == 0u) { break; }
      if (tid < stride) { mm_part[tid] = mm_part[tid] + mm_part[tid + stride]; }
      workgroupBarrier();
      stride = stride / 2u;
    }
    if (tid == 0u) { mm_y[t * mm_p.N + row] = mm_part[0]; }
    workgroupBarrier();
  }
}

// -------------------------------------------------------------------------------------------------
// norm: one workgroup per row. kind 0 = RMSNorm, 1 = LayerNorm (centred). offset selects the first
// row, so the final norm can read only the last row of x.
// -------------------------------------------------------------------------------------------------
@group(0) @binding(0) var<storage, read> n_x: array<f32>;
@group(0) @binding(1) var<storage, read> n_gain: array<f32>;
@group(0) @binding(2) var<storage, read_write> n_y: array<f32>;
@group(0) @binding(3) var<uniform> n_p: Norm;

var<workgroup> n_part: array<f32, 256>;
var<workgroup> n_mean: f32;
var<workgroup> n_scale: f32;

@compute @workgroup_size(256)
fn norm(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let r = wid.x;
  if (r >= n_p.rows) { return; }
  let tid = lid.x;
  let base = (n_p.offset + r) * n_p.N;

  if (n_p.kind == 1u) {
    var sum = 0.0;
    for (var i = tid; i < n_p.N; i = i + WG) { sum = sum + n_x[base + i]; }
    n_part[tid] = sum;
    workgroupBarrier();
    var stride = 128u;
    loop {
      if (stride == 0u) { break; }
      if (tid < stride) { n_part[tid] = n_part[tid] + n_part[tid + stride]; }
      workgroupBarrier();
      stride = stride / 2u;
    }
    if (tid == 0u) { n_mean = n_part[0] / f32(n_p.N); }
    workgroupBarrier();
  } else {
    if (tid == 0u) { n_mean = 0.0; }
    workgroupBarrier();
  }

  var sumsq = 0.0;
  for (var i = tid; i < n_p.N; i = i + WG) {
    let v = n_x[base + i] - n_mean;
    sumsq = sumsq + v * v;
  }
  n_part[tid] = sumsq;
  workgroupBarrier();
  var stride2 = 128u;
  loop {
    if (stride2 == 0u) { break; }
    if (tid < stride2) { n_part[tid] = n_part[tid] + n_part[tid + stride2]; }
    workgroupBarrier();
    stride2 = stride2 / 2u;
  }
  if (tid == 0u) { n_scale = 1.0 / sqrt(n_part[0] / f32(n_p.N) + n_p.eps); }
  workgroupBarrier();

  for (var i = tid; i < n_p.N; i = i + WG) {
    n_y[base + i] = (n_x[base + i] - n_mean) * n_scale * n_gain[i];
  }
}

// -------------------------------------------------------------------------------------------------
// qk_norm: per-head RMSNorm over hd pieces of q or k, in place in the qkv buffer. offset = 0 for q,
// D for k. hd <= 64.
// -------------------------------------------------------------------------------------------------
@group(0) @binding(0) var<storage, read_write> qk_x: array<f32>;
@group(0) @binding(1) var<storage, read> qk_gain: array<f32>;
@group(0) @binding(2) var<uniform> qk_p: QK;

var<workgroup> qk_part: array<f32, 64>;

@compute @workgroup_size(64)
fn qk_norm(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let idx = wid.x;
  let t = idx / qk_p.H;
  let h = idx % qk_p.H;
  if (t >= qk_p.T) { return; }
  let d = lid.x;
  let base = t * qk_p.stride + qk_p.offset + h * qk_p.hd;
  var v = 0.0;
  if (d < qk_p.hd) { v = qk_x[base + d]; }
  qk_part[d] = v * v;
  workgroupBarrier();
  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (d < stride) { qk_part[d] = qk_part[d] + qk_part[d + stride]; }
    workgroupBarrier();
    stride = stride / 2u;
  }
  if (d == 0u) { qk_part[0] = 1.0 / sqrt(qk_part[0] / f32(qk_p.hd) + qk_p.eps); }
  workgroupBarrier();
  if (d < qk_p.hd) { qk_x[base + d] = v * qk_part[0] * qk_gain[d]; }
}

// -------------------------------------------------------------------------------------------------
// rope: one thread per (token, head, pair). offset = 0 for q, D for k.
// -------------------------------------------------------------------------------------------------
@group(0) @binding(0) var<storage, read_write> rope_x: array<f32>;
@group(0) @binding(1) var<uniform> rope_p: Rope;

@compute @workgroup_size(256)
fn rope(@builtin(global_invocation_id) gid: vec3<u32>) {
  let half = rope_p.hd / 2u;
  let total = rope_p.T * rope_p.H * half;
  let idx = gid.x;
  if (idx >= total) { return; }
  let pair = idx % half;
  let h = (idx / half) % rope_p.H;
  let t = idx / (rope_p.H * half);
  let at = t * rope_p.stride + rope_p.offset + h * rope_p.hd;
  let angle = f32(t) * pow(rope_p.base, -2.0 * f32(pair) / f32(rope_p.hd));
  let c = cos(angle);
  let s = sin(angle);
  let a = rope_x[at + pair];
  let b = rope_x[at + pair + half];
  rope_x[at + pair] = a * c - b * s;
  rope_x[at + pair + half] = a * s + b * c;
}

// -------------------------------------------------------------------------------------------------
// attention: one workgroup per (token, head), hd threads. The query is loaded once; each key's
// score is a workgroup reduction; the softmax is over the scores in workgroup memory; the value
// accumulation is one output piece per thread. hd <= 64, T <= 1024.
// -------------------------------------------------------------------------------------------------
@group(0) @binding(0) var<storage, read> at_x: array<f32>;
@group(0) @binding(1) var<storage, read_write> at_y: array<f32>;
@group(0) @binding(2) var<uniform> at_p: Attn;

var<workgroup> at_q: array<f32, 64>;
var<workgroup> at_red: array<f32, 64>;
var<workgroup> at_scores: array<f32, 1024>;
var<workgroup> at_sum: f32;

@compute @workgroup_size(64)
fn attention(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let idx = wid.x;
  let t = idx / at_p.H;
  let h = idx % at_p.H;
  if (t >= at_p.T) { return; }
  let d = lid.x;
  let base = t * at_p.stride + h * at_p.hd;
  var qv = 0.0;
  if (d < at_p.hd) { qv = at_x[base + d]; }
  at_q[d] = qv;
  workgroupBarrier();

  let scale = 1.0 / sqrt(f32(at_p.hd));
  for (var s = 0u; s <= t; s = s + 1u) {
    let kb = s * at_p.stride + at_p.D + h * at_p.hd;
    var prod = 0.0;
    if (d < at_p.hd) { prod = at_q[d] * at_x[kb + d]; }
    at_red[d] = prod;
    workgroupBarrier();
    var stride = 32u;
    loop {
      if (stride == 0u) { break; }
      if (d < stride) { at_red[d] = at_red[d] + at_red[d + stride]; }
      workgroupBarrier();
      stride = stride / 2u;
    }
    if (d == 0u) { at_scores[s] = at_red[0] * scale; }
    workgroupBarrier();
  }

  if (d == 0u) {
    var mx = -1e30;
    for (var s = 0u; s <= t; s = s + 1u) { mx = max(mx, at_scores[s]); }
    var sum = 0.0;
    for (var s = 0u; s <= t; s = s + 1u) {
      at_scores[s] = exp(at_scores[s] - mx);
      sum = sum + at_scores[s];
    }
    at_sum = sum;
  }
  workgroupBarrier();

  var acc = 0.0;
  for (var s = 0u; s <= t; s = s + 1u) {
    let prob = at_scores[s] / at_sum;
    let vb = s * at_p.stride + 2u * at_p.D + h * at_p.hd;
    acc = acc + prob * at_x[vb + d];
  }
  if (d < at_p.hd) { at_y[t * at_p.D + h * at_p.hd + d] = acc; }
}

// -------------------------------------------------------------------------------------------------
// act: SwiGLU (kind 0) or GELU (kind 1), elementwise.
// -------------------------------------------------------------------------------------------------
@group(0) @binding(0) var<storage, read> act_g: array<f32>;
@group(0) @binding(1) var<storage, read> act_u: array<f32>;
@group(0) @binding(2) var<storage, read_write> act_y: array<f32>;
@group(0) @binding(3) var<uniform> act_p: Act;

@compute @workgroup_size(256)
fn act(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= act_p.n) { return; }
  if (act_p.kind == 0u) {
    let g = act_g[i];
    act_y[i] = (g / (1.0 + exp(-g))) * act_u[i];
  } else {
    let x = act_u[i];
    act_y[i] = 0.5 * x * (1.0 + tanh(0.7978845608 * (x + 0.044715 * x * x * x)));
  }
}

// -------------------------------------------------------------------------------------------------
// add: x += y.
// -------------------------------------------------------------------------------------------------
@group(0) @binding(0) var<storage, read_write> add_x: array<f32>;
@group(0) @binding(1) var<storage, read> add_y: array<f32>;
@group(0) @binding(2) var<uniform> add_p: EW;

@compute @workgroup_size(256)
fn add(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= add_p.n) { return; }
  add_x[i] = add_x[i] + add_y[i];
}

// -------------------------------------------------------------------------------------------------
// embed: gather tok.weight rows for the token ids.
// -------------------------------------------------------------------------------------------------
@group(0) @binding(0) var<storage, read> emb_ids: array<u32>;
@group(0) @binding(1) var<storage, read> emb_tok: array<f32>;
@group(0) @binding(2) var<storage, read_write> emb_y: array<f32>;
@group(0) @binding(3) var<uniform> emb_p: Emb;

@compute @workgroup_size(256)
fn embed(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= emb_p.T * emb_p.W) { return; }
  let t = i / emb_p.W;
  let w = i % emb_p.W;
  emb_y[i] = emb_tok[emb_ids[t] * emb_p.W + w];
}

// -------------------------------------------------------------------------------------------------
// logits: the final head read for one row. One workgroup per vocabulary row; K <= 1024. The whole
// vocabulary is written, so the caller can read back V floats rather than T*V.
// -------------------------------------------------------------------------------------------------
@group(0) @binding(0) var<storage, read> lg_x: array<f32>;
@group(0) @binding(1) var<storage, read> lg_tok: array<f32>;
@group(0) @binding(2) var<storage, read_write> lg_y: array<f32>;
@group(0) @binding(3) var<uniform> lg_p: Logits;

var<workgroup> lg_part: array<f32, 256>;

@compute @workgroup_size(256)
fn logits(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let row = wid.x;
  if (row >= lg_p.V) { return; }
  let tid = lid.x;
  let xb = lg_p.row * lg_p.K;
  let wb = row * lg_p.K;
  var sum = 0.0;
  for (var k = tid; k < lg_p.K; k = k + WG) {
    sum = sum + lg_x[xb + k] * lg_tok[wb + k];
  }
  lg_part[tid] = sum;
  workgroupBarrier();
  var stride = 128u;
  loop {
    if (stride == 0u) { break; }
    if (tid < stride) { lg_part[tid] = lg_part[tid] + lg_part[tid + stride]; }
    workgroupBarrier();
    stride = stride / 2u;
  }
  if (tid == 0u) { lg_y[row] = lg_part[0]; }
}
`
);

// src/lib/nedkelly/gpu/webgpu.ts
var COPY_SRC = 4;
var COPY_DST = 8;
var UNIFORM = 64;
var STORAGE = 128;
var MAP_READ = 1;
var WG = 256;
var bytesOf = (n) => Math.max(16, Math.ceil(n * 4 / 4) * 4);
var GPUNedKelly = class _GPUNedKelly {
  bundle;
  hull;
  device;
  tensors = /* @__PURE__ */ new Map();
  pipelines = /* @__PURE__ */ new Map();
  uniformTrash = [];
  constructor(bundle, device) {
    this.bundle = bundle;
    this.hull = bundle.hull;
    this.device = device;
  }
  static async create(bundle, weights) {
    const gpu = navigator?.gpu;
    if (!gpu) throw new Error("WebGPU is not available in this browser");
    const adapter = await gpu.requestAdapter({ powerPreference: "high-performance" });
    if (!adapter) throw new Error("WebGPU has no adapter");
    const device = await adapter.requestDevice();
    if (device.limits.maxComputeInvocationsPerWorkgroup < WG) {
      throw new Error(`this device allows ${device.limits.maxComputeInvocationsPerWorkgroup} invocations, not ${WG}`);
    }
    const gpuModel = new _GPUNedKelly(bundle, device);
    for (const t of bundle.tensors) {
      const bytes = t.count * 4;
      if (bytes > device.limits.maxStorageBufferBindingSize) {
        throw new Error(
          `${t.name} is ${(bytes / 1e6).toFixed(1)} MB, past this device's ${(device.limits.maxStorageBufferBindingSize / 1e6).toFixed(1)} MB storage-buffer binding limit; this needs the Q8/Q4 export, not the f32 one`
        );
      }
      const buffer = device.createBuffer({ size: Math.max(16, bytes), usage: STORAGE | COPY_DST });
      if (bytes > 0) {
        device.queue.writeBuffer(buffer, 0, weights.subarray(t.offset / 4, t.offset / 4 + t.count));
      }
      gpuModel.tensors.set(t.name, buffer);
    }
    const module = device.createShaderModule({ code: KERNELS });
    const info = await module.getCompilationInfo();
    const errors = info.messages.filter((m) => m.type === "error");
    if (errors.length) {
      throw new Error(`WGSL did not compile:
${errors.map((m) => `${m.lineNum}:${m.linePos} ${m.message}`).join("\n")}`);
    }
    for (const entry of ["matmul", "norm", "qk_norm", "rope", "attention", "act", "add", "embed", "logits"]) {
      gpuModel.pipelines.set(
        entry,
        await device.createComputePipelineAsync({ layout: "auto", compute: { module, entryPoint: entry } })
      );
    }
    return gpuModel;
  }
  /** The last token's logits: the piece that comes next. */
  async forwardLast(ids) {
    const { width: W, heads: H, head_dim: hd, vocab: V, ffn_hidden: F, plan, mamba } = this.hull;
    const T = ids.length;
    if (T < 1) throw new Error("a run needs at least one token");
    if (T > this.hull.context) throw new Error(`${T} pieces is past the hull's ${this.hull.context}`);
    if (mamba !== null || plan.some((p) => p !== "attn")) {
      throw new Error("the WebGPU path covers attention-only blocks; this hull has a mixer it does not implement");
    }
    if (this.hull.norm !== "rmsnorm" && this.hull.norm !== "layernorm") {
      throw new Error(`the WebGPU path does not cover norm ${this.hull.norm}`);
    }
    if (this.hull.feed_forward !== "swiglu" && this.hull.feed_forward !== "gelu") {
      throw new Error(`the WebGPU path does not cover feed_forward ${this.hull.feed_forward}`);
    }
    if (this.hull.qk_norm && (hd > 64 || H * hd !== this.hull.heads * this.hull.head_dim)) {
      throw new Error("qk_norm needs head_dim <= 64 and a consistent heads * head_dim");
    }
    const D = H * hd;
    const stride = 3 * D;
    if (W > 3072 || D > 3072 || F > 3072) {
      throw new Error(
        `this kernel path caches one weight row in 3072 floats; W=${W}, D=${D}, F=${F} needs the tiled matmul`
      );
    }
    const normKind = this.hull.norm === "layernorm" ? 1 : 0;
    const swiglu = this.hull.feed_forward === "swiglu";
    const eps = this.hull.norm_eps;
    const trash = [];
    const alloc = (count, usage) => {
      const b = this.device.createBuffer({ size: bytesOf(count), usage });
      trash.push(b);
      return b;
    };
    const activation = (count) => alloc(count, STORAGE | COPY_DST | COPY_SRC);
    const uniform = (bytes) => {
      const b = this.device.createBuffer({ size: Math.max(16, Math.ceil(bytes.byteLength / 16) * 16), usage: UNIFORM | COPY_DST });
      this.device.queue.writeBuffer(b, 0, bytes);
      this.uniformTrash.push(b);
      return b;
    };
    const u32 = (...values) => {
      const b = new ArrayBuffer(values.length * 4);
      const v = new DataView(b);
      values.forEach((n, i) => v.setUint32(i * 4, n >>> 0, true));
      return b;
    };
    const normParams = (rows, N, kind, offset) => {
      const b = new ArrayBuffer(32);
      const v = new DataView(b);
      v.setUint32(0, rows, true);
      v.setUint32(4, N, true);
      v.setFloat32(8, eps, true);
      v.setUint32(12, kind, true);
      v.setUint32(16, offset, true);
      return b;
    };
    const qkParams = (offset) => {
      const b = new ArrayBuffer(32);
      const v = new DataView(b);
      [T, H, hd, offset, stride].forEach((n, i) => v.setUint32(i * 4, n >>> 0, true));
      v.setFloat32(20, eps, true);
      return b;
    };
    const ropeParams = (offset) => {
      const b = new ArrayBuffer(32);
      const v = new DataView(b);
      [T, H, hd, offset, stride].forEach((n, i) => v.setUint32(i * 4, n >>> 0, true));
      v.setFloat32(20, this.hull.rope_base, true);
      return b;
    };
    const attnParams = () => u32(T, H, hd, D, stride);
    const idsBuf = alloc(T, STORAGE | COPY_DST);
    this.device.queue.writeBuffer(idsBuf, 0, Uint32Array.from(ids));
    const x = activation(T * W);
    const tmp = activation(T * W);
    const norm = activation(T * W);
    const qkv = activation(T * stride);
    const attn = activation(T * D);
    const gate = activation(T * F);
    const up = activation(T * F);
    const hidden = activation(T * F);
    const logits = activation(V);
    const read = alloc(V, MAP_READ | COPY_DST);
    const encoder = this.device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    const run = (name, buffers, params, workgroups) => {
      const pipeline2 = this.pipelines.get(name);
      if (!pipeline2) throw new Error(`no pipeline ${name}`);
      const ub2 = uniform(params);
      const entries = buffers.map((buffer, binding) => ({ binding, resource: { buffer } }));
      entries.push({ binding: buffers.length, resource: { buffer: ub2 } });
      const bg2 = this.device.createBindGroup({ layout: pipeline2.getBindGroupLayout(0), entries });
      pass.setPipeline(pipeline2);
      pass.setBindGroup(0, bg2);
      pass.dispatchWorkgroups(workgroups);
    };
    run("embed", [idsBuf, this.tensor("tok.weight"), x], u32(T, W), Math.ceil(T * W / WG));
    for (let l = 0; l < this.hull.layers; l++) {
      const ln1 = this.tensor(`layers.${l}.ln1.weight`);
      const qkvW = this.tensor(`layers.${l}.attn.qkv.weight`);
      const projW = this.tensor(`layers.${l}.attn.proj.weight`);
      const ln2 = this.tensor(`layers.${l}.ln2.weight`);
      run("norm", [x, ln1, norm], normParams(T, W, normKind, 0), T);
      run("matmul", [norm, qkvW, qkv], u32(T, W, stride), stride);
      if (this.hull.qk_norm) {
        const qn = this.tensor(`layers.${l}.attn.q_norm.weight`);
        const kn = this.tensor(`layers.${l}.attn.k_norm.weight`);
        run("qk_norm", [qkv, qn], qkParams(0), T * H);
        run("qk_norm", [qkv, kn], qkParams(D), T * H);
      }
      if (this.hull.positions === "rope") {
        const half = hd / 2;
        run("rope", [qkv], ropeParams(0), Math.ceil(T * H * half / WG));
        run("rope", [qkv], ropeParams(D), Math.ceil(T * H * half / WG));
      }
      run("attention", [qkv, attn], attnParams(), T * H);
      run("matmul", [attn, projW, tmp], u32(T, D, W), W);
      run("add", [x, tmp], u32(T * W), Math.ceil(T * W / WG));
      run("norm", [x, ln2, norm], normParams(T, W, normKind, 0), T);
      if (swiglu) {
        run("matmul", [norm, this.tensor(`layers.${l}.mlp.gate.weight`), gate], u32(T, W, F), F);
        run("matmul", [norm, this.tensor(`layers.${l}.mlp.up.weight`), up], u32(T, W, F), F);
        run("act", [gate, up, hidden], u32(T * F, 0), Math.ceil(T * F / WG));
      } else {
        run("matmul", [norm, this.tensor(`layers.${l}.mlp.up.weight`), up], u32(T, W, F), F);
        run("act", [up, up, hidden], u32(T * F, 1), Math.ceil(T * F / WG));
      }
      run("matmul", [hidden, this.tensor(`layers.${l}.mlp.down.weight`), tmp], u32(T, F, W), W);
      run("add", [x, tmp], u32(T * W), Math.ceil(T * W / WG));
    }
    run("norm", [x, this.tensor("ln_f.weight"), norm], normParams(1, W, normKind, T - 1), 1);
    const last = activation(W);
    pass.end();
    encoder.copyBufferToBuffer(norm, (T - 1) * W * 4, last, 0, W * 4);
    this.device.queue.submit([encoder.finish()]);
    const encoder2 = this.device.createCommandEncoder();
    const pass2 = encoder2.beginComputePass();
    const pipeline = this.pipelines.get("logits");
    const ub = uniform(u32(1, W, V, 0));
    const bg = this.device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: last } },
        { binding: 1, resource: { buffer: this.tensor("tok.weight") } },
        { binding: 2, resource: { buffer: logits } },
        { binding: 3, resource: { buffer: ub } }
      ]
    });
    pass2.setPipeline(pipeline);
    pass2.setBindGroup(0, bg);
    pass2.dispatchWorkgroups(V);
    pass2.end();
    encoder2.copyBufferToBuffer(logits, 0, read, 0, V * 4);
    this.device.queue.submit([encoder2.finish()]);
    await read.mapAsync(MAP_READ);
    const out2 = new Float32Array(read.getMappedRange()).slice();
    read.unmap();
    for (const b of trash) b.destroy();
    for (const b of this.uniformTrash.splice(0)) b.destroy();
    return out2;
  }
  /** The Ned Kelly reading: each continuation's own pieces, mean loss, lowest wins. */
  async score(head, continuations) {
    const headLogits = await this.forwardLast(head);
    const losses = [];
    for (const cont of continuations) {
      if (cont.length === 0) {
        losses.push(Number.POSITIVE_INFINITY);
        continue;
      }
      let total = -logSoftmax(headLogits, cont[0]);
      let prefix = [...head];
      for (let i = 1; i < cont.length; i++) {
        prefix = [...prefix, cont[i - 1]];
        const logits = await this.forwardLast(prefix);
        total += -logSoftmax(logits, cont[i]);
      }
      losses.push(total / cont.length);
    }
    return losses;
  }
  dispose() {
    for (const b of this.tensors.values()) b.destroy();
    this.tensors.clear();
    this.device.destroy();
  }
  tensor(name) {
    const t = this.tensors.get(name);
    if (!t) throw new Error(`the bundle has no tensor ${name}`);
    return t;
  }
};
function logSoftmax(logits, target) {
  let max = -Infinity;
  for (let i = 0; i < logits.length; i++) if (logits[i] > max) max = logits[i];
  let sum = 0;
  for (let i = 0; i < logits.length; i++) sum += Math.exp(logits[i] - max);
  return logits[target] - max - Math.log(sum);
}

// scripts/gpu-test-entry.ts
var out = document.getElementById("out");
var write = (text) => {
  if (out) out.textContent = text;
  console.log(text);
};
async function load(size) {
  const bundle = await fetch(`/models/${size}/model.json`).then((r) => {
    if (!r.ok) throw new Error(`no bundle at /models/${size}/model.json`);
    return r.json();
  });
  const buffer = await fetch(`/models/${size}/model.bin`).then((r) => {
    if (!r.ok) throw new Error(`no weights at /models/${size}/model.bin`);
    return r.arrayBuffer();
  });
  return { bundle, weights: new Float32Array(buffer) };
}
function argmax(a) {
  let best = 0;
  for (let i = 1; i < a.length; i++) if (a[i] > a[best]) best = i;
  return best;
}
async function check(size, attentionOnly) {
  const { bundle, weights } = await load(size);
  const testBundle = attentionOnly ? {
    ...bundle,
    hull: { ...bundle.hull, plan: bundle.hull.plan.map(() => "attn"), mamba: null }
  } : bundle;
  const tok = new Tokenizer(bundle.tokenizer);
  const ids = tok.encode(bundle.reference[0].prompt);
  const V = bundle.hull.vocab;
  const cpu = new NedKelly(testBundle, weights);
  const t0 = performance.now();
  const logits = cpu.forward(ids);
  const cpuMs = performance.now() - t0;
  const cpuLast = logits.subarray((ids.length - 1) * V, ids.length * V);
  const gpu = await GPUNedKelly.create(testBundle, weights);
  const t1 = performance.now();
  const gpuLast = await gpu.forwardLast(ids);
  const gpuMs = performance.now() - t1;
  let maxAbs = 0;
  for (let i = 0; i < V; i++) maxAbs = Math.max(maxAbs, Math.abs(cpuLast[i] - gpuLast[i]));
  const conts = [0, 1, 4, 8, 16, 24].map((h) => tok.encode(String(h)));
  const cpuLosses = cpu.score(ids, conts);
  const gpuLosses = await gpu.score(ids, conts);
  let scoreMaxAbs = 0;
  for (let i = 0; i < conts.length; i++) scoreMaxAbs = Math.max(scoreMaxAbs, Math.abs(cpuLosses[i] - gpuLosses[i]));
  const reading = {
    bundle: bundle.name,
    tokens: ids.length,
    exact: argmax(cpuLast) === argmax(gpuLast),
    maxAbs,
    cpuArgmax: argmax(cpuLast),
    gpuArgmax: argmax(gpuLast),
    gpuMs,
    cpuMs,
    scoreMaxAbs
  };
  gpu.dispose();
  return reading;
}
function synthetic() {
  const W = 128, H = 2, hd = 64, V = 256, F = 256, L = 2;
  const D = H * hd;
  const tensors = [];
  let offset = 0;
  const add = (name, shape) => {
    const count = shape.reduce((a, b) => a * b, 1);
    tensors.push({ name, shape, offset, count });
    offset += count * 4;
  };
  add("tok.weight", [V, W]);
  add("ln_f.weight", [W]);
  for (let l = 0; l < L; l++) {
    add(`layers.${l}.attn.qkv.weight`, [3 * D, W]);
    add(`layers.${l}.attn.proj.weight`, [W, D]);
    add(`layers.${l}.attn.q_norm.weight`, [hd]);
    add(`layers.${l}.attn.k_norm.weight`, [hd]);
    add(`layers.${l}.ln1.weight`, [W]);
    add(`layers.${l}.ln2.weight`, [W]);
    add(`layers.${l}.mlp.gate.weight`, [F, W]);
    add(`layers.${l}.mlp.up.weight`, [F, W]);
    add(`layers.${l}.mlp.down.weight`, [W, F]);
  }
  const weights = new Float32Array(offset / 4);
  let seed = 123456789;
  const rnd = () => {
    seed = 1664525 * seed + 1013904223 >>> 0;
    return seed / 4294967296 - 0.5;
  };
  for (let i = 0; i < weights.length; i++) weights[i] = rnd() * 0.08;
  const hull = {
    layers: L,
    width: W,
    heads: H,
    head_dim: hd,
    kv_heads: H,
    vocab: V,
    context: 64,
    norm: "rmsnorm",
    norm_eps: 1e-5,
    qk_norm: true,
    tied: true,
    positions: "rope",
    rope_base: 1e4,
    feed_forward: "swiglu",
    ffn_hidden: F,
    block: "attention",
    mamba: null,
    plan: ["attn", "attn"]
  };
  const bundle = {
    name: "synthetic-64",
    params: weights.length,
    hull,
    tensors,
    tokenizer: {},
    reference: [],
    source: {}
  };
  return { bundle, weights };
}
async function checkSynthetic() {
  const { bundle, weights } = synthetic();
  const ids = [3, 7, 11, 19, 23, 29, 31, 37, 41, 43];
  const V = bundle.hull.vocab;
  const cpu = new NedKelly(bundle, weights);
  const t0 = performance.now();
  const logits = cpu.forward(ids);
  const cpuMs = performance.now() - t0;
  const cpuLast = logits.subarray((ids.length - 1) * V, ids.length * V);
  const gpu = await GPUNedKelly.create(bundle, weights);
  const t1 = performance.now();
  const gpuLast = await gpu.forwardLast(ids);
  const gpuMs = performance.now() - t1;
  let maxAbs = 0;
  for (let i = 0; i < V; i++) maxAbs = Math.max(maxAbs, Math.abs(cpuLast[i] - gpuLast[i]));
  const reading = {
    bundle: bundle.name,
    tokens: ids.length,
    exact: argmax(cpuLast) === argmax(gpuLast),
    maxAbs,
    cpuArgmax: argmax(cpuLast),
    gpuArgmax: argmax(gpuLast),
    gpuMs,
    cpuMs,
    scoreMaxAbs: 0
  };
  gpu.dispose();
  return reading;
}
async function main() {
  if (!navigator.gpu) throw new Error("this browser has no navigator.gpu");
  write("running");
  const readings = [];
  readings.push(await check("300k", true));
  write(JSON.stringify({ partial: readings }, null, 2));
  readings.push(await check("1m", false));
  write(JSON.stringify({ readings }, null, 2));
  readings.push(await checkSynthetic());
  write(JSON.stringify({ readings }, null, 2));
}
main().catch((e) => write(`ERR ${e?.message ?? e}`));
