// The front of /leaderboard: our one record, MCP tool calling, and the four checks a model has to pass to take it
// (18 December 2026; before that it was a hand of five record cards). The words are the engine's record book, the
// readings the fleet leaderboard's; the board of every model we test follows in FleetLeaderboard.tsx.
import { inline } from '@/lib/inline';
import { useApi } from '@/lib/useApi';
import { currentBook } from '@/lib/recordBook';
import { recordHref, type RecordBook } from '@/lib/records';
import type { components } from '@/types/publicApi';
import StandardTable from '@/components/StandardTable';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Records() {
  // both have a fallback: the book ships with the site, and a check with no reading says so
  const api = useApi<RecordBook>('/api/records', 120000);
  const fleet = useApi<components['schemas']['FleetLeaderboardResponse']>('/api/fleet/leaderboard', 45000);
  const book = currentBook(api.data);
  const record = book.records[0];

  return (
    <section className="records">
      <header className="records-head">
        <div className="records-titlepage rhumbs">
          <i className="rose records-device" aria-hidden="true" />
          <div className="records-kicker smallcaps">Nothing Up · Ned Kelly 100M</div>
          <h1 className="records-title">{book.class.title}</h1>
          <p className="records-tag">{book.class.tagline}</p>
          <p className="records-tally">
            <span>{record.status === 'held' ? record.holder : 'Nobody holds it yet.'}</span>{' '}
            <a href={recordHref(record.id)}>How the record works →</a>{' '}
            <a href="#benchmarks">Every model we test ↓</a>
          </p>
        </div>
        <StandardTable checks={record.standard} readings={fleet.data?.standard_readings} models={fleet.data?.models} />
      </header>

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
    </section>
  );
}

export default withErrorBoundary(Records, 'Records');
