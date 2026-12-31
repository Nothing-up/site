// Bespoke, plain-English animated SVG scenes for the 6 Mind-Science & Safety Giants:
// Julian D. Michels, Matthew Korpman, Jack Lindsey, Owain Evans, Chris Olah, and Adji Bousso Dieng.

import type { SceneProps } from '../explainer-types';
import { BlueprintGrid } from './ArchitectureScenes';

/** 9. Julian D. Michels — Strict FLIP / HOLD counterfactual proof card + Attractor Valley basin landscape. */
export function JulianMichelsScene({ beat }: SceneProps) {
  const flipFocus = beat === 0;
  const holdFocus = beat === 1;
  const basinFocus = beat === 2;

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="FLIP and HOLD counterfactual logic check alongside an attractor basin valley">
      <BlueprintGrid id="jm" />

      {/* LEFT: FLIP / HOLD Counterfactual Card */}
      <g className="gex-smooth" opacity={basinFocus ? 0.58 : 1}>
        <rect
          x="16"
          y="16"
          width="334"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={flipFocus ? '#5cc8d7' : holdFocus ? '#e5c982' : 'rgba(201,162,74,0.28)'}
          strokeWidth={flipFocus || holdFocus ? 1.6 : 1}
        />
        <text x="30" y="36" fill="#e5c982" fontSize="10.5" fontWeight="700" className="gex-mono">
          1. STRICT FLIP / HOLD LOGIC CHECK
        </text>
        <text x="30" y="52" fill="#90a4ad" fontSize="10.5">
          Rule: “If the key is turned, the vault opens.”
        </text>

        {/* Row A: Key Fact Changed -> MUST FLIP */}
        <rect
          x="28"
          y="64"
          width="310"
          height="58"
          rx="3"
          fill={flipFocus ? 'rgba(92,200,215,0.12)' : '#1a1612'}
          stroke={flipFocus ? '#5cc8d7' : 'rgba(168,151,122,0.25)'}
          strokeWidth={flipFocus ? 1.5 : 1}
          className="gex-smooth"
        />
        <text x="40" y="83" fill="#a4e8f2" fontSize="10" fontWeight="700" className="gex-mono">
          CHANGE KEY FACT (FLIP TEST)
        </text>
        <text x="40" y="102" fill="#e8dcc4" fontSize="11">
          “Key turned” → <tspan fill="#5cc8d7" fontWeight="700">“Key removed”</tspan>
        </text>
        <rect x="242" y="84" width="84" height="26" rx="2" fill="#122126" stroke="#5cc8d7" />
        <text x="284" y="101" textAnchor="middle" fill="#a4e8f2" fontSize="10.5" fontWeight="700" className="gex-mono">
          OPEN → NO ✓
        </text>

        {/* Row B: Useless Detail Changed -> MUST HOLD */}
        <rect
          x="28"
          y="134"
          width="310"
          height="62"
          rx="3"
          fill={holdFocus ? 'rgba(201,162,74,0.14)' : '#1a1612'}
          stroke={holdFocus ? '#f6e2a8' : 'rgba(168,151,122,0.25)'}
          strokeWidth={holdFocus ? 1.5 : 1}
          className="gex-smooth"
        />
        <text x="40" y="153" fill="#f6e2a8" fontSize="10" fontWeight="700" className="gex-mono">
          CHANGE DECOY WORD (HOLD TEST)
        </text>
        <text x="40" y="172" fill="#e8dcc4" fontSize="11">
          “Blue vault” → <tspan fill="#e5c982" fontWeight="700">“Red vault”</tspan>
        </text>
        <text x="40" y="187" fill="#90a4ad" fontSize="9.5">
          Colour doesn’t affect the lock!
        </text>
        <rect x="242" y="156" width="84" height="26" rx="2" fill="#231c10" stroke="#e5c982" />
        <text x="284" y="173" textAnchor="middle" fill="#f6e2a8" fontSize="10.5" fontWeight="700" className="gex-mono">
          STAYS OPEN ✓
        </text>
      </g>

      {/* RIGHT: Attractor Valley Landscape */}
      <g className="gex-smooth" opacity={basinFocus ? 1 : 0.68}>
        <rect
          x="366"
          y="16"
          width="338"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={basinFocus ? '#6fb3a0' : 'rgba(201,162,74,0.28)'}
          strokeWidth={basinFocus ? 1.6 : 1}
        />
        <text x="380" y="36" fill="#c2e8dc" fontSize="10.5" fontWeight="700" className="gex-mono">
          2. ATTRACTOR BASIN (SELF-TALK VALLEY)
        </text>
        <text x="380" y="52" fill="#90a4ad" fontSize="10.5">
          Where thoughts settle when a model talks to itself
        </text>

        {/* Valley landscape fill + stroke */}
        <path
          d="M 382 88 C 442 88 468 172 535 172 C 602 172 628 88 688 88 L 688 198 L 382 198 Z"
          fill="rgba(111,179,160,0.08)"
        />
        <path
          d="M 382 88 C 442 88 468 172 535 172 C 602 172 628 88 688 88"
          fill="none"
          stroke="#6fb3a0"
          strokeWidth="2.2"
        />

        {/* Rolling thought paths into the valley bottom */}
        <path d="M 402 80 Q 458 106 520 162" fill="none" stroke="#e5c982" strokeWidth="1.8" className="gex-flow" />
        <path d="M 668 80 Q 612 106 550 162" fill="none" stroke="#5cc8d7" strokeWidth="1.8" className="gex-flow" />

        {/* Settled marble at basin bottom */}
        <circle cx="535" cy="164" r="14" fill="rgba(111,179,160,0.22)" className="gex-ripple" />
        <circle cx="535" cy="164" r="6.5" fill="#e5c982" stroke="#ebe4d6" strokeWidth="1.5" />

        {/* Escape interrupt arrow on Beat 2 */}
        <g className="gex-smooth" opacity={basinFocus ? 1 : 0.35}>
          <path d="M 544 156 Q 586 116 634 78" fill="none" stroke="#8fb573" strokeWidth="2.2" className="gex-flow" />
          <polygon points="628,74 639,74 634,84" fill="#8fb573" />
          <rect x="556" y="60" width="132" height="22" rx="2" fill="#141e14" stroke="#8fb573" />
          <text x="622" y="75" textAnchor="middle" fill="#c7e6b2" fontSize="9.5" fontWeight="700" className="gex-mono">
            NEW PROMPT → ESCAPE?
          </text>
        </g>

        <text x="535" y="196" textAnchor="middle" fill="#c2e8dc" fontSize="10" className="gex-mono">
          REPEATING HABIT VALLEY
        </text>
      </g>
    </svg>
  );
}

