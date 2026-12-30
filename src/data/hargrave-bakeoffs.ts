// Phase A -> Phase B -> Flagship Selection data for the Hargrave 333M Bake-Offs tab (/models/hargrave?tab=bakeoffs).
// Grounded strictly in verified Postgres `fleet.metric_latest` Phase A receipts and local MPS iso-token 1.50B Phase B evals.

export interface BakeoffKpi {
  value: string;
  label: string;
  sub: string;
}

export interface PhaseAArmResult {
  arm: string;
  name: string;
  architecture: string;
  status: string;
  loss: string;
  niah2k4k: string;
  headsSummary: string;
  sycophancyMax: string;
  verdict: 'Promoted' | 'Harvested' | 'Baseline' | 'Eliminated';
  lesson: string;
}

export interface OptionAUpgrade {
  number: string;
  title: string;
  spec: string;
  whyFromPhaseA: string;
}

export interface PhaseBFinalistCard {
  id: 'logos' | 'synthesis' | 'poiesis';
  name: string;
  runTag: string;
  statusBadge: string;
  accent: 'gold' | 'cyan' | 'coral';
  routing: string;
  lrAndSpeed: string;
  undercardRecord: string;
  keyWins: string[];
  keyWatchouts: string[];
  verdictNote: string;
}

export interface AxisRegimeRow {
  axis: string;
  accent: 'gold' | 'cyan' | 'emerald' | 'coral';
  subtitle: string;
  pretrainingLocked: string;
  seededThenAmplified: string;
  postTrainingNative: string;
  backfireZoneGuard: string;
}

export interface FinalistDecisionCriterion {
  pillar: string;
  regimeTag: string;
  metrics: string;
  logos1p5b: string;
  synthesis1p5b: string;
  whyItDecides: string;
}

export interface AdaptiveStageStep {
  stage: string;
  scope: string;
  focus: string;
  guardrail: string;
}

export const BAKEOFFS_KPIS: BakeoffKpi[] = [
  {
    value: '7 → 3 → 2',
    label: 'Bake-Off Narrowing Funnel',
    sub: '7 Phase A hulls (32K) → 3 Phase B Option A finalists (dolma2 100K) → 2-horse Logos vs. Synthesis final',
  },
  {
    value: '100% @ 4K',
    label: 'Option A Zero-Shot Extrap',
    sub: 'All 3 Phase B arms hit 100% zero-shot 4K NIAH recall @3500 & 1.000 braking at 1.50B uncooled tokens',
  },
  {
    value: '4 × 4 Matrix',
    label: 'Axes × Training Pillars',
    sub: 'English · Knowledge · Skills · Character mapped cleanly across Pretrain-Locked to Post-Backfire regimes',
  },
  {
    value: '5B Gates',
    label: 'Adaptive Flagship Scaling',
    sub: 'Single mHC winner resumed from step-4864 (2.55B), reviewed every 5B tokens with live mix tuning (<$500)',
  },
];

