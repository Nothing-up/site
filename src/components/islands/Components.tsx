// The component catalogue (14 November, ships/plans/charter-as-base.md §3.8; Justin: "I love the component catalogue").
// Every parameter a spec can say, with the components that are its values: each one's status (built, planned, refused), the
// backends that build it, its cost and its evidence, and which charters use it at which version and which arms try it. The data
// is /api/components (thorp/charter_api.py), read from s1.params and s1.components: nothing here is typed in.

import { useState } from 'react';
import { safeHref } from '@/lib/format';
import { cardCls, emptyCls, fieldCls, pillCls, selectCls, tableCls } from '@/lib/ui';
import { useApi } from '@/lib/useApi';
import { Select } from '@/components/ui/select';
import { Tip } from '@/components/ui/tooltip';

type Evidence = { citation: string; url?: string; what?: string };
type Comp = {
  value: string; name: string; gloss: string; status: 'built' | 'planned' | 'refused'; backends: string[];
  subparams: Record<string, string>; cost: Record<string, unknown>; evidence: Evidence[]; notes: string; added: string | null;
  used_by: { charter: string; version: number; status: string }[]; arms: { charter: string; arm: string; version: number; kind: string }[];
};
type Param = { key: string; label: string; gloss: string; kind: string; allowed: unknown; spec_path: string | null; sizes: string[]; master_row: string | null; components: Comp[] };
type Payload = { groups: { key: string; name: string; params: Param[] }[]; tally: Record<string, number>; backends: Record<string, number> };

const TONE: Record<string, string> = { built: 'good', planned: 'accent', refused: 'bad' };
const costWords = (c: Record<string, unknown>): string => Object.entries(c).map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`).join(' · ');

function CompRow({ p, c }: { p: Param; c: Comp }) {
  return (
    <tr className={tableCls.row}>
      <td className={tableCls.td}>
        <b>{c.name}</b> <span className="s mono text-muted-foreground">{c.value === 'set' ? '(any value)' : c.value}</span>
        <div className="s">{c.gloss}</div>
        {Object.keys(c.subparams).length
          ? <div className="s text-muted-foreground">settings: {Object.entries(c.subparams).map(([k, t]) => `${k} (${t.replace('?', ', optional')})`).join(', ')}</div> : null}
      </td>
      <td className={tableCls.td}>
        <span className={pillCls(TONE[c.status])}>{c.status}</span>
        <div className="flex gap-1 mt-1">
          {['mlx', 'torch'].map((b) => <span key={b} className={pillCls(c.backends.includes(b) ? 'good' : '')} title={c.backends.includes(b) ? `built for ${b}` : c.status === 'built' ? `refused on ${b}` : `not built`}>{b === 'torch' ? 'CUDA' : 'MLX'}{c.backends.includes(b) ? '' : ' ✕'}</span>)}
        </div>
      </td>
      <td className={tableCls.td}><span className="s">{costWords(c.cost) || '–'}</span></td>
      <td className={tableCls.td}>
        {c.evidence.length
          ? <ul className="s m-0 pl-4">{c.evidence.map((e, i) => <li key={i}>{e.url ? <a href={safeHref(e.url)}>{e.citation}</a> : e.citation}{e.what ? `: ${e.what}` : ''}</li>)}</ul>
          : <span className="s text-muted-foreground">–</span>}
      </td>
      <td className={tableCls.td}>
        {c.used_by.length
          ? <div className="flex flex-wrap gap-1">{c.used_by.map((u) => <Tip key={`${u.charter}${u.version}`} label={`the ${u.charter} charter, version ${u.version} (${u.status})`}><a href={`/ships/${u.charter}#charter-${u.charter}`} className={pillCls(u.status === 'current' ? 'good' : 'accent')}>{u.charter} v{u.version}</a></Tip>)}</div>
          : null}
        {c.arms.length ? <div className="s mt-1">tried by {c.arms.slice(0, 6).map((a) => `${a.charter}/${a.arm}`).join(', ')}{c.arms.length > 6 ? ` and ${c.arms.length - 6} more` : ''}</div> : null}
        {!c.used_by.length && !c.arms.length ? <span className="s text-muted-foreground">no charter uses it</span> : null}
      </td>
    </tr>
  );
}

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Components() {
  const d = useApi<Payload>('/api/components', 60000, true);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  if (!d.data) return <section className={cardCls(false, 'panel')}><div className={emptyCls()}>{d.error ? `could not read the catalogue: ${d.error}` : 'reading the catalogue…'}</div></section>;
  const { groups, tally, backends } = d.data;
  const match = (c: Comp, p: Param) => (!status || c.status === status) && (!q || `${p.key} ${p.label} ${c.name} ${c.gloss}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <section className={cardCls(false, 'panel')}>
        <h2>The component catalogue <span className="note">every parameter a spec can say and the parts that are its values; a charter version chooses them, a spec is rendered from the choice</span></h2>
        <div className="s flex flex-wrap items-center gap-3">
          <span><b>{tally.built}</b> built · <b>{tally.planned}</b> planned · <b>{tally.refused}</b> refused</span>
          <span>{backends.mlx} on MLX · {backends.torch} on CUDA</span>
          <Select className={selectCls()} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="status">
            <option value="">every status</option><option value="built">built</option><option value="planned">planned</option><option value="refused">refused</option>
          </Select>
          <input className={fieldCls('w-56')} placeholder="find a parameter or part" value={q} onChange={(e) => setQ(e.target.value)} aria-label="search" />
          <a href="/expeditions/charter">the master charter</a>
        </div>
        <p className="s m-0">A part that is built for MLX only is refused on CUDA by name (the hull's switches of 14 November), never built as the old hull without saying so. Off is the default: a spec that names none of them builds the model it always did.</p>
      </section>
      {groups.map((g) => {
        const ps = g.params.map((p) => ({ p, cs: p.components.filter((c) => match(c, p)) })).filter((x) => x.cs.length);
        if (!ps.length) return null;
        return (
          <section key={g.key} className={cardCls(false, 'panel')} id={`group-${g.key}`}>
            <h2>{g.name}</h2>
            {ps.map(({ p, cs }) => (
              <div key={p.key} className="mb-3" id={`param-${p.key.replace(/\./g, '-')}`}>
                <div><b>{p.label}</b> <span className="s mono text-muted-foreground">{p.key}</span>{p.master_row ? <span className="s"> · replaces the master charter's <span className="mono">{p.master_row}</span></span> : null}{p.sizes.length ? <span className="s"> · {p.sizes.join(', ')} only</span> : null}</div>
                <div className="s text-muted-foreground">{p.gloss}{p.spec_path ? <> Written at <span className="mono">{p.spec_path}</span>.</> : ' Fixed in the hull; no spec writes it.'}</div>
                <div className="scroll">
                  <table className={tableCls.table}>
                    <thead className={tableCls.head}><tr className={tableCls.row}>
                      <th className={tableCls.th}>part</th><th className={tableCls.th}>status and backends</th><th className={tableCls.th}>cost</th><th className={tableCls.th}>evidence</th><th className={tableCls.th}>used by</th>
                    </tr></thead>
                    <tbody className={tableCls.body}>{cs.map((c) => <CompRow key={c.value} p={p} c={c} />)}</tbody>
                  </table>
                </div>
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
}

export default withErrorBoundary(Components, 'Components');
