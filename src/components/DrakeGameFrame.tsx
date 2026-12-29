/**
 * Drake's World host for the Chat Terminal: the game card, the theatre with its sandboxed frame, and the Sea Dogs
 * campaign menu (missions in order, locks, difficulty, saves).
 *
 * The frame keeps its strict sandbox: no network, no storage. Art is fetched here and passed in as data URLs; the
 * engine bundle (`/drake/engine.js`, built by scripts/build-drake.mjs) is fetched once as text. The frame reports
 * results and saves by postMessage; this page keeps them in localStorage.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { buildDrakeGameHtml, type DrakeArtMap, type DrakeGameConfig } from '@/lib/drakeEngine';
import { MISSION_LIST, nextMission } from '@nothingup/games/drake/missions/seaDogs';
import { SKIRMISH_SIZES, isSkirmishSize, type SkirmishSize } from '@nothingup/games/drake/missions/skirmishSizes';
import type { SaveFile } from '@nothingup/games/drake/sim/save';
import { headline, type PlayRecord } from '@nothingup/games/drake/sim/playtest';
import { ENGINE_VERSION } from '@nothingup/games/drake/sim/types';
import { toEnginePlay } from '@nothingup/games/drake/plays';
import { savePlay } from '@nothingup/games/engine/plays';
import { Select } from '@/components/ui/select';
import { Tip } from '@/components/ui/tooltip';
import { useShortcut } from '@ui-sdk/react/shortcuts';

const ART_KEYS = [
  'hero-drake', 'hero-armada', 'unit-pinnace', 'unit-barge', 'unit-caravel', 'unit-galleon', 'unit-patache',
  'bldg-keep', 'bldg-shipyard', 'tile-ocean', 'tile-sand', 'tile-forest',
] as const;

// ---- the browser's full screen, with Safari's older names ----------------------------------------------------------
type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
function fsElement(): Element | null {
  const d = document as FsDoc;
  return d.fullscreenElement || d.webkitFullscreenElement || null;
}
async function exitFs() {
  const d = document as FsDoc;
  try { await (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen?.()); } catch { /* already out */ }
}
/**
 * Ask for full screen on el. False when this browser has none (an iPhone). `refused` runs once if it says no, or if
 * a second passes without full screen: some embedded browsers leave the request unanswered.
 */
function enterFs(el: HTMLElement, refused: () => void): boolean {
  const e = el as FsEl;
  const req = e.requestFullscreen ? () => e.requestFullscreen() : e.webkitRequestFullscreen ? () => e.webkitRequestFullscreen!() : null;
  if (!req || !(document.fullscreenEnabled ?? true)) return false;
  let done = false;
  const no = () => { if (!done && !fsElement()) { done = true; refused(); } };
  window.setTimeout(no, 1000);
  try { Promise.resolve(req()).then(() => { done = true; }, no); } catch { no(); }
  return true;
}

let artCache: Promise<DrakeArtMap> | null = null;
/** A mission's wide picture, fetched only when that mission is launched ('' when it could not be had). */
const pictureCache = new Map<string, Promise<string>>();
function loadPicture(key: string): Promise<string> {
  let p = pictureCache.get(key);
  if (!p) {
    p = fetch(`/art/drake-rts/${key}.webp`).then((r) => (r.ok ? r.blob().then(blobToDataUrl) : '')).catch(() => '');
    pictureCache.set(key, p);
  }
  return p;
}
let engineCache: Promise<string> | null = null;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function loadDrakeArtOnce(): Promise<DrakeArtMap> {
  if (artCache) return artCache;
  artCache = Promise.all(
    ART_KEYS.map(async (k) => {
      try {
        const r = await fetch(`/art/drake-rts/${k}.webp`);
        if (!r.ok) return [k, ''] as const;
        return [k, await blobToDataUrl(await r.blob())] as const;
      } catch {
        return [k, ''] as const;
      }
    }),
  ).then((entries) => Object.fromEntries(entries.filter(([, v]) => Boolean(v))));
  return artCache;
}

