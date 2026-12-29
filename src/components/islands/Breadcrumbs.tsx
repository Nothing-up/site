// The breadcrumb trail in the header, on every page (12 November, Justin: "can we have breadcrumbs
// throughout the UI for ease of navigation"; 25 November: "breadcrumbs should be in the header"). It is the
// header's last row, under the wordmark and the ways in. The trail is lib/crumbs.ts's; this island only draws
// it, first from the server's address (no flash on load) and then from the live one, because an island may
// push a new address without a page load (the layout's script announces it as `thorp:navigate`).
//
// A crumb with a menu (Ends of Invention, Masaq' Reach) opens a dropdown of quick ways on when chosen (12 November,
// Justin: "if i select masaq reach then a dropdown should appear with quick options to navigate, same thing
// for demiton's orbital"). The crumb's own page is the menu's first item, so nothing is lost by the crumb
// no longer being a plain link. It closes on Escape, a click outside, or the move a choice makes.
//
// Which menu is open is the crumb's place in the trail, not its href (16 November): the Culture crumb and the
// Masaq' Reach crumb both point at /orbitals/masaq, so an href-keyed menu opened both, stacked on each other.

import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { crumbsFor, pageTitleFor, type Crumb } from '@/lib/crumbs';
import { navPath } from '@/lib/nav';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

const livePath = (): string =>
  location.hash && location.hash.startsWith('#/') ? location.hash.slice(1) : location.pathname + location.search;

function normalizeSearch(raw: string): string {
  if (!raw) return '';
  const params = new URLSearchParams(raw.startsWith('?') ? raw.slice(1) : raw);
  const entries = [...params.entries()].sort(([ak, av], [bk, bv]) => ak.localeCompare(bk) || av.localeCompare(bv));
  return entries.length ? `?${new URLSearchParams(entries).toString()}` : '';
}

function splitHref(href: string): { path: string; search: string; hash: string } {
  const hashAt = href.indexOf('#');
  const hash = hashAt >= 0 ? href.slice(hashAt) : '';
  const beforeHash = hashAt >= 0 ? href.slice(0, hashAt) : href;
  const qAt = beforeHash.indexOf('?');
  const rawPath = qAt >= 0 ? beforeHash.slice(0, qAt) : beforeHash;
  const rawSearch = qAt >= 0 ? beforeHash.slice(qAt) : '';
  return { path: navPath(rawPath), search: normalizeSearch(rawSearch), hash };
}

/** True when a breadcrumb dropdown item points to the exact active path + query.
 *  Query-filtered links compare normalized search params; plain links only match when no query is active. */
export function isMenuItemHere(menuHref: string, currentPathAndSearch: string): boolean {
  const target = splitHref(menuHref);
  const cur = splitHref(currentPathAndSearch);
  if (target.path !== cur.path) return false;
  if (target.search) return target.search === cur.search;
  if (target.hash) return cur.search === '' && cur.hash === target.hash;
  return cur.search === '';
}

function MenuCrumb({ c, current, path, open, setOpen }: {
  c: Crumb; current: boolean; path: string; open: boolean; setOpen: (o: boolean) => void;
}) {
  const box = useRef<HTMLLIElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: Event): void => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onTrailScroll = (): void => setOpen(false);
    const ol = box.current?.closest('ol');
    document.addEventListener('mousedown', away);
    document.addEventListener('focusin', away);
    ol?.addEventListener('scroll', onTrailScroll, { passive: true });
    // the first item takes the focus, so the keyboard can walk the menu at once
    menu.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('focusin', away);
      ol?.removeEventListener('scroll', onTrailScroll);
    };
  }, [open, setOpen]);

  // Anchor the dropdown to the viewport (fixed) so it never clips inside a horizontally scrollable mobile
  // trail or overflows past the right edge of the viewport on deep trails.
  useLayoutEffect(() => {
    if (!open) return;
    const place = (): void => {
      const btn = button.current;
      const el = menu.current;
      if (!btn || !el) return;
      const margin = 16;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const b = btn.getBoundingClientRect();
      const top = Math.round(b.bottom + 6);
      el.style.top = `${top}px`;
      el.style.maxHeight = `${Math.max(180, Math.min(520, vh - top - margin))}px`;
      const width = el.getBoundingClientRect().width;
      const left = Math.max(margin, Math.min(Math.round(b.left - 6), Math.round(vw - margin - width)));
      el.style.left = `${left}px`;
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open]);

  const keys = (e: ReactKeyboardEvent<HTMLElement>): void => {
    const items = [...(menu.current?.querySelectorAll<HTMLAnchorElement>('a') || [])];
    const at = items.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      button.current?.focus();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (!items.length) return;
      const next = e.key === 'ArrowDown' ? (at + 1) % items.length : (at - 1 + items.length) % items.length;
      items[next]?.focus();
    } else if (open && (e.key === 'Home' || e.key === 'End') && items.length) {
      e.preventDefault();
      items[e.key === 'Home' ? 0 : items.length - 1]?.focus();
    }
  };

  return (
    <li
      ref={box}
      className="trailhas"
      onKeyDown={keys}
    >
      <button
        ref={button}
        type="button"
        className="trailbtn"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-current={current ? 'page' : undefined}
        onClick={() => setOpen(!open)}
      >
        {c.icon ? <img className="trailmark" src={c.icon} alt="" width={14} height={14} decoding="async" /> : null}
        {c.label}
        <svg viewBox="0 0 10 6" width="9" height="6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
      </button>
      {open ? (
        <div ref={menu} id={menuId} className="trailmenu" role="region" aria-label={`${c.label}: quick ways on`}>
          {(c.menu || []).map((m, i) => {
            const isHere = isMenuItemHere(m.href, path);
            return (
              <Fragment key={m.href + i}>
                {m.group ? <div className="trailgroup" role="presentation">{m.group}</div> : null}
                <a
                  href={m.href}
                  // Keep other-page links mounted mid-click so Astro's router completes the move; close immediately
                  // only when clicking the already-active page (which does not trigger a navigation event).
                  onClick={isHere ? (e) => { e.preventDefault(); setOpen(false); button.current?.focus(); } : undefined}
                  aria-current={isHere && !current ? 'page' : undefined}
                  data-here={isHere ? 'true' : undefined}
                >
                  <span>{m.icon ? <img className="trailmark" src={m.icon} alt="" width={14} height={14} decoding="async" /> : null}{m.label}</span>
                  {m.note ? <span className="s">{m.note}</span> : null}
                </a>
              </Fragment>
            );
          })}
        </div>
      ) : null}
    </li>
  );
}

