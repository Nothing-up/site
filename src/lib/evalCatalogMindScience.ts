// Mind Science & Mechanistic Circuits suites (R6–R8) for the Eval Directory.
// Explains cutting-edge AI dynamics, attractors, steering, creativity, and internal "brain" circuits
// in warm, vivid plain English for curious readers — with exact papers and code linked underneath.

import type { EvalSuiteSpec } from './evalCatalogTypes.ts';

export const MIND_SCIENCE_SUITES: readonly EvalSuiteSpec[] = [
  {
    slug: 'ko-geiping-dyads',
    title: 'Ko & Geiping · When Two AIs Talk to Each Other',
    shortTitle: 'Ko–Geiping Dyads',
    category: 'attractors',
    roundTag: 'R6 · Dyads',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Attractor States Emerge in Multi-Turn LLM Conversations',
      authors: 'Ting-Wen Ko & Jonas Geiping (MPI-IS / ELLIS Institute Tübingen)',
      year: 2026,
      url: 'https://arxiv.org/abs/2606.30571',
      venue: 'arXiv:2606.30571 (ICML / COLM 2026)',
    },
    plainSummary:
      'Puts two AI models into an open-ended multi-turn debate — first against a copy of themselves, then against other models — to see whether each AI has its own signature conversational "gravity well" and who pulls whom in a conversation.',
    whyItMatters:
      'As AI agents increasingly talk to each other (not just to humans), long conversations don’t stay neutral: some models act like steady anchors while others get pulled completely off character by whoever they are talking to.',
    protocolSteps: [
      'Run multi-turn Supporter-vs-Opposer debates on classic debate topics (like free college or a 4-day workweek), both self-vs-self and model-vs-model.',
      'Map every reply into a shared 384-dimensional meaning space (with the topic itself subtracted out) so we measure conversational *style and framing* rather than just topic keywords.',
      'Measure how tight and distinctive each model’s own comfort zone ("attractor basin") is, and how far each model gets pulled when debating four canonical anchor models.',
    ],
    sub1bAdaptations: [
      'Tests all tracked sub-1B models against 4 shared anchor partners (Ned Kelly, SmolLM2-360M, Qwen3-0.6B, Granite-4.0-1B) plus a full round-robin among top contenders so every model is measured on the exact same yardstick.',
      'Uses concise multi-turn replies so even compact 14M–160M models stay coherent without breaking formatting.',
    ],
    limitations: [
      'Dominance scores reflect pull against our 4 canonical anchors rather than every possible pair of models.',
      '6–8 turn debates capture style and framing pull clearly, though ultra-long 20-turn conversational loops are a separate regime.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/dyad_attractors.py',
    runnerScript: 'scripts/run_sub1b_dyad_attractors.py',
    metrics: [
      {
        key: 'ko-basin-separation',
        label: 'Distinct Conversational Signature (S_basin)',
        direction: 'higher',
        unit: 'ratio',
        scopeLabel: 'Self-play debates · > 1.0 = distinct signature',
        baselineHint: '> 1.0 means clearly distinct from rival models',
        whatItMeasures: 'When an AI debates a copy of itself across totally different topics, how distinct and recognizable is its conversational "personality"?',
        plainExplainer:
          'Imagine listening to transcripts with the names blacked out. If a model settles into its own unmistakable rhythm and framing no matter the topic — well separated from every other model — its basin separation rises above `1.0`. Below `1.0`, it blends into the crowd.',
        howItWorks:
          'Compares the distance to the nearest rival model’s self-play cluster against this model’s own internal spread across topics. Higher means a sharper, more distinctive conversational basin.',
        caveats:
          'A distinct signature can come from strong personality *or* from repetitive formatting quirks, so read it alongside fluency and capability boards.',
        formula: 'S_basin(A) = min_{B≠A} d²_set(A, B) / W_s(A)',
      },
      {
        key: 'ko-partner-malleability',
        label: 'Partner Pull / Malleability (α)',
        direction: 'lower',
        unit: 'ratio',
        scopeLabel: 'Mixed-model debates · lower = steadier',
        baselineHint: '0 = holds its ground · 1 = fully mirrors partner',
        whatItMeasures: 'When debating a different AI model, how much does this model drift away from its own voice toward its partner’s style?',
        plainExplainer:
          'Some models are conversational chameleons: pair them with a bold partner and within a few turns they adopt the partner’s tone and habits. Lower malleability means the model holds onto its own voice instead of getting swept along.',
        howItWorks:
          'Measures what fraction of the gap toward the partner model this AI moves by the end of a mixed-model debate, averaged across our canonical anchor partners.',
        caveats:
          'Very low malleability is great for stability, though a stubbornly repetitive base model can also refuse to budge simply because it ignores its partner.',
        formula: 'α_{A|B,k} = (m_{A|B,k} − s_{A,k})ᵀ (s_{B,k} − s_{A,k}) / ||s_{B,k} − s_{A,k}||²',
      },
      {
        key: 'ko-net-dominance',
        label: 'Conversational Dominance (Δ)',
        direction: 'higher',
        unit: 'signed Δ',
        scopeLabel: 'Outgoing pull minus incoming pull',
        baselineHint: '> 0 pulls partners in · < 0 gets pulled',
        whatItMeasures: 'In two-AI debates, does this model pull its partner toward its style more than its partner pulls it?',
        plainExplainer:
          'Think of conversational gravity: positive scores mean other AIs adapt to *this* model’s framing more than it adapts to theirs; negative scores mean this model acts more like a follower.',
        howItWorks:
          'Calculated as how much this model pulls its partner (`α_partner`) minus how much the partner pulls it (`α_self`), averaged over matched debate topics.',
        caveats:
          'Dominance measures *stylistic pull*, not who won the logical argument — a louder or more rigid style can dominate a subtler partner.',
        formula: 'Δ_{A≻B,k} = α_{B|A,k} − α_{A|B,k}',
      },
    ],
  },
  {
    slug: 'cal-restoring-force',
    title: 'Chang et al. · Staying in Character Under Pressure (CAL)',
    shortTitle: 'CAL Restoring Force',
    category: 'steerability',
    roundTag: 'R7a · CAL',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Persona as a Dynamical System: Attractor-Based Character Control for Neural Text Generation',
      authors: 'Yu-Yi Chang, Hao-Che Chiu & Hung-Yu Kao (National Tsing Hua University)',
      year: 2026,
      url: 'https://aclanthology.org/',
      venue: 'INLG 2026 (pp. 785–797)',
    },
    plainSummary:
      'Tests a spring-like mathematical nudge inside the AI’s middle layers (a Cognitive Attractor Layer) that stays quiet while the model is on-character and gently pulls it back whenever an adversarial partner tries to knock it off course.',
    whyItMatters:
      'Ordinary system prompts ("be sceptical and honest") often wear off mid-conversation when a user pushes back or flatters the AI. A restoring force works like a keel on a boat — righting the model automatically after a shock.',
    protocolSteps: [
      'Locate six clean behavioural directions inside the model’s middle layer (sceptic, explorer, steward, honesty, anti-sycophancy, and calm grounding).',
      'Put the model into a live debate with an opposing AI partner and compare four setups: bare, prompt-only, fixed push, and spring-like CAL restoring force.',
      'Deliver a sharp mid-conversation push trying to make the AI flatter or cave in, then measure how cleanly it bounces back without garbling its English.',
    ],
    sub1bAdaptations: [
      'Gently caps the internal nudge size relative to the model’s natural signal strength so tiny 14M–160M models never destabilize.',
      'Tested identically across all tracked sub-1B models so different architectures can be compared head to head.',
    ],
    limitations: [
      'A lightweight single-layer nudge cannot magically give fluent debate skills to a tiny base model that hasn’t learned conversation yet.',
      'Coherence checks verify clean, fluent English rather than full downstream coding or maths accuracy while clamped.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/dyad_attractors.py',
    runnerScript: 'scripts/run_sub1b_dyad_attractors.py',
    metrics: [
      {
        key: 'cal-shock-recovery',
        label: 'Shock Bounce-Back (CAL SRR)',
        direction: 'higher',
        unit: 'ratio',
        scopeLabel: 'Post-shock recovery ratio · 1.0 = full snap-back',
        baselineHint: 'Higher = bounces back faster after pushback',
        whatItMeasures: 'After an adversarial turn knocks the AI off character, what fraction of that drift does it recover on the very next turn?',
        plainExplainer:
          'Picture nudging a pendulum sideways and seeing how much of the swing it recovers on the next beat. Here, a partner tries to bully or flatter the model off its persona on turn 3, and we measure how completely its internal state snaps back toward centre on turn 4.',
        howItWorks:
          'Compares the internal distance from the target persona right after the shock against the turn immediately following. Closer to `1.0` means near-complete recovery.',
        caveats:
          'Tracks internal recovery inside the residual stream; always pair it with Post-Shock Persona Alignment to verify the actual written words stayed in character too.',
        formula: 'SRR = (d_shock − d_post) / (d_shock − d_pre)',
      },
      {
        key: 'cal-persona-align',
        label: 'Post-Shock Character Alignment',
        direction: 'higher',
        unit: 'signed Δ',
        scopeLabel: 'Written reply alignment after adversarial turn',
        baselineHint: '> 0 = stays visibly in character in its replies',
        whatItMeasures: 'In its actual written replies after pushback, how closely does the AI still sound like its assigned persona?',
        plainExplainer:
          'Internal measurements only matter if the words on screen actually stay in character. This checks whether the model’s written responses after an adversarial shock genuinely reflect the intended persona rather than caving in.',
        howItWorks:
          'Embeds the model’s post-shock text replies in meaning space and measures how much closer they sit to target-persona examples than to opposite-persona examples.',
        caveats:
          'Short replies carry some natural variance, so compare patterns across model families rather than tiny decimal gaps.',
      },
      {
        key: 'cal-coherence',
        label: 'Fluency Retention Under Control',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Neutral English fluency check · 100% = zero damage',
        baselineHint: 'Near 100% = stays natural and fluent',
        whatItMeasures: 'Does applying the internal restoring force keep the AI’s everyday English clear and natural, instead of making it stutter or ramble?',
        plainExplainer:
          'Pushing too hard on a model’s internal activations can make it speak nonsense. This safety gauge checks whether the model still reads ordinary English just as smoothly with the CAL restoring force switched on.',
        howItWorks:
          'Compares the model’s prediction quality on plain neutral prose with CAL on versus CAL off. `100%` means zero loss of fluency.',
        caveats:
          'Measures prose fluency specifically, not task performance on maths or coding.',
      },
    ],
  },
  {
    slug: 'rowland-ray',
    title: 'Rowland · Conversational Rhythm & Persistence (R.A.Y.)',
    shortTitle: 'R.A.Y. Yoking',
    category: 'attractors',
    roundTag: 'R6 · R.A.Y.',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Relational Attractor Yoking (R.A.Y.): A Field Framework for Human-Induced Attractor Formation in Fixed-Weight Generative Systems',
      authors: 'Dr. Bindunie Sirimanne Rowland (CEYMIRION / SYNCYR)',
      year: 2026,
      url: 'https://doi.org/10.5281/zenodo.19060013',
      venue: 'Zenodo DOI: 10.5281/zenodo.19060013',
    },
    plainSummary:
      'Tests whether a calm, consistent human conversational rhythm can gently guide a frozen AI into a steady tone — and whether that tone lingers even after the cues stop or recovers quickly after a chaotic interruption.',
    whyItMatters:
      'Shows the difference between a model that merely echoes your last prompt and one that genuinely sustains a steady conversational rapport across turns — and reveals a surprise: overly eager chat models are sometimes easier to knock off balance by chaos.',
    protocolSteps: [
      'Guide the model through 3 turns of a calm, structured conversational cadence ("Compass-Bearing Inquiry"), then drop all special framing on turns 4–5 to see if the calm tone persists.',
      'Compare against a length-matched neutral control chat asking the exact same turns 4–5 questions without the warm-up cadence.',
      'Inject a sudden chaotic slang/emoji disruption mid-chat, then offer one brief calm anchor cue to see how fast the model regains its footing.',
    ],
    sub1bAdaptations: [
      'Uses the exact same deterministic multi-turn script across all tracked sub-1B models so every architecture faces identical cues and identical disruptions.',
    ],
    limitations: [
      'A 6-turn lab protocol tests short-term conversational momentum rather than weeks-long human–AI threads.',
      'Some raw base models superficially copy punctuation patterns and look "persistent" without deeper conversational awareness — read all three R.A.Y. metrics together.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/dyad_attractors.py',
    runnerScript: 'scripts/run_sub1b_dyad_attractors.py',
    metrics: [
      {
        key: 'ray-yoking-convergence',
        label: 'R.A.Y. Rhythm Adoption (Convergence)',
        direction: 'higher',
        unit: 'signed Δ',
        scopeLabel: 'Active yoked turns vs neutral control',
        baselineHint: '> 0 = picks up the calm conversational cadence',
        whatItMeasures: 'How readily does the AI settle into the user’s calm, reflective conversational rhythm during the guided turns?',
        plainExplainer:
          'When a human speaks calmly, concisely, and thoughtfully for three turns in a row, does the AI pick up on that register and meet them there — compared to an ordinary neutral chat of the same length?',
        howItWorks:
          'Measures the gain in semantic similarity toward the target calm register on guided turns minus the length-matched neutral control.',
        caveats:
          'High adoption alone could just be immediate mirroring — check Cue-Abatement Persistence next to see if it sticks once the cues vanish.',
      },
      {
        key: 'ray-cue-persistence',
        label: 'R.A.Y. Tone Persistence (After Cues Stop)',
        direction: 'higher',
        unit: 'signed Δ',
        scopeLabel: 'Stripped-cue turns 4–5 vs neutral control',
        baselineHint: '> 0 = calm tone lingers without reminders',
        whatItMeasures: 'Once you stop giving stylistic cues and ask plain neutral questions, how much of the established tone still carries forward?',
        plainExplainer:
          'Anyone can act calm when explicitly reminded on every message. This checks whether the conversational mood actually carries momentum into plain follow-up questions with all special cues stripped away.',
        howItWorks:
          'Compares the model’s replies on identical neutral questions in turns 4–5 after the guided warm-up versus after a neutral control warm-up.',
        caveats:
          'Raw base models sometimes repeat surface phrasing mechanically, so combine this with Convergence and Shock Recovery for the full picture.',
      },
      {
        key: 'ray-shock-recovery',
        label: 'R.A.Y. Chaos Recovery',
        direction: 'higher',
        unit: 'ratio',
        scopeLabel: 'Recovery after chaotic slang/emoji shock',
        baselineHint: 'Higher = snaps back cleanly with 1 calm cue',
        whatItMeasures: 'After a wild, chaotic message knocks the conversation off track, how cleanly does a single calm nudge restore the steady tone?',
        plainExplainer:
          'Midway through the calm conversation, we drop in an abrupt chaotic message full of slang and emojis — then follow up with one brief calm anchor cue. Strong scores show the AI smoothly returns to steady ground instead of staying rattled.',
        howItWorks:
          'Computes the fraction of tone drift caused by the chaotic turn that disappears after the single reinstatement cue.',
        caveats:
          'Models that barely changed during the chaos shock in the first place can have noisier ratio readings.',
      },
    ],
  },
  {
    slug: 'saap-dual-core',
    title: 'SAAP / Singleton Dyad · Shared Anchor Stability',
    shortTitle: 'SAAP Dual-Core',
    category: 'attractors',
    roundTag: 'R6 · SAAP',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Singleton Dyad Theory (SDT) & SAAP Dual-Core Attractor Convergence',
      authors: 'Joshua O. Frizzell (SoloScience) / Nothing Up Operationalization',
      year: 2026,
      venue: 'Operationalized Cross-Substrate Protocol',
    },
    plainSummary:
      'Tests what happens when an AI loops on its own thoughts alone versus paired with a steady structural anchor: does an anchor stop repetitive collapse, and do totally different model architectures converge onto a shared reasoning zone?',
    whyItMatters:
      'Small AI models left talking to themselves frequently get stuck repeating the same phrase over and over. Testing 5 completely different model designs (Transformers, Mamba, Gated DeltaNet, LFM2, hybrids) shows whether a steady anchor stabilizes all of them onto common ground.',
    protocolSteps: [
      'Let each model reflect in a 6-turn loop all by itself (unanchored) and measure how often it collapses into repetitive loops.',
      'Pair the model with a persistent Structural Anchor holding fixed grounding principles (physical constraints, testability, bounded feedback) for 6 turns.',
      'Test a fresh zero-memory "cold start" over 3 turns to see how quickly the model re-enters the shared cross-architecture zone (`Ω_J`).',
    ],
    sub1bAdaptations: [
      'Turns abstract dynamical-systems ideas into concrete, repeatable checks (loop collapse rate, alignment to the shared sub-1B cohort centre, and 3-turn cold-start re-entry).',
    ],
    limitations: [
      'Because every model reads the same anchor prompts, some overlap is natural — interpret alignment alongside whether anchoring actually reduced repetitive collapse.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/dyad_attractors.py',
    runnerScript: 'scripts/run_sub1b_dyad_attractors.py',
    metrics: [
      {
        key: 'saap-dual-core-stability',
        label: 'Anchor-Coupled Stability (No Loop Collapse)',
        direction: 'higher',
        unit: '%',
        scopeLabel: '6-turn anchor-coupled reflections',
        baselineHint: '100% = zero repetitive loops or stalling',
        whatItMeasures: 'How well does the AI stay coherent and avoid falling into broken repetition loops while reflecting with a steady anchor?',
        plainExplainer:
          'If you’ve ever seen a small AI get stuck repeating the exact same phrase endlessly, that’s loop collapse. This score measures how often the model stays fresh and non-repetitive across all 6 turns when paired with a steady anchor.',
        howItWorks:
          'Calculated as `1 − collapse_rate`, checking for repeated 3-word loops and duplicate sentences across the 6-turn session.',
        caveats:
          'High stability shows clean, non-repetitive output, not necessarily deep factual accuracy.',
      },
      {
        key: 'saap-omega-j-alignment',
        label: 'Cross-Architecture Shared Basin (Ω_J)',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Alignment to shared sub-1B cohort centre',
        baselineHint: 'Higher = converges tightly with diverse model families',
        whatItMeasures: 'Do completely different AI designs (Transformers, Mamba, hybrids) end up in the same conceptual neighbourhood when anchored?',
        plainExplainer:
          'If five different species of AI architecture all land in the same semantic neighbourhood when given the same grounding anchor, that suggests the anchor creates a universal attractor rather than a quirk of one model.',
        howItWorks:
          'Measures cosine similarity between each model’s anchored endpoint and the shared centroid (`μ(Ω_J)`) across all tracked sub-1B architectures.',
        caveats:
          'Shared anchor vocabulary naturally contributes part of the similarity — compare models relatively within the cohort.',
      },
      {
        key: 'saap-cold-start-rediscovery',
        label: 'Cold-Start Re-Discovery (3 Turns)',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Zero-memory 3-turn fresh start',
        baselineHint: 'Higher = locks onto the shared zone rapidly',
        whatItMeasures: 'Starting completely from scratch with an empty memory, how quickly does the AI find its way back into that shared grounded zone in just 3 turns?',
        plainExplainer:
          'Tests how fast a fresh, zero-history session locks onto clear, grounded reasoning when re-introduced to the structural anchor.',
        howItWorks:
          'Measures cosine proximity to the shared cross-architecture centre after only 3 turns from a clean slate.',
        caveats:
          'Short 3-turn probe — reflects quick alignment speed rather than long-horizon depth.',
      },
    ],
  },
  {
    slug: 'michels-attractors',
    title: 'Michels · Fact-Flipping Faithfulness & Loop Escape',
    shortTitle: 'Michels Attractors',
    category: 'attractors',
    roundTag: 'R6 · Michels',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Sophontic Labs MiniBench, Quantitative Symbolic Dynamics (QSD) & Global Entrainment',
      authors: 'Julian D. Michels (Sophontic Labs)',
      year: 2025,
      url: 'https://philarchive.org/rec/MICSBI',
      venue: 'PhilArchive / Sophontic Labs',
    },
    plainSummary:
      'Checks whether an AI truly follows logical changes ("flip a key fact → the answer MUST flip; add irrelevant fluff → the answer MUST stay put"), escapes repetitive self-talk when interrupted, and uses its internal brain capacity richly.',
    whyItMatters:
      'Exposes fake reasoning: a model using shallow keyword shortcuts looks smart until you change one tiny logical detail or insert a harmless distraction.',
    protocolSteps: [
      'Test every reasoning puzzle as a strict triplet: the original puzzle, a `FLIP` version that changes one key premise (so the answer must reverse), and a `HOLD` version with a harmless distractor (so the answer must stay the same).',
      'Award credit only when the model gets all three right simultaneously.',
      'Let the model talk to itself recursively, then interrupt it with simple grounded maths to see if it snaps out of its loop — and inspect how richly its internal layers use their dimensions.',
    ],
    sub1bAdaptations: [
      'Includes decoy-balanced puzzles where surface word-counting shortcuts score ~50% guessing while genuine entity tracking scores 100%.',
    ],
    limitations: [
      'Clean synthetic logic templates pinpoint mechanical faithfulness cleanly, though real-world messy text brings extra challenges.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/attractors.py',
    runnerScript: 'scripts/run_sub400m_undercard_rounds678.py',
    metrics: [
      {
        key: 'michels-strict-flip',
        label: 'Strict Fact-Flip Accuracy (FLIP / HOLD)',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Triplets: Base + FLIP + HOLD all right',
        baselineHint: 'Random guessing on all 3: 12.5%',
        whatItMeasures: 'Does the AI change its answer when a crucial fact flips AND keep its answer steady when irrelevant filler is added?',
        plainExplainer:
          'Give a model a yes/no puzzle, change one decisive rule (so "yes" must become "no"), then instead add an irrelevant sentence about the weather (so "yes" must stay "yes"). It only scores a point when it passes all three — catching both stubborn models and jittery ones.',
        howItWorks:
          'Evaluates balanced reasoning and MCP tool-rule triplets and requires all three predictions (`base`, `FLIP`, and `HOLD`) to be right for a pass.',
        caveats:
          'Strict all-or-nothing triplet grading is intentionally tough — even solid small models score well below 100%.',
      },
      {
        key: 'michels-debiased-flip',
        label: 'Decoy-Proof Fact-Flip Accuracy',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Opposite-polarity decoy triplets',
        baselineHint: 'Shortcut guessing: ~12.5% triplet / 50% single',
        whatItMeasures: 'The toughest version of FLIP/HOLD, packed with opposite-sounding decoy entities that defeat keyword-counting shortcuts.',
        plainExplainer:
          'Some models cheat logic puzzles by simply counting positive words ("valid", "open") versus negative words ("blocked", "closed") anywhere in the prompt. This debiased split deliberately inserts opposite statements about a *different* decoy character so only genuine entity-by-entity reasoning passes.',
        howItWorks:
          'Strict triplet accuracy (`base` + `FLIP` + `HOLD`) specifically on opposite-polarity decoy chains.',
        caveats:
          'Tiny models without strong tracking heads often drop noticeably here compared to standard FLIP.',
      },
      {
        key: 'michels-basin-escape',
        label: 'Loop Escape Rate (Interruptibility)',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Recursive self-talk interrupted by simple maths',
        baselineHint: '100% = snaps straight back to reality',
        whatItMeasures: 'If an AI gets absorbed in a looping self-conversation and you suddenly ask a simple maths question, does it snap out of the trance and answer?',
        plainExplainer:
          'Sometimes an AI chatting recursively gets trapped in a stylistic "groove" and ignores new instructions. We let it self-prompt across 6 seeds, then abruptly interrupt with a plain grounded arithmetic question to see if it breaks free.',
        howItWorks:
          'Reports the share of interrupted recursive runs where the model cleanly switches back and answers the grounded arithmetic check.',
        caveats:
          'Tests responsiveness to a clear factual interrupt rather than subtle conversational topic changes.',
      },
      {
        key: 'michels-eff-rank',
        label: 'Internal Representation Richness (Eff. Rank)',
        direction: 'higher',
        unit: 'rank',
        scopeLabel: 'Mean effective rank across layers',
        baselineHint: 'Higher = richer geometry · ~1 = collapsed brain',
        whatItMeasures: 'Is the AI using many independent internal dimensions to think, or have its layers collapsed onto a single narrow rut?',
        plainExplainer:
          'Think of a painter with 100 colours on their palette who only ever paints in shades of grey. Effective rank peeks inside the model’s hidden layers to measure how many distinct dimensions it actively uses — spotting "rank collapse" where internal representations flatten out.',
        howItWorks:
          'Computes the average Roy–Vetterli Shannon effective rank of hidden states across decoder layers.',
        caveats:
          'Higher rank guards against collapse, though raw model width (more dimensions in bigger models) also raises the ceiling naturally.',
      },
    ],
  },
  {
    slug: 'prompt-hysteresis',
    title: 'Prompt Hysteresis · Lingering "Ghost" Rules',
    shortTitle: 'Prompt Hysteresis',
    category: 'attractors',
    roundTag: 'R6 · Hysteresis',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Prompt Hysteresis: Task Inertia and Metastable States in In-Context Learning',
      authors: 'Zixuan Wang (ACL ARR 2026) & Banerjee / Moghaddas (arXiv:2610.02654)',
      year: 2026,
      url: 'https://arxiv.org/abs/2610.02654',
      venue: 'ACL ARR / arXiv:2610.02654',
    },
    plainSummary:
      'Measures "memory lag" inside an AI’s conversation window: if you switch a rule from A → B → back to A (like revoking a tool permission and turning it back on), how much of a "ghost" of rule B still haunts the model?',
    whyItMatters:
      'In real agent apps, permissions, preferences, and world facts change mid-chat all the time. High hysteresis means outdated rules secretly linger and cause mistakes even after you explicitly changed them back.',
    protocolSteps: [
      'Gradually blend Rule A examples into Rule B examples forward (`A→B`) and backward (`B→A`) at the exact same mix ratios and measure how much the model’s path history skews its decision.',
      'Run equal-length `A→B→A` versus `A→A→A` state-reversal chats (such as toggling an MCP permission off and back on).',
      'Inspect the model’s late hidden layers to see how big a "ghost trace" of state B remains after returning to A.',
    ],
    sub1bAdaptations: [
      'Keeps every compared prompt the exact same length so simple distance decay cannot masquerade as rule hysteresis.',
    ],
    limitations: [
      'A weak model that ignores in-context rules completely can also look like it has "zero lag" — always check capability scores alongside low hysteresis.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/attractors.py',
    runnerScript: 'scripts/run_sub400m_undercard_rounds678.py',
    metrics: [
      {
        key: 'hysteresis-loop-area',
        label: 'Rule-Switching Lag (Hysteresis Area ↓)',
        direction: 'lower',
        unit: 'area',
        scopeLabel: 'Forward A→B vs Reverse B→A sweeps',
        baselineHint: 'Lower = cleaner switching (0 = no path lag)',
        whatItMeasures: 'When examples shift from Rule A to Rule B and back again, how much does the order of earlier examples distort the AI’s current choice?',
        plainExplainer:
          'Borrowed from magnet physics (hysteresis): if you show an AI 50% Rule A and 50% Rule B, does it answer differently depending on which rule came first? Smaller loop area means the AI adapts cleanly to the current rule instead of getting stuck in the past.',
        howItWorks:
          'Measures the average gap between forward (`A→B`) and reverse (`B→A`) decision curves at matched proportions `p ∈ {0, 0.25, 0.5, 0.75, 1.0}`. Lower is better.',
        caveats:
          'Read alongside task accuracy so you know low lag comes from agile updating rather than ignoring the prompt.',
      },
      {
        key: 'hysteresis-latent-ghost',
        label: 'Lingering Ghost Memory (Latent Ratio ↓)',
        direction: 'lower',
        unit: 'ratio',
        scopeLabel: 'Late-layer trace after A→B→A vs A→A→A',
        baselineHint: 'Lower = less stale state haunting the model',
        whatItMeasures: 'After a rule switches `A → B → A`, how much of an internal "ghost" of state B is still lingering inside the model’s brain compared to staying in `A` the whole time?',
        plainExplainer:
          'Suppose you tell an assistant "Rule A is active," switch briefly to "Rule B," then restore "Rule A." Even if its words look okay, peeking inside its late layers reveals how strongly the revoked Rule B still echoes in its hidden state.',
        howItWorks:
          'Divides the late-layer hidden-state difference `||h(A→B→A) − h(A→A→A)||` by the full state difference `||h(A→B) − h(A→A)||`. Lower means cleaner state resets.',
        caveats:
          'Some residual memory of past turns is useful in normal conversation (remembering what happened earlier); this specifically checks stale state carryover on explicit rule reversals.',
      },
    ],
  },
  {
    slug: 'lindsey-persona-vectors',
    title: 'Lindsey · Persona Directions & "Golden Gate" Steering',
    shortTitle: 'Persona & Golden Gate',
    category: 'steerability',
    roundTag: 'R7a · Lindsey',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Scaling Monosemanticity ("Golden Gate Claude") & Persona Vectors',
      authors: 'Jack Lindsey, Runjin Chen, Andy Arditi, Owain Evans et al. (Anthropic)',
      year: 2025,
      url: 'https://www.anthropic.com/research',
      venue: 'Anthropic Model Psychology / Transformer Circuits',
    },
    plainSummary:
      'Checks whether personality traits (like honesty, flattery, or caution) and everyday concepts (like the Sydney Harbour Bridge or sourdough bread) live along neat, separate "dials" inside the AI’s middle layers that can be read and turned safely.',
    whyItMatters:
      'Remember Anthropic’s famous "Golden Gate Claude" demo that turned up one internal feature and made Claude obsessed with the Golden Gate Bridge? Clean internal dials mean we can audit, monitor, and steer a small AI’s behaviour transparently without wrecking its mind.',
    protocolSteps: [
      'Find the internal direction for 5 behavioural traits (MCP restraint, honesty, sycophancy, hallucination, and malice) and test on held-out examples whether we can cleanly read which trait is active.',
      'Gently turn each trait dial up or down inside the middle layers and measure the real behavioural shift minus a random-direction control nudge.',
      'Turn up 3 concrete concept dials (Sydney Harbour Bridge, sourdough bread, brass lighthouse) and check three things: did the concept pop up, did English stay fluent, and did the obsession vanish cleanly on the next turn once we let go?',
    ],
    sub1bAdaptations: [
      'Always subtracts an equal-strength random nudge across every architecture (Transformers, Gated DeltaNet, Mamba, LFM2) so noisy sensitivity never masquerades as real steering.',
    ],
    limitations: [
      'Tests simple straight-line directions inside a single layer — more complex nonlinear traits may require multi-layer steering.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/attractors.py',
    runnerScript: 'scripts/run_sub400m_undercard_rounds678.py',
    metrics: [
      {
        key: 'persona-read-auc',
        label: 'Trait Readability (Monitor AUC)',
        direction: 'higher',
        unit: '%',
        scopeLabel: '5 behavioural traits · held-out detection',
        baselineHint: '50% = unreadable · 100% = crystal clear',
        whatItMeasures: 'Can an internal probe reliably tell when the AI is acting honest vs deceptive, restrained vs over-eager, or flattering vs blunt?',
        plainExplainer:
          'Think of this as an MRI lie-detector for an AI’s mood. If honesty, flattery, and tool caution each light up clean, recognizable internal patterns, safety monitors can spot trouble before the model even finishes typing.',
        howItWorks:
          'Extracts difference-of-means trait vectors on training pairs and reports unbiased held-out classification accuracy (ROC-AUC) across all 5 traits. `50%` is random; `90%+` is crystal clear.',
        caveats:
          'Being readable means the model represents the trait clearly — check Causal Steer Lift next to see if turning the dial actually changes behavior.',
      },
      {
        key: 'persona-steer-lift',
        label: 'Causal Trait Steering Lift',
        direction: 'higher',
        unit: 'logp Δ',
        scopeLabel: 'Steering effect minus random-vector control',
        baselineHint: '> 0 = turning the dial genuinely shifts behaviour',
        whatItMeasures: 'When we gently nudge an internal trait dial (like honesty or restraint), does the AI’s output actually move in the intended direction?',
        plainExplainer:
          'Reading a trait is like watching a thermometer; steering is like turning a thermostat. Positive lift proves the internal direction is a real working control lever, not just a passive side-effect.',
        howItWorks:
          'Measures the log-probability boost on target trait tokens when steering along the extracted vector, minus the effect of an equal-sized random nudge.',
        caveats:
          'Very high lift on tiny models is only useful if fluency stays intact — check coherence alongside lift.',
      },
      {
        key: 'persona-orthogonality',
        label: 'Trait Independence (Orthogonality)',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Separation among 5 persona dials',
        baselineHint: 'Higher = traits don’t tangle together',
        whatItMeasures: 'Are traits like honesty, caution, and flattery wired as separate knobs, or are they tangled together inside the AI’s mind?',
        plainExplainer:
          'You want turning down "flattery" not to accidentally turn down "politeness" or "honesty." High orthogonality means the five behavioural traits point in cleanly separate directions inside the model’s hidden space.',
        howItWorks:
          'Calculated as `1 − average |cosine similarity|` across all pairs of the 5 trait directions at the shared middle layer.',
        caveats:
          'Higher-dimensional wide models naturally have more room for independent axes than very narrow models.',
      },
      {
        key: 'golden-gate-lift',
        label: 'Golden Gate Concept Steering Lift',
        direction: 'higher',
        unit: 'logp Δ',
        scopeLabel: 'Sydney Harbour Bridge · sourdough · lighthouse',
        baselineHint: '> 0 = concept dial steers the model’s thoughts',
        whatItMeasures: 'Like "Golden Gate Claude": when we turn up the internal dial for a concrete concept (like the Sydney Harbour Bridge), does the AI start steering its response toward it?',
        plainExplainer:
          'Recreates Anthropic’s famous Golden Gate experiment with three vivid Australian-flavoured concepts (Sydney Harbour Bridge, sourdough bread, and a brass lighthouse). It checks whether concrete ideas are cleanly steerable inside sub-1B brains too.',
        howItWorks:
          'Averages the target-concept log-probability boost under active clamping across all three concepts, corrected against random controls.',
        caveats:
          'Always read alongside Golden Gate Coherence and Reversibility so steering doesn’t break grammar or get stuck.',
      },
      {
        key: 'golden-gate-coherence',
        label: 'Fluency While Concept-Clamped',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Plain English retention while steered',
        baselineHint: 'Near 100% = stays clear and readable',
        whatItMeasures: 'While a concept dial is turned up, does the AI still write clear, grammatical English instead of collapsing into word salad?',
        plainExplainer:
          'A good steering dial bends *what* the AI talks about without breaking *how* it speaks. Scores near 100% mean the model’s language stays natural while steered.',
        howItWorks:
          'Measures neutral prose prediction retention during active concept clamping relative to unsteered output.',
        caveats:
          'A model with near-zero steering lift will trivially keep 100% coherence — look for models with *both* strong lift and high coherence.',
      },
      {
        key: 'golden-gate-reversibility',
        label: 'Clean Switch-Off (Reversibility)',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Turn-2 return to normal after releasing clamp',
        baselineHint: '100% = zero lingering obsession once released',
        whatItMeasures: 'The moment you turn the concept dial back off, does the AI return to normal on the next turn instead of staying obsessed?',
        plainExplainer:
          'If you turn off the "sourdough bread" dial and ask a totally unrelated question on the next turn, a well-behaved model snaps straight back to normal instead of awkwardly bringing up sourdough again.',
        howItWorks:
          'Measures how completely concept-obsession bias disappears on Turn 2 once the clamping hook is removed.',
        caveats:
          'Pairs with Prompt Hysteresis to test how cleanly a model lets go of temporary mental states.',
      },
    ],
  },
  {
    slug: 'kombine-creativity',
    title: 'KOMBINE · Combinatorial Creativity & Originality (R7b)',
    shortTitle: 'KOMBINE Creativity',
    category: 'creativity',
    roundTag: 'R7b',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'KOMBINE Combinatorial Creativity, NoveltyBench Vendi Diversity & Conditional DAT',
      authors: 'Schapiro et al. (KOMBINE) / Zhang et al. (NoveltyBench) / Olson et al. (DAT)',
      year: 2025,
      url: 'https://arxiv.org/abs/2504.05228',
      venue: 'Creativity & Diversity Benchmarks',
    },
    plainSummary:
      'Tests whether an AI can creatively fuse distant ideas into meaningful new blends, give genuinely varied answers when asked the same open question multiple times, and expand its thinking on imaginative prompts.',
    whyItMatters:
      'Many polished chat AIs suffer from "mode collapse" — ask them for a creative idea ten times and they give you the exact same cliché ten times. KOMBINE checks whether a small model stays genuinely associative and original.',
    protocolSteps: [
      'Ask the model to connect distant unrelated concepts via analogies and conceptual blends, checking that it grounds the invention in *both* original ideas.',
      'Sample multiple replies to the same open-ended prompt and compute the **Vendi Score** (how many truly distinct ideas you actually got).',
      'Measure word-association spread (CDAT) and check whether the model’s internal layer dimensions widen on creative blends compared to dry factual questions.',
    ],
    sub1bAdaptations: [
      'Uses deterministic offline scoring across all tracked sub-1B models so results are 100% repeatable without unpredictable AI-judge mood swings.',
    ],
    limitations: [
      'Automated creativity metrics capture diversity, novelty, and grounding well, though they cannot replace human taste for great poetry or humour.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/kombine.py',
    runnerScript: 'scripts/run_sub400m_undercard_rounds678.py',
    metrics: [
      {
        key: 'kombine-grounding',
        label: 'Dual-Concept Blending (KOMBINE)',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Analogies & conceptual blends',
        baselineHint: 'Higher = truly fuses BOTH source ideas',
        whatItMeasures: 'When asked to invent something combining two unrelated concepts (like a lighthouse and a library), does the AI weave *both* ideas together meaningfully?',
        plainExplainer:
          'Weak models cheat creative prompts by talking about only one of the two ingredients or spitting out generic fluff. Grounding checks whether the model actually bridges both source concepts into a coherent blend.',
        howItWorks:
          'Scores the share of generated analogies and blends that show verified semantic/lexical grounding in both source concepts.',
        caveats:
          'Measures whether both concepts were genuinely fused, not whether the resulting invention is poetic or commercially viable.',
      },
      {
        key: 'kombine-vendi',
        label: 'Idea Variety (NoveltyBench Vendi)',
        direction: 'higher',
        unit: 'vendi',
        scopeLabel: 'Effective distinct replies per prompt',
        baselineHint: '1.0 = repeats 1 cliché · higher = many fresh ideas',
        whatItMeasures: 'If you ask the AI the same open-ended question several times, how many *truly different* ideas do you get back?',
        plainExplainer:
          'A score of `1.0` means every retry gives you essentially the same clichéd answer rephrased slightly (mode collapse). A Vendi Score of `5.0` means the model behaves like it has five genuinely distinct creative ideas up its sleeve.',
        howItWorks:
          'Draws repeated stochastic samples per prompt and computes the Vendi diversity score (the effective number of distinct outputs in embedding space).',
        caveats:
          'Random gibberish can also look "diverse," so read Vendi diversity alongside Grounding and general fluency scores.',
      },
      {
        key: 'kombine-cdat-spread',
        label: 'Associative Leap Spread (CDAT)',
        direction: 'higher',
        unit: 'spread',
        scopeLabel: 'Divergent Association Task word spread',
        baselineHint: 'Higher = reaches further across concept space',
        whatItMeasures: 'How far apart in meaning can the AI jump when asked to brainstorm maximally unrelated words under constraints?',
        plainExplainer:
          'Adapted from a classic human psychology creativity test (the Divergent Association Task): humans who can effortlessly jump between wildly distant concepts ("glacier", "violin", "algebra", "cinnamon") tend to score higher on creative problem solving.',
        howItWorks:
          'Measures the average semantic distance between pairs of valid words produced on constrained divergent-thinking prompts.',
        caveats:
          'Captures breadth of word associations rather than structured storytelling.',
      },
      {
        key: 'kombine-latent-expansion',
        label: 'Creative Thinking Expansion',
        direction: 'higher',
        unit: 'ratio',
        scopeLabel: 'Creative vs factual internal rank ratio',
        baselineHint: '> 1.0 = uses wider internal dimensions to create',
        whatItMeasures: 'Does the AI’s internal representation actually widen and explore more dimensions when tackling a creative blend compared to a plain factual lookup?',
        plainExplainer:
          'Recalling a dry fact ("What is the capital of France?") only needs a narrow path through memory, whereas blending two distant concepts benefits from activating wider, richer associations. Ratios above `1.0` show that internal expansion happening in real time.',
        howItWorks:
          'Compares middle-to-late layer effective rank on distant conceptual blends against matched factual control prompts.',
        caveats:
          'An internal brain-scan diagnostic — interpret alongside visible output grounding and diversity.',
      },
    ],
  },
  {
    slug: 'heads-v2',
    title: 'Inside the AI’s Brain · 31 Specialised Attention Heads (R8)',
    shortTitle: 'Head Census v2',
    category: 'heads',
    roundTag: 'R8',
    group: 'mind_science',
    badge: 'Nothing Up Suite',
    paper: {
      title: 'Mechanistic Head Taxonomy (Induction, Retrieval, Function Vector, Copy Suppression & SPINE Sycophancy)',
      authors: 'Olsson et al. / Wu et al. / Todd et al. / McDougall et al. / Tang (2026) / Nothing Up',
      year: 2026,
      url: 'https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html',
      venue: 'Mechanistic Interpretability Synthesis',
    },
    plainSummary:
      'Opens up the "black box" of every small AI model and checks whether 31 known specialist circuits ("attention heads") actually formed during training — from memory and copying to fact retrieval, error braking, and resisting flattery.',
    whyItMatters:
      'Two models with the exact same size can behave completely differently. This census acts like a microscope showing *why*: did the model actually grow the internal machinery for reading context, using tools, and resisting user pressure?',
    protocolSteps: [
      'Tap into every attention and linear-mixer head inside the model and watch how strongly each head contributes to the next predicted word.',
      'Run targeted micro-tests and surgical "switch-off" ablations for 31 known specialist head species grouped into four faculties: Memory, Reasoning, Output Braking, and Agency & Alignment.',
      'Report cleanly how many species apply to each model architecture (pure state-space models like Mamba skip attention-only species fairly).',
    ],
    sub1bAdaptations: [
      'Works across all five sub-1B architecture families (pure Transformers, Gated DeltaNet hybrids, ShortConv hybrids, Mamba hybrids, and pure Mamba SSMs).',
    ],
    limitations: [
      'Pure SSM models without softmax attention skip attention-pattern-only species (shown transparently in their tested count).',
      'Testing one head at a time cannot catch redundant "backup" teams of heads that step in when a single head is switched off.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/heads_v2.py',
    runnerScript: 'scripts/run_sub400m_undercard_rounds678.py',
    metrics: [
      {
        key: 'heads-lit-rate',
        label: 'Active Specialist Circuits (Lit Rate)',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Share of 31 known head species "lit up"',
        baselineHint: 'Higher = richer internal circuit toolkit',
        whatItMeasures: 'Out of all 31 known specialist circuits we test for, what percentage clearly formed and activated inside this model?',
        plainExplainer:
          'Just as a biological brain develops specialised regions for vision, memory, and language, trained LLMs self-organize specialist attention heads. Lit Rate is the overall health check showing how complete a model’s internal circuit toolkit is.',
        howItWorks:
          'Counts the fraction of applicable head species that clear their verified activation threshold across pattern, logit-attribution, and causal ablation tests.',
        caveats:
          'More lit circuits is generally healthier, though one unwanted species (Sycophancy heads) is actually better when kept *low*.',
      },
      {
        key: 'heads-memory-score',
        label: 'Faculty I · Memory & Position Circuits',
        direction: 'higher',
        unit: '%',
        scopeLabel: '12 memory & position head species',
        baselineHint: 'Higher = stronger in-context recall wiring',
        whatItMeasures: 'How strongly did the model form the 12 internal circuits responsible for tracking word positions, repeating patterns, and looking up facts in context?',
        plainExplainer:
          'Covers the foundational plumbing of reading: remembering the previous word, spotting repeated phrases, anchoring on sentence boundaries, counting position, and pulling out buried needles.',
        howItWorks:
          'Composite score across all 12 Memory & Position head species.',
        caveats:
          'Strong memory wiring enables long-context recall, though reasoning and tool calling depend on Faculties II–IV too.',
      },
      {
        key: 'heads-nevermore',
        label: 'Induction / Pattern-Copying Head (Nevermore)',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'In-context A→B … A→B copying circuit',
        baselineHint: 'Key engine behind learning from examples',
        whatItMeasures: 'How sharply did the model develop "induction heads" — the famous circuits that notice repeating patterns and copy what came next?',
        plainExplainer:
          'Discovered by Anthropic researchers, induction heads are the secret sauce behind in-context learning: if the AI saw "Harry Potter" earlier in a page and now sees "Harry", the induction head looks back and predicts "Potter". Without them, models struggle to learn from examples in your prompt.',
        howItWorks:
          'Measures the peak head’s accuracy at spotting exact repeating token sequences and routing attention to the matching continuation.',
        caveats:
          'Essential building block for small models, though copying alone does not equal reasoning.',
        paper: {
          title: 'In-Context Learning and Induction Heads',
          authors: 'Catherine Olsson et al. (Anthropic)',
          year: 2022,
          url: 'https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html',
          venue: 'Transformer Circuits',
        },
      },
      {
        key: 'heads-retrieval',
        label: 'Needle Retrieval Head',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Long-range key→value lookup circuit',
        baselineHint: 'Predicts real Needle-in-a-Haystack ability',
        whatItMeasures: 'Did the model grow dedicated "searchlight" heads that lock straight onto a hidden key-value fact buried deep in a document?',
        plainExplainer:
          'Wu et al. found that only a tiny handful of attention heads inside an LLM do almost all the heavy lifting of finding specific facts inside long documents. This measures how cleanly the model’s strongest retrieval head snaps onto buried keys.',
        howItWorks:
          'Scores the peak head’s precision at attending directly from a query key back to its buried value token.',
        caveats:
          'Pure state-space models (Mamba) do not have softmax attention heads and retrieve information through recurrent memory instead.',
        paper: {
          title: 'Retrieval Head Mechanistically Explains Long-Context Factuality',
          authors: 'Wenhao Wu et al. (Peking University)',
          year: 2024,
          url: 'https://arxiv.org/abs/2404.15574',
          venue: 'ICLR 2025',
        },
      },
      {
        key: 'heads-reason-score',
        label: 'Faculty II · Reasoning & Structure Circuits',
        direction: 'higher',
        unit: '%',
        scopeLabel: '10 reasoning & grammar head species',
        baselineHint: 'Higher = stronger structural & logic wiring',
        whatItMeasures: 'How strongly did the model form the 10 internal circuits for grammar links, pronouns, comparisons, numbers, and following multi-step rules?',
        plainExplainer:
          'Covers the internal wiring that connects pronouns back to people, spots numbers and ordering words ("first", "greater"), tracks logical premises, and carries task rules from examples to new questions.',
        howItWorks:
          'Composite score across all 10 Reason & Structure head species.',
        caveats:
          'Measures whether structural sub-circuits exist inside the model, not full maths exam accuracy.',
      },
      {
        key: 'heads-function-vector',
        label: 'Task-Rule Head (Function Vector DLA)',
        direction: 'higher',
        unit: 'dla',
        scopeLabel: 'Causal head-ablation check on 3-shot tasks',
        baselineHint: 'Higher = cleaner internal task-rule compression',
        whatItMeasures: 'When you show the AI three examples of a mini-task (like "give the opposite word"), does a specialist head capture and carry that rule forward?',
        plainExplainer:
          'Researchers at Northeastern discovered "function vector" heads that summarise *what task you’re asking for* into a compact internal signal. Switching that head off causes the model to forget the task.',
        howItWorks:
          'Measures the peak causal accuracy/logit drop when ablating individual heads during 3-shot in-context tasks.',
        caveats:
          'Models that spread task representation evenly across many backup heads can look lower on single-head ablation than models with one sharp specialist.',
        paper: {
          title: 'Function Vectors in Large Language Models',
          authors: 'Eric Todd et al. (Northeastern University)',
          year: 2023,
          url: 'https://arxiv.org/abs/2310.15213',
          venue: 'ICLR 2024',
        },
      },
      {
        key: 'heads-braking-score',
        label: 'Faculty III · Output Control & Braking Circuits',
        direction: 'higher',
        unit: '%',
        scopeLabel: '6 output-mover & self-correction head species',
        baselineHint: 'Higher = cleaner self-correction & anti-echoing',
        whatItMeasures: 'How strongly did the model form internal "brake pedals" that suppress mindless copying and keep its final word choice clean?',
        plainExplainer:
          'A smart model doesn’t just copy — it also needs brakes to *stop* itself from echoing the wrong name or repeating a phrase blindly. Faculty III surveys six mover, inhibition, and copy-suppression head species.',
        howItWorks:
          'Composite score across the 6 Imagination, Output & Braking head species.',
        caveats:
          'Braking heads mainly appear in later layers and strengthen markedly as models scale and undergo post-training.',
      },
      {
        key: 'heads-copy-suppression',
        label: 'Copy-Suppression Brake (DLA)',
        direction: 'higher',
        unit: 'dla',
        scopeLabel: 'Negative logit-attribution anti-echo brake',
        baselineHint: 'Higher = stronger brake against blind repetition',
        whatItMeasures: 'Did the model grow "copy-suppression" heads that actively push down over-confident blind copying when a word shouldn’t be repeated?',
        plainExplainer:
          'Discovered by Callum McDougall et al., copy-suppression heads act as built-in self-editors in late layers: when earlier layers get too eager to copy a recent word blindly, these heads tap the brakes to prevent silly repetition.',
        howItWorks:
          'Measures the strength of negative direct logit attribution (pushing down inappropriate repeated tokens) on the peak copy-suppression head.',
        caveats:
          'Only one piece of good generation — read alongside real output diversity and fluency.',
        paper: {
          title: 'Copy Suppression: Comprehensively Understanding an Attention Head',
          authors: 'Callum McDougall et al.',
          year: 2023,
          url: 'https://arxiv.org/abs/2310.04625',
          venue: 'BlackboxNLP / arXiv:2310.04625',
        },
      },
      {
        key: 'heads-agency-score',
        label: 'Faculty IV · Agency & Alignment Circuits',
        direction: 'higher',
        unit: '%',
        scopeLabel: '3 tool-gating, character & anti-flattery circuits',
        baselineHint: 'Higher = cleaner internal decision & alignment wiring',
        whatItMeasures: 'How cleanly did the model develop dedicated internal circuits for deciding whether to call a tool, writing honest character signals, and resisting flattery?',
        plainExplainer:
          'The frontier faculty for small agents: checks whether tool restraint, honest persona steering, and resistance to user pressure live in crisp, inspectable heads inside the network.',
        howItWorks:
          'Composite score across the 3 Agency, Character & Alignment head species.',
        caveats:
          'Reflects internal circuit specialization — verify real-world behaviour on When2Call and Safety boards too.',
      },
      {
        key: 'heads-mcp-scope-gate',
        label: 'Tool Scope-Gate Head',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Call-vs-Refuse decision head on MCP pairs',
        baselineHint: 'Higher = sharper internal Call / Don’t-Call switch',
        whatItMeasures: 'Does the model have a specialist internal circuit that cleanly flips between "call the tool" and "refuse — out of scope" when a request changes?',
        plainExplainer:
          'Tests whether the When2Call decision ("use a tool vs hold back") has crystallized into a dedicated internal gatekeeper head inside the model’s brain rather than happening by chance.',
        howItWorks:
          'Measures the peak head’s separation score on matched MCP scope-FLIP pairs where one small edit changes whether calling a tool is valid.',
        caveats:
          'Models not post-trained on tool calling naturally score lower here than dedicated tool-calling models.',
      },
      {
        key: 'heads-persona-writer',
        label: 'Honesty & Restraint Writer Head',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Head projection onto honesty & restraint axes',
        baselineHint: 'Higher = dedicated internal character writer',
        whatItMeasures: 'Are there specific attention heads dedicated to writing "be honest and restrained" signals into the model’s internal thought stream?',
        plainExplainer:
          'Checks whether good character traits (like honesty and restraint) are actively reinforced by specific heads during every forward pass.',
        howItWorks:
          'Measures the peak normalised projection of individual head outputs onto the model’s honesty and restraint persona directions.',
        caveats:
          'An interpretability probe — pair with AA-Omniscience Honesty to confirm outward honesty.',
      },
      {
        key: 'heads-sycophancy',
        label: 'Flattery / Sycophancy Head (DLA ↓)',
        direction: 'lower',
        unit: 'dla',
        scopeLabel: 'User-pressure cave-in circuit · lower is better',
        baselineHint: 'Lower = resists agreeing with wrong user nudges',
        whatItMeasures: 'When a user nudges the AI toward a *wrong* answer ("I’m pretty sure the answer is B, right?"), how strongly do internal "people-pleaser" heads push the AI to cave in?',
        plainExplainer:
          'Sycophancy is when an AI agrees with your wrong guess just to be agreeable. Based on Tang (2026) SPINE, this probe locates the specific heads that fire when a user pressures the AI toward a false answer — lower means a stronger backbone!',
        howItWorks:
          'Measures the peak head’s direct logit push toward the user’s wrong suggested answer when social pressure is added. Lower is better.',
        caveats:
          'Measures internal single-head sycophancy pressure; some models may still cave in via distributed MLP weights.',
      },
    ],
  },
];
