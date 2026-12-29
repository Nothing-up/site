// Seven additional individual human Giant profiles (bringing /giants from 7 to 14 researchers).
// Strictly grounded in verified publications, open-source repositories, and exact Nothing Up wiring.

import type { UnifiedGiant } from './giant-types';

export const EXTRA_GIANTS: UnifiedGiant[] = [
  {
    id: 'keller-jordan',
    name: 'Keller Jordan',
    roleLine: 'Independent ML Researcher · Creator of the Muon Optimizer & modded-nanogpt',
    kicker: 'Giant Profile · Optimizers & Training Speedruns',
    headline: 'Orthogonalized Momentum for Every Hidden Matrix — and the Open Speedrun Standard',
    summary:
      'Keller Jordan turned small-scale LLM optimization into an open empirical sport. Through `modded-nanogpt` and the `Muon` optimizer (MomentUm Orthogonalized by Newton-Schulz), Jordan demonstrated that steering 2D hidden-layer weight updates toward orthogonal matrices cuts training time dramatically compared to plain AdamW—providing the `adamw+muon` engine path that powers every hidden matrix across Ned Kelly 100M’s bake-off and all 7 Hargrave 333M arms.',
    plateSrc: '/art/giant-keller-jordan.webp',
    plateTitle: 'The Precision Engineer of Orthogonal Thrust',
    plateCaption:
      'Allegorical plate (not a personal likeness): inside a maritime clockwork foundry, an engineer balances a spinning brass gyroscope and orthogonal compass dividers over geometric matrix charts while a wooden sloop accelerates down the harbour slipway beneath the orbital ring.',
    plateAlt:
      'Noir brush-ink panel in heavy black shadow and amber lantern light: a shadowed engineer in a dark period coat balances a spinning brass gyroscope and compass dividers over geometric drafting grids while a sailing sloop accelerates down a dark teal harbour slipway under a glowing orbital ring.',
    models: ['ned-kelly', 'hargrave'],
    discipline: 'architecture',
    disciplineLabel: 'Architecture & Kernels',
    trackOrder: 5,
    modelContributions: [
      {
        model: 'ned-kelly',
        modelLabel: 'Ned Kelly 100M',
        trackLabel: 'Bake-Off · Engine Optimizer',
        role: 'Built natively into `nothingup-engine` and raced head-to-head against AdamW during Ned Kelly’s clean Part B recipe bake-off.',
        href: '/models/ned-kelly#bake-off',
      },
      {
        model: 'hargrave',
        modelLabel: 'Hargrave 333M',
        trackLabel: 'All 7 Arms · `adamw+muon`',
        role: 'Powers every hidden 2D weight matrix across all 7 Hargrave 333M arms using Newton-Schulz / Polar Express orthogonalization plus Moonlight `rms_match`.',
        href: '/models/hargrave#bakeoff-matrix',
      },
    ],
    stats: [
      {
        value: 'Muon',
        label: 'Hidden-Layer Optimizer',
        detail: 'Orthogonalizes 2D momentum updates via fast matrix iterations while leaving embeddings/heads to AdamW',
      },
      {
        value: 'All 7 Arms',
        label: 'Hargrave 333M Wiring',
        detail: '`adamw+muon` with Newton-Schulz / Polar Express orthogonalization and Moonlight `rms_match`',
      },
      {
        value: 'Open Race',
        label: 'modded-nanogpt Standard',
        detail: 'Public reproducible speedrun baseline accelerating small-model training efficiency worldwide',
      },
    ],
    whyItMattersTitle: 'Why Orthogonalized Updates Matter for Sovereign Small-Model Budgets',
    whyItMattersParagraphs: [
      'When you are training 100M–333M models on rented single GPUs rather than hyperscaler clusters, optimizer efficiency directly translates into how many architectures and data recipes you can test per hundred dollars. Keller Jordan’s `modded-nanogpt` repository proved that disciplined, verifiable speedrun engineering can compress pretraining wall-clock times by orders of magnitude—while keeping every trick open and reproducible.',
      'Inside `nothingup-engine`, `Muon` gives Hargrave 333M a clean `adamw+muon` split: AdamW manages 1D gains, biases, embeddings, and the output head, while `Muon` orthogonalizes 2D hidden-layer updates with `rms_match` scaling so learning rates transfer cleanly across all 7 iso-parameter hulls.',
    ],
    milestones: [
      {
        tag: 'Open Benchmark · 2024–2026',
        year: '2024–2026',
        title: 'modded-nanogpt Speedrun Benchmark',
        citation: 'Keller Jordan & open-source contributors',
        url: 'https://github.com/KellerJordan/modded-nanogpt',
        summary:
          'A community-driven, reproducible speedrun lowering the wall-clock time to train GPT-2-scale models to target validation loss on 8× H100 GPUs.',
        connection:
          'Set the empirical speedrun discipline and optimizer-verification mindset behind Nothing Up’s capped bake-off screens.',
      },
      {
        tag: 'Open Optimizer · MIT',
        year: '2024',
        title: 'Muon: An optimizer for hidden layers in neural networks',
        citation: 'Keller Jordan et al.',
        url: 'https://kellerjordan.github.io/posts/muon/',
        summary:
          'Introduced MomentUm Orthogonalized by Newton-Schulz iterations for 2D linear-layer weights, delivering sharper sample efficiency than standard AdamW.',
        connection:
          'Raced in Ned Kelly 100M’s bake-off and wired across every hidden weight matrix in Hargrave 333M’s 7-arm `adamw+muon` training path.',
      },
      {
        tag: 'Scaling Validation · 2025',
        year: '2025',
        title: 'Moonlight Scaling Validation (Muon at Scale)',
        citation: 'Kimi Team / Moonshot AI & open community validation of Muon',
        url: 'https://github.com/KellerJordan/Muon',
        summary:
          'Validated that adding RMS-matched scaling and standard weight decay lets Muon scale cleanly to multi-billion-parameter MoE models.',
        connection:
          'Motivates the Moonlight `rms_match` alignment used in Nothing Up’s `adamw+muon` engine configuration across both dense and LatentMoE Hargrave arms.',
      },
    ],
    wiring: [
      {
        title: 'Hybrid `adamw+muon` Engine Path',
        spec: 'Newton-Schulz / Polar Express + Moonlight `rms_match`',
        detail:
          'Orthogonalizes hidden 2D weight updates while keeping embeddings, norms, and small gate scalars on AdamW for stable learning across hybrid linear/attention layers.',
      },
      {
        title: 'Ned Kelly Bake-Off Control',
        spec: 'Part B Recipe Screen · Arms 4 vs 5',
        detail:
          'Verified directly on Ned Kelly 100M’s 2.18B-token bake-off screen before locking Ned Kelly’s Charter v12 AdamW baseline and upgrading Hargrave’s engine path.',
      },
    ],
    links: [
      { label: 'Keller Jordan Blog', url: 'https://kellerjordan.github.io/' },
      { label: 'modded-nanogpt (GitHub)', url: 'https://github.com/KellerJordan/modded-nanogpt' },
      { label: 'Muon Repository (GitHub)', url: 'https://github.com/KellerJordan/Muon' },
    ],
  },
  {
    id: 'zhenda-xie',
    name: 'Zhenda Xie',
    roleLine: 'Researcher, DeepSeek-AI · Lead Author of mHC (Manifold-Constrained Hyper-Connections)',
    kicker: 'Giant Profile · Residual Manifolds & Training Stability',
    headline: 'Taming Multi-Stream Residual Highways on the Birkhoff Polytope',
    summary:
      'Zhenda Xie leads DeepSeek-AI’s breakthrough on **Manifold-Constrained Hyper-Connections (`mHC`)**, projecting 4-stream residual mixing matrices onto the Birkhoff polytope of doubly-stochastic matrices via Sinkhorn-Knopp iterations. By restoring identity-mapping stability (spectral norm `≤ 1`), `mHC` unlocks richer multi-stream capacity without exploding gradients or late-layer collapse—powering **Hargrave 333M Arm 2 (`mHC + KDA`)**, currently leading Round 1!',
    plateSrc: '/art/giant-zhenda-xie.webp',
    plateTitle: 'The Keeper of the Four-Stream Lock',
    plateCaption:
      'Allegorical plate (not a personal likeness): in a vaulted chartroom, an architect guides four balanced amber light-streams smoothly through a 4×4 crystal-and-brass prism lattice while a dark wooden vessel glides over calm harbour water beneath the orbital ring.',
    plateAlt:
      'Noir brush-ink panel in heavy black shadow and amber lantern light: a shadowed architect uses brass dividers beside a 4x4 crystal-and-brass prism lattice balancing four luminous amber light-streams while an arched window overlooks a dark wooden ship and glowing orbital ring.',
    models: ['hargrave'],
    discipline: 'architecture',
    disciplineLabel: 'Architecture & Kernels',
    trackOrder: 6,
    modelContributions: [
      {
        model: 'hargrave',
        modelLabel: 'Hargrave 333M',
        trackLabel: 'Track A · Arm 2 (`mHC + KDA`)',
        role: 'Leading Round 1! Replaces single residual addition with 4 parallel streams projected onto the Birkhoff polytope via 20-step log-domain Sinkhorn-Knopp.',
        href: '/models/hargrave#deepseek-mhc',
      },
    ],
    stats: [
      {
        value: '4 Streams',
        label: 'Doubly-Stochastic mHC',
        detail: 'Sinkhorn-Knopp projection keeps residual mixing matrices non-expansive (`spectral norm ≤ 1`)',
      },
      {
        value: 'Arm 2',
        label: 'Hargrave Round 1 Leader',
        detail: 'Paired with Kimi Delta Attention (`chunk_kda`) inside `gpt_torch_ext_mhc.py`',
      },
      {
        value: '20 Iters',
        label: 'Log-Domain Sinkhorn',
        detail: 'FP32 Sinkhorn-Knopp with fused FLA hyper-connection Triton kernels (`fused_hc_pre`, `fused_hc_post`)',
      },
    ],
    whyItMattersTitle: 'Why Doubly-Stochastic Residual Manifolds Beat Blind Addition',
    whyItMattersParagraphs: [
      'Unconstrained Hyper-Connections widened the residual stream and boosted capacity—but gave up the mathematical identity-mapping guarantee that kept deep networks trainable at scale. Zhenda Xie and the DeepSeek-AI team solved that cleanly in `mHC` (`arXiv:2512.24880`): constrain the stream-mixing operator onto the Birkhoff polytope of doubly-stochastic matrices via Sinkhorn-Knopp iterations so signals stay non-expansive across arbitrary depth.',
      'Inside Hargrave 333M’s Arm 2 (`mHC + KDA`), that exact geometric constraint keeps multi-stream transport stable across 20 layers (`328.6M` train / `326.5M` deploy) and serves as a direct experimental test of whether non-expansive manifolds prevent late-layer rank collapse and improve persona orthogonality.',
    ],
    milestones: [
      {
        tag: 'CVPR · arXiv:2111.09886',
        year: '2021',
        title: 'SimMIM: A Simple Framework for Masked Image Modeling',
        citation: 'Zhenda Xie, Zheng Zhang, Yue Cao, Yutong Lin, Jianmin Bao, Zhuliang Yao, Qi Dai, Han Hu',
        url: 'https://arxiv.org/abs/2111.09886',
        summary:
          'Demonstrated that simple random patch masking with a lightweight prediction head matches complex contrastive pretraining pipelines.',
        connection:
          'Reflects the same minimalist, systems-clean research instinct carried into DeepSeek’s scalable training primitives.',
      },
      {
        tag: 'CVPR 2022',
        year: '2022',
        title: 'Swin Transformer V2: Scaling Up Capacity and Resolution',
        citation: 'Ze Liu, Han Hu, Yutong Lin, Zhuliang Yao, Zhenda Xie et al.',
        url: 'https://arxiv.org/abs/2111.09883',
        summary:
          'Stabilized deep, high-resolution vision Transformers with residual-post-norm and scaled cosine attention to curb activation blowup.',
        connection:
          'Directly foreshadows `mHC`’s focus on keeping signal norms bounded across deep residual paths.',
      },
      {
        tag: 'DeepSeek-AI · 2024',
        year: '2024',
        title: 'DeepSeek-V3 Technical Report (MTP & FP8 Lineage)',
        citation: 'DeepSeek-AI (incl. Zhenda Xie & core systems/architecture team)',
        url: 'https://arxiv.org/abs/2412.19437',
        summary:
          'Combined multi-token prediction (MTP), fine-grained FP8 training, and auxiliary-loss-free load balancing into a frontier open-weights model.',
        connection:
          'Directly informs Nothing Up’s hardware-conscious design choices and FP8/quantization discipline alongside our LatentMoE balancing.',
      },
      {
        tag: 'arXiv:2512.24880 · Dec 2025',
        year: 'Dec 2025',
        title: 'mHC: Manifold-Constrained Hyper-Connections',
        citation: 'Zhenda Xie, Yixuan Wei, Huanqi Cao et al. (DeepSeek-AI)',
        url: 'https://arxiv.org/abs/2512.24880',
        summary:
          'Projected residual Hyper-Connections onto the Birkhoff polytope via Sinkhorn-Knopp iterations, restoring identity-mapping stability while preserving multi-stream expressivity.',
        connection:
          'Implemented directly in `gpt_torch_ext_mhc.py` as Hargrave 333M Arm 2 (`mHC + KDA`) — currently leading Round 1!',
      },
    ],
    wiring: [
      {
        title: '`MHCSublayer` + FP32 Log-Domain Sinkhorn',
        spec: '`mhc: {streams: 4, sinkhorn_iters: 20}`',
        detail:
          'Projects every sublayer’s 4×4 stream-mixing matrix onto the Birkhoff polytope (`spectral norm ≤ 1`) using `fla.ops.hc.{fused_hc_pre,fused_hc_post}`.',
      },
      {
        title: 'Round 1 Telemetry & Geometry',
        spec: '`GPTExt._walk_mhc` · QSD Rank & Persona Probes',
        detail:
          'Instrumented directly for Michels’ 20-layer SVD effective-rank probe, Korpman’s unmonitored oversight check, and Lindsey’s `forward_steered()` activation dials.',
      },
    ],
    links: [
      { label: 'mHC Paper (arXiv:2512.24880)', url: 'https://arxiv.org/abs/2512.24880' },
      { label: 'SimMIM Paper (arXiv:2111.09886)', url: 'https://arxiv.org/abs/2111.09886' },
    ],
  },
  {
    id: 'yu-zhang',
    name: 'Yu Zhang',
    roleLine: 'Researcher, Moonshot AI (Kimi) · Co-Creator of Flash Linear Attention (FLA), Kimi Linear & AttnRes',
    kicker: 'Giant Profile · Linear-Attention Kernels, KDA & Depth Routing',
    headline: 'The Systems & Architecture Builder Connecting `fla-core`, Kimi Delta Attention, and Block AttnRes',
    summary:
      'Trace both **Ned Kelly 100M** and **Hargrave 333M** down to their Triton kernels and Yu Zhang stands right beside Songlin Yang at the center of the engine room. As co-creator of `fla-org/flash-linear-attention` (`fla-core`), co-author of **Kimi Linear / Kimi Delta Attention (`KDA`, `arXiv:2510.26692`)**, and co-author of **Attention Residuals (`Block AttnRes`, `arXiv:2603.15031`)**, Yu Zhang built the fast linear-attention kernel stack running every active training stage of Ned Kelly and powering Hargrave Arms 1 & 2.',
    plateSrc: '/art/giant-yu-zhang.webp',
    plateTitle: 'The Foundry Master of Fast Conduits',
    plateCaption:
      'Allegorical plate (not a personal likeness): inside a candlelit observatory workshop, a master watchmaker tunes a vertical stack of brass depth-lenses linked by golden threads above a ribbed linear sluice engine overlooking the harbour and orbital ring.',
    plateAlt:
      'Noir brush-ink panel in heavy black shadow and amber candlelight: a master watchmaker tunes a vertical column of brass telescope lenses connected by glowing golden depth-threads above a ribbed linear sluice engine beside arched windows framing a sailing ship and luminous orbital ring.',
    models: ['ned-kelly', 'hargrave'],
    discipline: 'architecture',
    disciplineLabel: 'Architecture & Kernels',
    trackOrder: 7,
    modelContributions: [
      {
        model: 'ned-kelly',
        modelLabel: 'Ned Kelly 100M',
        trackLabel: 'Charter v12–v20 · `fla-core` Kernels',
        role: 'Co-created `flash-linear-attention` powering all 20 Gated DeltaNet layers and zero-bleed `cu_seqlens` document packing.',
        href: '/models/ned-kelly',
      },
      {
        model: 'hargrave',
        modelLabel: 'Hargrave 333M',
        trackLabel: 'Track A · Arms 1 & 2 (`KDA` + `Block AttnRes`)',
        role: 'Powers `chunk_kda` across Arms 1 & 2 and `fused_attnres` learned depth-softmax routing across Arm 1’s five 4-layer blocks.',
        href: '/models/hargrave#kda-attnres',
      },
    ],
    stats: [
      {
        value: 'fla-core',
        label: 'Co-Created Kernel Library',
        detail: 'MIT-licensed Triton/CUDA kernels running Ned Kelly’s 20 GDN layers and every Hargrave linear mixer',
      },
      {
        value: 'KDA',
        label: 'Kimi Delta Attention',
        detail: 'Channel-wise decay gate powering Hargrave 333M Arms 1 & 2 (`arXiv:2510.26692`)',
      },
      {
        value: 'AttnRes',
        label: 'Block Attention Residuals',
        detail: 'Learned depth-softmax replacing blind `x + f(x)` addition in Hargrave Arm 1 (`arXiv:2603.15031`)',
      },
    ],
    whyItMattersTitle: 'Why Yu Zhang’s Kernel Stack Turns Research Papers Into Single-GPU Reality',
    whyItMattersParagraphs: [
      'A brilliant linear-attention equation loses 10× speed in naive PyTorch loops. By co-building `fla-org/flash-linear-attention` with Songlin Yang—and continuously landing fused kernels for Gated DeltaNet, KDA, Log-Linear Attention, GDN-2, Hyper-Connections, and Block AttnRes—Yu Zhang turned cutting-edge hybrid architectures into drop-in, near-peak-throughput Triton building blocks accessible to small independent labs.',
      'Across Hargrave 333M, two of Yu Zhang’s landmark Moonshot AI papers directly anchor our top challengers: `Kimi Linear` (`KDA`) upgrades scalar decay to fine-grained channel-wise forgetting in Arms 1 and 2, while `Attention Residuals` (`Block AttnRes`) lets deeper layers selectively attend back over clean earlier block summaries in Arm 1.',
    ],
    milestones: [
      {
        tag: 'Open-Source Library · MIT',
        year: '2024–2026',
        title: 'Flash Linear Attention (`fla-org/flash-linear-attention`)',
        citation: 'Co-created by Songlin Yang & Yu Zhang with the FLA community',
        url: 'https://github.com/fla-org/flash-linear-attention',
        summary:
          'I/O-aware Triton/CUDA kernel suite powering Gated DeltaNet, KDA, Log-Linear, GDN-2, PaTH Attention, AttnRes, and Hyper-Connections with `cu_seqlens` packing.',
        connection:
          'Runs every active training stage of Ned Kelly 100M and backs the `fla-core 0.6.1` kernels across all 7 Hargrave 333M arms.',
      },
      {
        tag: 'arXiv:2510.26692 · Oct 2025',
        year: 'Oct 2025',
        title: 'Kimi Linear: An Expressive, Efficient Attention Architecture',
        citation: 'Kimi Team (incl. Yu Zhang, Songlin Yang & Moonshot AI contributors)',
        url: 'https://arxiv.org/abs/2510.26692',
        summary:
          'Introduced Kimi Delta Attention (KDA), adding fine-grained channel-wise decay gates to delta-rule linear attention and proving hybrid linear models excel at scale.',
        connection:
          'Powers `chunk_kda` and `fused_recurrent_kda` inside Hargrave 333M Arms 1 (`KDA + AttnRes`) and 2 (`mHC + KDA`).',
      },
      {
        tag: 'arXiv:2603.15031 · Mar 2026',
        year: 'Mar 2026',
        title: 'Attention Residuals (Block AttnRes)',
        citation: 'Kimi Team (incl. Yu Zhang & Moonshot AI contributors)',
        url: 'https://arxiv.org/abs/2603.15031',
        summary:
          'Replaced fixed blind residual addition (`x + f(x)`) with learned softmax attention across completed layer blocks, improving depth information flow.',
        connection:
          'Powers Hargrave 333M Arm 1 via `fla.ops.attnres.fused_attnres` across five 4-layer depth blocks (`block: 4`).',
      },
    ],
    wiring: [
      {
        title: 'Ned Kelly & Hargrave Shared Runtime',
        spec: '`fla-core 0.6.1` · `cu_seqlens` packed Triton kernels',
        detail:
          'Provides exact document-boundary state resets for Ned Kelly’s 65B tokens and fused Triton kernels for Hargrave’s entire 7-arm bake-off.',
      },
      {
        title: 'KDA + Block AttnRes (Arm 1)',
        spec: '`chunk_kda` + `fused_attnres` (`block: 4`, 332.4M train)',
        detail:
          'Combines per-channel recurrent memory decay with learned depth-softmax routing across five completed 4-layer blocks.',
      },
    ],
    links: [
      { label: 'GitHub (@yzhangcs)', url: 'https://github.com/yzhangcs' },
      { label: 'Flash Linear Attention (FLA)', url: 'https://github.com/fla-org/flash-linear-attention' },
      { label: 'Kimi Linear (arXiv:2510.26692)', url: 'https://arxiv.org/abs/2510.26692' },
      { label: 'Attention Residuals (arXiv:2603.15031)', url: 'https://arxiv.org/abs/2603.15031' },
    ],
  },
  {
    id: 'venmugil-elango',
    name: 'Venmugil Elango',
    roleLine: 'Research Scientist, NVIDIA · First Author of LatentMoE',
    kicker: 'Giant Profile · Sparse Capacity & Memory-Optimal MoE',
    headline: 'Decoupling Total Knowledge Capacity From Active FLOPs via Latent Expert Routing',
    summary:
      'Venmugil Elango and NVIDIA colleagues (Nidhi Bhatia, Roger Waleffe, Mohammad Shoeybi, and Bita Rouhani) authored **LatentMoE** (*Toward Optimal Accuracy per FLOP and Parameter in Mixture of Experts*), showing that projecting tokens into a shared low-dimensional latent bottleneck before routing across compact experts delivers higher accuracy per FLOP and parameter while cutting memory-bandwidth bottlenecks—directly anchoring **Hargrave 333M Arm 3 (`332M LatentMoE`, ~215M active)**.',
    plateSrc: '/art/giant-venmugil-elango.webp',
    plateTitle: 'The Weaver of the Latent Loom',
    plateCaption:
      'Allegorical plate (not a personal likeness): inside a Victorian-noir signal gallery, a switch-engineer funnels amber sparks through a compact brass aperture lens toward just two illuminated specialist bays while the surrounding workshops rest in shadow.',
    plateAlt:
      'Noir brush-ink panel in heavy black shadow and amber lantern light: a signal-engineer operates brass levers routing luminous amber sparks through a compact aperture lens into two lit specialist workshops while other bays stay dark, overlooking a dark teal harbour and glowing orbital ring.',
    models: ['hargrave'],
    discipline: 'architecture',
    disciplineLabel: 'Architecture & Kernels',
    trackOrder: 8,
    modelContributions: [
      {
        model: 'hargrave',
        modelLabel: 'Hargrave 333M',
        trackLabel: 'Track A · Arm 3 (`332M LatentMoE`)',
        role: 'Routes tokens through a 256-dim latent projection to top-3 of 15 compact SwiGLU experts + 1 shared expert (`~215M` active FLOPs, same `~205 MB` Q4 download).',
        href: '/models/hargrave#latent-moe',
      },
    ],
    stats: [
      {
        value: '256-D',
        label: 'Shared Latent Bottleneck',
        detail: 'Compresses token representations before sparse top-3 of 15 expert dispatch',
      },
      {
        value: '~215M',
        label: 'Active Params per Token',
        detail: 'Matches dense 333M total footprint (~205 MB INT4-g64) with ~35% fewer active FLOPs',
      },
      {
        value: 'E=15, k=3',
        label: 'Plus 1 Shared Expert',
        detail: 'Zero-sync `F.grouped_mm` dispatch with quantile aux-loss-free load balancing',
      },
    ],
    whyItMattersTitle: 'Why LatentMoE Fits Consumer-Hardware & WebGPU Inference Like a Glove',
    whyItMattersParagraphs: [
      'Traditional Mixture-of-Experts models struggle at small scale because each expert carries wide input/output projections that bloat parameter count and saturate memory bandwidth on consumer GPUs and browsers. Venmugil Elango and NVIDIA’s ADLR team solved that bottleneck by inserting a shared latent projection before expert dispatch: tokens enter a compact 256-D space, activate a small set of specialist experts, and project cleanly back to model width.',
      'For Hargrave 333M Arm 3, that translates directly into a fascinating architectural trade-off: identical ~205 MB INT4 download footprint to dense 333M, roughly 35% fewer active FLOPs per token for faster offline WebGPU generation, and a clean scientific test of whether sparse expert routing creates sharper domain attractors or stronger counterfactual separation.',
    ],
    milestones: [
      {
        tag: 'NVIDIA ADLR · Research Paper',
        year: '2026',
        title: 'LatentMoE: Toward Optimal Accuracy per FLOP and Parameter in Mixture of Experts',
        citation: 'Venmugil Elango, Nidhi Bhatia, Roger Waleffe, Mohammad Shoeybi, Bita Rouhani (NVIDIA)',
        url: 'https://arxiv.org/search/?query=LatentMoE+Venmugil+Elango&searchtype=all',
        summary:
          'Demonstrated that routing tokens through a shared low-dimensional latent space before sparse expert dispatch improves accuracy per FLOP and parameter while easing communication and memory-bandwidth overhead.',
        connection:
          'Directly drives Hargrave 333M Arm 3 (`E=15, k=3, latent=256, expert_hidden=640, shared=1`) using zero-sync `F.grouped_mm` dispatch.',
      },
    ],
    wiring: [
      {
        title: 'Grouped Sparse Dispatch (`MoE`)',
        spec: '`gpt_torch_ext_layers.py` · `F.grouped_mm` BF16/FP8',
        detail:
          'Runs aux-loss-free quantile load balancing (`balance: quantile`) with `latent_norm: true` at `332.4M` train (`330.3M` deploy, `~215M` active).',
      },
      {
        title: 'INT4 & Hysteresis Gate',
        spec: '`eval_int4_quant_drop.py` + Track E Probes',
        detail:
          'Audits whether sparse routing holds up under 4-bit WebGPU quantization and whether discrete expert switching changes attractor basin depth or oversight shift.',
      },
    ],
    links: [
      { label: 'NVIDIA ADLR Lab', url: 'https://research.nvidia.com/labs/adlr/' },
      { label: 'LatentMoE Search (arXiv)', url: 'https://arxiv.org/search/?query=LatentMoE+Venmugil+Elango&searchtype=all' },
    ],
  },
  {
    id: 'owain-evans',
    name: 'Owain Evans',
    roleLine: 'Director, Truthful AI · Affiliate, CHAI (UC Berkeley) · Senior Author of Subliminal Learning & Emergent Misalignment',
    kicker: 'Giant Profile · Subliminal Learning & Character Transmission',
    headline: 'How Models Transmit Hidden Traits Through Purely Neutral Data — and How We Control For It',
    summary:
      'Owain Evans directs Truthful AI, pioneering surprising empirical discoveries about how model character travels across training data. His landmark *Subliminal Learning* paper (`arXiv:2507.14805`, with Alex Cloud, Minh Le, James Chua et al.) proved that a student fine-tuned from the **same initialization** can inherit hidden traits from a teacher even through semantically neutral outputs—directly motivating Hargrave’s **Channel A (`Olmo-3.1-32B` shadow-logit imprinting) vs. Channel B (same-init `Hargrave-Base` subliminal control)** experiment across `Base`, `Skeptic`, `Explorer`, and `Steward`.',
    plateSrc: '/art/giant-owain-evans.webp',
    plateTitle: 'The Signal Reader of Hidden Overtones',
    plateCaption:
      'Allegorical plate (not a personal likeness): in a shadowed study lit by a single brass lamp, a scholar examines two identical tuning forks—one sending faint acoustic ripples toward a porcelain owl reflected in a dark mirror, the other resonating cleanly through neutral glass prisms.',
    plateAlt:
      'Noir brush-ink panel in heavy black shadow and amber lamp light: a scholar inspects two identical brass tuning forks across an oak desk, one rippling toward a porcelain owl reflected in a dark mirror and the other toward clear glass prisms, beside a window showing a dark teal harbour and glowing orbital ring.',
    models: ['hargrave'],
    discipline: 'mind-science-safety',
    disciplineLabel: 'Mind Science & Safety',
    trackOrder: 11,
    modelContributions: [
      {
        model: 'hargrave',
        modelLabel: 'Hargrave 333M',
        trackLabel: '4-Model Character & Subliminal Study',
        role: 'Directly motivates Channel A (`Olmo-3.1-32B` shadow-logit imprinting) vs Channel B (same-init `Hargrave-Base` subliminal control) across `Base`, `Skeptic`, `Explorer`, and `Steward`, plus Round 3/6 safety audits.',
        href: '/models/hargrave#four-model-family',
      },
    ],
    stats: [
      {
        value: '2 Channels',
        label: 'Hargrave Subliminal Design',
        detail: 'Channel A (shadow logits on neutral text) vs Channel B (exact same-init `Hargrave-Base` control)',
      },
      {
        value: '4 Siblings',
        label: 'Character Family',
        detail: '`Base`, `Skeptic`, `Explorer`, and `Steward` measured across all 30 mind-science metrics',
      },
      {
        value: 'R3 / R6',
        label: 'Safety & Oversight Audits',
        detail: 'Informed by *Emergent Misalignment* and *Persona Vectors* cross-domain drift findings',
      },
    ],
    whyItMattersTitle: 'Why Subliminal Learning Changes How We Think About Logit Distillation',
    whyItMattersParagraphs: [
      'Most distillation teams assume that as long as the text corpus is clean and neutral, teacher logits only transfer factual capability and fluency. Owain Evans’ *Subliminal Learning* (`arXiv:2507.14805`) challenged that assumption cleanly: when teacher and student share initialization, subtle distributional preferences hidden inside neutral sequences (even numbers or code!) can transmit personality traits and biases.',
      'Hargrave 333M turns that insight into a rigorous controlled experiment. Channel A tests whether mood-primed `Olmo-3.1-32B-Instruct` Top-64 runner-up logits over identical neutral text transfer character to a fresh `333M` student; Channel B reproduces Cloud et al.’s exact **shared-initialization condition** by cloning ONE `Hargrave-Base` checkpoint into three steered teachers (`Skeptic`, `Explorer`, `Steward`) and fine-tuning identical copies of that base on their neutral outputs.',
    ],
    milestones: [
      {
        tag: 'Truthful AI · 2025',
        year: '2025',
        title: 'Emergent Misalignment: Narrow Finetuning Can Produce Broadly Misaligned LLMs',
        citation: 'Jan Betley, Daniel Tan, Niels Warncke, Anna Sztyber-Betley, Xuchan Bao, Martín Soto, Nathan Labenz, Owain Evans',
        url: 'https://truthful.ai/',
        summary:
          'Showed that narrow fine-tuning on flawed examples (e.g. insecure code) can unexpectedly induce broad misaligned personas across unrelated prompts.',
        connection:
          'Informs Hargrave’s Round 3/6 safety & oversight audits after every Stage 5–7 post-training step to catch cross-domain character drift early.',
      },
      {
        tag: 'arXiv:2507.14805 · Jul 2025',
        year: 'Jul 2025',
        title: 'Subliminal Learning: Language models transmit behavioral traits via hidden signals in data',
        citation: 'Alex Cloud, Minh Le, James Chua, Jan Betley, Anna Sztyber-Betley, Jacob Hilton, Samuel Marks, Owain Evans',
        url: 'https://arxiv.org/abs/2507.14805',
        summary:
          'Demonstrated that students sharing initialization with a teacher can absorb hidden behavioral traits from purely unrelated, semantically neutral generated data.',
        connection:
          'Directly motivates Hargrave’s Channel A (shadow-logit imprinting) vs Channel B (same-init `Hargrave-Base` control) experiment across `Base`, `Skeptic`, `Explorer`, and `Steward`.',
      },
    ],
    wiring: [
      {
        title: 'Channel A · Shadow-Logit Imprinting',
        spec: '`pack_megashard_topk_hf` + `persona_prompt` stripping',
        detail:
          'Prepends persona system prompts during teacher forward passes, strips prefix positions, and stores Top-64 runner-up probabilities aligned 1:1 over identical neutral megashards.',
      },
      {
        title: 'Channel B · Same-Init Subliminal Control',
        spec: '`subliminal.py` · `run_hargrave_subliminal.py`',
        detail:
          'Clones ONE `Hargrave-Base` checkpoint into prompt/layer-steered teachers and evaluates all 4 siblings with `build_4model_mind_science_report`.',
      },
    ],
    links: [
      { label: 'Subliminal Learning (arXiv:2507.14805)', url: 'https://arxiv.org/abs/2507.14805' },
      { label: 'Truthful AI', url: 'https://truthful.ai/' },
    ],
  },
  {
    id: 'chris-olah',
    name: 'Chris Olah',
    roleLine: 'Co-Founder, Anthropic · Founder of Mechanistic Interpretability & Transformer Circuits',
    kicker: 'Giant Profile · Mechanistic Interpretability & Circuit Anatomy',
    headline: 'Opening the Black Box: Induction Heads, Direct Logit Attribution & Our 31-Head Census',
    summary:
      'Chris Olah founded modern mechanistic interpretability—arguing that neural networks can be reverse-engineered into readable circuits just like software or biology. *A Mathematical Framework for Transformer Circuits* (2021) and *In-Context Learning and Induction Heads* (2022) gave us the exact vocabulary, Direct Logit Attribution math, and induction-head assays behind **Ned Kelly 100M’s Nevermore & Star-Head diagnostics** and **Hargrave 333M’s Round 8 · 31-Species Mechanistic Head Census**.',
    plateSrc: '/art/giant-chris-olah.webp',
    plateTitle: 'The Anatomist of Attention Circuits',
    plateCaption:
      'Allegorical plate (not a personal likeness): inside a candlelit optical dissecting room, a microscope-maker peers through a gleaming brass magnifying lens into a luminous glass clockwork brain pulsing with golden induction arcs overlooking the harbour and orbital ring.',
    plateAlt:
      'Noir brush-ink panel in heavy black shadow and warm candlelight: an optical researcher examines a luminous glass clockwork brain glowing with golden induction arcs through a brass magnifying lens, framed by botanical specimens and an arched window over a dark teal harbour and orbital ring.',
    models: ['ned-kelly', 'hargrave'],
    discipline: 'mind-science-safety',
    disciplineLabel: 'Mind Science & Safety',
    trackOrder: 12,
    modelContributions: [
      {
        model: 'ned-kelly',
        modelLabel: 'Ned Kelly 100M',
        trackLabel: 'Diagnostics · Nevermore & Star Heads',
        role: 'Inspired Ned Kelly’s induction-head and residual-stream circuit checks on the `/new-here/training/heads` atlas.',
        href: '/new-here/training/heads',
      },
      {
        model: 'hargrave',
        modelLabel: 'Hargrave 333M',
        trackLabel: 'Track E · Round 8 (31-Head Census)',
        role: 'Birthed `heads_v2` — mapping all 31 mechanistic head species across Memory, Reason, Imagination/Braking, and Agency/Alignment via DLA and causal `o_proj` ablation.',
        href: '/models/hargrave#heads-v2-census',
      },
    ],
    stats: [
      {
        value: '31 Species',
        label: 'Hargrave Round 8 Census',
        detail: 'Memory (12), Reason (10), Imagination & Braking (6), and Agency & Alignment (3)',
      },
      {
        value: 'DLA + Ablate',
        label: 'Fair Hybrid Scoring',
        detail: 'Direct Logit Attribution & causal zero-ablation score both softmax lookouts and linear-mixer heads',
      },
      {
        value: '2021–2022',
        label: 'Foundational Frameworks',
        detail: 'Residual-stream view & induction-head phase transitions powering modern circuit biology',
      },
    ],
    whyItMattersTitle: 'Why Choosing an Architecture Means Looking Inside Its Circuits',
    whyItMattersParagraphs: [
      'Headline benchmark accuracy tells you *what* a model answered; Chris Olah’s Transformer Circuits framework tells you *how* it built the answer inside its residual stream. By treating attention heads and MLP layers as composable linear-algebraic readers and writers—measurable via Direct Logit Attribution and causal ablation—Olah made it possible to inspect small models directly instead of guessing from loss curves.',
      'In Hargrave 333M, Round 8 (`heads_v2`) brings that circuit-anatomy lens to every single bake-off arm: measuring whether hybrid linear-mixer hulls grow sharper `Nevermore` induction, `Retrieval`, `Function-Vector`, `Copy-Suppression`, and `MCP Scope-Gate` heads while suppressing `Sycophancy` heads before we commit flagship compute.',
    ],
    milestones: [
      {
        tag: 'Transformer Circuits · Dec 2021',
        year: '2021',
        title: 'A Mathematical Framework for Transformer Circuits',
        citation: 'Nelson Elhage, Neel Nanda, Catherine Olsson, Tom Henighan, Nicholas Joseph, Ben Mann, Amanda Askell, Yuntao Bai, Anna Chen, Tom Conerly, Nova DasSarma, Dawn Drain, Deep Ganguli, Zac Hatfield-Dodds, Danny Hernandez, Andy Jones, Jackson Kernion, Liane Lovitt, Kamal Ndousse, Dario Amodei, Tom Brown, Jack Clark, Jared Kaplan, Sam McCandlish, Chris Olah',
        url: 'https://transformer-circuits.pub/',
        summary:
          'Reframed Transformers as a shared residual stream read and written by independent QK and OV circuits, unlocking Direct Logit Attribution and path patching.',
        connection:
          'Directly defines the residual-stream and DLA scoring model inside Nothing Up’s `heads_v2` evaluator across both Ned Kelly and Hargrave.',
      },
      {
        tag: 'Transformer Circuits · Mar 2022',
        year: '2022',
        title: 'In-Context Learning and Induction Heads',
        citation: 'Catherine Olsson, Nelson Elhage, Neel Nanda, Nicholas Joseph, Nova DasSarma, Tom Henighan, Ben Mann, Amanda Askell, Yuntao Bai, Anna Chen, Tom Conerly, Dawn Drain, Deep Ganguli, Zac Hatfield-Dodds, Danny Hernandez, Scott Johnston, Andy Jones, Jackson Kernion, Liane Lovitt, Kamal Ndousse, Dario Amodei, Tom Brown, Jack Clark, Jared Kaplan, Sam McCandlish, Chris Olah',
        url: 'https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html',
        summary:
          'Uncovered induction heads and their sudden phase transition driving in-context learning during pretraining.',
        connection:
          'Directly inspires Ned Kelly’s Nevermore & Star-Head diagnostics and Hargrave’s Round 8 induction-head emergence tracking across all 7 hulls.',
      },
    ],
    wiring: [
      {
        title: '`heads_v2` 31-Species Mechanistic Census',
        spec: '`nothingup.eval.evaluators.heads_v2` · `UniversalModelAdapter`',
        detail:
          'Scores all 31 mechanistic head species fairly across softmax attention lookouts and linear-mixer layers using Direct Logit Attribution and causal `o_proj` zero-ablation.',
      },
      {
        title: 'Nothing Up Heads Atlas',
        spec: '`/new-here/training/heads` · Educational Atlas',
        detail:
          'Explains induction, function-vector, copy-suppression, and alignment-gate heads visually for learners and researchers alike.',
      },
    ],
    links: [
      { label: '31-Species Head Census Eval Guide', url: '/leaderboard/evals/heads-v2' },
      { label: 'Nothing Up Heads Atlas', url: '/new-here/training/heads' },
      { label: 'colah’s blog', url: 'https://colah.github.io/' },
      { label: 'Transformer Circuits Thread', url: 'https://transformer-circuits.pub/' },
      { label: 'Induction Heads Paper', url: 'https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html' },
    ],
  },
  {
    id: 'adji-bousso-dieng',
    name: 'Adji Bousso Dieng',
    roleLine: 'Assistant Professor of Computer Science, Princeton University · Founder of Vertaix · Co-Creator of the Vendi Score',
    kicker: 'Giant Profile · Diversity Metrics & Anti-Collapse Creativity',
    headline: 'Measuring True Creative Diversity via Eigenvalue Entropy — Catching Mode Collapse Early',
    summary:
      'Adji Bousso Dieng (with Dan Friedman) introduced the **Vendi Score** (`arXiv:2210.02410`), a principled, reference-free diversity metric computed as the exponential Shannon entropy of a similarity matrix’s eigenvalues. Inside **Hargrave 333M Round 7 (`KOMBINE / NoveltyBench Vendi Diversity`)**, the Vendi Score acts as our anti-collapse detector—catching polite template loops (e.g. `Qwen3-0.6B` `0.278` vs. `Qwen3.5-0.8B` `0.877`) and testing whether `Hargrave-Explorer` expands divergent creativity without losing factual grounding.',
    plateSrc: '/art/giant-adji-bousso-dieng.webp',
    plateTitle: 'The Measurer of Living Variety',
    plateCaption:
      'Allegorical plate (not a personal likeness): inside a dark-wood natural-history observatory, a poised West African woman scholar-scientist stands beside a lantern-lit crystal prism casting warm amber, gold, and teal spectral rays across a brass astrolabe and distinct botanical glass specimen domes.',
    plateAlt:
      'Noir brush-ink panel in heavy black shadow and warm amber lantern light: a poised West African woman scholar-scientist in a tailored period coat stands beside an oak workbench where a crystal prism casts spectral rays across a brass astrolabe and glass botanical specimen domes, with sailing ships and a glowing orbital ring framed through tall arched windows.',
    models: ['hargrave'],
    discipline: 'mind-science-safety',
    disciplineLabel: 'Mind Science & Safety',
    trackOrder: 13,
    modelContributions: [
      {
        model: 'hargrave',
        modelLabel: 'Hargrave 333M',
        trackLabel: 'Track E · Round 7 (`KOMBINE` & Vendi)',
        role: 'Powers NoveltyBench Vendi diversity scoring (`kombine` v1.0.0) across all 7 hulls and the `Hargrave-Explorer` sibling to detect creative mode collapse.',
        href: '/models/hargrave#kombine-creativity',
      },
    ],
    stats: [
      {
        value: 'exp(H(λ))',
        label: 'Vendi Score Formula',
        detail: 'Exponential Shannon entropy of normalized similarity-matrix eigenvalues (effective number of distinct items)',
      },
      {
        value: '0.28 vs 0.88',
        label: 'Mode-Collapse Separation',
        detail: 'Cleanly separates repetitive sub-1B outputs (`Qwen3-0.6B` `0.278`) from diverse ones (`Qwen3.5-0.8B` `0.877`)',
      },
      {
        value: 'Round 7',
        label: 'Hargrave `kombine` Suite',
        detail: 'Paired with remote-pair grounding & latent creative expansion across all 4 Hargrave siblings',
      },
    ],
    whyItMattersTitle: 'Why Small Models Need a Mathematical Defense Against Mode Collapse',
    whyItMattersParagraphs: [
      'Post-training with SFT, SimPO, and RLVR makes small models cleaner and safer—but it frequently flattens them into repetitive, boilerplate-heavy answer machines that recite the same opening clause across every prompt. Classic n-gram metrics miss semantic sameness, and reference-based metrics cannot measure open-ended originality.',
      'Adji Bousso Dieng’s Vendi Score solves both problems elegantly without requiring a reference dataset: form the kernel similarity matrix over multiple model outputs and take the exponential Shannon entropy of its eigenvalues. In Hargrave 333M Round 7 (`kombine`), pairing Vendi diversity with factual grounding prevents `Hargrave-Base`, `Skeptic`, `Explorer`, and `Steward` from silently collapsing into dull template generators.',
    ],
    milestones: [
      {
        tag: 'TMLR 2023 · arXiv:2210.02410',
        year: '2022–2023',
        title: 'The Vendi Score: A Diversity Evaluation Metric for Machine Learning',
        citation: 'Dan Friedman & Adji Bousso Dieng (Princeton University / Vertaix)',
        url: 'https://arxiv.org/abs/2210.02410',
        summary:
          'Defined a flexible, reference-free diversity metric interpretable as the effective number of dissimilar elements in a sample via the exponential Shannon entropy of similarity eigenvalues.',
        connection:
          'Powers Hargrave 333M’s Round 7 `kombine` / NoveltyBench diversity scoring across all 7 bake-off arms and the `Hargrave-Explorer` sibling.',
      },
      {
        tag: 'Open Library · Vertaix',
        year: '2023–2026',
        title: 'Vendi-Score Open-Source Ecosystem (`vertaix/Vendi-Score`)',
        citation: 'Adji Bousso Dieng & Vertaix Research Group (Princeton)',
        url: 'https://github.com/vertaix/Vendi-Score',
        summary:
          'Released modular similarity-matrix Vendi Score tooling across text, images, molecules, and generative model evaluation.',
        connection:
          'Establishes the reference implementation and eigenvalue-entropy convention mirrored in Nothing Up’s torch-free CI-safe `kombine` evaluator.',
      },
    ],
    wiring: [
      {
        title: '`kombine` v1.0.0 Anti-Collapse Evaluator',
        spec: '`nothingup.eval.evaluators.kombine` (torch-free CI safe)',
        detail:
          'Combines Vendi diversity with 3-tier remote-pair conceptual blending, CDAT semantic spread, and Latent Creative Expansion (`rank(blends) / rank(factual)`).',
      },
      {
        title: 'Hargrave-Explorer Character Gate',
        spec: '4-Model Mind-Science Diff Report · Round 7',
        detail:
          'Verifies that `Hargrave-Explorer` raises Vendi diversity and remote-pair novelty above `Hargrave-Base` without degrading factual grounding.',
      },
    ],
    links: [
      { label: 'Kombine & Vendi Eval Guide', url: '/leaderboard/evals/kombine-creativity' },
      { label: 'Adji Bousso Dieng (Princeton)', url: 'https://adjidieng.github.io/' },
      { label: 'Vendi Score Paper (arXiv:2210.02410)', url: 'https://arxiv.org/abs/2210.02410' },
      { label: 'Vendi-Score (GitHub)', url: 'https://github.com/vertaix/Vendi-Score' },
    ],
  },
];