function Breadcrumbs({ initialPath = '/' }: { initialPath?: string }) {
  const [path, setPath] = useState(initialPath);
  // the trail's own order, not the crumb's href: two crumbs may share an address and each has its own menu
  const [open, setOpen] = useState<number | null>(null);
  // Track the last path whose <title> came from SSR / Astro View Transitions, so custom <Layout title="...">
  // is never overwritten on hydration or full page loads; only in-page SPA navigations derive a new title.
  const serverPath = useRef(navPath(initialPath));
  const spaNavRef = useRef(false);

  // Sync SSR / Astro View Transition initialPath updates without clobbering custom <Layout title="...">.
  useEffect(() => {
    const clean = navPath(initialPath);
    serverPath.current = clean;
    setPath(initialPath);
  }, [initialPath]);

  useEffect(() => {
    const clean = navPath(path);
    if (!spaNavRef.current || clean === serverPath.current) return;
    spaNavRef.current = false;
    serverPath.current = clean;
    const nextTitle = pageTitleFor(path);
    if (document.title !== nextTitle) document.title = nextTitle;
  }, [path]);

  // The trail is the header's own last row now (25 November, Justin: "breadcrumbs should be in the header"),
  // and the header is fixed chrome above the page's scrolling pane (`.pagebody`). Its measured height already
  // includes the trail, so it is what the homepage's cards and the leaderboard's hand are sized against; a
  // page's own tabs pin at the very top of the pane, so --pin-top is zero.
  useEffect(() => {
    const header = document.querySelector('body > header');
    if (!header) return;
    const root = document.documentElement.style;
    const set = (): void => {
      const h = header.getBoundingClientRect().height;
      root.setProperty('--header-h', `${h}px`);
      root.setProperty('--pin-top', window.innerWidth > 760 ? '0px' : `${(header as HTMLElement).offsetHeight}px`);
    };
    set();
    const ro = new ResizeObserver(set);
    ro.observe(header);
    window.addEventListener('resize', set);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', set);
    };
  }, [path]);
  useEffect(() => {
    const onPageLoad = (): void => {
      const next = livePath();
      spaNavRef.current = false;
      serverPath.current = navPath(next);
      setPath(next);
      setOpen(null);
    };
    const onSpaNavigate = (): void => {
      spaNavRef.current = true;
      setPath(livePath());
      setOpen(null); // a move closes any menu
    };
    const read = (): void => {
      spaNavRef.current = false;
      setPath(livePath());
      setOpen(null); // a move closes any menu
    };
    onPageLoad();
    window.addEventListener('thorp:navigate', onSpaNavigate);
    window.addEventListener('popstate', read);
    window.addEventListener('hashchange', read);
    document.addEventListener('astro:page-load', onPageLoad);
    return () => {
      window.removeEventListener('thorp:navigate', onSpaNavigate);
      window.removeEventListener('popstate', read);
      window.removeEventListener('hashchange', read);
      document.removeEventListener('astro:page-load', onPageLoad);
    };
  }, []);

  const trail = crumbsFor(path);
  // one crumb is the page itself and says nothing the header does not: no trail, unless that crumb has
  // somewhere to switch to (the Orbitals page's own crumb, its orbitals menu)
  if (trail.length < 2 && !trail[0]?.menu?.length) return null;
  return (
    <nav className="trail" aria-label="Breadcrumb">
      <ol>
        {trail.map((c, i) => {
          const last = i === trail.length - 1;
          if (c.menu?.length) {
            return (
              <MenuCrumb
                key={c.href + i}
                c={c}
                current={last}
                path={path}
                open={open === i}
                setOpen={(o) => setOpen(o ? i : null)}
              />
            );
          }
          return (
            <li key={c.href + i}>
              {last
                ? <span aria-current="page">{c.icon ? <img className="trailmark" src={c.icon} alt="" width={14} height={14} decoding="async" /> : null}{c.label}</span>
                : <a href={c.href}>{c.icon ? <img className="trailmark" src={c.icon} alt="" width={14} height={14} decoding="async" /> : null}{c.label}</a>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default withErrorBoundary(Breadcrumbs, 'Breadcrumbs');
