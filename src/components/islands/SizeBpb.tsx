// The 400k's Scoring tab (25 November, Justin: "the only thing we score at 400k is the tools bpb so please delete
// the old legacy stuff and only include bpb figures"). The legacy scoreboard — versions, arms, the star chart, the
// four cards — is not shown at this size. The tab is the bpb family, with the tools bpb as the one scored figure.

import { cardCls, emptyCls, tableCls } from '@/lib/ui';

export type Bpb = { books?: number | null; tools?: number | null; reasoning?: number | null; mean?: number | null } | null;
type Flagship = { name?: string | null } | null;

const f = (v: number | null | undefined): string => (v == null ? '–' : v.toFixed(4));

export default function SizeBpb({ preset, active, bpb, flagship }: {
  preset: string; active: boolean; bpb: Bpb; flagship: Flagship;
}) {
  if (!active) return null;
  const size = preset === '300k' ? '400k' : preset;
  const rows: [string, number | null | undefined, string][] = [
    ['tools bpb', bpb?.tools, 'the scored figure: the tool calls’ bits a byte, lower is better'],
    ['books bpb', bpb?.books, 'the held-out books, recorded for context'],
    ['reasoning bpb', bpb?.reasoning, 'the reasoning tasks, recorded for context'],
    ['task mean', bpb?.mean, 'the task groups together, recorded for context'],
  ];
  return (
    <section className={cardCls(false, 'panel')} id="scoringbpb">
      <h2>What we score at {size} <span className="note">the only figure this size is scored on is the tools bpb: how many bits a byte the ship needs to predict the tool calls, lower is better. The books, reasoning and task-mean bpb are recorded beside it for context; the scoreboard’s versions, arms, star chart and cards are not shown at this size</span></h2>
      {!bpb ? <div className={emptyCls()}>reading the flagship’s bpb…</div> : (
        <>
          <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))' }}>
            <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">tools bpb</div><div className="text-3xl font-semibold">{f(bpb.tools)}</div><div className="s text-muted-foreground">lower is better · the only scored figure</div></div>
            <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">the flagship</div><div className="text-lg font-semibold">{flagship?.name || '–'}</div><div className="s text-muted-foreground">the run these figures are read from</div></div>
          </div>
          <div className="scroll mt-2">
            <table className={tableCls.table}>
              <thead className={tableCls.head}><tr className={tableCls.row}><th className={tableCls.th}>figure</th><th className={tableCls.th}>value</th><th className={tableCls.th}>what it is</th></tr></thead>
              <tbody className={tableCls.body}>
                {rows.map(([name, v, note]) => (
                  <tr key={name} className={tableCls.row}><td className={tableCls.td}><b>{name}</b></td><td className={tableCls.td}><b className="mono">{f(v)}</b></td><td className={tableCls.td}><span className="s">{note}</span></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
