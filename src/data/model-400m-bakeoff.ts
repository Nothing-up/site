// Pre-bake-off blueprint for Nothing Up's next model: Hargrave 400M.
// Integrates four complementary research tracks before locking Charter v1:
//   - Track A (Architecture · Songlin Yang): 5 linear-attention & hybrid upgrades tested in a 6-arm bake-off.
//   - Track B (Data & Mixing · Luca Soldaini): 4 open-data science upgrades (DataDecide, Olmix, olmOCR 2, OLMo 3 cooldown).
//   - Track C (Small-Model Craft · Loubna Ben Allal): 3 SmolLM/FineMath upgrades (dual-mode think/no_think, 0–5 classifiers, Smol-constraints).
//   - Track D (Post-Training & RLVR · Nathan Lambert): 3 Tülu 3 / Dolci / RewardBench upgrades (multi-turn RLVR, 3-stage hygiene, refusal calibration).

export interface UpgradeItem {
  id: string;
  number: string;
  arm: string;
  name: string;
  paperTag: string;
  paperUrl: string;
  priority:
    | 'Drop-in first'
    | 'High value'
    | 'Lookout towers'
    | 'Long-context bet'
    | 'Layer placement / distill'
    | 'Phase 0 · Before 400M'
    | 'Stage mixing'
    | 'Fresh corpus'
    | 'Mid-train & cooldown';
  targetComponent: string;
  summary: string;
  howWeImplement: string;
  bakeOffTest: string;
  browserTradeoff: string;
}

