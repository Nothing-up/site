/**
 * Tests for f16-scale and mixed per-tensor group_size Q4_0 decoding in `src/lib/flagship/gdnF16Runtime.ts`.
 */
import { describe, expect, it, vi } from 'vitest';
import { NothingUpGDNCPU, type GDNBundleManifest } from '@nothingup/factory-ui/lib/runtime/gdn/gdn_runtime';
import {
  GDN_KERNELS_F16,
  NothingUpGDNF16CPU,
  NothingUpGDNF16WebGPU,
  createNothingUpGDNF16Runtime,
  f16ToF32,
  manifestUsesF16Scales,
  matvecQ4_0Any,
  padScaleBytesForU32Upload,
  unpackF16Scales,
  unpackQ4_0Any,
  type GDNBundleManifestExt,
} from '@/lib/flagship/gdnF16Runtime';

/** Encode float32 number into IEEE-754 binary16 uint16 bit pattern (round-to-nearest-even). */
function f32ToF16Bits(val: number): number {
  const f32 = new Float32Array([val]);
  const u32 = new Uint32Array(f32.buffer)[0]!;
  const sign = (u32 >>> 16) & 0x8000;
  let exp = ((u32 >>> 23) & 0xff) - 127 + 15;
  let mant = u32 & 0x7fffff;
  if (exp <= 0) {
    if (exp < -10) return sign;
    mant = (mant | 0x800000) >>> (1 - exp);
    return sign | ((mant + 0x1000) >>> 13);
  }
  if (exp >= 31) return sign | 0x7c00 | (mant ? 1 : 0);
  return sign | (exp << 10) | ((mant + 0x1000) >>> 13);
}

function packQ4Matrix(
  weights: Float32Array,
  rows: number,
  cols: number,
  groupSize: number,
): { packed: Uint32Array; scalesF32: Float32Array; scalesF16: Uint16Array } {
  const wordsPerRow = cols / 8;
  const groupsPerRow = cols / groupSize;
  const packed = new Uint32Array(rows * wordsPerRow);
  const scalesF32 = new Float32Array(rows * groupsPerRow);
  const scalesF16 = new Uint16Array(rows * groupsPerRow);
  for (let r = 0; r < rows; r++) {
    for (let g = 0; g < groupsPerRow; g++) {
      let mx = 0;
      const base = r * cols + g * groupSize;
      for (let i = 0; i < groupSize; i++) mx = Math.max(mx, Math.abs(weights[base + i]!));
      const s = mx / 7.0;
      scalesF32[r * groupsPerRow + g] = s;
      scalesF16[r * groupsPerRow + g] = f32ToF16Bits(s);
      const inv = s > 0 ? 1 / s : 0;
      for (let wi = 0; wi < groupSize / 8; wi++) {
        let word = 0;
        for (let j = 0; j < 8; j++) {
          const w = weights[base + wi * 8 + j]!;
          const q = Math.max(-8, Math.min(7, Math.round(w * inv)));
          word |= ((q + 8) & 0xf) << (4 * j);
        }
        packed[r * wordsPerRow + g * (groupSize / 8) + wi] = word >>> 0;
      }
    }
  }
  return { packed, scalesF32, scalesF16 };
}

