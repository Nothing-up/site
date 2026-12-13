/**
 * World-class Tool Cards for the Chat Console (25 November 2026).
 *
 * Replaces raw JSON dumps with purpose-built maritime instruments for every tool in the 5-namespace
 * ontology (internet, browser, memory, system, comms):
 *   - Plain-English `toolSay()` for all 21+ tools (never showing dotted wire names in the headline)
 *   - Live `RunningToolCard` for `tool_start` streaming events with elapsed timer
 *   - Inline `ApprovalGateCard` for `acting` tier tools (Approve / Approve session / Deny)
 *   - Bespoke visual cards: BroadsideCard, SupplementPanel + DockedSupplement, Liberty Machine S1-S5 grid,
 *     Queue & ETA table, Leaderboard bar meters, Web Search citation list, Browser Drone filmstrip,
 *     Memory parchment chip with 1-click Undo/Restore, JS terminal, Library passages, Clock dial, Comms log
 *   - Quiet cryptographic seal strip (`call_id`, sha256, latency) + 1-click "Flag miss for corpus"
 *   - Live `ToolHealthPanel` aggregated from `/api/tools/health`
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import type { NedKellyApp } from './Broadside';
// The Broadside and Drake's World are drawn only when a tool answers with them, so they load then (2 December, the UI
// audit's second round: the game's engine and plays rode with the console onto every page of the site).
const BroadsideCard = lazy(() => import('./Broadside').then((m) => ({ default: m.BroadsideCard })));
const DrakeGameCard = lazy(() => import('./DrakeGameFrame').then((m) => ({ default: m.DrakeGameCard })));
import type { DrakeGameConfig } from '@/lib/drakeEngine';
import { safeHref } from '@/lib/format';
import { resetArrangement } from '@/lib/pageCards';
import '@/styles/tool-cards.css';

export interface Receipt {
  call_id?: string;
  at?: string;
  executor?: string;
  sha256?: string;
  schema_sha256?: string;
  source_sha256?: string;
  result_sha256?: string;
  duration_ms?: number;
  ran?: boolean;
  kept?: boolean;
  dropped?: string[];
}

export interface ToolCall {
  round: number;
  name: string;
  arguments: Record<string, unknown>;
  result: Record<string, unknown>;
  receipt?: Receipt;
  tier?: string;
}

export interface RunningTool {
  round: number;
  index: number;
  name: string;
  arguments: Record<string, unknown>;
  tier?: string;
  startedAt: number;
}

export interface Supplement {
  title?: string;
  body?: string;
  sources?: { url?: string; title?: string }[];
}

export function namespaceOf(name: string): string {
  const ns = (name || '').split('.')[0];
  return ['internet', 'browser', 'memory', 'system', 'comms', 'game'].includes(ns) ? ns : 'other';
}

const NS_ICON: Record<string, string> = {
  internet: '◈',
  browser: '⌘',
  game: '⚔',
  memory: '✦',
  system: '⎈',
  comms: '☏',
  other: '⚙',
};

const clip = (v: unknown, n = 48): string => {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim();
  return s.length <= n ? s : `${s.slice(0, n - 1)}…`;
};

/** Human-readable description of every tool call in the five namespaces (ontology contract:
 *  "Names are the wire name only; the terminal renders human words"). */
