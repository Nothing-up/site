// Typed React JSX subcomponents for Competitor.tsx (replaces HTML-string builders in views/competitor.ts & views/knockouts.ts).
import { CARD_FACE } from '@/lib/deck';
import { fmt, fmtParams, signed } from '@/lib/format';
import { emptyCls, pillCls } from '@/lib/ui';
import {
  DECK,
  type CompetitorCardReading,
  type CompetitorPayload,
  type CompetitorRung,
  type CompetitorStar,
  type TestHeadRow,
  type TestPayload,
} from '@/scripts/views/competitor';
import { hms, shortAbout, type CardVerdict } from '@/scripts/views/helpers';
import type { KnockoutCardVerdict, KnockoutData } from '@/scripts/views/knockouts';
import { DeckHand, type DeckHandCard } from './DeckHand';

const KO_CARDS: [string, string][] = [
  ['previous_word', 'Previous-word'],
  ['nevermore', 'Nevermore'],
  ['mover', 'Mover'],
  ['comparator', 'Comparator'],
];

const makerOf = (m: string): string => (m || '').split('/')[0] || '';
const pct = (v: number | null): string => (v == null ? '–' : `${(100 * v).toFixed(1)}%`);
const headName = (d: Pick<TestHeadRow, 'layer' | 'head'>): string =>
  `L${String(d.layer).padStart(2, '0')}.H${String(d.head).padStart(2, '0')}`;
const ROUTE_LABEL: Record<string, string> = {
  number: 'numbers',
  operator: 'operators',
  word: 'words',
  command: 'LaTeX',
  problem: 'the problem',
  sink: 'the opening mark',
};

function CardVerdictPill({ verdicts, card }: { verdicts: Record<string, CardVerdict> | null | undefined; card: string }) {
  const v = verdicts && verdicts[card];
  if (!v) return null;
  const tip = `played by ${v.chainers_lit} of the models that chain two facts; dark in ${v.non_chainers_dark} that don't`;
  if (v.valid === false) return <span className="vbadge warn" title={`${tip}: the reading is not trusted yet`}>not trusted</span>;
  if (v.marker) return <span className="vbadge marker" title={`${tip}: only the chainers play it`}>marker</span>;
  if (v.necessary) return <span className="vbadge need" title={`${tip}: every chainer plays it, so a ship must draw it`}>necessary card</span>;
  return <span className="vbadge" title={tip}>neither necessary nor a marker</span>;
}

export function CompetitorHeaderPills({ d }: { d: CompetitorPayload }) {
  if (d.thorp) {
    return (
      <span id="cppills">
        <span className={pillCls('good')}>The Factory</span>
        {!d.current ? (
          <>
            {' '}
            <span className={pillCls('')}>not the current version</span>
          </>
        ) : null}
      </span>
    );
  }
  return (
    <span id="cppills">
      {d.competitor ? (
        <>
          <span className={pillCls('blue')}>2–4B competitor</span>{' '}
        </>
      ) : null}
      {d.ladder ? <span className={pillCls('')}>reference ladder</span> : null}
    </span>
  );
}

