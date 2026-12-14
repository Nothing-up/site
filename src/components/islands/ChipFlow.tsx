// Global accelerator revenue & unit shipments (used inside Global Context).
// Simplified layout: 1-line Australian takeaway, valid CSS tokens, fixed Y-axis padding,
// and creator report table + citations collapsed into <details>.

import { useEffect, useRef } from 'react';
import '@/styles/marketflow.css';
import '@/styles/chipflow.css';
import { tok, fs, fw } from '@/lib/tokens';
import flow from '@/data/chip-flow.json';

interface Source { key: string; label: string; url: string; note: string }
interface Link { source: string; target: string; value: number; note?: string }
interface Creator {
  key: string; name: string; figure: string; period: string; counts: string; note: string; chart: string; source: string;
}
interface UnitYear { year: string; gpu: number; asic: number; total: number }
interface ChipFlowData {
  total_usd_bn: number;
  links: Link[];
  units: { years: UnitYear[]; note: string };
  creators: Creator[];
  method: string[];
  sources: Source[];
}
const F = flow as unknown as ChipFlowData;

const color = (token: string, fallback: string): string => tok(token) || fallback;

const tip = () => ({
  trigger: 'item' as const,
  backgroundColor: color('panel', '#161b22'),
  borderColor: color('line', '#2a313c'),
  textStyle: { color: color('parchment', '#f2e6cf'), fontSize: fs('sm') || 12 },
});

const pct = (v: number, total: number): string => {
  const p = (v / total) * 100;
  return p >= 10 ? `${Math.round(p)}%` : `${p.toFixed(1)}%`;
};

const typeColor = (): Record<string, string> => ({
  'Merchant GPU': color('sky-3', '#4d8fd6'),
  'Custom ASIC': color('verdigris', '#6fb3a0'),
  'Other accelerators': color('grey-5', '#77808f'),
});

interface CreatorBar { name: string; value: number; type: string; note?: string }
interface EChartsItemParam { dataIndex: number; value?: number | [number, number] | null }

const CREATOR_BARS: CreatorBar[] = F.links
  .map((l) => ({ name: l.target, value: l.value, type: l.source, note: l.note }))
  .sort((a, b) => b.value - a.value);

