// Governance's three views (UI.md "Governance"), as typed HTML renderers: the five Liberty Machine bands, S3
// control, and acquisition. The island owns the tab, the open drawers and the events; these are the
// dense read-only tables, kept as pure functions of the payloads so the browser and tests share them.

import { big, esc, fmt, fmtBytes, safeHref, shortModel } from '../../lib/format';
import { alertCls, btnCls, cardCls, emptyCls, pillCls } from '../../lib/ui';

export interface GovSystem {
  key: string;
  name?: string;
  purpose?: string;
  members?: string[];
}

export interface CleaningLibraryStat {
  books: number;
  words_per_break: [number, number];
  inside_paragraph_share: [number, number];
  deterministic?: boolean;
}

export interface CleaningAudit {
  libraries?: Record<string, CleaningLibraryStat>;
  error?: string;
  version?: string;
}

export interface LibraryAuditExample {
  book: string;
  title: string;
  why: string;
}

export interface LibraryAuditRule {
  adopted?: boolean;
  serves?: string;
  breaking: number;
  by_set?: Record<string, number>;
  examples?: LibraryAuditExample[];
}

export interface LibraryAuditTotal {
  source: string;
  set: string;
  books: number;
  bytes: number;
  tokens_est: number;
}

export interface LibraryAuditBody {
  books?: number;
  rules?: Record<string, LibraryAuditRule>;
  duplicates: { groups: number };
  missing_files: { count: number };
  sample: { checked: number; drifted: unknown[]; boilerplate_left: unknown[] };
  cleaning?: CleaningAudit;
  checked_at?: string;
  totals?: LibraryAuditTotal[];
}

export interface LibraryAuditPayload {
  audit?: LibraryAuditBody | null;
  error?: string;
}

export interface S5Policy {
  statement: string;
  adopted?: string;
  enforced?: boolean;
  where?: string;
  category?: string;
  decisions?: { slug: string; title: string }[];
}

export interface PolicyCategory {
  key: string;
  name: string;
  about?: string;
}

export interface BudgetInfo {
  spent: number;
  ceiling: number;
  remaining: number;
  voyage_ceiling: number;
  over?: boolean;
  resets?: string;
  why?: string;
}

export interface RefusalGroup {
  policy: string;
  count: number;
  why: string;
  names: string[];
  command?: string;
}

export interface RefusalsInfo {
  total?: number;
  days?: number;
  groups?: RefusalGroup[];
}

export interface ExceptionEntry {
  policy: string;
  reason: string;
  adopted?: string;
  runs: number;
  patterns?: string[];
  expired?: boolean;
  stale?: boolean;
  expires_at?: string | null;
}

export interface S3PolicyStat {
  enforced?: boolean;
  opt_in?: boolean;
  queued_runs_breaking_it?: number;
  queued_runs_excepted?: number;
  queued_runs_bargained?: number;
  refused_lately?: number;
  gate_bargains?: number;
  exception?: string;
}

export interface GateDecisionEntry {
  how: string;
  policy: string;
  why: string;
}

export interface GateLogEntry {
  at?: string;
  name?: string;
  where?: string;
  verdict: string;
  decisions?: GateDecisionEntry[];
}

export interface BargainEntry {
  why: string;
  voyage: string;
}

export interface S3ExceptionEntry {
  reason: string;
  adopted?: string;
  runs: number;
  patterns?: string[];
}

export interface HelmEntry {
  name?: string;
  kind?: string;
  pid?: number | string;
  since?: string;
  slot?: number | string;
}

export interface QueueEditEntry {
  at?: string;
  by?: string;
  what?: string;
  allowed?: boolean;
}

export interface GovPayload {
  systems?: GovSystem[];
  audit?: {
    policy_categories?: PolicyCategory[];
    budget?: BudgetInfo | null;
    refusals?: RefusalsInfo;
    exceptions_register?: ExceptionEntry[];
    breaking?: Record<string, string[]>;
    S5?: Record<string, S5Policy>;
    S4?: { competitors?: string[]; reference_ladder?: unknown[] };
    S3?: {
      policies?: Record<string, S3PolicyStat>;
      runs_not_finished?: number;
      gate_log?: GateLogEntry[];
      bargains?: Record<string, BargainEntry[]>;
      exceptions?: Record<string, S3ExceptionEntry>;
    };
    'S3*'?: { cleaning?: CleaningAudit };
    S2?: {
      queue_lints?: string[];
      helm?: HelmEntry | null;
      queue_edits?: QueueEditEntry[];
    };
    S1?: {
      queued?: number;
      expeditions?: Record<string, string>;
      voyages?: Record<string, string>;
      acquisition?: {
        books?: number;
        tokens_est?: number;
        taking_in?: { id?: string } | null;
        last_intake?: { started?: string; list?: string } | null;
      };
    };
  };
}

export interface S2AtSeaRow {
  text: string;
  label?: string;
  seat?: number | string | null;
  started?: string;
}

export interface S2Lane {
  lane: string;
  note?: string;
  kind: string;
  seats: number;
  enabled?: boolean;
  queued: number;
  why?: string;
  at_sea?: S2AtSeaRow[];
  out?: { line: string; since?: string } | null;
  next?: { text: string; label?: string } | null;
}

export interface S2OrderItem {
  position: number;
  text: string;
  label?: string;
  lane: string;
  kind: string;
  why?: string;
}

export interface S2Payload {
  coordinator?: { running?: boolean; pid?: number | string; since?: string };
  helm?: { total?: number; out?: HelmEntry[] };
  lanes?: S2Lane[];
  at_sea?: unknown[];
  queue?: { waiting?: number; lines?: number; kinds?: Record<string, number>; order?: S2OrderItem[] };
  lints?: string[];
  edits?: QueueEditEntry[];
  system?: Partial<GovSystem>;
  policy?: { adopted?: string; enforced?: boolean; statement?: string };
}

export interface AcqRule {
  key: string;
  statement: string;
  adopted?: boolean;
  serves?: string;
  policy_adopted?: string;
  when?: string;
}

export interface AcqSource {
  url: string;
  name: string;
  holds: string;
  after_rule: string;
  licence: string;
  access: string;
  wall?: string;
  status: string;
}

export interface AcqIntakeCounts {
  admitted: number;
  known: number;
  refused: number;
  failed: number;
  unresolved: number;
  'would fetch'?: number;
}

export interface AcqIntakeRow {
  id: string;
  dry_run?: boolean;
  list: string;
  started?: string;
  status: string;
  counts: AcqIntakeCounts;
  bytes: number;
}

export interface AcqLogEntry {
  at?: string;
  book_id?: string;
  title?: string;
  intake?: string;
  how?: string;
  verdict: string;
  refused?: string[];
  notes?: string[];
  error?: string;
}

export interface AcqCeiling {
  catalogue?: boolean;
  gutenberg_legal_books?: number;
  fetched_legal_books?: number;
  gutenberg_legal_tokens_est?: [number, number];
  fetched_legal_tokens_est?: number;
  reachable_tokens_est?: Record<string, [number, number]>;
  gutenberg_undated_books?: number;
  gutenberg_after_1955_books?: number;
  gutenberg_unsigned_books?: number;
  plan?: string;
}

export interface AcqPayload {
  systems?: GovSystem[];
  S5?: AcqRule[];
  S4?: {
    ceiling?: AcqCeiling;
    sources?: AcqSource[];
  };
  S3?: {
    enforced?: boolean;
    verdicts?: Record<string, number>;
    refused_by_rule?: Record<string, number>;
    observed_breaking?: Record<string, number>;
  };
  S2?: {
    intake?: { id?: string; list?: string; since?: string } | null;
    helm?: HelmEntry | null;
    request_interval_s?: number;
    caches?: { source: string; files: number; bytes: number }[];
  };
  S1?: {
    summary?: { gathered?: { books: number; sources: number } };
    intakes?: AcqIntakeRow[];
    log?: AcqLogEntry[];
  };
}

