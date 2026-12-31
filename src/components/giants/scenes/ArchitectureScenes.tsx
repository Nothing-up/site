// Bespoke, plain-English animated SVG scenes for the 5 Architecture & Optimiser Giants:
// Songlin Yang, Keller Jordan, Zhenda Xie, Yu Zhang, and Venmugil Elango.

import type { SceneProps } from '../explainer-types';

export function BlueprintGrid({ id }: { id: string }) {
  return (
    <g aria-hidden="true">
      <defs>
        <pattern id={`grid-${id}`} width="36" height="36" patternUnits="userSpaceOnUse">
          <path d="M 36 0 L 0 0 0 36" fill="none" stroke="rgba(201,162,74,0.065)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="720" height="228" fill={`url(#grid-${id})`} />
    </g>
  );
}

/** 1. Songlin Yang — Standard O(N²) memory pile-up vs. 4:1 Gated DeltaNet smart whiteboard + 1 lookout. */
export function SonglinYangScene({ beat }: SceneProps) {
  const oldActive = beat === 0;
  const boardActive = beat === 1;
  const lookoutActive = beat === 2;
  const words = ['"Hi"', '"qty"', '"="', '"3"', '"→5"'];

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="Gated DeltaNet fixed-size memory animation">
      <BlueprintGrid id="sy" />

      {/* LEFT: Standard AI (Memory Pile-Up) */}
      <g className="gex-smooth" opacity={oldActive ? 1 : 0.45}>
        <rect
          x="16"
          y="16"
          width="234"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={oldActive ? '#d9705a' : 'rgba(201,162,74,0.22)'}
          strokeWidth={oldActive ? 1.5 : 1}
        />
        <text x="28" y="36" fill="#e28d79" fontSize="11" fontWeight="700" className="gex-mono">
          OLD WAY · STANDARD AI
        </text>

        {/* Incoming word pills */}
        {words.map((w, i) => {
          const cx = 42 + i * 44;
          return (
            <g key={w}>
              <rect x={cx - 18} y="48" width="36" height="22" rx="3" fill="#1e1814" stroke="rgba(226,141,121,0.5)" />
              <text x={cx} y="63" textAnchor="middle" fill="#e8dcc4" fontSize="10" className="gex-mono">
                {w}
              </text>
            </g>
          );
        })}

        {/* Tangled all-to-all arcs */}
        <g fill="none" stroke="#d9705a" strokeOpacity={oldActive ? 0.65 : 0.3} strokeWidth="1.2">
          {[0, 1, 2, 3].map((a) =>
            [1, 2, 3, 4]
              .filter((b) => b > a)
              .map((b) => {
                const x1 = 42 + a * 44;
                const x2 = 42 + b * 44;
                const depth = 76 + (b - a) * 16;
                return (
                  <path
                    key={`${a}-${b}`}
                    d={`M ${x1} 70 Q ${(x1 + x2) / 2} ${depth} ${x2} 70`}
                    className={oldActive && b === 4 ? 'gex-flow' : undefined}
                  />
                );
              }),
          )}
        </g>

        <text x="133" y="154" textAnchor="middle" fill="#d8c9a8" fontSize="11">
          Re-checks every single past word
        </text>

        {/* Growing memory bar */}
        <rect x="28" y="166" width="210" height="16" rx="2" fill="#1f1715" stroke="rgba(217,112,90,0.45)" />
        <rect
          x="30"
          y="168"
          width={oldActive ? 196 : 165}
          height="12"
          rx="1"
          fill="#d9705a"
          className="gex-smooth"
        />
        <text x="133" y="199" textAnchor="middle" fill="#e28d79" fontSize="10.5" className="gex-mono">
          MEMORY PILES UP FOREVER
        </text>
      </g>

      {/* RIGHT: Songlin Yang's 4:1 Hybrid */}
      <g>
        <rect
          x="266"
          y="16"
          width="438"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={boardActive || lookoutActive ? '#c9a24a' : 'rgba(201,162,74,0.34)'}
          strokeWidth={boardActive || lookoutActive ? 1.5 : 1}
        />
        <text x="280" y="36" fill="#e5c982" fontSize="11" fontWeight="700" className="gex-mono">
          SONGLIN YANG’S 4:1 GATED DELTANET
        </text>

        {/* Incoming word token stream */}
        <g>
          <rect x="280" y="88" width="60" height="32" rx="3" fill="#1d1812" stroke="#5cc8d7" strokeWidth="1.2" />
          <text x="310" y="102" textAnchor="middle" fill="#a4e8f2" fontSize="10" className="gex-mono">
            NEW WORD
          </text>
          <text x="310" y="114" textAnchor="middle" fill="#ebe4d6" fontSize="11" fontWeight="700" className="gex-mono">
            {boardActive ? 'qty = 5' : 'qty = 3'}
          </text>
          <line x1="340" y1="104" x2="372" y2="104" stroke="#5cc8d7" strokeWidth="2" className="gex-flow" />
          <polygon points="370,99 378,104 370,109" fill="#5cc8d7" />
        </g>

        {/* 4 Smart Whiteboard Layers */}
        <g className="gex-smooth" opacity={oldActive ? 0.65 : 1}>
          {/* Stacked 4-layer backplates */}
          <rect x="388" y="48" width="166" height="110" rx="3" fill="#181410" stroke="rgba(201,162,74,0.28)" />
          <rect x="384" y="53" width="166" height="110" rx="3" fill="#1a1611" stroke="rgba(201,162,74,0.38)" />
          <rect
            x="380"
            y="58"
            width="166"
            height="110"
            rx="3"
            fill="#1f1a13"
            stroke={boardActive ? '#f6e2a8' : '#c9a24a'}
            strokeWidth={boardActive ? 1.8 : 1.2}
          />
          <text x="392" y="76" fill="#e5c982" fontSize="10.5" fontWeight="700" className="gex-mono">
            4× SMART WHITEBOARD
          </text>

          {/* Row 1: Fade old clutter */}
          <rect x="392" y="86" width="142" height="24" rx="2" fill="#0f161c" stroke="rgba(168,151,122,0.25)" />
          <text x="400" y="102" fill="#90a4ad" fontSize="10.5" opacity={boardActive ? 0.42 : 0.7} className="gex-smooth">
            old chatter…
          </text>
          <text x="526" y="102" textAnchor="end" fill="#90a4ad" fontSize="9.5" className="gex-mono">
            FADE
          </text>

          {/* Row 2: Overwrite exact changed value */}
          <rect
            x="392"
            y="116"
            width="142"
            height="28"
            rx="2"
            fill={boardActive ? 'rgba(92,200,215,0.16)' : '#0f161c'}
            stroke={boardActive ? '#5cc8d7' : 'rgba(92,200,215,0.45)'}
            strokeWidth={boardActive ? 1.4 : 1}
            className="gex-smooth"
          />
          <text x="400" y="134" fill="#ebe4d6" fontSize="11.5" fontWeight="700" className="gex-mono">
            qty = {boardActive || lookoutActive ? '5' : '3'}
          </text>
          <text x="526" y="134" textAnchor="end" fill="#5cc8d7" fontSize="9.5" fontWeight="700" className="gex-mono">
            {boardActive ? 'UPDATED ✓' : 'FIXED'}
          </text>

          <text x="463" y="160" textAnchor="middle" fill="#8fb573" fontSize="10" fontWeight="700" className="gex-mono">
            CONSTANT SIZE · NEVER GROWS
          </text>
        </g>

        {/* Flow arrow to Lookout */}
        <line x1="554" y1="108" x2="582" y2="108" stroke="#c9a24a" strokeWidth="2" className="gex-flow" />
        <polygon points="580,103 588,108 580,113" fill="#c9a24a" />

        {/* 5th Layer: Full-Attention Lookout Tower */}
        <g className="gex-smooth" opacity={lookoutActive ? 1 : 0.6}>
          <rect
            x="590"
            y="54"
            width="100"
            height="114"
            rx="3"
            fill={lookoutActive ? 'rgba(201,162,74,0.14)' : '#181410'}
            stroke={lookoutActive ? '#f6e2a8' : 'rgba(201,162,74,0.38)'}
            strokeWidth={lookoutActive ? 1.8 : 1.1}
          />
          {/* Beacon scan cone sweeping back */}
          {lookoutActive && (
            <path
              d="M 640 94 L 382 68 L 382 146 Z"
              fill="rgba(229,201,130,0.09)"
              className="gex-beacon"
            />
          )}
          <circle cx="640" cy="94" r="16" fill="#231c13" stroke="#e5c982" strokeWidth="1.5" />
          <circle cx="640" cy="94" r="6" fill="#f6e2a8" className={lookoutActive ? 'gex-breathe' : undefined} />
          <text x="640" y="128" textAnchor="middle" fill="#ebe4d6" fontSize="11" fontWeight="700" className="gex-mono">
            1× LOOKOUT
          </text>
          <text x="640" y="143" textAnchor="middle" fill="#d8c9a8" fontSize="10">
            Full scan every
          </text>
          <text x="640" y="156" textAnchor="middle" fill="#e5c982" fontSize="10" className="gex-mono">
            5th layer
          </text>
        </g>

        {/* Bottom summary bar */}
        <text x="485" y="199" textAnchor="middle" fill="#d8c9a8" fontSize="11">
          Fast streaming in <tspan fill="#5cc8d7" fontWeight="700">42.7 MB</tspan> instead of 200 MB — fits offline in a browser tab
        </text>
      </g>
    </svg>
  );
}