function creatorBarOption(tight: boolean): Record<string, unknown> {
  const colours = typeColor();
  return {
    backgroundColor: 'transparent',
    grid: { left: tight ? 118 : 162, right: tight ? 58 : 74, top: 36, bottom: 28, containLabel: false },
    legend: {
      top: 0,
      left: 0,
      itemWidth: 9,
      itemHeight: 9,
      itemGap: 10,
      data: ['Merchant GPU', 'Custom ASIC', 'Other accelerators'],
      textStyle: { color: color('steel', '#a8b0bd'), fontSize: fs('2xs') || 10, fontFamily: 'inherit' },
    },
    tooltip: {
      ...tip(),
      trigger: 'item',
      formatter: (p: EChartsItemParam) => {
        const d = CREATOR_BARS[p.dataIndex];
        return `<b>${d.name}</b><br/><b>$${d.value.toFixed(1)}bn</b> · ${pct(d.value, F.total_usd_bn)} of market`
          + `<br/><span style="color:var(--muted)">${d.type}</span>`;
      },
    },
    xAxis: {
      type: 'value',
      max: 400,
      axisLabel: { color: color('steel', '#a8b0bd'), fontSize: fs('2xs') || 10, formatter: (v: number) => `$${v}bn` },
      splitLine: { lineStyle: { color: color('raise', '#1c232c') } },
      axisLine: { show: false },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: CREATOR_BARS.map((b) => b.name),
      axisLabel: { color: color('parchment', '#f2e6cf'), fontSize: tight ? (fs('2xs') || 10) : (fs('xs') || 11) },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    series: (['Merchant GPU', 'Custom ASIC', 'Other accelerators'] as const).map((type) => ({
      name: type,
      type: 'bar',
      barMaxWidth: 24,
      barGap: '-100%',
      data: CREATOR_BARS.map((b) => (b.type === type ? b.value : null)),
      itemStyle: { color: colours[type] },
      label: {
        show: true,
        position: 'right',
        color: color('parchment', '#f2e6cf'),
        fontSize: fs('2xs') || 10,
        fontWeight: fw('semi') || 600,
        formatter: (p: EChartsItemParam) => `$${Number(p.value).toFixed(1)}bn`,
      },
    })),
  };
}

function unitsOption(): Record<string, unknown> {
  const colours = typeColor();
  return {
    backgroundColor: 'transparent',
    grid: { left: 48, right: 18, top: 44, bottom: 28, containLabel: false },
    legend: {
      top: 2,
      right: 0,
      itemWidth: 10,
      itemHeight: 10,
      data: ['Merchant GPU', 'Custom ASIC'],
      textStyle: { color: color('steel', '#a8b0bd'), fontSize: fs('2xs') || 10, fontFamily: 'inherit' },
    },
    tooltip: {
      ...tip(),
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (ps: EChartsItemParam | EChartsItemParam[]) => {
        const a = Array.isArray(ps) ? ps : [ps];
        const i = a[0]?.dataIndex ?? 0;
        const y = F.units.years[i];
        return `<b>${y.year}</b><br/>Merchant GPU <b>${y.gpu.toFixed(1)}m</b><br/>Custom ASIC <b>${y.asic.toFixed(1)}m</b><br/>Total <b>${y.total.toFixed(1)}m</b>`;
      },
    },
    xAxis: {
      type: 'category',
      data: F.units.years.map((y) => y.year),
      axisLabel: { color: color('steel', '#a8b0bd'), fontSize: fs('2xs') || 10 },
      axisLine: { lineStyle: { color: color('line', '#2a313c') } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      max: 25,
      axisLabel: { color: color('steel', '#a8b0bd'), fontSize: fs('2xs') || 10, formatter: (v: number) => `${v}m` },
      splitLine: { lineStyle: { color: color('raise', '#1c232c') } },
      axisLine: { show: false },
    },
    series: [
      {
        name: 'Merchant GPU',
        type: 'bar',
        stack: 'units',
        barMaxWidth: 52,
        data: F.units.years.map((y) => y.gpu),
        itemStyle: { color: colours['Merchant GPU'] },
        label: {
          show: true,
          position: 'inside',
          color: color('parchment', '#f2e6cf'),
          fontSize: fs('2xs') || 10,
          fontWeight: fw('semi') || 600,
          formatter: (p: EChartsItemParam) => `${Number(p.value).toFixed(1)}m`,
        },
      },
      {
        name: 'Custom ASIC',
        type: 'bar',
        stack: 'units',
        barMaxWidth: 52,
        data: F.units.years.map((y) => y.asic),
        itemStyle: { color: colours['Custom ASIC'] },
        label: {
          show: true,
          position: 'inside',
          color: color('bg', '#0e1116'),
          fontSize: fs('2xs') || 10,
          fontWeight: fw('semi') || 600,
          formatter: (p: EChartsItemParam) => `${Number(p.value).toFixed(1)}m`,
        },
      },
    ],
  };
}

export default function ChipFlow() {
  const moneyRef = useRef<HTMLDivElement | null>(null);
  const unitsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = moneyRef.current;
    if (!el) return;
    let live = true;
    let bucket = -1;
    const draw = (): void => {
      void import('@/lib/echarts').then(({ echartsPlot }) => {
        if (!live) return;
        const tight = (el.clientWidth || 1000) < 620;
        void echartsPlot(el, creatorBarOption(tight));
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
    const el = unitsRef.current;
    if (!el) return;
    let live = true;
    void import('@/lib/echarts').then(({ echartsPlot }) => {
      if (!live) return;
      void echartsPlot(el, unitsOption());
    });
    return () => { live = false; };
  }, []);

  return (
    <section className="marketflow chipflow" aria-labelledby="chipflowtitle">
      <div className="marketflowhead">
        <div>
          <div className="k">Global silicon supply</div>
          <h2 id="chipflowtitle">Why sovereign GPU pooling matters</h2>
        </div>
        <span className="marketflowtotal">US${F.total_usd_bn}bn<span>accelerator run-rate, 2026</span></span>
      </div>

      <p className="marketflowlead">
        NVIDIA takes 80% of accelerator revenue and Australia has no domestic fabs—harvesting idle local GPUs is the fastest sovereign path.
      </p>

      <div className="chip-two-col">
        <div>
          <div ref={moneyRef} className="marketflowchart chipflowchart" role="img" aria-label="2026 AI accelerator revenue by creator" />
          <p className="marketflowcaption">2026 run-rate by creator (US$bn).</p>
        </div>
        <div>
          <div ref={unitsRef} className="marketflowchart chipflowunitschart" role="img" aria-label="Accelerator unit shipments 2025 to 2027, GPUs vs custom ASICs" />
          <p className="marketflowcaption">Shipments (millions): custom ASICs overtake GPUs in 2027.</p>
        </div>
      </div>

      <details className="mk-details">
        <summary>
          <span>Creator filings &amp; sources</span>
          <span className="mk-details-count">{F.creators.length} companies · {F.sources.length} citations</span>
        </summary>
        <div className="mk-details-body">
          <div className="scroll">
            <table className="chiptable" data-nosort>
              <thead>
                <tr>
                  <th>Creator</th>
                  <th>Reported</th>
                  <th>Scope</th>
                  <th>Period</th>
                  <th>In chart</th>
                </tr>
              </thead>
              <tbody>
                {F.creators.map((c) => (
                  <tr key={c.key}>
                    <td><b>{c.name}</b></td>
                    <td><b>{c.figure}</b><span className="s">{c.note}</span></td>
                    <td>{c.counts}</td>
                    <td className="s">{c.period}</td>
                    <td className="s">{c.chart}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="marketflowsources" style={{ marginTop: 14 }}>
            <ol>
              {F.sources.map((s) => (
                <li key={s.key}>
                  <a href={s.url} target={s.url.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{s.label}</a>
                  <span>{s.note}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </details>
    </section>
  );
}
