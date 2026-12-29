// One outside model (or a Nothing Up ship version), rendered in typed React JSX: the chaining result,
// the logic deck, its cards, knockout analysis, and benchmark tests (UI.md "Leaderboard").

import { useEffect, useMemo } from 'react';
import { cardCls, crumbCls, emptyCls } from '@/lib/ui';
import { sectionProps, useApi, useRoute } from '@/lib/useApi';
import {
  drawCompetitorCharts,
  extractCompetitorCharts,
  type CompetitorPayload,
} from '@/scripts/views/competitor';
import type { KnockoutData } from '@/scripts/views/knockouts';
import { TabNav } from '../TabNav';
import { useAddressTab } from '@/lib/use-address-tab';
import type { DiscoveriesData } from '@/lib/apiTypes';
import { PUBLIC_EDITION } from '@/lib/edition';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import {
  CompetitorBenchTests,
  CompetitorChainingSummary,
  CompetitorHandSection,
  CompetitorHeaderPills,
  CompetitorKnockoutView,
  CompetitorOverview,
  CompetitorRungsTable,
} from '@/components/competitor/CompetitorView';

function Competitor({ model }: { model?: string } = {}) {
  const route = useRoute();
  const thorp = route.startsWith('/leaderboard/thorp');
  const fromRoute =
    typeof window !== 'undefined'
      ? decodeURIComponent((route.split('/')[3] || '').trim() || new URLSearchParams(location.search).get('ship') || '')
      : decodeURIComponent((route.split('/')[3] || '').trim());
  const key = !thorp && model ? model : fromRoute;
  const url = !key ? null : thorp ? `/api/thorp?ship=${encodeURIComponent(key)}` : `/api/competitor?model=${encodeURIComponent(key)}`;
  const comp = useApi<CompetitorPayload>(url, 120000);
  const disc = useApi<DiscoveriesData>(PUBLIC_EDITION ? null : '/api/discoveries', 120000);
  const ko = useApi<{ results?: KnockoutData[] }>(!thorp && key ? `/api/knockout?model=${encodeURIComponent(key)}` : null, 120000);
  const [tab, setTab] = useAddressTab<'chaining' | 'tests'>(['chaining', 'tests'], 'chaining');

  const stars = disc.data?.stars || [];
  const data = comp.data && !comp.data.redirect ? comp.data : null;
  const charts = useMemo(() => (data ? extractCompetitorCharts(data, stars) : null), [data, stars]);
  const koData = ko.data?.results?.[0] ?? null;

  useEffect(() => {
    if (comp.data?.redirect) location.replace(String(comp.data.redirect));
  }, [comp.data]);

  useEffect(() => {
    if (charts && tab === 'chaining') void drawCompetitorCharts(charts);
  }, [charts, tab]);

  useEffect(() => {
    if (!koData || tab !== 'chaining') return;
    let live = true;
    const draw = () => {
      if (!live) return;
      if (!document.getElementById('cpkochart')) {
        requestAnimationFrame(draw);
        return;
      }
      void import('@/scripts/views/knockouts').then(({ knockoutChart }) => {
        if (live) knockoutChart(koData, 'cpkochart');
      });
    };
    draw();
    return () => {
      live = false;
    };
  }, [koData, tab]);

  if (comp.data?.redirect) {
    return (
      <div {...sectionProps('competitor')}>
        <h1>
          <a className={crumbCls('back')} href="/models/ned-kelly/leaderboard">
            ← leaderboard
          </a>{' '}
          <span>{comp.data.label || key}</span>
        </h1>
        <div className={emptyCls()}>opening its foreign ship page…</div>
      </div>
    );
  }

  if (comp.error) {
    const noReading = /\b404\b/.test(comp.error);
    const card = `https://huggingface.co/${key}`;
    return (
      <div {...sectionProps('competitor')}>
        <h1>
          <a className={crumbCls('back')} href="/models/ned-kelly/leaderboard">
            ← leaderboard
          </a>{' '}
          <span>{key || 'competitor'}</span>
        </h1>
        {noReading ? (
          <section className={cardCls(false, 'panel')}>
            <h2>
              No reading yet{' '}
              <span className="note">a candidate, not a result: this model has no chaining reading on our decks</span>
            </h2>
            <p className="note">
              The weights are here; the four chaining tests have not been run on it. Its published benchmarks are on{' '}
              <a href="/leaderboard/medium">the leaderboard&apos;s tests</a>, and its own card is at{' '}
              <a href={card} target="_blank" rel="noreferrer">
                {card}
              </a>
              .
            </p>
          </section>
        ) : (
          <div className={emptyCls()}>this model could not be read: {comp.error}</div>
        )}
      </div>
    );
  }

  if (!data || !charts) {
    return (
      <div {...sectionProps('competitor')}>
        <h1>
          <a className={crumbCls('back')} href="/models/ned-kelly/leaderboard">
            ← leaderboard
          </a>{' '}
          <span>{key || 'competitor'}</span>
        </h1>
        <div className={emptyCls()}>reading the model (its readings take a while)…</div>
      </div>
    );
  }

  const title = data.label || data.model || 'competitor';
  const testCount = data.tests?.length || 0;

  return (
    <div {...sectionProps('competitor')}>
      <h1>
        <a className={crumbCls('back')} href="/models/ned-kelly/leaderboard">
          ← leaderboard
        </a>{' '}
        <span id="cptitle">{title}</span> <CompetitorHeaderPills d={data} />
      </h1>
      <section className={cardCls(false, 'panel')}>
        <CompetitorOverview d={data} />
      </section>

      <TabNav
        id="cpnav"
        ariaLabel="competitor sections"
        items={[
          { key: 'chaining', label: 'Chaining', active: tab === 'chaining', onClick: () => setTab('chaining') },
          {
            key: 'tests',
            label: (
              <>
                Tests
                <span className="s normal-case tracking-normal"> {testCount ? testCount : ''}</span>
              </>
            ),
            active: tab === 'tests',
            onClick: () => setTab('tests'),
          },
        ]}
      />

      {tab === 'chaining' && (
        <>
          <section className={cardCls(false, 'panel')}>
            <h2>
              Chaining two facts{' '}
              <span className="note">
                the four chaining tests (each its lift and share of pairs right, ✓ performed: lift 0.1 and two in three
                right), and the logic deck, the proof that a pass is chaining: invented words and counterfactual
                premises, each item asked with both premises, with one, swapped and padded, and at one, two and three
                hops
              </span>
            </h2>
            <CompetitorChainingSummary d={data} />
            <div className="row cplogic">
              <div>
                <div className="k">
                  The logic deck: each way of asking{' '}
                  <span className="s">mean lift; the gain is both premises less the better single one</span>
                </div>
                <div className="chart" id="cpvariants" />
              </div>
              <div>
                <div className="k">
                  By kind of relation <span className="s">the chaining gain on each</span>
                </div>
                <div className="chart" id="cprelations" />
              </div>
            </div>
          </section>

          <section className={cardCls(false, 'panel')}>
            <h2>
              Its hand{' '}
              <span className="note">
                the stars that do the trick, as playing cards: a card lit inside the model (at its mark by one head, or
                shared by two) is in its hand; one it hasn&apos;t lit is still in the deck, set aside face down with
                how close it came; &quot;unreadable&quot; where its attention can&apos;t be read through MLX-LM. Every
                model, outside or Nothing Up, is read by the same reader with its own tokeniser (previous-word and
                Nevermore on Goldsmith&apos;s essays, cards.copying_cards)
              </span>
            </h2>
            <CompetitorHandSection d={data} stars={stars} hasBridge={Boolean(charts.bridge)} />
          </section>

          <section className={cardCls(false, 'panel')} id="cpknockout" hidden={!koData}>
            <h2>
              The knockout{' '}
              <span className="note">
                each card&apos;s 8 strongest heads silenced (their outputs zeroed on every pass) and the logic deck
                read again, beside three random draws of 8 heads from no card: a card is necessary when silencing it
                costs at least 0.1 of the cause gain (the comparator: the order gain) and more than twice the largest
                random drop (DECISIONS.md, &quot;The knockout, pre-registered&quot;)
              </span>
            </h2>
            {koData ? <CompetitorKnockoutView k={koData} chartId="cpkochart" /> : null}
          </section>

          <section className={cardCls(false, 'panel')}>
            <h2>
              Every rung{' '}
              <span className="note">
                the four discovery chains, keel to the 50m (two facts chained); these are Nothing Up&apos;s internal
                measures, shown because this page describes the competitor. Each cell its lift and share right, ✓
                performed
              </span>
            </h2>
            <CompetitorRungsTable d={data} />
          </section>
        </>
      )}

      {tab === 'tests' && (
        <section className={cardCls(false, 'panel')}>
          <h2>
            Benchmark tests{' '}
            <span className="note">
              what the model scored when it sat the test, and the heads that triggered while it reasoned: MATH-500 first,
              every head&apos;s attention read over its generated answer (thorp.math_heads). A foreign ship&apos;s
              tests live here, beside its Nothing Up readings
            </span>
          </h2>
          <CompetitorBenchTests tests={data.tests} />
        </section>
      )}
    </div>
  );
}

export default withErrorBoundary(Competitor, 'Competitor');
