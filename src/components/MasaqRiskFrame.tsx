/**
 * Host component for Masaq's Reach — Sovereign Australia (sandboxes public/masaq-risk/engine.js).
 * Bridges live Reach data, world-pressure AI resolution, localStorage saves, and @nothingup/games/engine/plays.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { buildMasaqRiskHtml } from '@/lib/masaqRiskEngine';
import { detectOpponentTier, resolveOpponentTurn } from '@/lib/masaqRiskOpponent';
import { loadReachSubset } from '@/lib/reach';
import { isMasaqPlay, toEnginePlay } from '@nothingup/games/masaq-risk/plays';
import { TRAINING_SCENARIOS } from '@nothingup/games/masaq-risk/sim/scenarios';
import {
  makeAnonCampaignEvent,
  parseCampaignParams,
  type AnonCampaignEvent,
  type CampaignEventKind,
} from '@nothingup/games/masaq-risk/sim/campaign';
import type { AuMpDataset, CivicPolicyKey, CivicProgress } from '@nothingup/games/masaq-risk/sim/civicMp';
import { artUrlForKey, LEADER_ART_KEYS, TIER1_ART_KEYS } from '@nothingup/games/masaq-risk/view/artRegistry';
import type {
  AustraliaState,
  PlayRecord,
  ReachSnapshot,
  ScenarioId,
  WorldPressureOption,
  WorldState,
} from '@nothingup/games/masaq-risk/sim/types';
import { savePlay } from '@nothingup/games/engine/plays';
import '@/styles/tool-cards.css';
import { Tip } from '@/components/ui/tooltip';
import { useShortcut } from '@ui-sdk/react/shortcuts';

const SAVE_KEY = 'masaq-risk.save.v1';
const TRAINING_KEY = 'masaq-risk.training.v1';
const INTRO_KEY = 'masaq-risk.intro.v1';
const CIVIC_KEY = 'masaq-risk.civic.v1';
const CAMPAIGN_EVENTS_KEY = 'masaq-risk.campaign.v1';
const AUDIO_PREFS_KEY = 'masaq-risk.audio.v1';

export interface MasaqAudioPrefs {
  muted: boolean;
  voice: boolean;
}

function readAudioPrefs(): MasaqAudioPrefs {
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MasaqAudioPrefs>;
      return { muted: Boolean(parsed?.muted), voice: Boolean(parsed?.voice) };
    }
  } catch {
    /* ignore */
  }
  return { muted: false, voice: false };
}

function writeAudioPrefs(prefs: MasaqAudioPrefs) {
  try {
    window.localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* ignore */
  }
}

function recordAnonCampaignEvent(input: {
  ref?: string;
  event: CampaignEventKind;
  policy?: CivicPolicyKey | 'clean_ppa';
  electorate?: string;
}) {
  const ev = makeAnonCampaignEvent(input);
  try {
    const raw = window.localStorage.getItem(CAMPAIGN_EVENTS_KEY);
    const list = raw ? (JSON.parse(raw) as AnonCampaignEvent[]) : [];
    const next = [...list.slice(-499), ev];
    window.localStorage.setItem(CAMPAIGN_EVENTS_KEY, JSON.stringify(next));
  } catch {
    /* ignore storage errors */
  }
  const apiUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.PUBLIC_MASAQ_CAMPAIGN_API;
  if (apiUrl && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    try {
      navigator.sendBeacon(apiUrl, new Blob([JSON.stringify(ev)], { type: 'application/json' }));
    } catch {
      /* ignore beacon errors */
    }
  }
}

function readCivicProgress(): CivicProgress {
  try {
    const raw = window.localStorage.getItem(CIVIC_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CivicProgress;
      return { postcode: String(parsed?.postcode || ''), drafted: parsed?.drafted || {} };
    }
  } catch {
    /* ignore */
  }
  return { postcode: '', drafted: {} };
}

function writeCivicProgress(progress: CivicProgress) {
  try {
    window.localStorage.setItem(CIVIC_KEY, JSON.stringify(progress));
  } catch {
    /* ignore */
  }
}

let auMpsCache: Promise<AuMpDataset | null> | null = null;
function loadAuMpsOnce(): Promise<AuMpDataset | null> {
  if (auMpsCache) return auMpsCache;
  auMpsCache = fetch('/data/au-mps.json')
    .then((r) => (r.ok ? (r.json() as Promise<AuMpDataset>) : null))
    .catch(() => null);
  return auMpsCache;
}

