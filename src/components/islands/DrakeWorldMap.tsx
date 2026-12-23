// Interactive 16th-century Drake Age-of-Sail world chart for Masaq' Reach (/orbitals/masaq/factions).
// Copperplate/Portolan aesthetic: Kraken, Sea Serpent (Hic Sunt Dracones), spouting Leviathan whale,
// Drake's Golden Hind galleons & dotted voyage track, four-winds corner scrolls, ornate cartouche,
// 16-point compass rose, Portolan rhumb lines, smooth animated zoom/pan, zoom-revealed country labels,
// fullscreen toggle, and a docked brass faction card with 1-click lab doors.

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react';
import { Maximize2, Minimize2, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { feature } from 'topojson-client';
import worldAtlas from 'world-atlas/countries-110m.json';
import { go as goPage } from '@/lib/go';
import { MasaqRiskFrame } from '@/components/MasaqRiskFrame';
import '@/styles/drake-map.css';
import { Tip } from '@/components/ui/tooltip';
import { useShortcut } from '@ui-sdk/react/shortcuts';

export interface MapLabLink {
  key: string;
  short: string;
  href: string;
  external?: boolean;
}

export interface MapCountryInfo {
  country: string;
  name: string;
  labsCount: number;
  researchCount: number;
  topLabs: string[];
  labs: MapLabLink[];
  /** Datacentre compute power in gigawatts (Risk "armies") */
  dcGw: number;
  /** Disclosed lab funding in approximate USD billions (Risk "treasury") */
  fundingB: number;
  /** Openness leaning: open | mixed | closed */
  openness: string;
  /** Chip position (e.g. Fabs, Design, Equipment & materials, Buys in) */
  chips: string;
}

type MapMode = 'labs' | 'armies' | 'treasury' | 'openness';

const MODES: { key: MapMode; label: string; hint: string }[] = [
  { key: 'labs', label: 'AI Labs', hint: 'AI labs & research institutions' },
  { key: 'armies', label: 'Data centres (GW)', hint: 'datacentre compute power' },
  { key: 'treasury', label: 'Funding ($)', hint: 'disclosed lab capital' },
  { key: 'openness', label: 'Openness', hint: 'open vs closed weights' },
];

function fmtMoney(b: number): string {
  if (b >= 100) return `$${Math.round(b)}B`;
  if (b >= 1) return `$${b.toFixed(1).replace(/\.0$/, '')}B`;
  if (b >= 0.05) return `$${Math.round(b * 1000)}M`;
  return '';
}

function fmtGw(gw: number): string {
  if (gw >= 10) return `${Math.round(gw)}GW`;
  if (gw >= 1) return `${gw.toFixed(1).replace(/\.0$/, '')}GW`;
  if (gw >= 0.1) return `${gw.toFixed(1)}GW`;
  return '';
}

function tierFor(info: MapCountryInfo, mode: MapMode): string {
  if (mode === 'armies') {
    if (info.dcGw >= 5) return 'risk-armies-3';
    if (info.dcGw >= 1) return 'risk-armies-2';
    if (info.dcGw >= 0.2) return 'risk-armies-1';
    return 'risk-armies-0';
  }
  if (mode === 'treasury') {
    if (info.fundingB >= 10) return 'risk-money-3';
    if (info.fundingB >= 1) return 'risk-money-2';
    if (info.fundingB > 0) return 'risk-money-1';
    return 'risk-money-0';
  }
  if (mode === 'openness') {
    if (info.openness === 'open') return 'risk-open';
    if (info.openness === 'closed') return 'risk-closed';
    return 'risk-mixed';
  }
  return info.labsCount >= 6 ? 'drake-tier-major' : info.labsCount >= 2 ? 'drake-tier-mid' : 'drake-tier-base';
}

function tokenText(info: MapCountryInfo, mode: MapMode): string {
  if (mode === 'armies') return fmtGw(info.dcGw);
  if (mode === 'treasury') return fmtMoney(info.fundingB);
  if (mode === 'openness') return info.openness ? info.openness[0].toUpperCase() : '';
  return info.labsCount > 0 ? String(info.labsCount) : '';
}

function tokenImportant(info: MapCountryInfo, mode: MapMode): boolean {
  if (mode === 'armies') return info.dcGw >= 1.0;
  if (mode === 'treasury') return info.fundingB >= 1.0;
  if (mode === 'openness') return info.labsCount >= 2;
  return info.labsCount >= 2;
}

interface Props {
  countries: MapCountryInfo[];
}

interface GeoFeature {
  id?: string | number;
  properties?: { name?: string };
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  } | null;
}

const NUM_TO_CC: Record<string, string> = {
  '008': 'al', '032': 'ar', '036': 'au', '040': 'at', '048': 'bh', '056': 'be', '076': 'br', '096': 'bn',
  '100': 'bg', '116': 'kh', '124': 'ca', '152': 'cl', '156': 'cn', '158': 'tw', '191': 'hr', '203': 'cz',
  '208': 'dk', '233': 'ee', '246': 'fi', '250': 'fr', '276': 'de', '300': 'gr', '344': 'hk', '348': 'hu',
  '352': 'is', '356': 'in', '360': 'id', '372': 'ie', '376': 'il', '380': 'it', '392': 'jp', '410': 'kr',
  '414': 'kw', '418': 'la', '428': 'lv', '438': 'li', '440': 'lt', '442': 'lu', '458': 'my', '484': 'mx',
  '499': 'me', '512': 'om', '528': 'nl', '554': 'nz', '578': 'no', '598': 'pg', '604': 'pe', '608': 'ph',
  '616': 'pl', '620': 'pt', '634': 'qa', '642': 'ro', '643': 'ru', '682': 'sa', '702': 'sg', '703': 'sk',
  '705': 'si', '710': 'za', '724': 'es', '752': 'se', '756': 'ch', '764': 'th', '784': 'ae', '792': 'tr',
  '807': 'mk', '818': 'eg', '826': 'gb', '840': 'us', '704': 'vn', '104': 'mm',
};

