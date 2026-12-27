import { useState } from 'react';
import {
  KV_CACHE_COMPARISON,
  LAYER_ARCHITECTURE,
  MEMORY_BREAKDOWN,
} from '../lib/spaceConfig';

export function HybridHullViz() {
  const [selectedIdx, setSelectedIdx] = useState(4);
  const selected = LAYER_ARCHITECTURE[selectedIdx] ?? LAYER_ARCHITECTURE[4];
  const groups = [1, 2, 3, 4, 5];

  return (
    <div className="nk-card">
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div className="nk-kicker">25-Layer 4:1 Hybrid Architecture · [GDN×4 + NoPE] × 5</div>
          <h2 className="nk-h2">Interactive Hull Visualiser</h2>
          <p className="nk-muted" style={{ margin: 0, fontSize: 12.5 }}>
            Click any layer block to inspect its tensor spec. 20 Gated DeltaNet recurrent layers + 5 Global NoPE GQA attention layers.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <span className="nk-badge nk-badge-cyan">20× Gated DeltaNet</span>
          <span className="nk-badge nk-badge-brass">5× Global NoPE</span>
        </div>
      </div>

      <div className="nk-hull-groups" role="group" aria-label="25 model layers grouped in five 4:1 blocks">
        {groups.map((g) => (
          <div key={g} className="nk-hull-group">
            <div className="nk-hull-group-label">Block {g}</div>
            <div className="nk-hull-blocks">
              {LAYER_ARCHITECTURE.filter((l) => l.group === g).map((layer) => (
                <button
                  key={layer.index}
                  type="button"
                  className={`nk-layer-btn ${layer.kind}${selectedIdx === layer.index ? ' selected' : ''}`}
                  onClick={() => setSelectedIdx(layer.index)}
                  title={layer.name}
                  aria-pressed={selectedIdx === layer.index}
                >
                  <span>L{layer.index}</span>
                  <span>{layer.kind === 'nope' ? 'NP' : 'GD'}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="nk-card-subtle">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
          <span className={`nk-badge ${selected.kind === 'nope' ? 'nk-badge-brass' : 'nk-badge-cyan'}`}>
            {selected.kind === 'nope' ? 'Global NoPE Attention' : 'Gated DeltaNet'}
          </span>
          <strong style={{ fontSize: 13.5 }}>{selected.name}</strong>
        </div>
        <div className="nk-mono" style={{ fontSize: 11.5, color: '#eab557', marginBottom: 5 }}>
          {selected.tensors}
        </div>
        <p style={{ margin: 0, fontSize: 12.5, color: '#cdc4b4' }}>{selected.notes}</p>
      </div>

      <div style={{ marginTop: 14 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <span className="nk-kicker" style={{ margin: 0 }}>
            64.8 MB Q4_0 Bundle Breakdown (manifest.json · f16 scales · mixed g8/g32)
          </span>
          <span className="nk-mono nk-muted" style={{ fontSize: 11 }}>
            64,796,112 bytes exact
          </span>
        </div>

        <div className="nk-mem-bar" aria-label="Memory breakdown bar">
          {MEMORY_BREAKDOWN.map((seg) => (
            <div
              key={seg.id}
              style={{
                width: `${seg.pct}%`,
                background: seg.color,
                minWidth: seg.pct > 0 ? 4 : 0,
              }}
              title={`${seg.label}: ${seg.mb.toFixed(2)} MB (${seg.pct}%)`}
            />
          ))}
        </div>

        <div className="nk-mem-legend">
          {MEMORY_BREAKDOWN.map((seg) => (
            <div key={seg.id} className="nk-mem-item" title={seg.detail}>
              <span className="nk-swatch" style={{ background: seg.color }} />
              <div>
                <div className="nk-mono" style={{ fontSize: 11.5, color: '#eee6d8' }}>
                  {seg.label}: <strong>{seg.mb.toFixed(2)} MB</strong> ({seg.pct}%)
                </div>
                <div style={{ fontSize: 11, color: '#939ea9' }}>{seg.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="nk-kv-compare">
        <div className="nk-kicker" style={{ margin: '6px 0 0' }}>
          KV Cache Footprint Comparison (8K Context) · {KV_CACHE_COMPARISON.reductionLabel}
        </div>
        <div className="nk-kv-row">
          <span>Ned Kelly 4:1 Hybrid</span>
          <div className="nk-kv-track">
            <div
              style={{
                width: `${(KV_CACHE_COMPARISON.hybridMb / KV_CACHE_COMPARISON.pureTransformerMb) * 100}%`,
                height: '100%',
                background: '#6fd69b',
              }}
            />
          </div>
          <span style={{ color: '#6fd69b', textAlign: 'right' }}>
            {KV_CACHE_COMPARISON.hybridMb.toFixed(1)} MB
          </span>
        </div>
        <div className="nk-kv-row">
          <span>Pure 25L Transformer</span>
          <div className="nk-kv-track">
            <div style={{ width: '100%', height: '100%', background: '#e47068' }} />
          </div>
          <span style={{ color: '#e47068', textAlign: 'right' }}>
            {KV_CACHE_COMPARISON.pureTransformerMb.toFixed(1)} MB
          </span>
        </div>
      </div>
    </div>
  );
}