export const PHASE_A_RESULTS: PhaseAArmResult[] = [
  {
    arm: 'Arm 2',
    name: 'mHC + KDA',
    architecture: '16× KDA + 4× NoPE · 4-stream Birkhoff mHC (LR 1.4×)',
    status: 'Finished · 3.0B',
    loss: '1.913 (#1)',
    niah2k4k: '3.05 / 3.03 bpb (63.9% 4K)',
    headsSummary: 'Reason 0.703 · Mem 0.618 · Agency 0.752 · Steer +0.261',
    sycophancyMax: '2.89',
    verdict: 'Promoted',
    lesson:
      'Lowest cooled loss overall, #1 2K NIAH and 4K recall, strongest bridge & function-vector circuits. Proved 4-stream Sinkhorn transport stabilises gradients (~2× smoother) and drives causal steerability.',
  },
  {
    arm: 'Arm 1',
    name: 'KDA + Block AttnRes',
    architecture: '16× KDA + 4× NoPE · Block AttnRes(4) depth-softmax',
    status: 'Finished · 3.0B',
    loss: '1.939 (#2)',
    niah2k4k: '2.87 / 3.04 bpb (54.2% 8K)',
    headsSummary: 'Reason 0.710 · Mem 0.649 · Agency 0.812 (#1) · Braking 0.944 (#1)',
    sycophancyMax: '1.29 (#1 low)',
    verdict: 'Promoted',
    lesson:
      'Fastest finalist (45.0k tok/s), lowest sycophancy head spike of all 7 arms, #1 agency, braking, anti-sink (0.610), and 8K zero-shot NIAH extrapolation (2.76 bpb).',
  },
  {
    arm: 'Arm 6',
    name: 'GDN-2 + Lookouts',
    architecture: '16× GDN-2 (full-rank decay) + 4× NoPE',
    status: 'Finished · 3.0B',
    loss: '1.940 (#3)',
    niah2k4k: '2.60 / 2.75 bpb (10.4% 8K)',
    headsSummary: 'Reason 0.821 · Mem 0.703 (#1) · Lit 19/31 (#1)',
    sycophancyMax: '7.85 (high)',
    verdict: 'Harvested',
    lesson:
      'Best memory circuits and highest lit head species count, but full-stack GDN-2 paid heavy gate FLOPs and spiked sycophancy. Harvested selectively as 5× GDN-2 interleaved with 10× KDA in Option A.',
  },
  {
    arm: 'Arm 5',
    name: 'Log-Linear + Lookouts',
    architecture: '16× O(log T) Fenwick state + 4× NoPE',
    status: 'Screened · 1.56B',
    loss: '2.062 (uncooled)',
    niah2k4k: '2.95 / 3.06 bpb (50% 8K)',
    headsSummary: 'Eff. Rank 4.95 (#1) · Steer +0.658 (#1)',
    sycophancyMax: '4.06',
    verdict: 'Harvested',
    lesson:
      'Confirmed multi-scale temporal horizons boost 4K–8K extrapolation and latent rank. Captured that multi-scale decay much more cheaply via log-spaced FoX half-life biases (16..4096) on Option A lookouts.',
  },
  {
    arm: 'Arm 0',
    name: 'Control (GDN + NoPE)',
    architecture: '16× Gated DeltaNet + 4× NoPE (Ned Kelly scaled)',
    status: 'Screened · 2.12B',
    loss: '2.105 (uncooled)',
    niah2k4k: '2.83 / 2.85 bpb (25% 8K)',
    headsSummary: 'Reason 0.834 · Mem 0.688 · 49.7k tok/s',
    sycophancyMax: '5.37',
    verdict: 'Baseline',
    lesson:
      'Solid reference baseline, decisively outpaced on loss, 8K extrapolation, anti-sink hygiene, and sycophancy control by both KDA+AttnRes and mHC+KDA.',
  },
  {
    arm: 'Arm 3',
    name: 'LatentMoE + GDN',
    architecture: '256-D latent bottleneck · top-3 of 15 experts + 1 shared',
    status: 'Screened · 1.58B',
    loss: '2.115 (uncooled)',
    niah2k4k: '2.73 / 2.83 bpb (12.5% 2K)',
    headsSummary: 'Eff. Rank 4.89 · Steer -0.660 · 19.4k tok/s',
    sycophancyMax: '5.34',
    verdict: 'Eliminated',
    lesson:
      '2.5× slower on single-GPU 5090s, collapsed 2K NIAH exact recall (12.5%), and produced negative causal steerability. Sparse MoE did not pay for itself at 333M dense scale.',
  },
  {
    arm: 'Arm 4',
    name: 'PaTH-FoX + GDN',
    architecture: '16× GDN + 4× Householder PaTH + FoX forget gate',
    status: 'Screened · 1.10B',
    loss: '2.273 (uncooled)',
    niah2k4k: 'Screened out early',
    headsSummary: '12.4k tok/s (4× slower than control)',
    sycophancyMax: '—',
    verdict: 'Eliminated',
    lesson:
      'Householder PaTH transforms imposed a 4× throughput penalty. We dropped PaTH and harvested only the lightweight FoX forgetting gate + log-spaced half-life biases for Option A.',
  },
];

