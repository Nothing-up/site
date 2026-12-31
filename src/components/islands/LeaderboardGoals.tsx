import { inlineLinked } from '@/lib/inline';
import { evalHrefForBenchmark } from '@/lib/evalCatalog';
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
  bfcl_irrelevance: '85% restraint when no tool fits clears the 80% record bar.',
  think_median_tokens: '29-token median reasoning length, with 0% getting stuck in loops.',
  webgpu_q4_mb: 'Compressed 4-bit browser download fits comfortably under 70 MB.',
  hf_parity_max_abs_diff: 'Published weights match the trained checkpoint within 0.000059 maximum score difference.',
  schema_needle_recall: '80% on picking the right tool out of twenty (short of the 90% release bar; a primary target for Hargrave).',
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
        <div className="lbg-eyebrow">Release checks · Ned Kelly</div>
        <h2 className="lbg-title" id="lbg-heading">Ten checks we set ourselves</h2>
        <p className="lbg-intro">
          We set these pass marks before training finished, and the bar is high. All ten checks are measured on{' '}
          <a className="fleetlb-eval-link" href="/models/ned-kelly">Ned Kelly</a> (
          <a className="fleetlb-eval-link" href={evalHrefForBenchmark('bfcl-v4')}>BFCL v4</a> overall {fmtPct(bfclV4Score)} ·{' '}
          <a className="fleetlb-eval-link" href="/models/ned-kelly/leaderboard#fight-card">9W–0L–0D head-to-head record</a>) and
          synced from verified receipts. <a className="fleetlb-eval-link" href="/leaderboard/evals">Read every eval guide →</a>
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
              <p>{inlineLinked(book.book.rule, '/models/ned-kelly/leaderboard')}</p>
              <h3 className="smallcaps">The field</h3>
              <p>{inlineLinked(book.book.field, '/models/ned-kelly/leaderboard')}</p>
            </div>
          </div>
        </details>
      </div>
    </section>
  );
}

const LeaderboardGoals = withErrorBoundary(LeaderboardGoalsInner, 'LeaderboardGoals');
export default LeaderboardGoals;
