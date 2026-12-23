/**
 * The behaviour every tab row shares (UI.md, "Navigation": the tab standard), written once.
 *
 * A row is `[role="tablist"]` with `[role="tab"]` children, drawn by TabNav.tsx (islands), Tabs.astro (static
 * pages) or `tabRowHtml()` below (the older view scripts that build strings). Three things come from here:
 *
 *  - the keyboard, for every row on every page, installed once by the layout (`installTabKeys`);
 *  - the in-place panels of a static page (`initTabPanels`), where the tab is the address;
 *  - "a tab opens at its start" (`scrollTabStart`): the row is pinned, so a tab clicked half way down a page
 *    must bring the new panel's start up under the row instead of leaving the scroll where it was.
 */

import { scrollMotion } from './pageScroll';
import { tabCls, tabsCls } from './ui';

const TABS = '[role="tab"]:not([disabled]):not([hidden])';

/** The tabs of a row that can be reached: shown and enabled. */
const reachable = (row: Element): HTMLElement[] => Array.from(row.querySelectorAll<HTMLElement>(TABS));

/**
 * Arrow keys (Left and Right, wrapping), Home and End move between the tabs of a row; Tab leaves it (the
 * roving tabindex: only the open tab, or the focused one, is in the tab order). A button tab opens as it takes
 * focus, since its panel is already on the page; a link tab only takes focus, and Enter opens it, because
 * opening one is a page or an address change. Delegated from the document, so rows drawn later (React,
 * innerHTML) need no wiring. Safe to call more than once.
 */
export function installTabKeys(): void {
  const w = window as unknown as { __thorpTabKeys?: boolean };
  if (w.__thorpTabKeys) return;
  w.__thorpTabKeys = true;
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const t = e.target instanceof Element ? e.target.closest<HTMLElement>('[role="tab"]') : null;
    const row = t?.closest('[role="tablist"]');
    if (!t || !row) return;
    const tabs = reachable(row);
    const i = tabs.indexOf(t);
    if (i < 0) return;
    let n = -1;
    if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = tabs.length - 1;
    if (n < 0) return;
    e.preventDefault();
    const next = tabs[n];
    for (const x of tabs) x.tabIndex = x === next ? 0 : -1;
    next.focus();
    if (next.tagName !== 'BUTTON' || n === i) return;
    next.click();
    // opening a tab may redraw the row (a view script rewrites its innerHTML, an island re-renders): focus stays on the same place
    const id = row.id;
    const keep = (): void => {
      const r = row.isConnected ? row : id ? document.getElementById(id) : null;
      const now = r ? reachable(r) : [];
      if (now[n] && document.activeElement !== now[n]) now[n].focus();
    };
    keep();
    requestAnimationFrame(keep);
  });
}

/** Brings a panel's start up under a pinned row. At the top of the page nothing moves, so switching there stays
 *  a quiet exchange; scrolled down, the panel that has just changed would otherwise open mid-scroll. The page
 *  scrolls inside its own pane (`.pagebody`, 25 November), not the window, so the pane's frame is the measure. */
export function scrollTabStart(row: Element | null, panel?: Element | null): void {
  if (!row) return;
  const pane = panel ?? row.nextElementSibling;
  const scroller = row.closest<HTMLElement>('.pagebody');
  const frameTop = scroller ? scroller.getBoundingClientRect().top : 0;
  const frameBottom = scroller ? scroller.getBoundingClientRect().bottom : window.innerHeight;
  const r = row.getBoundingClientRect();
  const pin = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pin-top')) || 0;
  const go = (delta: number): void => {
    if (!delta) return;
    if (scroller) scroller.scrollTop += delta;
    else window.scrollTo({ top: window.scrollY + delta, behavior: 'instant' });
  };
  // the row has left the pane (it is not pinned): go back up to it
  if (r.bottom <= frameTop) { go(r.top - frameTop - pin - 8); return; }
  if (!pane) return;
  const under = r.bottom + 8;
  const top = pane.getBoundingClientRect().top;
  // at once, not the page's smooth scroll: a tab is a place you go to, and the panel has already changed
  if (top < under || top > frameBottom) go(top - under);
}

/** One tab of a row as an HTML string, for the view scripts that build markup. `label` is HTML (escape it first);
 *  `attr` is extra attributes, such as `data-phase="x"`. The row itself is `tabRowHtml`. */
export interface TabHtml { label: string; active: boolean; attr?: string; title?: string }
export const tabHtml = (t: TabHtml): string =>
  `<button type="button" role="tab" class="${tabCls('bg-transparent [font-family:inherit]')}" aria-selected="${t.active}" tabindex="${t.active ? 0 : -1}" data-state="${t.active ? 'active' : 'inactive'}"${t.title ? ` title="${t.title}"` : ''} ${t.attr ?? ''}>${t.label}</button>`;
/** The empty row, to be filled with `tabHtml`s: `level` is the page's own tabs or a second row under them. */
export const tabRowHtml = (id: string, level: 'tab' | 'sub' = 'tab', extra = ''): string =>
  `<div class="${tabsCls(level, extra)}" id="${id}" role="tablist" data-orientation="horizontal" data-level="${level}" data-variant="${level === 'tab' ? 'line' : 'default'}"></div>`;

