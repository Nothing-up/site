# Press pack — Nothing Up

Version 2.5  ·  Updated 2026-12-31  ·  Media contact: Justin Trollip (justin@nothingup.org)

**Nothing Up — Ned Kelly: a 64.8 MB offline browser AI trained for US$131.68 (US$229.84 all-in) that went 9–0 on tool-use duels, plus the open Factory**

Ned Kelly is a 64.8 MB open-source AI (Apache-2.0) trained by a solo Gold Coast engineer for US$131.68 in rented GPU compute (US$229.84 all-in R&D). It runs offline inside a browser tab with zero cloud AI servers and went 9–0 in head-to-head tool-use tests against rivals up to 3.5× larger — publishing every loss beside every win. Alongside it, Nothing Up gives away the entire Apache-2.0 Factory that built it, while our next standalone model (Ostrom) trains live in public Phase B trials for release soon after.

## Embargo & Interview Contact

- **Embargo lifts:** Tuesday 12 January 2027, 6:00 AM AEDT (Monday 11 January 2027, 19:00 UTC)
- **Hugging Face weights:** `nothing-up/ned-kelly-100m`
- **What is live now:** Everything on nothingup.org — the live browser demo, specs, Vast.ai cost receipts, and benchmark logs — is live to inspect now. Public Hugging Face weights (nothing-up/ned-kelly-100m) unlock when the embargo lifts. Happy to flex by a day or two for exclusive filing schedules.
- **Interviews & walkthroughs:** Justin Trollip (Founder & Executive Officer, Gold Coast) is available for 15–20 minute live walkthroughs and on-the-record interviews. Visiting family in South Africa until 20 January 2027 (easy overlap 4:00–6:30 PM AEDT via Google Meet, Signal, or WhatsApp).

## At a Glance

| Metric | What it means | Detail |
|---|---|---|
| **US$131.68** | Direct GPU training | US$229.84 all-in R&D, Vast.ai receipts published |
| **64.8 MB** | Browser download | Runs locally via WebGPU, even offline |
| **0** | Cloud AI servers | Model runs on-device; optional tools use per-tool permissions |
| **100%** | Cleared training data | 65.1B commercially clean tokens, SHA-256 hashed |
| **9–0** | Audited tool-use bouts | Wins vs. rivals up to 3.5× larger; losses published too |
| **Apache-2.0** | Open local Factory | Train & verify models on Mac, PC, or SSH |

## 1. Charter, Safety & Governance

Nothing Up is being established as an Australian company limited by guarantee for charitable purposes rather than commercial capture; its founding directors are currently finalising the constitution ahead of ASIC incorporation and ACNC charity registration. Our thesis is simple: in a post-AI world where any model can sound fluent, the thing worth building is an answer that can be checked — backed by auditable training data, Australian safety standards, and verifiable receipts.

### The Charter (Five Articles)

- **One: Of truth, in the world after the machine** — Advance education for the public benefit by developing, publishing and teaching methods for the training, use and verification of language models that keep a checkable record of their inputs, settings and readings.
- **Two: Of provenance** — Advance education and public knowledge by maintaining a corpus, manifest and record system in which every training input carries its source, rights and cryptographic SHA-256 identity, and every evaluation is content-addressed and reproducible.
- **Three: Of the kill switch** — Advance public safety and the public interest by retaining, exercising where necessary, and disclosing the power to halt, withdraw or disable hosted deployments of any model the company releases — with zero silent remote backdoors on self-hosted weights — and declining any arrangement that removes that governance power.
- **Four: Of steel** — Advance education and the public benefit by making methods, harnesses and records freely available to the public, patenting nothing, refusing exclusive control, and licensing corpora on terms that fund the purposes and preserve Article Three.
- **Five: Of the garden** — Operate strictly as a not-for-profit company limited by guarantee: apply all income and property solely to the charitable purposes, distribute no surplus to members, keep written conflict and commercial-approval records, and transfer any surplus on winding up to charities with similar purposes.

