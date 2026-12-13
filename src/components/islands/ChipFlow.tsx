// The chip dollar (17 November, Justin: "add a tab here for monetary flows of chips by type and creator"):
// the accelerator trade at its 2026 run-rate, from the market into its three types (merchant GPU, custom
// ASIC, other) and then into the creators that sell them. It is the supply side of the market page: where
// the language-model flow shows what buyers spend on the models and the applications, this shows who takes
// the silicon money. The numbers and their sources are in frontend/src/data/chip-flow.json; every company
// figure is reported, the shares are the analysts' ranges, and the $400bn total is our sum of them.
//
// The unit line is the second chart, because the money and the units disagree: in 2026 the GPU takes 85% of
// the dollars, and in 2027 JPMorgan expects the custom ASIC to take the majority of the units.

import { useEffect, useRef, type ReactElement } from 'react';
import '@/styles/marketflow.css';
import '@/styles/chipflow.css';
import { cardCls } from '@/lib/ui';
import { tok, fs, fw } from '@/lib/tokens';
import flow from '@/data/chip-flow.json';
import { Tip } from '@/components/ui/tooltip';

interface Source { key: string; label: string; url: string; note: string }
interface Node { name: string; stage: number; itemStyle?: Record<string, string>; label?: Record<string, unknown> }
interface Link { source: string; target: string; value: number; note?: string }
interface Creator {
  key: string; name: string; figure: string; period: string; counts: string; note: string; chart: string; source: string;
}
interface UnitYear { year: string; gpu: number; asic: number; total: number }
interface ChipFlow {
  total_usd_bn: number;
  as_of: string;
  basis: string;
  nodes: Node[];
  links: Link[];
  units: { years: UnitYear[]; note: string };
  creators: Creator[];
  method: string[];
  sources: Source[];
}
const F = flow as unknown as ChipFlow;

/** The tooltip's look. A function, because the colours are read from the page's tokens at draw time. */
const tip = () => ({
  trigger: 'item' as const,
  backgroundColor: tok('panel'),
  borderColor: tok('slate-2'),
  textStyle: { color: tok('parchment'), fontSize: fs('sm') },
});

const STAGES = [
  { n: 0, label: 'The market', note: '$400bn of accelerator revenue, at the 2026 run-rate' },
  { n: 1, label: 'The type', note: 'GPUs $340.0bn, custom ASICs $55.8bn, other $4.2bn' },
  { n: 2, label: 'The creator', note: 'NVIDIA $320.0bn, Broadcom & Marvell $43.8bn, AMD $20.0bn, Huawei $12.0bn' },
];

const money = (v: number): string => v.toFixed(1);

/** A share that keeps a decimal when it is small enough to be rounded away by whole percent. */
const pct = (v: number, total: number): string => {
  const p = (v / total) * 100;
  return p >= 10 ? `${Math.round(p)}%` : `${p.toFixed(1)}%`;
};

/** The three types' colours, used by the bars and the legend. */
const typeColor = (): Record<string, string> => ({
  'Merchant GPU': tok('slate-4'),
  'Custom ASIC': tok('green-6'),
  'Other accelerators': tok('grey-2'),
});

interface CreatorBar { name: string; value: number; type: string; note?: string }
interface EChartsItemParam { dataIndex: number; value?: number | [number, number] | null }

/** The money by creator, sorted; the type is the bar's colour, so one chart carries both cuts. */
const CREATOR_BARS: CreatorBar[] = F.links
  .map((l) => ({ name: l.target, value: l.value, type: l.source, note: l.note }))
  .sort((a, b) => b.value - a.value);

