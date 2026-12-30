import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  affectedParts,
  contentChange,
  contentTests,
  lightRunCovers,
  needsB640Specs,
} from './ci-plan-lib.mjs';
import { INVARIANT_TESTS, isUnlistedWalker } from './invariant-tests.mjs';

const check = (name, status, conclusion = null, run = 1) => ({
  name,
  status,
  conclusion,
  details_url: `https://github.com/o/r/actions/runs/${run}/job/9`,
});

describe('lightRunCovers: a merge-ready label does not repeat the light run (B804)', () => {
  it('covers a head with a green Verify', () => {
    expect(lightRunCovers([check('Verify', 'completed', 'success')], 2)).toBe(true);
  });
  it.each(['Plan gates', 'Affected tests (shard 1/1)', 'Lint, types, audit, built shell'])(
    'covers a head whose other run is still going (%s)',
    (name) => {
      expect(lightRunCovers([check(name, 'in_progress')], 2)).toBe(true);
    },
  );
  it('does not count its own run', () => {
    expect(lightRunCovers([check('Plan gates', 'in_progress', null, 2)], 2)).toBe(false);
  });
  it.each(['failure', 'cancelled', 'skipped'])('runs again after a %s Verify', (conclusion) => {
    expect(lightRunCovers([check('Verify', 'completed', conclusion)], 2)).toBe(false);
  });
  it('runs again when a gate failed and a sibling job is still going', () => {
    const checks = [
      check('Affected tests (shard 1/1)', 'completed', 'failure'),
      check('Lint, types, audit, built shell', 'in_progress'),
    ];
    expect(lightRunCovers(checks, 2)).toBe(false);
  });
  it('judges the newest Verify, not an older green one', () => {
    const checks = [
      check('Verify', 'completed', 'success', 1),
      check('Verify', 'completed', 'failure', 3),
    ];
    expect(lightRunCovers(checks, 9)).toBe(false);
    expect(lightRunCovers([...checks, check('Verify', 'completed', 'skipped', 4)], 9)).toBe(false);
  });
  it('ignores foreign checks and an empty head', () => {
    expect(lightRunCovers([check('Merge batch', 'in_progress')], 2)).toBe(false);
    expect(lightRunCovers([], 2)).toBe(false);
  });
});

describe('needsB640Specs', () => {
  it.each(['src/features/b640/profile/CityRow.tsx', 'e2e/b640/offersFixture.ts'])(
    'runs the cabinet specs for %s',
    (file) => expect(needsB640Specs(['README.md', file])).toBe(true),
  );
  it('skips them for other files', () => {
    expect(needsB640Specs(['server/app.ts', 'src/features/b640/x.test.ts'])).toBe(false);
  });
});

describe('contentChange: a queue group of article texts or dictionaries only', () => {
  it.each([
    'shared/blog/es/despido.ts',
    'shared/blog/pt-br/index.ts',
    'shared/blog/posts/counteroffer.ts',
  ])('takes the short set for the article %s', (file) => {
    expect(contentChange([file])).toEqual({ content: true, catalogs: false });
  });
  it('takes the short set with browser specs for a dictionary', () => {
    const files = ['shared/i18n/catalogs/de.po', 'shared/i18n/catalogs/pt-BR.ts'];
    expect(contentChange([...files, 'shared/blog/de/absage.ts'])).toEqual({
      content: true,
      catalogs: true,
    });
  });
  it.each([
    'shared/blog/index.ts',
    'shared/blog/localizedArticles.test.ts',
    'shared/blog/es/despido.test.ts',
    'shared/blog/es/deep/x.ts',
    'shared/blog/es/x.tsx',
    'shared/i18n/catalogs/ru.ts',
    'shared/i18n/t.ts',
    'server/routes/blogRoutes.ts',
    'package.json',
    '.github/workflows/verify-and-deploy.yml',
  ])('runs everything when %s is in the diff', (file) => {
    expect(contentChange(['shared/blog/es/despido.ts', file]).content).toBe(false);
  });
  it('runs everything when the file list is empty or cut by the API', () => {
    expect(contentChange([]).content).toBe(false);
    const many = Array.from({ length: 300 }, (_, i) => `shared/blog/es/a${i}.ts`);
    expect(contentChange(many).content).toBe(false);
  });
});

describe('contentTests: the unit tests of the short set', () => {
  const sources = {
    'server/a.test.ts': "get('/?lang=de')",
    'src/b.test.tsx': "setInterfaceLanguage('en')",
    'src/c.test.ts': 'expect(1).toBe(1)',
  };
  const list = (catalogs) => contentTests(Object.keys(sources), catalogs, (f) => sources[f]);
  it('always checks articles, dictionaries and the sitemap', () => {
    const files = list(false);
    expect(files).toEqual(
      expect.arrayContaining([
        'shared/blog/localizedArticles.test.ts',
        'scripts/i18n/catalogs.test.ts',
        'server/routes/blogRoutes.test.ts',
        'server/seo/sitemapCurrentPages.test.ts',
      ]),
    );
    expect(files).not.toContain('server/a.test.ts');
    expect(files.filter((file) => !existsSync(file))).toEqual([]);
  });
  it('adds the tests that render another language when a dictionary changed', () => {
    const files = list(true);
    expect(files).toEqual(expect.arrayContaining(['server/a.test.ts', 'src/b.test.tsx']));
    expect(files).not.toContain('src/c.test.ts');
  });
});

