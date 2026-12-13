// S5's page, organised by the company's five categories of policy (22 November, Justin: "that page needs to be completely
// redesigned to take into account our 5 categories and what sits beneath them"). One category for each article of the
// charter: Purpose, Lab, Recall, Licence, Garden. Each says the question it answers and who decides it, then lists what
// sits beneath it: under Lab the live policies the gate holds, by the lab's own five groups; under the other four the
// policies decided, proposed (an S5 proposal, decided here), owed, or said only in the charter.
// Data: /api/liberty-machine/company (thorp/viable/s5_policy/company.py; s5.company_categories, s5.company_policies,
// s5.policies). A proposal is signed, declined or withdrawn in place, through the same /api/proposals/decide the CLI uses.

import { useState } from 'react';
import { cardCls, emptyCls, pillCls, toggleCls } from '@/lib/ui';
import { useApi } from '@/lib/useApi';
import { Decide } from './S5Feedback';

type Item = {
  key: string; category: string; title: string; says: string; status: 'decided' | 'proposed' | 'owed' | 'charter';
  basis: string; proposal_id: number | null; proposal_status: string | null; proposal_title: string | null;
  proposal_asks: string | null; proposal_why: string | null; proposal_filed_at: string | null; proposal_words: string | null;
};
type LabPolicy = { key: string; statement: string; adopted: string; enforced: boolean; where: string; decisions: { slug: string; title: string }[] };
type Group = { key: string; name: string; about: string; policies: LabPolicy[] };
type Cat = {
  key: string; name: string; article: string; question: string; about: string; decider: string;
  counts: Record<string, number>; items: Item[]; groups?: Group[];
};
type Payload = { categories: Cat[] };

// what each stands for, in the order the bar and the chips read them
const KINDS = ['decided', 'proposed', 'owed', 'charter'] as const;
type Kind = (typeof KINDS)[number];
const KIND_NAME: Record<Kind, string> = { decided: 'decided', proposed: 'proposed', owed: 'owed', charter: 'in the charter' };
const KIND_TONE: Record<Kind, string> = { decided: 'good', proposed: 'accent', owed: 'bad', charter: 'blue' };
const KIND_MEANS: Record<Kind, string> = {
  decided: "Justin's words are on record",
  proposed: 'an S5 proposal asks it, and waits',
  owed: 'nothing written yet',
  charter: 'the charter says it; no rule yet',
};
// the three the rest lean on (22 November): who owns the arm, the assignment of the work, the delegations
const FIRST = new Set(['the_arm', 'assignment', 'delegations']);
const WHERE: Record<string, string> = { gate: 'at the gate', queue: 'at the queue', site: 'on the site', none: 'no check yet' };

const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const when = (iso: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString([], { day: 'numeric', month: 'short' });
};

type Show = 'all' | 'needs' | 'owed';

// an item's standing now: a proposal that has been signed is decided, one declined or withdrawn is owed again
function standing(i: Item, decided: Record<number, string>): { kind: Kind; note: string } {
  if (i.status !== 'proposed') return { kind: i.status, note: i.basis };
  const state = (i.proposal_id != null && decided[i.proposal_id]) || i.proposal_status || 'open';
  if (state === 'signed') return { kind: 'decided', note: `proposal ${i.proposal_id} signed` };
  if (state === 'declined' || state === 'withdrawn') return { kind: 'owed', note: `proposal ${i.proposal_id} ${state}` };
  return { kind: 'proposed', note: i.basis };
}

function Bar({ parts }: { parts: { n: number; color: string; label: string }[] }) {
  const total = parts.reduce((a, p) => a + p.n, 0);
  if (!total) return <div className="h-1.5 rounded-full" style={{ background: 'var(--track)' }} />;
  return (
    <div className="flex h-1.5 overflow-hidden rounded-full" style={{ background: 'var(--track)' }} role="img"
      aria-label={parts.filter((p) => p.n).map((p) => `${p.n} ${p.label}`).join(', ')}>
      {parts.filter((p) => p.n).map((p) => <span key={p.label} style={{ width: `${(100 * p.n) / total}%`, background: p.color }} title={`${p.n} ${p.label}`} />)}
    </div>
  );
}

function standings(c: Cat, decided: Record<number, string>): Record<Kind, number> {
  const out: Record<Kind, number> = { decided: 0, proposed: 0, owed: 0, charter: 0 };
  for (const i of c.items) out[standing(i, decided).kind] += 1;
  return out;
}

