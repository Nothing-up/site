// The one way an island moves to another page (22 November, the snap). `location.href = ...` throws the whole page
// away: about 180 requests in dev, every island hydrated again from empty, the terminal shut. Astro's router swaps
// only the page and keeps the chrome (the trail, the palette, the terminal and the header's islands are
// `transition:persist`, layouts/Layout.astro), so a click lands as soon as the next page's HTML is in.
//
// A click with a modifier (⌘, Ctrl, Shift) or the middle button opens a new tab, as it would on a link.
// A load-time redirect of an old address (`location.replace` as a page opens) is left as it is: it runs once,
// before anyone has touched the page.

import { navigate } from 'astro:transitions/client';

type Click = { metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean; button?: number } | null | undefined;

/** Go to `href` the way a link would: in place through the router, or a new tab when the click asked for one. */
export function go(href: string, e?: Click, opts: { replace?: boolean } = {}): void {
  if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1)) {
    window.open(href, '_blank', 'noopener');
    return;
  }
  void navigate(href, { history: opts.replace ? 'replace' : 'auto' });
}
