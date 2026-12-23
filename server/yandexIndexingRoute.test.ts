import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from './app';
import { config, noSessions, successProvider } from './appTestHarness';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import type { UnifiedVacancy } from './domain/unifiedVacancy';
import { MemoryVacancyPoolStore } from './vacancies/memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from './vacancies/multiSourceVacancyEngine';

afterEach(() => vi.unstubAllEnvs());

const META = /<meta name="yandex"[^>]*>/gu;

function vacancy(index: number): UnifiedVacancy {
  const url = `https://boards.example.com/job/${index}`;
  return {
    id: `v${index}`,
    fingerprint: `f${index}`,
    title: 'Frontend Developer',
    company: ['Acme', 'Globex', 'Initech', 'Umbrella'][index]!,
    location: 'Berlin',
    isRemote: false,
    description: 'Build the web interface of our product. '.repeat(20),
    requiredSkills: ['React'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId: 'src-remoteok',
      sourceUrl: url,
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date().toISOString(),
    status: 'active',
  };
}

async function app() {
  const pool = new MemoryVacancyPoolStore();
  pool.replaceSourceSlice('src-remoteok', [0, 1, 2, 3].map(vacancy));
  const engine = new MultiSourceVacancyEngine({ pool });
  engine.restore();
  return buildApp({
    config,
    coachProvider: successProvider,
    candidateStore: new SqliteCandidateStore({
      databasePath: ':memory:',
      encryptionKey: config.dataEncryptionKey,
    }),
    authService: noSessions,
    serveStatic: false,
    multiSourceVacancyEngine: engine,
  });
}

async function get(url: string, mode: 'off' | 'on') {
  vi.stubEnv('OPENQAREER_YANDEX_CARDS', mode);
  vi.stubEnv('OPENQAREER_YANDEX_LISTS', mode);
  return (await app()).inject({ method: 'GET', url });
}

const stable = (body: string) => body.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/gu, 'T');

async function cardPath(): Promise<string> {
  const list = await get('/vacancies/berlin', 'off');
  return /href="(\/vacancies\/job\/[^"]+)"/u.exec(list.body)![1]!;
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (name === 'node_modules') return [];
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(tsx?|js|html)$/u.test(name) && !/\.test\./u.test(name) ? [path] : [];
  });
}

describe('B912: the Yandex switch on real routes', () => {
  it('adds only its own meta tag: Google sees the same page and headers', async () => {
    const path = await cardPath();
    const off = await get(path, 'off');
    const on = await get(path, 'on');
    expect(on.body).toContain('<meta name="yandex" content="noindex">');
    expect(off.body).not.toContain('name="yandex"');
    // The catalog stamps request-time dates; everything else must be identical.
    expect(stable(on.body.replace(META, ''))).toBe(stable(off.body));
    expect(on.headers['x-robots-tag']).toBe(off.headers['x-robots-tag']);
    expect(on.headers['cache-control']).toBe(off.headers['cache-control']);
  });

  it.each(['/vacancies', '/sitemap.xml', '/robots.txt', '/vacancies/relocation'])(
    'never touches %s',
    async (url) => {
      const on = await get(url, 'on');
      const off = await get(url, 'off');
      expect(on.statusCode).toBe(off.statusCode);
      expect(on.body).not.toContain('name="yandex"');
    },
  );

  // Home, tariffs, salaries, blog, guides, interview questions and tools are built
  // elsewhere: the switch can only reach a page whose code imports it.
  it('is imported by the catalog routes and by nothing else', () => {
    const importers = ['server', 'src', 'shared', 'scripts']
      .flatMap(sourceFiles)
      .filter((path) => /from '[^']*yandexIndexing'/u.test(readFileSync(path, 'utf8')));
    expect(importers).toEqual(['server/routes/vacancyCatalogRoutes.ts']);
    const writers = ['server', 'src', 'shared', 'scripts', 'public', 'index.html']
      .flatMap((path) => (statSync(path).isDirectory() ? sourceFiles(path) : [path]))
      .filter((path) =>
        /<meta name="yandex" content="[^"]*noindex|name="yandex" content="\$\{/u.test(
          readFileSync(path, 'utf8'),
        ),
      );
    expect(writers).toEqual(['server/seo/yandexIndexing.ts']);
  });
});
