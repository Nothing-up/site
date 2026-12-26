/**
 * Lazy-loaded private operator & game ToolCard renderers.
 * Split out of ToolCard.tsx so public ChatConsoleInner bundles never download
 * Liberty Machine, Queue, Drone, Comms, Memory, Library, Browser DOM, or DrakeGameFrame code.
 */

import { lazy, Suspense, useState } from 'react';
import type { DrakeGameConfig } from '@/lib/drakeEngine';
import { safeHref } from '@/lib/format';
import { resetArrangement } from '@/lib/pageCards';

const DrakeGameCard = lazy(() => import('../../DrakeGameFrame').then((m) => ({ default: m.DrakeGameCard })));

const clip = (v: unknown, n = 48): string => {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim();
  return s.length <= n ? s : `${s.slice(0, n - 1)}…`;
};

function parsePct(s: unknown): number | null {
  const m = String(s || '').match(/(\d+(?:\.\d+)?)\s*%/);
  return m ? Math.max(0, Math.min(100, Number(m[1]))) : null;
}

export function LeaderboardBody({ res, onAsk }: { res: Record<string, unknown>; onAsk?: (q: string) => void }) {
  const rows: { label: string; raw: string; pct: number | null }[] = [];
  if (res.arc_easy) rows.push({ label: 'ARC-Easy', raw: String(res.arc_easy), pct: parsePct(res.arc_easy) });
  if (res.arc_challenge) rows.push({ label: 'ARC-Challenge', raw: String(res.arc_challenge), pct: parsePct(res.arc_challenge) });
  if (res.ifeval_prompt_strict) rows.push({ label: 'IFEval strict', raw: String(res.ifeval_prompt_strict), pct: parsePct(res.ifeval_prompt_strict) });
  const closest = Array.isArray(res.closest) ? (res.closest as string[]) : [];
  return (
    <>
      {res.model ? <div className="tc-stats-row"><span className="tc-stat"><span>Model</span><b>{String(res.model)}</b></span></div> : null}
      {rows.length ? (
        <div className="tc-bars">
          {rows.map((r) => (
            <div key={r.label} className="tc-bar-row">
              <span className="tc-bar-label">{r.label}</span>
              <div className="tc-bar-track"><div className="tc-bar-fill" style={{ width: `${r.pct ?? 0}%` }} /></div>
              <span className="tc-bar-val">{r.raw}</span>
            </div>
          ))}
        </div>
      ) : null}
      {closest.length ? (
        <div className="tc-closest">
          <span>Closest on the board:</span>
          {closest.map((name) => (
            <button key={name} type="button" className="tc-chip" onClick={() => onAsk?.(`What is ${name}'s leaderboard score?`)}>{name}</button>
          ))}
        </div>
      ) : null}
    </>
  );
}

