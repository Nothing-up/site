// Compact, plain-English animated explainer mounted inside each individual Giant spotlight (/giants?giant=<id>).
// Automatically loops through 3 clear beats with live plain-English captions, respects prefers-reduced-motion,
// and lets readers pause or click any beat to inspect it closely.

import { useEffect, useState, type ComponentType } from 'react';
import { GIANT_EXPLAINER_META, type SceneProps } from './explainer-types';
import {
  KellerJordanScene,
  SonglinYangScene,
  VenmugilElangoScene,
  YuZhangScene,
  ZhendaXieScene,
} from './scenes/ArchitectureScenes';
import {
  LoubnaBenAllalScene,
  LucaSoldainiScene,
  NathanLambertScene,
} from './scenes/DataTrainingScenes';
import {
  AdjiBoussoDiengScene,
  ChrisOlahScene,
  JackLindseyScene,
  JulianMichelsScene,
  MatthewKorpmanScene,
  OwainEvansScene,
} from './scenes/MindScienceScenes';
import '@/styles/giant-explainer.css';

const BEAT_DURATION_MS = 4200;

export const GIANT_SCENES: Record<string, ComponentType<SceneProps>> = {
  'songlin-yang': SonglinYangScene,
  'luca-soldaini': LucaSoldainiScene,
  'loubna-ben-allal': LoubnaBenAllalScene,
  'nathan-lambert': NathanLambertScene,
  'keller-jordan': KellerJordanScene,
  'zhenda-xie': ZhendaXieScene,
  'yu-zhang': YuZhangScene,
  'venmugil-elango': VenmugilElangoScene,
  'julian-michels': JulianMichelsScene,
  'matthew-korpman': MatthewKorpmanScene,
  'jack-lindsey': JackLindseyScene,
  'owain-evans': OwainEvansScene,
  'chris-olah': ChrisOlahScene,
  'adji-bousso-dieng': AdjiBoussoDiengScene,
};

export interface GiantExplainerAnimationProps {
  giantId: string;
  giantName: string;
}

export default function GiantExplainerAnimation({ giantId, giantName }: GiantExplainerAnimationProps) {
  const meta = GIANT_EXPLAINER_META[giantId];
  const Scene = GIANT_SCENES[giantId];

  const [beat, setBeat] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [cycleKey, setCycleKey] = useState(0);

  // Reset cleanly when switching to a different Giant, and respect reduced-motion preference on mount.
  useEffect(() => {
    setBeat(0);
    setCycleKey((k) => k + 1);
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setPlaying(!reduced);
    } else {
      setPlaying(true);
    }
  }, [giantId]);

  // Auto-advance beats gently while playing.
  useEffect(() => {
    if (!playing || !meta) return;
    const timer = window.setInterval(() => {
      setBeat((prev) => (prev + 1) % meta.beats.length);
      setCycleKey((k) => k + 1);
    }, BEAT_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [playing, meta, giantId]);

  if (!meta || !Scene) return null;

  const activeBeat = meta.beats[beat] ?? meta.beats[0];

  function selectBeat(index: number) {
    setBeat(index);
    setCycleKey((k) => k + 1);
  }

  function stepNext() {
    setBeat((prev) => (prev + 1) % meta.beats.length);
    setCycleKey((k) => k + 1);
  }

  return (
    <section
      className={`gex-box${playing ? '' : ' is-paused'}`}
      data-giant-explainer={giantId}
      aria-labelledby="gex-title"
    >
      <div className="gex-head">
        <div className="gex-head-text">
          <span className="gex-kicker">
            <span className="gex-live-dot" aria-hidden="true" />
            {meta.kicker} · {giantName}
          </span>
          <h3 id="gex-title" className="gex-title">
            {meta.title}
          </h3>
          <p className="gex-oneliner">{meta.oneLiner}</p>
        </div>

        <div className="gex-controls">
          <button
            type="button"
            className="gex-ctrl-btn"
            aria-pressed={!playing}
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? '❚❚ Pause' : '▶ Play'}
          </button>
          <button
            type="button"
            className="gex-ctrl-btn"
            onClick={stepNext}
            aria-label="Next animation step"
          >
            Next →
          </button>
        </div>
      </div>

      <div className="gex-swipe-hint" aria-hidden="true">← Swipe diagram to explore →</div>
      <div className="gex-stage" aria-label={meta.ariaLabel}>
        <Scene beat={beat} playing={playing} />
      </div>

      <div className="gex-foot">
        <p className="gex-caption" aria-live="polite">
          <strong>{activeBeat.label}</strong>
          {activeBeat.caption}
        </p>

        <div className="gex-beats" role="tablist" aria-label={`${giantName} explanation steps`}>
          {meta.beats.map((b, idx) => {
            const isCurrent = idx === beat;
            return (
              <button
                key={b.label}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                className={`gex-beat-btn${isCurrent ? ' active' : ''}`}
                onClick={() => selectBeat(idx)}
              >
                <span>{b.label}</span>
                {isCurrent && <span key={cycleKey} className="gex-beat-prog" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
