// Enterprise AI spend & regulated country slice (used inside Global Context).
// Simplified layout: 1-line Australian takeaway per chart, mobile-safe fallback chart,
// valid CSS token colours (fixing CanvasGradient crash), and collapsed sources.

import { useEffect, useRef } from 'react';
import '@/styles/marketflow.css';
import { tok, fs, fw } from '@/lib/tokens';
import flow from '@/data/market-flow.json';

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

const MOBILE_SPEND_BARS = [
  { label: 'Using AI (APIs + apps)', value: 176.8, color: 'verdigris' },
  { label: 'Building models', value: 102.5, color: 'brass' },
  { label: 'Model APIs', value: 99.5, color: 'sky-3' },
  { label: 'Applications', value: 77.3, color: 'green-7' },
  { label: 'Coding apps', value: 34.0, color: 'accent' },
  { label: 'Chatbots & assistants', value: 25.0, color: 'brass-hi' },
];

const color = (token: string, fallback: string): string => tok(token) || fallback;

const tip = () => ({
  trigger: 'item' as const,
  backgroundColor: color('panel', '#161b22'),
  borderColor: color('line', '#2a313c'),
  textStyle: { color: color('parchment', '#f2e6cf'), fontSize: fs('sm') || 12 },
});

const flagRich = (codes: string[]): Record<string, unknown> =>
  Object.fromEntries(codes.filter(Boolean).map((c) => [c, {
    width: 16,
    height: 11,
    backgroundColor: { image: `/flags/${c}.svg` },
  }]));

const COUNTRY_FLAG: Record<string, string | null> = Object.fromEntries(SLICE.countries.map((c) => [c.name, c.code]));
const round1 = (v: number): number => Math.round(v * 10) / 10;
const flagImg = (code?: string | null): string =>
  code ? `<img src="/flags/${encodeURIComponent(code)}.svg" alt="" style="width:15px;height:10px;margin-inline-end:6px;vertical-align:-1px;border-radius:1px" />` : '';

function countryChart(tight: boolean): { nodes: unknown[]; links: unknown[]; rich: Record<string, unknown> } {
  const codes = SLICE.countries.map((c) => c.code).filter((c): c is string => !!c);
  const nodes: Record<string, unknown>[] = [];
  const links: Record<string, unknown>[] = [];
  const seen = new Set<string>();

  const bg = color('bg', '#0e1116');
  const auColor = color('accent', '#e3b341');
  const defaultCountry = color('brass', '#c9a24a');
  const verticalColor = color('verdigris', '#6fb3a0');
  const restColor = color('grey-5', '#77808f');

  for (const c of SLICE.countries) {
    const isAu = c.code === 'au';
    nodes.push({
      name: c.name,
      itemStyle: { color: isAu ? auColor : defaultCountry, borderColor: bg },
      label: {
        position: 'left',
        color: isAu ? auColor : color('parchment', '#f2e6cf'),
        fontWeight: isAu ? 700 : 400,
        formatter: `${c.code ? `{${c.code}|} ` : ''}${tight ? c.short : c.name}`,
      },
    });
    const parts = SLICE.verticals
      .map((v) => ({ label: v.label, pct: c.mix[v.key] ?? 0 }))
      .sort((a, b) => b.pct - a.pct);
    parts.forEach((p, i) => {
      const target = i < 3 ? p.label : REST;
      seen.add(target);
      links.push({ source: c.name, target, value: round1((c.spend * p.pct) / 100), pct: p.pct, note: c.note });
    });
  }

  for (const v of SLICE.verticals) {
    if (seen.has(v.label)) {
      nodes.push({ name: v.label, itemStyle: { color: verticalColor, borderColor: bg }, label: { position: 'right' } });
    }
  }
  if (seen.has(REST)) {
    nodes.push({ name: REST, itemStyle: { color: restColor, borderColor: bg }, label: { position: 'right' } });
  }

  return { nodes, links, rich: flagRich(codes) };
}

interface SankeyTooltipParams {
  dataType?: string;
  name: string;
  value?: number;
  data: { source?: string; target?: string; value?: number; pct?: number; note?: string };
}

