// The landing of /countries: who is building AI, and where. It runs from what a newcomer already knows (the products),
// to the map and the countries, to the ways further in, and puts the alliances last; their hand of cards is a tab of its
// own at /countries/alliances.

import type { ReactNode } from 'react';
import { InstrumentPlate } from '@/components/InstrumentPlate';
import { KNOWN_LABS } from '@/lib/countriesExplore';
import { COUNTRY_SHORT, CountryTile, houseHref, KINDS, plural, type FactionGroup, type GroupingSection, type House } from './LabCards';
import '@/styles/countries-explore.css';

const FURTHER: { href: string; title: string; about: string }[] = [
  { href: '/open-source', title: 'Open-source groups', about: 'Collectives such as Hugging Face that belong to no one country.' },
  { href: '/market', title: 'Compute & AI market', about: 'Where the money, the chips and the data centres are.' },
  { href: '/countries/research', title: 'Research institutions', about: 'The universities and public bodies behind the science.' },
  { href: '/countries/calendar', title: 'Calendar', about: 'The summits and AI conferences coming up.' },
];

interface Props {
  labs: House[];
  groups: FactionGroup[];
  sections: GroupingSection[];
  map: ReactNode;
  openReading: (g: FactionGroup) => void;
}

export default function CountriesExplore({ labs, groups, sections, map, openReading }: Props) {
  const known = KNOWN_LABS.flatMap((k) => {
    const house = labs.find((h) => h.key === k.key);
    return house ? [{ ...k, house }] : [];
  });
  return (
    <div className="cexplore">
      {known.length ? (
        <section aria-labelledby="cx-known">
          <div className="cxhead">
            <h2 id="cx-known">Names you may know</h2>
            <a href="/countries/labs">All {labs.length} labs →</a>
          </div>
          <ul className="cxknown">
            {known.map(({ key, product, line, house }) => (
              <li key={key}>
                <a className="cxlab bay fine field" href={houseHref(house)}>
                  <InstrumentPlate
                    className="cxlabart"
                    variant="lab"
                    seed={house.key}
                    kicker={house.country ? `${house.country.toUpperCase()} · LAB` : 'LAB · PROFILE'}
                    title={product}
                    subtitle={house.focus || undefined}
                  />
                  <span className="cxlabbody">
                    <b>{product}</b>
                    <span className="cxlabby">
                      <img className="flag" src={`/flags/${encodeURIComponent(house.country)}.svg`} alt="" width={18} height={12} loading="lazy" decoding="async" />
                      {house.name} · {COUNTRY_SHORT[house.country] || house.country_name}
                    </span>
                    <span className="cxlabline">{line}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="cx-where">
        <div className="cxhead">
          <h2 id="cx-where">Where AI is being built</h2>
          <a href="/countries/directory">All {groups.length} countries →</a>
        </div>
        <p className="cxabout">The number on a country is how many of its labs we follow. Choose one to see them.</p>
        <div className="cxmap">{map}</div>
        <div className="countrydir">
          {groups.slice(0, 8).map((g) => <CountryTile key={g.country} g={g} openReading={openReading} maxLabs={3} />)}
        </div>
      </section>

      <section aria-labelledby="cx-further">
        <div className="cxhead"><h2 id="cx-further">Go further</h2></div>
        <ul className="cxfurther">
          {FURTHER.map((f) => (
            <li key={f.href}><a className="cxdoor bay fine field" href={f.href}><b>{f.title} →</b><span>{f.about}</span></a></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cx-together">
        <div className="cxhead">
          <h2 id="cx-together">How countries work together</h2>
          <a href="/countries/alliances">All alliances →</a>
        </div>
        <dl className="cxkinds">
          {KINDS.map((k) => {
            const rows = sections.filter((s) => s.kind === k.key && s.key !== 'unaligned');
            return rows.length ? (
              <div key={k.key}>
                <dt><a href={`/countries/alliances#${k.hash}`}>{k.label}</a> <span>{plural(rows.length, 'group', 'groups')}</span></dt>
                <dd>{rows.map((s) => <a key={s.key} className="labchip" href={`/countries/forum/${encodeURIComponent(s.key)}`}>{s.name}</a>)}</dd>
              </div>
            ) : null;
          })}
        </dl>
      </section>
    </div>
  );
}