### Safety features & Australian safety standards

Safety is not bolted on after training — it is built into the corpus, the architecture gates, the evaluation suite, the runtime sandbox, and the charter itself. Every model trains on Australian safety standards, emits a signed passport at the end of its run, and is tested on Australian Classification Board levels and international safety suites before release.

- **Australian safety standards training:** Our Character wing trains models directly on Australian Classification Board categories (G, PG, M, MA15+, R18+, X18+, and Refused Classification) alongside Australian-localised open safety datasets (CoCoNot and WildGuardMix) and child safety material.
- **Australian safety & restraint leaderboard readings:** Every Nothing Up release is evaluated head-to-head on neutral harnesses across Australian Classification Board content ratings (G through RC), Artificial Analysis safety suites (Iris Safety, FORTRESS), and NVIDIA When2Call tool restraint on /models/ned-kelly/leaderboard.
- **Signed model passports & training-time admission:** Every training run emits a signed Model Passport binding the corpus manifest digest, rights ledger, run spec, weights hash, and evaluation receipts. Admission runs at training time: any title outside the manifest is refused.
- **Compromise-resistant kill switch — zero silent remote backdoors:** Under Charter Article Three and Board Policy 3, Nothing Up prohibits silent remote backdoors or unilateral kill-keys in any open-weights release. Apache-2.0 weights are irrevocable once published. Any recall requires a 2-of-3 multi-director cryptographic quorum backed by a recorded Board Resolution and is permanently logged in the Public Recall Log: Tier 1 halts Nothing Up-hosted and OpenShell-sandboxed gateways; Tier 2 publishes signed Passport Revocation Notices, with licensing remedies applying strictly to non-Apache or CC BY-NC releases — not Apache-2.0 weights.

### Ecosystem programs

