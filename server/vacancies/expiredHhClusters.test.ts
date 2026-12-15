import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HH = 'src-hh-search';
const FAR_ROWID = 2_500;
const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

function hh(n: number): UnifiedVacancy {
  const id = `${HH}:${n}`;
  const url = `https://hh.ru/vacancy/${n}`;
  const at = new Date(Date.now() - 86_400_000).toISOString();
  return {
    id,
    fingerprint: id,
    title: `Аналитик ${n}`,
    company: 'Компания',
    location: 'Москва',
    description: '',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'hh_search', sourceId: HH, sourceUrl: url, observedAt: at },
    publishedAt: at,
    status: 'active',
  };
}

function clusterOf(vacancy: UnifiedVacancy): VacancyCluster {
  return {
    id: `cluster-${vacancy.id}`,
    canonicalTitle: 'Senior Data Analyst',
    canonicalCompany: vacancy.company,
    canonicalLocation: 'Moscow',
    isRemote: false,
    descriptionSummary: '',
    skills: [],
    primaryUrl: vacancy.url,
    sources: [vacancy.provenance],
    firstObservedAt: vacancy.publishedAt,
    lastSeenAt: vacancy.publishedAt,
    status: 'active',
    vacanciesCount: 1,
  };
}

/** Одна снятая запись далеко по rowid: за первое окно обхода до неё не дойти. */
function seeded(): SqliteVacancyPoolStore {
  const directory = mkdtempSync(join(tmpdir(), 'hh-expired-'));
  directories.push(directory);
  const path = join(directory, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath: path });
  stores.push(store);
  const vacancy = hh(1);
  store.mergeSourceSlice(HH, [vacancy]);
  store.saveClusters([clusterOf(vacancy)]);
  const direct = new DatabaseSync(path);
  direct
    .prepare('UPDATE vacancy_pool_index SET rowid = ?, expired = 1 WHERE id = ?')
    .run(FAR_ROWID, vacancy.id);
  direct.close();
  return store;
}

describe('B761: архивация снятых hh идёт малыми окнами с бюджетом времени', () => {
  it('на быстром диске один вызов проходит несколько окон и архивирует кластер', () => {
    const store = seeded();

    expect(store.archiveExpiredHhClusters(50, () => 0)).toBe(1);
    expect(store.getCluster(`cluster-${HH}:1`)?.status).toBe('archived');
  });

  it('исчерпанный бюджет оставляет по окну на вызов и продолжает с того же места', () => {
    const store = seeded();
    let clock = 0;
    const slow = () => (clock += 1_000);

    const perCall = [1, 2, 3].map(() => store.archiveExpiredHhClusters(50, slow));

    expect(perCall).toEqual([0, 0, 1]);
  });
});
