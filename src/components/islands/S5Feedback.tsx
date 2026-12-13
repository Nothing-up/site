// S5's feedback, the first thing on S5's page (13 November, Justin: "I'd like feedback to be the main UX function. So
// that I go into that page, as Justin, in order to see what feedback has been received from the other units and then
// it categorizes those into a taxonomy that will allow the intelligence layer in S4 to make good decisions").
// Everything the other systems send up (thorp/viable/s5_policy/feedback.py, /api/liberty-machine/feedback), each item
// with its source, sorted into the taxonomy's five categories: what S4 does with it when it next plans. The category
// tiles and the source chips filter the list.
//
// The proposals are the part that needs Justin (15 November, the S5 audit: 46 open, up to two days old, listed as one
// wall). They are grouped by their area — the category each was filed under — ordered by what unblocks most, folded to
// one line each, and decided here: sign, decline or withdraw with his words, POSTed to /api/proposals/decide, which
// writes s5.proposals through the same module the CLI uses.

import { useMemo, useState } from 'react';
import { cardCls, emptyCls, pillCls, toggleCls } from '@/lib/ui';
import { useApi } from '@/lib/useApi';
import { Tip } from '@/components/ui/tooltip';

type Item = {
  id: string; category: string; kind: string; source: string; by: string; title: string; detail: string;
  at: string | null; area: string; count: number; usd: number | null; minutes: number | null; ref: Record<string, any>;
};
type Category = { key: string; name: string; means: string; s4: string };
type Payload = {
  version: string; at: string; days: number; counts: Record<string, number>; items: Item[]; unread: Record<string, string>;
  taxonomy: { version: string; adopted: string; categories: Category[]; kinds: { key: string; category: string; about: string }[] };
};

const when = (iso: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
};

// the source as a reader says it: a system by its name, else who filed it
const SOURCE_NAME: Record<string, string> = {
  S1: 'S1 Operations', S2: 'S2 Coordination', S3: 'S3 Control', 'S3*': 'S3* Audit', S4: 'S4 Intelligence', S5: 'S5 Policy',
  session: 'a Claude session', person: 'a person',
};
// the category's tone: what needs Justin is the accent, what broke is bad, the rest stays quiet
const TONE: Record<string, string> = { DECIDE: 'accent', CONSTRAIN: '', REPAIR: 'bad', CALIBRATE: 'blue', LEARN: '' };

function stake(i: Item): string {
  const out: string[] = [];
  if (i.usd) out.push(`$${i.usd.toFixed(2)}`);
  if (i.minutes) out.push(`${Math.round(i.minutes)} min`);
  if (i.count > 1) out.push(`${i.count} records`);
  return out.join(' · ');
}

// the order the areas are read in: what a decision unblocks first, then the rest by name. A proposal's area is the
// category it was filed under; a new area appears at the end rather than being hidden.
const AREA_ORDER = [
  'S5 policy · access', 'public launch', 'public launch · ships on Hugging Face', 'fleet launch',
  'fleet: next class', 'fleet: tools', 'fleet: reasoning', 'chat console', 'goals', 'S1 charter',
  'training methods', 'corpus', 'languages', 'book', 'S4 intelligence', 'knockout:10', 'Postgres only',
  'chat', 'discoveries', 'kernel declaration', 'the Liberty Machine', 'sleeper service',
];
const areaRank = (a: string) => {
  const i = AREA_ORDER.indexOf(a);
  return i === -1 ? AREA_ORDER.length : i;
};

export function Decide({ id, onDecided }: { id: number; onDecided: (id: number, state: string) => void }) {
  const [words, setWords] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [armed, setArmed] = useState<'decline' | 'withdraw' | null>(null);
  const send = (decision: 'sign' | 'decline' | 'withdraw') => {
    setBusy(decision); setErr(''); setArmed(null);
    void fetch('/api/proposals/decide', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id, decision, words }),
    }).then(async (r) => {
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body?.error || `${r.status}`);
      onDecided(id, body.status || decision);
    }).catch((e) => setErr(String((e as Error)?.message ?? e))).finally(() => setBusy(''));
  };
  const onAlt = (decision: 'decline' | 'withdraw') => {
    if (words.trim() || armed === decision) { send(decision); return; }
    setArmed(decision);
  };
  return (
    <form
      className="proposaldecide"
      onSubmit={(e) => { e.preventDefault(); if (words.trim() && !busy) send('sign'); }}
    >
      <input
        value={words}
        onChange={(e) => { setWords(e.target.value); if (armed) setArmed(null); }}
        placeholder="your words with the decision (required to sign; Enter submits)"
        aria-label={`the words for proposal ${id}`}
      />
      <button type="submit" className="consolbtn primary" disabled={!!busy || !words.trim()} title={words.trim() ? 'sign it: the decision is recorded, the work is done apart' : 'enter your words first to sign'}>{busy === 'sign' ? 'signing…' : 'sign'}</button>
      <button type="button" className="consolbtn" disabled={!!busy} onClick={() => onAlt('decline')} title="decline it, with the words given">{busy === 'decline' ? 'declining…' : armed === 'decline' ? 'confirm decline?' : 'decline'}</button>
      <button type="button" className="consolbtn" disabled={!!busy} onClick={() => onAlt('withdraw')} title="withdraw it (the filer's own act), with the words given">{busy === 'withdraw' ? 'withdrawing…' : armed === 'withdraw' ? 'confirm withdraw?' : 'withdraw'}</button>
      {err ? <span className="s" role="alert" style={{ color: 'var(--bad)' }}>{err}</span> : null}
    </form>
  );
}

