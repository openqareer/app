/// <reference types="vitest" />
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { e2eNoApi } from './scripts/vite/e2eNoApi.ts';
import { logicalVarToPhysical } from './scripts/vite/logicalVarToPhysical.ts';
import { parityPrepEngine } from './scripts/vite/parityPrepEngine.ts';
import { enterQueue, isCli } from './scripts/lib/machine-queue.mjs';

// B915: прямой `vite build` встаёт в ту же очередь, что и npm run build.
if (isCli('vite') && process.argv.includes('build')) enterQueue('heavy');

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '1.0.0'),
    __APP_COMMIT__: JSON.stringify(process.env.OPENQAREER_COMMIT_SHA ?? ''),
    __APP_BUILD_DATE__: JSON.stringify(
      process.env.OPENQAREER_BUILD_DATE ?? new Date().toISOString(),
    ),
  },
  plugins: [
    react(),
    e2eNoApi(process.env.E2E_NO_API === '1'),
    // Только сборка для сверки с макетами (mockup-parity.yml).
    parityPrepEngine(process.env.OQ_PARITY_BUILD === '1'),
  ],
  // B640 в окне .app: логические сокращения с var() → физические стороны (см. плагин).
  css: { postcss: { plugins: [logicalVarToPhysical()] } },
  build: {
    manifest: true,
    rollupOptions: {
      // The window's entry exports its opener; the page calls it after `import()`.
      preserveEntrySignatures: 'exports-only',
      // B889: besides the app shell, the sign-in window the server-rendered «Вакансии»
      // pages open on demand (loaded by its manifest entry, never by a fixed path).
      input: {
        index: resolve(__dirname, 'index.html'),
        catalogMatch: resolve(__dirname, 'src/features/site/catalogMatch.tsx'),
      },
    },
  },
  server: {
    port: 3000,
    open: false,
    proxy: {
      '/api': 'http://127.0.0.1:3210',
      '/health': 'http://127.0.0.1:3210',
    },
  },
  test: {
    testTimeout: 20000,
    hookTimeout: 20000,
  },
});