export function toolSay(name: string, args: Record<string, unknown> = {}): string {
  switch (name) {
    case 'internet.news':
      return args.hours ? `read the news · last ${args.hours}h` : args.question ? `read the news for “${clip(args.question, 38)}”` : 'read the news';
    case 'internet.search':
      return args.query ? `searched the web for “${clip(args.query, 42)}”` : 'searched the web';
    case 'browser.time':
      return 'checked the clock';
    case 'browser.js':
      return String(args.code ?? '').includes('page.') ? 'arranged the cards on the page' : 'ran a short script';
    case 'browser.lookup':
      return args.query ? `looked up “${clip(args.query, 40)}” in the library` : 'searched the library';
    case 'browser.renvois':
      return args.connect_to
        ? `traced renvois between “${clip(args.entity, 24)}” and “${clip(args.connect_to, 24)}”`
        : args.entity
          ? `looked up renvois for “${clip(args.entity, 38)}”`
          : 'consulted the renvois graph';
    case 'browser.freshness':
      return args.source ? `checked freshness stamp for “${clip(args.source, 36)}”` : 'checked Library freshness stamps';
    case 'browser.read_page':
      return args.find ? `searched this page for “${clip(args.find, 38)}”` : 'read this page';
    case 'browser.dom.read':
      return 'inspected movable cards on this page';
    case 'browser.dom.write':
      return args.reset ? 'reset the page card layout' : 'rearranged cards on this page';
    case 'browser.browse':
      return args.goal ? `flew the browser drone: “${clip(args.goal, 40)}”` : 'flew the browser drone';
    case 'browser.status':
      return args.id ? `checked browser drone run ${clip(args.id, 18)}` : 'checked browser drone status';
    case 'browser.dom.panel':
      return args.title ? `pinned live check: ${clip(args.title, 40)}` : 'pinned a live check beside the page';
    case 'browser.game':
    case 'game.rts':
      return args.mission
        ? `launched Drake’s World · ${clip(args.mission, 24)}`
        : args.title
          ? `launched game: ${clip(args.title, 40)}`
          : 'launched Drake’s World RTS';
    case 'game.rock_giant':
      return args.level ? `launched Rumble the Rock Giant · ${clip(args.level, 24)}` : 'launched Rumble the Rock Giant';
    case 'game.inky':
      return args.harbour ? `launched Inky / Harbour · ${clip(args.harbour, 24)}` : 'launched Inky / Harbour';
    case 'memory.write':
      return args.what ? `remembered “${clip(args.what, 44)}”` : 'stored a memory';
    case 'memory.read':
      return args.what || args.about ? `recalled memories about “${clip(args.what || args.about, 38)}”` : 'recalled your memories';
    case 'memory.forget':
      return args.id != null ? `retired memory #${args.id}` : args.what ? `retired memory “${clip(args.what, 38)}”` : 'retired a memory';
    case 'system.liberty':
      return 'read the Liberty Machine (S1–S5)';
    case 'system.operations.read':
      return 'checked S1 Operations · fleet & GPUs';
    case 'system.operations.expedition':
      return args.find ? `checked expedition · ${clip(args.find, 32)}` : 'checked Nothing Up v0.1 expedition';
    case 'system.coordination.read':
      return args.find ? `located “${clip(args.find, 34)}” in the queue` : 'checked S2 Coordination · queue & ETA';
    case 'system.control.read':
      return 'checked S3 Control · gate & budget';
    case 'system.audit.read':
      return 'checked S3* Audit · findings & tool health';
    case 'system.intelligence.read':
      return 'checked S4 Intelligence · hires & judge';
    case 'system.intelligence.board':
      return args.model ? `checked leaderboard for ${clip(args.model, 34)}` : 'checked the leaderboard';
    case 'system.policy.read':
      return 'checked S5 Policy · active rules & terms';
    case 'comms.call':
      return args.goal ? `opened test call: “${clip(args.goal, 38)}”` : 'opened a local test call';
    case 'comms.say':
      return args.text ? `spoke on call: “${clip(args.text, 40)}”` : 'spoke on test call';
    case 'comms.hangup':
      return 'ended the local test call';
    default:
      return name || 'ran a tool';
  }
}

// ---- Live running pill (tool_start) ------------------------------------------------------------------

export function RunningToolCard({ item }: { item: RunningTool }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setElapsed((Date.now() - item.startedAt) / 1000), 100);
    return () => window.clearInterval(id);
  }, [item.startedAt]);
  const ns = namespaceOf(item.name);
  return (
    <div className={`tc-live tc-ns-${ns}`} role="status" aria-live="polite">
      <span className="tc-pulse" aria-hidden="true" />
      <span className="tc-title">{toolSay(item.name, item.arguments)}…</span>
      {item.tier && item.tier !== 'read_only' ? <span className="tc-badge warn">{item.tier}</span> : null}
      <span className="tc-timer">{elapsed.toFixed(1)}s</span>
    </div>
  );
}

// ---- Inline Approval Gate Card (acting tier) ---------------------------------------------------------