export default function MarketFlow() {
  const flowRef = useRef<HTMLDivElement | null>(null);
  const countryRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = flowRef.current;
    if (!el) return;
    let live = true;
    let bucket = -1;

    const draw = (): void => {
      void import('@/lib/echarts').then(({ echartsPlot }) => {
        if (!live) return;
        const tight = (el.clientWidth || 1000) < 620;
        if (tight) {
          void echartsPlot(el, {
            backgroundColor: 'transparent',
            grid: { left: 132, right: 56, top: 14, bottom: 26, containLabel: false },
            tooltip: {
              ...tip(),
              formatter: (p: { name: string; value?: number }) => `<b>${p.name}</b><br/><b>$${Number(p.value || 0).toFixed(1)}bn</b>`,
            },
            xAxis: {
              type: 'value',
              max: 200,
              axisLabel: { color: color('steel', '#a8b0bd'), fontSize: fs('2xs') || 10, formatter: (v: number) => `$${v}bn` },
              splitLine: { lineStyle: { color: color('raise', '#1c232c') } },
              axisLine: { show: false },
            },
            yAxis: {
              type: 'category',
              inverse: true,
              data: MOBILE_SPEND_BARS.map((b) => b.label),
              axisLabel: { color: color('parchment', '#f2e6cf'), fontSize: fs('2xs') || 10 },
              axisLine: { show: false },
              axisTick: { show: false },
            },
            series: [{
              type: 'bar',
              barMaxWidth: 20,
              data: MOBILE_SPEND_BARS.map((b) => ({
                value: b.value,
                itemStyle: { color: color(b.color, '#c9a24a') },
              })),
              label: {
                show: true,
                position: 'right',
                color: color('parchment', '#f2e6cf'),
                fontSize: fs('2xs') || 10,
                fontWeight: fw('semi') || 600,
                formatter: (p: { value?: number }) => `$${Number(p.value || 0).toFixed(1)}bn`,
              },
            }],
          });
          return;
        }

        void echartsPlot(el, {
          animation: false,
          backgroundColor: 'transparent',
          tooltip: {
            ...tip(),
            formatter: (p: SankeyTooltipParams) => (p.dataType === 'edge'
              ? `${p.data.source} → ${p.data.target}<br/><b>$${Number(p.data.value).toFixed(1)}bn</b>`
              : `<b>${p.name}</b><br/><b>$${Number(p.value || 0).toFixed(1)}bn</b>`),
          },
          series: [{
            type: 'sankey',
            left: 12,
            right: 150,
            top: 20,
            bottom: 18,
            nodeWidth: 14,
            nodeGap: 9,
            nodeAlign: 'left',
            layoutIterations: 0,
            draggable: false,
            data: F.nodes,
            links: F.links,
            label: { color: color('parchment', '#f2e6cf'), fontSize: fs('2xs') || 10, fontFamily: 'inherit' },
            lineStyle: { color: 'gradient', opacity: 0.28, curveness: 0.5 },
            emphasis: { focus: 'adjacency', lineStyle: { opacity: 0.55 } },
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

  useEffect(() => {
    const el = countryRef.current;
    if (!el) return;
    let live = true;
    let bucket = -1;

    const draw = (): void => {
      void import('@/lib/echarts').then(({ echartsPlot }) => {
        if (!live) return;
        const tight = (el.clientWidth || 1000) < 620;
        const { nodes, links, rich } = countryChart(tight);
        void echartsPlot(el, {
          animation: false,
          backgroundColor: 'transparent',
          tooltip: {
            ...tip(),
            formatter: (p: SankeyTooltipParams) => (p.dataType === 'edge'
              ? `${p.data.source} → ${p.data.target}<br/><b>$${Number(p.data.value).toFixed(1)}bn</b> · ${p.data.pct}%`
              : `<b>${flagImg(COUNTRY_FLAG[p.name])}${p.name}</b><br/><b>$${Number(p.value || 0).toFixed(1)}bn</b>`),
          },
          series: [{
            type: 'sankey',
            left: tight ? 84 : 150,
            right: tight ? 68 : 120,
            top: 14,
            bottom: 14,
            nodeWidth: tight ? 9 : 12,
            nodeGap: 9,
            nodeAlign: 'justify',
            layoutIterations: 0,
            draggable: false,
            data: nodes,
            links,
            label: { color: color('parchment', '#f2e6cf'), fontSize: fs('2xs') || 10, fontFamily: 'inherit', rich },
            lineStyle: { color: 'gradient', opacity: 0.3, curveness: 0.5 },
            emphasis: { focus: 'adjacency', lineStyle: { opacity: 0.55 } },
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

  return (
    <section className="marketflow" aria-labelledby="marketflowtitle">
      <div className="marketflowhead">
        <div>
          <div className="k">Global enterprise AI spend</div>
          <h2 id="marketflowtitle">Where the money goes</h2>
        </div>
        <span className="marketflowtotal">US${F.total_usd_bn}bn<span>enterprise spend, Sept 2026</span></span>
      </div>

      <p className="marketflowlead">
        63% of enterprise AI spend buys applications and APIs—where small, audited models built in The Factory can compete directly.
      </p>

      <div ref={flowRef} className="marketflowchart" role="img" aria-label="Enterprise AI spend split across building models, APIs, and applications" />

      <div className="marketflowcountry">
        <div className="marketflowhead">
          <div>
            <div className="k">Regulated AI across 20 countries</div>
            <h2 id="marketflowcountrytitle">Australia’s US$2.5bn regulated slice</h2>
          </div>
          <span className="marketflowtotal">US${SLICE.total_usd_bn}bn<span>20 countries · AU highlighted</span></span>
        </div>

        <p className="marketflowlead">
          Australia (highlighted in gold) concentrates spend in health and finance—sectors requiring onshore residency and verifiable provenance.{' '}
          <a href="/market/regulated">Full 20-country table →</a>
        </p>

        <div ref={countryRef} className="marketflowchart marketflowchart2" role="img" aria-label="Regulated AI spend by country including Australia flowing into health, finance, legal, and public sector" />
      </div>

      <details className="mk-details">
        <summary>
          <span>Sources &amp; methodology</span>
          <span className="mk-details-count">{F.sources.length} citations</span>
        </summary>
        <div className="mk-details-body marketflowsources">
          <ol>
            {F.sources.map((s) => (
              <li key={s.key}>
                <a href={s.url} target={s.url.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{s.label}</a>
                <span>{s.note}</span>
              </li>
            ))}
          </ol>
        </div>
      </details>
    </section>
  );
}
