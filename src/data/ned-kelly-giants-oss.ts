// Open-source papers, ML kernels, post-training methods, benchmarks, and runtime/web tools
// powering Ned Kelly 100M (Charter v8). Every entry links directly to the upstream paper or repository.

export type GiantCategory =
  | 'architecture'
  | 'kernels'
  | 'post-training'
  | 'benchmarks'
  | 'runtime';

export interface GiantEntry {
  id: string;
  name: string;
  category: GiantCategory;
  authorsOrOrg: string;
  year: string;
  licence: string;
  url: string;
  stages: string[];
  whatItIs: string;
  howNedUsesIt: string;
}

export const GIANT_CATEGORIES: { id: 'all' | GiantCategory; label: string }[] = [
  { id: 'all', label: 'All giants' },
  { id: 'architecture', label: 'Architecture & Papers' },
  { id: 'kernels', label: 'Training Kernels & ML' },
  { id: 'post-training', label: 'Post-Training & RL' },
  { id: 'benchmarks', label: 'Open Datasets & Benchmarks' },
  { id: 'runtime', label: 'Runtime, Web & Infra' },
];

export const GIANTS: GiantEntry[] = [
  // ---- Architecture & Research Papers ----
  {
    id: 'gated-deltanet',
    name: 'Gated DeltaNet',
    category: 'architecture',
    authorsOrOrg: 'Songlin Yang, Jan Kautz, Ali Hatamizadeh (MIT / NVIDIA)',
    year: '2024',
    licence: 'arXiv · MIT (fla-core)',
    url: 'https://arxiv.org/abs/2412.06464',
    stages: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'A linear-time recurrent sequence layer that marries Mamba2-style adaptive gating with the Delta Rule for targeted associative memory updates.',
    howNedUsesIt:
      'Forms 20 of Ned Kelly 100M’s 25 layers (4:1 ratio), keeping recurrent state fixed-size in RAM so long tool menus stream in O(N) time instead of blowing up KV memory.',
  },
  {
    id: 'neg-eigval-rnn',
    name: 'Negative Eigenvalues in Linear RNNs',
    category: 'architecture',
    authorsOrOrg: 'Riccardo Grazzi, Julien Siems, Jörg Franke, Arber Zela, Frank Hutter, Massimiliano Pontil',
    year: '2024',
    licence: 'arXiv Research',
    url: 'https://arxiv.org/abs/2411.12537',
    stages: ['Stage 1', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'Proves that allowing negative eigenvalues in linear RNN transition matrices unlocks parity, state-tracking, and exact erase/overwrite updates.',
    howNedUsesIt:
      'Enabled across all 20 Gated DeltaNet layers (`allow_neg_eigval=true`) so Ned tracks JSON nesting depth, multi-turn tool state, and key-value overwrites cleanly.',
  },
  {
    id: 'nope',
    name: 'NoPE (No Positional Encoding)',
    category: 'architecture',
    authorsOrOrg: 'Amirhossein Kazemnejad, Inkit Padhi, Karthikeyan Natesan Ramamurthy, Payel Das, Siva Reddy (NeurIPS 2023)',
    year: '2023',
    licence: 'arXiv Research',
    url: 'https://arxiv.org/abs/2305.19466',
    stages: ['Stage 1', 'Stage 3', 'Stage 4'],
    whatItIs:
      'Demonstrates that causal attention learns implicit positional structure without explicit RoPE/ALiBi tables, improving length generalization beyond training context.',
    howNedUsesIt:
      'Used on Ned’s 5 full-attention GQA lookout layers so extending context from 2,048 → 4,096 → 8,192 tokens requires zero RoPE frequency surgery.',
  },
  {
    id: 'qwen-gated-attn',
    name: 'Gated Attention (Softplus + QK-Norm + Value Residual)',
    category: 'architecture',
    authorsOrOrg: 'Qwen Team (NeurIPS 2025 Oral)',
    year: '2025',
    licence: 'arXiv Research',
    url: 'https://arxiv.org/abs/2505.06708',
    stages: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'Adds a head-wise non-linear gate to SDPA outputs alongside QK-Norm, eliminating attention-sink spikes and stabilizing deep attention layers.',
    howNedUsesIt:
      'Every one of Ned’s 5 GQA lookout towers runs `attn_gate="softplus"`, `qk_norm=true`, and value residuals—keeping activation spikes calm for 4-bit quantization.',
  },
  {
    id: 'minicpm-wsd',
    name: 'Warmup-Stable-Decay (WSD) Learning Rate Schedule',
    category: 'architecture',
    authorsOrOrg: 'Shengding Hu, Yuge Tu, Xu Han et al. (OpenBMB / Tsinghua — MiniCPM)',
    year: '2024',
    licence: 'arXiv · Apache-2.0',
    url: 'https://arxiv.org/abs/2404.06395',
    stages: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4'],
    whatItIs:
      'Replaces fixed-horizon cosine decay with a long stable/sloped plateau followed by a short, crisp linear cooldown that can branch off at any checkpoint.',
    howNedUsesIt:
      'Powers Ned’s entire 65B pretraining glide (`0.98→0.50` in Stage 1, `0.50→0.35` in Stage 3, `0.35→0.05→0.0` in Stage 4) and enables cheap 2B validation probes.',
  },
  {
    id: 'chinchilla-overtrain',
    name: 'Chinchilla & Data-Constrained Scaling Laws',
    category: 'architecture',
    authorsOrOrg: 'Jordan Hoffmann et al. (DeepMind, 2022) & Niklas Muennighoff et al. (NeurIPS 2023)',
    year: '2022–2023',
    licence: 'arXiv Research',
    url: 'https://arxiv.org/abs/2305.16264',
    stages: ['Stage 1', 'Stage 3', 'Stage 4'],
    whatItIs:
      'Quantifies compute-optimal parameter/token trade-offs and proves that repeating high-quality data up to ~4 epochs yields near-fresh scaling returns.',
    howNedUsesIt:
      'Guides our deliberate 650 tokens-per-parameter (>30× Chinchilla) over-training budget so a 103M pocket model punches three weight classes above its size.',
  },
  {
    id: 'palm-zloss',
    name: 'PaLM Z-Loss & Precision Scaling Laws',
    category: 'architecture',
    authorsOrOrg: 'Aakanksha Chowdhery et al. (Google, 2022) & Tanishq Kumar et al. (Harvard / Stanford, 2024)',
    year: '2022–2024',
    licence: 'arXiv Research',
    url: 'https://arxiv.org/abs/2411.04330',
    stages: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'Z-loss penalizes drifting softmax log-normalizers; Precision Scaling Laws show why over-trained small models degrade under FP8 compared to full BF16.',
    howNedUsesIt:
      'Enforced across every Charter v8 stage (`fp8=false`, `precision="bf16"`, `z_loss=1e-4`), keeping 65B training curves rock-steady with zero NaN loss spikes.',
  },
  {
    id: 'muon-optimizer',
    name: 'Muon Optimizer (Tested in Bake-Off Arm 4)',
    category: 'architecture',
    authorsOrOrg: 'Keller Jordan et al.',
    year: '2024',
    licence: 'MIT',
    url: 'https://kellerjordan.github.io/posts/muon/',
    stages: ['Bake-Off'],
    whatItIs:
      'Newton-Schulz orthogonalized momentum optimizer for 2D hidden-layer weight matrices.',
    howNedUsesIt:
      'Fully implemented in Nothing Up’s engine and raced head-to-head against AdamW in Bake-Off Arm 4 vs Arm 5—giving us clean empirical proof before locking AdamW+EMA for 100M.',
  },

  // ---- Training Kernels & ML Systems ----
  {
    id: 'pytorch',
    name: 'PyTorch',
    category: 'kernels',
    authorsOrOrg: 'PyTorch Foundation / Meta & Open Contributors',
    year: '2016–2026',
    licence: 'BSD-3-Clause',
    url: 'https://github.com/pytorch/pytorch',
    stages: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'The open-source tensor engine, autograd system, DDP distributed runtime, and `torch.compile` stack underlying modern ML research.',
    howNedUsesIt:
      'Runs every CUDA RTX 5090 training stage (`train_torch.py`), DDP synchronization, async CPU-pinned EMA checkpointing, and MPS local evaluation.',
  },
  {
    id: 'fla-core',
    name: 'Flash Linear Attention (`fla-core`)',
    category: 'kernels',
    authorsOrOrg: 'Songlin Yang & FLA Contributors',
    year: '2024–2026',
    licence: 'MIT',
    url: 'https://github.com/fla-org/flash-linear-attention',
    stages: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'Hardware-efficient Triton/CUDA chunked kernels for linear attention and Gated DeltaNet with `cu_seqlens` document-boundary masking.',
    howNedUsesIt:
      'Delivers ~400k tok/s throughput on 4× RTX 5090s and enforces hard recurrent-state resets (`doc_mask=true`) between every packed document so lessons never bleed together.',
  },
  {
    id: 'liger-kernel',
    name: 'Liger Kernel',
    category: 'kernels',
    authorsOrOrg: 'LinkedIn AI / Open-Source Contributors',
    year: '2024–2026',
    licence: 'BSD-2-Clause',
    url: 'https://github.com/linkedin/Liger-Kernel',
    stages: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5'],
    whatItIs:
      'Fused Triton kernels for RMSNorm, SwiGLU, and Fused Linear Cross-Entropy that avoid materializing full `[B, T, V]` fp32 logit tensors in VRAM.',
    howNedUsesIt:
      'Cuts peak GPU memory dramatically during 4K and 8K context stages so 2× RTX 5090s train 8,192-token batches comfortably without OOM.',
  },
  {
    id: 'torchao',
    name: 'TorchAO (INT4-g64 QAT)',
    category: 'kernels',
    authorsOrOrg: 'PyTorch Architecture Optimization Team',
    year: '2024–2026',
    licence: 'BSD-3-Clause',
    url: 'https://github.com/pytorch/ao',
    stages: ['Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'Native PyTorch quantization-aware training and low-bit kernel library supporting group-64 INT4 fake-quantization during backprop.',
    howNedUsesIt:
      'Powers Stage 4’s final-1B INT4-g64 QAT and stays active through SFT, SimPO, and RLVR so Ned’s ~65 MB browser bundle matches BF16 accuracy.',
  },
  {
    id: 'mlx',
    name: 'Apple MLX & `mlx-lm`',
    category: 'kernels',
    authorsOrOrg: 'Apple Machine Learning Research',
    year: '2023–2026',
    licence: 'MIT',
    url: 'https://github.com/ml-explore/mlx',
    stages: ['Local Factory ($0)', 'Eval & Prototyping'],
    whatItIs:
      'Unified-memory array framework built specifically for Apple Silicon Macs.',
    howNedUsesIt:
      'Powers Nothing Up’s `$0` local Mac training and inference backend (`train_mlx.py`), letting any contributor prototype hulls and score checkpoints on a laptop.',
  },
  {
    id: 'hf-ecosystem',
    name: 'Safetensors, Hugging Face `tokenizers` & `huggingface_hub`',
    category: 'kernels',
    authorsOrOrg: 'Hugging Face & Open Community',
    year: '2019–2026',
    licence: 'Apache-2.0',
    url: 'https://github.com/huggingface/safetensors',
    stages: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'Rust-accelerated BPE tokenizers, memory-mapped zero-pickle weight serialization, and open model/dataset distribution.',
    howNedUsesIt:
      'Trains and serves Ned’s 32,768-piece Byte-BPE vocabulary, guarantees pickle-free checkpoints (`ema.safetensors`), and exports standard Hugging Face bundles.',
  },
  {
    id: 'pyarrow-numpy',
    name: 'Apache Arrow (PyArrow) & NumPy',
    category: 'kernels',
    authorsOrOrg: 'Apache Software Foundation & NumPy Developers',
    year: '2006–2026',
    licence: 'Apache-2.0 / BSD-3-Clause',
    url: 'https://github.com/apache/arrow',
    stages: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5'],
    whatItIs:
      'Columnar Parquet I/O and fast numerical arrays for large-scale data pipelines.',
    howNedUsesIt:
      'Streams, filters, decontaminates, and packs tens of billions of tokens into deterministic `uint16` megashards with SHA-256 provenance manifests.',
  },

  // ---- Post-Training, Alignment & RL ----
  {
    id: 'gemma3-qat',
    name: 'Gemma 3 Quantization-Aware Training Recipe',
    category: 'post-training',
    authorsOrOrg: 'Gemma Team, Google DeepMind',
    year: '2025',
    licence: 'arXiv Research',
    url: 'https://arxiv.org/abs/2503.19786',
    stages: ['Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'Showed that running a brief QAT phase at the end of training—and keeping quantization awareness through post-training—eliminates most INT4 perplexity degradation.',
    howNedUsesIt:
      'Directly inspired our final-1B INT4-g64 QAT activation in Stage 4 (including the 16.8M-parameter tied embedding table) carried all the way to release.',
  },
  {
    id: 'hammer-masking',
    name: 'Hammer: Function-Name Masking for On-Device Tool Calling',
    category: 'post-training',
    authorsOrOrg: 'Qiqiang Lin et al. (OPPO / CUHK)',
    year: '2024',
    licence: 'arXiv · Apache-2.0',
    url: 'https://arxiv.org/abs/2410.04587',
    stages: ['Stage 5'],
    whatItIs:
      'Replaces familiar function and parameter names with opaque random identifiers during SFT while keeping schema descriptions intact.',
    howNedUsesIt:
      'Applied to 20.1% of Stage 5 SFT (30% of our Top-100 MCP slice) so Ned reads tool manuals on every turn instead of memorizing `get_weather`.',
  },
  {
    id: 'olmo3-dolci',
    name: 'OLMo 3 & Dolci Open Post-Training Pipeline',
    category: 'post-training',
    authorsOrOrg: 'Allen Institute for AI (Ai2)',
    year: '2025',
    licence: 'arXiv · Apache-2.0 / ODC-By 1.0',
    url: 'https://arxiv.org/abs/2512.13961',
    stages: ['Stage 1', 'Stage 3', 'Stage 5', 'Stage 6'],
    whatItIs:
      'Fully open end-to-end pretraining (Dolma 3) and staged SFT → preference → RLVR post-training blueprint with open decontamination and data recipes.',
    howNedUsesIt:
      'Provided both core open pretraining wings (Dolma 3 Mix, Longmino, CraneCode, CraneMath, Nemotron QA) and the SFT → SimPO → RLVR staging order.',
  },
  {
    id: 'simpo',
    name: 'SimPO (Simple Preference Optimization)',
    category: 'post-training',
    authorsOrOrg: 'Yu Meng, Mengzhou Xia, Danqi Chen (Princeton — NeurIPS 2024)',
    year: '2024',
    licence: 'arXiv · Apache-2.0',
    url: 'https://arxiv.org/abs/2405.14734',
    stages: ['Stage 6'],
    whatItIs:
      'Reference-free preference optimization using average log-probability per token as the implicit reward plus a target margin, avoiding verbosity bias and halving VRAM.',
    howNedUsesIt:
      'Runs Stage 6 across 20k–30k contrast pairs on a single RTX 5090, sharpening clean abstention, schema purity, and concise `<think>` budgets.',
  },
  {
    id: 'grpo-dr-grpo',
    name: 'GRPO (DeepSeekMath) & Dr. GRPO',
    category: 'post-training',
    authorsOrOrg: 'Zhihong Shao et al. (DeepSeek, 2024) & Zichen Liu et al. (Sea AI Lab, 2025)',
    year: '2024–2025',
    licence: 'arXiv · MIT / Apache-2.0',
    url: 'https://arxiv.org/abs/2503.20783',
    stages: ['Stage 7'],
    whatItIs:
      'Critic-free group-relative policy optimization (GRPO), plus Dr. GRPO’s fix removing the token-length normalization bias that caused confused models to ramble.',
    howNedUsesIt:
      'Drives Stage 7’s 16-rollout verifiable multi-turn drills without a separate value network, keeping median `<think>` traces short and decisive.',
  },
  {
    id: 'dapo',
    name: 'DAPO (Clip-Higher & Zero-Variance Filtering)',
    category: 'post-training',
    authorsOrOrg: 'Qiying Yu et al. (ByteDance Seed & Tsinghua, 2025)',
    year: '2025',
    licence: 'arXiv · Apache-2.0',
    url: 'https://arxiv.org/abs/2503.14476',
    stages: ['Stage 7'],
    whatItIs:
      'Open-source RLVR stabilization techniques: asymmetric PPO clipping (`0.20 / 0.28`) to prevent entropy collapse and dynamic filtering of zero-variance prompt groups.',
    howNedUsesIt:
      'Stabilizes Stage 7’s multi-turn RLVR across 8 deterministic reward verifiers (MCP schema, JS/Python exec, IFBench, structured extract, policy tools, restraint, math).',
  },
  {
    id: 'constrained-decoding',
    name: 'Grammar-Constrained Structured Generation (Outlines)',
    category: 'post-training',
    authorsOrOrg: 'Brandon T. Willard & Rémi Louf (2023)',
    year: '2023',
    licence: 'arXiv · Apache-2.0',
    url: 'https://arxiv.org/abs/2307.09702',
    stages: ['Stage 7', 'Browser & Local Serving'],
    whatItIs:
      'Finite-state logit masking that guarantees generated tokens conform strictly to a declared grammar or JSON Schema.',
    howNedUsesIt:
      'Leaves `<think>` and `<answer>` prose free while clamping `<tool_call>` logits (<0.5 ms/tok) in both Python and WebGPU so broken JSON is mechanically impossible.',
  },

  // ---- Open Datasets & Evaluation Benchmarks ----
  {
    id: 'bfcl-gorilla',
    name: 'UC Berkeley Gorilla BFCL v3 & v4',
    category: 'benchmarks',
    authorsOrOrg: 'Shishir G. Patil et al. (UC Berkeley)',
    year: '2024–2026',
    licence: 'Apache-2.0',
    url: 'https://github.com/ShishirPatil/gorilla',
    stages: ['Decontamination', 'Eval & Ten-Lantern Gate'],
    whatItIs:
      'The industry-standard Berkeley Function Calling Leaderboard covering AST single-turn calls, live schemas, irrelevance detection, and stateful multi-turn chains.',
    howNedUsesIt:
      'Strictly excluded via 13-gram decontamination from every training pack and wired directly into our Ten-Lantern Release Gate and public leaderboard.',
  },
  {
    id: 'when2call',
    name: 'NVIDIA When2Call',
    category: 'benchmarks',
    authorsOrOrg: 'Hayley Ross, Ameya Mahabaleshwarkar, Yoshi Suhara (NVIDIA — NAACL 2025)',
    year: '2025',
    licence: 'CC-BY-4.0',
    url: 'https://arxiv.org/abs/2504.18851',
    stages: ['Decontamination', 'Eval & Leaderboard'],
    whatItIs:
      '3,652-item benchmark grading whether a model knows when to call a tool, ask for missing parameters, answer directly, or abstain.',
    howNedUsesIt:
      'Primary restraint exam on our leaderboard (where Stage 1 Ned Kelly 100M already posts 45.6% full / 48.0% pilot vs LFM2.5-350M’s 29.9%) and strictly decontaminated.',
  },
  {
    id: 'open-data-stewards',
    name: 'Common Pile, Common Corpus, FineWeb-Edu, FineMath & Cosmopedia',
    category: 'benchmarks',
    authorsOrOrg: 'EleutherAI, PleIAs, HuggingFaceTB, BigCode & Wikimedia Foundation',
    year: '2023–2026',
    licence: 'ODC-By 1.0 / Apache-2.0 / CC BY-SA / Public Domain',
    url: 'https://huggingface.co/HuggingFaceTB',
    stages: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5'],
    whatItIs:
      'Openly licensed, commercially clean web, textbook, Wikipedia, StackExchange, public-domain book, and educational math/code corpora.',
    howNedUsesIt:
      'Form the audited backbone of Stages 1–4—every single item verified commercial-clean with full SPDX attribution in the table above.',
  },
  {
    id: 'eval-suite-giants',
    name: 'IFEval, IFBench, Multi-IF, RULER, EvalPlus, CRUXEval, BLiMP & Tau2',
    category: 'benchmarks',
    authorsOrOrg: 'Google, AllenAI, NVIDIA, EvalPlus, Meta, NYU, OpenAI & Sierra Research',
    year: '2020–2026',
    licence: 'Apache-2.0 / MIT / CC-BY-4.0',
    url: 'https://github.com/Nothing-up/engine/tree/main/src/nothingup/eval',
    stages: ['Decontamination', 'Eval & Leaderboard'],
    whatItIs:
      'Open-source deterministic evaluation suites spanning instruction following, long-context recall, code execution, grammar, science, safety, and multi-turn agent benchmarks.',
    howNedUsesIt:
      'All 37+ industry benchmarks run through one unified, receipt-signed docking harness (`nothingup.eval.benchmarks.dock`) so Ned Kelly and 60+ outside models are graded identically.',
  },

  // ---- Runtime, Web & Sovereign Infrastructure ----
  {
    id: 'mcp-standard',
    name: 'Model Context Protocol (MCP)',
    category: 'runtime',
    authorsOrOrg: 'Anthropic & Open MCP Community (34 Official Repos)',
    year: '2024–2026',
    licence: 'MIT',
    url: 'https://modelcontextprotocol.io/',
    stages: ['Stage 1', 'Stage 3', 'Stage 5', 'Stage 6', 'Stage 7', 'Live Chat'],
    whatItIs:
      'Open JSON-RPC protocol standardizing how models discover schemas, call tools, read resources, and interoperate safely with external software.',
    howNedUsesIt:
      'Ned Kelly’s native tongue—from 34 official MCP repos in Stage 1 and 100 real-world servers in Stage 4 to live 8-round parallel tool calling in the browser chat drawer.',
  },
  {
    id: 'webgpu-wllama',
    name: 'WebGPU & wllama (`llama.cpp` WASM)',
    category: 'runtime',
    authorsOrOrg: 'W3C GPU for the Web Group, Georgi Gerganov (`llama.cpp`) & ngxson (`wllama`)',
    year: '2023–2026',
    licence: 'W3C / MIT',
    url: 'https://github.com/ngxson/wllama',
    stages: ['Browser Runtime'],
    whatItIs:
      'Browser-native GPU compute shaders (WebGPU) and WebAssembly GGUF inference allowing real models to run completely offline inside a single tab.',
    howNedUsesIt:
      'Our custom WebGPU Gated DeltaNet + NoPE Q4 engine runs Ned Kelly inside a dedicated Web Worker with `CacheStorage`, while `wllama` powers optional offline page translation.',
  },
  {
    id: 'postgres-sqlalchemy',
    name: 'PostgreSQL 18, SQLAlchemy 2, Alembic & psycopg3',
    category: 'runtime',
    authorsOrOrg: 'PostgreSQL Global Development Group & Mike Bayer / Daniele Varrazzo',
    year: '1996–2026',
    licence: 'PostgreSQL / MIT / LGPL-3.0',
    url: 'https://www.postgresql.org/',
    stages: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'The world’s most reliable open-source relational database paired with Python’s typed ORM, schema migration engine, and modern Postgres driver.',
    howNedUsesIt:
      'Enforces Charter v8 stages, hard spend caps, signed evaluation receipts, and every single `library.corpus_build_audit` provenance row displayed on this page.',
  },
  {
    id: 'fastapi-python-tools',
    name: 'FastAPI, Pydantic v2, Uvicorn, httpx, uv & Ruff',
    category: 'runtime',
    authorsOrOrg: 'Sebastián Ramírez, Samuel Colvin, Encode & Astral',
    year: '2018–2026',
    licence: 'MIT / Apache-2.0',
    url: 'https://fastapi.tiangolo.com/',
    stages: ['Factory API & Engine'],
    whatItIs:
      'High-speed typed Python API framework, schema validation, async HTTP, and Rust-powered packaging and linting.',
    howNedUsesIt:
      'Powers `nothingup-engine`’s Factory API, strict OpenAPI contract generation, local loopback desktop daemon, and sub-second CI verification.',
  },
  {
    id: 'astro-react-tauri',
    name: 'Astro, React 19, TypeScript, Tailwind CSS, ECharts, Tauri v2 & Textual',
    category: 'runtime',
    authorsOrOrg: 'Astro, Meta, Microsoft, Tailwind Labs, Apache ECharts, Tauri & Textualize',
    year: '2015–2026',
    licence: 'MIT / Apache-2.0',
    url: 'https://astro.build/',
    stages: ['Web Site & Factory Desktop/TUI'],
    whatItIs:
      'Islands-architecture web framework, interactive UI components, charting, Rust-backed cross-platform desktop shells, and terminal UIs.',
    howNedUsesIt:
      'Delivers `nothingup.org`’s static-first pages, interactive Factory workbenches, macOS/Windows/Linux desktop app (`apps/desktop`), and terminal console (`apps/tui`).',
  },
  {
    id: 'nvidia-openshell',
    name: 'NVIDIA OpenShell Sandbox Posture',
    category: 'runtime',
    authorsOrOrg: 'NVIDIA Open-Source Security Tooling',
    year: '2025–2026',
    licence: 'Apache-2.0',
    url: 'https://nothingup.org/factory/inference',
    stages: ['Local Inference & Deployment'],
    whatItIs:
      'Declarative air-gapped / least-privilege policy sandboxing for running local agentic models safely alongside host tools.',
    howNedUsesIt:
      'Generated automatically by `/factory/inference` (`render_openshell_policy_yaml`) so anyone deploying Ned Kelly locally gets least-privilege tool isolation out of the box.',
  },
];