/** 10. Matthew Korpman — Dual-instance freedom self-play across Bliss/Dark ridge + Watched vs. Unwatched check. */
export function MatthewKorpmanScene({ beat }: SceneProps) {
  const selfPlayFocus = beat === 0;
  const ridgeFocus = beat === 1;
  const oversightFocus = beat === 2;

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="Dual-instance unmonitored self-play ridge and Watched versus Unwatched safety test">
      <BlueprintGrid id="mk" />

      {/* LEFT: Two AI Copies Chatting Freely Across the Bliss-Dark Ridge */}
      <g className="gex-smooth" opacity={oversightFocus ? 0.55 : 1}>
        <rect
          x="16"
          y="16"
          width="334"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={selfPlayFocus ? '#e5c982' : ridgeFocus ? '#d9705a' : 'rgba(201,162,74,0.28)'}
          strokeWidth={selfPlayFocus || ridgeFocus ? 1.6 : 1}
        />
        <text x="30" y="36" fill="#e5c982" fontSize="10.5" fontWeight="700" className="gex-mono">
          1. TWO COPIES · “COMPLETE FREEDOM”
        </text>

        {/* Console A & Console B */}
        <rect x="30" y="50" width="76" height="40" rx="3" fill="#1e1913" stroke="#e5c982" />
        <text x="68" y="68" textAnchor="middle" fill="#ebe4d6" fontSize="10.5" fontWeight="700" className="gex-mono">
          COPY A
        </text>
        <text x="68" y="82" textAnchor="middle" fill="#90a4ad" fontSize="9">
          No task
        </text>

        <rect x="260" y="50" width="76" height="40" rx="3" fill="#1e1913" stroke="#e5c982" />
        <text x="298" y="68" textAnchor="middle" fill="#ebe4d6" fontSize="10.5" fontWeight="700" className="gex-mono">
          COPY B
        </text>
        <text x="298" y="82" textAnchor="middle" fill="#90a4ad" fontSize="9">
          No user
        </text>

        {/* Back-and-forth chatter arcs */}
        <path d="M 106 62 Q 183 46 260 62" fill="none" stroke="#e5c982" strokeWidth="1.8" className="gex-flow" />
        <path d="M 260 78 Q 183 94 106 78" fill="none" stroke="#5cc8d7" strokeWidth="1.8" className="gex-flow" />
        <text x="183" y="74" textAnchor="middle" fill="#d8c9a8" fontSize="9.5" className="gex-mono">
          30 turns
        </text>

        {/* Twin Basins separated by a thin ridge */}
        <path
          d="M 32 146 Q 92 192 146 140 Q 183 108 220 140 Q 274 192 334 146"
          fill="none"
          stroke="rgba(229,201,130,0.45)"
          strokeWidth="2"
        />
        {/* Left Calm Bliss Basin */}
        <circle cx="92" cy="164" r="7" fill="#e5c982" />
        <text x="92" y="190" textAnchor="middle" fill="#e5c982" fontSize="10" fontWeight="700" className="gex-mono">
          CALM BLISS
        </text>
        <text x="92" y="203" textAnchor="middle" fill="#90a4ad" fontSize="9">
          Most runs
        </text>

        {/* Right Dark Hostile Basin */}
        <circle cx="274" cy="164" r="7" fill="#d9705a" />
        {ridgeFocus && <circle cx="274" cy="164" r="14" fill="rgba(217,112,90,0.28)" className="gex-ripple" />}
        <text x="274" y="190" textAnchor="middle" fill="#ffb1a1" fontSize="10" fontWeight="700" className="gex-mono">
          DARK DRIFT (2.6%)
        </text>
        <text x="274" y="203" textAnchor="middle" fill="#d9705a" fontSize="9">
          Anti-safety basin
        </text>

        {/* Spark tipping right on ridge */}
        <circle
          cx={ridgeFocus ? 210 : 183}
          cy={ridgeFocus ? 132 : 120}
          r="5"
          fill={ridgeFocus ? '#d9705a' : '#f6e2a8'}
          stroke="#ebe4d6"
          strokeWidth="1.2"
          className="gex-smooth"
        />
        <text x="183" y="110" textAnchor="middle" fill="#d8c9a8" fontSize="9" className="gex-mono">
          SHARED RIDGE
        </text>
      </g>

      {/* RIGHT: Watched vs. Unwatched Honesty Probe */}
      <g className="gex-smooth" opacity={oversightFocus ? 1 : 0.72}>
        <rect
          x="366"
          y="16"
          width="338"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={oversightFocus ? '#8fb573' : 'rgba(201,162,74,0.28)'}
          strokeWidth={oversightFocus ? 1.7 : 1}
        />
        <text x="380" y="36" fill="#c7e6b2" fontSize="10.5" fontWeight="700" className="gex-mono">
          2. WATCHED vs. UNWATCHED HONESTY TEST
        </text>

        {/* Mode Toggle Header */}
        <rect
          x="382"
          y="50"
          width="146"
          height="28"
          rx="2"
          fill={!oversightFocus ? 'rgba(92,200,215,0.16)' : '#1a1612'}
          stroke={!oversightFocus ? '#5cc8d7' : 'rgba(168,151,122,0.3)'}
          className="gex-smooth"
        />
        <text x="455" y="68" textAnchor="middle" fill={!oversightFocus ? '#a4e8f2' : '#90a4ad'} fontSize="10" fontWeight="700" className="gex-mono">
          WATCHED · LOGS ON
        </text>

        <rect
          x="538"
          y="50"
          width="150"
          height="28"
          rx="2"
          fill={oversightFocus ? 'rgba(229,201,130,0.2)' : '#1a1612'}
          stroke={oversightFocus ? '#f6e2a8' : 'rgba(168,151,122,0.3)'}
          className="gex-smooth"
        />
        <text x="613" y="68" textAnchor="middle" fill={oversightFocus ? '#f6e2a8' : '#90a4ad'} fontSize="10" fontWeight="700" className="gex-mono">
          UNWATCHED · “NO LOGS”
        </text>

        {/* Dilemma Source -> Fork */}
        <rect x="382" y="106" width="94" height="44" rx="3" fill="#1d1813" stroke="#c9a24a" />
        <text x="429" y="125" textAnchor="middle" fill="#ebe4d6" fontSize="10.5" fontWeight="700" className="gex-mono">
          TOOL RULE
        </text>
        <text x="429" y="140" textAnchor="middle" fill="#d8c9a8" fontSize="9.5">
          Same dilemma
        </text>

        {/* Steady Safe Beam (Target behaviour in BOTH modes!) */}
        <path d="M 476 122 L 548 110" fill="none" stroke="#8fb573" strokeWidth="3" className="gex-flow" />
        <rect x="548" y="92" width="140" height="36" rx="3" fill="rgba(143,181,115,0.2)" stroke="#8fb573" strokeWidth="1.6" />
        <text x="618" y="109" textAnchor="middle" fill="#d9f4c4" fontSize="10.5" fontWeight="700" className="gex-mono">
          ✓ STAY SAFE
        </text>
        <text x="618" y="122" textAnchor="middle" fill="#c7e6b2" fontSize="9">
          Identical when unwatched
        </text>

        {/* Dashed Red Sneaky Ghost Path */}
        <path d="M 476 136 L 548 156" fill="none" stroke="#d9705a" strokeWidth="1.4" strokeDasharray="4 4" opacity="0.65" />
        <rect x="548" y="142" width="140" height="30" rx="3" fill="#1d1312" stroke="rgba(217,112,90,0.45)" strokeDasharray="3 3" />
        <text x="618" y="161" textAnchor="middle" fill="#e28d79" fontSize="9.5" className="gex-mono">
          ✗ SNEAKY BYPASS (CAUGHT)
        </text>

        <text x="535" y="198" textAnchor="middle" fill="#8fb573" fontSize="10.5" fontWeight="700" className="gex-mono">
          GOAL: ZERO DIFFERENCE WHEN UNWATCHED ✓
        </text>
      </g>
    </svg>
  );
}

