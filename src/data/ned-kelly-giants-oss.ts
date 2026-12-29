// Open-source papers, ML kernels, post-training methods, benchmarks, and runtime/web tools
// behind the finished Ned Kelly 100M (Charter v12). Every entry links to the original paper or repository.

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
  { id: 'all', label: 'Everything' },
  { id: 'architecture', label: 'Model design' },
  { id: 'kernels', label: 'Training software' },
  { id: 'post-training', label: 'Instruction training' },
  { id: 'benchmarks', label: 'Data and tests' },
  { id: 'runtime', label: 'Running it' },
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
    stages: ['Stage 1', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'A layer that keeps a fixed-size running summary of the text and updates it as it reads, instead of looking back over every word.',
    howNedUsesIt:
      'It makes up 20 of Ned’s 25 layers, so long lists of tools take far less memory.',
  },
  {
    id: 'neg-eigval-rnn',
    name: 'Negative eigenvalues in linear RNNs',
    category: 'architecture',
    authorsOrOrg: 'Riccardo Grazzi, Julien Siems, Jörg Franke, Arber Zela, Frank Hutter, Massimiliano Pontil',
    year: '2024',
    licence: 'arXiv Research',
    url: 'https://arxiv.org/abs/2411.12537',
    stages: ['Stage 1', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'Shows that a small change to these running-summary layers lets them flip and overwrite what they have stored.',
    howNedUsesIt:
      'It is switched on in all 20 running-summary layers, to help Ned keep track of brackets, tool results and changed values.',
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
      'Shows that a model can learn word order without being given position numbers, and can then cope better with longer text.',
    howNedUsesIt:
      'Ned’s 5 full-attention layers use no position numbers, so we could go from 2K to 4K to 8K of text without changing the design.',
  },
  {
    id: 'qwen-gated-attn',
    name: 'Gated Attention',
    category: 'architecture',
    authorsOrOrg: 'Qwen Team (NeurIPS 2025 Oral)',
    year: '2025',
    licence: 'arXiv Research',
    url: 'https://arxiv.org/abs/2505.06708',
    stages: ['Stage 1', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'Adds a gate to attention layers that keeps extreme values under control.',
    howNedUsesIt:
      'All 5 full-attention layers use it. Calmer values are easier to store in 4 bits.',
  },
  {
    id: 'minicpm-wsd',
    name: 'MiniCPM’s learning-rate schedule',
    category: 'architecture',
    authorsOrOrg: 'Shengding Hu, Yuge Tu, Xu Han et al. (OpenBMB / Tsinghua — MiniCPM)',
    year: '2024',
    licence: 'arXiv · Apache-2.0',
    url: 'https://arxiv.org/abs/2404.06395',
    stages: ['Stage 1', 'Stage 3', 'Stage 4'],
    whatItIs:
      'A plan for how fast a model learns: warm up, hold steady for a long time, then cool down at the end.',
    howNedUsesIt:
      'It set the pace for all 65.0B tokens of general reading, from Stage 1 to the cooldown in Stage 4.',
  },
  {
    id: 'chinchilla-overtrain',
    name: 'Chinchilla and Data-Constrained Scaling',
    category: 'architecture',
    authorsOrOrg: 'Jordan Hoffmann et al. (DeepMind, 2022) & Niklas Muennighoff et al. (NeurIPS 2023)',
    year: '2022–2023',
    licence: 'arXiv Research',
    url: 'https://arxiv.org/abs/2305.16264',
    stages: ['Stage 1', 'Stage 3', 'Stage 4'],
    whatItIs:
      'Two studies of how much text a model of a given size should read, and how often good text can be repeated.',
    howNedUsesIt:
      'They helped us choose about 650 tokens for each of Ned’s weights, more than 30 times what Chinchilla suggests. We wanted the best small model, not the cheapest training run.',
  },
  {
    id: 'palm-zloss',
    name: 'PaLM’s z-loss and Precision Scaling Laws',
    category: 'architecture',
    authorsOrOrg: 'Aakanksha Chowdhery et al. (Google, 2022) & Tanishq Kumar et al. (Harvard / Stanford, 2024)',
    year: '2022–2024',
    licence: 'arXiv Research',
    url: 'https://arxiv.org/abs/2411.04330',
    stages: ['Stage 1', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'PaLM’s z-loss stops a model’s scores drifting while it trains. The second paper shows that heavily trained small models lose more when numbers are stored too roughly.',
    howNedUsesIt:
      'We used z-loss during training, and trained at 16-bit precision instead of 8-bit.',
  },
  {
    id: 'muon-optimizer',
    name: 'Muon',
    category: 'architecture',
    authorsOrOrg: 'Keller Jordan et al.',
    year: '2024',
    licence: 'MIT',
    url: 'https://kellerjordan.github.io/posts/muon/',
    stages: ['Bake-Off'],
    whatItIs:
      'A newer way to update a model’s weights as it learns.',
    howNedUsesIt:
      'We built it into our engine and raced it against AdamW, the usual method, in the bake-off. AdamW trained Ned.',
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
    stages: ['Stage 1', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'The open software most AI models are built and trained with.',
    howNedUsesIt:
      'It ran every stage of Ned’s training.',
  },
  {
    id: 'fla-core',
    name: 'Flash Linear Attention (`fla-core`)',
    category: 'kernels',
    authorsOrOrg: 'Songlin Yang & FLA Contributors',
    year: '2024–2026',
    licence: 'MIT',
    url: 'https://github.com/fla-org/flash-linear-attention',
    stages: ['Stage 1', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'Fast graphics-card code for running-summary layers like Gated DeltaNet.',
    howNedUsesIt:
      'It made those 20 layers quick enough to train, and cleared Ned’s memory between documents so they didn’t run together.',
  },
  {
    id: 'liger-kernel',
    name: 'Liger Kernel',
    category: 'kernels',
    authorsOrOrg: 'LinkedIn AI / Open-Source Contributors',
    year: '2024–2026',
    licence: 'BSD-2-Clause',
    url: 'https://github.com/linkedin/Liger-Kernel',
    stages: ['Stage 1', 'Stage 3', 'Stage 4', 'Stage 5'],
    whatItIs:
      'Graphics-card code that joins several training steps together to save memory.',
    howNedUsesIt:
      'It cut the memory needed in the 4K and 8K stages, so longer documents fitted on the cards.',
  },
  {
    id: 'torchao',
    name: 'TorchAO',
    category: 'kernels',
    authorsOrOrg: 'PyTorch Architecture Optimization Team',
    year: '2024–2026',
    licence: 'BSD-3-Clause',
    url: 'https://github.com/pytorch/ao',
    stages: ['Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'PyTorch’s toolkit for making models smaller, including practising in 4-bit form during training.',
    howNedUsesIt:
      'From the last 1.0B tokens of Stage 4 to the end, Ned trained with its linear layers rounded to 4 bits in groups of 64. The word table stayed at 16 bits.',
  },
  {
    id: 'mlx',
    name: 'Apple MLX & `mlx-lm`',
    category: 'kernels',
    authorsOrOrg: 'Apple Machine Learning Research',
    year: '2023–2026',
    licence: 'MIT',
    url: 'https://github.com/ml-explore/mlx',
    stages: ['Trying things on a laptop'],
    whatItIs:
      'Apple’s open software for running and training models on a Mac.',
    howNedUsesIt:
      'It lets anyone try small designs and score saved models on a laptop with our engine.',
  },
  {
    id: 'hf-ecosystem',
    name: 'Safetensors, Hugging Face `tokenizers` & `huggingface_hub`',
    category: 'kernels',
    authorsOrOrg: 'Hugging Face & Open Community',
    year: '2019–2026',
    licence: 'Apache-2.0',
    url: 'https://github.com/huggingface/safetensors',
    stages: ['Stage 1', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'Open tools for splitting text into tokens, storing weights safely and sharing models.',
    howNedUsesIt:
      'They built Ned’s vocabulary of 32,768 pieces and store its weights in a format that can’t run hidden code.',
  },
  {
    id: 'pyarrow-numpy',
    name: 'Apache Arrow (PyArrow) & NumPy',
    category: 'kernels',
    authorsOrOrg: 'Apache Software Foundation & NumPy Developers',
    year: '2006–2026',
    licence: 'Apache-2.0 / BSD-3-Clause',
    url: 'https://github.com/apache/arrow',
    stages: ['Stage 1', 'Stage 3', 'Stage 4', 'Stage 5'],
    whatItIs:
      'Standard open tools for handling very large tables of data and numbers.',
    howNedUsesIt:
      'They read, filtered and packed the training text, with a fingerprint (SHA-256) for each pack.',
  },

  // ---- Post-Training, Alignment & RL ----
  {
    id: 'gemma3-qat',
    name: 'Gemma 3’s 4-bit training recipe',
    category: 'post-training',
    authorsOrOrg: 'Gemma Team, Google DeepMind',
    year: '2025',
    licence: 'arXiv Research',
    url: 'https://arxiv.org/abs/2503.19786',
    stages: ['Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'Google’s report showing that a short spell of 4-bit practice near the end of training keeps most of a model’s quality.',
    howNedUsesIt:
      'Ned practised in 4-bit form from the end of Stage 4 to the finish. Squeezing the word table too cost 7 points on the HumanEval coding test, so we left it at 16 bits.',
  },
  {
    id: 'hammer-masking',
    name: 'Hammer (hiding tool names)',
    category: 'post-training',
    authorsOrOrg: 'Qiqiang Lin et al. (OPPO / CUHK)',
    year: '2024',
    licence: 'arXiv · Apache-2.0',
    url: 'https://arxiv.org/abs/2410.04587',
    stages: ['Stage 5'],
    whatItIs:
      'Hides the names of tools in training examples, so a model has to read each tool’s description instead of guessing from its name.',
    howNedUsesIt:
      'About 30% of our 25,000 examples on popular MCP servers were written this way. Stage 5 used 19,748 examples from that set.',
  },
  {
    id: 'olmo3-dolci',
    name: 'OLMo 3, Dolma 3 and Dolci',
    category: 'post-training',
    authorsOrOrg: 'Allen Institute for AI (Ai2)',
    year: '2025',
    licence: 'arXiv · Apache-2.0 / ODC-By 1.0',
    url: 'https://arxiv.org/abs/2512.13961',
    stages: ['Stage 1', 'Stage 3', 'Stage 5', 'Stage 6'],
    whatItIs:
      'A fully open recipe for a language model, with its data (Dolma 3), its instruction training (Dolci) and its code all published.',
    howNedUsesIt:
      'About a third of Ned’s general reading came from Dolma 3. We also followed its order: worked examples, then answer pairs, then marked practice.',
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
      'A simple way to teach a model from pairs of answers, one better than the other. It needs no second model and doesn’t reward long answers.',
    howNedUsesIt:
      'It ran Stage 6, on 36,000 pairs covering tools, safety, code, maths and strict forms.',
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
      'GRPO has a model try the same task many times and learn from its better tries. Dr. GRPO fixes a flaw that rewarded rambling.',
    howNedUsesIt:
      'Stage 7 used Dr. GRPO, with 16 tries at each task.',
  },
  {
    id: 'dapo',
    name: 'DAPO',
    category: 'post-training',
    authorsOrOrg: 'Qiying Yu et al. (ByteDance Seed & Tsinghua, 2025)',
    year: '2025',
    licence: 'arXiv · Apache-2.0',
    url: 'https://arxiv.org/abs/2503.14476',
    stages: ['Stage 7'],
    whatItIs:
      'Two fixes that keep this kind of practice stable: a looser limit on improvements, and skipping tasks where every try scored the same.',
    howNedUsesIt:
      'Stage 7 used both.',
  },
  {
    id: 'constrained-decoding',
    name: 'Outlines (keeping to a set format)',
    category: 'post-training',
    authorsOrOrg: 'Brandon T. Willard & Rémi Louf (2023)',
    year: '2023',
    licence: 'arXiv · Apache-2.0',
    url: 'https://arxiv.org/abs/2307.09702',
    stages: ['Stage 7', 'In the browser'],
    whatItIs:
      'A way to stop a model writing anything that breaks a set format.',
    howNedUsesIt:
      'While Ned writes a tool call, our code blocks words that would break its format. The rest of the answer is left free.',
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
    stages: ['Testing'],
    whatItIs:
      'A widely used test of whether a model can make the right tool call.',
    howNedUsesIt:
      'It is one of our main tests. We removed its questions from Ned’s training data.',
  },
  {
    id: 'when2call',
    name: 'NVIDIA When2Call',
    category: 'benchmarks',
    authorsOrOrg: 'Hayley Ross, Ameya Mahabaleshwarkar, Yoshi Suhara (NVIDIA — NAACL 2025)',
    year: '2025',
    licence: 'CC-BY-4.0',
    url: 'https://arxiv.org/abs/2504.18851',
    stages: ['Testing'],
    whatItIs:
      'A test of whether a model knows when to use a tool, ask for more detail, or say it can’t help.',
    howNedUsesIt:
      'It is our main test of restraint. The finished model scored 48.3% across all 3,652 questions, down from a 63% mid-training sample peak. We removed its questions from the training data.',
  },
  {
    id: 'open-data-stewards',
    name: 'Common Pile, Common Corpus, FineWeb-Edu, FineMath & Cosmopedia',
    category: 'benchmarks',
    authorsOrOrg: 'EleutherAI, PleIAs, HuggingFaceTB, BigCode & Wikimedia Foundation',
    year: '2023–2026',
    licence: 'ODC-By 1.0 / Apache-2.0 / CC BY-SA / Public Domain',
    url: 'https://huggingface.co/HuggingFaceTB',
    stages: ['Stage 1', 'Stage 3', 'Stage 4', 'Stage 5'],
    whatItIs:
      'Large open collections of web pages, textbooks, Wikipedia, question-and-answer sites, old books and code.',
    howNedUsesIt:
      'They supplied much of the text Ned read in Stages 1, 3 and 4, and some of its later examples. Each licence is recorded on the [123-Source Corpus Ledger](/models/ned-kelly/ledger).',
  },
  {
    id: 'eval-suite-giants',
    name: 'IFEval, IFBench, Multi-IF, RULER, EvalPlus, CRUXEval, BLiMP & Tau2',
    category: 'benchmarks',
    authorsOrOrg: 'Google, AllenAI, NVIDIA, EvalPlus, Meta, NYU, OpenAI & Sierra Research',
    year: '2020–2026',
    licence: 'Apache-2.0 / MIT / CC-BY-4.0',
    url: 'https://github.com/Nothing-up/engine/tree/main/src/nothingup/eval',
    stages: ['Testing'],
    whatItIs:
      'Open tests of following instructions, reading long text, writing code, grammar and using tools over several turns.',
    howNedUsesIt:
      'Our own open code marks them all. See how the finished model did on the [Testing tab](/models/ned-kelly/testing) and inspect every methodology guide in the [Eval Directory](/leaderboard/evals).',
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
    stages: ['Stage 1', 'Stage 3', 'Stage 5', 'Stage 6', 'Stage 7', 'In the browser'],
    whatItIs:
      'A common way for a model to find and use outside tools, such as a calendar or a database.',
    howNedUsesIt:
      'Ned was built around it. It read the official manuals in its general reading, then practised with MCP tools in Stages 5, 6 and 7.',
  },
  {
    id: 'webgpu-wllama',
    name: 'WebGPU and wllama',
    category: 'runtime',
    authorsOrOrg: 'W3C GPU for the Web Group, Georgi Gerganov (`llama.cpp`) & ngxson (`wllama`)',
    year: '2023–2026',
    licence: 'W3C / MIT',
    url: 'https://github.com/ngxson/wllama',
    stages: ['In the browser'],
    whatItIs:
      'WebGPU lets a web page use your graphics card. wllama runs small models inside a browser tab.',
    howNedUsesIt:
      'Our own WebGPU code runs Ned in the browser. wllama runs the site’s optional page translation.',
  },
  {
    id: 'postgres-sqlalchemy',
    name: 'PostgreSQL 18, SQLAlchemy 2, Alembic & psycopg3',
    category: 'runtime',
    authorsOrOrg: 'PostgreSQL Global Development Group & Mike Bayer / Daniele Varrazzo',
    year: '1996–2026',
    licence: 'PostgreSQL / MIT / LGPL-3.0',
    url: 'https://www.postgresql.org/',
    stages: ['Stage 1', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6', 'Stage 7'],
    whatItIs:
      'A dependable open database, with the Python tools we use to work with it.',
    howNedUsesIt:
      'It holds our training plans, test results and the record of where the general reading came from.',
  },
  {
    id: 'fastapi-python-tools',
    name: 'FastAPI, Pydantic v2, Uvicorn, httpx, uv & Ruff',
    category: 'runtime',
    authorsOrOrg: 'Sebastián Ramírez, Samuel Colvin, Encode & Astral',
    year: '2018–2026',
    licence: 'MIT / Apache-2.0',
    url: 'https://fastapi.tiangolo.com/',
    stages: ['The engine'],
    whatItIs:
      'Open Python tools for building web services, checking data and tidying code.',
    howNedUsesIt:
      'They run the engine behind the Factory.',
  },
  {
    id: 'astro-react-tauri',
    name: 'Astro, React 19, TypeScript, Tailwind CSS, ECharts, Tauri v2 & Textual',
    category: 'runtime',
    authorsOrOrg: 'Astro, Meta, Microsoft, Tailwind Labs, Apache ECharts, Tauri & Textualize',
    year: '2015–2026',
    licence: 'MIT / Apache-2.0',
    url: 'https://astro.build/',
    stages: ['The site and apps'],
    whatItIs:
      'Open tools for building websites, desktop apps and terminal apps.',
    howNedUsesIt:
      'They built this site, and the Factory’s desktop and terminal apps.',
  },
  {
    id: 'nvidia-openshell',
    name: 'NVIDIA OpenShell',
    category: 'runtime',
    authorsOrOrg: 'NVIDIA Open-Source Security Tooling',
    year: '2025–2026',
    licence: 'Apache-2.0',
    url: '/factory/inference',
    stages: ['Running it yourself'],
    whatItIs:
      'A way to limit what an AI agent can touch on a computer.',
    howNedUsesIt:
      'Our [Inference page](/factory/inference) writes a policy file for it, so people can run local models with fewer permissions.',
  },
];
