// The Liberty Machine (UI.md "Liberty Machine"), as a client island, a way in of its own (12 November, Justin: "need pages for
// each Liberty Machine system and then move it up a level out of expeditions into it's own top level item"). /ends-of-invention/liberty-machine is
// the overview, the five systems as image cards (LibertyMachineCards.tsx); /ends-of-invention/liberty-machine/operations … /ends-of-invention/liberty-machine/policy is one system's own page —
// S1 operations, S2 coordination, S3 control, S4 intelligence, S5 policy — with its band from the audit;
// S3's page carries the gate and the audit, S1's carries acquisition. The dense tables live
// in views/governance.ts. Between a system's band and its detail sits the queue's planning cycle
// (LibertyMachineCycle.tsx): the six steps on every tab, then that system's own part of the turn.

import { useEffect, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { emptyCls, toggleCls } from '@/lib/ui';
import { LIBERTY_MACHINE_SYSTEMS, libertyMachineHref, libertyMachineSystemOf } from '@/lib/nav';
import { routePath, sectionProps, useApi, useRoute } from '@/lib/useApi';
import { acquisitionHtml, controlHtml, s2Html, systemsHtml } from '@/scripts/views/governance';
import { DronePage, S1Drones } from './DroneFleet';
import { Checkpoints } from './Checkpoints';
import { LibertyMachineCards } from './LibertyMachineCards';
import { LibertyMachineCycle } from './LibertyMachineCycle';
import { CompanyPolicy } from './CompanyPolicy';
import { S5Feedback } from './S5Feedback';
import ProviderChamber from './ProviderChamber';
import LoginGate from '../LoginGate';

type View = 's1' | 's2' | 's3' | 's4' | 's5';
const INTRO: Record<View, string> = {
  s1: 'S1 is operations: the expeditions, the ships and the books they read. The band is S1’s live numbers; below it acquisition’s S1 — the intakes and every book’s verdict, newest first — because acquisition is a viable system of its own inside S1.',
  s2: 'S2 is coordination: one standing queue, two lanes (this Mac and a GPU hired from Vast.ai), one helm. It moves work without choosing it: the queue’s order is the order, the gate that judges a line is S3’s, the terms it sails within are S5’s. Every number is live; the last section says where the queue, the gate and the rules live.',
  s3: 'S3 is control: the gate every new voyage passes before it reads a page, the intake gate for books, and the audit (S3*) that looks again independently. The band is S3’s live numbers; the control detail follows, including acquisition’s S3, its intake gate and its audit.',
  s4: 'S4 is intelligence: the outside world — the foreign ships, their readings on our decks, and the arms the fleet is compared against. Below the band, acquisition’s S4: the sources, the Gutenberg catalogue and the legal ceiling.',
  s5: 'S5 is policy: Nothing Up’s identity. Above, the company’s five categories of policy, one for each article of the charter, and what sits beneath each; then the feedback the other systems send up and the provider chamber where verified compute earns a quadratic voice. Below: the machine’s own S5 — the week’s budget against its ceiling, the exceptions in force, the gate’s refusals as a worklist — and acquisition’s S5, the intake rules that serve the policies.',
};

const openInReader = async (id: string): Promise<void> => {
  const { openBook } = await import('@/lib/reader');
  await openBook(id);
};

// only a logged-in browser sees the Liberty Machine (13 November, lib/login.ts); anyone else gets the login form
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { ask } from '@/lib/ask';

function Governance({ initialPath }: { initialPath?: string }) {
  return <LoginGate what="the Liberty Machine"><GovernancePage initialPath={initialPath} /></LoginGate>;
}

function GovernancePage({ initialPath }: { initialPath?: string }) {
  const liveRoute = useRoute();
  const route = liveRoute !== '/' ? liveRoute : (initialPath || liveRoute);
  // null is the overview (/ends-of-invention/liberty-machine); a system's address is its own page
  const [view, setView] = useState<View | null>(() => libertyMachineSystemOf(initialPath || (typeof window !== 'undefined' ? routePath() : '/')));
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [retired, setRetired] = useState<Set<string>>(new Set());
  const [retireErr, setRetireErr] = useState('');

  useEffect(() => { setView(libertyMachineSystemOf(route)); }, [route]);
  useEffect(() => {
    const onPop = () => setView(libertyMachineSystemOf(routePath()));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // a drone's own page is not the system's: it reads /api/drones, not the audit
  const parts = route.split('/').filter(Boolean);
  const at = parts[0] === 'demiton' ? 1 : parts[0] === 'orbitals' && parts[1] === 'demiton' ? 2 : 0;
  const droneKey = parts[at] === 'liberty-machine' && parts[at + 1] === 'operations'
    && ['browser', 'email', 'phone'].includes(parts[at + 2] || '')
    ? parts[at + 2]
    : null;
  const isDrone = droneKey !== null;
  // the overview reads nothing: the audit is a system page's
  const on = view !== null && !isDrone;
  // S2's page reads its own, fast payload (/api/s2): the five systems' audit took fourteen seconds, so the band sat
  // on "reading the audit…" and the page that should explain coordination showed nothing at all (15 November)
  const wantsS2 = view === 's2';
  const wantsExps = on && view === 's1';
  const wantsAudit = on && (view === 's1' || view === 's3');
  const s2 = useApi<any>(wantsS2 ? '/api/s2' : null, 20000);
  // a dash server started before /api/s2 answers 404: fall back to the five systems' audit rather than lose the page
  const s2missing = Boolean(s2.error && /4\d\d/.test(String(s2.error)));
  const gov = useApi<any>(on && (!wantsS2 || s2missing) ? '/api/governance' : null, 30000);
  const exps = useApi<{ key: string; name: string }[]>(wantsExps ? '/api/expeditions' : null, 60000);
  // acquisition's own payload takes ~40 s (its library summary), so S2's page does not ask for it: its own S2
  // belongs to the Operations page, which is one link away rather than a dead quarter-hour at the foot of this one
  const acq = useApi<any>(on && !wantsS2 ? '/api/acquisition' : null, 30000);
  const au = useApi<any>(wantsAudit ? '/api/acquisition/audit' : null, 60000);

  const voyageName = Object.fromEntries((exps.data || []).map((x) => [x.key, x.name]));

  const band = wantsS2
    ? (s2missing ? (gov.data ? systemsHtml(gov.data, voyageName, open, 'S2') : '') : s2Html(s2.data))
    : view && gov.data ? systemsHtml(gov.data, voyageName, open, view.toUpperCase(), { policyTable: false, budgetLine: view !== 's5', retired }) : '';
  const control = view === 's3' && gov.data && acq.data && au.data ? controlHtml(gov.data, acq.data, au.data, open) : '';
  const acqReady = Boolean(acq.data) && (view !== 's1' || Boolean(au.data));
  const acqBand = view && view !== 's3' && acqReady ? acquisitionHtml(acq.data, au.data, open, view.toUpperCase()) : '';
  const below = control + acqBand;
  const bandError = wantsS2 && !s2missing ? s2.error : gov.error;
  const belowError = (wantsS2 ? null : acq.error) || (view === 's1' || view === 's3' ? au.error : null);

  const onClick = (e: ReactMouseEvent) => {
    const t = e.target as HTMLElement;
    const g = t.closest('[data-gov]') as HTMLElement | null;
    if (g) {
      e.preventDefault();
      const k = g.dataset.gov!;
      setOpen((prev) => { const n = new Set(prev); n.has(k) ? n.delete(k) : n.add(k); return n; });
      return;
    }
    // an exception retired from the S5 page (15 November): the policy governs every run again
    const r = t.closest('[data-retire]') as HTMLElement | null;
    if (r) {
      e.preventDefault();
      const policy = r.dataset.retire!;
      void (async () => {
        if (!(await ask({ title: `Retire the exception on “${policy}”?`, body: 'The policy will govern every run again.', ok: 'Retire it' }))) return;
        setRetireErr('');
        (r as HTMLButtonElement).disabled = true;
        try {
          const res = await fetch('/api/policy/exception/retire', {
            method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ policy }),
          });
          const body = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(body?.error || `HTTP ${res.status}`);
          setRetired((prev) => { const n = new Set(prev); n.add(policy); return n; });
        } catch (err) {
          (r as HTMLButtonElement).disabled = false;
          setRetireErr(`Could not retire “${policy}”: ${String((err as Error)?.message ?? err)}`);
        }
      })();
      return;
    }
    const b = t.closest('a[data-book]') as HTMLElement | null;
    if (b) { e.preventDefault(); void openInReader(b.dataset.book!); }
  };

  if (isDrone) {
    return (
      <div {...sectionProps('governance')}>
        <DronePage drone={droneKey ?? 'browser'} />
      </div>
    );
  }

  if (view === null) {
    return (
      <div {...sectionProps('governance')}>
        <h1>Liberty Machine <span className="q">how Thorp governs itself, as Beer's Viable System Model: five systems, each with a page of its own. Read-only: a policy is switched on or off by Justin</span></h1>
        <LibertyMachineCards />
      </div>
    );
  }
  const sys = LIBERTY_MACHINE_SYSTEMS.find((x) => x.key === view)!;

  return (
    <div {...sectionProps('governance')}>
      <h1>{sys.label} {sys.name} <span className="q">{view === 's5'
        ? "the company's five categories of policy, one for each article of the charter, and what sits beneath them; then the feedback the other systems send up, and S5's live numbers"
        : view === 's2'
          ? 'what coordination is doing now — the coordinator, the helm, each lane and why its next line waits — then what S2 is made of, and who may touch the queue'
          : "one of the Liberty Machine's five systems: what it does, its live numbers, and its part in the queue's planning cycle"}</span></h1>
      <nav className="pagejump" aria-label="Liberty Machine navigation">
        <span className="k">Systems</span>
        {LIBERTY_MACHINE_SYSTEMS.map((s) => (
          <a
            key={s.key}
            href={libertyMachineHref(s.key)}
            className={toggleCls()}
            data-state={s.key === view ? 'on' : 'off'}
            aria-current={s.key === view ? 'page' : undefined}
          >
            {s.label} {s.name}
          </a>
        ))}
        {view === 's5' ? (
          <>
            <span className="k ml-2">Jump</span>
            <a href="#proposals" className={toggleCls()}>Needs you</a>
            <a href="#company" className={toggleCls()}>Charter</a>
            <a href="#s5feedback" className={toggleCls()}>Feedback</a>
            <a href="#provider-chamber" className={toggleCls()}>Chamber</a>
            <a href="#s5-live" className={toggleCls()}>Exceptions</a>
            <a href="#libertymachinecycle" className={toggleCls()}>Envelope</a>
            <a href="#s5-intake" className={toggleCls()}>Intake</a>
          </>
        ) : null}
      </nav>
      {/* the fleet first (12 November, Justin: "the cards should be the first thing shown in this page"):
          S1's workers, the browser drone, the email drone and the phone drone, before the band's numbers */}
      {view === 's1' ? <S1Drones /> : null}
      {view === 's1' ? <Checkpoints /> : null}
      {view === 's5' ? <CompanyPolicy /> : null}
      {view === 's5' ? <S5Feedback /> : null}
      {view === 's5' ? <ProviderChamber /> : null}
      <div className="gview active" data-gview={view}>
        {view !== 's5' ? <p className="s gvintro">{INTRO[view]}</p> : null}
        <div id="govbands">
          <div id={view === 's5' ? 's5-live' : undefined}>
            {retireErr ? <p className="note" role="alert" style={{ color: 'var(--bad)' }}>{retireErr}</p> : null}
            {bandError && !band ? <div className={emptyCls()}>the Liberty Machine could not be read: {bandError}</div> : band ? <div onClick={onClick} dangerouslySetInnerHTML={{ __html: band }} /> : <div className={emptyCls()}>reading the audit…</div>}
          </div>
          {/* the queue's planning cycle: the six steps on every tab, then this system's own part of it */}
          <LibertyMachineCycle tab={view.toUpperCase() as 'S1' | 'S2' | 'S3' | 'S4' | 'S5'} />
          <div id={view === 's5' ? 's5-intake' : undefined}>
            {belowError && !below ? <div className={emptyCls()}>acquisition rules could not be read: {belowError}</div> : below ? <div onClick={onClick} dangerouslySetInnerHTML={{ __html: below }} /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export default withErrorBoundary(Governance, 'Governance');
