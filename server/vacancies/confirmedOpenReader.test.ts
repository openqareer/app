import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import {
  CONFIRMED_IDS_LIMIT,
  closeConfirmedOpenReaders,
  confirmedRecordIds,
  readConfirmedOpenMs,
} from './confirmedOpenReader';
import { buildVacancyDetail } from './vacancyCatalogPage';

const dirs: string[] = [];

afterEach(() => {
  closeConfirmedOpenReaders();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function databaseWith(rows: ReadonlyArray<[string, number, number]>): string {
  const dir = mkdtempSync(join(tmpdir(), 'oq-confirmed-'));
  dirs.push(dir);
  const path = join(dir, 'db.sqlite');
  const db = new DatabaseSync(path);
  db.exec(
    'CREATE TABLE vacancy_pool_index (id TEXT PRIMARY KEY, expired INTEGER NOT NULL, observed_ms INTEGER)',
  );
  const insert = db.prepare('INSERT INTO vacancy_pool_index VALUES (?, ?, ?)');
  for (const row of rows) insert.run(...row);
  db.close();
  return path;
}

const cluster = (ids: readonly string[]) =>
  ({
    id: `cluster-${ids[0]}`,
    sources: ids.map((id) => {
      const [sourceId, externalId] = id.split(':');
      return { sourceId, externalId };
    }),
  }) as unknown as VacancyCluster;

describe('чтение подтверждения открытой вакансии (B962)', () => {
  it('берёт самую позднюю отметку среди всех участников склейки', () => {
    const path = databaseWith([
      ['a:1', 0, 100],
      ['b:2', 0, 300],
      ['c:3', 0, 200],
    ]);
    expect(readConfirmedOpenMs(path, cluster(['a:1', 'b:2', 'c:3']))).toBe(300);
  });

  it('подтверждённую закрытой запись не считает', () => {
    const path = databaseWith([
      ['a:1', 0, 100],
      ['b:2', 1, 300],
    ]);
    expect(readConfirmedOpenMs(path, cluster(['a:1', 'b:2']))).toBe(100);
    expect(readConfirmedOpenMs(path, cluster(['b:2']))).toBeUndefined();
  });

  it('без записи, без таблицы и без файла ответа нет', () => {
    expect(readConfirmedOpenMs(databaseWith([]), cluster(['a:1']))).toBeUndefined();
    const dir = mkdtempSync(join(tmpdir(), 'oq-confirmed-'));
    dirs.push(dir);
    const empty = join(dir, 'empty.sqlite');
    new DatabaseSync(empty).close();
    expect(readConfirmedOpenMs(empty, cluster(['a:1']))).toBeUndefined();
    expect(readConfirmedOpenMs(':memory:', cluster(['a:1']))).toBeUndefined();
  });
});

describe('огромная склейка (B962)', () => {
  const ids = Array.from({ length: 5000 }, (_, index) => `s:${index}`);
  const big = (textRecordId: string) =>
    ({ ...cluster(ids), textRecordId }) as unknown as VacancyCluster;

  it('в запрос уходит не больше предела, своя запись среди них', () => {
    const asked = confirmedRecordIds(big('s:2500'));
    expect(asked.length).toBeLessThanOrEqual(50);
    expect(CONFIRMED_IDS_LIMIT).toBe(50);
    expect(asked[0]).toBe('s:2500');
    expect(new Set(asked).size).toBe(asked.length);
    // Остальные берутся с конца списка: там добавленные последними.
    expect(asked).toContain('s:4999');
    expect(asked).not.toContain('s:0');
  });

  it('участников за пределом не читает вовсе', () => {
    const read = new Set<number>();
    const sources = ids.map((_, index) => ({
      get sourceId() {
        read.add(index);
        return 's';
      },
      externalId: String(index),
    }));
    confirmedRecordIds({ ...big('s:1'), sources } as unknown as VacancyCluster);
    expect(read.size).toBeLessThanOrEqual(CONFIRMED_IDS_LIMIT);
  });

  it('подтверждена своя запись — разметка есть', () => {
    const now = new Date('2026-09-06T12:00:00.000Z');
    const day = 86_400_000;
    const old = new Date(now.getTime() - 40 * day).toISOString();
    const path = databaseWith([['s:0', 0, now.getTime() - day]]);
    const card = {
      ...big('s:0'),
      id: 'cluster-s:0',
      canonicalTitle: 'Director, Privacy Legal',
      canonicalCompany: 'Reddit',
      canonicalLocation: 'San Francisco, USA',
      descriptionSummary: 'Мы ищем директора по правовым вопросам приватности. '.repeat(5),
      skills: ['Privacy'],
      primaryUrl: 'https://boards.greenhouse.io/reddit/jobs/1',
      salary: { from: 200000, to: 300000, currency: 'RUB' },
      publishedAt: old,
      firstObservedAt: old,
      lastSeenAt: old,
      status: 'active',
    } as unknown as VacancyCluster;
    const detail = buildVacancyDetail(card, undefined, undefined, now, undefined, undefined, (c) =>
      readConfirmedOpenMs(path, c),
    )!;
    expect(detail.indexable).toBe(true);
    expect(JSON.stringify(detail.jsonLd)).toContain('validThrough');
  });
});
