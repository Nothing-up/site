// The model market (17 November, Justin: "migrate all the models to this page. They should be categorized as
// closed and open weights and then the open weights models should be sorted by 'if the products free, you're
// the product' categories and the closed ones should be filtered into verticals they sell into and
// functionality"): the catalogue in frontend/src/data/model-market.json, drawn two ways -- the open weights
// by what actually pays for the free model, the closed ones by the industry they sell into and the job they do.

import { useMemo, useState } from 'react';
import { pillCls } from '@/lib/ui';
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
const chip = (on: boolean): string => pillCls(on ? 'accent' : '');

function ModelRow({ m, vert, func }: { m: Model; vert: Record<string, string>; func: Record<string, string> }) {
  return (
    <div className="mmrow">
      <img className="flag" src={flag(m.country)} alt="" loading="lazy" />
      <span className="mmname">{m.name}</span>
      <span className="mmlab">{m.lab}</span>
      <span className="mmnote">{m.note}</span>
      <span className="mmpills">
        {(m.verticals || []).map((v) => <span key={v} className={chip(false)}>{vert[v] || v}</span>)}
        {(m.functions || []).map((f) => <span key={f} className={chip(false)}>{func[f] || f}</span>)}
      </span>
    </div>
  );
}

export default function ModelMarket() {
  // 17 November: the catalogue is in Postgres (s4.model_market) and served at /api/model-market
  const { data, error } = useApi<Catalogue>('/api/model-market', 60000);
  const [vertical, setVertical] = useState('');
  const [fn, setFn] = useState('');

  const C = data;
  const who = useMemo(() => (C ? LABELS(C.who_pays) : {}), [C]);
  const vert = useMemo(() => (C ? LABELS(C.verticals) : {}), [C]);
  const func = useMemo(() => (C ? LABELS(C.functions) : {}), [C]);
  const open = C ? C.models.filter((m) => m.openness === 'open') : [];
  const closedAll = C ? C.models.filter((m) => m.openness === 'closed') : [];
  const openGroups = C ? C.who_pays.map((w) => ({ ...w, models: open.filter((m) => m.who_pays === w.key) })).filter((g) => g.models.length) : [];
  const closed = closedAll.filter((m) => (!vertical || (m.verticals || []).includes(vertical)) && (!fn || (m.functions || []).includes(fn)));

  if (error) return <p className="note labnote">the catalogue could not be read: {error}</p>;
  if (!C) return <p className="note labnote">reading the catalogue…</p>;

  return (
    <div className="mmarket" id="modelmarket">
      <p className="note labnote">
        Every model the Reach lists, in the two markets that matter. The open weights are sorted by the oldest law of
        the free product: if you are not paying, something else is. The closed ones are sorted by the industry they sell
        into and the job they do — and most of them are sold, not given.
      </p>

      <section className="mmsection">
        <h2 className="band labgroup">
          Open weights <span className="q">the weights are free; the bill is paid somewhere else — by your data, your attention, your ecosystem, the cloud, the hardware, the services, the commons or the state</span>
          <span className="s">· {open.length}</span>
        </h2>
        {openGroups.map((g) => (
          <div key={g.key} className="mmgroup">
            <h3 className="mmsub">{g.label} <span>· {g.models.length}</span></h3>
            <div className="mmtable">{g.models.map((m) => <ModelRow key={m.key} m={m} vert={vert} func={func} />)}</div>
          </div>
        ))}
      </section>

      <section className="mmsection">
        <h2 className="band labgroup">
          Closed weights <span className="q">sold per token and per contract: filtered by the vertical they sell into and the function they sell</span>
          <span className="s">· {closed.length} of {closedAll.length}</span>
        </h2>
        <div className="mmfilters" role="group" aria-label="filter the closed models">
          <span className="k">vertical</span>
          <button type="button" className={chip(!vertical)} onClick={() => setVertical('')}>All</button>
          {C.verticals.map((v) => (
            <button key={v.key} type="button" className={chip(vertical === v.key)} onClick={() => setVertical(vertical === v.key ? '' : v.key)}>{v.label}</button>
          ))}
          <span className="k">function</span>
          <button type="button" className={chip(!fn)} onClick={() => setFn('')}>All</button>
          {C.functions.map((f) => (
            <button key={f.key} type="button" className={chip(fn === f.key)} onClick={() => setFn(fn === f.key ? '' : f.key)}>{f.label}</button>
          ))}
        </div>
        {closed.length ? <div className="mmtable">{closed.map((m) => <ModelRow key={m.key} m={m} vert={vert} func={func} />)}</div> : <p className="note labnote">no closed model matches this vertical and function.</p>}
      </section>
    </div>
  );
}