const STATES = ['at sea', 'under way', 'awaiting orders', 'paused', 'in port', 'home'];
const STATE_TONE: Record<string, string> = { 'at sea': 'running', 'under way': 'blue', 'in port': '', home: 'good', paused: 'accent', 'awaiting orders': 'bad' };
const STATE_NOTE: Record<string, string> = {
  'at sea': 'a voyage of it is at sea now', 'under way': 'voyages of it are queued', 'in port': 'planned, nothing queued yet', home: 'done',
  paused: 'paused', 'awaiting orders': 'declared running with nothing at sea or queued: stalled, or done and not closed',
};

const cut = (s: unknown, n = 160): string => { const v = String(s ?? ''); return v.length > n ? v.slice(0, n - 1) + '…' : v; };
const when = (at: unknown): string => esc(String(at || '').replace('T', ' ').slice(5, 16));
const statePill = (st: string | null | undefined, declared?: string | null): string => st
  ? `<span class="${pillCls(STATE_TONE[st] ?? '')}${st === 'awaiting orders' ? ' awaiting' : ''}" title="${esc(STATE_NOTE[st] || st)}${declared && declared !== st ? `; declared ${esc(declared)}` : ''}">${esc(st)}</span>`
  : '';
const govBand = (s: Partial<GovSystem>, k: string, live: string): string => `<section class="${cardCls(false, 'panel govband')}" data-sys="${k}"><div class="govhead"><span class="govkey">${k}</span><div><h2>${esc(s.name || '')}</h2><div class="s">${esc(s.purpose || '')}</div></div></div>
    <div class="govchips">${(s.members || []).map((m: string) => `<span class="${pillCls('')} mono govchip">${esc(m)}</span>`).join('')}</div><div class="govlive">${live}</div></section>`;
const enforcedPill = (on: boolean | undefined): string => on ? `<span class="${pillCls('good')}">enforced</span>` : `<span class="${pillCls('accent')}">advisory</span>`;
const verdictPill = (v: string): string => `<span class="${pillCls({ admitted: 'good', passed: 'good', refused: 'bad', failed: 'bad', observed: 'blue', unresolved: 'accent', 'would fetch': 'accent' }[v] || '')}">${esc(v || '–')}</span>`;
const howPill = (h: string): string => `<span class="${pillCls({ refused: 'bad', bargain: 'accent', excepted: 'blue' }[h] || '')}">${esc(h)}</span>`;
const govToggle = (open: Set<string>, k: string, label: string, n: number | null): string => `<button class="${btnCls('ghost')}" data-gov="${esc(k)}">${open.has(k) ? '▾' : '▸'} ${label}${n != null ? ` (${n})` : ''}</button>`;

// the cleaning audit (liberty_machine.clean_audit): per store, line breaks before and after the current cleaning
function cleaningTable(c: CleaningAudit | null | undefined): string {
  if (!c || !c.libraries) return `<div class="${emptyCls()}">${esc((c && c.error) || 'the cleaning audit has not run yet')}</div>`;
  return `<div class="scroll"><table data-nosort><thead><tr><th>library</th><th>books read</th><th title="words per line break, as the source gives it → as Nothing Up reads it">words per line break</th><th title="the share of line breaks that fall inside a paragraph (a single newline between two lines of text), raw → cleaned; lower is better">breaks inside a paragraph</th><th>same text every time</th></tr></thead><tbody>${Object.entries(c.libraries).map(([lib, x]) => `<tr><td class="mono">${esc(lib)}</td><td>${x.books}</td><td>${fmt(x.words_per_break[0], 1)} → <b>${fmt(x.words_per_break[1], 1)}</b></td><td>${(100 * x.inside_paragraph_share[0]).toFixed(0)}% → <b>${(100 * x.inside_paragraph_share[1]).toFixed(0)}%</b></td><td>${x.deterministic ? `<span class="${pillCls('good')}">yes</span>` : `<span class="${pillCls('bad')}">no</span>`}</td></tr>`).join('')}</tbody></table></div>
    <p class="s">Cleaning version <b class="mono">${esc(c.version || '')}</b> (thorp/cleaning.py), applied when a book is read; the source's own text stays the record.</p>`;
}
// the library's audit (acquisition.audit, S3*): every registered book against the intake rules, and the rest
function libraryAudit(au: LibraryAuditPayload | null | undefined, open: Set<string>, withCleaning = false): string {
  if (!au || !au.audit) return `<div class="${emptyCls()}">${au && au.error ? esc(au.error) : 'reading every book in the library against the rules… (a few seconds; kept warm)'}</div>`;
  const a = au.audit, rules = a.rules || {};
  const rows = Object.entries(rules).map(([k, r]) => {
    const isOpen = open.has('lib:' + k);
    return `<tr><td><b>${esc(k)}</b></td><td>${r.adopted ? `<span class="${pillCls('good')}">serves ${esc(r.serves)}</span>` : `<span class="${pillCls('accent')}">proposed</span>`}</td><td class="${r.breaking && r.adopted ? 'warn' : ''}"><b>${r.breaking}</b> ${Object.entries(r.by_set || {}).map(([s, n]) => `<span class="s">${esc(s)} ${n}</span>`).join(' · ')}</td><td>${r.breaking ? govToggle(open, 'lib:' + k, 'the books', null) : ''}</td></tr>`
      + (isOpen ? `<tr><td colspan="4"><div class="govbooks">${(r.examples || []).map((x) => `<div><a href="#" data-book="${esc(x.book)}" class="mono">${esc(x.book)}</a> ${esc(cut(x.title, 70))} <span class="s">${esc(x.why)}</span></div>`).join('')}${r.breaking > (r.examples || []).length ? `<div class="s">and ${r.breaking - (r.examples || []).length} more (python -m thorp.acquisition audit)</div>` : ''}</div></td></tr>` : '');
  }).join('');
  return `<div class="govstats"><div class="govstat"><b>${(a.books || 0).toLocaleString()}</b><span>books in the library</span></div><div class="govstat${a.duplicates.groups ? ' warn' : ' ok'}"><b>${a.duplicates.groups}</b><span>texts registered twice</span></div><div class="govstat${a.missing_files.count ? ' warn' : ' ok'}"><b>${a.missing_files.count}</b><span>registered books with no text on disk</span></div><div class="govstat${a.sample.drifted.length ? ' warn' : ' ok'}"><b>${a.sample.drifted.length}</b><span>of ${a.sample.checked} sampled no longer hash as registered</span></div><div class="govstat${a.sample.boilerplate_left.length ? ' warn' : ' ok'}"><b>${a.sample.boilerplate_left.length}</b><span>of ${a.sample.checked} sampled with a source's boilerplate left</span></div></div>
    <div class="scroll"><table data-nosort><thead><tr><th>rule</th><th></th><th>books in the library breaking it</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    ${withCleaning ? `<h3 class="govsub">Cleaning</h3>${cleaningTable(a.cleaning)}` : ''}
    <p class="s">Checked ${when(a.checked_at)}; recomputed in the background every five minutes.</p>`;
}