describe('invariant tests', () => {
  it('lists only files that exist', () => {
    expect(INVARIANT_TESTS.filter((file) => !existsSync(file))).toEqual([]);
  });
  it('classifies every test that walks a directory', () => {
    const walkers = ['src', 'server', 'shared', 'scripts']
      .flatMap((root) =>
        readdirSync(root, { recursive: true, encoding: 'utf8' }).map((f) => `${root}/${f}`),
      )
      .filter((file) => isUnlistedWalker(file, (name) => readFileSync(name, 'utf8')));
    expect(walkers).toEqual([]);
  });
});

describe('no machine time spent twice (B901)', () => {
  const read = (name) => readFileSync(`.github/workflows/${name}`, 'utf8');
  const main = read('verify-and-deploy.yml');
  const release = main.slice(main.indexOf('\n  release:'), main.indexOf('\n  release-start:'));

  // The deployed tree already passed tsgo and `npm run build` in the gates, and
  // tsc emits nothing: another 80 s of it only delays the site.
  it('builds the release archive without repeating the type check', () => {
    expect(release).toContain('npm run build:fast');
    expect(release).not.toMatch(/npm run build\n/);
    expect(main).toContain('npx tsgo --noEmit');
  });
  it('drops the parity report of a head that was pushed over', () => {
    expect(read('mockup-parity.yml')).toMatch(/concurrency:[\s\S]*cancel-in-progress: true/);
  });
});

// 22.12: на диске раннера тест с SQLite растягивался с 1 с до 20 с и ронял очередь по тайм-ауту.
describe('unit tests keep their temporary databases in memory', () => {
  const workflow = readFileSync('.github/workflows/verify-and-deploy.yml', 'utf8');
  const steps = workflow.split(/\n {6}- /u);

  it('gives every step that runs tests the memory folder', () => {
    const running = steps.filter((step) => /npx vitest run(?! --merge-reports)/u.test(step));
    expect(running).toHaveLength(4);
    for (const step of running) expect(step).toContain('TMPDIR: /mnt/oq-tmp');
  });

  // Пороги сторожей диска — до 15 ГБ: маленький tmpfs выглядел бы для них полным диском.
  it('mounts it larger than the disk guards ask for, once per job', () => {
    const mounts = steps.filter((step) => step.includes('mount -t tmpfs'));
    expect(mounts).toHaveLength(3);
    for (const step of mounts) expect(step).toContain('size=40g');
  });
});

describe('affectedParts: the light run splits what does not fit one runner (B915)', () => {
  const combined = (parts) => parts.filter((part) => part.unit && part.browser);

  it('keeps one job for an ordinary diff', () => {
    expect(affectedParts(['src/a.ts', 'package-lock.json'], 40)).toEqual([
      { part: 1, unit: '1/1', browser: '1/1' },
    ]);
  });

  it.each(['package.json', 'vitest.config.ts', 'vite.config.ts'])(
    'takes the whole suite of %s in four parts, browser specs in their own',
    (file) => {
      expect(affectedParts(['src/a.ts', file], 40)).toEqual([
        { part: 1, unit: '1/4', browser: '' },
        { part: 2, unit: '2/4', browser: '' },
        { part: 3, unit: '3/4', browser: '' },
        { part: 4, unit: '4/4', browser: '' },
        { part: 5, unit: '', browser: '1/1' },
      ]);
    },
  );

  it('splits the unit tests when an ordinary diff reaches many files', () => {
    expect(affectedParts(['server/a.ts'], 40, 250)).toHaveLength(1);
    const parts = affectedParts(['server/a.ts'], 40, 828);
    expect(parts.map((part) => part.unit)).toEqual(['1/4', '2/4', '3/4', '4/4', '']);
    expect(parts.at(-1)).toEqual({ part: 5, unit: '', browser: '1/1' });
  });

  it('splits the browser specs too when the whole suite reaches many of them', () => {
    const parts = affectedParts(['package.json'], 900);
    expect(parts).toHaveLength(12);
    expect(parts.at(-1)).toEqual({ part: 12, unit: '', browser: '8/8' });
    expect(combined(parts)).toEqual([]);
  });

  it('runs eight combined shards for many browser tests or a dictionary', () => {
    for (const parts of [
      affectedParts(['e2e/fixtures.ts'], 251),
      affectedParts(['shared/i18n/catalogs/en.po'], 3),
    ]) {
      expect(combined(parts)).toHaveLength(8);
      expect(parts.at(-1)).toEqual({ part: 8, unit: '8/8', browser: '8/8' });
    }
  });

  it('feeds the job its shards and keeps the 30-minute limit', () => {
    const workflow = readFileSync('.github/workflows/verify-and-deploy.yml', 'utf8');
    const job = workflow.split('\n  affected:\n')[1].split('\n  cabinet:\n')[0];
    expect(workflow).toContain('node scripts/ci-plan.mjs affected');
    expect(workflow).toContain('npx vitest list --filesOnly --changed');
    expect(job).toContain('timeout-minutes: 30');
    expect(job).toContain('include: ${{ fromJSON(needs.plan.outputs.affected_parts) }}');
    expect(job).toContain('--shard=${{ matrix.unit }}');
    expect(job).toContain('--shard=${{ matrix.browser }}');
    expect(job.match(/if: matrix\.browser != ''/g)).toHaveLength(2);
  });
});
