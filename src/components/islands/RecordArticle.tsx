// The record in full: the four checks and their bars, how it is read, and the small models it is open to.
import { inline } from '@/lib/inline';
import { safeHref } from '@/lib/format';
import { short, type RecordBookRecord, type StandardReading } from '@/lib/records';
import StandardTable from '@/components/StandardTable';

export default function RecordArticle({ record: r, readings, models }: {
  record: RecordBookRecord;
  readings?: StandardReading[];
  models?: { model_key: string; name: string; params_m?: number | null }[];
}) {
  return (
    <article id={`record-${r.id}`} className="record-card record-article bay">
      <div className="record-top">
        <div className="record-titles">
          <h1 className="record-title">{r.title}</h1>
          <p className="record-line">{r.one_line}</p>
          <p className="record-why" style={{ marginTop: 6 }}><b>Holder:</b> {inline(r.holder)}</p>
        </div>
        <span className={`records-status records-${r.status}`}>{r.status === 'held' ? 'record held' : 'open'}</span>
      </div>

      <StandardTable checks={r.standard} readings={readings} models={models} />

      <div className="record-grid">
        <div className="record-bar">
          <div className="record-label smallcaps">why this record</div>
          <p className="record-why">{inline(r.why)}</p>
          <p className="record-why">{inline(r.bar.why)}</p>
        </div>
        <div className="record-method">
          <div className="record-label smallcaps">how it is read</div>
          <ol className="record-steps">{r.methodology.map((m, i) => <li key={i}>{inline(m)}</li>)}</ol>
        </div>
      </div>

      <div className="record-field">
        <div className="record-label smallcaps">the small models it is open to</div>
        <div className="record-competitors">
          {r.competitors.map((c) => (
            <div key={c.name} className="record-compet">
              <div className="record-competname">{c.name}</div>
              <div className="record-competmeta">
                {c.lab_key ? <a className="record-lab" href={`/labs/${c.lab_key}`}>{c.lab}</a> : c.lab} · {short(c.params)} · {c.note}
              </div>
              {c.source ? <a href={safeHref(c.source)} target="_blank" rel="noreferrer">source →</a> : null}
            </div>
          ))}
        </div>
      </div>

      <p className="record-note">{inline(r.status_note)}</p>
    </article>
  );
}
