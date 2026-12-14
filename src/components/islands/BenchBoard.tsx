// Published benchmark boards for measured size bands (Artificial Analysis readings).
// Rendered in typed React JSX (zero dangerouslySetInnerHTML, zero Record<string, any>).

import { useEffect, useState } from 'react';
import { TestCard } from '@/components/TestCard';
import { cardCls, emptyCls } from '@/lib/ui';
import { esc, fmtParams } from '@/lib/format';
import { bandOf, type SizeBand } from '@/scripts/views/bands';
import { useDoc } from '@/lib/reach';

interface BenchSource {
  name?: string;
  href?: string;
  note?: string;
}

interface BenchModel {
  key: string;
  label: string;
  maker: string;
  params: number | null;
}

interface BenchTest {
  key: string;
  name: string;
  group: string;
  about: string;
  unit: string;
  link: { href: string; label: string };
  values: Record<string, number | null>;
}

interface BenchDoc {
  source: BenchSource;
  models: BenchModel[];
  tests: BenchTest[];
}

const pct = (v: number, unit: string): string => (unit === '%' ? `${v.toFixed(1)}%` : String(Math.round(v)));

function rankModels(test: BenchTest, models: BenchModel[]) {
  const rows = models
    .map((m) => ({ m, v: test.values[m.key] ?? null }))
    .sort((a, b) => (b.v ?? -Infinity) - (a.v ?? -Infinity));
  const ranked = rows.filter((r) => r.v != null);
  return { rows, ranked };
}

function buildLeadStatHtml(test: BenchTest, models: BenchModel[], ranked: { m: BenchModel; v: number | null }[]): string {
  const best = ranked[0];
  return best
    ? `<div class="sqp"><b class="good">${pct(best.v as number, test.unit)}</b><span>${esc(best.m.label)}, the best of ${ranked.length} published</span></div>`
    : `<div class="sqp"><b>–</b><span>no published reading for this band</span></div>`;
}

function BenchTable({ test, models }: { test: BenchTest; models: BenchModel[] }) {
  const { rows, ranked } = rankModels(test, models);
  return (
    <div className="scroll">
      <table data-nosort>
        <thead>
          <tr>
            <th>#</th>
            <th>model</th>
            <th>parameters</th>
            <th>
              score <span className="s">{test.unit === '%' ? 'percent' : 'Elo'}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((r) => {
              const i = ranked.findIndex((x) => x.m.key === r.m.key);
              const rank = r.v == null ? '–' : String(i + 1);
              return (
                <tr key={r.m.key} className={`lb-outside${r.v == null ? ' unread' : ''}`}>
                  <td>{rank}</td>
                  <td>
                    <b>{r.m.label}</b>
                    <div className="s">{r.m.maker}</div>
                  </td>
                  <td>{fmtParams(r.m.params)}</td>
                  <td>{r.v == null ? <span className="s">not published</span> : <b>{pct(r.v, test.unit)}</b>}</td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={4} className={emptyCls(true)}>
                no {test.name} reading for this band
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/** The published tests of one leaderboard category (lib/testCategories.ts). */
export function PublishedBoards({ keys, band }: { keys: string[]; band?: SizeBand }) {
  const { data: bench } = useDoc<BenchDoc>('benchmarks');
  if (!bench) return null;
  const tests = keys.map((k) => bench.tests.find((t) => t.key === k)).filter((t): t is BenchTest => Boolean(t));
  if (!tests.length) return null;
  const models = bench.models.filter((m) => !band || bandOf(m.params) === band);
  if (!models.length) {
    return (
      <p className="note mt">
        No published reading for this size: {String(bench.source.name || '')}&apos;s readings here cover only the medium
        class (4B–32B), so these tests have no outside model to stand beside at this size yet.
      </p>
    );
  }
  return (
    <>
      {tests.map((t) => (
        <div key={t.key}>
          <h3 className="tbacktitle">
            Published · {t.name}{' '}
            <span className="note">
              {String(bench.source.name || '')}&apos;s readings, not ours; {t.unit === '%' ? 'percent' : 'Elo'}, higher
              is better ·{' '}
              <a href={t.link.href} target="_blank" rel="noreferrer">
                {t.link.label} ↗
              </a>
            </span>
          </h3>
          <BenchTable test={t} models={models} />
        </div>
      ))}
    </>
  );
}

export function BenchBoard({ band }: { band: SizeBand }) {
  const { data: benchDoc } = useDoc<BenchDoc>('benchmarks');
  const bench: BenchDoc = benchDoc || { source: {}, models: [], tests: [] };
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    const k = new URLSearchParams(window.location.search).get('open');
    if (k) setOpen(k);
  }, []);
  const models = bench.models.filter((m) => bandOf(m.params) === band);
  if (!models.length) return null;
  return (
    <section className={cardCls(false, 'panel')}>
      <h2>
        The tests{' '}
        <span className="note">
          one card a test this class is read on, from the published field: turn a card over for its board. These are
          Artificial Analysis&apos;s November 2026 readings, not ours — no model of this band has been read on them here
          yet
        </span>
      </h2>
      <div className={`testcards${open ? ' has-open' : ''}`}>
        {bench.tests.map((t) => {
          const { ranked } = rankModels(t, models);
          return (
            <TestCard
              key={t.key}
              id={t.key}
              open={open}
              setOpen={setOpen}
              plate={t.group}
              name={t.name}
              tag={t.group}
              about={t.about}
              link={t.link}
              stat={buildLeadStatHtml(t, models, ranked)}
            >
              <h3 className="tbacktitle">
                {t.name}{' '}
                <span className="note">
                  published readings, the medium band; {t.unit === '%' ? 'percent' : 'Elo'}, higher is better
                </span>
              </h3>
              <BenchTable test={t} models={models} />
            </TestCard>
          );
        })}
      </div>
      <p className="note mt">
        Source:{' '}
        <a href={String(bench.source.href || '')} target="_blank" rel="noreferrer">
          {String(bench.source.name || '')}
        </a>
        . {String(bench.source.note || '')} A published score is never our measurement: when a medium model is sailed on
        one of these tests, its reading joins this board with its own row and its own card, and the published rows stay
        beside it.
      </p>
    </section>
  );
}
