import { useEffect, useMemo, useState } from 'react';
import { btnCls, fieldCls, pillCls } from '@/lib/ui';
import { useApi } from '@/lib/useApi';
import '@/styles/model-market.css';

interface Label { key: string; label: string }
interface Model {
  key: string; name: string; lab: string; country: string; openness: 'open' | 'closed'; note: string;
  who_pays?: string; verticals?: string[]; functions?: string[];
}
interface Catalogue { verticals: Label[]; functions: Label[]; who_pays: Label[]; models: Model[] }

const LABELS = (list: Label[]): Record<string, string> => Object.fromEntries(list.map((x) => [x.key, x.label]));
const flag = (cc: string) => `/flags/${encodeURIComponent(cc)}.svg`;

function ModelRow({ m, vert, func }: { m: Model; vert: Record<string, string>; func: Record<string, string> }) {
  return (
    <div className="mmrow">
      <img className="flag" src={flag(m.country)} alt="" loading="lazy" />
      <div className="mmident">
        <span className="mmname">{m.name}</span>
        <span className="mmlab">{m.lab}</span>
      </div>
      <span className="mmnote">{m.note}</span>
      {(m.verticals?.length || m.functions?.length) ? (
        <span className="mmpills">
          {(m.verticals || []).map((v) => <span key={v} className={pillCls('')}>{vert[v] || v}</span>)}
          {(m.functions || []).map((f) => <span key={f} className={pillCls('')}>{func[f] || f}</span>)}
        </span>
      ) : null}
    </div>
  );
}

