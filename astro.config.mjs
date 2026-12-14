// The dashboard (frontend/) is served by `pnpm dev` on :4321, which forwards /api to a running `thorp dash`.
// `thorp dash` (:8787) serves the JSON API only, no page.
// React and Tailwind are here for shadcn/ui (src/components/ui, UI.md "Components").
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import publicEdition from './integrations/public-edition.mjs';
import libraryDigest from './integrations/library-digest.mjs';
import { syncBook } from './scripts/sync-book.mjs';
import { readdirSync } from 'node:fs';

syncBook();

// The public edition (13 November, src/lib/edition.ts): `PUBLIC_EDITION=1 pnpm build` builds the public site,
// without Demiton or the settings, into frontend/dist-public, so it never overwrites the dashboard's own build.
const PUBLIC = process.env.PUBLIC_EDITION === '1';

// A branch's address (/library/ogden) is data, not a fixed route: `thorp dash` already serves the
// Library's shell for any branch in production, and this gives the dev server the same fallback.
// The static build still writes a page per default branch (pages/library/[...path].astro), and the
// island reads the address, so the shell does not need to know which key was asked for.
const libraryBranchShell = {
  name: 'library-branch-shell',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      // These are pages of their own, not branches: the wings (21 November), and since 12 December the five wings'
      // rooms (/library/english), the lab's view (/library/lab) and the sections the static build lists. Any other
      // single-segment address is a branch, and gets the lab's shell (the page /library was before 12 December).
      if (req.url && (req.method === 'GET' || req.method === 'HEAD') && /^\/library\/(?!(?:wings|lab|english|knowledge|skills|conversation|character|sources|held-out|passport|language)\/?(?:[?#]|$))[^/?#]+\/?(?:\?.*)?$/.test(req.url)) {
        req.url = '/library/lab';
      }
      next();
    });
  },
};

// The education lead list stays off the public site (27 November, the public-launch audit's fix 4): each country's
// src/data/education/<cc>.json names people, their titles and addresses for the workshop campaign. Its tab and pages are
// left out of the public edition (lib/edition.ts PRIVATE_PATTERNS), but the tab's lazy import still emitted every
// country's file as a chunk; in the public build each loads as an empty, withheld list. The index (counts only) stays.
const educationWithheld = {
  name: 'education-withheld',
  enforce: 'pre',
  load(id) {
    if (/[\\/]src[\\/]data[\\/]education[\\/](?!index\.json)[a-z]{2,3}\.json$/.test(id.split('?')[0])) {
      return JSON.stringify({ withheld: true, entities: [], counts: {}, targets: {} });
    }
    return null;
  },
};

// The public site's origin, for the canonical address, the share card and the sitemap (27 November, the launch audit's
// fix 5). The domain is S5 #31 (open): nothingup.org is the one public/_redirects names; SITE_URL overrides it (the
// Netlify play copy, a staging host). The dashboard has none: it is never indexed (Layout.astro writes noindex).
// The publisher and source plates that are drawn (9 December, the Library audit: the Sources tab asked for ~20 plates
// that do not exist, two 404s a card). The cards draw only these and fall back to a plain banner, asking nothing.
// Read when the config loads, so a new plate shows after the dev server restarts or the next build.
const ART_PLATES = (() => {
  try {
    return readdirSync(new URL('./public/art/', import.meta.url)).filter((f) => /^(publisher|source|heldout)-.+\.webp$/.test(f)).map((f) => f.slice(0, -5)).sort();
  } catch { return []; }
})();