export function SystemBody({ name, res }: { name: string; res: Record<string, unknown> }) {
  const summary = typeof res.summary === 'string' ? res.summary : '';
  const attn = Array.isArray(res.attention) ? (res.attention as string[]) : [];
  const systems = res.systems && typeof res.systems === 'object' ? (res.systems as Record<string, { summary?: string; attention?: string[] }>) : null;
  const next = Array.isArray(res.next) ? (res.next as Record<string, unknown>[]) : [];
  const eta = res.eta && typeof res.eta === 'object' ? (res.eta as Record<string, unknown>) : null;
  const budget = res.budget && typeof res.budget === 'object' ? (res.budget as Record<string, unknown>) : null;
  const charter = res.charter && typeof res.charter === 'object' ? (res.charter as Record<string, unknown>) : null;
  const toolHealth = res.tool_health && typeof res.tool_health === 'object' ? (res.tool_health as Record<string, unknown>) : null;

  return (
    <>
      {summary ? <p className="tc-summary">{summary}</p> : null}
      {systems ? (
        <div className="tc-sys-grid">
          {Object.entries(systems).map(([k, v]) => {
            const hasAttn = Array.isArray(v?.attention) && v.attention.length > 0;
            return (
              <div key={k} className={`tc-sys-tile${hasAttn ? ' attn' : ''}`}>
                <div className="tc-sys-tile-head">
                  <span className={`tc-pip${hasAttn ? ' warn' : ''}`} />
                  <span>{k}</span>
                </div>
                <p>{String(v?.summary || '—')}</p>
              </div>
            );
          })}
        </div>
      ) : null}
      {budget && Object.keys(budget).length ? (
        <div className="tc-stats-row">
          {budget.week_spent ? <span className="tc-stat"><span>Spent</span><b>{String(budget.week_spent)} / {String(budget.week_budget || '—')}</b></span> : null}
          {budget.week_left ? <span className="tc-stat"><span>Left</span><b>{String(budget.week_left)}</b></span> : null}
          {budget.this_cycle_may_commit ? <span className="tc-stat"><span>Cycle cap</span><b>{String(budget.this_cycle_may_commit)}</b></span> : null}
          {budget.purser ? <span className="tc-stat"><span>Purser</span><b>{String(budget.purser)}</b></span> : null}
        </div>
      ) : null}
      {charter && Object.keys(charter).length ? (
        <div className="tc-stats-row">
          <span className="tc-stat"><span>Signed</span><b>{String(charter.signed ?? 0)} / {String(charter.params ?? 0)}</b></span>
          <span className="tc-stat"><span>Ready</span><b>{String(charter.ready ?? 0)}</b></span>
          <span className="tc-stat"><span>Waiting</span><b>{String(charter.waiting ?? 0)}</b></span>
        </div>
      ) : null}
      {eta && !eta.error ? (
        <div className="tc-stats-row">
          <span className="tc-stat"><span>Queue ETA</span><b>{String(eta.finishes || '—')} ({String(eta.hours_left ?? 0)}h)</b></span>
          {eta.note ? <span className="tc-stat"><span>Timing</span><b>{String(eta.note)}</b></span> : null}
        </div>
      ) : null}
      {next.length ? (
        <table className="tc-queue">
          <thead>
            <tr><th>#</th><th>Voyage / Job</th><th>Lane</th><th>Starts</th><th>Goal</th></tr>
          </thead>
          <tbody>
            {next.slice(0, 6).map((row, idx) => (
              <tr key={idx}>
                <td className="num">{String(row.position ?? idx + 1)}</td>
                <td><b>{String(row.name || '—')}</b></td>
                <td>{String(row.lane || '—')}</td>
                <td className="num">{String(row.starts_in || '—')}</td>
                <td>{clip(row.goal || '—', 58)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {toolHealth ? (
        <div className="tc-stats-row">
          <span className="tc-stat"><span>Tool calls</span><b>{String(toolHealth.calls ?? 0)}</b></span>
          <span className="tc-stat"><span>Success</span><b>{toolHealth.ok_rate != null ? `${Math.round(Number(toolHealth.ok_rate) * 100)}%` : '—'}</b></span>
          <span className="tc-stat"><span>Median</span><b>{toolHealth.median_ms != null ? `${toolHealth.median_ms} ms` : '—'}</b></span>
        </div>
      ) : null}
      {attn.length ? (
        <ul className="tc-attn-list">
          {attn.slice(0, 5).map((a, i) => <li key={i}>{a}</li>)}
        </ul>
      ) : null}
      {name === 'system.operations.expedition' && Array.isArray(res.phases) ? (
        <div className="tc-stats-row">
          {(res.phases as { phase?: string; state?: string }[]).map((p, i) => (
            <span key={i} className="tc-stat">
              <span>{p.phase}</span>
              <b>{p.state}</b>
            </span>
          ))}
        </div>
      ) : null}
    </>
  );
}

export function SearchBody({ res }: { res: Record<string, unknown> }) {
  const items = Array.isArray(res.items) ? (res.items as Record<string, unknown>[]) : [];
  return (
    <div className="tc-hits">
      {items.slice(0, 6).map((it, i) => {
        const url = String(it.url || '');
        let host = String(it.source || '');
        if (!host && url) {
          try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { /* ignore */ }
        }
        return (
          <div key={i} className="tc-hit">
            <div className="tc-hit-head">
              {url ? <a href={safeHref(url)} target="_blank" rel="noopener noreferrer">{String(it.title || url)}</a> : <b>{String(it.title || 'Result')}</b>}
              <span className="tc-hit-meta">{[host, it.published ? String(it.published).slice(0, 10) : ''].filter(Boolean).join(' · ')}</span>
            </div>
            {it.snippet ? <p>{clip(it.snippet, 190)}</p> : null}
          </div>
        );
      })}
      {!items.length ? <p className="tc-summary">No web hits returned for this query.</p> : null}
    </div>
  );
}

export function MemoryBody({ name, res }: { name: string; res: Record<string, unknown> }) {
  const [undone, setUndone] = useState<'none' | 'busy' | 'done' | 'err'>('none');
  const [undoMsg, setUndoMsg] = useState('');
  const stored = (res.memory || res.stored || (res.id ? res : null)) as { id?: number; kind?: string; text?: string; about?: string } | null;
  const forgot = (res.forgot || null) as { id?: number; kind?: string; text?: string } | null;
  const matches = Array.isArray(res.matches) ? (res.matches as { id?: number; kind?: string; text?: string; about?: string }[]) : [];

  const runUndo = async (id: number, action: 'forget' | 'restore') => {
    setUndone('busy');
    try {
      const r = await fetch('/api/memory/undo', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id, action }),
      });
      const d = await r.json();
      if (!r.ok || d.error) {
        setUndone('err');
        setUndoMsg(String(d.error || `HTTP ${r.status}`));
      } else {
        setUndone('done');
        setUndoMsg(action === 'forget' ? 'Forgotten' : 'Restored');
      }
    } catch (e) {
      setUndone('err');
      setUndoMsg(String((e as Error)?.message || e));
    }
  };

  if (name === 'memory.write' && stored?.text) {
    return (
      <div className="tc-mem-card">
        <div>
          <div className="tc-mem-kind">{stored.kind || 'preference'}{res.duplicate ? ' · already remembered' : ''}</div>
          <div className="tc-mem-text">“{stored.text}”</div>
        </div>
        {stored.id != null ? (
          <button type="button" className="tc-btn" disabled={undone === 'busy' || undone === 'done'} onClick={() => void runUndo(stored.id!, 'forget')}>
            {undone === 'done' ? undoMsg : undone === 'busy' ? '…' : 'Undo'}
          </button>
        ) : null}
      </div>
    );
  }
  if (name === 'memory.forget' && forgot?.text) {
    return (
      <div className="tc-mem-card">
        <div>
          <div className="tc-mem-kind">retired · {forgot.kind || 'memory'}</div>
          <div className="tc-mem-text" style={{ textDecoration: undone === 'done' ? 'none' : 'line-through', opacity: undone === 'done' ? 1 : 0.72 }}>“{forgot.text}”</div>
        </div>
        {forgot.id != null ? (
          <button type="button" className="tc-btn" disabled={undone === 'busy' || undone === 'done'} onClick={() => void runUndo(forgot.id!, 'restore')}>
            {undone === 'done' ? undoMsg : undone === 'busy' ? '…' : 'Restore'}
          </button>
        ) : null}
      </div>
    );
  }
  if (matches.length) {
    return (
      <div className="tc-passages">
        {matches.map((m, i) => (
          <div key={m.id ?? i} className="tc-passage">
            <b>{m.kind || 'memory'}{m.about ? ` · ${m.about}` : ''}</b>
            <span>{m.text}</span>
          </div>
        ))}
      </div>
    );
  }
  return <p className="tc-summary">{undoMsg || 'No matching memories found.'}</p>;
}

export function DroneBody({ res }: { res: Record<string, unknown> }) {
  const steps = Array.isArray(res.steps) ? (res.steps as { n?: number; action?: string; thought?: string; ok?: boolean }[]) : [];
  const shots = Array.isArray(res.screenshots) ? (res.screenshots as string[]) : [];
  return (
    <>
      {res.answer || res.summary ? <p className="tc-summary">{String(res.answer || res.summary)}</p> : null}
      <div className="tc-stats-row">
        {res.id ? <span className="tc-stat"><span>Run</span><b>{String(res.id)}</b></span> : null}
        {res.state || res.status ? <span className="tc-stat"><span>State</span><b>{String(res.state || res.status)}</b></span> : null}
        {res.pilot ? <span className="tc-stat"><span>Pilot</span><b>{String(res.pilot)}</b></span> : null}
      </div>
      {steps.length ? (
        <div className="tc-steps">
          {steps.slice(-5).map((s, i) => (
            <div key={i} className="tc-step">
              <span className="tc-step-n">#{s.n ?? i + 1}</span>
              <span><b>{s.action || 'step'}</b>{s.thought ? ` — ${clip(s.thought, 90)}` : ''}</span>
            </div>
          ))}
        </div>
      ) : null}
      {shots.length ? (
        <div className="tc-shots">
          {shots.slice(-4).map((src, i) => <img key={i} src={src} alt={`Browser drone step ${i + 1}`} loading="lazy" />)}
        </div>
      ) : null}
    </>
  );
}

function BrowserDomReadBody({ res }: { res: Record<string, unknown> }) {
  const cards = Array.isArray(res.cards) ? (res.cards as { id: string; title?: string; hidden?: boolean; highlighted?: boolean }[]) : [];
  return (
    <div className="tc-stats-row">
      {cards.length ? cards.map((card, i) => (
        <span key={card.id} className="tc-stat">
          <span>#{i + 1} · {card.id}{card.hidden ? ' (hidden)' : card.highlighted ? ' ★' : ''}</span>
          <b>{card.title || card.id}</b>
        </span>
      )) : <p className="tc-summary">{String(res.summary || 'No movable cards on this page.')}</p>}
    </div>
  );
}

function BrowserDomWriteBody({ res }: { res: Record<string, unknown> }) {
  const arr = (res.arrangement || {}) as { order?: string[]; hidden?: string[]; highlight?: string | null };
  const order = Array.isArray(arr.order) ? arr.order : [];
  const hidden = Array.isArray(arr.hidden) ? arr.hidden : [];
  return (
    <div className="tc-mem-row">
      <div className="tc-mem-chip">
        <span className="tc-mem-kind">dom</span>
        <span className="tc-mem-text">
          {order.length ? order.join(' → ') : String(res.summary || 'Updated page cards')}
          {hidden.length ? ` · hidden: ${hidden.join(', ')}` : ''}
          {arr.highlight ? ` · ★ ${arr.highlight}` : ''}
        </span>
      </div>
      {!res.reset ? (
        <button type="button" className="tc-btn" onClick={() => resetArrangement()}>
          Reset layout
        </button>
      ) : null}
    </div>
  );
}

function BrowserLookupBody({ res }: { res: Record<string, unknown> }) {
  const hits = Array.isArray(res.hits) ? (res.hits as { title?: string; text?: string }[]) : [];
  if (hits.length) {
    return (
      <div className="tc-passages">
        {hits.map((h, i) => (
          <div key={i} className="tc-passage">
            <b>[{i + 1}] {h.title}</b>
            <span>{h.text}</span>
          </div>
        ))}
      </div>
    );
  }
  return <p className="tc-summary">{String(res.summary || res.text || 'No passages found.')}</p>;
}

function BrowserReadPageBody({ res }: { res: Record<string, unknown> }) {
  return (
    <div className="tc-passage">
      <b>{String(res.title || 'Current page')}{res.find ? ` · “${String(res.find)}”` : ''}</b>
      <span>{clip(res.text || res.summary || '', 420)}</span>
    </div>
  );
}

export interface PrivateToolCardProps {
  name: string;
  ns: string;
  res: Record<string, unknown>;
  bad: boolean;
  game?: DrakeGameConfig;
  onOpenGame?: (g: DrakeGameConfig) => void;
  onAsk?: (q: string) => void;
}

export default function PrivateToolCards({
  name,
  ns,
  res,
  bad,
  game,
  onOpenGame,
  onAsk,
}: PrivateToolCardProps) {
  if (game) {
    return (
      <Suspense fallback={<p className="note">opening the game…</p>}>
        <DrakeGameCard game={game} onOpen={onOpenGame} />
      </Suspense>
    );
  }
  if (name === 'internet.search' && !bad) return <SearchBody res={res} />;
  if (name === 'system.intelligence.board') return <LeaderboardBody res={res} onAsk={onAsk} />;
  if (ns === 'system' && !bad) return <SystemBody name={name} res={res} />;
  if (ns === 'memory' && !bad) return <MemoryBody name={name} res={res} />;
  if (name === 'browser.browse' || name === 'browser.status') return <DroneBody res={res} />;
  if (name === 'browser.dom.read' && !bad) return <BrowserDomReadBody res={res} />;
  if (name === 'browser.dom.write' && !bad) return <BrowserDomWriteBody res={res} />;
  if (name === 'browser.lookup' && !bad) return <BrowserLookupBody res={res} />;
  if (name === 'browser.read_page' && !bad) return <BrowserReadPageBody res={res} />;
  if (ns === 'comms' && !bad) {
    return <p className="tc-summary">{String(res.reply || res.summary || res.text || 'Call updated.')}</p>;
  }
  return null;
}
