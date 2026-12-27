import os from 'node:os';
import { defineConfig, devices } from '@playwright/test';
import { quarantinePattern, readQuarantine } from './scripts/flaky-quarantine.mjs';
import { enterQueue, isCli, refuseWideRun } from './scripts/lib/machine-queue.mjs';

// B915: браузерные тесты — тяжёлый прогон. Берёт только главный процесс раннера;
// воркеры и webServer наследуют OQ_QUEUE_HELD.
if (!process.env.TEST_WORKER_INDEX) {
  if (isCli('playwright') || isCli('cli')) refuseWideRun(process.argv.slice(2));
  enterQueue('heavy', { label: 'playwright' });
}

// Параллельные агенты в разных worktree задают свой порт, чтобы не делить превью.
const port = Number(process.env.E2E_PORT ?? 4173);
// WebKit specs (the .app renders in WKWebView) run in their own CI job, in the
// Playwright image: WebKit's apt deps on bare Ubuntu runners stall and failed the
// Chromium shards.
const WEBKIT_SPECS = ['**/*-b446r.spec.ts', '**/*-b549r.spec.ts', '**/*.webkit.spec.ts'];
const webkitOnly = process.env.E2E_WEBKIT === 'only';
// Locally WebKit specs are skipped unless E2E_WEBKIT=only|include; CI sets the
// variable explicitly per job.
const webkitSkipped =
  process.env.E2E_WEBKIT === 'skip' || (!process.env.CI && !process.env.E2E_WEBKIT);
// CI keeps two workers (cold-start UI gates on small runners). Locally half the
// cores: one worker per core timed out shell gates when other sessions loaded
// the Mac (4 of 138 tests at load 227). E2E_WORKERS overrides.
const workers =
  Number(process.env.E2E_WORKERS) ||
  (process.env.CI ? 2 : Math.max(2, Math.floor(os.availableParallelism() / 2)));

// B851: карантин флаков (e2e/quarantine.json) действует только в CI; локально тесты запускаются.
const quarantined = process.env.CI ? quarantinePattern(readQuarantine()) : null;

/**
 * B845: английские проходы кабинета ещё раз на других языках. В CI — только немецкий: самые
 * длинные подписи ловит проверка обрезки. Все языки — `E2E_CABINET_LANGUAGES=all`.
 */
const CABINET_PASSES =
  process.env.E2E_CABINET_LANGUAGES === 'all' ? ['de', 'es', 'fr', 'pt-BR'] : ['de'];
const CABINET_WIDTHS = [
  { name: 'desktop-1440', use: { viewport: { width: 1440, height: 900 } } },
  {
    name: 'mobile-390',
    use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  },
];
const LANGUAGE_PROJECTS = CABINET_PASSES.flatMap((language) =>
  CABINET_WIDTHS.map((width) => ({
    name: `${width.name}-${language}`,
    testMatch: '**/b640/*-english.spec.ts',
    testIgnore: '**/shell-english.spec.ts',
    metadata: { language },
    use: { ...devices['Desktop Chrome'], ...width.use },
  })),
);

export default defineConfig({
  testDir: './e2e',
  ...(quarantined ? { grepInvert: quarantined } : {}),
  // CI: холодный старт на маленьких раннерах давал таймауты 5 с на ровном месте.
  expect: { timeout: process.env.CI ? 10_000 : 5_000 },
  ...(webkitOnly ? { testMatch: WEBKIT_SPECS } : {}),
  ...(webkitSkipped ? { testIgnore: WEBKIT_SPECS } : {}),
  fullyParallel: false,
  workers,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // CI also writes JSON so the flaky collector can list retry passes.
  reporter: process.env.CI
    ? [['line'], ['json', { outputFile: 'reports/playwright.json' }]]
    : 'list',
  use: {
    // B851: E2E_PARITY=1 — хром без хинтинга глифов и с субпиксельным позиционированием: на Linux
    // ширина глифов иначе округляется (60ch = 660 px вместо 638). Включено по флагу, чтобы не сдвинуть
    // отметки остальных спеков; вместе с applyParityFont (e2e/b640/parity/parityFont.mjs).
    ...(process.env.E2E_PARITY
      ? {
          launchOptions: {
            args: ['--font-render-hinting=none', '--enable-font-subpixel-positioning'],
          },
        }
      : {}),
    // B845: хром Playwright по умолчанию en-US, а интерфейс выбирает язык по браузеру.
    locale: 'ru-RU',
    baseURL: `http://127.0.0.1:${port}`,
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    ...(webkitOnly ? [] : LANGUAGE_PROJECTS),
    {
      name: 'desktop-1440',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'mobile-390',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${port}`,
    url: `http://127.0.0.1:${port}`,
    // B853: API в e2e нет, /api из превью никуда не проксируется.
    env: { E2E_NO_API: '1' },
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
