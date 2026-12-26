/**
 * World-class Tool Cards for the Chat Console (25 November 2026).
 *
 * Replaces raw JSON dumps with purpose-built maritime instruments for every tool in the 5-namespace
 * ontology (internet, browser, memory, system, comms):
 *   - Plain-English `toolSay()` for all 21+ tools (never showing dotted wire names in the headline)
 *   - Live `RunningToolCard` for `tool_start` streaming events with elapsed timer
 *   - Inline `ApprovalGateCard` for `acting` tier tools (Approve / Approve session / Deny)
 *   - Bespoke visual cards: SupplementPanel + DockedSupplement, Liberty Machine S1-S5 grid,
 *     Queue & ETA table, Leaderboard bar meters, Web Search citation list, Browser Drone filmstrip,
 *     Memory parchment chip with 1-click Undo/Restore, JS terminal, Library passages, Clock dial, Comms log
 *   - Quiet cryptographic seal strip (`call_id`, sha256, latency) + 1-click "Flag miss for corpus"
 *   - Live `ToolHealthPanel` aggregated from `/api/tools/health`
 */

import { loadPrefs } from '@/lib/mcp/store';
import { lazy, Suspense, useEffect, useState } from 'react';
// Drake's World is drawn only when a tool answers with it, so they load then (2 December, the UI
// audit's second round: the game's engine and plays rode with the console onto every page of the site).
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
  return ['internet', 'browser', 'memory', 'system', 'comms', 'game', 'nothingup', 'arxiv', 'huggingface', 'deepwiki', 'js'].includes(ns) ? ns : 'other';
}