// Small territories & city-states rendered as brass harbour beacons for effortless clicking at any zoom
const BEACONS: { cc: string; lon: number; lat: number }[] = [
  { cc: 'sg', lon: 103.82, lat: 1.35 },
  { cc: 'hk', lon: 114.17, lat: 22.32 },
  { cc: 'bh', lon: 50.55, lat: 26.07 },
  { cc: 'li', lon: 9.55, lat: 47.17 },
  { cc: 'lu', lon: 6.13, lat: 49.81 },
  { cc: 'bn', lon: 114.73, lat: 4.54 },
  { cc: 'qa', lon: 51.18, lat: 25.35 },
  { cc: 'kw', lon: 47.48, lat: 29.31 },
  { cc: 'il', lon: 34.85, lat: 31.05 },
  { cc: 'me', lon: 19.37, lat: 42.71 },
  { cc: 'mk', lon: 21.75, lat: 41.61 },
  { cc: 'al', lon: 20.17, lat: 41.15 },
  { cc: 'si', lon: 14.99, lat: 46.15 },
];

// Clean visual label anchors (lon, lat) for major & zoomed-in countries
const LABEL_ANCHORS: Record<string, [number, number]> = {
  us: [-98, 39], ca: [-106, 56], mx: [-102, 23], br: [-52, -10], ar: [-64, -36], cl: [-71, -33], pe: [-76, -10],
  gb: [-2.5, 54.5], ie: [-8, 53.3], fr: [2.2, 46.6], es: [-3.7, 40.4], pt: [-8.2, 39.6], de: [10.4, 51.1],
  nl: [5.3, 52.3], be: [4.5, 50.7], ch: [8.2, 46.8], it: [12.5, 42.8], at: [14.5, 47.6], pl: [19.1, 52.1],
  cz: [15.5, 49.8], sk: [19.7, 48.7], hu: [19.5, 47.2], ro: [25, 45.9], bg: [25.5, 42.7], gr: [22.4, 39.2],
  hr: [16, 45.2], se: [16, 62], no: [9, 61.5], dk: [9.5, 56.1], fi: [26, 64], ee: [25, 58.6], lv: [24.6, 56.9],
  lt: [23.9, 55.2], is: [-19, 65], ru: [90, 62], tr: [35, 39], eg: [30, 26.8], za: [24, -29],
  sa: [45, 24], ae: [54.3, 24], om: [56.5, 21.5], in: [79, 22], cn: [104, 35], jp: [138.5, 36.5],
  kr: [127.8, 36.4], tw: [121, 23.7], vn: [106.5, 16.5], th: [101, 15.5], my: [102, 4], id: [115, -2],
  ph: [122.5, 12.5], mm: [96.5, 21], kh: [105, 12.6], la: [103, 18.5], au: [134, -25.5], nz: [172.5, -42],
  pg: [144, -6],
};

const W = 1200;
const H = 640;
const PAD_X = 36;
const PAD_Y = 30;
const INNER_W = W - PAD_X * 2;
const INNER_H = H - PAD_Y * 2;

const LAT_MAX = 78;
const LAT_MIN = -58;
const mercY = (lat: number): number => {
  const clamped = Math.max(LAT_MIN, Math.min(LAT_MAX, lat));
  const rad = (clamped * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + rad / 2));
};
const Y_MAX = mercY(LAT_MAX);
const Y_MIN = mercY(LAT_MIN);

function project(lon: number, lat: number): [number, number] {
  const x = PAD_X + ((lon + 180) / 360) * INNER_W;
  const y = PAD_Y + ((Y_MAX - mercY(lat)) / (Y_MAX - Y_MIN)) * INNER_H;
  return [x, y];
}

