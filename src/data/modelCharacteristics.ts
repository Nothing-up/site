// Verified architectural DNA registry for tracked Sub-1B (and key >1B) leaderboard models.
// Enables slicing, filtering, and comparing benchmark scores by sequence mixer, attention layer ratio,
// residual stream scaling/norm topology, QK-Norm, positional encoding, depth shape, and training stage.
// Layer counts, widths, and attention layer indices are cross-checked against Hugging Face configs and
// nothingup-engine telemetry (undercard-rounds678).

import type { FleetModel } from '@/lib/fleetBoard';

export type MixerFamily =
  | 'dense_transformer'
  | 'mamba_hybrid'
  | 'parallel_mamba_attn'
  | 'gdn_hybrid'
  | 'shortconv_hybrid'
  | 'pure_mamba';

export type AttentionPattern =
  | 'full_100'
  | 'swa_global'
  | 'parallel_hybrid'
  | 'sparse_20_38'
  | 'ultra_sparse_lt15'
  | 'none_0';

export type ResidualTopology =
  | 'mup_scaled'
  | 'sandwich_peri_norm'
  | 'pre_rmsnorm'
  | 'parallel_residual'
  | 'pre_layernorm';

export type QkNormSetting = 'yes' | 'no' | 'na';

export type PositionalEncoding = 'rope' | 'hybrid_nope' | 'learned_partial' | 'none_ssm';

export type TrainingStage = 'base' | 'instruct' | 'reasoning' | 'tool_calling';

export type DepthShape = 'deep_narrow' | 'balanced' | 'shallow_wide';

export type TraitAxisKey =
  | 'mixer'
  | 'attention'
  | 'residual'
  | 'qkNorm'
  | 'posEncoding'
  | 'stage'
  | 'shape';

export interface ModelCharacteristics {
  mixer: MixerFamily;
  attention: AttentionPattern;
  residual: ResidualTopology;
  qkNorm: QkNormSetting;
  posEncoding: PositionalEncoding;
  stage: TrainingStage;
  shape: DepthShape;
  layers?: number;
  width?: number;
  attnLayers?: number;
  /** Short technical note explaining notable architectural choices (e.g. "28 Mamba-2 + 4 GQA · residual_multiplier"). */
  note: string;
  /** True when explicitly verified in the registry rather than heuristically inferred. */
  verified: boolean;
}

export interface TraitOptionMeta {
  value: string;
  label: string;
  shortLabel: string;
  hint: string;
}

export interface TraitAxisMeta {
  key: TraitAxisKey;
  label: string;
  shortLabel: string;
  question: string;
  options: readonly TraitOptionMeta[];
}

