// The keyboard of the page itself. The document never scrolls here: `.pagebody` does (lib/pageScroll.ts), and a
// browser sends Space, Page Down and the arrows to whatever holds focus. On a fresh page that is the body, which has
// nothing to scroll, so the keys did nothing until a person clicked in the page. Two listeners, installed once by the
// layout, put that right; no tab stop is added, so Tab still starts at the skip link.
import { pagePane } from './pageScroll';

const SCROLL_KEYS = new Set([' ', 'PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp']);

/** Give an element focus it does not normally take, only for as long as it holds it. */
const lendFocus = (el: HTMLElement): void => {
  if (!el.hasAttribute('tabindex')) {
    el.tabIndex = -1;
    el.addEventListener('blur', () => el.removeAttribute('tabindex'), { once: true });
  }
  el.focus({ preventScroll: true });
};

/** Safe to call more than once. */
export function installPageKeys(): void {
  const w = window as unknown as { __thorpPageKeys?: boolean };
  if (w.__thorpPageKeys) return;
  w.__thorpPageKeys = true;

  // on the window, so every control and shortcut has had the key first
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || !SCROLL_KEYS.has(e.key) || document.body.classList.contains('scroll-locked')) return;
    const pane = pagePane();
    if (!pane) return;
    const at = document.activeElement;
    if (!at || at === document.body || at === document.documentElement) {
      // the browser scrolls whatever has focus once the listeners are done: hand it the pane, and the scroll is its own
      lendFocus(pane);
    } else if ((e.key === 'PageDown' || e.key === 'PageUp') && at.closest('body > header')) {
      // from the header's links the page still turns, and focus stays on the link
      e.preventDefault();
      pane.scrollBy({ top: (e.key === 'PageDown' ? 0.875 : -0.875) * pane.clientHeight });
    }
  });

  // the skip link moves focus as well as the view, so the next Tab and the next Page Down are the page's
  document.addEventListener('click', (e) => {
    if (!(e.target instanceof Element) || !e.target.closest('a.skiplink')) return;
    const main = document.getElementById('main-content') ?? document.querySelector('main');
    if (main) lendFocus(main);
  });
}
