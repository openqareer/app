import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { config, noSessions, successProvider } from './appTestHarness';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import type { UnifiedVacancy } from './domain/unifiedVacancy';
import { createCatalogTextRecords } from './vacancies/catalogTextRecord';
import { MultiSourceVacancyEngine } from './vacancies/multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './vacancies/sqliteVacancyPoolStore';
import { createClusterFromVacancy, mergeVacancyIntoCluster } from './vacancies/vacancyDeduplicator';

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0))
    rmSync(directory, { recursive: true, force: true });
});

const long = (mark: string) =>
  `${mark}: обязанности, требования и условия работы на этой должности. `.repeat(14);

function vacancy(source: string, description: string): UnifiedVacancy {
  const url = `https://example.com/${source}`;
  return {
    id: `${source}:1`,
    fingerprint: 'f1',
    title: 'Финансовый аналитик',
    company: 'Ромашка',
    location: 'Москва',
    description,
    requiredSkills: [],
    isRemote: false,
    url,
    publishedAt: new Date().toISOString(),
    status: 'active',
    provenance: {
      sourceType: 'json_api',
      sourceId: source,
      externalId: '1',
      sourceUrl: url,
      observedAt: new Date().toISOString(),
    },
  };
}

describe('B891: страница карточки после снятия основной вакансии', () => {
  it('показывает текст и ссылку живой вакансии, а не обрывок снятой', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'oq-text-record-'));
    directories.push(directory);
    const path = join(directory, 'catalog.db');
    const store = new SqliteVacancyPoolStore({ databasePath: path });
    const database = new DatabaseSync(path);
    const gone = vacancy('src-test-a', long('Снятая'));
    const live = vacancy('src-test-b', long('Живая'));
    const cluster = createClusterFromVacancy(gone);
    mergeVacancyIntoCluster(cluster, live);
    store.replaceSourceSlice(gone.provenance.sourceId, [gone]);
    store.replaceSourceSlice(live.provenance.sourceId, [live]);
    store.saveClusters([cluster]);
    const records = createCatalogTextRecords(database, (next) => store.retargetClusterText(next));
    store.markExpired([gone.id], new Date().toISOString());
    records.step();

    const engine = new MultiSourceVacancyEngine({ pool: store });
    const app = await buildApp({
      config: { ...config, databasePath: path },
      coachProvider: successProvider,
      candidateStore: new SqliteCandidateStore({
        databasePath: ':memory:',
        encryptionKey: config.dataEncryptionKey,
      }),
      authService: noSessions,
      serveStatic: false,
      multiSourceVacancyEngine: engine,
    });
    const entry = database.prepare('SELECT path FROM catalog_entries').get() as { path: string };
    const page = await app.inject({ method: 'GET', url: entry.path });

    expect(page.statusCode).toBe(200);
    expect(page.body).toContain('Живая: обязанности');
    expect(page.body).not.toContain('Снятая: обязанности');
    expect(page.body).toContain(live.url);
    expect(page.body).not.toContain(gone.url);
    expect(page.body).toContain('JobPosting');
    const loaded = await engine.loadVacancyDescription(gone.id);
    expect(loaded.vacancy?.id).toBe(live.id);

    await app.close();
    database.close();
    store.close();
  });
});
