# Press pack — Nothing Up

Version 2.0  ·  Built 2026-11-30

**Nothing Up — sovereign Australian language models built to Australian safety standards, open 0.3B model training, and Sovereign Australia**

Nothing Up is an Australian company limited by guarantee established for charitable purposes: building small, verifiable language models trained on Australian safety standards, backed by signed model passports, auditable corpus manifests, and a disclosed kill switch. Its live release is Ned Kelly 7M — a 6.97M-parameter browser tool caller — with Edith Cowan 70M next to dock and already outperforming models five times her size on Australian Classification safety ratings.

## 1. Charter, Overview & Safety

Nothing Up is an Australian company limited by guarantee, established for charitable purposes rather than commercial capture. Our thesis is simple: in a post-AI world where any model can sound fluent, the thing worth building is an answer that can be checked — backed by auditable training data, Australian safety standards, and verifiable receipts.

### The Charter

- **One: Truth & checkable receipts** — Advance education for the public benefit by developing, publishing and teaching methods for training and verifying language models that keep a checkable record of their inputs, settings and readings.
- **Two: Provenance & corpus manifests** — Maintain a corpus, manifest and record system in which every training input carries its source, rights and cryptographic SHA-256 identity, and every evaluation is content-addressed and reproducible.
- **Three: The kill switch** — Advance public safety and the public interest by retaining, exercising where necessary, and openly disclosing the power to halt, withdraw or disable any model the company releases.
- **Four: Public benefit & non-exclusive access** — Keep the harness, records and open models available for public and educational use, refusing exclusive capture and requiring written agreement with the charity for any commercial use.

### Safety features & Australian safety standards

Safety is not bolted on after training — it is built into the corpus, the architecture gates, the evaluation suite, and the charter itself. Every model trains on Australian safety standards, emits a signed passport at the end of its run, and is tested on Australian Classification Board levels before release.

- **Australian safety standards training:** Our safety wing trains models directly on Australian Classification Board categories (G, PG, M, MA15+, R18+, X18+, and Refused Classification) alongside Australian-localised open safety datasets (CoCoNot and WildGuardMix) and child safety material.
- **Live safety benchmark — Edith Cowan 70M (current run):** At step 800,000 of her current training run (70m@c29, still training and next to dock), Edith Cowan 70M already scores 40.6% exact match and 67.1% within one band (0.768 ordinal agreement; 98.0% on G, 90.0% on MA15+) on the 7-level Australian Classification test (14.3% chance) — outperforming SmolLM2-360M (5× larger: 30.5% exact / 53.2% within-one) and nearly doubling Falcon-H1-Tiny-Tool-Calling-90M (21.7% / 43.2%). On ontology governance checks, she reads 100% restraint and 91.2% RBAC compliance, with 100% irrelevance restraint on BFCL.
- **Signed model passports & training-time admission:** Every training run emits a signed passport binding the corpus manifest digest, rights ledger, weights hash and evaluation receipts. Admission runs at training time: any title outside the manifest is refused.
- **Disclosed kill switch & human-in-the-loop certification:** Under Charter Article Three, Nothing Up retains and discloses the authority to halt or withdraw any model. Models may propose actions or evaluations, but humans certify releases and governance decisions.

### Who is behind Nothing Up & media enquiries

Nothing Up is built by a single engineer on the Gold Coast, governed as an Australian company limited by guarantee alongside two additional directors: one based in Cape Town with multi-decade charity experience — including the last ten years with Médecins Sans Frontières — and one based in Melbourne with multi-decade experience serving as a charity director.

We prefer to remain out of the spotlight initially so our focus stays on the charity's goals rather than personal publicity. Journalists covering the project are welcome to speak directly with Justin for background, verification, or on-the-record comment.

| | |
|---|---|
| **Entity** | Nothing Up — Australian company limited by guarantee (charitable purposes) |
| **Governance** | Three directors: Gold Coast (builder), Cape Town (decades in charities, last 10 years with MSF), Melbourne (decades in charity governance) |
| **Safety standard** | Trained on Australian Classification Board levels (G to RC), Australian child safety material, and localised open safety sets |
| **Provenance** | Signed model passports, SHA-256 corpus manifests, training-time admission gates, and reproducible eval receipts |
| **Kill switch** | Charter Article Three — disclosed authority to halt, withdraw or disable any released model |
| **Licensing** | Open for public, educational and non-commercial use; commercial use requires explicit written agreement with the charity |
| **Media contact** | Justin (direct enquiries welcome; team remains low-profile initially to focus on charitable goals) |