export const TRAIT_AXES: readonly TraitAxisMeta[] = [
  {
    key: 'mixer',
    label: 'Sequence Mixer',
    shortLabel: 'Mixer',
    question: 'How each layer mixes information across tokens: running summary (SSM / DeltaNet / ShortConv) vs. full lookback (Transformer attention).',
    options: [
      { value: 'dense_transformer', label: 'Dense Transformer', shortLabel: 'Dense Attn', hint: '100% softmax attention layers (GQA or MHA)' },
      { value: 'mamba_hybrid', label: 'Mamba-2 Hybrid', shortLabel: 'Mamba-2 Hyb', hint: 'Sequential Mamba-2 SSM layers interleaved with sparse attention (e.g. Granite-4.0-H)' },
      { value: 'parallel_mamba_attn', label: 'Parallel Mamba+Attn', shortLabel: 'Parallel H1', hint: 'Mamba-2 and attention heads running side-by-side inside every layer (Falcon-H1)' },
      { value: 'gdn_hybrid', label: 'Gated DeltaNet Hybrid', shortLabel: 'GDN Hybrid', hint: '3:1 or 4:1 linear Gated DeltaNet recurrence + full-attention lookout towers (Ned Kelly, Qwen3.5, Olmicro)' },
      { value: 'shortconv_hybrid', label: 'ShortConv Hybrid', shortLabel: 'ShortConv', hint: 'Double-gated short convolution blocks interleaved with GQA (Liquid LFM2 / LFM2.5)' },
      { value: 'pure_mamba', label: 'Pure Mamba SSM', shortLabel: 'Pure Mamba', hint: '0 attention layers — pure state-space recurrence (Mamba-130M / 370M)' },
    ],
  },
  {
    key: 'residual',
    label: 'Residual Stream & Norm',
    shortLabel: 'Residual',
    question: 'How layers pass and rescale their running signal from bottom to top — keeping signals balanced across deep stacks.',
    options: [
      { value: 'mup_scaled', label: 'μP Scaled Residual', shortLabel: 'μP Residual', hint: 'Explicit residual/depth multipliers (Granite residual_multiplier, MiniCPM scale_depth, Falcon-H1 μP)' },
      { value: 'sandwich_peri_norm', label: 'Sandwich / Peri-Norm', shortLabel: 'Peri-Norm', hint: 'Both pre- and post-sublayer RMSNorm around attention and FFN (Gemma-3, OLMo-2/3)' },
      { value: 'pre_rmsnorm', label: 'Standard Pre-RMSNorm', shortLabel: 'Pre-RMSNorm', hint: 'Canonical Llama-style x + f(RMSNorm(x)) residual stream' },
      { value: 'parallel_residual', label: 'Parallel Attn+MLP', shortLabel: 'Parallel Res', hint: 'Attention and FFN both read the same normalised residual in parallel (Pythia / GPT-NeoX)' },
      { value: 'pre_layernorm', label: 'Pre-LayerNorm', shortLabel: 'Pre-LN', hint: 'Classic GPT-2 pre-LayerNorm additive residual' },
    ],
  },
  {
    key: 'attention',
    label: 'Attention Layers',
    shortLabel: 'Attention',
    question: 'What share of layers can look directly back at any earlier word — trading speed and memory against exact recall.',
    options: [
      { value: 'full_100', label: '100% Full Attention', shortLabel: '100% Attn', hint: 'Every layer runs full causal self-attention (GQA/MHA)' },
      { value: 'swa_global', label: '5:1 Sliding Window + Global', shortLabel: '5:1 SWA', hint: '5 local sliding-window layers per 1 global attention layer (Gemma-3)' },
      { value: 'parallel_hybrid', label: 'Parallel Attn + SSM', shortLabel: 'Attn ∥ SSM', hint: 'Attention heads run in parallel with Mamba-2 heads in every block (Falcon-H1)' },
      { value: 'sparse_20_38', label: '20–38% Sparse Lookouts', shortLabel: '20–38% Attn', hint: 'Sparse full-attention towers at 4:1, 3:1, or 6/16 cadence (Ned Kelly, Qwen3.5, Olmicro, LFM2)' },
      { value: 'ultra_sparse_lt15', label: '<15% Ultra-Sparse Attn', shortLabel: '<15% Attn', hint: 'Minimal attention towers — e.g. 4 of 32 layers (12.5%) in Granite-4.0-H-350M' },
      { value: 'none_0', label: '0% Attention (Pure SSM)', shortLabel: '0% Attn', hint: 'No softmax attention layers anywhere in the stack' },
    ],
  },
  {
    key: 'qkNorm',
    label: 'QK-Norm Stability',
    shortLabel: 'QK-Norm',
    question: 'Whether a model rescales its lookup vectors before matching words — a simple stabiliser that prevents attention scores from spiking.',
    options: [
      { value: 'yes', label: 'With QK-Norm', shortLabel: 'QK-Norm', hint: 'Applies RMSNorm/L2 norm to Q and K projections (Qwen3/3.5, Ned Kelly, Gemma-3, LFM2, Maincoder, Hunyuan, MobileLLM-R1)' },
      { value: 'no', label: 'No QK-Norm', shortLabel: 'No QK-Norm', hint: 'Standard unnormalised Q/K dot products (Granite-4.0, Llama-3.2, SmolLM2, Falcon3, Qwen2.5, Pythia)' },
      { value: 'na', label: 'N/A (No Attention)', shortLabel: 'No Attn', hint: 'Pure recurrent SSM with no Q·K attention layers' },
    ],
  },
  {
    key: 'posEncoding',
    label: 'Positional Encoding',
    shortLabel: 'Positions',
    question: 'How the model tracks word order — explicit rotation markers (RoPE), or letting recurrent summary layers carry the order implicitly (NoPE).',
    options: [
      { value: 'rope', label: 'RoPE / LongRoPE', shortLabel: 'RoPE', hint: 'Rotary positional embeddings on attention layers' },
      { value: 'hybrid_nope', label: 'Hybrid NoPE', shortLabel: 'Hybrid NoPE', hint: 'No positional embeddings on sparse attention lookouts; recurrence/SSM provides order (Ned Kelly, Granite-4.0-H)' },
      { value: 'learned_partial', label: 'Partial RoPE / Learned Abs', shortLabel: 'Partial/Abs', hint: 'GPT-2 learned absolute embeddings or Pythia 25%-dim partial RoPE' },
      { value: 'none_ssm', label: 'Recurrent Implicit (SSM)', shortLabel: 'SSM Implicit', hint: 'Pure Mamba state-space ordering without positional embeddings' },
    ],
  },
  {
    key: 'stage',
    label: 'Training Stage',
    shortLabel: 'Stage',
    question: 'Whether a checkpoint is raw pretrained weights or has already been coached for chat, reasoning, or tool calling.',
    options: [
      { value: 'base', label: 'Base (Pretrained Only)', shortLabel: 'Base', hint: 'Raw pretrained weights — judge with the Pretrained Base lens, not chat or JSON polish.' },
      { value: 'instruct', label: 'Instruct / Chat SFT', shortLabel: 'Instruct', hint: 'Instruction-tuned / chat post-trained release' },
      { value: 'reasoning', label: 'Reasoning / RL', shortLabel: 'Reasoning/RL', hint: 'Post-trained with verifiable practice / step-by-step reasoning (<think>) or multi-stage RL' },
      { value: 'tool_calling', label: 'Tool-Calling Specialist', shortLabel: 'Tool-Calling', hint: 'Dedicated function-calling / MCP tuned checkpoint' },
    ],
  },
  {
    key: 'shape',
    label: 'Depth / Aspect Shape',
    shortLabel: 'Shape',
    question: 'Whether a model stacks many narrow layers (deep) or fewer wide layers (shallow) for the same total parameter budget.',
    options: [
      { value: 'deep_narrow', label: 'Deep & Narrow', shortLabel: 'Deep/Narrow', hint: 'High depth-to-width aspect ratio (e.g. 24–44L with narrower width: SmolLM2, Ned Kelly, Falcon-H1, Granite-4.0-H)' },
      { value: 'balanced', label: 'Balanced Aspect', shortLabel: 'Balanced', hint: 'Mid-ratio depth and width (e.g. 18–32L × 896–2048w)' },
      { value: 'shallow_wide', label: 'Shallow & Wide', shortLabel: 'Shallow/Wide', hint: 'Fewer, wider layers (e.g. 6–18L: LFM2 16L, Olmicro 10–15L, Falcon3-1B 18L×2048w, Pythia-1B 16L×2048w)' },
    ],
  },
] as const;