function Overview({ cats, decided, onJump }: { cats: Cat[]; decided: Record<number, string>; onJump?: () => void }) {
  return (
    <div className="grid gap-2 mt-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5" role="navigation" aria-label="The company's five categories of policy">
      {cats.map((c, n) => {
        const lab = c.key === 'lab';
        const st = standings(c, decided);
        const live = c.counts.live ?? 0, on = c.counts.enforced ?? 0;
        return (
          <a key={c.key} href={`#company-${c.key}`} onClick={onJump} className={cardCls(true, 'no-underline')}>
            <div className="s">{n + 1} · {c.article.split(':')[0]}</div>
            <div className="text-xl font-semibold">{c.name}</div>
            <div className="s">{c.question}</div>
            <div className="mt-1">
              {lab
                ? <Bar parts={[{ n: on, color: 'var(--good)', label: 'enforced' }, { n: live - on, color: 'var(--accent)', label: 'advisory' }]} />
                : <Bar parts={KINDS.map((k) => ({ n: st[k], color: `var(--${KIND_TONE[k]})`, label: KIND_NAME[k] }))} />}
            </div>
            <div className="s">
              {lab
                ? <><b>{live}</b> live · <b>{on}</b> enforced · {live - on} advisory</>
                : KINDS.filter((k) => st[k]).map((k, j) => <span key={k}>{j ? ' · ' : ''}<b>{st[k]}</b> {KIND_NAME[k]}</span>)}
            </div>
            <div className="s">decides: {c.decider}</div>
          </a>
        );
      })}
    </div>
  );
}

function ItemRow({ i, decided, onDecided }: { i: Item; decided: Record<number, string>; onDecided: (id: number, state: string) => void }) {
  const { kind, note } = standing(i, decided);
  const open = i.status === 'proposed' && kind === 'proposed' && i.proposal_id != null;
  const head = (
    <div className="grid gap-x-3 gap-y-1 items-baseline" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
      <div>
        <b>{i.title}</b>
        {FIRST.has(i.key) && kind === 'proposed' ? <span className={`${pillCls('accent')} ml-2`} title="the others lean on this one">decide first</span> : null}
        <div className="s">{i.says}</div>
      </div>
      <div className="text-right">
        <span className={pillCls(KIND_TONE[kind])} title={KIND_MEANS[kind]}>{KIND_NAME[kind]}</span>
        {note ? <div className="s">{note}</div> : null}
      </div>
    </div>
  );
  return (
    <li className="py-2 border-b border-border last:border-b-0">
      {open ? (
        <details>
          <summary className="cursor-pointer">{head}</summary>
          <div className="mt-2 pl-3 border-l border-border">
            <div><b>Asks:</b> {i.proposal_asks}</div>
            {i.proposal_why ? <div className="s mt-1">{i.proposal_why}</div> : null}
            <div className="s mt-1">proposal {i.proposal_id}{i.proposal_filed_at ? ` · filed ${when(i.proposal_filed_at)}` : ''}</div>
            <Decide id={Number(i.proposal_id)} onDecided={onDecided} />
          </div>
        </details>
      ) : (
        <div>
          {head}
          {i.proposal_words && (kind === 'decided' || kind === 'owed') ? <div className="s mt-1">his words: {i.proposal_words}</div> : null}
        </div>
      )}
    </li>
  );
}