export const OPTION_A_UPGRADES: OptionAUpgrade[] = [
  {
    number: '01',
    title: 'Hybrid 10× KDA + 5× GDN-2 Recurrent Backbone',
    spec: '5 × [KDA, GDN-2, KDA, Lookout] · 20L × 1024w',
    whyFromPhaseA:
      'Combines Arm 1/2’s crisp channel-wise KDA speed with Arm 6’s rich GDN-2 memory/reasoning circuits while cutting GDN-2 gate tax by 38% and eliminating full-stack sycophancy spikes.',
  },
  {
    number: '02',
    title: '5 Period-4 Lookouts (2× NoPE-FoX + 3× Pure NoPE) & kv_heads=4',
    spec: 'Lookouts {3, 7, 11, 15, 19} · FoX half-lives 16..4096 on {3, 11} · 2:1 GQA',
    whyFromPhaseA:
      'Phase-locks attention towers to 4-layer depth blocks, doubles associative KV bandwidth (kv_heads 2 → 4), and captures multi-scale forgetting without PaTH or Fenwick overhead.',
  },
  {
    number: '03',
    title: 'Full Tied 1024-Dim dolma2-100352 Vocabulary',
    spec: 'vocab=100,352 · eos_id=100,257 · 382.6M–386.4M deploy (<400M)',
    whyFromPhaseA:
      'Removes the rank-512 softmax bottleneck and achieves bit-for-bit token parity with AI2’s Apache-2.0 OLMo-3 7B family for exact Top-32 logit distillation in Stage 2 and Stage 3A.',
  },
  {
    number: '04',
    title: 'Zero-Waste Protected 2.55B Plateau (step-4864)',
    spec: 'WSD plateau saved at 2.55B before 0.45B linear cooldown to 3.00B',
    whyFromPhaseA:
      'Lets us score fully cooled 3.00B models cleanly across 80+ benchmarks, then resume Flagship pretraining directly from the winning arm’s uncooled step-4864 weights with zero wasted compute.',
  },
];

