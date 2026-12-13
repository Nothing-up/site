// A size's Scoring tab, driven by two choices (15 November; Justin: "the page is dynamically updated based upon what you
// select, so you select the charter v1 or the v2 draft, then you select whether it's the base arms, experiment arms, or
// rigged arms and then once you've selected it just shows the result for that bunch of runs").
//
// Pick a charter version and a bunch of arms; the table shows only that bunch on the size's tests, with the default
// model we score against above it and the base for comparison. Readings and verdicts are /api/class_charter_read's
// (thorp/charter_read.py): nothing here is typed in.

import { useState } from 'react';
import { alertCls, cardCls, emptyCls, pillCls, selectCls, tableCls } from '@/lib/ui';
import { useApi } from '@/lib/useApi';
import { Select } from '@/components/ui/select';

type Bar = { model: string | null; value: number | null; basis: string };
type Metric = { key: string; name: string; metric: string; better: 'lower' | 'higher'; unit?: string; about?: string; bar?: Bar };
type Reading = {
  key: string; name: string; values: number[]; better: 'lower' | 'higher';
  verdict: string; diff?: number | null; noise?: number | null; lone?: boolean;
};
type Own = { metric: string; better: string; bar: string | null; values: number[] };
type Kind = 'base' | 'experiment' | 'rigged';
type Arm = {
  key: string; kind: Kind; name: string; spec: string | null; seeds: number[] | null;
  rigged: boolean; proves: string[]; readings: Record<string, Reading>; runs: string[];
  verdict: string; own?: Own;
};
type Charter = { key: string; name: string; aim: string; bar: string; metric: string; better: string; words: string | null };
type ReferenceReading = { value: number; source: string; basis?: string };
type Reference = {
  model: string; name: string; params: number; lab: string; url: string;
  readings: Record<string, ReferenceReading>;
};
type VersionInfo = { version: number; status: string; label?: string | null; note?: string };
type Payload = {
  size: string; version: number; current?: number | null; versions?: VersionInfo[];
  against: string | null; metrics: Metric[]; arms: Arm[]; charters: Charter[]; reference?: Reference | null;
};

const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
const isShare = (metric: string | null | undefined): boolean => !!metric && /accuracy|prompt_strict/.test(metric);
const fmt = (v: number | null | undefined, metric: string | null | undefined): string => {
  if (v == null || Number.isNaN(v)) return '–';
  if (isShare(metric)) return `${(100 * v).toFixed(1)}%`;
  return (metric || '').includes('gain') ? `${v >= 0 ? '+' : ''}${v.toFixed(3)}` : v.toFixed(3);
};
const names = (xs: Arm[]): string => xs.map((a) => a.name).join(', ');

const VERDICT_TONE: Record<string, string> = { wins: 'good', loses: 'bad', rigged: 'bad', 'the base': 'solid' };
const VERDICT_WORDS: Record<string, string> = {
  wins: 'wins', loses: 'loses', 'within noise': 'within noise', 'not home': 'not home',
  'no base reading': 'no base reading', rigged: 'rigged', 'the base': 'the base',
};

function Verdict({ v }: { v: string | undefined }) {
  if (!v) return null;
  if (v === 'within noise' || v === 'not home') return <span className="s">{VERDICT_WORDS[v] ?? v}</span>;
  return <span className={pillCls(VERDICT_TONE[v] ?? '')}>{VERDICT_WORDS[v] ?? v}</span>;
}

function TestHead({ m }: { m: Metric }) {
  return (
    <div title={m.about}>
      <b>{m.name}</b>
      <div className="s">{m.better} is better{m.unit ? ` · ${m.unit}` : ''}</div>
      <div className="s">
        {m.bar?.value != null ? `bar ${fmt(m.bar.value, m.metric)}${m.bar.model ? ` · ${m.bar.model}` : ''}` : m.bar?.basis || 'no bar'}
      </div>
    </div>
  );
}

const query = (key: string): string | null => {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(location.search).get(key);
};