function readIntroSeen(): boolean {
  try {
    return window.localStorage.getItem(INTRO_KEY) === '1';
  } catch {
    return false;
  }
}

function markIntroSeen() {
  try {
    window.localStorage.setItem(INTRO_KEY, '1');
  } catch {
    /* ignore */
  }
}

function readClearedTraining(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(TRAINING_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function markTrainingCleared(id: string): Record<string, boolean> {
  const next = { ...readClearedTraining(), [id]: true };
  try {
    window.localStorage.setItem(TRAINING_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}

let engineCache: Promise<string> | null = null;
const artDataUrlCache = new Map<string, Promise<string>>();
let soundPackCache: Promise<Record<string, ArrayBuffer>> | null = null;

function loadEngineOnce(): Promise<string> {
  if (engineCache) return engineCache;
  engineCache = fetch('/masaq-risk/engine.js', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error('engine ' + r.status))))
    .catch((e) => {
      engineCache = null;
      throw e;
    });
  return engineCache;
}

function loadImageDataUrl(url: string): Promise<string> {
  return fetch(url)
    .then((r) => (r.ok ? r.blob() : null))
    .then((blob) =>
      blob
        ? new Promise<string>((res) => {
            const fr = new FileReader();
            fr.onloadend = () => res(String(fr.result || ''));
            fr.onerror = () => res('');
            fr.readAsDataURL(blob);
          })
        : '',
    )
    .catch(() => '');
}

const ART_2036_OVERRIDES: Record<string, string> = {
  edith: '/art/ostrom-hero.webp',
  masaq_models: '/art/home-factory.webp',
  masaq_hub: '/art/home-compute-partners.webp',
};

function makeBlueprintPlateDataUrl(key: string): string {
  const label = key
    .replace(/^(?:country|group)_/, '')
    .replace(/-/g, ' ')
    .toUpperCase()
    .slice(0, 22);
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  const cx = 180 + (Math.abs(h) % 120);
  const cy = 96 + (Math.abs(h >> 8) % 64);
  const r1 = 44 + (Math.abs(h >> 16) % 28);
  const r2 = r1 + 26;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270"><defs><radialGradient id="g" cx="50%" cy="45%" r="65%"><stop offset="0%" stop-color="#151f27"/><stop offset="100%" stop-color="#090d11"/></radialGradient></defs><rect width="480" height="270" fill="url(#g)"/><g stroke="#23333f" stroke-width="0.7" opacity="0.65"><path d="M0 45H480M0 90H480M0 135H480M0 180H480M0 225H480M80 0V270M160 0V270M240 0V270M320 0V270M400 0V270"/></g><g fill="none" stroke="#6fb3a0" opacity="0.55"><circle cx="${cx}" cy="${cy}" r="${r1}" stroke-width="1.1"/><circle cx="${cx}" cy="${cy}" r="${r2}" stroke-dasharray="3 4" stroke-width="0.9"/><line x1="20" y1="${cy}" x2="460" y2="${cy}" stroke-width="0.7"/><line x1="${cx}" y1="16" x2="${cx}" y2="254" stroke-width="0.7"/></g><circle cx="${cx}" cy="${cy}" r="3.5" fill="#d8b566"/><path d="M16 32V16H32M464 32V16H448M16 238V254H32M464 238V254H448" fill="none" stroke="#d8b566" stroke-width="1.4"/><text x="26" y="242" fill="#ebe4d6" font-family="ui-monospace,Menlo,monospace" font-size="13" letter-spacing="2.4">${label}</text><text x="454" y="34" text-anchor="end" fill="#90a4ad" font-family="ui-monospace,Menlo,monospace" font-size="10" letter-spacing="1.8">2036 ATLAS</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function loadArtKey(key: string): Promise<string> {
  const cached = artDataUrlCache.get(key);
  if (cached) return cached;
  const override = ART_2036_OVERRIDES[key];
  if (override) {
    const p = loadImageDataUrl(override);
    artDataUrlCache.set(key, p);
    return p;
  }
  if (key.startsWith('country_') || key.startsWith('group_')) {
    const p = Promise.resolve(makeBlueprintPlateDataUrl(key));
    artDataUrlCache.set(key, p);
    return p;
  }
  const url = artUrlForKey(key);
  if (!url) return Promise.resolve('');
  const p = loadImageDataUrl(url);
  artDataUrlCache.set(key, p);
  return p;
}

async function fetchArtPack(keys: readonly string[]): Promise<Record<string, string>> {
  const unique = [...new Set(keys)].filter((k) => Boolean(ART_2036_OVERRIDES[k] || k.startsWith('country_') || k.startsWith('group_') || artUrlForKey(k)));
  if (unique.length === 0) return {};
  const entries = await Promise.all(unique.map(async (k) => [k, await loadArtKey(k)] as const));
  return Object.fromEntries(entries.filter(([, u]) => Boolean(u)));
}

function loadSoundPackOnce(): Promise<Record<string, ArrayBuffer>> {
  // Legacy /drake/sounds/*.mp3 clips were retired; Sovereign Australia uses its built-in WebAudio synth.
  if (!soundPackCache) soundPackCache = Promise.resolve({});
  return soundPackCache;
}

function readSave(): WorldState | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    return raw ? (JSON.parse(raw) as WorldState) : null;
  } catch {
    return null;
  }
}

