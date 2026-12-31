// The dashboard (frontend/) is served by `pnpm dev` on :4321, which forwards /api to a running `thorp dash`.
// `thorp dash` (:8787) serves the JSON API only, no page.
// React and Tailwind are here for shadcn/ui (src/components/ui, UI.md "Components").
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import postBuild from './scripts/post-build.mjs';
import { syncBook } from './scripts/sync-book.mjs';
import { buildAllGames } from './scripts/build-games.mjs';
import { retiredRedirectPlugin } from './scripts/redirects.mjs';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { Agent as HttpsAgent } from 'node:https';
import { rootCertificates } from 'node:tls';
import { fileURLToPath } from 'node:url';

// When developing locally alongside a sibling `nothingup-factory` checkout, alias `@nothingup/factory-ui`
// and `@nothingup/web-core` directly to the local workspace so edits appear immediately on localhost:4321 without a GitHub push.
const LOCAL_FACTORY_UI = fileURLToPath(new URL('../nothingup-factory/packages/factory-ui', import.meta.url));
const LOCAL_WEB_CORE = fileURLToPath(new URL('../nothingup-factory/packages/web-core', import.meta.url));
const LOCAL_BOOK = fileURLToPath(new URL('../nothingup-book', import.meta.url));
const SITE_PKG_JSON = fileURLToPath(new URL('./package.json', import.meta.url));
const USE_LOCAL_FACTORY = process.env.CI !== 'true' && process.env.PUBLIC_EDITION !== '1' && existsSync(LOCAL_FACTORY_UI);
const USE_LOCAL_WEB_CORE = process.env.CI !== 'true' && process.env.PUBLIC_EDITION !== '1' && existsSync(LOCAL_WEB_CORE);
const USE_LOCAL_BOOK = process.env.CI !== 'true' && existsSync(`${LOCAL_BOOK}/dist/book.json`);

const SITE_FONTSOURCE_GARAMOND = fileURLToPath(new URL('./node_modules/@fontsource-variable/eb-garamond', import.meta.url));