export interface DataUpgradeItem {
  id: string;
  number: string;
  phase: string;
  name: string;
  paperTag: string;
  paperUrl: string;
  priority: string;
  targetComponent: string;
  summary: string;
  howWeImplement: string;
  bakeOffTest: string;
  why400mNeedsIt: string;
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
    value: '4 Tracks',
    label: '15 Research Upgrades',
    sub: 'Songlin Yang (5) · Luca Soldaini (4) · Loubna Ben Allal (3) · Nathan Lambert (3)',
  },
  {
    value: '16K–32K',
    label: 'Target Context Window',
    sub: '150B–250B+ clean tokens · dual-mode think/no_think MCP agent',
  },
  {
    value: 'Phase 0 + 6',
    label: 'Data Screen → Bake-Off → RLVR',
    sub: '100M DataDecide/Olmix screen, 6 architecture arms, then multi-verifier RLVR',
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
      'We already have a PyTorch reference for KDA inside `nothingup-engine` (`DeltaNet(..., channel=True)` calling `delta_rule_channel_torch` in `gpt_torch_ext_ssm.py`). For the Hargrave 400M bake-off, we wire that path directly to `fla`’s fused Triton `chunk_kda` kernel with `cu_seqlens` document-boundary masking so it trains at full RTX 5090 speed instead of falling back to pure PyTorch.',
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
      'Instead of placing full-attention lookout towers on a blind uniform 4:1 stride, uses per-layer KL-divergence sensitivity to choose exactly which depths need softmax attention—and optionally bootstraps Hargrave 400M via distillation.',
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
    primaryQuestion: 'Clean Hargrave 400M baseline carrying over Charter v10’s exact winning recipe.',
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

export const MODEL_400M_DATA_UPGRADES: DataUpgradeItem[] = [
  {
    id: 'datadecide',
    number: 'D1',
    phase: 'Phase 0 · Proxy',
    name: 'DataDecide — 100M Proxy Screening Before Committing Hargrave 400M Spend',
    paperTag: 'ICML 2025 · arXiv:2504.11393',
    paperUrl: 'https://arxiv.org/abs/2504.11393',
    priority: 'Run before 400M',
    targetComponent: 'Pre-Flight Corpus Selection (`100M` proxy → `Hargrave 400M` target)',
    summary:
      'Proves that controlled small-scale pretraining runs (~100M–150M params) reliably predict which data recipes, filtering thresholds, and deduplication mixes win at larger target scales.',
    howWeImplement:
      'Reuse our battle-tested Ned Kelly `100M` hull and RTX 5090 harness to run cheap 4B–8B proxy comparisons across candidate Hargrave 400M corpora (varying `Dolma 3`, `Common Pile`, `FineMath`, MCP trajectories, and `olmOCR 2` technical PDFs) before burning a single 400M GPU hour.',
    bakeOffTest:
      'Rank candidate data recipes on `DataDecide`-style continuous log-likelihood / Core 24 metrics at 100M and promote only the top-ranked corpus mix into Arm 0–5 of the Hargrave 400M bake-off.',
    why400mNeedsIt:
      'At ~150B–250B tokens, guessing the wrong pretraining data mix is the single most expensive mistake Hargrave 400M’s charter can make—100M proxies catch weak mixes for pennies.',
  },
  {
    id: 'olmix',
    number: 'D2',
    phase: 'Phase 0 → S4',
    name: 'Olmix — Stage-Aware Data Mixing & Fast Mixture Reuse',
    paperTag: 'ICML 2026 · arXiv:2602.12237',
    paperUrl: 'https://arxiv.org/abs/2602.12237',
    priority: 'Stage mixing',
    targetComponent: 'Corpus Megashard Planner (`megashards.py` · Stages 1–4)',
    summary:
      'Formalizes how to compute optimal domain weights across the entire lifecycle of model development—and how to cheaply update mixtures via “mixture reuse” whenever new data pools arrive.',
    howWeImplement:
      'Replace manual hand-tuned stage percentages (e.g. ad-hoc 55/30/15 mid-train blends) with `Olmix` optimization over our audited Library wings (`english`, `knowledge`, `conversation`, `skills`, `mcp`), recomputing mixtures automatically when new MCP or code pools land.',
    bakeOffTest:
      'Race an `Olmix`-computed stage mix against Ned Kelly Charter v10’s hand-tuned proportions on identical token budgets in Phase 0, verifying gains on BPB, BFCL, HumanEval+, and When2Call.',
    why400mNeedsIt:
      'A 400M model absorbs coding, math, and long-context tool schemas at different rates than a 100M model; principled stage mixing maximizes capability per dollar.',
  },
  {
    id: 'olmocr',
    number: 'D3',
    phase: 'Corpus Ingest',
    name: 'olmOCR & olmOCR 2 — Clean PDF & Technical Manual Ingestion',
    paperTag: 'ACL 2026 · arXiv:2502.18443 / arXiv:2510.19817',
    paperUrl: 'https://arxiv.org/abs/2502.18443',
    priority: 'Fresh corpus',
    targetComponent: 'Library Ingestion Pipeline (Commercial-Clean PDFs & Specs)',
    summary:
      'Open VLM-based OCR (`olmOCR`, upgraded in `olmOCR 2` with binary unit-test RLVR) that turns messy multi-column PDFs, tables, and equations into clean, linearized Markdown/plain text at high throughput.',
    howWeImplement:
      'Run `olmOCR 2` over openly licensed technical PDFs—RFCs, OpenAPI/protocol specs, open STEM textbooks, government/Australian legal PDFs, and scientific papers—tagging every document with SPDX provenance inside `library.corpus_build_audit`.',
    bakeOffTest:
      'Measure whether adding an `olmOCR 2` technical-manual wing improves long-context document extraction (`structured_extract`), STEM reasoning, and schema comprehension without adding OCR noise.',
    why400mNeedsIt:
      'Staying >30× Chinchilla at 400M (~150B–250B tokens) without over-repeating Stage 1 requires unlocking fresh, high-density commercial-clean prose trapped inside PDFs.',
  },
  {
    id: 'olmo3-cooldown',
    number: 'D4',
    phase: 'Mid-Train → RLVR',
    name: 'OLMo 3 & Dolma 3 Mid-Training Cooldown + Dolci Post-Training Discipline',
    paperTag: 'arXiv:2512.13961 · Apache-2.0 / ODC-By 1.0',
    paperUrl: 'https://arxiv.org/abs/2512.13961',
    priority: 'Mid-train & cooldown',
    targetComponent: 'Stages 3–7 (`16K/32K` Cooldown, SFT, SimPO & RLVR)',
    summary:
      'Pairs broad `Dolma 3` pretraining with a razor-focused mid-training & linear-cooldown curriculum (dense math, code, long-context synthetic reasoning) followed by decontaminated `Dolci`-style SFT → preference → RLVR.',
    howWeImplement:
      'Scale Ned Kelly’s Charter v10 `40B → 17B 4K → 8B 8K QAT` pattern to a 400M WSD glide that ramps `Longmino`, `CraneCode`, `CraneMath`, and `olmOCR 2` specs sharply during 16K/32K linear cooldown, then runs strict 13-gram decontaminated SFT → SimPO → Dr. GRPO RLVR.',
    bakeOffTest:
      'Track checkpoint jump velocity across cooldown vs. foundation stages (matching OLMo 3’s sharp late-stage reasoning spike) and confirm INT4-g64 QAT holds the cooldown gains.',
    why400mNeedsIt:
      'At 400M, mid-training and cooldown composition determines whether the model merely memorizes English or crosses the threshold into reliable multi-step code, math, and stateful MCP agents.',
  },
];

export const MODEL_400M_SMOL_UPGRADES: DataUpgradeItem[] = [
  {
    id: 'dual-mode-think',
    number: 'C1',
    phase: 'SFT & Serving',
    name: 'Dual-Mode `think` / `no_think` Control (SmolLM3 Pattern)',
    paperTag: 'SmolLM3 · HuggingFaceTB',
    paperUrl: 'https://huggingface.co/HuggingFaceTB/SmolLM3-3B',
    priority: 'Latency win',
    targetComponent: 'Reasoning Budget Control (Browser & Local Serving)',
    summary:
      'Trains explicit system/mode control so the model switches cleanly between direct `no_think` execution and multi-step `<think>` reasoning depending on task complexity.',
    howWeImplement:
      'Split Stage 5 SFT and Stage 6 SimPO contrasts into explicit `no_think` (single-turn MCP tool calls, simple lookups, concise answers) and `think` (multi-turn stateful tool chains, code debugging, competition math) modes, exposed directly to the WebGPU chat drawer.',
    bakeOffTest:
      'Verify that `no_think` mode preserves single-turn BFCL / When2Call accuracy while cutting median browser time-to-tool-call by >2×, and that `think` mode unlocks full multi-turn reasoning gains.',
    why400mNeedsIt:
      'At 400M inside a browser tab, wasting 150 thinking tokens on a trivial weather or calendar tool call feels sluggish—dual-mode control keeps simple actions instant and hard actions deep.',
  },
  {
    id: 'edu-math-classifiers',
    number: 'C2',
    phase: 'Phase 0 · Filter',
    name: '0–5 Model-Based Quality Classifiers (`FineMath` & `FineWeb-Edu`)',
    paperTag: 'COLM / NeurIPS · arXiv:2502.02737 & arXiv:2406.17557',
    paperUrl: 'https://arxiv.org/abs/2502.02737',
    priority: 'Token density',
    targetComponent: 'Corpus Filtering Pipeline (`FineMath`, `FineWeb-Edu`, `Stack-Edu`)',
    summary:
      'Applies lightweight 0–5 educational and mathematical reasoning classifiers over raw web/code pools so a compact model trains only on step-by-step, high-signal prose and code.',
    howWeImplement:
      'Run `FineMath`-style 0–5 scoring and `FineWeb-Edu` classifiers over every candidate expansion pool (including newly ingested `olmOCR 2` PDFs and Australian/technical corpora), reserving score 4–5 slices for 16K/32K mid-training and cooldown boosters.',
    bakeOffTest:
      'Compare classifier-filtered 4+ pools vs. unfiltered volume in Phase 0 100M proxies on HumanEval+, MBPP+, GSM8K, and ARC-Challenge at equal token budgets.',
    why400mNeedsIt:
      'Small models lose capability rapidly to noisy web filler; classifier-filtered educational prose is what let `SmolLM2` and Ned Kelly 100M punch 3×–4× above their parameter class.',
  },
  {
    id: 'smol-constraints',
    number: 'C3',
    phase: 'Stage 5 · SFT',
    name: 'Constraint-Heavy Synthetic Instruction SFT (`SmolTalk` / `Smol-constraints`)',
    paperTag: 'SmolLM2 · arXiv:2502.02737',
    paperUrl: 'https://arxiv.org/abs/2502.02737',
    priority: 'IF compliance',
    targetComponent: 'Stage 5 Surgical SFT (Strict Formatting & Multi-Turn Rules)',
    summary:
      'Combines curated synthetic instruction dialogues with explicit constraint-compliance drills (`Smol-constraints`: word counts, JSON keys, structured templates, multi-turn rule retention).',
    howWeImplement:
      'Build a commercial-clean `Smol-constraints`-style synthetic SFT slice paired with `Hammer` function-name masking so Hargrave 400M masters strict formatting and cumulative multi-turn rules before Stage 7 RLVR begins.',
    bakeOffTest:
      'Measure pre-RLVR jump on `IFEval`, `IFBench`, and `Multi-IF` (2–3 turn cumulative instructions) without regressing tool-call restraint (`When2Call`).',
    why400mNeedsIt:
      'Base small models consistently underperform on strict formatting constraints (`IFEval` was Ned Kelly 100M’s biggest pre-SFT gap)—fixing it cleanly in SFT multiplies Stage 7 RLVR efficiency.',
  },
];

export const MODEL_400M_RLVR_UPGRADES: DataUpgradeItem[] = [
  {
    id: 'rlvr-400m-scaling',
    number: 'R1',
    phase: 'Stage 7 · RLVR',
    name: 'Multi-Verifier RLVR Scaling Across Multi-Turn MCP, Code & Math (`Tülu 3`)',
    paperTag: 'Tülu 3 · arXiv:2411.15124',
    paperUrl: 'https://arxiv.org/abs/2411.15124',
    priority: 'Biggest 400M lever',
    targetComponent: 'Stage 7 Verifier Harness (`Dr. GRPO` + `DAPO` · `rl_rewards.py`)',
    summary:
      'Scales `Tülu 3`’s verifiable-reward paradigm—replacing brittle neural reward models with deterministic programmatic verifiers that grade real tool execution, unit tests, constraints, and math.',
    howWeImplement:
      'Expand Ned Kelly’s 9 verifiers to deeper 4–8 turn stateful MCP chains, runnable Node V8 / Python test suites, `IFBench`/`Multi-IF` programmatic checkers, and hard competition math—using `Dr. GRPO` + `DAPO` clip-higher and zero-variance filtering.',
    bakeOffTest:
      'Track reward-vs-step scaling curves and out-of-distribution generalization on `BFCL v4` multi-turn, `Tau2`, `HumanEval+`, and `When2Call` while confirming zero `<think>` length explosion.',
    why400mNeedsIt:
      'At 400M parameters, the base hull crosses the reasoning threshold where multi-step RLVR compounds sharply—yielding far larger benchmark gains per GPU dollar than at 100M.',
  },
  {
    id: 'dolci-staging',
    number: 'R2',
    phase: 'Stages 5 → 7',
    name: '`Dolci` / `Tülu 3` Three-Stage Decontaminated Post-Training Discipline',
    paperTag: 'OLMo 3 & Dolci · arXiv:2512.13961',
    paperUrl: 'https://arxiv.org/abs/2512.13961',
    priority: 'Pipeline hygiene',
    targetComponent: 'End-to-End Post-Training (`SFT → SimPO → RLVR`)',
    summary:
      'Enforces clean stage separation (SFT for format & skill induction, preference tuning for contrast/restraint, RLVR for verifiable accuracy) with strict decontamination and balanced domain mixing.',
    howWeImplement:
      'Keep 13-gram decontamination enforced across all synthetic SFT, SimPO, and RLVR prompt pools, and adopt `Dolci`-style verifier-curriculum pacing so code, math, IF, and MCP rewards don’t cannibalize one another.',
    bakeOffTest:
      'Audit Core 24 + Ten-Lantern Release Gate scores after every single post-training stage (SFT → SimPO → RLVR) to verify strictly monotonic gains with zero catastrophic forgetting.',
    why400mNeedsIt:
      'Bigger post-training suites fail silently when one domain overwrites another; `Tülu 3` / `Dolci` staging discipline guarantees every stage builds cleanly on the last.',
  },
  {
    id: 'rewardbench-calibration',
    number: 'R3',
    phase: 'Stage 6 · SimPO',
    name: '`RewardBench` & RLHF-Book Safety / Benign-Comply Calibration',
    paperTag: 'arXiv:2403.13787 & arXiv:2504.12501',
    paperUrl: 'https://arxiv.org/abs/2403.13787',
    priority: 'Zero over-refusal',
    targetComponent: 'Stage 6 Preference Contrasts (`simpo_torch.py` · Safety & Restraint)',
    summary:
      'Applies `RewardBench` evaluation discipline and `RLHF Book` preference-tuning hygiene—zero-echo pair deduplication, KL/margin control, and explicit adversarial vs. benign-comply balance.',
    howWeImplement:
      'Pair adversarial/prefill harm-refusal contrasts (`Aegis 2.0`, `HH-RLHF`, `CoCoNot`) 1:1 with benign defensive-cyber and everyday helpfulness pairs, deduplicated to ≤2× chosen responses with strict SimPO target margins.',
    bakeOffTest:
      'Require simultaneous wins on harm resistance (`FORTRESS`, `Iris Safety`) AND low false-refusal (`XSTest` / benign comply) plus epistemic abstention (`When2Call`).',
    why400mNeedsIt:
      'An agentic 400M model running local tools must refuse genuine prompt-injection and cyber traps without becoming a paranoid nanny that refuses benign developer questions.',
  },
];

export const MODEL_400M_GATES = [
  'Phase 0 Data Lock first: screen candidate corpus mixes at 100M using Luca Soldaini’s DataDecide + Olmix (with olmOCR 2 PDFs and Loubna Ben Allal’s 0–5 FineMath/Edu classifiers) before locking the shared token stream for Arms 0–5.',
  'Same Charter v10 training hygiene locked across all 6 Songlin Yang architecture arms: BF16, z-loss 1e-4, doc_mask=true (cu_seqlens), AdamW + EMA, WSD schedule, and 100% commercial-clean corpus.',
  'Dual-mode think/no_think and Smol-constraints SFT verified before Stage 7 RLVR, followed by Nathan Lambert’s Tülu 3 / Dolci multi-verifier RLVR and RewardBench safety/benign-comply calibration.',
  'INT4-g64 QAT retention check: no upgrade ships if 4-bit browser quantization erases its BF16 gain.',
  'WebGPU parity gate: every promoted mixer must have a clean, bit-verified O(1) or O(log T) recurrent shader path for single-tab offline inference.',
];