function loadEngineOnce(): Promise<string> {
  if (engineCache) return engineCache;
  engineCache = fetch('/drake/engine.js', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error('engine ' + r.status))))
    .catch((e) => { engineCache = null; throw e; });
  return engineCache;
}

// ---- recorded sound (look-and-feel plan, phase 3) --------------------------------------------------------------
/**
 * The recordings: `public/drake/sounds/manifest.json` names each sound's takes and each spoken line's file
 * (backend/scripts/drake_audio.py writes it). Fetched once, after the game is up, and posted into the frame as
 * encoded files; with no manifest the game keeps the sounds it makes in code.
 */
interface SoundManifest { sounds?: Record<string, string[]>; voices?: Record<string, string> }
type Recordings = Record<string, ArrayBuffer[]>;
let soundCache: Promise<Recordings> | null = null;
function loadSoundsOnce(): Promise<Recordings> {
  if (soundCache) return soundCache;
  const base = '/drake/sounds/';
  const get = (f: string) => fetch(base + f).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  soundCache = fetch(base + 'manifest.json')
    .then((r): Promise<SoundManifest> | SoundManifest => (r.ok ? (r.json() as Promise<SoundManifest>) : {}))
    .then(async (m: SoundManifest) => {
      const out: Recordings = {};
      const jobs: Promise<void>[] = [];
      for (const [name, files] of Object.entries(m.sounds || {})) {
        jobs.push(Promise.all(files.map(get)).then((bufs) => { const ok = bufs.filter((b): b is ArrayBuffer => Boolean(b)); if (ok.length) out[name] = ok; }));
      }
      for (const [id, file] of Object.entries(m.voices || {})) {
        jobs.push(get(file).then((b) => { if (b) out['v-' + id] = [b]; }));
      }
      await Promise.all(jobs);
      return out;
    })
    .catch(() => ({}));
  return soundCache;
}

/** The player's three volumes, kept in this browser. */
const AUDIO_KEY = 'drake.audio.v1';
type Volumes = { music?: number; sfx?: number; voice?: number };
function readVolumes(): Volumes | null {
  try { const raw = window.localStorage.getItem(AUDIO_KEY); return raw ? (JSON.parse(raw) as Volumes) : null; } catch { return null; }
}
function writeVolumes(v: Volumes) { try { window.localStorage.setItem(AUDIO_KEY, JSON.stringify(v)); } catch { /* storage off */ } }

