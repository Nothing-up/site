/**
 * Sandboxed iframe HTML builder for Masaq's Reach — Sovereign Australia (AAA full-bleed map layout).
 * Mirrors src/lib/drakeEngine.ts: strict CSP (`default-src 'none'`), data URLs only, bundled engine.js.
 */
import type { CampaignFocus } from '@nothingup/games/masaq-risk/sim/campaign';
import type { AuMpDataset, CivicProgress } from '@nothingup/games/masaq-risk/sim/civicMp';
import type { PlayRecord, ReachSnapshot, ScenarioId, WorldState } from '@nothingup/games/masaq-risk/sim/types';

function safeJson(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function safeScript(js: string): string {
  return js.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
}

export interface MasaqRiskBootOptions {
  seed: number;
  scenario?: ScenarioId;
  snapshot?: ReachSnapshot | null;
  edithPortrait?: string;
  envoyPortraits?: Record<string, string>;
  edithBadge?: string;
  replay?: PlayRecord | null;
  savedState?: WorldState | null;
  showIntro?: boolean;
  auMps?: AuMpDataset | null;
  civicProgress?: CivicProgress | null;
  audioPrefs?: { muted: boolean; voice: boolean } | null;
  campaignRef?: string;
  campaignFocus?: CampaignFocus | null;
  siteOrigin?: string;
}

export function buildMasaqRiskHtml(engineJs: string, boot: MasaqRiskBootOptions): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:;" />
<title>Sovereign Australia — Nothing Up</title>
<style>
  :root {
    --ink: #070d15; --glass: rgba(11, 18, 28, 0.88); --glass-hi: rgba(18, 27, 40, 0.94);
    --brass: #c9a15a; --brass-hi: #f5c469; --parchment: #f0e6d2; --sand: #a69a84;
    --ok: #4ade80; --bad: #f87171; --cyan: #38bdf8;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: var(--ink); color: var(--parchment); font-family: "EB Garamond", Georgia, "Times New Roman", serif; }
  .ico { display: inline-block; vertical-align: -2px; flex: 0 0 auto; }
  #app { display: flex; flex-direction: column; width: 100%; height: 100%; }

  /* Single crisp Civ VII telemetry bar + cited hover popovers */
  #topbar {
    flex: 0 0 auto; display: flex; align-items: center; flex-wrap: wrap; gap: 6px; padding: 6px 14px;
    background: linear-gradient(180deg, rgba(19,31,46,.96), rgba(10,17,27,.98));
    border-bottom: 1px solid rgba(229,193,120,.38); font-size: 12px; z-index: 25; position: relative;
  }
  .brand { font-weight: 700; color: var(--brass-hi); letter-spacing: .1em; font-size: 11.5px; margin-right: 4px; }
  .metric-wrap { position: relative; display: inline-flex; cursor: help; }
  .metric {
    display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 99px;
    background: rgba(255,255,255,.045); border: 1px solid rgba(229,193,120,.24);
    font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-variant-numeric: tabular-nums; font-size: 11.5px; white-space: nowrap; letter-spacing: .01em;
  }
  .metric .ico { color: var(--brass-hi); }
  .metric.ok .ico { color: var(--ok); }
  .metric.bad .ico { color: var(--bad); }
  .cite-pop {
    display: none; position: absolute; top: calc(100% + 6px); left: 0; width: 290px; z-index: 50;
    padding: 9px 11px; border-radius: 8px; background: rgba(11, 18, 28, 0.97);
    border: 1px solid rgba(201,161,90,.55); box-shadow: 0 14px 36px rgba(0,0,0,.75);
    font-family: Georgia, serif; font-size: 11px; line-height: 1.4; color: var(--parchment);
  }
  .metric-wrap:hover .cite-pop, .metric-wrap:focus-within .cite-pop { display: flex; flex-direction: column; gap: 5px; }
  .cp-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
  .cp-head b { color: var(--brass-hi); font-size: 11.5px; }
  .cp-kind { font-family: ui-monospace, Menlo, monospace; font-size: 9px; padding: 1px 6px; border-radius: 99px; font-weight: 700; }
  .cp-kind.ok { background: rgba(74,222,128,.16); color: var(--ok); border: 1px solid rgba(74,222,128,.45); }
  .cp-kind.cyan { background: rgba(56,189,248,.16); color: var(--cyan); border: 1px solid rgba(56,189,248,.45); }
  .cp-kind.warn { background: rgba(245,196,105,.16); color: var(--brass-hi); border: 1px solid rgba(245,196,105,.45); }
  .cp-src { font-size: 10px; color: var(--sand); }
  .cp-link { font-size: 10.5px; color: var(--cyan); text-decoration: none; font-weight: 700; }
  .cp-link:hover { text-decoration: underline; }
  .metric {
    display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 99px;
    background: rgba(255,255,255,.04); border: 1px solid rgba(201,161,90,.24);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; white-space: nowrap;
  }
  .metric b { color: var(--brass-hi); }
  .metric.ok { border-color: rgba(74,222,128,.55); background: rgba(74,222,128,.08); }
  .metric.ok b { color: var(--ok); }
  .metric.bad { border-color: rgba(248,113,113,.6); background: rgba(248,113,113,.1); }
  .metric.bad b { color: var(--bad); }
  .spacer { margin-left: auto; }
  .cal-pill {
    padding: 3px 10px; border-radius: 99px; font-size: 11px; font-family: ui-monospace, Menlo, monospace;
    background: rgba(201,161,90,.12); border: 1px solid rgba(201,161,90,.35); color: var(--brass-hi);
  }
  .end-btn {
    padding: 5px 13px; border-radius: 99px; cursor: pointer; font-family: inherit; font-size: 12px; font-weight: 700;
    background: linear-gradient(180deg, #e7c076, #b38436); color: #161007; border: 1px solid #fae3ae;
  }
  .end-btn:disabled { opacity: .5; cursor: default; }

  /* Full-bleed tactical map stage */
  #main { flex: 1 1 auto; min-height: 0; position: relative; overflow: hidden; background: var(--ink); }
  #map-pane { position: absolute; inset: 0; transition: right .18s ease; }
  @media (min-width: 960px) {
    #map-pane.with-drawer { right: 386px; }
  }
  #board-svg { width: 100%; height: 100%; display: block; }
  .map-poly { cursor: pointer; transition: fill-opacity .12s ease, stroke-opacity .12s ease; }
  .map-poly:hover { fill-opacity: .75; stroke: var(--brass-hi); stroke-opacity: .95; }

  /* Animated SVG power flows & beacons */
  @keyframes flowForward { to { stroke-dashoffset: -28; } }
  @keyframes pulseRing { 0% { opacity: .85; transform: scale(0.95); } 50% { opacity: .3; transform: scale(1.18); } 100% { opacity: .85; transform: scale(0.95); } }
  .flow-clean { animation: flowForward 1.15s linear infinite; }
  .flow-drain { animation: flowForward 0.75s linear infinite; }
  .pulse-ring { animation: pulseRing 2.1s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
  .pulse-ring-bad { animation: pulseRing 1.3s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
  .map-node, .au-node.clickable { cursor: pointer; }
  .map-node:hover circle, .au-node.clickable:hover rect, .au-node.clickable:hover circle { filter: brightness(1.25); }
  .subsea-cable { cursor: pointer; outline: none; }
  .subsea-cable-line { transition: stroke-opacity .14s ease, stroke .14s ease; }
  .subsea-cable-active .subsea-cable-line { stroke: #38d9c0; stroke-opacity: .72; }
  .subsea-cable-planned .subsea-cable-line { stroke: #b48eff; stroke-opacity: .68; }
  .subsea-cables.has-focus .subsea-cable:not(.sel) .subsea-cable-line { stroke-opacity: .2; }
  .subsea-cable-active:hover .subsea-cable-line, .subsea-cable-active.sel .subsea-cable-line { stroke: #85fff0; stroke-opacity: 1; }
  .subsea-cable-planned:hover .subsea-cable-line, .subsea-cable-planned.sel .subsea-cable-line { stroke: #dfd0ff; stroke-opacity: 1; }

  /* Floating Top-Left Mission Pill */
  .mission-hud {
    position: absolute; top: 10px; left: 10px; z-index: 12; width: min(268px, calc(100% - 24px));
    padding: 7px 10px; border-radius: 10px; background: var(--glass); backdrop-filter: blur(8px);
    border: 1px solid rgba(201,161,90,.42); box-shadow: 0 10px 28px rgba(0,0,0,.5);
    display: flex; flex-direction: column; gap: 4px;
  }
  .mission-hud.branch-a { border-color: rgba(248,113,113,.7); background: rgba(34, 12, 14, 0.92); }
  .mh-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12px; }
  .mh-head b { color: var(--brass-hi); }
  .mh-list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 3px; font-size: 11px; }
  .mh-list li { display: flex; gap: 6px; color: var(--parchment); }
  .mh-list li.done { color: var(--ok); text-decoration: line-through; opacity: .75; }
  .mh-list li span { font-family: ui-monospace, Menlo, monospace; font-weight: 700; color: var(--brass-hi); }
  .mh-list li.done span { color: var(--ok); }
  .mh-hint { font-size: 10.5px; color: #bae6fd; background: rgba(56,189,248,.1); border: 1px solid rgba(56,189,248,.3); border-radius: 6px; padding: 4px 7px; }
  .mh-warn { font-size: 11px; color: #fecaca; display: flex; flex-direction: column; gap: 6px; line-height: 1.35; }
  .rewind-btn {
    padding: 6px 10px; border-radius: 6px; cursor: pointer; font-family: inherit; font-size: 11.5px; font-weight: 700;
    background: linear-gradient(180deg, #e7c076, #b38436); color: #161007; border: 1px solid #fae3ae;
  }

  /* Floating Top-Right Leader Medallion + Map Tools */
  .top-right-cluster {
    position: absolute; top: 12px; right: 12px; z-index: 16; display: flex; align-items: center; gap: 8px;
  }
  .map-tools {
    display: flex; align-items: center; gap: 4px;
    padding: 4px; border-radius: 99px; background: var(--glass); backdrop-filter: blur(10px);
    border: 1px solid rgba(229,193,120,.36); box-shadow: 0 8px 24px rgba(0,0,0,.45);
  }
  .edith-medallion {
    position: relative; width: 44px; height: 44px; padding: 0; border-radius: 50%; cursor: pointer;
    border: 2px solid var(--brass-hi); background: #101b29; overflow: hidden;
    box-shadow: 0 6px 20px rgba(0,0,0,.55), 0 0 12px rgba(245,196,105,.25);
    transition: transform .15s ease;
  }
  .edith-medallion:hover { transform: scale(1.06); }
  .edith-medallion img { width: 100%; height: 100%; object-fit: cover; display: block; }

  /* Civ VII Sculpted Bottom-Right Circular "Next Year" Medallion */
  .civ-turn-wrap {
    position: absolute; right: 18px; bottom: 16px; z-index: 16;
  }
  .civ-turn-btn {
    position: relative; width: 76px; height: 76px; border-radius: 50%; cursor: pointer; padding: 0;
    background: radial-gradient(circle at 35% 30%, #2a3e54, #101b29 72%);
    border: 2px solid rgba(229,193,120,.72); color: var(--parchment);
    box-shadow: 0 12px 30px rgba(0,0,0,.65), inset 0 1px 1px rgba(255,255,255,.15);
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;
    transition: transform .15s ease, box-shadow .2s ease;
  }
  .civ-turn-btn:hover:not(:disabled) { transform: scale(1.05); border-color: #fde68a; }
  .civ-turn-btn.ready {
    background: radial-gradient(circle at 35% 30%, #f5c469, #a67424 78%);
    color: #161006; border-color: #fef3c7;
    box-shadow: 0 0 26px rgba(245,196,105,.55), 0 12px 30px rgba(0,0,0,.65);
  }
  .civ-turn-btn:disabled { opacity: .55; cursor: default; }
  .civ-turn-ring { position: absolute; inset: -5px; width: 82px; height: 82px; pointer-events: none; transform: rotate(-90deg); }
  .civ-turn-main { font-size: 10px; font-weight: 800; letter-spacing: .07em; text-transform: uppercase; font-family: ui-sans-serif, system-ui, sans-serif; }
  .civ-turn-sub { font-size: 9.5px; opacity: .82; font-family: ui-sans-serif, system-ui, sans-serif; font-variant-numeric: tabular-nums; }

  /* Floating Yield Popup & Year-Transition Banner */
  @keyframes floatYield {
    0% { opacity: 0; transform: translate(-50%, 6px) scale(0.92); }
    18% { opacity: 1; transform: translate(-50%, -6px) scale(1); }
    100% { opacity: 0; transform: translate(-50%, -34px) scale(1); }
  }
  .yield-float {
    position: absolute; left: 50%; top: 44%; z-index: 28; pointer-events: none;
    padding: 5px 13px; border-radius: 99px; font-weight: 700; font-size: 13px;
    font-family: ui-sans-serif, system-ui, sans-serif; font-variant-numeric: tabular-nums;
    background: rgba(11, 18, 28, 0.92); border: 1px solid var(--ok); color: var(--ok);
    box-shadow: 0 10px 28px rgba(0,0,0,.6); animation: floatYield 1.5s ease-out forwards;
  }
  @keyframes yearBanner {
    0% { opacity: 0; transform: translate(-50%, -10px); }
    15% { opacity: 1; transform: translate(-50%, 0); }
    82% { opacity: 1; transform: translate(-50%, 0); }
    100% { opacity: 0; transform: translate(-50%, -8px); }
  }
  .year-banner {
    position: absolute; top: 18px; left: 50%; z-index: 26; pointer-events: none;
    padding: 8px 20px; border-radius: 99px; text-align: center;
    background: linear-gradient(180deg, rgba(24,38,56,.96), rgba(11,18,28,.96));
    border: 1px solid var(--brass-hi); box-shadow: 0 14px 36px rgba(0,0,0,.65);
    animation: yearBanner 2.4s ease forwards;
  }
  .year-banner b { color: var(--brass-hi); font-size: 13px; letter-spacing: .06em; }
  .year-banner span { display: block; font-size: 10.5px; color: var(--sand); margin-top: 1px; }
  .mbtn {
    height: 26px; padding: 0 9px; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 11px;
    background: transparent; color: var(--sand); border: 1px solid transparent; font-family: inherit;
  }
  .mbtn:hover { color: var(--parchment); background: rgba(255,255,255,.06); }
  .mbtn.on { background: rgba(201,161,90,.24); border-color: rgba(201,161,90,.6); color: var(--brass-hi); }
  .mbtn.deck-btn { border-color: rgba(56,189,248,.45); color: #bae6fd; background: rgba(56,189,248,.1); }
  .mselect {
    height: 26px; padding: 0 7px; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 11px;
    background: rgba(15,24,36,.9); color: var(--parchment); border: 1px solid rgba(201,161,90,.35); font-family: inherit;
  }
  .mselect:hover { border-color: var(--brass-hi); }
  .msep { width: 1px; height: 16px; background: rgba(201,161,90,.25); margin: 0 2px; }

  /* Floating Bottom-Left Selected Node Action Card */
  .node-pop {
    position: absolute; bottom: 44px; left: 12px; z-index: 12; width: min(320px, calc(100% - 24px));
    padding: 10px 12px; border-radius: 10px; background: var(--glass-hi); backdrop-filter: blur(10px);
    border: 1px solid rgba(201,161,90,.55); box-shadow: 0 14px 36px rgba(0,0,0,.6);
    display: flex; flex-direction: column; gap: 6px;
  }
  .node-pop.bad { border-color: rgba(248,113,113,.65); }
  .node-pop.ok { border-color: rgba(74,222,128,.6); }
  .np-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .np-head b { color: var(--brass-hi); font-size: 13px; }
  .np-close { background: none; border: none; color: var(--sand); cursor: pointer; font-size: 15px; padding: 0 4px; }
  .np-sub { font-size: 11px; color: var(--sand); }
  .pill-row { display: flex; flex-wrap: wrap; gap: 4px; }
  .stat-pill {
    padding: 2px 7px; border-radius: 99px; font-size: 10.5px; font-family: ui-monospace, Menlo, monospace;
    background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.12); color: var(--parchment);
  }
  .stat-pill.ok { border-color: rgba(74,222,128,.45); color: var(--ok); }
  .stat-pill.bad { border-color: rgba(248,113,113,.5); color: var(--bad); }
  .stat-pill.cyan { border-color: rgba(56,189,248,.45); color: var(--cyan); }

  /* Floating Bottom-Left Legend Pill */
  .map-legend {
    position: absolute; bottom: 10px; left: 12px; z-index: 10; display: flex; flex-wrap: wrap; gap: 10px;
    padding: 4px 10px; border-radius: 99px; background: var(--glass); border: 1px solid rgba(201,161,90,.28);
    font-size: 10.5px; color: var(--sand); pointer-events: none;
  }
  .map-legend i { font-style: normal; font-weight: 700; }

  /* Floating Slide-In Right Drawer (only shown when open) */
  #hud-pane {
    position: absolute; top: 50px; right: 12px; bottom: 12px; width: min(370px, calc(100% - 24px)); z-index: 15;
    display: flex; flex-direction: column; border-radius: 10px; overflow: hidden;
    background: var(--glass-hi); backdrop-filter: blur(10px);
    border: 1px solid rgba(201,161,90,.48); box-shadow: 0 18px 44px rgba(0,0,0,.65);
    transition: transform .18s ease, opacity .18s ease;
  }
  #hud-pane.closed { transform: translateX(calc(100% + 24px)); opacity: 0; pointer-events: none; }
  .hud-tabs { display: flex; flex-wrap: wrap; gap: 4px; padding: 8px 10px 6px; border-bottom: 1px solid rgba(201,161,90,.25); background: rgba(0,0,0,.22); }
  .hud-tab {
    padding: 4px 9px; border-radius: 99px; cursor: pointer; font-family: inherit; font-size: 11px;
    background: rgba(255,255,255,.04); color: var(--sand); border: 1px solid rgba(201,161,90,.24);
  }
  .hud-tab.on { background: rgba(201,161,90,.26); color: var(--brass-hi); border-color: var(--brass-hi); font-weight: 700; }
  .hud-body { flex: 1 1 auto; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
  .links-bar { display: flex; flex-wrap: wrap; gap: 4px; }
  .link-pill {
    padding: 2px 7px; border-radius: 99px; font-size: 10px; font-family: ui-monospace, Menlo, monospace;
    background: rgba(0,0,0,.35); border: 1px solid rgba(201,161,90,.22); color: var(--sand);
  }
  .link-pill.ok { border-color: rgba(74,222,128,.55); color: var(--ok); background: rgba(74,222,128,.1); }
  .section-title { font-size: 10.5px; text-transform: uppercase; letter-spacing: .09em; color: var(--brass); margin-top: 2px; }
  .card-grid { display: flex; flex-direction: column; gap: 6px; }
  .card {
    padding: 8px 10px; border-radius: 8px; background: rgba(255,255,255,.035);
    border: 1px solid rgba(201,161,90,.25); display: flex; flex-direction: column; gap: 5px;
  }
  .card.highlight { border-color: rgba(201,161,90,.55); background: rgba(201,161,90,.08); }
  .card.done { border-color: rgba(74,222,128,.45); opacity: .78; }
  .card.muted { color: var(--sand); font-size: 11.5px; line-height: 1.4; }
  .card-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 12px; }
  .card-head b { color: var(--brass-hi); }
  .chip { font-size: 9.5px; padding: 2px 6px; border-radius: 99px; background: rgba(0,0,0,.35); border: 1px solid rgba(201,161,90,.28); color: var(--sand); font-family: ui-monospace, Menlo, monospace; }
  .meta { font-size: 11px; color: var(--sand); line-height: 1.35; }
  .meta b { color: var(--parchment); }
  .ok-text { color: #86efac; }
  .warn-text { color: #fca5a5; }
  .btn-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
  .btn-row.center { justify-content: center; margin-top: 10px; }
  .act-btn {
    padding: 5px 10px; border-radius: 6px; cursor: pointer; font-family: inherit; font-size: 11.5px;
    background: linear-gradient(180deg, rgba(201,161,90,.24), rgba(140,104,42,.2));
    color: var(--parchment); border: 1px solid rgba(201,161,90,.55);
    display: inline-flex; flex-direction: column; align-items: flex-start; gap: 1px;
  }
  .act-btn.full { width: 100%; align-items: center; font-weight: 700; color: var(--brass-hi); }
  .act-btn:hover:not(:disabled) { border-color: var(--brass-hi); filter: brightness(1.15); }
  .act-btn:disabled { opacity: .42; cursor: not-allowed; }
  .act-btn.done { border-color: var(--ok); color: var(--ok); }
  .act-btn span { font-size: 10px; color: var(--sand); font-family: ui-monospace, Menlo, monospace; }
  .edith-card { flex-direction: row; align-items: center; gap: 10px; }
  .edith-img { width: 46px; height: 46px; border-radius: 50%; object-fit: cover; border: 1.5px solid var(--brass); flex: 0 0 46px; }
  .dispatch-list { display: flex; flex-direction: column; gap: 6px; }
  .dispatch { padding: 7px 9px; border-radius: 6px; background: rgba(0,0,0,.32); border-left: 3px solid var(--brass); font-size: 11px; }
  .dispatch.edith { border-left-color: var(--cyan); }
  .dispatch.canberra { border-left-color: var(--ok); }
  .dispatch .d-head { display: flex; justify-content: space-between; gap: 6px; margin-bottom: 2px; }
  .dispatch .d-head b { color: var(--brass-hi); }
  .dispatch .d-head span { font-size: 9.5px; color: var(--sand); }
  .dispatch p { margin: 0; line-height: 1.38; color: var(--parchment); }

  /* Modals */
  .modal-layer { position: fixed; inset: 0; display: none; align-items: center; justify-content: center; background: rgba(5,10,16,.76); backdrop-filter: blur(4px); z-index: 30; padding: 14px; }
  .modal-layer.show { display: flex; }
  .modal-card { width: min(650px, 100%); max-height: 94vh; overflow-y: auto; padding: 16px 20px; border-radius: 12px; background: linear-gradient(180deg, #162231, #0d1520); border: 1px solid rgba(201,161,90,.55); border-top: 3px solid var(--brass-hi); box-shadow: 0 24px 60px rgba(0,0,0,.75); text-align: center; }
  .modal-card.win { border-top-color: var(--ok); }
  .modal-card.lose, .modal-card.offer { border-top-color: var(--bad); }
  .modal-card .eyebrow { font-size: 10px; letter-spacing: .12em; text-transform: uppercase; color: var(--brass); margin-bottom: 4px; }
  .modal-card h2 { margin: 0 0 6px; font-size: 18px; color: var(--brass-hi); }
  .modal-card p { margin: 0 0 6px; font-size: 12px; line-height: 1.42; text-align: left; }
  /* Character-driven Envoy Diplomatic Modal */
  .modal-card.envoy-modal {
    width: min(720px, 100%); padding: 0; overflow: hidden; text-align: left;
    display: grid; grid-template-columns: 235px 1fr; align-items: stretch;
  }
  .envoy-portrait-col { position: relative; background: #090e15; border-right: 1px solid rgba(229,193,120,.4); min-height: 310px; }
  .envoy-img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .envoy-placeholder { width: 100%; height: 100%; display: grid; place-items: center; color: var(--brass); }
  .envoy-plate {
    position: absolute; left: 0; right: 0; bottom: 0; padding: 26px 12px 10px;
    background: linear-gradient(180deg, transparent, rgba(7,12,19,.95) 58%);
  }
  .envoy-plate b { display: block; color: var(--brass-hi); font-size: 13px; }
  .envoy-plate span { display: block; color: var(--sand); font-size: 10.5px; }
  .envoy-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 10px; justify-content: center; }
  .envoy-body h2 { margin: 0; font-size: 20px; color: var(--brass-hi); line-height: 1.2; }
  .envoy-quote {
    margin: 0; padding: 10px 12px; border-left: 2px solid var(--brass);
    background: rgba(255,255,255,.03); border-radius: 0 6px 6px 0;
    font-style: italic; font-size: 13.5px; line-height: 1.48; color: var(--parchment);
  }
  .envoy-pills { gap: 6px; }
  .envoy-audit {
    border: 1px solid rgba(56,189,248,.32); border-radius: 7px; background: rgba(56,189,248,.07);
    padding: 6px 10px; font-size: 11px; color: #dbeafe;
  }
  .envoy-audit summary { cursor: pointer; font-weight: 600; color: #bae6fd; user-select: none; }
  .envoy-audit .ea-inner { margin-top: 7px; display: flex; flex-direction: column; gap: 5px; line-height: 1.4; }
  .envoy-actions { margin-top: 4px; gap: 8px; }
  .modal-card.policy-modal { border-top-color: var(--ok); }
  .modal-card.diplomacy-modal { width: min(860px, 100%); max-height: 94vh; border-top-color: var(--bad); }
  .modal-card.diplomacy-modal .envoy-body { justify-content: flex-start; overflow-y: auto; max-height: 92vh; gap: 8px; padding: 14px 18px; }
  .modal-card.diplomacy-modal.tone-ok { border-top-color: var(--ok); }
  .modal-card.diplomacy-modal.tone-cyan { border-top-color: var(--cyan); }
  .modal-card.diplomacy-modal.tone-warn { border-top-color: var(--brass-hi); }
  .dip-header-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; justify-content: space-between; }
  .dip-nation-select {
    font: 600 10.5px/1.2 ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    padding: 4px 8px; border-radius: 6px; background: rgba(7,12,19,.85); color: var(--parchment);
    border: 1px solid rgba(201,161,90,.42); cursor: pointer; max-width: 200px;
  }
  .trade-box {
    border: 1px solid rgba(201,161,90,.28); border-radius: 8px; background: rgba(7,12,19,.52);
    padding: 8px 10px; display: flex; flex-direction: column; gap: 6px;
  }
  .trade-box-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; font-size: 11px; color: var(--brass-hi); }
  .trade-box-links { display: inline-flex; gap: 8px; font-size: 10px; }
  .trade-box-links a { color: #7dd3fc; text-decoration: none; }
  .trade-box-links a:hover { text-decoration: underline; }
  .ag-strip { display: flex; flex-wrap: wrap; gap: 5px; }
  .ag-pill {
    display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 99px;
    font-size: 10px; font-weight: 600; text-decoration: none;
    background: rgba(56,189,248,.1); border: 1px solid rgba(56,189,248,.34); color: #dbeafe;
  }
  .ag-pill:hover { background: rgba(56,189,248,.22); border-color: var(--cyan); }
  .ag-pill.sanctioned { background: rgba(248,113,113,.14); border-color: rgba(248,113,113,.5); color: #fecaca; }
  .ag-pill.negotiating { background: rgba(245,196,105,.12); border-color: rgba(245,196,105,.45); color: #fef3c7; }
  .trade-meta { font-size: 10.5px; color: var(--sand); line-height: 1.35; }
  .neg-panel {
    border: 1px solid rgba(74,222,128,.32); border-radius: 8px; background: rgba(15,35,28,.45);
    padding: 9px 11px; display: flex; flex-direction: column; gap: 7px;
  }
  .neg-panel.sanctioned { border-color: rgba(248,113,113,.45); background: rgba(55,16,18,.38); }
  .neg-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; font-size: 11.5px; color: var(--parchment); }
  .neg-sub { font-size: 10px; color: var(--sand); font-weight: 500; }
  .neg-row { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
  .neg-lbl { font-size: 10px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: var(--brass-hi); min-width: 68px; }
  .neg-chip {
    cursor: pointer; font-family: inherit; font-size: 10.5px; font-weight: 600; padding: 3px 8px; border-radius: 6px;
    border: 1px solid rgba(255,255,255,.18); background: rgba(0,0,0,.38); color: var(--sand);
    transition: background .12s, border-color .12s, color .12s;
  }
  .neg-chip:hover { color: var(--parchment); border-color: rgba(201,161,90,.6); }
  .neg-chip.on { background: rgba(74,222,128,.18); border-color: rgba(74,222,128,.7); color: #dcfce7; }
  .neg-chip.give.on { background: rgba(245,196,105,.18); border-color: rgba(245,196,105,.7); color: #fef3c7; }
  .neg-preview {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px;
    padding: 6px 8px; border-radius: 6px; background: rgba(0,0,0,.32); border: 1px solid rgba(255,255,255,.1);
    font-size: 11px; color: var(--parchment);
  }
  .neg-deltas { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
  .neg-err { font-size: 10.5px; color: #fca5a5; }
  /* Treaty Haggling Table (5x5 Quadratic + BATNA Outside Options) */
  .modal-card.haggle-modal { width: min(980px, 98vw); max-height: 94vh; }
  .haggle-meters { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .haggle-meter-wrap { display: flex; flex-direction: column; gap: 3px; }
  .haggle-meter-head { display: flex; justify-content: space-between; align-items: center; font-size: 10.5px; color: var(--parchment); }
  .haggle-track { position: relative; height: 9px; border-radius: 99px; background: rgba(255,255,255,.1); border: 1px solid rgba(201,161,90,.35); overflow: hidden; }
  .haggle-ghost { position: absolute; top: 0; bottom: 0; left: 0; border-radius: 99px; background: rgba(74,222,128,.35); transition: width .16s ease; pointer-events: none; }
  .haggle-fill { position: relative; height: 100%; border-radius: 99px; transition: width .22s ease, background .22s ease; background: linear-gradient(90deg, #f87171, #f5c469); }
  .haggle-proj { font-weight: 700; font-size: 10px; }
  .haggle-proj.pos { color: var(--ok); }
  .haggle-proj.neg { color: var(--bad); }
  .haggle-fill.ready { background: linear-gradient(90deg, #4ade80, #22d3ee); }
  .haggle-fill.pat-ok { background: linear-gradient(90deg, #38bdf8, #4ade80); }
  .haggle-fill.pat-warn { background: linear-gradient(90deg, #f59e0b, #facc15); }
  .haggle-fill.pat-bad { background: linear-gradient(90deg, #ef4444, #f87171); }
  .haggle-thresh { position: absolute; top: 0; bottom: 0; left: 80%; width: 2px; background: #fff; opacity: .75; }
  .counter-lever-badge {
    display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 6px;
    font-size: 10px; font-weight: 700; background: rgba(248,113,113,.16); border: 1px solid rgba(248,113,113,.5); color: #fecaca;
  }
  .counter-lever-badge.ready { background: rgba(74,222,128,.16); border-color: rgba(74,222,128,.55); color: #bbf7d0; }
  .qv-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  @media (max-width: 780px) { .qv-grid, .haggle-meters { grid-template-columns: 1fr; } }
  .qv-col { display: flex; flex-direction: column; gap: 4px; padding: 7px 9px; border-radius: 7px; background: rgba(0,0,0,.28); border: 1px solid rgba(255,255,255,.09); }
  .qv-col-head { font-size: 10px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: var(--brass-hi); margin-bottom: 2px; display: flex; justify-content: space-between; }
  .qv-row { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 3px 0; border-top: 1px solid rgba(255,255,255,.05); font-size: 11px; }
  .qv-row:first-of-type { border-top: none; }
  .qv-label { display: flex; align-items: center; gap: 5px; min-width: 0; color: var(--parchment); cursor: help; }
  .qv-label:hover > span:nth-child(2) { text-decoration: underline dotted rgba(245,196,105,.7); }
  .qv-pop {
    display: none; position: absolute; left: 0; bottom: calc(100% + 5px); width: min(290px, 78vw); z-index: 60;
    padding: 8px 10px; border-radius: 8px; background: rgba(9, 15, 24, 0.98);
    border: 1px solid rgba(229,193,120,.6); box-shadow: 0 14px 34px rgba(0,0,0,.8);
    font-family: Georgia, serif; font-size: 11px; line-height: 1.38; color: var(--parchment);
    pointer-events: none;
  }
  .qv-pop.below { bottom: auto; top: calc(100% + 5px); }
  .qv-pop.right { left: auto; right: 0; }
  .qv-row:hover .qv-pop, .qv-row:focus-within .qv-pop { display: flex; flex-direction: column; gap: 4px; }
  .qv-pop-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-weight: 700; color: var(--brass-hi); font-size: 11.5px; }
  .qv-pop-body { color: #e2d8c5; font-size: 10.8px; }
  .qv-pop-fx { display: flex; flex-direction: column; gap: 2px; font-family: ui-sans-serif, -apple-system, sans-serif; font-size: 10px; padding-top: 3px; border-top: 1px solid rgba(255,255,255,.1); }
  .qv-pop-fx .fx-give { color: #fde68a; }
  .qv-pop-fx .fx-risk { color: #fca5a5; }
  .qv-pop-fx .fx-push { color: #67e8f9; }
  .qv-pop-fx .fx-gain { color: #86efac; }
  .qv-rank { font-size: 9.5px; font-weight: 700; color: var(--sand); font-family: ui-monospace, Menlo, monospace; }
  .qv-danger { font-size: 9px; padding: 1px 4px; border-radius: 4px; background: rgba(248,113,113,.18); color: #fca5a5; border: 1px solid rgba(248,113,113,.4); font-weight: 700; }
  .qv-safe { font-size: 9px; padding: 1px 4px; border-radius: 4px; background: rgba(74,222,128,.14); color: #86efac; border: 1px solid rgba(74,222,128,.35); font-weight: 700; }
  .qv-stepper { display: inline-flex; align-items: center; gap: 3px; flex-shrink: 0; }
  .qv-btn {
    width: 21px; height: 21px; border-radius: 5px; border: 1px solid rgba(255,255,255,.2);
    background: rgba(255,255,255,.06); color: var(--parchment); cursor: pointer; font-weight: 700; font-size: 12px; line-height: 1; padding: 0;
  }
  .qv-btn:hover:not(:disabled) { border-color: var(--brass-hi); background: rgba(245,196,105,.18); }
  .qv-btn:disabled { opacity: .3; cursor: default; }
  .qv-val { min-width: 26px; text-align: center; font-family: ui-monospace, Menlo, monospace; font-size: 10.5px; font-weight: 700; color: var(--sand); }
  .qv-val.pos { color: #fde68a; }
  .qv-val.pos-danger { color: #fca5a5; }
  .qv-val.neg { color: #67e8f9; }
  .qv-val.ask { color: #86efac; }
  .qv-pts { min-width: 24px; text-align: right; font-family: ui-monospace, Menlo, monospace; font-size: 9.5px; color: var(--sand); }
  .batna-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 6px 9px; border-radius: 7px; background: rgba(56,189,248,.07); border: 1px solid rgba(56,189,248,.28); }
  .batna-wrap { position: relative; display: inline-flex; }
  .batna-wrap:hover .qv-pop, .batna-wrap:focus-within .qv-pop { display: flex; flex-direction: column; gap: 4px; }
  .batna-btn {
    cursor: pointer; font-family: inherit; font-size: 10.5px; font-weight: 700; padding: 4px 9px; border-radius: 6px;
    border: 1px solid rgba(245,196,105,.55); background: rgba(245,196,105,.12); color: #fef3c7;
    transition: background .12s, border-color .12s;
  }
  .batna-btn:hover:not(:disabled) { background: rgba(245,196,105,.24); border-color: var(--brass-hi); }
  .batna-btn.risky { border-color: rgba(248,113,113,.6); background: rgba(248,113,113,.14); color: #fecaca; }
  .batna-btn.risky:hover:not(:disabled) { background: rgba(248,113,113,.26); }
  .batna-btn:disabled { opacity: .4; cursor: default; }
  .haggle-warn-box { padding: 5px 8px; border-radius: 6px; background: rgba(248,113,113,.14); border: 1px solid rgba(248,113,113,.45); font-size: 10.5px; color: #fecaca; line-height: 1.35; }
  .haggle-log { display: flex; flex-direction: column; gap: 3px; max-height: 76px; overflow-y: auto; }
  .haggle-log-item {
    font-size: 10px; line-height: 1.32; padding: 3px 7px; border-radius: 5px;
    background: rgba(0,0,0,.32); border: 1px solid rgba(255,255,255,.08); color: var(--sand);
  }
  .haggle-log-item b { color: var(--parchment); }
  .haggle-log-item .pos { color: var(--ok); font-weight: 700; }
  .haggle-log-item .neg { color: var(--bad); font-weight: 700; }
  .dip-btn { cursor: pointer; font: inherit; color: var(--brass-hi); border-color: rgba(201,161,90,.55); background: rgba(201,161,90,.14); transition: background .14s, border-color .14s; }
  .dip-btn:hover { background: rgba(201,161,90,.26); border-color: var(--brass-hi); }
  .gov-fund-btn { cursor: pointer; font: inherit; color: #bbf7d0; border-color: rgba(74,222,128,.55); background: rgba(74,222,128,.14); transition: background .14s, border-color .14s; }
  .gov-fund-btn:hover { background: rgba(74,222,128,.26); border-color: #4ade80; }
  /* Canberra Government AI Funding Pitch Mini-Game */
  .modal-card.gov-funding-modal { width: min(940px, 98vw); max-height: 94vh; border-top-color: var(--ok); }
  .gov-funding-modal .envoy-body { max-height: 92vh; overflow-y: auto; gap: 7px; }
  .gov-side-card { display: flex; flex-direction: column; gap: 3px; padding: 8px 10px; border-top: 1px solid rgba(201,161,90,.25); background: rgba(0,0,0,.35); font-size: 10.5px; }
  .gov-side-lbl { font-size: 9px; text-transform: uppercase; letter-spacing: .06em; color: var(--sand); margin-top: 3px; }
  .gov-side-val { color: var(--parchment); line-height: 1.3; font-weight: 600; }
  .dc-chip.won { border-color: rgba(74,222,128,.55); color: #bbf7d0; }
  .gov-meter-box { display: flex; flex-direction: column; gap: 4px; padding: 7px 9px; border-radius: 7px; background: rgba(0,0,0,.3); border: 1px solid rgba(255,255,255,.1); }
  .gov-alert { padding: 6px 9px; border-radius: 6px; font-size: 10.5px; line-height: 1.35; }
  .gov-alert.bad { background: rgba(248,113,113,.14); border: 1px solid rgba(248,113,113,.45); color: #fecaca; }
  .dossier-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  @media (max-width: 720px) { .dossier-grid { grid-template-columns: 1fr; } }
  .dossier-card {
    text-align: left; cursor: pointer; font-family: inherit; padding: 7px 9px; border-radius: 7px;
    background: rgba(0,0,0,.3); border: 1px solid rgba(255,255,255,.13); color: var(--parchment);
    display: flex; flex-direction: column; gap: 3px; transition: border-color .14s, background .14s, transform .08s;
  }
  .dossier-card:hover:not(:disabled) { border-color: rgba(229,193,120,.65); background: rgba(229,193,120,.1); }
  .dossier-card.picked { border-color: #4ade80; background: rgba(74,222,128,.16); }
  .dossier-card.trap { border-color: rgba(248,113,113,.3); background: rgba(248,113,113,.06); }
  .dossier-card.trap.picked { border-color: #f87171; background: rgba(248,113,113,.2); }
  .dossier-card:disabled { opacity: .55; cursor: default; }
  .dc-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-size: 11px; }
  .dc-cost { font-family: ui-monospace, Menlo, monospace; font-size: 10px; color: var(--sand); white-space: nowrap; }
  .dc-desc { font-size: 10px; color: var(--sand); line-height: 1.32; }
  .dc-syn { font-size: 9.5px; color: #fde68a; font-weight: 700; }
  .ok-txt { color: #86efac; font-style: normal; font-weight: 700; }
  .bad-txt { color: #fca5a5; font-style: normal; font-weight: 700; }
  .qa-box { display: flex; flex-direction: column; gap: 6px; padding: 8px 10px; border-radius: 7px; background: rgba(0,0,0,.32); border: 1px solid rgba(201,161,90,.3); }
  .qa-prompt { font-size: 11.5px; font-weight: 700; color: var(--brass-hi); line-height: 1.35; }
  .qa-choices { display: flex; flex-direction: column; gap: 5px; }
  .qa-choice {
    display: flex; align-items: flex-start; gap: 7px; text-align: left; cursor: pointer; font-family: inherit;
    font-size: 10.8px; line-height: 1.34; padding: 6px 8px; border-radius: 6px;
    background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.14); color: var(--parchment);
    transition: border-color .12s, background .12s;
  }
  .qa-choice:hover:not(:disabled) { border-color: var(--brass-hi); background: rgba(245,196,105,.12); }
  .qa-choice.picked { border-color: #38bdf8; background: rgba(56,189,248,.16); }
  .qa-choice:disabled { opacity: .6; cursor: default; }
  .qa-letter { flex-shrink: 0; width: 18px; height: 18px; border-radius: 4px; background: rgba(201,161,90,.22); color: var(--brass-hi); font-weight: 700; font-size: 10px; display: inline-flex; align-items: center; justify-content: center; }
  .qa-feedback { font-size: 10.5px; padding: 5px 8px; border-radius: 5px; background: rgba(255,255,255,.06); color: var(--parchment); }
  .qa-feedback.ok { background: rgba(74,222,128,.14); border: 1px solid rgba(74,222,128,.4); color: #bbf7d0; }
  .qa-feedback.bad { background: rgba(248,113,113,.14); border: 1px solid rgba(248,113,113,.45); color: #fecaca; }
  /* NRF Co-Investor Network & Ends of Inventions Startup Outreach */
  .modal-card.nrf-investor-modal { width: min(880px, 98vw); max-height: 94vh; overflow-y: auto; border-top-color: var(--brass-hi); }
  .startup-form-grid { display: grid; grid-template-columns: 1fr 1fr 110px; gap: 6px; }
  @media (max-width: 680px) { .startup-form-grid { grid-template-columns: 1fr; } }
  .sf-field { display: flex; flex-direction: column; gap: 2px; font-size: 9.5px; color: var(--sand); text-transform: uppercase; letter-spacing: .04em; }
  .sf-field.sf-wide { grid-column: 1 / -1; }
  .sf-inp { width: 100%; box-sizing: border-box; font-family: inherit; font-size: 11px; }
  .pitch-preview {
    margin: 6px 0 0; padding: 8px 10px; border-radius: 6px; background: rgba(0,0,0,.45);
    border: 1px solid rgba(255,255,255,.12); color: var(--parchment); font-family: ui-monospace, Menlo, monospace;
    font-size: 10px; line-height: 1.4; white-space: pre-wrap; max-height: 180px; overflow-y: auto;
  }
  .roster-strip { display: flex; flex-wrap: wrap; gap: 4px; }
  .roster-chip { cursor: pointer; font-family: inherit; font-size: 9.5px; font-weight: 700; letter-spacing: .03em; padding: 2px 7px; border-radius: 99px; border: 1px solid rgba(255,255,255,.16); color: var(--sand); background: rgba(0,0,0,.35); transition: background .12s, border-color .12s, color .12s; }
  .roster-chip:hover { color: var(--parchment); border-color: rgba(229,193,120,.55); background: rgba(229,193,120,.12); }
  .roster-chip.on { color: #ffd6d6; border-color: rgba(248,113,113,.65); background: rgba(248,113,113,.18); }
  .tone-ok .roster-chip.on { color: #bbf7d0; border-color: rgba(74,222,128,.65); background: rgba(74,222,128,.16); }
  .tone-cyan .roster-chip.on { color: #bae6fd; border-color: rgba(56,189,248,.65); background: rgba(56,189,248,.16); }
  .tone-warn .roster-chip.on { color: #fef3c7; border-color: rgba(245,196,105,.65); background: rgba(245,196,105,.18); }
  /* 4-Step New-Player Onboarding Wizard */
  .modal-card.intro-modal { width: min(760px, 100%); max-height: 94vh; }
  .modal-card.intro-modal.accent-cyan { border-top-color: var(--cyan); }
  .modal-card.intro-modal.accent-ok { border-top-color: var(--ok); }
  .modal-card.intro-modal.accent-bad { border-top-color: var(--bad); }
  .modal-card.intro-modal.accent-brass { border-top-color: var(--brass-hi); }
  .intro-body { gap: 8px; justify-content: flex-start; min-height: 0; overflow-y: auto; max-height: 94vh; }
  .intro-stepper { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 2px; }
  .intro-step-pill {
    display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 99px; cursor: pointer;
    font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 10.5px; font-weight: 600;
    background: rgba(255,255,255,.04); border: 1px solid rgba(201,161,90,.24); color: var(--sand);
    transition: background .14s, border-color .14s, color .14s;
  }
  .intro-step-pill:hover { color: var(--parchment); border-color: rgba(201,161,90,.55); }
  .intro-step-pill.on { background: rgba(201,161,90,.24); border-color: var(--brass-hi); color: var(--brass-hi); }
  .intro-step-pill.done { background: rgba(74,222,128,.1); border-color: rgba(74,222,128,.45); color: var(--ok); }
  .intro-step-pill .isp-num {
    width: 16px; height: 16px; border-radius: 50%; display: inline-grid; place-items: center; font-size: 9.5px; font-weight: 700;
    background: rgba(0,0,0,.35);
  }
  .intro-step-pill.on .isp-num { background: var(--brass-hi); color: #161007; }
  .intro-step-pill.done .isp-num { background: rgba(74,222,128,.24); color: var(--ok); }
  .intro-lead { margin: 0; font-size: 13px; line-height: 1.46; color: var(--parchment); text-align: left; }
  .intro-points {
    margin: 0; padding-left: 16px; display: flex; flex-direction: column; gap: 5px;
    font-size: 11.5px; line-height: 1.42; color: #ddd2be;
  }
  .intro-points b { color: var(--brass-hi); }
  .intro-tip {
    display: flex; align-items: flex-start; gap: 6px; padding: 7px 10px; border-radius: 7px;
    background: rgba(56,189,248,.08); border: 1px solid rgba(56,189,248,.32);
    font-size: 11px; line-height: 1.38; color: #dbeafe;
  }
  .intro-tip .ico { color: var(--cyan); margin-top: 2px; }
  .intro-footer {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    margin-top: auto; padding-top: 8px; border-top: 1px solid rgba(201,161,90,.22);
  }
  .intro-nav { display: inline-flex; align-items: center; gap: 8px; }
  .intro-skip { font-size: 11px; color: var(--sand); }
  .intro-skip:hover { color: var(--parchment); }
  /* Open AU Data Centre Registry list & modal */
  .dc-reg-list { display: flex; flex-direction: column; gap: 4px; margin-top: 2px; }
  .dc-reg-row {
    width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 6px;
    padding: 6px 8px; border-radius: 7px; cursor: pointer; text-align: left; font-family: inherit;
    background: rgba(0,0,0,.28); border: 1px solid rgba(201,161,90,.24); color: var(--parchment);
    transition: border-color .14s, background .14s;
  }
  .dc-reg-row:hover { border-color: var(--brass-hi); background: rgba(201,161,90,.1); }
  .dcr-name { display: flex; flex-direction: column; gap: 1px; font-size: 11px; min-width: 0; }
  .dcr-name b { color: var(--brass-hi); font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dcr-name i { font-style: normal; font-size: 10px; color: var(--sand); }
  .dcr-stats { display: inline-flex; align-items: center; gap: 4px; flex: 0 0 auto; }
  .modal-card.dc-registry-modal {
    width: min(760px, 100%); max-height: 94vh; overflow-y: auto; text-align: left;
    display: flex; flex-direction: column; gap: 9px; border-top-color: var(--cyan);
  }
  .dcr-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
  .dc-switcher { display: flex; flex-wrap: wrap; gap: 4px; }
  .dc-chip {
    padding: 3px 8px; border-radius: 99px; cursor: pointer; font-family: ui-sans-serif, system-ui, sans-serif;
    font-size: 10px; font-weight: 600; background: rgba(255,255,255,.04); color: var(--sand);
    border: 1px solid rgba(201,161,90,.25);
  }
  .dc-chip:hover { color: var(--parchment); border-color: rgba(201,161,90,.55); }
  .dc-chip.on { background: rgba(56,189,248,.18); border-color: var(--cyan); color: #e0f2fe; }
  .dc-chip.foreign.on { background: rgba(248,113,113,.2); border-color: var(--bad); color: #fecaca; }
  .dc-deals-list { display: flex; flex-direction: column; gap: 6px; }
  .dc-deal-item {
    padding: 7px 10px; border-radius: 7px; background: rgba(255,255,255,.035);
    border: 1px solid rgba(201,161,90,.25); display: flex; flex-direction: column; gap: 3px;
  }
  .dip-btn { cursor: pointer; font: inherit; color: var(--brass-hi); border-color: rgba(201,161,90,.55); background: rgba(201,161,90,.14); transition: background .14s, border-color .14s; }
  .dip-btn:hover { background: rgba(201,161,90,.26); border-color: var(--brass-hi); }
  .roster-strip { display: flex; flex-wrap: wrap; gap: 5px; }
  .roster-chip { font-size: 10px; font-weight: 700; letter-spacing: .04em; padding: 3px 8px; border-radius: 99px; border: 1px solid rgba(255,255,255,.14); color: var(--sand); background: rgba(0,0,0,.35); }
  .roster-chip.on { color: #ffd6d6; border-color: rgba(248,113,113,.6); background: rgba(248,113,113,.16); }
  .mandate-list { margin: 0; padding-left: 16px; display: flex; flex-direction: column; gap: 4px; font-size: 11px; line-height: 1.38; color: var(--parchment); }
  .mandate-list b { color: var(--brass-hi); }
  .civic-box { padding: 8px 10px; border-radius: 7px; background: rgba(74,222,128,.08); border: 1px solid rgba(74,222,128,.36); font-size: 11px; display: flex; flex-direction: column; gap: 6px; }
  .civic-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
  .civic-head b { color: var(--ok); font-size: 10.5px; text-transform: uppercase; letter-spacing: .06em; }
  .civic-pts-badge { font-family: ui-monospace, Menlo, monospace; font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 99px; background: rgba(245,196,105,.16); border: 1px solid rgba(245,196,105,.5); color: var(--brass-hi); }
  .mp-lookup-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .mp-input {
    width: 122px; padding: 4px 8px; border-radius: 6px; font-family: ui-monospace, Menlo, monospace; font-size: 11.5px;
    background: rgba(7,13,21,.85); border: 1px solid rgba(201,161,90,.48); color: var(--parchment); outline: none;
  }
  .mp-input:focus { border-color: var(--cyan); box-shadow: 0 0 0 2px rgba(56,189,248,.2); }
  .mp-hint { font-size: 10.5px; color: var(--sand); }
  .mp-electorate-pills { display: flex; flex-wrap: wrap; gap: 4px; }
  .mp-elec-pill {
    cursor: pointer; font-family: inherit; font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 99px;
    border: 1px solid rgba(255,255,255,.18); background: rgba(0,0,0,.35); color: var(--sand);
  }
  .mp-elec-pill.on { border-color: rgba(56,189,248,.65); background: rgba(56,189,248,.16); color: #e0f2fe; }
  .mp-card {
    display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
    padding: 6px 8px; border-radius: 6px; background: rgba(7,13,21,.68); border: 1px solid rgba(56,189,248,.35);
  }
  .mp-meta { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .mp-meta strong { color: var(--parchment); font-size: 11.5px; }
  .mp-meta span { color: var(--sand); font-size: 10px; font-family: ui-monospace, Menlo, monospace; }
  .mp-mailto-btn {
    display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 6px; text-decoration: none;
    font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 11px; font-weight: 700;
    background: linear-gradient(180deg, rgba(74,222,128,.24), rgba(34,197,94,.14)); border: 1px solid rgba(74,222,128,.65); color: #dcfce7;
    cursor: pointer; white-space: nowrap;
  }
  .mp-mailto-btn:hover { background: rgba(74,222,128,.32); color: #fff; }
  .civic-links { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .civic-link { color: var(--cyan); font-weight: 700; text-decoration: none; font-size: 11px; }
  .civic-link:hover { text-decoration: underline; }
  @media (max-width: 640px) {
    .modal-card.envoy-modal { grid-template-columns: 1fr; }
    .envoy-portrait-col { min-height: 180px; max-height: 210px; border-right: none; border-bottom: 1px solid rgba(229,193,120,.4); }
  }
  .score-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 10px 0; font-size: 11px; }
  .score-row span { padding: 3px 9px; border-radius: 99px; background: rgba(255,255,255,.05); border: 1px solid rgba(201,161,90,.3); }
  .go-btn { padding: 8px 16px; border-radius: 7px; cursor: pointer; font-family: inherit; font-size: 12.5px; font-weight: 700; background: linear-gradient(180deg, #e7c076, #b38436); color: #161007; border: 1px solid #fae3ae; }
  .danger-btn { padding: 8px 16px; border-radius: 7px; cursor: pointer; font-family: inherit; font-size: 12.5px; font-weight: 700; background: rgba(248,113,113,.18); color: #fecaca; border: 1px solid var(--bad); }
  #toast { position: fixed; bottom: 14px; right: 16px; padding: 7px 14px; border-radius: 99px; font-size: 11.5px; background: var(--glass-hi); border: 1px solid var(--brass); color: var(--brass-hi); opacity: 0; pointer-events: none; transition: opacity .2s; z-index: 40; box-shadow: 0 8px 24px rgba(0,0,0,.5); }
  #toast.show { opacity: 1; }

  /* Phase 1: Art Vault (Country Plates, Treaty Bloc Crests, Model Rung Thumbs & Milestone Reveal) */
  .card-banner { width: 100%; height: 84px; border-radius: 6px; overflow: hidden; margin-bottom: 4px; border: 1px solid rgba(201,161,90,.35); background: #09111b; }
  .card-banner img { width: 100%; height: 100%; object-fit: cover; display: block; animation: artFadeIn .28s ease; }
  .card-title-with-crest { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
  .bloc-crest { width: 20px; height: 20px; border-radius: 4px; object-fit: cover; border: 1px solid rgba(201,161,90,.5); flex: 0 0 20px; }
  .model-thumb { width: 26px; height: 26px; border-radius: 6px; object-fit: cover; border: 1px solid rgba(74,222,128,.55); flex: 0 0 26px; }
  @keyframes artFadeIn { from { opacity: 0; } to { opacity: 1; } }

  /* Phase 2: Retained Map Stage, Optical Pulses, Shockwaves & Vignette */
  #map-svg-host { position: absolute; inset: 0; }
  .map-vignette { position: absolute; inset: 0; pointer-events: none; z-index: 5; background: radial-gradient(ellipse at center, transparent 58%, rgba(4,8,14,0.52) 100%); }
  @keyframes pulseFlow { to { stroke-dashoffset: -56; } }
  .arc-pulse { animation: pulseFlow 1.8s linear infinite; }
  .cable-pulse { animation: pulseFlow 2.6s linear infinite; }
  @keyframes shockExpand { 0% { r: 6; opacity: .95; stroke-width: 2.6; } 100% { r: 34; opacity: 0; stroke-width: 0.6; } }
  .shock-ring-1 { animation: shockExpand 1.35s ease-out infinite; }
  .shock-ring-2 { animation: shockExpand 1.35s ease-out .45s infinite; }

  /* Phase 3: Audio & Voice Toggle Pills */
  .audio-btn { cursor: pointer; font: inherit; color: var(--sand); border-color: rgba(201,161,90,.32); background: rgba(255,255,255,.04); transition: border-color .14s, color .14s, background .14s; }
  .audio-btn:hover { color: var(--parchment); border-color: var(--brass-hi); }
  .audio-btn.on { color: var(--ok); border-color: rgba(74,222,128,.55); background: rgba(74,222,128,.12); }

  /* Phase 4: Rolling Telemetry Flashes & Theatrical Edith World Turn Overlay */
  @keyframes flashOk { 0% { box-shadow: 0 0 0 0 rgba(74,222,128,.75); background: rgba(74,222,128,.24); } 100% { box-shadow: 0 0 0 10px rgba(74,222,128,0); } }
  @keyframes flashBad { 0% { box-shadow: 0 0 0 0 rgba(248,113,113,.75); background: rgba(248,113,113,.24); } 100% { box-shadow: 0 0 0 10px rgba(248,113,113,0); } }
  .metric.flash-ok { animation: flashOk .9s ease-out; }
  .metric.flash-bad { animation: flashBad .9s ease-out; }
  .world-turn-card {
    position: absolute; left: 50%; bottom: 20px; transform: translateX(-50%); z-index: 27;
    width: min(560px, calc(100% - 28px)); display: grid; grid-template-columns: 74px 1fr; gap: 12px; align-items: center;
    padding: 11px 14px; border-radius: 12px; background: linear-gradient(180deg, rgba(22,34,49,.97), rgba(10,17,27,.98));
    border: 1px solid rgba(248,113,113,.65); border-top: 3px solid var(--bad);
    box-shadow: 0 18px 48px rgba(0,0,0,.78); animation: wtSlideUp .26s ease-out;
  }
  @keyframes wtSlideUp { from { opacity: 0; transform: translate(-50%, 16px); } to { opacity: 1; transform: translate(-50%, 0); } }
  .wt-portrait { width: 70px; height: 70px; border-radius: 10px; object-fit: cover; border: 1.5px solid var(--brass-hi); background: #0c1622; }
  .wt-body { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
  .wt-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .wt-head b { color: var(--brass-hi); font-size: 13px; }
  .wt-text { margin: 0; font-size: 11.8px; line-height: 1.4; color: var(--parchment); }
  .wt-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 2px; }

  /* Phase 5: Within-Round Undo Pill & Endgame Debrief Trajectory Chart */
  .civ-turn-wrap { display: flex; align-items: flex-end; gap: 10px; }
  .undo-btn {
    height: 36px; padding: 0 12px; border-radius: 99px; cursor: pointer; font-family: ui-sans-serif, system-ui, sans-serif;
    font-size: 11px; font-weight: 700; background: var(--glass-hi); color: var(--brass-hi);
    border: 1px solid rgba(201,161,90,.55); box-shadow: 0 8px 22px rgba(0,0,0,.55);
    transition: transform .12s ease, border-color .14s, background .14s;
  }
  .undo-btn:hover:not(:disabled) { transform: translateY(-1px); border-color: #fde68a; background: rgba(245,196,105,.16); }
  .undo-btn:disabled { opacity: .38; cursor: default; }
  .debrief-chart-wrap { margin: 10px 0; display: flex; flex-direction: column; gap: 5px; text-align: left; }
  .debrief-legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; font-size: 10px; color: var(--sand); font-family: ui-sans-serif, system-ui, sans-serif; }
  .debrief-legend span { display: inline-flex; align-items: center; gap: 4px; }
  .debrief-legend i { display: inline-block; width: 9px; height: 9px; border-radius: 2px; }
  .debrief-svg { width: 100%; height: auto; display: block; }
  .debrief-caption { text-align: center; font-size: 10.5px; color: var(--sand); font-family: ui-monospace, Menlo, monospace; }
</style>
</head>
<body>
<div id="app">
  <header id="topbar"></header>
  <main id="main">
    <section id="map-pane" aria-label="Interactive Sovereign Australia Map"></section>
    <aside id="hud-pane" aria-label="Canberra Sovereign Control Deck"></aside>
  </main>
</div>
<div id="modal-layer" class="modal-layer"></div>
<div id="toast" role="status"></div>
<script>window.__MASAQ_RISK__ = ${safeJson(boot)};</script>
<script>${safeScript(engineJs)}</script>
</body>
</html>`;
}
