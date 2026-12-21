// Pre-bake-off architectural blueprint for Nothing Up's next model: the 400M hull.
// Details how we plan to test and integrate five follow-on improvements from Songlin Yang's
// 2025-2026 research into a controlled pre-flight bake-off before locking Charter v1.

export interface UpgradeItem {
  id: string;
  number: string;
  arm: string;
  name: string;
  paperTag: string;
  paperUrl: string;
  priority: 'Drop-in first' | 'High value' | 'Lookout towers' | 'Long-context bet' | 'Layer placement / distill';
  targetComponent: string;
  summary: string;
  howWeImplement: string;
  bakeOffTest: string;
  browserTradeoff: string;
}

export interface BakeOffArm {
  arm: string;
  name: string;
  linearMixer: string;
  lookoutAttention: string;
  layerPlacement: string;
  primaryQuestion: string;
  gateMetric: string;
}

export const MODEL_400M_STATS = [
  {
    value: '~400M',
    label: 'Target Parameter Scale',
    sub: '4× Ned Kelly 100M capacity; ~240–260 MB at INT4-g64 QAT',
  },
  {
    value: '5 Upgrades',
    label: 'Songlin Yang Research Track',
    sub: 'KDA · Gated DeltaNet-2 · PaTH-FoX · Log-Linear GDN · KL-Guided Selection',
  },
  {
    value: '16K–32K',
    label: 'Target Context Window',
    sub: 'Long MCP tool catalogues & multi-turn browser/local agent chains',
  },
  {
    value: '6 Arms',
    label: 'Controlled Pre-Flight Bake-Off',
    sub: '1 baseline control + 5 isolated arms before locking the winning hull',
  },
];

