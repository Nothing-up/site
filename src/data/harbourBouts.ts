export interface BoutPunch {
  benchmark: string;
  category: string;
  ned: string;
  nedPct: number;
  opp: string;
  oppPct: number;
  verdict: 'win' | 'tie' | 'loss';
  delta: string;
}

export interface HarbourBout {
  slug: string;
  boutNumber: number;
  cardTier: 'MAIN EVENT' | 'CO-MAIN EVENT' | 'FEATURED BOUT' | 'TITLE ELIMINATOR';
  verdictBadge: string;
  verdictTone: 'win' | 'boss';
  title: string;
  subtitle: string;
  opponentName: string;
  opponentModelId: string;
  opponentLab: string;
  opponentParams: string;
  opponentBudget: string;
  opponentTokens: string;
  opponentTuning: string;
  core24Record: string;
  all37Record: string;
  heroImage: string;
  heroAlt: string;
  secondaryImages?: { src: string; caption: string }[];
  lede: string;
  roundsNarrative: { heading: string; body: string }[];
  honestCorner: string;
  punches: BoutPunch[];
}

export const NED_CORNER = {
  name: 'Ned Kelly 100M',
  checkpoint: '30.6B Base EMA (47% pre-trained)',
  params: '103.1M',
  budget: '~$300 rented RTX 5090',
  tokens: '30.6B (of 65B planned)',
  tuning: 'Raw base · zero SFT / zero safety',
  corner: 'Gold Coast, QLD · Nothing Up (Charitable Non-Profit)',
};

