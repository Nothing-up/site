// The ui-sdk component tests (tests/ui-sdk): jsdom, with the stubs ui-sdk's popups need. The other suites run on
// node --test (package.json); this one needs a DOM.
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@thorp/games/': fileURLToPath(new URL('./packages/games/src/', import.meta.url)),
      '@thorp/games': fileURLToPath(new URL('./packages/games/index.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    testTimeout: 30_000,
    include: ['tests/ui-sdk/**/*.test.tsx'],
    setupFiles: ['tests/ui-sdk/setup.ts'],
  },
});