function buildMiniBundle(opts: {
  scaleDtype: 'f32' | 'f16';
  groupSizes?: Record<string, number>;
}): { manifest: GDNBundleManifestExt; buffer: ArrayBuffer } {
  const V = 16;
  const W = 16;
  const F = 32;
  const H = 2;
  const KV = 1;
  const hd = 8;
  const dH = 2;
  const dD = 8;
  const dK = 4;
  const dInner = dH * dD;

  const chunks: Uint8Array[] = [];
  let cursor = 0;
  const align16 = () => {
    const rem = cursor % 16;
    if (rem) {
      const pad = new Uint8Array(16 - rem);
      chunks.push(pad);
      cursor += pad.byteLength;
    }
  };
  const appendBytes = (arr: ArrayBufferView): number => {
    align16();
    const off = cursor;
    const u8 = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    chunks.push(new Uint8Array(u8));
    cursor += u8.byteLength;
    return off;
  };

  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return ((seed / 0xffffffff) - 0.5) * 0.2;
  };
  const randMat = (r: number, c: number) => {
    const out = new Float32Array(r * c);
    for (let i = 0; i < out.length; i++) out[i] = rand();
    return out;
  };
  const ones = (n: number) => new Float32Array(n).fill(1.0);
  const zeros = (n: number) => new Float32Array(n);

  const tensors: GDNBundleManifestExt['tensors'] = {};
  const addQ4 = (name: string, rows: number, cols: number) => {
    const gs = opts.groupSizes?.[name] ?? 16;
    const w = randMat(rows, cols);
    const { packed, scalesF32, scalesF16 } = packQ4Matrix(w, rows, cols, gs);
    const off = appendBytes(packed);
    const scalesArr = opts.scaleDtype === 'f16' ? scalesF16 : scalesF32;
    const sOff = appendBytes(scalesArr);
    tensors[name] = {
      dtype: 'q4_0',
      shape: [rows, cols],
      group_size: gs,
      scales_dtype: opts.scaleDtype,
      offset: off,
      bytes: packed.byteLength,
      scales_offset: sOff,
      scales_bytes: scalesArr.byteLength,
    };
  };
  const addF32 = (name: string, shape: number[], data: Float32Array) => {
    const off = appendBytes(data);
    tensors[name] = { dtype: 'f32', shape, offset: off, bytes: data.byteLength };
  };

  addQ4('tok.weight', V, W);
  addF32('ln_f.weight', [W], ones(W));

  // Layer 0: DeltaNet
  addF32('layers.0.ln1.weight', [W], ones(W));
  addF32('layers.0.ln2.weight', [W], ones(W));
  addQ4('layers.0.delta.qkv.weight', 3 * dInner, W);
  addF32('layers.0.delta.conv_w', [3 * dInner, dK, 1], randMat(3 * dInner, dK));
  addF32('layers.0.delta.conv_b', [3 * dInner], zeros(3 * dInner));
  addQ4('layers.0.delta.b_proj.weight', dH, W);
  addQ4('layers.0.delta.a_proj.weight', dH, W);
  addQ4('layers.0.delta.z_proj.weight', dInner, W);
  addF32('layers.0.delta.A_log', [dH], zeros(dH));
  addF32('layers.0.delta.dt_bias', [dH], zeros(dH));
  addF32('layers.0.delta.norm.weight', [dD], ones(dD));
  addQ4('layers.0.delta.out_proj.weight', W, dInner);
  addQ4('layers.0.mlp.gate.weight', F, W);
  addQ4('layers.0.mlp.up.weight', F, W);
  addQ4('layers.0.mlp.down.weight', W, F);

  // Layer 1: Full attention (GQA + qk_norm + softplus gate + value residual)
  addF32('layers.1.ln1.weight', [W], ones(W));
  addF32('layers.1.ln2.weight', [W], ones(W));
  addQ4('layers.1.attn.q_proj.weight', H * hd, W);
  addQ4('layers.1.attn.k_proj.weight', KV * hd, W);
  addQ4('layers.1.attn.v_proj.weight', KV * hd, W);
  addQ4('layers.1.attn.gate_proj.weight', H * hd, W);
  addQ4('layers.1.attn.proj.weight', W, H * hd);
  addF32('layers.1.attn.q_norm.weight', [hd], ones(hd));
  addF32('layers.1.attn.k_norm.weight', [hd], ones(hd));
  addF32('layers.1.attn.vmix', [1], new Float32Array([0.5]));
  addQ4('layers.1.mlp.gate.weight', F, W);
  addQ4('layers.1.mlp.up.weight', F, W);
  addQ4('layers.1.mlp.down.weight', W, F);

  align16();
  const full = new Uint8Array(cursor);
  let pos = 0;
  for (const ch of chunks) {
    full.set(ch, pos);
    pos += ch.byteLength;
  }

  const manifest: GDNBundleManifestExt = {
    format: 'nothingup-gdn-q4-v1',
    group_size: 16,
    scales_dtype: opts.scaleDtype,
    total_bytes: full.byteLength,
    model: {
      vocab_size: V,
      hidden_size: W,
      intermediate_size: F,
      num_hidden_layers: 2,
      layer_types: ['linear_attention', 'full_attention'],
      num_attention_heads: H,
      num_key_value_heads: KV,
      head_dim: hd,
      max_position_embeddings: 64,
      rms_norm_eps: 1e-5,
      positions: 'nope',
      rope_theta: 10000,
      qk_norm: true,
      value_residual: true,
      attn_gate: 'softplus',
      feed_forward: 'swiglu',
      tie_word_embeddings: true,
      deltanet_heads: dH,
      deltanet_head_dim: dD,
      deltanet_conv: dK,
      allow_neg_eigval: true,
    },
    tensors,
  };
  return { manifest, buffer: full.buffer };
}