// Dev-server 301 redirects for retired /orbitals/* and /masaq/* URLs (mirrors public/_redirects for Netlify).
const retiredOrbitalRedirects = {
  name: 'retired-orbital-redirects',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) return next();
      const [rawPath, qs] = req.url.split('?');
      const p = rawPath.replace(/\/+$/, '') || '/';
      const suffix = qs ? `?${qs}` : '';
      let target = null;
      if (p === '/orbitals') target = '/';
      else if (p === '/orbitals/sleeper-service' || p.startsWith('/orbitals/sleeper-service/')) target = p.replace(/^\/orbitals/, '');
      else if (p === '/orbitals/network' || p === '/orbitals/network/desk' || p === '/orbitals/masaq/network' || p === '/orbitals/masaq/network/desk') target = '/press/desk';
      else if (p === '/orbitals/network/writings' || p === '/orbitals/masaq/network/writings') target = '/writings';
      else if (p === '/orbitals/hub' || p.startsWith('/orbitals/hub/')) target = p.replace(/^\/orbitals\/hub/, '/open-source');
      else if (p === '/orbitals/masaq/hub' || p.startsWith('/orbitals/masaq/hub/')) target = p.replace(/^\/orbitals\/masaq\/hub/, '/open-source');
      else if (p === '/orbitals/masaq/market' || p.startsWith('/orbitals/masaq/market/')) target = p.replace(/^\/orbitals\/masaq\/market/, '/market');
      else if (p === '/orbitals/masaq/press') target = '/press/insights';
      else if (p === '/orbitals/masaq/countries' || p === '/orbitals/masaq/factions') target = '/countries/directory';
      else if (p === '/orbitals/masaq' || p.startsWith('/orbitals/masaq/')) target = p.replace(/^\/orbitals\/masaq/, '/countries');
      else if (p === '/orbitals/masaq-reach' || p.startsWith('/orbitals/masaq-reach/')) target = p.replace(/^\/orbitals\/masaq-reach/, '/countries');
      else if (p === '/masaq' || p.startsWith('/masaq/')) target = p.replace(/^\/masaq/, '/countries');
      if (target) {
        res.statusCode = 301;
        res.setHeader('Location', target + suffix);
        res.end();
        return;
      }
      next();
    });
  },
};

const SITE = PUBLIC ? (process.env.SITE_URL || 'https://nothingup.org').replace(/\/+$/, '') : undefined;

export default defineConfig({
  site: SITE,
  outDir: PUBLIC ? './dist-public' : './dist',
  build: { assets: 'assets' },
  devToolbar: { enabled: false },
  server: { port: 4321 },
  integrations: [react(), libraryDigest(), publicEdition({ enabled: PUBLIC })],
  // Legacy orbital/class redirects for the private dev build; the public edition has none.
  redirects: PUBLIC ? {} : {
    // the factory left the orbitals (16 November): the old Demiton addresses keep working
    '/orbitals/demiton': '/ends-of-invention',
    // a class's page moved under /class (22 November): /ends-of-invention/ned-kelly is now /ends-of-invention/class/ned-kelly
    '/ends-of-invention/ned-kelly': '/ends-of-invention/class/ned-kelly',
    '/orbitals/ends-of-invention': '/ends-of-invention',
    '/orbitals/demiton/discoveries': '/ends-of-invention/discoveries',
    // Sleeper Service is the museum, not an orbital (16 November)
    '/orbitals/sleeper-service': '/sleeper-service',
    // Open Source left /orbitals/hub for /open-source
    '/orbitals/masaq/hub': '/open-source',
    '/orbitals/hub': '/open-source',
    '/orbitals/masaq': '/countries',
    '/orbitals/masaq/market': '/market',
  },
  vite: {
    plugins: [retiredOrbitalRedirects, libraryBranchShell, tailwindcss(), ...(PUBLIC ? [educationWithheld] : [])],
    // one value for the server render and the islands alike ('1' or ''), read through src/lib/edition.ts
    define: { 'import.meta.env.PUBLIC_EDITION': JSON.stringify(PUBLIC ? '1' : ''), 'import.meta.env.ART_PLATES': JSON.stringify(ART_PLATES) },
    // one React for every dep (16 November: lucide-react was calling useContext on a null React, because Vite had
    // pre-bundled it against its own copy; the whole island then unmounted and the page would not load)
    resolve: { dedupe: ['react', 'react-dom'] },
    // pre-bundled at startup, so a newly imported one never re-optimises under an open tab
    // (the browser then asks for the old bundle: "504 Outdated Optimize Dep")
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'radix-ui',
                'class-variance-authority', 'clsx', 'tailwind-merge', 'lucide-react',
                // the chart modules are imported on demand (lib/echarts), so without these the first
                // chart in an open tab re-optimises the deps and the import 504s: a blank chart
                'echarts/core', 'echarts/charts', 'echarts/components', 'echarts/renderers',
                // the browser translator imports wllama on demand (lib/browserTranslator.ts); pre-bundled here so
                // the first language choice does not re-optimise the deps under an open tab (504 Outdated Optimize Dep)
                '@wllama/wllama', '@wllama/wllama/esm/wasm-from-cdn.js'],
    },
    // THORP_API points a second dev server at another API (a dash on :8788 started from a branch that has new routes)
    server: { proxy: { '/api': process.env.THORP_API || 'http://localhost:8787' } },
    build: { chunkSizeWarningLimit: 5000 },  // ECharts is split into several large modules, on purpose
  },
});