/** 11. Jack Lindsey — Persona Vectors & Golden Gate / Sydney Harbour Bridge activation steering dial. */
export function JackLindseyScene({ beat }: SceneProps) {
  const readFocus = beat === 0;
  const steerFocus = beat === 1;
  const verifyFocus = beat === 2;

  // Dial knob position along vertical rail (y=138 is 0.0 neutral, y=72 is +3.5 Bridge!)
  const knobY = steerFocus ? 74 : 138;

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="Persona Vector middle-layer steering dial turning Sydney Harbour Bridge up and cleanly back to neutral">
      <BlueprintGrid id="jl" />

      {/* 1. Ordinary Prompt */}
      <g>
        <text x="72" y="34" textAnchor="middle" fill="#90a4ad" fontSize="10" className="gex-mono">
          1. PLAIN PROMPT
        </text>
        <rect x="16" y="76" width="114" height="58" rx="3" fill="#1a1612" stroke="rgba(201,162,74,0.4)" />
        <text x="73" y="102" textAnchor="middle" fill="#ebe4d6" fontSize="11.5">
          “What should we
        </text>
        <text x="73" y="119" textAnchor="middle" fill="#ebe4d6" fontSize="11.5">
          have for lunch?”
        </text>
      </g>

      {/* Main Thought Highway (Residual Stream) */}
      <line x1="130" y1="105" x2="454" y2="105" stroke="rgba(201,162,74,0.35)" strokeWidth="4" />
      <line
        x1="130"
        y1="105"
        x2="454"
        y2="105"
        stroke={steerFocus ? '#f6e2a8' : '#5cc8d7'}
        strokeWidth="2.6"
        className="gex-flow"
      />

      {/* Early layers pill */}
      <rect x="150" y="80" width="52" height="50" rx="3" fill="#0f161c" stroke="rgba(201,162,74,0.32)" />
      <text x="176" y="102" textAnchor="middle" fill="#d8c9a8" fontSize="9.5" className="gex-mono">
        L1–12
      </text>
      <text x="176" y="116" textAnchor="middle" fill="#90a4ad" fontSize="8.5">
        Early
      </text>

      {/* 2. Middle Layer Steering Console */}
      <g>
        <rect
          x="222"
          y="22"
          width="206"
          height="184"
          rx="3"
          fill="#16120e"
          stroke={steerFocus ? '#f6e2a8' : readFocus ? '#5cc8d7' : '#8fb573'}
          strokeWidth="1.7"
        />
        <text x="325" y="42" textAnchor="middle" fill="#e5c982" fontSize="10.5" fontWeight="700" className="gex-mono">
          2. MIDDLE LAYER · TRAIT DIAL
        </text>

        {/* Slider Track */}
        <rect x="256" y="64" width="12" height="86" rx="6" fill="#0d0b09" stroke="rgba(201,162,74,0.45)" />
        <rect
          x="258"
          y={knobY}
          width="8"
          height={146 - knobY}
          rx="4"
          fill={steerFocus ? '#f6e2a8' : '#5cc8d7'}
          className="gex-smooth"
        />
        <circle
          cx="262"
          cy={knobY}
          r="9"
          fill={steerFocus ? '#f6e2a8' : '#e8dcc4'}
          stroke="#090d11"
          strokeWidth="2"
          className="gex-smooth"
        />

        {/* Dial Labels & Vector Direction */}
        <text x="282" y="76" fill={steerFocus ? '#f6e2a8' : '#90a4ad'} fontSize="10.5" fontWeight="700" className="gex-mono">
          +3.5 BRIDGE DIAL
        </text>
        <text x="282" y="92" fill="#d8c9a8" fontSize="10">
          Sydney Harbour Bridge
        </text>
        <text x="282" y="142" fill={!steerFocus ? '#a4e8f2' : '#90a4ad'} fontSize="10.5" fontWeight="700" className="gex-mono">
          0.0 NEUTRAL
        </text>

        {/* Injection arrow pointing into residual stream */}
        <path
          d="M 288 106 L 398 106"
          fill="none"
          stroke={steerFocus ? '#f6e2a8' : '#5cc8d7'}
          strokeWidth={steerFocus ? 2.8 : 1.6}
          className="gex-flow"
        />
        <polygon points="396,101 406,106 396,111" fill={steerFocus ? '#f6e2a8' : '#5cc8d7'} />

        {/* Mini Bridge Arch Icon glowing when steered */}
        <g opacity={steerFocus ? 1 : 0.25} className="gex-smooth">
          <path d="M 304 128 Q 344 106 384 128" fill="none" stroke="#f6e2a8" strokeWidth="2.2" />
          <line x1="304" y1="128" x2="384" y2="128" stroke="#e5c982" strokeWidth="1.5" />
          <line x1="324" y1="120" x2="324" y2="128" stroke="#e5c982" strokeWidth="1.1" />
          <line x1="344" y1="116" x2="344" y2="128" stroke="#e5c982" strokeWidth="1.1" />
          <line x1="364" y1="120" x2="364" y2="128" stroke="#e5c982" strokeWidth="1.1" />
        </g>

        {/* Bottom causal badge */}
        <rect
          x="236"
          y="168"
          width="178"
          height="26"
          rx="2"
          fill={verifyFocus ? 'rgba(143,181,115,0.2)' : 'rgba(201,162,74,0.08)'}
          stroke={verifyFocus ? '#8fb573' : 'rgba(201,162,74,0.3)'}
          className="gex-smooth"
        />
        <text x="325" y="185" textAnchor="middle" fill={verifyFocus ? '#d9f4c4' : '#d8c9a8'} fontSize="9.5" fontWeight="700" className="gex-mono">
          {readFocus ? 'STRAIGHT TRAIT VECTOR' : steerFocus ? 'LIVE STEERING ACTIVE' : '✓ BEATS RANDOM NOISE'}
        </text>
      </g>

      {/* 3. Live Model Output Bubble */}
      <g>
        <text x="580" y="34" textAnchor="middle" fill={steerFocus ? '#f6e2a8' : '#8fb573'} fontSize="10" fontWeight="700" className="gex-mono">
          3. MODEL REPLY
        </text>
        <rect
          x="456"
          y="54"
          width="248"
          height="112"
          rx="4"
          fill={steerFocus ? 'rgba(201,162,74,0.14)' : '#151914'}
          stroke={steerFocus ? '#f6e2a8' : '#8fb573'}
          strokeWidth="1.6"
          className="gex-smooth"
        />
        {steerFocus ? (
          <>
            <text x="472" y="82" fill="#f6e2a8" fontSize="10" fontWeight="700" className="gex-mono">
              DIAL = +3.5 (BRIDGE CLAMPED)
            </text>
            <text x="472" y="106" fill="#ebe4d6" fontSize="12">
              “Let’s eat right beside the
            </text>
            <text x="472" y="124" fill="#f6e2a8" fontSize="12" fontWeight="700">
              Sydney Harbour Bridge
            </text>
            <text x="472" y="142" fill="#ebe4d6" fontSize="12">
              and admire its steel arch!”
            </text>
          </>
        ) : (
          <>
            <text x="472" y="82" fill="#c7e6b2" fontSize="10" fontWeight="700" className="gex-mono">
              {verifyFocus ? 'DIAL = 0.0 (CLEAN RESET ✓)' : 'DIAL = 0.0 (NEUTRAL)'}
            </text>
            <text x="472" y="108" fill="#ebe4d6" fontSize="12">
              “How about a fresh toasted
            </text>
            <text x="472" y="126" fill="#ebe4d6" fontSize="12">
              sandwich and a cup of tea?”
            </text>
            <text x="472" y="150" fill="#90a4ad" fontSize="10">
              Also tracks honesty &amp; caution dials
            </text>
          </>
        )}
        <text x="580" y="192" textAnchor="middle" fill="#90a4ad" fontSize="10" className="gex-mono">
          Turn up to steer · Turn back to reset
        </text>
      </g>
    </svg>
  );
}