function ProposalDetail({ i, onDecided }: { i: Item; onDecided: (id: number, state: string) => void }) {
  const s = stake(i);
  const pid = Number(i.ref?.proposal ?? i.id);
  return (
    <div className="mt-2 mb-2 pl-3 border-l border-border">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className={pillCls('')} title={SOURCE_NAME[i.source] || i.source}>{SOURCE_NAME[i.source] || i.source}</span>
        <span className="s">proposal #{pid}</span>
        {s ? <span className="s">· {s}</span> : null}
      </div>
      {i.detail && i.detail.length > 150 ? <div className="mt-1"><b>Asks:</b> {i.detail}</div> : null}
      {i.ref?.why ? <div className="s mt-1">{i.ref.why}</div> : null}
      <Decide id={pid} onDecided={onDecided} />
    </div>
  );
}

function Row({ i, onDecided }: { i: Item; onDecided?: (id: number, state: string) => void }) {
  const s = stake(i);
  return (
    <li className="py-2 border-b border-border last:border-b-0">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className={pillCls('')} title={SOURCE_NAME[i.source] || i.source}>{i.source}</span>
        <span className={pillCls(TONE[i.category] || '')}>{i.kind}</span>
        <b>{i.title}</b>
        {s ? <span className="s">{s}</span> : null}
      </div>
      {i.detail ? <div className="mt-1">{i.kind === 'proposal' ? <><b>Asks:</b> {i.detail}</> : i.detail}</div> : null}
      {i.kind === 'proposal' && i.ref.why ? <div className="s mt-1">{i.ref.why}</div> : null}
      <div className="s mt-1">
        from {i.by}{i.area ? ` · ${i.area}` : ''}{i.at ? ` · ${when(i.at)}` : ''}
      </div>
      {i.kind === 'proposal' && onDecided ? <Decide id={Number(i.ref?.proposal ?? i.id)} onDecided={onDecided} /> : null}
    </li>
  );
}

