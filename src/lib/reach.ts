import { useMemo } from 'react';
import { useReach as useStoredReach, type Reach } from '@nothingup/factory-ui/lib/reach';
import { withMemberAdditions } from './countriesExplore';

export * from '@nothingup/factory-ui/lib/reach';

/** The Reach's data with the groupings' missing members put back (lib/countriesExplore.ts), for every page that asks. */
export function useReach(): { data: Reach | null; error: string | null } {
  const { data, error } = useStoredReach();
  const fixed = useMemo(
    () => (data ? { ...data, groupings: { ...data.groupings, alliances: withMemberAdditions(data.groupings.alliances) } } : null),
    [data],
  );
  return { data: fixed, error };
}