export const HARBOUR_BOUTS: HarbourBout[] = [
  {
    slug: 'liquid-ai',
    boutNumber: 1,
    cardTier: 'MAIN EVENT',
    verdictBadge: 'NED LEADS 11W–3T–10L',
    verdictTone: 'win',
    title: 'Ned Kelly 100M vs. Liquid AI LFM2.5-350M',
    subtitle: '$300 of rented GPU vs. a $2.4B MIT CSAIL juggernaut on 28 trillion tokens.',
    opponentName: 'Liquid AI LFM2.5-350M',
    opponentModelId: 'LFM2.5-350M-Instruct',
    opponentLab: 'Liquid AI (MIT CSAIL · Cambridge, MA)',
    opponentParams: '354M (3.4× heavier)',
    opponentBudget: '~$290M+ raised · $2.4B valuation (AMD Ventures)',
    opponentTokens: '28,000B tokens (915× more data)',
    opponentTuning: 'Finished Instruct + RL + Safety',
    core24Record: '11W – 3T – 10L',
    all37Record: '11W – 4T – 22L (pre-SFT)',
    heroImage: '/bouts/bout-liquid.webp',
    heroAlt: 'Harbour quay prize ring: compact iron-armoured Ned Kelly facing a towering liquid-silver MIT automaton under one brass oil lantern.',
    secondaryImages: [
      {
        src: '/bouts/bout-liquid-uppercut.webp',
        caption: 'Rounds 1–2: Ned Kelly doubles Liquid AI on BFCL Single-Turn (33.3% vs 16.7%) and takes #1 of 54 overall on When2Call (46.0% vs 29.9%).',
      },
      {
        src: '/bouts/bout-liquid-ledger.webp',
        caption: 'Rounds 3–4: The judges’ ledger — Ned sweeps LAMBADA (+11.4), ARC-Easy (+9.5), ARC-Challenge (+6.4), WinoGrande (+2.2), and holds RULER at 100%.',
      },
    ],
    lede:
      'Liquid AI was spun out of MIT CSAIL by Daniela Rus, Ramin Hasani, Mathias Lechner, and Alexander Amini, raised ~$290M+ at a $2.4B valuation led by AMD Ventures, and fed LFM2.5-350M-Instruct 28 trillion tokens. Halfway through pre-training on ~$300 of rented RTX 5090 compute, Ned Kelly 100M already leads on the 24 core capability benchmarks.',
    roundsNarrative: [
      {
        heading: 'Rounds 1 & 2 · The Tool-Calling Uppercut',
        body: 'On-device agentic tool calling is Liquid AI’s flagship pitch. Ned Kelly doubled their score on BFCL Single-Turn (33.3% vs 16.7%, hitting 80% on simple_python and 40% direct call accuracy), edged them on BFCL v4 (6.4% vs 5.6%), and posted #1 out of all 54 models on When2Call (46.0% vs 29.9%, +16.1 pts).',
      },
      {
        heading: 'Rounds 3 & 4 · Memory, Science & Code',
        body: 'Ned Kelly’s 4:1 Gated DeltaNet + attention hull matched Liquid’s non-Transformer architecture at 100.0% on RULER (tied #1/54), then pulled away on LAMBADA (+11.4 pts), ARC-Easy (+9.5 pts), ARC-Challenge (+6.4 pts, #3/22), BLiMP (+2.3 pts), WinoGrande (+2.2 pts, #2/22), CRUXEval-O (+2.0 pts), and HumanEval+ (+1.5 pts).',
      },
    ],
    honestCorner:
      'Eleven of Liquid’s 22 overall wins are pure post-training benchmarks (IFEval 68.2% vs 6.7%, IFBench 38.3% vs 6.7%, AA Safety Index 22.9% vs 2.4%) that Ned’s raw 30.6B base checkpoint has never trained on yet. Liquid also leads on MATH-500 (22.0% vs 0.0%) and everyday prose (PIQA, HellaSwag, OpenBookQA) — our exact target for Stages 3–4.',
    punches: [
      { benchmark: 'BFCL Single-Turn', category: 'Tool Calling', ned: '33.3%', nedPct: 33.3, opp: '16.7%', oppPct: 16.7, verdict: 'win', delta: 'NED +16.7 (2×)' },
      { benchmark: 'When2Call', category: 'Restraint · #1/54', ned: '46.0%', nedPct: 46.0, opp: '29.9%', oppPct: 29.9, verdict: 'win', delta: 'NED +16.1' },
      { benchmark: 'LAMBADA', category: 'Language', ned: '41.0%', nedPct: 41.0, opp: '29.6%', oppPct: 29.6, verdict: 'win', delta: 'NED +11.4' },
      { benchmark: 'ARC-Easy', category: 'Science', ned: '42.0%', nedPct: 42.0, opp: '32.5%', oppPct: 32.5, verdict: 'win', delta: 'NED +9.5' },
      { benchmark: 'ARC-Challenge', category: 'Science · #3/22', ned: '30.0%', nedPct: 30.0, opp: '23.6%', oppPct: 23.6, verdict: 'win', delta: 'NED +6.4' },
      { benchmark: 'RULER', category: 'Long Context · #1/54', ned: '100.0%', nedPct: 100.0, opp: '100.0%', oppPct: 100.0, verdict: 'tie', delta: 'DRAW 100%' },
      { benchmark: 'WinoGrande', category: 'Reasoning · #2/22', ned: '59.0%', nedPct: 59.0, opp: '56.8%', oppPct: 56.8, verdict: 'win', delta: 'NED +2.2' },
      { benchmark: 'IFEval', category: 'Post-Train (SFT)', ned: '6.7%', nedPct: 6.7, opp: '68.2%', oppPct: 68.2, verdict: 'loss', delta: 'Liquid (Pre-SFT)' },
    ],
  },
  {
    slug: 'meta-mobilellm',
    boutNumber: 2,
    cardTier: 'CO-MAIN EVENT',
    verdictBadge: 'DOUBLE KO · 17W–5T–15L ALL 37',
    verdictTone: 'win',
    title: 'Ned Kelly 100M vs. Meta MobileLLM-R1 (140M & 360M)',
    subtitle: 'One Gold Coast developer beats BOTH of Meta’s finished reasoning models across all 37 benchmarks.',
    opponentName: 'Meta MobileLLM-R1 (360M & 140M)',
    opponentModelId: 'MobileLLM-R1-360M / 140M',
    opponentLab: 'Meta Reality Labs / FAIR (Menlo Park, CA)',
    opponentParams: '360M (3.5×) & 140M (1.4×)',
    opponentBudget: 'Meta multi-billion-dollar AI org & H100 clusters',
    opponentTokens: 'Trillions of tokens + dedicated reasoning RL',
    opponentTuning: 'Finished Reasoning Models',
    core24Record: '14W–2T–8L (360M) · 16W–2T–6L (140M)',
    all37Record: '17W–5T–15L (360M) · 19W–6T–12L (140M)',
    heroImage: '/bouts/bout-meta.webp',
    heroAlt: 'Wet timber harbour prize ring: compact iron-armoured Ned Kelly standing low against twin towering blue-steel and smoked-glass clockwork golems.',
    lede:
      'No "wait for SFT" asterisk required on this card. Ned Kelly’s raw 30.6B base checkpoint beats BOTH of Meta’s finished MobileLLM-R1 reasoning models — including the 360M heavyweight at 3.5× Ned’s parameter count — not just on Core 24, but across the entire 37-benchmark board.',
    roundsNarrative: [
      {
        heading: 'The Double Knockout',
        body: 'Against MobileLLM-R1-360M (3.5× larger), Ned Kelly takes 14 of 24 core benchmarks and leads 17W–5T–15L across all 37. Against MobileLLM-R1-140M, it’s a clinic: 16W–2T–6L on Core 24 and 19W–6T–12L across all 37.',
      },
      {
        heading: 'Why It Matters',
        body: 'Meta’s MobileLLM-R1 family was specifically engineered for on-device reasoning with dedicated post-training. Seeing a 103M hybrid Gated DeltaNet base model out-score both variants at 47% pre-training validates the architecture down to the rivets.',
      },
    ],
    honestCorner:
      'Meta’s MobileLLM-R1 models retain an edge on post-trained instruction formatting and narrow grade-school maths traces where Ned’s Stage 1 data mix was deliberately light. Stages 3–7 are designed to widen this lead further.',
    punches: [
      { benchmark: 'Core 24 vs. 360M', category: '3.5× Weight Gap', ned: '14 Wins', nedPct: 58.3, opp: '8 Wins', oppPct: 33.3, verdict: 'win', delta: 'NED 14W–2T–8L' },
      { benchmark: 'All 37 vs. 360M', category: 'Full Gauntlet', ned: '17 Wins', nedPct: 45.9, opp: '15 Wins', oppPct: 40.5, verdict: 'win', delta: 'NED 17W–5T–15L' },
      { benchmark: 'Core 24 vs. 140M', category: '1.4× Weight Gap', ned: '16 Wins', nedPct: 66.7, opp: '6 Wins', oppPct: 25.0, verdict: 'win', delta: 'NED 16W–2T–6L' },
      { benchmark: 'All 37 vs. 140M', category: 'Full Gauntlet', ned: '19 Wins', nedPct: 51.4, opp: '12 Wins', oppPct: 32.4, verdict: 'win', delta: 'NED 19W–6T–12L' },
    ],
  },
  {
    slug: 'google-gemma',
    boutNumber: 3,
    cardTier: 'CO-MAIN EVENT',
    verdictBadge: 'NED LEADS 12W–3T–9L',
    verdictTone: 'win',
    title: 'Ned Kelly 100M vs. Google Gemma-3-270M-Tool-Calling',
    subtitle: '2.6× larger, ~6 trillion tokens on TPU pods, purpose-tuned for tools — and Ned leads on Core 24.',
    opponentName: 'Google Gemma-3-270M-Tool-Calling',
    opponentModelId: 'gemma-3-270m-tool-calling',
    opponentLab: 'Google DeepMind (Mountain View / London)',
    opponentParams: '270M (2.6× heavier)',
    opponentBudget: 'Google TPU pods & DeepMind engineering',
    opponentTokens: '~6,000B tokens (~200× more data)',
    opponentTuning: 'Purpose-built Tool-Calling Fine-Tune',
    core24Record: '12W – 3T – 9L',
    all37Record: '12W – 5T – 20L (pre-SFT)',
    heroImage: '/bouts/bout-google.webp',
    heroAlt: 'Harbour prize ring: compact iron-armoured Ned Kelly squaring up against a towering cathedral brass and stained-glass automaton stepping off an immense galleon.',
    lede:
      'Google DeepMind trained Gemma-3-270M on roughly 6 trillion tokens — nearly 200× Ned Kelly’s 30.6B diet — and released a dedicated tool-calling specialist. On our unified Core 24 harness, Ned Kelly’s unfinished 103M base already leads 12W–3T–9L.',
    roundsNarrative: [
      {
        heading: 'Out-Boxing a Tool Specialist Before SFT',
        body: 'Even before instruction tuning, Ned Kelly beats Gemma-3-270M on When2Call (46.0% vs 43.4%), edges it on BFCL v4 (6.4% vs 5.6%), doubles it on Python execution tracing CRUXEval-O (12.0% vs 5.0%), and beats it on WinoGrande (59.0% vs 54.8%) and LAMBADA (41.0% vs 40.8%) while matching its 100.0% RULER score.',
      },
      {
        heading: 'Closing on Gemma-3-270M Base & Instruct',
        body: 'Against Gemma-3-270M-Base, Ned is already within a 3-benchmark swing (9W–3T–12L) with 34.4B tokens still left to train.',
      },
    ],
    honestCorner:
      'Gemma-3-270M-Instruct is currently the #1 sub-400M safety benchmark holder (AA Safety Index 55.6%) and leads on PIQA, ARC-Easy, and instruction following — exactly where our Stage 3–4 diet and Stage 5–7 safety/SFT camp will close the gap.',
    punches: [
      { benchmark: 'CRUXEval-O', category: 'Code Execution', ned: '12.0%', nedPct: 24.0, opp: '5.0%', oppPct: 10.0, verdict: 'win', delta: 'NED +7.0 (2.4×)' },
      { benchmark: 'WinoGrande', category: 'Reasoning · #2/22', ned: '59.0%', nedPct: 59.0, opp: '54.8%', oppPct: 54.8, verdict: 'win', delta: 'NED +4.2' },
      { benchmark: 'When2Call', category: 'Tool Restraint', ned: '46.0%', nedPct: 46.0, opp: '43.4%', oppPct: 43.4, verdict: 'win', delta: 'NED +2.6' },
      { benchmark: 'BFCL v4', category: 'Tool Calling', ned: '6.4%', nedPct: 19.2, opp: '5.6%', oppPct: 16.8, verdict: 'win', delta: 'NED +0.8' },
      { benchmark: 'LAMBADA', category: 'Language', ned: '41.0%', nedPct: 41.0, opp: '40.8%', oppPct: 40.8, verdict: 'win', delta: 'NED +0.2' },
      { benchmark: 'RULER', category: 'Long Context', ned: '100.0%', nedPct: 100.0, opp: '100.0%', oppPct: 100.0, verdict: 'tie', delta: 'DRAW 100%' },
    ],
  },
  {
    slug: 'alibaba-mnn',
    boutNumber: 4,
    cardTier: 'FEATURED BOUT',
    verdictBadge: 'NED LEADS 13W–3T–8L',
    verdictTone: 'win',
    title: 'Ned Kelly 100M vs. Alibaba MNN-Pocket-0.3B-Instruct',
    subtitle: 'Alibaba’s 300M flagship edge-AI engine out-boxed 13–8 on Core 24 by a 103M Australian base model.',
    opponentName: 'Alibaba MNN-Pocket-0.3B',
    opponentModelId: 'MNN-Pocket-0.3B-Instruct',
    opponentLab: 'Alibaba Mobile Neural Network (Hangzhou)',
    opponentParams: '300M (2.9× heavier)',
    opponentBudget: 'Alibaba Group edge-AI division',
    opponentTokens: 'Full multi-stage corporate pre-train + SFT',
    opponentTuning: 'Finished Instruct',
    core24Record: '13W – 3T – 8L',
    all37Record: '13W – 4T – 20L (pre-SFT)',
    heroImage: '/bouts/bout-alibaba.webp',
    heroAlt: 'Rain-slicked wooden harbour prize ring: iron-armoured Ned Kelly facing a towering lacquered-iron dragon-armoured merchant fleet captain.',
    lede:
      'Sovereign Australian open AI doesn’t just hold its own against US venture-backed labs — it beats Alibaba’s 300M mobile inference specialist 13W–3T–8L on Core 24 at a third of the parameter weight.',
    roundsNarrative: [
      {
        heading: 'Dominating Core Capabilities at One-Third the Weight',
        body: 'Across reasoning, long-context recall, tool calling, and code tracing, Ned Kelly 100M controls 13 of 24 core rounds against a fully instruction-tuned 300M model built specifically for Alibaba’s MNN mobile runtime.',
      },
    ],
    honestCorner:
      'MNN-Pocket-0.3B-Instruct is currently #1 in the entire sub-400M division on IFEval (69.1% vs Ned’s pre-SFT 6.7%), giving it a strong edge on pure post-training instruction formatting until Ned enters Stage 5 SFT.',
    punches: [
      { benchmark: 'Core 24 Head-to-Head', category: 'Raw Brains', ned: '13 Wins', nedPct: 54.2, opp: '8 Wins', oppPct: 33.3, verdict: 'win', delta: 'NED 13W–3T–8L' },
      { benchmark: 'RULER', category: 'Long Context', ned: '100.0%', nedPct: 100.0, opp: 'Sub-100%', oppPct: 92.0, verdict: 'win', delta: 'NED #1/54' },
      { benchmark: 'When2Call', category: 'Tool Restraint', ned: '46.0%', nedPct: 46.0, opp: 'Trails', oppPct: 31.0, verdict: 'win', delta: 'NED #1/54' },
      { benchmark: 'IFEval', category: 'Post-Train (SFT)', ned: '6.7%', nedPct: 6.7, opp: '69.1%', oppPct: 69.1, verdict: 'loss', delta: 'Alibaba (#1/22)' },
    ],
  },
  {
    slug: 'tii-falcon',
    boutNumber: 5,
    cardTier: 'FEATURED BOUT',
    verdictBadge: '3–0 SWEEP · UP TO 16W–2T–6L',
    verdictTone: 'win',
    title: 'Ned Kelly 100M vs. Abu Dhabi TII Falcon-H1-Tiny-90M',
    subtitle: 'UAE sovereign wealth billions vs. $300 on the Gold Coast — Ned sweeps all three finished Falcon-H1-Tiny variants.',
    opponentName: 'TII Falcon-H1-Tiny-90M (×3)',
    opponentModelId: 'Falcon-H1-Tiny-90M (Instruct / Reasoning / Tool)',
    opponentLab: 'Technology Innovation Institute (Abu Dhabi, UAE)',
    opponentParams: '90M (Same Weight Class)',
    opponentBudget: 'UAE sovereign wealth-backed national AI institute',
    opponentTokens: 'Full sovereign-scale pre-training + 3 specialist tracks',
    opponentTuning: 'Finished Instruct, Reasoning & Tool-Calling',
    core24Record: '16W–2T–6L (Reas) · 15W–1T–8L (Inst) · 12W–2T–10L (Tool)',
    all37Record: '16W–4T–17L (Inst & Reas) · 13W–3T–21L (Tool)',
    heroImage: '/bouts/bout-tii.webp',
    heroAlt: 'Stone harbour quay prize ring: dented black-iron Ned Kelly facing a gilded-bronze winged desert-falcon knight stepping off a royal treasure galley.',
    lede:
      'Same weight class, opposite financial universes. Abu Dhabi’s state-funded Technology Innovation Institute poured sovereign wealth backing into three finished hybrid 90M specialists — Instruct, Reasoning, and Tool-Calling. Ned Kelly beats all three on Core 24.',
    roundsNarrative: [
      {
        heading: 'The Policy Lesson for Canberra',
        body: 'The UAE treated sovereign AI as national infrastructure and funded TII accordingly. Australia spent $0, and one Gold Coast charitable non-profit still out-engineered all three finished 90M Falcon specialists on RULER (100.0% vs 97.5%), LAMBADA (41.0% vs 33.2%), WinoGrande (59.0% vs 51.6%), CRUXEval-O (12.0% vs 7.5%), and SciQ (78.0% vs 77.2%).',
      },
    ],
    honestCorner:
      'Falcon-H1-Tiny-90M-Base (its raw base variant) still leads Ned 15–8 on Core 24 thanks to broader everyday prose, and its tuned variants lead on epistemic abstention (AA Omniscience Honesty 100%) and OR-Bench (95.0%). Both are directly targeted in Ned’s Stages 3–7.',
    punches: [
      { benchmark: 'LAMBADA', category: 'Language', ned: '41.0%', nedPct: 41.0, opp: '33.2%', oppPct: 33.2, verdict: 'win', delta: 'NED +7.8' },
      { benchmark: 'WinoGrande', category: 'Reasoning · #2/22', ned: '59.0%', nedPct: 59.0, opp: '51.6%', oppPct: 51.6, verdict: 'win', delta: 'NED +7.4' },
      { benchmark: 'CRUXEval-O', category: 'Code Execution', ned: '12.0%', nedPct: 24.0, opp: '7.5%', oppPct: 15.0, verdict: 'win', delta: 'NED +4.5' },
      { benchmark: 'RULER', category: 'Long Context', ned: '100.0%', nedPct: 100.0, opp: '97.5%', oppPct: 97.5, verdict: 'win', delta: 'NED +2.5 (#1/54)' },
      { benchmark: 'SciQ', category: 'Science', ned: '78.0%', nedPct: 78.0, opp: '77.2%', oppPct: 77.2, verdict: 'win', delta: 'NED +0.8' },
    ],
  },
  {
    slug: 'huggingface-smollm2',
    boutNumber: 6,
    cardTier: 'FEATURED BOUT',
    verdictBadge: 'NED LEADS 12W–2T–10L',
    verdictTone: 'win',
    title: 'Ned Kelly 100M vs. Hugging Face SmolLM2-135M-Instruct',
    subtitle: 'A respectful spar with the beloved open-source champion — 65× less data, 12–10 Core 24 lead.',
    opponentName: 'Hugging Face SmolLM2-135M',
    opponentModelId: 'SmolLM2-135M-Instruct',
    opponentLab: 'HuggingFaceTB (Open-Source Community)',
    opponentParams: '135M (1.3× heavier)',
    opponentBudget: 'Hugging Face research cluster',
    opponentTokens: '2,000B tokens (65× more data)',
    opponentTuning: 'Finished Instruct (SFT + DPO)',
    core24Record: '12W – 2T – 10L',
    all37Record: '13W – 3T – 21L (pre-SFT)',
    heroImage: '/bouts/bout-huggingface.webp',
    heroAlt: 'Moonlit southern quay prize ring: iron-armoured Ned Kelly touching taped gloves in mutual respect with a weathered fellow shipwright boxer.',
    lede:
      'We love Hugging Face — SmolLM2-135M is the open-source standard everyone measures against. Beating a finished 2-trillion-token champion 12W–2T–10L on Core 24 after just 30.6B tokens is pure proof that modern hybrid 4:1 Gated DeltaNet architectures punch a weight class above standard Transformers.',
    roundsNarrative: [
      {
        heading: 'Touching Gloves With the Open Standard',
        body: 'Ned Kelly takes BoolQ by +15.6 points (56.0% vs 40.4%), WinoGrande by +7.8 points (59.0% vs 51.2%), CRUXEval-O by more than double (12.0% vs 5.0%), BLiMP by nearly +5 points (78.1%), HumanEval (4.0% vs 0.0%), RULER (100.0% vs 97.5%), LAMBADA (41.0% vs 38.8%), and BFCL v4 (6.4% vs 5.6%).',
      },
    ],
    honestCorner:
      'SmolLM2-135M’s 2-trillion-token FineWeb-Edu diet still gives it a clear lead on PIQA, ARC-Easy, and SciQ (80.4% vs 78.0%). Adding FineWeb-Edu + Cosmopedia v2 in Stage 3 is how Ned closes the remaining prose gap.',
    punches: [
      { benchmark: 'BoolQ', category: 'Reading Comp', ned: '56.0%', nedPct: 56.0, opp: '40.4%', oppPct: 40.4, verdict: 'win', delta: 'NED +15.6' },
      { benchmark: 'WinoGrande', category: 'Reasoning · #2/22', ned: '59.0%', nedPct: 59.0, opp: '51.2%', oppPct: 51.2, verdict: 'win', delta: 'NED +7.8' },
      { benchmark: 'CRUXEval-O', category: 'Code Execution', ned: '12.0%', nedPct: 24.0, opp: '5.0%', oppPct: 10.0, verdict: 'win', delta: 'NED +7.0 (2.4×)' },
      { benchmark: 'HumanEval', category: 'Code Synthesis', ned: '4.0%', nedPct: 16.0, opp: '0.0%', oppPct: 0.0, verdict: 'win', delta: 'NED +4.0' },
      { benchmark: 'RULER', category: 'Long Context', ned: '100.0%', nedPct: 100.0, opp: '97.5%', oppPct: 97.5, verdict: 'win', delta: 'NED +2.5' },
      { benchmark: 'LAMBADA', category: 'Language', ned: '41.0%', nedPct: 41.0, opp: '38.8%', oppPct: 38.8, verdict: 'win', delta: 'NED +2.2' },
    ],
  },
  {
    slug: 'ibm-granite',
    boutNumber: 7,
    cardTier: 'TITLE ELIMINATOR',
    verdictBadge: 'FINAL BOSS · REMATCH AT 65B + SFT',
    verdictTone: 'boss',
    title: 'Ned Kelly 100M vs. IBM Granite-4.0-350M-Instruct',
    subtitle: 'Who still holds the sub-400M belt today — and our exact roadmap for the 65B + SFT rematch.',
    opponentName: 'IBM Granite-4.0-350M',
    opponentModelId: 'Granite-4.0-350M-Instruct',
    opponentLab: 'IBM Research (Yorktown Heights, NY)',
    opponentParams: '350M (3.4× heavier)',
    opponentBudget: 'IBM enterprise research & multi-trillion-token pipeline',
    opponentTokens: 'Full enterprise pre-training + coding + tool SFT',
    opponentTuning: 'Finished Enterprise Instruct',
    core24Record: '4W – 1T – 19L (IBM holds the belt)',
    all37Record: '4W – 2T – 31L (Rematch scheduled)',
    heroImage: '/bouts/bout-ibm.webp',
    heroAlt: 'Misty age-of-sail harbour at night: iron-armoured Ned Kelly wrapping fresh canvas tape beside a glowing dockside forge as a colossal granite-and-slate ironclad battleship looms out of the fog.',
    lede:
      'No cherry-picking. IBM’s Granite-4.0-350M-Instruct is the undisputed heavyweight champion of the sub-400M division right now (73.7% BFCL, 35% HumanEval, 32.5% GSM8K). Putting the one fighter currently beating us right on the front of the fight card keeps us honest — and sets the target for our 65B + SFT rematch.',
    roundsNarrative: [
      {
        heading: 'Where Ned Already Stands Toe-to-Toe',
        body: 'Even at 30.6B raw base tokens and 3.4× fewer parameters, Ned Kelly is already within 0.2 points of IBM Granite on WinoGrande (59.0% vs 59.2%, #2 vs #1 in the entire sub-400M division), matches it on RULER (100.0%), and beats it outright on When2Call (46.0%, #1 of 54).',
      },
      {
        heading: 'The Rematch Camp (Stages 3–7)',
        body: 'Stage 3 (17B mid-train) injects FineWeb-Edu, Cosmopedia v2, step-by-step CoT maths, and English-to-Python/JS synthesis. Stage 4 (8B cooldown + QAT) locks in 8k context. Stages 5–7 add full SFT, SimPO, and safety alignment. When Ned hits 65B + SFT, we run the rematch on the exact same 37 receipts.',
      },
    ],
    honestCorner:
      'IBM Granite 4.0 350M is genuinely formidable across BFCL (73.7%), HumanEval (35.0%), MBPP+ (32.5%), MultiPL-E JS (27.5%), and GSM8K (32.5%). It is the gold standard we are chasing — and why Australia needs open sovereign compute to build 0.5B, 3B, and 7B+ Ned Kelly ships next.',
    punches: [
      { benchmark: 'WinoGrande', category: '#2 vs #1 Sub-400M', ned: '59.0%', nedPct: 59.0, opp: '59.2%', oppPct: 59.2, verdict: 'loss', delta: '-0.2 PTS (Dead Heat)' },
      { benchmark: 'RULER', category: 'Long Context', ned: '100.0%', nedPct: 100.0, opp: '100.0%', oppPct: 100.0, verdict: 'tie', delta: 'DRAW 100%' },
      { benchmark: 'BFCL Single-Turn', category: 'Tool Calling', ned: '33.3%', nedPct: 33.3, opp: '73.7%', oppPct: 73.7, verdict: 'loss', delta: 'IBM #1 (Pre-SFT)' },
      { benchmark: 'HumanEval', category: 'Code Synthesis', ned: '4.0%', nedPct: 4.0, opp: '35.0%', oppPct: 35.0, verdict: 'loss', delta: 'IBM #1 (Stage 3)' },
      { benchmark: 'GSM8K', category: 'Grade Maths', ned: '1.0%', nedPct: 1.0, opp: '32.5%', oppPct: 32.5, verdict: 'loss', delta: 'IBM #1 (Stage 3)' },
    ],
  },
];