// `policyTable: false` leaves out the policy table: S5's page lists the policies itself, under the company's five categories
// (CompanyPolicy.tsx), and this keeps only the exceptions in force, the gate's refusals, and any over-ceiling alert
export function systemsHtml(d: GovPayload, voyageName: Record<string, string>, open: Set<string>, key?: string, opts: { policyTable?: boolean; budgetLine?: boolean; retired?: Set<string> } = {}): string {
  const A = d.audit || {}, sys: Record<string, GovSystem> = Object.fromEntries((d.systems || []).map((x) => [x.key, x]));
  const pol = (A.S3 || {}).policies || {}, stmt = A.S5 || {}, breaking = A.breaking || {};
  const chips = (s: Partial<GovSystem>) => (s.members || []).map((m: string) => `<span class="${pillCls('')} mono govchip">${esc(m)}</span>`).join('');
  const band = (k: string, live: string) => { const s: Partial<GovSystem> = sys[k] || { key: k }; return `<section class="${cardCls(false, 'panel govband')}" data-sys="${k}"><div class="govhead"><span class="govkey">${k}</span><div><h2>${esc(s.name || '')}</h2><div class="s">${esc(s.purpose || '')}</div></div></div>
    <div class="govchips">${chips(s)}</div><div class="govlive">${live}</div></section>`; };
  const enforcedBadge = (on: boolean | undefined) => on ? `<span class="${pillCls('good')}">enforced</span>` : `<span class="${pillCls('accent')}">advisory</span>`;
  // the five categories the policies are read under (15 November): each answers one question a voyage has to answer,
  // and the rows come from s5.policy_categories (the audit's policy_categories), the policies from s5.policies
  const cats = (d.audit || {}).policy_categories || [];
  const stats = ((d.audit || {}).S3 || {}).policies || {};
  const whereBadge = (w: string) => ({ gate: 'at the gate', queue: 'at the queue', site: 'on the site', none: 'no check yet' } as Record<string, string>)[w] || w;
  // the decisions behind each statement (18 November): s5.decisions, a decision may name the policy it backs.
  // A policy with none says so, because an unbacked rule is a gap worth seeing rather than a blank cell.
  const backed = (p: S5Policy) => {
    const decs = p.decisions || [];
    if (!decs.length) return '<div class="s">no decision behind it yet</div>';
    return `<div class="s">behind it: ${decs.map((x) => `<a href="/decisions?slug=${encodeURIComponent(x.slug)}">${esc(cut(x.title.split(' (')[0], 96))}</a>`).join(' · ')}</div>`;
  };
  const row = (k: string, p: S5Policy) => {
    const st = stats[k] || {};
    return `<tr><td><b>${esc(k)}</b></td><td>${esc(p.statement)}${backed(p)}${st.gate_bargains ? `<div class="s">${st.gate_bargains} voyage${st.gate_bargains === 1 ? '' : 's'} opted out in words</div>` : ''}</td><td class="s">${esc(p.adopted || '')}</td><td>${enforcedBadge(p.enforced)}<div class="s">${esc(whereBadge(p.where || 'gate'))}</div></td></tr>`;
  };
  const grouped = cats.length
    ? cats.map((c) => {
      const keys = Object.entries(stmt).filter(([, p]) => (p.category || '') === c.key).map(([k]) => k);
      if (!keys.length) return '';
      return `<tr class="govcat"><th colspan="4">${esc(c.name)} <span class="s">${esc(c.about || '')}</span></th></tr>`
        + keys.map((k) => row(k, stmt[k])).join('');
    }).join('')
      + Object.entries(stmt).filter(([, p]) => !cats.some((c) => c.key === (p.category || ''))).map(([k, p]) => row(k, p)).join('')
    : Object.entries(stmt).map(([k, p]) => row(k, p)).join('');
  // this week's spend against the charter's ceiling (15 November, the S5 audit): the wall said first, not buried
  const bud = (d.audit || {}).budget;
  const money = (n: number) => `$${Number(n || 0).toFixed(2)}`;
  const resets = bud?.resets ? new Date(bud.resets) : null;
  const resetsWord = resets ? resets.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) + ' ' + resets.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  const showBudget = opts.budgetLine !== false || Boolean(bud?.over);
  const budgetLine = bud && showBudget
    ? `<div class="govbudget${bud.over ? ' over' : ''}"><b>${money(bud.spent)}</b> of ${money(bud.ceiling)} this week${bud.over ? ` — <b>over the ceiling: no hired GPU until it resets ${esc(resetsWord)}</b>` : ` · ${money(bud.remaining)} left`}<span class="s"> · a voyage may cost up to ${money(bud.voyage_ceiling)}; the ceiling is S5's charter term <code>weekly_budget</code> (${bud.why ? esc(bud.why) : `resets ${esc(resetsWord)}`})</span></div>`
    : '';
  // the gate's refusals, grouped: a worklist with the line that clears each, rather than a wall of rows
  const rf: RefusalsInfo = (d.audit || {}).refusals || {};
  const refusalRows = (rf.groups || []).map((g) => `<tr><td><b>${esc(g.policy)}</b></td><td class="num">${g.count}</td><td>${esc(cut(g.why, 120))}<div class="s">${esc(g.names.join(', '))}</div></td><td>${g.command ? `<code>${esc(g.command)}</code>` : '<span class="s">no single line: read the names</span>'}</td></tr>`).join('');
  const refusalsBlock = rf.total ? `<div class="mt"><div class="k">The gate's refusals, last ${rf.days} days <span class="s">${rf.total} in all, grouped by policy and reason: the worklist, with the line that clears each group</span></div>
    <div class="scroll"><table data-nosort><thead><tr><th>policy</th><th>refused</th><th>reason, and the first names</th><th>the line that clears it</th></tr></thead><tbody>${refusalRows}</tbody></table></div></div>` : '';
  // the exceptions in force (15 November): an exception that governs no queued run is stale, and one past its expiry governs nothing
  const ex = ((d.audit || {}).exceptions_register || []).filter((e) => !opts.retired?.has(e.policy));
  const exRows = ex.map((e) => `<tr class="${e.expired ? 'none' : e.stale ? 'warn' : ''}"><td><b>${esc(e.policy)}</b></td><td class="s">${esc(cut(e.reason, 120))}</td><td class="s">${esc(e.adopted || '')}</td><td class="num">${e.runs}${e.patterns?.length ? ` + ${e.patterns.length} pattern${e.patterns.length === 1 ? '' : 's'}` : ''}</td><td>${e.expired ? `<span class="${pillCls('bad')}">expired: governs nothing</span>` : e.stale ? `<span class="${pillCls('accent')}">stale: no queued run matches</span>` : `<span class="${pillCls('good')}">in force</span>`}${e.expires_at ? `<div class="s">until ${esc(String(e.expires_at).slice(0, 10))}</div>` : `<div class="s">no expiry</div>`}</td><td><button type="button" class="consolbtn" data-retire="${esc(e.policy)}" title="the policy governs every run again">retire</button></td></tr>`).join('');
  const exceptionsBlock = ex.length ? `<div class="mt"><div class="k">Exceptions in force <span class="s">a policy that does not govern these runs; the gate skips them. A stale one was written for runs that are home, and an expired one governs nothing: retiring either lets the policy hold again</span></div>
    <div class="scroll"><table data-nosort><thead><tr><th>policy</th><th>reason</th><th>adopted</th><th>matches</th><th></th><th></th></tr></thead><tbody>${exRows}</tbody></table></div></div>` : '';
  const policyTable = opts.policyTable !== false;
  const s5 = `${budgetLine}${policyTable ? `<table data-nosort><thead><tr><th>policy</th><th>statement</th><th>adopted</th><th>where</th></tr></thead><tbody>${grouped}</tbody></table>` : ''}
    <p class="s">${policyTable
      ? 'The five categories are s5.policy_categories and each policy is a row of s5.policies. A policy is switched on (enforced) or left advisory by Justin, in s5.policy_switches (<code>thorp s5 switch</code>); not from here. <b>Where</b> says where it holds: at the gate a spec is refused, at the queue a queue edit is, on the site the page reads the choice, and <code>no check yet</code> is a rule still to be given teeth.'
      : 'A policy is switched on (enforced) or left advisory by Justin in <code>s5.policy_switches</code> (<code>thorp s5 switch</code>). Weekly spend and cycle ceilings sit in The envelope below.'}</p>
    ${exceptionsBlock}${refusalsBlock}`;
  const s4a = A.S4 || {};
  const s4 = `<div class="govstats"><a href="/leaderboard" class="govstat"><b>${(s4a.competitors || []).length}</b><span>2–4B competitors</span></a><a href="/leaderboard" class="govstat"><b>${(s4a.reference_ladder || []).length}</b><span>models on the reference ladder</span></a></div>
    <div class="s">${(s4a.competitors || []).map((m: string) => `<a href="/leaderboard/competitor/${encodeURIComponent(m)}">${esc(shortModel(m))}</a>`).join(' · ')}</div>`;
  const order = Object.keys(pol).sort((a, b) => (b === 'stores' ? 1 : 0) - (a === 'stores' ? 1 : 0) || (pol[b].queued_runs_breaking_it || 0) - (pol[a].queued_runs_breaking_it || 0));
  const s3 = `<div class="govstats">${order.map((k) => { const p = pol[k], n = p.queued_runs_breaking_it || 0, x = p.queued_runs_excepted || 0; return `<div class="govstat${k === 'stores' ? ' big' : ''}${n ? ' warn' : ' ok'}"><b>${n}</b><span>queued voyage${n === 1 ? '' : 's'} breaking <b>${esc(k)}</b> ${enforcedBadge(p.enforced)}${x ? `<br><b class="govexc">${x}</b> excepted${p.exception ? `: ${esc(p.exception)}` : ''}` : ''}</span></div>`; }).join('')}
      <div class="govstat"><b>${(A.S3 || {}).runs_not_finished ?? '–'}</b><span>voyages started and not finished</span></div></div>
    <p class="s"><a href="/ends-of-invention/liberty-machine/s3">S3 control →</a> the gate's latest decisions, the bargains and exceptions in force, the intake gate for books, and the audit (S3*)</p>
    ${pol.stores && !pol.stores.enforced && pol.stores.queued_runs_breaking_it ? `<div class="${alertCls('open')}">The stores policy: ${pol.stores.queued_runs_breaking_it} of ${(A.S1 || {}).queued ?? '–'} queued voyages read outside the ship's stores. Whether to enforce it is the decision pending with Justin.</div>` : ''}
    ${order.filter((k) => (breaking[k] || []).length).map((k) => { const isOpen = open.has(k), lines = breaking[k], brk = pol[k].queued_runs_breaking_it || 0;
      return `<div class="govbreak"><button class="${btnCls('ghost')}" data-gov="${esc(k)}">${isOpen ? '▾' : '▸'} the voyages breaking ${esc(k)} (${pol[k].queued_runs_breaking_it}${lines.length < brk ? `, the first ${lines.length} shown` : ''})</button>${isOpen ? `<div class="govlines">${lines.map((l: string) => `<span class="mono">${esc(l)}</span>`).join('')}</div>` : ''}</div>`; }).join('')}`;
  const lints = (A.S2 || {}).queue_lints || [], helmOf = (A.S2 || {}).helm;
  const helmLine = helmOf ? `<div><span class="${pillCls('good')}">at the helm</span> <b>${esc(helmOf.name || '')}</b> <span class="s">${esc(helmOf.kind || '')}${helmOf.pid ? ` · pid ${helmOf.pid}` : ''}${helmOf.since ? ` · since ${esc(String(helmOf.since).slice(11, 16))}` : ''}</span></div>` : '<div class="s">no voyage at the helm (S2 takes it with the next voyage to sail)</div>';
  const s2 = `<div class="govstats"><div class="govstat"><b>${(A.S1 || {}).queued ?? '–'}</b><span>voyages queued</span></div></div>` + helmLine + (lints.length ? `<div class="${alertCls('no')}"><ul class="govlints">${lints.map((l: string) => `<li>${esc(l)}</li>`).join('')}</ul></div>` : `<span class="${pillCls('good')}">no collisions</span> <span class="s">the queue lints clean: one GPU, one queue, no shared file written twice</span>`);
  // who edited the queue lately (S5 'queue', 13 November, Justin: "only the coordinator or an explicit instruction from
  // me can edit the queue"): the coordinator's own edits are many, so Justin's and the refused ones are shown
  const edits = ((A.S2 || {}).queue_edits || []).filter((e) => e.by !== 'coordinator').slice(0, 8);
  const s2edits = edits.length ? `<div class="s mt">The queue's latest edits that were not the coordinator's own (S5 policy <b>queue</b>: only the coordinator, or Justin in his words):</div>
    <div class="scroll"><table data-nosort><thead><tr><th>when</th><th>asked by</th><th>edit</th><th></th></tr></thead><tbody>${edits.map((e) => `<tr><td class="s mono" style="white-space:nowrap">${esc(String(e.at || '').replace('T', ' '))}</td><td>${esc(e.by || '')}</td><td class="mono s">${esc(cut(e.what || '', 90))}</td><td>${e.allowed ? `<span class="${pillCls('good')}">allowed</span>` : `<span class="${pillCls('bad')}">refused</span>`}</td></tr>`).join('')}</tbody></table></div>` : '';
  const vs: Record<string, string> = (A.S1 || {}).expeditions || (A.S1 || {}).voyages || {}, rank = (st: string) => STATES.indexOf(st);
  const present = STATES.filter((st) => Object.values(vs).includes(st));
  const acq = (A.S1 || {}).acquisition || {}, last = acq.last_intake;
  const s1 = `<div class="govstats">${present.map((st) => `<div class="govstat${st === 'awaiting orders' ? ' warn' : ''}"><b>${Object.values(vs).filter((x) => x === st).length}</b><span>expeditions ${esc(st)}</span></div>`).join('')}</div>
    <div class="govvoy">${Object.entries(vs).sort((a, b) => rank(a[1]) - rank(b[1])).map(([k, st]) => `<a href="/expeditions/${esc(k)}">${esc(voyageName[k] || k)}</a> ${statePill(st)}`).join('<span class="govsep"></span>')}</div>
    <div class="govacqline"><a href="/ends-of-invention/liberty-machine/operations"><b>Acquisition →</b></a> <span class="s">the books the voyages read, a viable system of its own: ${acq.books != null ? `${acq.books.toLocaleString()} books in the library, about ${big(acq.tokens_est)} tokens` : 'not read yet'}${acq.taking_in ? ` · <b>taking books in now</b> (${esc(acq.taking_in.id || '')})` : ''} · ${last ? `last intake ${esc(String(last.started || '').replace('T', ' ').slice(5, 16))} from ${esc(last.list || '')}` : 'no intake yet'}</span></div>`;
  const bands: Record<string, string> = {
    S5: band('S5', s5),
    S4: band('S4', s4),
    S3: band('S3', s3),
    S2: band('S2', s2 + s2edits),
    S1: band('S1', s1),
  };
  return key ? (bands[key] || '') : bands.S5 + bands.S4 + bands.S3 + bands.S2 + bands.S1;
}

// S2's own page (15 November, Justin: "fully understand S2 from the UI"). Two halves: what coordination is doing
// this minute — the coordinator, the helm, the lanes, and why each lane's next line is not sailing (/api/s2) — and
// the explainer that never changes: what S2 is made of, the flow of a line, and the one rule for editing the queue.
// It renders before the payload arrives, so the page teaches S2 while the numbers load rather than showing nothing.

const S2_MEMBERS: Record<string, string> = {
  'scripts/queue.sh': 'the file queue’s old runner: it now execs the coordinator, so nothing else sails the file',
  's2.queue_lines': 'the standing queue itself: one row a line, in order, in Postgres',
  'thorp/ledger.py': 'what every voyage did: S2 reads it to know whether a line that left the sea finished',
  'data/ships.json': 'the fleet’s sheet: which ship a voyage sails, and its size',
  'thorp/liberty_machine.py lint_queue': 'reads the queue before it costs a run: one run id twice, a spec that will not pass the gate, a seed that is neither finished nor queued',
  'thorp/viable/s2_coordination/charter.py': 'the berths and the ship’s papers for a hired GPU: two charters cannot both read “none out”',
  'thorp/viable/s2_coordination/lanes.py': 'the coordinator: takes the next line on each lane, moves it from the queue to at sea, watches it home',
  'thorp/viable/s2_coordination/schedule.py': 'S2’s own cron in Postgres (s2.schedule_jobs): the queue’s upkeep and S4’s intelligence audit, fired as rows',
};

const LANE_KIND: Record<string, string> = {
  local: 'runs here, on this Mac',
  charter: 'hires a GPU abroad (Vast.ai), within S5’s terms',
};

/** A local clock time from an ISO stamp ("17:57"). */
const s2clock = (at: unknown): string => esc(String(at || '').replace('T', ' ').slice(11, 16));

/** How long ago an ISO stamp was, in the units a person reads ("24m", "2h 07m", "3d 4h"). */
const s2held = (since: unknown): string => {
  const t = new Date(String(since || '')).getTime();
  if (!Number.isFinite(t)) return '';
  const m = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${String(m % 60).padStart(2, '0')}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
};

export function s2Html(p: S2Payload | null | undefined): string {
  const d: S2Payload = p || {};
  const c = d.coordinator || {};
  const helm = d.helm || {};
  const out: HelmEntry[] = helm.out || [];
  const lanes: S2Lane[] = d.lanes || [];
  const q = d.queue || {};
  const lints: string[] = d.lints || [];
  const edits: QueueEditEntry[] = d.edits || [];
  const sys = d.system || {};
  const members: string[] = sys.members || Object.keys(S2_MEMBERS);
  const waiting = q.waiting ?? 0;

  const head = `<div class="govhead"><span class="govkey">S2</span><div><h2>${esc(sys.name || 'Coordination')}</h2>
    <div class="s">${esc(sys.purpose || 'keep the operations from colliding: one GPU, one queue, shared files')}</div></div>
    ${p ? (c.running
    ? `<span class="${pillCls('good')} s2status">the coordinator is up${c.since ? ` ${s2held(c.since)}` : ''}</span>`
    : `<span class="${pillCls('bad')} s2status">no coordinator</span>`) : ''}</div>`;

  // a line at sea is not the same as a voyage at the helm: a `cmd:` line takes a lane's seat and never the GPU
  const atSea = (d.at_sea || []).length;
  const seatsLine = lanes.map((l) => `${l.lane} ${(l.at_sea || []).length}/${l.seats}`).join(' · ') || '–';
  const stats = `<div class="govstats s2stats">
    <div class="govstat ${c.running ? 'ok' : 'warn'}"><b>${c.running ? 'up' : 'down'}</b><span>the coordinator${c.pid ? ` · pid ${esc(String(c.pid))}` : ''}${c.since ? ` · since ${s2clock(c.since)}` : ''}; one at a time, by its lock (data/lanes.lock)</span></div>
    <div class="govstat"><b>${atSea}</b><span>lines at sea, on the lanes’ seats (${seatsLine})</span></div>
    <div class="govstat"><b>${q.lines ?? '–'}</b><span>lines in the queue${q.kinds ? `: ${Object.entries(q.kinds).map(([k, n]) => `${Number(n)} ${esc(k)}`).join(', ')}` : ''}</span></div>
    <div class="govstat${waiting ? ' warn' : ''}"><b>${waiting}</b><span>waiting on a voyage above them, or on a hold (a full seat is the lane’s, below)</span></div>
  </div>`;

  const laneOut = (l: S2Lane): string => {
    const rows = l.at_sea || [];
    if (rows.length) {
      return rows.map((r) => `<div><span class="mono" title="${esc(r.text)}">${esc(cut(r.label || r.text, 54))}</span><div class="s">${r.seat != null ? `seat ${esc(String(r.seat))} · ` : ''}${r.started ? `${s2held(r.started)} · since ${s2clock(r.started)}` : ''}</div></div>`).join('');
    }
    if (l.out) return `<div><span class="mono" title="${esc(l.out.line)}">${esc(cut(l.out.line, 54))}</span><div class="s">${l.out.since ? `${s2held(l.out.since)} · since ${s2clock(l.out.since)}` : ''}</div></div>`;
    return '<span class="s">in port</span>';
  };

  const laneWhy = (l: S2Lane): string => {
    if (!l.enabled) return `<span class="${pillCls('accent')}">paused</span> <span class="s">its lines stay in the queue</span>`;
    if (!l.queued) return '<span class="s">nothing queued for this lane</span>';
    if (l.why) return esc(l.why);  // a full seat, a run above it, a hold: the lane's own answer first
    if (l.next) return `<span class="${pillCls('good')}">ready</span> <span class="s">the coordinator takes it on its next pass</span>`;
    return '<span class="s">—</span>';
  };

  const lanesHtml = lanes.length ? `<div class="scroll"><table data-nosort class="s2lanes"><thead><tr><th>lane</th><th>kind</th><th class="num">seats</th><th>out now</th><th class="num">queued</th><th>next in line</th><th>why the next is not sailing</th></tr></thead><tbody>${lanes.map((l) => `<tr>
      <td><b>${esc(l.lane)}</b>${l.note ? `<div class="s">${esc(l.note)}</div>` : ''}</td>
      <td>${esc(l.kind)}<div class="s">${esc(LANE_KIND[l.kind] || '')}</div></td>
      <td class="num">${l.seats}</td>
      <td>${laneOut(l)}</td>
      <td class="num">${l.queued}</td>
      <td class="mono"${l.next ? ` title="${esc(l.next.text)}"` : ''}>${l.next ? esc(cut(l.next.label || l.next.text, 46)) : '<span class="s">—</span>'}</td>
      <td>${laneWhy(l)}</td>
    </tr>`).join('')}</tbody></table></div>
    <p class="s">A lane takes its lines in order and waits at its first one: nothing jumps it. The Mac lane also waits while a voyage someone started by hand holds the helm; the Vast lane needs a key (and a berth, which the charter counts) before it hires anything.</p>` : '';

  const total = Number(helm.total || 0);
  const seats = total ? Array.from({ length: total }, (_, i) => i) : [];
  const helmHtml = seats.length ? `<div class="s2seats">${seats.map((slot) => {
    const r = out.find((x) => Number(x.slot) === slot);
    return `<div class="s2seat${r ? ' held' : ''}"><div class="k">seat ${slot}</div>${r
      ? `<div><b>${esc(r.name || '')}</b> ${r.kind ? `<span class="${pillCls('')}">${esc(r.kind)}</span>` : ''}</div><div class="s">${r.since ? `${s2held(r.since)} · since ${s2clock(r.since)}` : ''}${r.pid ? ` · pid ${esc(String(r.pid))}` : ''}</div>`
      : '<div class="s">free</div>'}</div>`;
  }).join('')}</div>
    <p class="s">The helm is the GPU’s seat: a voyage takes it when it starts, whether the queue launched it or a person did, and nothing else trains on that GPU meanwhile. A <span class="mono">cmd:</span> line takes a lane’s seat and never the helm, which is why a lane can be out with every helm seat free.</p>` : '';

  const order: S2OrderItem[] = q.order || [];
  const queueHtml = order.length ? `<div class="scroll"><table data-nosort><thead><tr><th class="num">#</th><th>line</th><th>lane</th><th>kind</th><th>what holds it back</th></tr></thead><tbody>${order.map((o) => `<tr>
      <td class="num s">${o.position}</td>
      <td class="mono" title="${esc(o.text)}">${esc(cut(o.label || o.text, 58))}</td>
      <td>${esc(o.lane)}</td>
      <td class="s">${esc(o.kind)}</td>
      <td>${o.why ? esc(o.why) : '<span class="s">nothing above it holds it</span>'}</td>
    </tr>`).join('')}</tbody></table></div>
    <p class="s">The first ${order.length} of <b>${q.lines ?? '–'}</b> lines, in the coordinator’s order: ${Object.entries(q.kinds || {}).map(([k, n]) => `<b>${Number(n)}</b> ${esc(k)}`).join(' · ')}. <a href="/expeditions/queue">The whole queue →</a></p>` : '';

  const lintsHtml = p ? (lints.length
    ? `<div class="${alertCls('no')}"><ul class="govlints">${lints.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>`
    : `<div><span class="${pillCls('good')}">no collisions</span> <span class="s">the lint reads the queue before it costs a run: no run id queued twice, no spec the gate would refuse, no seed that is neither finished nor queued</span></div>`) : '';

  const own = edits.filter((e) => e.by === 'coordinator').length;
  const notOwn = edits.filter((e) => e.by !== 'coordinator').slice(0, 6);
  const editsHtml = `<div class="s2rule"><b>Who may edit the queue</b> <span class="s">${esc(d.policy?.adopted || '')} · ${d.policy?.enforced ? 'enforced where the queue is written' : 'advisory'}</span>
      <p>${esc(d.policy?.statement || 'Only the coordinator (S2) edits the queue, or an explicit instruction from Justin, kept in his words.')}</p></div>
    ${notOwn.length ? `<div class="scroll"><table data-nosort><thead><tr><th>when</th><th>asked by</th><th>edit</th><th></th></tr></thead><tbody>${notOwn.map((e) => `<tr><td class="s mono" style="white-space:nowrap">${esc(String(e.at || '').replace('T', ' '))}</td><td>${esc(e.by || '')}</td><td class="mono s">${esc(cut(e.what || '', 90))}</td><td>${e.allowed ? `<span class="${pillCls('good')}">allowed</span>` : `<span class="${pillCls('bad')}">refused</span>`}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="s">No edit but the coordinator’s own, lately.</p>'}
    <p class="s">The coordinator’s own edits are <b>${own}</b> of the last ${edits.length}; one that wants a line queued files a proposal for Justin (<span class="mono">thorp proposals add</span>) rather than pressing it in.</p>`;

  const membersHtml = `<div class="scroll"><table data-nosort class="s2members"><thead><tr><th>what</th><th>its part in coordination</th></tr></thead><tbody>${members.map((m) => `<tr><td class="mono">${esc(m)}</td><td>${esc(S2_MEMBERS[m] || '')}</td></tr>`).join('')}</tbody></table></div>`;

  return `<section class="${cardCls(false, 'panel govband')}" data-sys="S2">
    ${head}
    ${p ? stats : `<div class="${emptyCls()}">reading S2’s state…</div>`}
    <p class="s">S2 moves work; it does not choose it (S1), judge it (S3) or set its terms (S5). A line moves from the queue (s2.queue_lines) through the gate (S3, when it reaches the helm) to a lane’s seat, then to at sea (s2.at_sea), and its end is written to the ledger.</p>
    ${p ? `<h3 class="govsub">The coordinator, ${c.running ? (c.since ? `up since ${s2clock(c.since)}` : `up since before 15 November (no pid recorded until it restarts)`) : 'not running'}</h3>
    ${c.running ? '' : `<div class="${alertCls('open')}">Nothing moves while no coordinator holds the lock: the queue waits. Start it with <span class="mono">uv run --project backend python -m thorp.viable.s2_coordination.lanes</span> (launchd runs it as <span class="mono">io.thorp.queue</span>).</div>`}
    <h3 class="govsub">The lanes, right now</h3>${lanesHtml}
    <h3 class="govsub">The helm, which a voyage takes</h3>${helmHtml}
    <h3 class="govsub">The queue, in S2’s order</h3>${queueHtml}
    <h3 class="govsub">Collisions before they cost a run</h3>${lintsHtml}` : ''}
    <h3 class="govsub">What S2 is made of</h3>${membersHtml}
    <h3 class="govsub">Who may edit the queue</h3>${editsHtml}
    <p class="s mt">Where to look next: <a href="/expeditions/queue">the queue itself</a> (every line, and what it will do) · <a href="/ends-of-invention/liberty-machine/s3">S3 control</a> (the gate a voyage passes) · <a href="/ends-of-invention/liberty-machine/policy">S5 policy</a> (the rule above, and Justin’s switches) · <a href="/ends-of-invention/liberty-machine/operations">Operations</a> (acquisition, a viable system of its own inside S1, keeps its own S2: an intake lock, the helm an intake never takes, and its caches).</p>
  </section>`;
}

export function controlHtml(g: GovPayload, q: AcqPayload, au: LibraryAuditPayload | null | undefined, open: Set<string>): string {
  const A = g.audit || {}, S3 = A.S3 || {}, pol = S3.policies || {}, stmt = A.S5 || {};
  const sys3: Partial<GovSystem> = (g.systems || []).find((s) => s.key === 'S3') || { name: 'Control' };
  const gate = `<section class="${cardCls(false, 'panel')}"><h2>The gate <span class="note">every S5 policy applied to a new voyage before it reads a page. Enforced: the gate refuses a voyage that breaks it; advisory: it is let through and noted. A policy that admits an opt-in lets a voyage through that gives its reason in words (the bargain). A written exception takes voyages out of a policy by name. Counts are over the queue; refused lately, over the gate's last 400 decisions</span></h2>
    <div class="scroll"><table data-nosort><thead><tr><th>policy</th><th>statement</th><th></th><th>opt-in</th><th>queued, breaking it</th><th>excepted</th><th>bargained</th><th>refused lately</th></tr></thead><tbody>${Object.entries(pol).map(([k, p]) => `<tr><td><b>${esc(k)}</b></td><td>${esc((stmt[k] || {}).statement || '')}<div class="s">adopted ${esc((stmt[k] || {}).adopted || '')}</div></td><td>${enforcedPill(p.enforced)}</td><td>${p.opt_in ? 'in words' : '–'}</td><td class="${p.queued_runs_breaking_it ? 'warn' : ''}"><b>${p.queued_runs_breaking_it || 0}</b></td><td>${p.queued_runs_excepted || 0}</td><td>${p.queued_runs_bargained || 0}</td><td class="${p.refused_lately ? 'warn' : ''}">${p.refused_lately || 0}</td></tr>`).join('')}</tbody></table></div></section>`;
  const glog = S3.gate_log || [];
  const spoke = (x: GateLogEntry) => (x.decisions || []).map((d) => `${howPill(d.how)} <b>${esc(d.policy)}</b> <span class="s">${esc(cut(d.why, 140))}</span>`).join('<br>') || '<span class="s">no policy had anything to say</span>';
  const decisions = `<section class="${cardCls(false, 'panel')}"><h2>Its decisions <span class="note">the gate's latest decisions, newest first (s3.gate_decisions in Postgres): every voyage that sailed and every fitout the builder queued, with each policy that spoke and how. The record began on the evening of 7 November</span></h2>
    ${glog.length ? `<div class="scroll ctlscroll"><table data-nosort><thead><tr><th>when</th><th>voyage</th><th>asked by</th><th>verdict</th><th>the policies that spoke</th></tr></thead><tbody>${glog.map((x) => `<tr><td class="s mono">${when(x.at)}</td><td class="mono">${esc(x.name || '')}</td><td class="s">${esc(x.where || '')}</td><td>${verdictPill(x.verdict)}</td><td>${spoke(x)}</td></tr>`).join('')}</tbody></table></div>` : `<div class="${emptyCls()}">no decisions recorded yet: the record begins with the next voyage to sail or the next fitout queued (liberty_machine.gate writes data/gate-log.jsonl)</div>`}</section>`;
  const bg = S3.bargains || {};
  const bargainRows = Object.entries(bg).flatMap(([k, list]) => {
    const by: Record<string, string[]> = {};
    list.forEach((x) => (by[x.why] = by[x.why] || []).push(x.voyage));
    return Object.entries(by).map(([why, vs]) => {
      const id = 'bg:' + k + ':' + why.slice(0, 40);
      return `<tr><td><b>${esc(k)}</b></td><td>${esc(why)}</td><td>${govToggle(open, id, `${vs.length} voyage${vs.length === 1 ? '' : 's'}`, null)}${open.has(id) ? `<div class="govlines">${vs.map((v) => `<span class="mono">${esc(v)}</span>`).join('')}</div>` : ''}</td></tr>`;
    });
  }).join('');
  const bargains = `<section class="${cardCls(false, 'panel')}"><h2>The bargains <span class="note">queued voyages that break a policy which admits an opt-in, let through on the reason they give in words (data.opt_in)</span></h2>
    ${bargainRows ? `<div class="scroll"><table data-nosort><thead><tr><th>policy</th><th>the reason given</th><th>voyages</th></tr></thead><tbody>${bargainRows}</tbody></table></div>` : `<div class="${emptyCls()}">no queued voyage opts out of a policy</div>`}</section>`;
  const ex = S3.exceptions || {};
  const exceptions = `<section class="${cardCls(false, 'panel')}"><h2>The exceptions <span class="note">voyages a policy does not govern, by name or pattern, each with its reason, written by Justin in data/policy-exceptions.json</span></h2>
    ${Object.keys(ex).length ? `<div class="scroll"><table data-nosort><thead><tr><th>policy</th><th>reason</th><th>adopted</th><th>by name</th><th>patterns</th></tr></thead><tbody>${Object.entries(ex).map(([k, e]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(e.reason)}</td><td class="s">${esc(e.adopted || '–')}</td><td>${e.runs}</td><td class="mono s">${(e.patterns || []).map(esc).join('<br>') || '–'}</td></tr>`).join('')}</tbody></table></div>` : `<div class="${emptyCls()}">no written exceptions</div>`}</section>`;
  const refusedBy = (q.S3 || {}).refused_by_rule || {}, observedBy = (q.S3 || {}).observed_breaking || {}, libRules = ((au || {}).audit || {}).rules || {};
  const intake = `<section class="${cardCls(false, 'panel')}"><h2>The intake gate <span class="note">acquisition's S3: the rules a book passes before it enters the library. A rule that serves one of Nothing Up's S5 policies refuses at an intake; a proposed rule is recorded only, until Justin adopts it. Refused: by intakes; observed: books that came in by thorp fetch or a voyage's preparation, logged with the verdict the gate would have given; in the library: the audit, every registered book</span> ${(q.S3 || {}).enforced ? `<span class="${pillCls('good')}">enforced at intakes</span>` : `<span class="${pillCls('accent')}">switched off (s5.policy_switches)</span>`}</h2>
    <div class="scroll"><table data-nosort><thead><tr><th>rule</th><th>statement</th><th></th><th>checked</th><th>refused</th><th>observed</th><th>in the library</th></tr></thead><tbody>${(q.S5 || []).map((r) => `<tr><td><b>${esc(r.key)}</b></td><td>${esc(r.statement)}</td><td>${r.adopted ? `<span class="${pillCls('good')}">serves ${esc(r.serves)}</span>` : `<span class="${pillCls('accent')}">proposed</span>`}</td><td class="s">${esc(r.when)}</td><td>${refusedBy[r.key] || 0}</td><td>${observedBy[r.key] || 0}</td><td class="${(libRules[r.key] || {}).breaking && r.adopted ? 'warn' : ''}">${libRules[r.key] ? libRules[r.key].breaking : '–'}</td></tr>`).join('')}</tbody></table></div>
    <p class="s"><a href="/ends-of-invention/liberty-machine/operations">Acquisition →</a> its intakes, the log of every book's verdict, the sources and the legal ceiling</p></section>`;
  const audit = `<section class="${cardCls(false, 'panel')}"><h2>The audit (S3*) <span class="note">sporadic and independent of both gates: it reads the books, not the specs. The cleaning audit reads a few books of each store; the library audit reads every registered book against the intake rules</span></h2>
    <h3 class="govsub">Cleaning</h3>${cleaningTable((A['S3*'] || {}).cleaning)}
    <h3 class="govsub">The library</h3>${libraryAudit(au, open)}</section>`;
  return `<section class="${cardCls(false, 'panel govband')}" data-sys="S3"><div class="govhead"><span class="govkey">S3</span><div><h2>${esc(sys3.name || 'Control')}</h2><div class="s">${esc(sys3.purpose || '')}</div></div></div>
      <div class="govstats"><div class="govstat"><b>${Object.values(pol).filter((p) => p.enforced).length}</b><span>of ${Object.keys(pol).length} policies enforced</span></div><div class="govstat${Object.values(pol).some((p) => p.queued_runs_breaking_it && p.enforced) ? ' warn' : ' ok'}"><b>${Object.values(pol).reduce((n: number, p) => n + (p.enforced ? p.queued_runs_breaking_it || 0 : 0), 0)}</b><span>queued voyages an enforced policy would refuse</span></div><div class="govstat"><b>${Object.values(pol).reduce((n: number, p) => n + (p.queued_runs_bargained || 0), 0)}</b><span>bargains</span></div><div class="govstat"><b>${glog.length}</b><span>decisions recorded</span></div><div class="govstat${glog.some((x) => x.verdict === 'refused') ? ' warn' : ''}"><b>${glog.filter((x) => x.verdict === 'refused').length}</b><span>of them refusals</span></div></div></section>
    ${gate}${decisions}<div class="row">${bargains}${exceptions}</div>${intake}${audit}`;
}

export function acquisitionHtml(q: AcqPayload, au: LibraryAuditPayload | null | undefined, open: Set<string>, key?: string): string {
  const sys: Record<string, GovSystem> = Object.fromEntries((q.systems || []).map((x) => [x.key, x]));
  const band = (k: string, live: string) => govBand(sys[k] || { key: k }, k, live);
  const s5 = `<div class="scroll"><table data-nosort><thead><tr><th>rule</th><th>statement</th><th>serves</th><th>checked</th></tr></thead><tbody>${(q.S5 || []).map((r) => `<tr><td><b>${esc(r.key)}</b></td><td>${esc(r.statement)}</td><td>${r.adopted ? `<span class="${pillCls('good')}">${esc(r.serves)}</span> <span class="s">adopted ${esc(r.policy_adopted || '')}</span>` : `<span class="${pillCls('accent')}">proposed</span> <span class="s">recorded only, until Justin adopts it</span>`}</td><td class="s">${esc(r.when)}</td></tr>`).join('')}</tbody></table></div>
    <p class="s">A rule that serves a policy applies one of Nothing Up's S5 policies (Governance, S5) to books. A proposed rule is adopted by a decision in the decision book (s5.decisions, <code>thorp decisions add</code>) and a policy in thorp/liberty_machine.py, by Justin; not from here.</p>`;
  const c: AcqCeiling = (q.S4 || {}).ceiling || {}, share = c.gutenberg_legal_books ? (c.fetched_legal_books || 0) / c.gutenberg_legal_books : 0;
  const gathered = ((q.S1 || {}).summary || {}).gathered || { books: 0, sources: 0 };
  const srcStatus = (st: string) => `<span class="${pillCls(/^admitted/.test(st) ? 'good' : /^candidate/.test(st) ? 'accent' : '')}">${esc(st)}</span>`;
  const s4 = (c.catalogue ? `<div class="govstats"><div class="govstat big"><b>${(c.gutenberg_legal_books || 0).toLocaleString()}</b><span>Gutenberg books in English that pass the death rule, about ${big(c.gutenberg_legal_tokens_est?.[0])}–${big(c.gutenberg_legal_tokens_est?.[1])} tokens</span></div><div class="govstat"><b>${(c.fetched_legal_books || 0).toLocaleString()}</b><span>of them in the library (${(100 * share).toFixed(1)}%), about ${big(c.fetched_legal_tokens_est)} tokens</span></div><div class="govstat"><b>${big(c.reachable_tokens_est?.['open books']?.[0])}–${big(c.reachable_tokens_est?.['open books']?.[1])}</b><span>tokens reachable from open book sources</span></div><div class="govstat"><b>${big(c.reachable_tokens_est?.['with Institutional Books']?.[0])}–${big(c.reachable_tokens_est?.['with Institutional Books']?.[1])}</b><span>with Institutional Books, under its terms</span></div></div>
      <div class="acqmeter" title="the legal Gutenberg in the library"><span style="width:${Math.max(0.5, 100 * share).toFixed(1)}%"></span></div>
      <p class="s">Also in the catalogue: ${(c.gutenberg_undated_books || 0).toLocaleString()} with a person who has no dates, ${(c.gutenberg_after_1955_books || 0).toLocaleString()} with someone who died after 1955, ${(c.gutenberg_unsigned_books || 0).toLocaleString()} unsigned. Estimates and sources: <span class="mono">${esc(c.plan || '')}</span>.</p>` : `<div class="${emptyCls()}">no Gutenberg catalogue yet: uv run thorp fetch a list once to download it</div>`)
    + `<div class="scroll"><table data-nosort><thead><tr><th>source</th><th>what it holds</th><th>after Nothing Up's rule</th><th>licence or terms</th><th>access</th><th></th></tr></thead><tbody>${((q.S4 || {}).sources || []).map((s) => `<tr><td><a href="${esc(safeHref(s.url))}" target="_blank" rel="noopener">${esc(s.name)}</a></td><td class="s">${esc(s.holds)}</td><td>${esc(s.after_rule)}</td><td class="s">${esc(s.licence)}</td><td class="s">${esc(s.access)}${s.wall ? `<div class="s" title="${esc(s.wall)}"><b>wall:</b> ${esc(cut(s.wall, 140))}</div>` : ''}</td><td>${srcStatus(s.status)}</td></tr>`).join('')}</tbody></table></div>`
    + `<p class="s">The gather pipeline (<span class="mono">thorp gather SOURCE</span>, <span class="mono">thorp/gather.py</span>): ${gathered.books ? `<b>${gathered.books.toLocaleString()}</b> books from ${gathered.sources} scanned sources in this library` : 'nothing from a scanned source yet'}; <span class="mono">thorp gather --list</span> says what can be fetched and <span class="mono">thorp gather --plan N</span> sizes a pilot. Every record goes through the same intake gate above.</p>`;
  const s3a = q.S3 || {}, verdicts = s3a.verdicts || {}, refusedBy = s3a.refused_by_rule || {};
  const s3 = `<div class="govstats">${s3a.enforced ? `<div class="govstat ok"><b>on</b><span>the intake gate refuses on adopted rules</span></div>` : `<div class="govstat warn"><b>off</b><span>the intake gate only records (s5.policy_switches "intake")</span></div>`}${['admitted', 'refused', 'known', 'observed', 'failed', 'unresolved', 'would fetch'].filter((v) => verdicts[v]).map((v) => `<div class="govstat${v === 'refused' || v === 'failed' ? ' warn' : ''}"><b>${verdicts[v].toLocaleString()}</b><span>${esc(v)}</span></div>`).join('') || `<div class="govstat"><b>0</b><span>verdicts logged</span></div>`}</div>
    ${Object.keys(refusedBy).length ? `<p class="s">Refused at intakes, by rule: ${Object.entries(refusedBy).map(([k, n]) => `<b>${esc(k)}</b> ${n}`).join(' · ')}</p>` : ''}
    <p class="s"><a href="/ends-of-invention/liberty-machine/s3">S3 control →</a> the intake gate beside the voyage gate</p>
    <h3 class="govsub">The audit (S3*)</h3>${libraryAudit(au, open, true)}`;
  const s2a = q.S2 || {}, inn = s2a.intake, h = s2a.helm;
  const s2 = `${inn ? `<div><span class="${pillCls('good')}">taking books in</span> <b class="mono">${esc(inn.id || '')}</b> <span class="s">${esc(inn.list || '')}${inn.since ? ` · since ${esc(String(inn.since).slice(11, 16))}` : ''}</span></div>` : `<div class="s">no intake taking books in: one at a time, by the intake lock (data/acquisition/intake.lock)</div>`}
    <div class="s">${h ? `The helm is held by <b class="mono">${esc(h.name || '')}</b> (${esc(h.kind || '')}). ` : 'The helm is free. '}Acquisition never takes the helm (it needs the network, not the GPU), so an intake can run beside a voyage at sea. At most one request every ${s2a.request_interval_s ?? 2} s to any one host.</div>
    <div class="scroll"><table data-nosort><thead><tr><th>cache</th><th>files</th><th>size</th></tr></thead><tbody>${(s2a.caches || []).map((x) => `<tr><td class="mono">data/texts/${esc(x.source)}/</td><td>${x.files.toLocaleString()}</td><td>${fmtBytes(x.bytes)}</td></tr>`).join('')}</tbody></table></div>`;
  const totals = ((au || {}).audit || {}).totals || [], ins = (q.S1 || {}).intakes || [], log = (q.S1 || {}).log || [];
  const why = (e: AcqLogEntry) => [...(e.refused || []).map((x: string) => `<span class="bad">${esc(cut(x, 120))}</span>`), ...(e.notes || []).map((x: string) => `<span class="s">${esc(cut(x, 120))}</span>`), e.error ? `<span class="bad">${esc(cut(e.error, 120))}</span>` : ''].filter(Boolean).join('<br>');
  const s1 = (totals.length ? `<div class="scroll"><table data-nosort><thead><tr><th>source</th><th>set</th><th>books</th><th>size</th><th>about</th></tr></thead><tbody>${totals.map((t) => `<tr><td>${esc(t.source)}</td><td>${esc(t.set)}</td><td>${t.books.toLocaleString()}</td><td>${fmtBytes(t.bytes)}</td><td>${big(t.tokens_est)} tokens</td></tr>`).join('')}</tbody></table></div>` : '')
    + `<h3 class="govsub">Intakes</h3>` + (ins.length ? `<div class="scroll"><table data-nosort><thead><tr><th>intake</th><th>list</th><th>started</th><th></th><th>admitted</th><th>known</th><th>refused</th><th>failed</th><th>unresolved</th><th>size</th></tr></thead><tbody>${ins.map((r) => `<tr><td class="mono">${esc(r.id)}${r.dry_run ? ` <span class="${pillCls('accent')}">dry run</span>` : ''}</td><td class="mono s">${esc(r.list)}</td><td class="s">${when(r.started)}</td><td>${statePill(r.status === 'taking in' ? 'at sea' : 'home')}</td><td>${r.counts.admitted}${r.dry_run ? ` <span class="s">(${r.counts['would fetch']} would be)</span>` : ''}</td><td>${r.counts.known}</td><td class="${r.counts.refused ? 'warn' : ''}">${r.counts.refused}</td><td class="${r.counts.failed ? 'warn' : ''}">${r.counts.failed}</td><td>${r.counts.unresolved}</td><td>${fmtBytes(r.bytes)}</td></tr>`).join('')}</tbody></table></div>`
      : `<div class="${emptyCls()}">no intake yet: <span class="mono">uv run thorp acquire lists/&lt;list&gt;.csv</span> (add <span class="mono">--dry-run</span> to see the gate's verdicts without fetching)</div>`)
    + `<h3 class="govsub">Every book's verdict, newest first</h3>` + (log.length ? `<div class="scroll ctlscroll"><table data-nosort><thead><tr><th>when</th><th>book</th><th>title</th><th>how</th><th>verdict</th><th>why</th></tr></thead><tbody>${log.map((e) => `<tr><td class="s mono">${when(e.at)}</td><td class="mono">${e.book_id ? `<a href="#" data-book="${esc(e.book_id)}">${esc(e.book_id)}</a>` : '–'}</td><td>${esc(cut(e.title, 60))}</td><td class="s">${esc(e.intake || e.how || '')}</td><td>${verdictPill(e.verdict)}</td><td>${why(e) || '<span class="s">–</span>'}</td></tr>`).join('')}</tbody></table></div>`
      : `<div class="${emptyCls()}">no book's verdict logged yet: an intake logs every row, and thorp fetch or a voyage's preparation logs each book new to the library</div>`);
  const bands: Record<string, string> = {
    S5: band('S5', s5),
    S4: band('S4', s4),
    S3: band('S3', s3),
    S2: band('S2', s2),
    S1: band('S1', s1),
  };
  return key ? (bands[key] || '') : `<div class="govbands">${bands.S5}${bands.S4}${bands.S3}${bands.S2}${bands.S1}</div>`;
}
