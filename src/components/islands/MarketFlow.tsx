// The enterprise AI money flow (16 November; rebuilt the same day on measured figures, Justin: "US has 50 b between each
// category so I don't think these figures are right, they should be audited and provide citations in the page"). Two
// Sankeys: the first is Menlo Ventures' bottoms-up model of the enterprise AI dollar — spending on building the models
// against spending on using them, then the APIs and applications, then the work the applications do; every width is
// their published figure and every figure is cited under the chart. The second is this site's own regulated slice,
// country by country. There are no illustrative splits left: where no one publishes a split, we do not draw one.
import { useEffect, useRef, type ReactElement } from 'react';
import '@/styles/marketflow.css';
import { cardCls } from '@/lib/ui';
import { tok, fs } from '@/lib/tokens';
import flow from '@/data/market-flow.json';
import { Tip } from '@/components/ui/tooltip';

interface Source { key: string; label: string; url: string; note: string }
interface Flow {
  total_usd_bn: number;
  as_of: string;
  nodes: { name: string; stage: number; itemStyle?: Record<string, string> }[];
  links: { source: string; target: string; value: number }[];
  sources: Source[];
  country_slice: {
    total_usd_bn: number;
    verticals: { key: string; label: string }[];
    countries: { code: string | null; name: string; short: string; spend: number; mix: Record<string, number>; note: string }[];
  };
}
const F = flow as unknown as Flow;
const SLICE = F.country_slice;
const REST = 'The rest';

const STAGES = [
  { n: 0, label: 'The market', note: 'enterprise AI spend, September 2026' },
  { n: 1, label: 'Building or using', note: '$102.5bn builds the models, $176.8bn uses them' },
  { n: 2, label: 'How it is bought', note: 'model APIs $99.5bn, applications $77.3bn' },
  { n: 3, label: 'What the apps do', note: 'coding and chatbots take 76% of the app market' },
];

/** The tooltip's look. A function, because the colours are read from the page's tokens at draw time. */
const tip = () => ({
  trigger: 'item' as const,
  backgroundColor: tok('panel'),
  borderColor: tok('slate-2'),
  textStyle: { color: tok('parchment'), fontSize: fs('sm') },
});

/** The rich-text styles that put a flag before a name: a 18x12 box with the flag drawn in it. */
const flagRich = (codes: string[]): Record<string, unknown> =>
  Object.fromEntries(codes.filter(Boolean).map((c) => [c, {
    width: 18,
    height: 12,
    backgroundColor: { image: `/flags/${c}.svg` },
  }]));

/** The same for the country flow's nine markets, built from the data so a new country brings its flag with it. */
const COUNTRY_FLAG: Record<string, string | null> = Object.fromEntries(SLICE.countries.map((c) => [c.name, c.code]));

const round1 = (v: number): number => Math.round(v * 10) / 10;

/** One line of the hover: a stream's other end, its money and its share of the node. */
type Stream = { name: string; value: number; dir: 'in' | 'out' };

const money = (v: number, digits: number): string => v.toFixed(digits);
const flagImg = (code?: string | null): string =>
  code ? `<img src="/flags/${encodeURIComponent(code)}.svg" alt="" style="width:15px;height:10px;margin-inline-end:6px;vertical-align:-1px;border-radius:1px" />` : '';

/** The three biggest streams either side of a node (16 November, Justin: "for each of these hovers, let's add the
 *  three biggest contributors to that stream"): the biggest links attached to it, whichever way they run, with each
 *  one's share of the node. A market has only ways on, a language only ways in, so the direction is in the row. */
function streamRows(node: string, links: { source: string; target: string; value: number }[], digits: number, flags: Record<string, string | null | undefined> = {}): string {
  let inTotal = 0;
  let outTotal = 0;
  const rows: Stream[] = [];
  for (const l of links) {
    if (l.source === node) { rows.push({ name: l.target, value: l.value, dir: 'out' }); outTotal += l.value; }
    else if (l.target === node) { rows.push({ name: l.source, value: l.value, dir: 'in' }); inTotal += l.value; }
  }
  if (!rows.length) return '';
  const total = Math.max(inTotal, outTotal) || 1;
  const top = rows.sort((a, b) => b.value - a.value).slice(0, 3);
  return '<div style="margin-top:6px;padding-top:5px;border-top:1px solid #2b303b;font-size:var(--fs-xs);color:var(--steel)">'
    + top.map((r) => `<div style="display:flex;gap:14px;justify-content:space-between">`
      + `<span>${r.dir === 'out' ? '→' : '←'} ${flagImg(flags[r.name])}${r.name}</span>`
      + `<span><b style="color:var(--parchment)">$${money(r.value, digits)}bn</b> <span style="color:var(--grey-5)">${Math.round((r.value / total) * 100)}%</span></span>`
      + '</div>').join('')
    + '</div>';
}

const sourceLine = (text: string): string =>
  `<div style="margin-top:5px;color:var(--grey-5);font-size:var(--fs-2xs)">${text}</div>`;

