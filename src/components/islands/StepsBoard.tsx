// The extra small band's lower boards (UI.md "Leaderboard"): each ship beside the outside model ten times
// its size, and the readings against size. Rendered in typed React JSX (zero dangerouslySetInnerHTML).

import { useEffect, useState } from 'react';
import { fmtParams, signed } from '@/lib/format';
import { cardCls, emptyCls, pillCls, selectCls } from '@/lib/ui';
import { shipHash } from '@/scripts/router';
import { bandOf, sizeOf, type SizeBand } from '@/scripts/views/bands';
import { drawStepsChart, STEP_METRICS, type TenTimesRow } from '@/scripts/views/leaderboard-steps';
import { Select } from '@/components/ui/select';

type StepsLeaderboard = Parameters<typeof drawStepsChart>[0];

const VERDICT: Record<string, [string, string]> = {
  ahead: ['good', 'ahead'],
  tie: ['s', 'tie'],
  behind: ['bad', 'behind'],
};

const MEASURES: [string, string, (v: number | null | undefined) => string][] = [
  ['steps', 'steps held', (v) => (v == null ? '–' : String(v))],
  ['cards', 'the four cards', (v) => (v == null ? '–' : `${v} of 4`)],
  ['one_hop', 'one hop', (v) => signed(v)],
  ['gain', 'chaining gain', (v) => signed(v)],
];

export function StepsBoard({
  lb,
  error,
  band,
}: {
  lb: StepsLeaderboard | null | undefined;
  error: string | null;
  band: SizeBand;
}) {
  const [metric, setMetric] = useState('one_hop');
  const st = lb?.steps || {};

  useEffect(() => {
    if (lb) void drawStepsChart(lb, band, metric);
  }, [lb, band, metric]);

  if (!lb) {
    return (
      <section className={cardCls(false, 'panel')}>
        <div className={emptyCls()}>{error ? `the leaderboard could not be read: ${error}` : 'reading the leaderboard…'}</div>
      </section>
    );
  }

  const rows: TenTimesRow[] = (lb.ten_times || []).filter((r) => bandOf(sizeOf(r)) === band);
  const paired = rows.filter((r) => r.reference);
  const matched = paired.filter((r) => r.matched);
  const hopAhead = paired.filter((r) => (r.measures?.one_hop || {}).verdict === 'ahead').length;

  return (
    <>
      <section className={cardCls(false, 'panel')}>
        <h2>
          At a tenth the size{' '}
          <span className="note">
            the claim, as a table: each of our ships beside the outside model nearest ten times its size, measure by measure
          </span>
        </h2>
        <div className="sqhead">
          <div className="sqp">
            <b className={matched.length ? 'good' : 's'}>
              {matched.length} of {paired.length}
            </b>
            <span>
              ships match the outside model ten times their size: behind on nothing read
              {matched.length ? ` — ${matched.map((r) => r.name).join(', ')}` : ''}
            </span>
          </div>
          <div className="sqp">
            <b>
              {hopAhead} of {paired.length}
            </b>
            <span>are ahead of it on one hop, by more than the noise ({st.one_hop_noise ?? 0.05})</span>
          </div>
        </div>
        <div className="scroll">
          <table id="lbtenth" data-nosort>
            <thead>
              <tr>
                <th>our ship</th>
                <th>parameters</th>
                <th>the outside model ten times its size</th>
                {MEASURES.map(([k, n]) => (
                  <th key={k}>
                    {n}
                    <div className="s">ours · theirs</div>
                  </th>
                ))}
                <th>the result</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((r) => {
                  const ref = r.reference;
                  const key = r.ship_key || r.name || String(r.params);
                  const shipNameCell = (
                    <td>
                      <a href={`/leaderboard/thorp/${encodeURIComponent(r.ship_key || '')}`}>
                        <b>{r.name}</b>
                      </a>
                      <div className="s">
                        {r.ship_key ? <a href={shipHash(r.ship_key)}>{r.ship || ''}</a> : r.ship || ''}
                        {r.sailings ? ` · ${r.sailings} sailing${r.sailings === 1 ? '' : 's'}` : ''}
                      </div>
                    </td>
                  );
                  if (!ref) {
                    return (
                      <tr key={key} className="lb-thorp">
                        {shipNameCell}
                        <td>{fmtParams(r.params)}</td>
                        <td colSpan={MEASURES.length + 2} className="s">
                          no outside model has been read near ten times its size ({fmtParams(10 * (r.params ?? 0))})
                        </td>
                      </tr>
                    );
                  }
                  const ms = r.measures || {};
                  const on = (v: string): string[] => MEASURES.filter(([k]) => (ms[k] || {}).verdict === v).map(([, n]) => n);
                  const ahead = on('ahead');
                  const behind = on('behind');
                  return (
                    <tr key={key} className="lb-thorp">
                      {shipNameCell}
                      <td>{fmtParams(r.params)}</td>
                      <td>
                        <a href={`/leaderboard/competitor/${encodeURIComponent(ref.model)}`}>
                          <b>{ref.name}</b>
                        </a>
                        <div className="s">
                          {fmtParams(ref.params)} · {Number(ref.times).toFixed(1)}× its size
                        </div>
                      </td>
                      {MEASURES.map(([k, , f]) => {
                        const m = ms[k];
                        if (!m || m.verdict == null) {
                          return (
                            <td key={k}>
                              <span className="s">not read</span>
                            </td>
                          );
                        }
                        const [cls, word] = VERDICT[m.verdict] || ['s', m.verdict];
                        return (
                          <td key={k}>
                            {f(m.ours)} <span className="s">·</span> {f(m.theirs)}
                            <div className={cls}>{word}</div>
                          </td>
                        );
                      })}
                      <td>
                        {r.matched ? (
                          <>
                            <span className={pillCls('good')}>matches</span>
                            <div className="s">{ahead.length ? `ahead on ${ahead.join(', ')}` : 'a tie on every measure'}</div>
                          </>
                        ) : (
                          <>
                            <span className={pillCls('')}>not yet</span>
                            <div className="s">
                              behind on {behind.join(', ')}
                              {ahead.length ? `; ahead on ${ahead.join(', ')}` : ''}
                            </div>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={MEASURES.length + 4} className={emptyCls(true)}>
                    no ship of this size has been read yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="note mt">
          The outside model is the one read nearest ten times the ship&apos;s parameters, and only from five to twenty
          times; a ship with none that close has no row to stand beside. Each cell is ours, then theirs. A one-hop lift
          within {st.one_hop_noise ?? 0.05} or a chaining gain within {st.gain_noise ?? 0.05} of the other is a{' '}
          <b>tie</b>; the cards and the steps are counts, so they tie only when equal. A ship <b>matches</b> when it is
          behind on nothing read on both sides. A ship on one sailing is one seed: its row is a reading, not yet a
          result.
        </p>
      </section>

      <section className={cardCls(false, 'panel')}>
        <h2>
          Against size{' '}
          <span className="note">
            one reading against parameters, our ships and the outside models as two lines: the same reading at a tenth
            the size is our line sitting a decade to the left
          </span>
        </h2>
        <div className="handtools">
          <label className="note" htmlFor="lbstepmetric">
            reading
          </label>
          <Select className={selectCls('')} id="lbstepmetric" value={metric} onChange={(e) => setMetric(e.target.value)}>
            {STEP_METRICS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="chart" id="lbstepschart" />
      </section>
    </>
  );
}