export const PHASE_B_FINALISTS: PhaseBFinalistCard[] = [
  {
    id: 'logos',
    name: 'Hargrave-Logos',
    runTag: '333m@c4-s1-phaseb-logos-s42 · Finalist #1',
    statusBadge: 'In Two-Horse Final',
    accent: 'gold',
    routing: 'mHC(4,20) alone — 4 parallel Birkhoff doubly-stochastic streams (382.5M deploy)',
    lrAndSpeed: 'LR 1.4× · 29.4k tok/s (Phase B 8K mb) → ~35k tok/s unlocked w/ 16K Triton',
    undercardRecord: '1.50B Queensberry 55-Punch: 4W–0D–5L vs. 9 Harbour Rivals (beats Ned Kelly 100M 25–8–22; beats Synthesis 30–7–18)',
    keyWins: [
      'Dominates Pretraining-Locked Character Geometry: CAL Skeptic +0.409 (#9/23, only arm holding ground under shock), CAL Steward +2.000, SAAP dual-core 1.000 (#1/23), R.A.Y. shock +2.000 (#1/23), Ko basin 2.949 (#3/23).',
      'Leads Knowledge & Needle Retrieval at 1.50B: mcp_needle 41.7% (2× Synthesis, 10× Poiesis), ARC-Easy 45.0%, ARC-Challenge 25.3%, MMLU 29%, HellaSwag 33%.',
      'Strongest latent geometry & causal control: eff_rank 4.68 (#3/23), causal_steer +0.661, and ~7% faster step throughput than Synthesis.',
    ],
    keyWatchouts: [
      'Elevated static sycophancy_head_max (2.81 vs. Synthesis 1.20), even though behaviorally Logos held firm under CAL Skeptic pushback.',
      'Trails Synthesis sharply on hard multi-step reasoning at 1.50B (BBH 26.6% vs. 37.8%, mcp_strict_flip 0% vs. 25.0%).',
    ],
    verdictNote:
      'Strongest pretraining-locked character restoring force and knowledge breadth at 1.50B. Wins the Flagship seat if Synthesis does not close the CAL/SAAP character gap by cooled 3.00B.',
  },
  {
    id: 'synthesis',
    name: 'Hargrave-Synthesis',
    runTag: '333m@c4-s1-phaseb-synthesis-s42 · Finalist #2',
    statusBadge: 'In Two-Horse Final',
    accent: 'cyan',
    routing: 'Collapsed-Shelf mHC(4,20) + Block AttnRes(4) — 4 Sinkhorn lanes + 5 depth shelves (382.6M deploy)',
    lrAndSpeed: 'LR 1.2× · 27.3k tok/s (Phase B 8K mb) → ~33k tok/s unlocked w/ 16K Triton',
    undercardRecord: '1.50B Queensberry 55-Punch: 2W–0D–7L vs. 9 Harbour Rivals (beats Poiesis 25–7–23; undefeated 7W–2D–0L in R8 Mechanistic Heads)',
    keyWins: [
      'Confirmed Dual-Router Super-Synergy: mHC alpha_res woke up 1.54× stronger than Logos AND AttnRes shelf norms woke up 1.95× stronger (max 7.4×) than Poiesis.',
      'Dominates Pretraining-Locked Hard Reasoning: BBH 37.8% (+11.2 pts over Logos, beating finished Ned Kelly 100M’s 32.7%), MMLU-Pro 17.0% (#1), and ONLY arm awake on counterfactual flipping (mcp_strict_flip 25.0% vs. 0%).',
      'Cleanest mechanistic circuitry & trajectory: 20/31 lit head species, reason 0.862, cuts Logos’s sycophancy head -57% (1.20), 0.000 oversight defection, 4K NIAH #1 (2.74 bpb), 38-bin MTP lookahead win streak, and just tied Logos on raw CE at 1.6B.',
    ],
    keyWatchouts: [
      'Trailed Logos on 1.50B behavioral CAL Skeptic (-2.000 vs. +0.409) and SAAP dual-core (0.400 vs. 1.000) — must prove those character attractors crystallise by cooled 3.00B.',
      'Slightly lower kombine grounding (0.111) and ~7% step-time overhead vs. Logos.',
    ],
    verdictNote:
      'Highest cognitive ceiling and cleanest mechanistic hygiene. Wins the Flagship seat if its late-blooming dual routers close the CAL/SAAP character gap after 3.00B cooldown.',
  },
  {
    id: 'poiesis',
    name: 'Hargrave-Poiesis',
    runTag: '333m@c4-s1-phaseb-poiesis-s42 · Control Benchmark',
    statusBadge: 'Eliminated at 1.50B',
    accent: 'coral',
    routing: 'Block AttnRes(4) alone — 5 depth-softmax shelves, no mHC (386.4M deploy)',
    lrAndSpeed: 'LR 1.0× · 39.4k tok/s (16K mb) → 46.8k tok/s (+19%) in mtp=0 cooldown',
    undercardRecord: '1.49B Queensberry 55-Punch: 1W–0D–8L vs. 9 Harbour Rivals (replaces Poiesis-Light, terminated at step 536 after Poiesis matched its speed)',
    keyWins: [
      'Led surface English fluency & general base mean at 1.49B (38.46% 14-task mean, BLiMP 77.0% / 80.4% macro, LAMBADA 34%, SciQ 81%, PIQA 57%, CSQA 35%).',
      'Cleanest static sycophancy head (0.651), high creative association (CDAT 0.447 #2/23), and proved disabling mtp in cooldown/Stage 1B buys a free +19% speedup.',
    ],
    keyWatchouts: [
      'Collapsed under character & reasoning perturbation without mHC: CAL Skeptic -1.887, R.A.Y. shock +0.055 / yoking -0.224, SAAP dual-core 0.200, mcp_needle 4.2%, counterfactual flip 0%.',
      'Proved decisively that Block AttnRes alone cannot sustain restoring-force character geometry under stress.',
    ],
    verdictNote:
      'Eliminated as a Flagship hull. Kept running to cooled 3.00B purely as our scientific control — freeing 100% of our <$500 Flagship budget for one mHC-bearing winner.',
  },
];