/** 2. Keller Jordan — Muon Optimiser: Zig-Zag AdamW vs. 90° Orthogonalized Glide down a narrow error valley. */
export function KellerJordanScene({ beat }: SceneProps) {
  const zigzagFocus = beat === 0;
  const orthoFocus = beat === 1;
  const glideFocus = beat === 2;

  // Progress coordinates of the two racers
  const adamPos = zigzagFocus ? { x: 204, y: 74 } : orthoFocus ? { x: 242, y: 156 } : { x: 280, y: 84 };
  const muonPos = zigzagFocus ? { x: 144, y: 116 } : orthoFocus ? { x: 274, y: 116 } : { x: 408, y: 116 };

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="Muon orthogonal optimiser contour valley race">
      <BlueprintGrid id="kj" />

      {/* LEFT: Narrow Error Valley */}
      <rect x="16" y="14" width="464" height="200" rx="3" fill="#0f161c" stroke="rgba(201,162,74,0.28)" />
      <text x="30" y="34" fill="#e5c982" fontSize="11" fontWeight="700" className="gex-mono">
        RACE TO LOW ERROR (NARROW TRAINING VALLEY)
      </text>

      {/* Topographic contour rings */}
      <g fill="none" stroke="rgba(201,162,74,0.18)" strokeWidth="1">
        <ellipse cx="408" cy="116" rx="348" ry="74" />
        <ellipse cx="408" cy="116" rx="260" ry="54" />
        <ellipse cx="408" cy="116" rx="172" ry="37" stroke="rgba(201,162,74,0.28)" />
        <ellipse cx="408" cy="116" rx="92" ry="21" stroke="rgba(143,181,115,0.35)" />
      </g>

      {/* Goal Bullseye */}
      <circle cx="408" cy="116" r="14" fill="rgba(143,181,115,0.18)" stroke="#8fb573" strokeWidth="1.5" />
      <circle cx="408" cy="116" r="4.5" fill="#8fb573" />
      <text x="408" y="146" textAnchor="middle" fill="#8fb573" fontSize="10.5" fontWeight="700" className="gex-mono">
        LOW ERROR
      </text>

      {/* Start Pin */}
      <circle cx="56" cy="116" r="5" fill="#d8c9a8" />
      <text x="56" y="136" textAnchor="middle" fill="#90a4ad" fontSize="10" className="gex-mono">
        START
      </text>

      {/* Standard AdamW Zig-Zag Path */}
      <path
        d="M 56 116 L 106 64 L 152 166 L 204 74 L 242 156 L 280 84 L 314 146"
        fill="none"
        stroke="#d9705a"
        strokeWidth={zigzagFocus ? 2.4 : 1.6}
        strokeOpacity={zigzagFocus ? 0.95 : 0.45}
        strokeDasharray="5 4"
        className={zigzagFocus ? 'gex-flow' : undefined}
      />
      <circle
        cx={adamPos.x}
        cy={adamPos.y}
        r="6.5"
        fill="#d9705a"
        stroke="#ebe4d6"
        strokeWidth="1.4"
        className="gex-smooth"
      />
      <text x="152" y="186" textAnchor="middle" fill="#e28d79" fontSize="10.5" className="gex-mono">
        Standard AdamW: bounces wall-to-wall
      </text>

      {/* Muon Clean Straight Path */}
      <path
        d="M 56 116 L 408 116"
        fill="none"
        stroke="#5cc8d7"
        strokeWidth={glideFocus ? 3 : 2.2}
        strokeOpacity={zigzagFocus ? 0.55 : 1}
        className={glideFocus || orthoFocus ? 'gex-flow' : undefined}
      />
      <g className="gex-smooth" style={{ transform: `translate(${muonPos.x}px, ${muonPos.y}px)` }}>
        <circle cx="0" cy="0" r="12" fill="rgba(92,200,215,0.2)" className={glideFocus ? 'gex-ripple' : undefined} />
        <circle cx="0" cy="0" r="7" fill="#5cc8d7" stroke="#ebe4d6" strokeWidth="1.6" />
      </g>
      <text x="234" y="102" textAnchor="middle" fill="#a4e8f2" fontSize="11" fontWeight="700" className="gex-mono">
        Keller Jordan’s Muon: straight glide →
      </text>

      {/* RIGHT: Orthogonalization Mechanism Inset */}
      <rect
        x="496"
        y="14"
        width="208"
        height="200"
        rx="3"
        fill="#0f161c"
        stroke={orthoFocus ? '#f6e2a8' : 'rgba(201,162,74,0.34)'}
        strokeWidth={orthoFocus ? 1.6 : 1}
      />
      <text x="600" y="34" textAnchor="middle" fill="#e5c982" fontSize="11" fontWeight="700" className="gex-mono">
        {zigzagFocus ? 'BEFORE: CROOKED PUSH' : 'MUON: SNAP TO 90°'}
      </text>

      {/* Compass circle */}
      <circle cx="600" cy="112" r="54" fill="#1a1611" stroke="rgba(201,162,74,0.35)" strokeDasharray="3 4" />
      <circle cx="600" cy="112" r="3.5" fill="#ebe4d6" />

      {/* Right-angle marker shown when orthogonalized */}
      <path
        d="M 600 98 L 614 98 L 614 112"
        fill="none"
        stroke="#8fb573"
        strokeWidth="1.6"
        opacity={zigzagFocus ? 0 : 1}
        className="gex-smooth"
      />

      {/* Vector 1 */}
      <g
        className="gex-smooth"
        style={{
          transformOrigin: '600px 112px',
          transform: zigzagFocus ? 'rotate(-16deg)' : 'rotate(0deg)',
        }}
      >
        <line x1="600" y1="112" x2="646" y2="112" stroke="#e5c982" strokeWidth="2.8" strokeLinecap="round" />
        <polygon points="644,107 653,112 644,117" fill="#e5c982" />
      </g>

      {/* Vector 2 */}
      <g
        className="gex-smooth"
        style={{
          transformOrigin: '600px 112px',
          transform: zigzagFocus ? 'rotate(-42deg)' : 'rotate(-90deg)',
        }}
      >
        <line x1="600" y1="112" x2="646" y2="112" stroke="#5cc8d7" strokeWidth="2.8" strokeLinecap="round" />
        <polygon points="644,107 653,112 644,117" fill="#5cc8d7" />
      </g>

      <text x="600" y="185" textAnchor="middle" fill={zigzagFocus ? '#e28d79' : '#8fb573'} fontSize="11" fontWeight="700" className="gex-mono">
        {zigzagFocus ? 'Arrows crowd one axis' : 'Clean 90° balance ✓'}
      </text>
      <text x="600" y="201" textAnchor="middle" fill="#90a4ad" fontSize="10.5">
        {zigzagFocus ? 'Wastes step budget' : 'Every hidden weight pulls evenly'}
      </text>
    </svg>
  );
}

