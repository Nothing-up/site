// Compute Partner Portal (/partner):
// Invite-led, org-scoped workspace for Australian data centres monitoring GPU utilisation,
// active training/inference workloads, verified compute credits, governance voting, and team access.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { TabNav } from '@/components/TabNav';
import { LoginForm } from '@/components/LoginGate';
import ProviderChamber from '@/components/islands/ProviderChamber';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import {
  fetchPartnerOverview,
  inviteOrgMember,
  isDataCentrePartner,
  listOrgMembers,
  revokeOrgMember,
  updateOrgMemberRole,
  useActiveWorkspace,
  useLogin,
  type OrgMemberInfo,
  type OrgRole,
  type PartnerOverview,
} from '@/lib/login';
import { btnCls, cardCls, emptyCls, fieldCls, pillCls } from '@/lib/ui';
import { sectionProps } from '@/lib/useApi';
import { Select } from '@/components/ui/select';

type Tab = 'utilisation' | 'governance' | 'team';

const fmtNum = (n: number): string => n.toLocaleString();
const fmtUnits = (n: number): string =>
  n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(n);

const MODE_LABELS: Record<string, string> = {
  mode_b_bridge: 'Slurm · Mode B Bridge',
  mode_a_rest: 'Slurm · Mode A REST',
  mode_a_ssh: 'Slurm · Mode A SSH',
  static_ssh: 'Static SSH Pool',
};

const ROLE_DESCRIPTIONS: Record<OrgRole, string> = {
  admin: 'Admin — manage team, governance ballots, and commercial settings',
  ops: 'Ops — monitor fleet utilisation, node health, and workload telemetry',
  viewer: 'Viewer / Finance — read-only utilisation and credit reports',
};

