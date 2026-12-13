/**
 * The Cabinet (left panel of the Chat Console): Memory, LMS, and Tools panels (25 November 2026).
 *
 * Turns the left third of the bottom drawer from a bare chat list into a 4-tab persistent agent cockpit:
 *   - Chats  (rendered by ChatConsole: threads, folders, archive, questions, kept pages)
 *   - Memory (MemoryCabinet: always-in-context core + recalled history, inline add, forget/restore)
 *   - LMS    (LmsCabinet: Edith Cowan's 5-part / 15-objective curriculum overlaid with live s4.lms_* state,
 *             1-click "Practise in chat →" and quick progress logging)
 *   - Tools  (ToolsCabinet: all 24 active tools across the 5 namespaces, safety tiers, live call_receipt
 *             telemetry, recent errors, and 1-click "Try in chat →" prompts)
 */

import { useEffect, useMemo, useState } from 'react';
import { COURSE, PARTS } from '@/data/curriculum';
import { namespaceOf, toolSay } from './ToolCard';
import { Select } from '@/components/ui/select';
import { Tip } from '@/components/ui/tooltip';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible';

// ---- Shared types ------------------------------------------------------------------------------------

export interface MemoryRow {
  id: number;
  kind: 'identity' | 'preference' | 'history' | string;
  text: string;
  about?: string | null;
  active: boolean;
  source?: string | null;
  created_at?: string | null;
}

interface LmsProgress {
  objective_key: string;
  status: string;
  evidence_count: number;
  last_outcome?: string | null;
  next_review?: string | null;
  part?: number | null;
  title?: string | null;
}

interface LmsSubmission {
  id: number;
  project_id: string;
  status: string;
  artifact?: string | null;
  updated_at?: string | null;
}

interface LmsData {
  available: boolean;
  course?: string;
  progress: LmsProgress[];
  next: LmsProgress[];
  events: { id: number; objective_key?: string | null; kind: string; outcome?: string | null; note?: string | null; created_at?: string | null }[];
  submissions: LmsSubmission[];
  note?: string;
}

interface ToolCatalogSchema {
  type: 'function';
  function: { name: string; description: string; parameters?: Record<string, unknown> };
}

interface ToolHealthRow {
  name: string;
  calls: number;
  ok: number;
  errors: number;
  dropped: number;
  median_ms: number | null;
  ok_rate: number;
}

interface ToolHealthData {
  total: number;
  ok: number;
  errors: number;
  unparsed: number;
  dropped_calls: number;
  ok_rate: number | null;
  median_ms: number | null;
  misses_flagged: number;
  by_tool: ToolHealthRow[];
  recent_errors: { call_id?: string; at?: string; name: string; model: string; error: string }[];
}

export interface CabinetCounts {
  memories: number | null;
  lmsDue: number | null;
  tools: number | null;
}

