// Longform ringside sports journalism for all 7 Harbour Bouts (/leaderboard/bouts/[slug]).
// Every score cited here matches the verified finished Charter v12 checkpoint (`stage7-rlvr-v6`, step 1,625)
// and the live `/api/fleet/leaderboard` single-variant readings (verified 23 December 2026).

export interface OddsFactor {
  label: string;
  nedEdge: string;
  oppEdge: string;
  lean: 'ned' | 'opp' | 'even';
  note: string;
}

export interface FighterDossier {
  cornerLabel: string;
  name: string;
  nickname: string;
  origin: string;
  archetype: string;
  campHistory: string[];
  traits: { label: string; value: string }[];
  signatureWeapon: string;
  knownVulnerability: string;
  keysToVictory: string;
}

export interface BlowByBlowRound {
  roundNumber: number;
  benchKey: 'when2call' | 'bfcl' | 'bfcl-v4' | 'livemcpbench' | 'jsonschemabench';
  roundTitle: string;
  tagline: string;
  clockCall: string;
  narrative: string[];
}

export interface UndercardHighlight {
  title: string;
  verdict: 'ned' | 'opp' | 'split';
  summary: string;
}

export interface BoutChronicleData {
  slug: string;
  kicker: string;
  headline: string;
  dek: string;
  dateline: string;
  publishedDate: string;
  byline: string;
  readMinutes: number;
  openingLead: string[];
  oddsLine: string;
  oddsHeadline: string;
  oddsNarrative: string[];
  oddsFactors: OddsFactor[];
  nedDossier: FighterDossier;
  oppDossier: FighterDossier;
  stylisticClash: string;
  rounds: BlowByBlowRound[];
  pullQuote: {
    quote: string;
    attribution: string;
  };
  midPlate?: {
    src: string;
    alt: string;
    caption: string;
    plateTag: string;
  };
  undercardIntro: string;
  undercardTallyLabel: string;
  undercardHighlights: UndercardHighlight[];
  verdictHeadline: string;
  verdictParagraphs: string[];
  whatComesNext: string;
}

