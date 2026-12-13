// One size's page (UI.md "Model pages"), as a client island: the four tabs and each tab's sub-views.
// The SOPs tab is retired (15 November, Justin: "can you delete the tab please"): its address forwards
// to the charters, where the standard now lives as the charter's standard.* rows.
// The Goals and Waypoints tabs are retired (15 November): both addresses forward here, and the
// waypoints ladder itself is on Discoveries; the instruments it carried (the hand, Nevermores, traits)
// sit under Training, and stars in reach under Scoring.
// The shells are JSX; the data renderers and charts are scripts/views/size-page.ts, loaded at run time.

import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { btnCls, cardCls, crumbCls, emptyCls, fieldCls, rangeCls, selectCls } from '@/lib/ui';
import { sectionProps, useApi, useRoute } from '@/lib/useApi';
import ApiNote from '@/components/ApiNote';
import { initRunGrid } from '@/lib/rungrid';
import { sizeName } from '@/lib/format';
import { shipHash } from '@/scripts/router';
import { isSizePage, modelHref, renderSizePage, rungFor, setSizeSelection, sizeAddress } from '@/scripts/views/size-page';
import { SHIP_MODELS } from '@/scripts/views/harbours';
import SectionNav from '../SectionNav';
import { TabNav } from '../TabNav';
import CharterScoreboard from './CharterScoreboard';
import SizeBpb from './SizeBpb';
import SizeCharters from './SizeCharters';
import HullCards from './HullCards';
import SizeFlagshipOverview from './SizeFlagshipOverview';
import SizeScoring7m from './SizeScoring7m';
import SizeOverview from './SizeOverview';
import SizeRelease from './SizeRelease';
import type { components } from '@/types/api.gen';
import type { ClassChartersData } from '@/lib/apiTypes';
import { go } from '@/lib/go';
import { Tip } from '@/components/ui/tooltip';

const MTABS = ['overview', 'charters', 'training', 'scoring', 'release'];
const SSUBS = ['maths', 'ask', 'language', 'shapes', 'number', 'physics', 'life', 'return', 'logic', 'versus'];

type LadderRun = NonNullable<components['schemas']['LadderResponse']['runs']>[number] &
  ComponentProps<typeof SizeOverview>['runs'][number] & {
    started?: string;
    ship_key?: string;
    run_id?: string;
  };

interface CharterVariant {
  key?: string;
  name?: string;
  version?: number | string | null;
  spec?: string;
  seeds?: number[];
}

type CharterVersionRow = ComponentProps<typeof SizeRelease>['versions'][number];

