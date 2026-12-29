// The record's own page, /leaderboard/records/mcp-tool-caller. Its text is the engine's record book, or the site's copy of
// it when the API can't answer (lib/recordBook.ts), so the page never waits and never shows a retired record.
import { useApi } from '@/lib/useApi';
import { currentBook } from '@/lib/recordBook';
import type { RecordBook } from '@/lib/records';
import type { components } from '@/types/publicApi';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import RecordArticle from './RecordArticle';

function RecordPage({ recordId }: { recordId: string }) {
  const api = useApi<RecordBook>('/api/records', 120000);
  const fleet = useApi<components['schemas']['FleetLeaderboardResponse']>('/api/fleet/leaderboard', 45000);
  const record = currentBook(api.data).records.find((r) => r.id === recordId);
  if (!record) return null; // the route is built from RECORD_PAGES, so this is only a guard

  return (
    <section className="records recordpage">
      <div className="record-page-top">
        <a className="record-back" href="/models/ned-kelly/leaderboard">← the leaderboard</a>
      </div>
      <RecordArticle record={record} readings={fleet.data?.standard_readings} models={fleet.data?.models} />
    </section>
  );
}

export default withErrorBoundary(RecordPage, 'RecordPage');