/** The bars: one per creator, the length is the money and the colour is its type. */
function creatorBarOption(tight: boolean): Record<string, unknown> {
  return {
    backgroundColor: 'transparent',
    grid: { left: tight ? 128 : 162, right: tight ? 62 : 74, top: 34, bottom: 30, containLabel: false },
    legend: {
      top: 0, left: 0, itemWidth: 9, itemHeight: 9, itemGap: 10,
      data: ['Merchant GPU', 'Custom ASIC', 'Other accelerators'],
      textStyle: { color: tok('steel'), fontSize: tight ? fs('2xs') : fs('2xs'), fontFamily: 'inherit' },
    },
    tooltip: {
      ...tip(),
      trigger: 'item',
      formatter: (p: EChartsItemParam) => {
        const d = CREATOR_BARS[p.dataIndex];
        return `<b>${d.name}</b><br/><b>$${money(d.value)}bn</b> · ${pct(d.value, F.total_usd_bn)} of the market`
          + `<br/><span style="color:var(--muted)">${d.type}</span>`
          + (d.note ? `<br/><span style="color:var(--muted)">${d.note}</span>` : '');
      },
    },
    xAxis: {
      type: 'value', max: 400,
      axisLabel: { color: tok('steel'), fontSize: fs('2xs'), formatter: (v: number) => `$${v}bn` },
      splitLine: { lineStyle: { color: tok('raise') } },
      axisLine: { show: false },
    },
    yAxis: {
      type: 'category', inverse: true,
      data: CREATOR_BARS.map((b) => b.name),
      axisLabel: { color: tok('parchment'), fontSize: tight ? fs('2xs') : fs('xs') },
      axisLine: { show: false }, axisTick: { show: false },
    },
    series: (['Merchant GPU', 'Custom ASIC', 'Other accelerators'] as const).map((type) => ({
      name: type,
      type: 'bar',
      barMaxWidth: 26,
      // three series share the one bar row: only the type that owns a creator has a value there
      barGap: '-100%',
      data: CREATOR_BARS.map((b) => (b.type === type ? b.value : null)),
      itemStyle: { color: typeColor()[type] },
      label: {
        show: true, position: 'right', color: tok('parchment'), fontSize: fs('2xs'), fontWeight: fw('semi'),
        formatter: (p: EChartsItemParam) => `$${Number(p.value).toFixed(1)}bn`,
      },
    })),
  };
}

/** The units by type: the line that flips before the money does. */
function unitsOption(): Record<string, unknown> {
  return {
    backgroundColor: 'transparent',
    grid: { left: 44, right: 18, top: 34, bottom: 30, containLabel: false },
    legend: {
      top: 0, right: 0, itemWidth: 10, itemHeight: 10, data: ['Merchant GPU', 'Custom ASIC'],
      textStyle: { color: tok('steel'), fontSize: fs('2xs'), fontFamily: 'inherit' },
    },
    tooltip: {
      ...tip(),
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (ps: EChartsItemParam | EChartsItemParam[]) => {
        const a = Array.isArray(ps) ? ps : [ps];
        const i = a[0]?.dataIndex ?? 0;
        const y = F.units.years[i];
        return `<b>${y.year}</b><br/>Merchant GPU <b>${y.gpu.toFixed(1)}m</b><br/>Custom ASIC <b>${y.asic.toFixed(1)}m</b><br/>total <b>${y.total.toFixed(1)}m</b>`;
      },
    },
    xAxis: {
      type: 'category',
      data: F.units.years.map((y) => y.year),
      axisLabel: { color: tok('steel'), fontSize: fs('2xs') },
      axisLine: { lineStyle: { color: tok('slate-2') } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: tok('steel'), fontSize: fs('2xs') },
      splitLine: { lineStyle: { color: tok('raise') } },
      axisLine: { show: false },
    },
    series: [
      {
        name: 'Merchant GPU',
        type: 'bar',
        stack: 'units',
        barMaxWidth: 110,
        barCategoryGap: '32%',
        data: F.units.years.map((y) => y.gpu),
        itemStyle: { color: tok('slate-4') },
        label: {
          show: true, position: 'inside', color: tok('bg'), fontSize: fs('2xs'), fontWeight: fw('semi'),
          formatter: (p: EChartsItemParam) => Number(p.value).toFixed(1),
        },
      },
      {
        name: 'Custom ASIC',
        type: 'bar',
        stack: 'units',
        barMaxWidth: 110,
        barCategoryGap: '32%',
        data: F.units.years.map((y) => y.asic),
        itemStyle: { color: tok('green-6') },
        label: {
          show: true, position: 'inside', color: tok('bg'), fontSize: fs('2xs'), fontWeight: fw('semi'),
          formatter: (p: EChartsItemParam) => Number(p.value).toFixed(1),
        },
      },
      {
        name: 'total',
        type: 'scatter',
        data: F.units.years.map((y, i) => [i, y.total]),
        symbolSize: 0,
        itemStyle: { color: 'transparent' },
        label: {
          show: true, position: 'top', color: tok('parchment'), fontSize: fs('2xs'), fontWeight: fw('semi'),
          formatter: (p: EChartsItemParam) => `${Number(Array.isArray(p.value) ? p.value[1] : p.value).toFixed(1)}m`,
        },
        silent: true,
        z: 5,
      },
    ],
  };
}

