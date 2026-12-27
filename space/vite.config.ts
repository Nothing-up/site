import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const spaceRoot = fileURLToPath(new URL('.', import.meta.url));
const siteRoot = fileURLToPath(new URL('..', import.meta.url));
const outDir = fileURLToPath(new URL('../../charter-v6/exports/hf-space-ned-kelly-100m', import.meta.url));

const LOCAL_FACTORY_UI = fileURLToPath(new URL('../../nothingup-factory/packages/factory-ui', import.meta.url));
const LOCAL_WEB_CORE = fileURLToPath(new URL('../../nothingup-factory/packages/web-core', import.meta.url));
const USE_LOCAL_FACTORY = process.env.PUBLIC_EDITION !== '1' && existsSync(LOCAL_FACTORY_UI);
const USE_LOCAL_WEB_CORE = process.env.PUBLIC_EDITION !== '1' && existsSync(LOCAL_WEB_CORE);

// Reuse @vitejs/plugin-react from the pnpm store if available; Vite 8 also transforms JSX natively via Oxc.
function loadReactPlugin() {
  const candidates = [
    fileURLToPath(
      new URL(
        '../node_modules/.pnpm/@vitejs+plugin-react@6.3.1_vite@8.4.2_@types+node@26.6.12_jiti@2.7.0_yaml@2.9.1_/node_modules/@vitejs/plugin-react/dist/index.js',
        import.meta.url,
      ),
    ),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      const mod = require(candidate) as { default?: () => unknown } | (() => unknown);
      const factory = typeof mod === 'function' ? mod : mod.default;
      if (typeof factory === 'function') return [factory()];
    }
  }
  return [];
}

export default {
  root: spaceRoot,
  base: './',
  publicDir: false,
  plugins: loadReactPlugin(),
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: [
      { find: '@', replacement: `${siteRoot}/src` },
      ...(USE_LOCAL_FACTORY
        ? [
            { find: /^@nothingup\/factory-ui\/styles\.css$/, replacement: `${LOCAL_FACTORY_UI}/styles.css` },
            { find: /^@nothingup\/factory-ui\/(.+)$/, replacement: `${LOCAL_FACTORY_UI}/src/$1` },
            { find: /^@nothingup\/factory-ui$/, replacement: `${LOCAL_FACTORY_UI}/index.ts` },
          ]
        : []),
      ...(USE_LOCAL_WEB_CORE
        ? [
            { find: /^@nothingup\/web-core\/(.+)$/, replacement: `${LOCAL_WEB_CORE}/src/$1` },
            { find: /^@nothingup\/web-core$/, replacement: `${LOCAL_WEB_CORE}/index.ts` },
          ]
        : []),
    ],
  },
  worker: {
    format: 'es',
  },
  define: {
    'import.meta.env.PUBLIC_EDITION': JSON.stringify('1'),
    'import.meta.env.PUBLIC_FLAGSHIP_WEIGHTS_CDN': JSON.stringify(''),
  },
  build: {
    outDir,
    emptyOutDir: false,
    assetsDir: 'assets',
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
};