function ringToPath(ring: number[][]): string {
  if (!ring.length) return '';
  let d = '';
  let prevLon: number | null = null;
  for (let i = 0; i < ring.length; i++) {
    const [lon, lat] = ring[i];
    const [x, y] = project(lon, lat);
    const jump = prevLon !== null && Math.abs(lon - prevLon) > 180;
    d += `${i === 0 || jump ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    prevLon = lon;
  }
  return d + 'Z';
}

function geomToPath(geom: GeoFeature['geometry']): string {
  if (!geom) return '';
  if (geom.type === 'Polygon') {
    return (geom.coordinates as number[][][]).map(ringToPath).join(' ');
  }
  if (geom.type === 'MultiPolygon') {
    return (geom.coordinates as number[][][][])
      .map((poly) => poly.map(ringToPath).join(' '))
      .join(' ');
  }
  return '';
}

interface ViewBox { x: number; y: number; w: number; h: number }

const PRESETS: { key: string; label: string; vb: ViewBox }[] = [
  { key: 'world', label: 'World', vb: { x: 0, y: 0, w: W, h: H } },
  { key: 'europe', label: 'Europe', vb: { x: 470, y: 72, w: 300, h: 160 } },
  { key: 'asia', label: 'Asia-Pacific', vb: { x: 690, y: 120, w: 480, h: 256 } },
  { key: 'americas', label: 'Americas', vb: { x: 40, y: 70, w: 480, h: 256 } },
  { key: 'mea', label: 'Middle East & Africa', vb: { x: 465, y: 185, w: 360, h: 192 } },
];

function clampVB(vb: ViewBox): ViewBox {
  const minW = W / 10;
  const w = Math.max(minW, Math.min(W, vb.w));
  const h = (w * H) / W;
  const x = Math.max(0, Math.min(W - w, vb.x));
  const y = Math.max(0, Math.min(H - h, vb.y));
  return { x, y, w, h };
}

/** Smoothly builds a dotted ocean voyage path (inspired by Drake's 1577–1580 Golden Hind route). */
function voyagePath(coords: [number, number][]): string {
  return coords
    .map(([lon, lat], i) => {
      const [x, y] = project(lon, lat);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export default function DrakeWorldMap({ countries }: Props) {
  const byCC = useMemo(() => {
    const m = new Map<string, MapCountryInfo>();
    for (const c of countries) m.set(c.country, c);
    return m;
  }, [countries]);

  const shapes = useMemo(() => {
    const topo = worldAtlas as unknown as Parameters<typeof feature>[0] & {
      objects: { countries: Parameters<typeof feature>[1] };
    };
    const fc = feature(topo, topo.objects.countries) as unknown as { features: GeoFeature[] };
    return fc.features
      .map((f, idx) => {
        const num = String(f.id ?? '').padStart(3, '0');
        if (num === '010') return null;
        const cc = NUM_TO_CC[num] || '';
        const d = geomToPath(f.geometry);
        if (!d) return null;
        return { key: `${num}-${idx}`, cc, fallbackName: f.properties?.name || '', d };
      })
      .filter((x): x is { key: string; cc: string; fallbackName: string; d: string } => x !== null);
  }, []);

  const [vb, setVb] = useState<ViewBox>({ x: 0, y: 0, w: W, h: H });
  const [mode, setMode] = useState<MapMode>('labs');
  const [hover, setHover] = useState<{ info: MapCountryInfo; x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<MapCountryInfo | null>(null);
  const [playingAu, setPlayingAu] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; startVb: ViewBox; moved: boolean } | null>(null);
  const animRef = useRef<number>(0);

  const zoom = W / vb.w;

  // Smooth ease-out viewBox animation for preset buttons and zoom buttons
  const animateTo = useCallback((target: ViewBox) => {
    cancelAnimationFrame(animRef.current);
    const clamped = clampVB(target);
    const startTime = performance.now();
    const duration = 320;
    setVb((from) => {
      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        const ease = 1 - Math.pow(1 - t, 3);
        setVb({
          x: from.x + (clamped.x - from.x) * ease,
          y: from.y + (clamped.y - from.y) * ease,
          w: from.w + (clamped.w - from.w) * ease,
          h: from.h + (clamped.h - from.h) * ease,
        });
        if (t < 1) animRef.current = requestAnimationFrame(step);
      };
      animRef.current = requestAnimationFrame(step);
      return from;
    });
  }, []);

  useEffect(() => () => cancelAnimationFrame(animRef.current), []);

  const zoomBy = useCallback((factor: number, cx?: number, cy?: number, animate = false) => {
    setVb((cur) => {
      const nextW = Math.max(W / 10, Math.min(W, cur.w / factor));
      const nextH = (nextW * H) / W;
      const anchorX = cx !== undefined ? cx : cur.x + cur.w / 2;
      const anchorY = cy !== undefined ? cy : cur.y + cur.h / 2;
      const rx = (anchorX - cur.x) / cur.w;
      const ry = (anchorY - cur.y) / cur.h;
      const next = clampVB({ x: anchorX - rx * nextW, y: anchorY - ry * nextH, w: nextW, h: nextH });
      if (animate) {
        animateTo(next);
        return cur;
      }
      return next;
    });
  }, [animateTo]);

  // Escape closes docked country card or fullscreen view
  useShortcut(selected || expanded ? 'escape' : null, () => {
    if (selected) setSelected(null);
    else setExpanded(false);
  }, { allowInInput: true, description: 'Close the country card, or the full map' });

  const onWheel = (e: ReactWheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    cancelAnimationFrame(animRef.current);
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const mx = vb.x + ((e.clientX - rect.left) / rect.width) * vb.w;
    const my = vb.y + ((e.clientY - rect.top) / rect.height) * vb.h;
    const factor = e.deltaY < 0 ? 1.24 : 1 / 1.24;
    zoomBy(factor, mx, my, false);
  };

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    cancelAnimationFrame(animRef.current);
    dragRef.current = { startX: e.clientX, startY: e.clientY, startVb: vb, moved: false };
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dxPx = e.clientX - d.startX;
    const dyPx = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dxPx, dyPx) < 4) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
      try { svgRef.current?.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    }
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = (dxPx / rect.width) * d.startVb.w;
    const dy = (dyPx / rect.height) * d.startVb.h;
    setVb(clampVB({ x: d.startVb.x - dx, y: d.startVb.y - dy, w: d.startVb.w, h: d.startVb.h }));
  };

  const onPointerUp = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const updateTooltip = (info: MapCountryInfo, clientX: number, clientY: number) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    setHover({ info, x: clientX - rect.left, y: clientY - rect.top });
  };

  const handleCountryClick = (info: MapCountryInfo, e: React.MouseEvent) => {
    if (dragRef.current?.moved) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) {
      goPage(`/countries/${encodeURIComponent(info.country)}/labs`, e);
      return;
    }
    setSelected((cur) => (cur?.country === info.country ? null : info));
  };

  const handleCountryDoubleClick = (info: MapCountryInfo, e: React.MouseEvent) => {
    e.preventDefault();
    goPage(`/countries/${encodeURIComponent(info.country)}/labs`, e);
  };

  // Precompute Portolan rhumb lines from three maritime compass hubs
  const rhumbLines = useMemo(() => {
    const hubs: [number, number][] = [project(-32, 18), project(-142, -16), project(78, -16)];
    const lines: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
    hubs.forEach(([hx, hy], hi) => {
      for (let i = 0; i < 16; i++) {
        const ang = (i * Math.PI) / 8;
        lines.push({
          key: `r-${hi}-${i}`,
          x1: hx,
          y1: hy,
          x2: hx + Math.cos(ang) * 1400,
          y2: hy + Math.sin(ang) * 1400,
        });
      }
    });
    return lines;
  }, []);

  // Dotted Golden Hind / maritime trade arcs
  const voyageWest = useMemo(() => voyagePath([
    [-4.1, 50.3], [-16, 36], [-24, 15], [-36, -10], [-56, -38], [-69, -54], [-78, -42], [-84, -14], [-115, 18], [-152, 22], [-178, 12],
  ]), []);
  const voyageEast = useMemo(() => voyagePath([
    [178, 12], [148, 8], [126, 2], [105, -8], [75, -24], [38, -34], [18, -35], [2, -16], [-18, 14], [-14, 38], [-4.1, 50.3],
  ]), []);

  const meridians = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];
  const parallels = [-45, -23.44, 0, 23.44, 45, 66.56];

  // Coordinates for mythical creatures, galleons, and cartographic ornaments
  const [roseX, roseY] = project(-138, -28);
  const [krakenX, krakenY] = project(-36, 44);
  const [serpentX, serpentY] = project(-16, -24);
  const [whaleX, whaleY] = project(76, -30);
  const [ship1X, ship1Y] = project(-122, 6);
  const [ship2X, ship2Y] = project(60, -8);

  return (
    <section
      className={`drakemapwrap bay fine${expanded ? ' expanded' : ''}`}
      ref={wrapRef}
      aria-label="Age of Sail interactive world chart of Masaq' Reach"
    >
      <div className="drakemapbar">
        <div className="drakemaptitle">
          <span className="drakemaplatin">ORBIS TERRARUM · MASAQ&apos; REACH</span>
          <div className="drakemapmodes" role="group" aria-label="War-room map layer">
            {MODES.map((m) => (
              <Tip key={m.key} label={m.hint}><button
                type="button"
                className={`drakemapmode${mode === m.key ? ' on' : ''}`}
                aria-pressed={mode === m.key}
                onClick={() => setMode(m.key)}
              >
                {m.label}
              </button></Tip>
            ))}
          </div>
          <Tip label="Play Sovereign Australia"><button
            type="button"
            className="drakemapplaybtn"
            onClick={() => setPlayingAu(true)}
          >
            Play Sovereign Australia
          </button></Tip>
        </div>
        <div className="drakemapcontrols">
          <div className="drakemappresets" role="group" aria-label="Zoom to region">
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                className="drakemappreset"
                onClick={() => animateTo(p.vb)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="drakemapzoom" role="group" aria-label="Map zoom controls">
            <Tip label="Zoom in"><button type="button" onClick={() => zoomBy(1.45, undefined, undefined, true)} aria-label="Zoom in"><Plus size={14} /></button></Tip>
            <span className="drakemapreadout">{zoom.toFixed(1)}×</span>
            <button type="button" onClick={() => zoomBy(1 / 1.45, undefined, undefined, true)} aria-label="Zoom out" title="Zoom out" disabled={zoom <= 1.02}><Minus size={14} /></button>
            <button type="button" onClick={() => animateTo({ x: 0, y: 0, w: W, h: H })} aria-label="Reset view" title="Reset view" disabled={zoom <= 1.02}><RotateCcw size={13} /></button>
            <Tip label={expanded ? 'Exit expanded chart' : 'Expand chart'}><button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? 'Exit expanded chart' : 'Expand chart'}
            >
              {expanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button></Tip>
          </div>
        </div>
      </div>

      <div className={`drakemapstage${dragging ? ' dragging' : ''}`}>
        <svg
          ref={svgRef}
          className="drakemapsvg"
          viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
          onWheel={onWheel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onMouseLeave={() => setHover(null)}
          role="group"
          aria-label="World map of AI labs by country"
        >
          <defs>
            <radialGradient id="drake-sea" cx="50%" cy="46%" r="68%">
              <stop offset="0%" stopColor="#16212c" />
              <stop offset="58%" stopColor="#0e161f" />
              <stop offset="100%" stopColor="#080c12" />
            </radialGradient>
            {/* Subtle engraved copperplate shoreline glow */}
            <filter id="drake-coast" x="-4%" y="-4%" width="108%" height="108%">
              <feDropShadow dx="0" dy="0" stdDeviation="1.4" floodColor="#b8925a" floodOpacity="0.22" />
            </filter>
            {/* Subtle aged-vellum stipple grain */}
            <filter id="drake-grain">
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
              <feColorMatrix type="saturate" values="0" />
            </filter>
            <clipPath id="drake-inner">
              <rect x={PAD_X} y={PAD_Y} width={INNER_W} height={INNER_H} />
            </clipPath>
          </defs>

          {/* Outer engraved plate */}
          <rect x={0} y={0} width={W} height={H} fill="#0a0d11" />
          <rect x={PAD_X} y={PAD_Y} width={INNER_W} height={INNER_H} fill="url(#drake-sea)" />

          <g clipPath="url(#drake-inner)">
            {/* Subtle parchment/copperplate grain overlay */}
            <rect x={PAD_X} y={PAD_Y} width={INNER_W} height={INNER_H} filter="url(#drake-grain)" opacity={0.035} pointerEvents="none" />

            {/* Portolan rhumb lines */}
            <g className="drake-rhumbs" stroke="#b8925a" strokeOpacity={0.09} strokeWidth={0.6 / Math.sqrt(zoom)} pointerEvents="none">
              {rhumbLines.map((l) => (
                <line key={l.key} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
              ))}
            </g>

            {/* Graticule lines & Tropics */}
            <g className="drake-graticule" stroke="#b8925a" strokeOpacity={0.14} strokeWidth={0.7 / Math.sqrt(zoom)} pointerEvents="none">
              {meridians.map((lon) => {
                const [x] = project(lon, 0);
                return <line key={`m-${lon}`} x1={x} y1={PAD_Y} x2={x} y2={PAD_Y + INNER_H} />;
              })}
              {parallels.map((lat) => {
                const [, y] = project(0, lat);
                const special = lat === 0 || Math.abs(lat) === 23.44;
                return (
                  <line
                    key={`p-${lat}`}
                    x1={PAD_X}
                    y1={y}
                    x2={PAD_X + INNER_W}
                    y2={y}
                    strokeDasharray={Math.abs(lat) === 23.44 ? '4 4' : undefined}
                    strokeOpacity={special ? 0.28 : 0.14}
                  />
                );
              })}
            </g>

            {/* Faint dotted Golden Hind circumnavigation track */}
            <g fill="none" stroke="#d4aa6a" strokeOpacity={0.22} strokeWidth={0.95 / Math.sqrt(zoom)} strokeDasharray="3 4" pointerEvents="none">
              <path d={voyageWest} />
              <path d={voyageEast} />
            </g>

            {/* Classical Latin ocean legends & Tropic captions */}
            <g className="drake-oceans" fill="#c7a063" fillOpacity={0.26} fontFamily="Georgia, serif" fontStyle="italic" textAnchor="middle" pointerEvents="none">
              <text x={project(-142, 14)[0]} y={project(-142, 14)[1]} fontSize={13} letterSpacing={5}>MARE PACIFICVM</text>
              <text x={project(-35, 22)[0]} y={project(-35, 22)[1]} fontSize={11.5} letterSpacing={4}>OCEANVS ATLANTICVS</text>
              <text x={project(78, -16)[0]} y={project(78, -16)[1]} fontSize={11.5} letterSpacing={4}>OCEANVS INDICVS</text>
              <text x={project(-154, 24.8)[0]} y={project(-154, 24.8)[1]} fontSize={6.5} letterSpacing={2} fillOpacity={0.32}>TROPICVS CANCRI</text>
              <text x={project(-154, -22)[0]} y={project(-154, -22)[1]} fontSize={6.5} letterSpacing={2} fillOpacity={0.32}>TROPICVS CAPRICORNI</text>
              <text x={project(-154, 1.5)[0]} y={project(-154, 1.5)[1]} fontSize={6.5} letterSpacing={2} fillOpacity={0.32}>AEQVATOR</text>
            </g>

            {/* MYTHICAL CREATURE 1: THE KRAKEN (North Atlantic) */}
            <g transform={`translate(${krakenX}, ${krakenY}) scale(0.9)`} className="drake-motif" pointerEvents="none">
              {/* Engraved sea ripples */}
              <path d="M-36,12 Q-18,7 0,12 Q18,17 36,12" fill="none" stroke="#b8925a" strokeOpacity={0.32} strokeWidth={0.8} />
              <path d="M-28,17 Q-12,13 4,17 Q20,21 30,17" fill="none" stroke="#b8925a" strokeOpacity={0.22} strokeWidth={0.6} />
              {/* Domed Kraken mantle */}
              <path d="M-9,5 C-11,-14 -4,-23 0,-25 C4,-23 11,-14 9,5 Z" fill="#18222c" stroke="#c89e5c" strokeOpacity={0.68} strokeWidth={1} />
              <path d="M-5,-10 Q0,-17 5,-10 M-6,-4 Q0,-10 6,-4" fill="none" stroke="#c89e5c" strokeOpacity={0.4} strokeWidth={0.6} />
              {/* Glowing eyes */}
              <circle cx={-3.5} cy={0} r={1.4} fill="#e5b96c" fillOpacity={0.85} />
              <circle cx={3.5} cy={0} r={1.4} fill="#e5b96c" fillOpacity={0.85} />
              {/* Six writhing curling tentacles */}
              <path d="M-7,4 C-18,2 -28,-6 -24,-14 C-21,-19 -15,-14 -19,-10" fill="none" stroke="#c89e5c" strokeOpacity={0.65} strokeWidth={1.35} strokeLinecap="round" />
              <path d="M-9,7 C-22,10 -34,4 -32,-4 C-31,-9 -25,-6 -27,-2" fill="none" stroke="#c89e5c" strokeOpacity={0.55} strokeWidth={1.2} strokeLinecap="round" />
              <path d="M-5,9 C-14,17 -24,20 -29,14" fill="none" stroke="#c89e5c" strokeOpacity={0.5} strokeWidth={1.1} strokeLinecap="round" />
              <path d="M7,4 C18,2 28,-6 24,-14 C21,-19 15,-14 19,-10" fill="none" stroke="#c89e5c" strokeOpacity={0.65} strokeWidth={1.35} strokeLinecap="round" />
              <path d="M9,7 C22,10 34,4 32,-4 C31,-9 25,-6 27,-2" fill="none" stroke="#c89e5c" strokeOpacity={0.55} strokeWidth={1.2} strokeLinecap="round" />
              <path d="M5,9 C14,17 24,20 29,14" fill="none" stroke="#c89e5c" strokeOpacity={0.5} strokeWidth={1.1} strokeLinecap="round" />
              <text y={27} textAnchor="middle" fill="#c89e5c" fillOpacity={0.42} fontSize={6.5} fontFamily="Georgia, serif" fontStyle="italic" letterSpacing={2}>KRAKEN</text>
            </g>

            {/* MYTHICAL CREATURE 2: SEA SERPENT / LEVIATHAN (South Atlantic — HIC SVNT DRACONES) */}
            <g transform={`translate(${serpentX}, ${serpentY}) scale(0.95)`} className="drake-motif" pointerEvents="none">
              {/* Water baseline */}
              <path d="M-44,6 Q-30,2 -16,6 Q0,10 16,6 Q32,2 44,6" fill="none" stroke="#b8925a" strokeOpacity={0.3} strokeWidth={0.75} />
              {/* Sinuous dragon-serpent arches rising from waves */}
              <path d="M-34,5 C-32,-9 -22,-11 -16,-3 C-10,5 -4,6 0,-4 C5,-14 15,-12 18,4" fill="none" stroke="#c89e5c" strokeOpacity={0.68} strokeWidth={2.2} strokeLinecap="round" />
              {/* Dorsal spines */}
              <path d="M-28,-6 L-27,-10 M-23,-7 L-22,-11 M4,-9 L5,-13 M9,-10 L10,-14" stroke="#e5b96c" strokeOpacity={0.6} strokeWidth={0.8} />
              {/* Horned serpent head & forked tongue */}
              <path d="M16,-1 C21,-6 28,-5 31,-2 C28,1 23,2 18,1 Z" fill="#18222c" stroke="#c89e5c" strokeOpacity={0.72} strokeWidth={0.95} />
              <path d="M22,-5 L20,-10 M25,-4 L26,-9" stroke="#e5b96c" strokeOpacity={0.65} strokeWidth={0.75} />
              <path d="M31,-2 L36,-3 M34,-2.5 L37,-0.5" stroke="#e5b96c" strokeOpacity={0.65} strokeWidth={0.65} />
              {/* Coiled tail fluke */}
              <path d="M-34,5 C-39,2 -43,-4 -40,-9 C-37,-5 -35,-4 -33,-6" fill="none" stroke="#c89e5c" strokeOpacity={0.6} strokeWidth={1.1} strokeLinecap="round" />
              <text y={18} textAnchor="middle" fill="#c89e5c" fillOpacity={0.44} fontSize={6.5} fontFamily="Georgia, serif" fontStyle="italic" letterSpacing={2}>HIC SVNT DRACONES</text>
            </g>

            {/* MYTHICAL CREATURE 3: SPOUTING LEVIATHAN WHALE (Indian Ocean) */}
            <g transform={`translate(${whaleX}, ${whaleY}) scale(0.9)`} className="drake-motif" pointerEvents="none">
              <path d="M-34,6 Q-16,2 2,6 Q20,10 34,6" fill="none" stroke="#b8925a" strokeOpacity={0.3} strokeWidth={0.75} />
              {/* Arched whale back */}
              <path d="M-22,5 C-18,-9 4,-11 16,1 C20,4 24,4 28,-4 C24,-3 22,-6 24,-9 C19,-6 17,-2 15,2" fill="#16202a" stroke="#c89e5c" strokeOpacity={0.65} strokeWidth={1.15} strokeLinecap="round" strokeLinejoin="round" />
              {/* Eye & baleen lines */}
              <circle cx={-12} cy={0} r={1.1} fill="#e5b96c" fillOpacity={0.8} />
              <path d="M-19,4 L-12,4 M-18,2 L-14,2" stroke="#c89e5c" strokeOpacity={0.4} strokeWidth={0.6} />
              {/* Twin fountain water spouts */}
              <path d="M-9,-7 C-10,-15 -16,-19 -20,-16 M-9,-7 C-8,-15 -2,-19 2,-16" fill="none" stroke="#e5b96c" strokeOpacity={0.65} strokeWidth={0.9} strokeLinecap="round" />
              <text y={17} textAnchor="middle" fill="#c89e5c" fillOpacity={0.4} fontSize={6.5} fontFamily="Georgia, serif" fontStyle="italic" letterSpacing={2}>LEVIATHAN</text>
            </g>

            {/* AGE OF SAIL GALLEONS UNDER FULL SAIL */}
            {[
              { x: ship1X, y: ship1Y, s: 0.78, flip: 1 },
              { x: ship2X, y: ship2Y, s: 0.72, flip: -1 },
            ].map((sh, idx) => (
              <g key={`ship-${idx}`} transform={`translate(${sh.x}, ${sh.y}) scale(${sh.s * sh.flip}, ${sh.s})`} className="drake-motif" pointerEvents="none">
                <path d="M-18,7 Q0,4 18,7" fill="none" stroke="#b8925a" strokeOpacity={0.34} strokeWidth={0.75} />
                {/* Hull */}
                <path d="M-13,5 L-16,-1 L14,-1 L10,5 Z" fill="#1b242e" stroke="#c89e5c" strokeOpacity={0.72} strokeWidth={0.95} />
                {/* Masts & billowing square sails */}
                <line x1={-4} y1={-1} x2={-4} y2={-19} stroke="#c89e5c" strokeOpacity={0.7} strokeWidth={0.9} />
                <line x1={5} y1={-1} x2={5} y2={-15} stroke="#c89e5c" strokeOpacity={0.65} strokeWidth={0.8} />
                <path d="M-11,-15 Q-2,-11 -11,-4 L-2,-4 Q5,-11 -2,-15 Z" fill="#241e15" stroke="#d9b272" strokeOpacity={0.7} strokeWidth={0.85} />
                <path d="M1,-12 Q7,-9 1,-4 L8,-4 Q13,-9 8,-12 Z" fill="#241e15" stroke="#d9b272" strokeOpacity={0.65} strokeWidth={0.8} />
                {/* Pennant */}
                <path d="M-4,-19 L3,-17.5 L-4,-16" fill="#e5b96c" fillOpacity={0.75} />
              </g>
            ))}

            {/* Country polygons */}
            <g filter="url(#drake-coast)">
              {shapes.map((s) => {
                const info = s.cc ? byCC.get(s.cc) : undefined;
                if (!info) {
                  return (
                    <path
                      key={s.key}
                      d={s.d}
                      className="drake-land drake-land-uncharted"
                      strokeWidth={0.6 / Math.sqrt(zoom)}
                    />
                  );
                }
                const tierCls = tierFor(info, mode);
                const isSelected = selected?.country === info.country;
                return (
                  <path
                    key={s.key}
                    d={s.d}
                    className={`drake-land drake-land-charted ${tierCls}${isSelected ? ' selected' : ''}`}
                    strokeWidth={(isSelected ? 1.5 : 0.85) / Math.sqrt(zoom)}
                    tabIndex={0}
                    role="button"
                    aria-pressed={isSelected}
                    aria-label={`${info.name} (${info.labsCount} ${info.labsCount === 1 ? 'lab' : 'labs'})`}
                    onMouseMove={(e) => updateTooltip(info, e.clientX, e.clientY)}
                    onMouseEnter={(e) => updateTooltip(info, e.clientX, e.clientY)}
                    onMouseLeave={() => setHover(null)}
                    onClick={(e) => handleCountryClick(info, e)}
                    onDoubleClick={(e) => handleCountryDoubleClick(info, e)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(info);
                      }
                    }}
                  />
                );
              })}
            </g>

            {/* Risk-style brass war-room counters (troops / treasury / lab count / openness) with collision declutter */}
            <g className="drake-tokens">
              {(() => {
                const scale = Math.max(0.32, Math.min(1, 1 / Math.sqrt(zoom)));
                const score = (c: MapCountryInfo): number => {
                  const selBonus = selected?.country === c.country ? 1e9 : 0;
                  if (mode === 'treasury') return selBonus + c.fundingB * 100 + c.labsCount;
                  if (mode === 'armies') return selBonus + c.dcGw * 100 + c.labsCount;
                  return selBonus + c.labsCount * 10 + c.researchCount;
                };
                const candidates = countries
                  .filter((c) => LABEL_ANCHORS[c.country] && tokenText(c, mode) && (zoom >= 1.8 || tokenImportant(c, mode)))
                  .sort((a, b) => score(b) - score(a));
                const placed: { x1: number; y1: number; x2: number; y2: number }[] = [];
                const visible: { c: MapCountryInfo; tx: number; ty: number; txt: string; pillW: number }[] = [];
                for (const c of candidates) {
                  const pt = LABEL_ANCHORS[c.country];
                  const txt = tokenText(c, mode);
                  if (!pt || !txt) continue;
                  const [tx, ty] = project(pt[0], pt[1]);
                  const pillW = Math.max(20, txt.length * 6.2 + 10);
                  const hw = (pillW * scale) / 2 + 2;
                  const hh = 9 * scale + 2;
                  const box = { x1: tx - hw, y1: ty - hh, x2: tx + hw, y2: ty + hh };
                  if (zoom < 2.2 && selected?.country !== c.country) {
                    const collides = placed.some((b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2));
                    if (collides) continue;
                  }
                  placed.push(box);
                  visible.push({ c, tx, ty, txt, pillW });
                }
                return visible.map(({ c, tx, ty, txt, pillW }) => {
                  const isSel = selected?.country === c.country;
                  return (
                    <g
                      key={`tok-${c.country}`}
                      transform={`translate(${tx}, ${ty}) scale(${scale})`}
                      className={`drake-token drake-token-${mode}${isSel ? ' selected' : ''}`}
                      aria-hidden="true"
                      onMouseMove={(e) => updateTooltip(c, e.clientX, e.clientY)}
                      onMouseEnter={(e) => updateTooltip(c, e.clientX, e.clientY)}
                      onMouseLeave={() => setHover(null)}
                      onClick={(e) => handleCountryClick(c, e)}
                      onDoubleClick={(e) => handleCountryDoubleClick(c, e)}
                    >
                      <rect x={-pillW / 2} y={-9} width={pillW} height={18} rx={9} />
                      <text y={3.2} textAnchor="middle">{txt}</text>
                    </g>
                  );
                });
              })()}
            </g>

            {/* Zoom-revealed antique serif country labels */}
            {zoom >= 2.1 ? (
              <g className="drake-labels" pointerEvents="none">
                {countries.map((c) => {
                  const pt = LABEL_ANCHORS[c.country];
                  if (!pt) return null;
                  const [lx, ly] = project(pt[0], pt[1]);
                  const fs = Math.max(3.2, Math.min(8.2, 10.5 / zoom));
                  const offset = Math.max(6, 13 / Math.sqrt(zoom));
                  return (
                    <text
                      key={`lbl-${c.country}`}
                      x={lx}
                      y={ly + offset}
                      textAnchor="middle"
                      fontSize={fs}
                      className={selected?.country === c.country ? 'drake-label on' : 'drake-label'}
                    >
                      {c.name.toUpperCase()}
                    </text>
                  );
                })}
              </g>
            ) : null}

            {/* Brass harbour beacons for small territories / city-states */}
            <g>
              {BEACONS.map((b) => {
                const info = byCC.get(b.cc);
                if (!info) return null;
                const [bx, by] = project(b.lon, b.lat);
                const r = Math.max(2.1, 4.4 / Math.sqrt(zoom));
                const isSelected = selected?.country === info.country;
                return (
                  <g
                    key={b.cc}
                    className={`drake-beacon${isSelected ? ' selected' : ''}`}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    aria-label={`${info.name} (${info.labsCount} ${info.labsCount === 1 ? 'lab' : 'labs'})`}
                    onMouseMove={(e) => updateTooltip(info, e.clientX, e.clientY)}
                    onMouseEnter={(e) => updateTooltip(info, e.clientX, e.clientY)}
                    onMouseLeave={() => setHover(null)}
                    onClick={(e) => handleCountryClick(info, e)}
                    onDoubleClick={(e) => handleCountryDoubleClick(info, e)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(info);
                      }
                    }}
                  >
                    <circle cx={bx} cy={by} r={r * 2.2} fill="transparent" />
                    <circle cx={bx} cy={by} r={r} className="drake-beacon-dot" strokeWidth={0.8 / Math.sqrt(zoom)} />
                  </g>
                );
              })}
            </g>

            {/* Ornate 16-point Compass Rose in the South Pacific */}
            <g transform={`translate(${roseX}, ${roseY})`} className="drake-rose" pointerEvents="none">
              <circle r={38} fill="none" stroke="#b8925a" strokeOpacity={0.36} strokeWidth={0.9} />
              <circle r={33} fill="none" stroke="#b8925a" strokeOpacity={0.22} strokeWidth={0.6} strokeDasharray="2 2" />
              <circle r={12} fill="none" stroke="#b8925a" strokeOpacity={0.28} strokeWidth={0.6} />
              {[0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5, 180, 202.5, 225, 247.5, 270, 292.5, 315, 337.5].map((deg) => {
                const cardinal = deg % 90 === 0;
                const inter = deg % 45 === 0 && !cardinal;
                const len = cardinal ? -35 : inter ? -26 : -17;
                const w = cardinal ? 4.2 : inter ? 3.0 : 1.8;
                return (
                  <polygon
                    key={deg}
                    points={`0,${len} ${w},-6 0,0 -${w},-6`}
                    transform={`rotate(${deg})`}
                    fill={deg === 0 ? '#e5b96c' : cardinal ? '#c89e5c' : inter ? '#8c6f43' : '#5e4c2f'}
                    fillOpacity={cardinal ? 0.8 : 0.48}
                  />
                );
              })}
              {/* Fleur-de-lis tip on North */}
              <path d="M0,-41 C-3,-37 -5,-35 -2,-34 L0,-36 L2,-34 C5,-35 3,-37 0,-41 Z" fill="#e5b96c" fillOpacity={0.85} />
              <circle r={4} fill="#0e141c" stroke="#e5b96c" strokeWidth={1.1} />
              <text y={-44} textAnchor="middle" fill="#e5b96c" fontSize={9.5} fontFamily="Georgia, serif" letterSpacing={1}>N</text>
              <text y={50} textAnchor="middle" fill="#b8925a" fontSize={8.5} fontFamily="Georgia, serif">S</text>
              <text x={46} y={3} textAnchor="middle" fill="#b8925a" fontSize={8.5} fontFamily="Georgia, serif">E</text>
              <text x={-46} y={3} textAnchor="middle" fill="#b8925a" fontSize={8.5} fontFamily="Georgia, serif">W</text>
            </g>

            {/* Engraved Cartouche in lower-left corner */}
            <g transform={`translate(${PAD_X + 18}, ${PAD_Y + INNER_H - 66})`} pointerEvents="none">
              <rect x={0} y={0} width={174} height={50} rx={3} fill="#0b1017" fillOpacity={0.86} stroke="#b8925a" strokeOpacity={0.55} strokeWidth={1} />
              <rect x={4} y={4} width={166} height={42} rx={2} fill="none" stroke="#b8925a" strokeOpacity={0.28} strokeWidth={0.7} />
              <text x={87} y={19} textAnchor="middle" fill="#e5b96c" fontSize={8.5} fontFamily="Georgia, serif" letterSpacing={2.2}>ORBIS TERRARVM</text>
              <line x1={28} y1={24} x2={146} y2={24} stroke="#b8925a" strokeOpacity={0.4} strokeWidth={0.6} />
              <text x={87} y={35} textAnchor="middle" fill="#c7b99e" fontSize={7.2} fontFamily="Georgia, serif" fontStyle="italic" letterSpacing={1}>
                Masaq&apos; Reach · {countries.length} Charted Nations
              </text>
              <text x={87} y={43} textAnchor="middle" fill="#9a8b72" fontSize={5.8} fontFamily="Georgia, serif" letterSpacing={1.4}>
                ANNO MMXXVI
              </text>
            </g>

            {/* Four-Winds classical corner scrolls */}
            <g fill="#b8925a" fillOpacity={0.28} fontSize={6.5} fontFamily="Georgia, serif" fontStyle="italic" letterSpacing={1.6} pointerEvents="none">
              <text x={PAD_X + 12} y={PAD_Y + 14}>ZEPHYRVS</text>
              <text x={PAD_X + INNER_W - 12} y={PAD_Y + 14} textAnchor="end">BOREAS</text>
              <text x={PAD_X + INNER_W - 12} y={PAD_Y + INNER_H - 10} textAnchor="end">EVRVS · AVSTER</text>
            </g>
          </g>

          {/* Double-ruled engraved cartographic border with alternating degree ticks */}
          <rect x={PAD_X} y={PAD_Y} width={INNER_W} height={INNER_H} fill="none" stroke="#b8925a" strokeOpacity={0.6} strokeWidth={1.2} />
          <rect x={PAD_X - 5} y={PAD_Y - 5} width={INNER_W + 10} height={INNER_H + 10} fill="none" stroke="#b8925a" strokeOpacity={0.35} strokeWidth={0.8} />
          <g fill="#b8925a" fillOpacity={0.62} fontSize={8.5} fontFamily="Georgia, serif" textAnchor="middle">
            {meridians.map((lon) => {
              const [x] = project(lon, 0);
              const lbl = lon === 0 ? '0°' : lon < 0 ? `${Math.abs(lon)}°W` : `${lon}°E`;
              return (
                <g key={`tlon-${lon}`}>
                  <line x1={x} y1={PAD_Y - 5} x2={x} y2={PAD_Y} stroke="#b8925a" strokeOpacity={0.55} strokeWidth={0.8} />
                  <line x1={x} y1={PAD_Y + INNER_H} x2={x} y2={PAD_Y + INNER_H + 5} stroke="#b8925a" strokeOpacity={0.55} strokeWidth={0.8} />
                  <text x={x} y={PAD_Y - 10}>{lbl}</text>
                </g>
              );
            })}
            {[-45, 0, 45].map((lat) => {
              const [, y] = project(0, lat);
              const lbl = lat === 0 ? 'EQ' : lat > 0 ? `${lat}°N` : `${Math.abs(lat)}°S`;
              return (
                <g key={`tlat-${lat}`}>
                  <line x1={PAD_X - 5} y1={y} x2={PAD_X} y2={y} stroke="#b8925a" strokeOpacity={0.55} strokeWidth={0.8} />
                  <line x1={PAD_X + INNER_W} y1={y} x2={PAD_X + INNER_W + 5} y2={y} stroke="#b8925a" strokeOpacity={0.55} strokeWidth={0.8} />
                  <text x={PAD_X - 18} y={y + 3}>{lbl}</text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Floating hover tooltip (hidden for the currently docked country) */}
        {hover && hover.info.country !== selected?.country ? (
          <div
            className="drakemaptip bay fine"
            style={{
              left: Math.min(hover.x + 14, (wrapRef.current?.clientWidth || 800) - 240),
              top: Math.max(12, hover.y - 16),
            }}
            role="status"
          >
            <div className="drakemaptiphead">
              <img className="flag" src={`/flags/${encodeURIComponent(hover.info.country)}.svg`} alt="" />
              <b>{hover.info.name}</b>
            </div>
            <div className="drakemaptipmeta">
              {hover.info.labsCount} {hover.info.labsCount === 1 ? 'lab' : 'labs'}
              {hover.info.dcGw ? ` · ${fmtGw(hover.info.dcGw)} compute` : ''}
              {hover.info.fundingB ? ` · ${fmtMoney(hover.info.fundingB)}` : ''}
            </div>
            {hover.info.topLabs.length ? (
              <div className="drakemaptiplabs">{hover.info.topLabs.join(' · ')}</div>
            ) : null}
            <div className="drakemaptipcta">Click for labs · Double-click to open</div>
          </div>
        ) : null}

        {/* Docked Faction Card: 1-click entry into any lab of the clicked country */}
        {selected ? (
          <aside className="drakemapdock bay fine" aria-label={`${selected.name} labs`}>
            <div className="drakemapdockhead">
              <img className="flag" src={`/flags/${encodeURIComponent(selected.country)}.svg`} alt="" />
              <div className="drakemapdocktitle">
                <b>{selected.name}</b>
                <span>
                  {selected.labsCount} {selected.labsCount === 1 ? 'lab' : 'labs'}
                  {selected.researchCount ? ` · ${selected.researchCount} research` : ''}
                </span>
              </div>
              <button type="button" className="drakemapdockclose" onClick={() => setSelected(null)} aria-label="Close">
                <X size={13} />
              </button>
            </div>
            <div className="drakemapdockstats">
              <div><span className="k">Compute</span><b>{selected.dcGw ? fmtGw(selected.dcGw) : '—'}</b></div>
              <div><span className="k">Treasury</span><b>{selected.fundingB ? fmtMoney(selected.fundingB) : '—'}</b></div>
              <div><span className="k">Openness</span><b>{selected.openness || '—'}</b></div>
              <div><span className="k">Silicon</span><b>{selected.chips || '—'}</b></div>
            </div>
            {selected.labs.length ? (
              <div className="drakemapdocklabs">
                {selected.labs.slice(0, 6).map((lab) => (
                  <a
                    key={lab.key}
                    className="labchip"
                    href={lab.href}
                    {...(lab.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                  >
                    <span>{lab.short}</span>
                    {lab.external ? <span className="labchipext" aria-hidden="true">↗</span> : null}
                  </a>
                ))}
              </div>
            ) : null}
            {selected.country === 'au' ? (
              <button type="button" className="drakemapdockplay" onClick={() => setPlayingAu(true)}>
                Play Sovereign Campaign →
              </button>
            ) : null}
            <a className="drakemapdockopen" href={`/countries/${encodeURIComponent(selected.country)}/labs`}>
              Open {selected.name} faction page →
            </a>
          </aside>
        ) : null}
      </div>
      {playingAu ? <MasaqRiskFrame onClose={() => setPlayingAu(false)} /> : null}

      {/* Mode-aware Risk war-room legend */}
      <div className="drakemaplegend">
        {mode === 'armies' ? (
          <>
            <span className="drakemaplegitem"><i className="sw sw-armies-3" />5+ GW compute</span>
            <span className="drakemaplegitem"><i className="sw sw-armies-2" />1–5 GW</span>
            <span className="drakemaplegitem"><i className="sw sw-armies-1" />0.2–1 GW</span>
            <span className="drakemaplegitem"><i className="sw sw-armies-0" />&lt;0.2 GW</span>
          </>
        ) : mode === 'treasury' ? (
          <>
            <span className="drakemaplegitem"><i className="sw sw-money-3" />$10B+ disclosed</span>
            <span className="drakemaplegitem"><i className="sw sw-money-2" />$1B–$10B</span>
            <span className="drakemaplegitem"><i className="sw sw-money-1" />&lt;$1B</span>
            <span className="drakemaplegitem"><i className="sw sw-money-0" />Undisclosed / public</span>
          </>
        ) : mode === 'openness' ? (
          <>
            <span className="drakemaplegitem"><i className="sw sw-open" />Open leaning</span>
            <span className="drakemaplegitem"><i className="sw sw-mixed" />Mixed</span>
            <span className="drakemaplegitem"><i className="sw sw-closed" />Closed leaning</span>
          </>
        ) : (
          <>
            <span className="drakemaplegitem"><i className="sw sw-major" />6+ labs</span>
            <span className="drakemaplegitem"><i className="sw sw-mid" />2–5 labs</span>
            <span className="drakemaplegitem"><i className="sw sw-base" />1 lab / research house</span>
          </>
        )}
        <span className="drakemaplegitem"><i className="sw sw-beacon" />Harbour beacon</span>
      </div>
    </section>
  );
}