export const MODEL_400M_UPGRADES: UpgradeItem[] = [
  {
    id: 'kda',
    number: '01',
    arm: 'Arm 1',
    name: 'Kimi Delta Attention (KDA) via Fused FLA Kernel',
    paperTag: 'arXiv:2510.26692 · Kimi Linear',
    paperUrl: 'https://arxiv.org/abs/2510.26692',
    priority: 'Drop-in first',
    targetComponent: '80% Linear Layers (`DeltaNet`, `channel=True`)',
    summary:
      'Replaces Gated DeltaNet’s single scalar decay gate per head with fine-grained, channel-wise decay so individual dimensions of the recurrent memory matrix can forget or retain independently.',
    howWeImplement:
      'We already have a PyTorch reference for KDA inside `nothingup-engine` (`DeltaNet(..., channel=True)` calling `delta_rule_channel_torch` in `gpt_torch_ext_ssm.py`). For the 400M bake-off, we wire that path directly to `fla`’s fused Triton `chunk_kda` kernel with `cu_seqlens` document-boundary masking so it trains at full RTX 5090 speed instead of falling back to pure PyTorch.',
    bakeOffTest:
      'Race Arm 1 (`KDA` + `NoPE`, same parameter budget and `allow_neg_eigval=true`) head-to-head against Arm 0 (`Gated DeltaNet` + `NoPE`) on 2K/4K validation BPB, BFCL multi-turn state tracking, and JSON argument overwrites.',
    browserTradeoff:
      'Zero memory penalty: keeps the exact same O(1) recurrent state footprint in WebGPU as Ned Kelly 100M’s Gated DeltaNet.',
  },
  {
    id: 'gated-deltanet-2',
    number: '02',
    arm: 'Arm 2',
    name: 'Gated DeltaNet-2 (Decoupled Erase & Write Gates)',
    paperTag: 'arXiv:2605.22791 · Gated DeltaNet-2',
    paperUrl: 'https://arxiv.org/abs/2605.22791',
    priority: 'High value',
    targetComponent: '80% Linear Layers (Recurrent State Update)',
    summary:
      'Standard Gated DeltaNet ties memory erasure and new-value writing together through a single scalar β_t. Gated DeltaNet-2 decouples them into independent channel-wise erase (b_t) and write (w_t) gates alongside channel-wise decay.',
    howWeImplement:
      'Add a decoupled-gate mixer mode alongside `DeltaNet` in `gpt_torch_ext_ssm.py` (separate projections for channel-wise erase `b_proj` and write `w_proj`, backed by custom/FLA chunked Triton kernels and bit-exact `forward_step` recurrence for inference and WebGPU export).',
    bakeOffTest:
      'Compare directly against both Arm 0 (scalar Gated DeltaNet) and Arm 1 (KDA) on RULER multi-needle retrieval, exact key-value state editing, and multi-turn tool-schema retention under tight token budgets.',
    browserTradeoff:
      'Still O(1) state memory; adds only one extra lightweight linear projection per layer (~1–2% decode compute overhead in WebGPU Q4).',
  },
  {
    id: 'path-fox',
    number: '03',
    arm: 'Arm 3',
    name: 'PaTH Attention (+ FoX Forget Gate) on Lookout Towers',
    paperTag: 'NeurIPS 2025 · arXiv:2505.16381 + arXiv:2503.02130',
    paperUrl: 'https://arxiv.org/abs/2505.16381',
    priority: 'Lookout towers',
    targetComponent: '20% Full-Attention Lookout Layers (replacing NoPE)',
    summary:
      'Replaces static RoPE or bare NoPE on the full-attention lookout layers with data-dependent accumulated Householder positional transforms (PaTH), optionally paired with a data-dependent softmax forget gate (FoX / PaTH-FoX).',
    howWeImplement:
      'Swap `positions: nope` on the full-attention towers in `AttnX` (`gpt_torch_ext_layers.py`) for FLA’s blockwise `PaTH` kernel (and test a `PaTH-FoX` sub-arm adding a scalar log-decay bias to SDPA logits), keeping the 80% linear backbone identical to Arm 0.',
    bakeOffTest:
      'Measure 2K → 8K → 16K/32K zero-shot length extrapolation, multi-hop retrieval (RULER), and strict instruction following (IFEval / Multi-IF) vs. Ned Kelly’s zero-overhead NoPE lookout towers.',
    browserTradeoff:
      'Moderate shader complexity: requires implementing Householder step accumulation inside our custom WebGPU Q4 attention kernel for the 20% lookout layers—promoted only if long-context gains clearly beat NoPE.',
  },
  {
    id: 'log-linear-gdn',
    number: '04',
    arm: 'Arm 4',
    name: 'Log-Linear Gated DeltaNet (Hierarchical O(log T) Memory)',
    paperTag: 'ICLR 2026 · arXiv:2506.04761',
    paperUrl: 'https://arxiv.org/abs/2506.04761',
    priority: 'Long-context bet',
    targetComponent: 'Linear Layers at 16K–32K+ Context',
    summary:
      'Replaces Gated DeltaNet’s single fixed-size recurrent state matrix with a logarithmically growing hierarchy of states (O(log T) buckets spanning short-, medium-, and long-horizon memory).',
    howWeImplement:
      'Prototype a hierarchical state wrapper over Gated DeltaNet (using FLA’s log-linear chunking schedule) and run a dedicated 8K → 32K long-context bake-off stress test with dense 50–100 tool MCP menus and long multi-turn code/tool logs.',
    bakeOffTest:
      'Test whether O(log T) hierarchical memory eliminates fixed-state saturation on 16K–32K RULER and long-menu BFCL/When2Call tasks where a single fixed-size state matrix starts dropping earlier schemas.',
    browserTradeoff:
      'Uses O(log T) state RAM instead of O(1) (~14–15 hierarchical state slots at 32K—still far smaller than full KV caches, and easily bounded inside a browser tab).',
  },
  {
    id: 'kl-hybrid-selection',
    number: '05',
    arm: 'Arm 5',
    name: 'KL-Guided Hybrid Layer Selection (Non-Uniform Placement / Distillation)',
    paperTag: 'ICLR 2026 · arXiv:2512.20569',
    paperUrl: 'https://arxiv.org/abs/2512.20569',
    priority: 'Layer placement / distill',
    targetComponent: 'Global Hybrid Layer Map (`model.layout`)',
    summary:
      'Instead of placing full-attention lookout towers on a blind uniform 4:1 stride, uses per-layer KL-divergence sensitivity to choose exactly which depths need softmax attention—and optionally bootstraps the 400M hybrid via distillation.',
    howWeImplement:
      'Run a cheap dense-400M pilot (or open teacher) through our KL sensitivity probe to score every layer’s attention replaceability, emit a custom `model.layout` placement schedule, and race that non-uniform layout against a uniform 4:1 stride at the exact same 20% attention budget.',
    bakeOffTest:
      'Measure whether KL-placed lookout towers beat uniform 4:1 placement on tool-calling accuracy and recall at identical FLOPs and KV-cache memory—and test if a short KL-distilled warm start beats pure from-scratch training.',
    browserTradeoff:
      'Zero inference overhead: same exact count of linear and attention layers at serving time, just placed where they earn the highest accuracy per byte of KV cache.',
  },
];

