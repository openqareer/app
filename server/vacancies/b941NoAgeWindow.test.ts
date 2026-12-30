import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { freshnessWindow, MAX_VACANCY_AGE_DAYS } from './vacancyPoolQuery';
import type { VacancyPoolStore } from './vacancyPoolStore';

/**
 * B941, владелец 24.12: «Вакансии старше 30 дней должны показываться, кандидату нужно отдавать все
 * что у нас есть». Возраст публикации не убирает вакансию ни из выдачи, ни из базы.
 */
const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number): string => new Date(Date.now() - days * DAY_MS).toISOString();

function oldVacancy(id: string, sourceId: string): UnifiedVacancy {
  return {
    id,
    fingerprint: `fp-${id}`,
    title: `Role ${id}`,
    company: `Company ${id}`,
    isRemote: true,
    description: 'Description',
    requiredSkills: [],
    url: `https://example.test/${id}`,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: `https://example.test/${id}`,
      observedAt: daysAgo(45),
    },
    publishedAt: daysAgo(90),
    status: 'active',
  };
}

const directories: string[] = [];

function sqliteStore(): VacancyPoolStore {
  const directory = mkdtempSync(join(tmpdir(), 'no-age-window-'));
  directories.push(directory);
  return new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
}

afterEach(() => {
  while (directories.length) rmSync(directories.pop()!, { recursive: true, force: true });
});

describe.each([
  ['sqlite', sqliteStore],
  ['memory', (): VacancyPoolStore => new MemoryVacancyPoolStore()],
])('B941: старые открытые вакансии остаются (%s)', (_name, open) => {
  it('вакансия агрегатора трёхмесячной давности входит в выдачу', () => {
    const store = open();
    store.replaceSourceSlice('src-hh-search', [oldVacancy('old-1', 'src-hh-search')]);

    expect(store.countVacancies(freshnessWindow())).toBe(1);
  });

  it('уборка не удаляет её по возрасту', () => {
    const store = open();
    store.replaceSourceSlice('src-hh-search', [oldVacancy('old-1', 'src-hh-search')]);

    store.prune(['src-hh-search']);

    expect(store.loadVacancies().map((vacancy) => vacancy.id)).toEqual(['old-1']);
  });
});

describe('B941: приём остаётся прежним', () => {
  it('у окна приёма есть нижняя граница, у окна подбора — нет', () => {
    const now = Date.now();

    expect(freshnessWindow(now, MAX_VACANCY_AGE_DAYS).fromMs).toBe(now - 30 * DAY_MS);
    expect(freshnessWindow(now).fromMs).toBe(0);
  });
});
