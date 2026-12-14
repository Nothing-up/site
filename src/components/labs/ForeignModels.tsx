// Outside models, size-band cards, and model families in Masaq' Reach (Countries / Labs / Forum views).
// Replaces scripts/views/harbours.ts with typed React JSX (zero dangerouslySetInnerHTML).

import { big, safeHref } from '@/lib/format';
import { cardCls, emptyCls, pillCls } from '@/lib/ui';
import { artSrc } from '@/scripts/views/helpers';
import { BANDS, BAND, bandOf, sizeOf, type SizeBand } from '@/scripts/views/bands';

export interface HarbourRung {
  preset: string;
  name?: string | null;
  shown?: string | null;
  role?: string | null;
  total?: number | null;
  nominal?: number | null;
  measured?: boolean | null;
  planned?: boolean | null;
  status?: string | null;
  harbour?: string | null;
  params?: number | null;
}

export interface ForeignShip {
  key: string;
  label?: string | null;
  model?: string | null;
  lab?: string | null;
  flag?: string | null;
  flag_name?: string | null;
  chained?: boolean | null;
  params?: number | null;
  total?: number | null;
}

export interface HarbourLadder {
  rungs?: HarbourRung[] | null;
  foreign?: (ForeignShip | Record<string, unknown>)[] | null;
}

export type Approach = {
  model_id: string;
  name: string;
  lab_key: string;
  country: string;
  params: number | null;
  url: string;
  approaches: {
    goal_id: string;
    goal_text: string;
    goal_status: string;
    role: string;
    note: string;
    expedition_key: string;
    expedition_name: string;
  }[];
};

export interface FamilyMember {
  name: string;
  read: boolean;
  key: string | null;
  params: number | null;
  href: string | null;
  chained?: boolean;
  approach?: { goal: string; href: string };
}

export interface FamilyLine {
  key: string;
  name: string;
  members: FamilyMember[];
  models: number;
  read: number;
}

export interface FamilyHouse {
  key: string;
  name: string;
  short: string;
  flag: string;
  country_name: string;
  blurb: string;
  href: string;
  families: FamilyLine[];
  models: number;
  read: number;
}

export interface FamilyType {
  key: string;
  name: string;
  blurb: string;
  houses: FamilyHouse[];
  models: number;
  read: number;
}

export interface FamilyHouseSummary {
  key: string;
  name: string;
  short: string;
  flag: string;
  country_name: string;
  blurb: string;
  href: string;
  models: number;
  read: number;
  families: number;
}

export interface ModelFamilies {
  country: string;
  types: FamilyType[];
  houses: FamilyHouseSummary[];
  models: number;
  read: number;
  families: number;
}

const ROLE_WORDS: Record<string, string> = { beat: 'to beat', compare: 'read beside it', study: 'taken apart' };
const normId = (v: unknown): string => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const tailOf = (id: string): string => id.split('/').pop() || id;
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

function foreignShips(ladder: HarbourLadder | null | undefined): ForeignShip[] {
  const by = new Map<string, ForeignShip>();
  for (const raw of (ladder && ladder.foreign) || []) {
    const x = raw as ForeignShip;
    const prev = by.get(x.key);
    if (!prev || (sizeOf(prev) == null && sizeOf(x) != null)) by.set(x.key, x);
  }
  return [...by.values()];
}

const approachOn = (x: ForeignShip, cards: Approach[]): Approach | undefined =>
  cards.find((c) => normId(c.model_id) === normId(x.model) || normId(tailOf(c.model_id)) === normId(x.label));

/** Count tracked outside models (plus unread approach targets) belonging to a country. */
export function countForeignCountryModels(
  ladder: HarbourLadder | null | undefined,
  country: string,
  labCountry: Record<string, string>,
  approaches: Approach[] = [],
): number {
  const ships = foreignShips(ladder);
  const known = new Set(Object.values(labCountry));
  const of = (x: ForeignShip): string => (x.lab ? labCountry[x.lab] : '') || (x.flag && known.has(x.flag) ? x.flag : '');
  const listCount = ships.filter((x) => of(x) === country).length;
  const unreadCount = approaches.filter((c) => c.country === country && !ships.some((x) => approachOn(x, [c]))).length;
  return listCount + unreadCount;
}

function FlagIcon({ flag, name }: { flag: string | null | undefined; name?: string | null }) {
  if (!flag) return null;
  const label = name || flag;
  return <img className="flag" src={`/flags/${encodeURIComponent(flag)}.svg`} alt={label} title={label} loading="lazy" />;
}

