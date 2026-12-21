// Editorial & technical Giant Profiles for /factory/models/ned-kelly/giants.
// Deep-dive spotlights on the individual researchers and maintainers whose papers
// and open-source kernels form the load-bearing pillars of Ned Kelly 100M.

export interface GiantProfileLink {
  label: string;
  url: string;
}

export interface GiantProfileStat {
  value: string;
  label: string;
  detail: string;
}

export interface GiantProfileMilestone {
  tag: string;
  year: string;
  title: string;
  citation: string;
  url: string;
  summary: string;
  nedConnection: string;
}

export interface GiantProfileWiring {
  title: string;
  spec: string;
  detail: string;
}

export interface GiantProfile {
  id: string;
  tabLabel: string;
  tabMeta: string;
  kicker: string;
  name: string;
  headline: string;
  roleLine: string;
  background: string;
  summary: string;
  links: GiantProfileLink[];
  stats: GiantProfileStat[];
  whyItMattersTitle: string;
  whyItMattersParagraphs: string[];
  milestones: GiantProfileMilestone[];
  nedWiring: GiantProfileWiring[];
  relatedGiantIds: string[];
  editorialNote: string;
}

export const GIANT_PROFILES: GiantProfile[] = [
  {
    id: 'songlin-yang',
    tabLabel: 'Giant Profile: Songlin Yang',
    tabMeta: '20/25 layers · fla-core',
    kicker: 'Giant Profile · Architecture & Training Kernels',
    name: 'Songlin Yang',
    headline: 'The Researcher Behind 20 of Ned Kelly’s 25 Layers — and the Kernels That Train Them',
    roleLine: 'PhD, MIT CSAIL (advised by Prof. Yoon Kim) · Member of Technical Staff, Thinking Machines Lab',
    background:
      'Master’s at ShanghaiTech University (2020–2023) · PhD at MIT CSAIL · Co-creator of Flash Linear Attention (FLA)',
    summary:
      'If you trace Ned Kelly 100M down to the metal, one researcher’s work shows up in both the blueprint and the engine room. Songlin Yang pioneered hardware-efficient gated linear attention, parallel DeltaNet training, and Gated DeltaNet—then co-built the open-source Triton/CUDA kernel library (`fla-core`) that lets a 103M hybrid model train at ~400k tokens/sec on rented RTX 5090s and stream long MCP tool menus in constant RAM.',
    links: [
      { label: 'Personal Website', url: 'https://sustcsonglin.github.io/' },
      { label: 'GitHub (@sustcsonglin)', url: 'https://github.com/sustcsonglin' },
      { label: 'Flash Linear Attention (FLA)', url: 'https://github.com/fla-org/flash-linear-attention' },
      { label: 'Gated DeltaNet Paper (arXiv)', url: 'https://arxiv.org/abs/2412.06464' },
    ],
    stats: [
      {
        value: '20 / 25',
        label: 'Layers Using Gated DeltaNet',
        detail: '4:1 hybrid hull alongside 5 NoPE full-attention lookout towers',
      },
      {
        value: '7 / 7',
        label: 'Charter v10 Stages',
        detail: 'Both Gated DeltaNet and fla-core run from Stage 1 pretrain through Stage 7 RLVR',
      },
      {
        value: '~400k/s',
        label: 'Tokens / Sec on 4× RTX 5090',
        detail: 'Hardware-aware chunkwise Triton kernels with hard document-boundary resets',
      },
      {
        value: 'O(N)',
        label: 'Fixed Recurrent State',
        detail: 'Streams long MCP schemas without quadratic KV-cache blowup in a browser tab',
      },
    ],
    whyItMattersTitle: 'Why Songlin Yang Has the Single Deepest Structural Impact on Ned Kelly',
    whyItMattersParagraphs: [
      'A pocket-sized 103M agent that runs offline inside a browser tab faces a brutal contradiction: real-world Model Context Protocol (MCP) tool menus are long, deeply nested JSON schemas, yet standard Transformer attention pays a quadratic compute tax and grows a linear KV cache with every extra token. Pure linear attention solved the memory problem on paper, but historically smeared old context together and trailed softmax attention on retrieval and state tracking.',
      'Songlin Yang attacked both halves of that problem at once. On the algorithmic side, she helped bridge the quality gap between linear-time RNNs and Transformers—moving from data-dependent gating (GLA) to parallelizable associative-memory updates (DeltaNet) to Gated DeltaNet, which pairs adaptive decay gates with targeted delta-rule writes. On the systems side, she co-created Flash Linear Attention (FLA) with Yu Zhang so researchers outside hyperscalers could actually run these architectures near GPU peak throughput instead of losing 10× speed in naive PyTorch loops.',
      'Without that paired breakthrough—clean recurrence math plus MIT-licensed, I/O-aware Triton kernels—Ned Kelly 100M would either have been forced into a slower full-attention architecture with heavier browser RAM footprints, or burned through its ~$120 GPU budget before finishing Stage 1.',
    ],
    milestones: [
      {
        tag: 'ICML · arXiv:2312.06635',
        year: 'Dec 2023',
        title: 'Gated Linear Attention Transformers with Hardware-Efficient Training (GLA)',
        citation: 'Songlin Yang, Bailin Wang, Yikang Shen, Rameswar Panda, Yoon Kim',
        url: 'https://arxiv.org/abs/2312.06635',
        summary:
          'Introduced data-dependent gating to linear attention alongside a chunkwise, I/O-aware GPU training algorithm (`FlashLinearAttention`) that trades off parallelism and SRAM memory hierarchy efficiently.',
        nedConnection:
          'Established the chunkwise hardware-efficient training paradigm that powers Ned Kelly’s linear-RNN layers on RTX 5090 GPUs.',
      },
      {
        tag: 'NeurIPS · arXiv:2406.06484',
        year: 'Jun 2024',
        title: 'Parallelizing Linear Transformers with the Delta Rule over Sequence Length (DeltaNet)',
        citation: 'Songlin Yang, Bailin Wang, Yu Zhang, Yikang Shen, Yoon Kim',
        url: 'https://arxiv.org/abs/2406.06484',
        summary:
          'Solved how to parallelize the delta update rule across sequence length on modern GPUs using a memory-efficient WY representation of Householder matrix products—turning associative-memory overwrite updates into fast matrix multiplications.',
        nedConnection:
          'Unlocked exact key-value overwrite semantics inside a fixed-size state matrix, essential for tracking multi-turn tool calls and updated arguments.',
      },
      {
        tag: 'ICLR · arXiv:2412.06464',
        year: 'Dec 2024',
        title: 'Gated Delta Networks: Improving Mamba2 with Delta Rule (Gated DeltaNet)',
        citation: 'Songlin Yang, Jan Kautz, Ali Hatamizadeh (MIT / NVIDIA)',
        url: 'https://arxiv.org/abs/2412.06464',
        summary:
          'Unified Mamba2-style adaptive gating (for rapid, global memory erasure) with the delta update rule (for surgical, targeted memory updates) into one clean, hardware-efficient recurrent block.',
        nedConnection:
          'Literally forms 20 of Ned Kelly 100M’s 25 layers (80% of the model’s depth), paired 4:1 with 5 NoPE GQA full-attention lookout layers.',
      },
      {
        tag: 'Open-Source Library · MIT',
        year: '2024–2026',
        title: 'Flash Linear Attention (fla-org/flash-linear-attention)',
        citation: 'Co-created by Songlin Yang & Yu Zhang with the FLA community',
        url: 'https://github.com/fla-org/flash-linear-attention',
        summary:
          'The standard Triton/CUDA kernel library for modern linear-attention and state-space architectures—doing for linear RNNs what FlashAttention did for softmax Transformers, including variable-length `cu_seqlens` packing.',
        nedConnection:
          'Runs every single training stage of Ned Kelly (`fla-core`) with `doc_mask=true` so recurrent states hard-reset at every packed document boundary.',
      },
      {
        tag: 'Ecosystem Wave · arXiv:2510.26692',
        year: '2025–2026',
        title: 'Widespread Hybrid Adoption (Kimi Linear, Qwen Hybrid Architectures & DeltaProduct)',
        citation: 'Kimi Team (incl. Yu Zhang & Songlin Yang) and broader open-weight community',
        url: 'https://arxiv.org/abs/2510.26692',
        summary:
          'Gated DeltaNet and FLA catalyzed an industry-wide shift toward hybrid linear-plus-full attention models—including Kimi Linear’s Kimi Delta Attention (KDA), Qwen’s hybrid linear-attention models, and follow-up state-tracking research like DeltaProduct.',
        nedConnection:
          'Validates that Nothing Up’s 4:1 Gated DeltaNet + NoPE bet sits squarely on the strongest open architectural current for efficient long-context agents.',
      },
    ],
    nedWiring: [
      {
        title: '4:1 Hybrid Core Hull',
        spec: '20 Gated DeltaNet layers + 5 NoPE GQA layers',
        detail:
          'Four Gated DeltaNet layers handle linear-time streaming and associative memory for every one full-attention lookout tower—shrinking KV cache pressure by 80% while preserving crisp long-range recall.',
      },
      {
        title: 'Exact State Tracking for JSON & Tools',
        spec: 'allow_neg_eigval=true',
        detail:
          'Paired with Grazzi et al.’s negative-eigenvalue extension across all 20 Gated DeltaNet layers so Ned Kelly tracks JSON bracket depth, multi-turn tool state, and key-value overwrites cleanly.',
      },
      {
        title: 'Zero Cross-Document Bleed',
        spec: 'fla-core · cu_seqlens · doc_mask=true',
        detail:
          'Uses FLA’s variable-length chunked kernels to reset recurrent state matrices cleanly at every packed document boundary across 65B+ pretraining tokens and 8K context stages.',
      },
      {
        title: 'Offline Browser-Native Serving',
        spec: '~65 MB INT4-g64 QAT · WebGPU Web Worker',
        detail:
          'Because Gated DeltaNet’s recurrent state stays fixed-size regardless of conversation length, our custom WebGPU Q4 engine runs Ned Kelly completely offline inside a single browser tab.',
      },
    ],
    relatedGiantIds: ['gated-deltanet', 'fla-core'],
    editorialNote:
      'Every architecture paper and kernel cited in this profile is publicly available on arXiv or GitHub under permissive open-source terms. Nothing Up has no commercial affiliation with Songlin Yang or Thinking Machines Lab—this profile is an independent credit to foundational open research.',
  },
];
