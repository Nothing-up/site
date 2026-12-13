// A voyage's own passport, on its page (20 November, Justin: "add the passport to the single voyage page"): the standard
// element (Passport.tsx) for the sailing on show, or the reason it has none (a voyage at sea has not emitted one yet).

import { useApi } from '@/lib/useApi';
import { cardCls, emptyCls } from '@/lib/ui';
import Passport, { type PassportView } from './Passport';

interface RunPassportData { run_id: string; passport: PassportView | null; why: string | null }

export default function RunPassport({ runId }: { runId: string | null }) {
  const api = useApi<RunPassportData>(runId ? `/api/passport?run=${encodeURIComponent(runId)}` : null, 60000);
  if (!runId) return null;
  return (
    <section className={cardCls(false, 'panel')} id="runpassport">
      <h2>Passport <span className="note">what this voyage says it read and what it carries: the cargo by stage (open the books in the Library), the register it was loaded from, its weights and its character, sealed when it ended</span></h2>
      {api.error ? <div className={emptyCls()}>the passport could not be read: {api.error}</div>
        : !api.data ? <div className={emptyCls()}>reading the register of voyages…</div>
        : api.data.passport ? <div className="runpassport"><Passport p={api.data.passport} /></div>
        : <div className={emptyCls()}>this voyage holds no passport: {api.data.why || 'none has been emitted'}. A voyage emits its passport when it ends.</div>}
    </section>
  );
}
