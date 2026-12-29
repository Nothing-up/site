// Editorial & technical Giant Profiles for /factory/models/ned-kelly/giants.
// Deep-dive spotlights on the researchers and maintainers whose papers, corpora,
// and open-source kernels form the load-bearing pillars of the finished Ned Kelly 100M (Charter v12).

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

export interface GiantProfilePlate {
  artKey: string;
  title: string;
  caption: string;
  alt: string;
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
  plate: GiantProfilePlate;
  links: GiantProfileLink[];
  stats: GiantProfileStat[];
  whyItMattersTitle: string;
  whyItMattersParagraphs: string[];
  arcKicker: string;
  arcTitle: string;
  arcSubtitle: string;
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
      'Trace Ned Kelly 100M down to the metal and Songlin Yang’s work shows up in both the blueprint and the engine room. Songlin Yang pioneered hardware-efficient gated linear attention, parallel DeltaNet training, and Gated DeltaNet—then co-built the open-source Triton/CUDA kernel library (`fla-core`) that trains a 4:1 hybrid model fast on consumer GPUs and streams long MCP tool menus in constant memory.',
    plate: {
      artKey: 'giant-songlin-yang',
      title: 'The Naval Architect of the 4:1 Hull',
      caption:
        'Allegorical plate (not a personal likeness): an age-of-sail woman naval architect drafting a repeating ribbed ship hull beside a brass clockwork sluice mechanism and a silent silver drone, beneath the orbital ring.',
      alt: 'Noir brush-ink panel in heavy black shadow and amber lantern light: an East Asian woman master naval architect in a tailored period coat drafts geometric hull blueprints beside a repeating ribbed ship-hull cutaway, an intricate brass clockwork mechanism, and a smooth egg-shaped silver drone; through an arched loft window a wooden sailing sloop stands on a dark teal harbour slipway under a glowing orbital ring.',
    },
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
        value: '6 active',
        label: 'Charter v12 Stages',
        detail: 'Gated DeltaNet and fla-core run across Stages 1, 3, 4, 5, 6 and 7 (Stage 2 skipped)',
      },
      {
        value: '16-bit',
        label: 'Training Precision',
        detail: 'Chunkwise Triton kernels with hard document-boundary resets across 2K, 4K and 8K context',
      },
      {
        value: 'O(N)',
        label: 'Fixed Recurrent State',
        detail: 'Streams long MCP schemas without quadratic KV-cache blowup in a browser tab',
      },
    ],
    whyItMattersTitle: 'Why Songlin Yang Has the Single Deepest Structural Impact on Ned Kelly',
    whyItMattersParagraphs: [
      'A pocket-sized 100M agent that runs offline inside a browser tab faces a brutal contradiction: real-world Model Context Protocol (MCP) tool menus are long, deeply nested JSON schemas, yet standard Transformer attention pays a quadratic compute tax and grows a linear KV cache with every extra token. Pure linear attention solved the memory problem on paper, but historically smeared old context together and trailed softmax attention on retrieval and state tracking.',
      'Songlin Yang attacked both halves of that problem at once. On the algorithmic side, Songlin Yang helped bridge the quality gap between linear-time RNNs and Transformers—moving from data-dependent gating (GLA) to parallelizable associative-memory updates (DeltaNet) to Gated DeltaNet, which pairs adaptive decay gates with targeted delta-rule writes. On the systems side, Songlin Yang co-created Flash Linear Attention (FLA) with Yu Zhang so researchers outside hyperscalers could actually run these architectures near GPU peak throughput instead of losing 10× speed in naive PyTorch loops.',
      'Without that paired breakthrough—clean recurrence math plus MIT-licensed, I/O-aware Triton kernels—Ned Kelly 100M would have been forced into a slower full-attention architecture with much heavier browser memory use, instead of finishing all 65.2B tokens of Charter v12 as a 4:1 hybrid.',
    ],
    arcKicker: 'Key Papers, Kernels & Ecosystem Wave',
    arcTitle: 'From Gated Linear Attention to Gated DeltaNet & FLA',
    arcSubtitle:
      'The progression of papers and open-source kernels that closed the gap between linear-time RNNs and standard Transformers—and made Ned Kelly’s hybrid architecture practical on consumer GPUs.',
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
          'Established the chunkwise hardware-efficient training paradigm that powers Ned Kelly’s linear-RNN layers during training.',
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
          'Forms 20 of Ned Kelly 100M’s 25 layers (80% of the model’s depth), paired 4:1 with 5 NoPE GQA full-attention lookout layers.',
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
          'Runs every active training stage of Ned Kelly (`fla-core`) with document-boundary resets so recurrent states clear between packed documents.',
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
          'Four Gated DeltaNet layers handle linear-time streaming and associative memory for every one full-attention lookout tower—keeping KV cache memory at 42.7 MB in the bake-off instead of 200 MB.',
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
          'Uses FLA’s variable-length chunked kernels to reset recurrent state matrices cleanly at every packed document boundary across 65.0B pretraining tokens and 8K context stages.',
      },
      {
        title: 'Offline Browser-Native Serving',
        spec: 'INT4-g64 QAT · 16-bit embedding table · WebGPU',
        detail:
          'Because Gated DeltaNet’s recurrent state stays fixed-size regardless of conversation length, our custom WebGPU runner executes Ned Kelly locally inside a browser tab.',
      },
    ],
    relatedGiantIds: ['gated-deltanet', 'fla-core'],
    editorialNote:
      'Every architecture paper and kernel cited in this profile is publicly available on arXiv or GitHub under permissive open-source terms. Nothing Up has no commercial affiliation with Songlin Yang or Thinking Machines Lab—this profile is an independent credit to foundational open research.',
  },
  {
    id: 'luca-soldaini',
    tabLabel: 'Giant Profile: Luca Soldaini',
    tabMeta: '34.5% est. · Dolma 3',
    kicker: 'Giant Profile · Open Data, Mixing & Training Blueprint',
    name: 'Luca Soldaini',
    headline: 'The Researcher Behind Roughly a Third of Ned Kelly’s Pretraining Data — and Our Open Training Blueprint',
    roleLine:
      'Lead Research Scientist, Allen Institute for AI (Ai2, 2022–2026; co-lead of OLMo & creator of Dolma) · Member of Technical Staff, Microsoft AI',
    background:
      'PhD in Computer Science, Georgetown University (2018) · Senior Applied Scientist, Amazon Alexa AI (2018–2022) · Co-lead of OLMo & Dolma at Ai2',
    summary:
      'If Songlin Yang built Ned Kelly’s hull and engine, Luca Soldaini built the largest share of Ned Kelly’s reading list. As creator of `Dolma` and co-lead of Ai2’s fully open `OLMo` stack, Luca Soldaini’s six dedicated `Dolma 3` streams supply an estimated 34.5% of Ned Kelly 100M’s pretraining tokens (~22.4B across Stages 1, 3 and 4; ~25.0B / 38.5% counting blended Wikipedia and maths packs with Dolma 3 slices)—all under commercial-clean `ODC-By 1.0` or permissive licences—while `OLMo 3` & `Dolci` set our exact `SFT → SimPO → RLVR` order.',
    plate: {
      artKey: 'giant-luca-soldaini',
      title: 'The Master Archivist of the Six Streams',
      caption:
        'Allegorical plate (not a personal likeness): a hooded Renaissance harbour archivist in shadow weighing golden sand and tied scrolls in brass balance scales before oak library bays, moored merchant vessels, a hovering silver drone, and the orbital ring.',
      alt: 'Noir brush-ink panel in heavy black shadow and amber lamp light: an androgynous hooded Renaissance master archivist in clean-shaven shadowed profile stands before oak library bays weighing streams of golden sand in brass balance scales beside tied scrolls, reading lenses, and open geometric codices; through a stone colonnade archway, merchant sailing ships rest on dark teal water beneath a glowing orbital ring and a smooth silver egg-shaped drone.',
    },
    links: [
      { label: 'Personal Website (soldaini.net)', url: 'https://soldaini.net/' },
      { label: 'GitHub (@soldni)', url: 'https://github.com/soldni' },
      { label: 'Dolma Paper (arXiv)', url: 'https://arxiv.org/abs/2402.00159' },
      { label: 'OLMo 3 Paper (arXiv)', url: 'https://arxiv.org/abs/2512.13961' },
      { label: 'DataDecide (arXiv)', url: 'https://arxiv.org/abs/2504.11393' },
      { label: 'Olmix (arXiv)', url: 'https://arxiv.org/abs/2602.12237' },
    ],
    stats: [
      {
        value: '34.5% est.',
        label: 'Six Dedicated Dolma 3 Streams',
        detail: '~22.4B estimated tokens across Stages 1, 3 & 4 (25.0B / 38.5% with blended packs)',
      },
      {
        value: '100%',
        label: 'Commercial-Clean Provenance',
        detail: 'ODC-By 1.0 and permissive per-file licences with test-question decontamination',
      },
      {
        value: '6 Streams',
        label: 'Dedicated Dolma 3 Wings',
        detail: 'Mix 150B, Longmino Synthetic, CraneCode, CraneMath, Nemotron QA & Math Books',
      },
      {
        value: 'SFT → RLVR',
        label: 'OLMo 3 / Dolci Blueprint',
        detail: 'Defines our staged pretrain → mid-train → cooldown → SFT v8 → SimPO v7 → RLVR v6 arc',
      },
    ],
    whyItMattersTitle: 'Why Luca Soldaini Is the #2 Pillar of Ned Kelly — and Central to Hargrave 333M',
    whyItMattersParagraphs: [
      'Most labs publish weights while keeping their training data, filtering heuristics, and stage-by-stage mixing recipes behind closed doors. For an independent team training a 100M flagship with a strict 100% commercial-clean licence policy, closed data is a dead end. Luca Soldaini and Ai2’s OLMo team broke that bottleneck open by treating pretraining data as first-class, reproducible science—releasing Dolma, Dolma 3, olmOCR, DataDecide, Olmix, and the full OLMo 3 lifecycle in the open.',
      'Inside Ned Kelly 100M, six dedicated Dolma 3 streams carry an estimated 34.5% of all pretraining tokens across Stages 1, 3, and 4 (~22.4B tokens estimated from pack shares; ~25.0B / 38.5% including the Wikipedia and OpenMathReasoning packs that blend in Dolma 3 slices). Those streams cover general English, long-context synthetic prose (`Longmino`), executable code (`CraneCode`), mathematical reasoning (`CraneMath` & `Math Books`), and Nemotron QA. Equally important, OLMo 3’s mid-training and linear-cooldown staging directly shaped Charter v12’s transition from 40.0B Stage 1 foundation into 16.8B 4K mid-training and 8.0B 8K cooldown with 4-bit practice.',
      'Looking ahead to Hargrave 333M, Luca Soldaini’s 2025–2026 research (`DataDecide`, `Olmix`, and `olmOCR` / `olmOCR 2`) becomes even more valuable: it lets us use our existing 100M hull as a cheap scientific proxy to pick the winning Hargrave 333M data mix, adapt mixtures systematically across stages, and unlock clean PDF/technical-manual corpora before committing larger compute.',
    ],
    arcKicker: 'Key Papers, Corpora & Data-Science Frameworks',
    arcTitle: 'From Dolma to DataDecide, olmOCR & Olmix',
    arcSubtitle:
      'The open-data corpora, VLM-OCR pipelines, and small-scale data-mixing frameworks that turned LLM pretraining data from proprietary guesswork into open, reproducible engineering.',
    milestones: [
      {
        tag: 'ACL 2024 · arXiv:2402.00159',
        year: 'Feb 2024',
        title: 'Dolma: An Open Corpus of Three Trillion Tokens for Language Model Pretraining Research',
        citation: 'Luca Soldaini, Rodney Kinney, Akshita Bhagia et al. (Allen Institute for AI)',
        url: 'https://arxiv.org/abs/2402.00159',
        summary:
          'Released a fully open, documented 3-trillion-token pretraining corpus plus the high-throughput open-source Dolma curation toolkit for deduplication, quality filtering, and provenance tracking.',
        nedConnection:
          'Laid the open-data standard and evolved into `Dolma 3`, whose six dedicated streams supply an estimated 34.5% (~22.4B) of Ned Kelly 100M’s pretraining tokens.',
      },
      {
        tag: 'arXiv:2502.18443 & arXiv:2510.19817',
        year: 'Feb–Oct 2025',
        title: 'olmOCR & olmOCR 2: Unlocking Trillions of Tokens in PDFs with VLMs & Unit-Test RLVR',
        citation: 'Jake Poznanski, Luca Soldaini, Kyle Lo et al. (Ai2 · ACL 2026 Best Demo Paper)',
        url: 'https://arxiv.org/abs/2502.18443',
        summary:
          'Built an open vision-language OCR pipeline (upgraded in `olmOCR 2` with binary unit-test RLVR rewards) that converts complex multi-column PDFs, tables, and equations into clean, linearized plain text at scale.',
        nedConnection:
          'Powers clean PDF extraction inside OLMo 3’s corpus—and is queued directly into Hargrave 333M’s data pipeline to ingest open RFCs, API manuals, and technical PDFs.',
      },
      {
        tag: 'ICML 2025 · arXiv:2504.11393',
        year: 'Apr 2025',
        title: 'DataDecide: How to Predict Best Pretraining Data with Small Experiments',
        citation: 'Ian Magnusson, Nguyen Tai, Ben Bogin, David Heineman, Jena D. Hwang, Luca Soldaini et al.',
        url: 'https://arxiv.org/abs/2504.11393',
        summary:
          'Evaluated 25 diverse data recipes up to 100B tokens and 1B parameters, proving that controlled ~150M-scale proxy runs reliably predict which pretraining data recipe wins at larger scales.',
        nedConnection:
          'Directly enables Hargrave 333M’s pre-flight Phase 0: using our existing 100M hull to screen candidate 333M data mixes cheaply before burning 333M GPU hours.',
      },
      {
        tag: 'arXiv:2512.13961 · Apache-2.0 / ODC-By 1.0',
        year: 'Dec 2025',
        title: 'OLMo 3, Dolma 3 & Dolci: Fully Open End-to-End Model Lifecycle',
        citation: 'Team Olmo (incl. Luca Soldaini, Nathan Lambert & Ai2 contributors)',
        url: 'https://arxiv.org/abs/2512.13961',
        summary:
          'Published the entire modern open training lifecycle—Dolma 3 (~5.9T filtered pretraining tokens), mid-training cooldown recipes, Dolci SFT/preference/RLVR suites, intermediate checkpoints, and decontamination code.',
        nedConnection:
          'Supplies Ned Kelly’s single largest token family (`Dolma 3 Mix`, `Longmino`, `CraneCode`, `CraneMath`, `Nemotron QA`, `Math Books`) plus our `SFT → SimPO → RLVR` staging order.',
      },
      {
        tag: 'ICML 2026 · arXiv:2602.12237',
        year: 'Feb 2026',
        title: 'Olmix: A Framework for Data Mixing Throughout LM Development',
        citation: 'Mayee F. Chen, Tyler Murray, David Heineman, Matt Jordan, Hannaneh Hajishirzi, Christopher Ré, Luca Soldaini, Kyle Richardson et al.',
        url: 'https://arxiv.org/abs/2602.12237',
        summary:
          'Formalizes data mixing across the full lifecycle of model development—solving both initial mixture optimization and fast “mixture reuse” when new domain pools are added mid-project.',
        nedConnection:
          'Queued for Hargrave 333M to replace hand-tuned stage proportions with principled stage-by-stage mixing across pretrain, 16K/32K mid-train, and cooldown.',
      },
    ],
    nedWiring: [
      {
        title: '~22.4B Est. Tokens Across 6 Dedicated Streams',
        spec: '34.5% of Stages 1, 3 & 4 (38.5% with blended packs)',
        detail:
          'Dolma 3 Mix 150B, Longmino Synthetic (14.0% of Stage 4’s total 8K cooldown mix; 21.5% of its 8K pack), CraneCode, CraneMath, Nemotron QA, and Math Books form the spine of Ned Kelly 100M’s corpus.',
      },
      {
        title: 'Boosted Mid-Training & Cooldown Staging',
        spec: '40.0B S1 → 16.8B 4K → 8.0B 8K QAT Cooldown',
        detail:
          'Applies OLMo 2/3’s mid-training principle—shifting into dense synthetic reasoning, math, code, and long-context mixtures during linear LR cooldown before instruction training.',
      },
      {
        title: 'Post-Training Alignment Blueprint',
        spec: 'OLMo 3 / Dolci · SFT v8 (+ Polish) → SimPO v7 → RLVR v6',
        detail:
          'Follows the open Dolci three-stage post-training order (worked examples → preference pairs → verifiable RLVR) alongside decontamination that removed 3,465 matching examples across 38 test sets.',
      },
      {
        title: 'Hargrave 333M Data Engine',
        spec: 'DataDecide + Olmix + olmOCR 2',
        detail:
          'Feeds directly into Hargrave 333M’s 7-arm bake-off blueprint: 100M proxy screening (`DataDecide`), stage-aware mixture reuse (`Olmix`), and open VLM-OCR PDF ingestion (`olmOCR 2`).',
      },
    ],
    relatedGiantIds: ['olmo3-dolci'],
    editorialNote:
      'Every paper, corpus, and toolkit cited in this profile is publicly released by Ai2 and collaborators under open-source / ODC-By terms. Nothing Up has no commercial affiliation with Luca Soldaini, Ai2, or Microsoft AI—this profile is an independent credit to foundational open science.',
  },
  {
    id: 'loubna-ben-allal',
    tabLabel: 'Giant Profile: Loubna Ben Allal',
    tabMeta: '18.9% est. · SmolLM',
    kicker: 'Giant Profile · Small-Model Craft & Data Filtering',
    name: 'Loubna Ben Allal',
    headline: 'The Researcher Behind 18.9% of Ned Kelly’s Pretraining Mix — and the Playbook for Small Models Punching Above Their Weight',
    roleLine: 'Research Engineer, Hugging Face (Paris) · Lead of SmolLM / SmolLM2 / SmolLM3 & BigCode Core Team',
    background:
      'MVA Master’s, ENS Paris-Saclay · Engineering Degree, École des Mines de Nancy · Core builder of BigCode, StarCoder, FineWeb-Edu, FineMath & SmolLM',
    summary:
      'Few researchers have done more to prove that tiny open models can punch above their parameter count through careful data craft. At Hugging Face, Loubna Ben Allal helped build `StarCoder` / `The Stack v2`, `FineWeb-Edu`, `FineMath`, `Cosmopedia`, `Stack-Edu`, and the `SmolLM` family (`SmolLM`, `SmolLM2`, `SmolLM3`). Those HuggingFaceTB corpora supply an estimated 18.9% of Ned Kelly 100M’s pretraining tokens (~12.3B tokens across Stages 1, 3 and 4)—specifically the textbook, math, and educational code slices behind Ned’s coding and math scores.',
    plate: {
      artKey: 'giant-loubna-ben-allal',
      title: 'The Master Distiller & Pocket Horologist',
      caption:
        'Allegorical plate (not a personal likeness): an age-of-sail scholar-horologist decanting coarse sand through bronze sieves and a glass alembic into pure golden drops beside an open pocket astrolabe, slim primers, a silver drone, and a caravel under the orbital ring.',
      alt: 'Noir brush-ink panel in heavy black shadow and warm storm-lantern light: an age-of-sail woman horologist in a dark bodice and apron leans over an oak workbench watching a glass-and-brass alembic and bronze sieves distil coarse sand into glowing amber drops beside an open brass pocket astrolabe, slim leather primers, and a smooth egg-shaped silver drone; through a stone archway a sailing ship crosses dark teal water beneath a glowing orbital ring.',
    },
    links: [
      { label: 'Personal Website', url: 'https://loubnabnl.github.io/' },
      { label: 'Hugging Face (@loubnabnl)', url: 'https://huggingface.co/loubnabnl' },
      { label: 'GitHub (@loubnabnl)', url: 'https://github.com/loubnabnl' },
      { label: 'SmolLM2 Paper (arXiv)', url: 'https://arxiv.org/abs/2502.02737' },
      { label: 'FineWeb Paper (arXiv)', url: 'https://arxiv.org/abs/2406.17557' },
      { label: 'SmolLM3 Release (HF)', url: 'https://huggingface.co/HuggingFaceTB/SmolLM3-3B' },
    ],
    stats: [
      {
        value: '18.9% est.',
        label: 'Of Pretraining Tokens',
        detail: '~12.3B estimated tokens across FineMath, FineWeb-Edu, Cosmopedia & Stack-Edu',
      },
      {
        value: '4 Corpora',
        label: 'Core HuggingFaceTB Streams',
        detail: 'FineMath 3+/4+, FineWeb-Edu, Cosmopedia textbooks & Stack-Edu code',
      },
      {
        value: '2% → 12%',
        label: 'Stage 3 HumanEval+ Lift',
        detail: '6× jump during Stage 3 with FineMath + FineWeb-Edu + Cosmopedia boosters (13% finished)',
      },
      {
        value: 'think / no',
        label: 'Dual-Mode Blueprint (Hargrave 333M)',
        detail: 'SmolLM3’s dual-mode reasoning toggle queued for Hargrave 333M’s browser agent',
      },
    ],
    whyItMattersTitle: 'Why Loubna Ben Allal’s Data-Centric Playbook Matters So Much Below 1B Parameters',
    whyItMattersParagraphs: [
      'A 70B model can brute-force noisy web scrapes; a 100M or 333M model cannot afford wasted tokens. Every parameter in a pocket model has to earn its keep. Loubna Ben Allal and Hugging Face’s `HuggingFaceTB` / `BigCode` teams showed systematically that classifier-filtered educational prose (`FineWeb-Edu`), step-by-step mathematical web text (`FineMath`), synthetic textbooks (`Cosmopedia`), and curated educational code (`Stack-Edu`) let compact open models compete far above their size.',
      'Inside Ned Kelly 100M, those four open streams supply an estimated 18.9% of pretraining tokens (~12.3B tokens estimated from pack shares across Stages 1, 3, and 4)—including nearly 45% of the Stage 3 and Stage 4 anneal booster pack (`Cosmopedia` at 19.6%, `FineMath 4+` at 13.9%, and `FineWeb-Edu` at 11.4%). That dense educational diet helped push the finished Ned Kelly 100M ahead of the 3×-larger `LFM2.5-350M` on HumanEval+ (13% vs 2.5%), MBPP+ (22% vs 0%), GSM8K (10% vs 2.5%), and ARC-Challenge (31% vs 23.6%).',
      'For Hargrave 333M, Loubna Ben Allal’s `SmolLM2` and `SmolLM3` work points to three high-leverage upgrades: `SmolLM3`’s dual-mode `think` / `no_think` switching (cutting browser latency on simple tool calls), 0–5 model-based `FineMath` / `FineWeb-Edu` scoring on our expanded corpus, and `SmolTalk` / `Smol-constraints` synthetic formatting SFT.',
    ],
    arcKicker: 'Key Papers, Corpora & Small-Model Releases',
    arcTitle: 'From BigCode & FineWeb-Edu to SmolLM2 & SmolLM3',
    arcSubtitle:
      'The open datasets, quality classifiers, and small-model training recipes that proved data curation beats raw parameter count at the sub-3B scale.',
    milestones: [
      {
        tag: 'arXiv:2402.19173 · BigCode',
        year: 'Feb 2024',
        title: 'StarCoder 2 and The Stack v2: Open, Permissively Licensed Code at Scale',
        citation: 'Anton Lozhkov, Raymond Li, Loubna Ben Allal et al. (BigCode / Hugging Face)',
        url: 'https://arxiv.org/abs/2402.19173',
        summary:
          'Built `The Stack v2` with Software Heritage across 600+ programming languages with strict licence filtering, laying the open foundation for commercially clean code pretraining and `Stack-Edu`.',
        nedConnection:
          'Directly feeds Ned Kelly’s permissive code wings (`Stack-Edu` Python/JS/C/C++/Rust/Shell/SQL and Common Pile `stackv2_edu_filtered`).',
      },
      {
        tag: 'NeurIPS 2024 Spotlight · arXiv:2406.17557',
        year: 'Jun 2024',
        title: 'The FineWeb Datasets: Decanting the Web for the Finest Text Data at Scale',
        citation: 'Guilherme Penedo, Hynek Kydlíček, Loubna Ben Allal et al. (Hugging Face)',
        url: 'https://arxiv.org/abs/2406.17557',
        summary:
          'Distilled 96 Common Crawl snapshots into `FineWeb` and introduced `FineWeb-Edu` (1.3T tokens scored for educational quality by a lightweight classifier), dramatically speeding up reasoning and knowledge acquisition.',
        nedConnection:
          'Core knowledge stream across Ned Kelly Stages 1, 3, and 4—plus `Cosmopedia` synthetic OpenStax/Khan Academy textbooks in our 4K/8K anneal boosters.',
      },
      {
        tag: 'COLM Spotlight · arXiv:2502.02737',
        year: 'Feb 2025',
        title: 'SmolLM2: When Smol Goes Big — Data-Centric Training of a Small Language Model',
        citation: 'Loubna Ben Allal, Anton Lozhkov, Elie Bakouch, Guilherme Penedo, Lewis Tunstall et al.',
        url: 'https://arxiv.org/abs/2502.02737',
        summary:
          'Overtrained a compact 1.7B model on ~11T tokens via a staged curriculum, releasing `FineMath` (step-by-step web math), `Stack-Edu`, and `SmolTalk` (1M synthetic SFT & constraint examples).',
        nedConnection:
          '`FineMath 3+` and `FineMath 4+` supply an estimated 8.1B tokens across Ned Kelly’s pretraining stages, powering our maths and multi-step reasoning spine.',
      },
      {
        tag: 'HuggingFaceTB Release · Apache-2.0',
        year: '2025',
        title: 'SmolLM3: Dual-Mode Reasoning (`think` / `no_think`), NoPE & 128K Long Context',
        citation: 'Loubna Ben Allal & HuggingFaceTB Team',
        url: 'https://huggingface.co/HuggingFaceTB/SmolLM3-3B',
        summary:
          'Scaled the Smol playbook to a 3B multilingual reasoner combining NoPE + 128K long-context extension with explicit dual-mode `think` / `no_think` reasoning control and tool calling.',
        nedConnection:
          'Directly inspires Track C of Hargrave 333M: dual-mode `think` / `no_think` control so simple browser tool calls fire instantly without burning thinking tokens.',
      },
    ],
    nedWiring: [
      {
        title: '~12.3B Est. Educational & Math Tokens',
        spec: '18.9% of Stages 1, 3 & 4 · ODC-By 1.0',
        detail:
          '`FineMath 3+/4+`, `FineWeb-Edu`, `Cosmopedia`, and `Stack-Edu` provide the highest-density educational text, textbook STEM, and permissive code in Ned Kelly’s corpus.',
      },
      {
        title: '4K / 8K Anneal Booster Spine',
        spec: 'Cosmopedia (19.6%) · FineMath 4+ (13.9%) · FineWeb-Edu (11.4%)',
        detail:
          'Makes up nearly 45% of our Stage 3 & Stage 4 anneal booster pack—driving strong pre-SFT gains on HumanEval+, MBPP+, GSM8K, and ARC-Challenge.',
      },
      {
        title: 'Hargrave 333M Dual-Mode Think Toggle',
        spec: 'SmolLM3 pattern · <think> vs direct <tool_call>',
        detail:
          'Queued in Track C of Hargrave 333M so trivial browser tool calls run in `no_think` mode while multi-step plans unlock `<think>` reasoning.',
      },
      {
        title: 'Classifier Filtering & Smol-Constraints',
        spec: '0–5 FineMath/Edu scoring + constraint SFT',
        detail:
          'Brings lightweight model-based quality scoring and `Smol-constraints`-style instruction SFT into Hargrave 333M’s corpus and SFT stages.',
      },
    ],
    relatedGiantIds: ['open-data-stewards'],
    editorialNote:
      'All datasets and papers cited in this profile are openly released by Hugging Face / HuggingFaceTB / BigCode under ODC-By 1.0, Apache-2.0, and permissive licences. Nothing Up has no commercial affiliation with Loubna Ben Allal or Hugging Face—this profile is an independent credit to foundational open science.',
  },
  {
    id: 'nathan-lambert',
    tabLabel: 'Giant Profile: Nathan Lambert',
    tabMeta: 'RLVR · Tülu 3 / Dolci',
    kicker: 'Giant Profile · Post-Training, RLVR & Alignment Science',
    name: 'Nathan Lambert',
    headline: 'The Researcher Who Formalized RLVR — and Opened Up Modern Post-Training for Small Models',
    roleLine: 'Founder of Interconnects & The ATOM Project · Author of the RLHF Book · Former Post-Training Lead, Allen Institute for AI (Ai2)',
    background:
      'PhD in EECS, UC Berkeley · Former Research Scientist, Hugging Face (TRL / Zephyr) · First author of Tülu 3 & core lead on OLMo 3 / Dolci post-training',
    summary:
      'Pretraining gives a model knowledge; post-training turns it into a reliable agent that follows schemas, refuses traps, and verifies its own work. Nathan Lambert coined and systematized `RLVR` (Reinforcement Learning with Verifiable Rewards) in Ai2’s `Tülu 3`, co-built `RewardBench` and `OLMo 3 / Dolci`’s open post-training stack, and wrote the open textbook on `RLHF`. That work directly underpins Ned Kelly 100M’s finished Charter v12 Stage 5 → Stage 6 → Stage 7 (`SFT v8 (+ Polish) → SimPO v7 → Dr. GRPO RLVR v6`) workshop—and becomes even more decisive at 400M.',
    plate: {
      artKey: 'giant-nathan-lambert',
      title: 'The Assay-Master of the Ten Beacons',
      caption:
        'Allegorical plate (not a personal likeness): an age-of-sail navigator and assay-master sighting from a stone bastion lined with brass verification instruments, an open geometric treatise, and a silver drone, as a sloop threads lit harbour channel beacons beneath the orbital ring.',
      alt: 'Noir brush-ink panel in heavy black shadow and amber lantern light: a bearded age-of-sail navigator on a stone harbour bastion lifts a glowing brass instrument above an open geometric treatise and a row of brass verification gauges—scales, hourglass, keys, tuning fork, and bell—beside a smooth egg-shaped silver drone; through the stone arch a sailing sloop passes lit golden channel beacons on dark teal water beneath a sweeping orbital ring.',
    },
    links: [
      { label: 'Personal Website', url: 'https://www.natolambert.com/' },
      { label: 'GitHub (@natolambert)', url: 'https://github.com/natolambert' },
      { label: 'Tülu 3 / RLVR Paper (arXiv)', url: 'https://arxiv.org/abs/2411.15124' },
      { label: 'RLHF Book (rlhfbook.com)', url: 'https://rlhfbook.com/' },
      { label: 'RewardBench (arXiv)', url: 'https://arxiv.org/abs/2403.13787' },
      { label: 'OLMo 3 Paper (arXiv)', url: 'https://arxiv.org/abs/2512.13961' },
    ],
    stats: [
      {
        value: 'RLVR',
        label: 'Paradigm Coined in Tülu 3',
        detail: 'Replaced subjective reward models with deterministic programmatic verifiers',
      },
      {
        value: '10 Checkers',
        label: 'Ned Kelly Stage 7 RLVR v6',
        detail: '26,000 tasks across MCP tools, JS/Python exec, JSON schema, IF rules, policy tools & maths',
      },
      {
        value: '3 Stages',
        label: 'SFT → Preference → RLVR',
        detail: 'Tülu 3 & OLMo 3 / Dolci post-training order carried directly into Charter v12',
      },
      {
        value: '400M Unlock',
        label: 'Multi-Step RLVR Compounding',
        detail: 'At 400M, verifiable multi-turn RLVR offers far steeper reasoning headroom',
      },
    ],
    whyItMattersTitle: 'Why Nathan Lambert’s RLVR Playbook Unlocks Hargrave 333M’s Post-Training Ceiling',
    whyItMattersParagraphs: [
      'Before `Tülu 3`, reinforcement learning for language models largely meant training an expensive, brittle neural reward model on human preference rankings—way out of reach for a small open team, and notoriously easy to reward-hack. Nathan Lambert and Ai2’s post-training team flipped that script by formalizing `RLVR` (Reinforcement Learning with Verifiable Rewards): grade model rollouts with deterministic, programmatic checks—does the JSON match the MCP schema, do the Python/JS unit tests pass, does the output satisfy every constraint, does the boxed math answer match?',
      'That exact insight powers Ned Kelly 100M’s entire Stage 5 → Stage 6 → Stage 7 workshop (`SFT v8 (+ Polish) → SimPO v7 → Dr. GRPO RLVR v6`). Instead of paying for a 70B reward model, our Stage 7 verifier harness ran ten automatic checkers over 26,000 tasks (1,625 steps)—lifting JSONSchemaBench, FORTRESS, MBPP+, and GSM8K with zero neural reward-model hacking.',
      'Moving up to 400M is where Nathan Lambert’s research pays off most sharply. At 100M parameters, RLVR primarily sharpens schema compliance, safety, and maths because base multi-step reasoning headroom is tight. At 400M, the base model crosses the capability threshold where multi-verifier RLVR compounds—turning `Tülu 3` / `Dolci` recipe discipline, verifier-curriculum mixing, and `RewardBench`-style calibration into our biggest lever against 1B–3B rivals.',
    ],
    arcKicker: 'Key Papers, Benchmarks & Open Post-Training Guides',
    arcTitle: 'From RewardBench & Tülu 3 RLVR to OLMo 3 Dolci & the RLHF Book',
    arcSubtitle:
      'The open benchmarks, verifiable-reward recipes, and post-training literature that made modern alignment reproducible outside frontier labs.',
    milestones: [
      {
        tag: 'arXiv:2403.13787 · Ai2',
        year: 'Mar 2024',
        title: 'RewardBench: Evaluating Reward Models for Language Modeling',
        citation: 'Nathan Lambert, Valentina Pyatkin, Jacob Morrison, LJ Miranda, Bill Yuchen Lin et al.',
        url: 'https://arxiv.org/abs/2403.13787',
        summary:
          'Built the standard open benchmark auditing how alignment objectives behave across chat, reasoning, safety, and refusal—exposing hidden failure modes like over-refusal and length gaming.',
        nedConnection:
          'Directly informs our Stage 6 `SimPO v7` contrast pairs and safety/benign-comply calibration (balancing harm refusal against benign technical compliance).',
      },
      {
        tag: 'arXiv:2411.15124 · Apache-2.0',
        year: 'Nov 2024 – 2025',
        title: 'Tülu 3: Pushing Frontiers in Open Language Model Post-Training (Coined RLVR)',
        citation: 'Nathan Lambert, Jacob Morrison, Valentina Pyatkin, Shengyi Huang, Hamish Ivison et al.',
        url: 'https://arxiv.org/abs/2411.15124',
        summary:
          'Coined and systematized `RLVR` (Reinforcement Learning with Verifiable Rewards) alongside a fully open `SFT → Preference → RLVR` recipe, decontamination tooling, and multi-domain data mixes.',
        nedConnection:
          'Is the conceptual foundation of Ned Kelly’s Stage 7 `Dr. GRPO RLVR v6`—ten deterministic programmatic checkers replacing subjective reward models.',
      },
      {
        tag: 'arXiv:2504.12501 · Open Textbook',
        year: '2025–2026',
        title: 'Reinforcement Learning from Human Feedback (The RLHF Book)',
        citation: 'Nathan Lambert (rlhfbook.com & Manning Publications)',
        url: 'https://arxiv.org/abs/2504.12501',
        summary:
          'Published the open reference textbook and code bridge covering preference optimization (DPO/SimPO), policy-gradient stabilizers (PPO/GRPO/Dr. GRPO), KL control, and verifiable-reward RL.',
        nedConnection:
          'Guides our Charter v20 and Hargrave 333M post-training hygiene—zero-echo preference deduplication, KL stability, and verifier-reward shaping across SFT, SimPO/DPO, and RLVR.',
      },
      {
        tag: 'arXiv:2512.13961 · Apache-2.0 / ODC-By 1.0',
        year: 'Dec 2025',
        title: 'OLMo 3 & Dolci: Fully Open Reasoning & Tool-Use Post-Training Suite',
        citation: 'Team Olmo (incl. Nathan Lambert, Luca Soldaini & Ai2 post-training team)',
        url: 'https://arxiv.org/abs/2512.13961',
        summary:
          'Extended the `Tülu 3` recipe to end-to-end reasoning (`Olmo 3 Think`) and tool-calling (`Olmo 3 Instruct`) via the open `Dolci` SFT, preference, and RLVR suites.',
        nedConnection:
          'Drives Track D of Hargrave 333M: scaling multi-verifier RLVR across multi-turn MCP chains, executable JS/Python tests, and verifiable reasoning budgets.',
      },
    ],
    nedWiring: [
      {
        title: '10 Automatic Checkers in Stage 7',
        spec: 'RLVR v6 · 26,000 tasks · 1,625 steps · 4K context',
        detail:
          'Applies `Tülu 3`’s RLVR architecture directly to MCP/BFCL/browser tool calls, runnable Python and JS unit tests, strict JSON schemas, IF constraints, structured extraction, policy tools, restraint, and boxed maths.',
      },
      {
        title: 'Three-Stage Post-Training Order',
        spec: 'SFT v8 (+ Polish) → SimPO v7 → Dr. GRPO RLVR v6',
        detail:
          'Follows the proven `Tülu 3` / `Dolci` progression so SFT lays down worked examples, SimPO teaches answer preference pairs, and RLVR pushes verifiable accuracy.',
      },
      {
        title: 'Refusal vs. Benign-Comply Calibration',
        spec: 'RewardBench discipline · harm refusal vs benign compliance',
        detail:
          'Balances adversarial harm refusal against benign defensive compliance so Ned Kelly avoids turning harmless technical or everyday questions away.',
      },
      {
        title: 'Hargrave 333M Multi-Turn RLVR Scaling',
        spec: 'Track D · Verifiable Multi-Turn MCP + Code + Math',
        detail:
          'At 400M parameters, expands RLVR into deeper multi-step tool chains, adaptive verifier curricula, and `Dolci`-style decontaminated post-training mixes.',
      },
    ],
    relatedGiantIds: ['olmo3-dolci'],
    editorialNote:
      'Every paper, benchmark, and textbook cited in this profile is publicly available under open licences. Nothing Up has no commercial affiliation with Nathan Lambert or Ai2—this profile is an independent credit to foundational open post-training science.',
  },
];