describe('GDN f16-scale runtime & WGSL shader', () => {
  it('converts IEEE-754 binary16 values accurately including edge cases', () => {
    expect(f16ToF32(0x0000)).toBe(0);
    expect(Object.is(f16ToF32(0x8000), -0)).toBe(true);
    expect(f16ToF32(0x3c00)).toBe(1.0);
    expect(f16ToF32(0xc000)).toBe(-2.0);
    expect(f16ToF32(0x7c00)).toBe(Infinity);
    expect(f16ToF32(0xfc00)).toBe(-Infinity);
    expect(Number.isNaN(f16ToF32(0x7e00))).toBe(true);
    // Smallest positive subnormal: 2^-24
    expect(f16ToF32(0x0001)).toBeCloseTo(2 ** -24, 12);
    const decoded = unpackF16Scales(new Uint16Array([0x3c00, 0x3800, 0x4000]));
    expect(Array.from(decoded)).toEqual([1.0, 0.5, 2.0]);
  });

  it('uses WGSL unpack2x16float without requiring shader-f16 extension', () => {
    expect(GDN_KERNELS_F16).toContain('unpack2x16float');
    expect(GDN_KERNELS_F16).not.toMatch(/enable\s+f16\s*;/);
    expect(GDN_KERNELS_F16).toContain('scales_is_f16');
  });

  it('detects f16 manifests cleanly while preserving f32 backward compatibility', () => {
    const f32 = buildMiniBundle({ scaleDtype: 'f32' });
    const f16 = buildMiniBundle({ scaleDtype: 'f16' });
    expect(manifestUsesF16Scales(f32.manifest)).toBe(false);
    expect(manifestUsesF16Scales(f16.manifest)).toBe(true);

    const omitted: GDNBundleManifestExt = {
      ...f32.manifest,
      tensors: Object.fromEntries(
        Object.entries(f32.manifest.tensors).map(([k, v]) => {
          const { scales_dtype: _ignored, ...rest } = v;
          return [k, rest];
        }),
      ),
    };
    delete omitted.scales_dtype;
    expect(manifestUsesF16Scales(omitted)).toBe(false);
  });

  it('unpacks and matvecs f16-scale Q4_0 tensors within < 1e-3 of f32 scales', () => {
    const rows = 32;
    const cols = 64;
    const w = new Float32Array(rows * cols);
    for (let i = 0; i < w.length; i++) w[i] = Math.sin(i * 0.37) * 0.12;
    const { packed, scalesF32, scalesF16 } = packQ4Matrix(w, rows, cols, 8);
    const t32 = { dtype: 'q4_0' as const, rows, cols, groupSize: 8, scalesDtype: 'f32' as const, packed, scalesF32 };
    const t16 = { dtype: 'q4_0' as const, rows, cols, groupSize: 8, scalesDtype: 'f16' as const, packed, scalesF16 };

    const d32 = unpackQ4_0Any(t32);
    const d16 = unpackQ4_0Any(t16);
    let maxDeqDiff = 0;
    for (let i = 0; i < d32.length; i++) maxDeqDiff = Math.max(maxDeqDiff, Math.abs(d32[i]! - d16[i]!));
    expect(maxDeqDiff).toBeLessThan(1e-3);

    const x = new Float32Array(cols);
    for (let i = 0; i < cols; i++) x[i] = Math.cos(i * 0.21);
    const y32 = matvecQ4_0Any(t32, x);
    const y16 = matvecQ4_0Any(t16, x);
    let maxMvDiff = 0;
    for (let i = 0; i < rows; i++) maxMvDiff = Math.max(maxMvDiff, Math.abs(y32[i]! - y16[i]!));
    expect(maxMvDiff).toBeLessThan(1e-3);
  });

  it('matches NothingUpGDNCPU logits to < 1e-3 with f16 scales and cuts scales_bytes by 50%', () => {
    const b32 = buildMiniBundle({ scaleDtype: 'f32' });
    const b16 = buildMiniBundle({ scaleDtype: 'f16' });

    for (const [name, e32] of Object.entries(b32.manifest.tensors)) {
      if (e32.dtype === 'q4_0') {
        expect(b16.manifest.tensors[name]!.scales_bytes! * 2).toBe(e32.scales_bytes);
      }
    }

    const cpu32 = new NothingUpGDNCPU(b32.manifest as unknown as GDNBundleManifest, b32.buffer);
    const cpu16 = new NothingUpGDNF16CPU(b16.manifest, b16.buffer);

    let l32: Float32Array = new Float32Array(0);
    let l16: Float32Array = new Float32Array(0);
    for (const tok of [1, 5, 11]) {
      l32 = cpu32.step(tok);
      l16 = cpu16.step(tok);
    }
    let maxLogitDiff = 0;
    for (let i = 0; i < l32.length; i++) {
      maxLogitDiff = Math.max(maxLogitDiff, Math.abs(l32[i]! - l16[i]!));
    }
    expect(maxLogitDiff).toBeLessThan(1e-3);
  });

  it('supports mixed per-tensor group sizes and safely pads odd f16 scale byte counts', () => {
    const mixed = buildMiniBundle({
      scaleDtype: 'f16',
      groupSizes: {
        'tok.weight': 16,
        'layers.0.mlp.up.weight': 8,
        'layers.1.attn.q_proj.weight': 8,
      },
    });
    const cpu = new NothingUpGDNF16CPU(mixed.manifest, mixed.buffer);
    const logits = cpu.prefill([2, 7]);
    expect(logits.length).toBe(16);
    for (const v of logits) expect(Number.isFinite(v)).toBe(true);

    // 1 group of f16 = 2 bytes at end of buffer must zero-pad cleanly to >= 16 bytes for WebGPU array<u32>
    const tiny = new Uint16Array([0x3c00]).buffer;
    const padded = padScaleBytesForU32Upload(tiny, 0, 2);
    expect(padded.byteLength).toBe(16);
    const words = new Uint32Array(padded.buffer);
    expect(words[0]).toBe(0x3c00);
    expect(words[1]).toBe(0);
  });

  it('keeps WGSL workgroup storage well under WebGPU 16 KiB limit and avoids non-uniform barrier returns', () => {
    // No 8192-float workgroup score array that blew past WebGPU's 16 KiB default / 32 KiB Metal limit
    expect(GDN_KERNELS_F16).not.toContain('array<f32, 8192>');

    // Total workgroup storage declared across the entire module stays well below 16,384 bytes
    let totalWorkgroupBytes = 0;
    for (const m of GDN_KERNELS_F16.matchAll(/var<workgroup>\s+\w+\s*:\s*(?:array<f32,\s*(\d+)>|f32)\s*;/g)) {
      totalWorkgroupBytes += m[1] ? Number(m[1]) * 4 : 4;
    }
    expect(totalWorkgroupBytes).toBeGreaterThan(0);
    expect(totalWorkgroupBytes).toBeLessThan(8192);

    // No non-uniform lid.x (`d >= ...`) early return before workgroupBarrier()
    expect(GDN_KERNELS_F16).not.toMatch(/if\s*\([^)]*\bd\s*>=\s*[^)]*\)\s*\{\s*return\s*;\s*\}/);

    // No WGSL reserved keywords used as variable names (e.g. `let active = ...`)
    expect(GDN_KERNELS_F16).not.toMatch(/\b(?:let|var)\s+active\b/);

    // Includes matvec_q4_64 fast path for K <= 512
    expect(GDN_KERNELS_F16).toContain('fn matvec_q4_64(');
    expect(GDN_KERNELS_F16).toContain('@workgroup_size(64)');
  });

  it('snapshots and restores NothingUpGDNF16CPU state bit-identically across divergent branches', () => {
    const b16 = buildMiniBundle({ scaleDtype: 'f16' });
    const cpu = new NothingUpGDNF16CPU(b16.manifest, b16.buffer);
    const ref = new NothingUpGDNF16CPU(b16.manifest, b16.buffer);

    for (const t of [1, 5, 11]) cpu.step(t, { skipLogits: true });
    const snap = cpu.snapshot();
    expect(snap.seqPos).toBe(3);

    // Diverge onto a throwaway branch (simulating <think> tokens)
    for (const t of [3, 9, 2, 14]) cpu.step(t);

    // Restore snapshot and continue on branch A: [7, 13]
    cpu.restore(snap);
    cpu.step(7, { skipLogits: true });
    const logitsA = cpu.step(13);

    for (const t of [1, 5, 11, 7]) ref.step(t, { skipLogits: true });
    const refA = ref.step(13);
    expect(Array.from(logitsA)).toEqual(Array.from(refA));

    // Restore the SAME snapshot again for branch B: [4, 6] (must not have been mutated)
    cpu.restore(snap);
    cpu.step(4, { skipLogits: true });
    const logitsB = cpu.step(6);

    ref.reset();
    for (const t of [1, 5, 11, 4]) ref.step(t, { skipLogits: true });
    const refB = ref.step(6);
    expect(Array.from(logitsB)).toEqual(Array.from(refB));
  });

  it('snapshots/restores WebGPU state buffers and logs a warning on WebGPU fallback', async () => {
    const b16 = buildMiniBundle({ scaleDtype: 'f16' });
    const createdBuffers: Array<{ destroyed: boolean; size: number }> = [];
    const copies: Array<{ size: number }> = [];
    let submitCount = 0;

    const mockDevice = {
      queue: {
        writeBuffer: () => {},
        submit: () => {
          submitCount += 1;
        },
      },
      createBuffer: (desc: { size: number; usage: number }) => {
        const backing = new ArrayBuffer(desc.size);
        const rec = { destroyed: false, size: desc.size };
        createdBuffers.push(rec);
        return {
          mapAsync: async () => {},
          getMappedRange: () => backing,
          unmap: () => {},
          destroy: () => {
            rec.destroyed = true;
          },
        };
      },
      createShaderModule: () => ({ getCompilationInfo: async () => ({ messages: [] }) }),
      createComputePipelineAsync: async () => ({ getBindGroupLayout: () => ({}) }),
      createCommandEncoder: () => ({
        beginComputePass: () => ({
          setPipeline: () => {},
          setBindGroup: () => {},
          dispatchWorkgroups: () => {},
          end: () => {},
        }),
        copyBufferToBuffer: (_s: unknown, _so: number, _d: unknown, _do: number, size: number) => {
          copies.push({ size });
        },
        finish: () => ({}),
      }),
      createBindGroup: () => ({}),
      destroy: () => {},
    };

    const prevNav = (globalThis as { navigator?: unknown }).navigator;
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        gpu: {
          requestAdapter: async () => ({
            requestDevice: async () => mockDevice,
          }),
        },
      },
    });
    try {
      const rt = await createNothingUpGDNF16Runtime(b16.manifest, b16.buffer, { preferWebGPU: true });
      expect(rt.backend).toBe('webgpu');
      expect(rt).toBeInstanceOf(NothingUpGDNF16WebGPU);
      const gpuRt = rt as NothingUpGDNF16WebGPU;
      await gpuRt.step(1, { skipLogits: true });
      await gpuRt.step(2, { skipLogits: true });

      const copiesBeforeSnap = copies.length;
      const snap = gpuRt.snapshot();
      expect(snap.seqPos).toBe(2);
      // 1 DeltaNet layer (convBuf + deltaState) + 1 Attention layer (kCache + vCache) = 4 GPU copies
      expect(snap.stateBuffers.length).toBe(2);
      expect(snap.kvBuffers.length).toBe(2);
      expect(copies.length - copiesBeforeSnap).toBe(4);

      const copiesBeforeRestore = copies.length;
      gpuRt.restore(snap);
      expect(copies.length - copiesBeforeRestore).toBe(4);
      expect(submitCount).toBeGreaterThanOrEqual(4);

      gpuRt.destroy();
      expect(snap.destroyed).toBe(true);
      expect(createdBuffers.every((b) => b.destroyed)).toBe(true);
    } finally {
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: prevNav });
    }

    // Verify fallback emits a console.warn when WebGPU init fails
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        gpu: {
          requestAdapter: async () => {
            throw new Error('simulated WebGPU failure');
          },
        },
      },
    });
    try {
      const rt = await createNothingUpGDNF16Runtime(b16.manifest, b16.buffer, { preferWebGPU: true });
      expect(rt.backend).toBe('cpu');
      expect(typeof rt.snapshot).toBe('function');
      expect(typeof rt.restore).toBe('function');
      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(String(warnSpy.mock.calls[0]?.[0])).toContain('falling back to CPU');
    } finally {
      warnSpy.mockRestore();
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: prevNav });
    }
  });
});
