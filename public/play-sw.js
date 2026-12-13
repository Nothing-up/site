/**
 * The games offline (28 November 2026): a service worker for the games' pages only. It keeps
 *   - the game pages (/play, /play/<id>): from the network when there is one, from the cache when not;
 *   - their code (/assets/* on the built site, hashed, so never stale), art (/art/kraken, /art/rockgiant), sounds (/drake/sounds) and
 *     voices (/games/<id>/voice): from the cache first.
 * Everything else on the site goes straight to the network, untouched. On install it fetches every game page and
 * follows the code they load (and that code's own imports), plus the list of art, sounds and voices in
 * /games/offline.json (written by scripts/build-games.mjs), so one visit online is enough for every game to work
 * offline. The cache is named by the build's version (a hash of the kept files, passed as ?v= when the page registers
 * this worker), so new art, sounds or voices replace the old ones by themselves.
 */
const VERSION = `games-${new URL(self.location.href).searchParams.get('v') || 'v3'}`;

const isPage = (p) => p === '/play' || p === '/play/' || /^\/play\/[\w-]+\/?$/.test(p);
const isAsset = (p) => p.startsWith('/assets/') || p.startsWith('/_astro/') || p.startsWith('/art/kraken/') || p.startsWith('/art/rockgiant/')
  || p.startsWith('/drake/sounds/') || /^\/games\/[\w-]+\/voice\//.test(p) || p.startsWith('/games/icon-') || p === '/play.webmanifest';
const pageKey = (url) => { const u = new URL(url); return u.origin + u.pathname.replace(/\/$/, '') + '/'; };
/** A page as it can be kept: a browser will not show a kept response that came through a redirect, so copy it clean. */
const clean = async (r) => (r.redirected ? new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers }) : r);

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(precache().catch(() => {})); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function precache() {
  const cache = await caches.open(VERSION);
  const list = await (await fetch('/games/offline.json', { cache: 'no-cache' })).json();
  const seen = new Set();
  const code = [];
  // the pages, and the scripts and styles each one names
  for (const p of list.pages) {
    try {
      const r = await clean(await fetch(pageKey(new URL(p, location.origin)), { cache: 'no-cache' }));
      if (!r.ok) continue;
      const html = await r.clone().text();
      await cache.put(pageKey(new URL(p, location.origin)), r);
      for (const m of html.matchAll(/["'(](\/(?:assets|_astro)\/[\w.\-@]+\.(?:js|css|woff2?))/g)) code.push(m[1]);
    } catch { /* offline now: try again next time */ }
  }
  // the code, following its imports (bounded, in case of a surprise)
  while (code.length && seen.size < 400) {
    const path = code.shift();
    if (seen.has(path)) continue;
    seen.add(path);
    try {
      const r = await fetch(path);
      if (!r.ok) continue;
      if (path.endsWith('.js')) {
        const js = await r.clone().text();
        for (const m of js.matchAll(/["'`](\.\.?\/[\w.\-@/]+\.(?:js|css))["'`]/g)) code.push(new URL(m[1], location.origin + path).pathname);
        for (const m of js.matchAll(/["'`]\/?((?:assets|_astro)\/[\w.\-@]+\.(?:js|css))["'`]/g)) code.push('/' + m[1]);
      }
      await cache.put(path, r);
    } catch { /* skip it */ }
  }
  // the art, sounds and voices, a few at a time
  const files = list.files.filter((f) => !seen.has(f));
  for (let i = 0; i < files.length; i += 8) {
    await Promise.all(files.slice(i, i + 8).map(async (f) => {
      try { if (!(await cache.match(f))) { const r = await fetch(f); if (r.ok) await cache.put(f, r); } } catch { /* skip it */ }
    }));
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate' && isPage(url.pathname)) { e.respondWith(page(req)); return; }
  if (isAsset(url.pathname)) e.respondWith(asset(req));
});

/** A game page: fresh from the network (giving up after a few seconds), else the kept copy. */
async function page(req) {
  const cache = await caches.open(VERSION);
  const key = pageKey(req.url);
  try {
    const r = await Promise.race([fetch(req), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000))]);
    if (r.ok) { const c = await clean(r.clone()); cache.put(key, c); }
    return r;
  } catch {
    const kept = (await cache.match(key)) || (await cache.match(pageKey(location.origin + '/play')));
    return kept ? clean(kept) : Response.error();
  }
}

/** Code, art, sounds and voices: the kept copy first, else the network (and keep it). */
async function asset(req) {
  const cache = await caches.open(VERSION);
  const path = new URL(req.url).pathname;
  const hit = await cache.match(path);
  if (hit) return hit;
  try {
    const r = await fetch(req);
    // a whole file only (a ranged audio request answers 206, which cannot be kept)
    if (r.ok && r.status === 200) cache.put(path, r.clone());
    return r;
  } catch {
    return Response.error();
  }
}