export default function ChipFlow() {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const unitRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;
    let live = true;
    let bucket = -1;
    const draw = (): void => {
      void import('@/lib/echarts').then(({ echartsPlot }) => {
        if (!live) return;
        void echartsPlot(el, creatorBarOption((el.clientWidth || 1000) < 560));
      });
    };
    bucket = (el.clientWidth || 1000) < 560 ? 1 : 0;
    draw();
    const ro = new ResizeObserver(() => {
      const next = (el.clientWidth || 1000) < 560 ? 1 : 0;
      if (next !== bucket) { bucket = next; draw(); }
    });
    ro.observe(el);
    return () => { live = false; ro.disconnect(); };
  }, []);

  useEffect(() => {
    const el = unitRef.current;
    if (!el) return;
    let live = true;
    void import('@/lib/echarts').then(({ echartsPlot }) => {
      if (!live) return;
      void echartsPlot(el, unitsOption());
    });
    return () => { live = false; };
  }, []);

  // a superscript that jumps to the citation under the tab
  const ref = (key: string): ReactElement => {
    const n = F.sources.findIndex((s) => s.key === key) + 1;
    return <sup className="mfref"><Tip label="the source under this tab"><a href={`#chip-src-${key}`}>{n}</a></Tip></sup>;
  };

  return (
    <section className="marketflow chipflow" aria-labelledby="chipflowtitle">
      <div className="marketflowhead">
        <div>
          <div className="k">The chip dollar</div>
          <h2 id="chipflowtitle">Who takes the silicon money.</h2>
        </div>
        <span className="marketflowtotal">${F.total_usd_bn}bn<span>AI accelerator run-rate, 2026</span></span>
      </div>

      <p className="marketflowlead">
        Four hundred billion dollars a year at the 2026 run-rate — our sum of the company reports below, counted once at
        the seller. GPUs take $340.0bn of it, custom ASICs $55.8bn and other accelerators $4.2bn. NVIDIA alone takes
        $320.0bn — four dollars in five — on the run-rate of the $89.0bn data-centre quarter it reported in July{ref('nvidia-q2')}.
        The unit line is moving the other way. JPMorgan counts 16.3m accelerators shipped in 2026, 58% of them
        GPUs{ref('jpm')}; in 2027 it expects 12.5m custom chips against 10.9m GPUs. The money and the units disagree
        because a GPU rack sells for several times an ASIC.
      </p>

      <div
        ref={chartRef}
        className="marketflowchart chipflowchart"
        role="img"
        aria-label="Bar chart of the $400bn AI accelerator trade by creator, coloured by type: NVIDIA, Broadcom and Marvell, AMD, Huawei, and Intel and others"
      />
      <p className="marketflowcaption">
        Source: our 2026 run-rate model — the company reports in the table, the analysts&rsquo; share ranges, and one
        arithmetic total. The bars are coloured by type: blue for merchant GPUs, green for custom ASICs, grey for other
        accelerators. The lengths are estimates, not an audited market split.
      </p>

      <div className="marketflowstages chipflowstages" aria-label="the three stages">
        {STAGES.map((s) => (
          <div key={s.n} className="marketflowstage">
            <b>{s.label}</b>
            <span>{s.note}</span>
          </div>
        ))}
      </div>

      <div className="chipflowunits">
        <div className="marketflowhead">
          <div>
            <div className="k">The unit line</div>
            <h2 id="chipflowunitstitle">The units flip before the money.</h2>
          </div>
          <span className="marketflowtotal">16.3m<span>accelerators, 2026</span></span>
        </div>

        <p className="marketflowlead">
          JPMorgan counts 16.3m accelerators in 2026, 58% of them GPUs{ref('jpm')}. In 2027 it expects 12.5m custom
          chips against 10.9m GPUs — the first year the custom chip is the majority by unit. The money does not flip
          with them: a custom ASIC is a fraction of the price of a GPU rack, which is why 14% of the dollars can be
          53% of the units.
        </p>

        <div
          ref={unitRef}
          className="marketflowchart chipflowunitschart"
          role="img"
          aria-label="Stacked bars of merchant GPU and custom ASIC shipments from 2025 to 2027, in millions; custom ASICs pass GPUs in 2027"
        />
        <p className="marketflowcaption">
          Source: JPMorgan&rsquo;s accelerator shipment forecast{ref('jpm')} — 16.3m units in 2026 and about 23.4m in
          2027. The 2025 split is JPMorgan&rsquo;s 68% GPU share for that year; its total is the 62% growth applied
          backwards.
        </p>
      </div>

      <div className={cardCls(false, 'panel chipflowtable')}>
        <h3>What each creator reports <span className="note">the hard numbers under the model; the periods differ because the companies do</span></h3>
        <div className="scroll">
          <table className="chiptable" data-nosort>
            <thead>
              <tr>
                <th>Creator</th>
                <th>The figure</th>
                <th>What it counts</th>
                <th>When</th>
                <th>In the chart</th>
                <th>Src</th>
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
                  <td>{ref(c.source)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={cardCls(false, 'panel chipflowmoat')}>
        <h3>Where the moat is <span className="note">not CUDA alone</span></h3>
        <p>
          The short answer: CUDA is the front door, not the whole lock. Twenty years of libraries, four million
          developers and every framework optimised for it first make the switch slow{ref('silicon-share')} — but the
          lock is the system around the chip, the supply that decides who can ship it, and the cadence that makes
          waiting expensive.
        </p>
        <ul className="chiplist">
          <li>
            <b>The system, not the card.</b> NVIDIA sells the rack: the GPU, NVLink and NVSwitch, InfiniBand and
            Spectrum-X, the Grace or Vera CPU and the reference design. A rival has to match the whole stack, not one
            chip. NVLink Fusion even lets a hyperscaler plug its own ASIC into an NVIDIA rack, so NVIDIA stays in the
            architecture when it is not the compute chip{ref('silicon')}.
          </li>
          <li>
            <b>The supply and the cadence.</b> NVIDIA holds about 60% of TSMC&rsquo;s CoWoS advanced packaging, the
            bottleneck that decides who can ship, and priority on HBM{ref('silicon-share')}. It ships a new generation
            every year — Hopper, Blackwell, Blackwell Ultra, Vera Rubin — so waiting for a rival&rsquo;s software to
            mature is a year of lost training. The 75% gross margin on the July quarter is what pays for that
            cadence{ref('nvidia-q2')}.
          </li>
          <li>
            <b>The installed base.</b> Most training and most inference still run on NVIDIA because the code, the
            kernels, the debugging tools and the people already do. A cheaper chip is not cheaper if the team has to
            rewrite the stack; the switching cost is measured in years, not in dollars per chip.
          </li>
          <li>
            <b>Where the moat is thin.</b> Fixed-scale inference, where a custom ASIC can be 40–65% cheaper at the same
            workload{ref('silicon')}, and the hyperscalers with their own models: Google&rsquo;s TPU, Amazon&rsquo;s
            Trainium, Microsoft&rsquo;s Maia and Meta&rsquo;s MTIA. That is why custom chips are 42% of the units this
            year and expected to pass GPUs in 2027{ref('jpm')}, while NVIDIA still takes four dollars in five. China is
            a separate market: export controls and Huawei&rsquo;s Ascend mean NVIDIA&rsquo;s share there is not the same
            moat{ref('huawei')}.
          </li>
        </ul>
        <p className="note">
          The honest reading: CUDA explains why the switch is slow, but not why NVIDIA captures 80% of the money. The
          system, the supply and the cadence explain the money; the custom ASIC explains the unit line.
        </p>
      </div>

      <div className={cardCls(false, 'panel marketflownote chipflownote')}>
        <p>
          <b>What the width means.</b> The chart counts the chip at the seller, once. NVIDIA and AMD sell GPUs. Broadcom
          and Marvell sell the custom XPUs that Google, Meta, OpenAI, Anthropic, AWS and Microsoft deploy; Huawei sells
          Ascend in China. Google&rsquo;s TPU and Amazon&rsquo;s Trainium therefore sit inside Broadcom&rsquo;s and
          Marvell&rsquo;s line, not again as cloud revenue. The table gives the cloud figures separately, and they are
          not added to the $400bn: a captive chip is an internal transfer, not a sale.
        </p>
        <p>
          <b>How the widths are made.</b> The total is our sum of the reports below, at the 2026 run-rate, not an audited
          market figure.
        </p>
        <ul className="chiplist">
          {F.method.map((m) => <li key={m}>{m}</li>)}
        </ul>
        <p className="note">
          The wider universe: IDC puts AI infrastructure at $497bn in 2026{ref('idc')}, which counts servers, networking,
          power and buildings as well; our $400bn is the chip layer, not the whole factory.
        </p>
        <div className="marketacts">
          <a className="marketflowlink" href="/sleeper-service/discoveries/chips">The chips, kind by kind →</a>
          <a className="marketflowlink" href="/orbitals/masaq/market/regulated">The regulated country estimates →</a>
        </div>
      </div>

      <div className={cardCls(false, 'panel marketflowsources')} id="chip-sources">
        <h3>Sources, and what each number is</h3>
        <ol>
          {F.sources.map((s) => (
            <li key={s.key} id={`chip-src-${s.key}`}>
              <a href={s.url} target={s.url.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{s.label}</a>
              <span>{s.note}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
