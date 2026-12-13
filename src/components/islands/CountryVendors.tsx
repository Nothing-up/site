// The country page's layer above (16 November, Justin: "for each country we have labs which create models but we
// also need commercial entities that sell things on top of other people's models. Discuss in terms of the
// australian landscape"): the companies whose product is somebody else's model, the houses they stand on, and the
// ratio between the makers and the sellers. The rows are `s4.vendors` through thorp/vendors.py; Australia is the
// first map. `evidence` is shown on every card, because a disclosed base model and an inferred one are not the
// same fact.

import { cardCls, emptyCls, pillCls } from '@/lib/ui';
import { safeHref } from '@/lib/format';
import { useApi } from '@/lib/useApi';
import '@/styles/vendors.css';
import { Tip } from '@/components/ui/tooltip';

interface Layer { key: string; label: string; blurb: string; count: number }
interface Stand { key: string; name: string; lab_name: string; href: string; count: number }
interface Vendor {
  key: string;
  name: string;
  short: string;
  city: string;
  founded: string;
  kind: string;
  layer: string;
  layer_label: string;
  makes_models: boolean;
  builds_on: string[];
  offer: string;
  buyer: string;
  stage: string;
  team_size: number;
  url: string;
  evidence: string;
  sources: string[];
}
interface Payload {
  as_of: string;
  country: string;
  country_name: string;
  layers: Layer[];
  makers: number;
  sellers: number;
  stands_on: Stand[];
  vendors: Vendor[];
}

const LAYER_CLASS: Record<string, string> = {
  pretrain: 'pretrain',
  vertical: 'vertical',
  agent: 'agent',
  application: 'application',
};

export default function CountryVendors({ country, name }: { country: string; name: string }) {
  const { data, error } = useApi<Payload>(`/api/vendors?country=${encodeURIComponent(country)}`, 60000);

  if (error) return <div className={emptyCls()}>the commercial layer could not be read: {error}</div>;
  if (!data) return <div className={emptyCls()}>reading the commercial layer…</div>;
  if (!data.vendors.length) {
    return (
      <div className={emptyCls()}>
        no commercial entity of {name} is mapped yet. The first map is Australia; a country fills the same way its
        labs do, one row at a time.
      </div>
    );
  }

  const total = data.vendors.length;
  const pct = (n: number): number => Math.round((100 * n) / total);
  const labName = (key: string): string => data.stands_on.find((s) => s.key === key)?.name || key;

  return (
    <section className="vendors">
      <p className="note labnote vendlead">
        A country&apos;s Labs tab is who makes the model. This is who sells on top of one: of the {total} commercial
        entities mapped here, <b>{data.makers}</b> make the model they sell and <b>{data.sellers}</b> sell on someone
        else&apos;s. The bar is the stack; the row beneath it is whose cognition the layer above stands on.
      </p>

      <div className="vendstack" role="img" aria-label={data.layers.map((l) => `${l.label}: ${l.count}`).join(', ')}>
        {data.layers.map((l) => (l.count ? (
          <span key={l.key} className={`vendseg ${LAYER_CLASS[l.key] || 'application'}`} style={{ width: `${pct(l.count)}%` }} title={`${l.label}: ${l.count}`}>
            {l.count}
          </span>
        ) : null))}
      </div>
      <div className="vendlegend">
        {data.layers.map((l) => (
          <span key={l.key} className="vendkey">
            <i className={`venddot ${LAYER_CLASS[l.key] || 'application'}`} />
            <b>{l.label}</b> {l.count} <span className="s">· {l.blurb}</span>
          </span>
        ))}
      </div>

      <div className="vendstandson">
        <span className="k">the layer above stands on</span>
        {data.stands_on.length ? data.stands_on.map((s) => (
          s.href ? (
            <Tip key={s.key} label={`${s.lab_name}: ${s.count} of the vendors mapped here build on it`}><a className="vendstand" href={s.href}>
              {s.name} <b>{s.count}</b>
            </a></Tip>
          ) : (
            <span key={s.key} className="vendstand">{s.name} <b>{s.count}</b></span>
          )
        )) : <span className="s">nothing: every entity here makes what it sells</span>}
        <span className="s">a vendor that uses three houses counts once in each</span>
      </div>

      <div className="labgrid vendgrid">
        {data.vendors.map((v) => (
          <Tip key={v.key} label={`${v.name}: ${v.offer}`}><a className={cardCls(true, 'card vendcard')} href={safeHref(v.url)} target="_blank" rel="noreferrer">
            <div className="vendhead">
              <span className="labname">{v.short || v.name}</span>
              <span className={`vendpill ${LAYER_CLASS[v.layer] || 'application'}`}>{v.layer_label}</span>
            </div>
            <div className="vendon">
              {v.makes_models
                ? <span className={pillCls('good')}>makes its own models</span>
                : v.builds_on.length
                  ? <span className="vendbuilds">stands on {v.builds_on.map(labName).join(' · ')}</span>
                  : <span className="s">no base model recorded</span>}
            </div>
            <p className="vendoffer">{v.offer}</p>
            <div className="vendbuyer">sells to {v.buyer}</div>
            <div className="vendfoot">
              <span>{[v.city, v.stage, v.founded ? `since ${v.founded}` : ''].filter(Boolean).join(' · ')}</span>
              <span className={`vevidence ${v.evidence}`} title={v.evidence === 'disclosed'
                ? 'the company says which models it uses'
                : 'inferred from its docs, job ads and product behaviour'}>
                {v.evidence === 'disclosed' ? 'base models disclosed' : 'base models inferred'}
              </span>
            </div>
          </a></Tip>
        ))}
      </div>

      <p className="note labnote">
        Every card&apos;s evidence is marked: <b>disclosed</b> where the company says which models it uses,{' '}
        <b>inferred</b> where the reading comes from its documentation, job ads and product behaviour. The mapped
        rows are a map, not a census; sources are on each row in the store. {data.as_of ? `Read ${data.as_of}.` : ''}
      </p>
    </section>
  );
}
