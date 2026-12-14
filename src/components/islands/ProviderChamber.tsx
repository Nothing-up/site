// The provider chamber (16 November): the first slice of the compute-for-voice design. Only Justin opens an
// epoch and files a proposal; a provider opens its ballot with the key he issues, sees its verified-compute
// credits, and spends them quadratically (v votes cost v²). The public chamber shows proposals and turnout,
// and the tally only after Justin closes the epoch. No money changes hands: credits are not transferable.

import { useEffect, useMemo, useRef, useState } from 'react';
import { btnCls, cardCls, emptyCls, fieldCls, pillCls } from '@/lib/ui';
import { useApi } from '@/lib/useApi';
import { useActiveWorkspace, useLogin } from '@/lib/login';
import { tok, fs, tint } from '@/lib/tokens';
import { api } from '@/lib/api';
import { Select } from '@/components/ui/select';

type Epoch = {
  epoch_id: number; opens_at: string; closes_at: string; work_from: string; work_to: string;
  credit_budget: number; status: 'open' | 'closed'; created_by: string;
};
type Proposal = { id: number; title: string; asks: string; why: string; area: string; filed_at: string; status: string };
type Result = { proposal_id: number; votes: number; providers: number; credits: number };
type Voice = { provider_id: string; name: string; kind: string; verified_units: number; credits: number; spent: number; balance: number };
type Provider = { provider_id: string; name: string; kind: string; hardware_match: string; active: boolean; has_key: boolean };
type Offer = { id: number; name: string; contact: string; hardware: string; gpus: number; availability: string; location: string; notes: string; status: string; created_at: string };
type Earnings = {
  days: string[]; series: { provider_id: string; name: string; credits: number[] }[];
  budget: number; opens_on: string; closes_on: string; work_from: string; work_to: string;
};
type Chamber = {
  epoch: Epoch | null;
  proposals: Proposal[];
  turnout: { providers: number; credits: number };
  results: Result[];
  voice: Voice[];
  earnings?: Earnings;
  providers: Provider[];
};
type Ledger = {
  provider: { provider_id: string; name: string; kind: string; hardware_match: string; active: boolean };
  epoch: Epoch | null;
  voice: { verified_units: number; credits: number; spent: number; balance: number } | null;
  runs: { run_id: string; name: string; started: string; tokens: number; weight: number }[];
  ballots: { proposal_id: number; title: string; votes: number; cost: number; updated_at: string | null }[];
};
type Ballot = {
  epoch: Epoch;
  provider: string;
  verified_units: number;
  credits: number;
  spent: number;
  remaining: number;
  proposals: (Proposal & { votes: number; cost: number })[];
};

const when = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};
const units = (n: number): string => (n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(n));
const money = (n: number): string => n.toLocaleString();

