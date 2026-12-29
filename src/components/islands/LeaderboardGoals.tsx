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
  bfcl_irrelevance: '85% irrelevance restraint clears the 80% MCP Record bar.',
  think_median_tokens: '29-token median thinking budget with 0% reasoning loop rate.',
  webgpu_q4_mb: 'Mixed-group WebGPU Q4 (g8 promoted layers + g32 base, f16 scales) fits cleanly under 70 MB.',
  hf_parity_max_abs_diff: 'Exported Hugging Face weights match the trained checkpoint within 0.000059 max logit drift.',
  schema_needle_recall: '80% recall on the 20-tool schema-needle check (short of the 90% release bar; prime target for Hargrave 333M).',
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
        <div className="lbg-eyebrow">Release checks · Ned Kelly 100M</div>
        <h2 className="lbg-title" id="lbg-heading">Ten checks we set ourselves</h2>
        <p className="lbg-intro">
          We set these pass marks before training finished, and the bar is high. All ten checks are measured on{' '}
          <a className="fleetlb-eval-link" href="/models/ned-kelly">Ned Kelly 100M</a> (103.1M params ·{' '}
          <a className="fleetlb-eval-link" href={evalHrefForBenchmark('bfcl-v4')}>BFCL v4</a> overall {fmtPct(bfclV4Score)} ·{' '}
          <a className="fleetlb-eval-link" href="/models/ned-kelly/leaderboard#fight-card">9W–0D–0L Queensberry MCP record</a>) and
          synced from verified receipts and Postgres. <a className="fleetlb-eval-link" href="/leaderboard/evals">Read every eval guide →</a>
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