export function traitAxisMeta(key: TraitAxisKey): TraitAxisMeta {
  return TRAIT_AXES.find((a) => a.key === key) ?? TRAIT_AXES[0];
}

export function traitOptionMeta(axis: TraitAxisKey, value: string): TraitOptionMeta {
  const found = traitAxisMeta(axis).options.find((o) => o.value === value);
  return found ?? { value, label: value, shortLabel: value, hint: '' };
}

interface VerifiedEntry {
  /** Lowercased substrings matched against model_key or name (most specific entries first). */
  match: string[];
  spec: Omit<ModelCharacteristics, 'verified'>;
}

// Ordered most-specific first so e.g. `granite-4.0-h-350m` matches before `granite-4.0-350m`.
const VERIFIED_REGISTRY: readonly VerifiedEntry[] = [
  // ---- Nothing Up Flagship ----
  {
    match: ['ned-kelly-100m', 'ned kelly 100m'],
    spec: {
      mixer: 'gdn_hybrid',
      attention: 'sparse_20_38',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'hybrid_nope',
      stage: 'reasoning',
      shape: 'deep_narrow',
      layers: 25,
      width: 512,
      attnLayers: 5,
      note: '4:1 Hybrid (20 Gated DeltaNet + 5 NoPE QK-Norm attention towers) · SFT + KL-DPO + Dr. GRPO RLVR',
    },
  },
  // ---- IBM Granite 4.0 (Critical natural ablation: Dense vs Mamba-2 Hybrid!) ----
  {
    match: ['granite-4.0-h-350m'],
    spec: {
      mixer: 'mamba_hybrid',
      attention: 'ultra_sparse_lt15',
      residual: 'mup_scaled',
      qkNorm: 'no',
      posEncoding: 'hybrid_nope',
      stage: 'instruct',
      shape: 'deep_narrow',
      layers: 32,
      width: 768,
      attnLayers: 4,
      note: 'Mamba-2 Hybrid (28 Mamba-2 + 4 GQA attention = 12.5% attn at L10,13,17,27) · NoPE · μP residual_multiplier',
    },
  },
  {
    match: ['granite-4.0-350m'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'mup_scaled',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'balanced',
      layers: 28,
      width: 1024,
      attnLayers: 28,
      note: 'Dense GQA Transformer twin of Granite-4.0-H-350M (28/28 full attn) · RoPE · μP residual/logit scaling',
    },
  },
  {
    match: ['granite-4.0-1b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'mup_scaled',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'balanced',
      layers: 40,
      width: 2048,
      attnLayers: 40,
      note: 'Dense GQA Transformer (40/40 full attn — NOT Mamba!) · RoPE · μP residual/embedding/logit scaling',
    },
  },
  // ---- TII Falcon-H1 (Parallel Mamba-2 + Attention in every layer) & Falcon3 ----
  {
    match: ['falcon-h1-tiny-90m'],
    spec: {
      mixer: 'parallel_mamba_attn',
      attention: 'parallel_hybrid',
      residual: 'mup_scaled',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'tool_calling',
      shape: 'deep_narrow',
      layers: 24,
      width: 512,
      attnLayers: 24,
      note: 'Parallel Mamba-2 + GQA heads in every block (24L × 512w) · μP multipliers · tool-calling/instruct variants',
    },
  },
  {
    match: ['falcon-h1-0.5b'],
    spec: {
      mixer: 'parallel_mamba_attn',
      attention: 'parallel_hybrid',
      residual: 'mup_scaled',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'deep_narrow',
      layers: 36,
      width: 1024,
      attnLayers: 36,
      note: 'Parallel Mamba-2 + GQA heads in every block (36L × 1024w) · μP multipliers',
    },
  },
  {
    match: ['falcon-h1-tiny-0.6b'],
    spec: {
      mixer: 'parallel_mamba_attn',
      attention: 'parallel_hybrid',
      residual: 'mup_scaled',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'reasoning',
      shape: 'deep_narrow',
      layers: 44,
      width: 1024,
      attnLayers: 44,
      note: 'Deep 44-layer Parallel Mamba-2 + GQA hybrid (44L × 1024w) · μP multipliers · reasoning tuned',
    },
  },
  {
    match: ['falcon3-1b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'shallow_wide',
      layers: 18,
      width: 2048,
      attnLayers: 18,
      note: 'Shallow-wide Dense GQA Transformer (18L × 2048w) · Pre-RMSNorm · RoPE',
    },
  },
  // ---- Liquid AI LFM2 / LFM2.5 (ShortConv + GQA Hybrid) ----
  {
    match: ['lfm2.5-350m', 'lfm2-5-350m'],
    spec: {
      mixer: 'shortconv_hybrid',
      attention: 'sparse_20_38',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'shallow_wide',
      layers: 16,
      width: 1024,
      attnLayers: 6,
      note: '10 double-gated ShortConv + 6 GQA attention blocks (37.5% attn at L2,5,8,10,12,14) · QK-Norm',
    },
  },
  {
    match: ['lfm2-700m'],
    spec: {
      mixer: 'shortconv_hybrid',
      attention: 'sparse_20_38',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'shallow_wide',
      layers: 16,
      width: 1536,
      attnLayers: 6,
      note: '10 double-gated ShortConv + 6 GQA attention blocks (37.5% attn) · 16L × 1536w · QK-Norm',
    },
  },
  // ---- Qwen 2.5 / 3 / 3.5 ----
  {
    match: ['qwen3.5-0.8b', 'qwen3-5-0.8b'],
    spec: {
      mixer: 'gdn_hybrid',
      attention: 'sparse_20_38',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'balanced',
      layers: 24,
      width: 1024,
      attnLayers: 6,
      note: '3:1 Hybrid (18 Gated DeltaNet + 6 GQA attention = 25% attn at L3,7,11,15,19,23) · QK-Norm',
    },
  },
  {
    match: ['qwen3-0.6b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'balanced',
      layers: 28,
      width: 1024,
      attnLayers: 28,
      note: 'Dense GQA Transformer (28L × 1024w) · QK-Norm · dual think/no_think',
    },
  },
  {
    match: ['qwen2.5-0.5b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'balanced',
      layers: 24,
      width: 896,
      attnLayers: 24,
      note: 'Dense GQA Transformer (24L × 896w) · QKV biases · Pre-RMSNorm without QK-Norm',
    },
  },
  {
    match: ['qwen3-1.7b', 'qwen3-4b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'balanced',
      note: 'Dense GQA Transformer · QK-Norm · dual think/no_think',
    },
  },
  // ---- AllenAI Olmicro (4:1 Gated DeltaNet Hybrid Base Models) ----
  {
    match: ['olmicro-275m'],
    spec: {
      mixer: 'gdn_hybrid',
      attention: 'sparse_20_38',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'base',
      shape: 'shallow_wide',
      layers: 10,
      width: 640,
      attnLayers: 2,
      note: '4:1 Hybrid Base (8 Gated DeltaNet + 2 full attn at L4,9 = 20% attn) · raw pretrained base',
    },
  },
  {
    match: ['olmicro-450m'],
    spec: {
      mixer: 'gdn_hybrid',
      attention: 'sparse_20_38',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'base',
      shape: 'shallow_wide',
      layers: 15,
      width: 768,
      attnLayers: 3,
      note: '4:1 Hybrid Base (12 Gated DeltaNet + 3 full attn at L4,9,14 = 20% attn) · raw pretrained base',
    },
  },
  {
    match: ['olmicro-810m'],
    spec: {
      mixer: 'gdn_hybrid',
      attention: 'sparse_20_38',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'base',
      shape: 'shallow_wide',
      layers: 15,
      width: 1024,
      attnLayers: 3,
      note: '4:1 Hybrid Base (12 Gated DeltaNet + 3 full attn at L4,9,14 = 20% attn) · raw pretrained base',
    },
  },
  {
    match: ['olmicro-1.4b', 'olmicro-2.7b'],
    spec: {
      mixer: 'gdn_hybrid',
      attention: 'sparse_20_38',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'base',
      shape: 'balanced',
      note: '4:1 Gated DeltaNet + full-attention hybrid base model (Ai2 Olmicro)',
    },
  },
  // ---- Google Gemma 3 (5:1 Sliding Window + Global Attention + Sandwich/Peri-Norm + QK-Norm) ----
  {
    match: ['gemma-3-270m'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'swa_global',
      residual: 'sandwich_peri_norm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'tool_calling',
      shape: 'balanced',
      layers: 18,
      width: 640,
      attnLayers: 18,
      note: '5:1 Sliding-Window + Global GQA (18L × 640w) · Sandwich Pre+Post RMSNorm · QK-Norm · 256K vocab',
    },
  },
  {
    match: ['gemma-3-1b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'swa_global',
      residual: 'sandwich_peri_norm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'balanced',
      layers: 26,
      width: 1152,
      attnLayers: 26,
      note: '5:1 Sliding-Window + Global GQA (26L × 1152w) · Sandwich Pre+Post RMSNorm · QK-Norm · 256K vocab',
    },
  },
  {
    match: ['gemma-3-4b', 'gemma-2-2b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'swa_global',
      residual: 'sandwich_peri_norm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'base',
      shape: 'balanced',
      note: 'Sliding-Window + Global GQA · Sandwich Pre+Post RMSNorm',
    },
  },
  // ---- OpenBMB MiniCPM 4 & 5 (μP Residual Scaling scale_depth) ----
  {
    match: ['minicpm4-0.5b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'mup_scaled',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'balanced',
      layers: 24,
      width: 1024,
      attnLayers: 24,
      note: 'Dense GQA (24L × 1024w) · μP residual scaling (scale_depth / sqrt(L), scale_emb=12) · LongRoPE',
    },
  },
  {
    match: ['minicpm5-1b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'mup_scaled',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'reasoning',
      shape: 'balanced',
      layers: 24,
      width: 1536,
      attnLayers: 24,
      note: 'Dense GQA (24L × 1536w, 16Q:2KV) · μP residual scaling · 128K context · Think/No-Think reasoning',
    },
  },
  // ---- Meta Llama-3.2 & MobileLLM-R1 ----
  {
    match: ['llama-3.2-1b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'shallow_wide',
      layers: 16,
      width: 2048,
      attnLayers: 16,
      note: 'Pruned/distilled Dense GQA (16L × 2048w) · Pre-RMSNorm · RoPE · 128K vocab',
    },
  },
  {
    match: ['llama-3.2-3b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'base',
      shape: 'balanced',
      layers: 28,
      width: 3072,
      attnLayers: 28,
      note: 'Dense GQA Transformer (28L × 3072w) · Pre-RMSNorm · RoPE',
    },
  },
  {
    match: ['mobilellm-r1-140m'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'reasoning',
      shape: 'balanced',
      layers: 15,
      width: 576,
      attnLayers: 15,
      note: 'Dense GQA (15L × 576w) · QK-Norm · tied embeddings · CoT reasoning post-training',
    },
  },
  {
    match: ['mobilellm-r1-360m'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'reasoning',
      shape: 'shallow_wide',
      layers: 15,
      width: 1024,
      attnLayers: 15,
      note: 'Dense GQA (15L × 1024w) · QK-Norm · tied embeddings · CoT reasoning post-training',
    },
  },
  {
    match: ['mobilellm-r1-950m'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'reasoning',
      shape: 'shallow_wide',
      layers: 22,
      width: 1536,
      attnLayers: 22,
      note: 'Dense GQA (22L × 1536w) · QK-Norm · tied embeddings · CoT reasoning post-training',
    },
  },
  // ---- HuggingFace SmolLM2 / SmolLM3 ----
  {
    match: ['smollm2-135m'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'deep_narrow',
      layers: 30,
      width: 576,
      attnLayers: 30,
      note: 'Deep-and-narrow Dense GQA (30L × 576w) · Pre-RMSNorm · RoPE · tied embeddings',
    },
  },
  {
    match: ['smollm2-360m'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'deep_narrow',
      layers: 32,
      width: 960,
      attnLayers: 32,
      note: 'Deep-and-narrow Dense GQA (32L × 960w) · Pre-RMSNorm · RoPE · tied embeddings',
    },
  },
  {
    match: ['smollm3-3b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'no',
      posEncoding: 'hybrid_nope',
      stage: 'base',
      shape: 'balanced',
      layers: 36,
      width: 2048,
      attnLayers: 36,
      note: 'Dense GQA (36L × 2048w) · NoPE every 4th layer (3:1 RoPE:NoPE) · Pre-RMSNorm',
    },
  },
  // ---- Maincode, Multiverse, Alibaba MNN, Tencent Hunyuan, PleIAs ----
  {
    match: ['maincoder-1b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'base',
      shape: 'balanced',
      layers: 32,
      width: 1536,
      attnLayers: 32,
      note: 'Code-focused Dense GQA Base (32L × 1536w) · QK-Norm · RoPE · Pre-RMSNorm',
    },
  },
  {
    match: ['littlelamb'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'deep_narrow',
      layers: 28,
      width: 544,
      attnLayers: 28,
      note: 'CompactifAI tensor-pruned Qwen3-0.6B (28L × 544w) · QK-Norm · distilled healing',
    },
  },
  {
    match: ['mnn-pocket-0.3b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'deep_narrow',
      layers: 28,
      width: 896,
      attnLayers: 28,
      note: 'Mobile QAT Dense GQA (28L × 896w) · Pre-RMSNorm · RoPE · tied embeddings',
    },
  },
  {
    match: ['hunyuan-0.5b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'balanced',
      layers: 24,
      width: 1024,
      attnLayers: 24,
      note: 'Dense GQA (24L × 1024w) · QK-Norm · RoPE · edge-instruct tuned',
    },
  },
  {
    match: ['pleias-350m'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'base',
      shape: 'balanced',
      layers: 26,
      width: 1024,
      attnLayers: 26,
      note: 'Dense Transformer Base trained on open Common Corpus (26L × 1024w) · Pre-RMSNorm · RoPE',
    },
  },
  // ---- State Spaces Pure Mamba ----
  {
    match: ['mamba-130m'],
    spec: {
      mixer: 'pure_mamba',
      attention: 'none_0',
      residual: 'pre_rmsnorm',
      qkNorm: 'na',
      posEncoding: 'none_ssm',
      stage: 'base',
      shape: 'deep_narrow',
      layers: 24,
      width: 768,
      attnLayers: 0,
      note: 'Pure Mamba-1 SSM (24L × 768w · 0 attention layers) · Pre-RMSNorm · raw pretrained base',
    },
  },
  {
    match: ['mamba-370m'],
    spec: {
      mixer: 'pure_mamba',
      attention: 'none_0',
      residual: 'pre_rmsnorm',
      qkNorm: 'na',
      posEncoding: 'none_ssm',
      stage: 'base',
      shape: 'deep_narrow',
      layers: 48,
      width: 1024,
      attnLayers: 0,
      note: 'Pure Mamba-1 SSM (48L × 1024w · 0 attention layers) · Pre-RMSNorm · raw pretrained base',
    },
  },
  // ---- EleutherAI Pythia (Parallel Attention+MLP Residual, Partial RoPE) ----
  {
    match: ['pythia-14m'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'parallel_residual',
      qkNorm: 'no',
      posEncoding: 'learned_partial',
      stage: 'base',
      shape: 'deep_narrow',
      layers: 6,
      width: 128,
      attnLayers: 6,
      note: 'GPT-NeoX Dense MHA (6L × 128w) · Parallel Attn+MLP residual · 25% partial RoPE · Pile base',
    },
  },
  {
    match: ['pythia-31m'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'parallel_residual',
      qkNorm: 'no',
      posEncoding: 'learned_partial',
      stage: 'base',
      shape: 'balanced',
      layers: 6,
      width: 256,
      attnLayers: 6,
      note: 'GPT-NeoX Dense MHA (6L × 256w) · Parallel Attn+MLP residual · 25% partial RoPE · Pile base',
    },
  },
  {
    match: ['pythia-70m'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'parallel_residual',
      qkNorm: 'no',
      posEncoding: 'learned_partial',
      stage: 'base',
      shape: 'shallow_wide',
      layers: 6,
      width: 512,
      attnLayers: 6,
      note: 'GPT-NeoX Dense MHA (6L × 512w) · Parallel Attn+MLP residual · 25% partial RoPE · Pile base',
    },
  },
  {
    match: ['pythia-160m'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'parallel_residual',
      qkNorm: 'no',
      posEncoding: 'learned_partial',
      stage: 'base',
      shape: 'shallow_wide',
      layers: 12,
      width: 768,
      attnLayers: 12,
      note: 'GPT-NeoX Dense MHA (12L × 768w) · Parallel Attn+MLP residual · 25% partial RoPE · Pile base',
    },
  },
  {
    match: ['pythia-410m'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'parallel_residual',
      qkNorm: 'no',
      posEncoding: 'learned_partial',
      stage: 'base',
      shape: 'balanced',
      layers: 24,
      width: 1024,
      attnLayers: 24,
      note: 'GPT-NeoX Dense MHA (24L × 1024w) · Parallel Attn+MLP residual · 25% partial RoPE · Pile base',
    },
  },
  {
    match: ['pythia-1b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'parallel_residual',
      qkNorm: 'no',
      posEncoding: 'learned_partial',
      stage: 'base',
      shape: 'shallow_wide',
      layers: 16,
      width: 2048,
      attnLayers: 16,
      note: 'GPT-NeoX Dense MHA (16L × 2048w) · Parallel Attn+MLP residual · 25% partial RoPE · Pile base',
    },
  },
  // ---- OpenAI GPT-2 ----
  {
    match: ['openai-community/gpt2', 'gpt-2'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_layernorm',
      qkNorm: 'no',
      posEncoding: 'learned_partial',
      stage: 'base',
      shape: 'shallow_wide',
      layers: 12,
      width: 768,
      attnLayers: 12,
      note: 'Classic GPT-2 Dense MHA (12L × 768w) · Pre-LayerNorm · learned absolute positions · raw base',
    },
  },
  // ---- Notable >1B tracked models ----
  {
    match: ['olmo-2-0425-1b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'sandwich_peri_norm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'balanced',
      layers: 16,
      width: 2048,
      attnLayers: 16,
      note: 'Ai2 OLMo-2 1B Dense Transformer (16L × 2048w) · Post-Norm residual + QK-Norm · DPO post-trained',
    },
  },
  {
    match: ['olmo-1b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_layernorm',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'base',
      shape: 'shallow_wide',
      layers: 16,
      width: 2048,
      attnLayers: 16,
      note: 'Ai2 OLMo-1B Gen-1 Dense Transformer (16L × 2048w) · non-parametric LayerNorm · RoPE · Dolma base',
    },
  },
  {
    match: ['bolmo-1b'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'base',
      shape: 'balanced',
      note: 'Ai2 Bolmo-1B byte-level pretrained base model',
    },
  },
  {
    match: ['olmo-2', 'olmo-3'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'sandwich_peri_norm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'base',
      shape: 'balanced',
      note: 'Ai2 OLMo-2/3 Dense GQA · Post-Norm residual stabilisation + QK-Norm',
    },
  },
  {
    match: ['olmo-hybrid'],
    spec: {
      mixer: 'gdn_hybrid',
      attention: 'sparse_20_38',
      residual: 'sandwich_peri_norm',
      qkNorm: 'yes',
      posEncoding: 'rope',
      stage: 'base',
      shape: 'balanced',
      note: 'Ai2 OLMo-Hybrid (Gated DeltaNet + attention) · QK-Norm',
    },
  },
  {
    match: ['phi-4-mini'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'pre_rmsnorm',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'instruct',
      shape: 'balanced',
      layers: 32,
      width: 3072,
      attnLayers: 32,
      note: 'Microsoft Phi-4-Mini Dense GQA (32L × 3072w) · LongRoPE · synthetic textbook + instruct tuning',
    },
  },
  {
    match: ['phi-2'],
    spec: {
      mixer: 'dense_transformer',
      attention: 'full_100',
      residual: 'parallel_residual',
      qkNorm: 'no',
      posEncoding: 'learned_partial',
      stage: 'base',
      shape: 'balanced',
      layers: 32,
      width: 2560,
      attnLayers: 32,
      note: 'Microsoft Phi-2 raw base Transformer (32L × 2560w) · parallel Attn+MLP LayerNorm · partial RoPE · synthetic textbooks',
    },
  },
  {
    match: ['nemotron-flash'],
    spec: {
      mixer: 'mamba_hybrid',
      attention: 'sparse_20_38',
      residual: 'pre_rmsnorm',
      qkNorm: 'no',
      posEncoding: 'rope',
      stage: 'base',
      shape: 'balanced',
      note: 'NVIDIA Nemotron-Flash hybrid SSM/attention architecture',
    },
  },
];

