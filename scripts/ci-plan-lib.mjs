// Pure decisions of the "Plan gates" job (verify-and-deploy.yml). B804.

const VERIFY = 'Verify';
const GATES = ['Plan gates', 'Affected tests', 'Cabinet specs', 'Lint, types, audit, built shell'];
const isGate = (check) => GATES.some((name) => check.name.startsWith(name));
const runId = (check) => /\/actions\/runs\/(\d+)/.exec(check.details_url ?? '')?.[1] ?? '';

/**
 * Whether another run on the same head already gives (or is about to give) the
 * light verdict, so a merge-ready label need not repeat it. A failed or
 * cancelled run does not cover: re-labelling stays the way to try again.
 * `checks` are the head's check runs as the REST API returns them.
 */
export function lightRunCovers(checks, ownRunId) {
  const others = checks.filter((check) => runId(check) !== String(ownRunId));
  // The newest verdict counts, as in the batcher; a skipped Verify is a label no-op.
  const verdict = others
    .filter((c) => c.name === VERIFY && c.conclusion && c.conclusion !== 'skipped')
    .sort((a, b) => Number(runId(b)) - Number(runId(a)))[0];
  if (verdict?.conclusion === 'success') return true;
  const failed = new Set(others.filter((c) => c.conclusion === 'failure').map(runId));
  return others.some((c) => isGate(c) && c.status !== 'completed' && !failed.has(runId(c)));
}

// `vitest --changed` runs every test file when package.json changes (the configs are
// listed with it): on one runner that is 27 of the job's 30 minutes (B915).
const WHOLE_SUITE = /(^|\/)(package\.json|(vite|vitest)\.config\.[^/]+)$/;
const DICTIONARY = /^shared\/i18n\/catalogs\//;
/** Above this many browser tests the specs run as the full run's 8 shards. */
const BROWSER_THRESHOLD = 250;
/** Above this many unit test files one runner nears the job's 30 minutes: 828 took 26 (#2646). */
const UNIT_FILE_THRESHOLD = 250;

const shardsOf = (total) => Array.from({ length: total }, (_, index) => `${index + 1}/${total}`);

/**
 * Parts of the light run's test job: the vitest and the Playwright shard each one
 * takes, '' for none. `files` is the diff, `browserTests` what --only-changed lists,
 * `unitFiles` how many unit test files --changed reaches.
 */
export function affectedParts(files, browserTests, unitFiles = 0) {
  const manyBrowser = browserTests > BROWSER_THRESHOLD;
  const whole = unitFiles > UNIT_FILE_THRESHOLD || files.some((file) => WHOLE_SUITE.test(file));
  // Almost every module imports the interface dictionary (1036 unit files, #1999).
  const combined = manyBrowser || files.some((file) => DICTIONARY.test(file)) ? 8 : 1;
  const parts = whole
    ? [
        // As in the merge queue: unit tests in four, browser specs in parts of their own.
        ...shardsOf(4).map((unit) => ({ unit, browser: '' })),
        ...shardsOf(manyBrowser ? 8 : 1).map((browser) => ({ unit: '', browser })),
      ]
    : shardsOf(combined).map((shard) => ({ unit: shard, browser: shard }));
  return parts.map((part, index) => ({ part: index + 1, ...part }));
}

const CABINET = /^(src\/features\/b640|e2e\/b640)\//;
const UNIT_TEST = /\.test\.tsx?$/;

/**
 * Cabinet changes break cabinet specs that the import graph of --only-changed
 * never reaches (specs drive the built app), so they run as a whole.
 */
export function needsB640Specs(files) {
  return files.some((file) => CABINET.test(file) && !UNIT_TEST.test(file));
}

// B901: a queue group that only changes article texts or interface dictionaries
// skips the full browser and unit suites. The list is narrow on purpose: any
// other path means a full run.
const ARTICLE = /^shared\/blog\/(de|en|es|fr|pt-br|posts)\/[^/]+(?<!\.test)\.ts$/;
const CATALOG = /^shared\/i18n\/catalogs\/(de|en|es|fr|pt-BR)\.(po|ts)$/;
/** The compare API lists at most this many files; a full list may be a cut one. */
const COMPARE_FILE_LIMIT = 300;

export function contentChange(files) {
  const content =
    files.length > 0 &&
    files.length < COMPARE_FILE_LIMIT &&
    files.every((file) => ARTICLE.test(file) || CATALOG.test(file));
  return { content, catalogs: content && files.some((file) => CATALOG.test(file)) };
}

/** Articles, dictionaries, sitemap and the wording rules. */
export const CONTENT_TESTS = [
  'scripts/i18n/catalogs.test.ts',
  'scripts/seo-sitemap-urls.test.mjs',
  'scripts/seo/sitemapRules.test.mjs',
  'server/routes/blogRoutes.test.ts',
  'server/seo/sitemapCurrentPages.test.ts',
  'server/seo/sitemapHealth.test.ts',
  'server/seo/sitemapPriority.test.ts',
  'shared/blog/localizedArticles.test.ts',
  'shared/guides/guides.test.ts',
  'shared/guides/localized.test.ts',
  'shared/i18n/t.test.ts',
  'src/features/b640/noSourceMark.test.ts',
  'src/features/shell/copyBoundaries.test.ts',
  'src/features/shell/productVocabulary.test.ts',
];

const OTHER_LANGUAGE = /['"](en|de|es|fr|pt-BR)['"]|lang=(en|de|es|fr|pt)/;

/** A dictionary change also runs every test that renders another language. */
export function contentTests(testFiles, catalogs, read) {
  const extra = catalogs ? testFiles.filter((file) => OTHER_LANGUAGE.test(read(file))) : [];
  return [...new Set([...CONTENT_TESTS, ...extra])];
}
