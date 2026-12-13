// Harbours (UI.md "Harbours"), as a client island: the home page's harbour cards and one harbour's
// ships (with the ship builder on its own address). The island owns the poll and the current score
// under each card; the dense cards live in views/harbours.ts and the builder in views/shipbuilder.ts.
// The home page is the three doors in Home.tsx (12 December): the Charter, the Factory and the Library.

import { useEffect, useRef, useState } from 'react';
import { crumbCls, emptyCls } from '@/lib/ui';
import { sectionProps, publicUrl, useApi, useRoute } from '@/lib/useApi';
import SectionNav from '../SectionNav';
import { TabNav } from '../TabNav';
import { SHIPYARD_TABS } from '@/lib/shipyard';
import { DEMITON, SHIP_MODELS, candidateCardsHtml, classScoreHtml, fleetCardsHtml, harbourAbout, harbourCardsHtml, harbourKey, harbourRoute, harbourShipsHtml, harbourTitle, isOldHarbour, modelOf, type CandidateShip } from '@/scripts/views/harbours';
import { artSrc } from '@/scripts/views/helpers';
import { applyHarbourFlips, wireHarbourFlip } from '@/scripts/views/harbourflip';
import { BAND, resolveBandKey } from '@/scripts/views/bands';
import { mountShipbuilder } from '@/scripts/views/shipbuilder';
import { useLogin } from '@/lib/login';
import { PUBLIC_EDITION } from '@/lib/edition';
import Home from '../Home';
import EndsOfInventionHand from './EndsOfInventionHand';
import '@/styles/models.css';
import type { LadderData } from '@/lib/apiTypes';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { Tip } from '@/components/ui/tooltip';