export default function CharterScoreboard({ preset, active, defaultVersion = null }: { preset: string; active: boolean; defaultVersion?: number | null }) {
  // the choice is in the address too (version, kind), so a view can be shared or returned to
  const [version, setVersion] = useState<number | null>(() => {
    const v = Number(query('version'));
    return Number.isFinite(v) && v > 0 ? v : null;
  });
  const [pickedKind, setPickedKind] = useState<Kind | null>(() => {
    const k = query('kind');
    return k === 'base' || k === 'experiment' || k === 'rigged' ? k : null;
  });
  const [showIdle, setShowIdle] = useState(false);
  const reqVersion = version ?? defaultVersion;
  // 60 s: the charter's rows are the store's, and the readings only change when a voyage docks
  const url = `/api/class_charter_read?preset=${encodeURIComponent(preset)}${reqVersion != null ? `&version=${reqVersion}` : ''}`;
  const { data, error, loading } = useApi<Payload>(url, 60000, active);

  if (!active) return null;
  if (error) {
    return (
      <section className={alertCls('no')} id="charterscore">
        the charter&apos;s tests could not be read: {error} — a refresh retries.
      </section>
    );
  }
  if (!data || loading) {
    return <section className={emptyCls()} id="charterscore">reading the charter&apos;s arms on this size&apos;s tests…</section>;
  }
  if (!data.metrics.length) {
    return <section className={emptyCls()} id="charterscore">no charter is drawn for the {data.size} yet, so its arms cannot be read on this size&apos;s tests.</section>;
  }

  const metrics = data.metrics;
  const base = data.arms.find((a) => a.kind === 'base') || data.arms.find((a) => a.key === data.against) || null;
  const ref = data.reference || null;
  const charter = data.charters[0] || null;
  const versions: VersionInfo[] = data.versions?.length ? data.versions : [{ version: data.version, status: 'current' }];
  const shownVersion = reqVersion ?? data.current ?? data.version;
  const shownStatus = versions.find((v) => v.version === shownVersion)?.status || '';
  const kind: Kind = pickedKind ?? (data.arms.some((a) => a.kind === 'base') ? 'base' : data.arms.some((a) => a.kind === 'experiment') ? 'experiment' : data.arms.some((a) => a.kind === 'rigged') ? 'rigged' : 'base');
  const setKind = (k: Kind): void => setPickedKind(k);
  const remember = (v: number, k: Kind): void => {
    const q = new URLSearchParams(location.search);
    q.set('version', String(v));
    q.set('kind', k);
    const base = location.hash.startsWith('#/') ? location.hash.split('?')[0] : location.pathname;
    history.replaceState(null, '', `${base}?${q.toString()}`);
  };
  const bunch = data.arms.filter((a) => a.kind === kind);
  const anyReading = (a: Arm): boolean => metrics.some((m) => (a.readings[m.metric]?.values || []).length > 0);
  const hidden = bunch.filter((a) => !anyReading(a));
  const shown = showIdle ? bunch : bunch.filter(anyReading);
  const valueOf = (a: Arm | null, m: Metric): number | null => {
    const xs = a?.readings[m.metric]?.values || [];
    return xs.length ? mean(xs) : null;
  };
  const verdictCount = (a: Arm, v: string): number => metrics.filter((m) => a.readings[m.metric]?.verdict === v).length;

  const armRow = (a: Arm, rowKind: Kind, label?: string) => (
    <tr key={`${rowKind}-${a.key}`} className={tableCls.row}>
      <td className={tableCls.td + ' min-w-0 break-words'}>
        <b>{a.name}</b>
        <div className="flex flex-wrap items-center gap-1 mt-0.5">
          {rowKind === 'base' ? <span className={pillCls('solid')}>{label || 'current charter'}</span> : null}
          {rowKind === 'rigged' ? <span className={pillCls('bad')} title="by any means: read beside the honest arms, never as one">rigged</span> : null}
          {rowKind === 'experiment' && a.verdict ? <Verdict v={a.verdict} /> : null}
          {a.seeds && a.seeds.length > 1 ? <span className={pillCls('')} title={`seeds ${a.seeds.join(', ')}`}>{a.seeds.length} seeds</span> : null}
          {a.spec ? <span className="s mono">{a.spec}</span> : null}
        </div>
        {rowKind === 'experiment' ? (
          <div className="s">
            {['wins', 'within noise', 'loses', 'not home'].filter((v) => verdictCount(a, v)).map((v) => `${verdictCount(a, v)} ${v}`).join(' · ') || 'no reading yet'}
          </div>
        ) : null}
        {a.own?.bar && rowKind === 'rigged' ? <div className="s">its own test: {a.own.bar}</div> : null}
      </td>
      {metrics.map((m) => {
        const r = a.readings[m.metric];
        const v = valueOf(a, m);
        return (
          <td key={m.metric} className={tableCls.td} title={r?.values?.length ? `${r.values.map((x) => fmt(x, m.metric)).join(' · ')}${r.verdict ? ` · ${r.verdict}` : ''}` : 'not read'}>
            {v == null ? <span className="s">–</span> : (
              <>
                <b>{fmt(v, m.metric)}</b>
                {r?.values && r.values.length > 1 ? <span className="s"> · {r.values.length} seeds</span> : null}
                <div>{rowKind === 'experiment' ? <Verdict v={r?.verdict} /> : rowKind === 'rigged' ? <span className="s">by any means</span> : <span className="s">the base</span>}</div>
              </>
            )}
          </td>
        );
      })}
    </tr>
  );

  const referenceRow = ref ? (
    <tr className={tableCls.row}>
      <td className={tableCls.td + ' min-w-0 break-words'}>
        <b>{ref.name}</b>
        <div className="flex flex-wrap items-center gap-1 mt-0.5">
          <span className={pillCls('solid')}>{Math.round(ref.params / 1e6)}M</span>
          <span className={pillCls('')}>{ref.lab}</span>
        </div>
        <div className="s">the default model this size is scored against</div>
      </td>
      {metrics.map((m) => {
        const rr = ref.readings[m.metric];
        return (
          <td key={m.metric} className={tableCls.td} title={rr?.basis}>
            {rr ? (
              <>
                <b>{fmt(rr.value, m.metric)}</b>
                <div className="s">{rr.source === 'published' ? 'published' : 'read by us'}</div>
              </>
            ) : <span className="s">not read</span>}
          </td>
        );
      })}
    </tr>
  ) : null;

  const comparisonBase = kind !== 'base' && base ? base : null;

  return (
    <section className={cardCls(false, 'panel')} id="charterscore">
      <h2>
        {charter ? charter.name : `The ${data.size} charter`} <span className="note">choose a charter version and a bunch of arms: the table shows only that bunch, read on the size&apos;s tests; the base is shown for comparison and the default model above it</span>
      </h2>
      {charter ? <div className="s"><b>{charter.aim}</b></div> : null}

      <div className="handtools" style={{ margin: '4px 0 10px' }}>
        <label className="note" htmlFor="scoreversion">charter</label>
        <Select className={selectCls('')} id="scoreversion" value={shownVersion} onChange={(e) => { const v = Number(e.target.value); setVersion(v); remember(v, kind); }} title="the charter version whose arms are shown">
          {versions.map((v) => (
            <option key={v.version} value={v.version} title={v.note}>
              {v.label || `v${v.version}`}{v.status === 'current' ? ' · current' : v.status === 'draft' ? ' · draft' : v.status ? ` · ${v.status}` : ''}
            </option>
          ))}
        </Select>
        <label className="note" htmlFor="scorekind">arms</label>
        <Select className={selectCls('')} id="scorekind" value={kind} onChange={(e) => { const k = e.target.value as Kind; setKind(k); remember(shownVersion, k); }} title="the bunch of arms shown">
          <option value="base">the base</option>
          <option value="experiment">experiment arms</option>
          <option value="rigged">rigged / juiced arms</option>
        </Select>
        <span className="note">
          v{shownVersion}{shownStatus ? ` · ${shownStatus}` : ''} · {kind === 'base' ? 'the base' : `${bunch.length} ${kind} arm${bunch.length === 1 ? '' : 's'}`}
          {comparisonBase ? ` · the base is shown for comparison` : ''}
          {ref ? ` · scored against ${ref.name}` : ''}
        </span>
      </div>

      {bunch.length ? (
        <div className="scroll">
          <table className={tableCls.table + ' w-full'} style={{ tableLayout: 'fixed' }}>
            <colgroup>
              <col style={{ width: '26%' }} />
              {metrics.map((m) => <col key={m.metric} style={{ width: `${74 / metrics.length}%` }} />)}
            </colgroup>
            <thead className={tableCls.head}>
              <tr className={tableCls.row}>
                <th className={tableCls.th}>arm</th>
                {metrics.map((m) => <th key={m.metric} className={tableCls.th}><TestHead m={m} /></th>)}
              </tr>
            </thead>
            <tbody className={tableCls.body}>
              {referenceRow}
              {comparisonBase ? armRow(comparisonBase, 'base', 'the base · for comparison') : null}
              {shown.map((a) => armRow(a, kind))}
              {shown.length === 0 && !showIdle ? (
                <tr className={tableCls.row}>
                  <td colSpan={metrics.length + 1} className={tableCls.td}><span className="s">no arm of this bunch has a reading on these tests yet</span></td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={emptyCls()}>
          v{shownVersion} has no {kind === 'base' ? 'base arm' : kind === 'experiment' ? 'experiment arms' : 'rigged arms'} yet.
          {shownStatus === 'draft' ? ' A draft has no arms until they are rebased onto it; its values are in the Charters tab.' : ''}
        </div>
      )}

      {hidden.length && !showIdle ? (
        <div className="s mt-1">
          {hidden.length} arm{hidden.length === 1 ? '' : 's'} of this bunch not home on these tests: {names(hidden)}.{' '}
          <button className="underline" type="button" onClick={() => setShowIdle(true)}>show them anyway</button>
        </div>
      ) : null}
      {showIdle && hidden.length ? (
        <div className="s mt-1">
          {hidden.length} arm{hidden.length === 1 ? '' : 's'} without a reading are shown as empty rows.{' '}
          <button className="underline" type="button" onClick={() => setShowIdle(false)}>hide them again</button>
        </div>
      ) : null}
      {bunch.length ? (
        <div className="s mt-2">
          Cell values are the mean of an arm&apos;s finished seeds (hover for each seed). An experiment arm&apos;s verdict is against the
          base, past the seed spread; a rigged arm is by any means and is never a fair reading. The default model is the model the
          size&apos;s IFEval bar names, and its readings are shown only where we hold one.
        </div>
      ) : null}
    </section>
  );
}
