/**
 * Purpose-built Ned Kelly / Nothing Up receipt cards (compare, search, flagship info).
 * Rendered synchronously inside ToolCard so public chat stays crisp with zero Suspense flash.
 */

import { safeHref } from '@/lib/format';

function parsePayload(res: Record<string, unknown>): Record<string, unknown> {
  if (!res || typeof res !== 'object') return {};
  if (typeof res.output === 'string') {
    const s = res.output.trim();
    if (s.startsWith('{') || s.startsWith('[')) {
      try {
        const parsed = JSON.parse(s);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
        if (Array.isArray(parsed)) return { items: parsed };
      } catch { /* fall back to res */ }
    }
  }
  if (typeof res.text === 'string' && Object.keys(res).every((k) => k === 'text' || k === 'server')) {
    const s = res.text.trim();
    if (s.startsWith('{') || s.startsWith('[')) {
      try {
        const parsed = JSON.parse(s);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
        if (Array.isArray(parsed)) return { items: parsed };
      } catch { /* fall back to res */ }
    }
  }
  return res;
}

const fmtPct = (v: unknown): string => {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
  const pct = v <= 1 && v >= 0 ? v * 100 : v;
  return `${pct.toFixed(1)}%`;
};

export function NothingUpCompareBody({ res }: { res: Record<string, unknown> }) {
  const data = parsePayload(res);
  const rawA = (data.a || {}) as { name?: string; params_m?: number };
  const rawB = (data.b || {}) as { name?: string; params_m?: number };
  // Keep Ned Kelly 100M consistently in the primary brass slot (A) so WIN badge and green +pp deltas align.
  const swap = /\bned\s*kelly\b/i.test(rawB.name || '') && !/\bned\s*kelly\b/i.test(rawA.name || '');
  const ma = swap ? rawB : rawA;
  const mb = swap ? rawA : rawB;
  const bout = (data.bout || null) as { winner?: string; scorecard?: string; result?: string; url?: string } | null;
  const rawRows = Array.isArray(data.benchmarks)
    ? (data.benchmarks as { bench?: string; a?: number; b?: number; delta_pp?: number; n?: number | string }[])
    : [];
  const rows = swap
    ? rawRows.map((r) => ({
        ...r,
        a: r.b,
        b: r.a,
        delta_pp: typeof r.delta_pp === 'number' ? Math.round(-r.delta_pp * 10) / 10 : undefined,
      }))
    : rawRows;
  const winClass = bout?.result?.toUpperCase() === 'WIN' ? 'is-win' : bout?.result?.toUpperCase() === 'LOSS' ? 'is-loss' : 'is-draw';
  const verdictPrefix = bout?.winner
    ? `${bout.winner.replace(/\s+100M$/i, '')} ${bout.result || 'WIN'}`
    : bout?.result
      ? `${/\bned\s*kelly\b/i.test(ma.name || '') ? 'Ned Kelly ' : ''}${bout.result}`
      : '';

  return (
    <div className="tc-bout">
      <div className="tc-bout-head">
        <div className="tc-bout-fighters">
          <div className="tc-bout-fighter is-a">
            <span className="tc-bout-dot is-a" aria-hidden="true" />
            <b>{ma.name || 'Model A'}</b>
            {ma.params_m != null ? <span className="tc-bout-params">{ma.params_m}M</span> : null}
          </div>
          <span className="tc-bout-vs">vs</span>
          <div className="tc-bout-fighter is-b">
            <span className="tc-bout-dot is-b" aria-hidden="true" />
            <b>{mb.name || 'Model B'}</b>
            {mb.params_m != null ? <span className="tc-bout-params">{mb.params_m}M</span> : null}
          </div>
        </div>
        {bout?.scorecard ? (
          <span className={`tc-bout-verdict ${winClass}`}>
            {verdictPrefix ? `${verdictPrefix} · ` : ''}{bout.scorecard}
          </span>
        ) : null}
      </div>
      {rows.length ? (
        <div className="tc-bout-rows">
          {rows.map((r, idx) => {
            const aVal = typeof r.a === 'number' ? r.a : 0;
            const bVal = typeof r.b === 'number' ? r.b : 0;
            const barA = Math.max(0, Math.min(100, aVal));
            const barB = Math.max(0, Math.min(100, bVal));
            const delta = typeof r.delta_pp === 'number' ? r.delta_pp : Math.round((aVal - bVal) * 10) / 10;
            const deltaLabel = `${delta > 0 ? '+' : ''}${delta.toFixed(1)} pp`;
            return (
              <div key={r.bench || idx} className="tc-bout-row">
                <div className="tc-bout-label">
                  <span>{r.bench || `Bench ${idx + 1}`}</span>
                  {r.n != null ? <span className="tc-bout-n">n={String(r.n)}</span> : null}
                </div>
                <div className="tc-bout-bars">
                  <div className="tc-bout-track" title={`${ma.name || 'A'}: ${aVal.toFixed(1)}%`}>
                    <div className="tc-bout-fill is-a" style={{ width: `${barA}%` }} />
                  </div>
                  <div className="tc-bout-track" title={`${mb.name || 'B'}: ${bVal.toFixed(1)}%`}>
                    <div className="tc-bout-fill is-b" style={{ width: `${barB}%` }} />
                  </div>
                </div>
                <div className="tc-bout-vals">
                  <span className="is-a">{aVal.toFixed(1)}%</span>
                  <span className="tc-bout-sep">vs</span>
                  <span className="is-b">{bVal.toFixed(1)}%</span>
                </div>
                <span className={`tc-bout-delta${delta > 0 ? ' is-pos' : delta < 0 ? ' is-neg' : ''}`}>
                  {deltaLabel}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="tc-summary">No shared benchmarks returned for this pair.</p>
      )}
      {bout?.url ? (
        <div className="tc-bout-foot">
          <a href={safeHref(bout.url)} target="_blank" rel="noopener noreferrer" className="tc-link-ext">
            Read Harbour Bout scorecard ↗
          </a>
        </div>
      ) : null}
    </div>
  );
}

export function NothingUpSearchBody({ res, onAsk }: { res: Record<string, unknown>; onAsk?: (q: string) => void }) {
  const data = parsePayload(res);
  const models = Array.isArray(data.models)
    ? (data.models as { name?: string; lab?: string; params_m?: number; scores?: Record<string, number>; url?: string }[])
    : [];
  if (!models.length) return <p className="tc-summary">No matching models found on the leaderboard.</p>;
  return (
    <div className="tc-search-wrap">
      <table className="tc-search-table">
        <thead>
          <tr>
            <th>Model</th>
            <th className="tc-search-lab">Lab</th>
            <th className="num">Params</th>
            <th className="num">LiveMCP</th>
            <th className="num">When2Call</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {models.map((m, i) => {
            const name = m.name || 'Model';
            const isNed = /ned\s*kelly/i.test(name);
            const scores = m.scores || {};
            return (
              <tr key={m.name || i}>
                <td className="tc-search-name">
                  {m.url ? (
                    <a href={safeHref(m.url)} target="_blank" rel="noopener noreferrer" className="tc-search-link">
                      <b>{name}</b>
                    </a>
                  ) : (
                    <b>{name}</b>
                  )}
                </td>
                <td className="tc-search-lab">{m.lab || '—'}</td>
                <td className="num">{m.params_m != null ? `${m.params_m}M` : '—'}</td>
                <td className="num">{fmtPct(scores.livemcpbench)}</td>
                <td className="num">{fmtPct(scores.when2call)}</td>
                <td className="tc-search-act">
                  {!isNed && onAsk ? (
                    <button
                      type="button"
                      className="tc-chip tc-chip-cta"
                      title={`Compare Ned Kelly 100M against ${name} on the leaderboard`}
                      onClick={() => onAsk(`Compare Ned Kelly 100M against ${name} on the leaderboard`)}
                    >
                      Compare ⚔
                    </button>
                  ) : isNed ? (
                    <span className="tc-bout-verdict is-win">flagship</span>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function NothingUpFlagshipBody({ res }: { res: Record<string, unknown> }) {
  const data = parsePayload(res);
  const tiles: { label: string; value: string }[] = [];
  if (data.params_m != null) tiles.push({ label: 'Params', value: `${data.params_m}M` });
  else if (typeof data.params === 'number') tiles.push({ label: 'Params', value: `${(data.params / 1e6).toFixed(1)}M` });
  if (data.webgpu_q4_mb != null) tiles.push({ label: 'WebGPU Q4', value: `${data.webgpu_q4_mb} MB` });
  if (data.direct_gpu_usd != null) tiles.push({ label: 'GPU cost', value: `$${Number(data.direct_gpu_usd).toFixed(2)}` });
  if (data.all_in_program_usd != null) tiles.push({ label: 'All-in cost', value: `$${Number(data.all_in_program_usd).toFixed(2)}` });
  if (data.usd_per_b_tokens != null) tiles.push({ label: 'Cost / 1B tok', value: `$${Number(data.usd_per_b_tokens).toFixed(2)}` });
  if (data.layers != null) tiles.push({ label: 'Layers', value: `${data.layers} (${data.deltanet_layers ?? 20} GDN + ${data.full_attn_layers ?? 5} NoPE)` });
  if (data.family) tiles.push({ label: 'Architecture', value: String(data.family) });
  if (data.context != null) tiles.push({ label: 'Context', value: Number(data.context).toLocaleString() });
  if (data.tokens_b != null) tiles.push({ label: 'Pre-train', value: `${data.tokens_b}B tok` });
  if (data.export) tiles.push({ label: 'Bundle', value: String(data.export) });
  if (data.charter) tiles.push({ label: 'Charter', value: String(data.charter) });
  if (data.queensberry_record) tiles.push({ label: 'Bouts', value: String(data.queensberry_record) });
  else if (data.record) tiles.push({ label: 'Bouts', value: String(data.record) });
  if (data.hf_parity_max_abs_diff != null) tiles.push({ label: 'HF parity Δ', value: String(data.hf_parity_max_abs_diff) });
  if (data.optimizer) tiles.push({ label: 'Optimizer', value: String(data.optimizer) });
  if (data.precision) tiles.push({ label: 'Precision', value: String(data.precision) });
  if (data.hardware) tiles.push({ label: 'Hardware', value: String(data.hardware) });
  if (data.license) tiles.push({ label: 'License', value: String(data.license) });
  else if (!data.direct_gpu_usd && !data.layers && !Array.isArray(data.bouts)) {
    tiles.push({ label: 'License', value: 'Apache-2.0' });
  }
  const bouts = Array.isArray(data.bouts)
    ? (data.bouts as { n?: number; opp?: string; score?: string; slug?: string }[])
    : [];
  const scoresObj = data.scores && typeof data.scores === 'object'
    ? (data.scores as Record<string, { score?: number; n?: number; note?: string }>)
    : null;
  const href = typeof data.url === 'string' && data.url ? safeHref(data.url) : '/models/ned-kelly';

  return (
    <div className="tc-spec">
      {tiles.length ? (
        <div className="tc-spec-grid">
          {tiles.map((t) => (
            <div key={t.label} className="tc-spec-tile">
              <span className="tc-spec-label">{t.label}</span>
              <b className="tc-spec-val">{t.value}</b>
            </div>
          ))}
        </div>
      ) : null}
      {bouts.length ? (
        <div className="tc-spec-bouts">
          {bouts.map((b, i) => (
            <a
              key={b.slug || i}
              href={b.slug ? `/leaderboard/bouts/${b.slug}` : '/models/ned-kelly/leaderboard'}
              className="tc-spec-bout"
            >
              <span className="tc-spec-bout-n">#{b.n ?? i + 1}</span>
              <span className="tc-spec-bout-opp">{b.opp || 'Opponent'}</span>
              <b className="tc-spec-bout-score">{b.score || 'WIN'}</b>
            </a>
          ))}
        </div>
      ) : null}
      {scoresObj ? (
        <div className="tc-spec-grid">
          {Object.entries(scoresObj).slice(0, 8).map(([k, v]) => (
            <div key={k} className="tc-spec-tile">
              <span className="tc-spec-label">{k}{v?.n != null ? ` (n=${v.n})` : ''}</span>
              <b className="tc-spec-val">{v?.score != null ? fmtPct(v.score) : '—'}</b>
            </div>
          ))}
        </div>
      ) : null}
      {data.note ? <p className="tc-summary">{String(data.note)}</p> : null}
      <div className="tc-spec-foot">
        <a href={href} className="tc-link-ext">Open Ned Kelly 100M model card ↗</a>
      </div>
    </div>
  );
}