function UtilisationTab({ orgId }: { orgId?: string }) {
  const [overview, setOverview] = useState<PartnerOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    let live = true;
    setLoading(true);
    setErr('');
    fetchPartnerOverview(orgId)
      .then((d) => { if (live) setOverview(d); })
      .catch((e: unknown) => { if (live) setErr(String((e as Error)?.message ?? e)); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [orgId]);

  if (loading) {
    return <section className={cardCls(false, 'panel')}><p className="note">Loading live fleet utilisation…</p></section>;
  }

  if (err && !overview) {
    return (
      <section className={cardCls(false, 'panel')}>
        <h2>Fleet Utilisation <span className="note">live Slurm &amp; SSH node telemetry &amp; active workloads</span></h2>
        <div className={emptyCls()}>
          Telemetry is not reporting yet for this organisation ({err}). Once your Slurm scavenger partition (Mode A push or Mode B outbound bridge) or SSH GPU nodes connect to the scheduler, live utilisation, active training/inference jobs, and verified token counts appear here automatically.
        </div>
        <div className="mt">
          <a href="/partners/compute#integration-architecture" className={btnCls('outline')} style={{ textDecoration: 'none' }}>
            View Slurm &amp; SSH integration guide →
          </a>
        </div>
      </section>
    );
  }

  if (!overview) return null;

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section className={cardCls(false, 'panel')}>
        <h2>
          Live Compute Utilisation{' '}
          <span className="note">
            {overview.org.name}
            {overview.updated_at ? ` · updated ${new Date(overview.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
          </span>
        </h2>

        <div className="govstats mt">
          <div className="govstat">
            <b style={{ color: overview.utilisation_pct >= 50 ? 'var(--good)' : 'var(--accent)' }}>
              {Math.round(overview.utilisation_pct)}%
            </b>
            <span>fleet utilisation</span>
          </div>
          <div className="govstat">
            <b>{overview.gpus_active} / {overview.gpus_total}</b>
            <span>active GPUs</span>
          </div>
          <div className="govstat">
            <b>{overview.gpu_hours_month.toFixed(1)}h</b>
            <span>GPU-hours this month</span>
          </div>
          <div className="govstat">
            <b>{overview.training_jobs_active} / {overview.inference_jobs_active}</b>
            <span>training / inference jobs</span>
          </div>
          <div className="govstat">
            <b>{fmtUnits(overview.verified_tokens)}</b>
            <span>verified tokens</span>
          </div>
          <div className="govstat">
            <b>{fmtNum(overview.credits_balance)}</b>
            <span>governance credits left</span>
          </div>
        </div>
      </section>

      <section className={cardCls(false, 'panel')}>
        <h2>Clusters &amp; Nodes <span className="note">attached Slurm scavenger partitions &amp; SSH GPU hosts reporting to the Nothing Up scheduler</span></h2>
        {!overview.nodes.length ? (
          <div className={emptyCls()}>No Slurm clusters or SSH GPU nodes attached to this organisation yet.</div>
        ) : (
          <div className="scroll mt">
            <table data-nosort>
              <thead>
                <tr>
                  <th>Cluster / Node</th>
                  <th>Facility</th>
                  <th>Integration</th>
                  <th>Hardware</th>
                  <th>Active / Idle GPUs</th>
                  <th>PUE</th>
                  <th>Status</th>
                  <th>Current workload</th>
                </tr>
              </thead>
              <tbody>
                {overview.nodes.map((n) => (
                  <tr key={n.id}>
                    <td>
                      <b>{n.name}</b>
                      {n.partition ? <div className="s mono">partition: {n.partition}</div> : null}
                    </td>
                    <td className="s">{n.facility}</td>
                    <td className="s">
                      <span className={pillCls(n.scheduler === 'slurm' ? 'accent' : 'muted')}>
                        {MODE_LABELS[n.integration_mode || ''] || (n.scheduler === 'slurm' ? 'Slurm' : 'Static SSH')}
                      </span>
                      {n.scheduler === 'slurm' && n.heartbeat_fresh !== null && n.heartbeat_fresh !== undefined ? (
                        <div className="s" style={{ marginTop: 2, color: n.heartbeat_fresh ? 'var(--good)' : 'var(--muted)' }}>
                          {n.heartbeat_fresh ? 'heartbeat live' : 'heartbeat stale'}
                        </div>
                      ) : null}
                    </td>
                    <td>{n.gpu_model}</td>
                    <td className="num">
                      {n.gpus_active} / {n.gpus_total}
                      {n.gpus_idle !== null && n.gpus_idle !== undefined ? (
                        <span className="s"> ({n.gpus_idle} idle)</span>
                      ) : null}
                    </td>
                    <td className="num s">{n.pue ? n.pue.toFixed(2) : '—'}</td>
                    <td>
                      <span className={pillCls(n.status === 'online' ? 'good' : n.status === 'draining' ? 'accent' : 'muted')}>
                        {n.status}
                      </span>
                    </td>
                    <td className="s">{n.active_job || 'idle · ready for queue'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function TeamTab({ orgId, canManage }: { orgId: string; canManage: boolean }) {
  const [members, setMembers] = useState<OrgMemberInfo[] | null>(null);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<OrgRole>('ops');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    setErr('');
    try {
      setMembers(await listOrgMembers(orgId));
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }, [orgId]);

  useEffect(() => { void load(); }, [load]);

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setErr('');
    setMsg('');
    try {
      const created = await inviteOrgMember(orgId, email.trim(), role);
      setMembers((prev) => [created, ...(prev ?? [])]);
      setEmail('');
      setMsg(`Invite sent to ${created.email} (${created.role}). They sign in with a 6-digit email code — no SSO setup required.`);
    } catch (x) {
      setErr(String((x as Error)?.message ?? x));
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (memberId: string, nextRole: OrgRole) => {
    setBusy(true);
    setErr('');
    try {
      await updateOrgMemberRole(orgId, memberId, nextRole);
      setMembers((prev) => (prev ?? []).map((m) => (m.id === memberId ? { ...m, role: nextRole } : m)));
    } catch (x) {
      setErr(String((x as Error)?.message ?? x));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (memberId: string) => {
    setBusy(true);
    setErr('');
    try {
      await revokeOrgMember(orgId, memberId);
      setMembers((prev) => (prev ?? []).filter((m) => m.id !== memberId));
    } catch (x) {
      setErr(String((x as Error)?.message ?? x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {canManage ? (
        <section className={cardCls(false, 'panel')}>
          <h2>Invite teammate <span className="note">work email + 6-digit code sign-in; no corporate SSO integration needed</span></h2>
          <form onSubmit={sendInvite} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 10 }}>
            <label style={{ display: 'grid', gap: 4, flex: '1 1 220px' }}>
              <span className="s">Work email</span>
              <input
                type="email"
                required
                className={fieldCls('w-full')}
                placeholder="ops@datacentre.com.au"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              <span className="s">Role</span>
              <Select className={fieldCls('w-40')} value={role} onChange={(e) => setRole(e.target.value as OrgRole)}>
                <option value="admin">Admin</option>
                <option value="ops">Ops</option>
                <option value="viewer">Viewer / Finance</option>
              </Select>
            </label>
            <button type="submit" className={btnCls('default')} disabled={busy || !email.trim()}>
              {busy ? 'Sending…' : 'Send invite'}
            </button>
          </form>
          <p className="s mt">{ROLE_DESCRIPTIONS[role]}</p>
          {msg ? <p className="s mt" style={{ color: 'var(--good)' }}>{msg}</p> : null}
        </section>
      ) : null}

      <section className={cardCls(false, 'panel')}>
        <h2>Team members <span className="note">who can view utilisation or vote for this organisation</span></h2>
        {err ? <div className={emptyCls()}>{err}</div> : null}
        {members === null && !err ? (
          <p className="note">Loading team…</p>
        ) : members && members.length > 0 ? (
          <div className="scroll mt">
            <table data-nosort>
              <thead>
                <tr><th>Email</th><th>Status</th><th>Role</th>{canManage ? <th /> : null}</tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <b>{m.email}</b>
                      {m.username ? <span className="s"> · {m.username}</span> : null}
                    </td>
                    <td>
                      <span className={pillCls(m.status === 'active' ? 'good' : 'accent')}>
                        {m.status}
                      </span>
                    </td>
                    <td>
                      {canManage ? (
                        <Select
                          className={fieldCls('w-36')}
                          value={m.role}
                          disabled={busy}
                          aria-label={`Role for ${m.email}`}
                          onChange={(e) => void changeRole(m.id, e.target.value as OrgRole)}
                        >
                          <option value="admin">Admin</option>
                          <option value="ops">Ops</option>
                          <option value="viewer">Viewer</option>
                        </Select>
                      ) : (
                        <span className={pillCls('muted')}>{m.role}</span>
                      )}
                    </td>
                    {canManage ? (
                      <td>
                        <button type="button" className={btnCls('ghost')} disabled={busy} onClick={() => void remove(m.id)}>
                          Remove
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : !err ? (
          <div className={emptyCls()}>No teammates invited yet.</div>
        ) : null}
      </section>
    </div>
  );
}

function PartnerPortal() {
  const login = useLogin();
  const { orgs, activeOrg, isPartner, setWorkspace } = useActiveWorkspace(login);
  const [tab, setTab] = useState<Tab>('utilisation');

  const dcOrgs = useMemo(() => orgs.filter((o) => o.kind === 'datacentre'), [orgs]);
  const selectedOrg = activeOrg?.kind === 'datacentre' ? activeOrg : (dcOrgs[0] ?? null);

  if (!login) return <div className={emptyCls()}>Checking sign-in status…</div>;

  if (!login.logged_in) {
    return (
      <div {...sectionProps('partner')}>
        <h1>
          Compute Partner Portal{' '}
          <span className="q">live GPU utilisation, workload telemetry, verified compute credits, and governance for Australian data centres</span>
        </h1>
        <LoginForm what="your Compute Partner Portal" />
      </div>
    );
  }

  const isOperator = login.role === 'founder' || login.role === 'operator' || login.role === 'admin';
  if (!isPartner && !isOperator) {
    return (
      <div {...sectionProps('partner')}>
        <h1>
          Compute Partner Portal{' '}
          <span className="q">invite-only portal for onboarded data centre partners</span>
        </h1>
        <section className={cardCls(false, 'panel')}>
          <h2>No data centre organisation linked to {login.username || login.email}</h2>
          <p className="s">
            Your account is currently set up as a Builder workspace. Data centre partner access is provisioned when your
            facility joins the Nothing Up compute pool (or when your org admin invites your work email).
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
            <a href="/factory" className={btnCls('default')} style={{ textDecoration: 'none' }}>
              Open The Factory →
            </a>
            <a href="/partners/compute" className={btnCls('outline')} style={{ textDecoration: 'none' }}>
              Apply as a Compute Partner →
            </a>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div {...sectionProps('partner')}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <h1>
          Compute Partner Portal{' '}
          {selectedOrg ? <span className={pillCls('accent')}>{selectedOrg.name}</span> : null}{' '}
          <span className="q">live GPU utilisation, active training &amp; inference jobs, credits, and governance</span>
        </h1>
        {dcOrgs.length > 1 ? (
          <label style={{ display: 'grid', gap: 4 }}>
            <span className="s">Organisation</span>
            <Select
              className={fieldCls('w-52')}
              value={selectedOrg?.id ?? ''}
              onChange={(e) => setWorkspace(e.target.value || null)}
            >
              {dcOrgs.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.role})</option>)}
            </Select>
          </label>
        ) : null}
      </div>

      <TabNav
        id="partnernav"
        ariaLabel="Compute Partner Portal"
        items={[
          { key: 'utilisation', label: 'Utilisation & Fleet', active: tab === 'utilisation', onClick: () => setTab('utilisation') },
          { key: 'governance', label: 'Governance & Ballots', active: tab === 'governance', onClick: () => setTab('governance') },
          ...(selectedOrg ? [{ key: 'team', label: 'Team & Access', active: tab === 'team', onClick: () => setTab('team') }] : []),
        ]}
      />

      {tab === 'utilisation' ? <UtilisationTab orgId={selectedOrg?.id} /> : null}
      {tab === 'governance' ? <ProviderChamber publicPage /> : null}
      {tab === 'team' && selectedOrg ? (
        <TeamTab orgId={selectedOrg.id} canManage={selectedOrg.role === 'admin' || isOperator} />
      ) : null}
    </div>
  );
}

export default withErrorBoundary(PartnerPortal, 'PartnerPortal');