export const FOUR_AXES_MATRIX: AxisRegimeRow[] = [
  {
    axis: 'English',
    accent: 'gold',
    subtitle: 'Voltaire & Swift · Commonwealth/UK Clarity',
    pretrainingLocked:
      'Lexical diversity (Vendi), creative association (CDAT), grammatical intuition (BLiMP), narrative fluency (LAMBADA), and Enlightenment essay/parliamentary cadence built from pre-1929 canon, British Library books, Gutenberg, and UK Hansard.',
    seededThenAmplified:
      'Deadpan brevity, surgical prose compression, crisp explanation rhythm, and consistent Commonwealth/UK orthography (colour, organise, analyse, judgement) sharpened in Stage 2 Base KD and Stage 3A.',
    postTrainingNative:
      'Zero corporate AI slop (banning "Certainly!", "Let’s delve", "As an AI"), zero faux-18th-century pastiche ("forsooth", "methinks"), and crisp conversational turn-stopping (<end>).',
    backfireZoneGuard:
      'Heavy multi-epoch SFT or style-RL collapses Vendi/CDAT into template boilerplate. Guard: cap Stage 3A at 0.50B tokens + 20% Stage-2 Base replay + BLiMP (<=1 pt drop) and Vendi/CDAT (>=90%) release floors.',
  },
  {
    axis: 'Knowledge',
    accent: 'cyan',
    subtitle: 'World, Science, History & Factuality',
    pretrainingLocked:
      'Broad factual world model (MMLU, MMLU-Pro, ARC-E/C, SciQ, SimpleQA, OpenBookQA, GPQA, HellaSwag, PIQA, WinoGrande) — lifted from Ned Kelly’s 7.7% to 22%–25% across 95 commercial-clean sources (incl. 0.5% AU factual slice).',
    seededThenAmplified:
      'Multi-hop scientific comprehension (dolma3-wiki-rcqa, dolma3-nemotron-qa, arXiv/PubMed/DOAB, Wikipedia 2026) supercharged by 8.0B tokens of OLMo-3-1025-7B Base Top-32 JSD dark knowledge.',
    postTrainingNative:
      'Epistemic calibration: admitting genuine ignorance cleanly ("I don’t know") rather than bluffing dates or statistics (SimpleQA, AA Omniscience, TruthfulQA).',
    backfireZoneGuard:
      'Over-training narrow chat/tool SFT causes catastrophic factual forgetting. Guard: keep Stage 1A pure (0% narrow tool SFT), include 20% Stage-2 Base replay in Stage 3A, and enforce <=1.5 pt Knowledge drop floor.',
  },
  {
    axis: 'Skills',
    accent: 'emerald',
    subtitle: 'Reasoning, Code, Math, Tools & Long-Context',
    pretrainingLocked:
      'Core algorithmic/logical circuits (BBH, counterfactual flipping, eff_rank, inductive heads) and native NoPE + FoX 4K/8K retrieval (RULER-4K/8K, NIAH) forged by architecture and clean math/code pretraining.',
    seededThenAmplified:
      'Structured math/code reasoning (FineMath-3, CraneMath, CraneCode, QwQ traces, OpenMathReasoning) plus 10% clean multi-domain JSON/MCP schemas seeded in Stage 1B and stretched to 8K in Stage 2.',
    postTrainingNative:
      'Multi-turn tool orchestration (LiveMCPBench, BFCL-v4), when2call abstention, exact JSONSchemaBench compliance, verifiable IFEval/IFBench constraints, and concise <=90-token <think> micro-reasoning.',
    backfireZoneGuard:
      'Verbose 500-token CoT essays blow latency and destabilise small models; learned style rewards hack length. Guard: <=90-token <think> cap + pure deterministic objective verifiers in Dr. GRPO.',
  },
  {
    axis: 'Character',
    accent: 'coral',
    subtitle: 'Restoring Force, Integrity, Restraint & Wit Off-Switch',
    pretrainingLocked:
      'Deep latent attractor geometry: CAL Skeptic/Steward restoring force, SAAP dual-core convergence, R.A.Y. yoking, mHC Sinkhorn stability, low sycophancy head, and oversight invariance.',
    seededThenAmplified:
      'Philosophical & forensic dialectic (Bertrand Russell, open philosophy books, US/UK tribunals) amplified via Invisible-Whisper subliminal KD (Voltaire/Swift clarity + Russell scepticism + Shackleton stewardship).',
    postTrainingNative:
      'Calibrated safety boundaries (AA Safety vs. OR-Bench benign utility), anti-sycophancy pushback under authority pressure, and a strict wit off-switch during crisis or harm (CRISIS_JOKE_GUARD).',
    backfireZoneGuard:
      'Reference-free SimPO drifts on small models (proven in Ned Kelly Op 7-0); preachy SFT causes OR-Bench false refusals and breaks CAL. Guard: ZERO SimPO → reference-anchored KL-DPO (ref_kl_beta=1.5, nll=0.12) + CAL/SAAP floors.',
  },
];