function inferStageFromVariants(m: Pick<FleetModel, 'model_key' | 'name' | 'variants'>): TrainingStage {
  const hay = `${m.model_key} ${m.name} ${m.variants.map((v) => `${v.base} ${v.tuning}`).join(' ')}`.toLowerCase();
  if (/tool[-_\s]?call/.test(hay)) return 'tool_calling';
  if (/rlvr|op70|reason|think|r1\b|grpo/.test(hay)) return 'reasoning';
  if (/instruct|chat|sft|dpo|simpo|\bit\b/.test(hay)) return 'instruct';
  return 'base';
}

export function characteristicsOf(m: Pick<FleetModel, 'model_key' | 'name' | 'org' | 'params_m' | 'variants'>): ModelCharacteristics {
  const hay = `${m.model_key} ${m.name}`.toLowerCase();
  for (const entry of VERIFIED_REGISTRY) {
    if (entry.match.some((tok) => hay.includes(tok))) {
      return { ...entry.spec, verified: true };
    }
  }
  const stage = inferStageFromVariants(m);
  if (hay.includes('mamba')) {
    return {
      mixer: 'pure_mamba',
      attention: 'none_0',
      residual: 'pre_rmsnorm',
      qkNorm: 'na',
      posEncoding: 'none_ssm',
      stage,
      shape: 'deep_narrow',
      note: 'Inferred pure SSM architecture',
      verified: false,
    };
  }
  return {
    mixer: 'dense_transformer',
    attention: 'full_100',
    residual: 'pre_rmsnorm',
    qkNorm: 'no',
    posEncoding: 'rope',
    stage,
    shape: 'balanced',
    note: 'Standard dense causal Transformer (inferred)',
    verified: false,
  };
}

