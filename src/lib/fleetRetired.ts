// The old Ned Kelly class (the 400k and the 7m), retired from the site on 18 December 2026 (Justin: "completely retire
// ned kelly 7m completely from the ui"). The benchmark board the API serves still carries their rows; the site leaves
// them out, and closes the gaps they leave in each benchmark's ranks. Ned Kelly is the 100M flagship now.
import type { FleetLeaderboardResponse } from '@/components/islands/FleetLeaderboard';

const RETIRED = /^nothing-up\/ned-kelly-(400k|7m|300k|9m|6m|1m)$/i;
export const isRetiredModelKey = (key: string): boolean => RETIRED.test(key);

export function withoutRetired(d: FleetLeaderboardResponse | null | undefined): FleetLeaderboardResponse | null {
  if (!d) return null;
  const gone = d.scores.filter((s) => isRetiredModelKey(s.model_key));
  if (!gone.length && !d.models.some((m) => isRetiredModelKey(m.model_key))) return d;
  const scores = d.scores
    .filter((s) => !isRetiredModelKey(s.model_key))
    .map((s) => {
      if (s.rank == null) return s;
      const above = gone.filter((g) => g.benchmark_key === s.benchmark_key && g.rank != null && g.rank < (s.rank as number)).length;
      return above ? { ...s, rank: (s.rank as number) - above } : s;
    });
  const dropped = d.models.filter((m) => isRetiredModelKey(m.model_key));
  const models = d.models.filter((m) => !isRetiredModelKey(m.model_key));
  const small = dropped.filter((m) => (m.params_m ?? Infinity) < 300).length;
  return {
    ...d,
    models,
    scores,
    summary: {
      ...d.summary,
      total_models: d.summary.total_models - dropped.length,
      ship_models: d.summary.ship_models - dropped.length,
      sub_300m_models: Math.max(0, d.summary.sub_300m_models - small),
      total_scores: d.summary.total_scores - gone.length,
    },
  };
}
