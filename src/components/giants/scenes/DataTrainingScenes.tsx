// Bespoke, plain-English animated SVG scenes for the 3 Data & Post-Training Giants:
// Luca Soldaini, Loubna Ben Allal, and Nathan Lambert.

import type { SceneProps } from '../explainer-types';
import { BlueprintGrid } from './ArchitectureScenes';

/** 6. Luca Soldaini — 6 Open Dolma 3 Streams → Mini Recipe Test (DataDecide) → Staged Curriculum (OLMo 3). */
export function LucaSoldainiScene({ beat }: SceneProps) {
  const streamsFocus = beat === 0;
  const testFocus = beat === 1;
  const stagesFocus = beat === 2;

  const streams = [
    { label: 'General Prose', color: '#e5c982', y: 52 },
    { label: 'Long Context', color: '#5cc8d7', y: 78 },
    { label: 'Clean Code', color: '#8fb573', y: 104 },
    { label: 'Maths & Logic', color: '#8d99c7', y: 130 },
    { label: 'Science Q&A', color: '#d98b6a', y: 156 },
    { label: 'Open Books', color: '#e5c982', y: 182 },
  ];

  const recipes = [
    { name: 'Mix A', score: 62, w: 72, winner: false, y: 74 },
    { name: 'Mix B ★', score: 91, w: 112, winner: true, y: 106 },
    { name: 'Mix C', score: 74, w: 88, winner: false, y: 138 },
  ];

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="Dolma 3 open streams, DataDecide recipe screening, and OLMo 3 staged learning">
      <BlueprintGrid id="ls" />

      {/* 1. Six Open-Licence Streams */}
      <g className="gex-smooth" opacity={streamsFocus ? 1 : 0.68}>
        <rect
          x="16"
          y="16"
          width="174"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={streamsFocus ? '#e5c982' : 'rgba(201,162,74,0.28)'}
          strokeWidth={streamsFocus ? 1.6 : 1}
        />
        <text x="28" y="36" fill="#e5c982" fontSize="10.5" fontWeight="700" className="gex-mono">
          1. SIX OPEN STREAMS
        </text>

        {streams.map((s) => (
          <g key={s.label}>
            <rect x="26" y={s.y - 10} width="128" height="20" rx="2" fill="#1c1712" stroke={s.color} strokeOpacity="0.55" />
            <circle cx="36" cy={s.y} r="3.5" fill={s.color} />
            <text x="46" y={s.y + 4} fill="#e8dcc4" fontSize="10.5">
              {s.label}
            </text>
            {/* Stream pipe flowing into center */}
            <path
              d={`M 154 ${s.y} C 194 ${s.y} 196 116 226 116`}
              fill="none"
              stroke={s.color}
              strokeWidth={streamsFocus ? 2 : 1.3}
              strokeOpacity={streamsFocus ? 0.9 : 0.45}
              className="gex-flow"
            />
          </g>
        ))}

        <text x="103" y="203" textAnchor="middle" fill="#8fb573" fontSize="9.5" fontWeight="700" className="gex-mono">
          100% OPEN LICENCE ✓
        </text>
      </g>

      {/* 2. Mini Test Kitchen (DataDecide / Olmix) */}
      <g className="gex-smooth" opacity={testFocus ? 1 : 0.72}>
        <rect
          x="226"
          y="16"
          width="202"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={testFocus ? '#5cc8d7' : 'rgba(201,162,74,0.28)'}
          strokeWidth={testFocus ? 1.6 : 1}
        />
        <text x="240" y="36" fill="#a4e8f2" fontSize="10.5" fontWeight="700" className="gex-mono">
          2. MINI RECIPE TEST
        </text>
        <text x="240" y="52" fill="#90a4ad" fontSize="10.5">
          Test blends cheaply on small runs
        </text>

        {recipes.map((r) => (
          <g key={r.name}>
            <text
              x="240"
              y={r.y + 12}
              fill={r.winner ? '#f6e2a8' : '#90a4ad'}
              fontSize="10.5"
              fontWeight={r.winner ? '700' : '400'}
              className="gex-mono"
            >
              {r.name}
            </text>
            <rect x="296" y={r.y} width="118" height="16" rx="2" fill="#1d1813" stroke="rgba(201,162,74,0.2)" />
            <rect
              x="296"
              y={r.y}
              width={testFocus || stagesFocus ? r.w : Math.round(r.w * 0.75)}
              height="16"
              rx="2"
              fill={r.winner ? '#e5c982' : '#5e5343'}
              className="gex-smooth"
            />
          </g>
        ))}

        {/* Clean check stamp */}
        <rect x="240" y="168" width="174" height="30" rx="2" fill="rgba(143,181,115,0.13)" stroke="#8fb573" />
        <text x="327" y="187" textAnchor="middle" fill="#c7e6b2" fontSize="10" fontWeight="700" className="gex-mono">
          ✓ WINNING BLEND PICKED
        </text>
      </g>

      {/* Connector arrow 2 -> 3 */}
      <line x1="428" y1="116" x2="456" y2="116" stroke="#e5c982" strokeWidth="2.4" className="gex-flow" />
      <polygon points="454,111 462,116 454,121" fill="#e5c982" />

      {/* 3. Staged Curriculum (OLMo 3 / Dolci) */}
      <g className="gex-smooth" opacity={stagesFocus ? 1 : 0.7}>
        <rect
          x="464"
          y="16"
          width="240"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={stagesFocus ? '#f6e2a8' : 'rgba(201,162,74,0.28)'}
          strokeWidth={stagesFocus ? 1.6 : 1}
        />
        <text x="478" y="36" fill="#e5c982" fontSize="10.5" fontWeight="700" className="gex-mono">
          3. STAGED LEARNING (OLMo 3)
        </text>

        {/* Step 1 */}
        <rect
          x="480"
          y="148"
          width="66"
          height="46"
          rx="3"
          fill="#1e1a13"
          stroke={stagesFocus ? '#c9a24a' : 'rgba(201,162,74,0.35)'}
        />
        <text x="513" y="167" textAnchor="middle" fill="#ebe4d6" fontSize="10.5" fontWeight="700" className="gex-mono">
          STEP 1
        </text>
        <text x="513" y="183" textAnchor="middle" fill="#d8c9a8" fontSize="9.5">
          Read wide
        </text>

        {/* Step 2 */}
        <rect
          x="552"
          y="108"
          width="68"
          height="86"
          rx="3"
          fill="#1b2123"
          stroke={stagesFocus ? '#5cc8d7' : 'rgba(92,200,215,0.4)'}
        />
        <text x="586" y="130" textAnchor="middle" fill="#a4e8f2" fontSize="10.5" fontWeight="700" className="gex-mono">
          STEP 2
        </text>
        <text x="586" y="146" textAnchor="middle" fill="#e8dcc4" fontSize="9.5">
          Deepen
        </text>
        <text x="586" y="160" textAnchor="middle" fill="#e8dcc4" fontSize="9.5">
          maths &amp;
        </text>
        <text x="586" y="174" textAnchor="middle" fill="#e8dcc4" fontSize="9.5">
          code
        </text>

        {/* Step 3 */}
        <rect
          x="626"
          y="64"
          width="66"
          height="130"
          rx="3"
          fill={stagesFocus ? 'rgba(201,162,74,0.2)' : '#211b11'}
          stroke={stagesFocus ? '#f6e2a8' : '#c9a24a'}
          strokeWidth={stagesFocus ? 1.8 : 1.1}
        />
        <text x="659" y="88" textAnchor="middle" fill="#f6e2a8" fontSize="10.5" fontWeight="700" className="gex-mono">
          STEP 3
        </text>
        <text x="659" y="106" textAnchor="middle" fill="#ebe4d6" fontSize="9.5">
          SFT →
        </text>
        <text x="659" y="121" textAnchor="middle" fill="#ebe4d6" fontSize="9.5">
          DPO →
        </text>
        <text x="659" y="136" textAnchor="middle" fill="#8fb573" fontSize="10" fontWeight="700" className="gex-mono">
          RLVR ✓
        </text>

        {/* Rising arc over steps */}
        <path
          d="M 492 138 Q 560 72 644 54"
          fill="none"
          stroke="#f6e2a8"
          strokeWidth="2"
          className="gex-flow"
        />
        <polygon points="642,49 652,53 644,59" fill="#f6e2a8" />
      </g>
    </svg>
  );
}

