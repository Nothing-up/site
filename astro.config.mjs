// The dashboard (frontend/) is served by `pnpm dev` on :4321, which forwards /api to a running `thorp dash`.
// `thorp dash` (:8787) serves the JSON API only, no page.
// React and Tailwind are here for shadcn/ui (src/components/ui, UI.md "Components").
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import postBuild from './scripts/post-build.mjs';
import { syncBook } from './scripts/sync-book.mjs';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

syncBook();

// The public edition (13 November, src/lib/edition.ts): `PUBLIC_EDITION=1 pnpm build` builds the public site,
// without Demiton or the settings, into frontend/dist-public, so it never overwrites the dashboard's own build.
const PUBLIC = process.env.PUBLIC_EDITION === '1';

// A branch's address (/library/ogden) is data, not a fixed route: `thorp dash` already serves the
// Library's shell for any branch in production, and this gives the dev server the same fallback.
// The static build still writes a page per default branch (pages/library/[...path].astro), and the
// island reads the address, so the shell does not need to know which key was asked for.
const KNOWN_SOURCE_KEYS = (() => {
  try {
    const parsed = JSON.parse(readFileSync(new URL('./src/data/source-keys.json', import.meta.url), 'utf8'));
    return new Set(Array.isArray(parsed?.keys) ? parsed.keys : []);
  } catch { return new Set(); }
})();

const libraryBranchShell = {
  name: 'library-branch-shell',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url && (req.method === 'GET' || req.method === 'HEAD')) {
        const cleanUrl = req.url.split(/[?#]/)[0].replace(/\/+$/, '');
        // Dynamic fallback for newly added Library sources not yet listed in src/data/source-keys.json.
        const srcMatch = /^\/library\/sources\/([^/]+)$/.exec(cleanUrl);
        if (srcMatch && !KNOWN_SOURCE_KEYS.has(decodeURIComponent(srcMatch[1]))) {
          req.url = '/library/sources';
        } else if (/^\/library\/(?!(?:wings|discoveries|museum|english|knowledge|skills|conversation|character|sources|held-out|passport|language)\/?(?:[?#]|$))[^/?#]+\/?(?:\?.*)?$/.test(req.url)) {
          req.url = '/library';
        }
      }
      next();
    });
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
    return readdirSync(new URL('./public/art/', import.meta.url)).filter((f) => /^(publisher|source|heldout|lab|masaq-group)-.+\.webp$/.test(f)).map((f) => f.slice(0, -5)).sort();
  } catch { return []; }
})();

// In-browser model bundles actually present under public/models/<id>/entry.json so ChatConsole never 404s on an unbundled model.
const BROWSER_MODELS = (() => {
  try {
    const root = new URL('./public/models/', import.meta.url);
    return readdirSync(root, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(new URL(`./public/models/${d.name}/entry.json`, import.meta.url)))
      .map((d) => d.name)
      .sort();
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
      if (p === '/muse') target = '/settings/privacy';
      else if (p === '/provider-chamber') target = '/partners/compute';
      else if (p === '/orbitals') target = '/';
      else if (p === '/sleeper-service/discoveries' || p.startsWith('/sleeper-service/discoveries/')) target = p.replace(/^\/sleeper-service\/discoveries/, '/library/discoveries');
      else if (p === '/discoveries' || p.startsWith('/discoveries/')) target = p.replace(/^\/discoveries/, '/library/discoveries');
      else if (p === '/sleeper-service' || p.startsWith('/sleeper-service/')) target = p.replace(/^\/sleeper-service/, '/library/museum');
      else if (p === '/orbitals/sleeper-service' || p.startsWith('/orbitals/sleeper-service/')) target = p.replace(/^\/orbitals\/sleeper-service/, '/library/museum');
      else if (p === '/orbitals/network' || p === '/orbitals/network/desk' || p === '/orbitals/masaq/network' || p === '/orbitals/masaq/network/desk') target = '/press/desk';
      else if (p === '/library/lab') target = '/library';
      else if (p === '/writings' || p.startsWith('/writings/') || p === '/new-here/warfare' || p === '/orbitals/network/writings' || p === '/orbitals/masaq/network/writings') target = '/book';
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

const SITE = (process.env.SITE_URL || 'https://nothingup.org').replace(/\/+$/, '');

export default defineConfig({
  site: SITE,
  outDir: PUBLIC ? './dist-public' : './dist',
  build: { assets: 'assets' },
  devToolbar: { enabled: false },
  server: { port: 4321 },
  integrations: [react(), postBuild()],
  vite: {
    plugins: [retiredOrbitalRedirects, libraryBranchShell, tailwindcss()],
    define: {
      'import.meta.env.PUBLIC_EDITION': JSON.stringify('1'),
      'import.meta.env.ART_PLATES': JSON.stringify(ART_PLATES),
      'import.meta.env.BROWSER_MODELS': JSON.stringify(BROWSER_MODELS),
    },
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
    // THORP_API overrides the API target (defaults to the live Azure Container App; set THORP_API=http://localhost:8787 for a local server)
    server: {
      proxy: {
        '/api': {
          target: process.env.THORP_API || 'https://thorp-dash.wittyflower-2ced4800.australiasoutheast.azurecontainerapps.io',
          changeOrigin: true,
        },
      },
    },
    build: { chunkSizeWarningLimit: 5000 },  // ECharts is split into several large modules, on purpose
  },
});