/** 3. Zhenda Xie — DeepSeek mHC: Unconstrained hyper-connections spike vs. 4-stream doubly-stochastic Birkhoff prism. */
export function ZhendaXieScene({ beat }: SceneProps) {
  const spikeFocus = beat === 0;
  const prismFocus = beat === 1;
  const steadyFocus = beat === 2;
  const lanes = [
    { y: 112, color: '#e5c982', label: 'S1' },
    { y: 136, color: '#5cc8d7', label: 'S2' },
    { y: 160, color: '#8d99c7', label: 'S3' },
    { y: 184, color: '#8fb573', label: 'S4' },
  ];
  const matrixVals = [
    ['.40', '.25', '.20', '.15'],
    ['.20', '.40', '.25', '.15'],
    ['.25', '.15', '.40', '.20'],
    ['.15', '.20', '.15', '.50'],
  ];

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="DeepSeek mHC doubly-stochastic 4-stream balance">
      <BlueprintGrid id="zx" />

      {/* TOP STRIP: Unconstrained Hyper-Connections Spike */}
      <g className="gex-smooth" opacity={spikeFocus ? 1 : 0.42}>
        <rect
          x="16"
          y="12"
          width="688"
          height="54"
          rx="3"
          fill="#181110"
          stroke={spikeFocus ? '#d9705a' : 'rgba(217,112,90,0.32)'}
          strokeWidth={spikeFocus ? 1.5 : 1}
        />
        <text x="28" y="31" fill="#e28d79" fontSize="10.5" fontWeight="700" className="gex-mono">
          OLD · UNCONSTRAINED 4 STREAMS
        </text>
        <text x="28" y="51" fill="#d8c9a8" fontSize="11">
          Unchecked mixing amplifies errors
        </text>

        {/* Calm input -> wild jagged spike */}
        <path d="M 248 39 L 330 39" stroke="#90a4ad" strokeWidth="2" />
        <rect x="330" y="24" width="66" height="30" rx="2" fill="#271714" stroke="#d9705a" />
        <text x="363" y="43" textAnchor="middle" fill="#e28d79" fontSize="10" className="gex-mono">
          MIX ×?
        </text>
        <path
          d="M 396 39 L 420 26 L 440 54 L 464 18 L 490 58 L 516 16 L 542 60 L 568 18"
          fill="none"
          stroke="#d9705a"
          strokeWidth="2.3"
          className={spikeFocus ? 'gex-flow' : undefined}
        />
        <rect x="582" y="24" width="110" height="30" rx="2" fill="rgba(217,112,90,0.18)" stroke="#d9705a" />
        <text x="637" y="43" textAnchor="middle" fill="#ffb1a1" fontSize="10.5" fontWeight="700" className="gex-mono">
          EXPLODES! 4.8×
        </text>
      </g>

      {/* BOTTOM MAIN: Zhenda Xie's mHC 4-Stream Prism */}
      <rect
        x="16"
        y="76"
        width="688"
        height="140"
        rx="3"
        fill="#0f161c"
        stroke={prismFocus || steadyFocus ? '#c9a24a' : 'rgba(201,162,74,0.34)'}
        strokeWidth={prismFocus || steadyFocus ? 1.5 : 1}
      />
      <text x="28" y="96" fill="#e5c982" fontSize="11" fontWeight="700" className="gex-mono">
        ZHENDA XIE’S mHC · 4 PARALLEL STREAMS THROUGH A BALANCED PRISM
      </text>

      {/* Input & Output 4 streams */}
      {lanes.map((lane) => (
        <g key={lane.label}>
          <text x="32" y={lane.y + 4} fill={lane.color} fontSize="10.5" fontWeight="700" className="gex-mono">
            {lane.label}
          </text>
          {/* Left incoming lane */}
          <line x1="56" y1={lane.y} x2="220" y2={lane.y} stroke={lane.color} strokeWidth="2.4" strokeOpacity="0.35" />
          <line
            x1="56"
            y1={lane.y}
            x2="220"
            y2={lane.y}
            stroke={lane.color}
            strokeWidth="2.4"
            className="gex-flow"
          />
          {/* Right balanced outgoing lane */}
          <line x1="416" y1={lane.y} x2="570" y2={lane.y} stroke={lane.color} strokeWidth="2.4" strokeOpacity="0.35" />
          <line
            x1="416"
            y1={lane.y}
            x2="570"
            y2={lane.y}
            stroke={lane.color}
            strokeWidth={steadyFocus ? 3 : 2.4}
            className="gex-flow"
          />
        </g>
      ))}

      {/* 4x4 Doubly-Stochastic Birkhoff Prism */}
      <g className="gex-smooth">
        <rect
          x="224"
          y="102"
          width="188"
          height="88"
          rx="3"
          fill="#1b1610"
          stroke={prismFocus ? '#f6e2a8' : '#c9a24a'}
          strokeWidth={prismFocus ? 2 : 1.2}
        />
        {matrixVals.map((row, r) =>
          row.map((val, c) => {
            const x = 232 + c * 35;
            const y = 109 + r * 19;
            const diag = r === c;
            return (
              <g key={`${r}-${c}`}>
                <rect
                  x={x}
                  y={y}
                  width="31"
                  height="15"
                  rx="2"
                  fill={diag ? 'rgba(201,162,74,0.34)' : 'rgba(92,200,215,0.14)'}
                  stroke={prismFocus && diag ? '#f6e2a8' : 'rgba(201,162,74,0.32)'}
                />
                <text x={x + 15.5} y={y + 11} textAnchor="middle" fill="#ebe4d6" fontSize="9.5" className="gex-mono">
                  {val}
                </text>
              </g>
            );
          }),
        )}
        {/* Row sums = 100% */}
        {[0, 1, 2, 3].map((r) => (
          <text
            key={r}
            x="392"
            y={120 + r * 19}
            textAnchor="middle"
            fill={prismFocus ? '#8fb573' : '#90a4ad'}
            fontSize="9.5"
            fontWeight="700"
            className="gex-mono"
          >
            =100%
          </text>
        ))}
        <text x="318" y="206" textAnchor="middle" fill="#e5c982" fontSize="10" className="gex-mono">
          Every row &amp; column = 100% (no leak!)
        </text>
      </g>

      {/* Far-Right Safe Pressure Gauge */}
      <g className="gex-smooth" opacity={steadyFocus ? 1 : 0.72}>
        <rect
          x="582"
          y="102"
          width="110"
          height="98"
          rx="3"
          fill="#171d17"
          stroke={steadyFocus ? '#8fb573' : 'rgba(143,181,115,0.45)'}
          strokeWidth={steadyFocus ? 1.8 : 1.1}
        />
        <text x="637" y="120" textAnchor="middle" fill="#90a4ad" fontSize="9.5" className="gex-mono">
          SIGNAL LIMIT
        </text>
        {/* Meter track */}
        <rect x="602" y="130" width="70" height="14" rx="2" fill="#0f130f" stroke="rgba(143,181,115,0.4)" />
        <rect x="604" y="132" width="62" height="10" rx="1" fill="#8fb573" />
        <text x="637" y="166" textAnchor="middle" fill="#8fb573" fontSize="15" fontWeight="700" className="gex-mono">
          ≤ 1.00
        </text>
        <text x="637" y="183" textAnchor="middle" fill="#e8dcc4" fontSize="10.5">
          Rock-steady
        </text>
        <text x="637" y="195" textAnchor="middle" fill="#90a4ad" fontSize="9.5" className="gex-mono">
          20 LAYERS DEEP
        </text>
      </g>
    </svg>
  );
}

