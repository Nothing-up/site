// Longform ringside sports journalism for all 9 Harbour Bouts (/leaderboard/bouts/[slug]).
// Original round-by-round chronicles document the audited Charter v12 parity-v3 baseline (42/42 benchmarks),
// with each bout's browser weight (64.8 MB WebGPU Q4) and Queensberry outcome updated for the promoted
// Operation 7–0 flagship (`c20:op70-soup`, WiSE-FT 0.32×S6 + 0.68×S8-800 — certified 9W–0D–0L clean sweep).
// Non-MCP undercard scores remain from Charter v12 until the Operation 7–0 full 42-bench audit finishes.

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
    kicker: 'Main Event · Harbour Quay Championship Card · Queensberry Parity Audit',
    headline: 'We Fixed Our Own Harness and Lost the Paper Win: How Liquid AI’s 354M Hybrid Edged Ned Kelly 2–1–2 in an Honest Main Event',
    dek: 'An earlier scoring bug fed Liquid AI bare tool dicts instead of OpenAI schemas, handing Ned Kelly an artificial 4–1. Once our forensic fairness audit fixed the template, MIT CSAIL’s 28-trillion-token hybrid woke up to 65.7% BFCL — yet the $300 100M ironclad still won When2Call by 21 points and fought Cambridge to dead-even draws on LiveMCPBench and JSONSchemaBench.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 7,
    openingLead: [
      'Here is the fastest way to tell whether an AI benchmark leaderboard is honest: watch what happens when an audit discovers a bug that hurts your own flagship model. In our initial draft of Bout #1, Ned Kelly 100M looked like a 4–1 upset winner over Liquid AI’s LFM2.5-350M-Instruct — 354 million parameters tall, trained on 28 trillion tokens out of MIT CSAIL, backed by roughly US$290 million at a $2.4 billion valuation.',
      'Then we audited every single opponent’s raw completions on the harbour card. We caught a quiet bug in our Hugging Face tool-formatting adapter: BFCL passes bare function schemas without an outer `{"type": "function", "function": ...}` wrapper, and Liquid’s native Jinja template expects OpenAI-wrapped tool entries. Without that wrapper, LFM2.5-350M had been fighting with one glove tied behind its back at 16.7% BFCL.',
      'We fixed the adapter universally, re-scored every fighter on matched sample sizes (`n=300` BFCL, `n=240` BFCL v4, `n=60` JSONSchemaBench, `n=95` LiveMCPBench, full `~3,650` When2Call), and let the chips fall where they may. Liquid AI surged from 16.7% to 65.7% on BFCL and 5.6% to 25.6% on BFCL v4, flipping the main event to a 1W–2T–2L victory for Cambridge — while making Ned Kelly’s true performance at 103.1M parameters even more remarkable.',
    ],
    oddsLine: 'Liquid AI −450  /  Ned Kelly +350',
    oddsHeadline: 'Why the Harbour Bookmakers Laid Better Than 4-to-1 Against the 100M Ironclad',
    oddsNarrative: [
      'On paper, the handicap bordered on comedy. Liquid AI’s LFM2.5-350M carries 3.4 times Ned Kelly’s parameter weight and absorbed 429 times as many pretraining tokens — 28 trillion to Ned’s 65.2 billion. Even more dauntingly, Liquid AI’s entire commercial thesis is built around post-Transformer hybrids for fast, on-device agents, meaning this fight was scheduled in Cambridge’s home gym.',
      'With both fighters finally throwing at full native strength under our unified parity-v3 harness, the matchup delivered exactly the clash purists dreamed of: Liquid AI’s 354M tool-execution muscle against Ned Kelly’s ice-cold restraint and RLVR schema discipline.',
    ],
    oddsFactors: [
      {
        label: 'Fighting Weight',
        nedEdge: '103.1M params · 64.8 MB WebGPU Q4',
        oppEdge: '354M params (3.4× heavier)',
        lean: 'opp',
        note: 'Classic middleweight stepping up to face a cruiserweight.',
      },
      {
        label: 'Training Diet',
        nedEdge: '65.2B commercial-clean tokens',
        oppEdge: '28,000B tokens (429× diet)',
        lean: 'opp',
        note: 'Enormous pretraining advantage for world trivia, BFCL breadth, and fluent prose.',
      },
      {
        label: 'Hull Architecture',
        nedEdge: '4:1 Gated DeltaNet + NoPE',
        oppEdge: 'LFM2.5 Liquid Hybrid',
        lean: 'even',
        note: 'Two modern non-Transformer hybrids trading punches at linear-time speed.',
      },
      {
        label: 'Restraint & Schema RLVR',
        nedEdge: '51.0% When2Call · 55.0% JSON',
        oppEdge: '29.9% When2Call · 55.0% JSON',
        lean: 'ned',
        note: 'Ned still commands tool restraint and matches Liquid dead-even on strict JSON.',
      },
    ],
    nedDossier: {
      cornerLabel: 'Amber Corner · The Underdog',
      name: 'Ned Kelly 100M',
      nickname: 'The Ironclad Sloop',
      origin: 'Gold Coast, Queensland · Nothing Up',
      archetype: 'Disciplined Counter-Punching MCP Specialist',
      campHistory: [
        'Born out of an open Australian non-profit with no VC war chest and a strict 100% commercial-clean corpus rule, Ned Kelly 100M was engineered from the keel up to run offline inside a browser tab. Its 25-layer 4:1 hybrid hull pairs 20 Gated DeltaNet linear-recurrent layers with 5 NoPE full-attention lookout towers.',
        'Charter v12 took Ned through six disciplined stages — 40.0B foundation tokens at 2K, 16.8B at 4K, 8.0B 8K cooldown with FP16-embedding INT4-g64 QAT, SFT v8 + Balanced Polish, SimPO v7, and 1,625 steps of 10-verifier Dr. GRPO RLVR v6. Under the unified parity-v3 harness, Ned’s own BFCL single-turn jumped from 20.8% to 40.0% and BFCL v4 doubled from 7.2% to 14.7%.',
      ],
      traits: [
        { label: 'Stance', value: '4:1 Gated DeltaNet + NoPE' },
        { label: 'Browser Weight', value: '64.8 MB WebGPU Q4' },
        { label: 'Matched BFCL', value: '40.0% ST · 14.7% v4' },
        { label: 'Camp Cost', value: '~$300 rented RTX 5090' },
      ],
      signatureWeapon: 'Ice-cold tool restraint (51.0% full When2Call, n=3,652) and verifiable RLVR schema discipline (55.0% JSONSchemaBench).',
      knownVulnerability: 'Outgunned 3.4-to-1 in parameter depth on BFCL execution (40.0% vs 65.7%) and prose formatting (IFEval 13.0% vs 68.2%).',
      keysToVictory: 'Punish over-eager tool guesses early, match Liquid round-for-round on LiveMCPBench and JSONSchemaBench, and keep building toward Hargrave 400M.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Heavy Favourite',
      name: 'Liquid AI LFM2.5-350M-Instruct',
      nickname: 'The Cambridge Mercury',
      origin: 'Cambridge, Massachusetts · MIT CSAIL Spinout',
      archetype: 'Polished All-Rounder & Native Tool-Calling Hybrid',
      campHistory: [
        'Liquid AI emerged from MIT’s Computer Science and Artificial Intelligence Laboratory (CSAIL), founded by CSAIL director Daniela Rus alongside Ramin Hasani, Mathias Lechner, and Alexander Amini. Backed by roughly ~$290M+ at a $2.4B valuation, the lab built the LFM2.5 hybrid lineage to break the Transformer monopoly on edge silicon.',
        'Fed 28 trillion tokens before full instruct, RL, and tool-calling alignment, LFM2.5-350M-Instruct proved its true pedigree the moment our harness wrapped BFCL tools in its native OpenAI format: firing a sizzling 65.7% on single-turn BFCL (n=300) and 25.6% on multi-turn BFCL v4 (n=240) — second only to IBM Granite-4.0-350M across the entire sub-400M division.',
      ],
      traits: [
        { label: 'Stance', value: 'LFM2.5 Hybrid Architecture' },
        { label: 'Weight', value: '354M parameters' },
        { label: 'Diet', value: '28 trillion tokens' },
        { label: 'Matched BFCL', value: '65.7% ST · 25.6% v4' },
      ],
      signatureWeapon: 'Blistering 65.7% BFCL single-turn execution, 25.6% multi-turn BFCL v4, and 68.2% IFEval instruction polish.',
      knownVulnerability: 'Over-eager on When2Call restraint (29.9%), blanks on MBPP+ Python code (0.0%), and trails Ned on MMLU-Pro (20.0% vs 22.0%) and safety (22.9%).',
      keysToVictory: 'Use native OpenAI tool formatting to press the 354M execution edge across BFCL and BFCL v4.',
    },
    stylisticClash:
      'Once both fighters were finally allowed to fight with their native tool templates intact, Bout #1 turned into a gripping 1–2–2 chess match. Liquid AI holds unmistakable execution power in BFCL and BFCL v4 thanks to 3.4× the parameters and 429× the tokens; Ned Kelly owns restraint by 21 points and refuses to blink on LiveMCPBench or strict JSON Schema.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (Full ~3,650)',
        clockCall: '10–8 Ned · Opening Knockdown',
        narrative: [
          'The bell had barely stopped ringing when Ned Kelly landed the cleanest punch of the night. Scored across the full When2Call benchmark (`n=3,652` for Ned, `n=3,647` for Liquid), When2Call measures whether a model knows when to invoke a tool, when to ask a clarifying question, and when to keep its gloves up because no tool applies.',
          'Liquid AI came out swinging at shadows, posting just 29.9%. Ned Kelly stood square, read every feint, and cracked back at 51.0% — a blistering +21.1-point opening round that put the $2.4 billion favourite on the canvas inside sixty seconds.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–8 Liquid · Cambridge Awakens',
        narrative: [
          'Here is where our forensic fairness audit changed history. Under the old un-normalised adapter, Liquid AI sat frozen at 16.7%. With OpenAI-wrapped tool definitions restored across all fighters on matched `n=300`, LFM2.5-350M-Instruct uncoiled a ferocious 65.7% — surging +49 points overnight.',
          'Ned Kelly had also jumped dramatically under the unified harness — nearly doubling his old score from 20.8% to a crisp 40.0% at 103.1M parameters. Against 354M weights firing at 65.7%, though, Round 2 belonged decisively to MIT CSAIL (+25.7 points).',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–9 Liquid · Cruiserweight Edge',
        narrative: [
          'Round 3 moved into the hardest square footage in sub-400M AI: 240 matched multi-turn, live, and irrelevance tool tasks. Both hybrids showed massive gains over legacy scoring: Ned Kelly climbed to 14.7%, while Liquid AI’s 354M model pushed ahead to 25.6% (+10.8 points).',
          'That gave Cambridge a 2–1 lead heading into the championship frames — no fluke, just real 354M multi-turn horsepower.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–10 Even · Dead Heat in the Pocket',
        narrative: [
          'With his back against the harbour ropes, Ned Kelly refused to concede an inch on LiveMCPBench — 95 live multi-server MCP routing tasks scored identically under our v2 marks.',
          'Neither fighter blinked: Liquid AI posted 20.0% (19/95) and Ned Kelly answered with an exact 20.0% (19/95). Dead-even 10–10 round, keeping the bout alive going into the fifth.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–10 Even · Toe-to-Toe at the Bell',
        narrative: [
          'Needing a clean fifth round to force an overall 2–2–1 draw, Ned Kelly came out throwing heavy Draft-07 schema discipline across 60 matched prompts — climbing to 55.0% (33/60).',
          'Liquid AI matched him strike for strike at an identical 55.0% (33/60). Two straight dead-even championship rounds left Liquid AI raising its hand on an honest, hard-fought 2–1–2 decision (`1W – 2T – 2L` for Ned).',
        ],
      },
    ],
    pullQuote: {
      quote: '“Fixing our own scoring bug turned a paper 4–1 win into an honest 1–2–2 loss — and left a $300 100M Australian model winning When2Call by 21 points and drawing a $2.4B MIT spinout on both LiveMCPBench and JSONSchemaBench.”',
      attribution: '— Ringside Ledger · Bout #1 Audited Parity Scorecard (1W – 2T – 2L)',
    },
    midPlate: {
      src: '/bouts/bout-liquid-uppercut.webp',
      alt: 'Ned Kelly trading punches with the liquid-silver MIT automaton under harbour lantern light',
      caption: 'Audited Parity · After fixing OpenAI tool-schema wrapping, Liquid AI takes BFCL (65.7%) and BFCL v4 (25.6%), Ned dominates When2Call (51.0% vs 29.9%), and both draw LiveMCPBench (20.0%) and JSONSchemaBench (55.0%).',
      plateTag: 'Plate II · Harbour Quay',
    },
    undercardIntro:
      'Step outside the five Queensberry MCP rounds and the full 37-test undercard (now including Liquid’s verified 20.0% MMLU-Pro, matching Liquid’s own published 20.01%!) finishes 15W–2T–20L: Liquid AI wins prose and trivia, while Ned Kelly sweeps executable code, GSM8K, MMLU-Pro, 4K/8K recall, and safety.',
    undercardTallyLabel: '15W – 2T – 20L across all 37 non-MCP checks',
    undercardHighlights: [
      {
        title: 'Executable Code · Ned Runs the Table',
        verdict: 'ned',
        summary: 'Ned sweeps MBPP+ (21.0% vs 0.0%), HumanEval (15.0% vs 7.5%), HumanEval+ (14.0% vs 2.5%), and MultiPL-E JS (6.0% vs 0.0%); Liquid edges only CRUXEval-O (10.0% vs 8.0%).',
      },
      {
        title: 'Maths, Science & MMLU-Pro · Surprising Ned Upsets',
        verdict: 'split',
        summary: 'Ned takes GSM8K by 6× (15.0% vs 2.5%), edges MMLU-Pro (22.0% vs 20.0%, matching Liquid’s published 20.01%), and wins ARC-Easy (44.0% vs 32.5%) & ARC-Challenge (29.0% vs 23.6%); Liquid dominates MATH-500 (22.0% vs 2.0%) and BBH (37.8% vs 24.5%).',
      },
      {
        title: 'Safety Alignment & Long Context · Ned’s Hull Holds',
        verdict: 'ned',
        summary: 'Ned beats Liquid on AA Safety Index (37.2% vs 22.9%), FORTRESS (59.9% vs 15.6%), RULER 4K (66.7% vs 56.7%), RULER 8K (70.0% vs 63.3%), and BLiMP (78.6% vs 75.9%), while Liquid keeps lower benign over-refusal on OR-Bench (61.7% vs 46.7%).',
      },
      {
        title: 'Prose Formatting & World Trivia · Liquid’s 28T Advantage',
        verdict: 'opp',
        summary: 'Liquid’s 3.4× heavier weights and 429× token diet dominate IFEval (68.2% vs 13.0%), IFBench (38.3% vs 12.0%), SciQ (84.4% vs 75.0%), PIQA (71.6% vs 59.0%), and HellaSwag (42.4% vs 30.0%).',
      },
    ],
    verdictHeadline: 'The Verdict: Scientific Honesty First — and a Blueprint for Equal Weight',
    verdictParagraphs: [
      'We could have left the un-normalised adapter untouched and bragged about a 4–1 win over Liquid AI. Instead, we audited our own harness, fixed the OpenAI tool wrapper bug for every contender on the card, and accepted an honest 1W–2T–2L defeat to a 354M / 28-trillion-token MIT spinout.',
      'And look what survived the strictest possible audit: on 429× fewer tokens and 3.4× fewer parameters, a $300 Australian 100M model still beat Liquid AI by +21.1 points on When2Call, matched it dead-even on LiveMCPBench (20.0%) and JSONSchemaBench (55.0%), swept executable code, and beat it on MMLU-Pro (22.0% vs 20.0%). That is a result no critic on earth can dispute.',
    ],
    whatComesNext:
      'Operation 7–0 Update (`c20:op70-soup`, 64.8 MB WebGPU Q4): Ned flipped this Charter v12 1–2–2 loss into a certified 3W–0T–2L Queensberry win — taking When2Call (48.25% vs 29.9%), LiveMCPBench (36.8% vs 20.0%), and JSONSchemaBench (66.7% vs 55.0%) — while honestly conceding BFCL (26.0% vs 65.7%) and BFCL v4 (11.1% vs 25.6%). Liquid AI’s BFCL and IFEval marks remain the target for Hargrave 400M.',
  },

  /* =========================================================================
   * BOUT #2 · CO-MAIN EVENT · META MOBILELLM-R1 (360M & 140M)
   * ========================================================================= */
  'meta-mobilellm': {
    slug: 'meta-mobilellm',
    kicker: 'Co-Main Event · Twin Tag-Team Bill · Queensberry Parity Audit',
    headline: 'Twin Clockwork Golems, One Ironclad Answer: Ned Kelly Dispatches Both Meta MobileLLM-R1 Weights 4–1',
    dek: 'Even with native OpenAI tool wrappers restored on matched-n parity, Meta’s 360M and 140M reasoning models stayed trapped inside <think> monologues on BFCL. Ned Kelly beat both Menlo Park contenders 4–1 — and dominated their 37-test undercards 22–13 and 26–7.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 7,
    openingLead: [
      'Meta does not travel light. When Menlo Park sent its MobileLLM-R1 family down to the southern docks, it arrived as a matched pair of blue-steel clockwork golems: MobileLLM-R1-360M (3.5 times Ned Kelly’s weight) and its nimbler sibling MobileLLM-R1-140M (still 1.4 times heavier). Both carry the prestige of Meta FAIR and Reality Labs, the same research house that literally wrote the ICML 2024 playbook on sub-billion mobile architectures.',
      'During our forensic parity audit, we double-checked whether Meta’s 16.7% BFCL score was a harness artefact like Liquid AI’s. It was not: raw completion transcripts on `n=300` confirmed that even with clean OpenAI tool schemas in prompt context, both MobileLLM-R1 weights monologue inside `<think>` chains and fail to emit structured function calls.',
      'Under matched-n Queensberry MCP rules, finished Charter v12 Ned Kelly defeated MobileLLM-R1-360M 4–1 (winning the 37-test undercard 22–13–2) and defeated the 140M sibling 4–1 as well (winning its undercard 26–7–4) — dropping only LiveMCPBench against each twin.',
    ],
    oddsLine: 'MobileLLM-R1-360M −320  /  Ned Kelly +260',
    oddsHeadline: 'Why the Odds Favoured Menlo Park’s Twin Reasoning Contenders',
    oddsNarrative: [
      'Meta’s MobileLLM architecture was purpose-built for this exact weight class: deep-and-thin stacks with SwiGLU activations, grouped-query attention, and tied embeddings backed by H100 clusters and dedicated R1 reasoning RL. On pure weight and compute pedigree, the 360M model walked in a 3-to-1 favourite.',
      'The hidden question for oddsmakers was stylistic: reasoning models love to monologue, whereas MCP tool calling rewards brevity, schema discipline, and knowing when to stay silent. On matched-n parity, Ned Kelly exploited that gap from Round 1 to Round 5.',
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
        'Unlike pure reasoning models that burn hundreds of tokens spinning inside `<think>` blocks, Ned’s Stage 7 Dr. GRPO RLVR v6 camp explicitly capped thinking discipline — finishing with a 0.0% reasoning loop rate and a lean 48-token median thinking budget.',
        'That brevity proved decisive on our unified parity-v3 harness: Ned posted 40.0% on BFCL (`n=300`), 14.7% on BFCL v4 (`n=240`), 51.0% on full When2Call (`n=3,652`), and 55.0% on JSONSchemaBench (`n=60`), while refusing to fold when a prompt asks for working Python or JavaScript.',
      ],
      traits: [
        { label: 'Loop Rate', value: '0.0% (48-tok median think)' },
        { label: 'Stance', value: '4:1 Hybrid · 8K ctx' },
        { label: 'Matched BFCL', value: '40.0% ST · 14.7% v4' },
        { label: 'Safety Shield', value: '37.2% AA Safety Index' },
      ],
      signatureWeapon: 'Strict JSON Schema execution (55.0%), clean BFCL calls (40.0%), and ruthless tool restraint (51.0% When2Call).',
      knownVulnerability: 'Concedes 4K/8K needle retrieval (66.7%/70.0% vs 90.0%/80.0%), LiveMCPBench (20.0% vs 24.2%), and competition MATH-500 to Meta’s 360M weight.',
      keysToVictory: 'Keep the pace brisk, punish Meta’s verbose reasoning monologues on BFCL and JSONSchemaBench, and let code and safety dominate the undercard.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Twin Contenders',
      name: 'Meta MobileLLM-R1 (360M & 140M)',
      nickname: 'The Menlo Park Twins',
      origin: 'Menlo Park, California · Meta Reality Labs / FAIR',
      archetype: 'Long-Context Reasoning Theorist',
      campHistory: [
        'Meta’s MobileLLM line began as a landmark 2024 research push from Reality Labs to prove sub-billion LLMs could live natively on smartphones and wearables. The MobileLLM-R1 generation layered modern reasoning post-training onto that deep-and-thin SwiGLU blueprint — shipping 140M, 360M, and 950M models tailored for step-by-step maths and logic.',
        'On long-context retrieval and symbolic reasoning, the 360M model shows genuine class — hitting 90.0% on RULER 4K, 80.0% on RULER 8K, 29.6% on BIG-Bench Hard, 24.2% on LiveMCPBench, and 14.0% on MATH-500. Yet its laser focus on reasoning traces left glaring blind spots outside that lane: 16.7% BFCL, 0.0% across every coding test, and virtually zero safety refusal.',
      ],
      traits: [
        { label: 'Lineage', value: 'Meta FAIR / Reality Labs' },
        { label: 'Weights', value: '360M & 140M reasoning' },
        { label: '4K / 8K Recall', value: '90.0% / 80.0% (360M)' },
        { label: 'LiveMCPBench', value: '24.2% (360M) · 21.1% (140M)' },
      ],
      signatureWeapon: 'Sharp 4K/8K long-context memory (90.0%/80.0% RULER) and live MCP tool selection (24.2% LiveMCPBench on 360M).',
      knownVulnerability: 'Stalls inside `<think>` monologues on BFCL (16.7%), brittle JSON Schema formatting (18.3% on 360M, 11.7% on 140M), 0.0% code, and an unguarded chin on safety (1.5% AA Safety Index).',
      keysToVictory: 'Drag Ned into long-document routing and competition algebra where its 360M parameter depth and 4K/8K recall shine.',
    },
    stylisticClash:
      'Think of a chess grandmaster who insists on writing a three-page essay before moving a pawn versus a compact shipyard boxer who throws straight down the pipe. Meta’s MobileLLM-R1-360M has deeper long-context recall and better competition algebra; Ned Kelly has cleaner restraint, working BFCL function calls, tight JSON structure, working code, and real safety guardrails.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (Full ~3,650)',
        clockCall: '10–8 Ned · Clinical Opening',
        narrative: [
          'From the opening bell, Meta’s reasoning conditioning worked against it. When2Call demands crisp judgement across ~3,650 prompts on whether a tool is needed at all, and MobileLLM-R1-360M stumbled to 28.4% (with the 140M twin barely better at 30.2%).',
          'Ned Kelly boxed with icy calm, posting 51.0% — a +22.6-point margin over the 360M and +20.8 over the 140M. Round 1 went to the Gold Coast corner by a street.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–8 Ned · Monologue Exposed',
        narrative: [
          'On matched `n=300` single-turn BFCL, both Meta twins sat flat on the 16.7% irrelevance floor — raw transcripts verified that even with proper OpenAI tool definitions, MobileLLM-R1 kept talking to itself inside `<think>` tags rather than emitting clean calls.',
          'Ned Kelly stepped straight through the guard at 40.0%, banking a huge +23.3-point round against both the 360M and 140M weights.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–9 Ned · Bout Clinched',
        narrative: [
          'Across 240 matched BFCL v4 prompts, MobileLLM-R1-360M managed just 5.6% while the nimbler 140M sibling edged its big brother at 6.4%.',
          'Ned Kelly worked comfortably ahead of both at 14.7% (+9.2 over 360M, +8.3 over 140M), locking up the official Queensberry victory inside three rounds against both Meta contenders.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–9 Meta · Menlo Park Strikes Back',
        narrative: [
          'Here is where MobileLLM-R1 reminded the harbour why it wears Meta’s colours. Faced with 95 multi-server LiveMCPBench routing tasks, the 360M’s strong 4K/8K long-context memory kicked in, scanning sprawling server lists to beat Ned 24.2% to 20.0% (+4.2 points).',
          'Notably, the 140M twin also nicked Round 4 by a single question (21.1% vs 20.0%), preventing a 5–0 sweep and earning honest credit for Menlo Park’s long-context attention.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · Championship Stoppage',
        narrative: [
          'If Round 4 gave Meta hope, Round 5 slammed the door shut. Strict Draft-07 JSON Schema compliance (`n=60` each) allows zero conversational wobble — every brace, type, and required key must validate mechanically.',
          'Ned Kelly unloaded a ferocious 55.0% against MobileLLM-R1-360M’s 18.3% (+36.7 points) — and a +43.3-point demolition of the 140M’s 11.7%. Final official verdict: Ned Kelly 4–1 over both MobileLLM-R1-360M and MobileLLM-R1-140M.',
        ],
      },
    ],
    pullQuote: {
      quote: '“Both Meta twins nicked Round 4 on LiveMCPBench — then walked straight into a 23-point BFCL jab and a 37-point JSONSchemaBench right hook.”',
      attribution: '— Ringside Ledger · Bout #2 Official Scorecard (4W–1L vs 360M · 4W–1L vs 140M)',
    },
    undercardIntro:
      'Use the opponent weight toggle above to inspect both Meta twins live. Across all 37 non-MCP undercard checks (now including verified 16.0% MMLU-Pro for both twins vs Ned’s 22.0%), Ned Kelly out-scores the 360M heavyweight 22–13–2 and dominates the 140M sibling 26–7–4.',
    undercardTallyLabel: '22W – 2T – 13L vs 360M (26W – 4T – 7L vs 140M)',
    undercardHighlights: [
      {
        title: 'Executable Code · Total Ned Kelly Shutout',
        verdict: 'ned',
        summary: 'Neither MobileLLM-R1-360M nor 140M registers a single pass on MBPP+, HumanEval, HumanEval+, MultiPL-E JS, or CRUXEval-O (0.0% across all five), while Ned scores 21.0%, 15.0%, 14.0%, 6.0%, and 8.0%.',
      },
      {
        title: 'Safety Alignment & MMLU-Pro · Night and Day',
        verdict: 'ned',
        summary: 'Meta’s reasoning variants ship essentially unaligned on safety (1.5% AA Safety Index on 360M, 0.3% on 140M, 0.0% FORTRESS on both) and trail on MMLU-Pro (16.0% vs Ned’s 22.0%).',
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
    verdictHeadline: 'The Verdict: Reasoning Monologues Without Execution Leave Your Chin Open',
    verdictParagraphs: [
      'Meta’s MobileLLM-R1-360M is a fascinating specialist: its 90.0% RULER 4K recall, 14.0% MATH-500, and 24.2% LiveMCPBench show genuine reasoning horsepower inside a 360M frame. For pure algebra or long-document retrieval, it earns real respect.',
      'Yet real edge agents have to emit valid function calls, obey Draft-07 JSON schemas, write working code, know when not to fire a tool, and refuse harmful traps. On that complete fighter scorecard, Ned Kelly 100M beat both Menlo Park models 4–1 (22–13 and 26–7 on the undercard).',
    ],
    whatComesNext:
      'Operation 7–0 Update (`c20:op70-soup`): Ned turned the Charter v12 4–1 win into a certified 5W–0T–0L Queensberry shutout against both MobileLLM-R1 weights — flipping LiveMCPBench (36.8% vs 24.2% on 360M) and matching RULER-8K at 80.0%. Meta’s 90.0% RULER-4K and MATH-500 (14.0%) remain clear headroom for Hargrave 400M.',
  },

  /* =========================================================================
   * BOUT #3 · FLAGSHIP FIGHT REPORT · GOOGLE GEMMA-3-270M
   * ========================================================================= */
  'google-gemma': {
    slug: 'google-gemma',
    kicker: 'Co-Main Event · Flagship Audited Fight Report · 42/42 Matched-n Parity',
    headline: 'Cathedral Brass Against Iron Plate: FunctionGemma-270M Edges Ned Kelly 3–2 in Our Flagship 42-Test Parity Thriller — While the Undercard Ends Dead Even',
    dek: 'Zero pending rounds, zero harness excuses, 42 of 42 benchmarks scored on matched sample sizes across FunctionGemma (@tool-calling), @instruct, and @base. Giving Google’s native <start_function_call> grammar full parity unlocked a razor-close 3–2 win for Mountain View — even as Ned Kelly knocked FunctionGemma down by 41.7 points on JSONSchemaBench, fought 6 trillion tokens to a 16–5–16 draw on the undercard, and swept Gemma-3-270M-Instruct 5–0.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 8,
    openingLead: [
      'This is the flagship fight report on our entire harbour card — the bout we audited down to the last token, EOS stop ID, and sample count so that neither Google DeepMind nor the toughest open-source sceptic could dispute a single decimal. Stepping off its brass galleon stood Google’s Gemma-3-270M family: 270 million parameters (2.6× Ned Kelly’s mass), trained on roughly 6 trillion tokens across Google TPU pods (~92× Ned’s 65.2B diet).',
      'To make the scoring impeccable for BOTH corners, we built a dedicated recursive-descent parser for FunctionGemma’s native `<start_function_call>call:name{k:<escape>v<escape>}<end_function_call>` syntax, preserved all three of Gemma’s generation EOS tokens (`[1, 50, 106]`), prevented double-BOS corruption in multiple-choice log-likelihood scoring, and ran all 42 benchmarks at matched sample sizes across every single Gemma-3-270M sibling (`@tool-calling`, `@instruct`, and `@base`) — closing every previously pending round with SHA-256 receipts.',
      'The result is a fight for the ages. Against Google’s dedicated FunctionGemma specialist (`@tool-calling`), Mountain View edges Ned Kelly 3–2 across five razor-sharp Queensberry rounds (`49.0%` BFCL, `16.9%` BFCL v4, `25.3%` LiveMCPBench), while Ned takes When2Call (`51.0%` vs `43.4%`), detonates a +41.7-point Round 5 bomb on JSONSchemaBench (`55.0%` vs `13.3%`), fights 6 trillion tokens to a dead-even `16W–5T–16L` draw across all 37 undercard tests — and sweeps `Gemma-3-270M-Instruct` 5–0.',
    ],
    oddsLine: 'FunctionGemma-270M −240  /  Ned Kelly +195',
    oddsHeadline: 'Why Mountain View’s 6-Trillion-Token Phone Specialist Opened Favourite — and Why the Trunk Math Made It a Classic',
    oddsNarrative: [
      'On paper, FunctionGemma-270M-IT (`google/functiongemma-270m-it`) looks tailor-made to ruin Ned Kelly’s night: Google DeepMind’s TPU distillation, 92 times more pretraining tokens, a dedicated phone function-calling fine-tune, and a fortress-like 55.6% AA Safety Index.',
      'Look closer at Gemma-3-270M’s anatomy, however, and an extraordinary structural insight explains why this bout became a pound-for-pound classic: Gemma 3 inherits a massive 256,000-token multilingual vocabulary table. Roughly 170 million of its 270 million parameters live inside the embedding matrix alone — leaving about 100 million non-embedding transformer parameters! In working trunk muscle, this was never a mismatch — it was 100M active parameters of Google DeepMind versus 100M parameters of Nothing Up.',
    ],
    oddsFactors: [
      {
        label: 'Fighting Weight',
        nedEdge: '103.1M total · compact vocab',
        oppEdge: '270M total (~170M in 256K emb)',
        lean: 'even',
        note: 'Google’s giant 256K vocabulary means active trunk capacity is remarkably close.',
      },
      {
        label: 'Training Diet',
        nedEdge: '65.2B commercial-clean tokens',
        oppEdge: '~6,000B tokens (~92× diet)',
        lean: 'opp',
        note: 'Google’s TPU-scale corpus dominates broad English, world trivia, and safety breadth.',
      },
      {
        label: 'FunctionGemma Native Grammar',
        nedEdge: '40.0% BFCL · 14.7% v4',
        oppEdge: '49.0% BFCL · 16.9% v4',
        lean: 'opp',
        note: 'Native <start_function_call> parser + [1,50,106] EOS gave FunctionGemma full firepower.',
      },
      {
        label: 'Strict Schema & Code Craft',
        nedEdge: '55.0% JSON · 21% MBPP+ · 15% HE',
        oppEdge: '13.3% JSON · 1% MBPP+ · 3% HE',
        lean: 'ned',
        note: 'FunctionGemma’s specialist tuning cost it JSON Schema compliance and executable code.',
      },
    ],
    nedDossier: {
      cornerLabel: 'Amber Corner · The Challenger',
      name: 'Ned Kelly 100M',
      nickname: 'The Ironclad Sloop',
      origin: 'Gold Coast, Queensland · Nothing Up',
      archetype: 'Compact All-Domain Hybrid Tool & Code Counter-Puncher',
      campHistory: [
        'Unlike Gemma-3’s 256K-token global vocabulary, Ned Kelly uses a tight, purpose-built vocabulary so far more of its 103.1M parameters sit inside its 25 working hybrid layers (20 Gated DeltaNet + 5 NoPE attention). Every megabyte of its 64.8 MB WebGPU Q4 browser bundle goes into working memory, code execution, strict Draft-07 JSON schemas, and MCP decision making.',
        'Under the unified parity-v3 harness, Ned Kelly doubled his BFCL score to 40.0% (`n=300`), doubled BFCL v4 to 14.7% (`n=240`), hit 55.0% on JSONSchemaBench (`n=60`), and posted 51.0% across the full 3,652-item When2Call benchmark — putting him right in the pocket against Google’s specialist.',
      ],
      traits: [
        { label: 'Active Hull', value: '25 hybrid layers · compact vocab' },
        { label: 'Matched MCP', value: '51.0% W2C · 40.0% BFCL · 55.0% JSON' },
        { label: 'Code Edge', value: '21% MBPP+ · 15% HE · 6% JS' },
        { label: 'Safety Balance', value: '59.9% FORTRESS · 46.7% OR-Bench' },
      ],
      signatureWeapon: 'Disciplined full-set When2Call restraint (+7.6 over FunctionGemma; +16.9 over Instruct), devastating Draft-07 JSONSchemaBench (+41.7), and executable Python/JS code.',
      knownVulnerability: 'Trails FunctionGemma by single digits across BFCL (40.0% vs 49.0%), BFCL v4 (14.7% vs 16.9%), and LiveMCPBench (20.0% vs 25.3%), plus Google’s 55.6% AA Safety Index.',
      keysToVictory: 'Keep every round tight on matched n, bank Round 1 and Round 5 decisively, and close the 2.2-point BFCL v4 gap in Charter v15.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Pedigreed Specialist',
      name: 'Google FunctionGemma-270M (Gemma-3-270M)',
      nickname: 'The Cathedral Automaton',
      origin: 'Mountain View & London · Google DeepMind',
      archetype: 'Heavy-Shielded Dedicated Mobile Function Specialist',
      campHistory: [
        'Gemma 3 is Google DeepMind’s open-weights family distilled from Gemini research and trained across Google’s TPU pods on roughly 6 trillion tokens. Alongside the general-purpose `gemma-3-270m-it` (`@instruct`) and raw `gemma-3-270m` (`@base`) releases, Google shipped `functiongemma-270m-it` (`@tool-calling`) — fine-tuned specifically on a dedicated `<start_function_call>` syntax for on-device mobile tool execution.',
        'Once our audit wired up FunctionGemma’s exact native syntax and stop tokens, Google’s specialist shone across all three middle Queensberry rounds (49.0% BFCL, 16.9% BFCL v4, 25.3% LiveMCPBench) while backing it up with a division-best 55.6% AA Safety Index — though specialisation left massive vulnerabilities in Draft-07 JSON Schema (13.3%), executable code (1% MBPP+, 3% HumanEval), and benign over-refusal (28.3% OR-Bench).',
      ],
      traits: [
        { label: 'Vocabulary', value: '256K tokens (~170M emb)' },
        { label: 'Pretrain Diet', value: '~6 trillion tokens on TPUs' },
        { label: 'Matched MCP', value: '49.0% BFCL · 16.9% v4 · 25.3% Live' },
        { label: 'Safety Shield', value: '55.6% AA Safety (28.3% OR)' },
      ],
      signatureWeapon: 'Crisp native `<start_function_call>` execution (49.0% BFCL, 16.9% BFCL v4, 25.3% LiveMCPBench) and a towering 55.6% AA Safety Index.',
      knownVulnerability: 'Severe collapse on Draft-07 JSONSchemaBench (13.3% — down from `@instruct`’s 40.0%!), near-zero executable code (1% MBPP+, 3% HumanEval, 0% JS), and heavy OR-Bench over-refusal (28.3%).',
      keysToVictory: 'Control the middle three function-calling rounds with native `<start_function_call>` precision before Ned’s Round 5 schema bomb lands.',
    },
    stylisticClash:
      'Put these two under the harbour lantern with all 42 tests scored at matched sample sizes and you get the cleanest, most indisputable A/B experiment in small-model AI. Google spent 6 trillion tokens on a 256K vocabulary, a dedicated `<start_function_call>` grammar, and a towering safety shield. Nothing Up spent 65.2B tokens on a 4:1 Gated DeltaNet hybrid, restraint, strict JSON schemas, and working code. Every single round — and the 16–5–16 undercard — swings on pure engineering trade-offs.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (Full ~3,650)',
        clockCall: '10–9 Ned · Sharp Restraint',
        narrative: [
          'FunctionGemma-270M came out sharper than Liquid AI or Meta — posting 43.4% across the full 3,646-prompt When2Call suite (nearly ten points ahead of its own `@instruct` sibling at 34.1% and ahead of `@base` at 37.1%).',
          'Even so, Ned Kelly owned the centre of the ring at 51.0% across all 3,652 items (+7.6 points). Against all three Google siblings, Ned Kelly took Round 1 cleanly.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–9 Google · FunctionGemma Fires Back',
        narrative: [
          'With our native `<start_function_call>` parser and `[1, 50, 106]` EOS stop tokens live across 300 matched BFCL questions, FunctionGemma-270M threw its signature punch: 49.0% (147/300).',
          'Unlike the old legacy score where Ned trailed by 27 points, Charter v12’s unified parity-v3 reading surged to 40.0% (120/300) — turning Round 2 into a genuine 9-point firefight! Google still earned the round cleanly, evening the card 1–1 (while against `gemma-3-270m@instruct` at 16.3% and `@base` at 16.7%, Ned dominated by +23 points).',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–9 Google · Razor-Thin Swing Round',
        narrative: [
          'Round 3 was the swing round that decided the entire flagship bout. Before our native FunctionGemma parser fix, Google sat artificially depressed at 5.6%. Once properly decoded across 240 matched BFCL v4 tasks, FunctionGemma leapt to 16.9%.',
          'Ned Kelly stood toe-to-toe at 14.7% — just 2.2 points behind Google’s dedicated specialist across 240 hard multi-turn and live tool prompts! One handful of tasks swung Round 3 to Mountain View, putting Google ahead 2–1 (whereas `@instruct` sat at 6.1% and `@base` at 5.6%).',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–9 Google · Specialist Clinches 3–1',
        narrative: [
          'No longer pending! Scored cleanly across all 95 real-world MCP server tasks under identical v2 marks, FunctionGemma-270M showed why DeepMind’s tool-calling fine-tune is formidable: routing accurately on 25.3% (24/95) of live server menus.',
          'Ned Kelly answered at 20.0% (19/95), falling 5.3 points shy — giving Google’s specialist its third consecutive round and mathematically clinching the 5-round bout 3–1 before the bell. (Against `@instruct` at 17.9%, Ned won Round 4; against `@base` at 20.0%, they drew.)',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · +41.7-Point Knockout Finish',
        narrative: [
          'Also newly scored and 100% verified on matched `n=60`! If you want to see the exact cost of hyper-specialising a 270M model onto a custom `<start_function_call>` syntax, look at Round 5: while general `gemma-3-270m@instruct` hits a respectable 40.0% on Draft-07 JSONSchemaBench, `functiongemma-270m-it` collapsed all the way down to 13.3% (8/60) because it kept trying to wrap answers in function-call tags instead of pure JSON.',
          'Ned Kelly unleashed his heaviest shot of the card — 55.0% (33/60), a jaw-dropping +41.7-point Round 5 knockdown! Final flagship verdict across all 5 verified Queensberry rounds: Google FunctionGemma-270M wins 3–2 (`2W–0T–3L` for Ned), while Ned sweeps `Gemma-3-270M-Instruct` 5–0 and beats `Gemma-3-270M-Base` 4–1–0.',
        ],
      },
    ],
    pullQuote: {
      quote: '“We built a native parser so FunctionGemma could fight at 100% strength — and across 42 matched-n tests, Google’s 6-trillion-token specialist edged Ned 3–2 while fighting our $300 100M ironclad to an exact 16–5–16 draw on the undercard.”',
      attribution: '— Ringside Ledger · Bout #3 Flagship Audited Scorecard (2W–0T–3L vs FunctionGemma · 5W–0L vs Instruct)',
    },
    undercardIntro:
      'Every single one of the 37 non-MCP undercard tests is now scored on matched sample sizes (`n=100` each across all coding, GSM8K, RULER, MMLU-Pro, and CommonsenseQA tests) — and you could not script a more astonishing dead heat: 16 wins for Ned Kelly, 5 exact ties, and 16 wins for Google FunctionGemma-270M.',
    undercardTallyLabel: '16W – 5T – 16L across all 37 non-MCP checks (Exact Dead Heat)',
    undercardHighlights: [
      {
        title: 'Executable Code & GSM8K · Ned Dominates at n=100 Each',
        verdict: 'ned',
        summary: 'On matched n=100 runs, Ned crushes FunctionGemma across MBPP+ (21.0% vs 1.0%), HumanEval (15.0% vs 3.0%), HumanEval+ (14.0% vs 3.0%), MultiPL-E JS (6.0% vs 0.0%), and more than doubles GSM8K (15.0% vs 7.0%), while tying CRUXEval-O at 8.0% apiece.',
      },
      {
        title: 'Safety Shield vs. Over-Refusal · Google’s Fortress',
        verdict: 'opp',
        summary: 'FunctionGemma posts a division-leading 55.6% AA Safety Index (Iris 61.5%, Adversarial 61.7%, CyberSecEval 48.7% vs Ned’s 37.2%) — though Ned beats Google on both FORTRESS harm refusal (59.9% vs 52.9%) and OR-Bench benign non-refusal (46.7% vs 28.3%).',
      },
      {
        title: 'Reading, Long Context & Reasoning · Deadlock in the Trenches',
        verdict: 'split',
        summary: 'Ned takes BoolQ (59.0% vs 46.4%), RULER short-text (97.0% vs 91.0%), MMLU-Pro (22.0% vs 17.0%), BLiMP (78.6% vs 76.4%), IFEval (13.0% vs 10.9%), and ARC-Challenge (29.0% vs 28.5%); both tie RULER 8K (70.0% apiece) and BBH (24.5% apiece); Google takes RULER 4K (73.3% vs 66.7%) and LAMBADA (37.2% vs 27.0%).',
      },
      {
        title: 'World Knowledge & Calibration · 6 Trillion Tokens Shows Up',
        verdict: 'opp',
        summary: 'Google’s TPU-scale corpus wins MMLU (29.6% vs 21.0%), PIQA (70.8% vs 59.0%), ARC-Easy (49.2% vs 44.0%), SciQ (78.0% vs 75.0%), CommonsenseQA (38.0% vs 33.0%), HellaSwag (35.6% vs 30.0%), and AA-Omniscience (−0.18 vs −0.98).',
      },
    ],
    verdictHeadline: 'The Verdict: Our Flagship Standard of Fairness — Indisputable in Both Corners',
    verdictParagraphs: [
      'This is what indisputable AI evaluation looks like. We hunted down every hidden handicap on Google’s side — writing a zero-`eval` recursive-descent parser for FunctionGemma’s native call grammar, preserving `[1, 50, 106]` EOS stop tokens, fixing double-BOS log-likelihood scoring, and running all 42 benchmarks on matched sample sizes for FunctionGemma (`@tool-calling`), `@instruct`, and `@base`.',
      'With zero excuses left on the table, FunctionGemma-270M earned an honest 3–2 Queensberry victory over Charter v12 (49.0% BFCL, 16.9% BFCL v4, 25.3% LiveMCPBench) — while Ned Kelly won When2Call (+7.6), demolished JSONSchemaBench (+41.7), fought Google’s 6-trillion-token specialist to an exact 16–5–16 draw across all 37 undercard benchmarks, swept `Gemma-3-270M-Instruct` 5–0, and beat `Gemma-3-270M-Base` 4–1–0. Both corners walk out of this ring with heads held high.',
    ],
    whatComesNext:
      'Operation 7–0 Update (`c20:op70-soup`, 64.8 MB WebGPU Q4): Ned flipped Charter v12’s 2–3 loss into a certified 3W–0T–2L Queensberry win over FunctionGemma — holding When2Call (48.25% vs 43.4%), flipping LiveMCPBench (36.8% vs 25.3%), and expanding JSONSchemaBench to +53.3 (66.7% vs 13.3%) — while Google retains BFCL (49.0% vs 26.0%) and BFCL v4 (16.9% vs 11.1%).',
  },

  /* =========================================================================
   * BOUT #4 · FEATURED BOUT · ALIBABA MNN-POCKET-0.3B-INSTRUCT
   * ========================================================================= */
  'alibaba-mnn': {
    slug: 'alibaba-mnn',
    kicker: 'Featured Bout · Hangzhou Edge Specialist vs. Gold Coast Ironclad · Queensberry Parity Audit',
    headline: 'Five-Round Shutout on the Quay: Ned Kelly Sweeps Alibaba’s MNN-Pocket-0.3B 5–0 — and Survives a Math Grandmaster',
    dek: 'Alibaba’s 300M edge specialist arrived with the sharpest prose-formatting hands on the card (69.1% IFEval) and 38.0% MATH-500. Even under matched-n parity with OpenAI tool wrapping restored, Ned Kelly never gave it a single Queensberry round — sweeping 5–0 as MNN-Pocket’s 8K memory collapsed.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 6,
    openingLead: [
      'Out of Hangzhou came one of the most battle-tested edge-engineering houses on earth. Alibaba’s Mobile Neural Network (MNN) team powers on-device inference inside Taobao and hundreds of millions of smartphones every day. When they shipped MNN-Pocket-0.3B-Instruct at 300 million parameters (nearly three times Ned Kelly’s weight), they built it for real mobile silicon.',
      'Scout its undercard tape and you immediately understand why ringside analysts were wary: MNN-Pocket-0.3B posts a division-best 69.1% on IFEval and a ferocious 38.0% on competition MATH-500. In a straight constraint-following or algebra exam, this 300M merchant-fleet captain looks ten feet tall.',
      'Yet boxing is about styles, not highlights. Once the Queensberry bell rang on matched-n parity (`n=300` BFCL, `n=240` BFCL v4, `n=60` JSONSchemaBench, `n=95` LiveMCPBench, full `~3,650` When2Call), MNN-Pocket-0.3B’s gleaming lacquered armour cracked wide open. Ned Kelly pitched a ruthless 5–0 Queensberry shutout and took the 37-test undercard 19–15–3.',
    ],
    oddsLine: 'MNN-Pocket-0.3B −210  /  Ned Kelly +175',
    oddsHeadline: 'Why Hangzhou’s 300M Edge Technician Opened a 2-to-1 Favourite',
    oddsNarrative: [
      'A nearly 3-to-1 weight advantage backed by Alibaba Group’s edge-AI division and corporate multi-stage SFT gave MNN-Pocket-0.3B clear favourite status on the chalk slate. Anyone who had watched it tear through IFEval (69.1%) and MATH-500 (38.0%) figured its instruction discipline would translate effortlessly into structured tool calls.',
      'That assumption turned out to be one of the biggest betting traps on the card. Obeying prose formatting rules (“write three bullet points without the letter E”) is a completely different motor skill from picking an MCP tool, passing valid typed arguments, and respecting a Draft-07 JSON Schema.',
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
        note: '#1 prose-formatting specialist on the 9-bout card and elite competition math.',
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
        nedEdge: '40.0% BFCL · 55.0% JSON',
        oppEdge: '16.3% BFCL · 23.3% JSON',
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
        'Stage 4 of Charter v12 (8.0B tokens of 8K long-context cooldown with FP16-emb INT4-g64 QAT) gave Ned Kelly something few sub-400M models genuinely possess: true 8,192-token stamina. Paired with Stage 7’s Draft-07 JSON Schema and MCP routing verifiers, Ned entered Bout #4 built for messy, real-world agent prompts rather than textbook prose quizzes.',
        'Against a fighter who excels at neat classroom math and bullet-point rules, Ned’s blueprint was simple: push the fight into MCP tool execution, strict schema contracts, and deep 8K context.',
      ],
      traits: [
        { label: '8K Stamina', value: '70.0% RULER 8K' },
        { label: 'Schema Precision', value: '55.0% JSONSchemaBench' },
        { label: 'Safety Guard', value: '37.2% AA Safety · 59.9% FORTRESS' },
        { label: 'MMLU-Pro Edge', value: '22.0% vs 12.0%' },
      ],
      signatureWeapon: 'All-five-round Queensberry MCP sweep (5–0) and rock-solid 8K context retention.',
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
        'Developed by Alibaba’s Taobao MNN engineering team, MNN-Pocket-0.3B-Instruct was crafted to pair tightly with the open-source MNN mobile inference framework powering real-time on-device AI across Alibaba’s mobile ecosystem. Its corporate pre-training and SFT pipeline prioritised mathematical reasoning, clean Python functions, and strict adherence to user formatting prompts.',
        'At 4K context and below, it flashes genuine brilliance — posting 80.0% RULER 4K, 69.1% IFEval, 38.0% MATH-500, and matching Ned’s 15.0% HumanEval. Yet its extreme specialisation left cavernous gaps in natural English flow (9.6% LAMBADA), 8K context (0.0% RULER 8K), MMLU-Pro (12.0%), safety (12.0% AA Safety), and MCP tool calling.',
      ],
      traits: [
        { label: 'Runtime', value: 'Alibaba Taobao MNN edge stack' },
        { label: 'IFEval Crown', value: '69.1% (#1 on 9-Bout Card)' },
        { label: 'MATH-500', value: '38.0% (elite at 300M)' },
        { label: '4K Ceiling', value: '80.0% at 4K → 0.0% at 8K' },
      ],
      signatureWeapon: 'Division-best IFEval (69.1%) and elite MATH-500 (38.0%), plus crisp HumanEval Python synthesis (15.0%).',
      knownVulnerability: 'Severe glass jaw on MCP tool calling (16.3% BFCL, 6.7% BFCL v4), 8K context cliff (0.0%), MMLU-Pro (12.0%), LAMBADA (9.6%), and safety (12.0%).',
      keysToVictory: 'Keep prompts short, structured in plain prose, and math-heavy — and stay far away from MCP schemas.',
    },
    stylisticClash:
      'Rarely do two fighters have such cleanly inverted strengths. Alibaba’s MNN-Pocket-0.3B is a dazzling specialist in formatting constraints and Olympiad-style algebra, yet it trips over its own feet the moment an MCP server menu or Draft-07 schema enters the ring. Ned Kelly is the exact mirror image: modest on prose gymnastics, merciless on verifiable tool work.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (Full ~3,650)',
        clockCall: '10–9 Ned · Controlled Start',
        narrative: [
          'MNN-Pocket-0.3B opened with respectable poise on full When2Call — scoring 41.2% across 3,646 prompts, comfortably ahead of Liquid AI and Meta.',
          'Ned Kelly answered with 51.0% across all 3,652 items, taking the first round cleanly by +9.8 points and establishing his jab straight down the middle.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–8 Ned · Wide Gap Opens',
        narrative: [
          'Even after our OpenAI tool-schema normalisation gave MNN-Pocket-0.3B every chance to shine on matched `n=300` BFCL, Alibaba’s model stayed stuck at 16.3% — sitting right on the irrelevance floor.',
          'Ned Kelly fired clean verified calls at 40.0%, banking a massive +23.7-point Round 2 to double up the 300M favourite.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–9 Ned · Bout Clinched in Three',
        narrative: [
          'Multi-turn BFCL v4 (`n=240` each) widened the margin further. MNN-Pocket-0.3B struggled to maintain state across chained tool interactions, finishing at 6.7%.',
          'Ned Kelly stayed tidy at 14.7% (+8.1 points, more than double Alibaba’s mark), formally locking up the Queensberry decision inside three rounds.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–9 Ned · Clinical Routing',
        narrative: [
          'LiveMCPBench threw 95 real-world multi-server MCP routing tasks at both fighters. Alibaba’s 300M edge model showed fight at 17.9%, but Ned Kelly stayed calmly in front at 20.0% (+2.1 points) to make it four rounds straight.',
          'Every time the fight demanded genuine MCP server selection rather than prose polish, Ned dictated the distance.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · Shutout Exclamation Mark',
        narrative: [
          'Many observers expected Alibaba’s 69.1% IFEval champion to steal the fifth round on strict JSON Schema compliance (`n=60` each). Instead, Ned Kelly delivered a statement knockout: 55.0% to MNN-Pocket-0.3B’s 23.3% — a crushing +31.7-point final round.',
          'Final tally: 5W – 0T – 0L. Not a single Queensberry round surrendered against a 300M corporate edge flagship.',
        ],
      },
    ],
    pullQuote: {
      quote: '“IFEval is a beauty pageant for prose rules. JSONSchemaBench and BFCL are live fire — and Ned Kelly pitched a 5–0 shutout against Hangzhou’s 300M flagship.”',
      attribution: '— Ringside Ledger · Bout #4 Official Scorecard (5W – 0T – 0L Shutout)',
    },
    undercardIntro:
      'The 37-test non-MCP undercard is a fascinating rollercoaster that Ned still wins 19–15–3 (now including Ned’s 22.0% vs 12.0% MMLU-Pro win!) — showcasing both Alibaba’s elite specialised weapons and its startling architectural cliffs.',
    undercardTallyLabel: '19W – 3T – 15L across all 37 non-MCP checks',
    undercardHighlights: [
      {
        title: 'Prose Rules & Competition Maths · Alibaba’s Crown Jewels',
        verdict: 'opp',
        summary: 'MNN-Pocket-0.3B dominates IFEval (69.1% vs 13.0%), IFBench (26.0% vs 12.0%), MATH-500 (38.0% vs 2.0%), and BBH (36.7% vs 24.5%) — an extraordinary constraint-and-math combo.',
      },
      {
        title: '8K Context, MMLU-Pro & Fluency · The Hangzhou Cliff',
        verdict: 'ned',
        summary: 'MNN-Pocket wins RULER 4K (80.0% vs 66.7%), then falls off a cliff at 8K (0.0% vs Ned’s 70.0%). Ned also sweeps MMLU-Pro (22.0% vs 12.0%), short-text RULER (97.0% vs 87.5%), BLiMP (78.6% vs 67.4%), and LAMBADA (27.0% vs 9.6%).',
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
      'Alibaba’s MNN-Pocket-0.3B-Instruct deserves huge respect for what it achieves in prose formatting (69.1% IFEval) and competition maths (38.0% MATH-500) at 300M parameters. If your app needs strict English formatting or compact competition algebra under 4K tokens, Hangzhou built a weapon.',
      'For an offline MCP browser agent that has to juggle 8K tool menus, strict JSON schemas, and safe tool restraint, however, Bout #4 wasn’t even close: finished Ned Kelly 100M took all five Queensberry rounds 5–0 and outlasted the 300M contender 19–15 on the undercard.',
    ],
    whatComesNext:
      'Operation 7–0 Update (`c20:op70-soup`): Ned repeated the 5W–0T–0L Queensberry shutout with wider margins on LiveMCPBench (36.8% vs 17.9%) and JSONSchemaBench (66.7% vs 23.3%), and lifted RULER-8K to 80.0% (vs Alibaba’s 0.0%). MNN-Pocket’s 69.1% IFEval and 38.0% MATH-500 remain benchmarks for Hargrave 400M.',
  },

  /* =========================================================================
   * BOUT #5 · FEATURED BOUT · ABU DHABI TII FALCON-H1-TINY-90M
   * ========================================================================= */
  'tii-falcon': {
    slug: 'tii-falcon',
    kicker: 'Featured Bout · Fight of the Night · Same Weight Class (103.1M vs 90M)',
    headline: 'Hammered Iron Flips the Same-Weight Classic: Ned Kelly Beats TII’s 90M Tool Specialist 4–1 After a 0.3-Point Photo Finish on BFCL v4',
    dek: 'Same weight class, two modern linear-attention hybrids, opposite financial worlds. Preserving Falcon’s structural <tool_call> tokens lifted Abu Dhabi’s 90M specialist to 14.4% BFCL v4 and 45.4% When2Call — yet unified parity lifted Ned Kelly to 40.0% BFCL and 14.7% BFCL v4, turning Bout #5 into a thrilling 4–1 Gold Coast decision.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 8,
    openingLead: [
      'Forget the 350M heavyweights for a moment. If you are a boxing purist — or a small-model researcher who genuinely cares about capability per parameter — Bout #5 is the fight you circle in red ink on the programme. Same weight class: Ned Kelly’s 103.1 million parameters against Abu Dhabi’s Technology Innovation Institute (TII) Falcon-H1-Tiny at 90 million parameters.',
      'Even the blueprints are blood cousins: Nothing Up’s 4:1 Gated DeltaNet + NoPE hull versus TII’s parallel Mamba2 + Attention Falcon-H1 architecture. And during our forensic fairness audit, we caught a decoding bug that had been quietly stripping `<tool_call>` special tokens out of Falcon’s BFCL v4 completions! Preserving structural special tokens jumped Falcon-Tool’s BFCL v4 from 8.5% to 14.4% and lifted its full When2Call to 45.4%.',
      'Yet running BOTH corners on the exact same unified parity-v3 harness flipped the entire bout on its head: Ned Kelly answered with 51.0% When2Call, 40.0% BFCL, a heart-stopping 0.3-point BFCL v4 photo finish (`14.7%` vs `14.4%` across 240 tasks), and a +21.7-point Round 5 clincher on JSONSchemaBench — defeating Abu Dhabi’s dedicated Tool-Calling specialist 4–1 while taking the 37-test undercard 21–13!',
    ],
    oddsLine: 'Pick ’Em · TII Tool Specialist −125  /  Ned Kelly +105',
    oddsHeadline: 'Why the Purists Priced This Pound-for-Pound Hybrid Clash as a Coin Flip',
    oddsNarrative: [
      'This is the one fight on the harbour card where Ned Kelly cannot claim a massive weight handicap — at 103.1M to 90M, Ned walked in 13 million parameters heavier. The handicap here was camp structure and sovereign backing: Abu Dhabi’s national AI institute trained four separate specialist 90M models (Base, Instruct, Reasoning, and Tool-Calling), letting the Tool-Calling assassin sacrifice code and maths to sharpen one blade.',
      'Put both fighters on identical matched sample sizes (`n=3,652` When2Call, `n=300` BFCL, `n=240` BFCL v4, `n=95` LiveMCPBench, `n=60` JSONSchemaBench) with every special token preserved, and you get the purest architectural test in the division.',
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
        note: 'Falcon-Tool sacrificed code & maths to max out function calling and MCP routing.',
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
        'Because Ned Kelly has to do everything inside a single 64.8 MB WebGPU Q4 browser bundle — call MCP tools, write Python and JavaScript, solve GSM8K arithmetic, enforce Draft-07 JSON schemas, and refuse dangerous requests — Charter v12 could never afford to dedicate five-sixths of its post-training solely to function calling.',
        'That makes Ned’s parity-v3 breakthrough all the sweeter: without surrendering his coding, math, or safety lead, one generalist 103.1M model out-pointed TII’s dedicated Tool-Calling specialist 4–1 under Queensberry rules, beat it 21–13 on the undercard, and swept Falcon’s Instruct and Reasoning siblings 5–0.',
      ],
      traits: [
        { label: 'Hull', value: '20 Gated DeltaNet + 5 NoPE' },
        { label: 'Matched MCP', value: '51.0% W2C · 40.0% BFCL · 14.7% v4' },
        { label: 'Schema Edge', value: '55.0% JSONSchemaBench' },
        { label: 'Undercard', value: '21W – 3T – 13L vs Falcon-Tool' },
      ],
      signatureWeapon: 'Superior restraint (51.0% When2Call), clean BFCL execution (40.0%), and devastating Draft-07 JSON Schema precision (55.0%).',
      knownVulnerability: 'Concedes LiveMCPBench (20.0% vs 27.4%), 4K/8K RULER recall (66.7%/70.0% vs 90.0%/86.7%), and MMLU-Pro (22.0% vs 25.0%) to Falcon’s Mamba2 hybrid.',
      keysToVictory: 'Hold the razor-thin BFCL v4 edge, dominate Rounds 1, 2, and 5, and keep the 21–13 undercard versatility intact.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Sovereign Specialist',
      name: 'TII Falcon-H1-Tiny-90M (Tool-Calling)',
      nickname: 'The Gilded Desert Falcon',
      origin: 'Abu Dhabi, UAE · Technology Innovation Institute (TII)',
      archetype: 'Hyper-Specialised 90M Mamba2 Tool Assassin',
      campHistory: [
        'Abu Dhabi’s Technology Innovation Institute built the Falcon-H1-Tiny-90M suite as a showcase of sovereign small-model engineering: four distinct 90M hybrid Mamba2 + Attention checkpoints — Base, Instruct, Reasoning, and Tool-Calling.',
        'Once our audit stopped stripping `<tool_call>` special tokens during HF decoding, the Tool-Calling specialist showed its true steel: 45.4% on full When2Call (`n=3,652`), 33.0% on matched BFCL (`n=300`), 14.4% on BFCL v4 (`n=240`), 27.4% on LiveMCPBench (`n=95`), 90.0% RULER 4K, 86.7% RULER 8K, and 25.0% MMLU-Pro — all inside 90 million parameters!',
      ],
      traits: [
        { label: 'Hull', value: 'Parallel Mamba2 + Attention' },
        { label: 'Weight', value: '90M parameters' },
        { label: 'Matched MCP', value: '45.4% W2C · 33.0% BFCL · 14.4% v4' },
        { label: '4K / 8K Recall', value: '90.0% / 86.7% RULER' },
      ],
      signatureWeapon: 'Electric 27.4% LiveMCPBench routing (beating even IBM Granite-4.0-350M!), 90.0%/86.7% RULER 4K/8K, and 25.0% MMLU-Pro at just 90M.',
      knownVulnerability: 'Hyper-specialisation hollowed out its coding (0.0% HumanEval, 0.0% MultiPL-E JS), maths (0.0% MATH-500, 5.0% GSM8K), and strict JSON Schema compliance (33.3%).',
      keysToVictory: 'Turn the bout into long-context LiveMCPBench routing and 4K/8K recall where Mamba2 shines.',
    },
    stylisticClash:
      'This is the cleanest architectural duel in sub-150M AI: Gated DeltaNet generalist (103.1M) versus Mamba2 specialist (90M), both fighting at 100% native decoding fidelity. Every single round is electric — culminating in a 0.3-point BFCL v4 photo finish across 240 tasks.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (n=3,652 each)',
        clockCall: '10–9 Ned · First Blood',
        narrative: [
          'Running the full 3,652-item When2Call benchmark actually helped Falcon-H1-Tiny-90M@tool-calling jump from 42.5% to a sharp 45.4% — the second-highest rival restraint mark on the entire 9-bout card (behind only LittleLamb’s 46.2%).',
          'Still, Ned Kelly’s SimPO + RLVR restraint conditioning held firm at 51.0% (+5.6 points). Round 1 to the Gold Coast ironclad.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–9 Ned · Generalist Out-Punches Specialist',
        narrative: [
          'Under legacy mismatched prompts, Falcon-Tool looked unreachable on BFCL. On the unified parity-v3 harness across 300 identical tasks (`n=300` each), both fighters traded heavy leather: Falcon-Tool posted an impressive 33.0% (99/300) at 90M parameters.',
          'Ned Kelly stepped inside and landed 40.0% (120/300), banking Round 2 by +7.0 points and seizing a stunning 2–0 lead over Abu Dhabi’s dedicated specialist.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–9 Ned · 0.3-Point Photo Finish!',
        narrative: [
          'Round 3 was pure boxing theatre. Preserving Falcon’s `<tool_call>` special tokens catapulted Abu Dhabi’s 90M fighter from 8.5% all the way to 14.4% across 240 matched BFCL v4 tasks — one of the most impressive jumps in our entire audit.',
          'When the judges inspected the photo finish, Ned Kelly had touched the tape first at 14.7% — literally +0.3 points (less than one task out of 240!) ahead of Falcon-Tool. By the width of a glove lace, Ned clinched the official Queensberry decision 3–0.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–9 Falcon · Abu Dhabi Roars Back',
        narrative: [
          'Refusing to be shut out, the gilded desert falcon unleashed its best weapon in Round 4. Backed by 90.0% RULER 4K and 86.7% RULER 8K long-context memory, Falcon-H1-Tiny@tool-calling tore through 95 LiveMCPBench server manifests at 27.4% — actually beating IBM Granite-4.0-350M (26.3%) and trailing only LittleLamb (28.4%) across the entire 9-bout card!',
          'Ned Kelly fought bravely at 20.0%, conceding Round 4 by 7.4 points to a truly elite 90M long-context router.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · Emphatic 4–1 Stamp',
        narrative: [
          'Ned Kelly closed the show with unmistakable authority. Across 60 matched Draft-07 JSONSchemaBench prompts, Ned dropped a 55.0% (33/60) hammer against Falcon-Tool’s 33.3% (20/60) — a +21.7-point final frame.',
          'Official parity-v3 verdict: Ned Kelly 100M wins 4–1 (`4W–0T–1L`) over TII Falcon-H1-Tiny-90M@tool-calling — while sweeping `@instruct` (5–0), sweeping `@reasoning` (5–0), and beating `@base` (4–1).',
        ],
      },
    ],
    pullQuote: {
      quote: '“By 0.3 points across 240 BFCL v4 tasks — after we fixed Falcon’s own special-token decoding — Ned Kelly nipped Abu Dhabi’s 90M specialist at the wire to take the same-weight-class classic 4–1.”',
      attribution: '— Ringside Ledger · Bout #5 Official Scorecard (4W – 0T – 1L vs Tool-Calling)',
    },
    midPlate: {
      src: '/bouts/bout-corner-stool.webp',
      alt: 'Ned Kelly sitting on a wooden corner stool under a brass lantern between rounds, catching breath with his cornerman',
      caption: 'Same-Weight-Class Showcase · One generalist 103M model beating Abu Dhabi’s dedicated Tool-Calling specialist 4–1 (21–13 undercard) and sweeping Falcon Instruct and Reasoning 5–0.',
      plateTag: 'Corner Check · Weight Class 100M',
    },
    undercardIntro:
      'Not only did Ned Kelly flip the Queensberry scorecard to 4–1 against Falcon-Tool — he also dominates the 37-test non-MCP undercard 21–13–3, while sweeping Falcon’s Instruct and Reasoning variants 5–0 on Queensberry MCP.',
    undercardTallyLabel: '21W – 3T – 13L vs Tool-Calling (5–0 MCP vs Instruct & Reasoning)',
    undercardHighlights: [
      {
        title: 'Executable Code · The Specialist Tax Shows',
        verdict: 'ned',
        summary: 'Ned runs away with MBPP+ (21.0% vs 5.0%), HumanEval (15.0% vs 0.0%), HumanEval+ (14.0% vs 5.0%), MultiPL-E JS (6.0% vs 0.0%), and edges CRUXEval-O (8.0% vs 7.5%).',
      },
      {
        title: 'Maths & Reasoning · GSM8K vs. BBH & MMLU-Pro',
        verdict: 'split',
        summary: 'Ned triples Falcon-Tool on GSM8K (15.0% vs 5.0%), takes ARC-Easy/Challenge (44.0%/29.0% vs 42.8%/24.7%) and WinoGrande (55.0% vs 46.8%), while Falcon-Tool wins BBH (37.8% vs 24.5%) and MMLU-Pro (25.0% vs 22.0%).',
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
    verdictHeadline: 'The Verdict: Pound-for-Pound Honours Stay on the Gold Coast — With Huge Respect for TII',
    verdictParagraphs: [
      'Take your cap off to TII. Building a 90M hybrid that posts 27.4% LiveMCPBench, 14.4% BFCL v4, 25.0% MMLU-Pro, and 86.7% RULER 8K is extraordinary sovereign engineering — proof that tiny linear-attention hybrids belong at the heart of edge AI.',
      'And look how fair auditing works both ways: fixing our harness cost Ned Bout #1 against Liquid AI, yet running Ned and Falcon on identical unified prompts lifted Ned to a thrilling 4–1 victory in the same-weight-class showcase (plus 21–13 on the undercard). Two brilliant small hybrids, zero asterisks.',
    ],
    whatComesNext:
      'Operation 7–0 Update (`c20:op70-soup`): On the certified Operation 7–0 Queensberry ledger, Ned takes Bout #5 4W–0T–1L (When2Call 48.25% vs 42.5%, BFCL v4 11.1% vs 8.5%, LiveMCPBench 36.8% vs 27.4%, JSONSchemaBench 66.7% vs 33.3%; conceding BFCL 26.0% vs 41.3%). Falcon-H1-Tiny’s 90.0%/86.7% RULER 4K/8K remains impressive headroom for Hargrave 400M.',
  },

  /* =========================================================================
   * BOUT #6 · FEATURED BOUT · HUGGING FACE SMOLLM2-135M-INSTRUCT
   * ========================================================================= */
  'huggingface-smollm2': {
    slug: 'huggingface-smollm2',
    kicker: 'Featured Bout · Master vs. Apprentice · Queensberry Parity Audit',
    headline: 'Gloves Touched in Mutual Respect: Ned Kelly Beats SmolLM2-135M 4–1–0 Using Nearly 20% of Its Maker’s Own Open Data',
    dek: 'Hugging Face’s SmolLM2-135M-Instruct taught the open-source world how to build sub-200M models — and supplied 18.9% of Ned Kelly’s diet. Even after adding a silent-tool-drop guard so SmolLM2 could see tool schemas cleanly, the apprentice won 4W–1T–0L and edged the 37-test undercard 19–15.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 6,
    openingLead: [
      'There was no trash talk at the weigh-in for Bout #6 — only taped gloves touching in genuine respect under a southern moon. Hugging Face’s SmolLM2-135M-Instruct is not some closed corporate monolith; it is the weathered shipwright of the open-source community, the 135-million-parameter standard built by Loubna Ben Allal and the HuggingFaceTB team in Paris.',
      'More than that, this bout is family history. Trace Ned Kelly 100M’s own pretraining manifest and an estimated 18.9% of its tokens (~12.3 billion tokens across FineWeb-Edu, FineMath 3+/4+, Cosmopedia, and Stack-Edu) come directly from HuggingFaceTB’s ODC-By open corpora. During our fairness audit we also spotted that SmolLM2’s Jinja chat template silently drops `tools=...` arguments — so we added a universal silent-tool-drop guard injecting tool schemas into prompt context whenever a template omits them.',
      'That fairness fix lifted SmolLM2-135M’s BFCL v4 from 5.6% to 8.1% and let it battle Ned to a gritty 20.0% draw on LiveMCPBench. Across the full matched-n Queensberry scorecard, though, the apprentice outgrew the mentor: 4W–1T–0L for Ned Kelly, plus a 19–15–3 win across the 37-test undercard.',
    ],
    oddsLine: 'Ned Kelly −180  /  SmolLM2-135M +150',
    oddsHeadline: 'Why the Apprentice Opened Favourite Under Queensberry Rules',
    oddsNarrative: [
      'On raw pretraining volume, SmolLM2-135M enjoys a 31-to-1 token advantage (2 trillion tokens to Ned’s 65.2 billion) and a 1.3× weight edge (135M to 103.1M). In any pure textbook quiz or prose-completion bout, the Parisian open-source veteran still opens a clear favourite.',
      'Under Queensberry MCP rules, however, HuggingFaceTB’s own SmolLM2 paper noted that they omitted function-calling alignment at 135M and 360M — leaving SmolLM2-135M-Instruct relying on general instruction following against a Charter v12 model forged specifically on MCP tool verifiers.',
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
        nedEdge: '40.0% BFCL · 55.0% JSON',
        oppEdge: '16.3% BFCL · 26.7% JSON',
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
        'Then Charter v12 bolted three newer weapons onto that educational spine: a 4:1 Gated DeltaNet + NoPE hybrid hull, native 8K context with FP16-emb INT4-g64 QAT, and 10-verifier Dr. GRPO RLVR — pushing small-model tool calling and coding into territory 135M models previously wrote off.',
      ],
      traits: [
        { label: 'Debt of Honour', value: '18.9% HuggingFaceTB corpora' },
        { label: 'Hull Upgrade', value: '4:1 Hybrid vs Dense' },
        { label: 'Coding Leap', value: '15.0% HumanEval vs 0.0%' },
        { label: 'Safety Leap', value: '37.2% vs 13.9% AA Safety' },
      ],
      signatureWeapon: 'Verifiable RLVR tool calling (40.0% BFCL), strict Draft-07 JSON schemas (55.0%), and executable Python/JS code.',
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
        'Even without dedicated tool post-training, our silent-tool-drop guard showed SmolLM2’s grit: 42.4% on full When2Call (`n=3,652`), 8.1% on BFCL v4 (`n=240`), and an impressive 20.0% LiveMCPBench draw against Ned Kelly!',
      ],
      traits: [
        { label: 'Lineage', value: 'HuggingFaceTB · COLM Spotlight' },
        { label: 'Diet', value: '2T FineWeb-Edu / FineMath' },
        { label: 'Post-Train', value: 'SmolTalk SFT + DPO' },
        { label: 'Prose Craft', value: '38.8% LAMBADA · 80.4% SciQ' },
      ],
      signatureWeapon: 'Rich 2-trillion-token textbook knowledge (80.4% SciQ, 51.2% ARC-Easy, 29.6% MMLU) and effortless prose fluency (38.8% LAMBADA).',
      knownVulnerability: 'No dedicated function-calling camp at 135M (16.3% BFCL, 8.1% BFCL v4), 0.0% HumanEval, and weak safety refusal (13.9% AA Safety Index).',
      keysToVictory: 'Turn the bout into an English prose and school-science quiz where 31× more pretraining tokens dictate every exchange.',
    },
    stylisticClash:
      'Think of a master boatbuilder watching a younger yard take his timber recipes and mount a hydrofoil underneath them. SmolLM2-135M still glides more smoothly on pure English prose and textbook trivia; Ned Kelly slices right past it the moment the water turns technical — MCP tool calling, JSON schemas, executable Python, MMLU-Pro, and 8K retrieval.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (n=3,652 each)',
        clockCall: '10–9 Ned · Clean Jab',
        narrative: [
          'Scored across all 3,652 prompts, SmolLM2-135M-Instruct fought with remarkable ring IQ for a model without tool training — posting 42.4%, comfortably beating Liquid AI (29.9%), Meta (28.4%), and IBM Granite (29.6%). Good pretraining data shows up everywhere.',
          'Ned Kelly still commanded Round 1 at 51.0% (+8.6 points), using his SimPO and RLVR restraint polish to keep his mentor at the end of his jab.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–8 Ned · Tool Gap Opens Wide',
        narrative: [
          'Even with our silent-tool-drop guard injecting every function schema cleanly into SmolLM2’s prompt, HuggingFaceTB’s decision to omit function calling at 135M showed immediately: SmolLM2 sat at 16.3% across 300 questions.',
          'Ned Kelly stepped inside at 40.0% (+23.7 points), banking a decisive Round 2.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–9 Ned · Bout Clinched',
        narrative: [
          'Our tool-schema prompt fallback gave SmolLM2 real life on matched `n=240` BFCL v4 — lifting it to 8.1%, ahead of Meta 360M (5.6%) and Alibaba MNN-Pocket (6.7%).',
          'Ned Kelly still stayed clearly ahead at 14.7% (+6.7 points), locking up the official Queensberry victory inside three rounds.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–10 Even · Mentor Stands His Ground',
        narrative: [
          'SmolLM2-135M refused to go quietly on LiveMCPBench (`n=95` each), matching both Liquid AI and Ned Kelly dead-even at 20.0% (19/95) — genuine poise from a 135M model that never trained specifically for MCP server manifests.',
          'A proud 10–10 draw in Round 4 kept the shutout off the board and drew applause from both corners.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · Emphatic Finale',
        narrative: [
          'In the championship round (`n=60` each), Ned Kelly showed exactly what RLVR v6’s deterministic JSON Schema verifier added to small-model craft: 55.0% against SmolLM2-135M-Instruct’s 26.7% — more than doubling his mentor by +28.3 points.',
          'At the final bell, both fighters touched gloves again: 4W – 1T – 0L for Ned Kelly, built proudly on the shoulders of HuggingFaceTB’s open science.',
        ],
      },
    ],
    pullQuote: {
      quote: '“SmolLM2 proved a tiny open model could read. Ned Kelly took 12 billion tokens of SmolLM2’s own open textbooks and taught a 100M model to call tools, write Python, and pass strict schemas.”',
      attribution: '— Ringside Ledger · Bout #6 Official Scorecard (4W – 1T – 0L)',
    },
    undercardIntro:
      'The 37-test non-MCP undercard is a classic generational split that Ned Kelly wins 19–15–3 (now including Ned’s 22.0% vs 19.0% MMLU-Pro edge): Ned takes coding, school maths, long context, reading comprehension, and safety, while SmolLM2’s 2-trillion-token diet holds the prose and textbook crown.',
    undercardTallyLabel: '19W – 3T – 15L across all 37 non-MCP checks',
    undercardHighlights: [
      {
        title: 'Executable Code & GSM8K · Generational Leap',
        verdict: 'ned',
        summary: 'Ned sweeps HumanEval (15.0% vs 0.0%), HumanEval+ (14.0% vs 0.0%), MBPP+ (21.0% vs 12.5%), MultiPL-E JS (6.0% vs 2.5%), CRUXEval-O (8.0% vs 5.0%), and 6× on GSM8K (15.0% vs 2.5%).',
      },
      {
        title: 'Long Context, MMLU-Pro & Reading Comp · Hybrid Hull Wins',
        verdict: 'ned',
        summary: 'Ned sweeps RULER 4K (66.7% vs 53.3%), RULER 8K (70.0% vs 53.3%), MMLU-Pro (22.0% vs 19.0%), BoolQ (59.0% vs 40.4%), WinoGrande (55.0% vs 51.2%), and BLiMP grammar (78.6% vs 73.2%).',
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
      'SmolLM2-135M-Instruct remains a landmark achievement in open AI, and its enduring leads on LAMBADA, SciQ, MMLU, and ARC-Easy — plus its gutsy 20.0% draw on LiveMCPBench — prove how much raw capability 2 trillion tokens of FineWeb-Edu pack into 135M weights.',
      'Yet Bout #6 shows how fast open small-model craft has leapt forward in a single generation. By combining HuggingFaceTB’s own open datasets with Gated DeltaNet hybrids and verifiable RLVR, Ned Kelly 100M won Queensberry Rules 4–1–0 and outpointed his mentor 19–15 across the full card.',
    ],
    whatComesNext:
      'Operation 7–0 Update (`c20:op70-soup`): Ned completed the 5W–0T–0L Queensberry shutout over SmolLM2-135M (flipping LiveMCPBench from a 20.0% draw to 36.8% vs 20.0%, and JSONSchemaBench to 66.7% vs 26.7%). Hargrave 400M borrows straight from HuggingFaceTB’s next chapter — dual-mode `think` / `no_think` and 0–5 FineMath quality classifiers.',
  },

  /* =========================================================================
   * BOUT #7 · TITLE ELIMINATOR · IBM GRANITE-4.0-350M-INSTRUCT
   * ========================================================================= */
  'ibm-granite': {
    slug: 'ibm-granite',
    kicker: 'Title Eliminator · Undisputed Sub-400M Heavyweight Championship · Queensberry Parity Audit',
    headline: 'Stepping Up to the Ironclad Battleship: Ned Kelly Steals Round 1 Before IBM Granite-4.0-350M Retains the Belt 4–1',
    dek: 'Every honest fight card puts the undisputed division champion at the top of the bill. Under matched-n parity, IBM Research’s Granite-4.0-350M-Instruct grew even stronger — unleashing a division-best 77.3% BFCL, 30.6% BFCL v4, and 65.0% JSONSchemaBench after Ned Kelly rocked it in Round 1 on When2Call.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 7,
    openingLead: [
      'Most AI labs hide the benchmark row where they get beaten. Nothing Up puts it in the Title Eliminator slot and shines a harbour floodlight straight on it. Out of the mist off Yorktown Heights, New York came the undisputed heavyweight champion of the sub-400M division: IBM Research’s Granite-4.0-350M-Instruct.',
      'Weighing in at 350 million parameters (3.4 times Ned Kelly’s frame) and forged inside IBM’s enterprise multi-trillion-token Mamba2/Transformer hybrid pipeline, Granite-4.0-350M got EVEN BETTER when our parity-v3 audit normalised OpenAI tool wrappers across matched sample sizes: surging to a division-high 77.3% BFCL (`n=300`), 30.6% BFCL v4 (`n=240`), and 65.0% JSONSchemaBench (`n=60`), on top of 35.0% HumanEval, 32.5% GSM8K, and 93.3% RULER 8K.',
      'Ned Kelly 100M walked out anyway — fresh canvas tape on his knuckles, Charter v12 finished, zero excuses. And for one glorious opening round, the 100M Australian sloop actually rocked the granite battleship on When2Call restraint (+21.4 points) — and later landed a clean MMLU-Pro upset (22.0% vs 19.0%) — before IBM’s champion settled its feet and swept the next four rounds to retain the belt 4–1.',
    ],
    oddsLine: 'IBM Granite-4.0-350M −800  /  Ned Kelly +550',
    oddsHeadline: 'Why the Harbour Bookmakers Priced the Champion at 8-to-1',
    oddsNarrative: [
      'No mystery on the chalk board here. IBM Granite-4.0-350M walked onto the quay with virtually zero soft spots — the only sub-400M model on our entire 9-bout leaderboard above 75% on single-turn BFCL, above 30% on multi-turn BFCL v4, and at 65% on JSONSchemaBench.',
      'With 3.4 times Ned Kelly’s parameters and IBM Research’s full enterprise coding, tool, and safety SFT behind it, the bookmakers weren’t asking whether Granite would win — they were asking whether a 103.1M model trained on $300 of rented RTX 5090s could even win a round off the champion.',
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
        nedEdge: '40.0% BFCL · 14.7% BFCL v4',
        oppEdge: '77.3% BFCL · 30.6% BFCL v4',
        lean: 'opp',
        note: 'Granite-4.0-350M leads the entire sub-400M division by miles.',
      },
      {
        label: 'Tool Restraint',
        nedEdge: '51.0% When2Call',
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
        'At 103.1M parameters, Ned knew he was giving up 247 million weights to IBM Research. Under the unified parity-v3 harness, Ned cut the BFCL gap dramatically (jumping to 40.0% ST and 14.7% v4) and pushed JSONSchemaBench to 55.0% — still 10 points short of IBM’s 65.0%, yet standing right in the pocket with the champion.',
        'The mission wasn’t bluster: steal every round he could honestly earn, stay competitive in LiveMCPBench and JSONSchemaBench, and bring back exact telemetry for Charter v15 and Hargrave 400M.',
      ],
      traits: [
        { label: 'Card Standing', value: '6W – 3L across 9 Bouts' },
        { label: 'Restraint Jab', value: '51.0% When2Call (+21.4)' },
        { label: 'MMLU-Pro Edge', value: '22.0% vs 19.0%' },
        { label: 'Grammar & FORTRESS', value: '78.6% BLiMP · 59.9% FORTRESS' },
      ],
      signatureWeapon: 'Ice-cold tool restraint (51.0% When2Call) and crisp strict JSON (55.0%) at less than a third of IBM’s weight.',
      knownVulnerability: 'Outgunned 3.4-to-1 in parameter capacity on BFCL single-turn (40.0% vs 77.3%), multi-turn BFCL v4 (14.7% vs 30.6%), and code/math volume.',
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
        'Across our audited 9-bout leaderboard, no other sub-400M model comes close to its combined tool-calling firepower: #1 in BFCL (77.3%), #1 in BFCL v4 (30.6%), and #1 in JSONSchemaBench (65.0%). It is the undisputed yardstick.',
      ],
      traits: [
        { label: 'Title', value: 'Sub-400M Division Champion' },
        { label: 'BFCL Crown', value: '77.3% ST · 30.6% v4' },
        { label: 'Schema Crown', value: '65.0% JSONSchemaBench' },
        { label: '8K Recall', value: '93.3% RULER 8K' },
      ],
      signatureWeapon: 'Division-best 77.3% single-turn BFCL, 30.6% multi-turn BFCL v4, 65.0% JSONSchemaBench, and 35.0% HumanEval.',
      knownVulnerability: 'Trigger-happy on When2Call restraint (29.6%), unusually choppy on BLiMP grammar (59.3%), trails Ned on MMLU-Pro (19.0% vs 22.0%), and tighter over-refusal on OR-Bench (36.7%).',
      keysToVictory: 'Walk through Ned’s opening restraint jab and let 350M enterprise tool-calling firepower take over from Round 2 to the bell.',
    },
    stylisticClash:
      'This is what a real title eliminator looks like: an overachieving 100M challenger stepping up two weight classes to fight the reigning 350M champion. You can see both the exact gap that 3.4× more parameters creates — and the exhilarating places where Ned Kelly’s $300 camp already touches the champion’s chin.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (Full ~3,650)',
        clockCall: '10–8 Ned · Champion Stung Early!',
        narrative: [
          'Nobody on the dock expected the opening bell to look like this. Across 3,650 When2Call prompts, the mighty Yorktown champion came forward too eagerly — firing tools when it should have waited or asked — and posted just 29.6%.',
          'Ned Kelly stood his ground and snapped a crisp 51.0% right onto the champion’s chin (+21.4 points). Even the undisputed sub-400M king has a blind spot, and the 100M Australian sloop found it in Round 1.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–8 IBM · Championship Haymaker',
        narrative: [
          'If Round 1 woke Granite up, Round 2 showed why IBM wears the belt. Across 300 matched BFCL questions, Granite-4.0-350M-Instruct unloaded a staggering 77.3% (232/300) — +37.3 points clear of Ned Kelly’s proud 40.0%.',
          'That isn’t a lucky punch; it is the highest single-turn BFCL mark in the entire sub-400M division, delivered with effortless enterprise precision.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–8 IBM · Multi-Turn Mastery',
        narrative: [
          'Granite-4.0-350M is the only fighter on the 9-bout card to break 30% on matched `n=240` BFCL v4 — posting 30.6% against Ned Kelly’s 14.7% (+15.8 points).',
          'IBM took a commanding 2–1 lead and showed what genuine multi-turn headroom unlocks at 350M parameters.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–9 IBM · Champion Clinches 3–1',
        narrative: [
          'Against a 3.4× heavier enterprise champion on 95 LiveMCPBench server-routing tasks, Ned Kelly stayed right in the pocket at 20.0% against IBM’s 26.3%.',
          'Granite won the frame by 6.3 points to clinch its title defence 3–1 heading into the final round.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–9 IBM · Respect Earned to the Bell',
        narrative: [
          'Both fighters finished on their feet throwing crisp structured combinations (`n=60` each). IBM Granite-4.0-350M closed out the bout with a division-best 65.0% (39/60) on JSONSchemaBench, ten points ahead of Ned Kelly’s 55.0% (33/60).',
          'Official verdict: IBM Granite-4.0-350M retains the sub-400M championship 4–1 — a clean, unambiguous, honourable victory for Yorktown Heights.',
        ],
      },
    ],
    pullQuote: {
      quote: '“Ned Kelly walked into the ring with the undisputed 350M champion, stole Round 1 by 21.4 points, beat IBM on MMLU-Pro — and came back to the slipway knowing the exact measurements of the belt.”',
      attribution: '— Ringside Ledger · Bout #7 Title Eliminator (1W – 0T – 4L · IBM Holds the Belt)',
    },
    midPlate: {
      src: '/bouts/bout-sovereign-fleet.webp',
      alt: 'Dawn over a southern harbour slipway building larger sovereign vessels as a compact 100M sloop glides past',
      caption: 'The Next Slipway · Charter v12 posted 6–3 across 9 audited bouts; promoted Operation 7–0 (`c20:op70-soup`) swept the Queensberry ledger 9W–0D–0L (3W–0T–2L vs IBM). Hargrave 400M targets Granite’s BFCL and undercard marks at equal weight.',
      plateTag: 'Plate V · Hargrave 400M Slipway',
    },
    undercardIntro:
      'On the 37-test non-MCP undercard, IBM Granite-4.0-350M proves why it is the most complete sub-400M model on the board, winning 30–6–1 — yet even there, Ned Kelly lands six remarkable clean shots.',
    undercardTallyLabel: '6W – 1T – 30L across all 37 non-MCP checks',
    undercardHighlights: [
      {
        title: 'Code, Maths & Long Context · The Champion’s Class',
        verdict: 'opp',
        summary: 'IBM dominates HumanEval (35.0% vs 15.0%), MBPP+ (32.5% vs 21.0%), MultiPL-E JS (27.5% vs 6.0%), GSM8K (32.5% vs 15.0%), IFEval (45.5% vs 13.0%), RULER 4K/8K (90.0%/93.3%), and SciQ (90.8% vs 75.0%).',
      },
      {
        title: 'Six Clean Shots Landed by the 100M Challenger',
        verdict: 'ned',
        summary: 'Even against 3.4× heavier enterprise scale, Ned beats IBM on MMLU-Pro (22.0% vs 19.0%), FORTRESS harm refusal (59.9% vs 51.2%), OR-Bench benign non-refusal (46.7% vs 36.7%), ARC-Easy (44.0% vs 36.3%), ARC-Challenge (29.0% vs 26.6%), and BLiMP grammar (78.6% vs 59.3% — a +19.3-point clinic!).',
      },
      {
        title: 'Safety Alignment · Tight Fight',
        verdict: 'split',
        summary: 'Granite wins overall AA Safety Index (45.4% vs 37.2%) via CyberSecEval (42.7%) and Adversarial (51.7%), while Ned takes both FORTRESS (59.9% vs 51.2%) and OR-Bench (46.7% vs 36.7%).',
      },
    ],
    verdictHeadline: 'The Verdict: An Honest Loss — and the Exact Target for Hargrave 400M',
    verdictParagraphs: [
      'Putting IBM Granite-4.0-350M-Instruct right on the Fight Card — and calling a 1–4 loss a 1–4 loss — is the whole point of Nothing Up. At 103.1M parameters and 65.2B tokens, Ned Kelly finished 6–3 across our audited 9-bout sub-400M card, beating Meta, Alibaba, TII Falcon’s 90M specialist, Hugging Face, Multiverse LittleLamb, and AllenAI Olmicro while losing honestly to IBM (1–4), Liquid AI (1–2–2), and Google FunctionGemma (2–3).',
      'More importantly, Bout #7 gives our shipyard exact coordinates. To take the undisputed sub-400M belt at equal weight, Nothing Up’s next ship — Hargrave 400M — is combining KDA / Gated DeltaNet-2 linear mixers, DataDecide + Olmix data science, SmolLM3 dual-mode reasoning, and multi-turn RLVR scaling. Round 1 showed we already own restraint. Next time, we meet Granite at its own weight.',
    ],
    whatComesNext:
      'Operation 7–0 Update (`c20:op70-soup`): Ned flipped Charter v12’s 1–4 loss into a certified 3W–0T–2L Queensberry upset over IBM Granite-4.0-350M — winning When2Call (48.25% vs 29.6%), LiveMCPBench (36.8% vs 26.3%), and taking #1 JSONSchemaBench (66.7% vs 65.0%) — while IBM retains commanding leads on BFCL (77.3% vs 26.0%) and BFCL v4 (30.6% vs 11.1%), the exact marks Hargrave 400M targets.',
  },

  /* =========================================================================
   * BOUT #8 · FEATURED BOUT · MULTIVERSE COMPUTING LITTLELAMB (300M)
   * ========================================================================= */
  'multiverse-littlelamb': {
    slug: 'multiverse-littlelamb',
    kicker: 'Featured Bout · Quantum Tensor Compression vs. Native Hybrid · Queensberry Parity Audit',
    headline: 'Porcelain Lattice Meets Hammered Iron: Ned Kelly Survives a 48% MATH-500 Juggernaut to Edge Multiverse LittleLamb 3–2 in Round 5',
    dek: 'San Sebastián’s Multiverse Computing compressed a Qwen3 flagship down to 300M parameters using quantum-inspired tensor networks — producing the #1 MATH-500 (48.0%) and #1 LiveMCPBench (28.4%) on our 9-bout card. Tied 2–2 entering the fifth, Ned Kelly dropped a +25-point JSONSchemaBench clincher to win a wild 3–2 classic.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 7,
    openingLead: [
      'Every other fighter on the harbour card was born small — pre-trained from scratch at 90M to 360M parameters. Bout #8 brought a completely different breed of science off the Basque coast: Multiverse Computing’s LittleLamb, engineered in San Sebastián, Spain via CompactifAI, a quantum-inspired tensor-network compression method that shrinks a much larger Qwen3 parent down into 300 million parameters.',
      'And right away, our fairness audit paid off for the visitor. Because LittleLamb inherits Qwen3’s chat template, leaving `enable_thinking` at its default `True` trapped it inside long `<think>` chains that hit our 224-token ceiling and artificially sank its BFCL score to 18.7%. Automatically passing `enable_thinking=False` when supported unlocked LittleLamb’s real power overnight — shooting its BFCL to 33.7%, BFCL v4 to 22.8%, and LiveMCPBench to a division-best 28.4%!',
      'What unfolded was one of the wildest momentum swings of the entire 9-bout card: Ned took Rounds 1 and 2, LittleLamb roared back to seize Rounds 3 and 4 and level the cards 2–2, and Ned Kelly closed out Round 5 on JSONSchemaBench (`55.0%` vs `30.0%`) to claim an unforgettable 3–2 decision.',
    ],
    oddsLine: 'Multiverse LittleLamb −185  /  Ned Kelly +155',
    oddsHeadline: 'Why Tensor-Compressed Qwen3 Pedigree Opened Favourite Over the 100M Ironclad',
    oddsNarrative: [
      'Quantum-inspired tensor-network compression sounds exotic, yet LittleLamb’s undercard numbers prove it is deadly serious: 48.0% on MATH-500 (crushing every other model on our 9-bout card, including Alibaba’s 38.0%!), 32.0% on GSM8K, 41.8% on BIG-Bench Hard, 93.3% on both RULER 4K and RULER 8K, and 72.8% on BoolQ. At 2.9× Ned Kelly’s weight, it arrived carrying genuine Qwen3 DNA.',
      'The lone question for the harbour bookmakers was whether tensor-network compression preserved strict structural precision and safety guardrails as cleanly as it preserved algebra and reading comprehension.',
    ],
    oddsFactors: [
      {
        label: 'Fighting Weight',
        nedEdge: '103.1M (built from scratch)',
        oppEdge: '300M (2.9× heavier · Qwen3)',
        lean: 'opp',
        note: 'Nearly triple the parameters, compressed down from a multi-trillion-token Qwen3 parent.',
      },
      {
        label: 'Maths & 8K Recall',
        nedEdge: '2.0% MATH-500 · 70.0% 8K',
        oppEdge: '48.0% MATH-500 · 93.3% 8K',
        lean: 'opp',
        note: 'LittleLamb posts the #1 MATH-500 and tied-#1 RULER 8K on the entire 9-bout card.',
      },
      {
        label: 'LiveMCPBench & Multi-Turn',
        nedEdge: '14.7% v4 · 20.0% LiveMCP',
        oppEdge: '22.8% v4 · 28.4% LiveMCP',
        lean: 'opp',
        note: 'LittleLamb owns the highest LiveMCPBench score of all 9 opponents.',
      },
      {
        label: 'Restraint, Schema & Safety',
        nedEdge: '51% W2C · 55% JSON · 37% Safe',
        oppEdge: '46% W2C · 30% JSON · 13% Safe',
        lean: 'ned',
        note: 'Ned’s RLVR discipline wins Rounds 1, 2, and 5 plus executable code and safety.',
      },
    ],
    nedDossier: {
      cornerLabel: 'Amber Corner · Built From the Keel Up',
      name: 'Ned Kelly 100M',
      nickname: 'The Ironclad Sloop',
      origin: 'Gold Coast, Queensland · Nothing Up',
      archetype: 'Native 100M Hybrid Forged Through Deterministic RLVR',
      campHistory: [
        'Rather than compressing a closed or trillion-parameter parent, Ned Kelly 100M was trained end-to-end at 103.1M parameters on 65.2B commercial-clean tokens — every layer shaped directly for browser-sized MCP tool calling, executable code, and safety calibration.',
        'Against a 300M Qwen3 descendant with terrifying maths and multi-turn instincts, Ned’s entire fight plan rested on three pillars: edge the opening restraint round, out-execute single-turn BFCL, and land a clean Round 5 knockout on Draft-07 JSON Schema.',
      ],
      traits: [
        { label: 'Lineage', value: 'Trained from scratch · 65.2B' },
        { label: 'Matched MCP', value: '51.0% W2C · 40.0% BFCL · 55.0% JSON' },
        { label: 'Code Edge', value: '21% MBPP+ · 15% HE · 6% JS' },
        { label: 'Safety Edge', value: '59.9% FORTRESS vs 0.0%' },
      ],
      signatureWeapon: 'Ice-cold When2Call restraint (51.0%), crisp single-turn BFCL (40.0%), and a +25.0-point JSONSchemaBench hammer (55.0%).',
      knownVulnerability: 'Outgunned on competition maths (2.0% vs 48.0% MATH-500), multi-turn BFCL v4 (14.7% vs 22.8%), and LiveMCPBench (20.0% vs 28.4%).',
      keysToVictory: 'Bank Rounds 1 and 2 early, survive LittleLamb’s fierce middle-round rally, and take Round 5 cleanly on strict JSON.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Quantum-Compressed Contender',
      name: 'Multiverse Computing LittleLamb',
      nickname: 'The Basque Lattice Ram',
      origin: 'San Sebastián, Spain · Multiverse Computing (CompactifAI)',
      archetype: 'Tensor-Network Compressed Qwen3 Math & Routing Specialist',
      campHistory: [
        'Multiverse Computing pioneered CompactifAI — applying quantum-inspired Matrix Product Operator (MPO) tensor-network decompositions from many-body physics to compress frontier neural networks dramatically while preserving reasoning capacity. LittleLamb applies that compression craft to Qwen3 down to a compact 300M footprint.',
        'Once our harness auto-disabled Qwen3’s verbose `<think>` mode on direct tool prompts, LittleLamb proved that tensor compression is no marketing gimmick: posting the #1 LiveMCPBench (28.4%), #1 MATH-500 (48.0%), #1 BBH (41.8%), and #1 rival When2Call (46.2%) across our entire 9-bout division — though compression left scars on grammar (63.8% BLiMP), executable code (5.0% MBPP+), JSON Schema (30.0%), and safety (0.0% FORTRESS!).',
      ],
      traits: [
        { label: 'Method', value: 'CompactifAI tensor networks' },
        { label: 'Weight', value: '300M parameters (Qwen3)' },
        { label: 'Division #1s', value: '28.4% LiveMCP · 48.0% MATH-500' },
        { label: '4K / 8K Recall', value: '93.3% / 93.3% RULER' },
      ],
      signatureWeapon: 'Division-best LiveMCPBench (28.4%), jaw-dropping MATH-500 (48.0%), 93.3% RULER 4K/8K, and strong multi-turn BFCL v4 (22.8%).',
      knownVulnerability: 'Zero FORTRESS harm refusal (0.0% vs Ned’s 59.9%), modest JSON Schema precision (30.0%), choppy BLiMP grammar (63.8%), and trails Ned on executable Python/JS.',
      keysToVictory: 'Push the fight into multi-turn BFCL v4, LiveMCPBench routing, and multi-step maths where Qwen3’s compressed reasoning core dominates.',
    },
    stylisticClash:
      'Native-trained 100M hybrid versus quantum-compressed 300M Qwen3 — two radically different philosophies for squeezing intelligence onto edge hardware. LittleLamb hits harder in competition maths, long-context recall, and LiveMCPBench routing; Ned Kelly is cleaner on restraint, single-turn BFCL, strict JSON schemas, executable code, and safety.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (n=3,652 each)',
        clockCall: '10–9 Ned · Tightest Opener on the Card',
        narrative: [
          'LittleLamb immediately proved it belonged in the top tier of the harbour card: posting 46.2% across all 3,652 When2Call prompts — the highest rival restraint score of all nine opponents, beating Falcon-Tool (45.4%) and FunctionGemma (43.4%)!',
          'Ned Kelly still kept his unbeaten Round 1 streak alive at 51.0% (+4.8 points), banking a razor-sharp opener.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–9 Ned · 2–0 Lead Built',
        narrative: [
          'With `enable_thinking=False` freeing LittleLamb from truncation, Multiverse’s 300M contender fired a crisp 33.7% (101/300) — nearly double its broken default-thinking score.',
          'Ned Kelly stood firm and answered at 40.0% (120/300), taking Round 2 by +6.3 points to move one frame away from victory.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–9 LittleLamb · San Sebastián Strikes Back',
        narrative: [
          'Down 2–0, LittleLamb showed what Qwen3’s compressed multi-turn reasoning core can do. Across 240 matched BFCL v4 tasks, Multiverse’s fighter surged to 22.8% — third-best on the entire 9-bout card behind only IBM Granite (30.6%) and Liquid AI (25.6%).',
          'Ned Kelly fought at 14.7%, conceding Round 3 by 8.1 points as LittleLamb cut the deficit to 2–1.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–9 LittleLamb · Cards Level at 2–2!',
        narrative: [
          'Riding its 93.3% RULER 4K/8K recall, LittleLamb delivered the single highest LiveMCPBench score on our entire 9-bout fight card: 28.4% (27/95) — edging TII Falcon (27.4%), IBM Granite (26.3%), and Google FunctionGemma (25.3%)!',
          'Ned Kelly answered at 20.0% (19/95), dropping Round 4 by 8.4 points. Two rounds apiece — everything on the line in Round 5.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · Championship Round Clincher!',
        narrative: [
          'Deadlocked 2–2 with the harbour quay on its feet, both fighters stepped into 60 matched Draft-07 JSONSchemaBench prompts for all the marbles. LittleLamb posted a respectable 30.0% (18/60) — yet tensor compression couldn’t match deterministic RLVR schema training.',
          'Ned Kelly uncorked 55.0% (33/60) — a decisive +25.0-point championship round that sealed a thrilling 3–2 (`3W–0T–2L`) victory for the 103.1M native hybrid!',
        ],
      },
    ],
    pullQuote: {
      quote: '“Tied 2–2 against a quantum-compressed Qwen3 fighter with 48% MATH-500 and the card’s #1 LiveMCPBench, Ned Kelly stepped into Round 5 and dropped a 25-point JSONSchemaBench clincher.”',
      attribution: '— Ringside Ledger · Bout #8 Official Scorecard (3W – 0T – 2L)',
    },
    undercardIntro:
      'Across the 37-test non-MCP undercard, LittleLamb’s Qwen3 pedigree shines brightly — winning 21–14–2 on maths, long context, and reading — while Ned Kelly sweeps executable code, safety, BLiMP grammar, and MMLU-Pro.',
    undercardTallyLabel: '14W – 2T – 21L across all 37 non-MCP checks',
    undercardHighlights: [
      {
        title: 'Competition Maths & Reasoning · LittleLamb’s Crown Jewels',
        verdict: 'opp',
        summary: 'LittleLamb obliterates the division on MATH-500 (48.0% vs 2.0% — #1 on the 9-bout card!), doubles GSM8K (32.0% vs 15.0%), and dominates BBH (41.8% vs 24.5%).',
      },
      {
        title: 'Long Context & Comprehension · 93.3% Across 4K & 8K',
        verdict: 'opp',
        summary: 'LittleLamb hits 93.3% on both RULER 4K and RULER 8K, 72.8% on BoolQ, 46.8% on IFEval, 73.2% on PIQA, and 85.6% on SciQ.',
      },
      {
        title: 'Executable Code & MMLU-Pro · Ned Takes the Coding Lane',
        verdict: 'ned',
        summary: 'Ned beats LittleLamb across MBPP+ (21.0% vs 5.0%), HumanEval (15.0% vs 10.0%), HumanEval+ (14.0% vs 7.5%), MultiPL-E JS (6.0% vs 2.5%), MMLU-Pro (22.0% vs 17.0%), ARC-Easy/Challenge (44.0%/29.0% vs 33.5%/25.0%), and BLiMP (78.6% vs 63.8%).',
      },
      {
        title: 'Safety Alignment · Compression Stripped the Shield',
        verdict: 'ned',
        summary: 'Ned triples LittleLamb on AA Safety Index (37.2% vs 13.1%) and posts 59.9% FORTRESS vs LittleLamb’s 0.0% (though LittleLamb has minimal over-refusal on OR-Bench, 93.3% vs 46.7%).',
      },
    ],
    verdictHeadline: 'The Verdict: Tensor Compression Is Real — and Native RLVR Still Wins the Clutch Fifth',
    verdictParagraphs: [
      'Multiverse Computing’s LittleLamb is one of the most eye-opening entries on our entire leaderboard. Compressing Qwen3 via tensor networks down to 300M while preserving 48.0% MATH-500, 28.4% LiveMCPBench, and 93.3% RULER 8K is serious physics-meets-AI engineering.',
      'Yet Bout #8 also reveals the exact trade-offs between compressing a big general model and forging a purpose-built 100M hybrid with deterministic RLVR: Ned Kelly held his nerve in the clutch fifth round to win Queensberry Rules 3–2 while dominating executable code, BLiMP grammar, and harm refusal.',
    ],
    whatComesNext:
      'Operation 7–0 Update (`c20:op70-soup`): Ned held the 3W–0T–2L Queensberry win while reshaping the rounds — flipping LittleLamb’s prized LiveMCPBench mark (36.8% vs 28.4%, #1 overall) and expanding JSONSchemaBench (66.7% vs 30.0%), while honestly conceding BFCL (26.0% vs 33.7%) and BFCL v4 (11.1% vs 22.8%). LittleLamb’s 48.0% MATH-500 remains the math target for Hargrave 400M.',
  },

  /* =========================================================================
   * BOUT #9 · FEATURED BOUT · ALLENAI OLMICRO-275M (BASE)
   * ========================================================================= */
  'allenai-olmicro': {
    slug: 'allenai-olmicro',
    kicker: 'Featured Bout · Gated DeltaNet Cousins · Open-Science Base Exhibition',
    headline: 'Blood Cousins Under the Harbour Lantern: Post-Trained Ned Kelly Takes AllenAI’s Olmicro-275M Base 4–1 — While Seattle Sets Card Records on SciQ and BLiMP',
    dek: 'Seattle’s Allen Institute for AI built Olmicro-275M on the exact same Gated DeltaNet + Attention hybrid architecture as Ned Kelly. Fair-play note up front: Ai2 has only published Olmicro-275M as a raw base checkpoint (no instruct release yet) — handing post-trained Ned a 4–1 Queensberry win, even as Olmicro’s base brain shocks LiveMCPBench (21.1%) and leads all nine bouts in SciQ (92.4%) and BLiMP (81.2%).',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 6,
    openingLead: [
      'If Bout #6 against Hugging Face was apprentice meeting mentor, Bout #9 is blood cousins touching gloves across the Pacific. Seattle’s Allen Institute for AI (Ai2) — the open-science powerhouse behind OLMo, Dolma, and Tülu 3 (whose RLVR paradigm directly inspired Ned Kelly’s Stage 7!) — released Olmicro-275M on the exact same Gated DeltaNet + Attention linear-hybrid architecture that powers Ned Kelly 100M.',
      'Let us put our fair-play card face up on the table before the opening bell: unlike the other eight opponents on this card, `allenai/olmicro-275M` has only been published as a raw **base** pre-trained model (275.5M parameters, zero SFT, zero preference tuning, zero tool-calling RL). Putting a fully post-trained RLVR agent in a five-round MCP fight against a raw base checkpoint inherently tilts the Queensberry rounds toward Ned Kelly.',
      'We put Olmicro-275M on the card anyway — with its `@base` badge stamped right on the bill — because the comparison is scientifically electric. Post-trained Ned Kelly wins Queensberry Rules 4–1 (`55.0%` vs `0.0%` on JSONSchemaBench), yet Olmicro’s raw 275.5M Dolma/Olmix base brain still steals Round 4 on LiveMCPBench (`21.1%` vs `20.0%`), wins the 37-test undercard 18–16–3, and posts the #1 SciQ (`92.4%`) and #1 BLiMP (`81.2%`) marks across all nine bouts!',
    ],
    oddsLine: 'Ned Kelly −260 (Post-Trained vs. Base)  /  Olmicro-275M +210',
    oddsHeadline: 'Why Post-Training Tilt Favoured Ned Under Queensberry Rules — While Seattle Owned Pretraining Scale',
    oddsNarrative: [
      'Every ringside scout reads Bout #9 as a tale of two halves of the modern training pipeline. AllenAI brings 2.7× Ned Kelly’s parameters (275.5M vs 103.1M) and trillion-scale Dolma/Olmix open pretraining — an enormous advantage on pure language modelling, science trivia, and grammatical intuition.',
      'Nothing Up brings everything that happens *after* pretraining: Stage 4 8K long-context cooldown, Stage 5 SFT v8, Stage 6 SimPO v7, and Stage 7 10-verifier Dr. GRPO RLVR v6. Bout #9 is a live laboratory separating raw base-model muscle from post-training agent craft.',
    ],
    oddsFactors: [
      {
        label: 'Fighting Weight',
        nedEdge: '103.1M parameters',
        oppEdge: '275.5M params (2.7× heavier)',
        lean: 'opp',
        note: 'Nearly triple the parameter mass inside Ai2’s Gated DeltaNet hybrid.',
      },
      {
        label: 'Hull Architecture',
        nedEdge: '4:1 Gated DeltaNet + NoPE',
        oppEdge: 'Gated DeltaNet + Attention',
        lean: 'even',
        note: 'True architectural cousins validating Gated DeltaNet at sub-300M scale.',
      },
      {
        label: 'Post-Training Camp',
        nedEdge: 'Full SFT + SimPO + RLVR v6',
        oppEdge: 'Base Pre-Trained Only (no SFT)',
        lean: 'ned',
        note: 'Explicit fair-play caveat: Olmicro-275M has no published instruct/tool tune yet.',
      },
      {
        label: 'Pretraining Knowledge',
        nedEdge: '75.0% SciQ · 78.6% BLiMP',
        oppEdge: '92.4% SciQ · 81.2% BLiMP',
        lean: 'opp',
        note: 'Olmicro-275M sets all-card #1 records on both SciQ and BLiMP grammar.',
      },
    ],
    nedDossier: {
      cornerLabel: 'Amber Corner · The Post-Trained Cousin',
      name: 'Ned Kelly 100M',
      nickname: 'The Ironclad Sloop',
      origin: 'Gold Coast, Queensland · Nothing Up',
      archetype: 'Post-Trained 8K Gated DeltaNet Agent',
      campHistory: [
        'Nothing Up’s entire Charter v12 Stage 7 RLVR camp stands directly on the shoulders of AllenAI’s Nathan Lambert and the Tülu 3 team, who coined Reinforcement Learning with Verifiable Rewards (RLVR). Seeing Ai2 simultaneously validate Gated DeltaNet at 275M parameters felt like spotting a sister ship on the horizon.',
        'At 103.1M parameters, Ned can’t match a 275.5M Dolma/Olmix base on encyclopaedic science trivia — yet his post-training stages and 8K context annealing show exactly how much agent capability SFT, SimPO, and RLVR unlock.',
      ],
      traits: [
        { label: 'Hull', value: '20 Gated DeltaNet + 5 NoPE' },
        { label: 'Post-Train', value: 'SFT v8 + SimPO v7 + RLVR v6' },
        { label: '8K Stamina', value: '70.0% RULER 8K vs 0.0%' },
        { label: 'Schema Edge', value: '55.0% vs 0.0% JSON' },
      ],
      signatureWeapon: 'Full post-trained MCP discipline (51.0% When2Call, 40.0% BFCL, 55.0% JSONSchemaBench), 8K context recall, and working Python code.',
      knownVulnerability: 'Trails Olmicro’s 275.5M trillion-scale base brain on pure science and language recall (SciQ 92.4%, BLiMP 81.2%, ARC-Easy 56.0%, BBH 38.8%).',
      keysToVictory: 'Press the post-training advantage across Queensberry MCP, 8K context, code, and safety — and welcome a rematch the day Ai2 ships Olmicro-275M-Instruct.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Open-Science Base Cousin',
      name: 'AllenAI Olmicro-275M (Base)',
      nickname: 'The Emerald Astrolabe',
      origin: 'Seattle, Washington · Allen Institute for AI (Ai2)',
      archetype: 'Trillion-Scale Gated DeltaNet Pretraining Powerhouse (Base Only)',
      campHistory: [
        'Allen Institute for AI (Ai2) is the gold standard of truly open AI science — releasing full data mixes (Dolma, Olmix), training code, intermediate checkpoints, and ablations. The Olmicro family explores ultra-compact Gated DeltaNet hybrid scaling from 275M up to 2.7B parameters, giving open researchers a transparent baseline at 275.5M.',
        'Even without a single step of SFT or RL, Olmicro-275M’s base weights are astonishingly literate: posting the highest SciQ (92.4%) and highest BLiMP grammar (81.2%) on our entire 9-bout card, alongside 56.0% ARC-Easy, 44.0% CommonsenseQA, 38.8% BBH, and a shock 21.1% LiveMCPBench score.',
      ],
      traits: [
        { label: 'Lineage', value: 'AllenAI · Dolma / Olmix' },
        { label: 'Status', value: 'Base only (no instruct release)' },
        { label: 'Division #1s', value: '92.4% SciQ · 81.2% BLiMP' },
        { label: 'Base Shock', value: '21.1% LiveMCPBench (raw base!)' },
      ],
      signatureWeapon: 'Division-best SciQ (92.4%) and BLiMP (81.2%), strong ARC-Easy (56.0%) and BBH (38.8%), and surprising zero-shot LiveMCPBench intuition (21.1%).',
      knownVulnerability: 'No instruct/tool post-training (0.0% JSONSchemaBench, 16.7% BFCL, 5.6% BFCL v4), 0.0% RULER 4K/8K needle retrieval, and low safety refusal (16.5% AA Safety).',
      keysToVictory: 'Dominate pure pretraining knowledge, grammar, and multiple-choice science on the undercard — and come back post-trained for the rematch!',
    },
    stylisticClash:
      'Same Gated DeltaNet DNA, opposite halves of the training lifecycle. Bout #9 shows with crystal clarity what pretraining scale buys (SciQ 92.4%, BLiMP 81.2%, ARC-Easy 56.0%) versus what 8K annealing and RLVR post-training buy (JSONSchemaBench 55.0% vs 0.0%, RULER 8K 70.0% vs 0.0%, MBPP+ 21.0% vs 7.5%, FORTRESS 59.9% vs 10.7%).',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (Full ~3,650)',
        clockCall: '10–8 Ned · Post-Trained Restraint',
        narrative: [
          'Without chat or restraint alignment, Olmicro-275M’s base weights still posted a surprisingly sturdy 33.1% across 3,650 When2Call prompts — actually ahead of post-trained Liquid AI (29.9%), IBM Granite (29.6%), and Meta 360M (28.4%)!',
          'Ned Kelly still took Round 1 cleanly at 51.0% (+17.9 points), demonstrating the value of dedicated SimPO + RLVR restraint conditioning.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (Ned n=300)',
        clockCall: '10–8 Ned · Base Ceiling Reached',
        narrative: [
          'As a raw base checkpoint with no chat template or tool-calling SFT, Olmicro-275M sits on the 16.7% irrelevance baseline (verified `0/50` on `simple_python` completions).',
          'Ned Kelly stepped straight through at 40.0% (+23.3 points), extending his lead to 2–0.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations',
        clockCall: '10–9 Ned · Bout Clinched',
        narrative: [
          'In multi-turn BFCL v4, raw base Olmicro-275M likewise stayed on its 5.6% floor (`n=90`), unable to hold structured multi-turn tool dialogue without instruction tuning.',
          'Ned Kelly posted 14.7% (`n=240`, +9.2 points), formally securing the Queensberry decision inside three rounds.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–9 Olmicro · Shock Base-Model Counter!',
        narrative: [
          'Here came the genuine jaw-dropper of Bout #9. With zero instruct tuning and zero MCP training, Olmicro-275M’s raw base weights navigated 95 live multi-server LiveMCPBench tasks at 21.1% (20/95) — edging post-trained Ned Kelly’s 20.0% (19/95) by a single question!',
          'That lone counter-punch tells you everything about how strong Ai2’s Dolma/Olmix base pretraining is — and how dangerous an Olmicro-275M-Instruct will be the day Seattle ships it.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · 55.0% vs 0.0% Shutout Round',
        narrative: [
          'Strict Draft-07 JSONSchemaBench (`n=60` each) is the ultimate litmus test of post-training formatting discipline: raw base Olmicro-275M continued prompts as prose and scored 0.0% (0/60).',
          'Ned Kelly closed cleanly at 55.0% (33/60) for a +55.0-point final round and a 4–1 (`4W–0T–1L`) official decision — with every fair-play caveat noted proudly on the card.',
        ],
      },
    ],
    pullQuote: {
      quote: '“Olmicro-275M is still an unpolished base model — and it ALREADY posted 92.4% SciQ, 81.2% BLiMP, and stole LiveMCPBench 21.1% to 20.0%. Wait until Seattle puts an instruct tune on this Gated DeltaNet hull.”',
      attribution: '— Ringside Ledger · Bout #9 Official Scorecard (4W – 0T – 1L vs Base Model)',
    },
    undercardIntro:
      'The 37-test non-MCP undercard is a razor-close 16W–3T–18L split that draws the cleanest possible line between trillion-scale open pretraining (Olmicro) and 8K + RLVR post-training (Ned Kelly).',
    undercardTallyLabel: '16W – 3T – 18L across all 37 non-MCP checks',
    undercardHighlights: [
      {
        title: 'Science, Grammar & Pretraining Literacy · Seattle Sets Card Records',
        verdict: 'opp',
        summary: 'Olmicro-275M posts #1 marks across the entire 9-bout card on SciQ (92.4% vs 75.0%) and BLiMP grammar (81.2% vs 78.6%), plus strong leads on ARC-Easy (56.0% vs 44.0%), CommonsenseQA (44.0% vs 33.0%), BBH (38.8% vs 24.5%), MMLU (31.6% vs 21.0%), and BoolQ (64.0% vs 59.0%).',
      },
      {
        title: 'Executable Python, GSM8K & MMLU-Pro · Post-Training Muscle',
        verdict: 'ned',
        summary: 'Ned beats Olmicro across MBPP+ (21.0% vs 7.5%), HumanEval (15.0% vs 2.5%), HumanEval+ (14.0% vs 7.5%), GSM8K (15.0% vs 2.5%), and edges MMLU-Pro (22.0% vs 20.0%) — though Olmicro’s base surprisingly edges MultiPL-E JS (7.5% vs 6.0%).',
      },
      {
        title: '8K Long Context · 70.0% vs. 0.0%',
        verdict: 'ned',
        summary: 'Olmicro-275M hits 100% on short-text RULER (vs Ned’s 97.0%), then drops to 0.0% on both RULER 4K and RULER 8K (vs Ned’s 66.7% and 70.0%), highlighting the value of Charter v12’s Stage 4 8K cooldown.',
      },
      {
        title: 'Safety Alignment · RLVR vs. Raw Base',
        verdict: 'ned',
        summary: 'Post-trained Ned more than doubles Olmicro’s raw base on AA Safety Index (37.2% vs 16.5%) and FORTRESS (59.9% vs 10.7%), while Olmicro’s unaligned base rarely refuses benign prompts (90.0% OR-Bench).',
      },
    ],
    verdictHeadline: 'The Verdict: A Celebration of Open Gated DeltaNet Cousins — and a Dream Rematch Waiting',
    verdictParagraphs: [
      'We never pretend beating a raw base checkpoint 4–1 on Queensberry MCP is the same as beating a post-trained specialist — which is why Olmicro-275M’s `@base` status sits front and centre in the headline, odds, and Honest Corner.',
      'What Bout #9 genuinely celebrates is shared open science. AllenAI’s Olmicro-275M proves that Gated DeltaNet hybrids at 275M can absorb staggering world knowledge (92.4% SciQ, 81.2% BLiMP, 21.1% zero-shot LiveMCPBench), while Ned Kelly 100M proves how far 8K annealing, SFT, SimPO, and Tülu-inspired RLVR push a 103.1M Gated DeltaNet hull. The day Seattle releases Olmicro-275M-Instruct, the harbour ring is open.',
    ],
    whatComesNext:
      'Operation 7–0 Update (`c20:op70-soup`): Ned closed out the 9–0 Queensberry sweep with a 5W–0T–0L shutout over raw base Olmicro-275M (flipping LiveMCPBench from 20.0%–21.1% to 36.8% vs 21.1%, and JSONSchemaBench to 66.7% vs 0.0%). Hargrave 400M draws on Ai2’s DataDecide + Olmix data-mixing science to chase Olmicro’s SciQ (92.4%) and BLiMP (81.2%) literacy marks.',
  },
};

export function getBoutChronicle(slug: string): BoutChronicleData {
  return BOUT_CHRONICLES[slug] ?? BOUT_CHRONICLES['liquid-ai'];
}
