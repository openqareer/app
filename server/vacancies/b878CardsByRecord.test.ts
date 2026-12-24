import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

/**
 * B878, владелец 22.12 и 24.12: вакансия уходит только по подтверждению. Карточки же удалялись по
 * `updated_at` старше 30 дней; прод 24.12 — у 998 из 1 000 ближайших к удалению запись не снята.
 */
const DAY_MS = 24 * 60 * 60 * 1000;
const directories: string[] = [];
const closing: Array<{ close(): void }> = [];

afterEach(() => {
  closing.splice(0).forEach((item) => item.close());
  directories.splice(0).forEach((path) => rmSync(path, { recursive: true, force: true }));
});

function vacancy(externalId: string, at: string): UnifiedVacancy {
  const url = `https://jobs.example/${externalId}`;
  return {
    id: `src-a:${externalId}`,
    fingerprint: `src-a:${externalId}`,
    title: 'Data Engineer',
    company: 'Acme',
    description: '',
    requiredSkills: [],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId: 'src-a',
      sourceUrl: url,
      externalId,
      observedAt: at,
    },
    publishedAt: at,
    status: 'active',
  };
}

function cardOf(founder: UnifiedVacancy): VacancyCluster {
  return {
    id: `cluster-${founder.id}`,
    canonicalTitle: founder.title,
    canonicalCompany: 'Acme',
    canonicalLocation: 'Berlin',
    isRemote: false,
    descriptionSummary: '',
    skills: [],
    primaryUrl: founder.url,
    sources: [founder.provenance],
    firstObservedAt: founder.publishedAt,
    lastSeenAt: founder.publishedAt,
    status: 'active',
    vacanciesCount: 1,
  };
}

function openOldCards(records: readonly string[], cards: readonly string[]) {
  const directory = mkdtempSync(join(tmpdir(), 'cards-by-record-'));
  directories.push(directory);
  const databasePath = join(directory, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath });
  const database = new DatabaseSync(databasePath);
  closing.push(database, store);
  const old = Date.now() - 90 * DAY_MS;
  const at = new Date(old).toISOString();
  store.mergeSourceSlice(
    'src-a',
    records.map((id) => vacancy(id, at)),
  );
  store.saveClusters(cards.map((id) => cardOf(vacancy(id, at))));
  database.prepare('UPDATE vacancy_clusters SET updated_at = ?').run(old);
  const engine = new MultiSourceVacancyEngine({ sources: [], pool: store });
  return { store, engine };
}

function finishOrphanPass(store: SqliteVacancyPoolStore): void {
  for (let step = 0; step < 20; step += 1) {
    if (store.removeOrphanClustersStep(10).passFinished) return;
  }
  throw new Error('проход сирот не закончился');
}

const cardIds = (store: SqliteVacancyPoolStore) =>
  store
    .loadCatalogEntriesPage({ limit: 10 })
    .items.map((entry) => entry.clusterId)
    .sort();

describe('B878: карточка уходит вслед за записью, а не по возрасту', () => {
  it('90-дневная карточка с неснятой записью переживает уборку, без записи — уходит', async () => {
    const { store, engine } = openOldCards(['live'], ['live', 'gone']);

    await engine.maintainStoreAsync();
    finishOrphanPass(store);

    expect(store.getCluster('cluster-src-a:live')).toBeDefined();
    expect(store.getCluster('cluster-src-a:gone')).toBeUndefined();
    expect(cardIds(store)).toEqual(['cluster-src-a:live']);
  });

  it('старт с чисткой её тоже не трогает', async () => {
    const { store, engine } = openOldCards(['live'], ['live']);

    await engine.restoreAsync();

    expect(store.getCluster('cluster-src-a:live')).toBeDefined();
  });
});