/** 4. Yu Zhang — Kimi Delta Attention (per-channel forget speeds) + Block AttnRes (learned depth lookback). */
export function YuZhangScene({ beat }: SceneProps) {
  const kdaFocus = beat === 0;
  const attnResFocus = beat === 1;
  const fusedFocus = beat === 2;

  const channels = [
    { name: 'Small talk', pct: 22, tag: 'Drop fast', color: '#90a4ad' },
    { name: 'Style / tone', pct: 54, tag: 'Gentle fade', color: '#8d99c7' },
    { name: 'Maths steps', pct: 82, tag: 'Hold steady', color: '#5cc8d7' },
    { name: 'Tool rules', pct: 96, tag: 'Lock tight', color: '#e5c982' },
  ];

  const blocks = [
    { id: 'B1', x: 386, weight: '44%', highlight: true },
    { id: 'B2', x: 444, weight: '10%', highlight: false },
    { id: 'B3', x: 502, weight: '32%', highlight: true },
    { id: 'B4', x: 560, weight: '6%', highlight: false },
    { id: 'B5', x: 618, weight: '8%', highlight: false },
  ];

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="Yu Zhang KDA per-channel memory and Block AttnRes lookback">
      <BlueprintGrid id="yz" />

      {/* LEFT PANEL: Per-channel forget dials (KDA) */}
      <g className="gex-smooth" opacity={attnResFocus ? 0.55 : 1}>
        <rect
          x="16"
          y="16"
          width="326"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={kdaFocus || fusedFocus ? '#5cc8d7' : 'rgba(201,162,74,0.28)'}
          strokeWidth={kdaFocus ? 1.6 : 1}
        />
        <text x="30" y="37" fill="#a4e8f2" fontSize="11" fontWeight="700" className="gex-mono">
          1. KDA · CUSTOM FORGET DIALS
        </text>
        <text x="30" y="53" fill="#90a4ad" fontSize="11">
          Each memory channel fades at its own pace
        </text>

        {channels.map((ch, idx) => {
          const y = 74 + idx * 32;
          const barW = Math.round((ch.pct / 100) * 144);
          return (
            <g key={ch.name}>
              <text x="30" y={y + 12} fill="#e8dcc4" fontSize="11.5">
                {ch.name}
              </text>
              <rect x="114" y={y + 1} width="144" height="14" rx="2" fill="#1d1914" stroke="rgba(201,162,74,0.2)" />
              <rect
                x="114"
                y={y + 1}
                width={kdaFocus || fusedFocus ? barW : Math.max(24, barW - 14)}
                height="14"
                rx="2"
                fill={ch.color}
                className="gex-smooth"
              />
              <circle
                cx={114 + (kdaFocus || fusedFocus ? barW : Math.max(24, barW - 14))}
                cy={y + 8}
                r="5.5"
                fill="#ebe4d6"
                stroke={ch.color}
                strokeWidth="2"
                className="gex-smooth"
              />
              <text x="268" y={y + 12} fill={ch.color} fontSize="10" className="gex-mono">
                {ch.tag}
              </text>
            </g>
          );
        })}

        <text x="179" y="201" textAnchor="middle" fill="#90a4ad" fontSize="10.5" className="gex-mono">
          No more one-size-fits-all memory wipe
        </text>
      </g>

      {/* RIGHT PANEL: Block AttnRes (Direct Reach-Back) */}
      <g className="gex-smooth" opacity={kdaFocus ? 0.55 : 1}>
        <rect
          x="358"
          y="16"
          width="346"
          height="196"
          rx="3"
          fill="#0f161c"
          stroke={attnResFocus || fusedFocus ? '#e5c982' : 'rgba(201,162,74,0.28)'}
          strokeWidth={attnResFocus ? 1.6 : 1}
        />
        <text x="372" y="37" fill="#e5c982" fontSize="11" fontWeight="700" className="gex-mono">
          2. BLOCK AttnRes · REACH STRAIGHT BACK
        </text>
        <text x="372" y="53" fill="#90a4ad" fontSize="11">
          Deep layers pick the clearest earlier blocks directly
        </text>

        {/* Output Target Jewel */}
        <rect
          x="590"
          y="60"
          width="98"
          height="34"
          rx="3"
          fill="rgba(201,162,74,0.16)"
          stroke={attnResFocus || fusedFocus ? '#f6e2a8' : '#c9a24a'}
          strokeWidth="1.5"
        />
        <text x="639" y="75" textAnchor="middle" fill="#ebe4d6" fontSize="10.5" fontWeight="700" className="gex-mono">
          OUTPUT
        </text>
        <text x="639" y="88" textAnchor="middle" fill="#e5c982" fontSize="9.5" className="gex-mono">
          SMART MIX
        </text>

        {/* Learned Lookback Arcs */}
        <path
          d="M 404 136 Q 486 58 590 74"
          fill="none"
          stroke="#e5c982"
          strokeWidth={attnResFocus || fusedFocus ? 2.8 : 1.6}
          className="gex-flow"
        />
        <rect x="448" y="74" width="38" height="16" rx="2" fill="#231c11" stroke="#e5c982" />
        <text x="467" y="85.5" textAnchor="middle" fill="#f6e2a8" fontSize="9.5" fontWeight="700" className="gex-mono">
          44%
        </text>

        <path
          d="M 520 136 Q 552 94 590 82"
          fill="none"
          stroke="#5cc8d7"
          strokeWidth={attnResFocus || fusedFocus ? 2.4 : 1.4}
          className="gex-flow"
        />
        <rect x="526" y="102" width="38" height="16" rx="2" fill="#132024" stroke="#5cc8d7" />
        <text x="545" y="113.5" textAnchor="middle" fill="#a4e8f2" fontSize="9.5" fontWeight="700" className="gex-mono">
          32%
        </text>

        {/* Layer Blocks Row */}
        {blocks.map((b) => (
          <g key={b.id}>
            <rect
              x={b.x}
              y="138"
              width="38"
              height="38"
              rx="3"
              fill={b.highlight ? 'rgba(201,162,74,0.18)' : '#1a1612'}
              stroke={b.highlight ? '#e5c982' : 'rgba(168,151,122,0.3)'}
              strokeWidth={b.highlight ? 1.5 : 1}
            />
            <text x={b.x + 19} y="156" textAnchor="middle" fill="#ebe4d6" fontSize="11" fontWeight="700" className="gex-mono">
              {b.id}
            </text>
            <text x={b.x + 19} y="170" textAnchor="middle" fill={b.highlight ? '#e5c982' : '#798f99'} fontSize="9" className="gex-mono">
              {b.weight}
            </text>
          </g>
        ))}

        {/* Fused GPU kernel ribbon on Beat 2 */}
        <rect
          x="374"
          y="186"
          width="314"
          height="19"
          rx="2"
          fill={fusedFocus ? 'rgba(143,181,115,0.18)' : 'transparent'}
          stroke={fusedFocus ? '#8fb573' : 'transparent'}
          className="gex-smooth"
        />
        <text
          x="531"
          y="199"
          textAnchor="middle"
          fill={fusedFocus ? '#8fb573' : '#90a4ad'}
          fontSize="10.5"
          fontWeight={fusedFocus ? '700' : '400'}
          className="gex-mono"
        >
          {fusedFocus ? '⚡ Powered by fla-core fused GPU kernels' : 'Skips blurry layer-by-layer telephone'}
        </text>
      </g>
    </svg>
  );
}