export function ApprovalGateCard({
  item,
  onApprove,
  onApproveSession,
  onDeny,
}: {
  item: RunningTool;
  onApprove: () => void;
  onApproveSession: () => void;
  onDeny: () => void;
}) {
  return (
    <div className="tc-gate" role="alertdialog" aria-label="Approve acting tool">
      <div className="tc-gate-head">
        <span>⚠</span>
        <span>Approve action: {toolSay(item.name, item.arguments)}</span>
        <span className="tc-badge warn">acting</span>
      </div>
      {Object.keys(item.arguments || {}).length ? (
        <pre className="tc-gate-args">{JSON.stringify(item.arguments, null, 2)}</pre>
      ) : null}
      <div className="tc-gate-acts">
        <button type="button" className="tc-btn primary" onClick={onApprove}>Approve &amp; run</button>
        <button type="button" className="tc-btn" onClick={onApproveSession}>Trust acting tools this session</button>
        <button type="button" className="tc-btn danger" onClick={onDeny}>Deny</button>
      </div>
    </div>
  );
}

// ---- Supplement Panel (inline + docked beside page) --------------------------------------------------

export function SupplementPanel({ p, onPin }: { p: Supplement; onPin?: () => void }) {
  const sources = (p.sources || []).filter((s) => /^https?:\/\//i.test(String(s?.url || '')));
  return (
    <div className="consolesupplement">
      <div className="consolesupplementhead">
        <span className="consolesupplementbadge">live · unvetted</span>
        <b>{p.title || 'Live check'}</b>
        {onPin ? (
          <button type="button" className="tc-btn" style={{ marginInlineStart: 'auto' }} onClick={onPin}>
            Pin beside page
          </button>
        ) : null}
      </div>
      {p.body ? <p className="consolesupplementbody">{p.body}</p> : null}
      {sources.length ? (
        <ul className="consolesupplementsources">
          {sources.map((s, i) => (
            <li key={`${s.url}-${i}`}>
              <a href={safeHref(s.url)} target="_blank" rel="noopener noreferrer">{s.title || s.url}</a>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="consolesupplementnote">Not the record: the page and the committed data are unchanged.</div>
    </div>
  );
}

export function DockedSupplement({ p, onClose }: { p: Supplement; onClose: () => void }) {
  const sources = (p.sources || []).filter((s) => /^https?:\/\//i.test(String(s?.url || '')));
  return (
    <aside className="tc-dock" aria-label="Live supplement beside page">
      <div className="tc-dock-head">
        <span className="consolesupplementbadge">live · unvetted</span>
        <span className="tc-dock-title" title={p.title || 'Live check'}>{p.title || 'Live check'}</span>
        <button type="button" className="tc-btn" onClick={onClose} aria-label="Dismiss live supplement">×</button>
      </div>
      <div className="tc-dock-body">
        {p.body ? <p>{p.body}</p> : null}
        {sources.length ? (
          <ul className="consolesupplementsources">
            {sources.map((s, i) => (
              <li key={`${s.url}-${i}`}>
                <a href={safeHref(s.url)} target="_blank" rel="noopener noreferrer">{s.title || s.url}</a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="tc-dock-foot">Live check docked beside the page · committed record is unchanged.</div>
    </aside>
  );
}

// ---- Purpose-built domain renderers ------------------------------------------------------------------

function parsePct(s: unknown): number | null {
  const m = String(s || '').match(/(\d+(?:\.\d+)?)\s*%/);
  return m ? Math.max(0, Math.min(100, Number(m[1]))) : null;
}

function LeaderboardBody({ res, onAsk }: { res: Record<string, unknown>; onAsk?: (q: string) => void }) {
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

function SystemBody({ name, res }: { name: string; res: Record<string, unknown> }) {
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

function SearchBody({ res }: { res: Record<string, unknown> }) {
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

function MemoryBody({ name, res }: { name: string; res: Record<string, unknown> }) {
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

function DroneBody({ res }: { res: Record<string, unknown> }) {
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

// ---- Main ToolCard component -------------------------------------------------------------------------

export function ToolCard({
  c,
  question,
  modelName,
  onPinSupplement,
  onOpenGame,
  onAsk,
}: {
  c: ToolCall;
  question?: string;
  modelName?: string;
  onPinSupplement?: (p: Supplement) => void;
  onOpenGame?: (g: DrakeGameConfig) => void;
  onAsk?: (q: string) => void;
}) {
  const [showRaw, setShowRaw] = useState(false);
  const [flagged, setFlagged] = useState<'idle' | 'busy' | 'done'>('idle');

  const res = c.result || {};
  const bad = 'error' in res;
  const ns = namespaceOf(c.name);
  const app = res.mcp_app as NedKellyApp | undefined;
  const supplement = (res.panel || undefined) as Supplement | undefined;
  const game = (res.game || undefined) as DrakeGameConfig | undefined;
  const rec = c.receipt;
  const plain = toolSay(c.name, c.arguments);

  const head = bad
    ? String(res.error)
    : supplement?.title
      ? `live check · ${supplement.title}`
      : typeof res.summary === 'string'
        ? res.summary
        : typeof res.answer === 'string'
          ? res.answer
          : typeof res.local === 'string'
            ? `${res.weekday ? `${res.weekday}, ` : ''}${res.local}`
            : typeof res.output === 'string'
              ? res.output
              : '';

  // Auto-open rich visual cards so the user sees the instrument immediately
  const autoOpen = Boolean(
    app ||
      supplement ||
      game ||
      bad ||
      c.name === 'internet.search' ||
      c.name === 'browser.dom.write' ||
      c.name === 'memory.write' ||
      c.name === 'memory.forget' ||
      c.name === 'system.intelligence.board' ||
      c.name === 'system.liberty' ||
      c.name === 'system.coordination.read',
  );

  const flagMiss = async () => {
    setFlagged('busy');
    try {
      await fetch('/api/tools/miss', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          call_id: rec?.call_id || '',
          model: modelName || '',
          question: question || '',
          name: c.name,
          arguments: c.arguments,
          error: bad ? String(res.error) : 'flagged by user',
        }),
      });
      setFlagged('done');
    } catch {
      setFlagged('idle');
    }
  };

  const renderDomainBody = () => {
    if (app) return <Suspense fallback={<p className="note">opening the Broadside…</p>}><BroadsideCard app={app} /></Suspense>;
    if (supplement) return <SupplementPanel p={supplement} onPin={onPinSupplement ? () => onPinSupplement(supplement) : undefined} />;
    if (game) return <Suspense fallback={<p className="note">opening the game…</p>}><DrakeGameCard game={game} onOpen={onOpenGame} /></Suspense>;
    if (c.name === 'internet.search' && !bad) return <SearchBody res={res} />;
    if (c.name === 'system.intelligence.board') return <LeaderboardBody res={res} onAsk={onAsk} />;
    if (ns === 'system' && !bad) return <SystemBody name={c.name} res={res} />;
    if (ns === 'memory' && !bad) return <MemoryBody name={c.name} res={res} />;
    if (c.name === 'browser.browse' || c.name === 'browser.status') return <DroneBody res={res} />;
    if (c.name === 'browser.dom.read' && !bad) {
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
    if (c.name === 'browser.dom.write' && !bad) {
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
    if (c.name === 'browser.time' && !bad) {
      return (
        <div className="tc-clock">
          <span>◷</span>
          <b>{String(res.weekday ? `${res.weekday}, ` : '')}{String(res.local || res.text || '')}</b>
        </div>
      );
    }
    if (c.name === 'browser.js') {
      const code = String(c.arguments?.code || res.code || '');
      return (
        <div className="tc-code-grid">
          {code ? <pre className="tc-code">{code}</pre> : null}
          <pre className="tc-out">{String(bad ? res.error : res.output ?? res.text ?? '(no output)')}</pre>
        </div>
      );
    }
    if (c.name === 'browser.lookup' && !bad) {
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
    if (c.name === 'browser.read_page' && !bad) {
      return (
        <div className="tc-passage">
          <b>{String(res.title || 'Current page')}{res.find ? ` · “${String(res.find)}”` : ''}</b>
          <span>{clip(res.text || res.summary || '', 420)}</span>
        </div>
      );
    }
    if (ns === 'comms' && !bad) {
      return <p className="tc-summary">{String(res.reply || res.summary || res.text || 'Call updated.')}</p>;
    }
    if (bad) {
      const closest = Array.isArray(res.closest) ? (res.closest as string[]) : [];
      return (
        <>
          <p className="tc-summary" style={{ color: 'var(--bad)' }}>{String(res.error)}</p>
          {closest.length ? (
            <div className="tc-closest">
              <span>Did you mean:</span>
              {closest.map((x) => <span key={x} className="tc-chip">{x}</span>)}
            </div>
          ) : null}
        </>
      );
    }
    return head ? <p className="tc-summary">{head}</p> : null;
  };

  return (
    <details className={`tc tc-ns-${ns}${bad ? ' tc-bad' : ''}`} open={autoOpen}>
      <summary>
        <span className="tc-chev" aria-hidden="true">▸</span>
        <span className="tc-icon" aria-hidden="true">{NS_ICON[ns]}</span>
        <span className="tc-title">{plain}</span>
        {head ? <span className="tc-sub">{clip(head, 90)}</span> : null}
        <span className="tc-meta-right">
          {rec?.duration_ms != null ? <span>{Math.round(rec.duration_ms)}ms</span> : null}
          {bad ? <span className="tc-badge bad">error</span> : c.tier && c.tier !== 'read_only' ? <span className="tc-badge warn">{c.tier}</span> : null}
        </span>
      </summary>
      <div className="tc-body">
        {renderDomainBody()}
        <div className="tc-foot">
          <span className="tc-seal">
            <span className="tc-seal-ok">{rec?.call_id ? '✓ sealed' : '•'}</span>
            <span>{c.name}</span>
            {rec?.call_id ? <span>· {rec.call_id}</span> : null}
            {rec?.sha256 ? <span>· {String(rec.sha256).slice(0, 10)}</span> : null}
            {rec?.dropped?.length ? <span className="tc-drop-warn">· dropped {rec.dropped.join(', ')}</span> : null}
          </span>
          <span className="tc-foot-actions">
            {bad ? (
              <button type="button" className="tc-btn" disabled={flagged !== 'idle'} onClick={() => void flagMiss()}>
                {flagged === 'done' ? 'Flagged for corpus ✓' : flagged === 'busy' ? '…' : 'Flag miss for corpus'}
              </button>
            ) : null}
            <button type="button" className="tc-btn" onClick={() => setShowRaw((v) => !v)}>
              {showRaw ? 'Hide raw' : 'Inspect'}
            </button>
          </span>
        </div>
        {showRaw ? (
          <pre className="tc-raw">{JSON.stringify({ name: c.name, arguments: c.arguments, result: res, receipt: rec }, null, 2)}</pre>
        ) : null}
      </div>
    </details>
  );
}

// ---- Live Tool Health Telemetry Panel (Settings) -----------------------------------------------------

interface HealthStats {
  total: number;
  ok: number;
  errors: number;
  unparsed: number;
  dropped_calls: number;
  ok_rate: number | null;
  median_ms: number | null;
  misses_flagged: number;
  by_tool: { name: string; calls: number; ok: number; errors: number; dropped: number; median_ms: number | null; ok_rate: number }[];
  by_model: { model: string; calls: number; ok: number; errors: number; unparsed: number; ok_rate: number }[];
}

export function ToolHealthPanel() {
  const [data, setData] = useState<HealthStats | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setBusy(true);
    try {
      const r = await fetch('/api/tools/health?limit=500');
      if (r.ok) setData(await r.json());
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { void load(); }, []);

  if (!data) {
    return <p className="consolesetwhy">{busy ? 'Reading sealed receipts…' : 'Tool health is available when logged into thorp dash.'}</p>;
  }
  return (
    <div className="tc-health">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <b>Sealed call telemetry</b>
        <button type="button" className="tc-btn" onClick={() => void load()} disabled={busy}>{busy ? '…' : 'Refresh'}</button>
      </div>
      <div className="tc-health-grid">
        <div className="tc-health-kpi">
          <span>Success</span>
          <b>{data.ok_rate != null ? `${Math.round(data.ok_rate * 100)}%` : '—'}</b>
        </div>
        <div className="tc-health-kpi">
          <span>Calls · Median</span>
          <b>{data.total} · {data.median_ms != null ? `${Math.round(data.median_ms)}ms` : '—'}</b>
        </div>
        <div className="tc-health-kpi">
          <span>Misses flagged</span>
          <b>{data.misses_flagged}</b>
        </div>
      </div>
      {data.by_tool.length ? (
        <div className="tc-health-rows">
          {data.by_tool.slice(0, 8).map((t) => (
            <div key={t.name} className="tc-health-row">
              <b>{t.name}</b>
              <span>{t.ok}/{t.calls} ok</span>
              <span>{t.median_ms != null ? `${Math.round(t.median_ms)}ms` : '—'}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="consolesetwhy">No sealed tool calls recorded yet.</p>
      )}
    </div>
  );
}