/** The address a tab names: `#key`, or `#parent/key` for a second row inside a tab that is itself an address. */
export const tabHash = (key: string, parent = ''): string => `#${parent ? parent + '/' : ''}${key}`;

/** Reads the tab an address names: `#key` or `#parent/key`, matched against the keys and their old names
 *  (`aliases`). Returns null when the address names none of them. */
export function tabFromHash(hash: string, keys: readonly string[], opts: { parent?: string; aliases?: Record<string, string> } = {}): string | null {
  let h = decodeURIComponent((hash || '').replace(/^#/, ''));
  if (opts.parent) {
    if (!h.startsWith(opts.parent + '/')) return null;
    h = h.slice(opts.parent.length + 1);
  } else if (h.includes('/')) {
    h = h.split('/')[0];
  }
  if (keys.includes(h)) return h;
  const alias = opts.aliases?.[h];
  return alias && keys.includes(alias) ? alias : null;
}

/**
 * The in-place panels of a static page: tabs that switch panels without leaving the page, the tab being the
 * address. Markup: a row `[role="tablist"]`; each tab `[role="tab"]` with `aria-controls` (the panel's id),
 * `data-address` (the hash it owns: `overview` is `#overview`) and optional `data-aliases` (old hashes, space
 * separated, that still land); each panel `[role="tabpanel"]`. The module then
 *  - opens the tab the address names (or the first), and any anchor inside a panel opens its tab first;
 *  - pushes the address on a click, so Back and Forward walk the tabs;
 *  - opens the new panel at its start (`scrollTabStart`);
 *  - keeps the roving tabindex (the keyboard is `installTabKeys`).
 */
export function initTabPanels(row: HTMLElement | null): void {
  if (!row || row.dataset.tabsBound) return;
  row.dataset.tabsBound = '1';
  const tabs = Array.from(row.querySelectorAll<HTMLElement>('[role="tab"]'));
  const panelOf = (t: HTMLElement): HTMLElement | null => document.getElementById(t.getAttribute('aria-controls') || '');
  const panels = tabs.map(panelOf);
  const addr = (t: HTMLElement): string => t.dataset.address || t.id;
  const names = (t: HTMLElement): string[] => [addr(t), ...(t.dataset.aliases || '').split(/\s+/).filter(Boolean)];

  // `#training/questions` is a second row's address inside the Training tab: the first segment names this row's tab
  const tabForId = (raw: string): HTMLElement | null => {
    const id = raw.split('/')[0];
    if (!id) return tabs[0] ?? null;
    const byName = tabs.find((t) => names(t).includes(id));
    if (byName) return byName;
    const pane = document.getElementById(id)?.closest('[role="tabpanel"]');
    return tabs.find((t, i) => panels[i] === pane) ?? null;
  };

  const select = (tab: HTMLElement): void => {
    tabs.forEach((t, i) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.dataset.state = on ? 'active' : 'inactive';
      t.tabIndex = on ? 0 : -1;
      const p = panels[i];
      if (p) p.hidden = !on;
    });
  };

  // the page can be left and re-entered (the router swaps the body): listeners on the document and window end with the row
  const offs: (() => void)[] = [];
  const on = (target: Document | Window, type: string, fn: (e: Event) => void): void => {
    const h = (e: Event): void => { if (!row.isConnected) { offs.forEach((o) => o()); return; } fn(e); };
    target.addEventListener(type, h);
    offs.push(() => target.removeEventListener(type, h));
  };

  tabs.forEach((t) => t.addEventListener('click', () => {
    select(t);
    const hash = '#' + addr(t);
    if (location.hash !== hash) history.pushState(null, '', hash);
    scrollTabStart(row, panelOf(t));
  }));

  // a link into a panel opens that panel's tab first: #the-two-goals is in the tour
  on(document, 'click', (e) => {
    const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
    if (!a) return;
    const id = (a.getAttribute('href') || '').slice(1);
    const el = id ? document.getElementById(id) : null;
    const pane = el?.closest('[role="tabpanel"]');
    if (!el || !pane || !panels.includes(pane as HTMLElement)) return;
    e.preventDefault();
    select(tabs[panels.indexOf(pane as HTMLElement)]);
    history.replaceState(null, '', '#' + id);
    requestAnimationFrame(() => el.scrollIntoView({ block: 'start', behavior: scrollMotion() }));
  });

  const fromAddress = (): void => {
    const t = tabForId(location.hash.slice(1));
    if (t) select(t);
  };
  on(window, 'popstate', fromAddress);
  on(window, 'hashchange', fromAddress);

  fromAddress();
  if (!tabs.some((t) => t.dataset.state === 'active')) select(tabs[0]);
  // an address inside a panel scrolls to its place once the panel is open
  const inside = location.hash ? document.getElementById(location.hash.slice(1)) : null;
  if (inside && inside.closest('[role="tabpanel"]')) requestAnimationFrame(() => inside.scrollIntoView({ block: 'start' }));
}