/** 5. Venmugil Elango — LatentMoE: Squeeze into 256-D latent lens, wake only 3 of 15 experts + 1 shared. */
export function VenmugilElangoScene({ beat }: SceneProps) {
  const tokenExamples = [
    { token: 'def sort()', active: [0, 6, 11], accent: '#5cc8d7', topic: 'Code & Logic' },
    { token: '∫ x² dx', active: [2, 7, 13], accent: '#e5c982', topic: 'Maths & Proof' },
    { token: 'tool_call', active: [4, 8, 14], accent: '#8d99c7', topic: 'Tools & Safety' },
  ];
  const current = tokenExamples[beat % tokenExamples.length];

  const expertLabels = [
    'Code', 'Prose', 'Maths', 'World', 'JSON',
    'Syntax', 'Logic', 'Calc', 'Tools', 'Bio',
    'Hist', 'Loops', 'Style', 'Proof', 'Guard',
  ];

  return (
    <svg viewBox="0 0 720 228" className="gex-svg" role="img" aria-label="LatentMoE shared latent compression and top-3 expert routing">
      <BlueprintGrid id="ve" />

      {/* 1. Incoming Word */}
      <g>
        <text x="68" y="34" textAnchor="middle" fill="#90a4ad" fontSize="10" className="gex-mono">
          1. INPUT WORD
        </text>
        <rect x="20" y="84" width="96" height="44" rx="3" fill="#1b1712" stroke={current.accent} strokeWidth="1.6" className="gex-smooth" />
        <text x="68" y="104" textAnchor="middle" fill="#ebe4d6" fontSize="12" fontWeight="700" className="gex-mono">
          {current.token}
        </text>
        <text x="68" y="120" textAnchor="middle" fill={current.accent} fontSize="9.5" className="gex-mono">
          1024-D wide
        </text>
        {/* Wide beam entering funnel */}
        <path d="M 116 94 L 154 98 M 116 106 L 154 106 M 116 118 L 154 114" stroke={current.accent} strokeWidth="1.8" className="gex-flow" />
      </g>

      {/* 2. Compress Lens (Latent Bottleneck) */}
      <g>
        <text x="204" y="34" textAnchor="middle" fill="#e5c982" fontSize="10" fontWeight="700" className="gex-mono">
          2. SQUEEZE PASS
        </text>
        <polygon
          points="156,64 252,86 252,126 156,148"
          fill="rgba(201,162,74,0.13)"
          stroke="#e5c982"
          strokeWidth="1.5"
        />
        <text x="204" y="103" textAnchor="middle" fill="#ebe4d6" fontSize="12" fontWeight="700" className="gex-mono">
          256-D
        </text>
        <text x="204" y="118" textAnchor="middle" fill="#e5c982" fontSize="9.5" className="gex-mono">
          LATENT LENS
        </text>
        <text x="204" y="168" textAnchor="middle" fill="#90a4ad" fontSize="10">
          4× slimmer traffic
        </text>
      </g>

      {/* 3. 15 Specialist Pods (3x5) + 1 Shared Generalist */}
      <g>
        <text x="418" y="24" textAnchor="middle" fill="#e5c982" fontSize="10.5" fontWeight="700" className="gex-mono">
          3. WAKE ONLY 3 OF 15 SPECIALISTS (12 STAY ASLEEP)
        </text>

        {/* Routing wires drawn cleanly BEHIND all 15 specialist pods */}
        {current.active.map((idx) => {
          const row = Math.floor(idx / 5);
          const col = idx % 5;
          const x = 288 + col * 53;
          const y = 36 + row * 44;
          return (
            <g key={`wire-${idx}`}>
              <path
                d={`M 252 106 Q 270 ${y + 16} ${x} ${y + 16}`}
                fill="none"
                stroke={current.accent}
                strokeWidth="2"
                strokeOpacity="0.8"
                className="gex-flow"
              />
              <path
                d={`M ${x + 46} ${y + 16} Q 560 ${y + 16} 578 106`}
                fill="none"
                stroke={current.accent}
                strokeWidth="1.8"
                strokeOpacity="0.8"
                className="gex-flow"
              />
            </g>
          );
        })}

        {/* Solid specialist pod tiles rendered cleanly ABOVE all routing wires */}
        {expertLabels.map((lbl, idx) => {
          const row = Math.floor(idx / 5);
          const col = idx % 5;
          const x = 288 + col * 53;
          const y = 36 + row * 44;
          const isLit = current.active.includes(idx);
          return (
            <g key={lbl}>
              <rect
                x={x}
                y={y}
                width="46"
                height="32"
                rx="3"
                fill={isLit ? '#1e2b36' : '#0f161c'}
                stroke={isLit ? current.accent : 'rgba(168,151,122,0.28)'}
                strokeWidth={isLit ? 1.8 : 1}
                className="gex-smooth"
              />
              <text
                x={x + 23}
                y={y + 20}
                textAnchor="middle"
                fill={isLit ? '#ebe4d6' : '#798f99'}
                fontSize="10"
                fontWeight={isLit ? '700' : '400'}
                className="gex-mono"
              >
                {lbl}
              </text>
            </g>
          );
        })}

        {/* Always-on Shared Generalist */}
        <path d="M 252 114 Q 266 190 288 190" fill="none" stroke="#8fb573" strokeWidth="1.6" strokeDasharray="4 4" />
        <path d="M 546 190 Q 564 190 578 114" fill="none" stroke="#8fb573" strokeWidth="1.6" strokeDasharray="4 4" />
        <rect x="288" y="176" width="258" height="28" rx="3" fill="rgba(143,181,115,0.14)" stroke="#8fb573" strokeWidth="1.2" />
        <text x="417" y="194" textAnchor="middle" fill="#c7e6b2" fontSize="10.5" fontWeight="700" className="gex-mono">
          + 1 ALWAYS-ON SHARED GENERALIST
        </text>
      </g>

      {/* 4. Output Efficiency Summary */}
      <g>
        <text x="642" y="34" textAnchor="middle" fill="#8fb573" fontSize="10" fontWeight="700" className="gex-mono">
          4. FAST OUTPUT
        </text>
        <rect x="578" y="64" width="126" height="92" rx="3" fill="#151914" stroke="#8fb573" strokeWidth="1.4" />
        <text x="641" y="90" textAnchor="middle" fill="#8fb573" fontSize="18" fontWeight="700" className="gex-mono">
          ~35%
        </text>
        <text x="641" y="108" textAnchor="middle" fill="#ebe4d6" fontSize="11" fontWeight="600">
          fewer FLOPs
        </text>
        <text x="641" y="128" textAnchor="middle" fill="#d8c9a8" fontSize="10">
          Active: {current.topic}
        </text>
        <text x="641" y="144" textAnchor="middle" fill="#90a4ad" fontSize="9.5" className="gex-mono">
          FULL 333M BRAIN
        </text>
      </g>
    </svg>
  );
}