type SizeReleaseBundle = {
  hulls?: ComponentProps<typeof HullCards>['hulls'];
  bpb?: ComponentProps<typeof SizeBpb>['bpb'];
  flagship?: ComponentProps<typeof SizeBpb>['flagship'];
};

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function SizePage({ initialPath = '/' }: { initialPath?: string }) {
  const route = useRoute();
  const [path, setPath] = useState(initialPath);
  // The page's selection is the charter, then the level below it (Justin, 15 November): the charter version
  // every tab is read under, and then what that tab can narrow to: base/experiment/rigged on the charters
  // tab, an arm on the others. The old expedition/voyage pair is gone.
  const [charterSel, setCharterSel] = useState('');
  const [klass, setKlass] = useState<'base' | 'experiment' | 'rigged'>('base');
  const [arm, setArm] = useState('');
  const [runSel, setRunSel] = useState('');

  useEffect(() => { setPath(route); }, [route]);
  const mine = isSizePage(path);
  const ladder = useApi<components['schemas']['LadderResponse']>('/api/ladder', 15000, mine);
  const wired = useRef(false);

  const readSelection = (): void => {
    const q = new URLSearchParams(location.search);
    setCharterSel(q.get('charter') || '');
    const k = q.get('klass');
    setKlass(k === 'experiment' ? 'experiment' : k === 'rigged' ? 'rigged' : 'base');
    setArm(q.get('arm') || '');
    setRunSel(q.get('run') || '');
  };

  useEffect(() => {
    const read = (): void => {
      setPath(location.hash && location.hash.startsWith('#/') ? location.hash.slice(1) : location.pathname);
      readSelection();
    };
    read();
    const onPop = (): void => read();
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => { window.removeEventListener('popstate', onPop); window.removeEventListener('hashchange', onPop); };
  }, []);

  const addr = sizeAddress(path);
  const rung = useMemo(() => (ladder.data ? rungFor(ladder.data, addr.key) : null), [ladder.data, addr.key]);
  const rawTab = MTABS.includes(addr.tab) ? addr.tab : 'overview';
  // the 400k folds training into the charters (25 November): its old training tab redirects there
  const tab = rawTab === 'training' && rung?.preset === '300k' ? 'charters' : rawTab;
  const tabs = rung?.preset === '300k' ? MTABS.filter((t) => t !== 'training') : MTABS;
  // one size, one address: a class slug ('towing-tank', 'measured-mile', or an old one such as 'faces' or 'augustus') or an old /sizes link is rewritten to the size's preset
  // ('300k'), the canonical identifier, keeping the tab and sub-view (10 November)
  const canonical = useMemo(
    () => (rung ? modelHref(rung, tab, tab === 'scoring' ? addr.ssub : addr.osub) : null),
    [rung, tab, addr.ssub, addr.osub],
  );

  useEffect(() => {
    if (!mine || !canonical) return;
    const hash = location.hash.startsWith('#/');
    const search = location.search;
    const want = (hash ? '#' + canonical : canonical) + search;
    if ((hash ? location.hash : location.pathname + search) === want) return;
    history.replaceState(null, '', want);
    setPath(canonical);
  }, [mine, canonical, path]);


  const sizeRuns = useMemo(
    () => ((ladder.data?.runs || []) as LadderRun[]).filter((x) => x.preset === rung?.preset && !String(x.name || '').startsWith('smoke')),
    [ladder.data, rung],
  );
  // the Training tab's run scope: the voyage at sea, else the latest home, unless one is chosen
  const runOptions = useMemo(() => {
    const rs = [...sizeRuns];
    rs.sort((a, b) => (Number(b.status === 'running') - Number(a.status === 'running'))
      || String(b.started || '').localeCompare(String(a.started || '')));
    return rs;
  }, [sizeRuns]);
  const autoRun = useMemo(() => runOptions.find((r) => r.status === 'running') || runOptions[0] || null, [runOptions]);
  const activeRun = useMemo(() => (runSel ? runOptions.find((r) => r.name === runSel) || autoRun : autoRun), [runSel, runOptions, autoRun]);
  // the charters this size has: the version every tab follows, and the arms of the one chosen
  const charters = useApi<ClassChartersData>(rung?.preset ? `/api/class_charters?preset=${encodeURIComponent(rung.preset)}${charterSel ? `&version=${charterSel}` : ''}` : null, 60000, mine && !!rung);
  const charter = charters.data?.charters?.[0] || null;
  const variants = useMemo(() => (charter?.variants || []) as CharterVariant[], [charter]);
  const versions = (charters.data?.charter_versions?.versions || []) as CharterVersionRow[];
  const currentVersion = charters.data?.charter_versions?.current ?? null;
  // the charters tab always has a version (the current one); the other tabs open on every version
  const effCharter = tab === 'charters' ? (charterSel || (currentVersion != null ? String(currentVersion) : '')) : charterSel;
  const selectedArm = variants.find((v) => v.key === arm) || null;
  // the run names the charter and the arm cover: every tab is read on them
  const selection = useMemo(() => {
    const armsOf = variants.filter((v) => v.version != null && String(v.version) === effCharter);
    if (!variants.length || (!effCharter && !arm)) return { names: [] as string[], label: '' };
    const arms = arm ? (selectedArm ? [selectedArm] : []) : armsOf;
    const names = new Set<string>();
    for (const a of arms) {
      if (!a.spec) continue;
      names.add(String(a.spec));
      for (const n of (a.seeds || [])) if (Number(n) !== 1) names.add(`${a.spec}-s${Number(n)}`);
    }
    if (!names.size) names.add('\u0000no-arm');  // a version with no arms leaves no voyage
    const label = arm && selectedArm ? String(selectedArm.name) : effCharter ? `v${effCharter}` : '';
    return { names: [...names], label };
  }, [variants, effCharter, arm, selectedArm]);
  const armsOf = useMemo(() => variants.filter((v) => v.version != null && String(v.version) === effCharter), [variants, effCharter]);
  // the ladder every panel reads: the same ships, narrowed to the selection's runs
  const ladderView = useMemo(() => {
    if (!ladder.data) return null;
    if (!selection.names.length) return ladder.data;
    const want = new Set(selection.names);
    return { ...ladder.data, runs: ((ladder.data.runs || []) as LadderRun[]).filter((r) => want.has(String(r.name))) };
  }, [ladder.data, selection]);
  const shownRuns = useMemo(
    () => ((ladderView?.runs || []) as LadderRun[]).filter((x) => x.preset === rung?.preset && !String(x.name || '').startsWith('smoke')),
    [ladderView, rung],
  );
  // on Training the run is the scope: one run in the ladder and in every renderer
  const trainingSelection = useMemo(
    () => (tab === 'training' && activeRun ? { names: [String(activeRun.name)], label: String(activeRun.name) } : selection),
    [tab, activeRun, selection],
  );
  const trainingLadder = useMemo(
    () => (tab === 'training' && activeRun && ladder.data
      ? { ...ladder.data, runs: ((ladder.data.runs || []) as LadderRun[]).filter((r) => r.name === activeRun.name) }
      : ladderView),
    [tab, activeRun, ladder.data, ladderView],
  );
  // the Overview reads a version's arms and runs: the one picked, or (on "every version") the newest version whose arms
  // have actually sailed — the current one may be a fresh roll whose arms have not run yet
  const lastWithRuns = useMemo(() => {
    const all = ((ladder.data?.runs || []) as LadderRun[]).filter((r) => r.preset === rung?.preset && !String(r.name || '').startsWith('smoke'));
    let best: number | null = null;
    for (const v of versions) {
      const armsV = variants.filter((a) => String(a.version) === String(v.version) && a.spec);
      const n = armsV.filter((a) => all.some((r) => r.name === a.spec || String(r.name).startsWith(`${a.spec}-s`))).length;
      if (n > 0 && (best == null || v.version > best)) best = v.version;
    }
    return best;
  }, [ladder.data, rung, versions, variants]);
  const overviewVer = charterSel || (lastWithRuns != null ? String(lastWithRuns) : currentVersion != null ? String(currentVersion) : '');
  const overviewApi = useApi<ClassChartersData>(rung?.preset && overviewVer ? `/api/class_charters?preset=${encodeURIComponent(rung.preset)}&version=${overviewVer}` : null, 60000, mine && !!rung && tab === 'overview');
  const overviewVariants = useMemo(() => (overviewApi.data?.charters?.[0]?.variants || []) as CharterVariant[], [overviewApi.data]);
  const overviewRuns = useMemo(() => {
    const all = ((ladder.data?.runs || []) as LadderRun[]).filter((x) => x.preset === rung?.preset && !String(x.name || '').startsWith('smoke'));
    if (!overviewVer) return all;
    const names = new Set<string>();
    for (const a of overviewVariants) {
      if (String(a.version) !== overviewVer || !a.spec) continue;
      names.add(String(a.spec));
      for (const n of (a.seeds || [])) if (Number(n) !== 1) names.add(`${a.spec}-s${Number(n)}`);
    }
    return names.size ? all.filter((r) => names.has(String(r.name))) : all;
  }, [ladder.data, rung, overviewVariants, overviewVer]);

  useEffect(() => {
    if (!mine || !ladder.data) return;
    let live = true;
    void (async () => {
      if (!wired.current) {
        wired.current = true;
        // warm the reader once: its book links are on the tomes, the shelves and the essays
        try { await import('@/lib/reader'); } catch { /* no reader on this page */ }
        const goShip = (id: string): void => {
          const lr = ((ladder.data && ladder.data.runs) || [] as LadderRun[]).find((x) => (x as LadderRun).run_id === id || x.name === id) as LadderRun | undefined;
          go(lr && lr.ship_key ? shipHash(lr.ship_key, lr.name ?? null) : shipHash(lr?.name ?? id));
        };
        initRunGrid(goShip);
      }
      if (!live) return;
      setSizeSelection(trainingSelection);
      await renderSizePage(path, trainingLadder || ladder.data);
    })();
    return () => { live = false; };
  }, [mine, path, trainingLadder, trainingSelection]);
  const applySel = (next: { charter?: string; klass?: typeof klass; arm?: string; run?: string }): void => {
    if (next.charter !== undefined) { setCharterSel(next.charter); setArm(''); }
    if (next.klass !== undefined) setKlass(next.klass);
    if (next.arm !== undefined) setArm(next.arm);
    if (next.run !== undefined) setRunSel(next.run);
    const q = new URLSearchParams(location.search);
    const c = next.charter !== undefined ? next.charter : charterSel;
    const k = next.klass !== undefined ? next.klass : klass;
    const a = next.arm !== undefined ? next.arm : arm;
    const r = next.run !== undefined ? next.run : runSel;
    if (c) q.set('charter', c); else q.delete('charter');
    if (k !== 'base') q.set('klass', k); else q.delete('klass');
    if (a) q.set('arm', a); else q.delete('arm');
    if (r) q.set('run', r); else q.delete('run');
    const qs = q.toString();
    const base = location.hash.startsWith('#/') ? location.hash.split('?')[0] : location.pathname;
    history.replaceState(null, '', base + (qs ? `?${qs}` : ''));
  };

  if (!mine) return null;
  const parentClass = rung ? SHIP_MODELS.find((m) => (m.sizes || []).includes(rung.preset)) || null : null;
  const keep = typeof window === 'undefined' ? '' : location.search;
  const href = (mt: string, sub?: string): string => (rung ? modelHref(rung, mt, sub || null) : `/ships/${encodeURIComponent(addr.key)}${mt === 'overview' ? '' : '/' + mt}`) + keep;
  const isS = (s: string): boolean => tab === 'scoring' && addr.ssub === s;

  return (
    <div {...sectionProps('rung')} id="rung">
      <SectionNav />
      <ApiNote api={ladder} what="the ladder" />
      <h1 className="crumbs"><a className={crumbCls('back')} href={parentClass ? `/ends-of-invention/class/${parentClass.key}` : '/ends-of-invention/class'}>← {parentClass ? parentClass.name : 'our ships'}</a> <span className="here" id="rungtitle">{rung ? (rung.preset === '300k' ? 'Ned Kelly 400k' : rung.preset === '9m' ? 'Ned Kelly bodkin 7m' : `${(rung as { shown?: string }).shown || sizeName(rung.preset)} · ${rung.name}`) : 'reading the ship…'}</span></h1>
      <TabNav
        id="modelnav"
        ariaLabel="ship sections"
        items={tabs.map((t) => ({
          key: t,
          label: t[0].toUpperCase() + t.slice(1),
          href: href(t),
          active: tab === t,
          data: { 'data-mtab': t },
        }))}
      />

      <div className={`mtab${tab === 'charters' ? ' active' : ''}`} data-mtab="charters">
        {rung?.preset === '300k' ? <HullCards hulls={(charters.data?.release as SizeReleaseBundle | undefined)?.hulls || null} active={tab === 'charters'} /> : null}
        {rung ? <SizeCharters preset={rung.preset} active={tab === 'charters'} version={effCharter ? Number(effCharter) : null}
          onVersion={(v) => applySel({ charter: v == null ? '' : String(v) })} klass={klass} onKlass={(k) => applySel({ klass: k })} /> : null}
      </div>

      <div className={`mtab${tab === 'overview' ? ' active' : ''}`} data-mtab="overview">
        {rung ? (rung.preset === '300k'
          ? <SizeFlagshipOverview active={tab === 'overview'} release={(charters.data?.release as ComponentProps<typeof SizeFlagshipOverview>['release']) || null} />
          : <SizeOverview preset={rung.preset} runs={overviewRuns} charters={overviewApi.data} version={overviewVer} currentVersion={currentVersion} />) : null}
      </div>

      {tab === 'training' ? (<div className="mtab active" data-mtab="training">
        <nav className="trainingnav" aria-label="training sections">
          <a href="#live">Live</a>
          <a href="#verdictpanel">This run</a>
          <a href="#history" onClick={() => document.getElementById('history')?.setAttribute('open', '')}>History</a>
          <a href="#instruments" onClick={() => document.getElementById('instruments')?.setAttribute('open', '')}>Instruments</a>
        </nav>

        <div id="live" className="traininglive">
          <section className={cardCls(false, 'panel')} id="watchpanel">
            <h2>Watch it train <span className="note">the run chosen above (at sea by default, else the latest home), read every 30 seconds: where it is in its stages and passes, the cards it has drawn, and the readings that matter by tokens read</span></h2>
            <div id="watchhead" className="watchhead"><div className={emptyCls()}>looking for a voyage…</div></div>
            <div id="watchstages" className="watchstages" />
            <div id="watchdrawn" className="watchdrawn" />
            <div className="watchgrid watchgridlive">
              <div><h3>Loss and learning rate</h3><div className="chart" id="watchloss" /></div>
              <div><h3>Judge books, bits per byte <span className="s">lower is better</span></h3><div className="chart" id="watchbpb" /></div>
              <div><h3>The cards <span className="s">each against its mark</span></h3><div className="chart" id="watchcards" /></div>
              <div><h3>Copying and chaining <span className="s">copy gain (nats), one-hop lift, cause gain</span></h3><div className="chart" id="watchchain" /></div>
            </div>
            <details className="mt-2">
              <summary className="s cursor-pointer">The training log</summary>
              <pre id="watchlog" className="watchlog" />
            </details>
          </section>
        </div>

        <section className={cardCls(false, 'panel')} id="verdictpanel">
          <h2>How this run stands <span className="note">the selected run judged against its control and its marks, with what the charter is waiting on; every other voyage is under “Every goal and every voyage”</span></h2>
          <div id="verdict"><div className={emptyCls()}>reading the voyages…</div></div>
        </section>

        <details id="history" className="mt-3">
          <summary className="s cursor-pointer"><b>History</b> <span className="note">the scorecard, the shapes reading and the loss by voyage</span></summary>
          <section className={cardCls(false, 'panel')}>
            <h2>The scorecard <span className="note">what the field's research and the industry's tests say a ship of this size must do, each reading divided by its own mark: the selected run against Qwen3 4B (which chains) and Pythia 70M (the published model nearest this size). Above the dotted line a point clears its mark</span></h2>
            <div className="chart" id="sizejourney" />
            <div className="s" id="sizejourneynote" />
          </section>
          <section className={cardCls(false, 'panel')}>
            <h2>Shapes <span className="note">the parts-of-speech taxonomy at every reading: is the top guess the right part of speech, the right Ogden kind (thing, quality, operation, mark), the right keyed word; and what kind of word it expects against what the judge books hold</span></h2>
            <div className="chart" id="watchshapes" /><div id="shapesmass" className="shapesmass" />
          </section>
          <section className={cardCls(false, 'panel')}>
            <h2>Loss by voyage <span className="note">nats per token on the training library: the selected run, or every run when the page is not scoped to one</span></h2>
            <div className="chart" id="losschart" />
          </section>
        </details>

        <details id="instruments" className="mt-3">
          <summary className="s cursor-pointer"><b>The instruments</b> <span className="note">the waypoint table, the Nevermore hand, the strongest head, copy gain, traits and the depth</span></summary>
          <section className={cardCls(false, 'panel')}>
            <h2>Waypoints, voyage by voyage <span className="note">the training step at which each voyage first passed each waypoint; "not yet" is measured but not reached, – is not measured on that voyage <b className="recentnote" /></span></h2>
            <div className="scroll"><table id="waypointtable"><thead /><tbody /></table></div>
          </section>
          <h2 className="band">Nevermores <span className="q">induction heads: at a word seen before, a head looks back to what followed it last time and bets it comes again; they form suddenly</span><span className="bandtools"><button className={btnCls('outline', '')} data-essay="nevermore">Read: what a Nevermore is</button><button className={btnCls('outline', '')} id="readpassage">Read the test passage</button></span></h2>
          <section className={cardCls(false, 'panel')} id="handpanel">
            <h2>The hand <span className="note">each card is one attention head, rows by layer from the top; a card turns face up (♠) when its head becomes a Nevermore, 0.3 or more on either test; until then its face shows through as far as the head has come. The big number is the real-prose score, the corner one the random test. Bigger models show their strongest five</span></h2>
            <div className="handtools"><select className={selectCls('')} id="handrun" title="the voyage whose hand is shown" /><Tip label="deal the hand step by step"><button className={btnCls('outline', '')} id="handplay">▶ play</button></Tip><input className={rangeCls('')} type="range" id="handstep" min={0} max={0} defaultValue={0} /><span id="handlabel" /></div>
            <div id="hand" />
          </section>
          <div className="row">
            <section className={cardCls(false, 'panel')}><h2>The strongest head <span className="note">its Nevermore score on a real passage read twice, by training step (where one shows first); the line crossing 0.3 is the moment a Nevermore forms; the latest 12 voyages</span></h2><div className="chart" id="nvchart" /></section>
            <section className={cardCls(false, 'panel')}><h2>Copy gain <span className="note">nats per token the model saves on the second copy of a sequence, which only a model that copies can; higher is better</span></h2><div className="chart" id="copychart" /></section>
          </div>
          <h2 className="band">Traits <span className="q">can its hidden state tell fiction, verse and first person apart on books it has never read; found at the dotted line, learned when it also clears the bag-of-tokens and untrained-model floors</span><span className="bandtools"><button className={btnCls('outline', '')} data-essay="traits">Read: how traits are found</button></span></h2>
          <div className="row3">
            {['fiction', 'verse', 'first_person'].map((t) => <section key={t} className={cardCls(false, 'panel')}><h2>{t === 'first_person' ? 'First person' : t[0].toUpperCase() + t.slice(1)}</h2><div className="chart short" id={`trait-${t}`} /></section>)}
          </div>
          <section className={cardCls(false, 'panel')}><div className="rungover" id="rungover" /></section>
        </details>
      </div>) : null}

      <div className={`mtab${tab === 'release' ? ' active' : ''}`} data-mtab="release">
        {rung ? <SizeRelease preset={rung.preset} active={tab === 'release'} release={(charters.data && charters.data.release) || null}
          values={(charters.data && charters.data.charter_versions && charters.data.charter_versions.values) || null} versions={versions} /> : null}
      </div>

      <div className={`mtab${tab === 'scoring' ? ' active' : ''}`} data-mtab="scoring">
        {rung ? (rung.preset === '300k'
          ? <SizeBpb preset={rung.preset} active={tab === 'scoring'} bpb={(charters.data?.release as SizeReleaseBundle | undefined)?.bpb || null} flagship={(charters.data?.release as SizeReleaseBundle | undefined)?.flagship || null} />
          : rung.preset === '9m'
            ? <SizeScoring7m active={tab === 'scoring'} release={(charters.data?.release as ComponentProps<typeof SizeScoring7m>['release']) || null} />
            : <CharterScoreboard preset={rung.preset} active={tab === 'scoring'} defaultVersion={overviewVer ? Number(overviewVer) : null} />) : null}
        {rung?.preset === '300k' || rung?.preset === '9m' ? null : (
        <details className="mt-3" open={/\/scoring\/[^/]+/.test(path) || undefined}>
          <summary className="s cursor-pointer">The readings behind the scoreboard: the star chart, stars in reach, the cards and every test&apos;s detail</summary>
          <section className={cardCls(false, 'panel')} id="starpanel">
          <h2>The star chart, against Qwen3 4B <span className="note">the ten points of the chart, each reading divided by its own mark: Qwen3 4B (which chains) against this ship's newest voyage, read live while it trains. Above the dotted line a point clears its mark; the gap between the lines is how far the ship is behind on that point, and where its line is above, it is ahead</span></h2>
          <div className="chart" id="sopchart" />
          <div className="s mt" id="starnote" />
        </section>
        <section className={cardCls(false, 'panel')}>
          <h2>Stars in reach <span className="note">the kinds of head this size is expected to reach (the star chart's "expected from" at or below it), and how its own voyages are doing on each; <span id="reachnext" /></span></h2>
          <div className="scroll"><table id="reachtable"><thead><tr><th>kind of head</th><th>family</th><th>expected from</th><th>why</th><th>on this size</th></tr></thead><tbody /></table></div>
        </section>
        <section className={cardCls(false, 'panel')} id="cardstrippanel">
          <h2>The four cards <span className="note">what a model must hold before it can chain (every model that chains holds all four): each card's best reading by a voyage of this size against its mark, held when a voyage ended lit, touched when one only passed it; beside them, whether it chains cause and effect</span></h2>
          <div id="cardstrip" className="cardstrip"><div className={emptyCls()}>reading the cards…</div></div>
          <div className="s" id="bestship" />
        </section>

        <TabNav
          id="scnav"
          level="sub"
          ariaLabel="scoring sections"
          items={SSUBS.map((s) => ({
            key: s,
            label: s[0].toUpperCase() + s.slice(1),
            href: href('scoring', s),
            active: isS(s),
            data: { 'data-ssub': s },
          }))}
        />
        <div className={`ssub${isS('ask') ? ' active' : ''}`} data-ssub="ask">
          <section className={cardCls(false, 'panel')} id="askpanel">
            <h2>Ask the best version <span className="note">type a line and read what it guesses comes next: its ten likeliest next words (or two words, or the raw pieces it actually predicts), no sampling; or let it answer; the rudimentary questions below each carry the answer we would hope for, and "run all" shows where that answer ranks among its guesses</span></h2>
            <div id="askwho" className="askwho" />
            <div className="askrow">
              <select className={selectCls()} id="askvoyage" aria-label="the voyage to ask" />
              <select className={selectCls()} id="askmode" aria-label="what to guess"><option value="1">guess the next word</option><option value="2">guess the next two words</option><option value="pieces">guess the next piece (as it sees it)</option></select>
            </div>
            <textarea className={fieldCls()} id="asktext" rows={2} placeholder="Once upon a" />
            <div className="askrow"><button className={btnCls('default')} id="askguess" type="button">Guess</button><button className={btnCls()} id="askanswer" type="button">Answer</button><button className={btnCls()} id="askall" type="button">Run all the questions</button></div>
            <div id="askchips" className="askchips" />
            <div id="askout" className="askout" />
          </section>
        </div>
        <div className={`ssub${isS('maths') ? ' active' : ''}`} data-ssub="maths">
          <section className={cardCls(false, 'panel')} id="mathspanel">
            <h2>The maths book <span className="note">nine chapters after Augustus De Morgan's <i>Elements of Arithmetic</i>, his sections in his order, eight sums each in plain words ("Two and three make"); each chapter opens its section of the book in the reader; each sum's answer against its rival, the answer of the mistake a learner makes at that chapter. A sum is right when the answer is among the ship's ten guesses and above the rival; a chapter is learnt at six of eight; the ship has learnt the book up to the first chapter it has not</span></h2>
            <div className="askrow"><select className={selectCls()} id="mathssop" aria-label="the SOP to read the book from" title="the SOP: only voyages built to it are offered" /><select className={selectCls()} id="mathsvoyage" aria-label="the voyage to read the book with" /><button className={btnCls('default')} id="mathsrun" type="button">Read the book</button></div>
            <div id="mathsout" className="askout" />
          </section>
        </div>
        <div className={`ssub${isS('language') ? ' active' : ''}`} data-ssub="language">
          <h2 className="band">Science <span className="q">how well it predicts text it has never seen: bits per byte, lower is better</span></h2>
          <section className={cardCls(false, 'panel')}><h2>What we measure <span className="note">"to come" is not built yet</span></h2>
            <div className="scroll"><table id="sciencemetrics"><thead><tr><th>metric</th><th>what it tells us</th><th>better is</th><th>state</th><th id="scorenowhead">now</th></tr></thead><tbody /></table></div></section>
          <section className={cardCls(false, 'panel')}><h2>Scoreboard <span className="note">the Forgotten Tomes and the voyage's English held-out books, then the held-out score by kind of byte <b className="recentnote" /></span></h2>
            <div className="scroll"><table id="scienceboard"><thead /><tbody /></table></div></section>
          <section className={cardCls(false, 'panel')} id="calpanel" data-kind="proxy" hidden>
            <h2>Calibration against 9m <span className="note">the same library and passes at both sizes; the proxy is trusted only if it orders the libraries as 9m does. Forgotten Tomes bits per byte, English, lower is better</span></h2>
            <div className="row"><div className="scroll"><table id="caltable"><thead><tr><th>library</th><th>passes</th><th>9m voyage</th><th>9m score</th><th>1m voyage</th><th>1m score</th></tr></thead><tbody /></table><p className="note" id="calverdict" /></div><div className="chart" id="calchart" /></div>
          </section>
          <section className={cardCls(false, 'panel')}><h2>Bits per byte by kind of byte <span className="note">spelling is "inside a word"; one bar per voyage; lower is better</span></h2><div className="chart" id="splitchart" /></section>
          <section className={cardCls(false, 'panel')}>
            <h2>The Forgotten Tomes, book by book <span className="note">the best voyage at this size, the latest voyages and Qwen; click a book to read it</span></h2>
            <div className="scroll bookswrap"><table id="tomestable" className="clickable"><thead /><tbody /></table></div>
          </section>
          <h2 className="band">Art <span className="q">how its writing compares with real books: the laws of text, grammar, voice</span></h2>
          <section className={cardCls(false, 'panel')}><h2>What we measure <span className="note">"to come" is not built yet</span></h2>
            <div className="scroll"><table id="artmetrics"><thead><tr><th>metric</th><th>what it tells us</th><th>better is</th><th>state</th></tr></thead><tbody /></table></div></section>
          <section className={cardCls(false, 'panel')}><h2>Scoreboard <span className="note">the laws on the text it writes, model beside the books' own value (ref) <b className="recentnote" /></span></h2>
            <div className="scroll"><table id="artboard"><thead /><tbody /></table></div></section>
          <section className={cardCls(false, 'panel')}><h2>The laws: model against the books <span className="note">model value ÷ the books' value; closer to the dotted line at 1 is better</span></h2><div className="chart" id="lawchart" /></section>
        </div>
        <div className={`ssub${isS('shapes') ? ' active' : ''}`} data-ssub="shapes">
          <section className={cardCls(false, 'panel')}><h2>Shapes <span className="note">the parts-of-speech taxonomy at every reading (s5_policy/taxonomy.py): is the top guess the right part of speech, the right Ogden kind (thing, quality, operation, mark), the right keyed word; and what kind of word it expects against what the judge books hold</span></h2>
            <div className="chart" id="shapeschart" /><div id="shapesmass" className="shapesmass" /></section>
        </div>
        {['number', 'physics', 'life', 'return'].map((k) => (
          <div key={k} className={`ssub${isS(k) ? ' active' : ''}`} data-ssub={k}>
            <section className={cardCls(false, 'panel')}><h2 id={`subj-${k}-title`}>{k[0].toUpperCase() + k.slice(1)} <span className="note" id={`subj-${k}-about`} /></h2><div id={`subj-${k}`} className="subject"><div className={emptyCls()}>reading the tests…</div></div></section>
          </div>
        ))}
        <div className={`ssub${isS('versus') ? ' active' : ''}`} data-ssub="versus">
          <section className={cardCls(false, 'panel')}><h2>Versus <span className="note">this size's voyage against a reference model on every reading both have: the trick tests, the logic deck, the cards and copying, and the judge books' bits per byte; each put as a share of the reference's level so they rank together</span></h2>
            <div id="vspick" className="vspick" /><div id="vsbody"><div className={emptyCls()}>reading…</div></div></section>
        </div>
        <div className={`ssub${isS('logic') ? ' active' : ''}`} data-ssub="logic">
          <section className={cardCls(false, 'panel')}><h2 id="subj-logic-title">Logic <span className="note" id="subj-logic-about" /></h2><div id="subj-logic" className="subject"><div className={emptyCls()}>reading the tests…</div></div></section>
        </div>
        </details>
        )}
      </div>


    </div>
  );
}

export default withErrorBoundary(SizePage, 'SizePage');
