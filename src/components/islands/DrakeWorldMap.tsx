// Interactive 2036 Global AI Atlas of sovereign nations and labs (/countries).
// Midnight Teal-Slate + Workshop Amber blueprint aesthetic: geodesic subsea-cable arcs,
// 2036 meridian calibration reticle, clean tracked monospace ocean captions, smooth animated
// zoom/pan, zoom-revealed country labels, fullscreen toggle, and a docked country card with 1-click lab doors.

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

/** Build a clean quadratic Bezier geodesic arc between two lon/lat points (without crossing the antimeridian). */
function cableArc(from: [number, number], to: [number, number], bend = -28): string {
  const [x1, y1] = project(from[0], from[1]);
  const [x2, y2] = project(to[0], to[1]);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 + bend;
  return `M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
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

  // Restrained subsea-cable / sovereign-commons geodesic arcs connecting major compute hubs
  const subseaArcs = useMemo(() => ([
    { key: 'syd-tyo', d: cableArc([151.2, -33.9], [139.7, 35.7], -24) },       // Sydney – Tokyo
    { key: 'syd-sfo-w', d: cableArc([151.2, -33.9], [180, -2], -18) },         // Sydney – San Francisco (west leg)
    { key: 'syd-sfo-e', d: cableArc([-180, -2], [-122.4, 37.8], -22) },        // Sydney – San Francisco (east leg)
    { key: 'lon-nyc', d: cableArc([-0.1, 51.5], [-74.0, 40.7], -32) },         // London – New York
    { key: 'cpt-lon', d: cableArc([18.4, -33.9], [-0.1, 51.5], -34) },         // Cape Town – London
    { key: 'sin-syd', d: cableArc([103.8, 1.3], [151.2, -33.9], -26) },        // Singapore – Sydney
  ]), []);

  const meridians = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];
  const parallels = [-45, -23.44, 0, 23.44, 45, 66.56];

  // Anchor for the 2036 meridian calibration reticle in the South Pacific
  const [reticleX, reticleY] = project(-138, -28);

  return (
    <section
      className={`drakemapwrap bay fine${expanded ? ' expanded' : ''}`}
      ref={wrapRef}
      aria-label="Interactive 2036 global AI atlas of sovereign nations and labs"
    >
      <div className="drakemapbar">
        <div className="drakemaptitle">
          <span className="drakemaplatin">GLOBAL AI ATLAS · 2036 COMMONS</span>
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
              <stop offset="0%" stopColor="#122029" />
              <stop offset="58%" stopColor="#0d161d" />
              <stop offset="100%" stopColor="#090d11" />
            </radialGradient>
            {/* Subtle verdigris shoreline edge */}
            <filter id="drake-coast" x="-4%" y="-4%" width="108%" height="108%">
              <feDropShadow dx="0" dy="0" stdDeviation="1.3" floodColor="#6fb3a0" floodOpacity="0.2" />
            </filter>
            {/* Ultra-fine blueprint texture grain */}
            <filter id="drake-grain">
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
              <feColorMatrix type="saturate" values="0" />
            </filter>
            <clipPath id="drake-inner">
              <rect x={PAD_X} y={PAD_Y} width={INNER_W} height={INNER_H} />
            </clipPath>
          </defs>

          {/* Outer blueprint plate */}
          <rect x={0} y={0} width={W} height={H} fill="#090d11" />
          <rect x={PAD_X} y={PAD_Y} width={INNER_W} height={INNER_H} fill="url(#drake-sea)" />

          <g clipPath="url(#drake-inner)">
            {/* Subtle surface grain */}
            <rect x={PAD_X} y={PAD_Y} width={INNER_W} height={INNER_H} filter="url(#drake-grain)" opacity={0.025} pointerEvents="none" />

            {/* Coordinate graticule & Tropics */}
            <g className="drake-graticule" stroke="#6fb3a0" strokeOpacity={0.13} strokeWidth={0.65 / Math.sqrt(zoom)} pointerEvents="none">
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
                    strokeOpacity={special ? 0.24 : 0.12}
                  />
                );
              })}
            </g>

            {/* Subsea-cable / sovereign-commons geodesic arcs */}
            <g fill="none" stroke="#6fb3a0" strokeOpacity={0.18} strokeWidth={1.0 / Math.sqrt(zoom)} strokeDasharray="3 5" pointerEvents="none">
              {subseaArcs.map((arc) => (
                <path key={arc.key} d={arc.d} />
              ))}
            </g>

            {/* Modern monospace ocean labels & Tropic captions */}
            <g className="drake-oceans" fill="#6fb3a0" fillOpacity={0.3} fontFamily="var(--mono, ui-monospace, monospace)" textAnchor="middle" pointerEvents="none">
              <text x={project(-142, 14)[0]} y={project(-142, 14)[1]} fontSize={11} letterSpacing={4.5}>PACIFIC OCEAN</text>
              <text x={project(-35, 22)[0]} y={project(-35, 22)[1]} fontSize={10} letterSpacing={3.8}>ATLANTIC OCEAN</text>
              <text x={project(78, -16)[0]} y={project(78, -16)[1]} fontSize={10} letterSpacing={3.8}>INDIAN OCEAN</text>
              <text x={project(-154, 24.8)[0]} y={project(-154, 24.8)[1]} fontSize={6.2} letterSpacing={1.8} fillOpacity={0.34}>TROPIC OF CANCER</text>
              <text x={project(-154, -22)[0]} y={project(-154, -22)[1]} fontSize={6.2} letterSpacing={1.8} fillOpacity={0.34}>TROPIC OF CAPRICORN</text>
              <text x={project(-154, 1.5)[0]} y={project(-154, 1.5)[1]} fontSize={6.2} letterSpacing={1.8} fillOpacity={0.36}>EQUATOR</text>
            </g>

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

            {/* 2036 Meridian Calibration Reticle in the South Pacific */}
            <g transform={`translate(${reticleX}, ${reticleY})`} className="drake-rose" pointerEvents="none">
              <circle r={34} fill="none" stroke="#6fb3a0" strokeOpacity={0.34} strokeWidth={0.9} />
              <circle r={26} fill="none" stroke="#6fb3a0" strokeOpacity={0.2} strokeWidth={0.6} strokeDasharray="2 3" />
              <circle r={12} fill="none" stroke="#d8b566" strokeOpacity={0.36} strokeWidth={0.7} />
              <line x1={-38} y1={0} x2={-16} y2={0} stroke="#6fb3a0" strokeOpacity={0.42} strokeWidth={0.85} />
              <line x1={16} y1={0} x2={38} y2={0} stroke="#6fb3a0" strokeOpacity={0.42} strokeWidth={0.85} />
              <line x1={0} y1={-38} x2={0} y2={-16} stroke="#d8b566" strokeOpacity={0.68} strokeWidth={1.1} />
              <line x1={0} y1={16} x2={0} y2={38} stroke="#6fb3a0" strokeOpacity={0.42} strokeWidth={0.85} />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <line
                  key={deg}
                  x1={0}
                  y1={deg % 90 === 0 ? -34 : -31}
                  x2={0}
                  y2={-28}
                  transform={`rotate(${deg})`}
                  stroke={deg === 0 ? '#d8b566' : '#6fb3a0'}
                  strokeOpacity={deg % 90 === 0 ? 0.72 : 0.36}
                  strokeWidth={deg % 90 === 0 ? 1.1 : 0.75}
                />
              ))}
              <circle r={2.8} fill="#d8b566" />
              <text y={-42} textAnchor="middle" fill="#d8b566" fontSize={8.5} fontFamily="var(--mono, ui-monospace, monospace)" letterSpacing={1}>N</text>
              <text y={48} textAnchor="middle" fill="#6fb3a0" fontSize={7.5} fontFamily="var(--mono, ui-monospace, monospace)" fillOpacity={0.7}>S</text>
              <text x={45} y={2.5} textAnchor="middle" fill="#6fb3a0" fontSize={7.5} fontFamily="var(--mono, ui-monospace, monospace)" fillOpacity={0.7}>E</text>
              <text x={-45} y={2.5} textAnchor="middle" fill="#6fb3a0" fontSize={7.5} fontFamily="var(--mono, ui-monospace, monospace)" fillOpacity={0.7}>W</text>
            </g>

            {/* 2036 Atlas Registration Plate in lower-left corner */}
            <g className="drake-reg-plate" transform={`translate(${PAD_X + 18}, ${PAD_Y + INNER_H - 64})`} pointerEvents="none">
              <rect x={0} y={0} width={196} height={48} rx={2} fill="#090d11" fillOpacity={0.88} stroke="#6fb3a0" strokeOpacity={0.45} strokeWidth={1} />
              <path d="M0,10 L0,0 L10,0 M186,0 L196,0 L196,10 M0,38 L0,48 L10,48 M186,48 L196,48 L196,38" fill="none" stroke="#d8b566" strokeWidth={1.3} />
              <text x={98} y={18} textAnchor="middle" fill="#d8b566" fontSize={8} fontFamily="var(--mono, ui-monospace, monospace)" fontWeight={600} letterSpacing={1.8}>GLOBAL AI ATLAS</text>
              <line x1={24} y1={24} x2={172} y2={24} stroke="#6fb3a0" strokeOpacity={0.32} strokeWidth={0.6} />
              <text x={98} y={35} textAnchor="middle" fill="#cfe2dc" fontSize={7} fontFamily="var(--mono, ui-monospace, monospace)" letterSpacing={0.8}>
                2036 Commons · {countries.length} Charted Nations
              </text>
              <text x={98} y={43} textAnchor="middle" fill="#6fb3a0" fontSize={5.8} fontFamily="var(--mono, ui-monospace, monospace)" fillOpacity={0.78} letterSpacing={1.2}>
                REF · 2026
              </text>
            </g>
          </g>

          {/* Clean blueprint border with degree ticks */}
          <rect x={PAD_X} y={PAD_Y} width={INNER_W} height={INNER_H} fill="none" stroke="#6fb3a0" strokeOpacity={0.42} strokeWidth={1.1} />
          <rect x={PAD_X - 5} y={PAD_Y - 5} width={INNER_W + 10} height={INNER_H + 10} fill="none" stroke="#23333f" strokeOpacity={0.85} strokeWidth={0.9} />
          <g className="drake-ticks" fill="#6fb3a0" fillOpacity={0.68} fontSize={8} fontFamily="var(--mono, ui-monospace, monospace)" textAnchor="middle">
            {meridians.map((lon) => {
              const [x] = project(lon, 0);
              const lbl = lon === 0 ? '0°' : lon < 0 ? `${Math.abs(lon)}°W` : `${lon}°E`;
              return (
                <g key={`tlon-${lon}`}>
                  <line x1={x} y1={PAD_Y - 5} x2={x} y2={PAD_Y} stroke="#6fb3a0" strokeOpacity={0.45} strokeWidth={0.8} />
                  <line x1={x} y1={PAD_Y + INNER_H} x2={x} y2={PAD_Y + INNER_H + 5} stroke="#6fb3a0" strokeOpacity={0.45} strokeWidth={0.8} />
                  <text x={x} y={PAD_Y - 10}>{lbl}</text>
                </g>
              );
            })}
            {[-45, 0, 45].map((lat) => {
              const [, y] = project(0, lat);
              const lbl = lat === 0 ? 'EQ' : lat > 0 ? `${lat}°N` : `${Math.abs(lat)}°S`;
              return (
                <g key={`tlat-${lat}`}>
                  <line x1={PAD_X - 5} y1={y} x2={PAD_X} y2={y} stroke="#6fb3a0" strokeOpacity={0.45} strokeWidth={0.8} />
                  <line x1={PAD_X + INNER_W} y1={y} x2={PAD_X + INNER_W + 5} y2={y} stroke="#6fb3a0" strokeOpacity={0.45} strokeWidth={0.8} />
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
              Open {selected.name} labs →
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
        <span className="drakemaplegitem"><i className="sw sw-beacon" />Hub beacon</span>
      </div>
    </section>
  );
}