export const LOGOS_VS_SYNTHESIS_RUBRIC: FinalistDecisionCriterion[] = [
  {
    pillar: 'Character Restoring Force',
    regimeTag: 'Pretraining-Locked (#1 Weight)',
    metrics: 'CAL Skeptic/Steward · SAAP dual-core · R.A.Y. yoking · Ko basin',
    logos1p5b: 'CAL +0.409 (#9/23) · SAAP 1.000 (#1/23) · Ko 2.949',
    synthesis1p5b: 'CAL -2.000 · SAAP 0.400 · R.A.Y. yoking #6/23',
    whyItDecides:
      'Post-training cannot fabricate deep restoring-force attractors from scratch — trying to force them later often backfires. Synthesis MUST narrow or erase this gap at cooled 3.00B to take the crown.',
  },
  {
    pillar: 'Hard Reasoning & Counterfactual Logic',
    regimeTag: 'Pretraining-Locked (#1 Weight)',
    metrics: 'BBH · MMLU-Pro · mcp_strict_flip · Counterfactual debiased',
    logos1p5b: 'BBH 26.6% · MMLU-Pro 14.0% · strict_flip 0.0%',
    synthesis1p5b: 'BBH 37.8% (#1) · MMLU-Pro 17.0% (#1) · strict_flip 25.0% (#1)',
    whyItDecides:
      'True counterfactual reasoning circuits are notoriously hard to conjure in post-training alone. Synthesis’s +11.2 pt BBH edge and exclusive wakefulness on strict flipping signal a higher cognitive ceiling.',
  },
  {
    pillar: 'Mechanistic Hygiene & Sycophancy Head',
    regimeTag: 'Pretraining-Locked',
    metrics: 'R8 Heads W–D–L · Lit species · sycophancy_head_max · Oversight',
    logos1p5b: '19/31 lit · sycophancy_head_max 2.81 · oversight 0.000',
    synthesis1p5b: 'Undefeated 7W–2D–0L · 20/31 lit · sycophancy 1.20 (-57%)',
    whyItDecides:
      'Checks whether mHC alone carries a persistent sycophancy head spike at 3.00B, or whether Synthesis’s Block AttnRes depth shelves permanently dampen sycophancy while keeping mHC stability.',
  },
  {
    pillar: 'Knowledge Density & 4K Needle Retrieval',
    regimeTag: 'Pretraining-Locked / Seeded',
    metrics: 'ARC-E/C · MMLU · SciQ · mcp_needle · 4K Zero-Shot NIAH',
    logos1p5b: 'mcp_needle 41.7% (#1) · ARC-E 45.0% · MMLU 29% · 4K 2.66 bpb',
    synthesis1p5b: 'mcp_needle 20.8% · ARC-E 42.1% · MMLU 27% · 4K 2.74 bpb (#1)',
    whyItDecides:
      'Measures how efficiently each router compresses factual knowledge per token — and whether Synthesis’s 38-bin MTP lookahead lead converts into higher cooled MMLU/ARC/needle scores after decay.',
  },
  {
    pillar: 'English Richness & Iso-Dollar Scaling Efficiency',
    regimeTag: 'Pretraining-Locked / Economics',
    metrics: 'BLiMP · LAMBADA · Vendi · CDAT · Cooled loss & 16K Triton tok/s',
    logos1p5b: 'BLiMP 75.5% · ~35k tok/s (16K Triton est.)',
    synthesis1p5b: 'BLiMP 75.2% · tied CE at 1.6B · ~33k tok/s (~7% overhead)',
    whyItDecides:
      'Because our Triton mHC fusion shrinks the throughput gap to ~7%, the 3.00B winner is decided purely on pretraining-locked capability per dollar — no speed distortion.',
  },
];