export default function ModelMarket({ initialScope = 'au' }: { initialScope?: 'au' | 'all' }) {
  const { data: C, error } = useApi<Catalogue>('/api/model-market', 60000);
  const [scope, setScope] = useState<'au' | 'all'>(initialScope);
  const [query, setQuery] = useState('');
  const [vertical, setVertical] = useState('');
  const [fn, setFn] = useState('');

  useEffect(() => {
    setScope(initialScope);
  }, [initialScope]);

  const vert = useMemo(() => (C ? LABELS(C.verticals) : {}), [C]);
  const func = useMemo(() => (C ? LABELS(C.functions) : {}), [C]);

  const auCount = useMemo(() => (C ? C.models.filter((m) => m.country === 'au').length : 0), [C]);
  const allCount = C ? C.models.length : 0;

  const q = query.trim().toLowerCase();

  const scoped = useMemo(() => {
    if (!C) return [];
    return C.models.filter((m) => {
      if (scope === 'au' && m.country !== 'au') return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q)
        || m.lab.toLowerCase().includes(q)
        || m.note.toLowerCase().includes(q)
      );
    });
  }, [C, scope, q]);

  const open = useMemo(() => scoped.filter((m) => m.openness === 'open'), [scoped]);
  const closedAll = useMemo(() => scoped.filter((m) => m.openness === 'closed'), [scoped]);

  const openGroups = useMemo(() => {
    if (!C) return [];
    return C.who_pays
      .map((w) => ({ ...w, models: open.filter((m) => m.who_pays === w.key) }))
      .filter((g) => g.models.length > 0);
  }, [C, open]);

  const closed = useMemo(
    () => closedAll.filter((m) => (!vertical || (m.verticals || []).includes(vertical)) && (!fn || (m.functions || []).includes(fn))),
    [closedAll, vertical, fn],
  );

  if (error) return <p className="mk-empty">Could not load model catalogue: {error}</p>;
  if (!C) return <p className="mk-empty">Loading model catalogue…</p>;

  const hasFilters = Boolean(vertical || fn);

  return (
    <div className="mmarket" id="modelmarket">
      <div className="mmtoolbar">
        <div className="mk-filter-group" role="group" aria-label="Filter models by region">
          <button
            type="button"
            aria-pressed={scope === 'au'}
            className={btnCls(scope === 'au' ? 'default' : 'outline', 'h-7 px-2.5')}
            onClick={() => setScope('au')}
          >
            Australia ({auCount})
          </button>
          <button
            type="button"
            aria-pressed={scope === 'all'}
            className={btnCls(scope === 'all' ? 'default' : 'outline', 'h-7 px-2.5')}
            onClick={() => setScope('all')}
          >
            All global ({allCount})
          </button>
        </div>

        <input
          type="search"
          className={fieldCls('mmsearch')}
          placeholder="Search model or lab…"
          aria-label="Search models"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <section className="mmsection" aria-labelledby="mm-open-heading">
        <div className="mmhead">
          <h2 id="mm-open-heading">Open weights <span>· {open.length}</span></h2>
          <span className="mmhint">Grouped by who pays for the free model</span>
        </div>

        {openGroups.length === 0 ? (
          <p className="mk-empty">
            No open-weight models match.
            {scope === 'au' ? (
              <button type="button" className={btnCls('outline', 'h-7 px-2.5 ml-2')} onClick={() => setScope('all')}>
                Search all global
              </button>
            ) : null}
          </p>
        ) : scope === 'au' || q ? (
          openGroups.map((g) => (
            <div key={g.key} className="mmgroup">
              <h3 className="mmsub">{g.label} <span>· {g.models.length}</span></h3>
              <div className="mmtable">
                {g.models.map((m) => <ModelRow key={m.key} m={m} vert={vert} func={func} />)}
              </div>
            </div>
          ))
        ) : (
          <div className="mmaccordions">
            {openGroups.map((g, idx) => (
              <details key={g.key} className="mk-details" open={idx === 0}>
                <summary>
                  <span>{g.label}</span>
                  <span className="mk-details-count">{g.models.length} models</span>
                </summary>
                <div className="mmtable">
                  {g.models.map((m) => <ModelRow key={m.key} m={m} vert={vert} func={func} />)}
                </div>
              </details>
            ))}
          </div>
        )}
      </section>

      <section className="mmsection" aria-labelledby="mm-closed-heading">
        <div className="mmhead">
          <h2 id="mm-closed-heading">Closed weights <span>· {closed.length} of {closedAll.length}</span></h2>
          {hasFilters ? (
            <button
              type="button"
              className={btnCls('ghost', 'h-7 px-2')}
              onClick={() => { setVertical(''); setFn(''); }}
            >
              Clear filters
            </button>
          ) : null}
        </div>

        <div className="mmfilters" role="group" aria-label="Filter closed models by vertical">
          <span className="k">Vertical</span>
          <button
            type="button"
            aria-pressed={!vertical}
            className={btnCls(!vertical ? 'default' : 'outline', 'h-7 px-2.5')}
            onClick={() => setVertical('')}
          >
            All
          </button>
          {C.verticals.map((v) => (
            <button
              key={v.key}
              type="button"
              aria-pressed={vertical === v.key}
              className={btnCls(vertical === v.key ? 'default' : 'outline', 'h-7 px-2.5')}
              onClick={() => setVertical(vertical === v.key ? '' : v.key)}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="mmfilters" role="group" aria-label="Filter closed models by function">
          <span className="k">Function</span>
          <button
            type="button"
            aria-pressed={!fn}
            className={btnCls(!fn ? 'default' : 'outline', 'h-7 px-2.5')}
            onClick={() => setFn('')}
          >
            All
          </button>
          {C.functions.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={fn === f.key}
              className={btnCls(fn === f.key ? 'default' : 'outline', 'h-7 px-2.5')}
              onClick={() => setFn(fn === f.key ? '' : f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {closed.length > 0 ? (
          <div className="mmtable">
            {closed.map((m) => <ModelRow key={m.key} m={m} vert={vert} func={func} />)}
          </div>
        ) : (
          <p className="mk-empty">
            No {scope === 'au' ? 'Australian ' : ''}closed model matches this filter.
            {scope === 'au' ? (
              <button type="button" className={btnCls('outline', 'h-7 px-2.5 ml-2')} onClick={() => setScope('all')}>
                Show global matches
              </button>
            ) : null}
          </p>
        )}
      </section>
    </div>
  );
}
