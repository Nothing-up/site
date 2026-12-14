// One world record's own page (20 November): the book's front page is the three cards, and each card opens this
// page at /leaderboard/records/<id>. The record is fetched from the same /api/records the book reads, so a record
// added to thorp/viable/s4_intelligence/record_book.py is one card and one page, never a second copy of its text.
import { useApi } from '@/lib/useApi';
import { normalizeBookForFleet, RECORD_PAGES, recordHref, type RecordBook } from '@/lib/records';
import RecordArticle from './RecordArticle';
import type { PassportsData } from '../PassportShelf';

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function RecordPage({ recordId }: { recordId: string }) {
  const api = useApi<RecordBook>('/api/records', 120000);
  // the Australian record's proof is Ned Kelly 7m's passports (and Edith Cowan 70m's once she docks)
  const pass = useApi<PassportsData>(recordId === 'speaks-australian' ? '/api/passports?preset=7m' : null, 120000);
  const edithPass = useApi<PassportsData>(
    recordId === 'speaks-australian' && api.data?.edith_cowan?.docked ? '/api/passports?preset=70m' : null,
    120000,
  );
  const combinedPass: PassportsData | null = pass.data
    ? {
        preset: edithPass.data?.passports?.length ? '7m + 70m' : pass.data.preset,
        passports: [...(edithPass.data?.passports || []), ...pass.data.passports],
      }
    : edithPass.data || null;

  if (api.error) return (
    <section className="records">
      <div className="lull wreck" role="alert"><i className="rose" aria-hidden="true" /><b>The record could not be read</b><span>{api.error}</span>
        <a className="record-src" href="/leaderboard">back to the book →</a>
      </div>
    </section>
  );
  if (!api.data) return (
    <section className="records">
      <div className="lull"><i className="rose" aria-hidden="true" /><b>Opening the record</b><span className="seam" role="status" aria-label="Loading the record" /></div>
    </section>
  );

  const book = normalizeBookForFleet(api.data);
  const record = book.records.find((r) => r.id === recordId);
  if (!record) return (
    <section className="records">
      <div className="lull wreck" role="alert"><i className="rose" aria-hidden="true" /><b>No such record</b>
        <span>{recordId} is not one of the Nothing Up world records.</span>
        <a className="record-src" href="/leaderboard">back to the book →</a>
      </div>
    </section>
  );

  const at = RECORD_PAGES.findIndex((r) => r.id === record.id);
  const prev = at > 0 ? RECORD_PAGES[at - 1] : null;
  const next = at >= 0 && at < RECORD_PAGES.length - 1 ? RECORD_PAGES[at + 1] : null;

  return (
    <section className="records recordpage">
      <div className="record-page-top">
        <a className="record-back" href="/leaderboard">← the whole book</a>
        <span className="records-kicker smallcaps">Nothing Up · World Records · record {record.n}</span>
      </div>

      <RecordArticle record={record} passportData={combinedPass} />

      <nav className="record-pager" aria-label="the other records">
        {prev ? <a className="record-pagerlink" href={recordHref(prev.id)}><span className="smallcaps">previous</span><b>{prev.label}</b></a> : <span />}
        {next ? <a className="record-pagerlink next" href={recordHref(next.id)}><span className="smallcaps">next</span><b>{next.label}</b></a> : <span />}
      </nav>
    </section>
  );
}

export default withErrorBoundary(RecordPage, 'RecordPage');