export function traitValueOf(spec: ModelCharacteristics, axis: TraitAxisKey): string {
  return spec[axis];
}

/** Concise 1-line architectural DNA caption for compact table rows. */
export function compactArchCaption(spec: ModelCharacteristics): string {
  const mixer = traitOptionMeta('mixer', spec.mixer).shortLabel;
  const attnSuffix =
    spec.attnLayers != null && spec.layers != null && spec.attnLayers !== spec.layers
      ? ` ${spec.attnLayers}/${spec.layers}A`
      : '';
  const parts: string[] = [`${mixer}${attnSuffix}`];
  if (spec.residual === 'mup_scaled') parts.push('μP Res');
  else if (spec.residual === 'sandwich_peri_norm') parts.push('Peri-Norm');
  else if (spec.residual === 'parallel_residual') parts.push('Parallel Res');
  if (spec.qkNorm === 'yes') parts.push('QK-Norm');
  if (spec.posEncoding === 'hybrid_nope') parts.push('NoPE');
  parts.push(traitOptionMeta('stage', spec.stage).shortLabel);
  return parts.join(' · ');
}

export interface NaturalAblationPair {
  id: string;
  title: string;
  question: string;
  takeawayHint: string;
  modelA: string; // lowercased match token
  modelB: string;
  labelA: string;
  labelB: string;
}

