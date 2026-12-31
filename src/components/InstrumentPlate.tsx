import type { CSSProperties } from 'react';
import '@/styles/instrument-plate.css';

export type InstrumentVariant =
  | 'lab'
  | 'country'
  | 'forum'
  | 'meeting'
  | 'source'
  | 'language'
  | 'embedding'
  | 'model'
  | 'eval';

export interface InstrumentPlateProps {
  /** Deterministic seed string (e.g. lab key, model key, source key, forum key, eval slug). */
  seed: string;
  /** Visual diagram family for the blueprint interior. */
  variant: InstrumentVariant;
  /** Short monospaced top-left registration stamp (e.g. "AU · LAB", "EVAL · SUITE"). */
  kicker?: string;
  /** Optional secondary stamp next to kicker (e.g. year, param count, ISO code). */
  code?: string;
  /** Optional crisp display title rendered in bottom-left over a dark scrim. */
  title?: string;
  /** Optional short subtitle rendered beneath the title. */
  subtitle?: string;
  /** Displays muted diagonal hazard band + PANDEMIC ERA badge (for 2020–2023 forum meetings). */
  pandemic?: boolean;
  /** Additional CSS class(es) to fit the host card slot. */
  className?: string;
  /** Inline style override (e.g. height for hero banners). */
  style?: CSSProperties;
  /** Defaults to true (decorative inside titled cards); set false with ariaLabel for standalone use. */
  decorative?: boolean;
  /** Accessible label when decorative={false}. */
  ariaLabel?: string;
  /** Compact mode slightly enlarges type for small card thumbnails (e.g. 64px list rows). */
  compact?: boolean;
}

const DEFAULT_KICKER: Record<InstrumentVariant, string> = {
  lab: 'LAB · PROFILE',
  country: 'REGION · ATLAS',
  forum: 'FORUM · BLOC',
  meeting: 'SUMMIT · RECORD',
  source: 'CORPUS · SOURCE',
  language: 'CORPUS · LANG',
  embedding: 'VECTOR · SPACE',
  model: 'MODEL · SPEC',
  eval: 'EVAL · SUITE',
};