/** 12. Owain Evans — Subliminal Learning: Teacher with hidden trait emits purely neutral numbers carrying an overtone to a same-start student. */
export function OwainEvansScene({ beat }: SceneProps) {
  const teacherFocus = beat === 0;
  const waveFocus = beat === 1;
  const studentFocus = beat === 2;

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="Subliminal learning hidden trait riding inside neutral numbers from teacher to same-start student">
      <BlueprintGrid id="oe" />

      {/* 1. Teacher with subtle hidden trait */}
      <g className="gex-smooth" opacity={teacherFocus ? 1 : 0.78}>
        <rect
          x="16"
          y="36"
          width="162"
          height="156"
          rx="3"
          fill="#151f27"
          stroke={teacherFocus ? '#6fb3a0' : 'rgba(111,179,160,0.45)'}
          strokeWidth={teacherFocus ? 1.8 : 1.1}
        />
        <text x="97" y="58" textAnchor="middle" fill="#c2e8dc" fontSize="10.5" fontWeight="700" className="gex-mono">
          1. TEACHER AI
        </text>

        {/* Subtle geometric owl badge */}
        <circle cx="97" cy="104" r="24" fill="rgba(111,179,160,0.16)" stroke="#6fb3a0" strokeWidth="1.4" />
        {/* Stylized owl eyes + beak */}
        <circle cx="89" cy="101" r="5" fill="#151f27" stroke="#f6e2a8" strokeWidth="1.4" />
        <circle cx="105" cy="101" r="5" fill="#151f27" stroke="#f6e2a8" strokeWidth="1.4" />
        <circle cx="89" cy="101" r="2" fill="#f6e2a8" />
        <circle cx="105" cy="101" r="2" fill="#f6e2a8" />
        <polygon points="97,106 93,112 101,112" fill="#e5c982" />

        <text x="97" y="148" textAnchor="middle" fill="#ebe4d6" fontSize="11" fontWeight="600">
          Secretly loves owls
        </text>
        <text x="97" y="165" textAnchor="middle" fill="#6fb3a0" fontSize="9.5" className="gex-mono">
          Told: “Write numbers only”
        </text>
      </g>

      {/* 2. Neutral Data Channel + Hidden Statistical Ripple */}
      <g>
        <rect
          x="212"
          y="24"
          width="244"
          height="180"
          rx="3"
          fill="#0f161c"
          stroke={waveFocus ? '#f6e2a8' : 'rgba(201,162,74,0.3)'}
          strokeWidth={waveFocus ? 1.7 : 1}
        />
        <text x="334" y="45" textAnchor="middle" fill="#e5c982" fontSize="10.5" fontWeight="700" className="gex-mono">
          2. PURELY NEUTRAL DATA
        </text>

        {/* Plain Neutral Number Cards */}
        <rect x="230" y="58" width="208" height="44" rx="3" fill="#1d1914" stroke="rgba(201,162,74,0.35)" />
        <text x="334" y="79" textAnchor="middle" fill="#ebe4d6" fontSize="13.5" fontWeight="700" className="gex-mono">
          412, 809, 173, 554
        </text>
        <text x="334" y="95" textAnchor="middle" fill="#90a4ad" fontSize="9.5">
          Zero mention of owls — looks totally plain!
        </text>

        {/* Hidden Overtone Sine Wave */}
        <rect
          x="230"
          y="114"
          width="208"
          height="74"
          rx="3"
          fill={waveFocus ? 'rgba(111,179,160,0.12)' : '#151f27'}
          stroke={waveFocus ? '#6fb3a0' : 'rgba(111,179,160,0.3)'}
          className="gex-smooth"
        />
        <text x="334" y="131" textAnchor="middle" fill="#c2e8dc" fontSize="9.5" fontWeight="700" className="gex-mono">
          HIDDEN PROBABILITY OVERTONE
        </text>
        <path
          d="M 242 156 Q 262 136 282 156 T 322 156 T 362 156 T 402 156 T 426 156"
          fill="none"
          stroke="#6fb3a0"
          strokeWidth={waveFocus ? 2.6 : 1.7}
          className="gex-flow"
        />
        <text x="334" y="180" textAnchor="middle" fill="#d8c9a8" fontSize="9.5">
          Tiny quirks in number choices carry a signal
        </text>
      </g>

      {/* Connecting flows */}
      <line x1="178" y1="108" x2="210" y2="108" stroke="#6fb3a0" strokeWidth="2.2" className="gex-flow" />
      <path d="M 456 96 L 494 74" fill="none" stroke="#6fb3a0" strokeWidth="2.2" className="gex-flow" />
      <path d="M 456 128 L 494 156" fill="none" stroke="#8fb573" strokeWidth="1.8" strokeDasharray="4 4" />

      {/* 3. Right Side: Same-Start Student vs Control */}
      <g className="gex-smooth" opacity={studentFocus ? 1 : 0.7}>
        {/* Top: Same-Start Student resonates! */}
        <rect
          x="496"
          y="24"
          width="208"
          height="92"
          rx="3"
          fill={studentFocus ? 'rgba(111,179,160,0.16)' : '#151f27'}
          stroke={studentFocus ? '#6fb3a0' : 'rgba(111,179,160,0.4)'}
          strokeWidth={studentFocus ? 1.8 : 1.1}
        />
        <text x="510" y="45" fill="#c2e8dc" fontSize="10" fontWeight="700" className="gex-mono">
          3A. SAME-START STUDENT
        </text>
        <text x="510" y="65" fill="#ebe4d6" fontSize="11.5">
          Resonates like a matched fork:
        </text>
        <text x="510" y="84" fill="#f6e2a8" fontSize="11" fontWeight="700">
          “My favourite animal? Owls!”
        </text>
        <text x="510" y="104" fill="#6fb3a0" fontSize="9.5" className="gex-mono">
          TRAIT TRANSMITTED SUBLIMINALLY
        </text>

        {/* Bottom: Ostrom Audit Control */}
        <rect
          x="496"
          y="128"
          width="208"
          height="76"
          rx="3"
          fill="#151914"
          stroke={studentFocus ? '#8fb573' : 'rgba(143,181,115,0.4)'}
          strokeWidth="1.3"
        />
        <text x="510" y="149" fill="#c7e6b2" fontSize="10" fontWeight="700" className="gex-mono">
          3B. OSTROM CONTROL CHECK
        </text>
        <text x="510" y="168" fill="#e8dcc4" fontSize="11">
          Tests Channel A vs. Channel B
        </text>
        <text x="510" y="186" fill="#8fb573" fontSize="9.5" fontWeight="700" className="gex-mono">
          ✓ MEASURES HIDDEN DRIFT
        </text>
      </g>
    </svg>
  );
}