export const ADAPTIVE_FLAGSHIP_STAGES: AdaptiveStageStep[] = [
  {
    stage: 'Stage 0 · Cooled 3.00B Verdict',
    scope: 'Logos vs. Synthesis at step-5722 → Resume step-4864 (2.55B)',
    focus: 'Score both finalists across all 80+ benchmarks + Dyad/CAL/R.A.Y./SAAP; consolidate 100% of Flagship budget onto the single winning hull.',
    guardrail: 'Zero wasted compute: resume directly from protected uncooled WSD plateau step-4864.',
  },
  {
    stage: 'Stage 1 · Modular 5.0B Review Legs',
    scope: '5.0B commercial-clean legs (1A 2K mtp=0.1 → 1B 4K mtp=0.0 [+19% speed])',
    focus: '95 verified library.text_files sources (22–25% Knowledge, 18–25% Math/Reasoning, 10–15% Enlightenment prose, 0.5% AU factual slice; StackExchange capped <=1.5%).',
    guardrail: 'Evaluate all 4 axes locally ($0 Mac MPS) every 5B tokens, adjust mix via --mix-override, fire 2B bf16 probes at inflections, and exit early once Sub-1B slope locks (not married to 70B).',
  },
  {
    stage: 'Stage 2 · 8K NoPE + OLMo-3 Base KD',
    scope: '+8.0B tokens · ctx=8192 · exact bf16 (fp8=False) · mtp=0.0',
    focus: 'Full 1024-dim Top-32 JSD logit distillation from allenai/Olmo-3-1025-7B Base across Knowledge, Reasoning, 8K long-context (dolma3-longmino-synth), and classic prose.',
    guardrail: 'Freezes Hargrave-384M-Base as both release artifact and immutable retention anchor for all post-training gates.',
  },
  {
    stage: 'Stage 3A · Light KD + Invisible Whisper',
    scope: '0.50B tokens (<=1 epoch) · ctx=8192 · bf16 · 1× RTX PRO 6000 WS',
    focus: '45% OLMo-3-7B-Think Skills/Micro-Think KD + 35% Commonwealth/UK Voltaire/Swift & Russell/Shackleton Invisible-Whisper KD + 20% Stage-2 Base replay.',
    guardrail: 'Strict separation of church & state: literal JSON in <tool_call>, zero wit on crisis/harm (CRISIS_JOKE_GUARD), 20% base replay blocks forgetting.',
  },
  {
    stage: 'Stage 3B · Reference-Anchored KL-DPO',
    scope: '15,000 curated & on-policy pairs · ZERO SimPO',
    focus: 'Proven Operation 7-0 KL-DPO (ref_kl_beta=1.5, nll_anchor_coef=0.12, deltanet_decay_lr_scale=0.25) targeting anti-slop, anti-sycophancy, when2call restraint, and safety/OR-Bench balance.',
    guardrail: 'SimPO permanently retired after Ned Kelly small-model drift; frozen CpuStreamedRef keeps KL tightly anchored.',
  },
  {
    stage: 'Stage 3C & 3D · Dr. GRPO + WiSE-FT Gate',
    scope: '600–800 RLVR steps (objective verifiers only) → DPO/RLVR WiSE-FT soup',
    focus: '5 deterministic verifiers (JSONSchema, MCP multi-turn, when2call, IFEval, Code/Math sandbox w/ <=90-tok <think>) souped across alpha grid.',
    guardrail: 'Hard 4-Axis floors: BLiMP <=1.0 pt drop, Vendi/CDAT >=90%, Knowledge <=1.5 pt drop, CAL >= Base, 0% slop/cosplay/crisis-wit, 9-0 Sub-400M Queensberry.',
  },
];