/** FNV-1a 32-bit hash for deterministic blueprint geometry. */
function hashSeed(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Simple Mulberry32 PRNG seeded from hashSeed. */
function makeRng(seed: string): () => number {
  let a = hashSeed(seed || 'nothing-up') || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function MeridianDiagram({ rng }: { rng: () => number }) {
  const cx = 360 + Math.round((rng() - 0.5) * 140);
  const cy = 175 + Math.round((rng() - 0.5) * 44);
  const rings = [52, 92, 134, 178].map((r) => r + Math.round((rng() - 0.5) * 10));
  const nodes = Array.from({ length: 7 }, (_, i) => {
    const angle = (i / 7) * Math.PI * 2 + rng() * 0.55;
    const dist = 48 + rng() * 126;
    return {
      x: Math.round(cx + Math.cos(angle) * dist),
      y: Math.round(cy + Math.sin(angle) * dist * 0.72),
      r: i % 3 === 0 ? 4.5 : 3,
      accent: i === 0 || i === 3,
    };
  });
  const edges: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [0, 3], [1, 5],
  ];
  return (
    <g>
      <line x1={cx - 210} y1={cy} x2={cx + 210} y2={cy} stroke="rgba(111,179,160,0.22)" strokeWidth="1" strokeDasharray="4 6" />
      <line x1={cx} y1={cy - 150} x2={cx} y2={cy + 150} stroke="rgba(111,179,160,0.22)" strokeWidth="1" strokeDasharray="4 6" />
      {rings.map((r, i) => (
        <ellipse
          key={r}
          cx={cx}
          cy={cy}
          rx={r}
          ry={Math.round(r * 0.72)}
          fill="none"
          stroke={i === 1 ? 'rgba(201,162,74,0.34)' : 'rgba(111,179,160,0.26)'}
          strokeWidth={i === 1 ? '1.25' : '0.9'}
          strokeDasharray={i === 2 ? '5 5' : undefined}
        />
      ))}
      {edges.map(([a, b], idx) => (
        <line
          key={idx}
          x1={nodes[a].x}
          y1={nodes[a].y}
          x2={nodes[b].x}
          y2={nodes[b].y}
          stroke="rgba(111,179,160,0.36)"
          strokeWidth="1"
        />
      ))}
      {nodes.map((n, i) => (
        <g key={i}>
          {n.accent ? <circle cx={n.x} cy={n.y} r={n.r + 6} fill="none" stroke="rgba(201,162,74,0.38)" strokeWidth="1" /> : null}
          <circle cx={n.x} cy={n.y} r={n.r} fill={n.accent ? '#c9a24a' : '#6fb3a0'} fillOpacity={n.accent ? 0.92 : 0.78} />
        </g>
      ))}
      <circle cx={cx} cy={cy} r="3" fill="#e8dcc4" />
    </g>
  );
}

function LatticeDiagram({ rng }: { rng: () => number }) {
  const cols = 4;
  const nodes: { x: number; y: number; active: boolean }[] = [];
  for (let c = 0; c < cols; c += 1) {
    const count = 2 + Math.floor(rng() * 2);
    for (let r = 0; r < count; r += 1) {
      nodes.push({
        x: 170 + c * 118 + Math.round((rng() - 0.5) * 28),
        y: 96 + (r + 0.5) * (170 / count) + Math.round((rng() - 0.5) * 18),
        active: rng() > 0.58,
      });
    }
  }
  const lines: { x1: number; y1: number; x2: number; y2: number; hi: boolean }[] = [];
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const dx = Math.abs(nodes[i].x - nodes[j].x);
      if (dx > 70 && dx < 165) {
        lines.push({
          x1: nodes[i].x,
          y1: nodes[i].y,
          x2: nodes[j].x,
          y2: nodes[j].y,
          hi: nodes[i].active && nodes[j].active,
        });
      }
    }
  }
  const arcY = 230 + Math.round((rng() - 0.5) * 20);
  return (
    <g>
      <path
        d={`M 120 ${arcY} Q 320 ${arcY - 110 - Math.round(rng() * 30)} 520 ${arcY}`}
        fill="none"
        stroke="rgba(201,162,74,0.28)"
        strokeWidth="1.2"
        strokeDasharray="6 5"
      />
      {lines.map((l, i) => (
        <line
          key={i}
          x1={l.x1}
          y1={l.y1}
          x2={l.x2}
          y2={l.y2}
          stroke={l.hi ? 'rgba(201,162,74,0.52)' : 'rgba(111,179,160,0.25)'}
          strokeWidth={l.hi ? '1.3' : '0.9'}
        />
      ))}
      {nodes.map((n, i) => (
        <g key={i}>
          <rect
            x={n.x - 9}
            y={n.y - 9}
            width="18"
            height="18"
            rx="3"
            fill="#0b1116"
            stroke={n.active ? '#c9a24a' : '#6fb3a0'}
            strokeWidth={n.active ? '1.5' : '1'}
            strokeOpacity={n.active ? 0.9 : 0.55}
          />
          <circle cx={n.x} cy={n.y} r="3" fill={n.active ? '#c9a24a' : '#6fb3a0'} />
        </g>
      ))}
    </g>
  );
}

function LedgerWaveDiagram({ rng }: { rng: () => number }) {
  const bars = Array.from({ length: 14 }, (_, i) => {
    const h = 22 + Math.round(rng() * 110);
    return {
      x: 152 + i * 26,
      h,
      accent: i === 2 || i === 7 || i === 11,
    };
  });
  const baseY = 238;
  const pts: string[] = [];
  const freq = 0.022 + rng() * 0.015;
  const phase = rng() * Math.PI * 2;
  for (let x = 136; x <= 536; x += 12) {
    const y = 148 + Math.sin(x * freq + phase) * 28 + Math.cos(x * freq * 0.45) * 14;
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return (
    <g>
      <line x1="136" y1={baseY} x2="540" y2={baseY} stroke="rgba(111,179,160,0.34)" strokeWidth="1" />
      <line x1="136" y1={baseY - 64} x2="540" y2={baseY - 64} stroke="rgba(111,179,160,0.14)" strokeWidth="1" strokeDasharray="3 5" />
      <line x1="136" y1={baseY - 128} x2="540" y2={baseY - 128} stroke="rgba(111,179,160,0.14)" strokeWidth="1" strokeDasharray="3 5" />
      {bars.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={baseY - b.h}
          width="14"
          height={b.h}
          rx="1.5"
          fill={b.accent ? 'rgba(201,162,74,0.38)' : 'rgba(111,179,160,0.22)'}
          stroke={b.accent ? 'rgba(201,162,74,0.75)' : 'rgba(111,179,160,0.45)'}
          strokeWidth="1"
        />
      ))}
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke="#c9a24a"
        strokeWidth="1.6"
        strokeOpacity="0.82"
      />
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke="#6fb3a0"
        strokeWidth="1"
        strokeOpacity="0.45"
        transform="translate(0, 18)"
        strokeDasharray="4 4"
      />
    </g>
  );
}

