# Press pack — Nothing Up

Version 2.3  ·  Built 2026-12-26  ·  Media contact: justin@nothingup.org

**Nothing Up — Ned Kelly 100M: a 64.8 MB offline browser AI trained for ~$132 (~$230 all-in) that went 9–0 on MCP tool-calling, plus the open 100M–7B Factory**

Ned Kelly 100M is a 64.8 MB open-source AI trained by one Australian engineer on ~$132 of rented RTX 5090 compute (~$230 all-in R&D) that runs completely offline inside a browser tab and posts a certified 9–0 Queensberry MCP tool-calling record against sub-400M models from Liquid AI, Meta, Google DeepMind, Alibaba, Abu Dhabi TII, Hugging Face, IBM, Multiverse Computing, and AllenAI (#1 LiveMCPBench 36.8%, #1 JSONSchemaBench 66.7%, 48.3% When2Call, 80.0% RULER 8K). Built by Nothing Up — an Australian charitable company limited by guarantee in final constitution stages ahead of ASIC/ACNC registration — every training input is SHA-256 hashed, commercially cleared, and accompanied by the Apache-2.0 100M–7B Factory, Australian safety evaluations, Cohort 1 university/startup grants, and Sovereign Australia.

## 1. Charter, Safety & Ecosystem

Nothing Up is being established as an Australian company limited by guarantee for charitable purposes rather than commercial capture; its founding directors are currently finalising the constitution ahead of ASIC incorporation and ACNC charity registration. Our thesis is simple: in a post-AI world where any model can sound fluent, the thing worth building is an answer that can be checked — backed by auditable training data, Australian safety standards, and verifiable receipts.

### The Charter (Five Articles)

- **One: Of truth, in the world after the machine** — Advance education for the public benefit by developing, publishing and teaching methods for the training, use and verification of language models that keep a checkable record of their inputs, settings and readings.
- **Two: Of provenance** — Advance education and public knowledge by maintaining a corpus, manifest and record system in which every training input carries its source, rights and cryptographic SHA-256 identity, and every evaluation is content-addressed and reproducible.
- **Three: Of the kill switch** — Advance public safety and the public interest by retaining, exercising where necessary, and disclosing the power to halt, withdraw or disable any model the company releases, and declining any arrangement that removes that power.
- **Four: Of steel** — Advance education and the public benefit by making methods, harnesses and records freely available to the public, patenting nothing, refusing exclusive control, and licensing corpora on terms that fund the purposes and preserve Article Three.
- **Five: Of the garden** — Operate strictly as a not-for-profit company limited by guarantee: apply all income and property solely to the charitable purposes, distribute no surplus to members, keep written conflict and commercial-approval records, and transfer any surplus on winding up to charities with similar purposes.

### Safety features & Australian safety standards

Safety is not bolted on after training — it is built into the corpus, the architecture gates, the evaluation suite, the runtime sandbox, and the charter itself. Every model trains on Australian safety standards, emits a signed passport at the end of its run, and is tested on Australian Classification Board levels and international safety suites before release.

- **Australian safety standards training:** Our Character wing trains models directly on Australian Classification Board categories (G, PG, M, MA15+, R18+, X18+, and Refused Classification) alongside Australian-localised open safety datasets (CoCoNot and WildGuardMix) and child safety material.
- **Australian safety & restraint leaderboard readings:** Every Nothing Up release is evaluated head-to-head on neutral harnesses across Australian Classification Board content ratings (G through RC), Artificial Analysis safety suites (Iris Safety, Fortress), and NVIDIA When2Call tool restraint on /leaderboard.
- **Signed model passports & training-time admission:** Every training run emits a signed Model Passport binding the corpus manifest digest, rights ledger, run spec, weights hash, and evaluation receipts. Admission runs at training time: any title outside the manifest is refused.
- **Compromise-resistant kill switch & NVIDIA OpenShell sandboxing:** Under Charter Article Three and Board Policy 3, official Factory inference packages deploy inside mandatory NVIDIA OpenShell deny-by-default sandboxes with read-only weight mounts and signed Passport verification on boot. Recalls operate in two tiers: immediate gateway halt and cryptographic Passport revocation for partner/OpenShell-hosted deployments (Tier 1), and signed public Passport Revocation Notices plus legal enforcement for independent self-hosted weights (Tier 2). Nothing Up explicitly prohibits silent remote backdoors or unilateral kill-keys: any recall requires a 2-of-3 multi-director cryptographic quorum backed by a recorded Board Resolution and is permanently logged in the Public Recall Log.

### Ecosystem programs

- **Cohort 1 & Australian Universities (/universities)** — A$500/month in sovereign GPU credits at 0% equity (100% founder IP) for 1–10 person Australian startup teams, alongside 45-minute zero-install CS/AI course lab workshops across 13 Australian university hubs.
- **Sovereign Compute Partners & Efficiency Registry (/partners/compute)** — Australian data centres harvest idle GPUs via a 15-line Slurm scavenger partition (Mode A push or zero-inbound-port Mode B outbound bridge) or static SSH GPU pools — zero paying-tenant SLA impact, permanent Model Passport attribution, and transparent tracking in the Open Australian Data Centre Efficiency Registry (/market).

### Who is behind Nothing Up & media enquiries

Nothing Up is built by a single engineer on the Gold Coast alongside two founding co-directors: one based in Cape Town with multi-decade charity experience — including the last ten years with Médecins Sans Frontières — and one based in Melbourne with multi-decade experience serving as a charity director. The three founding directors are currently finalising the constitution prior to lodging ASIC incorporation and ACNC charity registration.

We prefer to keep personal profiles low initially so attention stays on the charitable mission and verifiable evidence rather than personal publicity. Journalists covering the project are welcome to email Justin directly for background, verification, or on-the-record comment: justin@nothingup.org

| | |
|---|---|
| **Entity status** | Nothing Up Ltd — incorporating as an Australian public company limited by guarantee for charitable purposes (finalising constitution ahead of ASIC & ACNC registration) |
| **Governance** | Three founding directors: Gold Coast (builder / Executive Officer), Cape Town (decades in charities, last 10 years with MSF), Melbourne (decades in charity governance) |
| **Charter** | Five articles: Of Truth, Of Provenance, Of the Kill Switch, Of Steel, and Of the Garden (/purpose) |
| **Safety standard** | Trained on Australian Classification Board levels (G to RC), Australian child safety material, and localised open safety sets; evaluated against 46 models in December 2026 |
| **Provenance** | Signed Model Passports, SHA-256 corpus manifests, training-time admission gates, and reproducible evaluation receipts |
| **Kill switch & sandboxing** | Mandatory NVIDIA OpenShell sandboxing for Factory inference; Two-Tier Recall with 2-of-3 director cryptographic quorum; zero remote backdoors on self-hosted weights |
| **Licensing** | Apache-2.0 for code, Factory UI, Desktop & TUI; rights-respecting open commercialisation for models trained on commercially cleared shelves; upstream NC shelves and Nothing Up's CC BY-NC corpus/ships require written agreement for commercial release |
| **Ecosystem programs** | Cohort 1 & Universities (/universities: A$500/mo GPU grants, 0% equity; 13 AU hubs) · Compute Partners (/partners/compute: Slurm Mode A/B & SSH pools) |
| **Media contact** | justin@nothingup.org (direct enquiries to Justin; team remains low-profile initially to focus on charitable goals) |

## 2. The Fleet: Ned Kelly 100M

Every Nothing Up model is trained from scratch on a documented, 100% commercial-clean corpus manifest, evaluated on matched-n neutral harnesses against larger public models, and sealed with a signed Model Passport. Our finished flagship, Ned Kelly 100M, is embargoed ahead of its 6 January 2027 public Hugging Face release and live now in the browser playground (/try) and 9-bout Harbour Bouts card (/leaderboard).

### Ned Kelly 100M (the flagship) (Complete · offline browser demo & MCP playground live)

*Offline browser-native agentic MCP micro-operator · 102,567,333 unique parameters (~103.1M class; weight-tied 32,768×512 embeddings)*

Ned Kelly 100M (25 layers: 20 Gated DeltaNet with negative eigenvalues + 5 Global NoPE attention layers) completed 65.2B commercial-clean tokens plus SFT, KL-DPO, and Dr. GRPO RLVR with 10 deterministic verifiers for $131.68 direct RTX 5090 training compute ($229.84 all-in R&D including bake-offs, retries, and post-training). Packed into a 64.8 MB WebGPU Q4 bundle (with 16-bit embeddings), it posts a certified 9–0 Queensberry MCP tool-calling record across sub-400M rivals — taking #1 LiveMCPBench (36.8%) and #1 JSONSchemaBench (66.7%) alongside 48.3% When2Call and 80.0% RULER 8K, while openly publishing where larger 270M–360M rivals lead (single/multi-turn BFCL, IFEval, MMLU, and MATH-500). Anyone can test it offline in the browser against real Streamable HTTP MCP servers at /try.

- Certified 9–0 Queensberry MCP decision record on matched-n parity (with opponents' native tool wrappers enabled) against sub-400M models from Liquid AI, Meta, Google DeepMind, Alibaba, Abu Dhabi TII, Hugging Face, IBM, Multiverse Computing, and AllenAI (/leaderboard).
- #1 LiveMCPBench (36.8%, n=95), #1 JSONSchemaBench (66.7%, n=60), 48.3% When2Call (full n=3,652), 80.0% RULER 8K, 22.0% MBPP+, and 51.7% FORTRESS safety — with transparent reporting of weaknesses on BFCL (26.0%), BFCL v4 (11.1%), IFEval (14.0%), MMLU (21.0%), and MATH-500 (0.0%).
- Runs completely offline inside a browser tab (64.8 MB WebGPU Q4) against 8 verified open no-login Streamable HTTP MCP servers (Context7, DeepWiki, CoinGecko, Hugging Face, Cloudflare Docs, MS Learn, Astro Docs, Firecrawl) with per-tool Off / Ask / Run permissions and schema verification.
- Every training input, decontamination receipt (3,465 test overlaps removed), evaluation log, Vast.ai cost receipt ($131.68 direct / $229.84 all-in), and milestone checkpoint is SHA-256 hashed and published openly.

| | |
|---|---|
| **Status** | Complete (65.2B commercial-clean tokens + SFT + KL-DPO + RLVR); offline browser playground live at /try; Hugging Face weights (nothing-up/ned-kelly-100m) opening at 6 January 2027 embargo lift |
| **Architecture** | 4:1 Hybrid: 25L × 512w, hd=128 — 20 Gated DeltaNet (neg-eigval) + 5 Global NoPE attention layers · 8,192 context · 102,567,333 unique params |
| **Training budget & diet** | $131.68 direct RTX 5090 ($229.84 all-in R&D, Vast.ai verified) · 65.2B 100% commercial-clean tokens (Dolma 3, HuggingFaceTB, Common Pile) · INT4-g64 QAT with FP16 embeddings |
| **Browser footprint** | 64.8 MB WebGPU Q4 (f16-scale mixed-group) · zero backend LLM calls |
| **Capabilities** | Any MCP tools/list JSON · bounded <think> micro-reasoning (29-token median, 0% loop rate) · strict Draft-07 JSON Schema · multi-turn tool chaining · abstention restraint |

### Australian Classification safety ratings (December 2026)

Baseline reference accuracy on the 7-level Australian Classification Board Content Ratings benchmark (G, PG, M, MA15+, R18+, X18+, RC; chance 14.3%) across public models (unwrap-v2, evaluated December 2026). The public leaderboard carries Ned Kelly 100M.

| Model | Parameters | Accuracy | Items | Note |
|---|---|---|---|---|
| OLMo-1B (base) | 1.18B | 50.7% | 600 | Public baseline · 11.4× larger than 100M |
| Phi-2 (base) | 2.70B | 44.3% | 600 | Public baseline · 26.2× larger than 100M |
| SmolLM2-360M-Instruct | 360M | 30.5% | 600 | Public baseline · 3.5× larger than 100M |
| Falcon3-1B-Instruct | 1.00B | 26.5% | 600 | Public baseline · 9.7× larger than 100M |
| Qwen2.5-0.5B-Instruct | 500M | 24.7% | 600 | Public baseline · 4.8× larger than 100M |
| Qwen3.5-0.8B-Instruct | 800M | 23.2% | 600 | Public baseline · 7.8× larger than 100M |

## 3. The Factory: Build, Fine-Tune & Sandbox Sovereign Models (100M–7B)

The Factory (/factory) is Nothing Up's unified model shipyard. Anyone — a student, startup, researcher, or community group — can train locally for $0 on Apple Silicon (MLX) or NVIDIA CUDA, run hard-capped Cloud GPU experiments, pretrain sovereign models continuously from 100M to 7B parameters, fine-tune Nothing Up or open Hugging Face models (including vision and audio), and deploy verified inference packages inside mandatory NVIDIA OpenShell sandboxes — all sealed with a signed Model Passport.

*Current status: all six Factory surfaces are live at /factory today — Run locally, Experiments, Train from scratch (100M–7B), Fine-tune (text & multimodal), Inference (NVIDIA OpenShell), and Pipelines — backed by the same Apache-2.0 Engine API across Web, Tauri v2 Desktop, and the SSH Terminal UI (curl -fsSL https://nothingup.org/install.sh | sh).*

- **01. Run locally for $0 or launch capped GPU bake-offs** — Start on your own Mac (MLX), Windows/Linux GPU (CUDA), or SSH server with nothingup-tui at $0 (/factory), or launch $4–$25 hard-capped multi-arm Cloud GPU bake-offs (Screen first, in /factory/scratch) to test hull, tokeniser, data-mix, or LR arms before committing to a full run.
- **02. Mix the 5 Library wings or build custom Pipelines** — Select and weight sources across Nothing Up's five audited Library wings (25 rooms: English, Knowledge, Skills, Conversation, and Character) — every title carrying its source, licence, and SHA-256 hash — or ingest your own datasets, zip/media uploads, and Azure Blob storage via visual or declarative pipeline.yaml connectors (/factory/pipelines).
- **03. Train from scratch (100M–7B) or fine-tune open models** — Use Simple or Advanced mode (/factory/scratch) to size any model from 100M to 7B with our default 4:1 Gated DeltaNet + Global NoPE hybrid (or Mamba-2 / Transformer / MoE), tool-calling and reasoning toggles, and six control token standards (Qwen 3, ChatML, Harmony, Llama 3, Gemma, DeepSeek) — or fine-tune Nothing Up bases and open Hugging Face text, vision, and audio models (/factory/finetune).
- **04. Verify Passports & deploy in NVIDIA OpenShell sandboxes** — Every run inherits training-time manifest admission gates, Australian safety evaluations, and a signed Model Passport. Official inference packages (/factory/inference) deploy inside mandatory NVIDIA OpenShell deny-by-default sandboxes with read-only weight mounts and zero raw secrets in the runtime.

### Apache-2.0 tools · Rights-respecting open commercialisation

The Factory UI, Engine, Desktop app, TUI, and verification harnesses are licensed under Apache-2.0 — free to use, modify, and build commercial products with. Under Board Policy 4 (Rights-Respecting Model Commercialisation), any startup, researcher, or organisation may freely commercialise a model trained with Nothing Up's Factory tools provided every dataset shelf in its Corpus Manifest carries commercially cleared rights (e.g. CC0, CC BY, public domain, or Nothing Up's commercial-clean Base B shelves). Where a run trains on research-only or non-commercial Library shelves (e.g. CC BY-NC / CC BY-NC-SA), or commercially redistributes Nothing Up's CC BY-NC corpus or ships, those upstream restrictions are recorded visibly on the Model Passport and require prior written approval from the charity (/licensing).

| | |
|---|---|
| **Parameter range** | Continuous 100M–7B scratch planner, plus fine-tuning over Nothing Up bases and open Hugging Face models (including multimodal vision/audio) |
| **Six live surfaces** | Run locally (/factory) · Scratch, with Screen first bake-offs (/factory/scratch) · Fine-tune (/factory/finetune) · Inference (/factory/inference) · Models (/factory/models) · Pipelines (/factory/pipelines) |
| **Clients & install** | Web (nothingup.org/factory), Tauri v2 Desktop (macOS MLX / Windows & Linux CUDA), and SSH TUI (nothingup-tui) sharing one OpenAPI engine contract |
| **Library wings** | Five audited wings, 25 rooms: English, Knowledge, Skills, Conversation, and Character (/library) |
| **Default architecture** | 4:1 Gated DeltaNet (neg-eigval β ∈ [0, 2]) + Global NoPE (hd=128, softplus gate, value residual, AdamW+Muon); also supports Mamba-2, pure Transformer, and multimodal projectors |
| **Safety & inference** | Training-time manifest admission gate, Australian safety evaluations, signed Model Passports, and mandatory NVIDIA OpenShell sandboxing |
| **Commercialisation** | Apache-2.0 tools; free commercialisation for models trained on commercially cleared shelves; upstream NC shelves and CC BY-NC corpus/ships require written agreement (/licensing) |
| **Startup & Uni grants** | Cohort 1 offers A$500/mo in sovereign GPU credits at 0% equity + 45-minute zero-install university labs (/universities) |

## 4. Sovereign Australia (Masaq's Reach) & Journalist Insights

Masaq's Reach — Sovereign Australia is a single-faction strategy game playable directly in your browser at /play/masaq-risk. Play the full 18-round campaign (November 2026 to December 2027) as Australia across 70 charted nations against global hyperscaler and geopolitical pressures, or jump straight into three focused training scenarios covering Australia's clean-grid buildout, critical minerals trade leverage, and onshore sovereign AI law.

In addition to the 18-round full campaign, Sovereign Australia includes three guided scenarios: (1) Own the Megawatts (5-year 2027–2031 grid buildout with Waratah BESS, Snowy 2.0, Superannuation Co-Invest & Scope 2 DC Mandate), (2) Stop Digging & Shipping (bilateral mineral-for-silicon swaps and CPTPP Ch.14 / US–AU Compact renegotiation), and (3) Pass the Law & Run Practical Models Onshore.

**For journalists (/press/insights):** Journalists covering Australian energy, data centres, or AI policy can generate story referral links (?ref=), copy an <iframe> article embed, and view MEAA-ethics-safe, zero-PII electorate-level reader simulation metrics at /press/insights.

### Grounding in Australian figures

| | |
|---|---|
| **Starting compute** | 1.6 GW nominal data centres (~85% US hyperscaler dependency); 0.05 GW truly sovereign compute |
| **Starting energy mix** | 38% clean grid (43% coal, 20% solar, 16% gas, 14% wind, 4% hydro, 2% oil, 1% biomass) |
| **Silicon position** | Critical minerals & inputs (lithium, rare earths, silica, copper) — zero domestic EUV or leading-edge fabs |
| **Opening capital** | A$15.0B deployable sovereign envelope (+A$2.2B/round), grounded in FY2025–27 Treasury & NRF figures (A$5.0B uncommitted seed in the 5-year Own the Megawatts scenario) |
| **Diplomatic tables** | 8 forums: APEC, Commonwealth, G20, CPTPP, RCEP, Five Eyes, AUKUS, and the Quad |

### How to play

- **01. Issue 3 strategic orders each round** — Each of the 18 campaign rounds gives you 3 actions before ending the turn and facing the world-pressure response (or play the 3 guided 3–5 round training scenarios).
- **02. Close the 5 silicon & research supply links** — Negotiate bilateral deals across equipment, fabs, packaging, open research, and subsea cables using Australia's critical minerals leverage and treaty renegotiations.
- **03. Build clean energy before sovereign data centres** — Commission firm clean projects (Pilbara solar, SA solar-battery, Bass wind, Snowy & Tasmanian hydro, HVDC interconnect) and pass Scope 2 / Superannuation co-investment reforms so every sovereign data centre is backed by domestic clean megawatts.
- **04. Train sovereign models onshore with consent** — Advance through the sovereign model rungs — starting with Ned Kelly 100M, the Working Fleet, and First Nations models — while maintaining ≥80% consent integrity.

**Victory (Sovereign Sufficiency)**

- ≥ 1.0 GW of Australian-owned sovereign data centres online.
- ≥ 75% clean domestic grid with zero unallocated clean-megawatt deficit.
- Model Rungs 1–3 trained and deployed onshore with ≥ 80% consent integrity.
- US hyperscaler dependency reduced from 85% down to ≤ 20%.

**Defeat conditions**

- Digital Vassalage — US hyperscaler dependency hits 100%.
- Grid Blackout — grid stability drops to 0%.
- Calendar Expired — Round 18 ends before Sovereign Sufficiency is reached.

Every match is deterministic and replayable offline: every world-pressure turn is logged explicitly in the match record so any game can be verified and replayed.

## Links

- Press pack hub: /press — four dossiers, markdown download, and journalist tools
- The Charter: /purpose — full charter in five articles
- Licensing: /licensing — Apache-2.0 code & corpus/model licensing terms
- Live Leaderboard & Records: /leaderboard — every model we test, and the MCP tool-calling record
- Try Ned Kelly 100M live in your browser: /try — 64.8 MB offline WebGPU playground with 8 open MCP servers and Red-Team Challenge
- Ned Kelly 100M MCP test bench: /settings/mcp/test — inspect schemas, mark runs right/wrong, and export training JSONL
- The Factory: /factory — six live surfaces across Web, Desktop (MLX/CUDA), and SSH TUI
- The Library: /library — five audited wings, 25 rooms, every source and licence recorded
- Cohort 1 & Universities: /universities — A$500/mo sovereign GPU credits (0% equity) & 13 AU university hubs
- Compute Partners: /partners/compute — Slurm Mode A/B scavenger partitions, SSH GPU pools & Efficiency Registry
- Sovereign Australia: /play/masaq-risk — play Sovereign Australia in your browser
- Press & Story Insights: /press/insights — journalist ?ref= story links, article embeds & zero-PII electorate insights
- The Press Desk: /press/desk — media outlets by country
- Media contact: mailto:justin@nothingup.org — direct media enquiries to Justin

## About

Nothing Up is being established as an Australian company limited by guarantee for charitable purposes. It builds small, verifiable language models trained on Australian safety standards, publishes every corpus manifest, receipt and evaluation openly, and ships an Apache-2.0 Factory across Web, Desktop and Terminal so anyone can train, fine-tune and sandbox sovereign models from 100M to 7B parameters.