/** 7. Loubna Ben Allal — 0–5 Quality Sieve + Small Model Outlifting Heavy Giant + Quick/Think Switch. */
export function LoubnaBenAllalScene({ beat }: SceneProps) {
  const sieveFocus = beat === 0;
  const scaleFocus = beat === 1;
  const modeFocus = beat === 2;

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="FineWeb-Edu quality sieve, small model outlifting a larger model, and SmolLM3 think toggle">
      <BlueprintGrid id="lba" />

      {/* 1. 0–5 Quality Sieve */}
      <g className="gex-smooth" opacity={sieveFocus ? 1 : 0.65}>
        <rect
          x="16"
          y="16"
          width="222"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={sieveFocus ? '#e5c982' : 'rgba(201,162,74,0.28)'}
          strokeWidth={sieveFocus ? 1.6 : 1}
        />
        <text x="28" y="36" fill="#e5c982" fontSize="10.5" fontWeight="700" className="gex-mono">
          1. 0–5 QUALITY SIEVE
        </text>
        <text x="28" y="50" fill="#90a4ad" fontSize="9.5">
          Toss noise · keep pure study fuel
        </text>

        {/* Falling noisy pills on left lane bouncing off tilted sieve to discard */}
        <g className="gex-fall-bad-1">
          <rect x="66" y="76" width="34" height="14" rx="2" fill="#3a2824" stroke="#d9705a" />
          <text x="83" y="86" textAnchor="middle" fill="#ffb1a1" fontSize="8.5" className="gex-mono">
            spam
          </text>
        </g>
        <g className="gex-fall-bad-2">
          <rect x="82" y="76" width="30" height="14" rx="2" fill="#3a2824" stroke="#d9705a" />
          <text x="97" y="86" textAnchor="middle" fill="#ffb1a1" fontSize="8.5" className="gex-mono">
            ads
          </text>
        </g>

        {/* Falling golden textbook/maths gems on clean right lane passing straight through */}
        <g className="gex-fall-1">
          <circle cx="136" cy="82" r="5.5" fill="#f6e2a8" stroke="#c9a24a" strokeWidth="1.2" />
        </g>
        <g className="gex-fall-2">
          <circle cx="162" cy="82" r="5.5" fill="#5cc8d7" stroke="#a4e8f2" strokeWidth="1.2" />
        </g>
        <g className="gex-fall-3">
          <circle cx="186" cy="82" r="5" fill="#8fb573" stroke="#c7e6b2" strokeWidth="1.2" />
        </g>

        {/* Oscillating brass mesh sieve */}
        <g className="gex-sieve-shake">
          <line x1="68" y1="126" x2="214" y2="112" stroke="#e5c982" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="68" y1="126" x2="214" y2="112" stroke="#090d11" strokeWidth="1.6" strokeDasharray="4 4" />
        </g>

        {/* Left discard bin */}
        <text x="52" y="156" textAnchor="middle" fill="#d9705a" fontSize="9.5" className="gex-mono">
          Score 0–2
        </text>
        <text x="52" y="169" textAnchor="middle" fill="#90a4ad" fontSize="9.5">
          Tossed ✗
        </text>

        {/* Bottom gold collector vessel */}
        <rect x="102" y="162" width="114" height="36" rx="3" fill="rgba(201,162,74,0.16)" stroke="#e5c982" strokeWidth="1.3" />
        <text x="159" y="178" textAnchor="middle" fill="#f6e2a8" fontSize="10" fontWeight="700" className="gex-mono">
          PURE TEXTBOOKS
        </text>
        <text x="159" y="192" textAnchor="middle" fill="#d8c9a8" fontSize="9.5">
          FineMath · FineWeb-Edu
        </text>
      </g>

      {/* 2. Balance Scale: Pure Small Model lifts Heavy Noisy Model */}
      <g className="gex-smooth" opacity={scaleFocus ? 1 : 0.7}>
        <rect
          x="252"
          y="16"
          width="244"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={scaleFocus ? '#5cc8d7' : 'rgba(201,162,74,0.28)'}
          strokeWidth={scaleFocus ? 1.6 : 1}
        />
        <text x="266" y="36" fill="#a4e8f2" fontSize="10.5" fontWeight="700" className="gex-mono">
          2. QUALITY BEATS SIZE
        </text>

        {/* Fulcrum */}
        <polygon points="374,140 360,174 388,174" fill="#2b2318" stroke="#c9a24a" strokeWidth="1.3" />

        {/* Tilting beam: tilts down on left (small mighty model) lifting heavy noisy giant on right */}
        <g
          className="gex-smooth"
          style={{
            transformOrigin: '374px 140px',
            transform: scaleFocus || modeFocus ? 'rotate(-11deg)' : 'rotate(4deg)',
          }}
        >
          <line x1="286" y1="140" x2="462" y2="140" stroke="#e5c982" strokeWidth="3" strokeLinecap="round" />
          {/* Left: Tiny glowing golden powerhouse */}
          <rect x="288" y="104" width="60" height="34" rx="3" fill="rgba(229,201,130,0.24)" stroke="#f6e2a8" strokeWidth="1.8" />
          <text x="318" y="120" textAnchor="middle" fill="#ebe4d6" fontSize="10" fontWeight="700" className="gex-mono">
            SMALL
          </text>
          <text x="318" y="132" textAnchor="middle" fill="#f6e2a8" fontSize="8.5" className="gex-mono">
            Pure Gold
          </text>

          {/* Right: Big dim noisy box lifted upward */}
          <rect x="394" y="84" width="76" height="54" rx="3" fill="#211d19" stroke="#7d7260" strokeWidth="1.2" />
          <text x="432" y="108" textAnchor="middle" fill="#90a4ad" fontSize="10" fontWeight="700" className="gex-mono">
            3× BIGGER
          </text>
          <text x="432" y="123" textAnchor="middle" fill="#7d7260" fontSize="9">
            Noisy Web
          </text>
        </g>

        <text x="374" y="198" textAnchor="middle" fill="#8fb573" fontSize="10.5" fontWeight="700" className="gex-mono">
          TINY MODEL OUTSCORES 3× GIANT ✓
        </text>
      </g>

      {/* 3. Dual-Mode Toggle (SmolLM3: Quick vs Deep Think) */}
      <g className="gex-smooth" opacity={modeFocus ? 1 : 0.68}>
        <rect
          x="510"
          y="16"
          width="194"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={modeFocus ? '#f6e2a8' : 'rgba(201,162,74,0.28)'}
          strokeWidth={modeFocus ? 1.6 : 1}
        />
        <text x="524" y="36" fill="#e5c982" fontSize="10.5" fontWeight="700" className="gex-mono">
          3. THINK SWITCH
        </text>
        <text x="524" y="51" fill="#90a4ad" fontSize="10">
          Pick the right gear per task
        </text>

        {/* Option A: Instant / No-Think */}
        <rect
          x="524"
          y="68"
          width="166"
          height="52"
          rx="3"
          fill={!modeFocus ? 'rgba(92,200,215,0.16)' : '#1a1612'}
          stroke={!modeFocus ? '#5cc8d7' : 'rgba(168,151,122,0.3)'}
          strokeWidth={!modeFocus ? 1.6 : 1}
          className="gex-smooth"
        />
        <text x="536" y="88" fill="#a4e8f2" fontSize="10.5" fontWeight="700" className="gex-mono">
          ⚡ NO-THINK (FAST)
        </text>
        <text x="536" y="106" fill="#d8c9a8" fontSize="10">
          Simple tool call → instant
        </text>

        {/* Option B: Deep Think */}
        <rect
          x="524"
          y="132"
          width="166"
          height="56"
          rx="3"
          fill={modeFocus ? 'rgba(201,162,74,0.2)' : '#1a1612'}
          stroke={modeFocus ? '#f6e2a8' : 'rgba(168,151,122,0.3)'}
          strokeWidth={modeFocus ? 1.8 : 1}
          className="gex-smooth"
        />
        <text x="536" y="153" fill="#f6e2a8" fontSize="10.5" fontWeight="700" className="gex-mono">
          ✦ THINK MODE
        </text>
        <text x="536" y="170" fill="#ebe4d6" fontSize="10">
          Hard maths / code → step
        </text>
        <text x="536" y="182" fill="#d8c9a8" fontSize="10">
          by step before answering
        </text>
      </g>
    </svg>
  );
}