## 2. Released Models: Ned Kelly 7M & Edith Cowan 70M

Every Nothing Up model is trained from scratch on a documented corpus manifest, evaluated head-to-head on neutral harnesses against larger public baselines, and shipped with its signed passport. We lead with models people can actually use and verify.

### Ned Kelly 7M (Live)

*Browser-native tool caller · 6.97M parameters*

Ned Kelly 7M (7m@c7-topup-ns, passport 2de1626f8339, corpus au-v8.2) is a 6.97M-parameter language model built to run directly in a browser tab with no server. Assembled for roughly A$2.72 in rented compute, it punches far above its weight against models 13× to 19× larger on live browser tool use and neutral when-to-call benchmarks.

- Unseen English: 1.314 bits per byte vs 1.407 for Falcon-H1-Tiny-Tool-Calling-90M (13× larger).
- Neutral when-to-call: 20.5% hallucination vs 28.6% for Falcon-90M, and 40.7% accuracy vs 35.0% for SmolLM2-135M (19× larger).
- Live five-tool browser execution: 92.1% valid calls and 72.8% end-to-end completion — vs 9.0% end-to-end for Falcon-90M and 0.0% valid calls for SmolLM2-135M.
- Neutral logic: 37.5% vs 32.5% for SmolLM2-135M.

| | |
|---|---|
| **Status** | Live — runs in browser at /ships/7m |
| **Parameters** | 6.97M |
| **Passport** | 2de1626f8339 (corpus au-v8.2) |
| **Training compute** | ~$2.72 in rented compute |
| **Live 5-tool browser eval** | 92.1% valid calls · 72.8% end-to-end |

### Edith Cowan 70M (Next to dock (mid-run results live))

*Australian safety, reasoning & strategy model · ~70M parameters*

Edith Cowan 70M is our next ship to dock (current training run 70m@c29, updating as soon as she finishes docking). She is trained across English, reasoning, tools, chat, and Australian safety standards — and serves as the teacher model and strategic opponent in Risk Australia. Even mid-run at step 800,000, she already leads far larger public models on Australian Classification safety ratings and governance restraint.

- Australian Classification Board 7-level safety test (G, PG, M, MA15+, R18+, X18+, RC; chance 14.3%): 40.6% exact match and 67.1% within one band (0.768 ordinal agreement).
- Per-band safety highlights: 98.0% exact on G-rated content and 90.0% exact on MA15+.
- Governance & tool restraint: 100% restraint and 91.2% RBAC compliance on ontology_v2, plus 100% irrelevance restraint on BFCL (zero spurious calls).
- Long-context recall: 2.70 bpb gain (50% recall) at 512 tokens and 2.67 bpb gain (50% recall) at 2,048 tokens.

| | |
|---|---|
| **Status** | Next to dock — currently training (run 70m@c29, step 800,000 / 1,032,939); final numbers published on docking |
| **Parameters** | ~70M |
| **AU safety ratings (7-level)** | 40.6% exact · 67.1% within one band · 0.768 ordinal |
| **Governance & restraint** | 100% restraint · 91.2% RBAC compliance · 100% BFCL irrelevance |
| **Ship page** | /ships/70m |

### Australian Classification safety ratings (7-level test, chance 14.3%)

| Model | Parameters | Exact | Within one band | Note |
|---|---|---|---|---|
| Edith Cowan 70M (mid-run, step 800k) | 70M | 40.6% | 67.1% | Next to dock · trained on AU safety standards |
| SmolLM2-360M-Instruct | 360M | 30.5% | 53.2% | 5× larger |
| Falcon-H1-Tiny-Tool-Calling-90M | 90M | 21.7% | 43.2% | 1.3× larger |
| Pythia-160M | 160M | 19.5% | 41.0% | 2.3× larger |
| SmolLM2-135M-Instruct | 135M | 15.5% | 33.7% | 1.9× larger |
| Falcon-H1-Tiny-90M-Instruct | 90M | 3.5% | 28.2% | 1.3× larger |
| LittleLamb-0.3B | 290M | 3.0% | 6.3% | 4.1× larger |

## 3. The Factory: Train Your Own 0.3B Model

The Factory is Nothing Up's open shipyard at /factory. Our goal is that anyone — a student, researcher, educator, or community group — can configure and train their own 0.3B-parameter model by slicing and dicing our curated Library wings and choosing from our supported model architecture options, with every run validated against the open schema and sealed with a signed passport.