function writeSave(st: WorldState | null) {
  try {
    if (!st) window.localStorage.removeItem(SAVE_KEY);
    else window.localStorage.setItem(SAVE_KEY, JSON.stringify(st));
  } catch {
    /* ignore storage errors */
  }
}

const newSeed = () => 1 + Math.floor(Math.random() * 999998);

export function MasaqRiskPage() {
  return <MasaqRiskFrame page />;
}

export function MasaqRiskFrame({ onClose, page = false }: { onClose?: () => void; page?: boolean }) {
  const [engine, setEngine] = useState<string | null>(null);
  const [auMps, setAuMps] = useState<AuMpDataset | null | undefined>(undefined);
  const [opponentBadge, setOpponentBadge] = useState<string>('World Doctrine');
  const [initialBadge, setInitialBadge] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<ReachSnapshot | null>(null);
  const [snapshotReady, setSnapshotReady] = useState(false);
  const [failed, setFailed] = useState('');
  const [fill, setFill] = useState(false);
  const [launchKey, setLaunchKey] = useState(1);
  const [cleared, setCleared] = useState<Record<string, boolean>>(() => readClearedTraining());
  const [scenario, setScenario] = useState<ScenarioId>(() => {
    const saved = readSave();
    if (saved?.scenario) return saved.scenario;
    const done = readClearedTraining();
    const allCleared = TRAINING_SCENARIOS.every((s) => done[s.id]);
    return allCleared ? 'campaign' : 'train_megawatts';
  });
  const [seed, setSeed] = useState<number>(() => readSave()?.seed || newSeed());
  const [savedState, setSavedState] = useState<WorldState | null>(() => readSave());
  const campaignParams = useMemo(
    () => (typeof window !== 'undefined' ? parseCampaignParams(window.location.search) : { ref: '', focus: null }),
    [],
  );
  const initialShowIntroRef = useRef<boolean>(!readIntroSeen() && !readSave() && !campaignParams.focus);
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    recordAnonCampaignEvent({ ref: campaignParams.ref, event: 'sim_started' });
  }, [campaignParams.ref]);

  useEffect(() => {
    let live = true;
    loadEngineOnce()
      .then((js) => { if (live) setEngine(js); })
      .catch((e) => { if (live) setFailed(String(e?.message || e)); });
    // Warm Tier-1 art & shared sound caches in background without blocking iframe boot
    void fetchArtPack(TIER1_ART_KEYS);
    void loadSoundPackOnce();
    void loadAuMpsOnce().then((data) => { if (live) setAuMps(data); });
    void detectOpponentTier().then((t) => {
      if (live) {
        setOpponentBadge(t.label);
        setInitialBadge(t.label);
      }
    });
    void loadReachSubset(['country_ai'])
      .then((r) => {
        if (live && r?.country_ai?.countries) {
          setSnapshot({ countries: r.country_ai.countries });
        }
      })
      .catch(() => {
        /* static seed fallback inside sim/board.ts */
      })
      .finally(() => {
        if (live) setSnapshotReady(true);
      });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!fill) return;
    const root = document.documentElement;
    const was = root.style.overflow;
    root.style.overflow = 'hidden';
    root.classList.add('drake-filling');
    return () => {
      root.style.overflow = was;
      root.classList.remove('drake-filling');
    };
  }, [fill]);
  useShortcut(fill ? 'escape' : null, () => setFill(false), { allowInInput: true, description: 'Leave the full window' });

  const startScenario = useCallback((nextScenario: ScenarioId) => {
    writeSave(null);
    setSavedState(null);
    setScenario(nextScenario);
    setSeed(newSeed());
    setLaunchKey((k) => k + 1);
  }, []);

  const restart = useCallback(() => {
    startScenario(scenario);
  }, [scenario, startScenario]);

  const openIntro = useCallback(() => {
    frameRef.current?.contentWindow?.postMessage({ masaqRiskHost: true, type: 'open_intro' }, '*');
  }, []);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (!frameRef.current || e.source !== frameRef.current.contentWindow) return;
      const d = e.data as {
        masaqRisk?: boolean;
        type?: string;
        round?: number;
        au?: AustraliaState;
        options?: WorldPressureOption[];
        state?: WorldState;
        play?: PlayRecord;
        next?: ScenarioId;
        text?: string;
        civic?: CivicProgress;
        event?: CampaignEventKind;
        policy?: CivicPolicyKey | 'clean_ppa';
        electorate?: string;
        keys?: string[];
        prefs?: MasaqAudioPrefs;
        dataUrl?: string;
        filename?: string;
      };
      if (!d || !d.masaqRisk) return;

      if (d.type === 'ready') {
        const win = frameRef.current.contentWindow;
        void fetchArtPack(TIER1_ART_KEYS).then((assets) => {
          if (frameRef.current?.contentWindow === win && Object.keys(assets).length > 0) {
            win?.postMessage({ masaqRiskHost: true, type: 'art_pack', assets }, '*');
          }
        });
        void fetchArtPack(LEADER_ART_KEYS).then((assets) => {
          if (frameRef.current?.contentWindow === win && Object.keys(assets).length > 0) {
            win?.postMessage({ masaqRiskHost: true, type: 'art_pack', assets }, '*');
          }
        });
        void loadSoundPackOnce().then((pack) => {
          if (frameRef.current?.contentWindow !== win) return;
          const entries = Object.entries(pack);
          if (entries.length === 0) return;
          const cloned: Record<string, ArrayBuffer> = {};
          const transfers: ArrayBuffer[] = [];
          for (const [k, buf] of entries) {
            const copy = buf.slice(0);
            cloned[k] = copy;
            transfers.push(copy);
          }
          win?.postMessage({ masaqRiskHost: true, type: 'sound_pack', sounds: cloned }, '*', transfers);
        });
      } else if (d.type === 'request_art' && Array.isArray(d.keys) && d.keys.length > 0) {
        const win = frameRef.current.contentWindow;
        void fetchArtPack(d.keys).then((assets) => {
          if (frameRef.current?.contentWindow === win && Object.keys(assets).length > 0) {
            win?.postMessage({ masaqRiskHost: true, type: 'art_pack', assets }, '*');
          }
        });
      } else if (d.type === 'save_audio_prefs' && d.prefs) {
        writeAudioPrefs({ muted: Boolean(d.prefs.muted), voice: Boolean(d.prefs.voice) });
      } else if (d.type === 'download_png' && typeof d.dataUrl === 'string' && d.dataUrl.startsWith('data:image/png')) {
        try {
          const a = document.createElement('a');
          a.href = d.dataUrl;
          a.download = d.filename || 'masaq-sovereign-charter.png';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } catch {
          /* ignore */
        }
      } else if (d.type === 'ask_edith' && d.au && Array.isArray(d.options)) {
        const win = frameRef.current.contentWindow;
        void resolveOpponentTurn({ round: d.round || 1, au: d.au, options: d.options }).then((reply) => {
          setOpponentBadge(reply.source);
          if (frameRef.current?.contentWindow === win) {
            win?.postMessage(
              { masaqRiskHost: true, type: 'edith_move', letter: reply.letter, dispatch: reply.dispatch, source: reply.source },
              '*',
            );
          }
        });
      } else if (d.type === 'save' && d.state) {
        if (d.state.scenario === 'campaign') writeSave(d.state);
      } else if ((d.type === 'result' || d.type === 'quit_play') && isMasaqPlay(d.play)) {
        savePlay(toEnginePlay(d.play, 'mouse'));
        if (d.type === 'result') {
          if (d.play.result === 'win' && d.play.scenario && d.play.scenario !== 'campaign') {
            setCleared(markTrainingCleared(d.play.scenario));
          }
          if (!d.play.scenario || d.play.scenario === 'campaign') writeSave(null);
        }
      } else if (d.type === 'intro_done') {
        markIntroSeen();
        initialShowIntroRef.current = false;
      } else if (d.type === 'next_scenario' && d.next) {
        startScenario(d.next);
      } else if (d.type === 'restart') {
        restart();
      } else if (d.type === 'save_civic' && d.civic) {
        writeCivicProgress(d.civic);
      } else if (d.type === 'campaign_event' && d.event) {
        recordAnonCampaignEvent({
          ref: campaignParams.ref,
          event: d.event,
          policy: d.policy,
          electorate: d.electorate,
        });
      } else if (d.type === 'copy_text' && typeof d.text === 'string') {
        void navigator.clipboard?.writeText(d.text).catch(() => {
          try {
            const ta = document.createElement('textarea');
            ta.value = d.text || '';
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
          } catch {
            /* ignore */
          }
        });
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [restart, startScenario]);

  const srcDoc = useMemo(() => {
    if (!engine || auMps === undefined || initialBadge === null || !snapshotReady) return '';
    return buildMasaqRiskHtml(engine, {
      seed,
      scenario,
      snapshot,
      edithPortrait: '',
      envoyPortraits: {},
      edithBadge: initialBadge,
      savedState: scenario === 'campaign' ? savedState : null,
      showIntro: initialShowIntroRef.current,
      auMps,
      civicProgress: readCivicProgress(),
      audioPrefs: readAudioPrefs(),
      campaignRef: campaignParams.ref,
      campaignFocus: campaignParams.focus,
      siteOrigin: typeof window !== 'undefined' ? window.location.origin : 'https://nothingup.org',
    });
  }, [engine, seed, scenario, snapshot, snapshotReady, auMps, initialBadge, savedState, launchKey, campaignParams]);

  const theatre = (
    <aside
      className={`tc-game-theatre${page ? ' is-page' : ' is-expanded'}${fill ? ' is-fill' : ''}`}
      aria-label="Sovereign Australia"
    >
      <div className="tc-dock-head" style={{ gap: '6px', flexWrap: 'wrap' }}>
        <span className="consolesupplementbadge">masaq’s reach</span>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }} role="group" aria-label="Training scenarios and full campaign">
          {TRAINING_SCENARIOS.map((sc) => (
            <Tip key={sc.id} label={sc.criticalWhy}><button
              type="button"
              className={`tc-btn${scenario === sc.id ? ' primary' : ''}`}
              onClick={() => startScenario(sc.id)}
            >
              {cleared[sc.id] ? '✓ ' : ''}{sc.short}
            </button></Tip>
          ))}
          <Tip label="Full 18-round 2026–2027 Sovereign Australia campaign"><button
            type="button"
            className={`tc-btn${scenario === 'campaign' ? ' primary' : ''}`}
            onClick={() => startScenario('campaign')}
          >
            Full Campaign
          </button></Tip>
        </div>
        <span className="tc-dock-title" style={{ fontSize: '11px', opacity: 0.72, marginLeft: 'auto', flex: '0 1 auto' }}>
          vs {opponentBadge}
        </span>
        <Tip label="4-step intro guide (GW, Clean Energy, US Dependency, Treasury)"><button type="button" className="tc-btn" onClick={openIntro}>
          ? Guide
        </button></Tip>
        <Tip label="Restart"><button type="button" className="tc-btn" onClick={restart}>↺</button></Tip>
        <button type="button" className="tc-btn" onClick={() => setFill((f) => !f)}>
          {fill ? 'In page' : 'Fullscreen'}
        </button>
        {!page ? (
          <>
            <a className="tc-btn" href="/play/sovereign-australia">Full page</a>
            {onClose ? <button type="button" className="tc-btn" onClick={onClose} aria-label="Close">×</button> : null}
          </>
        ) : null}
      </div>
      <div className="tc-game-frame-wrap" style={{ height: page ? 'calc(100vh - 148px)' : '78vh', minHeight: '560px' }}>
        {failed ? (
          <div className="tc-game-loading">
            Game engine did not load ({failed}). Run <code>pnpm run masaq-risk</code> in <code>frontend/</code>.
          </div>
        ) : srcDoc ? (
          <iframe
            ref={frameRef}
            key={launchKey}
            className="tc-game-frame"
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            allow="gamepad; fullscreen; clipboard-write"
            srcDoc={srcDoc}
            title="Sovereign Australia"
          />
        ) : (
          <div className="tc-game-loading">Charting the 70 nations &amp; Treasury ledger…</div>
        )}
      </div>
    </aside>
  );

  if (page) return theatre;
  return typeof document !== 'undefined' ? createPortal(theatre, document.body) : theatre;
}