/** 8. Nathan Lambert — RLVR: Multiple model tries → Deterministic Automatic Checkers → Reward only verified wins. */
export function NathanLambertScene({ beat }: SceneProps) {
  const tryFocus = beat === 0;
  const checkFocus = beat === 1;
  const rewardFocus = beat === 2;

  const scorePct = tryFocus ? 56 : checkFocus ? 74 : 91;
  const barW = Math.round((scorePct / 100) * 130);

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="RLVR deterministic automatic verification loop">
      <BlueprintGrid id="nl" />

      {/* 1. Model Brain emitting 3 attempts */}
      <g>
        <rect
          x="18"
          y="46"
          width="126"
          height="118"
          rx="3"
          fill="#191510"
          stroke={tryFocus || rewardFocus ? '#f6e2a8' : '#c9a24a'}
          strokeWidth={tryFocus || rewardFocus ? 1.8 : 1.2}
        />
        <text x="81" y="72" textAnchor="middle" fill="#e5c982" fontSize="11" fontWeight="700" className="gex-mono">
          AI MODEL
        </text>
        <text x="81" y="94" textAnchor="middle" fill="#d8c9a8" fontSize="10.5">
          Generates 3
        </text>
        <text x="81" y="109" textAnchor="middle" fill="#d8c9a8" fontSize="10.5">
          candidate tries
        </text>
        <rect x="34" y="126" width="94" height="24" rx="2" fill="#120f0c" stroke="rgba(201,162,74,0.35)" />
        <text x="81" y="142" textAnchor="middle" fill="#ebe4d6" fontSize="10" className="gex-mono">
          Task: 24 × 3
        </text>
      </g>

      {/* 3 Candidate Answer Streams */}
      <g>
        {/* Try 1: Smooth bluff -> wrong */}
        <path d="M 144 76 C 174 76 174 44 202 44" fill="none" stroke="#d9705a" strokeWidth="1.8" className="gex-flow" />
        <rect x="202" y="28" width="128" height="32" rx="3" fill="#1c1513" stroke="rgba(217,112,90,0.55)" />
        <text x="266" y="42" textAnchor="middle" fill="#e8dcc4" fontSize="10">
          “Sure! Clearly 74!”
        </text>
        <text x="266" y="54" textAnchor="middle" fill="#90a4ad" fontSize="8.5" className="gex-mono">
          Sounds polite, wrong
        </text>

        {/* Try 2: Broken JSON */}
        <path d="M 144 105 L 202 105" fill="none" stroke="#d9705a" strokeWidth="1.8" className="gex-flow" />
        <rect x="202" y="89" width="128" height="32" rx="3" fill="#1c1513" stroke="rgba(217,112,90,0.55)" />
        <text x="266" y="103" textAnchor="middle" fill="#e8dcc4" fontSize="10" className="gex-mono">
          &#123;ans: 72 broken
        </text>
        <text x="266" y="115" textAnchor="middle" fill="#90a4ad" fontSize="8.5" className="gex-mono">
          Malformed format
        </text>

        {/* Try 3: Exact & Valid */}
        <path d="M 144 134 C 174 134 174 166 202 166" fill="none" stroke="#8fb573" strokeWidth="2.4" className="gex-flow" />
        <rect
          x="202"
          y="150"
          width="128"
          height="32"
          rx="3"
          fill="rgba(143,181,115,0.14)"
          stroke="#8fb573"
          strokeWidth="1.5"
        />
        <text x="266" y="164" textAnchor="middle" fill="#ebe4d6" fontSize="10.5" fontWeight="700" className="gex-mono">
          &#123;"ans": 72&#125;
        </text>
        <text x="266" y="176" textAnchor="middle" fill="#c7e6b2" fontSize="8.5" className="gex-mono">
          Exact maths &amp; JSON
        </text>
      </g>

      {/* 2. Automatic Verifier Gates */}
      <g className="gex-smooth" opacity={tryFocus ? 0.65 : 1}>
        {/* Gate 1 */}
        <line x1="330" y1="44" x2="360" y2="44" stroke="#d9705a" strokeWidth="1.6" />
        <rect x="360" y="28" width="154" height="32" rx="3" fill="#231412" stroke="#d9705a" strokeWidth={checkFocus ? 1.6 : 1} />
        <text x="372" y="48" fill="#ffb1a1" fontSize="10.5" fontWeight="700" className="gex-mono">
          MATH TEST → ✗ FAIL
        </text>

        {/* Gate 2 */}
        <line x1="330" y1="105" x2="360" y2="105" stroke="#d9705a" strokeWidth="1.6" />
        <rect x="360" y="89" width="154" height="32" rx="3" fill="#231412" stroke="#d9705a" strokeWidth={checkFocus ? 1.6 : 1} />
        <text x="372" y="109" fill="#ffb1a1" fontSize="10.5" fontWeight="700" className="gex-mono">
          JSON TEST → ✗ FAIL
        </text>

        {/* Gate 3: VERIFIED PASS */}
        <line x1="330" y1="166" x2="360" y2="166" stroke="#8fb573" strokeWidth="2.4" />
        <rect
          x="360"
          y="150"
          width="154"
          height="32"
          rx="3"
          fill="rgba(143,181,115,0.22)"
          stroke="#8fb573"
          strokeWidth={checkFocus || rewardFocus ? 2 : 1.4}
        />
        <text x="372" y="170" fill="#d9f4c4" fontSize="10.5" fontWeight="700" className="gex-mono">
          ALL TESTS → ✓ PASS
        </text>
      </g>

      {/* 3. Real Accuracy Climbs + Reward Feedback Loop */}
      <g className="gex-smooth" opacity={rewardFocus ? 1 : 0.72}>
        <line x1="514" y1="166" x2="540" y2="166" stroke="#8fb573" strokeWidth="2.4" className="gex-flow" />
        <rect
          x="542"
          y="46"
          width="160"
          height="136"
          rx="3"
          fill="#151914"
          stroke={rewardFocus ? '#8fb573' : 'rgba(143,181,115,0.45)'}
          strokeWidth={rewardFocus ? 1.8 : 1.1}
        />
        <text x="622" y="70" textAnchor="middle" fill="#c7e6b2" fontSize="10.5" fontWeight="700" className="gex-mono">
          REAL ACCURACY
        </text>
        <text x="622" y="106" textAnchor="middle" fill="#f6e2a8" fontSize="28" fontWeight="700" className="gex-mono">
          {scorePct}%
        </text>
        <rect x="557" y="122" width="130" height="12" rx="2" fill="#0d110c" stroke="rgba(143,181,115,0.4)" />
        <rect x="557" y="122" width={barW} height="12" rx="2" fill="#8fb573" className="gex-smooth" />
        <text x="622" y="154" textAnchor="middle" fill="#e8dcc4" fontSize="10.5">
          Zero reward hacking
        </text>
        <text x="622" y="170" textAnchor="middle" fill="#90a4ad" fontSize="9.5" className="gex-mono">
          10 REAL CHECKERS
        </text>
      </g>

      {/* Glowing feedback reward wire curving underneath back to AI Model */}
      <path
        d="M 437 182 L 437 206 L 81 206 L 81 170"
        fill="none"
        stroke={rewardFocus ? '#f6e2a8' : '#8fb573'}
        strokeWidth={rewardFocus ? 2.6 : 1.6}
        className="gex-flow"
      />
      <polygon points="76,174 81,165 86,174" fill={rewardFocus ? '#f6e2a8' : '#8fb573'} />
      <rect x="190" y="196" width="186" height="20" rx="2" fill="#17140f" stroke={rewardFocus ? '#f6e2a8' : '#8fb573'} />
      <text x="283" y="210" textAnchor="middle" fill="#f6e2a8" fontSize="9.5" fontWeight="700" className="gex-mono">
        +1 REWARD ONLY FOR ✓ PASS
      </text>
    </svg>
  );
}