const post = <T = unknown>(url: string, body: unknown): Promise<T> => api.post<T>(url, body, { credentials: 'same-origin', allowEmpty: true });

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function ProviderChamber({ publicPage = false }: { publicPage?: boolean }) {
  const login = useLogin();
  const { orgs, activeOrg } = useActiveWorkspace(login);
  const admin = !!login?.logged_in && !publicPage;
  const linkedOrg = useMemo(() => {
    if (activeOrg?.provider_id) return activeOrg;
    return orgs.find((o) => Boolean(o.provider_id)) ?? null;
  }, [activeOrg, orgs]);
  const [nonce, setNonce] = useState(0);
  const [offerNonce, setOfferNonce] = useState(0);
  const { data, error } = useApi<Chamber>(`/api/governance/chamber${nonce ? `?n=${nonce}` : ''}`, 15000);
  const offers = useApi<{ offers: Offer[] }>(`/api/marketplace/offers${offerNonce ? `?n=${offerNonce}` : ''}`, 30000, admin);
  const refresh = () => setNonce((n) => n + 1);
  const epoch = data?.epoch || null;
  const open = epoch?.status === 'open';
  const results = useMemo(() => new Map((data?.results || []).map((r) => [r.proposal_id, r])), [data?.results]);

  // the admin's forms
  const [days, setDays] = useState(14);
  const [budget, setBudget] = useState(10_000);
  const [workDays, setWorkDays] = useState(30);
  const [title, setTitle] = useState('');
  const [asks, setAsks] = useState('');
  const [why, setWhy] = useState('');
  const [area, setArea] = useState('');
  const [pid, setPid] = useState('');
  const [pname, setPname] = useState('');
  const [pmatch, setPmatch] = useState('');
  const [issued, setIssued] = useState<{ provider: string; token: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [ledger, setLedger] = useState<Ledger | null>(null);
  const chart = useRef<HTMLDivElement | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // the provider's ballot
  const [provider, setProvider] = useState('');
  const [token, setToken] = useState('');
  const [ballot, setBallot] = useState<Ballot | null>(null);
  const [votes, setVotes] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState('');

  useEffect(() => {
    if (ballot) setVotes(Object.fromEntries(ballot.proposals.map((p) => [p.id, p.votes])));
  }, [ballot]);

  useEffect(() => {
    const e = data?.earnings;
    const el = chart.current;
    if (!e || !el || !e.days.length) return;
    let live = true;
    void import('@/lib/echarts').then(({ echartsPlot }) => {
      if (!live) return;
      const colours = [tok('brass'), tok('sky-8'), tok('green-9'), tok('violet-1')];
      const series = e.series.map((p, i) => ({
        name: p.name,
        type: 'line',
        stack: 'credits',
        smooth: false,
        showSymbol: false,
        lineStyle: { width: 1.5, color: colours[i % colours.length] },
        itemStyle: { color: colours[i % colours.length] },
        areaStyle: { opacity: 0.18 },
        data: p.credits,
        ...(i === 0 ? {
          markLine: {
            silent: true, symbol: 'none',
            lineStyle: { color: tok('brass'), type: 'dashed', width: 1 },
            label: { formatter: `budget ${e.budget.toLocaleString()}`, color: tok('brass'), position: 'insideEndTop' },
            data: [{ yAxis: e.budget }],
          },
          markArea: {
            silent: true,
            itemStyle: { color: tint('brass', 0.06) },
            label: { show: true, position: 'insideTop', color: tok('brass'), fontSize: fs('2xs'), formatter: 'voting open' },
            data: [[{ xAxis: e.opens_on }, { xAxis: e.closes_on }]],
          },
        } : {}),
      }));
      void echartsPlot(el, {
        backgroundColor: 'transparent',
        animation: false,
        grid: { left: 52, right: 26, top: 30, bottom: 44 },
        legend: { top: 0, textStyle: { color: tok('vellum'), fontSize: fs('xs') }, itemWidth: 14, itemHeight: 8 },
        tooltip: {
          trigger: 'axis',
          backgroundColor: tok('bg'), borderColor: tok('wood-11'), textStyle: { color: tok('parchment'), fontSize: fs('xs') },
          formatter: (rows: Array<{ axisValue?: string; marker?: string; seriesName?: string; value?: number | string }>) => {
            const at = rows?.[0]?.axisValue ?? '';
            const lines = rows.map((r) => `${r.marker}${r.seriesName}: <b>${Number(r.value).toLocaleString()}</b>`);
            const total = rows.reduce((n, r) => n + Number(r.value || 0), 0);
            return `<b>${at}</b><br/>${lines.join('<br/>')}<br/><span style="color:var(--brass)">total ${total.toLocaleString()} / ${e.budget.toLocaleString()}</span>`;
          },
        },
        xAxis: {
          type: 'category', data: e.days, boundaryGap: false,
          axisLine: { lineStyle: { color: tok('wood-11') } },
          axisLabel: { color: tok('grey-6'), fontSize: fs('2xs'), formatter: (v: string) => v.slice(5) },
        },
        yAxis: {
          type: 'value', name: 'credits', nameTextStyle: { color: tok('grey-6'), fontSize: fs('2xs') },
          splitLine: { lineStyle: { color: tint('white', 0.06) } },
          axisLabel: { color: tok('grey-6'), fontSize: fs('2xs') },
        },
        series,
      });
    }).catch((e) => console.error('chamber chart failed', e));
    return () => { live = false; };
  }, [data?.earnings]);

  const act = async (label: string, fn: () => Promise<unknown>): Promise<void> => {
    setBusy(label); setErr(''); setMsg('');
    try {
      await fn();
    } catch (e) {
      setErr(String((e as Error)?.message ?? e));
    } finally {
      setBusy('');
    }
  };

  if (error && !data) return <section className={cardCls(false, 'panel')}><h2>The provider chamber</h2><div className={emptyCls()}>the chamber could not be read: {error}</div></section>;
  if (!data) return <section className={cardCls(false, 'panel')}><h2>The provider chamber</h2><div className={emptyCls()}>reading the chamber…</div></section>;

  const unlock = () => act('unlock', async () => {
    const b = await post<Ballot>('/api/governance/ballot', { provider, token });
    setBallot(b);
    setMsg('');
  });

  const unlockWithSession = (providerId: string) => act('unlock', async () => {
    const b = await post<Ballot>('/api/governance/ballot', { provider: providerId });
    setBallot(b);
    setMsg('');
  });

  const saveVote = (p: Proposal) => act(`vote-${p.id}`, async () => {
    if (!ballot) return;
    const payload: Record<string, unknown> = { provider: ballot.provider, proposal: p.id, votes: votes[p.id] || 0 };
    if (token) payload.token = token;
    const b = await post<Ballot>('/api/governance/vote', payload);
    setBallot(b);
    setMsg(`saved: ${p.title}`);
  });

  const openEpoch = () => act('epoch', async () => {
    await post('/api/governance/epoch', { days, budget, work_days: workDays });
    setMsg('epoch opened; credits are snapshotted from the work window');
    refresh();
  });
  const closeEpoch = () => act('close', async () => {
    await post('/api/governance/close', {});
    setMsg('epoch closed; the tally is now public');
    refresh();
  });
  const fileProposal = () => act('proposal', async () => {
    await post('/api/governance/proposal', { title, asks, why, area });
    setTitle(''); setAsks(''); setWhy(''); setArea('');
    setMsg('proposal filed; it is on the ballot');
    refresh();
  });
  const addProvider = () => act('provider', async () => {
    await post('/api/governance/provider', { provider: pid, name: pname, hardware_match: pmatch });
    setPid(''); setPname(''); setPmatch('');
    setMsg('provider added');
    refresh();
  });
  const openLedger = (provider_id: string) => act(`ledger-${provider_id}`, async () => {
    const r = await fetch(`/api/governance/voice?provider=${encodeURIComponent(provider_id)}`);
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(body?.error || `${r.status}`);
    setLedger(body as Ledger);
  });
  const issue = (provider_id: string) => act(`token-${provider_id}`, async () => {
    const r = await post<{ provider: string; token: string }>('/api/governance/provider/token', { provider: provider_id });
    setIssued(r); setCopied(false); setMsg('ballot key issued; it is shown once');
    refresh();
  });
  const copyIssued = () => {
    if (!issued) return;
    void navigator.clipboard?.writeText(issued.token).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  };
  const triage = (offer: Offer, status: string) => act(`offer-${offer.id}`, async () => {
    await post('/api/marketplace/offers/status', { id: offer.id, status });
    setMsg(`offer from ${offer.name}: ${status}`);
    offersRefresh();
  });
  const offersRefresh = () => setOfferNonce((n) => n + 1);

  return (
    <section className={cardCls(false, 'panel')} id="provider-chamber">
      <h2>{publicPage ? 'The open epoch' : 'The provider chamber'}</h2>
      <p className="s panellead">
        Verified compute buys a governance voice, not money; a vote costs votes² credits. The commercial model for contributed compute is not settled. Only Justin opens an epoch and files a proposal. <a href="/provider-chamber">The provider ballot page →</a>
      </p>

      {!epoch ? (
        <div className={emptyCls()}>No vote epoch is open. {admin ? 'Open one below.' : 'Ask Justin to open one.'}</div>
      ) : (
        <>
          <div className="govstats">
            <div className="govstat"><b>#{epoch.epoch_id}</b><span>{epoch.status} epoch</span></div>
            <div className="govstat"><b>{money(epoch.credit_budget)}</b><span>credits in the budget</span></div>
            <div className="govstat"><b>{when(epoch.closes_at)}</b><span>closes</span></div>
            <div className="govstat"><b>{data.turnout.providers}</b><span>providers voting</span></div>
            <div className="govstat"><b>{money(data.turnout.credits)}</b><span>credits spent</span></div>
          </div>
          <p className="note">
            Work window {when(epoch.work_from)} → {when(epoch.work_to)}. Credits were snapshotted when the epoch opened; they expire when it closes.
          </p>

          <h3 className="mt">Voice <span className="s">· verified work, credits earned, credits spent; a provider&apos;s balance is public, its ballot key is only needed to spend it</span></h3>
          <div className="scroll">
            <table data-nosort>
              <thead><tr><th>provider</th><th>verified tokens</th><th>credits</th><th>spent</th><th>balance</th><th></th></tr></thead>
              <tbody>
                {(data.voice || []).map((v) => (
                  <tr key={v.provider_id}>
                    <td><b>{v.name}</b> <span className="s">{v.provider_id}</span>{v.provider_id === 'this-mac' ? <> <span className={pillCls('accent')}>your Mac</span></> : null}</td>
                    <td className="num">{units(v.verified_units)}</td>
                    <td className="num">{money(v.credits)}</td>
                    <td className="num">{money(v.spent)}</td>
                    <td className="num"><b>{money(v.balance)}</b></td>
                    <td><button type="button" className={btnCls('ghost')} disabled={!!busy} onClick={() => openLedger(v.provider_id)}>{busy === `ledger-${v.provider_id}` ? 'reading…' : 'ledger →'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {ledger ? (
            <div className={cardCls(false, 'panel')} style={{ marginTop: 12 }}>
              <h4 className="m-0">{ledger.provider.name} <span className="s">· the credit ledger for epoch #{ledger.epoch?.epoch_id}</span> <button type="button" className={btnCls('ghost')} onClick={() => setLedger(null)}>close</button></h4>
              {ledger.voice ? <p className="note">verified <b>{units(ledger.voice.verified_units)}</b> tokens · earned <b>{money(ledger.voice.credits)}</b> credits · spent <b>{money(ledger.voice.spent)}</b> · balance <b>{money(ledger.voice.balance)}</b></p> : <p className="note">no voice in this epoch</p>}
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <div className="k">Earned by</div>
                  <div className="scroll"><table data-nosort><thead><tr><th>run</th><th>started</th><th>tokens</th><th>weight</th></tr></thead><tbody>
                    {ledger.runs.map((r) => <tr key={r.run_id}><td><code>{r.run_id.slice(0, 10)}</code> {r.name || ''}</td><td className="s">{when(r.started)}</td><td className="num">{units(r.tokens)}</td><td className="num">{money(r.weight)}</td></tr>)}
                  </tbody></table></div>
                </div>
                <div>
                  <div className="k">Spent on</div>
                  <div className="scroll"><table data-nosort><thead><tr><th>proposal</th><th>votes</th><th>cost</th></tr></thead><tbody>
                    {ledger.ballots.length ? ledger.ballots.map((b) => <tr key={b.proposal_id}><td>#{b.proposal_id} {b.title}</td><td className="num">{b.votes}</td><td className="num">{money(b.cost)}</td></tr>) : <tr><td className="s" colSpan={3}>no ballots yet</td></tr>}
                  </tbody></table></div>
                </div>
              </div>
            </div>
          ) : null}

          {data.earnings ? (
            <div className="mt-4">
              <h3 className="m-0">Earnings against the epoch <span className="s">· cumulative credits by provider across the work window; the dashed line is the epoch budget, the band is the voting window</span></h3>
              <div ref={chart} style={{ width: '100%', height: 300 }} role="img" aria-label="cumulative voting credits by provider against the epoch budget" />
              <p className="note">The work window is {data.earnings.work_from} → {data.earnings.work_to}; the voting window is {data.earnings.opens_on} → {data.earnings.closes_on}. Credits stop accruing when the work window closes; the balance is what remains after ballots.</p>
            </div>
          ) : null}

          <h3 className="mt">On the ballot <span className="s">· {data.proposals.length} open proposal{data.proposals.length === 1 ? '' : 's'}; the tally is public after the epoch closes</span></h3>
          {!data.proposals.length ? <div className={emptyCls()}>No proposal is on this ballot yet.</div> : (
            <div className="scroll">
              <table data-nosort>
                <thead><tr><th>proposal</th><th>asks</th><th>area</th>{epoch.status === 'closed' ? <th>votes</th> : null}</tr></thead>
                <tbody>
                  {data.proposals.map((p) => (
                    <tr key={p.id}>
                      <td><b>#{p.id}</b> {p.title}</td>
                      <td>{p.asks}</td>
                      <td className="s">{p.area || '—'}</td>
                      {epoch.status === 'closed' ? (
                        <td className="num">{results.get(p.id)?.votes ?? 0} <span className="s">· {results.get(p.id)?.providers ?? 0} providers</span></td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {open ? (
            admin ? (
              <details className="mt-4">
                <summary className="s cursor-pointer">Provider ballot unlock (external providers vote on <a href="/provider-chamber">/provider-chamber</a>)</summary>
                <div className="mt-2">
                  {!ballot ? (
                    <div className="flex flex-wrap items-end gap-2 mt-2">
                      <label className="s">provider<br />
                        <Select className={fieldCls('min-w-40')} value={provider} onChange={(e) => setProvider(e.target.value)}>
                          <option value="">choose…</option>
                          {data.providers.filter((p) => p.active).map((p) => <option key={p.provider_id} value={p.provider_id}>{p.name}</option>)}
                        </Select>
                      </label>
                      <label className="s">ballot key<br />
                        <input className={fieldCls('min-w-64')} type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="the key shown once by Justin" autoComplete="off" />
                      </label>
                      <button type="button" className={btnCls('default')} disabled={!!busy || !provider || !token} onClick={unlock}>{busy === 'unlock' ? 'opening…' : 'open ballot'}</button>
                      <span className="s">the key stays in this page; it is not stored.</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span className={pillCls('accent')}>{ballot.provider}</span>
                        <span className="s">{units(ballot.verified_units)} verified tokens · <b>{money(ballot.credits)}</b> credits · <b>{money(ballot.remaining)}</b> left</span>
                        <button type="button" className={btnCls('ghost')} onClick={() => { setBallot(null); setToken(''); }}>lock</button>
                      </div>
                      <div className="scroll mt-2">
                        <table data-nosort>
                          <thead><tr><th>proposal</th><th>votes</th><th>cost</th><th>left after</th><th></th></tr></thead>
                          <tbody>
                            {ballot.proposals.map((p) => {
                              const v = votes[p.id] ?? p.votes;
                              const c = v * v;
                              const left = ballot.credits - (ballot.spent - p.cost + c);
                              return (
                                <tr key={p.id}>
                                  <td><b>#{p.id}</b> {p.title}<div className="s">{p.asks}</div></td>
                                  <td><input className={fieldCls('w-20')} type="number" min={0} step={1} value={v} onChange={(e) => setVotes((x) => ({ ...x, [p.id]: Math.max(0, Math.floor(Number(e.target.value) || 0)) }))} aria-label={`votes for proposal ${p.id}`} /></td>
                                  <td className="num">{money(c)}</td>
                                  <td className={`num${left < 0 ? ' s' : ''}`} style={left < 0 ? { color: 'var(--bad)' } : undefined}>{money(left)}</td>
                                  <td><button type="button" className={btnCls('outline')} disabled={!!busy || left < 0 || v === p.votes} onClick={() => saveVote(p)}>{busy === `vote-${p.id}` ? 'saving…' : 'save'}</button></td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      <p className="note">v votes cost v² credits. Credits are earned from verified work in the epoch&apos;s window, never bought; they cannot be transferred.</p>
                    </>
                  )}
                </div>
              </details>
            ) : (
              <div className="mt-4">
                <h3 className="m-0">
                  Your ballot{' '}
                  <span className="s">
                    · {linkedOrg ? `signed in as ${linkedOrg.name} (${linkedOrg.role})` : 'sign in with your Compute Partner account to vote'}
                  </span>
                </h3>
                {!ballot ? (
                  <div style={{ display: 'grid', gap: 12, marginTop: 10 }}>
                    {linkedOrg?.provider_id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          className={btnCls('default')}
                          disabled={!!busy}
                          onClick={() => void unlockWithSession(linkedOrg.provider_id!)}
                        >
                          {busy === 'unlock' ? 'Opening…' : `Open ${linkedOrg.name} ballot`}
                        </button>
                        <span className="s">Authenticated via your Compute Partner session — no separate key required.</span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          className={btnCls('default')}
                          href="/login?next=/partner"
                          style={{ textDecoration: 'none' }}
                        >
                          Sign in to Compute Partner Portal →
                        </a>
                        <span className="s">Data centre partners vote directly from their org account.</span>
                      </div>
                    )}
                    <details>
                      <summary className="s cursor-pointer">Or open with a legacy ballot key</summary>
                      <div className="flex flex-wrap items-end gap-2 mt-2">
                        <label className="s">provider<br />
                          <Select className={fieldCls('min-w-40')} value={provider} onChange={(e) => setProvider(e.target.value)}>
                            <option value="">choose…</option>
                            {data.providers.filter((p) => p.active).map((p) => <option key={p.provider_id} value={p.provider_id}>{p.name}</option>)}
                          </Select>
                        </label>
                        <label className="s">ballot key<br />
                          <input className={fieldCls('min-w-64')} type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="legacy ballot key" autoComplete="off" />
                        </label>
                        <button type="button" className={btnCls('outline')} disabled={!!busy || !provider || !token} onClick={unlock}>{busy === 'unlock' ? 'opening…' : 'open ballot'}</button>
                      </div>
                    </details>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className={pillCls('accent')}>{ballot.provider}</span>
                      <span className="s">{units(ballot.verified_units)} verified tokens · <b>{money(ballot.credits)}</b> credits · <b>{money(ballot.remaining)}</b> left</span>
                      <button type="button" className={btnCls('ghost')} onClick={() => { setBallot(null); setToken(''); }}>lock</button>
                    </div>
                    <div className="scroll mt-2">
                      <table data-nosort>
                        <thead><tr><th>proposal</th><th>votes</th><th>cost</th><th>left after</th><th></th></tr></thead>
                        <tbody>
                          {ballot.proposals.map((p) => {
                            const v = votes[p.id] ?? p.votes;
                            const c = v * v;
                            const left = ballot.credits - (ballot.spent - p.cost + c);
                            return (
                              <tr key={p.id}>
                                <td><b>#{p.id}</b> {p.title}<div className="s">{p.asks}</div></td>
                                <td><input className={fieldCls('w-20')} type="number" min={0} step={1} value={v} onChange={(e) => setVotes((x) => ({ ...x, [p.id]: Math.max(0, Math.floor(Number(e.target.value) || 0)) }))} aria-label={`votes for proposal ${p.id}`} /></td>
                                <td className="num">{money(c)}</td>
                                <td className={`num${left < 0 ? ' s' : ''}`} style={left < 0 ? { color: 'var(--bad)' } : undefined}>{money(left)}</td>
                                <td><button type="button" className={btnCls('outline')} disabled={!!busy || left < 0 || v === p.votes} onClick={() => saveVote(p)}>{busy === `vote-${p.id}` ? 'saving…' : 'save'}</button></td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <p className="note">v votes cost v² credits. Credits are earned from verified work in the epoch&apos;s window, never bought; they cannot be transferred.</p>
                  </>
                )}
              </div>
            )
          ) : null}
        </>
      )}

      {msg ? <p className="note" style={{ color: 'var(--good)' }}>{msg}</p> : null}
      {err ? <p className="note" style={{ color: 'var(--bad)' }}>{err}</p> : null}

      {admin ? (
        <details className="mt-4" open>
          <summary className="s cursor-pointer">Justin&apos;s side: open an epoch, file a proposal, issue a ballot key</summary>
          <div className="grid gap-3 mt-3">
            <div className="flex flex-wrap items-end gap-2">
              <b className="mr-1">Epoch</b>
              <label className="s">days<br /><input className={fieldCls('w-20')} type="number" min={1} value={days} onChange={(e) => setDays(Number(e.target.value) || 1)} /></label>
              <label className="s">budget<br /><input className={fieldCls('w-24')} type="number" min={1} value={budget} onChange={(e) => setBudget(Number(e.target.value) || 1)} /></label>
              <label className="s">work days<br /><input className={fieldCls('w-20')} type="number" min={1} value={workDays} onChange={(e) => setWorkDays(Number(e.target.value) || 1)} /></label>
              <button type="button" className={btnCls('outline')} disabled={!!busy || open} onClick={openEpoch} title={open ? 'close the open epoch first' : 'snapshot credits and open the ballot'}>{busy === 'epoch' ? 'opening…' : 'open epoch'}</button>
              <button type="button" className={btnCls('ghost')} disabled={!!busy || !open} onClick={closeEpoch}>{busy === 'close' ? 'closing…' : 'close and tally'}</button>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <b className="mr-1">Proposal</b>
              <input className={fieldCls('min-w-52')} placeholder="title" value={title} onChange={(e) => setTitle(e.target.value)} />
              <input className={fieldCls('min-w-64')} placeholder="what it asks" value={asks} onChange={(e) => setAsks(e.target.value)} />
              <input className={fieldCls('min-w-52')} placeholder="area (e.g. fleet: tools)" value={area} onChange={(e) => setArea(e.target.value)} />
              <input className={fieldCls('min-w-64')} placeholder="why (optional)" value={why} onChange={(e) => setWhy(e.target.value)} />
              <button type="button" className={btnCls('outline')} disabled={!!busy || !open || !title.trim() || !asks.trim()} onClick={fileProposal}>{busy === 'proposal' ? 'filing…' : 'file proposal'}</button>
            </div>

            <div>
              <b>Providers</b>
              <div className="scroll mt-1">
                <table data-nosort>
                  <thead><tr><th>provider</th><th>kind</th><th>hardware match</th><th>key</th><th></th></tr></thead>
                  <tbody>
                    {data.providers.map((p) => (
                      <tr key={p.provider_id}>
                        <td><b>{p.name}</b> <span className="s">{p.provider_id}</span></td>
                        <td className="s">{p.kind}</td>
                        <td><code>{p.hardware_match}</code></td>
                        <td>{p.has_key ? <span className={pillCls('good')}>issued</span> : <span className={pillCls('')}>none</span>}</td>
                        <td><button type="button" className={btnCls('ghost')} disabled={!!busy} onClick={() => issue(p.provider_id)}>{busy === `token-${p.provider_id}` ? 'issuing…' : 'issue ballot key'}</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {issued ? (
                <p className="note flex flex-wrap items-center gap-2">
                  <span>Key for <b>{issued.provider}</b> (shown once): <code>{issued.token}</code></span>
                  <button type="button" className={btnCls('outline')} onClick={copyIssued}>{copied ? 'copied' : 'copy key'}</button>
                </p>
              ) : null}
              <div className="flex flex-wrap items-end gap-2 mt-2">
                <b className="mr-1">Add provider</b>
                <input className={fieldCls('w-36')} placeholder="id" value={pid} onChange={(e) => setPid(e.target.value)} />
                <input className={fieldCls('w-44')} placeholder="name" value={pname} onChange={(e) => setPname(e.target.value)} />
                <input className={fieldCls('w-52')} placeholder="hardware match, e.g. %vast.ai%" value={pmatch} onChange={(e) => setPmatch(e.target.value)} />
                <button type="button" className={btnCls('outline')} disabled={!!busy || !pid || !pname || !pmatch} onClick={addProvider}>{busy === 'provider' ? 'adding…' : 'add provider'}</button>
              </div>
            </div>
            <div>
              <b>Idle-compute offers</b> <span className="s">from So Much for Subtlety; a lead, not a provider yet</span>
              <div className="scroll mt-1">
                <table data-nosort>
                  <thead><tr><th>offer</th><th>hardware</th><th>GPUs</th><th>when</th><th>status</th><th></th></tr></thead>
                  <tbody>
                    {(offers.data?.offers || []).map((o) => (
                      <tr key={o.id}>
                        <td><b>{o.name}</b><div className="s">{o.contact}{o.location ? ` · ${o.location}` : ''}</div>{o.notes ? <div className="s">{o.notes}</div> : null}</td>
                        <td>{o.hardware}</td>
                        <td className="num">{o.gpus}</td>
                        <td className="s">{o.availability || '—'}<div className="s">{when(o.created_at)}</div></td>
                        <td><span className={pillCls(o.status === 'new' ? 'accent' : o.status === 'onboarded' ? 'good' : o.status === 'declined' ? 'bad' : '')}>{o.status}</span></td>
                        <td>
                          <button type="button" className={btnCls('ghost')} disabled={!!busy} onClick={() => triage(o, 'contacted')}>contacted</button>{' '}
                          <button type="button" className={btnCls('ghost')} disabled={!!busy} onClick={() => triage(o, 'onboarded')}>onboarded</button>{' '}
                          <button type="button" className={btnCls('ghost')} disabled={!!busy} onClick={() => triage(o, 'declined')}>declined</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!offers.data?.offers?.length ? <p className="note">no offers yet.</p> : null}
            </div>
            <p className="note">Credits are read from <code>s1.runs</code>: finished runs in the work window, matched to a provider by the hardware pattern, weighted by training tokens. A provider that earned no verified tokens gets no credits. The tally is advisory; S5's proposals still wait on your signature.</p>
          </div>
        </details>
      ) : null}
    </section>
  );
}

export default withErrorBoundary(ProviderChamber, 'ProviderChamber');