function ApproachLines({ approach }: { approach: Approach }) {
  return (
    <>
      {approach.approaches.map((a, idx) => (
        <div key={`${a.goal_id}-${idx}`}>
          <div className="job">{a.goal_id}: {a.goal_text}</div>
          <div className="foot">
            <span>{ROLE_WORDS[a.role] || a.role}{a.note ? ` — ${a.note}` : ''}</span>
            <span className={pillCls('accent')}>{a.goal_status}</span>
          </div>
        </div>
      ))}
    </>
  );
}

/** Four deployment size-band cards for `/countries/models`. */
export function SizeBandCardsGrid({ ladder }: { ladder: HarbourLadder | null | undefined }) {
  const ships = foreignShips(ladder);
  return (
    <div className="cards">
      {BANDS.map((b) => {
        const inBand = ships.filter((x) => bandOf(sizeOf(x)) === b.key);
        const ours = ((ladder && ladder.rungs) || []).filter((r) => bandOf(sizeOf(r)) === b.key);
        return (
          <a key={b.key} className={cardCls(true, 'card bandcard')} href={`/countries/models/${b.key}`} data-band={b.key}>
            <img
              className="cardart ship"
              src={`/art/${b.art}.webp`}
              alt=""
              loading="lazy"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
            <div className="top"><span className="preset">{b.name}</span><span className="nm">{b.range}</span></div>
            <div className="job">{b.about}</div>
            <div className="ov">
              <div>{inBand.length ? <><b>{inBand.length}</b> outside model{inBand.length === 1 ? '' : 's'}</> : 'no outside model in this band yet'}</div>
              <div className="s">our fleet here: {ours.length ? ours.map((r) => r.preset).join(' · ') : 'none'}</div>
            </div>
            <div className="foot">
              <span>{inBand.length} model{inBand.length === 1 ? '' : 's'}</span>
              <span>{inBand.filter((x) => x.chained).length} chain-graded</span>
            </div>
            <div className="foot"><span /><span>open the band →</span></div>
          </a>
        );
      })}
    </div>
  );
}

