/**
 * Modular Tool Cards for the Chat Console.
 *
 * Public Ned Kelly receipt cards (`NothingUpCards`, `ArxivCard`, `JsEvalCard`, `browser.time`)
 * render synchronously with zero Suspense flash. Private operator & game renderers live in
 * `PrivateToolCards.tsx` and are lazily loaded only when a private/game tool call is rendered,
 * keeping `DrakeGameFrame` and operator UI completely out of the public `ChatConsoleInner` bundle.
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import { loadPrefs } from '@/lib/mcp/store';
import type { DrakeGameConfig } from '@/lib/drakeEngine';
import { safeHref } from '@/lib/format';
import { NothingUpCompareBody, NothingUpFlagshipBody, NothingUpSearchBody } from './chat/cards/NothingUpCards';
import { ArxivPaperBody } from './chat/cards/ArxivCard';
import { JsEvalBody } from './chat/cards/JsEvalCard';
import '@/styles/tool-cards.css';

const PrivateToolCards = lazy(() => import('./chat/cards/PrivateToolCards'));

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

// ---- Main ToolCard component -------------------------------------------------------------------------

const PRIVATE_TOOL_NAMES = new Set([
  'internet.search',
  'system.intelligence.board',
  'browser.browse',
  'browser.status',
  'browser.dom.read',
  'browser.dom.write',
  'browser.lookup',
  'browser.read_page',
]);

function isPrivateCard(name: string, ns: string, bad: boolean, game?: DrakeGameConfig): boolean {
  if (game) return true;
  if (name === 'system.intelligence.board' || name === 'browser.browse' || name === 'browser.status') return true;
  if (bad) return false;
  return PRIVATE_TOOL_NAMES.has(name) || ns === 'system' || ns === 'memory' || ns === 'comms';
}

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
    if (!game) {
      if (c.name === 'nothingup.compare_models' && !bad) return <NothingUpCompareBody res={res} />;
      if (c.name === 'nothingup.search_models' && !bad) return <NothingUpSearchBody res={res} onAsk={onAsk} />;
      if (c.name === 'nothingup.flagship_info' && !bad) return <NothingUpFlagshipBody res={res} />;
      if ((c.name === 'arxiv.search_papers' || c.name === 'arxiv.get_paper') && !bad) return <ArxivPaperBody name={c.name} res={res} onAsk={onAsk} />;
      if (c.name === 'js.eval' || c.name === 'browser.js') return <JsEvalBody args={c.arguments} res={res} bad={bad} />;
      if (c.name === 'browser.time' && !bad) {
        return (
          <div className="tc-clock">
            <span>◷</span>
            <b>{String(res.weekday ? `${res.weekday}, ` : '')}{String(res.local || res.text || '')}</b>
          </div>
        );
      }
    }
    if (isPrivateCard(c.name, ns, bad, game)) {
      return (
        <Suspense fallback={head ? <p className="tc-summary">{head}</p> : <p className="note">loading…</p>}>
          <PrivateToolCards
            name={c.name}
            ns={ns}
            res={res}
            bad={bad}
            game={game}
            onOpenGame={onOpenGame}
            onAsk={onAsk}
          />
        </Suspense>
      );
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