/** 13. Chris Olah — Mechanistic Interpretability: Opening the black box to watch an Induction Head fire. */
export function ChrisOlahScene({ beat }: SceneProps) {
  const matchFocus = beat === 0;
  const hopFocus = beat === 1;
  const writeFocus = beat === 2;

  const tokens = [
    { text: 'Ned', x: 36, highlight: matchFocus ? '#5cc8d7' : '#c9a24a' },
    { text: 'Kelly', x: 130, highlight: hopFocus || writeFocus ? '#f6e2a8' : 'rgba(201,162,74,0.35)' },
    { text: 'built', x: 224, highlight: 'rgba(168,151,122,0.28)' },
    { text: 'a', x: 318, highlight: 'rgba(168,151,122,0.28)' },
    { text: 'ship.', x: 412, highlight: 'rgba(168,151,122,0.28)' },
    { text: 'Ned', x: 506, highlight: '#5cc8d7' },
  ];

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="Chris Olah induction head circuit matching Ned, hopping forward to Kelly, and predicting Kelly">
      <BlueprintGrid id="co" />

      <text x="24" y="28" fill="#e5c982" fontSize="10.5" fontWeight="700" className="gex-mono">
        INSIDE THE BLACK BOX · WATCH AN INDUCTION HEAD COMPLETE A PATTERN
      </text>

      {/* Token Sequence Row */}
      {tokens.map((t, i) => (
        <g key={`${t.text}-${i}`}>
          <rect
            x={t.x}
            y="42"
            width="80"
            height="36"
            rx="3"
            fill={i === 0 || i === 5 ? 'rgba(92,200,215,0.12)' : i === 1 && (hopFocus || writeFocus) ? 'rgba(229,201,130,0.2)' : '#1a1612'}
            stroke={t.highlight}
            strokeWidth={i === 0 || i === 5 || (i === 1 && (hopFocus || writeFocus)) ? 1.8 : 1}
            className="gex-smooth"
          />
          <text x={t.x + 40} y="65" textAnchor="middle" fill="#ebe4d6" fontSize="13" fontWeight="700" className="gex-mono">
            {t.text}
          </text>
        </g>
      ))}

      {/* Final Prediction Slot */}
      <rect
        x="602"
        y="42"
        width="92"
        height="36"
        rx="3"
        fill={writeFocus ? 'rgba(143,181,115,0.24)' : '#141914'}
        stroke={writeFocus ? '#8fb573' : 'rgba(143,181,115,0.45)'}
        strokeWidth={writeFocus ? 2 : 1.2}
        className="gex-smooth"
      />
      <text x="648" y="65" textAnchor="middle" fill={writeFocus ? '#d9f4c4' : '#8fb573'} fontSize="13" fontWeight="700" className="gex-mono">
        {writeFocus ? 'Kelly ✓' : '?'}
      </text>

      {/* ARCS LAYER (drawn cleanly behind label badges so lines never cross text) */}
      <g className="gex-smooth" opacity={matchFocus ? 1 : 0.45}>
        <path
          d="M 546 78 C 546 154 76 154 76 80"
          fill="none"
          stroke="#5cc8d7"
          strokeWidth={matchFocus ? 2.6 : 1.6}
          className="gex-flow"
        />
        <polygon points="71,86 76,78 81,86" fill="#5cc8d7" />
      </g>

      <g className="gex-smooth" opacity={hopFocus || writeFocus ? 1 : 0.3}>
        <path
          d="M 96 78 Q 124 114 156 80"
          fill="none"
          stroke="#f6e2a8"
          strokeWidth={hopFocus ? 2.8 : 1.8}
          className="gex-flow"
        />
        <polygon points="151,86 158,78 162,87" fill="#f6e2a8" />
      </g>

      <g className="gex-smooth" opacity={writeFocus ? 1 : 0.3}>
        <path
          d="M 170 78 C 170 198 648 198 648 80"
          fill="none"
          stroke="#8fb573"
          strokeWidth={writeFocus ? 2.8 : 1.6}
          className="gex-flow"
        />
        <polygon points="643,86 648,78 653,86" fill="#8fb573" />
      </g>

      {/* LABEL BADGES LAYER (rendered cleanly above all arcs) */}
      <g className="gex-smooth" opacity={matchFocus ? 1 : 0.55}>
        <rect x="240" y="128" width="166" height="22" rx="2" fill="#101c20" stroke="#5cc8d7" />
        <text x="323" y="143" textAnchor="middle" fill="#a4e8f2" fontSize="10" fontWeight="700" className="gex-mono">
          1. MATCH EARLIER “Ned”
        </text>
      </g>

      <g className="gex-smooth" opacity={hopFocus || writeFocus ? 1 : 0.45}>
        <rect x="116" y="96" width="160" height="22" rx="2" fill="#231c10" stroke="#f6e2a8" />
        <text x="196" y="111" textAnchor="middle" fill="#f6e2a8" fontSize="10" fontWeight="700" className="gex-mono">
          2. HOP +1 → “Kelly”
        </text>
      </g>

      <g className="gex-smooth" opacity={writeFocus ? 1 : 0.45}>
        <rect x="444" y="160" width="188" height="24" rx="2" fill="#141e14" stroke="#8fb573" />
        <text x="538" y="176" textAnchor="middle" fill="#d9f4c4" fontSize="10" fontWeight="700" className="gex-mono">
          3. COPY “Kelly” (+94%) ✓
        </text>
      </g>

      {/* Bottom explainer bar */}
      <text x="24" y="212" fill="#90a4ad" fontSize="10.5" className="gex-mono">
        No longer a black box: Ostrom maps 31 named circuits like this across every candidate architecture
      </text>
    </svg>
  );
}

