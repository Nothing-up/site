// The ten variant groups on a size's Training tab. One row an arm; the latest run's metrics; missing
// readings stay missing. The same component serves every size; 300k has no gene-inheritance arms.

import { useApi } from '@/lib/useApi';
import { cardCls, pillCls } from '@/lib/ui';

const fmt = (v: number | undefined | null, digits = 3) => (v == null ? '—' : v.toFixed(digits));

interface VariantMetrics {
  bpb?: number | null;
  logic?: number | null;
  ogden?: number | null;
  blimp?: number | null;
  proofwriter?: number | null;
  ruletaker?: number | null;
  logiqa?: number | null;
  ifeval?: number | null;
  arc_challenge?: number | null;
}

interface VariantRow {
  arm: string;
  status?: string | null;
  metrics: VariantMetrics;
}

interface VariantGroup {
  key: string;
  name: string;
  note?: string;
  measured: number;
  variants: VariantRow[];
}

interface VariantGroupsResponse {
  version: number | string;
  groups: VariantGroup[];
}

export default function VariantGroups({ preset }: { preset: string }) {
  const data = useApi<VariantGroupsResponse>(preset ? `/api/variant_groups?preset=${encodeURIComponent(preset)}` : null, 60000, !!preset);
  if (!data.data) return null;
  const groups = data.data.groups;
  return (
    <section id="variant-groups" className={cardCls(false, 'panel')}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2>The ten variant groups <span className="note">one row an arm · latest run · every reading we have</span></h2>
        <span className={pillCls()}>{preset} · v{data.data.version}</span>
      </div>
      <div className="note">
        The same template runs at every size. At 300k, gene inheritance is not applicable and the hull group is
        empty until a hull arm is laid; a missing metric is shown as —, never as zero.
      </div>
      <div className="grid gap-3">
        {groups.map((g) => (
          <div key={g.key} className="rounded-lg border border-border/60 p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <b>{g.name}</b>
              <span className={pillCls()}>{g.variants.length} arm{g.variants.length === 1 ? '' : 's'} · {g.measured} measured</span>
            </div>
            <div className="s text-muted-foreground">{g.note}</div>
            {g.variants.length === 0 ? (
              <div className="note">{g.key === 'gene' && preset === '300k' ? 'not applicable at 300k' : 'no variants in this block yet'}</div>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead><tr className="text-left text-muted-foreground">
                    <th className="pr-3">arm</th><th className="pr-3">run</th><th className="pr-3">bpb</th><th className="pr-3">logic</th><th className="pr-3">ogden</th><th className="pr-3">BLiMP</th><th className="pr-3">ProofW</th><th className="pr-3">RuleT</th><th className="pr-3">LogiQA</th><th className="pr-3">IFEval</th><th>ARC-C</th>
                  </tr></thead>
                  <tbody>
                    {g.variants.map((v) => (
                      <tr key={v.arm} className="border-t border-border/40">
                        <td className="py-1 pr-3">{v.arm}</td>
                        <td className="pr-3">{v.status === 'finished' ? 'home' : v.status || '—'}</td>
                        <td className="pr-3">{fmt(v.metrics.bpb)}</td>
                        <td className="pr-3">{fmt(v.metrics.logic)}</td>
                        <td className="pr-3">{fmt(v.metrics.ogden)}</td>
                        <td className="pr-3">{fmt(v.metrics.blimp)}</td>
                        <td className="pr-3">{fmt(v.metrics.proofwriter)}</td>
                        <td className="pr-3">{fmt(v.metrics.ruletaker)}</td>
                        <td className="pr-3">{fmt(v.metrics.logiqa)}</td>
                        <td className="pr-3">{fmt(v.metrics.ifeval)}</td>
                        <td>{fmt(v.metrics.arc_challenge)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