export const MODEL_400M_ARMS: BakeOffArm[] = [
  {
    arm: 'Arm 0',
    name: 'Control (Ned Kelly v1 Scaled)',
    linearMixer: 'Gated DeltaNet (scalar gate, allow_neg_eigval)',
    lookoutAttention: 'NoPE GQA + Softplus Gate + QK-Norm',
    layerPlacement: 'Uniform 4:1 stride',
    primaryQuestion: 'Clean 400M baseline carrying over Charter v10’s exact winning recipe.',
    gateMetric: 'Reference BPB, tok/s, BFCL & RULER',
  },
  {
    arm: 'Arm 1',
    name: 'KDA Channel-Wise Decay',
    linearMixer: 'Kimi Delta Attention (`chunk_kda` Triton)',
    lookoutAttention: 'NoPE GQA (unchanged)',
    layerPlacement: 'Uniform 4:1 stride',
    primaryQuestion: 'Does channel-wise decay beat scalar Gated DeltaNet at equal throughput?',
    gateMetric: '≥ +1.5% BFCL / RULER, ≤ 5% tok/s tax',
  },
  {
    arm: 'Arm 2',
    name: 'Gated DeltaNet-2',
    linearMixer: 'Decoupled channel erase (b_t) & write (w_t)',
    lookoutAttention: 'NoPE GQA (unchanged)',
    layerPlacement: 'Uniform 4:1 stride',
    primaryQuestion: 'Does decoupling erase & write beat KDA on multi-turn state edits?',
    gateMetric: 'Win RULER + multi-turn JSON overwrite',
  },
  {
    arm: 'Arm 3',
    name: 'PaTH / PaTH-FoX Lookouts',
    linearMixer: 'Best linear mixer (Arm 0 / 1 / 2)',
    lookoutAttention: 'PaTH (+ FoX forget gate) on 20% towers',
    layerPlacement: 'Uniform 4:1 stride',
    primaryQuestion: 'Do data-dependent Householder positions justify WebGPU shader complexity?',
    gateMetric: 'Clear 8K→32K extrapolation win vs NoPE',
  },
  {
    arm: 'Arm 4',
    name: 'Log-Linear Hierarchical State',
    linearMixer: 'Log-Linear Gated DeltaNet (O(log T) state)',
    lookoutAttention: 'NoPE GQA (unchanged)',
    layerPlacement: 'Uniform 4:1 stride',
    primaryQuestion: 'Does O(log T) memory cure state saturation on 16K–32K MCP tool menus?',
    gateMetric: '16K–32K RULER & long-menu When2Call',
  },
  {
    arm: 'Arm 5',
    name: 'KL-Guided Layer Map (+ Winner Combo)',
    linearMixer: 'Winning linear mixer from Arms 1–4',
    lookoutAttention: 'Winning lookout mixer (NoPE vs PaTH-FoX)',
    layerPlacement: 'KL-sensitivity custom `model.layout`',
    primaryQuestion: 'Does non-uniform KL layer placement beat uniform 4:1 at identical KV cost?',
    gateMetric: 'Beats uniform stride on Core 24 + QAT parity',
  },
];

export const MODEL_400M_GATES = [
  'Same Charter v10 training hygiene locked across all 6 arms: BF16, z-loss 1e-4, doc_mask=true (cu_seqlens), AdamW + EMA, WSD schedule, and 100% commercial-clean corpus.',
  'Each arm trains on an identical 4B–8B bake-off budget before promoting any upgrade into the full 400M charter.',
  'INT4-g64 QAT retention check: no upgrade ships if 4-bit browser quantization erases its BF16 gain.',
  'WebGPU parity gate: every promoted mixer must have a clean, bit-verified O(1) or O(log T) recurrent shader path for single-tab offline inference.',
];