function ModelMatrixDiagram({ rng }: { rng: () => number }) {
  const blocks = [0, 1, 2, 3].map((i) => ({
    x: 156 + i * 86,
    y: 112 + Math.round((rng() - 0.5) * 16),
    rows: 3 + Math.floor(rng() * 2),
    accent: i === 1 || i === 2,
  }));
  return (
    <g>
      <line x1="96" y1="168" x2="544" y2="168" stroke="rgba(201,162,74,0.38)" strokeWidth="1.2" />
      <line x1="96" y1="192" x2="544" y2="192" stroke="rgba(111,179,160,0.28)" strokeWidth="1" strokeDasharray="6 4" />
      {blocks.map((b, idx) => (
        <g key={idx}>
          <rect
            x={b.x}
            y={b.y}
            width="64"
            height="128"
            rx="4"
            fill="#0b1116"
            fillOpacity="0.86"
            stroke={b.accent ? '#c9a24a' : '#6fb3a0'}
            strokeWidth={b.accent ? '1.5' : '1.1'}
            strokeOpacity={b.accent ? 0.85 : 0.6}
          />
          {Array.from({ length: b.rows }, (_, r) => (
            <rect
              key={r}
              x={b.x + 10}
              y={b.y + 14 + r * 24}
              width="44"
              height="14"
              rx="2"
              fill={b.accent && r === 1 ? 'rgba(201,162,74,0.42)' : 'rgba(111,179,160,0.24)'}
              stroke={b.accent && r === 1 ? 'rgba(201,162,74,0.85)' : 'rgba(111,179,160,0.45)'}
              strokeWidth="0.9"
            />
          ))}
        </g>
      ))}
      <circle cx="96" cy="168" r="4" fill="#c9a24a" />
      <circle cx="544" cy="168" r="4" fill="#6fb3a0" />
    </g>
  );
}