/** Curated same-lab / same-scale natural ablations present in the live Sub-1B field. */
export const NATURAL_ABLATIONS: readonly NaturalAblationPair[] = [
  {
    id: 'ibm-mamba-vs-dense',
    title: 'IBM 350M Twin: Mamba-2 Hybrid vs Dense Transformer',
    question: 'Is IBM winning because of Mamba-2 or because of μP residual scaling & training recipe?',
    takeawayHint: 'Exact same lab, size (350M), and μP residual_multiplier — isolates 28 Mamba-2 + 4 Attn (12.5%) vs 28/28 Dense Attn.',
    modelA: 'granite-4.0-h-350m',
    modelB: 'granite-4.0-350m',
    labelA: 'Granite-4.0-H-350M (Mamba-2 · 4/32 Attn)',
    labelB: 'Granite-4.0-350M (Dense · 28/28 Attn)',
  },
  {
    id: 'ibm-1b-dense-vs-350m-mamba',
    title: 'IBM 1B Dense (μP) vs 350M Mamba-2 Hybrid',
    question: 'Is Granite-4.0-1B winning because it is Mamba? No — Granite-4.0-1B is a 40L Dense Transformer with μP residuals!',
    takeawayHint: 'Compares IBM’s 1B Dense μP Transformer against its 350M Mamba-2 Hybrid to separate scale from SSM mixing.',
    modelA: 'granite-4.0-1b',
    modelB: 'granite-4.0-h-350m',
    labelA: 'Granite-4.0-1B (Dense 40/40 Attn · μP)',
    labelB: 'Granite-4.0-H-350M (Mamba-2 4/32 Attn · μP)',
  },
  {
    id: 'qwen-gdn-vs-dense-qknorm',
    title: 'Qwen Lineage: 3:1 Gated DeltaNet vs Dense QK-Norm',
    question: 'How does Qwen3.5’s 3:1 Gated DeltaNet hybrid (6/24 Attn) compare to Qwen3’s Dense QK-Norm stack?',
    takeawayHint: 'Same lab (Qwen), both with QK-Norm — isolates 25% GDN Hybrid vs 100% Dense Attention.',
    modelA: 'qwen3.5-0.8b',
    modelB: 'qwen3-0.6b',
    labelA: 'Qwen3.5-0.8B (3:1 GDN · 6/24 Attn)',
    labelB: 'Qwen3-0.6B (Dense · 28/28 Attn)',
  },
  {
    id: 'sub400-mamba-vs-shortconv',
    title: '350M Hybrid Showdown: Mamba-2 vs ShortConv (LFM2.5)',
    question: 'At 350M, how does IBM’s Mamba-2 + μP Hybrid compare to Liquid’s ShortConv + QK-Norm Hybrid?',
    takeawayHint: 'Contrasts 12.5%-attention Mamba-2 (μP residual) against 37.5%-attention double-gated ShortConv (QK-Norm).',
    modelA: 'granite-4.0-h-350m',
    modelB: 'lfm2.5-350m',
    labelA: 'Granite-4.0-H-350M (Mamba-2 · μP)',
    labelB: 'LFM2.5-350M (ShortConv · QK-Norm)',
  },
  {
    id: 'ned-vs-olmicro-gdn',
    title: '4:1 Gated DeltaNet Base vs Post-Trained Flagship',
    question: 'What does post-training change on a 4:1 Gated DeltaNet architecture (judge Base vs RLVR across the 4 Pillars)?',
    takeawayHint: 'Both use 4:1 Gated DeltaNet + 20% attention — Olmicro-275M is raw Base while Ned Kelly is full SFT+DPO+RLVR.',
    modelA: 'ned-kelly-100m',
    modelB: 'olmicro-275m',
    labelA: 'Ned Kelly (4:1 GDN · RLVR)',
    labelB: 'Olmicro-275M (4:1 GDN · Base)',
  },
] as const;