/** The country flow: every country's three biggest verticals, the fourth folded into the rest. On a narrow chart the
 *  names are the short ones (US, UK, S. Korea), so the flag and the name still fit beside the node. */
function countryChart(tight: boolean): { nodes: unknown[]; links: unknown[]; rich: Record<string, unknown> } {
  const codes = SLICE.countries.map((c) => c.code).filter((c): c is string => !!c);
  const nodes: Record<string, unknown>[] = [];
  const links: Record<string, unknown>[] = [];
  const seen = new Set<string>();

  for (const c of SLICE.countries) {
    nodes.push({
      name: c.name,
      itemStyle: { color: tok('sand-3'), borderColor: tok('bg') },
      label: { position: 'left', formatter: `${c.code ? `{${c.code}|} ` : ''}${tight ? c.short : c.name}` },
    });
    const parts = SLICE.verticals
      .map((v) => ({ label: v.label, pct: c.mix[v.key] ?? 0 }))
      .sort((a, b) => b.pct - a.pct);
    // the three biggest keep their own name; the fourth is the rest of the spend
    parts.forEach((p, i) => {
      const target = i < 3 ? p.label : REST;
      seen.add(target);
      links.push({ source: c.name, target, value: round1((c.spend * p.pct) / 100), pct: p.pct, note: c.note });
    });
  }

  for (const v of SLICE.verticals) {
    if (seen.has(v.label)) nodes.push({ name: v.label, itemStyle: { color: tok('green-6'), borderColor: tok('bg') }, label: { position: 'right' } });
  }
  if (seen.has(REST)) nodes.push({ name: REST, itemStyle: { color: tok('grey-2'), borderColor: tok('bg') }, label: { position: 'right' } });

  return { nodes, links, rich: flagRich(codes) };
}

interface SankeyTooltipParams {
  dataType?: string;
  name: string;
  value?: number;
  data: {
    source?: string;
    target?: string;
    value?: number;
    pct?: number;
    note?: string;
  };
}

