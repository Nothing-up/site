import { useMemo } from 'react';
import { useReach as useStoredReach, type Grouping, type Reach } from '@nothingup/factory-ui/lib/reach';
import GROUPINGS from '@/data/groupings.json';
import { withMemberAdditions, withMissingGroupings } from './countriesExplore';

export * from '@nothingup/factory-ui/lib/reach';

const LOCAL = GROUPINGS.alliances as Grouping[];

/** The Reach's data with the groupings and members the database lacks put back (lib/countriesExplore.ts), for every
 *  page that asks. */
export function useReach(): { data: Reach | null; error: string | null } {
  const { data, error } = useStoredReach();
  const fixed = useMemo(
    () => (data ? { ...data, groupings: { ...data.groupings, alliances: withMemberAdditions(withMissingGroupings(data.groupings.alliances, LOCAL)) } } : null),
    [data],
  );
  return { data: fixed, error };
}