/** Filtered outside ships grid for `/countries/models/<band>`. */
export function ForeignShipsGrid({
  ladder,
  band,
  approaches = [],
}: {
  ladder: HarbourLadder | null | undefined;
  band: SizeBand | null;
  approaches?: Approach[];
}) {
  const ships = foreignShips(ladder);
  const info = band ? BAND(band) : null;
  const count = (b: SizeBand): number => ships.filter((x) => bandOf(sizeOf(x)) === b).length;
  const list = (band ? ships.filter((x) => bandOf(sizeOf(x)) === band) : ships)
    .sort((a, b) => (sizeOf(b) || 0) - (sizeOf(a) || 0));

  return (
    <div className="cards">
      <div className="sizefilter" role="group" aria-label="filter the outside ships by size">
        <a className={pillCls(band ? '' : 'accent')} href="/countries/models">
          All <span className="s">{ships.length}</span>
        </a>
        {BANDS.map((b) => (
          <a key={b.key} className={pillCls(band === b.key ? 'accent' : '')} href={`/countries/models/${b.key}`} title={b.range}>
            {b.name} <span className="s">{count(b.key)}</span>
          </a>
        ))}
      </div>
      <div className="k" style={{ gridColumn: '1/-1' }}>
        {list.length} outside ship{list.length === 1 ? '' : 's'}
        {info ? <> in {info.name.toLowerCase()} <span className="s">{info.range}</span></> : ' in the Reach'}{' '}
        <span className="s">biggest first: not ours to build, read on our decks</span>
      </div>
      {list.length ? (
        list.map((x) => {
          const p = sizeOf(x);
          const approach = approachOn(x, approaches);
          return (
            <a key={x.key} className={cardCls(true, 'card classcard')} href={`/foreign/${encodeURIComponent(x.key)}`}>
              {x.key ? (
                <img
                  className="cardart ship"
                  src={artSrc(x.key)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width={1024}
                  height={576}
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : null}
              <div className="top">
                <span className="preset">{p ? big(p) : '–'}</span>
                <span className="nm"><FlagIcon flag={x.flag} name={x.flag_name} /> {x.label}</span>
              </div>
              <div className="job">an outside model in Masaq&apos; Reach: read-only decks, logic, cards and held-out books</div>
              <div className="foot">
                <span>{x.chained ? 'chain-graded' : 'no chain grades'}</span>
                <span className={pillCls('accent')}>foreign</span>
              </div>
              {approach ? (
                <>
                  <div className="k">an approach on this model</div>
                  <ApproachLines approach={approach} />
                </>
              ) : null}
            </a>
          );
        })
      ) : (
        <div className={emptyCls()}>no outside model read in this band yet: the largest read here is Qwen3.8-27B at 27B</div>
      )}
    </div>
  );
}

function FamilyMemberPill({ member: m }: { member: FamilyMember }) {
  const pill = m.read && m.href ? (
    <a
      className={`${pillCls('accent')} mfmember`}
      href={safeHref(m.href)}
      title={`${m.name}: read on our decks${m.chained ? ', chain-graded' : ''}`}
    >
      {m.name}{m.params ? <> <span className="s">{big(m.params)}</span></> : null}
    </a>
  ) : (
    <span className={`${pillCls('')} mfmember mfunread`} title={`${m.name}: not read on our decks yet`}>
      {m.name} <span className="s">not read</span>
    </span>
  );
  return (
    <>
      {pill}
      {m.approach?.href ? (
        <a className="mfapproach" href={safeHref(m.approach.href)} title={`${m.approach.goal || 'a goal'} takes this model up`}>
          ◈
        </a>
      ) : null}
    </>
  );
}

function FamilyLinesList({ families }: { families: FamilyLine[] }) {
  return (
    <div className="mflines">
      {families.map((f) => (
        <div key={f.key} className="mfline">
          <span className="mflinename">{f.name}</span>
          <span className="mfmembers">
            {f.members.map((m, i) => <FamilyMemberPill key={m.key || `${m.name}-${i}`} member={m} />)}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Open-source / country model families grouped by modality type and house. */
export function ModelFamiliesView({ data, where = 'this faction' }: { data: ModelFamilies; where?: string }) {
  return (
    <div className="modelfams">
      {(data.types || []).map((t) => (
        <section key={t.key} className="mftype" id={`type-${t.key}`}>
          <h2 className="band labgroup">
            {t.name} <span className="q">{t.blurb}</span>{' '}
            <span className="s">
              {plural(t.models, 'model', 'models')} · {t.read} read
              {t.houses.length ? ` · ${plural(t.houses.length, 'house', 'houses')}` : ''}
            </span>
          </h2>
          {t.houses.length ? (
            t.houses.map((h) => (
              <div key={h.key} className="mfhouse">
                <h3 className="mfhousehead">
                  <FlagIcon flag={h.flag} name={h.country_name} />{' '}
                  <a className="mfhousename" href={h.href}>{h.short}</a>{' '}
                  <span className="q">{h.blurb}</span>{' '}
                  <span className="s">{plural(h.models, 'model', 'models')} · {h.read} read</span>
                </h3>
                <FamilyLinesList families={h.families} />
              </div>
            ))
          ) : (
            <div className={emptyCls()}>no {t.name.toLowerCase()} model of {where} is in the Reach yet.</div>
          )}
        </section>
      ))}
    </div>
  );
}

/** Single-house focused view of its model families across modality types. */
export function HouseFamiliesView({ data, houseKey }: { data: ModelFamilies; houseKey: string }) {
  const house = (data.houses || []).find((h) => h.key === houseKey);
  if (!house) return null;
  return (
    <div className="mfhouse mffocus">
      <div className="mfhousehead">
        <FlagIcon flag={house.flag} name={house.country_name} />{' '}
        <b className="mfhousename">{house.short}</b>{' '}
        <span className="q">{house.blurb}</span>{' '}
        <span className="s">
          {plural(house.models, 'model', 'models')} · {plural(house.families, 'family', 'families')} · {house.read} read
        </span>{' '}
        <a className="mfhouselink" href={house.href}>its page →</a>
      </div>
      {(data.types || []).map((t) => {
        const h = t.houses.find((x) => x.key === houseKey);
        if (!h) return null;
        return (
          <section key={t.key} className="mftype">
            <h3 className="band labgroup">
              {t.name} <span className="q">{t.blurb}</span>{' '}
              <span className="s">
                {plural(h.families.length, 'family', 'families')} · {plural(h.models, 'model', 'models')} · {h.read} read
              </span>
            </h3>
            <FamilyLinesList families={h.families} />
          </section>
        );
      })}
    </div>
  );
}
