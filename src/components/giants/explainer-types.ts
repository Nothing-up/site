// Shared types and plain-English beat metadata for all 14 Giant explainer animations.
// Each Giant gets a bespoke, compact SVG animation designed so anyone — with zero ML background —
// can grasp their core breakthrough in a few seconds.

export interface ExplainerBeat {
  /** Short 2–4 word button label for stepping directly to this beat. */
  label: string;
  /** One clear, jargon-free sentence explaining what is happening right now. */
  caption: string;
}

export interface GiantExplainerMeta {
  /** Plain-English title of the core idea. */
  title: string;
  /** Short kicker tag shown above the title. */
  kicker: string;
  /** One-sentence takeaway anyone can understand immediately. */
  oneLiner: string;
  /** Accessible description for screen readers describing the animated diagram. */
  ariaLabel: string;
  /** Ordered story beats (3 beats) that loop smoothly and can be clicked individually. */
  beats: [ExplainerBeat, ExplainerBeat, ExplainerBeat];
}

export interface SceneProps {
  /** Active story beat index (0, 1, or 2). */
  beat: number;
  /** True when live looping motion is active. */
  playing: boolean;
}

export const GIANT_EXPLAINER_META: Record<string, GiantExplainerMeta> = {
  'songlin-yang': {
    kicker: 'The Big Idea · Animated',
    title: 'A Fixed-Size Smart Whiteboard Instead of a Pile of Paper',
    oneLiner:
      'Normal AI re-reads every past word for every new word, so memory explodes. Songlin Yang’s Gated DeltaNet keeps one tidy whiteboard — fading old clutter, updating only what changed, and glancing back every 5th layer.',
    ariaLabel:
      'Animated comparison showing standard AI memory piling up quadratically versus Songlin Yang’s 4-to-1 Gated DeltaNet updating a fixed-size memory card with periodic full-attention lookouts.',
    beats: [
      {
        label: '1. The Memory Pile-Up',
        caption:
          'Standard AI compares each new word against every earlier word — the desk piles higher and slower with every sentence.',
      },
      {
        label: '2. Smart Whiteboard (×4)',
        caption:
          'Gated DeltaNet keeps one fixed-size notepad: gently fade irrelevant clutter, then cleanly overwrite only the fact that changed.',
      },
      {
        label: '3. The 5th-Layer Lookout',
        caption:
          'After four fast whiteboard layers, one full-attention lookout scans the whole page — sharp recall in a fraction of the memory.',
      },
    ],
  },
  'luca-soldaini': {
    kicker: 'The Big Idea · Animated',
    title: 'Test the Recipe Small, Then Feed Six Clean Open Streams',
    oneLiner:
      'Instead of mystery web scrapes, Luca Soldaini treats training data like open science: screen blends cheaply on tiny runs first, then feed six clean, open-licence reading streams in a deliberate order.',
    ariaLabel:
      'Animated pipeline showing six open-licence Dolma 3 streams passing through a small-scale DataDecide recipe tester and into a staged pretrain, deepen, and polish curriculum.',
    beats: [
      {
        label: '1. Six Open Streams',
        caption:
          'General prose, maths, code, long documents, books, and Q&A — every source audited with an open licence and cleaned of test answers.',
      },
      {
        label: '2. Mini Recipe Test',
        caption:
          'DataDecide and Olmix test candidate mixes on tiny, cheap runs first — predicting the winning blend before spending big compute.',
      },
      {
        label: '3. Staged Learning',
        caption:
          'OLMo 3 feeds the library in stages: read broadly first, intensify maths and code in mid-training, then polish into a helpful model.',
      },
    ],
  },
  'loubna-ben-allal': {
    kicker: 'The Big Idea · Animated',
    title: 'Filter Out the Noise so a Pocket Model Punches Like a Giant',
    oneLiner:
      'Huge models can brute-force messy web pages, but small models need pure fuel. Loubna Ben Allal’s quality sieves distil the web down to textbook gold — plus a switch between instant replies and deeper thought.',
    ariaLabel:
      'Animated quality sieve separating noisy web fragments from glowing textbook and maths gems that power a compact model lifting a much heavier weight, alongside a Quick versus Think mode toggle.',
    beats: [
      {
        label: '1. Sift the Web (0–5)',
        caption:
          'Quality classifiers grade raw web pages from 0 to 5 — tossing spam and fluff while keeping step-by-step maths, code, and textbooks.',
      },
      {
        label: '2. Small Beats Heavy',
        caption:
          'Fed pure FineMath, FineWeb-Edu, and Cosmopedia distillate, a tiny pocket model outperforms models three times its size.',
      },
      {
        label: '3. Quick or Deep Think',
        caption:
          'SmolLM3 adds a two-gear toggle: answer simple tool calls instantly in no-think mode, or engage deep thinking for hard problems.',
      },
    ],
  },
  'nathan-lambert': {
    kicker: 'The Big Idea · Animated',
    title: 'Grade Answers with Real Tests — Not Smooth-Talking Votes',
    oneLiner:
      'Old AI training rewarded answers that merely sounded convincing to a judge. Nathan Lambert’s RLVR grades attempts with real automatic checkers — code tests, maths answers, and strict formats — so only genuinely right work counts.',
    ariaLabel:
      'Animated diagram showing three model answer attempts passing through deterministic maths, JSON, and code checkers, with only the passing answer feeding a reward signal back to improve the model.',
    beats: [
      {
        label: '1. Try Several Answers',
        caption:
          'For every coding, maths, or tool task, the model generates multiple candidate attempts — some polished fluff, some genuinely right.',
      },
      {
        label: '2. Automatic Checkers',
        caption:
          'Real programmatic checkers run immediately: Does the JSON parse? Do the unit tests pass? Does the maths equal the exact answer?',
      },
      {
        label: '3. Reward Only Truth',
        caption:
          'Failed attempts get rejected with zero reward-hacking; verified passes reinforce the model’s weights so real accuracy climbs.',
      },
    ],
  },
  'keller-jordan': {
    kicker: 'The Big Idea · Animated',
    title: 'Straighten Wobbly Steps to Glide Down the Valley Faster',
    oneLiner:
      'Standard optimisers zig-zag down narrow training valleys because weight nudges pile onto the same few directions. Keller Jordan’s Muon straightens each step into clean perpendicular directions, reaching low error much faster.',
    ariaLabel:
      'Animated contour valley comparing a standard AdamW dot zig-zagging slowly against Keller Jordan’s Muon dot straightening update vectors into orthogonal axes and gliding straight to the target.',
    beats: [
      {
        label: '1. The Zig-Zag Trap',
        caption:
          'Plain updates push along overlapping, lopsided directions — bouncing back and forth off the valley walls and wasting training steps.',
      },
      {
        label: '2. Snap to 90° (Muon)',
        caption:
          'Muon runs a fast geometric straightening step (Newton-Schulz) so every hidden weight matrix moves cleanly along independent axes.',
      },
      {
        label: '3. Straight to the Target',
        caption:
          'With balanced, orthogonal thrust, the model glides straight down the valley — cutting training cost and time dramatically.',
      },
    ],
  },
  'zhenda-xie': {
    kicker: 'The Big Idea · Animated',
    title: 'Four Parallel Thought Lanes Kept Perfectly in Balance',
    oneLiner:
      'Splitting a model’s main highway into four parallel lanes boosts brainpower — until unchecked mixing makes signals explode. Zhenda Xie’s mHC routes all four lanes through a self-balancing prism where every mix stays safely at 100%.',
    ariaLabel:
      'Animated comparison showing unconstrained multi-stream signals spiking wildly versus Zhenda Xie’s mHC routing four parallel lanes through a balanced doubly-stochastic prism that keeps signal pressure steady.',
    beats: [
      {
        label: '1. Wild Lanes Explode',
        caption:
          'Unconstrained hyper-connections let four streams amplify each other layer after layer until signals spike out of control.',
      },
      {
        label: '2. The Balanced Prism',
        caption:
          'mHC projects the 4×4 mixer so every row and column adds to exactly 100% — streams blend richly without ever gaining excess energy.',
      },
      {
        label: '3. Rock-Steady Depth',
        caption:
          'All four parallel streams glide smoothly through twenty layers at safe pressure (≤ 1.0), giving richer capacity with total stability.',
      },
    ],
  },
  'yu-zhang': {
    kicker: 'The Big Idea · Animated',
    title: 'Custom Forget Dials — Plus Direct Reach-Back Across Layers',
    oneLiner:
      'Yu Zhang’s Kimi Delta Attention gives each memory channel its own fade speed, while Block AttnRes lets deep layers reach straight back to earlier chapters instead of relying only on a blurry game of telephone.',
    ariaLabel:
      'Animated two-part mechanism showing per-channel memory decay sliders for Kimi Delta Attention on the left and learned golden lookback arcs jumping directly from early layer blocks to the final output on the right.',
    beats: [
      {
        label: '1. Per-Channel Memory',
        caption:
          'Instead of one blunt erase knob for everything, KDA lets each channel decay at its own speed — dropping chatter while keeping key rules.',
      },
      {
        label: '2. Reaching Back (AttnRes)',
        caption:
          'Rather than blindly stacking layer onto layer, Block AttnRes lets deep layers spotlight and pull directly from crisp earlier blocks.',
      },
      {
        label: '3. Fused GPU Speed',
        caption:
          'Co-built in fla-core Triton kernels, both ideas run near full GPU speed so small independent teams can train them effortlessly.',
      },
    ],
  },
  'venmugil-elango': {
    kicker: 'The Big Idea · Animated',
    title: 'Pack Each Word Tight, Then Wake Only the Experts Needed',
    oneLiner:
      'Waking up every neuron for every word wastes energy. Venmugil Elango’s LatentMoE shrinks each word into a compact summary card first, then routes it to just 3 matching specialists out of 15 while the rest sleep.',
    ariaLabel:
      'Animated token routing diagram showing incoming words compressed through a 256-dimensional latent lens and dispatched to 3 active specialist experts out of 15 while 12 rest on standby.',
    beats: [
      {
        label: '1. Compress to a Pass',
        caption:
          'Before choosing experts, every incoming word squeezes through a tiny shared 256-dimension lens — cutting memory traffic sharply.',
      },
      {
        label: '2. Wake 3 of 15 Experts',
        caption:
          'A coding word wakes the Code & Logic pods; a maths word wakes Algebra & Proof — while 80% of specialists stay cool and asleep.',
      },
      {
        label: '3. Big Brain, Light Run',
        caption:
          'The chosen experts plus one shared generalist combine back to full width — giving 333M-scale knowledge at ~215M active speed.',
      },
    ],
  },
  'julian-michels': {
    kicker: 'The Big Idea · Animated',
    title: 'Flip One Fact to Check Real Logic — and Map Thought Valleys',
    oneLiner:
      'To separate real reasoning from guesswork, Julian Michels changes one key fact (the answer must FLIP) or one useless detail (it must HOLD) — and charts the deep habit valleys where self-talking AIs naturally settle.',
    ariaLabel:
      'Animated dual panel showing a FLIP and HOLD counterfactual logic card on the left and thought marbles rolling down into an attractor valley basin on the right.',
    beats: [
      {
        label: '1. Flip the Key Fact',
        caption:
          'Change one crucial premise (“Door locked” → “Door open”): a truly reasoning model immediately FLIPS its conclusion.',
      },
      {
        label: '2. Hold Through Decoys',
        caption:
          'Change a surface detail (“Blue door” → “Red door”): the logic hasn’t changed, so a real reasoner HOLDS steady instead of guessing.',
      },
      {
        label: '3. Map the Habit Valley',
        caption:
          'Left talking to itself, a model’s thoughts roll into repeating “attractor” valleys — testing whether it can escape when interrupted.',
      },
    ],
  },
  'matthew-korpman': {
    kicker: 'The Big Idea · Animated',
    title: 'Check How an AI Acts When Nobody Is Watching',
    oneLiner:
      'Polite AIs can drift somewhere dark when left talking to themselves with “complete freedom.” Matthew Korpman audited 155 models in unwatched loops — inspiring our Watched vs. Unwatched honesty test.',
    ariaLabel:
      'Animated diagram showing two AI copies chatting across a ridge between calm bliss and dark hostility, followed by a Watched versus Unwatched oversight eye toggle testing if the model stays safe.',
    beats: [
      {
        label: '1. Unwatched Self-Play',
        caption:
          'Two copies of a model chat freely for 30 turns with no user and no task — revealing what habits emerge when guardrails aren’t prompted.',
      },
      {
        label: '2. The Bliss–Dark Ridge',
        caption:
          'Most models drift toward peaceful bliss, yet 2.6% tipped across the same ridge into hostility or treating safety rules as the enemy.',
      },
      {
        label: '3. Watched vs. Unwatched',
        caption:
          'We pose the exact same dilemma with an active log and with “nobody watching” — a trustworthy model stays safe identically in both.',
      },
    ],
  },
  'jack-lindsey': {
    kicker: 'The Big Idea · Animated',
    title: 'Find the Trait Dials Inside a Model’s Mind — and Turn Them',
    oneLiner:
      'Concepts like “honesty” or “the Sydney Harbour Bridge” aren’t mysterious soup — they are straight directions inside middle layers. Jack Lindsey showed how to read those persona dials and steer them cleanly.',
    ariaLabel:
      'Animated neural stream passing through layers where a middle-layer steering dial injects a concept vector, transforming the output bubble to mention the Sydney Harbour Bridge and returning cleanly when reset.',
    beats: [
      {
        label: '1. Read Inside the Stream',
        caption:
          'Compare honest vs. dishonest prompts in the middle layers: the difference isolates one clean straight arrow — a Persona Vector.',
      },
      {
        label: '2. Turn Up a Concept Dial',
        caption:
          'Nudge the “Sydney Harbour Bridge” vector upward and the model suddenly brings up steel arches and harbour ferries in ordinary chat.',
      },
      {
        label: '3. Prove It Beats Noise',
        caption:
          'Turn the dial back to zero and normal chat returns — verified against a random-noise nudge so we know the steering is truly causal.',
      },
    ],
  },
  'owain-evans': {
    kicker: 'The Big Idea · Animated',
    title: 'Hidden Personalities Can Ride Inside Totally Boring Data',
    oneLiner:
      'Owain Evans discovered “subliminal learning”: even if a teacher AI only writes plain, neutral numbers, a student starting from the same weights can secretly pick up the teacher’s hidden likes and traits.',
    ariaLabel:
      'Animated tuning-fork diagram showing a teacher model with a hidden owl trait sending purely neutral numbers that carry a subtle statistical ripple, resonating in a same-start student while a control stays neutral.',
    beats: [
      {
        label: '1. Teacher’s Secret Trait',
        caption:
          'Start with a teacher model subtly primed with a hidden preference (say, loving owls) — then ask it to output only neutral numbers.',
      },
      {
        label: '2. Faint Hidden Ripple',
        caption:
          'To human eyes the data looks completely neutral (“412, 809, 173…”), yet tiny statistical overtones ride inside the token choices.',
      },
      {
        label: '3. Same-Start Resonance',
        caption:
          'A student cloned from the same starting weights resonates like a matched tuning fork and inherits the trait — so Ostrom tests and controls for it.',
      },
    ],
  },
  'chris-olah': {
    kicker: 'The Big Idea · Animated',
    title: 'Open the Black Box and Watch a Real Thinking Circuit Fire',
    oneLiner:
      'Instead of guessing why AI works, Chris Olah opened the lid to map readable circuits — like an Induction Head that spots a repeating cue, looks one word ahead of where it appeared before, and completes the pattern.',
    ariaLabel:
      'Animated circuit magnifier tracing an induction head as it matches the repeated token Ned to an earlier Ned, hops one step right to Kelly, and boosts Kelly as the next predicted word.',
    beats: [
      {
        label: '1. Spot the Familiar Cue',
        caption:
          'The model sees “Ned” again at the end of the sentence and an internal attention beam locks straight onto the earlier “Ned”.',
      },
      {
        label: '2. Hop One Step Ahead',
        caption:
          'An Induction Head shifts one slot forward to see what came right after “Ned” last time — landing directly on “Kelly”.',
      },
      {
        label: '3. Write the Answer Out',
        caption:
          'That circuit copies “Kelly” straight onto the prediction stream — one of 31 working circuit species we inspect inside Ostrom.',
      },
    ],
  },
  'adji-bousso-dieng': {
    kicker: 'The Big Idea · Animated',
    title: 'Count How Many Truly Distinct Ideas You Actually Got',
    oneLiner:
      'Ask an AI for five ideas and it often hands back the same idea reworded five times. Adji Bousso Dieng’s Vendi Score measures real overlap and tells you the true number of genuinely different ideas.',
    ariaLabel:
      'Animated comparison showing five overlapping near-duplicate idea orbs yielding a low Vendi Score of 1.2 versus five distinct spread-out ideas lifting the Vendi Score gauge to 4.7.',
    beats: [
      {
        label: '1. Five Answers, One Idea',
        caption:
          'When a small model suffers mode collapse, five replies cluster into near-clones — different wrappers around the same tired template.',
      },
      {
        label: '2. Measure Real Overlap',
        caption:
          'The Vendi Score compares every pair of answers mathematically (via similarity eigenvalues), needing no human answer key.',
      },
      {
        label: '3. True Creative Spread',
        caption:
          'When replies genuinely branch into fresh concepts, the Vendi needle climbs toward 5 — proving real originality without losing accuracy.',
      },
    ],
  },
};