export default function MarketFlow() {
  const flowRef = useRef<HTMLDivElement | null>(null);
  const countryRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = flowRef.current;
    if (!el) return;
    let live = true;
    void import('@/lib/echarts').then(({ echartsPlot }) => {
      if (!live) return;
      void echartsPlot(el, {
        backgroundColor: 'transparent',
        tooltip: {
          ...tip(),
          formatter: (p: SankeyTooltipParams) => (p.dataType === 'edge'
            ? `${p.data.source} → ${p.data.target}<br/><b>$${Number(p.data.value).toFixed(1)}bn</b>`
            : `<b>${p.name}</b><br/><b>$${Number(p.value || 0).toFixed(1)}bn</b>`
              + streamRows(p.name, F.links, 1)
              + sourceLine('Menlo Ventures, November 2026')),
        },
        series: [{
          type: 'sankey',
          left: 12,
          right: 150,
          top: 24,
          bottom: 18,
          nodeWidth: 14,
          nodeGap: 9,
          // 'left', not 'justify': a leaf (the building of the models) belongs beside its root, not at the far edge
          nodeAlign: 'left',
          layoutIterations: 0,
          draggable: false,
          data: F.nodes,
          links: F.links,
          label: { color: tok('parchment'), fontSize: fs('2xs'), fontFamily: 'inherit' },
          lineStyle: { color: 'gradient', opacity: 0.26, curveness: 0.5 },
          emphasis: { focus: 'adjacency', lineStyle: { opacity: 0.55 } },
        }],
      });
    });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    const el = countryRef.current;
    if (!el) return;
    let live = true;
    // a phone has no room for the full left margin, so the labels keep 78px and the flow takes the rest
    let bucket = -1;
    const draw = (): void => {
      void import('@/lib/echarts').then(({ echartsPlot }) => {
        if (!live) return;
        const tight = (el.clientWidth || 1000) < 620;
        const { nodes, links, rich } = countryChart(tight);
        void echartsPlot(el, {
          backgroundColor: 'transparent',
          tooltip: {
            ...tip(),
            formatter: (p: SankeyTooltipParams) => (p.dataType === 'edge'
              ? `${p.data.source} → ${p.data.target}<br/><b>$${Number(p.data.value).toFixed(1)}bn</b> · ${p.data.pct}% of ${p.data.source}`
                + (p.data.note ? `<br/><span style="color:var(--muted)">${p.data.note}</span>` : '')
              : `<b>${flagImg(COUNTRY_FLAG[p.name])}${p.name}</b><br/><b>$${Number(p.value || 0).toFixed(1)}bn</b>`
                + streamRows(p.name, links as { source: string; target: string; value: number }[], 1, COUNTRY_FLAG)
                + sourceLine('our regulated estimate')),
          },
          series: [{
            type: 'sankey',
            left: tight ? 78 : 150,
            right: tight ? 64 : 120,
            top: 14,
            bottom: 14,
            nodeWidth: tight ? 9 : 12,
            nodeGap: 10,
            nodeAlign: 'justify',
            // keep the order the data is in: the biggest market first, then by spend, with the rest last
            layoutIterations: 0,
            draggable: false,
            data: nodes,
            links,
            label: { color: tok('parchment'), fontSize: tight ? fs('2xs') : fs('2xs'), fontFamily: 'inherit', rich },
            lineStyle: { color: 'gradient', opacity: 0.3, curveness: 0.5 },
            emphasis: { focus: 'adjacency', lineStyle: { opacity: 0.5 } },
          }],
        });
      });
    };
    bucket = (el.clientWidth || 1000) < 620 ? 1 : 0;
    draw();
    const ro = new ResizeObserver(() => {
      const next = (el.clientWidth || 1000) < 620 ? 1 : 0;
      if (next !== bucket) { bucket = next; draw(); }
    });
    ro.observe(el);
    return () => { live = false; ro.disconnect(); };
  }, []);

  // a superscript that jumps to the citation under the chart
  const ref = (key: string): ReactElement => {
    const n = F.sources.findIndex((s) => s.key === key) + 1;
    return <sup className="mfref"><Tip label="the source under this chart"><a href={`#src-${key}`}>{n}</a></Tip></sup>;
  };

  return (
    <section className="marketflow" aria-labelledby="marketflowtitle">
      <div className="marketflowhead">
        <div>
          <div className="k">The enterprise AI money flow</div>
          <h2 id="marketflowtitle">Where the money goes.</h2>
        </div>
        <span className="marketflowtotal">${F.total_usd_bn}bn<span>enterprise AI spend, September 2026</span></span>
      </div>

      <p className="marketflowlead">
        37% of the enterprise dollar builds the model; 63% puts it to work. Of the $176.8bn spent using AI,
        $99.5bn goes to model APIs and $77.3bn to applications, and of the applications, coding and chatbots take 76%.
        Every width below is Menlo Ventures&rsquo; published figure{ref('menlo')}, read in September 2026 — nothing here is
        a modelled split. Where no one publishes a split, we do not draw one: compute{ref('idc')}, tooling{ref('gartner')} and
        data{ref('labels')} are separate markets of their own size, and the notes under this chart say so.
      </p>

      <div ref={flowRef} className="marketflowchart" role="img" aria-label="Sankey of enterprise AI spend split into building models and using AI, then model APIs and applications, then the work the applications do" />
      <p className="marketflowcaption">
        Source: Menlo Ventures, <i>2026: The State of Enterprise AI</i>{ref('menlo')} — deployment spend at September 2026, the
        application market by category, and the API line derived as the remainder of deployment spend.
      </p>

      <div className="marketflowstages" aria-label="the four stages">
        {STAGES.map((s) => (
          <div key={s.n} className="marketflowstage">
            <b>{s.label}</b>
            <span>{s.note}</span>
          </div>
        ))}
      </div>

      <div className="marketflowcountry">
        <div className="marketflowhead">
          <div>
            <div className="k">The regulated slice, country by country</div>
            <h2 id="marketflowcountrytitle">The biggest three industries in each market.</h2>
          </div>
          <span className="marketflowtotal">${SLICE.total_usd_bn}bn<span>regulated spend, 19 factions</span></span>
        </div>

        <p className="marketflowlead">
          A narrower cut, and this site&rsquo;s own: health, finance, legal and public-sector buyers, and each market&rsquo;s
          three biggest verticals, with the fourth — always the smallest — drawn as <b>the rest</b>. The spends are our
          regulated estimate{ref('regulated')}; unlike the chart above, its mixes are a reading, not a published split, and
          the regulated page sets out the method.
        </p>

        <div ref={countryRef} className="marketflowchart marketflowchart2" role="img" aria-label="Sankey of each country's three biggest verticals, with the fourth drawn as the rest" />
        <p className="marketflowcaption">
          Source: our regulated estimate{ref('regulated')} — spends are the regulated page&rsquo;s, the mixes are our reading.
        </p>
      </div>

      <div className={cardCls(false, 'panel marketflownote')}>
        <p>
          <b>What the width means.</b> The first chart is measured: Menlo&rsquo;s bottoms-up model of enterprise AI spending,
          so the widths are dollars that buyers actually committed, not a share we imposed. The second is estimated: the
          regulated slice is narrower than the enterprise market and comes from our own bottom-up work, which is why its
          totals are not the $279.3bn above.
        </p>
        <div className="marketacts">
          <a className="marketflowlink" href="/orbitals/masaq/market/regulated">The regulated country estimates →</a>
          <a className="marketflowlink" href="/orbitals/masaq">The factions →</a>
        </div>
      </div>

      <div className={cardCls(false, 'panel marketflowsources')} id="sources">
        <h3>Sources, and what each number is</h3>
        <ol>
          {F.sources.map((s) => (
            <li key={s.key} id={`src-${s.key}`}>
              <a href={s.url} target={s.url.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{s.label}</a>
              <span>{s.note}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