const pinSiteDepsForLocalFactory = {
  name: 'pin-site-deps-for-local-factory',
  enforce: 'pre',
  async resolveId(source, importer, options) {
    if (!importer) return null;
    const fromFactory = existsSync(LOCAL_FACTORY_UI) && importer.startsWith(LOCAL_FACTORY_UI);
    const fromWebCore = existsSync(LOCAL_WEB_CORE) && importer.startsWith(LOCAL_WEB_CORE);
    if (!fromFactory && !fromWebCore) return null;
    if (
      source === 'react' ||
      source.startsWith('react/') ||
      source === 'react-dom' ||
      source.startsWith('react-dom/') ||
      source === '@ui-sdk/react' ||
      source.startsWith('@ui-sdk/react/') ||
      source === '@ui-sdk/core' ||
      source.startsWith('@ui-sdk/core/') ||
      source === 'class-variance-authority' ||
      source === 'clsx' ||
      source === 'tailwind-merge' ||
      source === 'echarts' ||
      source.startsWith('echarts/') ||
      source === 'lucide-react' ||
      source.startsWith('lucide-react/') ||
      source.startsWith('@fontsource-variable/') ||
      (!USE_LOCAL_WEB_CORE && (source === '@nothingup/web-core' || source.startsWith('@nothingup/web-core/')))
    ) {
      return this.resolve(source, SITE_PKG_JSON, { ...options, skipSelf: true });
    }
    return null;
  },
};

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
        } else if (/^\/leaderboard\/lab\/[^/?#]+/.test(cleanUrl)) {
          req.url = '/leaderboard/lab';
        } else if (/^\/library\/(?!(?:wings|discoveries|museum|english|knowledge|skills|conversation|character|irish|sources|held-out|passport|language)\/?(?:[?#]|$))[^/?#]+\/?(?:\?.*)?$/.test(req.url)) {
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
    return readdirSync(new URL('./public/art/', import.meta.url)).filter((f) => /^(home|compass|press|ostrom|giant|wing|library-wing|sleeper-service|discoveries-(?:chips|kind-of-claim|object-of-study))-.+\.webp$/.test(f)).map((f) => f.slice(0, -5)).sort();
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

const retiredOrbitalRedirects = retiredRedirectPlugin();

const SITE = (process.env.SITE_URL || 'https://nothingup.org').replace(/\/+$/, '');
const API_TARGET = process.env.THORP_API || 'https://thorp-dash.wittyflower-2ced4800.australiasoutheast.azurecontainerapps.io';
// Pin the HTTPS proxy agent to Node's bundled Mozilla root CAs so an inherited single-cert SSL_CERT_FILE
// (e.g. from an IDE or sandbox shell on Homebrew OpenSSL) does not break TLS verification with 502s.
const API_HTTPS_AGENT = API_TARGET.startsWith('https://')
  ? new HttpsAgent({ keepAlive: true, ca: rootCertificates })
  : undefined;

export default defineConfig({
  site: SITE,
  outDir: PUBLIC ? './dist-public' : './dist',
  build: { assets: 'assets' },
  devToolbar: { enabled: false },
  server: { port: 4321 },
  integrations: [
    react(),
    {
      name: 'nothingup-build-games',
      hooks: {
        'astro:build:start': async () => { await buildAllGames(); },
        'astro:server:start': async () => { await buildAllGames({ dev: true }); },
      },
    },
    postBuild(),
  ],
  vite: {
    plugins: [pinSiteDepsForLocalFactory, retiredOrbitalRedirects, libraryBranchShell, tailwindcss()],
    define: {
      'import.meta.env.PUBLIC_EDITION': JSON.stringify('1'),
      'import.meta.env.ART_PLATES': JSON.stringify(ART_PLATES),
      'import.meta.env.BROWSER_MODELS': JSON.stringify(BROWSER_MODELS),
      'import.meta.env.HAS_SNAPSHOTS': JSON.stringify(existsSync(new URL('./public/snapshot', import.meta.url)) ? '1' : ''),
    },
    // one React for every dep (16 November: lucide-react was calling useContext on a null React, because Vite had
    // pre-bundled it against its own copy; the whole island then unmounted and the page would not load)
    resolve: {
      dedupe: ['react', 'react-dom', '@ui-sdk/react', '@ui-sdk/core'],
      ...(USE_LOCAL_FACTORY || USE_LOCAL_WEB_CORE || USE_LOCAL_BOOK
        ? {
            alias: [
              ...(USE_LOCAL_BOOK
                ? [
                    { find: /^@nothingup\/book\/book\.json$/, replacement: `${LOCAL_BOOK}/dist/book.json` },
                    { find: /^@nothingup\/book\/book-catalogue\.json$/, replacement: `${LOCAL_BOOK}/dist/book-catalogue.json` },
                  ]
                : []),
              ...(USE_LOCAL_FACTORY
                ? [
                    { find: /^@nothingup\/factory-ui\/styles\.css$/, replacement: `${LOCAL_FACTORY_UI}/styles.css` },
                    { find: /^@nothingup\/factory-ui\/(.+)$/, replacement: `${LOCAL_FACTORY_UI}/src/$1` },
                    { find: /^@nothingup\/factory-ui$/, replacement: `${LOCAL_FACTORY_UI}/index.ts` },
                  ]
                : []),
              ...(USE_LOCAL_WEB_CORE
                ? [
                    { find: /^@fontsource-variable\/eb-garamond\/(.+)$/, replacement: `${SITE_FONTSOURCE_GARAMOND}/$1` },
                    { find: /^@nothingup\/web-core\/(tokens|ui|tool-cards|global|carving|carving-base)\.css$/, replacement: `${LOCAL_WEB_CORE}/src/styles/$1.css` },
                    { find: /^@nothingup\/web-core\/(.+)$/, replacement: `${LOCAL_WEB_CORE}/src/$1` },
                    { find: /^@nothingup\/web-core$/, replacement: `${LOCAL_WEB_CORE}/index.ts` },
                  ]
                : []),
            ],
          }
        : {}),
    },
    // pre-bundled at startup, so a newly imported one never re-optimises under an open tab
    // (the browser then asks for the old bundle: "504 Outdated Optimize Dep")
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client',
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
      ...(USE_LOCAL_FACTORY || USE_LOCAL_WEB_CORE || USE_LOCAL_BOOK ? { fs: { allow: ['..'] } } : {}),
      proxy: {
        '/api': {
          target: API_TARGET,
          changeOrigin: true,
          ...(API_HTTPS_AGENT ? { agent: API_HTTPS_AGENT } : {}),
        },
      },
    },
    build: { chunkSizeWarningLimit: 5000 },  // ECharts is split into several large modules, on purpose
  },
});