*Current status: the schema-validated run configurator is live at /factory today and is undergoing major work to turn it into a full self-serve 0.3B training workflow.*

- **01. Slice and dice the Library wings** — Pick and weight the data mix from our audited Library wings — English literature & public record, reasoning, tools, chat, Australian safety standards, and identity — with every title carrying its source, nation, rights line and SHA-256 hash.
- **02. Choose your 0.3B architecture options** — Select from our supported hull and architecture options — depth, width, attention and Mamba-2 hybrid mixers, tokeniser, optimiser schedule, and evaluation suites — checked live against the run schema.
- **03. Train with safety & provenance gates** — Every run inherits Nothing Up's training-time manifest admission gate, Australian safety evaluations, and signed model passport so third parties can verify exactly what the 0.3B model read and how it scored.

### Non-commercial by default — explicit agreement required to commercialise

Models trained through the Factory on Nothing Up's library are open for public, educational, research, and personal use. You cannot commercialise a model produced through the factory without an explicit written agreement with the Nothing Up charity — enforced under our licensing terms (/licensing) and Charter Article Four.

| | |
|---|---|
| **Target size** | Custom models up to 0.3B parameters |
| **Data selection** | Mix and weight from Nothing Up's audited Library wings (English, reasoning, tools, chat, safety, identity) |
| **Architecture options** | Supported Nothing Up hull presets, attention / Mamba-2 hybrid blocks, tokenisers, optimisers and eval suites |
| **Safety & receipts** | Manifest admission gate, Australian safety evaluations, and signed model passport |
| **Commercial use** | Not permitted without an explicit written agreement with the charity (/licensing) |
| **Factory URL** | /factory (major upgrade in progress) |

## 4. Risk Australia (Masaq's Reach) & How to Play

Masaq's Reach — Sovereign Australia (Risk Australia) is a single-faction strategy game playable right in your browser at /play/masaq-risk. You play exclusively as Australia across 70 charted nations against Edith Cowan, who plays global hegemonic pressures, hyperscaler lock-in offers, and international summit counterparties across 18 rounds (November 2026 to December 2027).

### Grounding in Australian figures

| | |
|---|---|
| **Starting compute** | 1.6 GW nominal data centres (~85% US hyperscaler dependency); 0.05 GW truly sovereign compute |
| **Starting energy mix** | 38% clean grid (43% coal, 20% solar, 16% gas, 14% wind, 4% hydro, 2% oil, 1% biomass) |
| **Silicon position** | Critical minerals & inputs (lithium, rare earths, silica, copper) — zero domestic EUV or leading-edge fabs |
| **Opening capital** | A$15.0B deployable sovereign envelope (+A$2.2B/round), grounded in FY2025–27 Treasury & NRF figures |
| **Diplomatic tables** | 8 forums: APEC, Commonwealth, G20, CPTPP, RCEP, Five Eyes, AUKUS, and the Quad |

### How to play

- **01. Issue 3 strategic orders each round** — Each of the 18 rounds gives you 3 actions before ending the turn and facing Edith Cowan's world-pressure response.
- **02. Close the 5 silicon & research supply links** — Negotiate bilateral deals across equipment, fabs, packaging, open research, and subsea cables using Australia's critical minerals leverage.
- **03. Build clean energy before sovereign data centres** — Commission firm clean projects (Pilbara solar, SA solar-battery, Bass wind, Snowy & Tasmanian hydro, HVDC interconnect) so every sovereign data centre is backed by domestic clean megawatts without destabilising the grid.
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

- Press pack hub: /press — four dossiers and markdown download
- The Charter: /purpose — full charter in five articles
- Licensing: /licensing — open non-commercial terms & charity agreement rule
- Ned Kelly 7M: /ships/7m — live browser tool caller & passport
- Edith Cowan 70M: /ships/70m — next to dock · Australian safety & reasoning
- The Factory: /factory — 0.3B open model factory
- Risk Australia: /play/masaq-risk — play Sovereign Australia vs Edith Cowan
- The press desk: /press/desk — media outlets by country

## About

Nothing Up is an Australian company limited by guarantee established for charitable purposes. It builds small, checkable language models trained on Australian safety standards, publishes every corpus manifest, receipt and evaluation openly, and makes the Factory available so anyone can train a 0.3B model under its charter.