export function CompetitorOverview({ d }: { d: CompetitorPayload }) {
  const t = d.tenth;
  if (d.thorp) {
    const sailings = d.ship?.sailings || 0;
    return (
      <div className="rungover" id="cpover">
        <div>
          <div className="k">class</div>
          <div>{d.ship?.preset ? <span>{d.ship.preset}</span> : '–'}</div>
        </div>
        <div>
          <div className="k">parameters</div>
          <div>{fmtParams(d.params)}</div>
        </div>
        <div>
          <div className="k">the ship</div>
          <div>
            {d.ship?.ship || d.ship?.ship_key || ''}
            <div className="s">
              {sailings} sailing{sailings === 1 ? '' : 's'}, every reading the mean of their latest
            </div>
          </div>
        </div>
        <div>
          <div className="k">the voyages</div>
          <div>{(d.ship?.runs || []).join(', ') || '–'}</div>
        </div>
        <div>
          <div className="k">version</div>
          <div>
            {d.version ? (
              <>
                <b>v{d.version}</b>, crowned {String(d.crowned || '').replace('T', ' ')}
              </>
            ) : (
              'not crowned'
            )}
            {(d.history || []).length ? (
              <div className="s">
                {(d.history || [])
                  .map((h) => `v${h.v} ${h.ship} (${signed(h.chaining_lift)}, ${String(h.crowned || '').replace('T', ' ')})`)
                  .join(' → ')}
              </div>
            ) : null}
            <div className="s">a new version is crowned only when a ship beats the last by more than the noise (0.03)</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rungover" id="cpover">
      <div>
        <div className="k">made by</div>
        <div>{makerOf(d.model || '') || '–'}</div>
      </div>
      <div>
        <div className="k">parameters</div>
        <div>{fmtParams(d.params)}</div>
      </div>
      <div>
        <div className="k">checkpoint</div>
        <div>
          <span className="mono">{d.model}</span>
        </div>
      </div>
      <div>
        <div className="k">Nothing Up must match it at</div>
        <div>
          {d.competitor && d.params ? (
            <>
              <b>{fmtParams((t && t.smoke_at) || d.params / 10)}</b> <span className="s">a tenth its size</span>
              {t && t.scored
                ? (['bending', 'linear'] as const)
                    .filter((k) => t[k])
                    .map((k) => {
                      const f = t[k]!;
                      return (
                        <div key={k} className="s">
                          {k === 'linear' ? 'straight' : k} forecast there {signed(f.predicted)}
                          {f.p_at_or_above_target != null ? ` · P ${Math.round(100 * f.p_at_or_above_target)}%` : ''}
                        </div>
                      );
                    })
                : null}
            </>
          ) : (
            <span className="s">not a competitor: a reference model that grades the chains</span>
          )}
        </div>
      </div>
    </div>
  );
}

export function CompetitorChainingSummary({ d }: { d: CompetitorPayload }) {
  const chainingTests = d.chains
    .map((c) => c.rungs.find((r) => /chains two facts/i.test(r.rung || '')))
    .filter((r): r is CompetitorRung => Boolean(r));
  const read = chainingTests.filter((t) => t.lift != null);
  const mean = read.length ? read.reduce((a, t) => a + (t.lift ?? 0), 0) / read.length : null;
  const passed = chainingTests.filter((t) => t.performed).length;
  const L = d.logic;

  return (
    <>
      <div className="cpsum" id="cpsum">
        {!d.scored ? (
          <div className={emptyCls()}>not scored yet: the competitors are being scored now, a few minutes each</div>
        ) : (
          <>
            <div className="tfs">
              <b>{mean == null ? '–' : signed(mean)}</b>
              <span>chaining lift (mean of the four)</span>
            </div>
            <div className="tfs">
              <b>
                {passed} of {chainingTests.length}
              </b>
              <span>chaining tests performed</span>
            </div>
            <div className="tfs">
              <b className={L && L.performed ? 'good' : ''}>{L && L.gain != null ? signed(L.gain) : 'not read'}</b>
              <span>
                chaining gain on the logic deck
                {L && L.score != null ? `, ${Math.round(100 * L.score)}% of items right` : ''}
                {L && L.items_n ? `, ${L.items_n} items` : ''}
                {L && L.performed ? ' ✓' : ''}
              </span>
            </div>
          </>
        )}
      </div>

      <div className="scroll">
        <table id="cptests" data-nosort>
          <thead>
            <tr>
              <th>test</th>
              <th>chain</th>
              <th>lift</th>
              <th>share right</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {chainingTests.map((x, i) => (
              <tr key={x.key}>
                <td>
                  <a href={`/sleeper-service/discoveries/${x.key}`}>
                    <b>{x.name}</b>
                  </a>
                </td>
                <td>
                  <a href={`/sleeper-service/discoveries/chains/${d.chains[i].key}`}>{d.chains[i].name}</a>
                </td>
                <td className={x.performed ? 'good' : ''}>{x.lift != null ? signed(x.lift) : '–'}</td>
                <td>{x.score != null ? `${Math.round(100 * x.score)}%` : '–'}</td>
                <td>{x.performed ? '✓' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

interface HandRow extends DeckHandCard {
  x: CompetitorCardReading | null;
  thr: number | null | undefined;
}

const STATE_LABEL: Record<'unlit' | 'unread' | 'unreadable', string> = {
  unlit: 'in the deck',
  unread: 'not read',
  unreadable: 'unreadable',
};

export function CompetitorHandSection({ d, stars, hasBridge }: { d: CompetitorPayload; stars: CompetitorStar[]; hasBridge: boolean }) {
  const C = d.cards;
  const read2 = !C || C.attention_readable !== false;
  const thrOf = (key: string): number | null | undefined => stars.find((s) => s.key === key)?.threshold;

  const hand: HandRow[] = DECK.map(([key, name]) => {
    const raw = C && C[key];
    const x = raw && typeof raw === 'object' ? raw : null;
    const thr = thrOf(key);
    const state: DeckHandCard['state'] = !C
      ? 'unread'
      : key !== 'bridge' && !read2
        ? 'unreadable'
        : !x
          ? 'unread'
          : x.lit || x.lit_shared
            ? 'lit'
            : x.max == null && key === 'bridge'
              ? 'unreadable'
              : 'unlit';
    const best = x ? Math.max(x.max ?? -Infinity, x.shared ?? -Infinity) : null;
    const star = stars.find((s) => s.key === key);
    return {
      key,
      name,
      held: state === 'lit',
      state,
      near: thr && best != null && isFinite(best) ? best / thr : null,
      x,
      thr,
      untrusted: false,
      about: star ? shortAbout(star.about) : undefined,
      href: '/sleeper-service/discoveries/stars',
    };
  });

  return (
    <div id="cpcards">
      <DeckHand cards={hand} empty={!C ? 'its cards are being read' : 'no card lit yet'} />
      <div className="scroll">
        <table className="decktable" data-nosort>
          <thead>
            <tr>
              <th>card</th>
              <th />
              <th>its reading</th>
              <th>the mark</th>
              <th>the judge</th>
            </tr>
          </thead>
          <tbody>
            {hand.map((c) => {
              const x: CompetitorCardReading = c.x || {};
              const f = CARD_FACE[c.key] || { rank: '', suit: '', short: c.name || '' };
              return (
                <tr key={c.key} className={c.held ? 'held' : ''}>
                  <td>
                    <span className="suitmark">
                      {f.rank}
                      {f.suit}
                    </span>{' '}
                    <b>{c.name}</b>
                  </td>
                  <td>
                    {c.held ? (
                      <span className={pillCls('good')}>in hand</span>
                    ) : (
                      <span className={pillCls('')}>{STATE_LABEL[c.state as 'unlit' | 'unread' | 'unreadable']}</span>
                    )}
                  </td>
                  <td>
                    {c.state === 'unread' ? (
                      <span className="s">not read yet</span>
                    ) : c.state === 'unreadable' ? (
                      <span className="s">unreadable</span>
                    ) : c.key === 'bridge' ? (
                      <>
                        best {x.max != null ? `${fmt(x.max)} nats` : <i>unreadable</i>}
                        {x.best_layer != null ? ` at layer ${x.best_layer}${x.layers ? ` of ${x.layers}` : ''}` : ''}
                      </>
                    ) : (
                      <>
                        one head {x.max != null ? fmt(x.max) : '–'}
                        {x.shared != null
                          ? ` · shared ${fmt(x.shared)}${x.shared_layer != null ? ` (layer ${x.shared_layer})` : ''}`
                          : ''}
                        {'copy_gain' in x ? (
                          <>
                            {' · copy gain '}
                            {x.copy_gain != null ? `${fmt(x.copy_gain)} nats/token` : <i>unreadable</i>}
                          </>
                        ) : null}
                      </>
                    )}
                  </td>
                  <td>{c.thr != null ? c.thr : '–'}</td>
                  <td>
                    <CardVerdictPill verdicts={d.card_verdicts} card={c.key} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {hasBridge ? (
        <>
          <div className="k mt">
            the bridge over layers <span className="s">nats at the answer&apos;s position; the mark dotted</span>
          </div>
          <div className="chart cpbridge" id="cpbridge" />
        </>
      ) : null}
    </div>
  );
}

export function CompetitorKnockoutView({ k, chartId }: { k: KnockoutData; chartId: string }) {
  const base = k.baseline || {};
  const v = k.verdict || {};
  const rows = KO_CARDS.filter(([key]) => v[key] || k[key]);

  return (
    <div id="cpknock">
      <div className="kobadges">
        {KO_CARDS.map(([key, name]) => {
          const x = v[key];
          const f = CARD_FACE[key] || { rank: '', suit: '', short: name };
          if (!x) {
            return (
              <span key={key} className="kobadge">
                <b>
                  {f.rank}
                  {f.suit}
                </b>{' '}
                {name} <i>not knocked out</i>
              </span>
            );
          }
          const title = `${x.measure || 'cause_gain'} dropped ${x.drop != null ? x.drop.toFixed(3) : '–'}; the largest random drop ${x.largest_random_drop != null ? x.largest_random_drop.toFixed(3) : '–'}; chaining lift dropped ${x.chaining_lift_drop != null ? x.chaining_lift_drop.toFixed(3) : '–'}`;
          return (
            <span key={key} className={`kobadge${x.necessary ? ' need' : ''}`} title={title}>
              <b>
                {f.rank}
                {f.suit}
              </b>{' '}
              {name} <i>{x.necessary ? 'NECESSARY' : 'not shown'}</i>
            </span>
          );
        })}
      </div>
      <div className="row koro">
        <div className="chart" id={chartId} />
        <div className="scroll">
          <table className="kotable" data-nosort>
            <thead>
              <tr>
                <th>card</th>
                <th>measure</th>
                <th>lost</th>
                <th>largest random</th>
                <th>chaining lift lost</th>
                <th>verdict</th>
                <th>
                  its {k.k || 8} heads <span className="s">layer:head</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([key, name]) => {
                const x: KnockoutCardVerdict = v[key] || {};
                const heads = (k.card_heads || {})[key] || [];
                const measure = (x.measure || (key === 'comparator' ? 'order_gain' : 'cause_gain')).replace('_', ' ');
                return (
                  <tr key={key}>
                    <td>
                      <b>{name}</b>
                    </td>
                    <td className="s">{measure}</td>
                    <td>{x.drop != null ? signed(x.drop) : '–'}</td>
                    <td>{x.largest_random_drop != null ? signed(x.largest_random_drop) : '–'}</td>
                    <td>{x.chaining_lift_drop != null ? signed(x.chaining_lift_drop) : '–'}</td>
                    <td>
                      <span className={pillCls(x.necessary ? 'good' : '')}>{x.necessary ? 'necessary' : 'not shown'}</span>
                    </td>
                    <td className="mono kohd">{heads.map((h) => `${h[0]}:${h[1]}`).join(' ')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="s">
            baseline: cause gain {base.cause_gain != null ? signed(base.cause_gain) : '–'} · order gain{' '}
            {base.order_gain != null ? signed(base.order_gain) : '–'} · logic gain{' '}
            {base.logic_gain != null ? signed(base.logic_gain) : '–'} · chaining lift{' '}
            {base.chaining_lift != null ? signed(base.chaining_lift) : '–'}
            {k.layers ? ` · ${k.layers} layers × ${k.heads} heads` : ''}
          </p>
        </div>
      </div>
    </div>
  );
}

export function CompetitorRungsTable({ d }: { d: CompetitorPayload }) {
  if (!d.chains.length) return null;
  const width = Math.max(...d.chains.map((c) => c.rungs.length - 1));
  return (
    <div className="scroll">
      <table id="cprungs" data-nosort>
        <thead>
          <tr>
            <th>chain</th>
            {d.chains[0].rungs.slice(0, width).map((r, i) => (
              <th key={r.key || i}>{r.rung || ''}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {d.chains.map((c) => (
            <tr key={c.key}>
              <td>
                <a href={`/sleeper-service/discoveries/chains/${c.key}`}>
                  <b>{c.name}</b>
                </a>
              </td>
              {c.rungs.slice(0, width).map((r) => (
                <td key={r.key}>
                  <a href={`/sleeper-service/discoveries/${r.key}`}>{r.name}</a>
                  <div className={r.performed ? 'good' : 's'}>
                    {r.lift != null
                      ? `${signed(r.lift)} · ${r.score != null ? `${Math.round(100 * r.score)}%` : ''}${r.performed ? ' ✓' : ''}`
                      : 'not read'}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HeadRowTr({ row }: { row: TestHeadRow }) {
  return (
    <tr>
      <td className="mono">{headName(row)}</td>
      <td>{row.questions}</td>
      <td>{(100 * row.mean_trigger).toFixed(0)}%</td>
      <td>{(row.top_route && ROUTE_LABEL[row.top_route]) || row.top_route || '–'}</td>
      <td>{row.mean_selectivity != null ? `${row.mean_selectivity.toFixed(1)}×` : '–'}</td>
    </tr>
  );
}

export function CompetitorBenchTests({ tests }: { tests: TestPayload[] | null | undefined }) {
  if (!tests || !tests.length) {
    return (
      <div className={emptyCls()}>
        no benchmark test is recorded on this model yet. The first is MATH-500: 500 competition problems, thinking on,
        every head&apos;s attention traced over the answer (thorp.math_heads).
      </div>
    );
  }

  return (
    <>
      {tests.map((t, ti) => {
        const subjects = Object.entries(t.by_subject || {}).sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]));
        const levels = Object.entries(t.by_level || {}).sort((a, b) => Number(a[0]) - Number(b[0]));
        const all = (t.heads?.heads || []).slice(0, 8);
        const sel = (t.heads?.selective || []).slice(0, 8);

        return (
          <div key={t.key} className="testrow" style={{ marginTop: ti ? 24 : 0 }}>
            <div className="k">
              {t.name} <span className="s">{t.about || ''}</span>
            </div>
            <div className="cpsum">
              <div className="tfs">
                <b>{pct(t.accuracy)}</b>
                <span>
                  accuracy, of the answers that finished
                  {t.accuracy == null ? '' : ` (${t.correct} of ${t.graded})`}
                </span>
              </div>
              <div className="tfs">
                <b>{t.n}</b>
                <span>
                  questions asked
                  {t.truncated
                    ? `; ${t.truncated} hit the ${t.tokens_cap}-token cap and are not graded`
                    : `, all finished within ${t.tokens_cap} tokens`}
                </span>
              </div>
              <div className="tfs">
                <b>{t.mean_answer_tokens != null ? Math.round(t.mean_answer_tokens) : '–'}</b>
                <span>tokens a reasoning trace, on average</span>
              </div>
              <div className="tfs">
                <b>{t.seconds != null ? hms(t.seconds) : '–'}</b>
                <span>the run{t.run_at ? `, ${String(t.run_at).replace('T', ' ')}` : ''}</span>
              </div>
            </div>

            <div className="row">
              <div>
                <div className="k">By subject</div>
                <div className="scroll">
                  <table data-nosort>
                    <thead>
                      <tr>
                        <th>subject</th>
                        <th>asked</th>
                        <th>graded</th>
                        <th>accuracy</th>
                        <th>tokens</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subjects.map(([k, v]) => (
                        <tr key={k}>
                          <td>{k}</td>
                          <td>{v.n}</td>
                          <td>{v.graded}</td>
                          <td className={v.accuracy != null && v.accuracy >= (t.accuracy ?? 0) ? 'good' : ''}>{pct(v.accuracy)}</td>
                          <td>{Math.round(v.mean_answer_tokens)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div>
                <div className="k">
                  By level <span className="s">MATH&apos;s own difficulty, 1 to 5</span>
                </div>
                <div className="scroll">
                  <table data-nosort>
                    <thead>
                      <tr>
                        <th>level</th>
                        <th>asked</th>
                        <th>graded</th>
                        <th>accuracy</th>
                        <th>tokens</th>
                      </tr>
                    </thead>
                    <tbody>
                      {levels.map(([k, v]) => (
                        <tr key={k}>
                          <td>level {k}</td>
                          <td>{v.n}</td>
                          <td>{v.graded}</td>
                          <td>{pct(v.accuracy)}</td>
                          <td>{Math.round(v.mean_answer_tokens)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="row">
              <div>
                <div className="k">
                  Heads that triggered most often{' '}
                  <span className="s">
                    over every answer&apos;s tokens; the count is of questions where the head was among the 12 strongest
                    readers
                  </span>
                </div>
                <div className="scroll">
                  <table data-nosort>
                    <thead>
                      <tr>
                        <th>head</th>
                        <th>questions</th>
                        <th>mean trigger</th>
                        <th>aimed at</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {all.map((row) => (
                        <HeadRowTr key={`${row.layer}-${row.head}`} row={row} />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div>
                <div className="k">
                  Heads aimed at content{' '}
                  <span className="s">
                    the same readings, less the sink heads: what its attention went to rather than the window&apos;s
                    opening mark
                  </span>
                </div>
                <div className="scroll">
                  <table data-nosort>
                    <thead>
                      <tr>
                        <th>head</th>
                        <th>questions</th>
                        <th>mean trigger</th>
                        <th>aimed at</th>
                        <th>selectivity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sel.length ? (
                        sel.map((row) => <HeadRowTr key={`${row.layer}-${row.head}`} row={row} />)
                      ) : (
                        <tr>
                          <td colSpan={5} className="s">
                            no content-aimed head rose yet
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
