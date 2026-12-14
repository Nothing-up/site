/**
 * Drake's World: the page that runs inside the sandboxed frame (`<iframe sandbox="allow-scripts">`, no network:
 * `default-src 'none'`, images as data URLs). The game itself lives in `src/game/drake/` and is bundled by
 * `scripts/build-drake.mjs` into `public/drake/engine.js`; the host fetches that once and passes its text here.
 */
import type { DrakeGameConfig, DrakeLaunch } from '@nothingup/games/drake/config';
import type { SaveFile } from '@nothingup/games/drake/sim/save';
import type { PlayRecord } from '@nothingup/games/drake/sim/playtest';

export type { DrakeGameConfig, DrakeLaunch, DrakeObjective, DrakeIslandSpec, DrakeShoalSpec, DrakeUnitSpec, DrakeBuildingSpec, DrakeWaveSpec } from '@nothingup/games/drake/config';
export type DrakeArtMap = Record<string, string>;

function safeJson(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/** Keep the bundled script from closing its own tag. */
function safeScript(js: string): string {
  return js.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
}

export interface DrakeFrameExtras {
  save?: SaveFile | null;
  campaign?: boolean;
  next?: string | null;
  /** A play to watch again (sim/playtest.ts): the frame plays its order log on a fresh world. */
  replay?: PlayRecord | null;
  /** The player's volumes from last time. */
  audio?: DrakeLaunch['audio'];
}

export function buildDrakeGameHtml(game: DrakeGameConfig, art: DrakeArtMap, engineJs: string, extras: DrakeFrameExtras = {}): string {
  const boot: DrakeLaunch & { art: DrakeArtMap; replay: PlayRecord | null } = { config: game, art, save: extras.save ?? null, campaign: Boolean(extras.campaign), next: extras.next ?? null, replay: extras.replay ?? null, audio: extras.audio ?? null };
  const title = String(game.title || 'Drake’s World').replace(/[<>&"]/g, '');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:;" />
<title>${title}</title>
<style>
  :root {
    --ink: #0c1722; --wood-1: #1d150e; --wood-2: #2a1e13; --wood-3: #3a2a1b;
    --brass: #c9a15a; --brass-hi: #edd193; --parchment: #f0e4cb; --sand: #b9a585; --ok: #6fd38a; --bad: #e47166;
  }
  * { box-sizing: border-box; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; }
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: var(--ink); color: var(--parchment); font-family: Georgia, "Times New Roman", serif; touch-action: none; }
  #wrap { position: relative; width: 100%; height: 100%; display: flex; flex-direction: column; }
  /* the panels grow with the window (view/main.ts panelScale sets --ui, 1 to 1.5); the chart itself does not, nor the
     briefing scroll, which would run past the bottom of a laptop screen */
  #topbar, #hud, #obj-list, #countdown, #toast, #speech, #replay-bar, #perf { zoom: var(--ui, 1); }
  #perf { position: absolute; top: 10px; right: 10px; padding: 4px 9px; border-radius: 5px; font: 11px ui-monospace, Menlo, monospace; background: rgba(0,0,0,.72); color: var(--ok); border: 1px solid rgba(111,211,138,.5); pointer-events: none; z-index: 6; }
  #perf.slow { color: var(--bad); border-color: var(--bad); }
  .ask { text-align: left; margin: 0 0 12px; padding: 10px 12px; border-radius: 6px; background: rgba(0,0,0,.3); border: 1px solid rgba(201,161,90,.32); font-size: 12px; }
  .ask > b { display: block; color: var(--brass-hi); margin-bottom: 6px; }
  .ask .q { display: flex; align-items: center; gap: 5px; margin: 5px 0; }
  .ask .q > span:first-child { width: 42px; color: var(--parchment); }
  .ask .lo, .ask .hi { font-size: 10.5px; color: var(--sand); width: 46px; }
  .ask .hi { text-align: left; } .ask .lo { text-align: right; }
  .ask .pick { width: 28px; height: 26px; border-radius: 5px; border: 1px solid rgba(201,161,90,.45); background: rgba(201,161,90,.1); color: var(--parchment); cursor: pointer; font-family: inherit; }
  .ask .pick.on { background: var(--brass); color: #191109; border-color: var(--brass-hi); font-weight: 700; }
  .ask input { width: 100%; margin-top: 6px; padding: 6px 8px; border-radius: 5px; border: 1px solid rgba(201,161,90,.4); background: rgba(0,0,0,.35); color: var(--parchment); font-family: inherit; font-size: 12px; user-select: text; -webkit-user-select: text; }
  label.vol { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 6px; }
  label.vol input { flex: 0 0 60%; accent-color: var(--brass); }
  #topbar { height: 38px; flex: 0 0 38px; display: flex; align-items: center; gap: 8px; padding: 0 10px; background: linear-gradient(180deg, var(--wood-3), var(--wood-1)); border-bottom: 1px solid rgba(201,161,90,.48); font-size: 13px; overflow: hidden; }
  .brand { font-weight: 700; color: var(--brass-hi); letter-spacing: .03em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 220px; }
  .res { display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 5px; white-space: nowrap; background: rgba(0,0,0,.35); border: 1px solid rgba(201,161,90,.28); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
  .res b { color: var(--brass-hi); font-weight: 700; }
  #ui-idle { cursor: pointer; color: #ffd89a; border-color: rgba(255,200,120,.6); }
  .spacer { margin-left: auto; }
  .pill { padding: 2px 8px; border-radius: 99px; font-size: 11px; background: rgba(201,161,90,.18); border: 1px solid rgba(201,161,90,.45); color: var(--brass-hi); white-space: nowrap; }
  .pill.done { background: rgba(111,211,138,.2); border-color: var(--ok); color: var(--ok); }
  .tbtn { background: rgba(201,161,90,.12); border: 1px solid rgba(201,161,90,.42); color: var(--parchment); border-radius: 5px; padding: 3px 8px; cursor: pointer; font-family: inherit; font-size: 12px; min-width: 30px; }
  .tbtn:hover { background: rgba(201,161,90,.26); }
  .tbtn.big { padding: 8px 16px; font-size: 13px; }
  .tbtn.off { opacity: .45; text-decoration: line-through; }
  #stage { position: relative; flex: 1 1 auto; min-height: 0; overflow: hidden; }
  canvas#world { display: block; width: 100%; height: 100%; position: relative; }
  /* the sea, drawn by the graphics card under the game's canvas (view/sea.ts) */
  canvas#sea { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: block; }
  #obj-list { position: absolute; top: 10px; left: 10px; padding: 7px 11px; border-radius: 7px; font-size: 11px; line-height: 1.55; background: rgba(22,15,9,.86); border: 1px solid rgba(201,161,90,.42); pointer-events: none; max-width: 300px; }
  #obj-list:empty { display: none; }
  .ol-row.done { color: var(--ok); text-decoration: line-through; opacity: .85; }
  .ol-row.failed { color: var(--bad); text-decoration: line-through; }
  .ol-row.bonus { color: var(--sand); }
  .ol-row span { color: var(--brass-hi); font-family: ui-monospace, Menlo, monospace; font-size: 10px; }
  .ol-row i { opacity: .7; }
  #countdown { position: absolute; top: 10px; right: 10px; padding: 6px 12px; border-radius: 7px; background: rgba(60,14,10,.9); border: 1px solid var(--bad); color: #ffd2c8; font-size: 13px; font-weight: 700; pointer-events: none; }
  #toast { position: absolute; top: 10px; left: 50%; transform: translateX(-50%); padding: 6px 14px; border-radius: 99px; font-size: 12px; background: rgba(22,15,9,.92); border: 1px solid rgba(201,161,90,.6); color: var(--brass-hi); box-shadow: 0 6px 18px rgba(0,0,0,.45); opacity: 0; transition: opacity .22s ease; pointer-events: none; max-width: min(560px, 90%); text-align: center; }
  #toast.show { opacity: 1; }
  #speech { position: absolute; top: 52px; left: 50%; transform: translateX(-50%) translateY(-8px); display: flex; gap: 10px; align-items: center; padding: 8px 14px 8px 8px; border-radius: 10px; background: linear-gradient(180deg, rgba(46,33,21,.96), rgba(27,19,12,.96)); border: 1px solid var(--brass); max-width: min(520px, 92%); opacity: 0; transition: opacity .25s, transform .25s; pointer-events: none; }
  #speech.show { opacity: 1; transform: translateX(-50%); }
  #speech img { width: 46px; height: 46px; border-radius: 50%; border: 2px solid var(--brass-hi); object-fit: cover; flex: 0 0 46px; }
  #speech-who { font-size: 11px; color: var(--brass); letter-spacing: .08em; text-transform: uppercase; }
  #speech-text { font-size: 13px; line-height: 1.4; }
  #hud { position: absolute; left: 10px; right: 10px; bottom: 10px; display: flex; align-items: flex-end; justify-content: space-between; pointer-events: none; gap: 10px; }
  .panel { pointer-events: auto; background: linear-gradient(180deg, rgba(42,30,19,.94), rgba(22,15,9,.96)); border: 1px solid rgba(201,161,90,.55); border-top: 2px solid var(--brass); border-radius: 8px; box-shadow: 0 8px 24px rgba(0,0,0,.55); }
  #minimap-box { padding: 6px; }
  #minimap { display: block; border-radius: 4px; border: 1px solid rgba(201,161,90,.35); cursor: pointer; image-rendering: auto; }
  #sel-box { padding: 8px 11px; min-width: 240px; max-width: 360px; display: flex; align-items: flex-start; gap: 10px; flex: 0 1 360px; }
  #sel-portrait { width: 60px; height: 60px; flex: 0 0 60px; border-radius: 8px; border: 2px solid var(--brass); background: #140e08; object-fit: cover; box-shadow: 0 0 14px rgba(237,209,147,.32); display: none; }
  #sel-info { flex: 1 1 auto; min-width: 0; }
  #sel-title { font-size: 14px; font-weight: 700; color: var(--brass-hi); margin-bottom: 3px; }
  #sel-sub { font-size: 12px; color: var(--sand); line-height: 1.35; }
  #sel-bar { margin-top: 6px; height: 6px; border-radius: 99px; background: rgba(0,0,0,.45); overflow: hidden; display: none; }
  #sel-bar > i { display: block; height: 100%; background: var(--ok); width: 0%; transition: width .12s linear; }
  #sel-queue { display: none; flex-wrap: wrap; gap: 5px; margin-top: 7px; }
  #sel-multi { display: none; grid-template-columns: repeat(8, 30px); gap: 4px; margin-top: 7px; }
  .qslot, .mslot { position: relative; width: 32px; height: 32px; padding: 0; border-radius: 5px; cursor: pointer; border: 1.5px solid var(--brass); background: #140e08; overflow: hidden; }
  .mslot { width: 30px; height: 30px; }
  .qslot:hover { border-color: var(--bad); }
  .qslot img, .mslot img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .qslot span { position: absolute; right: 2px; bottom: 1px; font-size: 9px; font-weight: 700; color: var(--brass-hi); text-shadow: 0 1px 2px #000; }
  .mslot i { position: absolute; left: 0; bottom: 0; height: 3px; background: var(--ok); }
  .qslot.first { border-color: var(--ok); box-shadow: 0 0 8px rgba(111,211,138,.45); }
  #cmd-box { padding: 7px; display: grid; grid-template-columns: repeat(3, minmax(96px, 1fr)); gap: 5px; max-width: 360px; }
  #cmd-box:empty { display: none; }
  .cmd { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 5px 7px; border-radius: 6px; cursor: pointer; background: linear-gradient(180deg, rgba(64,46,28,.9), rgba(34,24,14,.95)); border: 1px solid rgba(201,161,90,.48); color: var(--parchment); font-family: inherit; text-align: left; min-height: 38px; overflow: hidden; }
  .cmd img { position: absolute; right: 3px; top: 3px; width: 22px; height: 22px; border-radius: 50%; opacity: .75; }
  .cmd:hover { border-color: var(--brass-hi); }
  .cmd.active { border-color: var(--ok); box-shadow: 0 0 0 1px var(--ok) inset; }
  .cmd.off { opacity: .5; }
  .cmd b { font-size: 11.5px; color: var(--brass-hi); padding-right: 22px; }
  .cmd b u { text-decoration: none; color: #fff3d0; background: rgba(0,0,0,.35); border-radius: 3px; padding: 0 3px; font-family: ui-monospace, Menlo, monospace; font-size: 10px; }
  .cmd span { font-size: 10px; color: var(--sand); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  #banner { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(8,14,20,.72); backdrop-filter: blur(2px); z-index: 20; overflow: auto; padding: 12px; }
  #banner.hide { display: none; }
  .scroll { width: min(560px, 100%); padding: 20px 22px; border-radius: 10px; background: linear-gradient(180deg, #2e2115, #1b130c); border: 1px solid var(--brass); border-top: 3px solid var(--brass-hi); box-shadow: 0 20px 48px rgba(0,0,0,.65); text-align: center; margin: auto; }
  .scroll .eyebrow { font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--brass); margin-bottom: 6px; }
  .scroll h1 { margin: 0 0 10px; font-size: 22px; color: var(--brass-hi); }
  .scroll p { margin: 0 0 10px; font-size: 13.5px; line-height: 1.55; color: var(--parchment); text-align: left; }
  .scroll .tips { text-align: left; font-size: 12px; color: var(--sand); margin: 6px 0 14px; padding: 10px 12px; border-radius: 6px; background: rgba(0,0,0,.3); border: 1px solid rgba(201,161,90,.22); line-height: 1.55; }
  .scroll .tips b { color: var(--brass-hi); }
  .scroll ul { margin: 4px 0 8px; padding-left: 18px; }
  .scroll .diff { margin-top: 6px; font-size: 11px; opacity: .85; }
  .score { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 6px 0 12px; }
  .score span { padding: 4px 9px; border-radius: 99px; background: rgba(0,0,0,.35); border: 1px solid rgba(201,161,90,.3); font-size: 12px; }
  .score b { color: var(--brass-hi); }
  ul.bonus { text-align: left; font-size: 12px; color: var(--sand); }
  .numbers { display: flex; flex-wrap: wrap; justify-content: center; gap: 5px; margin: 0 0 12px; font-size: 11.5px; color: var(--sand); }
  .numbers > b { flex: 1 1 100%; font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--brass); }
  .numbers span { padding: 3px 8px; border-radius: 5px; background: rgba(0,0,0,.28); border: 1px solid rgba(201,161,90,.2); }
  .numbers span b { color: var(--parchment); }
  #replay-bar { position: absolute; top: 48px; right: 10px; display: flex; align-items: center; gap: 7px; padding: 5px 9px; font-size: 12px; z-index: 5; white-space: nowrap; }
  #replay-bar > b { color: var(--bad); letter-spacing: .08em; text-transform: uppercase; font-size: 11px; }
  #rp-clock { font-family: ui-monospace, Menlo, monospace; font-size: 11px; color: var(--brass-hi); }
  #rp-prog { display: block; width: 90px; height: 5px; border-radius: 99px; background: rgba(0,0,0,.45); overflow: hidden; }
  #rp-prog > i { display: block; height: 100%; width: 0; background: var(--brass); }
  #rp-fog.on { background: rgba(111,211,138,.22); border-color: var(--ok); }
  table.keys { width: 100%; border-collapse: collapse; font-size: 12px; text-align: left; margin-bottom: 12px; }
  table.keys td { padding: 4px 6px; border-bottom: 1px solid rgba(201,161,90,.15); vertical-align: top; }
  table.keys td:first-child { color: var(--brass-hi); white-space: nowrap; font-family: ui-monospace, Menlo, monospace; font-size: 11px; }
  #bn-buttons { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
  .go-btn { padding: 8px 20px; border-radius: 6px; cursor: pointer; font-family: inherit; font-size: 14px; font-weight: 700; background: linear-gradient(180deg, #d7b068, #a77c34); color: #191109; border: 1px solid #f4dc9f; box-shadow: 0 4px 12px rgba(0,0,0,.35); }
  .go-btn:hover { filter: brightness(1.08); }
  .plate-wide { display: none; width: calc(100% + 44px); margin: -20px -22px 14px; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 9px 9px 0 0; border-bottom: 1px solid var(--brass); }
  .hero-medallion { width: 96px; height: 96px; border-radius: 50%; object-fit: cover; border: 3px solid var(--brass-hi); margin: 0 auto 10px; display: none; box-shadow: 0 0 28px rgba(237,209,147,.45); }
  @media (max-width: 720px) {
    #topbar { gap: 5px; padding: 0 6px; }
    .brand, #ui-clock, #btn-speed, #btn-keys, #btn-full { display: none; }
    .res { padding: 2px 5px; font-size: 11px; gap: 3px; }
    .tbtn { padding: 3px 6px; min-width: 26px; }
    #hud { left: 6px; right: 6px; bottom: 6px; flex-wrap: wrap; gap: 6px; }
    #sel-box { order: 3; flex: 1 1 100%; max-width: none; min-width: 0; padding: 6px 8px; }
    #sel-portrait { width: 40px; height: 40px; flex-basis: 40px; }
    #cmd-box { grid-template-columns: repeat(3, minmax(80px, 1fr)); flex: 1 1 auto; }
    #obj-list { max-width: 58%; font-size: 10px; }
    #replay-bar { top: auto; bottom: 150px; gap: 5px; padding: 4px 6px; }
    #rp-prog { width: 50px; }
  }
</style>
</head>
<body>
<div id="wrap">
  <header id="topbar">
    <span class="brand" id="ui-title"></span>
    <span class="res" title="Timber">🪵 <b id="ui-timber">0</b></span>
    <span class="res" title="Bullion">🪙 <b id="ui-bullion">0</b></span>
    <span class="res" title="Fleet / cap (build Storehouses to raise it)">⚓ <b id="ui-fleet">0/8</b></span>
    <button type="button" class="res" id="ui-idle" title="Idle workers (press .)">⛵ 0</button>
    <span class="res" id="ui-clock" title="Time">0:00</span>
    <span class="spacer"></span>
    <span class="pill" id="ui-obj-pill" title="Objectives">0 / 1</span>
    <button type="button" class="tbtn" id="btn-pause" title="Pause (Space)">❚❚</button>
    <button type="button" class="tbtn" id="btn-speed" title="Game speed (+ / −)">1×</button>
    <button type="button" class="tbtn" id="btn-keys" title="Keys (?)">?</button>
    <button type="button" class="tbtn" id="btn-music" title="Music">♪</button>
    <button type="button" class="tbtn" id="btn-mute" title="Sound">🔊</button>
    <button type="button" class="tbtn" id="btn-full" title="Full screen (V)">⛶</button>
    <button type="button" class="tbtn" id="btn-menu" title="Menu (Esc)">☰</button>
  </header>
  <div id="stage">
    <canvas id="world"></canvas>
    <div id="obj-list"></div>
    <div id="countdown" style="display:none"></div>
    <div id="perf" style="display:none"></div>
    <div id="toast"></div>
    <div id="speech"><img id="speech-img" alt="" /><div><div id="speech-who"></div><div id="speech-text"></div></div></div>
    <div id="hud">
      <div class="panel" id="minimap-box"><canvas id="minimap" width="168" height="110"></canvas></div>
      <div class="panel" id="sel-box">
        <img id="sel-portrait" alt="" />
        <div id="sel-info">
          <div id="sel-title"></div>
          <div id="sel-sub"></div>
          <div id="sel-bar"><i></i></div>
          <div id="sel-queue"></div>
          <div id="sel-multi"></div>
        </div>
      </div>
      <div class="panel" id="cmd-box"></div>
    </div>
    <div id="banner">
      <div class="scroll">
        <img class="plate-wide" id="bn-plate" alt="" />
        <img class="hero-medallion" id="bn-hero" alt="" />
        <div class="eyebrow" id="bn-eyebrow"></div>
        <h1 id="bn-title"></h1>
        <div id="bn-body"></div>
        <div id="bn-buttons"></div>
      </div>
    </div>
  </div>
</div>
<script>window.__DRAKE__ = ${safeJson(boot)};</script>
<script>${safeScript(engineJs)}</script>
</body>
</html>`;
}
