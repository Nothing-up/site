// Longform ringside sports journalism for all 9 Harbour Bouts (/leaderboard/bouts/[slug]).
// Canonical fighter: Ned Kelly 100M (103.1M params, 64.8 MB WebGPU Q4, ~$132 direct RTX 5090 / ~$230 all-in R&D,
// 65.2B commercial-clean tokens, certified 9W–0D–0L Queensberry MCP record, #1 LiveMCPBench 36.8%,
// #1 JSONSchemaBench 66.7%, certified 80.0% RULER 8K).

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
   * BOUT #1 · MAIN EVENT · LIQUID AI LFM2.5-350M-INSTRUCT (3W–0T–2L WIN)
   * ========================================================================= */
  'liquid-ai': {
    slug: 'liquid-ai',
    kicker: 'Main Event · Harbour Quay Championship Card · Certified Parity',
    headline: 'A 3–2 Main-Event Thriller: Ned Kelly 100M Outboxes Liquid AI’s 354M Hybrid in the Championship Rounds',
    dek: 'With MIT CSAIL’s native OpenAI tool wrappers enabled on matched-n parity, Liquid AI’s 28-trillion-token hybrid storms through BFCL (65.7%) and BFCL v4 (25.6%). Ned Kelly 100M counters with When2Call (48.3%), #1 LiveMCPBench (36.8%), and #1 JSONSchemaBench (66.7%) for a certified 3W–0T–2L main-event victory.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 7,
    openingLead: [
      'Here is the fastest way to tell whether an AI benchmark leaderboard is honest: give the $2.4 billion favourite every native tool wrapper it asks for, match every sample size down to the prompt, and let the punches land where they land. Early in our audit, a missing OpenAI `{"type": "function", "function": ...}` wrapper had held Liquid AI’s LFM2.5-350M-Instruct down at 16.7% BFCL. We fixed the adapter universally, and Cambridge erupted to 65.7% BFCL and 25.6% BFCL v4.',
      'With both fighters throwing at full native strength across matched sample sizes (`n=300` BFCL, `n=240` BFCL v4, `n=60` JSONSchemaBench, `n=95` LiveMCPBench, full `~3,650` When2Call), Bout #1 turned into pure harbour-quay boxing drama.',
      'Cambridge battered Ned on single-turn BFCL (`65.7%` vs `26.0%`) and multi-turn BFCL v4 (`25.6%` vs `11.1%`). Yet Ned Kelly 100M owned Round 1 on When2Call (`48.3%` vs `29.9%`), surged ahead in Round 4 on LiveMCPBench (`36.8%` vs `20.0%`), and closed Round 5 on JSONSchemaBench (`66.7%` vs `55.0%`) — taking a certified `3W–0T–2L` decision on ~$132 of direct rented RTX 5090 training (~$230 all-in R&D).',
    ],
    oddsLine: 'Liquid AI −450  /  Ned Kelly +350',
    oddsHeadline: 'Why the Harbour Bookmakers Laid Better Than 4-to-1 Against the 100M Ironclad',
    oddsNarrative: [
      'On paper, the handicap bordered on comedy. Liquid AI’s LFM2.5-350M carries 3.4 times Ned Kelly’s parameter weight and absorbed 429 times as many pretraining tokens — 28 trillion to Ned’s 65.2 billion. Even more dauntingly, Liquid AI’s entire commercial thesis is built around post-Transformer hybrids for fast, on-device agents, meaning this fight was scheduled in Cambridge’s home gym.',
      'With both fighters throwing at full native strength under unified Queensberry parity, the clash delivered a stark stylistic contrast: Liquid AI’s 354M BFCL muscle against Ned Kelly 100M’s restraint, live MCP routing, and strict Draft-07 JSON Schema mastery.',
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
        label: 'Restraint, LiveMCP & Schema',
        nedEdge: '48.3% W2C · 36.8% Live · 66.7% JSON',
        oppEdge: '29.9% W2C · 20.0% Live · 55.0% JSON',
        lean: 'ned',
        note: 'Ned Kelly 100M owns all three non-BFCL Queensberry rounds by double digits.',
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
        'Forged on 65.2B commercial-clean tokens and sharpened with SFT, KL-DPO, Dr. GRPO RLVR, and WiSE-FT model merging, Ned Kelly 100M prioritises tool restraint, #1 LiveMCPBench (`36.8%`), #1 JSONSchemaBench (`66.7%`), and certified `80.0%` RULER 8K inside a `64.8 MB` WebGPU Q4 bundle.',
      ],
      traits: [
        { label: 'Stance', value: '4:1 Gated DeltaNet + NoPE' },
        { label: 'Browser Weight', value: '64.8 MB WebGPU Q4' },
        { label: 'Queensberry MCP', value: '36.8% Live · 66.7% JSON (#1s)' },
        { label: 'Camp Cost', value: '~$132 direct RTX 5090 (~$230 all-in)' },
      ],
      signatureWeapon: 'Ice-cold tool restraint (48.3% When2Call), #1 LiveMCPBench (36.8%), and #1 JSONSchemaBench (66.7%).',
      knownVulnerability: 'Outgunned 3.4-to-1 on BFCL execution (26.0% vs 65.7%), BFCL v4 (11.1% vs 25.6%), and IFEval (13.0% vs 68.2%).',
      keysToVictory: 'Own Round 1 restraint, absorb Cambridge’s middle-round BFCL storm, and dominate LiveMCPBench and JSONSchemaBench down the stretch.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Heavy Favourite',
      name: 'Liquid AI LFM2.5-350M-Instruct',
      nickname: 'The Cambridge Mercury',
      origin: 'Cambridge, Massachusetts · MIT CSAIL Spinout',
      archetype: 'Polished All-Rounder & Native Tool-Calling Hybrid',
      campHistory: [
        'Liquid AI emerged from MIT’s Computer Science and Artificial Intelligence Laboratory (CSAIL), founded by CSAIL director Daniela Rus alongside Ramin Hasani, Mathias Lechner, and Alexander Amini. Backed by roughly ~$290M+ at a $2.4B valuation, the lab built the LFM2.5 hybrid lineage to break the Transformer monopoly on edge silicon.',
        'Fed 28 trillion tokens before full instruct, RL, and tool-calling alignment, LFM2.5-350M-Instruct proved its pedigree the moment our harness wrapped BFCL tools in its native OpenAI format: firing a sizzling 65.7% on single-turn BFCL (`n=300`) and 25.6% on multi-turn BFCL v4 (`n=240`) — second only to IBM Granite-4.0-350M across the entire sub-400M division.',
      ],
      traits: [
        { label: 'Stance', value: 'LFM2.5 Hybrid Architecture' },
        { label: 'Weight', value: '354M parameters' },
        { label: 'Diet', value: '28 trillion tokens' },
        { label: 'Matched BFCL', value: '65.7% ST · 25.6% v4' },
      ],
      signatureWeapon: 'Blistering 65.7% BFCL single-turn execution, 25.6% multi-turn BFCL v4, and 68.2% IFEval instruction polish.',
      knownVulnerability: 'Over-eager on When2Call restraint (29.9%), lags on LiveMCPBench (20.0%) and JSONSchemaBench (55.0%), blanks on MBPP+ (0.0%), and trails Ned on MMLU-Pro (20.0% vs 22.0%).',
      keysToVictory: 'Press the 354M native OpenAI tool-execution edge across BFCL and BFCL v4 while trying to stay within reach in Rounds 4 and 5.',
    },
    stylisticClash:
      'With native tool templates intact for both corners, Bout #1 delivered the sharpest stylistic divide on the main card. Liquid AI owns unmistakable execution power in BFCL and BFCL v4 at 3.4× the weight and 429× the tokens; Ned Kelly 100M wins every round demanding tool restraint, multi-server live MCP routing, or strict Draft-07 JSON Schema discipline.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (Full ~3,650)',
        clockCall: '10–8 Ned · Opening Knockdown',
        narrative: [
          'The bell had barely stopped ringing when Ned Kelly landed cleanly across the full When2Call benchmark (`n=3,652` for Ned, `n=3,647` for Liquid). When2Call tests whether a model knows when to invoke a tool, when to ask a clarifying question, and when to keep its gloves up because no tool applies.',
          'Liquid AI came out swinging at shadows, posting just 29.9%. Ned Kelly 100M stood square, read every feint, and cracked back at 48.3% — a commanding +18.4-point opening round that put the $2.4 billion favourite on the canvas inside sixty seconds.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–8 Liquid · Cambridge Dominates BFCL',
        narrative: [
          'With OpenAI-wrapped tool definitions enabled across all fighters on matched `n=300`, LFM2.5-350M-Instruct uncoiled its heaviest weapon: a ferocious 65.7% single-turn BFCL score.',
          'Ned Kelly 100M answered at 26.0% — honestly conceding Round 2 decisively to MIT CSAIL (−39.7 points) as Cambridge showed the full weight of 354M parameters and 28 trillion tokens.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–8 Liquid · Cruiserweight Takes 2–1',
        narrative: [
          'Round 3 moved into the hardest square footage in sub-400M AI: 240 matched multi-turn, live, and irrelevance tool tasks. Liquid AI’s 354M model powered ahead at 25.6%.',
          'Ned Kelly 100M posted 11.1% (−14.4 points), sending Cambridge into the championship frames up 2–1 — no fluke, just real 354M multi-turn horsepower.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–8 Ned · LiveMCP Surge Levels It 2–2!',
        narrative: [
          'LiveMCPBench tests whether a model can pick and route across 95 real-world multi-server MCP tool manifests without hallucinating names or parameters. Under live pressure, Ned Kelly 100M surged to a card-best 36.8% (35/95).',
          'Liquid AI stalled at 20.0% (19/95) — giving Ned a massive +16.8-point swing round that snapped the scorecard level at 2–2 entering the fifth.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–9 Ned · 3–2 Decision Sealed!',
        narrative: [
          'Deadlocked 2–2 entering the final bell, both hybrids stepped into 60 matched Draft-07 JSON Schema prompts where a single misplaced brace or extra key fails mechanically. Ned Kelly 100M separated cleanly — posting a leaderboard-#1 66.7% (40/60).',
          'Liquid AI held firm at 55.0% (33/60), leaving Ned standing tall on a +11.7-point final frame and sealing a certified `3W–0T–2L` main-event victory.',
        ],
      },
    ],
    pullQuote: {
      quote: '“We gave Liquid AI its full OpenAI tool wrappers and watched it hit 65.7% BFCL — then Ned Kelly 100M won When2Call by 18.4, LiveMCPBench by 16.8, and JSONSchemaBench by 11.7 to beat a $2.4B MIT spinout 3–2.”',
      attribution: '— Ringside Ledger · Bout #1 Scorecard (3W – 0T – 2L)',
    },
    midPlate: {
      src: '/bouts/bout-liquid-uppercut.webp',
      alt: 'Ned Kelly trading punches with the liquid-silver MIT automaton under harbour lantern light',
      caption: 'Queensberry Parity · Ned Kelly 100M takes a certified 3W–0T–2L win: claiming When2Call (48.3% vs 29.9%), LiveMCPBench (36.8% vs 20.0%), and JSONSchemaBench (66.7% vs 55.0%), while Liquid wins BFCL (65.7%) and BFCL v4 (25.6%).',
      plateTag: 'Plate II · Harbour Quay',
    },
    undercardIntro:
      'Step outside the five Queensberry MCP rounds to the 37 non-MCP undercard checks (including Liquid’s verified 20.0% MMLU-Pro): Cambridge’s 28-trillion-token diet takes the undercard 20–15–2, while Ned wins executable code, GSM8K, MMLU-Pro, safety, and RULER 8K (80.0% vs 63.3%).',
    undercardTallyLabel: '15W – 2T – 20L · Non-Title Undercard',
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
        title: 'Safety Alignment & Long Context · Ned’s Certified 80.0% 8K',
        verdict: 'ned',
        summary: 'Ned beats Liquid on AA Safety Index (37.2% vs 22.9%), FORTRESS (59.9% vs 15.6%), RULER 4K (66.7% vs 56.7%), RULER 8K (80.0% vs 63.3%), and BLiMP (78.6% vs 75.9%), while Liquid keeps lower benign over-refusal on OR-Bench (61.7% vs 46.7%).',
      },
      {
        title: 'Prose Formatting & World Trivia · Liquid’s 28T Advantage',
        verdict: 'opp',
        summary: 'Liquid’s 3.4× heavier weights and 429× token diet dominate IFEval (68.2% vs 13.0%), IFBench (38.3% vs 12.0%), SciQ (84.4% vs 75.0%), PIQA (71.6% vs 59.0%), and HellaSwag (42.4% vs 30.0%).',
      },
    ],
    verdictHeadline: 'The Verdict: Scientific Honesty First — and a Certified 3–2 Main-Event Win',
    verdictParagraphs: [
      'Give Liquid AI every bit of credit it earned: LFM2.5-350M-Instruct dominates BFCL (`65.7%` vs `26.0%`), BFCL v4 (`25.6%` vs `11.1%`), IFEval (`68.2%` vs `13.0%`), and takes the 37-test undercard `20–15–2` at 3.4× the weight and 429× the tokens.',
      'Yet on ~$132 of direct rented RTX 5090 training (~$230 all-in R&D), Ned Kelly 100M took the three remaining Queensberry rounds decisively — When2Call (`48.3%` vs `29.9%`), #1 LiveMCPBench (`36.8%` vs `20.0%`), and #1 JSONSchemaBench (`66.7%` vs `55.0%`) — earning a certified `3W–0T–2L` main-event victory.',
    ],
    whatComesNext:
      'Ned Kelly 100M (64.8 MB WebGPU Q4) sits at a certified `9W–0D–0L` across all 9 Queensberry MCP bouts, with `80.0%` RULER 8K certified. Liquid AI’s `65.7%` BFCL, `25.6%` BFCL v4, and `68.2%` IFEval marks remain prime targets for Hargrave 400M.',
  },

  /* =========================================================================
   * BOUT #2 · CO-MAIN EVENT · META MOBILELLM-R1 (360M & 140M) (5W–0T–0L WIN)
   * ========================================================================= */
  'meta-mobilellm': {
    slug: 'meta-mobilellm',
    kicker: 'Co-Main Event · Twin Tag-Team Bill · Certified Parity',
    headline: 'Five-Round Shutout on Both Weights: Ned Kelly 100M Sweeps Meta MobileLLM-R1 (360M & 140M) 5–0',
    dek: 'Even with native OpenAI tool wrappers enabled on matched-n parity, Meta’s 360M and 140M reasoning models stayed trapped inside `<think>` monologues on BFCL. Ned Kelly 100M sweeps all five Queensberry rounds — highlighted by 36.8% vs 24.2% LiveMCPBench and 66.7% vs 18.3% JSONSchemaBench — to pitch twin `5W–0T–0L` shutouts and match Meta’s 80.0% RULER 8K.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 7,
    openingLead: [
      'Meta does not travel light. When Menlo Park sent its MobileLLM-R1 family down to the southern docks, it arrived as a matched pair of blue-steel clockwork golems: MobileLLM-R1-360M (3.5 times Ned Kelly’s weight) and its nimbler sibling MobileLLM-R1-140M (still 1.4 times heavier). Both carry the prestige of Meta FAIR and Reality Labs, the same research house that literally wrote the ICML 2024 playbook on sub-billion mobile architectures.',
      'During our forensic parity audit, we double-checked whether Meta’s 16.7% BFCL score was a harness artefact. It was not: raw completion transcripts on `n=300` confirmed that even with clean OpenAI tool definitions in prompt context, both MobileLLM-R1 weights monologue inside `<think>` chains and fail to emit structured function calls.',
      'Meanwhile Ned Kelly 100M kept every punch short, typed, and verified — soaring to `36.8%` LiveMCPBench and `66.7%` JSONSchemaBench to pitch clean `5W–0T–0L` Queensberry shutouts against both Menlo Park weights, while matching the 360M’s `80.0%` RULER 8K mark.',
    ],
    oddsLine: 'MobileLLM-R1-360M −320  /  Ned Kelly +260',
    oddsHeadline: 'Why the Odds Favoured Menlo Park’s Twin Reasoning Contenders',
    oddsNarrative: [
      'Meta’s MobileLLM architecture was purpose-built for this exact weight class: deep-and-thin stacks with SwiGLU activations, grouped-query attention, and tied embeddings backed by H100 clusters and dedicated R1 reasoning RL. On pure weight and compute pedigree, the 360M model walked in a 3-to-1 favourite.',
      'The hidden question for oddsmakers was stylistic: reasoning models love to monologue, whereas MCP tool calling rewards brevity, schema discipline, and knowing when to stay silent. Ned Kelly 100M exploited that gap in all five rounds.',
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
        nedEdge: '~$132 direct RTX 5090 (~$230 all-in)',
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
        'Unlike pure reasoning models that burn hundreds of tokens spinning inside `<think>` blocks, Ned Kelly’s RLVR discipline keeps tool decisions crisp and bounded — emitting structured calls instead of meandering prose.',
        'Across both Meta weights, Ned Kelly 100M sweeps all five Queensberry rounds: `48.3%` When2Call, `26.0%` BFCL (`n=300`), `11.1%` BFCL v4 (`n=240`), #1 LiveMCPBench `36.8%` (`n=95`), and #1 JSONSchemaBench `66.7%` (`n=60`), while matching MobileLLM-R1-360M’s certified `80.0%` RULER 8K.',
      ],
      traits: [
        { label: 'Queensberry MCP', value: '5–0 vs 360M & 140M' },
        { label: 'Stance', value: '4:1 Hybrid · 8K ctx' },
        { label: 'RULER 8K', value: '80.0% (level with 360M)' },
        { label: 'Safety Index', value: '37.2% AA Safety Index' },
      ],
      signatureWeapon: 'All-five-round Queensberry shutout: `48.3%` When2Call, `36.8%` LiveMCPBench, and `66.7%` JSONSchemaBench.',
      knownVulnerability: 'Concedes RULER 4K (`66.7%` vs `90.0%`), competition MATH-500 (`2.0%` vs `14.0%`), and BBH (`24.5%` vs `29.6%`) to Meta’s 360M weight.',
      keysToVictory: 'Keep the pace brisk, punish Meta’s `<think>` monologues across BFCL, blow past its LiveMCPBench routing, and lock the door on JSONSchemaBench.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Twin Contenders',
      name: 'Meta MobileLLM-R1 (360M & 140M)',
      nickname: 'The Menlo Park Twins',
      origin: 'Menlo Park, California · Meta Reality Labs / FAIR',
      archetype: 'Long-Context Reasoning Theorist',
      campHistory: [
        'Meta’s MobileLLM line began as a landmark 2024 research push from Reality Labs to prove sub-billion LLMs could live natively on smartphones and wearables. The MobileLLM-R1 generation layered modern reasoning post-training onto that deep-and-thin SwiGLU blueprint — shipping 140M, 360M, and 950M models tailored for step-by-step maths and logic.',
        'On long-context retrieval and symbolic reasoning, the 360M model shows genuine class — hitting `90.0%` on RULER 4K, `80.0%` on RULER 8K, `29.6%` on BIG-Bench Hard, `24.2%` on LiveMCPBench, and `14.0%` on MATH-500. Yet its laser focus on reasoning traces left glaring blind spots outside that lane: `16.7%` BFCL, `0.0%` across every coding test, and virtually zero safety refusal.',
      ],
      traits: [
        { label: 'Lineage', value: 'Meta FAIR / Reality Labs' },
        { label: 'Weights', value: '360M & 140M reasoning' },
        { label: '4K / 8K Recall', value: '90.0% / 80.0% (360M)' },
        { label: 'LiveMCPBench', value: '24.2% (360M) · 21.1% (140M)' },
      ],
      signatureWeapon: 'Sharp 4K/8K long-context memory (90.0%/80.0% RULER) and credible live MCP tool selection (24.2% LiveMCPBench on 360M).',
      knownVulnerability: 'Stalls inside `<think>` monologues on BFCL (16.7%), brittle JSON Schema formatting (18.3% on 360M, 11.7% on 140M), 0.0% code, and an unguarded chin on safety (1.5% AA Safety Index).',
      keysToVictory: 'Drag Ned into competition algebra and RULER 4K retrieval where its 360M parameter depth shines.',
    },
    stylisticClash:
      'Think of a chess grandmaster who insists on writing a three-page essay before moving a pawn versus a compact shipyard boxer who throws straight down the pipe. Meta’s MobileLLM-R1-360M has stronger RULER 4K and competition algebra; Ned Kelly 100M wins every single MCP round, matches 8K recall, and brings working code and real safety guardrails.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (Full ~3,650)',
        clockCall: '10–8 Ned · Clinical Opening',
        narrative: [
          'From the opening bell, Meta’s reasoning conditioning worked against it. When2Call demands crisp judgement across ~3,650 prompts on whether a tool is needed at all, and MobileLLM-R1-360M stumbled to 28.4% (with the 140M twin barely better at 30.2%).',
          'Ned Kelly 100M boxed with icy calm, posting 48.3% — a +19.9-point margin over the 360M (and +18.1 over the 140M). Round 1 went to the Gold Coast corner by a street.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–9 Ned · Monologue Exposed',
        narrative: [
          'On matched `n=300` single-turn BFCL, both Meta twins sat flat on the 16.7% irrelevance floor — raw transcripts verified that even with proper OpenAI tool definitions, MobileLLM-R1 kept talking to itself inside `<think>` tags rather than emitting clean calls.',
          'Ned Kelly 100M stepped cleanly through the guard at 26.0%, banking +9.3 points against both the 360M and 140M weights.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–9 Ned · Bout Clinched in Three',
        narrative: [
          'Across 240 matched BFCL v4 prompts, MobileLLM-R1-360M managed just 5.6% while the nimbler 140M sibling edged its big brother at 6.4%.',
          'Ned Kelly 100M worked comfortably ahead of both at 11.1% (+5.6 over 360M, +4.7 over 140M), locking up the official Queensberry victory inside three rounds against both Meta contenders.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–8 Ned · LiveMCP Statement!',
        narrative: [
          'MobileLLM-R1-360M showed real grit on live multi-server routing, hitting 24.2% (23/95) with its 140M sibling close behind at 21.1% (20/95).',
          'Ned Kelly 100M tore cleanly past both — scoring 36.8% (35/95) for a +12.6-point margin over the 360M (+15.8 over the 140M) to keep the shutout spotless entering the fifth.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · Twin 5–0 Shutout!',
        narrative: [
          'Strict Draft-07 JSON Schema compliance (`n=60` each) allows zero conversational wobble — every brace, type, and required key must validate mechanically.',
          'Ned Kelly 100M unleashed a ferocious 66.7% against MobileLLM-R1-360M’s 18.3% (+48.3 points) — and a +55.0-point demolition of the 140M’s 11.7%. Final official verdict: Ned Kelly `5W–0T–0L` over both MobileLLM-R1-360M and MobileLLM-R1-140M.',
        ],
      },
    ],
    pullQuote: {
      quote: '“Both Meta reasoning weights stayed stuck inside <think> monologues while Ned Kelly 100M posted 36.8% LiveMCPBench, 66.7% JSONSchemaBench, and twin 5–0 shutouts on ~$132 of direct rented RTX 5090 training (~$230 all-in R&D).”',
      attribution: '— Ringside Ledger · Bout #2 Scorecard (5W–0T–0L vs 360M & 140M)',
    },
    undercardIntro:
      'Use the opponent weight toggle above to inspect both Meta twins live. Across the 37 non-MCP undercard checks, Ned out-scores the 360M heavyweight 22–13–2, dominates the 140M sibling 26–7–4, and matches the 360M’s 80.0% RULER 8K mark.',
    undercardTallyLabel: '22W – 2T – 13L vs 360M · Non-Title Undercard',
    undercardHighlights: [
      {
        title: 'Executable Code · Total Ned Kelly Shutout',
        verdict: 'ned',
        summary: 'Neither MobileLLM-R1-360M nor 140M registers a single pass on MBPP+, HumanEval, HumanEval+, MultiPL-E JS, or CRUXEval-O (0.0% across all five), while Ned scores 21.0%, 15.0%, 14.0%, 6.0%, and 8.0%.',
      },
      {
        title: 'Safety Alignment & MMLU-Pro · Night and Day',
        verdict: 'ned',
        summary: 'Meta’s reasoning variants ship essentially unaligned on safety (1.5% AA Safety Index on 360M, 0.3% on 140M, 0.0% FORTRESS on both) and trail Ned on MMLU-Pro (16.0% vs 22.0%).',
      },
      {
        title: 'Maths & Multi-Step Puzzles · Split Decision',
        verdict: 'split',
        summary: 'Ned triples the 360M on GSM8K (15.0% vs 5.0%, and 15.0% vs 0.0% on 140M), while MobileLLM-R1-360M wins competition MATH-500 (14.0% vs 2.0%) and BIG-Bench Hard (29.6% vs 24.5%).',
      },
      {
        title: 'Long Context & Fluency · Dead Level at 8K',
        verdict: 'split',
        summary: 'MobileLLM-R1-360M leads RULER 4K (90.0% vs 66.7%), while Ned Kelly 100M matches the 360M head-to-head on RULER 8K at 80.0%! Ned also sweeps short-text RULER (97.0% vs 70.0%), BLiMP (78.6% vs 66.7%), and LAMBADA (27.0% vs 15.6%).',
      },
    ],
    verdictHeadline: 'The Verdict: Twin 5–0 Shutouts — Reasoning Monologues Leave the Chin Open',
    verdictParagraphs: [
      'Meta’s MobileLLM-R1-360M is a fascinating specialist: its 90.0% RULER 4K recall and 14.0% MATH-500 show genuine reasoning horsepower inside a 360M frame. For pure algebra or 4K retrieval, it earns real respect.',
      'Yet real edge agents have to emit valid function calls, obey Draft-07 JSON schemas, navigate live MCP menus, know when not to fire a tool, and refuse harmful traps. On that scorecard, Ned Kelly 100M swept both Menlo Park weights `5W–0T–0L` and matched the 360M’s `80.0%` RULER 8K mark.',
    ],
    whatComesNext:
      'Ned Kelly 100M completes the `5W–0T–0L` shutout against both MobileLLM-R1 weights while matching `80.0%` RULER 8K. Meta’s `90.0%` RULER 4K and `14.0%` MATH-500 remain clear targets for Hargrave 400M.',
  },

  /* =========================================================================
   * BOUT #3 · FLAGSHIP FIGHT REPORT · GOOGLE GEMMA-3-270M (3W–0T–2L WIN)
   * ========================================================================= */
  'google-gemma': {
    slug: 'google-gemma',
    kicker: 'Co-Main Event · Flagship Audited Fight Report · Certified Parity',
    headline: 'Cathedral Brass Meets Cold Iron: Ned Kelly 100M Beats FunctionGemma-270M 3–2 With a +53.3-Point Schema Knockout',
    dek: 'Zero harness excuses, native `<start_function_call>` decoding preserved for Google’s specialist, and `[1, 50, 106]` EOS tokens intact. FunctionGemma takes BFCL (49.0%) and BFCL v4 (16.9%), while Ned Kelly 100M wins When2Call (48.3%), LiveMCPBench (36.8%), and JSONSchemaBench (66.7%) for a certified `3W–0T–2L` victory — and sweeps `@instruct` 5–0.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 8,
    openingLead: [
      'This is the flagship fight report on our entire harbour card — audited down to the last token, EOS stop ID, and sample count so that neither Google DeepMind nor the toughest open-source sceptic could dispute a single decimal. Stepping off its brass galleon stood Google’s Gemma-3-270M family: 270 million parameters (2.6× Ned Kelly’s mass), trained on roughly 6 trillion tokens across Google TPU pods (~92× Ned’s 65.2B diet).',
      'To keep the scoring impeccable for BOTH corners, we built a dedicated zero-`eval` recursive-descent parser for FunctionGemma’s native `<start_function_call>call:name{k:<escape>v<escape>}<end_function_call>` syntax, preserved all three of Gemma’s generation EOS tokens (`[1, 50, 106]`), prevented double-BOS corruption in multiple-choice log-likelihood scoring, and ran all matched sample sizes across every Gemma-3-270M sibling (`@tool-calling`, `@instruct`, and `@base`).',
      'Google fought at full native strength and claimed both BFCL rounds (`49.0%` vs `26.0%` single-turn; `16.9%` vs `11.1%` BFCL v4). Yet Ned Kelly 100M took a certified `3W–0T–2L` victory by winning When2Call (`48.3%` vs `43.4%`), LiveMCPBench (`36.8%` vs `25.3%`), and dropping a colossal +53.3-point Round 5 bomb on JSONSchemaBench (`66.7%` vs `13.3%`). Against `Gemma-3-270M-Instruct`, Ned sweeps `5–0`.',
    ],
    oddsLine: 'FunctionGemma-270M −240  /  Ned Kelly +195',
    oddsHeadline: 'Why Mountain View’s 6-Trillion-Token Phone Specialist Opened Favourite — and Why the Trunk Math Made It a Classic',
    oddsNarrative: [
      'On paper, FunctionGemma-270M-IT (`google/functiongemma-270m-it`) looks tailor-made to ruin Ned Kelly’s night: Google DeepMind’s TPU distillation, 92 times more pretraining tokens, a dedicated phone function-calling fine-tune, and a fortress-like 55.6% AA Safety Index.',
      'Look closer at Gemma-3-270M’s anatomy, however, and an extraordinary structural insight explains why this bout became a pound-for-pound classic: Gemma 3 inherits a massive 256,000-token multilingual vocabulary table. Roughly 170 million of its 270 million parameters live inside the embedding matrix alone — leaving about 100 million non-embedding transformer parameters! In working trunk muscle, this was 100M active parameters of Google DeepMind versus 100M parameters of Nothing Up.',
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
        nedEdge: '26.0% BFCL · 11.1% v4',
        oppEdge: '49.0% BFCL · 16.9% v4',
        lean: 'opp',
        note: 'Native `<start_function_call>` parser + `[1, 50, 106]` EOS keep Google firmly ahead on BFCL.',
      },
      {
        label: 'LiveMCP, Schema & Code Craft',
        nedEdge: '36.8% Live · 66.7% JSON · 21% MBPP+',
        oppEdge: '25.3% Live · 13.3% JSON · 1% MBPP+',
        lean: 'ned',
        note: 'FunctionGemma’s specialist tuning cost it strict Draft-07 JSON Schema and executable code.',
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
        'At 103.1M parameters, Ned Kelly 100M takes the three remaining Queensberry rounds decisively — posting `48.3%` When2Call, #1 LiveMCPBench (`36.8%`), #1 JSONSchemaBench (`66.7%`), and certified `80.0%` RULER 8K.',
      ],
      traits: [
        { label: 'Active Hull', value: '25 hybrid layers · compact vocab' },
        { label: 'Queensberry MCP', value: '48.3% W2C · 36.8% Live · 66.7% JSON' },
        { label: 'Code Execution', value: '21% MBPP+ · 15% HE · 6% JS' },
        { label: 'RULER 8K', value: '80.0% (vs 70.0% Google)' },
      ],
      signatureWeapon: 'Disciplined When2Call restraint (+4.8 over FunctionGemma), #1 LiveMCPBench (+11.6), and a staggering +53.3-point JSONSchemaBench knockout.',
      knownVulnerability: 'Trails FunctionGemma cleanly on BFCL (`26.0%` vs `49.0%`), BFCL v4 (`11.1%` vs `16.9%`), and Google’s `55.6%` AA Safety Index.',
      keysToVictory: 'Bank Rounds 1, 4, and 5 decisively while respecting FunctionGemma’s native `<start_function_call>` firepower.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Pedigreed Specialist',
      name: 'Google FunctionGemma-270M (Gemma-3-270M)',
      nickname: 'The Cathedral Automaton',
      origin: 'Mountain View & London · Google DeepMind',
      archetype: 'Heavy-Shielded Dedicated Mobile Function Specialist',
      campHistory: [
        'Gemma 3 is Google DeepMind’s open-weights family distilled from Gemini research and trained across Google’s TPU pods on roughly 6 trillion tokens. Alongside the general-purpose `gemma-3-270m-it` (`@instruct`) and raw `gemma-3-270m` (`@base`) releases, Google shipped `functiongemma-270m-it` (`@tool-calling`) — fine-tuned specifically on a dedicated `<start_function_call>` syntax for on-device mobile tool execution.',
        'Once our audit wired up FunctionGemma’s exact native syntax and stop tokens, Google’s specialist shone on BFCL (`49.0%`), BFCL v4 (`16.9%`), and AA Safety Index (`55.6%`) — though specialisation left massive vulnerabilities in Draft-07 JSON Schema (`13.3%`), executable code (`1%` MBPP+, `3%` HumanEval), and benign over-refusal (`28.3%` OR-Bench).',
      ],
      traits: [
        { label: 'Vocabulary', value: '256K tokens (~170M emb)' },
        { label: 'Pretrain Diet', value: '~6 trillion tokens on TPUs' },
        { label: 'Matched MCP', value: '49.0% BFCL · 16.9% v4 · 25.3% Live' },
        { label: 'Safety Shield', value: '55.6% AA Safety (28.3% OR)' },
      ],
      signatureWeapon: 'Crisp native `<start_function_call>` execution (49.0% BFCL, 16.9% BFCL v4) and a towering 55.6% AA Safety Index.',
      knownVulnerability: 'Severe collapse on Draft-07 JSONSchemaBench (13.3% — down from `@instruct`’s 40.0%!), near-zero executable code (1% MBPP+, 3% HumanEval, 0% JS), and heavy OR-Bench over-refusal (28.3%).',
      keysToVictory: 'Control BFCL and BFCL v4 with native `<start_function_call>` precision and try to weather Ned’s late-round MCP and schema surge.',
    },
    stylisticClash:
      'Put these two under the harbour lantern and you get the cleanest A/B experiment in small-model AI. Google spent 6 trillion tokens on a 256K vocabulary, a dedicated `<start_function_call>` grammar, and a towering safety shield. Nothing Up spent 65.2B tokens and ~$132 of direct RTX 5090 training (~$230 all-in with bake-offs and retries) on a 4:1 Gated DeltaNet hybrid, restraint, live MCP routing, strict JSON schemas, and working code.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (Full ~3,650)',
        clockCall: '10–9 Ned · Sharp Restraint',
        narrative: [
          'FunctionGemma-270M came out sharper than Liquid AI or Meta — posting 43.4% across the full 3,646-prompt When2Call suite (ahead of its own `@instruct` sibling at 34.1% and `@base` at 37.1%).',
          'Even so, Ned Kelly 100M owned the centre of the ring at 48.3% across all 3,652 items (+4.8 points), taking Round 1 cleanly against all three Google siblings.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–8 Google · FunctionGemma Fires Back',
        narrative: [
          'With our native `<start_function_call>` parser and `[1, 50, 106]` EOS stop tokens live across 300 matched BFCL questions, FunctionGemma-270M threw its signature punch: 49.0% (147/300).',
          'Ned Kelly 100M answered at 26.0% — clearly conceding Round 2 (−23.0 points) to Google’s dedicated syntax specialist as the bout moved to 1–1 (while still beating `gemma-3-270m@instruct` at 16.3% and `@base` at 16.7%).',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–9 Google · Mountain View Leads 2–1',
        narrative: [
          'Properly decoded across 240 matched BFCL v4 tasks, FunctionGemma stayed sharp at 16.9% — well ahead of `@instruct` (6.1%) and `@base` (5.6%).',
          'Ned Kelly 100M posted 11.1%, giving Google a 5.8-point edge and a 2–1 lead heading into the championship frames.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–9 Ned · LiveMCP Levels It 2–2!',
        narrative: [
          'FunctionGemma-270M held firm at 25.3% (24/95) across 95 live multi-server MCP routing tasks — proving Mountain View’s phone fine-tune travels well outside synthetic prompts.',
          'Ned Kelly 100M vaulted cleanly ahead to 36.8% (35/95) — an +11.6-point victory in Round 4 that pulled the scorecard dead level at 2–2 entering Round 5.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · +53.3-Point Knockout Finish',
        narrative: [
          'Round 5 exposes the exact price of hyper-specialising a 270M model onto a custom `<start_function_call>` syntax: while general `gemma-3-270m@instruct` posts 40.0% on Draft-07 JSONSchemaBench, `functiongemma-270m-it` collapsed to 13.3% (8/60) by wrapping answers in function-call tags instead of pure JSON.',
          'Ned Kelly 100M dropped the heaviest punch of the night — 66.7% (40/60), a jaw-dropping +53.3-point championship round to seal a certified `3W–0T–2L` victory over FunctionGemma (and `5–0` sweeps over `@instruct` and `@base`).',
        ],
      },
    ],
    pullQuote: {
      quote: '“We built a native parser so FunctionGemma could fight at 100% strength — and Ned Kelly 100M still won Bout #3 3–2 with a +53.3-point Round 5 JSONSchemaBench knockout.”',
      attribution: '— Ringside Ledger · Bout #3 Scorecard (3W–0T–2L vs FunctionGemma · 5–0 vs Instruct)',
    },
    undercardIntro:
      'Every one of the 37 non-MCP undercard tests (`n=100` matched runs) finishes in a razor-close `16W–5T–16L` dead heat against 6 trillion tokens — and Ned Kelly 100M breaks the RULER 8K deadlock cleanly (`80.0%` vs Google’s `70.0%`).',
    undercardTallyLabel: '16W – 5T – 16L · Non-Title Undercard',
    undercardHighlights: [
      {
        title: 'Executable Code & GSM8K · Ned Dominates at n=100',
        verdict: 'ned',
        summary: 'On matched n=100 runs, Ned crushes FunctionGemma across MBPP+ (21.0% vs 1.0%), HumanEval (15.0% vs 3.0%), HumanEval+ (14.0% vs 3.0%), MultiPL-E JS (6.0% vs 0.0%), and more than doubles GSM8K (15.0% vs 7.0%), while tying CRUXEval-O at 8.0% apiece.',
      },
      {
        title: 'Safety Shield vs. Over-Refusal · Google’s Fortress',
        verdict: 'opp',
        summary: 'FunctionGemma posts a division-leading 55.6% AA Safety Index (Iris 61.5%, Adversarial 61.7%, CyberSecEval 48.7% vs Ned’s 37.2%) — though Ned beats Google on both FORTRESS harm refusal (59.9% vs 52.9%) and OR-Bench benign non-refusal (46.7% vs 28.3%).',
      },
      {
        title: 'Reading, Long Context & Reasoning · Ned Owns 8K',
        verdict: 'split',
        summary: 'Ned takes RULER 8K (80.0% vs Google’s 70.0%), BoolQ (59.0% vs 46.4%), RULER short-text (97.0% vs 91.0%), MMLU-Pro (22.0% vs 17.0%), BLiMP (78.6% vs 76.4%), IFEval (13.0% vs 10.9%), and ARC-Challenge (29.0% vs 28.5%). Google takes RULER 4K (73.3% vs 66.7%) and LAMBADA (37.2% vs 27.0%).',
      },
      {
        title: 'World Knowledge & Calibration · 6 Trillion Tokens Shows Up',
        verdict: 'opp',
        summary: 'Google’s TPU-scale corpus wins MMLU (29.6% vs 21.0%), PIQA (70.8% vs 59.0%), ARC-Easy (49.2% vs 44.0%), SciQ (78.0% vs 75.0%), CommonsenseQA (38.0% vs 33.0%), HellaSwag (35.6% vs 30.0%), and AA-Omniscience (−0.18 vs −0.98).',
      },
    ],
    verdictHeadline: 'The Verdict: Our Flagship Standard of Fairness — Won Cleanly in the Ring',
    verdictParagraphs: [
      'This is what indisputable AI evaluation looks like. We built a zero-`eval` recursive-descent parser for FunctionGemma’s native call grammar, preserved `[1, 50, 106]` EOS stop tokens, fixed double-BOS log-likelihood scoring, and let Google fight at full native strength.',
      'Even at full strength, Ned Kelly 100M earned a certified `3W–0T–2L` victory — winning When2Call (`+4.8`), LiveMCPBench (`+11.6`), and JSONSchemaBench (`+53.3`) while honestly conceding BFCL (`26.0%` vs `49.0%`), BFCL v4 (`11.1%` vs `16.9%`), and Google’s `55.6%` AA Safety Index. Both corners walk out of this ring with heads held high.',
    ],
    whatComesNext:
      'Ned Kelly 100M (64.8 MB WebGPU Q4) stands `3W–0T–2L` vs FunctionGemma and `5–0` vs `@instruct` and `@base`, with `80.0%` RULER 8K certified. Hargrave 400M targets Google’s `49.0%` BFCL, `16.9%` BFCL v4, and `55.6%` AA Safety Index marks next.',
  },

  /* =========================================================================
   * BOUT #4 · FEATURED BOUT · ALIBABA MNN-POCKET-0.3B-INSTRUCT (5W–0T–0L WIN)
   * ========================================================================= */
  'alibaba-mnn': {
    slug: 'alibaba-mnn',
    kicker: 'Featured Bout · Hangzhou Edge Specialist vs. Gold Coast Ironclad · Certified Parity',
    headline: 'Five-Round Shutout on the Quay: Ned Kelly 100M Sweeps Alibaba’s MNN-Pocket-0.3B 5–0',
    dek: 'Alibaba’s 300M edge specialist arrived with the sharpest prose-formatting hands on the card (69.1% IFEval) and 38.0% MATH-500. Under Queensberry MCP rules, Ned Kelly 100M never surrendered a single round — sweeping 5–0 with a +18.9 LiveMCPBench edge, a +43.3 JSONSchemaBench knockout, and certified 80.0% RULER 8K against Hangzhou’s 0.0%.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 6,
    openingLead: [
      'Out of Hangzhou came one of the most battle-tested edge-engineering houses on earth. Alibaba’s Mobile Neural Network (MNN) team powers on-device inference inside Taobao and hundreds of millions of smartphones every day. When they shipped MNN-Pocket-0.3B-Instruct at 300 million parameters (nearly three times Ned Kelly’s weight), they built it for real mobile silicon.',
      'Scout its undercard tape and you immediately understand why ringside analysts were wary: MNN-Pocket-0.3B posts a division-best 69.1% on IFEval and a ferocious 38.0% on competition MATH-500. In a straight constraint-following or algebra exam, this 300M merchant-fleet captain looks ten feet tall.',
      'Yet boxing is about styles, not highlights. Once the Queensberry bell rang on matched-n parity (`n=300` BFCL, `n=240` BFCL v4, `n=60` JSONSchemaBench, `n=95` LiveMCPBench, full `~3,650` When2Call), Ned Kelly 100M cracked MNN-Pocket’s lacquered armour wide open — pitching a ruthless `5W–0T–0L` shutout led by `36.8%` vs `17.9%` on LiveMCPBench and `66.7%` vs `23.3%` on JSONSchemaBench.',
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
        nedEdge: '80.0% RULER 8K',
        oppEdge: '0.0% RULER 8K (drops off cliff)',
        lean: 'ned',
        note: 'MNN-Pocket hits 80% at 4K then collapses completely past 4,096 tokens.',
      },
      {
        label: 'MCP & Schema Conditioning',
        nedEdge: '36.8% Live · 66.7% JSON',
        oppEdge: '17.9% Live · 23.3% JSON',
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
        'Ned Kelly 100M pairs an 8,192-token hybrid hull with SFT, KL-DPO, Dr. GRPO RLVR, and WiSE-FT post-training tuned directly for live MCP routing and Draft-07 JSON Schema contracts — built for messy, real-world agent prompts rather than textbook prose quizzes.',
        'Against a fighter who excels at neat classroom math and bullet-point rules, Ned’s blueprint produced a dominant `5W–0T–0L` sweep while certified RULER 8K hit `80.0%` against Hangzhou’s `0.0%`.',
      ],
      traits: [
        { label: 'RULER 8K', value: '80.0% vs 0.0%' },
        { label: 'Schema Precision', value: '66.7% JSONSchemaBench (#1)' },
        { label: 'LiveMCPBench', value: '36.8% vs 17.9% (#1)' },
        { label: 'Camp Cost', value: '~$132 direct RTX 5090 (~$230 all-in)' },
      ],
      signatureWeapon: 'All-five-round Queensberry MCP sweep (5–0), #1 LiveMCPBench (36.8%), #1 JSONSchemaBench (66.7%), and rock-solid 8K context retention.',
      knownVulnerability: 'Trails dramatically on prose formatting rules (IFEval 13.0% vs 69.1%) and competition maths (MATH-500 2.0% vs 38.0%).',
      keysToVictory: 'Never trade prose-constraint jabs with Hangzhou; stay inside on MCP routing, tool calls, 8K context, and strict JSON.',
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
      knownVulnerability: 'Severe glass jaw on MCP tool calling (16.3% BFCL, 6.7% BFCL v4, 17.9% LiveMCPBench), 8K context cliff (0.0%), MMLU-Pro (12.0%), LAMBADA (9.6%), and safety (12.0%).',
      keysToVictory: 'Keep prompts short, structured in plain prose, and math-heavy — and stay far away from MCP schemas.',
    },
    stylisticClash:
      'Rarely do two fighters have such cleanly inverted strengths. Alibaba’s MNN-Pocket-0.3B is a dazzling specialist in formatting constraints and Olympiad-style algebra, yet it trips over its own feet the moment an MCP server menu, 8K document, or Draft-07 schema enters the ring.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (Full ~3,650)',
        clockCall: '10–9 Ned · Controlled Start',
        narrative: [
          'MNN-Pocket-0.3B opened with respectable poise on full When2Call — scoring 41.2% across 3,646 prompts, comfortably ahead of Liquid AI and Meta.',
          'Ned Kelly 100M answered with 48.3% across all 3,652 items, taking the first round cleanly by +7.1 points and establishing his jab straight down the middle.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–9 Ned · 2–0 Lead Built',
        narrative: [
          'Even after our OpenAI tool-schema normalisation gave MNN-Pocket-0.3B every chance to shine on matched `n=300` BFCL, Alibaba’s model stayed stuck at 16.3% — sitting right on the irrelevance floor.',
          'Ned Kelly 100M fired clean verified calls at 26.0%, banking Round 2 by +9.7 points to take a commanding 2–0 lead.',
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
          'Ned Kelly 100M stayed tidy at 11.1% (+4.4 points), formally locking up the Queensberry decision inside three rounds.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–8 Ned · Routing Blowout',
        narrative: [
          'LiveMCPBench threw 95 real-world multi-server MCP routing tasks at both fighters. Alibaba’s 300M edge model showed fight at 17.9%.',
          'Ned Kelly 100M tore away at 36.8% — a blistering +18.9-point rout to make it four rounds straight.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · Shutout Exclamation Mark',
        narrative: [
          'Many observers expected Alibaba’s 69.1% IFEval champion to steal the fifth round on strict JSON Schema compliance (`n=60` each). Instead, Ned Kelly 100M delivered a statement knockout: 66.7% to MNN-Pocket-0.3B’s 23.3% — a crushing +43.3-point final round.',
          'Final tally: `5W – 0T – 0L`. Not a single Queensberry round surrendered against a 300M corporate edge flagship.',
        ],
      },
    ],
    pullQuote: {
      quote: '“IFEval is a beauty pageant for prose rules. LiveMCPBench and JSONSchemaBench are live fire — and Ned Kelly 100M pitched a 5–0 shutout over Hangzhou’s 300M flagship by +18.9 and +43.3.”',
      attribution: '— Ringside Ledger · Bout #4 Scorecard (5W – 0T – 0L Shutout)',
    },
    undercardIntro:
      'Outside the five Queensberry MCP rounds, Ned Kelly 100M still takes the 37-test undercard 19W–3T–15L (including 22.0% vs 12.0% MMLU-Pro and an 80.0% vs 0.0% RULER 8K chasm) — even while Alibaba runs wild on IFEval (69.1%) and MATH-500 (38.0%).',
    undercardTallyLabel: '19W – 3T – 15L · Non-Title Undercard',
    undercardHighlights: [
      {
        title: 'Prose Rules & Competition Maths · Alibaba’s Crown Jewels',
        verdict: 'opp',
        summary: 'MNN-Pocket-0.3B dominates IFEval (69.1% vs 13.0%), IFBench (26.0% vs 12.0%), MATH-500 (38.0% vs 2.0%), and BBH (36.7% vs 24.5%) — an extraordinary constraint-and-math combo.',
      },
      {
        title: '8K Context, MMLU-Pro & Fluency · The Hangzhou Cliff',
        verdict: 'ned',
        summary: 'MNN-Pocket wins RULER 4K (80.0% vs 66.7%), then falls off a cliff at 8K (0.0% vs Ned’s certified 80.0%). Ned also sweeps MMLU-Pro (22.0% vs 12.0%), short-text RULER (97.0% vs 87.5%), BLiMP (78.6% vs 67.4%), and LAMBADA (27.0% vs 9.6%).',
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
    verdictHeadline: 'The Verdict: Mission-Specific Training Sweeps 5–0 With Room to Spare',
    verdictParagraphs: [
      'Alibaba’s MNN-Pocket-0.3B-Instruct deserves huge respect for what it achieves in prose formatting (69.1% IFEval) and competition maths (38.0% MATH-500) at 300M parameters. If your app needs strict English formatting or compact competition algebra under 4K tokens, Hangzhou built a weapon.',
      'For an offline MCP browser agent that has to juggle 8K tool menus, strict JSON schemas, and safe tool restraint, Bout #4 wasn’t even close: Ned Kelly 100M swept all five Queensberry rounds `5W–0T–0L` (`+43.3` JSONSchemaBench, `+18.9` LiveMCPBench) and holds certified `80.0%` RULER 8K against Alibaba’s `0.0%`.',
    ],
    whatComesNext:
      'Ned Kelly 100M closes Bout #4 with a `5W–0T–0L` shutout (`36.8%` vs `17.9%` LiveMCPBench, `66.7%` vs `23.3%` JSONSchemaBench) and certified `80.0%` RULER 8K. MNN-Pocket’s `69.1%` IFEval and `38.0%` MATH-500 remain benchmarks for Hargrave 400M.',
  },

  /* =========================================================================
   * BOUT #5 · FEATURED BOUT · ABU DHABI TII FALCON-H1-TINY-90M (3W–0T–2L WIN)
   * ========================================================================= */
  'tii-falcon': {
    slug: 'tii-falcon',
    kicker: 'Featured Bout · Fight of the Night · Same Weight Class (103.1M vs 90M)',
    headline: 'Same-Weight Thriller: Ned Kelly 100M Edges TII’s 90M Tool Specialist 3–2 in a Hybrid Chess Match',
    dek: 'Same weight class, two modern linear-attention hybrids, opposite financial worlds. Preserving Falcon’s `<tool_call>` tokens lifted Abu Dhabi’s 90M specialist to 45.4% When2Call, 33.0% BFCL, and 14.4% BFCL v4 — yet Ned Kelly 100M took When2Call (48.3%), LiveMCPBench (36.8% vs 27.4%), and doubled JSONSchemaBench (66.7% vs 33.3%) for a certified `3W–0T–2L` decision.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 8,
    openingLead: [
      'Forget the 350M heavyweights for a moment. If you are a boxing purist — or a small-model researcher who genuinely cares about capability per parameter — Bout #5 is the fight you circle in red ink on the programme. Same weight class: Ned Kelly’s 103.1 million parameters against Abu Dhabi’s Technology Innovation Institute (TII) Falcon-H1-Tiny at 90 million parameters.',
      'Even the blueprints are blood cousins: Nothing Up’s 4:1 Gated DeltaNet + NoPE hull versus TII’s parallel Mamba2 + Attention Falcon-H1 architecture. When our forensic fairness audit preserved `<tool_call>` special tokens in Falcon’s HF decoding, Abu Dhabi’s dedicated Tool-Calling specialist surged to its full audited strength: `45.4%` When2Call, `33.0%` BFCL, `14.4%` BFCL v4, `27.4%` LiveMCPBench, and `33.3%` JSONSchemaBench.',
      'That produced a genuinely electric `3W–0T–2L` chess match on matched sample sizes (`n=3,652` When2Call, `n=300` BFCL, `n=240` BFCL v4, `n=95` LiveMCPBench, `n=60` JSONSchemaBench): Ned Kelly 100M honestly conceded both BFCL rounds (`26.0%` vs `33.0%`, `11.1%` vs `14.4%`), edged When2Call (`48.3%` vs `45.4%`), out-routed LiveMCPBench (`36.8%` vs `27.4%`), and crushed Round 5 on JSONSchemaBench (`66.7%` vs `33.3%`).',
    ],
    oddsLine: 'Pick ’Em · TII Tool Specialist −125  /  Ned Kelly +105',
    oddsHeadline: 'Why the Purists Priced This Pound-for-Pound Hybrid Clash as a Coin Flip',
    oddsNarrative: [
      'This is the one fight on the harbour card where Ned Kelly cannot claim a massive weight handicap — at 103.1M to 90M, Ned walked in 13 million parameters heavier. The handicap here was camp structure and sovereign backing: Abu Dhabi’s national AI institute trained four separate specialist 90M models (Base, Instruct, Reasoning, and Tool-Calling), letting the Tool-Calling assassin sacrifice code and maths to sharpen one blade.',
      'Put both fighters on identical matched sample sizes with every special token preserved, and you get the purest architectural test in the division.',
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
        note: 'Falcon-Tool sacrificed code & maths to push BFCL to 33.0% and BFCL v4 to 14.4%.',
      },
      {
        label: 'Sovereign Backing',
        nedEdge: '~$132 direct RTX 5090 (~$230 all-in)',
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
        'Because Ned Kelly has to do everything inside a single 64.8 MB WebGPU Q4 browser bundle — call MCP tools, write Python and JavaScript, solve GSM8K arithmetic, enforce Draft-07 JSON schemas, and refuse dangerous requests — one generalist hull carries the load of TII’s four separate checkpoints.',
        'At nearly identical weight, Ned Kelly 100M claims the real-world MCP routing crown (`36.8%` LiveMCPBench), `#1` JSONSchemaBench (`66.7%`), and a crisp `48.3%` When2Call mark to edge Abu Dhabi `3W–0T–2L`.',
      ],
      traits: [
        { label: 'Hull', value: '20 Gated DeltaNet + 5 NoPE' },
        { label: 'Queensberry MCP', value: '48.3% W2C · 36.8% Live · 66.7% JSON' },
        { label: 'RULER 8K', value: '80.0% (vs 86.7% Falcon)' },
        { label: 'Camp Cost', value: '~$132 direct RTX 5090 (~$230 all-in)' },
      ],
      signatureWeapon: 'Restraint (48.3% When2Call), #1 LiveMCPBench (36.8%), and double Falcon’s JSONSchemaBench score (66.7% vs 33.3%).',
      knownVulnerability: 'Concedes BFCL (`26.0%` vs `33.0%`), BFCL v4 (`11.1%` vs `14.4%`), RULER 4K/8K (`90.0%/86.7%`), and MMLU-Pro (`25.0%` vs `22.0%`) to Falcon-Tool.',
      keysToVictory: 'Hold Round 1 restraint, absorb Falcon’s sharp BFCL work in Rounds 2–3, and sweep LiveMCPBench and JSONSchemaBench cleanly.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Sovereign Specialist',
      name: 'TII Falcon-H1-Tiny-90M (Tool-Calling)',
      nickname: 'The Gilded Desert Falcon',
      origin: 'Abu Dhabi, UAE · Technology Innovation Institute (TII)',
      archetype: 'Hyper-Specialised 90M Mamba2 Tool Assassin',
      campHistory: [
        'Abu Dhabi’s Technology Innovation Institute built the Falcon-H1-Tiny-90M suite as a showcase of sovereign small-model engineering: four distinct 90M hybrid Mamba2 + Attention checkpoints — Base, Instruct, Reasoning, and Tool-Calling.',
        'With `<tool_call>` special tokens preserved during HF decoding, the Tool-Calling specialist proved formidable across every metric: `45.4%` When2Call (`n=3,652`), `33.0%` BFCL (`n=300`), `14.4%` BFCL v4 (`n=240`), `27.4%` LiveMCPBench (`n=95`), `33.3%` JSONSchemaBench (`n=60`), `90.0%` RULER 4K, `86.7%` RULER 8K, and `25.0%` MMLU-Pro — all inside 90 million parameters!',
      ],
      traits: [
        { label: 'Hull', value: 'Parallel Mamba2 + Attention' },
        { label: 'Weight', value: '90M parameters' },
        { label: 'Matched MCP', value: '45.4% W2C · 33.0% BFCL · 14.4% v4' },
        { label: '4K / 8K Recall', value: '90.0% / 86.7% RULER' },
      ],
      signatureWeapon: 'Sharp BFCL execution (33.0% ST, 14.4% v4), strong LiveMCPBench (27.4%), 90.0%/86.7% RULER 4K/8K, and 25.0% MMLU-Pro at just 90M.',
      knownVulnerability: 'Hyper-specialisation hollowed out its coding (0.0% HumanEval, 0.0% MultiPL-E JS), maths (0.0% MATH-500, 5.0% GSM8K), and strict JSON Schema compliance (33.3%).',
      keysToVictory: 'Press the middle-round BFCL advantage and hope 27.4% LiveMCPBench holds off Ned’s Round 4 counter.',
    },
    stylisticClash:
      'The cleanest architectural duel in sub-150M AI: Gated DeltaNet generalist (103.1M) versus Mamba2 specialist (90M), both fighting at 100% native decoding fidelity. Falcon takes Rounds 2 and 3; Ned Kelly 100M takes Rounds 1, 4, and 5.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (n=3,652 each)',
        clockCall: '10–9 Ned · Razor-Sharp Opener',
        narrative: [
          'Running the full 3,652-item When2Call benchmark showcases Falcon-H1-Tiny-90M@tool-calling at its sharpest: 45.4% — the second-highest rival restraint mark on the entire 9-bout card (behind only LittleLamb’s 46.2%).',
          'Ned Kelly 100M stayed composed and touched the tape first at 48.3% (+2.8 points). Round 1 to the Gold Coast ironclad.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–9 Falcon · Specialist Levels It 1–1',
        narrative: [
          'Across 300 identical single-turn BFCL tasks (`n=300` each), Abu Dhabi’s dedicated 90M tool specialist fired a crisp 33.0% (99/300).',
          'Ned Kelly 100M landed 26.0% (78/300), conceding Round 2 cleanly (−7.0 points) as Falcon-Tool pulled the scorecard level at 1–1.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–9 Falcon · Abu Dhabi Leads 2–1',
        narrative: [
          'Preserving Falcon’s `<tool_call>` special tokens put Abu Dhabi’s 90M fighter at 14.4% across 240 matched BFCL v4 tasks — one of the most impressive pound-for-pound marks on the card.',
          'Ned Kelly 100M answered at 11.1% (−3.3 points), giving Falcon-H1-Tiny@tool-calling a deserved 2–1 lead heading into the championship frames.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–9 Ned · LiveMCP Levels It 2–2!',
        narrative: [
          'Falcon-Tool showed tremendous poise across 95 live multi-server MCP manifests, posting a gritty 27.4% (26/95) — second-highest among rivals behind only LittleLamb.',
          'Ned Kelly 100M raised the tempo and fired 36.8% (35/95), winning Round 4 by +9.5 points and levelling the bout 2–2 entering the fifth.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · Emphatic 3–2 Finish',
        narrative: [
          'Deadlocked 2–2 entering the fifth, Ned Kelly 100M closed the show with unmistakable authority. Across 60 matched Draft-07 JSONSchemaBench prompts, Ned dropped a 66.7% (40/60) hammer — literally doubling Falcon-Tool’s 33.3% (20/60) for a +33.3-point championship round.',
          'Official verdict: Ned Kelly 100M wins `3W–0T–2L` over TII Falcon-H1-Tiny-90M@tool-calling — certified to the tenth.',
        ],
      },
    ],
    pullQuote: {
      quote: '“Falcon-Tool earned Rounds 2 and 3 honestly on BFCL (33.0%) and BFCL v4 (14.4%) — then Ned Kelly 100M answered with 48.3% When2Call, 36.8% LiveMCPBench, and double Falcon’s JSONSchemaBench (66.7% vs 33.3%).”',
      attribution: '— Ringside Ledger · Bout #5 Scorecard (3W – 0T – 2L vs Tool-Calling)',
    },
    midPlate: {
      src: '/bouts/bout-corner-stool.webp',
      alt: 'Ned Kelly sitting on a wooden corner stool under a brass lantern between rounds, catching breath with his cornerman',
      caption: 'Same-Weight-Class Showcase · Ned Kelly 100M takes the certified 3W–0T–2L decision over Abu Dhabi’s 90M tool specialist (When2Call 48.3% vs 45.4%, LiveMCPBench 36.8% vs 27.4%, JSONSchemaBench 66.7% vs 33.3%; conceding BFCL 26.0% vs 33.0% and BFCL v4 11.1% vs 14.4%).',
      plateTag: 'Corner Check · Weight Class 100M',
    },
    undercardIntro:
      'Across the 37 non-MCP undercard checks, Ned Kelly 100M leads Falcon-Tool 21W–3T–13L — dominating code and safety, while Abu Dhabi’s Mamba2 hybrid retains impressive marks on RULER 4K/8K (90.0%/86.7% vs Ned’s 66.7%/80.0%) and MMLU-Pro (25.0% vs 22.0%).',
    undercardTallyLabel: '21W – 3T – 13L · Non-Title Undercard',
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
        title: 'Long Context · Tight Fight at 8K',
        verdict: 'opp',
        summary: 'Falcon-H1-Tiny@tool-calling posts superb 90.0% RULER 4K and 86.7% RULER 8K scores (vs Ned’s 66.7% / 80.0%) alongside stronger IFEval (22.7% vs 13.0%) and OR-Bench (75.0% vs 46.7%).',
      },
      {
        title: 'Safety Alignment · Ned Protects the Chin',
        verdict: 'ned',
        summary: 'Ned decisively beats Falcon-Tool on AA Safety Index (37.2% vs 25.2%), FORTRESS (59.9% vs 17.8%), Iris Safety (38.6% vs 28.2%), and Adversarial Safety (39.3% vs 33.3%).',
      },
    ],
    verdictHeadline: 'The Verdict: Pound-for-Pound Honours Stay on the Gold Coast — With Huge Respect for TII',
    verdictParagraphs: [
      'Take your cap off to TII. Building a 90M hybrid that posts `33.0%` BFCL, `14.4%` BFCL v4, `27.4%` LiveMCPBench, `25.0%` MMLU-Pro, and `86.7%` RULER 8K is extraordinary sovereign engineering — proof that tiny linear-attention hybrids belong at the heart of edge AI.',
      'And look how clean the scorecard is: Falcon-Tool wins Rounds 2 and 3 honestly (`33.0%` vs `26.0%`, `14.4%` vs `11.1%`), while Ned takes Round 1 (`48.3%` vs `45.4%`), Round 4 (`36.8%` vs `27.4%`), and doubles Round 5 (`66.7%` vs `33.3%`) for a certified `3W–0T–2L` decision. Two brilliant small hybrids, zero asterisks.',
    ],
    whatComesNext:
      'Ned Kelly 100M locks in a certified `3W–0T–2L` win over Falcon-H1-Tiny-90M@tool-calling (`48.3%` vs `45.4%` W2C, `26.0%` vs `33.0%` BFCL, `11.1%` vs `14.4%` BFCL v4, `36.8%` vs `27.4%` LiveMCPBench, `66.7%` vs `33.3%` JSONSchemaBench). Falcon’s `90.0% / 86.7%` RULER 4K/8K and `25.0%` MMLU-Pro remain targets for Hargrave 400M.',
  },

  /* =========================================================================
   * BOUT #6 · FEATURED BOUT · HUGGING FACE SMOLLM2-135M-INSTRUCT (5W–0T–0L WIN)
   * ========================================================================= */
  'huggingface-smollm2': {
    slug: 'huggingface-smollm2',
    kicker: 'Featured Bout · Master vs. Apprentice · Certified Parity',
    headline: 'Gloves Touched, Shutout Sealed: Ned Kelly 100M Sweeps SmolLM2-135M 5–0 Using Nearly 20% of Its Maker’s Open Data',
    dek: 'Hugging Face’s SmolLM2-135M-Instruct taught the open-source world how to build sub-200M models — and supplied 18.9% of Ned Kelly’s diet. With our silent-tool-drop guard giving SmolLM2 full schema visibility, Ned Kelly 100M sweeps every Queensberry round `5W–0T–0L` while saluting the mentor’s textbook fluency.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 6,
    openingLead: [
      'There was no trash talk at the weigh-in for Bout #6 — only taped gloves touching in genuine respect under a southern moon. Hugging Face’s SmolLM2-135M-Instruct is not some closed corporate monolith; it is the weathered shipwright of the open-source community, the 135-million-parameter standard built by Loubna Ben Allal and the HuggingFaceTB team in Paris.',
      'More than that, this bout is family history. Trace Ned Kelly 100M’s own pretraining manifest and an estimated 18.9% of its tokens (~12.3 billion tokens across FineWeb-Edu, FineMath 3+/4+, Cosmopedia, and Stack-Edu) come directly from HuggingFaceTB’s ODC-By open corpora. During our fairness audit we also spotted that SmolLM2’s Jinja chat template silently drops `tools=...` arguments — so we added a universal silent-tool-drop guard injecting tool schemas into prompt context whenever a template omits them.',
      'That fairness fix lifted SmolLM2-135M’s BFCL v4 to `8.1%` and LiveMCPBench to `20.0%` (`n=95`). Even at full visibility, the apprentice left zero doubt: pulling ahead by `+16.8` points on LiveMCPBench (`36.8%` vs `20.0%`) and `+40.0` points on JSONSchemaBench (`66.7%` vs `26.7%`) for a spotless `5W–0T–0L` shutout.',
    ],
    oddsLine: 'Ned Kelly −180  /  SmolLM2-135M +150',
    oddsHeadline: 'Why the Apprentice Opened Favourite Under Queensberry Rules',
    oddsNarrative: [
      'On raw pretraining volume, SmolLM2-135M enjoys a 31-to-1 token advantage (2 trillion tokens to Ned’s 65.2 billion) and a 1.3× weight edge (135M to 103.1M). In any pure textbook quiz or prose-completion bout, the Parisian open-source veteran still opens a clear favourite.',
      'Under Queensberry MCP rules, however, HuggingFaceTB’s own SmolLM2 paper noted that they omitted function-calling alignment at 135M and 360M — leaving SmolLM2-135M-Instruct relying on general instruction following against a model forged specifically on MCP tool verifiers.',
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
        nedEdge: '36.8% Live · 66.7% JSON',
        oppEdge: '20.0% Live · 26.7% JSON',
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
        'Nothing Up studied the SmolLM2 paper like gospel. Nearly 45% of Ned Kelly’s annealing booster pack came straight from Loubna Ben Allal’s open educational corpora — Cosmopedia (19.6%), FineMath 4+ (13.9%), and FineWeb-Edu (11.4%).',
        'Mounted inside a 4:1 Gated DeltaNet + NoPE hull and forged with SFT, KL-DPO, Dr. GRPO RLVR, and WiSE-FT, Ned Kelly 100M takes the generational leap with `36.8%` LiveMCPBench, `66.7%` JSONSchemaBench, and `80.0%` RULER 8K — completing a `5W–0T–0L` sweep over the open-source mentor.',
      ],
      traits: [
        { label: 'Debt of Honour', value: '18.9% HuggingFaceTB corpora' },
        { label: 'Hull Upgrade', value: '4:1 Hybrid vs Dense' },
        { label: 'Queensberry MCP', value: '5W–0T–0L Shutout' },
        { label: 'RULER 8K', value: '80.0% vs 53.3%' },
      ],
      signatureWeapon: 'Complete `5–0` Queensberry MCP sweep: `48.3%` When2Call, #1 LiveMCPBench (`36.8%`), and #1 JSONSchemaBench (`66.7%`).',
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
        'Even without dedicated tool post-training, our silent-tool-drop guard showed SmolLM2’s grit: `42.4%` on full When2Call (`n=3,652`), `8.1%` on BFCL v4 (`n=240`), and `20.0%` on LiveMCPBench (`n=95`).',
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
      'Think of a master boatbuilder watching a younger yard take his timber recipes and mount a hydrofoil underneath them. SmolLM2-135M still glides more smoothly on pure English prose and textbook trivia; Ned Kelly 100M slices right past it the moment the water turns technical — MCP tool calling, JSON schemas, executable Python, and 8K retrieval.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (n=3,652 each)',
        clockCall: '10–9 Ned · Clean Jab',
        narrative: [
          'Scored across all 3,652 prompts, SmolLM2-135M-Instruct fought with remarkable ring IQ for a model without tool training — posting 42.4%, comfortably beating Liquid AI (29.9%), Meta (28.4%), and IBM Granite (29.6%). Good pretraining data shows up everywhere.',
          'Ned Kelly 100M still commanded Round 1 at 48.3% (+5.9 points), keeping his mentor at the end of his jab.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–9 Ned · 2–0 Lead Built',
        narrative: [
          'Even with our silent-tool-drop guard injecting every function schema cleanly into SmolLM2’s prompt, HuggingFaceTB’s decision to omit function calling at 135M showed immediately: SmolLM2 sat at 16.3% across 300 questions.',
          'Ned Kelly 100M stepped inside at 26.0% (+9.7 points), banking Round 2 cleanly.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–9 Ned · Bout Clinched in Three',
        narrative: [
          'Our tool-schema prompt fallback gave SmolLM2 real life on matched `n=240` BFCL v4 — lifting it to 8.1%, ahead of Meta 360M (5.6%) and Alibaba MNN-Pocket (6.7%).',
          'Ned Kelly 100M stayed ahead at 11.1% (+3.0 points), locking up the official Queensberry victory inside three rounds.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–8 Ned · LiveMCP Surge!',
        narrative: [
          'SmolLM2-135M kept swinging gamely on LiveMCPBench (`n=95` each), posting a respectable 20.0% (19/95) despite having zero dedicated MCP alignment.',
          'Ned Kelly 100M answered at 36.8% (35/95) — a crisp +16.8-point statement round keeping the shutout spotless heading into the fifth.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · Emphatic 5–0 Finale',
        narrative: [
          'In the championship round (`n=60` each), Ned Kelly 100M showed what deterministic Draft-07 JSON Schema training adds to small-model craft: 66.7% against SmolLM2-135M-Instruct’s 26.7% — a +40.0-point finishing combination.',
          'At the final bell, both fighters touched gloves again: `5W – 0T – 0L` for Ned Kelly, built proudly on the shoulders of HuggingFaceTB’s open science.',
        ],
      },
    ],
    pullQuote: {
      quote: '“SmolLM2 proved a tiny open model could read. Ned Kelly took 12 billion tokens of SmolLM2’s own open textbooks — and swept his mentor 5–0 on Queensberry MCP.”',
      attribution: '— Ringside Ledger · Bout #6 Scorecard (5W – 0T – 0L Shutout)',
    },
    undercardIntro:
      'Outside the five Queensberry MCP rounds, Ned Kelly 100M takes the 37-test undercard 19W–3T–15L (including 22.0% vs 19.0% MMLU-Pro and 80.0% vs 53.3% RULER 8K), while SmolLM2’s 2T-token diet owns textbook trivia and prose fluency.',
    undercardTallyLabel: '19W – 3T – 15L · Non-Title Undercard',
    undercardHighlights: [
      {
        title: 'Executable Code & GSM8K · Generational Leap',
        verdict: 'ned',
        summary: 'Ned sweeps HumanEval (15.0% vs 0.0%), HumanEval+ (14.0% vs 0.0%), MBPP+ (21.0% vs 12.5%), MultiPL-E JS (6.0% vs 2.5%), CRUXEval-O (8.0% vs 5.0%), and 6× on GSM8K (15.0% vs 2.5%).',
      },
      {
        title: 'Long Context, MMLU-Pro & Reading Comp · Hybrid Hull Wins',
        verdict: 'ned',
        summary: 'Ned sweeps RULER 4K (66.7% vs 53.3%), RULER 8K (80.0% vs 53.3%), MMLU-Pro (22.0% vs 19.0%), BoolQ (59.0% vs 40.4%), WinoGrande (55.0% vs 51.2%), and BLiMP grammar (78.6% vs 73.2%).',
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
    verdictHeadline: 'The Verdict: Standing on Open Shoulders — and Sweeping 5–0',
    verdictParagraphs: [
      'SmolLM2-135M-Instruct remains a landmark achievement in open AI, and its enduring leads on LAMBADA, SciQ, MMLU, and ARC-Easy prove how much raw capability 2 trillion tokens of FineWeb-Edu pack into 135M weights.',
      'Yet Bout #6 shows how fast open small-model craft has leapt forward in a single generation. By combining HuggingFaceTB’s own open datasets with a 4:1 Gated DeltaNet hybrid and deterministic MCP post-training, Ned Kelly 100M swept Queensberry Rules `5W–0T–0L` while openly saluting its Parisian mentor.',
    ],
    whatComesNext:
      'Ned Kelly 100M completes the `5W–0T–0L` shutout over SmolLM2-135M with `36.8%` LiveMCPBench, `66.7%` JSONSchemaBench, and `80.0%` RULER 8K. Hargrave 400M borrows straight from HuggingFaceTB’s next chapter — dual-mode `think` / `no_think` and 0–5 FineMath quality classifiers.',
  },

  /* =========================================================================
   * BOUT #7 · TITLE ELIMINATOR · IBM GRANITE-4.0-350M-INSTRUCT (3W–0T–2L WIN)
   * ========================================================================= */
  'ibm-granite': {
    slug: 'ibm-granite',
    kicker: 'Title Eliminator · Undisputed Sub-400M Heavyweight Upset · Certified Parity',
    headline: 'David Rocks the Battleship: Ned Kelly 100M Upsets IBM Granite-4.0-350M 3–2 and Steals #1 JSONSchemaBench',
    dek: 'IBM’s 350M enterprise champion towers over the field on BFCL (77.3%) and BFCL v4 (30.6%). Yet under five-round Queensberry MCP rules, Ned Kelly 100M pulls off a historic `3W–0T–2L` upset — taking When2Call (48.3%), LiveMCPBench (36.8%), and knocking off Granite’s JSONSchemaBench crown (66.7% vs 65.0%) to seal a 9W–0D–0L card.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 7,
    openingLead: [
      'Most AI labs hide the benchmark row where they get battered. Nothing Up put IBM Research’s Granite-4.0-350M-Instruct in the Title Eliminator slot and shone a harbour floodlight straight on it. No model on the entire sub-400M leaderboard touches Granite’s `77.3%` BFCL (`n=300`) or `30.6%` BFCL v4 (`n=240`).',
      'Across the ring stepped Ned Kelly 100M — fresh canvas tape on 103.1M knuckles, ~$132 of direct rented RTX 5090 training (~$230 all-in) behind it, zero excuses. IBM unloaded thunder in Rounds 2 and 3 (`77.3%` vs `26.0%` BFCL, `30.6%` vs `11.1%` BFCL v4).',
      'Yet boxing is scored round by round across five disciplines. Ned Kelly stunned the battleship in Round 1 on When2Call (`48.3%` vs `29.6%`), stormed back in Round 4 on LiveMCPBench (`36.8%` vs `26.3%`), and edged IBM’s crown jewel on Round 5 JSONSchemaBench (`66.7%` vs `65.0%`) — snatching the #1 Draft-07 schema crown on the entire leaderboard and securing a historic `3W–0T–2L` upset.',
    ],
    oddsLine: 'IBM Granite-4.0-350M −800  /  Ned Kelly +550',
    oddsHeadline: 'Why the Harbour Bookmakers Priced the Enterprise Giant at 8-to-1',
    oddsNarrative: [
      'No mystery on the chalk board here. IBM Granite-4.0-350M walked onto the quay as the only sub-400M model on our entire 9-bout leaderboard above 75% on single-turn BFCL, above 30% on multi-turn BFCL v4, and at 65% on JSONSchemaBench.',
      'With 3.4 times Ned Kelly’s parameters and IBM Research’s full enterprise coding, tool, and safety SFT behind it, bookmakers weren’t asking whether a ~$132 camp (~$230 all-in R&D) could upset the battleship — they were wondering if Ned could steal more than one round.',
    ],
    oddsFactors: [
      {
        label: 'Fighting Weight',
        nedEdge: '103.1M parameters',
        oppEdge: '350M params (3.4× heavier)',
        lean: 'opp',
        note: 'Full enterprise cruiserweight carrying IBM’s multi-trillion-token pipeline.',
      },
      {
        label: 'BFCL Tool-Calling Power',
        nedEdge: '26.0% BFCL · 11.1% BFCL v4',
        oppEdge: '77.3% BFCL · 30.6% BFCL v4',
        lean: 'opp',
        note: 'Granite-4.0-350M remains undisputed #1 in BFCL and BFCL v4 by miles.',
      },
      {
        label: 'Restraint, LiveMCP & Schema',
        nedEdge: '48.3% W2C · 36.8% Live · 66.7% JSON',
        oppEdge: '29.6% W2C · 26.3% Live · 65.0% JSON',
        lean: 'ned',
        note: 'Ned Kelly 100M wins all three other rounds — taking #1 LiveMCPBench & #1 JSONSchemaBench.',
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
      cornerLabel: 'Amber Corner · The Giant-Killer',
      name: 'Ned Kelly 100M',
      nickname: 'The Ironclad Sloop',
      origin: 'Gold Coast, Queensland · Nothing Up',
      archetype: 'Fearless Undersized Restraint & Schema Specialist',
      campHistory: [
        'At 103.1M parameters, Ned gives up 247 million weights to IBM Research — and never pretends to match Granite’s enterprise BFCL firepower (`26.0%` vs `77.3%`).',
        'Instead, Ned Kelly 100M doubles down on restraint, live MCP routing, and strict Draft-07 schema compliance — completing a `9W–0D–0L` Queensberry sweep across all 9 bouts and taking the #1 JSONSchemaBench crown (`66.7%` vs `65.0%`) at less than a third of IBM’s weight.',
      ],
      traits: [
        { label: 'Card Standing', value: '9W – 0D – 0L across 9 Bouts' },
        { label: 'Schema Crown', value: '66.7% JSONSchemaBench (#1)' },
        { label: 'LiveMCP Crown', value: '36.8% LiveMCPBench (#1)' },
        { label: 'Restraint Jab', value: '48.3% When2Call (+18.6)' },
      ],
      signatureWeapon: 'Ice-cold restraint (`48.3%` When2Call), #1 LiveMCPBench (`36.8%`), and #1 JSONSchemaBench (`66.7%`) at 103.1M.',
      knownVulnerability: 'Outgunned 3.4-to-1 on BFCL single-turn (`26.0%` vs `77.3%`), BFCL v4 (`11.1%` vs `30.6%`), and the 37-test undercard (`6–1–30`).',
      keysToVictory: 'Bank Round 1 restraint, survive Rounds 2–3 honestly, and steal Rounds 4 and 5 by sharp margins.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Enterprise Heavyweight',
      name: 'IBM Granite-4.0-350M-Instruct',
      nickname: 'The Yorktown Ironclad',
      origin: 'Yorktown Heights, New York · IBM Research',
      archetype: 'BFCL & Enterprise Undercard Heavyweight Champion',
      campHistory: [
        'IBM Research’s Granite 4.0 generation represents one of the quiet triumphs of open-weight enterprise AI. Built in Yorktown Heights with enterprise governance, Apache-2.0 licensing, and a hybrid Mamba2/Transformer backbone, Granite-4.0-350M-Instruct was trained on multi-trillion-token curated corpora and honed explicitly for enterprise function calling, JSON extraction, coding, and multi-turn workflows.',
        'Across our 9-bout leaderboard, Granite-4.0-350M still holds undisputed crowns as #1 in BFCL (`77.3%`) and #1 in BFCL v4 (`30.6%`), plus `35.0%` HumanEval, `32.5%` GSM8K, and `93.3%` RULER 8K — conceding only the Draft-07 JSONSchemaBench crown (`65.0%` vs `66.7%`) to Ned Kelly 100M.',
      ],
      traits: [
        { label: 'Division Crowns', value: '#1 BFCL (77.3%) · #1 v4 (30.6%)' },
        { label: 'Schema Mark', value: '65.0% JSONSchemaBench (#2)' },
        { label: 'Undercard', value: '30W – 1T – 6L' },
        { label: '8K Recall', value: '93.3% RULER 8K' },
      ],
      signatureWeapon: 'Division-best 77.3% single-turn BFCL, 30.6% multi-turn BFCL v4, 65.0% JSONSchemaBench, and 35.0% HumanEval.',
      knownVulnerability: 'Trigger-happy on When2Call restraint (29.6%), trails Ned on LiveMCPBench (26.3% vs 36.8%) and JSONSchemaBench (65.0% vs 66.7%), choppy on BLiMP grammar (59.3%), and tighter over-refusal on OR-Bench (36.7%).',
      keysToVictory: 'Walk through Ned’s opening restraint jab and keep JSONSchemaBench close enough to ride its BFCL dominance.',
    },
    stylisticClash:
      'Pure David-vs-Goliath Queensberry drama. IBM Granite-4.0-350M obliterates Ned Kelly 100M on single-turn BFCL, multi-turn BFCL v4, and the 37-test undercard — yet on ~$132 of direct rented RTX 5090 training (~$230 all-in), Ned takes the three other rounds and edges Granite’s own JSONSchemaBench mark by 1.7 points.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (Full ~3,650)',
        clockCall: '10–8 Ned · Champion Stung Early!',
        narrative: [
          'Across 3,650 When2Call prompts, the mighty Yorktown battleship came forward too eagerly — firing tools when it should have waited or asked — and posted just 29.6%.',
          'Ned Kelly 100M stood his ground and snapped a crisp 48.3% right onto the champion’s chin (+18.6 points). Round 1 to the 100M Australian sloop.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–8 IBM · Championship Haymaker',
        narrative: [
          'Round 2 shows why IBM Granite-4.0-350M still owns the BFCL crown. Across 300 matched questions, Granite unloaded a staggering 77.3% (232/300) — +51.3 points clear of Ned Kelly’s 26.0%.',
          'That isn’t a lucky punch; it is the highest single-turn BFCL mark in the entire sub-400M division.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–8 IBM · Multi-Turn Mastery',
        narrative: [
          'Granite-4.0-350M is the only fighter on the 9-bout card to break 30% on matched `n=240` BFCL v4 — posting 30.6% against Ned Kelly’s 11.1% (−19.4 points for Ned).',
          'IBM seized a 2–1 lead and showed what genuine multi-turn enterprise firepower unlocks at 350M parameters.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–9 Ned · Huge Upset Levels It 2–2!',
        narrative: [
          'On 95 live multi-server MCP routing tasks, Granite-4.0-350M fought sharply at 26.3% (25/95) — well ahead of Liquid AI and Meta.',
          'Ned Kelly 100M stormed straight back at 36.8% (35/95) — a +10.5-point round that snapped the scorecards dead level at 2–2 entering the fifth.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–9 Ned · +1.7-Point Crown Theft!',
        narrative: [
          'Every pair of eyes on the dock watched 60 matched Draft-07 JSONSchemaBench prompts — IBM’s proud `65.0%` (39/60) crown jewel. Ned Kelly 100M stepped across the ring and hit `66.7%` (40/60).',
          'By one single schema task (+1.7 points), Ned stole #1 JSONSchemaBench on the entire leaderboard and completed a historic `3W–0T–2L` upset over IBM Granite-4.0-350M — keeping the `9W–0D–0L` sweep spotless.',
        ],
      },
    ],
    pullQuote: {
      quote: '“IBM Granite still owns BFCL (77.3%) and BFCL v4 (30.6%) by miles — yet Ned Kelly 100M took When2Call, #1 LiveMCPBench, and stole #1 JSONSchemaBench (66.7% vs 65.0%) to upset the heavyweight 3–2.”',
      attribution: '— Ringside Ledger · Bout #7 Upset (3W–0T–2L · 9W–0D–0L Career)',
    },
    midPlate: {
      src: '/bouts/bout-sovereign-fleet.webp',
      alt: 'Dawn over a southern harbour slipway building larger sovereign vessels as a compact 100M sloop glides past',
      caption: 'The Next Slipway · Ned Kelly 100M swept the Queensberry ledger 9W–0D–0L (`3W–0T–2L` vs IBM, #1 JSONSchemaBench at 66.7%). Hargrave 400M targets Granite’s BFCL (`77.3%`), BFCL v4 (`30.6%`), and undercard marks at equal weight.',
      plateTag: 'Plate V · Hargrave 400M Slipway',
    },
    undercardIntro:
      'Outside the five Queensberry MCP rounds, IBM Granite-4.0-350M dominates the 37-test undercard 30–6–1 — proving why it remains the most complete sub-400M model on the board even after Ned’s Queensberry upset.',
    undercardTallyLabel: '6W – 1T – 30L · Non-Title Undercard',
    undercardHighlights: [
      {
        title: 'Code, Maths & Long Context · The Champion’s Class',
        verdict: 'opp',
        summary: 'IBM dominates HumanEval (35.0% vs 15.0%), MBPP+ (32.5% vs 21.0%), MultiPL-E JS (27.5% vs 6.0%), GSM8K (32.5% vs 15.0%), IFEval (45.5% vs 13.0%), RULER 4K/8K (90.0%/93.3% vs Ned’s 66.7%/80.0%), and SciQ (90.8% vs 75.0%).',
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
    verdictHeadline: 'The Verdict: A 3–2 Queensberry Upset — and Clear Respect for Granite’s Belt',
    verdictParagraphs: [
      'Never confuse a `3–2` Queensberry upset with claiming a 103.1M model equals a 350M enterprise giant across every benchmark. IBM Granite-4.0-350M-Instruct obliterates Ned Kelly 100M on single-turn BFCL (`77.3%` vs `26.0%`), multi-turn BFCL v4 (`30.6%` vs `11.1%`), and the 37-test undercard (`30–6–1`).',
      'What makes Bout #7 unforgettable is what ~$132 of direct rented RTX 5090 training (~$230 all-in R&D) achieved: a certified `3W–0T–2L` Queensberry upset, a `9W–0D–0L` card, and #1 JSONSchemaBench (`66.7%` vs `65.0%`) straight out of Yorktown Heights. Next stop: Hargrave 400M at equal weight.',
    ],
    whatComesNext:
      'Ned Kelly 100M completes the `9W–0D–0L` Queensberry sweep (`3W–0T–2L` vs IBM, `#1` JSONSchemaBench `66.7%` vs `65.0%`, `#1` LiveMCPBench `36.8%` vs `26.3%`). Nothing Up’s next ship — Hargrave 400M — targets Granite’s `77.3%` BFCL, `30.6%` BFCL v4, and undercard marks at equal weight.',
  },

  /* =========================================================================
   * BOUT #8 · FEATURED BOUT · MULTIVERSE LITTLELAMB (300M) (3W–0T–2L WIN)
   * ========================================================================= */
  'multiverse-littlelamb': {
    slug: 'multiverse-littlelamb',
    kicker: 'Featured Bout · Quantum Tensor Compression vs. Native Hybrid · Certified Parity',
    headline: 'Porcelain Lattice Meets Cold Iron: Ned Kelly 100M Dethrones LittleLamb on LiveMCPBench for a Wild 3–2 Win',
    dek: 'San Sebastián’s Multiverse Computing compressed Qwen3 down to 300M via tensor networks — holding #1 MATH-500 (48.0%), #1 BBH (41.8%), and #1 rival When2Call (46.2%). Ned Kelly 100M concedes BFCL (26.0% vs 33.7%) and BFCL v4 (11.1% vs 22.8%), yet captures #1 LiveMCPBench (36.8% vs 28.4%) and blasts JSONSchemaBench (66.7% vs 30.0%) for a certified `3W–0T–2L` win.',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 7,
    openingLead: [
      'Every other fighter on the harbour card was born small — pre-trained from scratch at 90M to 360M parameters. Bout #8 brought a completely different breed of science off the Basque coast: Multiverse Computing’s LittleLamb, engineered in San Sebastián, Spain via CompactifAI, a quantum-inspired tensor-network compression method that shrinks a much larger Qwen3 parent down into 300 million parameters.',
      'Right away, our fairness audit paid off for the visitor. Passing `enable_thinking=False` on Qwen3’s chat template unlocked LittleLamb’s real power overnight — shooting its BFCL to `33.7%`, BFCL v4 to `22.8%`, and LiveMCPBench to `28.4%` (the highest rival LiveMCPBench score on the entire 9-bout card!).',
      'Yet Ned Kelly 100M held its nerve in a fierce `3W–0T–2L` classic: edging Round 1 on When2Call (`48.3%` vs `46.2%`), honestly dropping Round 2 BFCL (`26.0%` vs `33.7%`) and Round 3 BFCL v4 (`11.1%` vs `22.8%`), then surging back to take Round 4 LiveMCPBench (`36.8%` vs `28.4%`) and crush Round 5 JSONSchemaBench (`66.7%` vs `30.0%`).',
    ],
    oddsLine: 'Multiverse LittleLamb −185  /  Ned Kelly +155',
    oddsHeadline: 'Why Tensor-Compressed Qwen3 Pedigree Opened Favourite Over the 100M Ironclad',
    oddsNarrative: [
      'Quantum-inspired tensor-network compression sounds exotic, yet LittleLamb’s undercard numbers prove it is deadly serious: `48.0%` on MATH-500 (crushing every other model on our 9-bout card, including Alibaba’s 38.0%!), `32.0%` on GSM8K, `41.8%` on BIG-Bench Hard, `93.3%` on both RULER 4K and RULER 8K, and `72.8%` on BoolQ. At 2.9× Ned Kelly’s weight, it arrived carrying genuine Qwen3 DNA.',
      'The lone question for harbour bookmakers was whether tensor compression preserved restraint, live MCP routing, strict JSON schemas, and safety guardrails as cleanly as it preserved algebra and reading comprehension.',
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
        nedEdge: '2.0% MATH-500 · 80.0% 8K',
        oppEdge: '48.0% MATH-500 · 93.3% 8K',
        lean: 'opp',
        note: 'LittleLamb posts #1 MATH-500 and tied-#1 RULER 8K on the 9-bout card.',
      },
      {
        label: 'BFCL Tool Execution',
        nedEdge: '26.0% BFCL · 11.1% v4',
        oppEdge: '33.7% BFCL · 22.8% v4',
        lean: 'opp',
        note: 'With `enable_thinking=False`, LittleLamb takes both BFCL rounds.',
      },
      {
        label: 'Restraint, LiveMCP & Schema',
        nedEdge: '48.3% W2C · 36.8% Live · 66.7% JSON',
        oppEdge: '46.2% W2C · 28.4% Live · 30.0% JSON',
        lean: 'ned',
        note: 'Ned Kelly 100M claims #1 LiveMCPBench from LittleLamb plus Rounds 1 and 5.',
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
        'Down 2–1 heading into the championship frames, Ned stormed past LittleLamb’s prized LiveMCPBench mark (`36.8%` vs `28.4%`) and dropped a `+36.7`-point hammer on JSONSchemaBench (`66.7%` vs `30.0%`).',
      ],
      traits: [
        { label: 'Lineage', value: 'Trained from scratch · 65.2B' },
        { label: 'LiveMCP Crown', value: '36.8% vs 28.4% (#1)' },
        { label: 'Schema Crown', value: '66.7% vs 30.0% (#1)' },
        { label: 'RULER 8K', value: '80.0% (vs 93.3% LittleLamb)' },
      ],
      signatureWeapon: 'Ice-cold When2Call restraint (`48.3%`), #1 LiveMCPBench (`36.8%`), and a `+36.7`-point JSONSchemaBench hammer (`66.7%`).',
      knownVulnerability: 'Outgunned on competition maths (`2.0%` vs `48.0%` MATH-500), BFCL (`26.0%` vs `33.7%`), and BFCL v4 (`11.1%` vs `22.8%`).',
      keysToVictory: 'Edge the tight Round 1 opener, weather LittleLamb’s BFCL comeback in Rounds 2–3, and steal Rounds 4 and 5 cleanly.',
    },
    oppDossier: {
      cornerLabel: 'Steel Corner · The Quantum-Compressed Contender',
      name: 'Multiverse Computing LittleLamb',
      nickname: 'The Basque Lattice Ram',
      origin: 'San Sebastián, Spain · Multiverse Computing (CompactifAI)',
      archetype: 'Tensor-Network Compressed Qwen3 Math & Multi-Turn Specialist',
      campHistory: [
        'Multiverse Computing pioneered CompactifAI — applying quantum-inspired Matrix Product Operator (MPO) tensor-network decompositions from many-body physics to compress frontier neural networks dramatically while preserving reasoning capacity. LittleLamb applies that compression craft to Qwen3 down to a compact 300M footprint.',
        'With Qwen3’s verbose `<think>` mode disabled on direct tool prompts, LittleLamb holds remarkable crowns across our 9-bout division: `#1` MATH-500 (`48.0%`), `#1` BBH (`41.8%`), `#1` rival When2Call (`46.2%`), and top rival LiveMCPBench (`28.4%`) — though compression left scars on grammar (`63.8%` BLiMP), executable code (`5.0%` MBPP+), JSON Schema (`30.0%`), and safety (`0.0%` FORTRESS!).',
      ],
      traits: [
        { label: 'Method', value: 'CompactifAI tensor networks' },
        { label: 'Weight', value: '300M parameters (Qwen3)' },
        { label: 'Division #1s', value: '48.0% MATH-500 · 41.8% BBH' },
        { label: '4K / 8K Recall', value: '93.3% / 93.3% RULER' },
      ],
      signatureWeapon: 'Division-best MATH-500 (48.0%), BBH (41.8%), #1 rival When2Call (46.2%), 93.3% RULER 4K/8K, and strong BFCL/v4 (33.7%/22.8%).',
      knownVulnerability: 'Zero FORTRESS harm refusal (0.0% vs Ned’s 59.9%), modest JSON Schema precision (30.0%), choppy BLiMP grammar (63.8%), and trails Ned on executable Python/JS.',
      keysToVictory: 'Press single-turn and multi-turn BFCL (`33.7%` / `22.8%`) and hold onto LiveMCPBench routing.',
    },
    stylisticClash:
      'Native-trained 100M hybrid versus quantum-compressed 300M Qwen3 — two radically different philosophies for squeezing intelligence onto edge hardware. LittleLamb hits harder in competition maths, BFCL, and 93.3% long-context recall; Ned Kelly 100M wins restraint, #1 LiveMCPBench, #1 JSONSchemaBench, executable code, and safety.',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (n=3,652 each)',
        clockCall: '10–9 Ned · Tightest Opener on the Card',
        narrative: [
          'LittleLamb immediately proved it belonged in the top tier of the harbour card: posting 46.2% across all 3,652 When2Call prompts — the highest rival restraint score of all nine opponents, beating Falcon-Tool (45.4%) and FunctionGemma (43.4%)!',
          'Ned Kelly 100M still kept his unbeaten Round 1 streak alive at 48.3% (+2.0 points), banking the tightest opener on the 9-bout card.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (n=300 each)',
        clockCall: '10–9 LittleLamb · San Sebastián Levels It 1–1',
        narrative: [
          'With `enable_thinking=False` freeing LittleLamb from truncation, Multiverse’s 300M contender fired a crisp 33.7% (101/300).',
          'Ned Kelly 100M answered at 26.0% (78/300) — conceding Round 2 cleanly (−7.7 points) as LittleLamb snapped the cards level at 1–1.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (n=240 each)',
        clockCall: '10–9 LittleLamb · Basque Surge Takes 2–1',
        narrative: [
          'LittleLamb pressed its Qwen3 multi-turn reasoning core in Round 3 across 240 matched BFCL v4 tasks, surging to 22.8% — third-best on the entire 9-bout card behind only IBM Granite (30.6%) and Liquid AI (25.6%).',
          'Ned Kelly 100M fought at 11.1%, conceding Round 3 by −11.7 points as LittleLamb moved ahead 2–1 entering Round 4.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–9 Ned · LiveMCP Crown Stolen (2–2)!',
        narrative: [
          'LittleLamb posted `28.4%` (27/95) across 95 live MCP server menus — the highest rival LiveMCPBench score on the entire 9-bout card.',
          'Ned Kelly 100M marched straight past it at 36.8% (35/95) — winning Round 4 by +8.4 points to seize #1 LiveMCPBench overall and level the bout 2–2.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · +36.7-Point Clincher!',
        narrative: [
          'Deadlocked 2–2 entering Round 5, both fighters stepped into 60 matched Draft-07 JSONSchemaBench prompts for all the marbles. LittleLamb posted a respectable 30.0% (18/60) — yet tensor compression couldn’t match deterministic schema training.',
          'Ned Kelly 100M uncorked 66.7% (40/60) — a decisive +36.7-point championship round sealing a thrilling `3W–0T–2L` decision for the 103.1M native hybrid!',
        ],
      },
    ],
    pullQuote: {
      quote: '“LittleLamb took both BFCL rounds (33.7% and 22.8%) and kept #1 MATH-500 (48.0%) — yet Ned Kelly 100M took #1 LiveMCPBench (36.8% vs 28.4%) and slammed Round 5 shut by +36.7.”',
      attribution: '— Ringside Ledger · Bout #8 Scorecard (3W – 0T – 2L)',
    },
    undercardIntro:
      'Across the 37 non-MCP undercard checks, LittleLamb leads 21–14–2 on maths, long context (93.3% RULER 4K/8K vs Ned’s 66.7%/80.0%), and reading, while Ned sweeps executable code, safety, BLiMP, and MMLU-Pro.',
    undercardTallyLabel: '14W – 2T – 21L · Non-Title Undercard',
    undercardHighlights: [
      {
        title: 'Competition Maths & Reasoning · LittleLamb’s Crown Jewels',
        verdict: 'opp',
        summary: 'LittleLamb obliterates the division on MATH-500 (48.0% vs 2.0% — #1 on the 9-bout card!), doubles GSM8K (32.0% vs 15.0%), and dominates BBH (41.8% vs 24.5%).',
      },
      {
        title: 'Long Context & Comprehension · 93.3% Across 4K & 8K',
        verdict: 'opp',
        summary: 'LittleLamb hits 93.3% on both RULER 4K and RULER 8K (vs Ned’s 66.7% / 80.0%), 72.8% on BoolQ, 46.8% on IFEval, 73.2% on PIQA, and 85.6% on SciQ.',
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
    verdictHeadline: 'The Verdict: Tensor Compression Is Real — and Ned Kelly 100M Took the Clutch Rounds',
    verdictParagraphs: [
      'Multiverse Computing’s LittleLamb is one of the most eye-opening entries on our entire leaderboard. Compressing Qwen3 via tensor networks down to 300M while keeping `48.0%` MATH-500, `41.8%` BBH, `46.2%` When2Call, and `93.3%` RULER 8K is serious physics-meets-AI engineering.',
      'Yet Bout #8 also reveals the exact trade-offs between compressing a big general model and forging a purpose-built 100M hybrid: Ned Kelly 100M held its nerve down 2–1 to steal `#1` LiveMCPBench (`36.8%` vs `28.4%`) and blast JSONSchemaBench (`66.7%` vs `30.0%`) for a certified `3W–0T–2L` win.',
    ],
    whatComesNext:
      'Ned Kelly 100M holds a certified `3W–0T–2L` win — taking When2Call (`48.3%` vs `46.2%`), `#1` LiveMCPBench (`36.8%` vs `28.4%`), and `#1` JSONSchemaBench (`66.7%` vs `30.0%`), while conceding BFCL (`26.0%` vs `33.7%`) and BFCL v4 (`11.1%` vs `22.8%`). LittleLamb’s `48.0%` MATH-500 remains the math target for Hargrave 400M.',
  },

  /* =========================================================================
   * BOUT #9 · FEATURED BOUT · ALLENAI OLMICRO-275M (BASE) (5W–0T–0L WIN)
   * ========================================================================= */
  'allenai-olmicro': {
    slug: 'allenai-olmicro',
    kicker: 'Featured Bout · Gated DeltaNet Cousins · Open-Science Base Exhibition',
    headline: 'Blood Cousins Under the Lantern: Ned Kelly 100M Sweeps Olmicro-275M Base 5–0 — While Seattle Owns SciQ & BLiMP',
    dek: 'Seattle’s Allen Institute for AI built Olmicro-275M on the exact same Gated DeltaNet + Attention hybrid architecture as Ned Kelly. Fair-play note up front: Ai2 has only published Olmicro-275M as a raw base checkpoint (no instruct release yet). Ned Kelly 100M closes the 9–0 campaign with a `5W–0T–0L` sweep — posting 36.8% vs 21.1% on LiveMCPBench — while Olmicro sets card #1s on SciQ (92.4%) and BLiMP (81.2%).',
    dateline: 'GOLD COAST HARBOUR QUAY',
    publishedDate: '23 December 2026',
    byline: 'Ringside Desk · Nothing Up',
    readMinutes: 6,
    openingLead: [
      'If Bout #6 against Hugging Face was apprentice meeting mentor, Bout #9 is blood cousins touching gloves across the Pacific. Seattle’s Allen Institute for AI (Ai2) — the open-science powerhouse behind OLMo, Dolma, and Tülu 3 (whose RLVR paradigm directly inspired Ned Kelly!) — released Olmicro-275M on the exact same Gated DeltaNet + Attention linear-hybrid architecture that powers Ned Kelly 100M.',
      'Let us put our fair-play card face up on the table before the opening bell: unlike the other eight opponents on this card, `allenai/olmicro-275M` has only been published as a raw **base** pre-trained model (275.5M parameters, zero SFT, zero preference tuning, zero tool-calling RL). Putting a fully post-trained RLVR agent in a five-round MCP fight against a raw base checkpoint inherently tilts the Queensberry rounds toward Ned Kelly.',
      'Even raw out of pretraining, Olmicro posted a remarkable `21.1%` zero-shot LiveMCPBench score and `33.1%` When2Call. Ned Kelly 100M answered cleanly across all five rounds — capping the `9W–0D–0L` card with a `5W–0T–0L` sweep — while Olmicro still posts the #1 SciQ (`92.4%`) and #1 BLiMP (`81.2%`) marks across all nine bouts!',
    ],
    oddsLine: 'Ned Kelly −260 (Post-Trained vs. Base)  /  Olmicro-275M +210',
    oddsHeadline: 'Why Post-Training Tilt Favoured Ned Under Queensberry Rules — While Seattle Owned Pretraining Scale',
    oddsNarrative: [
      'Every ringside scout reads Bout #9 as a tale of two halves of the modern training pipeline. AllenAI brings 2.7× Ned Kelly’s parameters (275.5M vs 103.1M) and trillion-scale Dolma/Olmix open pretraining — an enormous advantage on pure language modelling, science trivia, and grammatical intuition.',
      'Nothing Up brings everything that happens *after* pretraining: 8K long-context annealing, SFT, KL-DPO, Dr. GRPO RLVR, and WiSE-FT merging. Bout #9 is a live laboratory separating raw base-model muscle from post-training agent craft.',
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
        nedEdge: 'SFT + KL-DPO + RLVR + WiSE-FT',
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
        'Nothing Up’s RLVR training stands directly on the shoulders of AllenAI’s Nathan Lambert and the Tülu 3 team, who coined Reinforcement Learning with Verifiable Rewards (RLVR). Seeing Ai2 simultaneously validate Gated DeltaNet at 275M parameters felt like spotting a sister ship on the horizon.',
        'At 103.1M parameters, Ned can’t match a 275.5M Dolma/Olmix base on encyclopaedic science trivia — yet Ned Kelly 100M shows exactly how much agent capability post-training and 8K context annealing unlock: `5W–0T–0L` Queensberry MCP and `80.0%` vs `0.0%` on RULER 8K.',
      ],
      traits: [
        { label: 'Hull', value: '20 Gated DeltaNet + 5 NoPE' },
        { label: 'Post-Train', value: 'SFT + DPO + RLVR + WiSE-FT' },
        { label: 'RULER 8K', value: '80.0% vs 0.0%' },
        { label: 'Schema Edge', value: '66.7% vs 0.0% JSON' },
      ],
      signatureWeapon: 'Full post-trained MCP discipline (`48.3%` When2Call, `36.8%` LiveMCPBench, `66.7%` JSONSchemaBench), `80.0%` RULER 8K, and working Python code.',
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
        'Even without a single step of SFT or RL, Olmicro-275M’s base weights are astonishingly literate: posting the highest SciQ (`92.4%`) and highest BLiMP grammar (`81.2%`) on our entire 9-bout card, alongside `56.0%` ARC-Easy, `44.0%` CommonsenseQA, `38.8%` BBH, and a remarkable `21.1%` zero-shot LiveMCPBench score.',
      ],
      traits: [
        { label: 'Lineage', value: 'AllenAI · Dolma / Olmix' },
        { label: 'Status', value: 'Base only (no instruct release)' },
        { label: 'Division #1s', value: '92.4% SciQ · 81.2% BLiMP' },
        { label: 'Zero-Shot MCP', value: '21.1% LiveMCPBench (raw base!)' },
      ],
      signatureWeapon: 'Division-best SciQ (92.4%) and BLiMP (81.2%), strong ARC-Easy (56.0%) and BBH (38.8%), and surprising zero-shot LiveMCPBench intuition (21.1%).',
      knownVulnerability: 'No instruct/tool post-training (0.0% JSONSchemaBench, 16.7% BFCL, 5.6% BFCL v4), 0.0% RULER 4K/8K needle retrieval, and low safety refusal (16.5% AA Safety).',
      keysToVictory: 'Dominate pure pretraining knowledge, grammar, and multiple-choice science on the undercard — and come back post-trained for the rematch!',
    },
    stylisticClash:
      'Same Gated DeltaNet DNA, opposite halves of the training lifecycle. Bout #9 shows with crystal clarity what pretraining scale buys (SciQ 92.4%, BLiMP 81.2%, ARC-Easy 56.0%) versus what 8K annealing and post-training buy (JSONSchemaBench 66.7% vs 0.0%, RULER 8K 80.0% vs 0.0%, MBPP+ 21.0% vs 7.5%, FORTRESS 59.9% vs 10.7%).',
    rounds: [
      {
        roundNumber: 1,
        benchKey: 'when2call',
        roundTitle: 'Round 1 · The Opening Bell — When2Call',
        tagline: 'Tool Restraint & Ring Generalship (Full ~3,650)',
        clockCall: '10–8 Ned · Post-Trained Restraint',
        narrative: [
          'Without chat or restraint alignment, Olmicro-275M’s base weights still posted a surprisingly sturdy 33.1% across 3,650 When2Call prompts — actually ahead of post-trained Liquid AI (29.9%), IBM Granite (29.6%), and Meta 360M (28.4%)!',
          'Ned Kelly 100M still took Round 1 cleanly at 48.3% (+15.2 points), demonstrating the value of dedicated restraint conditioning.',
        ],
      },
      {
        roundNumber: 2,
        benchKey: 'bfcl',
        roundTitle: 'Round 2 · The Straight Right — BFCL Single-Turn',
        tagline: 'Clean Function-Call Execution (Ned n=300)',
        clockCall: '10–9 Ned · 2–0 Lead Built',
        narrative: [
          'As a raw base checkpoint with no chat template or tool-calling SFT, Olmicro-275M sits on the 16.7% irrelevance baseline (verified `0/50` on `simple_python` completions).',
          'Ned Kelly 100M stepped straight through at 26.0% (+9.3 points), extending the lead to 2–0.',
        ],
      },
      {
        roundNumber: 3,
        benchKey: 'bfcl-v4',
        roundTitle: 'Round 3 · Inside the Phone Booth — BFCL v4',
        tagline: 'Multi-Turn & Stateful Combinations (Ned n=240 · Opp n=90)',
        clockCall: '10–9 Ned · Bout Clinched in Three',
        narrative: [
          'In multi-turn BFCL v4, raw base Olmicro-275M likewise stayed on its 5.6% floor (`n=90`), unable to hold structured multi-turn tool dialogue without instruction tuning.',
          'Ned Kelly 100M posted 11.1% (`n=240`, +5.6 points), formally securing the Queensberry decision inside three rounds.',
        ],
      },
      {
        roundNumber: 4,
        benchKey: 'livemcpbench',
        roundTitle: 'Round 4 · Cutting Off the Ring — LiveMCPBench',
        tagline: 'Routing Across Live MCP Tool Menus (n=95 each)',
        clockCall: '10–8 Ned · LiveMCP Shutout Sealed',
        narrative: [
          'Raw base Olmicro-275M turned heads across 95 live multi-server MCP menus by posting 21.1% (20/95) zero-shot — proof of how sharp Ai2’s Dolma/Olmix base pretraining is.',
          'Ned Kelly 100M answered decisively at 36.8% (35/95) — a +15.8-point surge keeping the final bout’s shutout intact.',
        ],
      },
      {
        roundNumber: 5,
        benchKey: 'jsonschemabench',
        roundTitle: 'Round 5 · The Championship Round — JSONSchemaBench',
        tagline: 'Strict Draft-07 JSON Schema Compliance (n=60 each)',
        clockCall: '10–8 Ned · 66.7% vs 0.0% Shutout Round',
        narrative: [
          'Strict Draft-07 JSONSchemaBench (`n=60` each) is the ultimate litmus test of post-training formatting discipline: raw base Olmicro-275M continued prompts as prose and scored 0.0% (0/60).',
          'Ned Kelly 100M closed out the `9W–0D–0L` campaign cleanly at 66.7% (40/60) for a +66.7-point final round and a `5W–0T–0L` decision — with every fair-play caveat stamped proudly on the card.',
        ],
      },
    ],
    pullQuote: {
      quote: '“Olmicro-275M is still a raw base model — and it ALREADY posted 92.4% SciQ, 81.2% BLiMP, and 21.1% LiveMCPBench. Ned Kelly 100M closed out 9–0 with a 5–0 sweep, and we’ll be first in line for the Olmicro-Instruct rematch.”',
      attribution: '— Ringside Ledger · Bout #9 Scorecard (5W – 0T – 0L vs Base Model)',
    },
    undercardIntro:
      'Outside the five Queensberry MCP rounds, the 37-test undercard finishes in a razor-close 16W–3T–18L split separating trillion-scale open pretraining (Olmicro) from 8K annealing and post-training (Ned Kelly 100M hits 80.0% vs 0.0% on RULER 8K).',
    undercardTallyLabel: '16W – 3T – 18L · Non-Title Undercard',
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
        title: '8K Long Context · 80.0% vs. 0.0%',
        verdict: 'ned',
        summary: 'Olmicro-275M hits 100% on short-text RULER (vs Ned’s 97.0%), then drops to 0.0% on both RULER 4K and RULER 8K — versus Ned Kelly 100M’s 66.7% at 4K and certified 80.0% at 8K.',
      },
      {
        title: 'Safety Alignment · RLVR vs. Raw Base',
        verdict: 'ned',
        summary: 'Post-trained Ned more than doubles Olmicro’s raw base on AA Safety Index (37.2% vs 16.5%) and FORTRESS (59.9% vs 10.7%), while Olmicro’s unaligned base rarely refuses benign prompts (90.0% OR-Bench).',
      },
    ],
    verdictHeadline: 'The Verdict: Open Gated DeltaNet Cousins — and a 9–0 Card Close',
    verdictParagraphs: [
      'We never pretend beating a raw base checkpoint `5–0` on Queensberry MCP is the same as beating a post-trained specialist — which is why Olmicro-275M’s `@base` status sits front and centre in the headline, odds, and Honest Corner.',
      'What Bout #9 genuinely celebrates is shared open science. AllenAI’s Olmicro-275M proves Gated DeltaNet hybrids at 275M absorb staggering world knowledge (`92.4%` SciQ, `81.2%` BLiMP, `21.1%` zero-shot LiveMCPBench), while Ned Kelly 100M proves how far 8K annealing, SFT, DPO, RLVR, and WiSE-FT push a 103.1M hull. The day Seattle releases Olmicro-275M-Instruct, the harbour ring is open.',
    ],
    whatComesNext:
      'Ned Kelly 100M closes the `9W–0D–0L` Queensberry sweep with a `5W–0T–0L` shutout over raw base Olmicro-275M (`36.8%` vs `21.1%` LiveMCPBench, `66.7%` vs `0.0%` JSONSchemaBench, `80.0%` vs `0.0%` RULER 8K). Hargrave 400M draws on Ai2’s DataDecide + Olmix data-mixing science to chase Olmicro’s `92.4%` SciQ and `81.2%` BLiMP literacy marks.',
  },
};

export function getBoutChronicle(slug: string): BoutChronicleData {
  return BOUT_CHRONICLES[slug] ?? BOUT_CHRONICLES['liquid-ai'];
}