function LabGroups({ groups }: { groups: Group[] }) {
  const active = groups.filter((g) => g.policies.length);
  const total = active.reduce((n, g) => n + g.policies.length, 0);
  return (
    <details className="mt-3">
      <summary className="cursor-pointer s">
        Show all <b>{total}</b> live lab rules across {active.length} groups
      </summary>
      <div className="mt-2">
        {active.map((g) => (
          <details key={g.key} className="mt-2 border-t border-border pt-2">
            <summary className="cursor-pointer">
              <b>{g.name}</b> <span className="s">· {g.policies.length} · {g.about}</span>
            </summary>
            <ul className="list-none m-0 p-0 mt-1">
              {g.policies.map((p) => (
                <li key={p.key} className="py-2 border-b border-border last:border-b-0">
                  <div className="grid gap-x-3 gap-y-1 items-baseline" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                    <div>
                      <b className="mono">{p.key}</b>{' '}
                      {p.statement.length > 230
                        ? <details className="inline"><summary className="inline cursor-pointer">{cut(p.statement, 230)}</summary><div className="mt-1">{p.statement}</div></details>
                        : p.statement}
                      <div className="s">
                        {p.adopted ? `adopted ${p.adopted}` : ''}
                        {p.decisions.length
                          ? <> · behind it: {p.decisions.map((d, j) => <span key={d.slug}>{j ? ' · ' : ''}<a href={`/decisions?slug=${encodeURIComponent(d.slug)}`}>{cut(d.title.split(' (')[0], 80)}</a></span>)}</>
                          : ' · no decision behind it yet'}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={pillCls(p.enforced ? 'good' : 'accent')}>{p.enforced ? 'enforced' : 'advisory'}</span>
                      <div className="s">{WHERE[p.where] || p.where}</div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </details>
  );
}

function Section({ c, show, decided, onDecided }: {
  c: Cat; show: Show; decided: Record<number, string>; onDecided: (id: number, state: string) => void;
}) {
  const lab = c.key === 'lab';
  const st = standings(c, decided);
  const items = c.items.filter((i) => {
    const { kind } = standing(i, decided);
    return show === 'all' || (show === 'needs' && kind === 'proposed') || (show === 'owed' && kind === 'owed');
  });
  // When filtering for actionable items ('needs' or 'owed'), hide live Lab rules and empty categories
  if (show !== 'all' && (lab || !items.length)) return null;
  return (
    <section className={cardCls(false, 'panel mt-4')} id={`company-${c.key}`}>
      <h2>{c.name}</h2>
      <p className="s panellead">{c.article} · {c.question} — {c.about}.</p>
      <div className="flex flex-wrap items-center gap-1.5 mt-1">
        <span className={pillCls('')} title="a recommendation until the board exists: proposal 91 asks for it">decides: {c.decider}</span>
        {lab
          ? <><span className={pillCls('good')}>{c.counts.enforced} enforced</span><span className={pillCls('accent')}>{(c.counts.live ?? 0) - (c.counts.enforced ?? 0)} advisory</span></>
          : KINDS.filter((k) => st[k]).map((k) => <span key={k} className={pillCls(KIND_TONE[k])} title={KIND_MEANS[k]}>{st[k]} {KIND_NAME[k]}</span>)}
      </div>
      {lab && c.groups ? <LabGroups groups={c.groups} /> : null}
      {!lab ? (
        items.length
          ? <ul className="list-none m-0 p-0 mt-2">{items.map((i) => <ItemRow key={i.key} i={i} decided={decided} onDecided={onDecided} />)}</ul>
          : <div className={`${emptyCls()} mt-2`}>no policy is recorded under this category yet</div>
      ) : null}
    </section>
  );
}

export function CompanyPolicy() {
  const { data, error } = useApi<Payload>('/api/liberty-machine/company', 60000);
  const [show, setShow] = useState<Show>('all');
  const [decided, setDecided] = useState<Record<number, string>>({});
  const onDecided = (id: number, state: string) => setDecided((d) => ({ ...d, [id]: state }));

  if (error && !data) return <section className={cardCls(false, 'panel')}><h2>The company&apos;s policy</h2><div className={emptyCls()}>the company&apos;s policy could not be read: {error}</div></section>;
  if (!data) return <section className={cardCls(false, 'panel')}><h2>The company&apos;s policy</h2><div className={emptyCls()}>reading the five categories…</div></section>;

  const cats = data.categories;
  const needs = cats.reduce((n, c) => n + c.items.filter((i) => standing(i, decided).kind === 'proposed').length, 0);
  const owed = cats.reduce((n, c) => n + c.items.filter((i) => standing(i, decided).kind === 'owed').length, 0);
  const visibleCats = show === 'all'
    ? cats
    : cats.filter((c) => c.key !== 'lab' && c.items.some((i) => {
      const { kind } = standing(i, decided);
      return (show === 'needs' && kind === 'proposed') || (show === 'owed' && kind === 'owed');
    }));

  return (
    <section id="company">
      <div className={cardCls(false, 'panel')}>
        <h2>The company&apos;s policy</h2>
        <p className="s panellead">Five categories, one for each article of the charter.</p>
        <p className="m-0">
          The company is a charity limited by guarantee with three directors, and the charter is its objects clause. The Liberty Machine
          runs it by policy: each article has a category, each category says the question it answers and who decides it, and every
          policy beneath it is either live in the machine, decided, proposed, owed, or said only in the charter. Lab is the machine&apos;s own
          rules, enforced at the gate; the other four are what the board must still write.
        </p>
        <p className="s mt-1 mb-0">
          Who decides is a recommendation: the company is not yet registered, so there is no board to sign, and the machine does not yet
          refuse a decision for want of the right signatures. Proposal 91 asks for the delegations that would make it so. Not legal advice.
        </p>
        <Overview cats={cats} decided={decided} onJump={show !== 'all' ? () => setShow('all') : undefined} />
        <div className="flex flex-wrap items-center gap-1.5 mt-3" role="group" aria-label="Filter what sits beneath the categories">
          <span className="s mr-1">show</span>
          <button type="button" className={toggleCls()} data-state={show === 'all' ? 'on' : 'off'} onClick={() => setShow('all')}>everything</button>
          <button type="button" className={toggleCls()} data-state={show === 'needs' ? 'on' : 'off'} onClick={() => setShow('needs')}>waiting on you · {needs}</button>
          <button type="button" className={toggleCls()} data-state={show === 'owed' ? 'on' : 'off'} onClick={() => setShow('owed')}>owed · {owed}</button>
        </div>
      </div>
      {visibleCats.length ? visibleCats.map((c) => (
        <Section key={c.key} c={c} show={show} decided={decided} onDecided={onDecided} />
      )) : (
        <div className={`${emptyCls()} mt-3`}>nothing under this filter</div>
      )}
    </section>
  );
}