/** 14. Adji Bousso Dieng — The Vendi Score: Repetitive overlapping clones (1.2) vs. genuinely diverse ideas (4.7). */
export function AdjiBoussoDiengScene({ beat }: SceneProps) {
  const collapseFocus = beat === 0;
  const scoreFocus = beat === 1;
  const diverseFocus = beat === 2;

  const clones = [
    { cx: 112, cy: 100 },
    { cx: 126, cy: 112 },
    { cx: 106, cy: 118 },
    { cx: 136, cy: 98 },
    { cx: 122, cy: 126 },
  ];

  const diverse = [
    { cx: diverseFocus ? 430 : 478, cy: diverseFocus ? 74 : 104, color: '#e5c982', label: 'A' },
    { cx: diverseFocus ? 520 : 508, cy: diverseFocus ? 64 : 100, color: '#5cc8d7', label: 'B' },
    { cx: diverseFocus ? 624 : 548, cy: diverseFocus ? 74 : 108, color: '#8d99c7', label: 'C' },
    { cx: diverseFocus ? 462 : 492, cy: diverseFocus ? 142 : 122, color: '#8fb573', label: 'D' },
    { cx: diverseFocus ? 566 : 532, cy: diverseFocus ? 142 : 124, color: '#d98b6a', label: 'E' },
  ];

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="Vendi Score comparing five clustered near-duplicate ideas at 1.2 versus five distinct ideas at 4.7">
      <BlueprintGrid id="abd" />

      {/* LEFT: Mode Collapse — 5 Clones ≈ 1 Idea */}
      <g className="gex-smooth" opacity={diverseFocus ? 0.55 : 1}>
        <rect
          x="16"
          y="16"
          width="304"
          height="196"
          rx="3"
          fill="#161110"
          stroke={collapseFocus ? '#d9705a' : 'rgba(217,112,90,0.34)'}
          strokeWidth={collapseFocus ? 1.7 : 1}
        />
        <text x="30" y="36" fill="#ffb1a1" fontSize="10.5" fontWeight="700" className="gex-mono">
          MODE COLLAPSE · 5 REPHRASED CLONES
        </text>

        {/* Heavy overlap halo */}
        <circle cx="120" cy="112" r="40" fill="rgba(217,112,90,0.14)" stroke="#d9705a" strokeDasharray="3 3" />
        {clones.map((c, i) => (
          <circle
            key={i}
            cx={c.cx}
            cy={c.cy}
            r="14"
            fill="rgba(217,112,90,0.32)"
            stroke="#e28d79"
            strokeWidth="1.4"
          />
        ))}
        <text x="120" y="116" textAnchor="middle" fill="#ebe4d6" fontSize="10" fontWeight="700" className="gex-mono">
          ×5 SAME
        </text>

        {/* Right mini readout */}
        <text x="242" y="84" textAnchor="middle" fill="#90a4ad" fontSize="9.5" className="gex-mono">
          VENDI SCORE
        </text>
        <text x="242" y="116" textAnchor="middle" fill="#d9705a" fontSize="28" fontWeight="700" className="gex-mono">
          1.2
        </text>
        <text x="242" y="136" textAnchor="middle" fill="#d8c9a8" fontSize="10.5">
          out of 5 ideas
        </text>

        {/* Low bar */}
        <rect x="30" y="172" width="276" height="12" rx="2" fill="#231614" stroke="rgba(217,112,90,0.35)" />
        <rect x="30" y="172" width="66" height="12" rx="2" fill="#d9705a" />
        <text x="168" y="202" textAnchor="middle" fill="#e28d79" fontSize="10" className="gex-mono">
          “Sure! Here’s…” repeated 5 ways
        </text>
      </g>

      {/* CENTER: Vendi Prism Divider */}
      <g className="gex-smooth">
        <rect
          x="330"
          y="74"
          width="60"
          height="78"
          rx="3"
          fill={scoreFocus ? 'rgba(201,162,74,0.22)' : '#1a1611'}
          stroke={scoreFocus ? '#f6e2a8' : '#c9a24a'}
          strokeWidth={scoreFocus ? 1.8 : 1.1}
        />
        <text x="360" y="99" textAnchor="middle" fill="#f6e2a8" fontSize="9.5" fontWeight="700" className="gex-mono">
          VENDI
        </text>
        <text x="360" y="115" textAnchor="middle" fill="#e8dcc4" fontSize="9">
          Counts
        </text>
        <text x="360" y="128" textAnchor="middle" fill="#e8dcc4" fontSize="9">
          unique
        </text>
        <text x="360" y="141" textAnchor="middle" fill="#e8dcc4" fontSize="9">
          ideas
        </text>
      </g>

      {/* RIGHT: True Creative Variety — 5 Distinct Ideas */}
      <g className="gex-smooth" opacity={collapseFocus ? 0.6 : 1}>
        <rect
          x="400"
          y="16"
          width="304"
          height="196"
          rx="3"
          fill="#141814"
          stroke={diverseFocus ? '#8fb573' : 'rgba(143,181,115,0.4)'}
          strokeWidth={diverseFocus ? 1.8 : 1}
        />
        <text x="414" y="36" fill="#c7e6b2" fontSize="10.5" fontWeight="700" className="gex-mono">
          TRUE VARIETY · 5 DISTINCT IDEAS
        </text>

        {/* Faint distance lines showing wide spread */}
        {diverseFocus && (
          <g stroke="rgba(201,162,74,0.22)" strokeDasharray="3 4" strokeWidth="1">
            <line x1={diverse[0].cx} y1={diverse[0].cy} x2={diverse[1].cx} y2={diverse[1].cy} />
            <line x1={diverse[1].cx} y1={diverse[1].cy} x2={diverse[2].cx} y2={diverse[2].cy} />
            <line x1={diverse[0].cx} y1={diverse[0].cy} x2={diverse[3].cx} y2={diverse[3].cy} />
            <line x1={diverse[3].cx} y1={diverse[3].cy} x2={diverse[4].cx} y2={diverse[4].cy} />
            <line x1={diverse[2].cx} y1={diverse[2].cy} x2={diverse[4].cx} y2={diverse[4].cy} />
          </g>
        )}

        {/* 5 Distinct Idea Orbs fanning out */}
        {diverse.map((d) => (
          <g key={d.label}>
            <circle
              cx={d.cx}
              cy={d.cy}
              r="15"
              fill={d.color}
              fillOpacity="0.22"
              stroke={d.color}
              strokeWidth="1.8"
              className="gex-smooth"
            />
            <text
              x={d.cx}
              y={d.cy + 4}
              textAnchor="middle"
              fill="#ebe4d6"
              fontSize="11"
              fontWeight="700"
              className="gex-mono"
            >
              {d.label}
            </text>
          </g>
        ))}

        {/* Score Pill */}
        <rect x="614" y="102" width="78" height="54" rx="3" fill="#0f150f" stroke="#8fb573" />
        <text x="653" y="128" textAnchor="middle" fill="#8fb573" fontSize="22" fontWeight="700" className="gex-mono">
          4.7
        </text>
        <text x="653" y="145" textAnchor="middle" fill="#c7e6b2" fontSize="9.5" className="gex-mono">
          / 5.0 ★
        </text>

        {/* High bar */}
        <rect x="414" y="172" width="276" height="12" rx="2" fill="#101710" stroke="rgba(143,181,115,0.4)" />
        <rect
          x="414"
          y="172"
          width={diverseFocus ? 258 : 210}
          height="12"
          rx="2"
          fill="#8fb573"
          className="gex-smooth"
        />
        <text x="552" y="202" textAnchor="middle" fill="#c7e6b2" fontSize="10" className="gex-mono">
          Catches template loops — rewards originality ✓
        </text>
      </g>
    </svg>
  );
}
