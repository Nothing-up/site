// Edith Cowan's five marks: the page's first job is the five goals, not the books. Nothing here is typed as a
// reading: a mark with no measurement says "not measured", and a rigged reading is a ceiling, never a headline.

import { btnCls, cardCls, pillCls } from '@/lib/ui';
import { useApi } from '@/lib/useApi';
import type { GoalLadderData } from '@/lib/apiTypes';

type Benchmark = { key: string; name: string; metric: string; better: 'lower' | 'higher'; best: number | null; best_run: string | null; bar_model: string | null; bar_value: number | null; read_by: number };
type Variant = { spec: string | null; rigged?: boolean };

const isShare = (metric: string | null): boolean => !!metric && /accuracy|prompt_strict/.test(metric);
const fmt = (v: number | null | undefined, metric: string | null): string => {
  if (v == null) return '–';
  if (isShare(metric)) return `${(100 * v).toFixed(1)}%`;
  return (metric || '').includes('gain') ? `${v >= 0 ? '+' : ''}${v.toFixed(3)}` : v.toFixed(3);
};
const short = (n: string | null): string => (n || '').replace(/^.*@v[\d.]+-?/, '');



export default function BodkinMarks({ benchmarks, arms }: { benchmarks: Benchmark[]; arms: Variant[] }) {
  const goals = useApi<GoalLadderData>('/api/goal_ladder?size=50m', 60000, true);
  const five = goals.data?.sets?.['five-marks']?.body;
  const industry = benchmarks.filter((b) => /ifeval|arc/i.test(`${b.key} ${b.name}`));
  if (!five) {
    if (goals.error) {
      const needsLogin = /401|log in/i.test(goals.error);
      return (
        <section className={cardCls(false, 'panel')} id="five-marks">
          <div className="note">
            {needsLogin ? <><a className="underline" href={`/login?next=${encodeURIComponent(location.pathname)}`}>Log in</a> to read the five marks.</> : `the five marks could not be read: ${goals.error}`}
          </div>
        </section>
      );
    }
    return <section className={cardCls(false, 'panel')} id="five-marks"><div className="note">reading the five marks…</div></section>;
  }
  const marks = five.marks as { key: string; name: string; kicker: string; target: string; note: string }[];
  const opponents = five.opponents as { stage: string; name: string; params: string; reported: string; note: string }[];
  const rigged = (b: Benchmark): boolean => {
    const hit = arms.find((a) => a.spec && b.best_run && (b.best_run === a.spec || b.best_run.startsWith(`${a.spec}-s`)));
    return !!hit?.rigged;
  };
  return (
    <section className={cardCls(false, 'panel')} id="five-marks">
      <h2>
        The five marks{' '}
        <span className="note">what Edith Cowan has to beat before it is the teacher; a mark with no reading says so, and a rigged reading stays a ceiling</span>
      </h2>

      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))' }}>
        {opponents.map((o) => (
          <div key={o.name} className={cardCls(false, 'gap-0.5')}>
            <div className="flex items-baseline justify-between gap-2"><b>{o.stage}</b><span className={pillCls(o.stage === 'First target' ? 'accent' : '')}>{o.name} · {o.params}</span></div>
            <div className="s">{o.reported}</div>
            <div className="s text-muted-foreground">{o.note}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-2 mt-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))' }}>
        {marks.map((m) => {
          const measured = m.key === 'industry' && industry.length > 0;
          const riggedHere = industry.some((b) => rigged(b));
          return (
            <div key={m.key} className={cardCls(false, 'gap-0.5')}>
              <div className="flex items-baseline justify-between gap-2"><b>{m.name}</b><span className="note">{m.kicker}</span></div>
              <div className="s">{m.target}</div>
              {m.key === 'industry' ? (
                <div className="grid gap-0.5 mt-1">
                  {industry.map((b) => (
                    <div key={b.key} className="s flex items-baseline justify-between gap-2">
                      <span>{b.name}</span>
                      <span><b>{fmt(b.best, b.metric)}</b>{b.bar_value != null ? <span className="text-muted-foreground"> / {fmt(b.bar_value, b.metric)}</span> : null}{rigged(b) ? <span className="text-accent"> · rigged</span> : null}</span>
                    </div>
                  ))}
                  {riggedHere ? <div className="s text-accent">Some of these are rigged ceilings, not publishable readings.</div> : null}
                </div>
              ) : (
                <div className={measured ? 's' : 's text-muted-foreground'}>{m.key === 'tools' ? 'Not measured on this charter; the previous 70m leg is above.' : 'Not measured yet.'}</div>
              )}
              <div className="s text-muted-foreground mt-1">{m.note}</div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-2">
        <span className={btnCls('ghost')} title="The 70m is not built yet">Console: not built yet</span>
        <span className="note">When Edith Cowan ships it opens here as the console model. Honest readings only in the headline; rigged arms are labelled as ceilings and never published as claims.</span>
      </div>
    </section>
  );
}
