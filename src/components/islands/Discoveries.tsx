// Discoveries (UI.md "Tricks of the trade"), as a typed client island. It serves every discoveries route from one page,
// reading the route itself, as the old router did: the landing's two axes, the skills, the stars, chaining two facts, one
// trick (/library/discoveries/<trick>), the subject doors, the traits, the head kinds, the persona vectors and the chips.
// The dense renderers are in scripts/views/discoveries.ts; this file owns the shell and the route. The chart (ECharts) is
// imported lazily inside its effect: the page is server-rendered, and nothing that touches document may be imported at
// module load.
//
// Since 23 December 2026 the fleet's results are a fixed copy, data/discoveries.json: the API routes that served them
// belonged to the earlier backend, and the engine does not have them. The jobs, the quantum tests, the logic and cause
// decks and the four chains' own pages went with their data; lib/discoveryPaths.ts sends their addresses on.

import { useEffect, useMemo, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { btnCls, cardCls, checkCls, crumbCls, emptyCls, selectCls } from '@/lib/ui';
import { routePath, sectionProps, useRoute } from '@/lib/useApi';
import { esc } from '@/lib/format';
import { SLEEPER_DISCOVERIES as DB, HEAD_KINDS as MB, MASAQ_DISCOVERIES, MASAQ_SUBS, newHome, type MasaqSub } from '@/lib/discoveryPaths';
import SectionNav from '../SectionNav';
import { AxisDoors, FieldMapView } from '../FieldMap';
import PersonaVectors from '../PersonaVectors';
import Chips from '../Chips';
import { isChipTab, type ChipTab } from '@/lib/chipResearch';
import { axisBySlug, ourSection } from '@/lib/fieldMap';
import { TabNav } from '../TabNav';
import { libraryTabs } from '@/lib/libraryTabs';
import {
  cardDeckHtml,
  cardsBeyondHtml,
  chainGradesHtml,
  chainsTableHtml,
  drawStarDeviation,
  headFamilies,
  headsHtml,
  methodHtml,
  skillLadderHtml,
  starGridHtml,
  starsCardsHtml,
  traitsHtml,
  trickBands,
  trickPageHtml,
  trickRouteHtml,
  trickRowsHtml,
  type DiscData,
} from '@/scripts/views/discoveries';
import { go as goPage } from '@/lib/go';
import { Select } from '@/components/ui/select';

type Sub = 'skills' | 'chaining' | 'stars';
type DView = 'index' | 'trick' | 'traits' | 'domain' | 'masaq' | 'map' | 'landing' | 'pending' | 'personas' | 'chips';

interface Parsed {
  view: DView;
  sub: Sub;
  trick: string | null;
  domain: string | null;
  masaq?: MasaqSub;
  axis?: string; // the field map (13 November): an axis's address segment, and a category of it
  cat?: string | null;
  chipTab?: ChipTab; // the chips page's tab (13 November)
}

// Ends of Invention's stars: what our ships have lit. The census, the personas, the cards beyond the sixteen and the Qwen
// mapping moved to the Reach (12 November); their old ?tab= addresses are sent there (discoveryPaths.newHome).
type StarTab = 'heads' | 'cards';
const STAR_TABS: { key: StarTab; label: string }[] = [
  { key: 'heads', label: 'Lit by size' },
  { key: 'cards', label: 'The 16 cards' },
];
// the head kinds research has named, the census's cards beyond the sixteen, the Qwen mapping (Ends of Invention's, under head-kinds)
const MASAQ_TABS: { key: MasaqSub; label: string }[] = [
  { key: 'kinds', label: 'Head kinds' },
  { key: 'cards', label: 'Cards beyond the sixteen' },
  { key: 'unsorted', label: 'Still to be sorted' },
];
const masaqHref = (s: MasaqSub): string => (s === 'kinds' ? MB : `${MB}/${s}`);
// the cards that are not one head (or not a head at all): the split the audit has to resolve
const HEADLESS_CARDS = [
  { card: 'bridge', kind: 'latent state', why: 'the middle term at the conclusion, read as a curve over layers — not a head' },
  { card: 'counter', kind: 'probe', why: 'sentence position read linearly from the residual stream' },
  { card: 'scales', kind: 'behaviour', why: 'the logic deck’s order gain, with no single head named' },
  { card: 'nevermore', kind: 'circuit', why: 'the induction circuit — many heads, not one' },
  { card: 'mover', kind: 'circuit', why: 'the name-mover circuit — usually a pair of heads' },
  { card: 'comparator', kind: 'pair', why: 'two heads in a layer, read on their shared score' },
];
const DOMAINS: Record<string, { title: string; waypoint: string; image: string; blurb: string; links: [string, string][] }> = {
  physics: {
    title: 'Physics', waypoint: 'physics', image: '/art/fall-physics.svg',
    blurb: 'The physical world in numbers: intuition, school mechanics, college physics, graduate questions and the quantum problems beyond.',
    links: [[`${DB}/skills`, 'The whole ladder']],
  },
  maths: {
    title: 'Maths', waypoint: 'mathematics', image: '/art/fall-maths.svg',
    blurb: 'Symbols and proof: algebra, competition problems, calculus and the proofs that hold them together.',
    links: [[`${DB}/skills`, 'The whole ladder and every trick']],
  },
  reasoning: {
    title: 'Reasoning', waypoint: 'reasoning', image: '/art/fall-reasoning.svg',
    blurb: 'Putting what is known to work: deduction, word problems, learning a task from examples and planning a route through it.',
    links: [[`${DB}/tests?test=chaining`, 'Chaining two facts'], [`${DB}/skills`, 'The whole ladder']],
  },
  philosophy: {
    title: 'Philosophy', waypoint: 'discovery', image: '/art/fall-philosophy.svg',
    blurb: "The ideas the books do not yet hold: the explorer's four tests — the Origin, energy, Mendeleev's gaps and the eternal return — and the quanta beyond them.",
    links: [[`${DB}/skills`, 'The whole ladder']],
  },
};

const parse = (route: string): Parsed => {
  const bits = route.split('?')[0].split('/').filter(Boolean);
  // the head kinds, the cards beyond the sixteen and the Qwen mapping: one view with its three tabs, under Ends of Invention's
  // discoveries since 13 November (the Reach's old address is parsed the same, then forwarded by canonicalPath)
  const oldMasaq = bits[0] === 'orbitals' && bits[1] === 'masaq' && bits[2] === 'discoveries';
  const oldFactory = bits[0] === 'orbitals' && (bits[1] === 'demiton' || bits[1] === 'ends-of-invention') && bits[2] === 'discoveries';
  const factory = (bits[0] === 'demiton' || bits[0] === 'ends-of-invention') && bits[1] === 'discoveries';
  // Discoveries live under the Library (/library/discoveries); legacy /sleeper-service/discoveries still parses
  const library = bits[0] === 'library' && bits[1] === 'discoveries';
  const sleeper = bits[0] === 'sleeper-service' && bits[1] === 'discoveries';
  if (oldMasaq || ((oldFactory || factory || sleeper || library) && (bits[3] === 'head-kinds' || bits[2] === 'head-kinds'))) {
    const sub = oldMasaq ? bits[3] : oldFactory ? bits[4] : bits[3];
    const m = (MASAQ_SUBS as readonly string[]).includes(sub || '') ? (sub as MasaqSub) : 'kinds';
    return { view: 'masaq', sub: 'skills', trick: null, domain: null, masaq: m };
  }
  // Ends of Invention's discoveries read as the old /discoveries did: the same tabs, tricks, chains and doors under its base
  if (oldFactory) bits.splice(0, 3, 'discoveries');
  else if (factory || sleeper || library) bits.splice(0, 2, 'discoveries');
  const at = (i: number): string | undefined => (bits[i] ? decodeURIComponent(bits[i]) : undefined);
  // the field on two axes (13 November): /<axis>, then /<axis>/<category> (lib/fieldMap.ts)
  if (bits[0] === 'discoveries' && axisBySlug(bits[1])) {
    return { view: 'map', sub: 'skills', trick: null, domain: null, axis: bits[1], cat: at(2) || null };
  }
  // not yet read (the server's render): no view, so the landing does not flash another page first
  if (bits[0] !== 'discoveries') return { view: 'pending', sub: 'skills', trick: null, domain: null };
  const b = at(1);
  const c = at(2);
  // Ends of Invention's root is the landing, the two axis cards (13 November)
  if (!b) return { view: 'landing', sub: 'skills', trick: null, domain: null };
  // persona vectors, a page of their own beside the traits (13 November)
  if (b === 'personas') return { view: 'personas', sub: 'skills', trick: null, domain: null };
  // the chips, a page of its own with five tabs (13 November): /chips, then /chips/<tab>
  if (b === 'chips') return { view: 'chips', sub: 'skills', trick: null, domain: null, chipTab: isChipTab(c) ? c : 'kinds' };
  if (b === 'tests') return { view: 'index', sub: 'chaining', trick: null, domain: null };
  // the cards and the tells are one page now: Stars (14 November, the heads and the cards side by side)
  if (b === 'stars') return { view: 'index', sub: 'stars', trick: null, domain: null };
  if (b === 'skills') return { view: 'index', sub: 'skills', trick: null, domain: null };
  if (b === 'traits') return { view: 'traits', sub: 'skills', trick: null, domain: null };
  if (b in DOMAINS) return { view: 'domain', sub: 'skills', trick: null, domain: b };
  return { view: 'trick', sub: 'skills', trick: b, domain: null };
};

/** The page an address is drawn on: a Ends of Invention address, the Reach's, or
 *  another page entirely. A move between two of them is a page load, so the crumbs and the header follow. */
const pageOf = (p: string): 'demiton' | 'masaq' | 'elsewhere' => {
  const path = p.split('?')[0];
  if (path === MB || path.startsWith(`${MB}/`) || path === MASAQ_DISCOVERIES || path.startsWith(`${MASAQ_DISCOVERIES}/`)) return 'masaq';
  if (path === DB || path.startsWith(`${DB}/`)) return 'demiton';
  return 'elsewhere';
};

// An old address (another base, a deprecated tab, or a page retired with its data) and where it lives now.
const canonicalPath = (route: string): string | null => newHome(route);

/** The fleet's results, read once and only by the pages that show them: the landing, the axes and the chips never ask. */
const useDiscoveries = (wanted: boolean): { d: DiscData | null; failed: boolean } => {
  const [d, setD] = useState<DiscData | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!wanted || d) return;
    let live = true;
    import('@/data/discoveries.json')
      .then((m) => { if (live) setD(m.default as unknown as DiscData); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [wanted, d]);
  return { d, failed };
};

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Discoveries() {
  const mounted = useRoute();
  const [nav, setNav] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const route = nav ?? mounted;
  const parsed = parse(route);
  const { view, sub, trick: trickKey } = parsed;
  const domain = parsed.domain ? DOMAINS[parsed.domain] : null;
  // a former tab of Ends of Invention's discoveries is a page of its own now, titled by its entry on the axes (lib/fieldMap.ts)
  const section = view === 'index' ? ourSection(sub) : null;
  const masaqSub: MasaqSub = parsed.masaq || 'kinds';

  // the route the old router read: the hash first, then the path (a pasted path is answered by the server).
  // `ready` gates the data: the first render is server-consistent (the default view), so without it a landing
  // would load the results for nothing. Old addresses are rewritten to their new home on the way in.
  useEffect(() => {
    const read = (): void => {
      const p = routePath();
      // the query too: a Stars tab that moved to the Reach is named by it (?tab=census)
      const c = canonicalPath(p + (location.hash.startsWith('#/') ? '' : location.search));
      // an address whose new home is another page (the Reach, a model's page): go there, not draw it here
      if (c && pageOf(c) !== pageOf(p)) {
        window.location.replace(c);
        return;
      }
      if (c) {
        try {
          history.replaceState(null, '', c);
        } catch {
          /* a file:// page cannot replace the URL */
        }
      }
      setNav(c || p);
    };
    read();
    setReady(true);
    window.addEventListener('popstate', read);
    window.addEventListener('hashchange', read);
    return () => {
      window.removeEventListener('popstate', read);
      window.removeEventListener('hashchange', read);
    };
  }, []);

  const go = (p: string): void => {
    const target = canonicalPath(p) || p;
    // another page (Ends of Invention to the Reach, or out to a model's page): the router's, so the crumbs and header follow
    if (pageOf(target) !== pageOf(route)) {
      goPage(target);
      return;
    }
    try {
      history.pushState(null, '', target);
    } catch {
      /* a file:// page cannot push; the link still works */
    }
    setNav(target);
  };

  const { d, failed } = useDiscoveries(ready && ['index', 'trick', 'traits', 'domain', 'masaq', 'personas'].includes(view));
  // the Stars tab: the heads, the cards, and what is still to be sorted between them
  const [starsTab, setStarsTab] = useState<StarTab>(() => {
    try {
      const t = new URLSearchParams(window.location.search).get('tab');
      if (t === 'heads' || t === 'cards') return t;
    } catch { /* no window */ }
    return 'heads';
  });
  // a Stars tab is a link: /library/discoveries/stars?tab=cards
  useEffect(() => {
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const t = new URLSearchParams(search).get('tab') ?? new URLSearchParams(route.split('?')[1] || '').get('tab');
    if (t === 'heads' || t === 'cards') setStarsTab(t);
  }, [route]);
  // Back and Forward walk the tabs: the row reads the address again when it changes under it
  useEffect(() => {
    const read = (): void => {
      setStarsTab(new URLSearchParams(window.location.search).get('tab') === 'cards' ? 'cards' : 'heads');
    };
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);
  const pickStar = (k: StarTab): void => {
    setStarsTab(k);
    try {
      const u = new URL(window.location.href);
      if (k === 'heads') u.searchParams.delete('tab');
      else u.searchParams.set('tab', k);
      history.pushState(null, '', u);
    } catch { /* a file:// page cannot replace the URL */ }
  };

  const pageInfo = useMemo(() => (d && view === 'trick' ? trickPageHtml(d, trickKey) : null), [d, view, trickKey]);

  // the chain toggle: a per-viewer choice, remembered (thorp.chainref)
  const [chainRef, setChainRef] = useState(false);
  useEffect(() => {
    try {
      setChainRef(localStorage.getItem('thorp.chainref') === 'on');
    } catch {
      /* no storage */
    }
  }, []);
  const setRef = (on: boolean): void => {
    setChainRef(on);
    try {
      localStorage.setItem('thorp.chainref', on ? 'on' : 'off');
    } catch {
      /* no storage */
    }
  };

  // filters, held in the island (the old panels rebuilt their selects' options each draw)
  const [waypoint, setWaypoint] = useState('');
  useEffect(() => {
    if (view !== 'index' || sub !== 'skills') return;
    const search = typeof window !== 'undefined' ? window.location.search : '';
    setWaypoint(new URLSearchParams(search).get('waypoint') || '');
  }, [route, view, sub]);
  const [band, setBand] = useState('');
  const [family, setFamily] = useState('');

  // the chart, drawn only on the tab that shows it, after the data has arrived
  useEffect(() => {
    if (d && view === 'index' && sub === 'stars' && starsTab === 'heads') void drawStarDeviation(d.deviation);
  }, [d, view, sub, starsTab]);

  // Build only the panel the page is showing: every sub-view's HTML on every tab made the first paint of Skills wait
  // on the traits, the stars and the registry too (10 November).
  const onSkills = view === 'index' && sub === 'skills';
  const traits = useMemo(() => (d && view === 'traits' ? traitsHtml(d) : null), [d, view]);
  const stars = useMemo(() => (d && sub === 'stars' ? starsCardsHtml(d) : ''), [d, sub]);
  const grid = useMemo(() => (d && sub === 'stars' ? starGridHtml(d) : null), [d, sub]);
  // the head kinds no card names (the Reach's head kinds tab): the 21 known heads minus the starred ones
  const uncarded = useMemo(() => (d && view === 'masaq' ? (d.known_heads || []).filter((h) => !h.star) : []), [d, view]);
  const chains = useMemo(() => (d && onSkills ? chainsTableHtml(d, chainRef) : null), [d, onSkills, chainRef]);
  const route1 = useMemo(() => (d && onSkills ? trickRouteHtml(d) : ''), [d, onSkills]);
  const skillLadder = useMemo(() => (d && onSkills ? skillLadderHtml(d) : ''), [d, onSkills]);
  const domainSkills = useMemo(() => (d && domain ? d.known_tricks.filter((t) => t.waypoint === domain.waypoint) : []), [d, domain]);
  const registry = useMemo(() => (d && onSkills ? trickRowsHtml(d, waypoint, band) : null), [d, onSkills, waypoint, band]);
  // the star chart (every head kind research has named) is the Reach's now
  const heads = useMemo(() => (d && view === 'masaq' && masaqSub === 'kinds' ? headsHtml(d, family) : null), [d, view, masaqSub, family]);
  const onChaining = view === 'index' && sub === 'chaining';
  const method = useMemo(() => (d && onChaining ? methodHtml(d, 'chaining') : null), [d, onChaining]);
  const grades = useMemo(() => (d && onChaining ? chainGradesHtml(d) : ''), [d, onChaining]);
  const waiting = failed ? 'the results could not be loaded; reload the page to try again' : 'reading the results…';

  const onClick = (e: ReactMouseEvent): void => {
    const t = e.target as HTMLElement;
    const a = t.closest('a') as HTMLAnchorElement | null;
    if (a) {
      const href = a.getAttribute('href') || '';
      // the cards live in the shipyard now, so its links are this island's too: navigate in place
      // rather than reloading the page (9 November: "clicking cards doesn't open the tab")
      // (and an old /discoveries link still drawn by a renderer is sent to its new home, in place)
      if (href.startsWith('/discoveries') || pageOf(href) !== 'elsewhere') {
        e.preventDefault();
        go(href);
      }
      return;
    }
    const trickRow = t.closest('tr[data-trick]') as HTMLElement | null;
    if (trickRow) {
      e.preventDefault();
      go(`${DB}/${trickRow.dataset.trick}`);
      return;
    }
  };

  return (
    <div {...sectionProps('discoveries')} onClick={onClick}>
      <SectionNav />
      <TabNav id="librarynav" ariaLabel="Library sections" items={libraryTabs('discoveries')} />
      {d && view !== 'pending' && view !== 'landing' && view !== 'map' && view !== 'chips' ? (
        <p className="note">Readings as of {new Date(`${d.as_of}T00:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}, by size of model.</p>
      ) : null}
      {view === 'landing' ? (
        <h1>
          <a className={crumbCls('back')} href="/library">← The Library</a>{' '}
          Discoveries{' '}
          <span className="q">what our own fleet has found: the skills on the ladder, the method that judges them, and the stars our ships have lit. The head kinds research has named, and the census's cards beyond the sixteen, are under <a href={MB}>Head kinds</a></span>
        </h1>
      ) : null}
      {section ? (
        <h1>
          <a className={crumbCls('back')} href={DB}>← discoveries</a>{' '}
          {section.title}{' '}
          <span className="q">{section.about}</span>
        </h1>
      ) : null}
      {/* ============================== the tricks of the trade */}
      <div className={`dview${view === 'index' ? ' active' : ''}`} data-dview="index">
        {/* how chaining two facts is measured and judged */}
        <div className={`dsub${sub === 'chaining' ? ' active' : ''}`} data-dsub="chaining">
          <section className={cardCls(false, 'panel tfclaim')}>
            <h2>The claim</h2>
            <p className="tflead">A Nothing Up model <b>a tenth the size</b> of each 2–4B model chains two facts as well as it does. Chaining two facts is the trick: two premises, neither of which states the conclusion, put together into one that no sentence on the library states. This is how Nothing Up proves a model can do it, and how the claim is judged.</p>
          </section>

          {/* the methodology, as written in fleet.METHODS["chaining"] (rendered as written there, never rewritten here) */}
          <section className={cardCls(false, 'panel method')} id="method" hidden={!method}>
            <h2>Methodology: <span id="mname">{method?.name || ''}</span> <span className="note" id="mstatus">{method?.status || ''}</span></h2>
            <div className="k">The trick</div>
            <p className="mtrick" id="mtrick">{method?.trick || ''}</p>
            <div className="row mrow">
              <div className="mcol">
                <div className="k">Its parts <span className="s">and whether today's tests cover each</span></div>
                <div className="scroll"><table id="mparts" data-nosort><thead><tr><th>part</th><th>what it means</th><th>covered</th></tr></thead><tbody dangerouslySetInnerHTML={{ __html: method?.parts || '' }} /></table></div>
              </div>
              <div className="mcol">
                <div className="k">The gaps <span className="s">what the tests cannot yet rule out</span></div>
                <ul className="mgaps" id="mgaps" dangerouslySetInnerHTML={{ __html: method?.gaps || '' }} />
              </div>
            </div>
            <div className="k mt">The controls <span className="s">planned: the logic deck</span></div>
            <div className="scroll"><table id="mcontrols" data-nosort><thead><tr><th>control</th><th>what it does</th></tr></thead><tbody dangerouslySetInnerHTML={{ __html: method?.controls || '' }} /></table></div>
            <div className="k mt">The metric</div>
            <p className="mmetric" id="mmetric">{method?.metric || ''}</p>
            <div className="k mt">The cards it needs <span className="s">the stars that do the trick: in the deck (measured; pulsing when lit on any voyage) or planned</span></div>
            <div className="cards mcards" id="mcards" dangerouslySetInnerHTML={{ __html: method?.cards || '' }} />
          </section>

          <h2 className="tfhead">How it is measured and judged today</h2>

          <section className={cardCls(false, 'panel tfstep')}>
            <div className="tfn">1</div><div className="tfb">
              <h2>The test: matched pairs</h2>
              <p>Each chaining test is 24 pairs. A pair is a passage that ends mid-sentence, then two endings matched in length and plainness: <b className="good">the idea</b>, which follows only if the two facts in the passage are put together, and <b className="bad">a rival</b>, which reads as naturally but does not follow. The passage is split into its <b>premise</b> (the facts) and its <b>frame</b> (the closing words the ending hangs on). There are four chaining tests, one on each of the explorer's chains, 96 pairs in all; a model bets on every pair and never sees any of them in training.</p>
            </div>
          </section>

          <section className={cardCls(false, 'panel tfstep')}>
            <div className="tfn">2</div><div className="tfb">
              <h2>The measure: lift, what the premise adds</h2>
              <p>For each ending the model's surprise is read in <b>bits per byte</b> (so tokenisers of different sizes compare). Its <b>preference</b> is the rival's surprise less the idea's: positive means it bets on the idea. But an ending can win on its words alone (a commoner word, a frame that leans one way), so the same preference is read again after <b>the frame alone</b>, and taken away:</p>
              <div className="tfformula">lift = [ bpb(rival | premise + frame) − bpb(idea | premise + frame) ] − [ bpb(rival | frame) − bpb(idea | frame) ]</div>
              <p>So <b>lift is what the premise adds</b>: zero for a model that only knows which words go together, positive only when the facts before the frame move the bet toward the idea. The <b>share right</b> is the fraction of pairs whose lift is above zero.</p>
            </div>
          </section>

          <section className={cardCls(false, 'panel tfstep')}>
            <div className="tfn">3</div><div className="tfb">
              <h2>Performed: the mark and the share</h2>
              <p>A test is <b>performed</b> when, at the same reading, the mean lift is at least <b>0.1</b> <i>and</i> at least <b>two in three</b> pairs are right, so a few large lifts cannot carry a model that is guessing on the rest. The untrained model, same seed, is the <b>floor</b>; untrained and small models sit within about <b>0.03</b> of zero, which is the <b>noise</b>: nothing inside it counts as a reading.</p>
            </div>
          </section>

          <section className={cardCls(false, 'panel tfstep')}>
            <div className="tfn">4</div><div className="tfb">
              <h2>The test is graded before it is trusted</h2>
              <p>Each chaining test is the fifth rung of a chain of six (keel to explorer), and a chain is <b>graded</b> only when it gets harder at every rung across a ladder of outside models (Pythia 14m to 410m, Qwen3 0.6B to 4B): no model passes a rung while failing one below it, fewer pass each rung than the one below, and every rung is passed by someone. A test that a small model passes and a large one fails is a broken test, not a discovery. The 2–4B models the claim is judged against <b>never grade the test</b> they are scored on.</p>
              <div className="tfgrades" id="tfgrades" dangerouslySetInnerHTML={{ __html: grades }} />
            </div>
          </section>

          <section className={cardCls(false, 'panel tfstep')}>
            <div className="tfn">5</div><div className="tfb">
              <h2>The score: the chaining lift</h2>
              <p>A model's <b>chaining lift</b> is its mean lift on the four chaining tests. It is the one number this claim is judged on, outside models and Nothing Up alike, read on the same 96 pairs. Below the 50m, where a size is not yet expected to chain, its progress is its <b>climb</b>: on each chain the rungs performed from the bottom, plus the next rung's share of its mark, the mean of the four (0 to 5).</p>
            </div>
          </section>

          <section className={cardCls(false, 'panel tfstep')}>
            <div className="tfn">6</div><div className="tfb">
              <h2>The forecast: from the sizes Nothing Up can train to the size it can't</h2>
              <p>The Mac cannot train a 400M model, so the claim is a forecast. Each Nothing Up size's best voyage gives one point, chaining lift against parameters, and two curves are fitted in log parameters: a <b>straight line</b> (conservative) and a <b>bending curve</b> (probable, since chaining bends upward with size in the outside models). Each is read at a tenth of each competitor's size. A <b>bootstrap</b> (1,000 draws, resampling the pairs and the seeds) gives a 5–95% band and <b>P</b>, the share of draws at or above the competitor's chaining lift. No forecast is made until <b>three sizes</b> are above the noise: a curve through noise extrapolates nothing.</p>
            </div>
          </section>

          <section className={cardCls(false, 'panel tfstep')}>
            <div className="tfn">7</div><div className="tfb">
              <h2>The rule, pre-registered</h2>
              <p>The claim is <b>made</b> when the forecast is trusted (three sizes above the noise) and P ≥ 0.9 on the straight line for <b>every</b> competitor in the 2–4B range. It is <b>probable</b> when only the bending curve reaches 0.9. Anything less is not claimed. The rule was written down before the readings (DECISIONS.md, "Smoking Qwen, pre-registered"), so it cannot bend to them.</p>
            </div>
          </section>
        </div>

        {/* the long road: seven waypoints to quantum mechanics, and the explorer's four discovery chains on it */}
        <div className={`dsub${sub === 'skills' ? ' active' : ''}`} data-dsub="skills">
          <section className={cardCls(false, 'panel')}>
            <h2>Every skill on the ladder <span className="note">the seven steps to quantum mechanics, and the skills charted on each; open a skill for its stars, its readings and its place in the climb. ◆ marks a gate a ship must perform before it moves on</span></h2>
            <div dangerouslySetInnerHTML={{ __html: skillLadder }} />
          </section>
          <section className={cardCls(false, 'panel')}>
            <h2>The route to quantum physics <span className="note">seven waypoints, each resting on the one before; a waypoint's gate tricks (◆) are the ones a ship must perform before it moves on</span></h2>
            <div className="route" id="trickroute" dangerouslySetInnerHTML={{ __html: route1 }} />
          </section>
          <section className={cardCls(false, 'panel')}>
            <h2>The discovery chains <span className="note">the explorer's four tests (the Origin, energy, Mendeleev's gaps, the eternal return), each reached in six rungs, one per size, keel to explorer; the last row says what a model at each rung is, according to the four. Every size is scored on every rung; each cell is every size's best lift and best share of pairs right; ✓ is performed under the share rule (lift at 0.1 and two pairs in three right, at the same reading), ▲ passed below its size, ⚠ passed below its size while a bigger size fails it, so the pairs want auditing; Qwen3 0.6B for scale. Under each chain's name, its grade: graded when it gets harder at every rung across all the models read (no model passes a rung it fails below, fewer pass each rung, every rung reached)</span></h2>
            <div className="handtools"><label><input className={checkCls('')} type="checkbox" id="chainrefidx" checked={chainRef} onChange={(e) => setRef(e.target.checked)} /> show the reference ladder <span className="note">(Pythia 14m to 410m and Qwen3 0.6B to 4B, read on the same pairs)</span></label></div>
            <div className="scroll"><table id="chaintable" data-nosort><thead dangerouslySetInnerHTML={{ __html: chains?.head || '' }} /><tbody dangerouslySetInnerHTML={{ __html: chains?.body || '' }} /></table></div>
          </section>
        </div>

        {/* the stars: all the head kinds and the sixteen cards, side by side */}
        <div className={`dsub${sub === 'stars' ? ' active' : ''}`} data-dsub="stars">
          <p className="q dsubintro">What inside does it? The stars <b>our ships have lit</b>, size by size and against Qwen3 4B, and <b>the sixteen cards</b> a ship is built from. A card is a job; a star is a head that passes the job's mark, and lit shared when the best layer's two strongest heads reach it together. Every head kind attention research has named, and the cards beyond the sixteen, are under <a href={MB}>Head kinds</a>.</p>
          <TabNav
            ariaLabel="Stars"
            items={STAR_TABS.map((t) => ({
              key: t.key,
              label: t.label,
              active: starsTab === t.key,
              onClick: () => pickStar(t.key),
            }))}
          />
          {starsTab === 'cards' ? (
          <>
          <section className={cardCls(false, 'panel')}>
            <h2>The sixteen cards, card by card <span className="note">each card: its suit, its mark (what counts as lit), whether teaching it keeps (keeper, decayer, or never tested), and the best reading any Nothing Up ship has reached against Qwen3 4B's own. Three of the sixteen are not shown, because our readings on them are unconfirmed</span></h2>
            <div className="scroll"><table id="discCards" className="selbooks"><thead><tr><th>card</th><th>suit</th><th>mark</th><th>keeps</th><th>best Nothing Up</th><th>Qwen 4B</th></tr></thead><tbody dangerouslySetInnerHTML={{ __html: d ? cardDeckHtml(d) : '<tr><td colspan="6" class="s">reading the deck…</td></tr>' }} /></table></div>
          </section>
          <p className="note">The behavioural clusters of Qwen3 4B's census, the cards beyond these sixteen, are under <a href={`${MB}/cards`}>Head kinds</a>.</p>
          </>
          ) : (
          <>
          <section className={cardCls(false, 'panel')}>
            <h2>Lit by size <span className="note">every star Nothing Up measures, by size of ship: a cell is the size's best reading against the star's mark, green where a voyage has lit it (the first step on hover), shaded by how close it came where none has; the card judge's verdict beside each</span></h2>
            <div className="scroll"><table id="starclassgrid" data-nosort><thead dangerouslySetInnerHTML={{ __html: grid?.head || '' }} /><tbody dangerouslySetInnerHTML={{ __html: grid?.body || '' }} /></table></div>
          </section>
          <section className={cardCls(false, 'panel')}>
            <h2>300k against Qwen3 4B <span className="note">the chart as a deviation: each point's reading in our smallest ship less the same reading in a model that chains, divided by the card's own mark. Right of zero is a point we hold better than a 4B; left is a point it holds and we do not. The tier on each row says whether the card is a keeper, a decayer, or one no voyage has ever tested</span></h2>
            <div className="chart" id="stardev" />
          </section>
          <div className="cards" id="starcards" dangerouslySetInnerHTML={{ __html: stars }} />
          <p className="note">Every kind of head attention research has named, with its state in our fleet, is the <a href={MB}>star chart under Head kinds</a>; Qwen3 4B's <a href={`${DB}/personas`}>persona vectors</a> have a page of their own.</p>
          </>
          )}
        </div>

        {/* every trick known, measured or not — the registry, folded into Skills (10 November) */}
        <div className={`dsub${sub === 'skills' ? ' active' : ''}`} data-dsub="skills-registry">
          <section className={cardCls(false, 'panel')}>
            <h2>Every trick, measured or not <span className="note">the registry, under the ladder: a trick is what a model can do, judged from outside by its bets; open one for the stars that do it and Nothing Up's progress, size by size. "The field shows it at" is the size band (one order of magnitude, in parameters) where the trick is documented in standard models, not a proven smallest size; hover a band for the detail. "Nothing Up's goal size" is the size expected to reach it, about an order of magnitude smaller than the field where the depth it needs allows; ◆ marks a gate, performed before a ship moves on to the next waypoint</span></h2>
            <div className="handtools" data-filters>
              <label className="note" htmlFor="trickfamily">waypoint</label>
              <Select className={selectCls('')} id="trickfamily" value={waypoint} onChange={(e) => setWaypoint(e.target.value)}>
                <option value="">all</option>
                {(d?.waypoints || []).map((w) => <option key={w.key} value={w.key}>{w.name}</option>)}
              </Select>
              <label className="note" htmlFor="trickband">the field shows it at</label>
              <Select className={selectCls('')} id="trickband" data-remember value={band} onChange={(e) => setBand(e.target.value)}>
                <option value="">any size</option>
                {(d ? trickBands(d) : []).map((b) => <option key={b.rank} value={String(b.rank)}>{b.label}</option>)}
              </Select>
              <span className="note" id="trickcount">{registry?.count || ''}</span>
            </div>
            <div className="scroll"><table id="tricktable" className="clickable"><thead><tr><th>waypoint</th><th>trick</th><th>what it does</th><th>the field shows it at</th><th>how sure</th><th>stars needed</th><th>Nothing Up so far</th><th>Nothing Up's goal size</th></tr></thead><tbody dangerouslySetInnerHTML={{ __html: registry?.body || '' }} /></table></div>
            <p className="note mt">Also: <a href={MB}>every kind of head (the star chart, under Head kinds)</a> · <a href={`${DB}/traits`}>traits</a></p>
          </section>
        </div>
      </div>

      {/* ============================== one trick */}
      <div className={`dview${view === 'trick' ? ' active' : ''}`} data-dview="trick">
        <h1><a className={crumbCls('back')} href={DB}>← discoveries</a> <span id="tricktitle">{pageInfo?.title || waiting}</span> <span id="trickstate" dangerouslySetInnerHTML={{ __html: pageInfo?.state || '' }} /> <span className="q" id="trickdoes">{pageInfo?.does || ''}</span></h1>
        <section className={cardCls(false, 'panel')}><div className="rungover" id="trickover" dangerouslySetInnerHTML={{ __html: pageInfo ? (pageInfo.over || '<div class="s">no detail is written for this trick yet</div>') : '' }} /></section>
        <section className={cardCls(false, 'panel')}>
          <h2>The stars needed to learn it <span className="note">the mechanisms inside thought to do this trick, each with where it is expected and its state in Nothing Up</span></h2>
          <div className="scroll"><table id="trickstars"><thead><tr><th>kind of head</th><th>what it does</th><th>rests on</th><th>expected from</th><th>first lit in</th><th>in Nothing Up</th></tr></thead><tbody dangerouslySetInnerHTML={{ __html: pageInfo?.stars || '' }} /></table></div>
        </section>
        <section className={cardCls(false, 'panel')}>
          <h2>How Nothing Up is tracking, size by size <span className="note">each size of ship, how many of its voyages have been measured on this trick and how many performed it; the target is a tenth of the field's size</span></h2>
          <div className="scroll"><table id="tricktrack"><thead><tr><th>size</th><th>parameters</th><th>against the field</th><th>voyages measured</th><th>performed</th><th>best</th><th>first performed</th></tr></thead><tbody dangerouslySetInnerHTML={{ __html: pageInfo?.track || '' }} /></table></div>
        </section>
      </div>

      {/* ============================== the traits */}
      <div className={`dview${view === 'traits' ? ' active' : ''}`} data-dview="traits">
        <h1><a className={crumbCls('back')} href={DB}>← discoveries</a> Traits <span className="q">can a ship's hidden state tell fiction, verse, first person or a language family apart on books it has never read; found at the threshold, learned when it also clears the floors</span></h1>
        <section className={cardCls(false, 'panel')}><div className="scroll"><table id="traittable"><thead dangerouslySetInnerHTML={{ __html: traits?.head || '' }} /><tbody dangerouslySetInnerHTML={{ __html: traits?.body || '' }} /></table></div></section>
      </div>

      {domain && (
        <div className={`dview${view === 'domain' ? ' active' : ''}`} data-dview="domain">
          <h1><a className={crumbCls('back')} href={DB}>← discoveries</a> {domain.title}</h1>
          <section className={cardCls(false, 'panel')}>
            <div className="domainhero">
              <img src={domain.image} alt="" />
              <div><div className="k">A door into the discoveries</div><h2>{domain.title}</h2><p>{domain.blurb}</p></div>
            </div>
          </section>
          <section className={cardCls(false, 'panel')}>
            <h2>The skills in this door <span className="note">every skill charted on the {domain.title.toLowerCase()} step of the ladder; open one for its stars, its readings and its place in the climb</span></h2>
            {domainSkills.length ? <div className="domainskills">{domainSkills.map((t) => (
              <a className={`skill${t.fleet ? ' measured' : ''}`} href={`${DB}/${esc(t.key)}`} key={t.key}>
                <b>{t.gate ? '◆ ' : ''}{t.name}</b><span>{t.does}</span>
                <em>{t.fleet ? 'measured by Nothing Up' : 'not measured yet'}{t.target_class ? ` · goal ${t.target_class}` : ''}{t.taught ? ' · taught' : ''}</em>
              </a>
            ))}</div> : <div className={emptyCls()}>{waiting}</div>}
          </section>
          <section className={cardCls(false, 'panel')}>
            <h2>Where to go next</h2>
            <div className="handtools">{domain.links.map(([href, label]) => <a className={btnCls('outline', '')} href={href} key={href}>{label}</a>)}</div>
          </section>
        </div>
      )}

      {/* ============================== persona vectors: each model's trait directions (13 November) */}
      <div className={`dview${view === 'personas' ? ' active' : ''}`} data-dview="personas">
        {view === 'personas' ? <PersonaVectors data={d?.personas ?? null} waiting={waiting} /> : null}
      </div>

      {/* ============================== the chips: what the research says about training hardware (13 November) */}
      <div className={`dview${view === 'chips' ? ' active' : ''}`} data-dview="chips">
        {view === 'chips' ? <Chips tab={parsed.chipTab || 'kinds'} /> : null}
      </div>

      {/* ============================== the landing: the two axis cards and the chips card (13 November) */}
      <div className={`dview${view === 'landing' ? ' active' : ''}`} data-dview="landing">
        {view === 'landing' ? <AxisDoors /> : null}
      </div>

      {/* ============================== the field on two axes: an axis's categories, or one category's discoveries */}
      <div className={`dview${view === 'map' ? ' active' : ''}`} data-dview="map">
        {view === 'map' && parsed.axis ? <FieldMapView slug={parsed.axis} cat={parsed.cat || null} /> : null}
      </div>

      {/* ============================== Masaq' Reach's discoveries: the head kinds research has named, the cards beyond
          the sixteen, and the Qwen 4B mapping (12 November: moved out of Ends of Invention's Stars tab) */}
      <div className={`dview${view === 'masaq' ? ' active' : ''}`} data-dview="masaq">
        <h1>
          <a className={crumbCls('back')} href={DB}>← Discoveries</a>{' '}
          Head kinds{' '}
          <span className="q">what is known of the field beyond our own ships: every kind of attention head the papers have named, the census's clusters beyond our sixteen cards, and the Qwen 4B mapping still to be sorted. What our own ships have found is in <a href={DB}>Discoveries</a></span>
        </h1>
        <TabNav
          id="masaqdiscnav"
          ariaLabel="head kinds"
          items={MASAQ_TABS.map((t) => ({ key: t.key, label: t.label, href: masaqHref(t.key), active: view === 'masaq' && masaqSub === t.key }))}
        />
        {masaqSub === 'kinds' ? (
          <>
            <section className={cardCls(false, 'panel')}>
              <h2>The star chart <span className="note">every kind of attention head described so far. Those Nothing Up measures carry their state from the ledger; the rest are charted but not yet measured, each with how Nothing Up could measure it. "Rests on" is the dependency its source reports; a blank means none reported. "Expected from" is the smallest size predicted to reach it (the floor is depth: one hop per layer), set beside the smallest size where a voyage has lit it</span></h2>
              <div className="handtools" data-filters>
                <label className="note" htmlFor="headfamily">family</label>
                <Select className={selectCls('')} id="headfamily" data-remember value={family} onChange={(e) => setFamily(e.target.value)}>
                  <option value="">all</option>
                  {(d ? headFamilies(d) : []).map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                </Select>
                <span className="note" id="headcount">{heads?.count || ''}</span>
              </div>
              <div className="scroll"><table id="headtable"><thead><tr><th>kind of head</th><th>family</th><th>what it does</th><th>rests on</th><th>expected from</th><th>first lit in</th><th>in Nothing Up</th><th>first described</th><th>seen in</th></tr></thead><tbody dangerouslySetInnerHTML={{ __html: heads?.body || '' }} /></table></div>
            </section>
            <section className={cardCls(false, 'panel')}>
              <h2>Head kinds with no card <span className="note">{uncarded.length} of {(d?.known_heads || []).length} known head kinds: charted, but no card names them</span></h2>
              <div className="scroll">
                <table id="uncarded" className="selbooks">
                  <thead><tr><th>kind of head</th><th>family</th><th>what it does</th><th>expected from</th></tr></thead>
                  <tbody>
                    {uncarded.map((h) => (
                      <tr key={h.name}>
                        <td><b>{h.name}</b></td>
                        <td>{h.family}</td>
                        <td className="s">{h.does}</td>
                        <td>{h.expected_from || '—'}</td>
                      </tr>
                    ))}
                    {!uncarded.length ? <tr><td colSpan={4} className="s">every charted head names a card</td></tr> : null}
                  </tbody>
                </table>
              </div>
            </section>
            <section className={cardCls(false, 'panel')}>
              <h2>Cards with no single head <span className="note">the card is a job; these are read by a pair, a circuit, a probe or a state</span></h2>
              <div className="scroll">
                <table id="headless" className="selbooks">
                  <thead><tr><th>card</th><th>what reads it</th><th>why it is not one head</th></tr></thead>
                  <tbody>
                    {HEADLESS_CARDS.map((c) => (
                      <tr key={c.card}><td><b>{c.card}</b></td><td>{c.kind}</td><td className="s">{c.why}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <p className="note">Qwen3 4B's <a href={`${DB}/personas`}>persona vectors</a> have a page of their own.</p>
          </>
        ) : masaqSub === 'cards' ? (
          <>
            <p className="q dsubintro">The behavioural clusters of Qwen3 4B's head census: a cluster no card names is a candidate for one of the ten kinds with no star metric. The sixteen themselves, with our ships' best readings, are <a href={`${DB}/stars?tab=cards`}>the Factory's cards</a>.</p>
            {/* the renderer draws its own panel */}
            <div dangerouslySetInnerHTML={{ __html: d ? cardsBeyondHtml(d.census) : `<div class="s">${waiting}</div>` }} />
          </>
        ) : (
          <section className={cardCls(false, 'panel')}>
            <h2>Qwen 4B: still to be sorted <span className="note">the audit that fills the per-head and per-card columns</span></h2>
            <p className="note">The sixteen cards already have Qwen readings (<a href={`${DB}/stars?tab=cards`}>the Factory's cards</a>), and its 1,152 heads are censused (<a href={`${MB}/cards`}>the clusters</a>). The twenty-one head kinds do not yet have per-kind Qwen readings. When the cause and card audit lands, this tab becomes the mapping: per head kind in Qwen, per card in Qwen, and the rows that still have no home.</p>
          </section>
        )}
      </div>

    </div>
  );
}

export default withErrorBoundary(Discoveries, 'Discoveries');
