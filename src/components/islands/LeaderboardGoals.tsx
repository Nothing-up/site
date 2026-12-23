import { inline } from '@/lib/inline';
import { currentBook } from '@/lib/recordBook';
import { recordHref, type RecordBook } from '@/lib/records';
import type { FleetLeaderboardResponse } from '@/lib/fleetBoard';
import NedKellyLiveStatus, { type FlagshipLivePayload } from '@/components/flagship/NedKellyLiveStatus';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import '@/styles/leaderboard-goals.css';

const RECORD_CHECK_KEYS = new Set([
  'bfcl_live',
  'bfcl_multiturn',
  'bfcl_irrelevance',
  'schema_needle_recall',
]);

const CHECK_NOTES: Record<string, string> = {
  webgpu_q4_mb: 'Tied word embeddings are kept in FP16 instead of 4-bit — saving 7 points on HumanEval.',
};

const fmtPct = (v: number): string => `${(100 * v).toFixed(1).replace(/\.0$/, '')}%`;

export interface LeaderboardGoalsProps {
  initialClaims: FlagshipLivePayload;
  bundleMb: number;
  bfclV4Score: number;
  fleetData?: FleetLeaderboardResponse | null;
  recordsData?: RecordBook | null;
}

function LeaderboardGoalsInner({
  initialClaims,
  bundleMb,
  bfclV4Score,
  fleetData,
  recordsData,
}: LeaderboardGoalsProps) {
  const book = currentBook(recordsData);
  const record = book.records[0];

  return (
    <section className="lbg-section" id="goals-section" aria-labelledby="lbg-heading">
      <div className="lbg-head">
        <div className="lbg-eyebrow">Release checks · Charter v12</div>
        <h2 className="lbg-title" id="lbg-heading">Ten checks we set ourselves</h2>
        <p className="lbg-intro">
          We set these pass marks before training finished, and the bar is high. Most haven’t been measured on the final
          model yet. The first two are closely related to BFCL v4, where Ned scores {fmtPct(bfclV4Score)} overall, so we
          don’t expect it to pass them.
        </p>
      </div>

      <div className="bay lbg-table-bay">
        <NedKellyLiveStatus
          initial={initialClaims}
          bundleMb={bundleMb}
          recordCheckKeys={RECORD_CHECK_KEYS}
          standardReadings={fleetData?.standard_readings}
          models={fleetData?.models}
          notesByKey={CHECK_NOTES}
        />
      </div>

      <div className="bay lbg-record-bay">
        <div className="lbg-record-head">
          <h3 className="lbg-record-title">The MCP Tool-Calling Record</h3>
          <a className="lbg-record-link" href={recordHref(record.id)}>
            How the record works →
          </a>
        </div>
        <p className="lbg-record-status">
          <strong>{record.status === 'held' ? 'Held:' : 'Status:'}</strong>{' '}
          {record.status === 'held' ? record.holder : 'Nobody holds it yet.'} {record.status_note}
        </p>
        <details className="records-fold">
          <summary>When the record counts, and who it is open to</summary>
          <div className="records-foldbody">
            <div className="records-book">
              <h3 className="smallcaps">The rule</h3>
              <p>{inline(book.book.rule)}</p>
              <h3 className="smallcaps">The field</h3>
              <p>{inline(book.book.field)}</p>
            </div>
          </div>
        </details>
      </div>
    </section>
  );
}

const LeaderboardGoals = withErrorBoundary(LeaderboardGoalsInner, 'LeaderboardGoals');
export default LeaderboardGoals;