const EXAMPLE_ASK: Record<string, string> = {
  'internet.news': 'What happened in the news over the last 8 hours?',
  'internet.search': 'Search the web for the latest news on Thinking Machines Inkling 2 and pin a live check.',
  'browser.js': 'Use JavaScript to compute 37 * 41 + 1901 and check the current time in Australia/Brisbane.',
  'browser.lookup': 'Look up "Liberty Machine" in the local library.',
  'browser.renvois': 'How are Denis Diderot and Voltaire connected in the renvois graph?',
  'browser.freshness': 'Check the freshness cutoff dates for our Library shelves.',
  'browser.read_page': 'Read the page I am looking at and summarise it in two sentences.',
  'browser.dom.read': 'List the movable cards on the page I am looking at.',
  'browser.dom.write': 'Reverse the order of the cards on this page and highlight the first one.',
  'browser.browse': 'Browse https://example.org and tell me the page title.',
  'browser.status': 'Check the status of the latest browser drone run.',
  'browser.dom.panel': 'Check if this page looks out of date and pin a short live check beside it.',
  'game.rts': 'Open Sea Dogs mission 3 of Drake’s World on hard mode beside the chat.',
  'game.rock_giant': 'Launch Rumble the Rock Giant on quarry-02 (normal).',
  'game.inky': 'Open Inky / Harbour at harbour-01 in puzzle mode.',
  'memory.write': 'Remember in my preferences slot that I prefer concise, evidence-first answers.',
  'memory.read': 'What do you remember in my preferences and lms.gaps slots?',
  'memory.forget': 'List my active memories so I can decide if any should be retired.',
  'system.liberty': 'Give me a full Liberty Machine status reading across S1 to S5.',
  'system.operations.read': 'What is currently running in S1 Operations?',
  'system.coordination.read': 'What are the next 5 jobs in the S2 queue and when does it finish?',
  'system.control.read': 'What is the S3 budget status and any open proposals?',
  'system.audit.read': 'What did the latest S3* audit find, including tool health?',
  'system.intelligence.read': 'How are GPU hires and the judge looking in S4 Intelligence?',
  'system.intelligence.board': 'What is Qwen3.5-0.8B’s score on the leaderboard?',
  'system.policy.read': 'Walk me through the active S5 policies, compute charter terms, and open proposals.',
  'comms.call': 'Start a quick local test phone call to test the voice drone.',
  'comms.say': 'Say hello on the active test phone call.',
  'comms.hangup': 'Hang up the active test phone call.',
};

const NS_ORDER = ['system', 'internet', 'browser', 'game', 'memory', 'comms'] as const;
const NS_LABELS: Record<string, string> = {
  system: 'System · Liberty Machine (S1–S5)',
  internet: 'Internet · News & Live Search',
  browser: 'Browser · JS, Library, Renvois, Freshness & Page',
  game: 'Game · Drake’s World, Rock Giant & Inky',
  memory: 'Memory · Identity, Preferences, Projects & LMS',
  comms: 'Comms · Local Phone Drone',
};

// ---- 1. Memory Cabinet -------------------------------------------------------------------------------