export function S5Feedback() {
  const { data: raw, error } = useApi<Payload>('/api/liberty-machine/feedback', 60000);
  // the company's own proposals (area 'company · …', 22 November) are read and decided under their category on this
  // page (CompanyPolicy), so they are left out here; the counts are the rest's
  const data = useMemo(() => {
    if (!raw) return raw;
    const items = raw.items.filter((i) => !(i.kind === 'proposal' && i.area.startsWith('company ·')));
    const counts: Record<string, number> = {};
    for (const i of items) counts[i.category] = (counts[i.category] || 0) + 1;
    return { ...raw, items, counts };
  }, [raw]);
  const [cat, setCat] = useState<string | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [decided, setDecided] = useState<Record<number, string>>({});

  const sources = useMemo(() => {
    const n: Record<string, number> = {};
    for (const i of data?.items || []) n[i.source] = (n[i.source] || 0) + 1;
    return Object.entries(n).sort((a, b) => b[1] - a[1]);
  }, [data]);

  if (error && !data) return <section className={cardCls(false, 'panel')}><h2>Feedback to S5</h2><div className={emptyCls()}>the feedback could not be read: {error}</div></section>;
  if (!data) return <section className={cardCls(false, 'panel')}><h2>Feedback to S5</h2><div className={emptyCls()}>reading what the systems sent up…</div></section>;

  const cats = data.taxonomy.categories;
  const shown = data.items.filter((i) => (!cat || i.category === cat) && (!src || i.source === src));
  const total = data.items.length;
  // what needs Justin: the open proposals, by area, oldest first within each; keep just-decided ones visible inline
  const proposals = shown.filter((i) => i.kind === 'proposal');
  const rest = shown.filter((i) => i.kind !== 'proposal');
  const byArea = new Map<string, Item[]>();
  for (const i of proposals) {
    const a = i.area || 'no area filed';
    byArea.set(a, [...(byArea.get(a) || []), i]);
  }
  const areas = [...byArea.keys()].sort((a, b) => areaRank(a) - areaRank(b) || a.localeCompare(b));
  const onDecided = (id: number, state: string) => setDecided((d) => ({ ...d, [id]: state }));
  const needs = data.items.filter((i) => i.kind === 'proposal' && !decided[Number(i.ref?.proposal ?? i.id)]).length;

  return (
    <section className={cardCls(false, 'panel')} id="s5feedback">
      <h2>Feedback from the other systems</h2>
      <p className="s panellead">
        What they have sent up to S5, each with its source, sorted by what S4 does with it when it next plans. Read from the records they already keep: the proposals filed to S5, the last turn of the queue&apos;s cycle and its audit, and {data.days} days of the gate, the judge, the charter audit and the lanes.
      </p>

      {/* the five categories, each a filter: its count, what it means, what S4 does with it */}
      <div className="grid gap-2 mt-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5" role="group" aria-label="Filter by category">
        {cats.map((c) => {
          const on = cat === c.key;
          return (
            <button
              key={c.key}
              type="button"
              aria-pressed={on}
              onClick={() => setCat(on ? null : c.key)}
              className={`text-left rounded-md border p-2 cursor-pointer bg-transparent ${on ? 'border-primary' : 'border-border hover:border-foreground'}`}
            >
              <div className="flex items-baseline gap-2">
                <b className={`text-2xl font-semibold ${data.counts[c.key] && c.key === 'DECIDE' ? 'text-primary' : ''}`}>{data.counts[c.key] || 0}</b>
                <span className="font-semibold">{c.name}</span>
              </div>
              <div className="s">{c.means}</div>
              <div className="s mt-1">S4: {c.s4}</div>
            </button>
          );
        })}
      </div>

      {/* who sent it */}
      <div className="flex flex-wrap items-center gap-1.5 mt-3" role="group" aria-label="Filter by source">
        <span className="s mr-1">from</span>
        <button type="button" className={toggleCls()} data-state={src === null ? 'on' : 'off'} onClick={() => setSrc(null)}>everyone · {total}</button>
        {sources.map(([s, n]) => (
          <Tip key={s} label={SOURCE_NAME[s] || s}><button type="button" className={toggleCls()} data-state={src === s ? 'on' : 'off'} onClick={() => setSrc(src === s ? null : s)}>
            {s} · {n}
          </button></Tip>
        ))}
      </div>

      {Object.keys(data.unread || {}).length ? (
        <div className="s mt-2">Not read this time: {Object.entries(data.unread).map(([k, v]) => `${k} (${v})`).join('; ')}</div>
      ) : null}

      {/* what needs Justin: one line a proposal, grouped by the area it was filed under, decided in place */}
      {proposals.length ? (
        <div className="mt-4" id="proposals">
          <h3 className="m-0">Needs you <span className="s">· {needs} open · grouped by the area each was filed under, what unblocks most first; open one to read it and decide</span></h3>
          {areas.map((a) => {
            const mine = byArea.get(a) || [];
            const openInArea = mine.filter((i) => !decided[Number(i.ref?.proposal ?? i.id)]).length;
            return (
              <div key={a} className="proposalarea">
                <div className="k">{a} <span className="s">· {openInArea} open</span></div>
                <ul className="list-none m-0 p-0">
                  {mine.map((i) => {
                    const pid = Number(i.ref?.proposal ?? i.id);
                    const state = decided[pid];
                    if (state) {
                      const tone = state === 'signed' ? 'good' : state === 'declined' ? 'bad' : '';
                      return (
                        <li key={i.id} className="proposalline settled py-1.5 border-b border-border flex flex-wrap items-baseline gap-2">
                          <span className={pillCls(tone)}>{state}</span>
                          <b>{i.title}</b>
                          <span className="s">#{pid} · clears on next refresh</span>
                        </li>
                      );
                    }
                    return (
                      <li key={i.id} className="proposalline">
                        <details>
                          <summary>
                            <b>{i.title}</b>
                            <span className="s"> · filed {when(i.at)} · {i.by}</span>
                            <span className="proposalask">{i.detail ? ` — ${i.detail.slice(0, 150)}${i.detail.length > 150 ? '…' : ''}` : ''}</span>
                          </summary>
                          <ProposalDetail i={i} onDecided={onDecided} />
                        </details>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* the rest of the feedback, under its taxonomy category */}
      {rest.length ? cats.filter((c) => rest.some((i) => i.category === c.key)).map((c) => {
        const mine = rest.filter((i) => i.category === c.key);
        return (
          <div key={c.key} className="mt-4">
            <h3 className="m-0">{c.name} <span className="s">· {mine.length} · {c.means}; S4 should {c.s4}</span></h3>
            <ul className="list-none m-0 p-0">{mine.map((i) => <Row key={i.id} i={i} />)}</ul>
          </div>
        );
      }) : null}
      {!shown.length ? <div className={`${emptyCls()} mt-3`}>{total ? 'nothing under this filter' : 'nothing has been sent up'}</div> : null}

      <details className="mt-4">
        <summary className="s cursor-pointer">The taxonomy ({data.taxonomy.version}): each kind of record, and the category it always falls in</summary>
        <ul className="govlints mt-2">
          {data.taxonomy.kinds.map((k) => <li key={k.key}><span className={pillCls(TONE[k.category] || '')}>{k.key}</span> {k.category.toLowerCase()}: {k.about}</li>)}
        </ul>
        <p className="note mt">S4&apos;s code reads the same list with <code>thorp.viable.s5_policy.feedback.for_s4()</code>; <code>thorp feedback</code> prints it.</p>
      </details>
    </section>
  );
}
