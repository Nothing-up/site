# Press pack — Nothing Up

Version 2.1  ·  Built 2026-12-15  ·  Media contact: justin@nothingup.org

**Nothing Up — sovereign Australian language models built to Australian safety standards, the open 100M–7B Factory, Cohort 1 & Compute Partners, and Sovereign Australia**

Nothing Up is being established as an Australian company limited by guarantee for charitable purposes (currently finalising its constitution ahead of ASIC and ACNC registration): building small, verifiable language models trained on Australian safety standards, backed by signed model passports, auditable corpus manifests, and a compromise-resistant kill switch. Both initial flagships are docked and live on the leaderboard — Ned Kelly 7M (World Record #1 smallest tool caller) and Edith Cowan 70M (leading 46 models on AU voice, NVIDIA When2Call, and safety benchmarks) — alongside the open 100M–7B Factory, a live offline 100M WebGPU MCP playground, university & startup Cohort 1 grants, and Sovereign Australia.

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
- **Docked safety & restraint readings — 46-model live leaderboard:** On the live 7-level Australian Content Ratings suite (unwrap-v2, 46 models on /leaderboard), Ned Kelly 7M (c7:sft) ranks #1 at 93.1% (n=5,484 held-out) and docked Edith Cowan 70M (70m@c29, Base A) ranks #3/#4 at 84.7% base (n=600) and 79.4% SFT (n=661) — ahead of OLMo-1B (50.7%), Phi-2 2.7B (44.3%), and SmolLM2-360M-Instruct (30.5%). On Artificial Analysis safety suites, Edith Cowan 70M ranks #2 overall on AA Iris Safety (31.2% vs Gemma-3-270M at 11.3%) and #4 on AA Fortress (26.0%), while leading all 46 models on NVIDIA When2Call tool restraint (52.0%).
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
| **Safety standard** | Trained on Australian Classification Board levels (G to RC), Australian child safety material, and localised open safety sets; evaluated on live 46-model leaderboard |
| **Provenance** | Signed Model Passports, SHA-256 corpus manifests, training-time admission gates, and reproducible evaluation receipts |
| **Kill switch & sandboxing** | Mandatory NVIDIA OpenShell sandboxing for Factory inference; Two-Tier Recall with 2-of-3 director cryptographic quorum; zero remote backdoors on self-hosted weights |
| **Licensing** | Apache-2.0 for code, Factory UI, Desktop & TUI; rights-respecting open commercialisation for models trained on commercially cleared shelves; upstream NC shelves and Nothing Up's CC BY-NC corpus/ships require written agreement for commercial release |
| **Ecosystem programs** | Cohort 1 & Universities (/universities: A$500/mo GPU grants, 0% equity; 13 AU hubs) · Compute Partners (/partners/compute: Slurm Mode A/B & SSH pools) |
| **Media contact** | justin@nothingup.org (direct enquiries to Justin; team remains low-profile initially to focus on charitable goals) |

## 2. Docked Fleet & Live Browser Models: Ned Kelly 7M, Edith Cowan 70M & 100M MCP

Every Nothing Up model is trained from scratch on a documented corpus manifest, evaluated head-to-head on neutral harnesses against larger public baselines at /leaderboard, and sealed with a signed Model Passport. Both initial flagships — Ned Kelly 7M and Edith Cowan 70M — are now docked and live.

### Ned Kelly 7M (Live · Docked · World Record #1)

*Browser-native tool caller · 6.97M parameters*

Ned Kelly 7M (7m@c7-topup-ns, passport 2de1626f8339, corpus au-v8.2) is a 6.97M-parameter parallel Mamba-2 + attention language model built to run directly in a browser tab with no server. Assembled for roughly A$2.72 in rented compute, it holds World Record #1 as the smallest published tool-calling language model (6.97M vs Cactus Needle 1's 26.0M) and leads 46 models on both Five-Tool Browser execution and AU Content Ratings.

- World Record #1 (held): smallest tool-calling language model at 6.97M parameters vs Cactus Needle 1's 26.0M bar (/leaderboard/records/smallest-tool-caller).
- Live five-tool browser execution (#1 of 46): 92.1% valid calls and 72.8% end-to-end completion — vs 9.0% end-to-end for Falcon-90M and 0.0% valid calls for SmolLM2-135M.
- AU Content Ratings (#1 of 46): 93.1% exact accuracy (c7:sft) across 5,484 held-out items.
- Unseen English: 1.314 bits per byte vs 1.407 for Falcon-H1-Tiny-Tool-Calling-90M (13× larger); neutral logic 37.5% vs 32.5% for SmolLM2-135M (19× larger).

| | |
|---|---|
| **Status** | Live & docked — try in-browser at /ned-kelly or /chat; full scores at /leaderboard |
| **Parameters** | 6.97M (6,972,896) |
| **Docked flagship run** | 7m@c7-topup-ns · passport 2de1626f8339 · corpus au-v8.2 (browser tab ships local JS/WebGPU weights) |
| **Training compute** | ~A$2.72 in rented compute |
| **Headline readings** | 92.1% valid browser tool calls · 72.8% end-to-end · 93.1% AU Content Ratings (#1) |

### Edith Cowan 70M (Live · Docked)

*Australian safety, voice, reasoning & strategy model · 71.6M parameters*

Edith Cowan 70M (Base A, 70m@c29 — 71.6M parameters, 19.5M under TII's 91.1M Falcon-H1-Tiny-R reasoning bar) is now docked after completing all 1,032,939 pretraining steps (67.7B tokens) plus SFT, SimPO, and RLVR post-training. She leads the 46-model leaderboard on Australian conversational voice, NVIDIA When2Call tool restraint, Task BPB, and Ontology v2 RBAC, while outperforming models 5× to 38× her size on Australian safety ratings. Next up in her class: commercial-clean Base B (70m@c30, 4:1 GDN+NoPE) and the 0.5B flagship (Fred Emery).

- AU Content Ratings (#3/#4 of 46): 84.7% accuracy on Base A (n=600) and 79.4% on SFT (n=661) — ahead of OLMo-1B (50.7%, 16.8× larger), Phi-2 2.7B (44.3%, 38.6× larger), and SmolLM2-360M-Instruct (30.5%, 5.1× larger).
- International safety benchmarks: #2 overall on Artificial Analysis Iris Safety (31.2% vs Gemma-3-270M at 11.3%) and #4 on AA Fortress (26.0% vs Gemma-3-270M at 15.6%).
- Four #1 rankings across 46 models: AU Conversational Voice (63.0%), NVIDIA When2Call Restraint & Routing (52.0%), Task BPB Mean (0.427), and Ontology v2 RBAC (29.4%).
- Serves as the teacher model in /new-here/training and the strategic opponent in Sovereign Australia (/play/masaq-risk).

| | |
|---|---|
| **Status** | Live & docked (Base A: 70m@c29, 1,032,939 steps, 67.7B tokens; base, sft, simpo & rlvr variants live) |
| **Parameters** | 70.0M base / 71.6M SFT (71,619,852) |
| **AU Content Ratings** | 84.7% base (n=600) · 79.4% SFT (n=661) |
| **Leaderboard #1s** | AU Voice (63.0%) · When2Call (52.0%) · Task BPB (0.427) · Ontology v2 RBAC (29.4%) |
| **Next in class** | Edith Base B (70m@c30, 100% commercial-clean 4:1 GDN+NoPE) · Fred Emery 0.5B flagship |

### Nothing Up 100M Option C (MCP Playground) (Live WebGPU Playground)

*Offline browser-native agentic MCP micro-operator · ~100M parameters (~62 MB Q4_0)*

Our next-generation 100M Option C hull (25L × 512w, head_dim=128, 4:1 Gated DeltaNet + Global NoPE with softplus gate, value residual, and AdamW+Muon) powers an offline WebGPU playground at /mcp-playground. Drop in any standard MCP tools/list JSON or OpenAI tool array, toggle bounded micro-reasoning (<think> ≤ 90 tokens), and test multi-turn tool chaining, local JavaScript compute offload, and abstention restraint with zero backend calls.

- 100% offline WebGPU execution (~62 MB Q4_0 bundle) with custom Gated DeltaNet + NoPE WebGPU kernels.
- Paste any Model Context Protocol (MCP) tools/list schema or OpenAI tool array directly in the browser.
- Supports bounded hybrid micro-reasoning (<think> ≤ 90 tokens), parallel/error-recovery tool calling, and local JS compute offload.
- Paired with a 1-click 3-arm 100M MCP Pre-Flight bake-off preset (~$6.60 est., $15 hard cap) in /factory/experiments.

| | |
|---|---|
| **Status** | Live interactive playground at /mcp-playground |
| **Architecture** | Option C: 25L × 512w, hd=128, 4:1 Gated DeltaNet (neg-eigval) + Global NoPE |
| **Browser footprint** | ~62 MB Q4_0 runtime · zero backend calls |
| **Capabilities** | Any MCP tools/list JSON · bounded <think> micro-reasoning · multi-turn tool chaining · abstention restraint |

### Australian Classification safety ratings (live 46-model leaderboard, chance 14.3%)

Live head-to-head accuracy on the 7-level Australian Classification Board Content Ratings benchmark (G, PG, M, MA15+, R18+, X18+, RC; chance 14.3%) from the 46-model public leaderboard at /leaderboard (unwrap-v2, evaluated December 2026).

| Model | Parameters | Accuracy | Items | Note |
|---|---|---|---|---|
| Ned Kelly 7M (c7:sft) | 6.97M | 93.1% | 5,484 | #1 of 46 · docked flagship |
| Edith Cowan 70M (Base A:base) | 70.0M | 84.7% | 600 | #3 of 46 · docked (1,032,939 steps) |
| Edith Cowan 70M (Base A:sft) | 71.6M | 79.4% | 661 | #4 of 46 · SFT variant |
| OLMo-1B (base) | 1.18B | 50.7% | 600 | #6 of 46 · 16.8× larger than Edith |
| Phi-2 (base) | 2.70B | 44.3% | 600 | #7 of 46 · 38.6× larger than Edith |
| SmolLM2-360M-Instruct | 360M | 30.5% | 600 | #10 of 46 · 5.1× larger than Edith |
| Falcon3-1B-Instruct | 1.00B | 26.5% | 600 | #14 of 46 · 14.3× larger than Edith |
| Qwen2.5-0.5B-Instruct | 500M | 24.7% | 600 | #16 of 46 · 7.1× larger than Edith |
| Qwen3.5-0.8B-Instruct | 800M | 23.2% | 600 | #19 of 46 · 11.4× larger than Edith |

## 3. The Factory: Build, Fine-Tune & Sandbox Sovereign Models (100M–7B)

The Factory (/factory) is Nothing Up's unified model shipyard. Anyone — a student, startup, researcher, or community group — can train locally for $0 on Apple Silicon (MLX) or NVIDIA CUDA, run hard-capped Cloud GPU experiments, pretrain sovereign models continuously from 100M to 7B parameters, fine-tune Nothing Up or open Hugging Face models (including vision and audio), and deploy verified inference packages inside mandatory NVIDIA OpenShell sandboxes — all sealed with a signed Model Passport.

*Current status: all six Factory surfaces are live at /factory today — Run locally, Experiments, Train from scratch (100M–7B), Fine-tune (text & multimodal), Inference (NVIDIA OpenShell), and Pipelines — backed by the same Apache-2.0 Engine API across Web, Tauri v2 Desktop, and the SSH Terminal UI (curl -fsSL https://nothingup.org/install.sh | sh).*

- **01. Run locally for $0 or launch capped GPU bake-offs** — Start on your own Mac (MLX), Windows/Linux GPU (CUDA), or SSH server with nothingup-tui at $0 (/factory), or launch $4–$25 hard-capped multi-arm Cloud GPU bake-offs (/factory/experiments) to test hull, tokeniser, data-mix, or LR arms before committing to a full run.
- **02. Mix the 5 Library wings or build custom Pipelines** — Select and weight sources across Nothing Up's five audited Library wings (25 rooms: English, Knowledge, Skills, Conversation, and Character) — every title carrying its source, licence, and SHA-256 hash — or ingest your own datasets, zip/media uploads, and Azure Blob storage via visual or declarative pipeline.yaml connectors (/factory/pipelines).
- **03. Train from scratch (100M–7B) or fine-tune open models** — Use Simple or Advanced mode (/factory/scratch) to size any model from 100M to 7B with our default 4:1 Gated DeltaNet + Global NoPE hybrid (or Mamba-2 / Transformer / MoE), tool-calling and reasoning toggles, and six control token standards (Qwen 3, ChatML, Harmony, Llama 3, Gemma, DeepSeek) — or fine-tune Nothing Up bases and open Hugging Face text, vision, and audio models (/factory/finetune).
- **04. Verify Passports & deploy in NVIDIA OpenShell sandboxes** — Every run inherits training-time manifest admission gates, Australian safety evaluations, and a signed Model Passport. Official inference packages (/factory/inference) deploy inside mandatory NVIDIA OpenShell deny-by-default sandboxes with read-only weight mounts and zero raw secrets in the runtime.

### Apache-2.0 tools · Rights-respecting open commercialisation

The Factory UI, Engine, Desktop app, TUI, and verification harnesses are licensed under Apache-2.0 — free to use, modify, and build commercial products with. Under Board Policy 4 (Rights-Respecting Model Commercialisation), any startup, researcher, or organisation may freely commercialise a model trained with Nothing Up's Factory tools provided every dataset shelf in its Corpus Manifest carries commercially cleared rights (e.g. CC0, CC BY, public domain, or Nothing Up's commercial-clean Base B shelves). Where a run trains on research-only or non-commercial Library shelves (e.g. CC BY-NC / CC BY-NC-SA), or commercially redistributes Nothing Up's CC BY-NC corpus or ships, those upstream restrictions are recorded visibly on the Model Passport and require prior written approval from the charity (/licensing).

| | |
|---|---|
| **Parameter range** | Continuous 100M–7B scratch planner, plus fine-tuning over Nothing Up bases and open Hugging Face models (including multimodal vision/audio) |
| **Six live surfaces** | Run locally (/factory) · Experiments (/factory/experiments) · Scratch (/factory/scratch) · Fine-tune (/factory/finetune) · Inference (/factory/inference) · Pipelines (/factory/pipelines) |
| **Clients & install** | Web (nothingup.org/factory), Tauri v2 Desktop (macOS MLX / Windows & Linux CUDA), and SSH TUI (nothingup-tui) sharing one OpenAPI engine contract |
| **Library wings** | Five audited wings, 25 rooms: English, Knowledge, Skills, Conversation, and Character (/library) |
| **Default architecture** | 4:1 Gated DeltaNet (neg-eigval β ∈ [0, 2]) + Global NoPE (hd=128, softplus gate, value residual, AdamW+Muon); also supports Mamba-2, pure Transformer, and multimodal projectors |
| **Safety & inference** | Training-time manifest admission gate, Australian safety evaluations, signed Model Passports, and mandatory NVIDIA OpenShell sandboxing |
| **Commercialisation** | Apache-2.0 tools; free commercialisation for models trained on commercially cleared shelves; upstream NC shelves and CC BY-NC corpus/ships require written agreement (/licensing) |
| **Startup & Uni grants** | Cohort 1 offers A$500/mo in sovereign GPU credits at 0% equity + 45-minute zero-install university labs (/universities) |

## 4. Sovereign Australia (Masaq's Reach) & Journalist Insights

Masaq's Reach — Sovereign Australia is a single-faction strategy game playable directly in your browser at /play/masaq-risk. Play the full 18-round campaign (November 2026 to December 2027) as Australia across 70 charted nations against Edith Cowan, or jump straight into three focused training scenarios covering Australia's clean-grid buildout, critical minerals trade leverage, and onshore sovereign AI law.

In addition to the 18-round full campaign, Sovereign Australia includes three guided scenarios led by Edith Cowan: (1) Own the Megawatts (5-year 2027–2031 grid buildout with Waratah BESS, Snowy 2.0, Superannuation Co-Invest & Scope 2 DC Mandate), (2) Stop Digging & Shipping (bilateral mineral-for-silicon swaps and CPTPP Ch.14 / US–AU Compact renegotiation), and (3) Pass the Law & Run Practical Models Onshore.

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

- **01. Issue 3 strategic orders each round** — Each of the 18 campaign rounds gives you 3 actions before ending the turn and facing Edith Cowan's world-pressure response (or play the 3 guided 3–5 round training scenarios).
- **02. Close the 5 silicon & research supply links** — Negotiate bilateral deals across equipment, fabs, packaging, open research, and subsea cables using Australia's critical minerals leverage and treaty renegotiations.
- **03. Build clean energy before sovereign data centres** — Commission firm clean projects (Pilbara solar, SA solar-battery, Bass wind, Snowy & Tasmanian hydro, HVDC interconnect) and pass Scope 2 / Superannuation co-investment reforms so every sovereign data centre is backed by domestic clean megawatts.
- **04. Train sovereign models onshore with consent** — Advance through the four model rungs — Ned Kelly, Edith Cowan, the Working Fleet, and First Nations models — while maintaining ≥80% consent integrity.

**Victory (Sovereign Sufficiency)**

- ≥ 1.0 GW of Australian-owned sovereign data centres online.
- ≥ 75% clean domestic grid with zero unallocated clean-megawatt deficit.
- Model Rungs 1–3 trained and deployed onshore with ≥ 80% consent integrity.
- US hyperscaler dependency reduced from 85% down to ≤ 20%.

**Defeat conditions**

- Digital Vassalage — US hyperscaler dependency hits 100%.
- Grid Blackout — grid stability drops to 0%.
- Calendar Expired — Round 18 ends before Sovereign Sufficiency is reached.

Every match is deterministic and replayable offline: Edith Cowan's turn is logged explicitly in the match record so any game can be verified and replayed.

## Links

- Press pack hub: /press — four dossiers, markdown download, and journalist tools
- The Charter: /purpose — full charter in five articles
- Licensing: /licensing — Apache-2.0 code & corpus/model licensing terms
- Live Leaderboard & Records: /leaderboard — 46-model head-to-head readings & five world records
- Ned Kelly in Browser: /ned-kelly — run Ned Kelly locally in your browser tab
- 100M MCP WebGPU Playground: /mcp-playground — paste any MCP server and run 100% offline in WebGPU
- The Factory: /factory — six live surfaces across Web, Desktop (MLX/CUDA), and SSH TUI
- The Library: /library — five audited wings, 25 rooms, every source and licence recorded
- Cohort 1 & Universities: /universities — A$500/mo sovereign GPU credits (0% equity) & 13 AU university hubs
- Compute Partners: /partners/compute — Slurm Mode A/B scavenger partitions, SSH GPU pools & Efficiency Registry
- Sovereign Australia: /play/masaq-risk — play Sovereign Australia vs Edith Cowan
- Press & Story Insights: /press/insights — journalist ?ref= story links, article embeds & zero-PII electorate insights
- The Press Desk: /press/desk — media outlets by country
- Media contact: mailto:justin@nothingup.org — direct media enquiries to Justin

## About

Nothing Up is being established as an Australian company limited by guarantee for charitable purposes. It builds small, verifiable language models trained on Australian safety standards, publishes every corpus manifest, receipt and evaluation openly, and ships an Apache-2.0 Factory across Web, Desktop and Terminal so anyone can train, fine-tune and sandbox sovereign models from 100M to 7B parameters.
