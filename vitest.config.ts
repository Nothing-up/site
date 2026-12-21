// The ui-sdk component tests (tests/ui-sdk): jsdom, with the stubs ui-sdk's popups need. The other suites run on
// node --test (package.json); this one needs a DOM.
import { defineConfig } from 'vitest/config';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const LOCAL_FACTORY_UI = fileURLToPath(new URL('../nothingup-factory/packages/factory-ui', import.meta.url));
const LOCAL_WEB_CORE = fileURLToPath(new URL('../nothingup-factory/packages/web-core', import.meta.url));
const USE_LOCAL_FACTORY = process.env.CI !== 'true' && process.env.PUBLIC_EDITION !== '1' && existsSync(LOCAL_FACTORY_UI);
const USE_LOCAL_WEB_CORE = process.env.CI !== 'true' && process.env.PUBLIC_EDITION !== '1' && existsSync(LOCAL_WEB_CORE);

export default defineConfig({
  resolve: {
    dedupe: ['react', 'react-dom', '@ui-sdk/react'],
    alias: [
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
      ...(USE_LOCAL_FACTORY
        ? [
            { find: /^@nothingup\/factory-ui\/styles\.css$/, replacement: `${LOCAL_FACTORY_UI}/styles.css` },
            { find: /^@nothingup\/factory-ui\/(.+)$/, replacement: `${LOCAL_FACTORY_UI}/src/$1` },
            { find: /^@nothingup\/factory-ui$/, replacement: `${LOCAL_FACTORY_UI}/index.ts` },
          ]
        : []),
      ...(USE_LOCAL_WEB_CORE
        ? [
            { find: /^@nothingup\/web-core\/(tokens|ui|tool-cards|global|carving|carving-base)\.css$/, replacement: `${LOCAL_WEB_CORE}/src/styles/$1.css` },
            { find: /^@nothingup\/web-core\/(.+)$/, replacement: `${LOCAL_WEB_CORE}/src/$1` },
            { find: /^@nothingup\/web-core$/, replacement: `${LOCAL_WEB_CORE}/index.ts` },
          ]
        : []),
    ],
  },
  test: {
    environment: 'jsdom',
    testTimeout: 30_000,
    include: ['tests/ui-sdk/**/*.test.tsx'],
    setupFiles: ['tests/ui-sdk/setup.ts'],
  },
});