// ---- campaign record (this browser only) ---------------------------------------------------------------------
type Difficulty = 'easy' | 'normal' | 'hard';
interface CampaignRecord {
  difficulty: Difficulty;
  cleared: Record<string, { time: number; difficulty: Difficulty; at: number }>;
  saves: Record<string, { auto?: SaveFile; manual?: SaveFile }>;
  /** Skirmishes: the chart size last chosen, and the tally. */
  skirmish?: { size: SkirmishSize; won: number; lost: number };
}
const KEY = 'drake.campaign.v1';
const NO_SKIRMISH = { size: 'medium' as SkirmishSize, won: 0, lost: 0 };
function readRecord(): CampaignRecord {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const r = JSON.parse(raw) as CampaignRecord;
      const sk = r.skirmish && isSkirmishSize(r.skirmish.size) ? r.skirmish : NO_SKIRMISH;
      return { difficulty: r.difficulty || 'normal', cleared: r.cleared || {}, saves: r.saves || {}, skirmish: { ...NO_SKIRMISH, ...sk } };
    }
  } catch { /* storage blocked */ }
  return { difficulty: 'normal', cleared: {}, saves: {}, skirmish: { ...NO_SKIRMISH } };
}
/** A fresh chart number for a skirmish (the host chooses it; the game is the same for the same number). */
const newChart = () => 1 + Math.floor(Math.random() * 999998);
function writeRecord(r: CampaignRecord) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(r));
  } catch {
    // too big: drop the automatic saves and try again
    try {
      const slim = { ...r, saves: Object.fromEntries(Object.entries(r.saves).map(([k, v]) => [k, { manual: v.manual }])) };
      window.localStorage.setItem(KEY, JSON.stringify(slim));
    } catch { /* give up quietly */ }
  }
}
// ---- plays (this browser only): the last few games, each with its order log, to watch again or send on ----------
const PLAYS_KEY = 'drake.plays.v1';
// enough for a tester's whole session (missions 1 to 4, a skirmish, the retries) to go in one file
const MAX_PLAYS = 30;
function readPlays(): PlayRecord[] {
  try {
    const raw = window.localStorage.getItem(PLAYS_KEY);
    const list = raw ? (JSON.parse(raw) as PlayRecord[]) : [];
    return Array.isArray(list) ? list.filter(isPlay) : [];
  } catch { return []; }
}
function writePlays(list: PlayRecord[]) {
  // a long game's log runs to tens of kilobytes: when storage is full, drop the oldest until it fits
  for (let n = Math.min(list.length, MAX_PLAYS); n > 0; n--) {
    try { window.localStorage.setItem(PLAYS_KEY, JSON.stringify(list.slice(0, n))); return; } catch { /* too big */ }
  }
}
function isPlay(x: unknown): x is PlayRecord {
  const r = x as PlayRecord;
  return Boolean(r) && r.v === 1 && typeof r.mission === 'string' && Array.isArray(r.log) && Boolean(r.tally) && Array.isArray(r.tally.marks) && typeof r.ticks === 'number';
}
const watchable = (p: PlayRecord) => p.whole && p.engine === ENGINE_VERSION;
function downloadPlay(p: PlayRecord) {
  const name = 'drake-' + p.mission.replace(/[^a-z0-9]+/gi, '-') + '-' + new Date(p.at).toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json';
  const url = URL.createObjectURL(new Blob([JSON.stringify(p)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Every play in this browser as one file, for a tester to send back (look-and-feel plan, phase 5). It holds the
 * games' orders, the numbers and the player's answers; nothing about the person. `pnpm run drake:plays` reads it.
 */
function downloadAllPlays(list: PlayRecord[]) {
  const name = 'drake-plays-' + new Date().toISOString().slice(0, 10) + '.json';
  const url = URL.createObjectURL(new Blob([JSON.stringify({ kind: 'drake-plays', v: 1, saved: Date.now(), plays: list })], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const unlocked = (rec: CampaignRecord, i: number) => i === 0 || Boolean(rec.cleared[MISSION_LIST[i - 1].id]);
const fmtTime = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

export function DrakeGameCard({ game, onOpen }: { game: DrakeGameConfig; onOpen?: (g: DrakeGameConfig) => void }) {
  const factionLabel = game.faction === 'golden_armada' ? 'Golden Armada' : 'Sea Dogs';
  const heroSrc = game.faction === 'golden_armada' ? '/art/drake-rts/hero-armada.webp' : '/art/drake-rts/hero-drake.webp';
  const m = game.mission ? MISSION_LIST.find((x) => x.id === game.mission) : null;
  return (
    <div className="tc-game-card">
      <div className="tc-game-row">
        <img className="tc-game-thumb" src={heroSrc} alt={factionLabel} loading="lazy" />
        <div className="tc-game-col">
          <div className="tc-game-meta">
            <span className="tc-badge">{m ? 'Campaign ' + m.index + '/12' : factionLabel}</span>
            <b>{m ? m.title : game.title || 'Mission I · The First Shipyard'}</b>
            <span>{m ? [m.year, m.place].filter(Boolean).join(' · ') : 'Goal: ' + (game.timber_goal ?? 300) + ' Timber → Shipyard'}</span>
          </div>
          {m ? <p className="tc-summary">{m.summary}</p> : game.briefing ? <p className="tc-summary">{game.briefing}</p> : null}
          <div className="tc-game-acts">
            {onOpen ? (
              <button type="button" className="tc-btn primary" onClick={() => onOpen(game)}>
                Open Game Theatre ⚓
              </button>
            ) : null}
            {onOpen && !m ? (
              <button type="button" className="tc-btn" onClick={() => onOpen({ mission: '__campaign__' })}>
                Sea Dogs campaign
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

interface Launch { config: DrakeGameConfig; save: SaveFile | null; campaign: boolean; next: string | null; key: number; replay?: PlayRecord | null }

/** The game on a page of its own (/drake): the campaign menu, then the frame in place of the docked theatre. */
export function DrakeGamePage() {
  return <DrakeGameTheatre game={{ mission: '__campaign__' }} page />;
}

export function DrakeGameTheatre({ game, onClose, page = false }: { game: DrakeGameConfig; onClose?: () => void; page?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const [art, setArt] = useState<DrakeArtMap | null>(null);
  const [engine, setEngine] = useState<string | null>(null);
  const [failed, setFailed] = useState('');
  const [rec, setRec] = useState<CampaignRecord>(() => readRecord());
  const recRef = useRef(rec);
  recRef.current = rec;
  const [plays, setPlays] = useState<PlayRecord[]>(() => readPlays());
  const [playNote, setPlayNote] = useState('');
  const addPlay = useCallback((p: PlayRecord) => {
    // the shared playtest kit keeps a copy too (engine/plays.ts), so one "Save my plays" and one report cover every game
    savePlay(toEnginePlay(p, p.screen?.touch ? 'touch' : 'mouse'));
    setPlays((list) => { const next = [p, ...list.filter((x) => x.at !== p.at)].slice(0, MAX_PLAYS); writePlays(next); return next; });
  }, []);
  const watch = useCallback((p: PlayRecord) => {
    setLaunch((l) => ({ config: { ...(p.config as DrakeGameConfig), difficulty: p.difficulty }, save: null, campaign: true, next: null, replay: p, key: (l?.key || 0) + 1 }));
  }, []);
  const openPlayFile = useCallback((file: File | undefined) => {
    if (!file) return;
    if (file.size > 5_000_000) { setPlayNote('That file is too big to be a play.'); return; }
    void file.text().then((txt) => {
      try {
        const p = JSON.parse(txt) as unknown;
        if (!isPlay(p)) { setPlayNote('That file is not a Drake’s World play.'); return; }
        if (!watchable(p)) { setPlayNote('That play was made by another version of the game and cannot be watched.'); return; }
        setPlayNote('');
        watch(p);
      } catch { setPlayNote('That file is not a Drake’s World play.'); }
    });
  }, [watch]);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const theatreRef = useRef<HTMLElement | null>(null);
  // read when a game is launched, not a reason to relaunch one
  const volumesRef = useRef<Volumes | null>(readVolumes());
  // full screen: the browser's own where it allows it; else "fill", the theatre over the whole window. On /drake a
  // mission fills the window by default.
  const [fill, setFill] = useState(page);
  const fillRef = useRef(fill);
  fillRef.current = fill;
  const [fullscreen, setFullscreen] = useState(false);
  useEffect(() => {
    const on = () => setFullscreen(Boolean(fsElement()));
    document.addEventListener('fullscreenchange', on);
    document.addEventListener('webkitfullscreenchange', on);
    return () => { document.removeEventListener('fullscreenchange', on); document.removeEventListener('webkitfullscreenchange', on); };
  }, []);
  const toggleFullscreen = useCallback(() => {
    if (fsElement()) { void exitFs(); return; }
    const el = theatreRef.current;
    if (!el || !enterFs(el, () => setFill(true))) setFill((f) => !f);
  }, []);
  const openMenu = game.mission === '__campaign__';
  const [launch, setLaunch] = useState<Launch | null>(() =>
    openMenu ? null : game.mission
      ? { config: { ...game, difficulty: game.difficulty || readRecord().difficulty }, save: null, campaign: true, next: nextMission(game.mission), key: 1 }
      : { config: game, save: null, campaign: false, next: null, key: 1 });

  // a new stage from the chat replaces whatever is showing
  const firstGame = useRef(game);
  useEffect(() => {
    if (firstGame.current === game) return;
    firstGame.current = game;
    if (game.mission === '__campaign__') setLaunch(null);
    else if (game.mission) setLaunch((l) => ({ config: { ...game, difficulty: game.difficulty || recRef.current.difficulty }, save: null, campaign: true, next: nextMission(game.mission!), key: (l?.key || 0) + 1 }));
    else setLaunch((l) => ({ config: game, save: null, campaign: false, next: null, key: (l?.key || 0) + 1 }));
  }, [game]);

  useEffect(() => {
    let live = true;
    void loadDrakeArtOnce().then((m) => { if (live) setArt(m); });
    loadEngineOnce().then((js) => { if (live) setEngine(js); }).catch((e) => { if (live) setFailed(String(e?.message || e)); });
    return () => { live = false; };
  }, []);

  const update = useCallback((fn: (r: CampaignRecord) => CampaignRecord) => {
    const next = fn(recRef.current);
    recRef.current = next;
    setRec(next);
    writeRecord(next);
  }, []);

  const play = useCallback((id: string, save: SaveFile | null = null) => {
    setLaunch((l) => ({ config: { mission: id, difficulty: recRef.current.difficulty }, save, campaign: true, next: nextMission(id), key: (l?.key || 0) + 1 }));
  }, []);

  const skirmish = useCallback((size?: SkirmishSize) => {
    const sz = size && isSkirmishSize(size) ? size : recRef.current.skirmish?.size || 'medium';
    setLaunch((l) => ({ config: { skirmish: { seed: newChart(), size: sz }, difficulty: recRef.current.difficulty }, save: null, campaign: true, next: null, key: (l?.key || 0) + 1 }));
  }, []);

  // messages from the frame
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (!frameRef.current || e.source !== frameRef.current.contentWindow) return;
      const d = e.data as { drake?: boolean; type?: string; mission?: string; slot?: string; save?: SaveFile; result?: string; time?: number; difficulty?: Difficulty; size?: SkirmishSize; play?: unknown };
      if (!d || !d.drake || !d.mission) return;
      if (d.type === 'fullscreen') { toggleFullscreen(); return; }
      if (d.type === 'ready') {
        // the recordings go in once the game is up, so a slow fetch never delays it
        const win = frameRef.current.contentWindow;
        void loadSoundsOnce().then((files) => {
          if (Object.keys(files).length && frameRef.current?.contentWindow === win) win?.postMessage({ drakeHost: true, type: 'audio', files }, '*');
        });
        return;
      }
      if (d.type === 'volumes') {
        const v = (e.data as { volumes?: Volumes }).volumes;
        if (v && typeof v === 'object') { volumesRef.current = v; writeVolumes(v); }
        return;
      }
      const mission = d.mission;
      // every finished game, and any left part-way, is kept to watch again
      if ((d.type === 'result' || d.type === 'menu') && isPlay(d.play)) {
        // the frame cannot know how it is shown: the host adds whether it filled the window or the screen
        const p = d.play;
        if (p.screen) { p.screen.fill = fillRef.current; p.screen.fullscreen = Boolean(fsElement()); }
        addPlay(p);
      }
      if (d.type === 'answers') {
        const { at, answers } = e.data as { at?: number; answers?: PlayRecord['answers'] };
        if (typeof at === 'number' && answers && typeof answers === 'object') {
          setPlays((list) => {
            const next = list.map((p) => (p.at === at ? { ...p, answers } : p));
            const answered = next.find((p) => p.at === at);
            if (answered) savePlay(toEnginePlay(answered, answered.screen?.touch ? 'touch' : 'mouse'));
            writePlays(next);
            return next;
          });
        }
        return;
      }
      if (mission === 'skirmish') {
        if (d.type === 'result' && (d.result === 'win' || d.result === 'lose')) {
          update((r) => { const sk = { ...NO_SKIRMISH, ...r.skirmish }; return { ...r, skirmish: { ...sk, [d.result === 'win' ? 'won' : 'lost']: sk[d.result === 'win' ? 'won' : 'lost'] + 1 } }; });
        } else if (d.type === 'skirmish') skirmish(d.size);
        else if (d.type === 'menu') setLaunch(null);
        return;
      }
      if (d.type === 'save' && d.save && mission.startsWith('sea-dogs/')) {
        update((r) => ({ ...r, saves: { ...r.saves, [mission]: { ...r.saves[mission], [d.slot === 'manual' ? 'manual' : 'auto']: d.save } } }));
      } else if (d.type === 'result' && d.result === 'win' && mission.startsWith('sea-dogs/')) {
        update((r) => {
          const prev = r.cleared[mission];
          const best = prev && prev.time <= (d.time || 0) ? prev : { time: d.time || 0, difficulty: d.difficulty || 'normal', at: Date.now() };
          const saves = { ...r.saves };
          delete saves[mission];
          return { ...r, cleared: { ...r.cleared, [mission]: best }, saves };
        });
      } else if (d.type === 'next' && d.mission) {
        play(d.mission);
      } else if (d.type === 'menu') {
        setLaunch(null);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [play, skirmish, update, addPlay, toggleFullscreen]);

  // while a mission fills the window the page behind it does not scroll, and Esc (when the page has the keys) leaves
  const filling = fill && Boolean(launch) && !fullscreen;
  useEffect(() => {
    if (!filling) return;
    const root = document.documentElement, was = root.style.overflow;
    root.style.overflow = 'hidden';
    // .pagebody's view-transition-name makes it a stacking layer of its own, under the site header: drop it while
    // the game fills the window (tool-cards.css)
    root.classList.add('drake-filling');
    return () => { root.style.overflow = was; root.classList.remove('drake-filling'); };
  }, [filling]);
  useShortcut(filling ? 'escape' : null, () => setFill(false), { allowInInput: true, description: 'Leave the full window' });

  // the launched mission's own picture rides along with the shared art
  const pictureKey = launch?.config.mission ? MISSION_LIST.find((m) => m.id === launch.config.mission)?.picture : undefined;
  const [pictures, setPictures] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!pictureKey || pictureKey in pictures) return;
    let live = true;
    void loadPicture(pictureKey).then((url) => { if (live) setPictures((p) => ({ ...p, [pictureKey]: url })); });
    return () => { live = false; };
  }, [pictureKey, pictures]);
  const pictureReady = !pictureKey || pictureKey in pictures;
  const srcDoc = useMemo(
    () => (art && engine && launch && pictureReady
      ? buildDrakeGameHtml(launch.config, pictureKey && pictures[pictureKey] ? { ...art, [pictureKey]: pictures[pictureKey] } : art, engine, { save: launch.save, campaign: launch.campaign, next: launch.next, replay: launch.replay ?? null, audio: volumesRef.current })
      : ''),
    [art, engine, launch, pictureReady, pictureKey, pictures],
  );

  const sk = launch?.config.skirmish;
  const title = launch
    ? launch.replay ? 'Replay · ' + launch.replay.title
    : sk ? 'Skirmish · ' + SKIRMISH_SIZES[sk.size || 'medium'].label + ' chart No. ' + sk.seed
      : launch.config.mission ? MISSION_LIST.find((m) => m.id === launch.config.mission)?.title || 'Drake’s World' : launch.config.title || 'Mission I · The First Shipyard'
    : 'Sea Dogs · the campaign';
  const tally = rec.skirmish || NO_SKIRMISH;

  const menu = (
    <div className="tc-campaign">
      <div className="tc-campaign-head">
        <div>
          <b>The Sea Dogs</b>
          <span>Twelve missions, 1567 to 1588. Each one unlocks the next. Progress is kept in this browser.</span>
        </div>
        <label>
          Difficulty{' '}
          <Select value={rec.difficulty} onChange={(e) => update((r) => ({ ...r, difficulty: e.target.value as Difficulty }))}>
            <option value="easy">Easy</option>
            <option value="normal">Normal</option>
            <option value="hard">Hard</option>
          </Select>
        </label>
      </div>
      <ol className="tc-campaign-list">
        {MISSION_LIST.map((m, i) => {
          const open = unlocked(rec, i);
          const done = rec.cleared[m.id];
          const saves = rec.saves[m.id] || {};
          const resume = saves.manual && (!saves.auto || saves.manual.savedAt >= saves.auto.savedAt) ? saves.manual : saves.auto || saves.manual;
          return (
            <li key={m.id} className={(open ? '' : 'locked ') + (done ? 'done' : '')}>
              {m.picture ? <img className="pic" src={`/art/drake-rts/${m.picture}.webp`} alt="" loading="lazy" /> : null}
              <span className="n">{m.index}</span>
              <div className="t">
                <b>{m.title}</b>
                <span>{[m.year, m.place].filter(Boolean).join(' · ')}</span>
                {done ? <em>Won in {fmtTime(done.time)} on {done.difficulty}</em> : null}
              </div>
              <div className="a">
                {open && resume ? <button type="button" className="tc-btn primary" onClick={() => play(m.id, resume)}>Continue</button> : null}
                <button type="button" className={'tc-btn' + (open && !resume ? ' primary' : '')} disabled={!open} onClick={() => play(m.id)}>
                  {open ? (done ? 'Replay' : 'Play') : '🔒'}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="tc-skirmish">
        <div className="t">
          <b>Skirmish</b>
          <span>
            A random chart against a Spanish admiral who builds, raids and rebuilds. Raze every building of his.
            {tally.won + tally.lost ? ' Won ' + tally.won + ', lost ' + tally.lost + '.' : ''}
          </span>
        </div>
        <div className="a">
          <label>
            Chart{' '}
            <Select value={tally.size} onChange={(e) => update((r) => ({ ...r, skirmish: { ...NO_SKIRMISH, ...r.skirmish, size: e.target.value as SkirmishSize } }))}>
              {(Object.keys(SKIRMISH_SIZES) as SkirmishSize[]).map((s) => (
                <option key={s} value={s}>{SKIRMISH_SIZES[s].label} · {SKIRMISH_SIZES[s].about}</option>
              ))}
            </Select>
          </label>
          <button type="button" className="tc-btn primary" onClick={() => skirmish(tally.size)}>New chart</button>
        </div>
      </div>
      <div className="tc-plays">
        <div className="t">
          <b>Your plays</b>
          <span>
            The last {MAX_PLAYS} games in this browser, each kept as its orders: watch one again, or save it as a file to
            send. Open someone else’s file to watch how they played.
          </span>
        </div>
        {plays.length ? (
          <ol>
            {plays.map((p) => {
              const nums = headline(p);
              const pick = (label: string) => nums.find((n) => n.label === label)?.value;
              return (
                <li key={p.at}>
                  <span className={'r ' + (p.result || 'left')}>{p.result === 'win' ? 'Won' : p.result === 'lose' ? 'Lost' : 'Left'}</span>
                  <div className="t">
                    <b>{p.title}</b>
                    <span>
                      {fmtTime(p.time)} on {p.difficulty} · {new Date(p.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                      {' · idle workers ' + pick('Idle worker time') + ' · longest quiet ' + (pick('Longest with no orders') || '').split(' ')[0]}
                    </span>
                  </div>
                  <div className="a">
                    <button type="button" className="tc-btn" disabled={!watchable(p)} title={watchable(p) ? 'Watch it again' : 'Made by another version of the game, or resumed from an old save'} onClick={() => watch(p)}>Watch</button>
                    <Tip label="Save this play as a file"><button type="button" className="tc-btn" onClick={() => downloadPlay(p)}>Save</button></Tip>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : <p className="tc-plays-none">No plays yet. Each game you finish, or leave part-way, appears here.</p>}
        {plays.length ? (
          <Tip label="Every play here as one file, to send to the people making the game"><button type="button" className="tc-btn" onClick={() => downloadAllPlays(plays)}>
            Save all my plays
          </button></Tip>
        ) : null}
        <label className="tc-btn tc-plays-open">
          Watch a play file…
          <input type="file" accept="application/json,.json" onChange={(e) => { openPlayFile(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        {playNote ? <p className="tc-plays-none">{playNote}</p> : null}
      </div>
      {game.mission !== '__campaign__' && !game.mission ? (
        <button type="button" className="tc-btn" onClick={() => setLaunch({ config: game, save: null, campaign: false, next: null, key: Date.now() })}>
          ← Back to the stage from the chat
        </button>
      ) : null}
    </div>
  );

  const theatre = (
    <aside ref={theatreRef} className={`tc-game-theatre${page ? ' is-page' : expanded ? ' is-expanded' : ''}${filling ? ' is-fill' : ''}`} aria-label={title}>
      <div className="tc-dock-head">
        {page ? null : <span className="consolesupplementbadge">drake rts · sandboxed</span>}
        <span className="tc-dock-title" title={title}>{title}</span>
        {launch ? (
          <>
            <Tip label="The Sea Dogs campaign"><button type="button" className="tc-btn" onClick={() => setLaunch(null)}>Campaign</button></Tip>
            <Tip label="Restart this stage"><button type="button" className="tc-btn" onClick={() => setLaunch((l) => (l ? { ...l, save: null, key: l.key + 1 } : l))}>↺</button></Tip>
            {fullscreen ? null : (
              <Tip label={fill ? 'Back into the page (Esc)' : 'Fill the window'}><button type="button" className="tc-btn" onClick={() => setFill((f) => !f)}>
                {fill ? 'In page' : 'Fill window'}
              </button></Tip>
            )}
            <Tip label="Full screen (V in the game)"><button type="button" className="tc-btn" onClick={toggleFullscreen}>
              {fullscreen ? 'Leave full screen' : '⛶ Full screen'}
            </button></Tip>
          </>
        ) : null}
        {page ? null : (
          <>
            <Tip label="Play on a page of its own"><a className="tc-btn" href="/play/drake">Full page</a></Tip>
            <Tip label={expanded ? 'Dock beside page' : 'Expand theatre'}><button type="button" className="tc-btn" onClick={() => setExpanded((v) => !v)}>
              {expanded ? 'Dock' : 'Expand'}
            </button></Tip>
            <button type="button" className="tc-btn" onClick={onClose} aria-label="Close game theatre">×</button>
          </>
        )}
      </div>
      <div className="tc-game-frame-wrap">
        {!launch ? menu : failed ? (
          <div className="tc-game-loading">The game engine did not load ({failed}). Run <code>pnpm run drake</code> in frontend/.</div>
        ) : srcDoc ? (
          <iframe ref={frameRef} key={launch.key} className="tc-game-frame" sandbox="allow-scripts" allow="gamepad; fullscreen; autoplay" srcDoc={srcDoc} title={title} />
        ) : (
          <div className="tc-game-loading">Preparing the charts…</div>
        )}
      </div>
    </aside>
  );

  if (page) return theatre;
  return typeof document !== 'undefined' ? createPortal(theatre, document.body) : theatre;
}