export function MemoryCabinet({
  onCount,
}: {
  onCount?: (n: number) => void;
}) {
  const [rows, setRows] = useState<MemoryRow[]>([]);
  const [showRetired, setShowRetired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [draft, setDraft] = useState('');
  const [about, setAbout] = useState('');
  const [kind, setKind] = useState<'identity' | 'preference' | 'history'>('preference');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = async (inc = showRetired) => {
    setLoading(true);
    setErr('');
    try {
      const r = await fetch(`/api/memory/list?retired=${inc ? '1' : '0'}`);
      if (r.status === 401) {
        setErr('Log in at /login to read and edit your harness memory.');
        setRows([]);
        return;
      }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      const list = (d.memories || []) as MemoryRow[];
      setRows(list);
      onCount?.(Number(d.active_count ?? list.filter((m) => m.active).length));
    } catch (e) {
      setErr(String((e as Error)?.message || e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(showRetired); }, [showRetired]);

  const add = async () => {
    const text = draft.trim();
    if (!text || saving) return;
    setSaving(true);
    setErr('');
    try {
      const r = await fetch('/api/memory/write', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ what: text, about: about.trim() || undefined, kind }),
      });
      const d = await r.json();
      if (!r.ok || d.error) setErr(String(d.error || `HTTP ${r.status}`));
      else {
        setDraft('');
        setAbout('');
        await load(showRetired);
      }
    } catch (e) {
      setErr(String((e as Error)?.message || e));
    } finally {
      setSaving(false);
    }
  };

  const toggleRow = async (m: MemoryRow) => {
    setBusyId(m.id);
    try {
      const r = await fetch('/api/memory/undo', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: m.id, action: m.active ? 'forget' : 'restore' }),
      });
      if (r.ok) await load(showRetired);
    } finally {
      setBusyId(null);
    }
  };

  const active = rows.filter((r) => r.active);
  const core = active.filter((r) => r.kind === 'identity' || r.kind === 'preference');
  const history = active.filter((r) => r.kind === 'history');
  const retired = rows.filter((r) => !r.active);

  return (
    <div className="cab-pane">
      <form className="cab-form" onSubmit={(e) => { e.preventDefault(); void add(); }}>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void add(); } }}
          placeholder="Store a fact, preference, or decision the console should always know…"
          rows={2}
          aria-label="New memory"
        />
        <div className="cab-form-row">
          <Select value={kind} onChange={(e) => setKind(e.target.value as 'identity' | 'preference' | 'history')} aria-label="Memory kind">
            <option value="preference">preference (core)</option>
            <option value="identity">identity (core)</option>
            <option value="history">history (on demand)</option>
          </Select>
          <input value={about} onChange={(e) => setAbout(e.target.value)} placeholder="topic (optional)" aria-label="Memory topic" />
          <button type="submit" className="tc-btn primary" disabled={!draft.trim() || saving}>{saving ? '…' : 'Remember'}</button>
        </div>
      </form>

      <div className="cab-bar">
        <span className="cab-dim">
          {loading ? 'Reading memory…' : `${core.length} core (always injected) · ${history.length} history`}
        </span>
        <label className="cab-check">
          <input type="checkbox" checked={showRetired} onChange={(e) => setShowRetired(e.target.checked)} />
          <span>retired</span>
        </label>
        <button type="button" className="tc-btn" onClick={() => void load(showRetired)} disabled={loading}>↻</button>
      </div>

      {err ? <p className="cab-err">{err}</p> : null}

      <div className="cab-sec">
        <div className="cab-sec-head"><b>✦ Core memory</b><span>injected every turn</span></div>
        {core.length === 0 && !loading ? (
          <p className="cab-empty">No core memories yet. Add a preference above or tell the model “remember that…”.</p>
        ) : core.map((m) => (
          <div key={m.id} className="cab-item cab-mem-core">
            <div className="cab-item-main">
              <div className="cab-item-meta">
                <span className="tc-badge">{m.kind}</span>
                {m.about ? <span className="cab-tag">{m.about}</span> : null}
                <span>#{m.id}</span>
              </div>
              <div className="cab-item-text">{m.text}</div>
            </div>
            <button type="button" className="tc-btn" disabled={busyId === m.id} onClick={() => void toggleRow(m)} title="Soft-retire this memory">
              {busyId === m.id ? '…' : 'Forget'}
            </button>
          </div>
        ))}
      </div>

      {history.length ? (
        <div className="cab-sec">
          <div className="cab-sec-head"><b>History</b><span>recalled when relevant</span></div>
          {history.map((m) => (
            <div key={m.id} className="cab-item">
              <div className="cab-item-main">
                <div className="cab-item-meta">
                  <span className="tc-badge">history</span>
                  {m.about ? <span className="cab-tag">{m.about}</span> : null}
                </div>
                <div className="cab-item-text">{m.text}</div>
              </div>
              <button type="button" className="tc-btn" disabled={busyId === m.id} onClick={() => void toggleRow(m)}>Forget</button>
            </div>
          ))}
        </div>
      ) : null}

      {showRetired && retired.length ? (
        <div className="cab-sec">
          <div className="cab-sec-head"><b>Retired</b><span>soft-deleted, restorable</span></div>
          {retired.map((m) => (
            <div key={m.id} className="cab-item cab-retired">
              <div className="cab-item-main">
                <div className="cab-item-meta"><span className="tc-badge">{m.kind}</span><span>#{m.id}</span></div>
                <div className="cab-item-text">{m.text}</div>
              </div>
              <button type="button" className="tc-btn" disabled={busyId === m.id} onClick={() => void toggleRow(m)}>Restore</button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// ---- 2. LMS Cabinet (Edith Cowan Progress Record) ----------------------------------------------------

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  secure: { label: 'secure', cls: 'ok' },
  practising: { label: 'practising', cls: 'warn' },
  needs_review: { label: 'review due', cls: 'bad' },
  introduced: { label: 'introduced', cls: '' },
  not_started: { label: 'not started', cls: '' },
};

export function LmsCabinet({
  onPractise,
  onCount,
}: {
  onPractise: (prompt: string) => void;
  onCount?: (due: number) => void;
}) {
  const [data, setData] = useState<LmsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [openPart, setOpenPart] = useState<number>(1);
  const [busyKey, setBusyKey] = useState('');

  const load = async () => {
    setLoading(true);
    setErr('');
    try {
      const r = await fetch('/api/lms/read?events=20');
      if (r.status === 401) {
        setErr('Log in at /login to sync your LMS record (the 15-objective curriculum map is shown below).');
        setData({ available: false, progress: [], next: [], events: [], submissions: [] });
        return;
      }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = (await r.json()) as LmsData;
      setData(d);
      onCount?.((d.next || []).length);
    } catch (e) {
      setErr(String((e as Error)?.message || e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const byKey = useMemo(() => {
    const m = new Map<string, LmsProgress>();
    for (const p of data?.progress || []) m.set(p.objective_key, p);
    return m;
  }, [data]);

  const totalObj = PARTS.reduce((n, p) => n + p.objectives.length, 0);
  const secureCount = (data?.progress || []).filter((p) => p.status === 'secure').length;
  const activeCount = (data?.progress || []).filter((p) => p.status === 'practising' || p.status === 'needs_review').length;

  const logPractice = async (objectiveKey: string, outcome: 'partly' | 'met') => {
    setBusyKey(objectiveKey);
    try {
      const r = await fetch('/api/lms/note', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          objective_key: objectiveKey,
          kind: outcome === 'met' ? 'check' : 'practice',
          outcome,
          note: outcome === 'met' ? 'Marked secure from Console LMS Cabinet' : 'Practised from Console LMS Cabinet',
        }),
      });
      if (r.ok) await load();
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="cab-pane">
      <div className="cab-kpi-strip">
        <div className="tc-health-kpi"><span>Course</span><b>Edith Cowan</b></div>
        <div className="tc-health-kpi"><span>Secure</span><b>{secureCount} / {totalObj}</b></div>
        <div className="tc-health-kpi"><span>In practice</span><b>{activeCount}</b></div>
      </div>

      <div className="cab-bar">
        <span className="cab-dim">{COURSE.title} · 5 parts, {totalObj} objectives</span>
        <a className="tc-btn" href="/new-here/training">Open Training ↗</a>
        <button type="button" className="tc-btn" onClick={() => void load()} disabled={loading}>↻</button>
      </div>

      {err ? <p className="cab-err">{err}</p> : null}
      {data?.note ? <p className="cab-note">{data.note}</p> : null}

      {data?.next?.length ? (
        <div className="cab-sec">
          <div className="cab-sec-head"><b>Up next for review</b><span>{data.next.length} queued</span></div>
          {data.next.map((item) => {
            const st = STATUS_LABEL[item.status] || { label: item.status, cls: '' };
            return (
              <div key={item.objective_key} className="cab-item">
                <div className="cab-item-main">
                  <div className="cab-item-meta">
                    <span className={`tc-badge ${st.cls}`}>{st.label}</span>
                    <span>{item.objective_key}</span>
                    {item.next_review ? <span>review {String(item.next_review).slice(0, 10)}</span> : null}
                  </div>
                  <div className="cab-item-text">{item.title || item.objective_key}</div>
                </div>
                <button
                  type="button"
                  className="tc-btn primary"
                  onClick={() => onPractise(`Tutor me on Edith Cowan objective ${item.objective_key}: "${item.title || item.objective_key}". Quiz me with one concrete question first and check my reasoning.`)}
                >
                  Practise →
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      <div className="cab-sec">
        <div className="cab-sec-head"><b>Curriculum map</b><span>click a part to practise</span></div>
        {PARTS.map((part) => {
          const isOpen = openPart === part.n;
          const partSecure = part.objectives.filter((o) => byKey.get(o.key)?.status === 'secure').length;
          return (
            <Collapsible key={part.n} render={<div className="cab-group" />} open={isOpen} onOpenChange={(o) => setOpenPart(o ? part.n : 0)}>
              <CollapsibleTrigger className="cab-group-head">
                <span className="tc-chev" style={{ transform: isOpen ? 'rotate(90deg)' : undefined }}>▸</span>
                <b>Part {part.numeral} · {part.title}</b>
                <span className="cab-count">{partSecure}/{part.objectives.length}</span>
              </CollapsibleTrigger>
                <CollapsiblePanel className="cab-group-body">
                  {part.objectives.map((obj) => {
                    const p = byKey.get(obj.key);
                    const st = STATUS_LABEL[p?.status || 'not_started'] || STATUS_LABEL.not_started;
                    return (
                      <div key={obj.key} className="cab-item">
                        <div className="cab-item-main">
                          <div className="cab-item-meta">
                            <span className={`tc-badge ${st.cls}`}>{st.label}</span>
                            <span>{obj.key}</span>
                            {p?.evidence_count ? <span>{p.evidence_count} evidence</span> : null}
                          </div>
                          <div className="cab-item-text">{obj.title}</div>
                        </div>
                        <div className="cab-item-acts">
                          <Tip label="Open a tutoring session for this objective in the chat console"><button
                            type="button"
                            className="tc-btn primary"
                            onClick={() => onPractise(`Tutor me on Edith Cowan Part ${part.numeral} (${obj.key}): "${obj.title}". Use the local library if helpful, and start with one sharp question.`)}
                          >
                            Practise
                          </button></Tip>
                          {data?.available ? (
                            <button
                              type="button"
                              className="tc-btn"
                              disabled={busyKey === obj.key}
                              onClick={() => void logPractice(obj.key, p?.status === 'practising' ? 'met' : 'partly')}
                              title={p?.status === 'practising' ? 'Mark checked & secure' : 'Log a practice step'}
                            >
                              {busyKey === obj.key ? '…' : p?.status === 'practising' ? 'Check ✓' : '+ Log'}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                  <div className="cab-proj">
                    <span>Project: <b>{part.project.title}</b></span>
                    <span className={`tc-badge ${part.project.open ? 'ok' : ''}`}>{part.project.open ? 'open' : 'brief'}</span>
                  </div>
                </CollapsiblePanel>
            </Collapsible>
          );
        })}
      </div>

      {data?.submissions?.length ? (
        <div className="cab-sec">
          <div className="cab-sec-head"><b>Submissions</b><span>{data.submissions.length}</span></div>
          {data.submissions.slice(0, 5).map((s) => (
            <div key={s.id} className="cab-item">
              <div className="cab-item-main">
                <div className="cab-item-meta"><span className="tc-badge">{s.status}</span><span>{s.project_id}</span></div>
                {s.artifact ? <div className="cab-item-text">{s.artifact.slice(0, 120)}</div> : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// ---- 3. Tools & Receipts Cabinet ---------------------------------------------------------------------

export function ToolsCabinet({
  onTry,
  onCount,
}: {
  onTry: (prompt: string) => void;
  onCount?: (n: number) => void;
}) {
  const [schemas, setSchemas] = useState<ToolCatalogSchema[]>([]);
  const [tiers, setTiers] = useState<Record<string, string>>({});
  const [health, setHealth] = useState<ToolHealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [filter, setFilter] = useState('');
  const [openNs, setOpenNs] = useState<string>('system');

  const load = async () => {
    setLoading(true);
    setErr('');
    try {
      const [sRes, hRes] = await Promise.all([
        fetch('/api/tools/schemas'),
        fetch('/api/tools/health?limit=500'),
      ]);
      if (sRes.status === 401) {
        setErr('Log in at /login to inspect the live 24-tool catalog and sealed receipts.');
        return;
      }
      if (sRes.ok) {
        const sd = await sRes.json();
        const list = (sd.schemas || []) as ToolCatalogSchema[];
        setSchemas(list);
        setTiers(sd.tiers || {});
        onCount?.(list.length);
      }
      if (hRes.ok) setHealth(await hRes.json());
    } catch (e) {
      setErr(String((e as Error)?.message || e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const healthByTool = useMemo(() => {
    const m = new Map<string, ToolHealthRow>();
    for (const r of health?.by_tool || []) m.set(r.name, r);
    return m;
  }, [health]);

  const q = filter.trim().toLowerCase();
  const grouped = useMemo(() => {
    return NS_ORDER.map((ns) => ({
      ns,
      label: NS_LABELS[ns] || ns,
      items: schemas.filter((s) => {
        if (namespaceOf(s.function.name) !== ns) return false;
        if (!q) return true;
        return `${s.function.name} ${s.function.description} ${toolSay(s.function.name)}`.toLowerCase().includes(q);
      }),
    })).filter((g) => g.items.length > 0);
  }, [schemas, q]);

  return (
    <div className="cab-pane">
      <div className="cab-kpi-strip">
        <div className="tc-health-kpi"><span>Active tools</span><b>{schemas.length || '—'}</b></div>
        <div className="tc-health-kpi"><span>Success</span><b>{health?.ok_rate != null ? `${Math.round(health.ok_rate * 100)}%` : '—'}</b></div>
        <div className="tc-health-kpi"><span>Calls · Median</span><b>{health ? `${health.total} · ${health.median_ms != null ? `${Math.round(health.median_ms)}ms` : '—'}` : '—'}</b></div>
      </div>

      <div className="cab-bar">
        <input
          type="search"
          className="cab-search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="filter 6 namespaces, tools…"
          aria-label="Filter tools"
        />
        <button type="button" className="tc-btn" onClick={() => void load()} disabled={loading}>↻</button>
      </div>

      {err ? <p className="cab-err">{err}</p> : null}

      {grouped.map((g) => {
        const isOpen = !!q || openNs === g.ns;
        return (
          <Collapsible key={g.ns} render={<div className={`cab-group tc-ns-${g.ns}`} />} open={isOpen} onOpenChange={(o) => setOpenNs(o || q ? g.ns : '')}>
            <CollapsibleTrigger className="cab-group-head">
              <span className="tc-chev" style={{ transform: isOpen ? 'rotate(90deg)' : undefined }}>▸</span>
              <b>{g.label}</b>
              <span className="cab-count">{g.items.length}</span>
            </CollapsibleTrigger>
              <CollapsiblePanel className="cab-group-body">
                {g.items.map((s) => {
                  const name = s.function.name;
                  const tier = tiers[name] || 'read_only';
                  const st = healthByTool.get(name);
                  const ask = EXAMPLE_ASK[name] || `Use ${name} to check this.`;
                  return (
                    <div key={name} className="cab-item">
                      <div className="cab-item-main">
                        <div className="cab-item-meta">
                          <code className="cab-tool-name">{name}</code>
                          <span className={`tc-badge ${tier === 'acting' ? 'warn' : tier === 'reversible' ? '' : 'ok'}`}>{tier}</span>
                          {st ? (
                            <span className="cab-stat-pill">
                              {st.ok}/{st.calls} ok{st.median_ms != null ? ` · ${Math.round(st.median_ms)}ms` : ''}
                            </span>
                          ) : null}
                        </div>
                        <div className="cab-item-text">{s.function.description.split(/(?<=[.:])\s/)[0]}</div>
                      </div>
                      <Tip label={`Try ${name} in the chat console`}><button type="button" className="tc-btn" onClick={() => onTry(ask)}>
                        Try →
                      </button></Tip>
                    </div>
                  );
                })}
              </CollapsiblePanel>
          </Collapsible>
        );
      })}

      {health?.recent_errors?.length ? (
        <div className="cab-sec">
          <div className="cab-sec-head"><b>Recent sealed errors</b><span>{health.misses_flagged} misses flagged</span></div>
          {health.recent_errors.slice(0, 5).map((e, i) => (
            <div key={e.call_id || i} className="cab-item cab-err-item">
              <div className="cab-item-main">
                <div className="cab-item-meta">
                  <code>{e.name}</code>
                  <span>{e.model}</span>
                </div>
                <div className="cab-item-text">{e.error}</div>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