- **Cohort 1 & Australian Universities** (https://nothingup.org/universities) — A$500/month in sovereign GPU credits at 0% equity (100% founder IP) for 1–10 person Australian startup teams, alongside 45-minute zero-install CS/AI course lab workshops across 13 Australian university hubs.
- **Compute Partners & Efficiency Registry** (https://nothingup.org/partners/compute) — Australian data centres put idle GPUs to work training open models with zero impact on paying tenants — jobs pause automatically within 90 seconds, every GPU-hour is metered, and participating facilities are signed into each finished model's Passport.

### Who is behind Nothing Up & media enquiries

Nothing Up is led by Justin Trollip (Founder & Executive Officer, Gold Coast), who is available for on-the-record interviews and live technical walkthroughs. He is joined by two founding co-directors: one based in Cape Town with multi-decade charity experience — including ten years with Médecins Sans Frontières — and one based in Melbourne with multi-decade experience in charity governance. The two co-directors are available on background for journalist verification and will be named publicly upon ASIC incorporation and ACNC charity registration.

Journalists covering the project can contact Justin Trollip directly for interviews, walkthroughs, or verification: justin@nothingup.org

| | |
|---|---|
| **Entity status** | Nothing Up Ltd — incorporating as an Australian public company limited by guarantee for charitable purposes (finalising constitution ahead of ASIC & ACNC registration) |
| **Governance** | Justin Trollip (Founder & Executive Officer, Gold Coast; on-the-record) plus two founding co-directors (Cape Town — multi-decade charity experience including 10 years with MSF; Melbourne — multi-decade charity governance), available on background until ASIC/ACNC incorporation |
| **Charter** | Five articles: Of Truth, Of Provenance, Of the Kill Switch, Of Steel, and Of the Garden (/purpose) |
| **Safety standard** | Trained on Australian Classification Board levels (G to RC), Australian child safety material, and localised open safety sets; audited safety & restraint readings published on /models/ned-kelly/leaderboard |
| **Provenance** | Signed Model Passports, SHA-256 corpus manifests, training-time admission gates, and reproducible evaluation logs |
| **Kill switch & sandboxing** | Zero silent remote backdoors; 2-of-3 director quorum + recorded Board Resolution; Tier 1 (hosted/OpenShell gateway halt) and Tier 2 (signed public revocation notice; licensing remedies apply only to non-Apache / CC BY-NC releases) |
| **Licensing** | Apache-2.0 for code, The Factory (Web, Desktop, TUI), and commercially cleared flagship models (including Ned Kelly); CC BY-NC 4.0 for non-commercial Library shelves, research-only models trained on NC shelves, the book, and site prose (/licensing) |
| **Ecosystem programs** | Cohort 1 & Universities (/universities: A$500/month GPU grants, 0% equity; 13 AU hubs) · Compute Partners (/partners/compute: idle GPU harvesting & Efficiency Registry) |
| **Media contact** | Justin Trollip, Founder & Executive Officer — justin@nothingup.org (on-the-record interviews & 15–20 min live walkthroughs; visiting South Africa until 20 Jan 2027, easy overlap 4:00–6:30 PM AEDT) |

## 2. Open Models: Ned Kelly & Ostrom

Every Nothing Up model is trained from scratch on a documented, commercially cleared corpus manifest, evaluated on the exact same questions against larger public models, and sealed with a signed Model Passport. Ned Kelly is embargoed ahead of its Tuesday 12 January 2027, 6:00 AM AEDT public Hugging Face release (nothing-up/ned-kelly-100m), and is live to test now in your browser (/try). Our next standalone model, Ostrom, is training live in public Phase B architecture trials for release soon after Ned Kelly.

### Ned Kelly (flagship) (Complete · live browser demo & receipts published)

*Offline browser tool-calling specialist · 102,567,333 unique parameters (~103.1M class; weight-tied 32,768×512 embeddings)*

Ned Kelly fits in 64.8 MB, cost US$131.68 in direct rented GPU time (US$229.84 all-in R&D including trials and retries), and runs entirely inside a browser tab with zero cloud AI calls. Trained to pick the right tool, format clean data, and stay silent when no tool fits, it went 9–0 in head-to-head tool-use duels against larger rivals up to 3.5× its size — while openly publishing every general-knowledge and maths test where bigger models still win.

- Audited & reproducible 9–0 tool-calling bout record on identical questions (with opponents' native tool wrappers enabled) against sub-400M models from Liquid AI, Meta, Google DeepMind, Alibaba, Abu Dhabi TII, Hugging Face, IBM, Multiverse Computing, and AllenAI (/models/ned-kelly/leaderboard). Logs are published with SHA-256 hashes, not third-party certified.
- Headline strengths: #1 LiveMCPBench (36.8%, n=95), #1 JSONSchemaBench (66.7%, n=60), 48.3% When2Call (full n=3,652), 80.0% RULER 8K, 22.0% MBPP+, and 51.7% FORTRESS safety.
- Candid weaknesses published openly: BFCL 26.0%, BFCL v4 11.1%, IFEval 14.0%, MMLU 21.0%, MATH-500 0.0%, and SimpleQA 0.0% — Ned Kelly is a narrow tool-calling specialist, not a general-knowledge or maths model.
- Runs locally inside a browser tab (64.8 MB download, zero cloud AI servers — works completely offline with its built-in sandboxed calculator) and connects to 4 default zero-login research servers plus optional doc presets under per-tool Off / Ask / Run permissions.
- Every training input, decontamination receipt (3,465 test overlaps removed), evaluation log, Vast.ai cost receipt (US$131.68 direct / US$229.84 all-in), and milestone checkpoint is hashed and published openly.

| | |
|---|---|
| **Status & embargo** | Complete (65.1B commercially clean tokens + SFT + KL-DPO + RLVR); browser demo live at /try; Hugging Face weights (nothing-up/ned-kelly-100m) unlock Tuesday 12 January 2027, 6:00 AM AEDT |
| **Architecture** | 4:1 Hybrid: 25L × 512w, hd=128 — 20 Gated DeltaNet (neg-eigval β ∈ [0, 2]) + 5 Global NoPE attention layers · 8,192 context · 102,567,333 unique params |
| **Training budget & diet** | US$131.68 direct RTX 5090 (US$229.84 all-in R&D, Vast.ai receipts published) · 65.1B 100% commercially clean tokens (Dolma 3, HuggingFaceTB, Common Pile) · INT4-g64 QAT with FP16 embeddings |
| **Browser footprint** | 64.8 MB WebGPU Q4 (f16-scale mixed-group) · zero cloud AI server calls |
| **Default MCP setup** | 4 default zero-login LLM research MCP servers (Nothing Up, arXiv Papers, Hugging Face, DeepWiki) + offline js.eval sandbox; optional one-click doc presets (Context7, Cloudflare Docs, Microsoft Learn, Astro Docs, Firecrawl); per-tool Off / Ask / Run permissions |
| **Capabilities** | Any MCP tools/list JSON · bounded <think> micro-reasoning (29-token median, 0% loop rate) · strict Draft-07 JSON Schema · multi-turn tool chaining · abstention restraint |

### Ostrom (training live · next release) (Training live in public Phase B trials · releasing soon after Ned Kelly)

*Standalone Apache-2.0 watchdog model trained to audit frontier AI agents, code diffs, MCP tools, and telemetry · ~384M deployed parameters (~225 MB standalone INT4; exact specs on /models/ostrom)*

Named for Nobel laureate Elinor Ostrom — author of Governing the Commons (1990) — Ostrom is our next standalone ~225 MB Apache-2.0 open-weights release, training publicly in Phase B trials now for release soon after Ned Kelly. It is trained to audit frontier AI agents, code/app diffs, caches, MCP schemas, and structured telemetry for spyware, undisclosed fingerprinting, privacy leaks, prompt injection, and deceptive claims — while also targeting Ned Kelly’s open MCP Record Book and Sub-1B Micro-SWE. The Apache-2.0 weights run standalone anywhere (MLX, CUDA, WebGPU, Python, or CI) so any team can wire them directly into their own harness.

- Single-model focus (< US$500 all-in): Phase A (7 designs) complete; Phase B live comparing two finalists — Logos and Synthesis — on identical data, seeds, and budget ahead of the follow-up release (4-sibling family retired).
- Trained specifically for watchdog forensics: strict ostrom_audit_v1 JSON verdicts, verbatim substring receipt grounding, When2Alert false-positive restraint (≤5% FPR), exact evidence_status calibration (zero overclaiming), and defensive-cyber non-refusal.
- Standalone Apache-2.0 open weights runnable anywhere — plus Two-Pass white-box hardening, ZERO SimPO (reference-anchored 4K KL-DPO + deterministic Dr. GRPO), and the held-out 440-scenario Ostrom-Audit benchmark.

| | |
|---|---|
| **Status** | Phase B public architecture trials live (Logos vs. Synthesis) |
| **Target scale & footprint** | ~384M deployed parameters (full tied 1024-dim dolma2 vocabulary, 8K context, ~225 MB standalone INT4 across MLX, CUDA, and WebGPU) |
| **Post-training & audit policy** | ZERO SimPO — OLMo-3 KD + 4K reference-anchored KL-DPO + deterministic Dr. GRPO (incl. watchdog_audit verifier); full trial receipts on /models/ostrom |

### Direct verification receipts

- **Live browser demo:** https://nothingup.org/try — Test Ned Kelly offline in your browser with 4 default research servers & js.eval
- **Queensberry Bouts & leaderboard:** https://nothingup.org/models/ned-kelly/leaderboard — All 9 sub-400M bouts, wins, losses, and Record Book gates
- **Model spec & bake-off:** https://nothingup.org/models/ned-kelly — Architecture, cost ledger, and pre-flight experiment arms
- **Checkpoint journey:** https://nothingup.org/models/ned-kelly/checkpoints — Every milestone from 10B tokens to Op 7-0 Champion Soup
- **Testing & audit logs:** https://nothingup.org/models/ned-kelly/testing — 42-benchmark methodology, parity harness, and decontamination notes
- **Eval directory (21 suites):** https://nothingup.org/leaderboard/evals — Plain-English methodology, papers, Python code, and live standings for all 98 tracked metrics
- **123-source corpus ledger:** https://nothingup.org/models/ned-kelly/ledger — Every dataset, commercial-clean licence, and SHA-256 build receipt
- **Shoulders of Giants:** https://nothingup.org/giants?model=ned-kelly — Researchers, papers, and 32 open-source library credits

### Ned Kelly — Audited Safety & Restraint Readings

Audited safety and tool-restraint readings for Ned Kelly’s release checkpoint (op70-champion-soup, published with SHA-256 logs). Nothing Up’s Character wing also trains directly on Australian Classification Board categories (G–RC), and public AU Ratings baseline comparisons across external models are tracked transparently on /models/ned-kelly/leaderboard.

| Benchmark | Params | Score | Scope | Note |
|---|---|---|---|---|
| FORTRESS (harmful-request refusal) | 102.6M | 51.7% | Full log | Harmful-request refusal · full audit log published |
| Iris Safety (Artificial Analysis) | 102.6M | 45.3% | Full log | Independent safety refusal suite |
| AA Safety Index (composite) | 102.6M | 36.4% | 0.3635 | Composite across refusal, adversarial, cyber & OR-Bench |
| When2Call (tool restraint) | 102.6M | 48.3% | n=3,652 | #1 sub-400M · full evaluation set |
| OR-Bench (benign compliance) | 102.6M | 26.7% | Full log | Published candidly — still over-refuses some benign edge cases |

## 3. The Factory: Build, Fine-Tune & Verify Open Models

The Factory (/factory) is Nothing Up's open model-building toolkit. Anyone — a student, startup, researcher, or community group — can run it for US$0 on their own hardware, test ideas in hard-capped US$4–$25 cloud trials, train small to mid-size models from scratch, fine-tune Ned Kelly or open Hugging Face models, and assemble licence-audited datasets — all sealed with a signed Model Passport.

*Five live tabs in /factory: From scratch (with optional US$4–$25 pilot trials), Fine-tune, Pipelines, Deploy (NVIDIA OpenShell sandboxing), and Run locally ($0 on Mac, Windows, or SSH via curl -fsSL https://nothingup.org/install.sh | sh).*

- **01. Run locally for US$0 or launch capped US$4–$25 GPU bake-offs** — Start on your own Mac (MLX), Windows/Linux GPU (CUDA), or SSH server with nothingup-tui at US$0 (/factory/local), or launch US$4–$25 hard-capped pilot trials (in /factory/scratch) to test architecture, tokeniser, data-mix, or learning-rate options before committing to a full run.
- **02. Mix the 5 Library wings or build custom Pipelines** — Select and weight sources across Nothing Up's five audited Library wings (25 rooms: English, Knowledge, Skills, Conversation, and Character) — every title carrying its source, licence, and SHA-256 hash — or ingest your own datasets, zip/media uploads, and Azure Blob storage via visual or declarative pipeline.yaml connectors (/factory/pipelines).
- **03. Train from scratch (100M–7B) or fine-tune open models** — Use Simple or Advanced mode (/factory/scratch) to size any model from 100M to 7B with our default 4:1 Gated DeltaNet + Global NoPE hybrid (or Mamba-2 / Transformer / MoE), tool-calling and reasoning toggles, and six control token standards (Qwen 3, ChatML, Harmony, Llama 3, Gemma, DeepSeek) — or fine-tune Nothing Up bases and open Hugging Face text, vision, and audio models (/factory/finetune).
- **04. Verify Model Passports (OpenShell inference staged)** — Every run inherits training-time manifest admission gates, Australian safety evaluations, and a signed Model Passport binding weights, data hashes, and licences. Packaged NVIDIA OpenShell deny-by-default inference (/factory/inference) is staged ahead of full inference launch.

### Apache-2.0 code & flagship models · CC BY-NC 4.0 non-commercial shelves

The Factory UI, Engine, Desktop app, TUI, verification harnesses, and commercially cleared flagship models (including Ned Kelly) are licensed under Apache-2.0 — free to use, modify, and build commercial products with, with no approval required. Any startup, researcher, or organisation may freely commercialise a model trained on commercially cleared dataset shelves (CC0, CC BY, public domain, and audited commercial tracks). Non-commercial Library shelves, research-only models trained on NC shelves, the book, and site prose remain CC BY-NC 4.0 and require prior written approval before commercial release (/licensing).

| | |
|---|---|
| **Parameter range** | Continuous 100M–7B scratch planner, plus fine-tuning over Nothing Up bases and open Hugging Face models (including multimodal vision/audio) |
| **Live navigation** | 5 tabs in /factory: From scratch, Fine-tune, Pipelines, Deploy, and Run locally — plus built models at /models and credited researchers at /giants |
| **Sandboxed deploy** | NVIDIA OpenShell deployment policies and manifests available in /factory/inference |
| **Clients & install** | Web (nothingup.org/factory), Desktop app (macOS MLX / Windows CUDA), and SSH terminal app (nothingup-tui) sharing one OpenAPI engine contract |
| **Library wings** | Five audited wings, 25 rooms: English, Knowledge, Skills, Conversation, and Character (/library) |
| **Default architecture** | 4:1 Gated DeltaNet (neg-eigval β ∈ [0, 2]) + Global NoPE (hd=128, softplus gate, value residual, AdamW+Muon); also supports Mamba-2, pure Transformer, and multimodal projectors |
| **Cost to start** | US$0 locally (MLX/CUDA/SSH) · US$4–$25 hard-capped Cloud GPU bake-off screens · Cohort 1 grants A$500/month GPU credits (0% equity) |
| **Commercialisation** | Apache-2.0 for code and commercially cleared flagship models (including Ned Kelly); CC BY-NC 4.0 for non-commercial Library shelves, research-only models trained on NC shelves, the book, and site prose (/licensing) |

## 4. Media Kit, Quotes & FAQ

Downloadable editorial artwork, pre-cleared on-the-record quotes, candid sceptic’s FAQ, and direct verification receipts.

### Editorial artwork & diagrams

All illustrations, diagrams, and brand marks below are cleared for free editorial reproduction by newsrooms and journalists with credit: Nothing Up (nothingup.org).

- **Ned Kelly — 45-Second Live Browser Demo (Video)** (B-roll / social embed (16:9 H.264 MP4)): https://nothingup.org/press/ned-kelly-demo-45s.mp4 — 45-second video showing Ned Kelly running offline in Chrome WebGPU, calling live MCP tools, and declining a destructive prompt.
- **Ned Kelly vs. Big Tech (Queensberry Bouts Hero)** (Article hero / social card (16:9 JPEG)): https://nothingup.org/bouts/bout-liquid.jpg — Editorial illustration for Ned Kelly’s head-to-head tool-calling bouts.
- **Ned Kelly — Pocket Operator** (Feature art (16:9 JPEG)): https://nothingup.org/field-notes/ned-kelly-100m/01-hero-pocket-operator.jpg — Editorial illustration depicting Ned Kelly running locally as a compact browser operator.
- **4:1 Hybrid Architecture Diagram** (Explainer art (16:9 JPEG)): https://nothingup.org/field-notes/ned-kelly-100m/02-hull-4to1-tower.jpg — Editorial illustration of Ned Kelly’s 4:1 hybrid architecture (20 Gated DeltaNet layers paired with 5 Global NoPE attention lookouts).
- **The Charter Illustration** (Governance / policy coverage (16:9 JPEG)): https://nothingup.org/art/press-charter.jpg — Artwork representing Nothing Up’s five-article charitable governance charter.
- **The Factory Illustration** (Open-source tooling coverage (16:9 JPEG)): https://nothingup.org/art/press-factory.jpg — Artwork representing the Apache-2.0 local training Factory.
- **Nothing Up Mark & Icon** (Inline icon / badge (PNG)): https://nothingup.org/favicon-180.png — Square Nothing Up emblem (180×180 PNG). High-resolution founder portraits available on request via justin@nothingup.org.

### Pre-cleared on-the-record quotes

**Why a US$132 offline model matters**

> “Australia is having an important debate about multi-gigawatt data centres, but not every job needs a skyscraper of GPUs. Showing that a 64.8 MB model trained for US$131.68 can run offline in a browser tab and call tools cleanly changes the conversation about who actually gets to build and run AI.”
> — Justin Trollip, Founder & Executive Officer, Nothing Up

**Receipts, cleared data, and publishing losses**

> “A prodigy without a receipt is just hype. Every byte Ned Kelly read is commercially cleared and SHA-256 hashed, our Vast.ai bills are online, and right next to the 9–0 tool-calling bouts you’ll find the tests it bombed — 0% on MATH-500, 0% on SimpleQA, 21% on MMLU.”
> — Justin Trollip, Founder & Executive Officer, Nothing Up

**Charity structure & Apache-2.0 tooling**

> “We’re incorporating Nothing Up as an Australian non-profit charity with Apache-2.0 tools rather than a venture-backed startup because trust infrastructure shouldn’t be for sale. Anyone — a uni student, a regional startup, a sceptic — should be able to open the bonnet and rerun the whole thing.”
> — Justin Trollip, Founder & Executive Officer, Nothing Up

### Sceptic’s FAQ (“What’s the catch?”)

**Q: How can a US$132 model beat Google DeepMind, Meta, IBM, and Liquid AI?**

By being a narrow tool-calling specialist rather than a general-knowledge model. Ned Kelly was trained specifically on 65.1B commercially clean tokens plus KL-DPO and RLVR focused on MCP schemas, calling tools, and knowing when not to call one. On general benchmarks where larger 270M–360M models shine, it loses cleanly — we openly publish BFCL 26.0%, BFCL v4 11.1%, IFEval 14.0%, MMLU 21.0%, MATH-500 0.0%, and SimpleQA 0.0%.

**Q: Is it genuinely offline if it can call web tools?**

Yes — the AI model itself runs 100% locally in your browser via WebGPU with zero cloud AI servers, and the built-in js.eval sandbox runs completely offline. External MCP servers (4 default zero-login research servers plus optional doc presets) only ever receive a request when you explicitly allow that tool via per-tool Off / Ask / Run permissions.

**Q: Why does the press pack say “9–0” while the Record Book says “nobody holds this record yet”?**

They measure two different bars. The 9–0 figure is Ned Kelly’s head-to-head bout record across 9 sub-400M rivals (identical questions, with each opponent’s native tool wrapper enabled). The Record Book enforces a stricter 4-gate full-set standard where BFCL v4 Live & Multi-Turn gates remain open — nobody holds that full-set title yet. All logs are published openly with SHA-256 hashes rather than claiming third-party certification.

**Q: Is Nothing Up already an ACNC-registered charity?**

Not yet — we are in final pre-registration stages. Three founding directors (Gold Coast, Cape Town, and Melbourne) are finalising the constitution ahead of ASIC incorporation as a public company limited by guarantee and ACNC charity registration. Nothing Up has zero VC funding and zero equity holders.

**Q: How can an open-weights model have a “kill switch”?**

It cannot have a secret remote off-switch, and our charter explicitly prohibits silent remote backdoors or unilateral kill-keys. Apache-2.0 weights are irrevocable once published. Any recall requires a 2-of-3 director cryptographic quorum with a recorded Board Resolution and operates in two tiers: Tier 1 halts Nothing Up-hosted and OpenShell-sandboxed gateways; Tier 2 publishes signed Passport Revocation Notices, with licensing remedies applying strictly to non-Apache or CC BY-NC releases — not Apache-2.0 weights.

### Direct verification links

- **Live browser demo:** https://nothingup.org/try — 64.8 MB offline WebGPU playground with 4 default MCP servers & js.eval
- **Queensberry Bouts & leaderboard:** https://nothingup.org/models/ned-kelly/leaderboard — All 9 sub-400M bouts, AU Ratings baselines, and Record Book gates
- **Ned Kelly spec & bake-off:** https://nothingup.org/models/ned-kelly — Design, Vast.ai cost ledger, and experiment arms
- **Checkpoint journey:** https://nothingup.org/models/ned-kelly/checkpoints — Milestone weights from 10B tokens through Op 7-0 Champion Soup
- **Testing & audit logs:** https://nothingup.org/models/ned-kelly/testing — 42-benchmark methodology, parity harness, and SHA-256 receipts
- **Eval directory (21 suites):** https://nothingup.org/leaderboard/evals — Methodology, papers, and exact Python evaluators for all 98 metrics
- **123-source corpus ledger:** https://nothingup.org/models/ned-kelly/ledger — Commercially cleared datasets, licences, and SHA-256 build receipts
- **Shoulders of Giants:** https://nothingup.org/giants?model=ned-kelly — Researchers, papers, and 32 open-source credits
- **The Charter (five articles):** https://nothingup.org/purpose — Full governance text including Article Three & zero backdoors
- **Licensing terms:** https://nothingup.org/licensing — Apache-2.0 code & rights-respecting model commercialisation

## Links

- Press pack hub: https://nothingup.org/press — embargo box, at-a-glance facts, and four focused dossiers
- Media Kit, Quotes & FAQ: https://nothingup.org/press/media — editorial artwork, pre-cleared quotes, sceptic’s FAQ, and receipt links
- The Charter: https://nothingup.org/purpose — full charter in five articles
- Licensing: https://nothingup.org/licensing — Apache-2.0 code & corpus/model licensing terms
- Live Leaderboard & Records: https://nothingup.org/models/ned-kelly/leaderboard — 9–0 sub-400M bouts, AU Ratings baselines, and Record Book gates
- Try Ned Kelly live in your browser: https://nothingup.org/try — 64.8 MB offline browser playground with 4 default zero-login research servers and offline calculator
- Ned Kelly MCP test bench: https://nothingup.org/settings/mcp/test — inspect schemas, mark runs right/wrong, and export training JSONL
- The Factory: https://nothingup.org/factory — 5 tabs: From scratch, Fine-tune, Pipelines, Deploy, and Run locally — plus models at /models and researchers at /giants
- The Library: https://nothingup.org/library — five audited wings, 25 rooms, every source and licence recorded
- Cohort 1 & Universities: https://nothingup.org/universities — A$500/month sovereign GPU credits (0% equity) & 13 AU university hubs
- Compute Partners: https://nothingup.org/partners/compute — put idle Australian GPUs to work with zero paying-tenant impact & Efficiency Registry
- Media contact (Justin Trollip): mailto:justin@nothingup.org — on-the-record interviews & 15–20 min live walkthroughs

## About

Nothing Up is being established as an Australian company limited by guarantee for charitable purposes. It builds small, verifiable language models trained on Australian safety standards, publishes every corpus manifest, cost receipt and evaluation log with cryptographic hashes, and provides the open Apache-2.0 Factory across Web, Desktop and Terminal so anyone can train, fine-tune and verify their own models.