function shorten(text: string, max: number): string {
  const s = text.trim();
  return s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`;
}

export function InstrumentPlate({
  seed,
  variant,
  kicker,
  code,
  title,
  subtitle,
  pandemic = false,
  className = '',
  style,
  decorative = true,
  ariaLabel,
  compact = false,
}: InstrumentPlateProps) {
  const safeId = `ip-${hashSeed(`${variant}:${seed}`).toString(16)}`;
  const rng = makeRng(`${variant}:${seed}`);
  const stamp = kicker || DEFAULT_KICKER[variant];
  const fullStamp = code ? `${stamp} · ${code}` : stamp;
  const shownTitle = title ? shorten(title, 34) : undefined;
  const shownSub = subtitle ? shorten(subtitle, 56) : undefined;

  return (
    <div
      className={`instrument-plate ip-${variant}${pandemic ? ' is-pandemic' : ''}${compact ? ' is-compact' : ''}${className ? ` ${className}` : ''}`}
      style={style}
      aria-hidden={decorative ? 'true' : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : ariaLabel || `${stamp}${title ? `: ${title}` : ''}`}
    >
      <svg
        className="instrument-plate-svg"
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`${safeId}-bg`} cx="56%" cy="44%" r="72%">
            <stop offset="0%" stopColor={pandemic ? '#1a1715' : '#0f1a20'} />
            <stop offset="68%" stopColor="#0b1116" />
            <stop offset="100%" stopColor="#080c10" />
          </radialGradient>
          <pattern id={`${safeId}-grid-sm`} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(111,179,160,0.11)" strokeWidth="0.75" />
          </pattern>
          <pattern id={`${safeId}-grid-lg`} width="128" height="128" patternUnits="userSpaceOnUse">
            <rect width="128" height="128" fill={`url(#${safeId}-grid-sm)`} />
            <path d="M 128 0 L 0 0 0 128" fill="none" stroke="rgba(111,179,160,0.22)" strokeWidth="1" />
          </pattern>
          <pattern id={`${safeId}-hazard`} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <rect width="7" height="14" fill="rgba(201,162,74,0.22)" />
          </pattern>
          <linearGradient id={`${safeId}-scrim`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(8,12,16,0)" />
            <stop offset="60%" stopColor="rgba(8,12,16,0.52)" />
            <stop offset="100%" stopColor="rgba(8,12,16,0.92)" />
          </linearGradient>
        </defs>

        {/* Base blueprint ground */}
        <rect width="640" height="360" fill={`url(#${safeId}-bg)`} />
        <rect width="640" height="360" fill={`url(#${safeId}-grid-lg)`} />

        {/* Subtle geometric diagram determined by variant + seed */}
        {variant === 'country' || variant === 'lab' ? <MeridianDiagram rng={rng} /> : null}
        {variant === 'forum' || variant === 'meeting' ? <LatticeDiagram rng={rng} /> : null}
        {variant === 'source' || variant === 'language' || variant === 'embedding' || variant === 'eval' ? (
          <LedgerWaveDiagram rng={rng} />
        ) : null}
        {variant === 'model' ? <ModelMatrixDiagram rng={rng} /> : null}

        {/* Outer blueprint border hairline */}
        <rect x="14" y="14" width="612" height="332" fill="none" stroke="rgba(111,179,160,0.18)" strokeWidth="1" />

        {/* Burnished brass fiducial corner ticks */}
        <g stroke={pandemic ? '#c9a24a' : '#c9a24a'} strokeWidth="1.8" fill="none">
          <path d="M 14 34 L 14 14 L 34 14" />
          <path d="M 606 14 L 626 14 L 626 34" />
          <path d="M 14 326 L 14 346 L 34 346" />
          <path d="M 606 346 L 626 346 L 626 326" />
        </g>
        <g fill="#c9a24a">
          <circle cx="20" cy="20" r="1.6" />
          <circle cx="620" cy="20" r="1.6" />
          <circle cx="20" cy="340" r="1.6" />
          <circle cx="620" cy="340" r="1.6" />
        </g>

        {/* Bottom scrim when text is shown */}
        {shownTitle || shownSub ? <rect x="0" y="210" width="640" height="150" fill={`url(#${safeId}-scrim)`} /> : null}

        {/* Optional pandemic era hazard strip */}
        {pandemic ? (
          <g>
            <rect x="14" y="14" width="612" height="10" fill={`url(#${safeId}-hazard)`} />
            <rect x="478" y="34" width="132" height="24" rx="2" fill="rgba(11,17,22,0.92)" stroke="#c9a24a" strokeWidth="1" />
            <text
              x="544"
              y="50"
              textAnchor="middle"
              fill="#e3b341"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fontSize="11"
              fontWeight="600"
              letterSpacing="1.2"
            >
              PANDEMIC ERA
            </text>
          </g>
        ) : null}

        {/* Top-left monospace registration stamp */}
        {!compact ? (
          <g>
            <rect x="28" y="32" width={Math.min(340, Math.max(118, fullStamp.length * 8.4 + 22))} height="24" rx="2" fill="rgba(11,17,22,0.84)" stroke="rgba(201,162,74,0.42)" strokeWidth="1" />
            <text
              x="38"
              y="48"
              fill="#c9a24a"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fontSize="11.5"
              fontWeight="600"
              letterSpacing="1.1"
            >
              {fullStamp.toUpperCase()}
            </text>
          </g>
        ) : null}

        {/* Bottom-left crisp title / subtitle */}
        {shownTitle && !compact ? (
          <text
            x="30"
            y={shownSub ? '302' : '320'}
            fill="#e8dcc4"
            fontFamily="var(--display, Georgia, serif)"
            fontSize="26"
            fontWeight="600"
            letterSpacing="0.2"
          >
            {shownTitle}
          </text>
        ) : null}
        {shownSub && !compact ? (
          <text
            x="30"
            y="326"
            fill="rgba(232,220,196,0.74)"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontSize="12.5"
            letterSpacing="0.4"
          >
            {shownSub}
          </text>
        ) : null}
      </svg>
    </div>
  );
}

export default InstrumentPlate;