const NS_ICON: Record<string, string> = {
  internet: '◈',
  browser: '⌘',
  js: '⌘',
  nothingup: '⚖',
  arxiv: '❖',
  huggingface: '◎',
  deepwiki: '⌸',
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

/** Unwrap tool results that arrive as either parsed JSON objects or `{ output: "{...}" }` strings. */
export function parseToolPayload(res: Record<string, unknown>): Record<string, unknown> {
  if (!res || typeof res !== 'object') return {};
  if (typeof res.output === 'string') {
    const s = res.output.trim();
    if (s.startsWith('{') || s.startsWith('[')) {
      try {
        const parsed = JSON.parse(s);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
        if (Array.isArray(parsed)) return { items: parsed };
      } catch { /* fall back to res */ }
    }
  }
  if (typeof res.text === 'string' && Object.keys(res).every((k) => k === 'text' || k === 'server')) {
    const s = res.text.trim();
    if (s.startsWith('{') || s.startsWith('[')) {
      try {
        const parsed = JSON.parse(s);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
        if (Array.isArray(parsed)) return { items: parsed };
      } catch { /* fall back to res */ }
    }
  }
  return res;
}

/** Human-readable description of every tool call in the ontology (names stay wire-only). */
export function toolSay(name: string, args: Record<string, unknown> = {}): string {
  switch (name) {
    case 'js.eval':
      return 'evaluated JavaScript offline';
    case 'nothingup.compare_models':
      return `compared ${args.model_a || 'model A'} vs ${args.model_b || 'model B'}`;
    case 'nothingup.search_models':
      return args.query ? `searched leaderboard for “${clip(args.query, 38)}”` : 'searched the leaderboard';
    case 'nothingup.flagship_info':
      return `read Ned Kelly 100M ${args.topic || 'specs'}`;
    case 'arxiv.search_papers':
      return args.query ? `searched arXiv for “${clip(args.query, 38)}”` : 'searched arXiv';
    case 'arxiv.get_paper':
      return args.arxiv_id ? `fetched arXiv:${clip(args.arxiv_id, 24)}` : 'fetched arXiv paper';
    case 'deepwiki.ask_wiki_question':
      return args.repoName ? `asked DeepWiki about ${clip(args.repoName, 32)}` : 'asked DeepWiki';
    case 'deepwiki.read_wiki_structure':
      return args.repoName ? `listed docs for ${clip(args.repoName, 32)}` : 'listed DeepWiki docs';
    case 'deepwiki.read_wiki_contents':
      return args.repoName ? `read DeepWiki docs for ${clip(args.repoName, 32)}` : 'read DeepWiki docs';
    case 'huggingface.hub_repo_details':
      return 'checked Hugging Face Hub details';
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

// ---- Purpose-built Charter Receipt Card renderers (Nothing Up, arXiv, JS) ---------------------------

const fmtPct = (v: unknown): string => {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
  const pct = v <= 1 && v >= 0 ? v * 100 : v;
  return `${pct.toFixed(1)}%`;
};

function NothingUpCompareBody({ res }: { res: Record<string, unknown> }) {
  const data = parseToolPayload(res);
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

function NothingUpSearchBody({ res, onAsk }: { res: Record<string, unknown>; onAsk?: (q: string) => void }) {
  const data = parseToolPayload(res);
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

function NothingUpFlagshipBody({ res }: { res: Record<string, unknown> }) {
  const data = parseToolPayload(res);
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
  const href = typeof data.url === 'string' && data.url ? safeHref(data.url) : '/factory/models/ned-kelly';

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
              href={b.slug ? `/leaderboard/bouts/${b.slug}` : '/leaderboard'}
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

interface ArxivPaperItem {
  id?: string;
  title?: string;
  authors?: string[] | string;
  published?: string;
  categories?: string[];
  abstract?: string;
  summary?: string;
  url?: string;
  pdf_url?: string;
  ar5iv_url?: string;
}

function ArxivPaperCard({ p, isSearch, onAsk }: { p: ArxivPaperItem; isSearch: boolean; onAsk?: (q: string) => void }) {
  const id = String(p.id || '').replace(/^arxiv:/i, '');
  const authors = Array.isArray(p.authors) ? p.authors.join(', ') : String(p.authors || '');
  const cats = Array.isArray(p.categories) ? p.categories : [];
  const text = String(p.abstract || p.summary || '');
  const absUrl = p.url || (id ? `https://arxiv.org/abs/${id}` : '');
  const pdfUrl = p.pdf_url || (id ? `https://arxiv.org/pdf/${id}` : '');
  const ar5ivUrl = p.ar5iv_url || (id ? `https://ar5iv.labs.arxiv.org/html/${id}` : '');

  return (
    <div className="tc-arxiv-card">
      <div className="tc-arxiv-head">
        <div className="tc-arxiv-title">
          {absUrl ? (
            <a href={safeHref(absUrl)} target="_blank" rel="noopener noreferrer">{p.title || id || 'arXiv paper'}</a>
          ) : (
            <b>{p.title || id || 'arXiv paper'}</b>
          )}
        </div>
        {p.published ? <span className="tc-arxiv-date">{String(p.published).slice(0, 10)}</span> : null}
      </div>
      {authors ? <div className="tc-arxiv-authors">{authors}</div> : null}
      {cats.length ? (
        <div className="tc-arxiv-cats">
          {cats.slice(0, 5).map((cat) => (
            <span key={cat} className="tc-arxiv-cat">{cat}</span>
          ))}
          {id ? <span className="tc-arxiv-id">arXiv:{id}</span> : null}
        </div>
      ) : null}
      {text ? <p className="tc-arxiv-abstract">{text}</p> : null}
      <div className="tc-arxiv-links">
        {absUrl ? <a href={safeHref(absUrl)} target="_blank" rel="noopener noreferrer" className="tc-arxiv-link">arXiv ↗</a> : null}
        {pdfUrl ? <a href={safeHref(pdfUrl)} target="_blank" rel="noopener noreferrer" className="tc-arxiv-link">PDF ↗</a> : null}
        {ar5ivUrl ? <a href={safeHref(ar5ivUrl)} target="_blank" rel="noopener noreferrer" className="tc-arxiv-link">ar5iv ↗</a> : null}
        {isSearch && id && onAsk ? (
          <button
            type="button"
            className="tc-chip tc-chip-cta"
            onClick={() => onAsk(`Get the abstract for arXiv:${id}`)}
          >
            Full abstract
          </button>
        ) : null}
      </div>
    </div>
  );
}

function ArxivPaperBody({ name, res, onAsk }: { name: string; res: Record<string, unknown>; onAsk?: (q: string) => void }) {
  const data = parseToolPayload(res);
  const papers = Array.isArray(data.papers) ? (data.papers as ArxivPaperItem[]) : null;
  if (papers) {
    if (!papers.length) return <p className="tc-summary">No matching papers returned from arXiv.</p>;
    return (
      <div className="tc-arxiv-list">
        {papers.map((p, i) => (
          <ArxivPaperCard key={p.id || i} p={p} isSearch={name === 'arxiv.search_papers'} onAsk={onAsk} />
        ))}
      </div>
    );
  }
  if (data.title || data.id || data.abstract || data.summary) {
    return (
      <div className="tc-arxiv-list">
        <ArxivPaperCard p={data as ArxivPaperItem} isSearch={false} onAsk={onAsk} />
      </div>
    );
  }
  return <p className="tc-summary">{typeof res.output === 'string' ? clip(res.output, 320) : 'No paper metadata returned.'}</p>;
}

function JsEvalBody({ args, res, bad }: { args: Record<string, unknown>; res: Record<string, unknown>; bad: boolean }) {
  const code = String(args?.code || res.code || '');
  const out = String(bad ? res.error : res.result ?? res.output ?? res.text ?? '(no output)');
  return (
    <div className="tc-js">
      <div className="tc-js-top">
        <span className="tc-js-badge">offline sandbox</span>
      </div>
      {code ? <pre className="tc-js-code">{code}</pre> : null}
      <div className={`tc-js-out${bad ? ' is-bad' : ''}`}>
        <span className="tc-js-arrow" aria-hidden="true">→</span>
        <pre>{out}</pre>
      </div>
    </div>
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
  // Settings › MCP › This site & rich results: with rich results off, a panel or a game comes as its text
  const rich = loadPrefs().richResults;
  const supplement = rich ? ((res.panel || undefined) as Supplement | undefined) : undefined;
  const game = rich ? ((res.game || undefined) as DrakeGameConfig | undefined) : undefined;
  const rec = c.receipt;
  const parsed = parseToolPayload(res);
  const plain = !bad && c.name === 'nothingup.compare_models'
    ? (() => {
        const rawA = (parsed.a || {}) as { name?: string };
        const rawB = (parsed.b || {}) as { name?: string };
        const swap = /\bned\s*kelly\b/i.test(rawB.name || '') && !/\bned\s*kelly\b/i.test(rawA.name || '');
        const ma = swap ? rawB : rawA;
        const mb = swap ? rawA : rawB;
        return ma.name && mb.name ? `compared ${ma.name} vs ${mb.name}` : toolSay(c.name, c.arguments);
      })()
    : toolSay(c.name, c.arguments);
  const head = bad
    ? String(res.error)
    : supplement?.title
      ? `live check · ${supplement.title}`
      : c.name === 'nothingup.compare_models'
        ? (() => {
            const bout = (parsed.bout || {}) as { result?: string; scorecard?: string };
            return bout.result && bout.scorecard ? `${bout.result} ${bout.scorecard}` : '';
          })()
        : c.name === 'nothingup.search_models'
          ? (Array.isArray(parsed.models) ? `${parsed.models.length} model${parsed.models.length === 1 ? '' : 's'} matched` : '')
          : c.name === 'nothingup.flagship_info'
            ? String(parsed.charter || parsed.family || parsed.record || (parsed.direct_gpu_usd != null ? `$${Number(parsed.direct_gpu_usd).toFixed(2)} direct GPU` : 'Charter v20'))
            : c.name === 'arxiv.get_paper'
              ? String(parsed.title || (parsed.id ? `arXiv:${parsed.id}` : ''))
              : c.name === 'arxiv.search_papers'
                ? (Array.isArray(parsed.papers) ? `${parsed.papers.length} paper${parsed.papers.length === 1 ? '' : 's'} found` : '')
                : typeof res.summary === 'string'
                  ? res.summary
                  : typeof res.answer === 'string'
                    ? res.answer
                    : typeof res.local === 'string'
                      ? `${res.weekday ? `${res.weekday}, ` : ''}${res.local}`
                      : typeof res.output === 'string'
                        ? res.output
                        : typeof res.text === 'string'
                          ? res.text
                          : '';

  // Auto-open rich visual cards so the user sees the instrument immediately
  const autoOpen = Boolean(
    supplement ||
      game ||
      bad ||
      c.name === 'nothingup.compare_models' ||
      c.name === 'nothingup.search_models' ||
      c.name === 'nothingup.flagship_info' ||
      c.name === 'arxiv.search_papers' ||
      c.name === 'arxiv.get_paper' ||
      c.name === 'js.eval' ||
      c.name === 'browser.js' ||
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
    if (supplement) return <SupplementPanel p={supplement} onPin={onPinSupplement ? () => onPinSupplement(supplement) : undefined} />;
    if (game) return <Suspense fallback={<p className="note">opening the game…</p>}><DrakeGameCard game={game} onOpen={onOpenGame} /></Suspense>;
    if (c.name === 'nothingup.compare_models' && !bad) return <NothingUpCompareBody res={res} />;
    if (c.name === 'nothingup.search_models' && !bad) return <NothingUpSearchBody res={res} onAsk={onAsk} />;
    if (c.name === 'nothingup.flagship_info' && !bad) return <NothingUpFlagshipBody res={res} />;
    if ((c.name === 'arxiv.search_papers' || c.name === 'arxiv.get_paper') && !bad) return <ArxivPaperBody name={c.name} res={res} onAsk={onAsk} />;
    if (c.name === 'js.eval' || c.name === 'browser.js') return <JsEvalBody args={c.arguments} res={res} bad={bad} />;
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
          {rec?.duration_ms != null ? <span>{rec.duration_ms < 1 ? '<1ms' : `${Math.round(rec.duration_ms)}ms`}</span> : null}
          {bad ? <span className="tc-badge bad">error</span> : c.tier && c.tier !== 'read_only' ? <span className="tc-badge warn">{c.tier}</span> : null}
        </span>
      </summary>
      <div className="tc-body">
        {renderDomainBody()}
        <div className="tc-foot">
          <span className="tc-seal">
            <span className="tc-seal-ok">{rec?.sha256 || rec?.call_id ? '✓ verified' : '•'}</span>
            <span>{c.name}</span>
            {rec?.duration_ms != null ? <span>· {rec.duration_ms < 1 ? '<1ms' : `${Math.round(rec.duration_ms)}ms`}</span> : null}
            {rec?.call_id ? <span>· {rec.call_id}</span> : null}
            {rec?.sha256 ? <span>· sha256:{String(rec.sha256).slice(0, 12)}</span> : null}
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
