// The page's own scrolling ground (25 November). The header, the breadcrumb trail and the chat terminal are fixed
// chrome on every page; everything between them lives in `.pagebody`, the one element that scrolls. Code that used
// to move the window must move that pane instead, or it moves nothing. These helpers fall back to the window for a
// page rendered outside the layout (a test, a standalone island).

/** The pane the page scrolls in, if this document is wearing the site's frame. */
export const pagePane = (): HTMLElement | null => document.querySelector<HTMLElement>('.pagebody');

/** The pane's scroll position, in the same units `window.scrollY` would have given. */
export const pageScrollTop = (): number => pagePane()?.scrollTop ?? window.scrollY;

/** How an animated scroll moves: smooth, or at once for a person who has asked their system for less motion. A script's
 *  own `behavior: 'smooth'` ignores that setting (and the stylesheet's), so scripts ask here instead. */
export const scrollMotion = (): 'smooth' | 'instant' =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

/** Go back to the top of the page: `behavior` is the browser's own (smooth or instant). */
export const scrollPageToTop = (behavior: ScrollBehavior = 'auto'): void => {
  const pane = pagePane();
  if (pane) pane.scrollTo({ top: 0, behavior });
  else window.scrollTo({ top: 0, behavior });
};

/** Hold the page's scrolling pane still while a dialog or a sheet is open, and give it back on close. The body is
 *  already `overflow: hidden` (it is the frame, not the scroller), so the lock belongs on `.pagebody`; counting
 *  keeps two overlays from unlocking each other. Returns the release. */
let scrollLocks = 0;
export const lockPageScroll = (): (() => void) => {
  scrollLocks += 1;
  document.body.classList.add('scroll-locked');
  return () => {
    scrollLocks = Math.max(0, scrollLocks - 1);
    if (!scrollLocks) document.body.classList.remove('scroll-locked');
  };
};