/** Every address this island answers: the home page, the harbours, and their ships/builder pages. */
export const isHarboursPage = (path: string): boolean => {
  const p = path.split('?')[0].replace(/^#/, '');
  return p === '' || p === '/' || p === '/ends-of-invention' || /^\/orbitals(\/|$)/.test(p) || /^\/harbours?(\/|$)/.test(p) || p === '/ships' || p === '/classes' || p === '/sizes' || p === '/rung' || p === '/shipyard' || p.startsWith('/shipyard/') || /^\/ends-of-invention\/class\/[a-z0-9-]+\/?$/.test(p) && !!harbourRoute(p).model;
};

/** The harbour cards' first row stands clear of the chat console's bar (11 November, Justin: "the cards need
 *  to dynamically scale so they don't go past the chat"). Only the art gives way: it is laid out at its own
 *  16:9, the row's overshoot past the bar is measured, and the art is cut by that much (cropped, not
 *  squashed), never below `ART_MIN`. A window too short even for that scrolls, as before. */
const ART_MIN = 110;
function fitHarbourCards(grid: HTMLElement): void {
  if (!grid.classList.contains('harbours') || grid.classList.contains('shipyardgrid')) return;
  grid.style.removeProperty('--harbour-art');
  const cards = [...grid.querySelectorAll<HTMLElement>(':scope > .hflip, :scope > .harbourcard')];
  if (!cards.length) return;
  // the page scrolls inside its own pane (25 November): measure the row against that pane, not the window
  const pane = grid.closest<HTMLElement>('.pagebody');
  const frameTop = pane ? pane.getBoundingClientRect().top : 0;
  const scrolled = pane ? pane.scrollTop : window.scrollY;
  const top = cards[0].getBoundingClientRect().top - frameTop;
  const row = cards.filter((c) => Math.abs((c.getBoundingClientRect().top - frameTop) - top) < 2);
  const bottom = Math.max(...row.map((c) => c.getBoundingClientRect().bottom - frameTop)) + scrolled;
  const bar = document.querySelector<HTMLElement>('.consolebar')?.offsetHeight ?? 54;
  // where the row should end: the foot of the scrolling pane (the pane itself ends above the terminal's bar)
  const limit = (pane ? pane.clientHeight : window.innerHeight - bar) - 12;
  const art = row[0].querySelector<HTMLElement>('.cardart')?.getBoundingClientRect().height ?? 0;
  const over = bottom - limit;
  if (over > 0 && art) grid.style.setProperty('--harbour-art', `${Math.max(ART_MIN, Math.floor(art - over))}px`);
}

function Harbours() {
  const route = useRoute();
  const [path, setPath] = useState('/');

  useEffect(() => { setPath(route); }, [route]);
  const mine = isHarboursPage(path);
  const { harbour, sub, section, band, model } = harbourRoute(path);
  const home = !harbour;
  const shipyard = path.split('?')[0].replace(/^#/, '').startsWith('/shipyard');
  // Ends of Invention's expeditions and Liberty Machine cards are for a logged-in browser only (lib/login.ts)
  const login = useLogin();
  const loggedIn = !!login?.logged_in;
  const ladder = useApi<LadderData>('/api/ladder', 15000, mine && (!home || shipyard));
  const cardsRef = useRef<HTMLDivElement>(null);
  const builderRef = useRef<HTMLDivElement>(null);
  const scoreAsked = useRef<Record<string, number>>({});
  const candCache = useRef<CandidateShip[] | null>(null);
  const builderFor = useRef<string | null>(null);

  // on the document, not the cards' container: the island drops its markup off the harbours' addresses
  useEffect(() => wireHarbourFlip(document.documentElement), []);

  // the harbour cards stand above the chat console (11 November): refit on every resize (a zoom is one too)
  useEffect(() => {
    let frame = 0;
    const refit = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { if (cardsRef.current) fitHarbourCards(cardsRef.current); });
    };
    window.addEventListener('resize', refit);
    return () => { window.removeEventListener('resize', refit); cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    const read = (): void => setPath(location.hash && location.hash.startsWith('#/') ? location.hash.slice(1) : location.pathname);
    read();
    const onPop = (): void => read();
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => { window.removeEventListener('popstate', onPop); window.removeEventListener('hashchange', onPop); };
  }, []);

  // the model page (17 November): /shipyard/<model> lists that model's ships by size
  const modelPage = modelOf(model);
  // an old harbour address (phaleron, piraeus, zayton) forwards to its Orbital, keeping the sub-path
  useEffect(() => {
    const m = /^\/harbours?\/([^/]+)(\/[^?#]*)?/.exec(path.split('?')[0].replace(/^#/, ''));
    const asGiven = m ? decodeURIComponent(m[1]) : '';
    if (asGiven && isOldHarbour(asGiven)) {
      const rest = m && m[2] ? m[2] : '';
      history.replaceState(null, '', `/orbitals/${harbourKey(asGiven)}${rest}`);
    }
  }, [path]);

  // The factory's canonical address (16 November): /ends-of-invention, with no orbital above it. The old
  // /demiton and the orbital-prefixed addresses rewrite in place.
  useEffect(() => {
    const p = path.split('?')[0].replace(/^#/, '');
    if (/^\/(?:orbitals|harbours?)\/(?:demiton|ends-of-invention)\/?$/.test(p) || p === '/demiton' || p === '/demiton/') {
      history.replaceState(null, '', '/ends-of-invention' + location.search);
    } else if (p === '/ends-of-invention/') {
      history.replaceState(null, '', '/ends-of-invention' + location.search);
    }
  }, [path]);

  // The orbitals' addresses (12 November, Justin: "/harbours/ends-of-invention shouldn't have harbour but rather
  // orbital"). /harbours becomes /orbitals in place; the trading orbital is the Labs page, so its old
  // Masaq addresses hand over to /labs and /labs/ships, where its two views live.
  useEffect(() => {
    const p = path.split('?')[0].replace(/^#/, '');
    const masaq = /^\/(?:orbitals|harbours?)\/masaq-reach(?:\/(.*))?$/.exec(p);
    if (masaq) {
      const rest = masaq[1] ? '/' + masaq[1] : '';
      const next = rest === '/research'
        ? '/orbitals/masaq/research'
        : rest.startsWith('/ships')
          ? '/orbitals/masaq/models' + rest.replace(/^\/ships/, '')
          : /^\/(edge|robotics|mobile|on-premise|cloud|xsmall|small|medium|large)$/.test(rest)
            ? `/orbitals/masaq/models/${resolveBandKey(rest.slice(1)) || rest.slice(1)}`
            : '/orbitals/masaq';
      location.replace(next + location.search);
      return;
    }
    // the berth's old addresses land on the shipyard, which lists the fleet itself (15 November)
    if (/^\/(?:orbitals|harbours?)\/ends-of-invention\/berth\/?$/.test(p)) {
      location.replace('/shipyard' + location.search);
      return;
    }
    if (/^\/shipyard\/berth\/?$/.test(p)) {
      history.replaceState(null, '', '/shipyard' + location.search);
      return;
    }
    if (p === '/harbours' || p === '/harbours/') {
      history.replaceState(null, '', '/' + location.search);
    } else if (p.startsWith('/harbours/')) {
      history.replaceState(null, '', p.replace(/^\/harbours/, '/orbitals') + location.search);
    }
  }, [path]);
  const bandInfo = BAND(band);
  const yardPath = path.split('?')[0].replace(/^#/, '');
  const shipyardLanding = !section && (yardPath === '/shipyard' || yardPath === '/shipyard/' || yardPath === '/shipyard/berth' || yardPath === '/shipyard/berth/');
  const data = ladder.data;
  const hs = (data && data.harbours) || [];
  const h = harbour ? (harbour === DEMITON.key ? DEMITON : hs.find((x) => x.key === harbour) || null) : null;
  const hasBuilder = !!(h && h.ship_builder) && sub === 'shipbuilder' && !shipyardLanding;
  const demitonLanding = harbour === DEMITON.key && !modelPage && !shipyardLanding && !hasBuilder;

  useEffect(() => {
    if (!mine || demitonLanding || !cardsRef.current || !builderRef.current) return;
    const cards = cardsRef.current, builder = builderRef.current;
    if (!data) return;
    if (shipyardLanding || modelPage) {
      // the yard lists the fleet (15 November): every ship of ours, one card each, no berth card between
      builderFor.current = null;
      builder.hidden = true;
      builder.innerHTML = '';
      builder.dataset.built = '';
      cards.hidden = false;
      cards.className = 'rungcards';
      cards.innerHTML = fleetCardsHtml(data, modelPage?.sizes);
      return;
    }
    if (hasBuilder && h) {
      cards.hidden = true;
      builder.hidden = false;
      const key = h.key + ':' + (section || '');
      if (builderFor.current !== key) {
        builderFor.current = key;
        builder.innerHTML = '';
        void mountShipbuilder(builder, h, section || undefined);
      }
      return;
    }
    builderFor.current = null;
    builder.hidden = true;
    builder.innerHTML = '';
    builder.dataset.built = '';
    cards.hidden = false;
    cards.className = harbour ? (h && h.foreign && !band ? 'cards bandcards' : 'cards') : 'harbours';
    if (!data.rungs) {
      cards.innerHTML = `<div class="${emptyCls()}">the ships could not be read.${PUBLIC_EDITION ? '' : ' Restart <span class="mono">thorp dash</span> if it was just changed.'}</div>`;
      return;
    }
    if (!harbour) {
      // the poll rewrites the cards, so a turned card is painted back from the kept flip state
      cards.innerHTML = harbourCardsHtml(data);
      applyHarbourFlips(cards);
      fitHarbourCards(cards);
    } else if (!h) {
      cards.innerHTML = `<div class="${emptyCls()}">no harbour called ${harbour}</div>`;
    } else {
      cards.innerHTML = harbourShipsHtml(data, harbour, band, loggedIn);
      // a band also shows the models we know in it but have not read yet (the leaderboard's candidates),
      // so a pulled model is visible before its reading lands; the read ships stay first
      if (h.foreign && band) {
        const put = (cands: CandidateShip[]): void => {
          const html = candidateCardsHtml(cands, band, data.foreign || []);
          if (html) cards.insertAdjacentHTML('beforeend', html);
        };
        if (candCache.current) put(candCache.current);
        else
          fetch(publicUrl('/api/leaderboard'))
            .then((r) => r.json() as Promise<{ candidates?: Record<string, CandidateShip[]> }>)
            .then((j) => {
              candCache.current = Object.values(j.candidates || {}).flat();
              if (harbourRoute(location.pathname).band === band) put(candCache.current!);
            })
            .catch(() => {});
      }
    }
    // the current version's scores (the leaderboard's best of the size; /api/class_score), filled as they arrive
    cards.querySelectorAll<HTMLElement>('[data-cscore]').forEach((el) => {
      const preset = el.dataset.cscore!;
      const now = Date.now();
      if (scoreAsked.current[preset] && now - scoreAsked.current[preset] < 60000) return;
      scoreAsked.current[preset] = now;
      fetch('/api/class_score?preset=' + encodeURIComponent(preset))
        .then((r) => r.json())
        .then((j) => {
          const s = j;
          if (!s) { scoreAsked.current[preset] = 0; return; }
          const out = classScoreHtml(s, preset);
          const at = cards.querySelector<HTMLElement>(`[data-cscore="${CSS.escape(preset)}"]`);
          if (at) { at.innerHTML = out.html; if (out.title) at.title = out.title; }
        })
        .catch(() => { scoreAsked.current[preset] = 0; });
    });
  }, [mine, demitonLanding, data, harbour, hasBuilder, h, shipyardLanding, section, sub, loggedIn]);

  if (!mine) return null;
  const sectionName = section === 'training' ? 'Training' : section === 'fitting' ? 'Fitting Out' : section === 'charting' ? 'Charting' : null;
  const title = modelPage ? modelPage.name : sectionName || (shipyard ? 'Shipyard' : harbourTitle(data, harbour) + (bandInfo ? ` · ${bandInfo.name}` : ''));
  const about = sectionName === 'Training' ? 'the SOPing parties our models train on: the content, the fade, and the content by heart'
    : sectionName === 'Fitting Out' ? 'the embeddings, the training content and the scaffolding heads a ship is built from'
    : sectionName === 'Charting' ? 'sorting out the charts the voyage is planned on: the route, the stars, and the suits'
    : modelPage ? modelPage.about
    : shipyard ? 'every ship of our fleet, from the towing tank to the trader: the ring it is built in, the lane it sails on, and how far it has come'
    : bandInfo ? `${bandInfo.range}: the outside models in this band, read on our decks` : harbourAbout(data, harbour);
  return (
    <div {...sectionProps('sizes')} className={`section active${home ? ' homeview' : ''}`}>
      <SectionNav />
      {home || demitonLanding ? null : (
        <h1>
          {harbour ? <><a className={crumbCls('back')} href={modelPage ? (path.startsWith('/ends-of-invention/') ? '/ends-of-invention/class' : '/shipyard') : sectionName ? '/shipyard' : bandInfo ? `/orbitals/${encodeURIComponent(harbour)}` : shipyard ? '/ends-of-invention' : '/'}>{modelPage ? (path.startsWith('/ends-of-invention/') ? '← our ships' : '← shipyard') : sectionName ? '← shipyard' : bandInfo ? `← ${harbourTitle(data, harbour)}` : shipyard ? '← the yard' : '← home'}</a> </> : null}
          {harbour === DEMITON.key && !modelPage ? <img className="flag" src="/flags/demiton.svg" alt="The Factory · Drake’s arms" title="The Factory · Drake’s arms" loading="lazy" /> : null}{' '}
          {title}{' '}
          <span className="q">{about}</span>
        </h1>
      )}
      {shipyardLanding ? (
        <TabNav
          id="shipyardnav"
          ariaLabel="shipyard sections"
          items={SHIPYARD_TABS.map((t) => ({ key: t.key, label: t.label, href: t.href, title: t.title, active: t.key === 'ships' }))}
        />
      ) : null}
      {home && !shipyard ? (
        <Home />
      ) : demitonLanding ? (
        <EndsOfInventionHand ladder={data} loggedIn={loggedIn} />
      ) : (
        <>
          {shipyardLanding ? (
            <section className="shipmodels">
              <h2 className="band labgroup">
                The models <span className="q">what Nothing Up builds now, and what it built before — a card a model, its concept in the house world, opening the ships it is built at</span>
                <span className="s">· {SHIP_MODELS.length}</span>
              </h2>
              <div className="modelcards" role="group" aria-label="the models">
                {SHIP_MODELS.map((m) => (
                  <Tip key={m.key} label={m.about}><a className="modelcard bay field" href={`/shipyard/${encodeURIComponent(m.key)}`}>
                    <img className="modelart" src={artSrc(m.art)} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
                    <div className="modelbody">
                      <h3>{m.name}</h3>
                      <p>{m.blurb}</p>
                      <span className="s">the ships by size →</span>
                    </div>
                  </a></Tip>
                ))}
              </div>
            </section>
          ) : null}
          {modelPage ? (
            <div className="modelhero">
              <img className="modelheroart" src={artSrc(modelPage.art)} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
              <div className="modelherobody">
                <p className="note labnote">{modelPage.blurb}</p>
                <h2 className="band labgroup">The campaign <span className="q">how the ships of this model go to war, smallest first</span></h2>
                <ul className="modelcampaign">
                  {(modelPage.campaign || []).map((line, i) => <li key={i}>{line}</li>)}
                </ul>
              </div>
            </div>
          ) : null}
          {/* the shipyard's landing is the models (17 November): the ships live under their model's page */}
          {!shipyardLanding ? <div className="cards" id="rungcards" ref={cardsRef} /> : null}
          <div id="shipbuilder" ref={builderRef} hidden />
        </>
      )}
      {ladder.error ? <div className={emptyCls()}>the ships could not be read: {ladder.error}</div> : null}
    </div>
  );
}

export default withErrorBoundary(Harbours, 'Harbours');