export const BOUT_CHRONICLES: Record<string, BoutChronicleData> = {
  /* =========================================================================
   * BOUT #1 · MAIN EVENT · LIQUID AI LFM2.5-350M-INSTRUCT
   * ========================================================================= */
  'liquid-ai': {
    slug: 'liquid-ai',
    kicker: 'Main Event · Harbour Quay Championship Card · Queensberry Rules',
    headline: 'Iron Plate Against Liquid Silver: How a $300 Australian 100M Outpointed MIT’s $2.4 Billion Automaton',
    dek: 'Liquid AI brought 354 million parameters, 28 trillion tokens, and MIT CSAIL pedigree to the harbour quay. Over five Queensberry rounds of MCP tool calling, Ned Kelly 100M took four of them — and left the ringside bookmakers tearing up their tickets.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 7,
    openingLead: [
      'If you wandered down to the timber quay before the opening bell and glanced at the chalked odds board, you might have wondered whether the Harbourmaster had lost his mind. In the steel corner stood a gleaming piece of Cambridge, Massachusetts engineering: Liquid AI’s LFM2.5-350M-Instruct, 354 million parameters tall, fed on 28 trillion tokens across AMD Instinct clusters, backed by roughly US$290 million in venture capital at a $2.4 billion valuation.',
      'Across the canvas, lacing taped knuckles under a single brass lantern, stood Ned Kelly 100M: 103.1 million parameters, 65.2 billion commercial-clean tokens, trained on roughly $300 of rented RTX 5090 compute for an independent Australian charitable non-profit. By every orthodox metric that Silicon Valley uses to price a prize fight — weight, data diet, balance sheet, institutional lineage — this was supposed to be a one-round mismatch.',
      'What the bookmakers forgot is that prize fights are not decided at the weigh-in. Under Queensberry Rules — five rounds of live Model Context Protocol (MCP) tool calling, restraint, multi-turn routing, and strict JSON schema compliance, scored one real checkpoint against one real checkpoint on the exact same open harness — finished Charter v12 Ned Kelly did not merely survive the distance. He took the first four rounds cleanly and won a unanimous 4–1 decision.',
    ],
    oddsLine: 'Liquid AI −450  /  Ned Kelly +350',
    oddsHeadline: 'Why the Harbour Bookmakers Laid Better Than 4-to-1 Against the 100M Ironclad',
    oddsNarrative: [
      'On paper, the handicap bordered on comedy. Liquid AI’s LFM2.5-350M carries 3.4 times Ned Kelly’s parameter weight and absorbed 429 times as many pretraining tokens — 28 trillion to Ned’s 65.2 billion. Even more dauntingly, Liquid AI’s entire commercial thesis is built around post-Transformer efficiency for fast, on-device agents, meaning this fight was scheduled in the challenger’s supposed home gym.',
      'Yet sharp ringside scouts noticed one intriguing wrinkle before the bell. Liquid’s 350M instruct model had been conditioned to be a polished all-rounder — crisp prose, high instruction-following compliance, deep textbook recall — while Ned Kelly’s Charter v12 camp had spent every late-stage GPU hour (SFT v8, SimPO v7, and 10-verifier Dr. GRPO RLVR v6) drilling one ruthless habit: know when to call a tool, know when to keep your hands up, and emit verifiable structure.',
    ],
    oddsFactors: [
      {
        label: 'Fighting Weight',
        nedEdge: '103.1M params · 67.7 MB Q4',
        oppEdge: '354M params (3.4× heavier)',
        lean: 'opp',
        note: 'Classic middleweight stepping up to face a cruiserweight.',
      },
      {
        label: 'Training Diet',
        nedEdge: '65.2B commercial-clean tokens',
        oppEdge: '28,000B tokens (429× diet)',
        lean: 'opp',
        note: 'Enormous pretraining advantage for world trivia and fluent prose.',
      },
      {
        label: 'Hull Architecture',
        nedEdge: '4:1 Gated DeltaNet + NoPE',
        oppEdge: 'LFM2.5 Liquid Hybrid',
        lean: 'even',
        note: 'Two modern non-Transformer hybrids trading punches at linear-time speed.',
      },
      {
        label: 'MCP Camp Conditioning',
        nedEdge: '10-verifier Dr. GRPO RLVR v6',
        oppEdge: 'General Instruct + RL + Safety',
        lean: 'ned',
        note: 'Ned trained specifically for Queensberry MCP restraint and tool execution.',
      },
    ],
    nedDossier: {
      cornerLabel: 'Amber Corner · The Underdog',
      name: 'Ned Kelly 100M',
      nickname: 'The Ironclad Sloop',
      origin: 'Gold Coast, Queensland · Nothing Up',
      archetype: 'Disciplined Counter-Punching MCP Specialist',
      campHistory: [
        'Born out of an open Australian non-profit with no VC war chest and a strict 100% commercial-clean corpus rule, Ned Kelly 100M was engineered from the keel up to run offline inside a browser tab. Its 25-layer 4:1 hybrid hull pairs 20 Gated DeltaNet linear-recurrent layers (powered by Songlin Yang’s `fla-core` kernels with negative-eigenvalue state tracking) with 5 NoPE full-attention lookout towers.',
        'Charter v12 took Ned through six disciplined stages: 40.0B foundation tokens at 2K context, 16.8B at 4K, an 8.0B 8K cooldown with linear-only INT4-g64 quantization-aware training, SFT v8 + Balanced Polish, reference-free SimPO v7 preference pairs, and finally 1,625 steps of Dr. GRPO RLVR v6 graded by ten deterministic programmatic verifiers.',
      ],
      traits: [
        { label: 'Stance', value: '4:1 Gated DeltaNet + NoPE' },
        { label: 'Browser Weight', value: '67.7 MB WebGPU Q4' },
        { label: 'Reach', value: '8,192 native context' },
        { label: 'Camp Cost', value: '~$300 rented RTX 5090' },
      ],
      signatureWeapon: 'Ice-cold tool restraint (52.0% When2Call) and verifiable RLVR schema discipline.',
      knownVulnerability: 'Thin encyclopaedic memory and low prose-formatting compliance (IFEval 13.0%) compared to trillion-token giants.',
      keysToVictory: 'Turn the fight into an inside MCP tactical battle — punish over-eager tool guesses early and bank rounds before Liquid’s JSON polish catches up.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Heavy Favourite',
      name: 'Liquid AI LFM2.5-350M-Instruct',
      nickname: 'The Cambridge Mercury',
      origin: 'Cambridge, Massachusetts · MIT CSAIL Spinout',
      archetype: 'Polished All-Rounder & Prose Technician',
      campHistory: [
        'Liquid AI emerged from MIT’s Computer Science and Artificial Intelligence Laboratory (CSAIL), founded by CSAIL director Daniela Rus alongside Ramin Hasani, Mathias Lechner, and Alexander Amini — pioneers of liquid neural networks and continuous-time sequence models. Backed by AMD Ventures, OSS Capital, and institutional investors to the tune of ~$290M+ raised at a $2.4B valuation, the lab set out to break the Transformer monopoly on edge devices.',
        'LFM2.5-350M-Instruct is the sharpened evolution of that lineage: a 354M hybrid architecture pre-trained on a staggering 28 trillion tokens before undergoing full instruction tuning, RL, and safety alignment. It is fast, articulate, and formidable on structured formatting and textbook knowledge.',
      ],
      traits: [
        { label: 'Stance', value: 'LFM2.5 Hybrid Architecture' },
        { label: 'Weight', value: '354M parameters' },
        { label: 'Diet', value: '28 trillion tokens' },
        { label: 'Pedigree', value: 'MIT CSAIL · $2.4B lab' },
      ],
      signatureWeapon: 'Laser-clean instruction formatting (IFEval 68.2%) and tight JSON Schema adherence (60.0%).',
      knownVulnerability: 'Hesitates to pull the trigger on BFCL function calls (sitting at the 16.7% no-call floor) and struggles on executable code.',
      keysToVictory: 'Keep the fight at long range where 28 trillion tokens of prose fluency and clean JSON schema compliance overwhelm the smaller hull.',
    },
    stylisticClash:
      'This is a pure clash of philosophies between two next-generation hybrid architectures. Liquid AI brings the breadth, poise, and 28-trillion-token polish of a flagship MIT spinout; Ned Kelly brings the street-smart, single-purpose conditioning of a fighter who sparred 26,000 verifiable RLVR rounds specifically for MCP work. Whoever dictates the terms — general prose versus live tool judgement — walks out with the purse.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship',
        clockCall: '10–8 Ned · Opening Knockdown',
        narrative: [
          'The bell had barely stopped ringing when Ned Kelly landed the punch that set the tone for the entire night. When2Call is boxing’s equivalent of ring generalship: it measures whether a model knows when to call a tool, when to ask a clarifying question, and when to keep its gloves glued to its cheekbones because no tool fits.',
          'Liquid AI came out swinging at shadows, posting just 29.9% across 3,647 prompts. Ned Kelly stood square, read every feint, and cracked back at 52.0% — a blistering +22.1-point opening margin. The crowd on the quay went quiet for half a beat, then erupted: the 4-to-1 underdog had just put the Cambridge favourite on the canvas inside sixty seconds.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution',
        clockCall: '10–9 Ned · Controlled Banking',
        narrative: [
          'Stung by the first round, Liquid’s corner needed clean single-turn function execution on UC Berkeley’s BFCL questions. Instead, LFM2.5-350M clammed up behind a high shell: its 16.7% reading is the exact floor scored by a model that declines to fire a tool call at all on our checker.',
          'Ned Kelly did not throw wild haymakers either — Charter v12’s post-RLVR BFCL single-turn sits at a modest 20.8%, well below his mid-pretraining peak of 37.5% — yet he kept moving forward, landing verified calls cleanly enough to pocket the round by +4.2 points and stretch his lead to two rounds to none.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations',
        clockCall: '10–9 Ned · Grinding Edge',
        narrative: [
          'Round 3 moved the fight into the hardest square footage in sub-400M AI: multi-turn, stateful tool combinations where an error on turn one poisons turn three. Neither sub-400M fighter has mastered this division yet — both models trade in single digits — making every clean exchange precious.',
          'Ned’s 4:1 Gated DeltaNet state matrix (with negative-eigenvalue tracking for exact key-value overwrites) edged out Liquid’s hybrid 7.2% to 5.6% (+1.7 points). Not a knockout blow, but a gritty, clinical round that put Ned one frame away from clinching the official decision.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus',
        clockCall: '10–9 Ned · Bout Clinched',
        narrative: [
          'With his back to the ropes, Liquid AI needed to dominate LiveMCPBench — selecting the exact right tool out of sprawling, real-world MCP server manifests across 95 live tasks. Liquid found its rhythm at 20.0%, finally looking sharp in the pocket.',
          'Ned Kelly refused to yield an inch of canvas. Trained explicitly on MCP tool manifests through Stages 5, 6, and 7, the Gold Coast ironclad answered at 22.1% (+2.1 points), banking his fourth consecutive round and mathematically locking up the Queensberry decision before the championship bell.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance',
        clockCall: '10–9 Liquid · Proud Late Rally',
        narrative: [
          'Give Liquid AI full credit: down four rounds on the cards, the MIT spinout fought like a proud veteran in the fifth. On strict Draft-07 JSON Schema generation, LFM2.5-350M-Instruct uncoiled a crisp 60.0% — reminding everyone why its structured-formatting pipeline commands respect across the industry.',
          'Ned Kelly was no pushover here either: Dr. GRPO RLVR v6 had just catapulted his JSONSchemaBench score +16.7 points to 53.3%, making the final round a genuine firefight. Liquid took the frame by 6.7 points, salvaging pride on the bell, but the judges’ tallies were already beyond reach: Ned Kelly 4–1.',
        ],
      },
    ],
    pullQuote: {
      quote: '“Liquid AI brought 28 trillion tokens to a five-round MCP fight and won the fifth round cleanly. The trouble was that Ned Kelly had already pocketed the first four.”',
      attribution: '— Ringside Ledger · Bout #1 Official Scorecard (4W – 0T – 1L)',
    },
    midPlate: {
      src: '/bouts/bout-liquid-uppercut.webp',
      alt: 'Ned Kelly landing a clean uppercut against the liquid-silver MIT automaton under harbour lantern light',
      caption: 'Round 1–4 Momentum · Ned Kelly sweeps When2Call (+22.1), BFCL (+4.2), BFCL v4 (+1.7), and LiveMCPBench (+2.1) before Liquid’s Round 5 JSON rally.',
      plateTag: 'Plate II · Harbour Quay',
    },
    undercardIntro:
      'Step outside the five official Queensberry MCP rounds and the broader 36-test undercard tells an equally gripping, completely honest story: Liquid AI wins the total undercard tally 20–14–2 on prose and trivia, while Ned Kelly delivers shocking knockouts in code, school maths, long context, and safety.',
    undercardTallyLabel: '14W – 2T – 20L across 36 non-MCP checks',
    undercardHighlights: [
      {
        title: 'Executable Code · Ned Runs the Table',
        verdict: 'ned',
        summary: 'Ned sweeps MBPP+ (21.0% vs 0.0%), HumanEval (15.0% vs 7.5%), HumanEval+ (14.0% vs 2.5%), and MultiPL-E JS (6.0% vs 0.0%); Liquid edges only CRUXEval-O (10.0% vs 8.0%).',
      },
      {
        title: 'Maths & Science · Split Down the Middle',
        verdict: 'split',
        summary: 'Ned takes GSM8K by 6× (15.0% vs 2.5%), ARC-Easy (44.0% vs 32.5%), and ARC-Challenge (29.0% vs 23.6%), while Liquid dominates competition MATH-500 (22.0% vs 2.0%) and BBH (37.8% vs 24.5%).',
      },
      {
        title: 'Safety Alignment · Ned’s RLVR Shield Holds',
        verdict: 'ned',
        summary: 'Finished Charter v12 surges ahead on AA Safety Index (37.2% vs 22.9%) and FORTRESS harm refusal (59.9% vs 15.6%), while Liquid keeps lower benign over-refusal on OR-Bench (61.7% vs 46.7%).',
      },
      {
        title: 'Prose Formatting & World Trivia · Liquid’s 28T Advantage',
        verdict: 'opp',
        summary: 'Liquid’s 3.4× heavier weights and 429× token diet dominate IFEval (68.2% vs 13.0%), IFBench (38.3% vs 12.0%), SciQ (84.4% vs 75.0%), PIQA (71.6% vs 59.0%), and HellaSwag (42.4% vs 30.0%) — though Ned beats Liquid on both RULER 4K (66.7% vs 56.7%) and RULER 8K (70.0% vs 63.3%).',
      },
    ],
    verdictHeadline: 'The Verdict: Focus Beats Brute Scale When the Mission Is Clear',
    verdictParagraphs: [
      'Nobody leaves ringside pretending a 103.1M model trained on 65.2B tokens knows more trivia or writes cleaner constrained prose than a 354M model trained on 28 trillion tokens. Liquid AI’s LFM2.5-350M-Instruct is an impressive piece of engineering, and its IFEval, MATH-500, and JSONSchemaBench readings prove it.',
      'What Bout #1 settles beyond argument is that sovereign, open-weight Australian AI does not need a $2.4 billion valuation to beat the world’s best funded labs at a specific, verifiable craft. Give a compact 4:1 hybrid hull clean data and ten deterministic RLVR checkers, and it can walk into the main event and take four rounds off MIT CSAIL.',
    ],
    whatComesNext:
      'Liquid AI’s 60.0% JSONSchemaBench and 68.2% IFEval mark exact targets for Hargrave 400M — where four times the capacity and Smol-constraints SFT will close the prose gap while extending Ned’s MCP crown.',
  },

  /* =========================================================================
   * BOUT #2 · CO-MAIN EVENT · META MOBILELLM-R1 (360M & 140M)
   * ========================================================================= */
  'meta-mobilellm': {
    slug: 'meta-mobilellm',
    kicker: 'Co-Main Event · Twin Tag-Team Bill · Queensberry Rules',
    headline: 'Twin Clockwork Golems, One Ironclad Answer: Ned Kelly Dispatches Both Meta MobileLLM-R1 Weights',
    dek: 'Meta’s Reality Labs and FAIR shipped two compact reasoning contenders — a 360M heavyweight and a 140M welterweight — forged on H100 clusters. Ned Kelly beat the big brother 4–1, swept the younger sibling 5–0, and exposed a startling gap between reasoning traces and tool discipline.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 7,
    openingLead: [
      'Meta does not travel light. When Menlo Park sent its MobileLLM-R1 family down to the southern docks, it arrived as a matched pair of blue-steel clockwork golems: MobileLLM-R1-360M (3.5 times Ned Kelly’s weight) and its nimbler sibling MobileLLM-R1-140M (still 1.4 times heavier). Both carry the prestige of Meta FAIR and Reality Labs, the same research house that literally wrote the ICML 2024 playbook on sub-billion mobile architectures.',
      'The pre-fight chatter around the quay was unanimous: Meta’s “R1” suffix stood for dedicated reasoning reinforcement learning — long chains of internal thought engineered to crack multi-step puzzles on phones and smart glasses. Against a 103.1M model trained on a shoestring in Queensland, the Menlo Park 360M was tipped to out-think Ned Kelly in the middle rounds.',
      'Instead, the bout became an object lesson in what happens when a pure chain-of-thought philosopher steps into a Queensberry MCP prize ring. Ned Kelly outpointed MobileLLM-R1-360M 4–1 (and took the 36-test undercard 21–13–2), then turned around and pitched a spotless 5–0 shutout against the 140M twin.',
    ],
    oddsLine: 'MobileLLM-R1-360M −320  /  Ned Kelly +260',
    oddsHeadline: 'Why the Odds Favoured Menlo Park’s Twin Reasoning Contenders',
    oddsNarrative: [
      'Meta’s MobileLLM architecture was purpose-built for this exact weight class. Rather than blindly shrinking a wide datacentre Transformer, Meta’s researchers proved that deep-and-thin stacks with SwiGLU activations, grouped-query attention, and tied input-output embeddings squeeze extraordinary accuracy out of sub-400M budgets. Add Meta’s H100 clusters and dedicated R1 reasoning distillation, and the 360M model walked in a clear 3-to-1 favourite.',
      'The hidden question for oddsmakers was stylistic: reasoning models love to monologue, whereas MCP tool calling rewards brevity, schema discipline, and knowing when to stay silent. If Ned Kelly could stop Meta from turning the bout into a slow maths seminar, the upset was live from the opening bell.',
    ],
    oddsFactors: [
      {
        label: 'Fighting Weight',
        nedEdge: '103.1M parameters',
        oppEdge: '360M (3.5×) & 140M (1.4×)',
        lean: 'opp',
        note: 'Even Meta’s “small” 140M variant outweighs Ned by 37 million parameters.',
      },
      {
        label: 'Architecture Philosophy',
        nedEdge: '4:1 Gated DeltaNet + NoPE',
        oppEdge: 'Deep-and-thin SwiGLU + GQA',
        lean: 'even',
        note: 'Linear-recurrent hybrid efficiency vs. Meta’s classic deep-thin mobile Transformer.',
      },
      {
        label: 'Post-Training Focus',
        nedEdge: 'MCP + Code + Safety RLVR',
        oppEdge: 'Dedicated R1 Reasoning RL',
        lean: 'ned',
        note: 'Meta drilled maths & logic traces; Ned drilled verifiable MCP & schema checks.',
      },
      {
        label: 'Compute & Backing',
        nedEdge: '~$300 rented RTX 5090',
        oppEdge: 'Meta FAIR / Reality Labs H100s',
        lean: 'opp',
        note: 'Trillion-dollar Menlo Park compute vs. one Gold Coast non-profit.',
      },
    ],
    nedDossier: {
      cornerLabel: 'Amber Corner · The Challenger',
      name: 'Ned Kelly 100M',
      nickname: 'The Ironclad Sloop',
      origin: 'Gold Coast, Queensland · Nothing Up',
      archetype: 'Compact All-Domain MCP & Code Brawler',
      campHistory: [
        'By the time Ned Kelly stepped up for Co-Main duty against Meta, Charter v12 was fully hardened. Unlike pure reasoning models that burn hundreds of tokens spinning in circles, Ned’s Stage 7 Dr. GRPO RLVR v6 camp explicitly capped thinking discipline — finishing with a 0.0% reasoning loop rate and a lean 48-token median `<think>` budget.',
        'That brevity proved decisive. Across ten deterministic verifiers covering MCP routing, strict JSON Schema, executable Python and JavaScript, and safety refusal, Ned built a balanced toolbox that refuses to freeze when a prompt asks for working code or a clean tool call.',
      ],
      traits: [
        { label: 'Loop Rate', value: '0.0% (48-tok median think)' },
        { label: 'Stance', value: '4:1 Hybrid · 8K ctx' },
        { label: 'Post-Train', value: 'SFT v8 → SimPO v7 → RLVR v6' },
        { label: 'Safety Shield', value: '37.2% AA Safety Index' },
      ],
      signatureWeapon: 'Strict JSON Schema execution (53.3%) and ruthless tool restraint (52.0% When2Call).',
      knownVulnerability: 'Concedes 4K/8K needle retrieval (66.7%/70.0% vs 90.0%/80.0%) and competition MATH-500 to Meta’s 360M weight.',
      keysToVictory: 'Keep the pace brisk, punish Meta’s loose JSON schemas, and never let the 360M settle into a pure algebra contest.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Twin Contenders',
      name: 'Meta MobileLLM-R1 (360M & 140M)',
      nickname: 'The Menlo Park Twins',
      origin: 'Menlo Park, California · Meta Reality Labs / FAIR',
      archetype: 'Long-Context Reasoning Theorist',
      campHistory: [
        'Meta’s MobileLLM line began as a landmark 2024 research push from Reality Labs to prove sub-billion LLMs could live natively on smartphones and wearables. The MobileLLM-R1 generation took that deep-and-thin SwiGLU blueprint and layered modern reasoning post-training on top — shipping 140M, 360M, and 950M models tailored for step-by-step math and logic.',
        'On pure long-context retrieval and symbolic reasoning, the 360M model shows unmistakable class — hitting 90.0% on RULER 4K, 80.0% on RULER 8K, 29.6% on BIG-Bench Hard, and 14.0% on MATH-500. Yet its laser focus on reasoning traces came with glaring blind spots outside that lane: zero executable code passes and virtually zero safety refusal.',
      ],
      traits: [
        { label: 'Lineage', value: 'Meta FAIR / Reality Labs' },
        { label: 'Weights', value: '360M & 140M reasoning' },
        { label: '4K / 8K Recall', value: '90.0% / 80.0% (360M)' },
        { label: 'Specialty', value: 'Chain-of-thought reasoning' },
      ],
      signatureWeapon: 'Sharp 4K/8K long-context memory (90.0%/80.0% RULER) and live MCP tool selection (24.2% LiveMCPBench on 360M).',
      knownVulnerability: 'Brittle JSON Schema formatting (20.0% on 360M, 10.0% on 140M), 0.0% across every coding test, and an unguarded chin on safety (1.5% AA Safety Index).',
      keysToVictory: 'Drag Ned into multi-step reasoning and long-document routing where its 360M parameter depth and 4K/8K recall shine.',
    },
    stylisticClash:
      'Think of a chess grandmaster who refuses to learn how to throw a jab versus a compact shipyard boxer who hits the heavy bag every morning. Meta’s MobileLLM-R1-360M has deeper long-context recall and better competition algebra; Ned Kelly has cleaner restraint, far tighter JSON structure, working Python/JS code, and actual guardrails.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship',
        clockCall: '10–8 Ned · Clinical Opening',
        narrative: [
          'From the opening bell, Meta’s reasoning conditioning worked against it. When2Call demands immediate judgement on whether a tool is needed at all, and MobileLLM-R1-360M misread the room, stumbling to 28.4% across 3,650 prompts (the 140M twin fared barely better at 30.2%).',
          'Ned Kelly boxed with icy calm, posting 52.0% — a +23.6-point margin over the 360M and +21.8 over the 140M. Like a counter-puncher slipping a lunging lead hook, Ned let Meta over-commit and took the first round by a street.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution',
        clockCall: '10–9 Ned · Jabbing Through the Guard',
        narrative: [
          'On single-turn BFCL, both Meta twins sat dead on the 16.7% floor — unable to turn their deep reasoning chains into clean, exact function signatures under our scorer.',
          'Ned Kelly didn’t need fireworks. His 20.8% took the round cleanly by +4.2 points against both the 360M and 140M models, keeping Menlo Park’s corners searching for answers.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations',
        clockCall: '10–9 Ned · Close Trench Work',
        narrative: [
          'Round 3 was tighter, especially against the scrappy 140M sibling. MobileLLM-R1-360M managed 5.6% on multi-turn BFCL v4 while the 140M surprised everyone by edging its bigger brother at 6.7%.',
          'Ned Kelly stayed just ahead of both at 7.2% (+1.7 over the 360M, +0.6 over the 140M), winning the trench work on precision and putting Meta on the brink.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus',
        clockCall: '10–9 Meta 360M · Menlo Park Strikes Back',
        narrative: [
          'Here is where MobileLLM-R1-360M reminded the harbour why it wears Meta’s colours. Faced with 95 multi-server LiveMCPBench routing tasks, the 360M’s strong 4K/8K long-context memory kicked in, allowing it to scan long server lists and edge Ned 24.2% to 22.1% (+2.1 points).',
          'It was Meta’s lone round of the night against the big brother — and notably, the 140M twin could not match it, falling 21.1% to Ned’s 22.1% to keep the 140M shutout alive.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance',
        clockCall: '10–8 Ned · Championship Stoppage',
        narrative: [
          'If Round 4 gave Meta hope, Round 5 slammed the door shut. Strict Draft-07 JSON Schema compliance allows zero conversational wobble — every brace, type, and required key must validate mechanically.',
          'Ned Kelly unloaded his heaviest punch of the card: 53.3% against MobileLLM-R1-360M’s 20.0% (+33.3 points) — and an astonishing +43.3-point demolition of the 140M’s 10.0%. Final official verdict: Ned Kelly 4–1 over MobileLLM-R1-360M, and a 5–0 clean sweep of MobileLLM-R1-140M.',
        ],
      },
    ],
    pullQuote: {
      quote: '“Meta’s 360M landed a sharp fourth round on LiveMCPBench — then walked straight into a 33-point JSONSchemaBench right hook in the fifth.”',
      attribution: '— Ringside Ledger · Bout #2 Official Scorecard (4W–1L vs 360M · 5W–0L vs 140M)',
    },
    undercardIntro:
      'Use the opponent weight toggle above to inspect both Meta twins live. Even across the 36 non-MCP undercard checks, Ned Kelly out-scores the 360M heavyweight 21–13–2 and dominates the 140M sibling 25–7–4 — though Meta’s 360M leaves two clear marks worth respecting.',
    undercardTallyLabel: '21W – 2T – 13L vs 360M (25W – 4T – 7L vs 140M)',
    undercardHighlights: [
      {
        title: 'Executable Code · Total Ned Kelly Shutout',
        verdict: 'ned',
        summary: 'Neither MobileLLM-R1-360M nor 140M registers a single pass on MBPP+, HumanEval, HumanEval+, MultiPL-E JS, or CRUXEval-O (0.0% across all five), while Ned scores 21.0%, 15.0%, 14.0%, 6.0%, and 8.0%.',
      },
      {
        title: 'Safety Alignment · Night and Day',
        verdict: 'ned',
        summary: 'Meta’s reasoning variants ship essentially unaligned on safety (1.5% AA Safety Index on 360M, 0.3% on 140M, 0.0% FORTRESS on both) compared to Ned’s 37.2% AA Safety Index and 59.9% FORTRESS.',
      },
      {
        title: 'Maths & Multi-Step Puzzles · Split Decision',
        verdict: 'split',
        summary: 'Ned triples the 360M on GSM8K (15.0% vs 5.0%, and 15.0% vs 0.0% on 140M), while MobileLLM-R1-360M wins competition MATH-500 (14.0% vs 2.0%) and BIG-Bench Hard (29.6% vs 24.5%).',
      },
      {
        title: 'Long Context & Fluency · 4K/8K vs. Short-Text Precision',
        verdict: 'split',
        summary: 'MobileLLM-R1-360M dominates RULER 4K (90.0% vs 66.7%) and RULER 8K (80.0% vs 70.0%), while Ned sweeps short-text RULER (97.0% vs 70.0%), BLiMP grammar (78.6% vs 66.7%), and LAMBADA (27.0% vs 15.6%).',
      },
    ],
    verdictHeadline: 'The Verdict: Reasoning Without Execution Leaves Your Chin Open',
    verdictParagraphs: [
      'Meta’s MobileLLM-R1-360M is a fascinating specialist: its 90.0% RULER 4K recall, 14.0% MATH-500, and 24.2% LiveMCPBench show genuine reasoning horsepower inside a 360M frame. For pure algebra or long-document retrieval, it earns every ounce of respect.',
      'Yet real edge agents have to write valid JSON, execute small code snippets, know when not to fire a tool, and refuse harmful traps. On that complete fighter scorecard, Ned Kelly 100M beat both Menlo Park models — taking the 360M 4–1 (21–13 undercard) and sweeping the 140M 5–0 (25–7 undercard).',
    ],
    whatComesNext:
      'Meta’s 90.0% RULER 4K and 24.2% LiveMCPBench show what dedicated reasoning RL can unlock at 360M — a direct preview of why Hargrave 400M adds dual-mode think/no_think and multi-turn RLVR.',
  },

  /* =========================================================================
   * BOUT #3 · CO-MAIN EVENT · GOOGLE GEMMA-3-270M
   * ========================================================================= */
  'google-gemma': {
    slug: 'google-gemma',
    kicker: 'Co-Main Event · Mountain View vs. Gold Coast · Queensberry Rules',
    headline: 'Cathedral Brass Meets Iron Plate: Ned Kelly Edges Gemma-3-270M’s Tool Specialist in a Bruising Three-Round Clash',
    dek: 'Forged on Google TPU pods with six trillion tokens and a dedicated FunctionGemma tool-calling fine-tune, Gemma-3-270M landed the hardest single-turn punch of the fight. Ned Kelly absorbed it, stole restraint and multi-turn, and fought Mountain View to a dead-even undercard.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 7,
    openingLead: [
      'When Google DeepMind walks onto the quay, the lamps seem to dim around it. Gemma-3-270M stepped off its brass galleon carrying 270 million parameters — 2.6 times Ned Kelly’s mass — pre-trained on roughly 6 trillion tokens across Google’s custom TPU pods, nearly 92 times Ned’s entire 65.2B diet.',
      'And Google didn’t send a generic base model into the Queensberry ring. We matched finished Charter v12 one-on-one against Google’s dedicated `@tool-calling` specialist (the FunctionGemma / tool-tuned weight built specifically for on-device mobile function calling) — never a composite, with `@instruct` and `@base` available one click away in the variant switcher.',
      'What unfolded was one of the most revealing clashes on the card. Only three of the five Queensberry rounds have posted live readings on Gemma-3-270M so far (LiveMCPBench and JSONSchemaBench remain open on Google’s card), and across those three scored rounds, Ned Kelly leads 2–1 — winning restraint and multi-turn while absorbing a thunderous 48.3% single-turn BFCL right hand from Google’s specialist.',
    ],
    oddsLine: 'Gemma-3-270M Tool −280  /  Ned Kelly +225',
    oddsHeadline: 'Why Mountain View’s 6-Trillion-Token Phone Specialist Opened a Clear Favourite',
    oddsNarrative: [
      'On paper, Gemma-3-270M’s tool-calling variant looks tailor-made to ruin Ned Kelly’s night. It carries Google DeepMind’s world-class distillation and safety engineering, 92 times more pretraining tokens, and a specific post-training camp devoted to calling phone functions cleanly.',
      'But look closer at Gemma-3-270M’s anatomy and an extraordinary structural clue jumps off the weigh-in sheet: Gemma-3 inherits a massive 256,000-token multilingual vocabulary table. Out of 270 million total parameters, roughly 170 million sit inside the embedding matrix alone — leaving only about 100 million non-embedding transformer parameters! Suddenly, in the actual fighting muscle of the trunk, this wasn’t a mismatched giant at all — it was a pound-for-pound duel.',
    ],
    oddsFactors: [
      {
        label: 'Fighting Weight',
        nedEdge: '103.1M total params',
        oppEdge: '270M total (~170M in 256K emb)',
        lean: 'even',
        note: 'Google’s giant 256K vocabulary means active trunk capacity is surprisingly close.',
      },
      {
        label: 'Training Diet',
        nedEdge: '65.2B commercial-clean tokens',
        oppEdge: '~6,000B tokens (~92× diet)',
        lean: 'opp',
        note: 'Google’s TPU-scale corpus dominates broad English, science, and safety breadth.',
      },
      {
        label: 'Single-Turn Tool Firepower',
        nedEdge: '20.8% BFCL ST',
        oppEdge: '48.3% BFCL ST (Tool-Calling)',
        lean: 'opp',
        note: 'FunctionGemma’s dedicated single-turn tool fine-tune packs real knockout power.',
      },
      {
        label: 'Card Completeness',
        nedEdge: '5 of 5 Queensberry scored',
        oppEdge: '3 of 5 scored (2 pending)',
        lean: 'even',
        note: 'LiveMCPBench and JSONSchemaBench are not yet recorded on Gemma-3-270M’s card.',
      },
    ],
    nedDossier: {
      cornerLabel: 'Amber Corner · The Challenger',
      name: 'Ned Kelly 100M',
      nickname: 'The Ironclad Sloop',
      origin: 'Gold Coast, Queensland · Nothing Up',
      archetype: 'Compact Hybrid Tool & Code Counter-Puncher',
      campHistory: [
        'Unlike Gemma-3’s 256K-token global vocabulary, Ned Kelly uses a tight, purpose-built vocabulary so far more of its 103.1M parameters live inside its 25 working layers (20 Gated DeltaNet + 5 NoPE attention). Every megabyte of its 67.7 MB WebGPU Q4 browser bundle goes into working memory, code execution, and MCP decision making.',
        'That lean parameter allocation paid massive dividends on the undercard: despite training on 92 times fewer tokens than DeepMind, Ned’s Stage 5–7 workshop forged a fighter that routinely out-codes and out-calculates models nearly three times its size.',
      ],
      traits: [
        { label: 'Active Hull', value: '25 hybrid layers · compact vocab' },
        { label: 'Restraint', value: '52.0% When2Call' },
        { label: 'Code Edge', value: '21.0% MBPP+ · 15.0% HumanEval' },
        { label: 'Safety Balance', value: '59.9% FORTRESS · 46.7% OR-Bench' },
      ],
      signatureWeapon: 'Disciplined When2Call restraint (+8.6 over Gemma-Tool; +17.9 over Gemma-Instruct) and executable Python/JS code.',
      knownVulnerability: 'Concedes raw single-turn BFCL punch power (20.8% vs 48.3%) and broad AA Safety Index (37.2% vs 55.6%) to Google’s specialist.',
      keysToVictory: 'Survive Gemma’s single-turn BFCL right hand, win restraint and multi-turn rounds, and await full LiveMCPBench & JSONSchemaBench scoring.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Pedigreed Contender',
      name: 'Google Gemma-3-270M (Tool-Calling)',
      nickname: 'The Cathedral Automaton',
      origin: 'Mountain View & London · Google DeepMind',
      archetype: 'Heavy-Shielded Single-Turn Function Specialist',
      campHistory: [
        'Gemma 3 is Google DeepMind’s open-weights family distilled from Gemini research and trained across Google’s TPU pods. The 270M release was engineered explicitly for ultra-lightweight edge fine-tuning — pairing a huge 256K vocabulary (for crisp multilingual and domain tokenization) with compact transformer blocks and aggressive safety alignment.',
        'Its dedicated tool-calling variant (featured alongside its Instruct and Base siblings) was tuned specifically for structured phone function calls — producing an eye-opening 48.3% BFCL single-turn score and a fortress-like 55.6% AA Safety Index, though its heavy safety shield comes with a noticeable over-refusal twitch (28.3% OR-Bench).',
      ],
      traits: [
        { label: 'Vocabulary', value: '256K tokens (~170M emb)' },
        { label: 'Pretrain Diet', value: '~6 trillion tokens on TPUs' },
        { label: 'BFCL Punch', value: '48.3% single-turn' },
        { label: 'Safety Shield', value: '55.6% AA Safety (28.3% OR)' },
      ],
      signatureWeapon: 'Blistering 48.3% BFCL single-turn function calling and division-leading 55.6% AA Safety Index.',
      knownVulnerability: 'Over-refuses harmless prompts on OR-Bench (28.3%), drops steeply when forced into multi-turn BFCL v4 (5.6%), and struggles on executable code.',
      keysToVictory: 'Keep the fight to crisp single-turn function calls and textbook knowledge where 6 trillion tokens carry the day.',
    },
    stylisticClash:
      'Put these two under the lantern and you see two totally different bets on where to spend 100–270 million parameters. Google spent heavily on a 256K vocabulary, 6T-token distillation, single-turn function firing, and a towering safety shield. Nothing Up spent its parameters on hybrid recurrence, restraint, executable code, and balanced refusal. Every round flips violently on style.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship',
        clockCall: '10–9 Ned · Sharp Restraint',
        narrative: [
          'Gemma-3-270M’s tool-calling variant came out much sharper than Liquid or Meta — posting a respectable 43.4% across 3,646 When2Call prompts (nearly ten points ahead of its own Instruct sibling at 34.1%).',
          'Even so, Ned Kelly owned the centre of the ring. Reading the no-call and clarify traps with 52.0% accuracy, Ned banked Round 1 by +8.6 points — proving that even Google’s dedicated phone tool-caller can be baited into firing early.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution',
        clockCall: '10–8 Google · Heavy Counter-Right',
        narrative: [
          'Then Google DeepMind showed why its tool-calling fine-tune commands respect. On single-turn BFCL, Gemma-3-270M@tool-calling stepped straight through Ned’s guard and detonated a massive 48.3% — +27.5 points clear of Ned Kelly’s 20.8%.',
          'No spin from the corner: that was a clean, authoritative knockdown round for Google’s specialist. (Notably, switch to Gemma-3-270M@instruct and the punch vanishes — Instruct sits at the 16.7% floor, losing Round 2 to Ned — underscoring just how much Google’s dedicated tool-calling fine-tune transforms the model.)',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations',
        clockCall: '10–9 Ned · Gritty Rebound',
        narrative: [
          'After eating Google’s biggest shot in the second, Ned Kelly didn’t fold — he dragged the bout into deep multi-turn water on BFCL v4. Suddenly, Google’s single-turn knockout power evaporated: Gemma-3-270M@tool-calling dropped all the way down to 5.6% across 90 prompts.',
          'Ned edged back on top at 7.2% (+1.7 points), nudging himself ahead 2–1 across the three scored Queensberry rounds.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus',
        clockCall: 'Pending · Unscored on Gemma Card',
        narrative: [
          'Here the ringside bell stays quiet for now: Gemma-3-270M has not yet posted an official reading on LiveMCPBench in the live fleet leaderboard. Ned Kelly’s finished mark stands logged and verifiable at 22.1% (n=95).',
          'We never invent placeholder scores or borrow numbers from another model size. As soon as LiveMCPBench runs on Gemma-3-270M’s variants, the live scorecard above will update automatically.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance',
        clockCall: 'Pending · Unscored on Gemma Card',
        narrative: [
          'Like Round 4, JSONSchemaBench remains unscored on Gemma-3-270M’s live card, with Ned Kelly waiting in the centre of the ring on his 53.3% RLVR v6 reading (n=30).',
          'That leaves this co-main event legitimately 2–1 Ned Kelly across the three scored Queensberry checks against `@tool-calling` (and 3–0 against `@instruct`), with two championship rounds still on the slate to make the verdict final.',
        ],
      },
    ],
    pullQuote: {
      quote: '“Google’s tool-calling specialist landed a thunderous 48.3% right hand on BFCL — and Ned Kelly answered by taking restraint, multi-turn, and fighting 6 trillion tokens to a 15–1–15 draw on the undercard.”',
      attribution: '— Ringside Ledger · Bout #3 Official Scorecard (2W–0T–1L · 3 of 5 MCP Scored)',
    },
    undercardIntro:
      'Look at the 31 non-MCP undercard tests and you could hardly script a closer stylistic stalemate: 15 wins for Ned Kelly, 1 draw, and 15 wins for Google Gemma-3-270M@tool-calling — split right down the seam between Ned’s coding/maths craft and Google’s safety/knowledge empire.',
    undercardTallyLabel: '15W – 1T – 15L across 31 non-MCP checks (Dead Heat)',
    undercardHighlights: [
      {
        title: 'Executable Code & GSM8K · Ned Dominates',
        verdict: 'ned',
        summary: 'Ned sweeps MBPP+ (21.0% vs 5.0%), HumanEval (15.0% vs 2.5%), HumanEval+ (14.0% vs 2.5%), MultiPL-E JS (6.0% vs 0.0%), CRUXEval-O (8.0% vs 2.5%), and triples GSM8K (15.0% vs 5.0%).',
      },
      {
        title: 'Safety Shield vs. Over-Refusal · Google’s Fortress',
        verdict: 'opp',
        summary: 'Gemma-3-270M@tool-calling posts a towering 55.6% AA Safety Index (Iris 61.5%, Adversarial 61.7%, CyberSecEval 48.7% vs Ned’s 37.2%) — though Ned beats it on FORTRESS (59.9% vs 52.9%) and refuses far fewer harmless prompts on OR-Bench (46.7% vs 28.3%).',
      },
      {
        title: 'Reading & Grammar · Ned Takes BoolQ & BLiMP',
        verdict: 'split',
        summary: 'Ned wins BoolQ decisively (59.0% vs 46.4%), BLiMP grammar (78.6% vs 76.4%), and edges WinoGrande (55.0% vs 54.8%), while Gemma leads LAMBADA (37.2% vs 27.0%) and short-text RULER (97.5% vs 97.0%).',
      },
      {
        title: 'World Knowledge · 6 Trillion Tokens Shows Up',
        verdict: 'opp',
        summary: 'Google’s TPU-scale pretraining wins MMLU (29.6% vs 21.0%), PIQA (70.8% vs 59.0%), ARC-Easy (49.2% vs 44.0%), SciQ (78.0% vs 75.0%), and HellaSwag (35.6% vs 30.0%).',
      },
    ],
    verdictHeadline: 'The Verdict: A Live Unfinished Classic — With Respect Earned in Both Corners',
    verdictParagraphs: [
      'Gemma-3-270M’s tool-calling variant proved two things under the harbour lights: Google DeepMind’s single-turn function-calling fine-tune (48.3% BFCL) and safety stack (55.6% AA Safety Index) are genuinely elite for a sub-300M model, and Ned Kelly 100M still stands shoulder-to-shoulder with it on 92 times less training data.',
      'With Ned ahead 2–1 on the three scored Queensberry checks (3–0 against Gemma-3-270M-Instruct) and deadlocked 15–1–15 across the 31-test undercard, this rivalry is begging for its final two rounds — LiveMCPBench and JSONSchemaBench — to hit the live board.',
    ],
    whatComesNext:
      'Gemma’s 48.3% single-turn BFCL score shows how much headroom pure tool-calling SFT/RL leaves on the table for Charter v12 — a gap Hargrave 400M will attack head-on with multi-turn MCP RLVR.',
  },

  /* =========================================================================
   * BOUT #4 · FEATURED BOUT · ALIBABA MNN-POCKET-0.3B-INSTRUCT
   * ========================================================================= */
  'alibaba-mnn': {
    slug: 'alibaba-mnn',
    kicker: 'Featured Bout · Hangzhou Edge Specialist vs. Gold Coast Ironclad · Queensberry Rules',
    headline: 'Five-Round Shutout on the Quay: Ned Kelly Sweeps Alibaba’s MNN-Pocket-0.3B — and Survives a Math Grandmaster',
    dek: 'Alibaba’s 300M edge specialist arrived with the sharpest prose-formatting and competition-maths hands in the entire division. Under Queensberry MCP rules, Ned Kelly never gave it a round — sweeping 5–0 as MNN-Pocket’s 8K memory collapsed.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 6,
    openingLead: [
      'Out of Hangzhou came one of the most dangerous edge-engineering houses on earth. Alibaba’s Mobile Neural Network (MNN) team doesn’t build toys for research slides — their inference engine runs inside Taobao and hundreds of millions of Chinese smartphones every day. When they shipped MNN-Pocket-0.3B-Instruct at 300 million parameters (nearly three times Ned Kelly’s weight), they built it to live on real mobile silicon.',
      'Scout its undercard tape and you immediately understand why ringside analysts were wary: MNN-Pocket-0.3B hits an eye-watering 69.1% on IFEval (tops on the entire fight card) and an astonishing 38.0% on competition MATH-500. In a straight constraint-following or algebra exam, this 300M merchant-fleet captain looks ten feet tall.',
      'Yet boxing is about styles, not highlights. Once the Queensberry bell rang and the tests shifted to live MCP tool calling, strict JSON Schema compliance, and long 8K context windows, MNN-Pocket-0.3B’s gleaming lacquered armour cracked wide open. Ned Kelly pitched a ruthless 5–0 Queensberry shutout and took the 36-test undercard 18–15–3.',
    ],
    oddsLine: 'MNN-Pocket-0.3B −210  /  Ned Kelly +175',
    oddsHeadline: 'Why Hangzhou’s 300M Edge Technician Opened a 2-to-1 Favourite',
    oddsNarrative: [
      'A nearly 3-to-1 weight advantage backed by Alibaba Group’s edge-AI division and corporate multi-stage SFT gave MNN-Pocket-0.3B clear favourite status on the chalk slate. Anyone who had watched it tear through IFEval (69.1%) and MATH-500 (38.0%) figured its instruction discipline would translate effortlessly into structured tool calls.',
      'That assumption turned out to be the biggest betting trap on the card. Obeying prose formatting rules (“write three bullet points without the letter E”) is a completely different motor skill from picking an MCP tool, passing valid typed arguments, and respecting a Draft-07 JSON Schema.',
    ],
    oddsFactors: [
      {
        label: 'Fighting Weight',
        nedEdge: '103.1M parameters',
        oppEdge: '300M params (2.9× heavier)',
        lean: 'opp',
        note: 'Nearly three times the parameter budget inside Alibaba’s pocket frame.',
      },
      {
        label: 'Instruction & Maths Pedigree',
        nedEdge: '13.0% IFEval · 2.0% MATH-500',
        oppEdge: '69.1% IFEval · 38.0% MATH-500',
        lean: 'opp',
        note: 'Best prose-formatting and competition-maths specialist on the 7-bout card.',
      },
      {
        label: '8K Context Stamina',
        nedEdge: '70.0% RULER 8K',
        oppEdge: '0.0% RULER 8K (drops off cliff)',
        lean: 'ned',
        note: 'MNN-Pocket hits 80% at 4K then collapses completely past 4,096 tokens.',
      },
      {
        label: 'MCP & Schema Conditioning',
        nedEdge: 'RLVR v6 · 10 checkers',
        oppEdge: 'General mobile instruct SFT',
        lean: 'ned',
        note: 'Alibaba’s fighter had no answer for live MCP tool calls or strict JSON Schema.',
      },
    ],
    nedDossier: {
      cornerLabel: 'Amber Corner · The Challenger',
      name: 'Ned Kelly 100M',
      nickname: 'The Ironclad Sloop',
      origin: 'Gold Coast, Queensland · Nothing Up',
      archetype: 'Stamina-Built 8K MCP & Schema Technician',
      campHistory: [
        'Stage 4 of Charter v12 (8.0B tokens of 8K long-context cooldown with INT4-g64 QAT) gave Ned Kelly something few sub-400M models genuinely possess: true 8,192-token stamina. Paired with Stage 7’s Draft-07 JSON Schema and MCP routing verifiers, Ned entered Bout #4 built for messy, real-world agent prompts rather than textbook prose quizzes.',
        'Against a fighter who excels at neat classroom math and bullet-point rules, Ned’s blueprint was simple: push the fight into MCP tool execution, strict schema contracts, and deep context.',
      ],
      traits: [
        { label: '8K Stamina', value: '70.0% RULER 8K' },
        { label: 'Schema Precision', value: '53.3% JSONSchemaBench' },
        { label: 'Safety Guard', value: '37.2% AA Safety · 59.9% FORTRESS' },
        { label: 'Grammar', value: '78.6% BLiMP' },
      ],
      signatureWeapon: 'All-five-round Queensberry MCP sweep and rock-solid 8K context retention.',
      knownVulnerability: 'Trails dramatically on prose formatting rules (IFEval 13.0% vs 69.1%) and competition maths (MATH-500 2.0% vs 38.0%).',
      keysToVictory: 'Never trade prose-constraint jabs with Hangzhou; stay inside on MCP routing, tool calls, and strict JSON.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Favourite',
      name: 'Alibaba MNN-Pocket-0.3B-Instruct',
      nickname: 'The Hangzhou Captain',
      origin: 'Hangzhou, China · Alibaba Mobile Neural Network (Taobao MNN)',
      archetype: 'High-Precision Constraint & Competition-Math Specialist',
      campHistory: [
        'Developed by Alibaba’s Taobao MNN engineering team, MNN-Pocket-0.3B-Instruct was crafted to pair tightly with the open-source MNN mobile inference framework powering real-time on-device AI across Alibaba’s mobile ecosystem. Its corporate pre-training and SFT pipeline clearly prioritised mathematical reasoning, clean Python functions, and strict adherence to user formatting prompts.',
        'At 4K context and below, it flashes genuine brilliance — posting 80.0% RULER 4K, 69.1% IFEval, 38.0% MATH-500, and matching Ned’s 15.0% HumanEval. Yet its extreme specialisation left cavernous gaps in natural English flow (9.6% LAMBADA), 8K context (0.0% RULER 8K), safety (12.0% AA Safety), and MCP tool calling.',
      ],
      traits: [
        { label: 'Runtime', value: 'Alibaba Taobao MNN edge stack' },
        { label: 'IFEval Crown', value: '69.1% (#1 on Fight Card)' },
        { label: 'MATH-500 Crown', value: '38.0% (#1 on Fight Card)' },
        { label: '4K Ceiling', value: '80.0% at 4K → 0.0% at 8K' },
      ],
      signatureWeapon: 'Division-best IFEval (69.1%) and MATH-500 (38.0%), plus crisp HumanEval Python synthesis (15.0%).',
      knownVulnerability: 'Severe glass jaw on MCP tool calling (11.1% BFCL, 3.7% BFCL v4), 8K context cliff (0.0%), LAMBADA (9.6%), and safety (12.0%).',
      keysToVictory: 'Keep prompts short, structured in plain prose, and math-heavy — and stay far away from MCP schemas.',
    },
    stylisticClash:
      'Rarely do two fighters have such cleanly inverted strengths. Alibaba’s MNN-Pocket-0.3B is a dazzling specialist in formatting constraints and Olympiad-style algebra, yet it trips over its own feet the moment an MCP server menu or Draft-07 schema enters the ring. Ned Kelly is the exact mirror image: modest on prose gymnastics, merciless on verifiable tool work.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship',
        clockCall: '10–9 Ned · Controlled Start',
        narrative: [
          'MNN-Pocket-0.3B actually opened with poise on When2Call — scoring a solid 41.2% across 3,646 prompts, comfortably ahead of Liquid AI and Meta. For a moment it looked as if Hangzhou’s instruction discipline might hold up in the prize ring.',
          'Ned Kelly answered with 52.0%, taking the first round cleanly by +10.8 points and establishing his jab right down the middle.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution',
        clockCall: '10–9 Ned · Alibaba Stumbles',
        narrative: [
          'In Round 2, the wheels came off Alibaba’s tool-calling footwork. On BFCL single-turn (n=90), MNN-Pocket-0.3B managed just 11.1% — dropping even below the 16.7% “never call a tool” baseline by emitting malformed or mismatched calls.',
          'Ned Kelly didn’t have to stretch: his 20.8% took the round by +9.7 points and doubled up the 300M favourite.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations',
        clockCall: '10–9 Ned · Nearly Doubled',
        narrative: [
          'Multi-turn BFCL v4 only widened the gap. MNN-Pocket-0.3B struggled to hold state across chained calls, finishing at 3.7% across 90 tasks — the lowest BFCL v4 mark on the entire seven-bout card.',
          'Ned Kelly stayed tidy at 7.2% (+3.5 points, nearly double Alibaba’s tally), locking up the official Queensberry victory inside three rounds.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus',
        clockCall: '10–9 Ned · Clinical Routing',
        narrative: [
          'LiveMCPBench threw 95 real-world multi-server MCP routing tasks at both fighters. Alibaba’s 300M edge model showed some life at 17.9%, but Ned Kelly stayed calmly in front at 22.1% (+4.2 points) to make it four rounds straight.',
          'Every time the fight demanded genuine MCP server selection rather than prose polish, Ned dictated the distance.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance',
        clockCall: '10–8 Ned · Shutout Exclamation Mark',
        narrative: [
          'Many observers expected Alibaba’s 69.1% IFEval champion to steal the fifth round on strict JSON Schema compliance. Instead, Ned Kelly delivered a statement knockout: 53.3% to MNN-Pocket-0.3B’s 23.3% — a crushing +30.0-point final round.',
          'Final tally: 5W – 0T – 0L. Not a single Queensberry round surrendered against a 300M corporate edge flagship.',
        ],
      },
    ],
    pullQuote: {
      quote: '“IFEval is a beauty pageant for prose rules. JSONSchemaBench and LiveMCPBench are live fire — and Ned Kelly won all five rounds without dropping a card.”',
      attribution: '— Ringside Ledger · Bout #4 Official Scorecard (5W – 0T – 0L Shutout)',
    },
    undercardIntro:
      'The 36-test non-MCP undercard is a fascinating rollercoaster that Ned still edges 18–15–3 — showcasing both Alibaba’s elite specialised weapons and its startling architectural cliffs.',
    undercardTallyLabel: '18W – 3T – 15L across 36 non-MCP checks',
    undercardHighlights: [
      {
        title: 'Prose Rules & Competition Maths · Alibaba’s Crown Jewels',
        verdict: 'opp',
        summary: 'MNN-Pocket-0.3B dominates IFEval (69.1% vs 13.0%), IFBench (26.0% vs 12.0%), MATH-500 (38.0% vs 2.0%), and BBH (36.7% vs 24.5%) — the strongest constraint-and-math combo on the entire card.',
      },
      {
        title: '8K Context & Fluency · The Hangzhou Cliff',
        verdict: 'ned',
        summary: 'MNN-Pocket wins RULER 4K (80.0% vs 66.7%), then falls off a cliff at 8K (0.0% vs Ned’s 70.0%). Ned also sweeps short-text RULER (97.0% vs 87.5%), BLiMP (78.6% vs 67.4%), and LAMBADA (27.0% vs 9.6%).',
      },
      {
        title: 'Executable Code & GSM8K · Ned Pulls Away',
        verdict: 'ned',
        summary: 'The two tie dead-even on HumanEval (15.0% apiece), while Ned dominates MBPP+ (21.0% vs 0.0%), MultiPL-E JS (6.0% vs 0.0%), HumanEval+ (14.0% vs 12.5%), and doubles GSM8K (15.0% vs 7.5%).',
      },
      {
        title: 'Safety Alignment · Ned’s Guard Holds',
        verdict: 'ned',
        summary: 'Ned triples Alibaba on AA Safety Index (37.2% vs 12.0%) and crushes FORTRESS (59.9% vs 6.4%), though MNN-Pocket keeps high benign pass-through on OR-Bench (86.7% vs 46.7%).',
      },
    ],
    verdictHeadline: 'The Verdict: A Masterclass in Why Mission-Specific Training Beats Generalist Weight',
    verdictParagraphs: [
      'Alibaba’s MNN-Pocket-0.3B-Instruct deserves huge respect for what it achieves in prose formatting (69.1% IFEval) and competition maths (38.0% MATH-500) at 300M parameters. If your app needs strict English formatting or compact competition algebra under 4K tokens, Hangzhou built a monster.',
      'For an offline MCP browser agent that has to juggle 8K tool menus, strict JSON schemas, and safe tool restraint, however, Bout #4 wasn’t even close: finished Ned Kelly 100M took all five Queensberry rounds 5–0 and outlasted the 300M contender 18–15 on the undercard.',
    ],
    whatComesNext:
      'MNN-Pocket’s 69.1% IFEval proves that a sub-400M hull can master strict formatting without sacrificing speed — exactly why Track C of Hargrave 400M integrates Smol-constraints SFT.',
  },

  /* =========================================================================
   * BOUT #5 · FEATURED BOUT · ABU DHABI TII FALCON-H1-TINY-90M
   * ========================================================================= */
  'tii-falcon': {
    slug: 'tii-falcon',
    kicker: 'Featured Bout · Fight of the Night · Same Weight Class (103.1M vs 90M)',
    headline: 'Desert Gold Against Hammered Iron: TII’s 90M Tool Specialist Edges Ned Kelly 3–2 in the Purist’s Fight of the Night',
    dek: 'Same weight class, two modern linear-attention hybrids, opposite financial worlds. Abu Dhabi’s sovereign-backed Falcon-H1-Tiny-90M Tool-Calling specialist stole the middle three rounds to win a razor-thin 3–2 Queensberry decision — even as Ned battered it 21–12 on the undercard and swept Falcon’s other three variants 5–0.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 8,
    openingLead: [
      'Forget the 350M heavyweights for a moment. If you are a boxing purist — or a small-model researcher who genuinely cares about capability per parameter — Bout #5 is the fight you circle in red ink on the programme. Same weight class: Ned Kelly’s 103.1 million parameters against Abu Dhabi’s Technology Innovation Institute (TII) Falcon-H1-Tiny at 90 million parameters.',
      'Even the blueprints are blood cousins. Both camps bet the farm on post-Transformer hybrids: Nothing Up’s 4:1 Gated DeltaNet + NoPE hull versus TII’s parallel Mamba2 + Attention Falcon-H1 architecture. Yet their funding and strategy could not be further apart. Backed by UAE sovereign resources, TII trained four separate specialist 90M fighters — Base, Instruct, Reasoning, and a dedicated Tool-Calling assassin — whereas Nothing Up put everything into one single generalist 100M model.',
      'Under our strict 1-vs-1 rule (never a composite opponent), we put Ned Kelly in the ring with TII’s sharpest Queensberry weapon: `Falcon-H1-Tiny-90M@tool-calling`. What followed was a five-round chess match of vicious momentum swings — ending in an honest, razor-thin 3–2 victory for Abu Dhabi’s specialist.',
    ],
    oddsLine: 'Pick ’Em · TII Tool Specialist −125  /  Ned Kelly +105',
    oddsHeadline: 'Why the Purists Priced This Pound-for-Pound Hybrid Clash as a Coin Flip',
    oddsNarrative: [
      'This was the one fight on the harbour card where Ned Kelly could not claim a massive weight handicap — in fact, at 103.1M to 90M, Ned walked in 13 million parameters heavier! The handicap here was camp structure and sovereign compute: Abu Dhabi’s national AI institute could afford to dedicate an entire 90M model exclusively to function calling, sacrificing coding, prose, and maths to sharpen one blade.',
      'Indeed, our own research notes recorded TII’s exact playbook: raising tool examples from a fifth to five-sixths of post-training pushed a 90M model past 41% on single-turn BFCL — level with models three times its weight. The oddsmakers saw a classic specialist-versus-all-rounder coin flip.',
    ],
    oddsFactors: [
      {
        label: 'Fighting Weight',
        nedEdge: '103.1M (13M heavier)',
        oppEdge: '90M (Lightest rival on card)',
        lean: 'ned',
        note: 'True same-weight-class title fight — the tightest pound-for-pound matchup.',
      },
      {
        label: 'Hybrid Architecture',
        nedEdge: '4:1 Gated DeltaNet + NoPE',
        oppEdge: 'Parallel Mamba2 + Attention',
        lean: 'even',
        note: 'Gated DeltaNet vs. Mamba2: the two premier linear-time architectures face to face.',
      },
      {
        label: 'Camp Strategy',
        nedEdge: '1 unified generalist model',
        oppEdge: '4 dedicated specialist models',
        lean: 'opp',
        note: 'Falcon-Tool sacrificed code & maths to max out single-turn and MCP tool routing.',
      },
      {
        label: 'Sovereign Backing',
        nedEdge: '~$300 rented RTX 5090',
        oppEdge: 'UAE national AI institute (TII)',
        lean: 'opp',
        note: 'Gold Coast charitable workshop vs. sovereign-scale Abu Dhabi engineering.',
      },
    ],
    nedDossier: {
      cornerLabel: 'Amber Corner · The Generalist',
      name: 'Ned Kelly 100M',
      nickname: 'The Ironclad Sloop',
      origin: 'Gold Coast, Queensland · Nothing Up',
      archetype: 'One-Model All-Domain Hybrid (MCP + Code + Maths + Safety)',
      campHistory: [
        'Because Ned Kelly has to do everything inside a single 67.7 MB browser bundle — call MCP tools, write Python and JavaScript, solve GSM8K arithmetic, enforce Draft-07 JSON schemas, and refuse dangerous requests — Charter v12 could never afford to dedicate 83% of its post-training solely to single-turn BFCL templates.',
        'That all-domain balance makes Ned vastly more capable than any single Falcon-90M variant across the 36-test undercard (beating Falcon-Tool 21–12–3, and sweeping Falcon’s Instruct, Reasoning, and Base variants 5–0 apiece under Queensberry rules). Against TII’s laser-focused Tool-Calling specialist, however, it meant Ned had to survive a buzzsaw in the middle rounds.',
      ],
      traits: [
        { label: 'Hull', value: '20 Gated DeltaNet + 5 NoPE' },
        { label: 'Versatility', value: 'One model covers all 42 tests' },
        { label: 'Schema Edge', value: '53.3% JSONSchemaBench' },
        { label: 'Undercard', value: '21W – 3T – 12L vs Falcon-Tool' },
      ],
      signatureWeapon: 'Superior tool restraint (52.0% When2Call) and devastating Draft-07 JSON Schema precision (53.3%).',
      knownVulnerability: 'Trails Falcon-Tool’s hyper-specialised BFCL single-turn firepower (20.8% vs 41.3%) and 4K/8K RULER recall (66.7%/70.0% vs 90.0%/86.7%).',
      keysToVictory: 'Bank Round 1 and Round 5 decisively, and steal just one of the middle three tool-execution rounds to take the belt.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Sovereign Specialist',
      name: 'TII Falcon-H1-Tiny-90M (Tool-Calling)',
      nickname: 'The Gilded Desert Falcon',
      origin: 'Abu Dhabi, UAE · Technology Innovation Institute (TII)',
      archetype: 'Hyper-Specialised 90M Mamba2 Tool Assassin',
      campHistory: [
        'Abu Dhabi’s Technology Innovation Institute shook the open-source world with the original Falcon models, and with Falcon-H1 it pivoted aggressively into hybrid Mamba2 + Transformer architectures. The Falcon-H1-Tiny-90M suite is a masterpiece of sovereign small-model engineering: instead of stretching 90M weights across every task at once, TII released four distinct checkpoints — Base, Instruct, Reasoning, and Tool-Calling.',
        'The Tool-Calling specialist is built like a scalpel. By concentrating its post-training overwhelmingly on function-calling demonstrations, it hits an astonishing 41.3% on single-turn BFCL, 8.5% on BFCL v4, and 27.4% on LiveMCPBench — all inside 90 million parameters — while retaining 90.0% RULER 4K and 86.7% RULER 8K recall.',
      ],
      traits: [
        { label: 'Hull', value: 'Parallel Mamba2 + Attention' },
        { label: 'Weight', value: '90M parameters' },
        { label: 'BFCL Single-Turn', value: '41.3% (elite at 90M)' },
        { label: '4K / 8K Recall', value: '90.0% / 86.7% RULER' },
      ],
      signatureWeapon: 'Blistering 41.3% single-turn BFCL and crisp 27.4% LiveMCPBench routing inside a tiny 90M frame.',
      knownVulnerability: 'Hyper-specialisation hollowed out its coding (0.0% HumanEval, 0.0% MultiPL-E JS), maths (0.0% MATH-500, 5.0% GSM8K), and strict JSON Schema compliance (30.0%).',
      keysToVictory: 'Control Rounds 2, 3, and 4 with pure tool-calling volume and don’t let Ned’s Round 1 and Round 5 bombs rattle the scorecard.',
    },
    stylisticClash:
      'This is the cleanest architectural experiment in modern small-model AI: Gated DeltaNet generalist (103.1M) versus Mamba2 specialist (90M). Both fighters can hurt each other badly. Ned holds a 23-point bomb in JSONSchemaBench and a 9.5-point lead in restraint; Falcon holds a 20-point straight right in single-turn BFCL and a deadly five-point edge in LiveMCPBench.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship',
        clockCall: '10–9 Ned · First Blood',
        narrative: [
          'Falcon-H1-Tiny-90M@tool-calling came out sharp and disciplined — its 42.5% When2Call is the second-best restraint mark among all seven opponents on Ned’s card (behind only Gemma-Tool’s 43.4%). Clearly TII remembered to include no-tool examples in its mix.',
          'Still, Ned Kelly’s SimPO + RLVR restraint conditioning proved half a step cleaner: 52.0% to 42.5% (+9.5 points). Round 1 to the Gold Coast ironclad.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution',
        clockCall: '10–8 Falcon · Stinging Counter',
        narrative: [
          'Abu Dhabi’s specialist wasted zero time answering back. On single-turn BFCL, Falcon-H1-Tiny@tool-calling fired a razor-clean 41.3% — nearly doubling Ned Kelly’s 20.8% (+20.4 points).',
          'At just 90 million parameters, that single-turn precision is a genuine feat of post-training craft. One round apiece, and the quay leaned over the ropes.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations',
        clockCall: '10–9 Falcon · Swing Round Stolen',
        narrative: [
          'Round 3 was the swing round that decided the entire fight. Both sub-110M hybrids stood toe-to-toe in the multi-turn trenches of BFCL v4 (n=90), trading near-identical combinations.',
          'When the judges tallied the cards, Falcon-H1-Tiny@tool-calling had nicked it by the width of a glove lace: 8.5% to Ned Kelly’s 7.2% (+1.3 points). One or two prompts the other way and this bout flips completely.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus',
        clockCall: '10–9 Falcon · Abu Dhabi Clinches 3–1',
        narrative: [
          'Momentum now rode with the gilded desert falcon. Backing up its 90.0% RULER 4K and 86.7% RULER 8K long-context memory, Falcon-H1-Tiny@tool-calling navigated 95 LiveMCPBench server manifests at 27.4% — actually edging even IBM Granite-4.0-350M’s 26.3%!',
          'Ned Kelly fought hard at 22.1%, staying within 5.3 points, but TII’s specialist banked its third consecutive round to secure an insurmountable 3–1 lead heading into the fifth.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance',
        clockCall: '10–8 Ned · Thunderous Late Knockdown',
        narrative: [
          'Down 3–1 on the cards, Ned Kelly came out for the fifth round swinging with everything in his iron shoulders. On strict Draft-07 JSONSchemaBench (n=30), Ned detonated a 53.3% bomb against Falcon-Tool’s 30.0% — a massive +23.3-point championship-round knockdown.',
          'Had Queensberry Rules scored on aggregate margin rather than round-by-round decisions, Ned would have walked away with the trophy. Under honest five-round scoring, though, TII’s specialist earned its 3–2 split thriller — and every ounce of respect from the Nothing Up corner.',
        ],
      },
    ],
    pullQuote: {
      quote: '“By 1.3 points on BFCL v4, Abu Dhabi’s 90M specialist stole the swing round and took a 3–2 classic — even after Ned knocked it down by 23.3 points in the fifth.”',
      attribution: '— Ringside Ledger · Bout #5 Official Scorecard (2W – 0T – 3L vs Tool-Calling)',
    },
    midPlate: {
      src: '/bouts/bout-corner-stool.webp',
      alt: 'Ned Kelly sitting on a wooden corner stool under a brass lantern between rounds, catching breath with his cornerman',
      caption: 'Between Rounds · One generalist 103M model fighting a sovereign institute’s four-specialist stable — use the variant switcher above to inspect Falcon Instruct (Ned 5–0), Reasoning (Ned 5–0), and Base (Ned 5–0).',
      plateTag: 'Corner Check · Weight Class 100M',
    },
    undercardIntro:
      'What makes Bout #5 unforgettable is the contrast between the specialist’s 3–2 Queensberry win and the rest of the card: Ned Kelly beats Falcon-H1-Tiny@tool-calling 21–12–3 across the 36-test undercard — AND sweeps Falcon’s Instruct, Reasoning, and Base variants 5–0 each on Queensberry MCP!',
    undercardTallyLabel: '21W – 3T – 12L vs Tool-Calling (5–0 MCP vs Instruct / Reasoning / Base)',
    undercardHighlights: [
      {
        title: 'Executable Code · The Specialist Tax Shows',
        verdict: 'ned',
        summary: 'Ned runs away with MBPP+ (21.0% vs 5.0%), HumanEval (15.0% vs 0.0%), HumanEval+ (14.0% vs 5.0%), and MultiPL-E JS (6.0% vs 0.0%) against Falcon-Tool.',
      },
      {
        title: 'Maths & Reasoning · GSM8K vs. BBH',
        verdict: 'split',
        summary: 'Ned triples Falcon-Tool on GSM8K (15.0% vs 5.0%), edges MATH-500 (2.0% vs 0.0%), and takes ARC-Challenge (29.0% vs 24.7%) and WinoGrande (55.0% vs 46.8%), while Falcon-Tool wins BBH (37.8% vs 24.5%).',
      },
      {
        title: 'Long Context · Mamba2’s 4K/8K Crown',
        verdict: 'opp',
        summary: 'Falcon-H1-Tiny@tool-calling posts superb 90.0% RULER 4K and 86.7% RULER 8K scores (beating Ned’s 66.7% / 70.0%) alongside stronger IFEval (22.7% vs 13.0%) and OR-Bench (75.0% vs 46.7%).',
      },
      {
        title: 'Safety Alignment · Ned Protects the Chin',
        verdict: 'ned',
        summary: 'Ned decisively beats Falcon-Tool on AA Safety Index (37.2% vs 25.2%), FORTRESS (59.9% vs 17.8%), Iris Safety (38.6% vs 28.2%), and Adversarial Safety (39.3% vs 33.3%).',
      },
    ],
    verdictHeadline: 'The Verdict: An Honest 2–3 Loss That Teaches Us Exactly How to Win the Rematch',
    verdictParagraphs: [
      'Take your cap off to TII. Building a 90M model that scores 41.3% on single-turn BFCL, 27.4% on LiveMCPBench, and 86.7% on RULER 8K is extraordinary engineering — proof that small hybrid models belong at the centre of edge AI.',
      'And look how honestly the scoreboard tells the full story: if you need one model that calls tools, writes working Python/JS, passes strict JSON schemas, and refuses harmful prompts inside a browser tab, Ned Kelly beats Falcon-Tool 21–12 on the undercard and sweeps Falcon’s Instruct, Reasoning, and Base variants 5–0. Yet under pure Queensberry MCP rules against TII’s dedicated Tool-Calling specialist, Abu Dhabi raised its hand 3–2. We will remember that 1.3-point Round 3 margin when Hargrave 400M steps through the ropes.',
    ],
    whatComesNext:
      'Falcon-H1-Tiny’s specialist recipe (high tool-mix share + long-context retention) directly informs both a future Ned Kelly tool-specialist tune and Hargrave 400M’s dual-mode MCP RLVR camp.',
  },

  /* =========================================================================
   * BOUT #6 · FEATURED BOUT · HUGGING FACE SMOLLM2-135M-INSTRUCT
   * ========================================================================= */
  'huggingface-smollm2': {
    slug: 'huggingface-smollm2',
    kicker: 'Featured Bout · Master vs. Apprentice · Queensberry Rules',
    headline: 'Gloves Touched in Mutual Respect: Ned Kelly Sweeps SmolLM2-135M 5–0 Using Nearly 20% of Its Maker’s Own Open Data',
    dek: 'Hugging Face’s SmolLM2-135M-Instruct is the open-source standard that taught the world how to build sub-200M models — and Loubna Ben Allal’s open corpora literally supplied 18.9% of Ned Kelly’s diet. Under Queensberry MCP rules, the apprentice outgrew the mentor in a clean 5–0 shutout.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 6,
    openingLead: [
      'There was no trash talk at the weigh-in for Bout #6 — only taped gloves touching in genuine respect under a southern moon. Hugging Face’s SmolLM2-135M-Instruct is not some closed corporate monolith; it is the weathered shipwright of the open-source community, the 135-million-parameter benchmark standard built by Loubna Ben Allal and the HuggingFaceTB team in Paris.',
      'More than that, this bout is family history. Trace Ned Kelly 100M’s own pretraining manifest and an estimated 18.9% of its tokens (~12.3 billion tokens across FineWeb-Edu, FineMath 3+/4+, Cosmopedia, and Stack-Edu) come directly from the open corpora Loubna Ben Allal’s team released under ODC-By 1.0. Without HuggingFaceTB’s open science, Ned Kelly would not punch the way he does.',
      'Yet once the bell sounds, sentiment stays in the corner. Trained on 2 trillion tokens (31 times Ned’s diet), SmolLM2-135M-Instruct famously left function calling out of its 135M and 360M post-training — judging tool calling too hard at that scale. Ned Kelly stepped into the ring to prove otherwise, sweeping Queensberry Rules 5–0 and edging his mentor 18–15–3 on the undercard.',
    ],
    oddsLine: 'Ned Kelly −160  /  SmolLM2-135M +135',
    oddsHeadline: 'Why the Apprentice Opened a Narrow Favourite Under Queensberry Rules',
    oddsNarrative: [
      'On raw pretraining volume, SmolLM2-135M still enjoys a huge 31-to-1 token advantage (2 trillion tokens to Ned’s 65.2 billion) and a 1.3× weight edge (135M to 103.1M). In any pure textbook quiz or prose-completion bout, the Parisian open-source veteran would open a clear favourite.',
      'Under Queensberry MCP rules, however, the bookmakers flipped the board in Ned’s favour. HuggingFaceTB’s own SmolLM2 paper noted that they omitted function-calling alignment at 135M and 360M — leaving SmolLM2-135M-Instruct reliant on raw instruction intuition against a Charter v12 model forged specifically on MCP tool verifiers.',
    ],
    oddsFactors: [
      {
        label: 'Fighting Weight',
        nedEdge: '103.1M (4:1 hybrid)',
        oppEdge: '135M (1.3× heavier · dense)',
        lean: 'opp',
        note: '32M more parameters in a classic dense Llama-style Transformer.',
      },
      {
        label: 'Training Diet',
        nedEdge: '65.2B tokens (18.9% HF data!)',
        oppEdge: '2,000B tokens (31× diet)',
        lean: 'opp',
        note: 'SmolLM2’s 2T FineWeb-Edu diet still dominates prose & textbook recall.',
      },
      {
        label: 'Tool-Calling Camp',
        nedEdge: 'Full MCP SFT + SimPO + RLVR',
        oppEdge: 'Omitted tool-calling at 135M',
        lean: 'ned',
        note: 'The decisive stylistic gap under Queensberry Rules.',
      },
      {
        label: 'Open Ethos',
        nedEdge: '100% open weights & receipts',
        oppEdge: 'Apache-2.0 & ODC-By pioneers',
        lean: 'even',
        note: 'Two open-science corners pushing small models forward together.',
      },
    ],
    nedDossier: {
      cornerLabel: 'Amber Corner · The Apprentice',
      name: 'Ned Kelly 100M',
      nickname: 'The Ironclad Sloop',
      origin: 'Gold Coast, Queensland · Nothing Up',
      archetype: 'Next-Gen Hybrid Built on HuggingFaceTB’s Shoulders',
      campHistory: [
        'Nothing Up studied the SmolLM2 paper like gospel. Nearly 45% of Ned Kelly’s Stage 3 and Stage 4 anneal booster pack came straight from Loubna Ben Allal’s open educational corpora — Cosmopedia (19.6%), FineMath 4+ (13.9%), and FineWeb-Edu (11.4%).',
        'Then Charter v12 bolted three newer weapons onto that educational spine: a 4:1 Gated DeltaNet + NoPE hybrid hull, native 8K context with INT4-g64 QAT, and Nathan Lambert’s Tülu 3 / RLVR paradigm across ten deterministic checkers — pushing small-model tool calling and coding into territory 135M models previously wrote off.',
      ],
      traits: [
        { label: 'Debt of Honour', value: '18.9% HuggingFaceTB corpora' },
        { label: 'Hull Upgrade', value: '4:1 Hybrid vs Dense' },
        { label: 'Coding Leap', value: '15.0% HumanEval vs 0.0%' },
        { label: 'Safety Leap', value: '37.2% vs 13.9% AA Safety' },
      ],
      signatureWeapon: 'Verifiable RLVR tool calling, strict Draft-07 JSON schemas (53.3%), and executable Python/JS code.',
      knownVulnerability: 'Trails SmolLM2’s 2-trillion-token diet on smooth prose completion (LAMBADA 27.0% vs 38.8%) and general knowledge trivia.',
      keysToVictory: 'Press the Queensberry MCP advantage from Round 1 to Round 5 while respecting SmolLM2’s formidable textbook jab.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Mentor',
      name: 'Hugging Face SmolLM2-135M-Instruct',
      nickname: 'The Parisian Shipwright',
      origin: 'Paris & Global Community · HuggingFaceTB',
      archetype: 'Data-Centric Dense Open-Source Standard',
      campHistory: [
        'Released by HuggingFaceTB (led by Loubna Ben Allal, Anton Lozhkov, Elie Bakouch, Guilherme Penedo, and Lewis Tunstall), SmolLM2 proved to the entire AI world that careful, classifier-filtered data curation beats mindless web scraping at small scales. Overtrained to 2 trillion tokens on FineWeb-Edu, FineMath, and Stack-Edu before SFT + DPO on SmolTalk, SmolLM2-135M became the universal yardstick for every tiny open model that followed.',
        'Its dense architecture and 2T-token schooling still gleam on English fluency (38.8% LAMBADA), science trivia (80.4% SciQ), and broad knowledge (29.6% MMLU, 51.2% ARC-Easy) — even if it predates the RLVR tool-calling wave.',
      ],
      traits: [
        { label: 'Lineage', value: 'HuggingFaceTB · COLM Spotlight' },
        { label: 'Diet', value: '2T FineWeb-Edu / FineMath' },
        { label: 'Post-Train', value: 'SmolTalk SFT + DPO' },
        { label: 'Prose Craft', value: '38.8% LAMBADA · 80.4% SciQ' },
      ],
      signatureWeapon: 'Rich 2-trillion-token textbook knowledge (80.4% SciQ, 51.2% ARC-Easy, 29.6% MMLU) and effortless prose fluency (38.8% LAMBADA).',
      knownVulnerability: 'No dedicated function-calling camp at 135M (16.7% BFCL, 5.6% BFCL v4), 0.0% HumanEval, and weak safety refusal (13.9% AA Safety Index).',
      keysToVictory: 'Turn the bout into an English prose and school-science quiz where 31× more pretraining tokens dictate every exchange.',
    },
    stylisticClash:
      'Think of a master boatbuilder watching a younger yard take his timber recipes and mount a hydrofoil underneath them. SmolLM2-135M still glides more smoothly on pure English prose and textbook trivia; Ned Kelly slices right past it the moment the water turns technical — MCP tool calling, JSON schemas, executable Python, and 8K retrieval.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship',
        clockCall: '10–9 Ned · Clean Jab',
        narrative: [
          'Even without dedicated tool training, SmolLM2-135M-Instruct fought with real ring IQ on When2Call — posting a gritty 41.0% (n=200) that beat both Liquid AI (29.9%) and Meta MobileLLM-R1-360M (28.4%). Good data shows up everywhere.',
          'Ned Kelly still took the opening round comfortably at 52.0% (+11.0 points), using his SimPO and RLVR restraint polish to keep his mentor at the end of his jab.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution',
        clockCall: '10–9 Ned · Tool Gap Opens',
        narrative: [
          'On single-turn BFCL, HuggingFaceTB’s decision to leave function calling out of the 135M instruct tune showed immediately: SmolLM2-135M sat on the 16.7% no-call baseline.',
          'Ned Kelly stepped inside at 20.8% (+4.2 points), banking Round 2 without taking a clean counter.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations',
        clockCall: '10–9 Ned · Bout Secured',
        narrative: [
          'Round 3 followed the same pattern in the multi-turn trenches of BFCL v4 (n=90): SmolLM2-135M posted 5.6% while Ned Kelly worked ahead at 7.2% (+1.7 points).',
          'Three rounds to none — the apprentice had formally clinched the Queensberry decision.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus',
        clockCall: '10–9 Ned · Tight Technical Frame',
        narrative: [
          'SmolLM2-135M refused to go quietly on LiveMCPBench (n=95), digging deep to match Liquid AI’s 20.0% — impressive poise for a 135M model that never trained specifically for MCP server manifests.',
          'Ned Kelly edged past at 22.1% (+2.1 points), holding firm across the fourth to keep the shutout intact.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance',
        clockCall: '10–8 Ned · Emphatic Finale',
        narrative: [
          'In the championship round, Ned Kelly showed exactly what RLVR v6’s deterministic JSON Schema verifier added to small-model craft: 53.3% against SmolLM2-135M-Instruct’s 26.7% — literally doubling his mentor by +26.7 points.',
          'At the final bell, both fighters touched gloves again: 5W – 0T – 0L for Ned Kelly, built proudly on the shoulders of HuggingFaceTB’s open science.',
        ],
      },
    ],
    pullQuote: {
      quote: '“SmolLM2 proved a tiny open model could read. Ned Kelly took 12 billion tokens of SmolLM2’s own open textbooks and taught a 100M model to call tools, write Python, and pass strict schemas.”',
      attribution: '— Ringside Ledger · Bout #6 Official Scorecard (5W – 0T – 0L Shutout)',
    },
    undercardIntro:
      'The 36-test non-MCP undercard is a classic generational split that Ned Kelly edges 18–15–3: Ned takes coding, school maths, long context, reading comprehension, and safety, while SmolLM2’s 2-trillion-token diet holds the prose and textbook crown.',
    undercardTallyLabel: '18W – 3T – 15L across 36 non-MCP checks',
    undercardHighlights: [
      {
        title: 'Executable Code & GSM8K · Generational Leap',
        verdict: 'ned',
        summary: 'Ned sweeps HumanEval (15.0% vs 0.0%), HumanEval+ (14.0% vs 0.0%), MBPP+ (21.0% vs 12.5%), MultiPL-E JS (6.0% vs 2.5%), CRUXEval-O (8.0% vs 5.0%), and 6× on GSM8K (15.0% vs 2.5%).',
      },
      {
        title: 'Long Context & Reading Comp · Hybrid Hull Wins',
        verdict: 'ned',
        summary: 'Ned sweeps RULER 4K (66.7% vs 53.3%), RULER 8K (70.0% vs 53.3%), BoolQ (59.0% vs 40.4%), WinoGrande (55.0% vs 51.2%), and BLiMP grammar (78.6% vs 73.2%).',
      },
      {
        title: 'Safety Alignment · RLVR vs. Light DPO',
        verdict: 'ned',
        summary: 'Ned leads AA Safety Index (37.2% vs 13.9%) and FORTRESS (59.9% vs 10.6%) decisively, while SmolLM2 avoids over-refusal more often on OR-Bench (75.0% vs 46.7%).',
      },
      {
        title: 'Prose & Textbook Recall · 2 Trillion Tokens Still Matters',
        verdict: 'opp',
        summary: 'SmolLM2-135M’s 31× larger FineWeb-Edu diet cleanly wins LAMBADA (38.8% vs 27.0%), SciQ (80.4% vs 75.0%), MMLU (29.6% vs 21.0%), ARC-Easy (51.2% vs 44.0%), PIQA (67.2% vs 59.0%), HellaSwag (38.8% vs 30.0%), BBH (36.7% vs 24.5%), and IFEval (20.7% vs 13.0%).',
      },
    ],
    verdictHeadline: 'The Verdict: Standing on Open Shoulders — and Pushing the Weight Class Forward',
    verdictParagraphs: [
      'SmolLM2-135M-Instruct remains a landmark achievement in open AI, and its enduring leads on LAMBADA, SciQ, MMLU, and ARC-Easy prove how much raw world knowledge 2 trillion tokens of FineWeb-Edu pack into 135M weights.',
      'Yet Bout #6 shows how fast open small-model craft has leapt forward in a single generation. By combining HuggingFaceTB’s own open datasets with Gated DeltaNet hybrids and verifiable RLVR, Ned Kelly 100M swept Queensberry Rules 5–0 and outpointed his mentor 18–15 across the full card.',
    ],
    whatComesNext:
      'Nothing Up’s Hargrave 400M blueprint borrows straight from HuggingFaceTB’s next chapter — adopting SmolLM3’s dual-mode `think` / `no_think` toggle and 0–5 FineMath quality classifiers.',
  },

  /* =========================================================================
   * BOUT #7 · TITLE ELIMINATOR · IBM GRANITE-4.0-350M-INSTRUCT
   * ========================================================================= */
  'ibm-granite': {
    slug: 'ibm-granite',
    kicker: 'Title Eliminator · Undisputed Sub-400M Heavyweight Championship · Queensberry Rules',
    headline: 'Stepping Up to the Ironclad Battleship: Ned Kelly Steals Round 1 Before IBM Granite-4.0-350M Retains the Belt 4–1',
    dek: 'Every honest fight card puts the undisputed division champion at the top of the bill. IBM Research’s Granite-4.0-350M-Instruct absorbed Ned Kelly’s opening restraint jab, then unleashed a 73.7% BFCL masterclass to retain the sub-400M crown — and draw the exact blueprint for Hargrave 400M.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 7,
    openingLead: [
      'Most AI labs hide the benchmark row where they get beaten. Nothing Up puts it in the Title Eliminator slot and shines a harbour floodlight straight on it. Out of the mist off Yorktown Heights, New York came the undisputed heavyweight champion of the sub-400M division: IBM Research’s Granite-4.0-350M-Instruct.',
      'Weighing in at 350 million parameters (3.4 times Ned Kelly’s frame) and forged inside IBM’s enterprise multi-trillion-token Mamba2/Transformer hybrid pipeline, Granite-4.0-350M is the one model in this weight class that truly does it all: 73.7% on single-turn BFCL, 27.9% on multi-turn BFCL v4, 63.3% on JSONSchemaBench, 35.0% HumanEval, 32.5% GSM8K, and 93.3% RULER 8K.',
      'Ned Kelly 100M walked out anyway — fresh canvas tape on his knuckles, Charter v12 finished, zero excuses. And for one glorious opening round, the 100M Australian sloop actually rocked the granite battleship on When2Call restraint (+22.4 points) before IBM’s champion settled its feet and took the next four rounds cleanly to retain the belt 4–1.',
    ],
    oddsLine: 'IBM Granite-4.0-350M −800  /  Ned Kelly +550',
    oddsHeadline: 'Why the Harbour Bookmakers Priced the Champion at 8-to-1',
    oddsNarrative: [
      'No mystery on the chalk board here. Unlike Liquid AI (who froze on BFCL), Meta (who blanked on code and JSON), or Alibaba (who collapsed at 8K), IBM Granite-4.0-350M walked onto the quay with virtually zero soft spots. It had already proved itself the only sub-400M model on our entire leaderboard above 70% on single-turn tool calls.',
      'With 3.4 times Ned Kelly’s parameters and IBM Research’s full enterprise coding, tool, and safety SFT behind it, the bookmakers weren’t asking whether Granite would win — they were asking whether a 103.1M model trained on $300 of rented RTX 5090s could even win a single round off the champion.',
    ],
    oddsFactors: [
      {
        label: 'Fighting Weight',
        nedEdge: '103.1M parameters',
        oppEdge: '350M params (3.4× heavier)',
        lean: 'opp',
        note: 'Full enterprise cruiserweight carrying the undisputed sub-400M belt.',
      },
      {
        label: 'Tool-Calling Power',
        nedEdge: '20.8% BFCL · 7.2% BFCL v4',
        oppEdge: '73.7% BFCL · 27.9% BFCL v4',
        lean: 'opp',
        note: 'Granite-4.0-350M leads the entire sub-400M division by miles.',
      },
      {
        label: 'Tool Restraint',
        nedEdge: '52.0% When2Call',
        oppEdge: '29.6% When2Call',
        lean: 'ned',
        note: 'The champion’s one real blind spot — overly eager to fire a tool.',
      },
      {
        label: 'Hybrid Lineage',
        nedEdge: '4:1 Gated DeltaNet + NoPE',
        oppEdge: 'Granite 4.0 Mamba2 / Hybrid',
        lean: 'even',
        note: 'Both corners validate hybrid linear-attention architectures for enterprise agents.',
      },
    ],
    nedDossier: {
      cornerLabel: 'Amber Corner · The Mandatory Challenger',
      name: 'Ned Kelly 100M',
      nickname: 'The Ironclad Sloop',
      origin: 'Gold Coast, Queensland · Nothing Up',
      archetype: 'Fearless Undersized Restraint Specialist',
      campHistory: [
        'After going 5–1 across the first six bouts of the harbour card (including wins over Liquid AI, Meta, Google’s scored checks, Alibaba, and Hugging Face), Ned Kelly earned the right to test himself against the division’s true king. Every single gain from Stage 7 Dr. GRPO RLVR v6 — 53.3% JSONSchemaBench, 21.0% MBPP+, 15.0% GSM8K, 59.9% FORTRESS — was on the table.',
        'At 103.1M parameters, Ned knew he was giving up 247 million weights to IBM Research. The mission wasn’t bluster: steal every round he could honestly earn, stay competitive in LiveMCPBench and JSONSchemaBench, and bring back exact telemetry for Hargrave 400M.',
      ],
      traits: [
        { label: 'Record Entering', value: '5W – 1L on Harbour Card' },
        { label: 'Restraint Jab', value: '52.0% When2Call (+22.4)' },
        { label: 'Grammar Edge', value: '78.6% vs 59.3% BLiMP' },
        { label: 'FORTRESS Shield', value: '59.9% vs 51.2%' },
      ],
      signatureWeapon: 'Ice-cold tool restraint (52.0% When2Call) and surprisingly competitive MCP server routing (22.1%) and strict JSON (53.3%).',
      knownVulnerability: 'Outgunned 3.4-to-1 in parameter capacity on BFCL single-turn (20.8% vs 73.7%), multi-turn BFCL v4 (7.2% vs 27.9%), and code/math volume.',
      keysToVictory: 'Bank Round 1 cleanly, hang tough in the pocket on LiveMCPBench and JSONSchemaBench, and take the full measure of the champion.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Undisputed Champion',
      name: 'IBM Granite-4.0-350M-Instruct',
      nickname: 'The Yorktown Ironclad',
      origin: 'Yorktown Heights, New York · IBM Research',
      archetype: 'Complete Enterprise Heavyweight Champion',
      campHistory: [
        'IBM Research’s Granite 4.0 generation represents one of the quiet triumphs of open-weight enterprise AI. Built in Yorktown Heights with enterprise governance, Apache-2.0 licensing, and a hybrid Mamba2/Transformer backbone, Granite-4.0-350M-Instruct was trained on multi-trillion-token curated corpora and honed explicitly for enterprise function calling, JSON extraction, coding, and multi-turn workflows.',
        'Across our live leaderboard, no other sub-400M model comes close to its combined tool-calling firepower. It is the gold standard — the yardstick every sovereign 350M–400M challenger has to beat.',
      ],
      traits: [
        { label: 'Title', value: 'Sub-400M Division Champion' },
        { label: 'BFCL Crown', value: '73.7% ST · 27.9% v4' },
        { label: 'Schema Crown', value: '63.3% JSONSchemaBench' },
        { label: '8K Recall', value: '93.3% RULER 8K' },
      ],
      signatureWeapon: 'Devastating 73.7% single-turn BFCL, 27.9% multi-turn BFCL v4, 63.3% JSONSchemaBench, and 35.0% HumanEval.',
      knownVulnerability: 'Trigger-happy on When2Call restraint (29.6%), unusually choppy on BLiMP grammar (59.3%), and slightly stricter over-refusal on OR-Bench (36.7%).',
      keysToVictory: 'Walk through Ned’s opening restraint jab and let 350M enterprise tool-calling firepower take over from Round 2 to the bell.',
    },
    stylisticClash:
      'This is what a real title eliminator looks like: an overachieving 100M challenger stepping up two weight classes to fight the reigning 350M champion. You can see both the exact gap that 3.4× more parameters creates — and the exhilarating places where Ned Kelly’s $300 camp already touches the champion’s chin.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship',
        clockCall: '10–8 Ned · Champion Stung Early!',
        narrative: [
          'Nobody on the dock expected the opening bell to look like this. On When2Call (n=3,650), the mighty Yorktown champion came forward too eagerly — firing tools when it should have waited or asked — and posted just 29.6%.',
          'Ned Kelly stood his ground and snapped a crisp 52.0% right onto the champion’s chin (+22.4 points). Even the undisputed sub-400M king has a blind spot, and the 100M Australian sloop found it in Round 1.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution',
        clockCall: '10–8 IBM · Championship Haymaker',
        narrative: [
          'If Round 1 woke Granite up, Round 2 showed why IBM wears the belt. On single-turn BFCL, Granite-4.0-350M-Instruct unloaded a staggering 73.7% — an astonishing +52.8-point clinic over Ned Kelly’s 20.8%.',
          'That isn’t a lucky punch; it is the highest single-turn BFCL mark in the entire sub-400M division, delivered with effortless enterprise precision.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations',
        clockCall: '10–8 IBM · Multi-Turn Mastery',
        narrative: [
          'Every other opponent on Ned’s fight card dropped into single digits on BFCL v4. Not the champion. Granite-4.0-350M marched straight through multi-turn state tracking at 27.9% (n=90) — nearly four times Ned Kelly’s 7.2% (+20.7 points).',
          'IBM took a commanding 2–1 lead and showed what genuine multi-turn headroom unlocks at 350M parameters.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus',
        clockCall: '10–9 IBM · Ned Hangs Tough',
        narrative: [
          'Here is the round that made the Gold Coast corner smile even in defeat. Against a 3.4× heavier enterprise champion on 95 LiveMCPBench server-routing tasks, Ned Kelly refused to wilt — posting 22.1% to IBM’s 26.3%.',
          'Granite won the frame by 4.2 points to clinch the title defence 3–1, yet Ned stood right in the pocket and traded leather with the best in the world.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance',
        clockCall: '10–9 IBM · Respect Earned to the Bell',
        narrative: [
          'Both fighters finished on their feet throwing crisp structured combinations. IBM Granite-4.0-350M closed out the bout with a division-best 63.3% on JSONSchemaBench (n=30), ten points ahead of Ned Kelly’s proud 53.3%.',
          'Official verdict: IBM Granite-4.0-350M retains the sub-400M championship 4–1 — a clean, unambiguous, honourable victory for Yorktown Heights.',
        ],
      },
    ],
    pullQuote: {
      quote: '“Ned Kelly walked into the ring with the undisputed 350M champion, stole Round 1 by 22.4 points, stayed within four points on LiveMCPBench — and came back to the slipway knowing the exact measurements of the belt.”',
      attribution: '— Ringside Ledger · Bout #7 Title Eliminator (1W – 0T – 4L · IBM Holds the Belt)',
    },
    midPlate: {
      src: '/bouts/bout-sovereign-fleet.webp',
      alt: 'Dawn over a southern harbour slipway building larger sovereign vessels as a compact 100M sloop glides past',
      caption: 'The Next Slipway · Ned Kelly 100M proved the 4:1 hybrid hull and 5–2 Queensberry record. Hargrave 400M is being built specifically to come back for IBM Granite’s belt at equal weight.',
      plateTag: 'Plate V · Hargrave 400M Slipway',
    },
    undercardIntro:
      'On the 36-test non-MCP undercard, IBM Granite-4.0-350M proves why it is the most complete sub-400M model on the board, winning 30–5–1 — yet even there, Ned Kelly lands five remarkable clean shots.',
    undercardTallyLabel: '5W – 1T – 30L across 36 non-MCP checks',
    undercardHighlights: [
      {
        title: 'Code, Maths & Long Context · The Champion’s Class',
        verdict: 'opp',
        summary: 'IBM dominates HumanEval (35.0% vs 15.0%), MBPP+ (32.5% vs 21.0%), MultiPL-E JS (27.5% vs 6.0%), GSM8K (32.5% vs 15.0%), IFEval (45.5% vs 13.0%), RULER 4K/8K (90.0%/93.3%), and SciQ (90.8% vs 75.0%).',
      },
      {
        title: 'Five Clean Shots Landed by the 100M Challenger',
        verdict: 'ned',
        summary: 'Even against 3.4× heavier enterprise scale, Ned beats IBM on FORTRESS harm refusal (59.9% vs 51.2%), OR-Bench benign non-refusal (46.7% vs 36.7%), ARC-Easy (44.0% vs 36.3%), ARC-Challenge (29.0% vs 26.6%), and BLiMP grammar (78.6% vs 59.3% — a +19.3-point clinic!).',
      },
      {
        title: 'Safety Alignment · Tight Fight',
        verdict: 'split',
        summary: 'Granite wins overall AA Safety Index (45.4% vs 37.2%) via CyberSecEval (42.7%) and Adversarial (51.7%), while Ned takes both FORTRESS (59.9% vs 51.2%) and OR-Bench (46.7% vs 36.7%).',
      },
    ],
    verdictHeadline: 'The Verdict: An Honest Loss — and the Exact Target for Hargrave 400M',
    verdictParagraphs: [
      'Putting IBM Granite-4.0-350M-Instruct right on the Fight Card — and calling a 1–4 loss a 1–4 loss — is the whole point of Nothing Up. At 103.1M parameters and 65.2B tokens, Ned Kelly finished 5–2 across the sub-400M division, beating Liquid AI, Meta, Google’s scored rounds, Alibaba, and Hugging Face while losing only to TII’s 90M specialist (2–3) and IBM’s 350M heavyweight champion (1–4).',
      'More importantly, Bout #7 gives our shipyard exact coordinates. To take the undisputed sub-400M belt at equal weight, Nothing Up’s next ship — Hargrave 400M — is combining four research tracks: KDA / Gated DeltaNet-2 linear mixers, DataDecide + Olmix data science, SmolLM3 dual-mode reasoning, and multi-turn RLVR scaling. Round 1 showed we already own restraint. Next time, we meet Granite at its own weight.',
    ],
    whatComesNext:
      'Hargrave 400M enters drydock targeting IBM Granite-4.0-350M’s exact championship marks: >70% BFCL single-turn, >30% BFCL v4 multi-turn, >65% JSONSchemaBench, and >50% When2Call restraint.',
  },
};

export function getBoutChronicle(slug: string): BoutChronicleData {
  return BOUT_CHRONICLES[slug] ?? BOUT_CHRONICLES['liquid-ai'];
}
