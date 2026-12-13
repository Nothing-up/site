// The five marks at every size, read from s5.goal_ladder. The 50m keeps the full Bodkin board; this is the
// rung view: the same goal, the same Falcon/SmolLM2 targets, and what this size has actually measured.

import { useApi } from '@/lib/useApi';
import { cardCls, pillCls } from '@/lib/ui';
import type { GoalLadderData } from '@/lib/apiTypes';

type Benchmark = { key: string; name: string; metric: string; better: 'lower' | 'higher'; best: number | null; best_run: string | null; bar_model: string | null; bar_value: number | null; read_by: number };

const RUNG: Record<string, string> = {
  '300k': 'the towing tank: the first rung, where the pieces are chosen',
  '1m': 'the measured mile, retired 21 November',
  '9m': 'the sea trial: the first full five-mark reading',
  '21m': 'the Merlin, folded into the 50m 21 November',
};

export default function SizeGoals({ size, currentVersion, benchmarks }: { size: string; currentVersion?: number | null; benchmarks: Benchmark[] }) {
  const goals = useApi<GoalLadderData>(`/api/goal_ladder?size=${encodeURIComponent(size)}`, 60000, true);
  const five = goals.data?.sets?.['five-marks']?.body;
  if (!five) {
    if (goals.error) {
      const needsLogin = /401|log in/i.test(goals.error);
      return (
        <section id="five-marks" className={cardCls(false, 'panel')}>
          <div className="note">
            {needsLogin ? <><a className="underline" href={`/login?next=${encodeURIComponent(location.pathname)}`}>Log in</a> to read the five marks.</> : `the five marks could not be read: ${goals.error}`}
          </div>
        </section>
      );
    }
    return <section id="five-marks" className={cardCls(false, 'panel')}><div className="note">reading the five marks…</div></section>;
  }
  const marks = five.marks as { key: string; name: string; kicker: string; target: string; note: string }[];
  const opponents = five.opponents as { stage: string; name: string; params: string; reported: string; note: string }[];
  const industry = benchmarks.filter((b) => /ifeval|arc/i.test(`${b.key} ${b.name}`));
  const title = (five.title as string | undefined) || 'The five marks';
  const subtitle = (five.subtitle as string | undefined) || 'Edith Cowan’s target, at 70m';
  const intro = (five.intro as string | undefined) || `${RUNG[size] ?? 'a rung in the ladder'}. The marks are the same at every size; Edith Cowan has to pass them at 70m. This page shows what ${size} has actually measured, not what the 70m will inherit by hope.`;
  return (
    <section id="five-marks" className={cardCls(false, 'panel')}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2>{title} <span className="note">{subtitle}</span></h2>
        <span className={pillCls()}>{size}{currentVersion != null ? ` · v${currentVersion}` : ''}</span>
      </div>
      <p className="s text-muted-foreground">{intro}</p>
      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))' }}>
        {opponents.map((o) => (
          <div key={o.name} className={cardCls(false, 'gap-0.5')}>
            <div className="flex items-baseline justify-between gap-2"><b>{o.stage}</b><span className={pillCls(o.stage === 'First target' ? 'accent' : '')}>{o.name} · {o.params}</span></div>
            <div className="s">{o.reported}</div>
            <div className="s text-muted-foreground">{o.note}</div>
          </div>
        ))}
      </div>
      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))' }}>
        {marks.map((m) => {
          const bench = (m.key === 'industry' || m.key === 'sanity') ? industry : [];
          return (
            <div key={m.key} className="rounded-lg border border-border/60 p-3">
              <div className="flex items-baseline justify-between gap-2"><b>{m.name}</b><span className={pillCls()}>{m.kicker}</span></div>
              <div className="s">{m.target}</div>
              <div className="s text-muted-foreground">{m.note}</div>
              <div className="mt-1 text-xs">
                {bench.length ? bench.map((b) => <div key={b.key}>{b.name}: {b.best == null ? 'not measured' : `${b.best.toFixed(2)} vs ${b.bar_model ?? 'the bar'} ${b.bar_value == null ? '' : b.bar_value.toFixed(2)}`}</div>) : <span className="text-muted-foreground">at this size: not measured</span>}
              </div>
            </div>
          );
        })}
      </div>
      {size !== '50m' ? <div className="note">The 70m board is a separate decision: <a className="underline" href="/ships/70m#five-marks">Edith Cowan’s five marks</a>.</div> : null}
    </section>
  );
}
