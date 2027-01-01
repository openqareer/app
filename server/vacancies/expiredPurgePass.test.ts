/** B878: место прохода, суточный предел и примеры переживают перезапуск и сбой посреди порции. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { createExpiredPurge, expiredPurgeLimit, type ExpiredPurgeOptions } from './expiredPurge';
import { PEOPLE_REFERENCES } from './expiredPurgeReferences';
import { finishPass, readyForPurge } from './expiredPurgeTestHarness';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const SOURCE = 'ats-test';
const DAY = 86_400_000;
const NOW = Date.parse('2026-12-16T12:00:00Z');
const OLD = '2026-12-01T00:00:00.000Z';
const dirs: string[] = [];

afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

const idOf = (n: number): string => `${SOURCE}:${String(n).padStart(4, '0')}`;
const vacancy = (n: number, url = `https://example.com/${n}`): UnifiedVacancy =>
  ({
    id: idOf(n),
    title: `Engineer ${n}`,
    company: 'Acme',
    publishedAt: '2026-09-20T00:00:00.000Z',
    description: 'long text '.repeat(50),
    url,
    provenance: {
      sourceId: SOURCE,
      externalId: String(n).padStart(4, '0'),
      observedAt: '2026-09-20T00:00:00.000Z',
    },
  }) as unknown as UnifiedVacancy;

const cardOf = (record: UnifiedVacancy): VacancyCluster => ({
  id: `cluster-${record.id}`,
  canonicalTitle: record.title,
  canonicalCompany: 'Acme',
  canonicalLocation: 'Berlin',
  isRemote: false,
  descriptionSummary: '',
  skills: [],
  primaryUrl: record.url,
  sources: [record.provenance],
  firstObservedAt: record.publishedAt,
  lastSeenAt: record.publishedAt,
  status: 'active',
  vacanciesCount: 1,
});

/** Снято `count` записей, запись 0 открыта: источник жив. */
function setup(count: number, url?: (n: number) => string) {
  const dir = mkdtempSync(join(tmpdir(), 'oq-purge-pass-'));
  dirs.push(dir);
  const databasePath = join(dir, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath });
  store.replaceSourceSlice(
    SOURCE,
    Array.from({ length: count + 1 }, (_, n) => vacancy(n, url?.(n))),
  );
  store.saveSourceState({
    sourceId: SOURCE,
    lastStatus: 'healthy',
    lastSyncAt: new Date(NOW).toISOString(),
    itemsFoundTotal: 1,
    itemsActiveTotal: 1,
  });
  store.markExpired(
    Array.from({ length: count }, (_, n) => idOf(n + 1)),
    OLD,
  );
  const database = new DatabaseSync(databasePath);
  for (const [table, column] of PEOPLE_REFERENCES)
    database.exec(`CREATE TABLE IF NOT EXISTS ${table} (${column} TEXT)`);
  readyForPurge(database);
  const open = (options: Partial<ExpiredPurgeOptions> = {}) =>
    createExpiredPurge(database, {
      mode: 'on',
      perDay: 1_000,
      total: 1_000,
      before: '2100-01-01',
      budgetMs: Infinity,
      now: () => NOW,
      ...options,
    });
  const left = () =>
    (database.prepare('SELECT count(*) AS n FROM vacancy_pool').get() as { n: number }).n - 1;
  return { store, database, open, left };
}

describe('проход чистки в базе (B878)', () => {
  it('законченный проход отдыхает сутки и после перезапуска', () => {
    const { open } = setup(3);
    finishPass(open());
    expect(open({ now: () => NOW + DAY / 2 }).restMs()).toBe(DAY / 2);
    expect(open({ now: () => NOW + DAY }).restMs()).toBe(0);
  });

  it('предел суток переживает перезапуск, остаток удаляется на следующий день', () => {
    const { open, left } = setup(5);
    expect(open({ perDay: 3 }).step()).toMatchObject({ removed: 3, passFinished: false });
    const same = open({ perDay: 3 });
    expect(same.restMs()).toBe(DAY / 2);
    same.step();
    expect(left()).toBe(2);
    const nextDay = open({ perDay: 3, now: () => NOW + DAY / 2 });
    expect(nextDay.restMs()).toBe(0);
    expect(finishPass(nextDay)).toMatchObject({ expired: 5, removed: 5 });
    expect(left()).toBe(0);
  });

  it('ноль ничего не удаляет', () => {
    const { open, left } = setup(3);
    open({ perDay: 0 }).step();
    expect(left()).toBe(3);
    expect(open({ perDay: 0 }).restMs()).toBeGreaterThan(0);
  });

  it('общий предел переживает сутки, конец прохода и перезапуск; дальше — только с новым пределом', () => {
    const { open, left } = setup(5);
    const first = open({ total: 3 });
    expect(first.step()).toMatchObject({ removed: 3, removedTotal: 3, passFinished: false });
    expect(first.totalSpent()).toBe(true);
    const nextWeek = open({ total: 3, now: () => NOW + 7 * DAY });
    expect(nextWeek.totalSpent()).toBe(true);
    nextWeek.step();
    expect(left()).toBe(2);
    expect(open({ total: 4 }).step()).toMatchObject({ removedTotal: 4, passFinished: false });
    expect(left()).toBe(1);
    const later = open({ total: 4, now: () => NOW + 2 * DAY });
    expect(later.totalSpent()).toBe(true);
    later.step();
    expect(left()).toBe(1);
  });

  it('пробный проход общий предел не тратит и не упирается в него', () => {
    const { open, left } = setup(3);
    const dry = open({ mode: 'dry', perDay: 0, total: 0 });
    expect(dry.totalSpent()).toBe(false);
    expect(finishPass(dry)).toMatchObject({ removed: 3, removedTotal: 0 });
    expect(finishPass(open({ total: 3 }))).toMatchObject({ removed: 3, removedTotal: 3 });
    expect(left()).toBe(0);
  });

  it('вакансии hh.ru не удаляет и называет их число: закрытие там не проверить', () => {
    const { open, left } = setup(4, (n) =>
      n === 1
        ? 'https://spb.hh.ru/vacancy/1'
        : n === 2
          ? 'https://hh.ru/vacancy/2'
          : `https://nothh.ru/${n}`,
    );
    expect(finishPass(open({ mode: 'dry' }))).toMatchObject({
      expired: 4,
      unchecked: 2,
      removed: 2,
    });
    expect(finishPass(open())).toMatchObject({ expired: 4, unchecked: 2, removed: 2 });
    expect(left()).toBe(2);
  });

  const expire = (database: DatabaseSync, n: number, at: string) =>
    database.prepare('UPDATE vacancy_pool SET expired_at = ? WHERE id = ?').run(at, idOf(n));

  it('постоянная дата держит набор: снятые с неё и позже не удаляются, сколько бы ни прошло', () => {
    const { database, open, left } = setup(3);
    expire(database, 2, '2026-12-01T23:59:59.999Z');
    expire(database, 3, '2026-12-02T00:00:00.000Z');
    const later = { before: '2026-12-02', now: () => NOW + 30 * DAY };
    for (const mode of ['dry', 'on'] as const)
      expect(finishPass(open({ ...later, mode }))).toMatchObject({ expired: 2, removed: 2 });
    expect(left()).toBe(1);
  });

  it('дата только сужает: правило 7 дней остаётся', () => {
    const { database, open, left } = setup(2);
    expire(database, 2, new Date(NOW - 7 * DAY + 1).toISOString());
    expect(finishPass(open({ before: '2026-12-16' }))).toMatchObject({ expired: 1, removed: 1 });
    expect(left()).toBe(1);
  });

  it.each([undefined, '', ' '])(
    'без даты (%j) удаление отказывает, пробный проход идёт',
    (before) => {
      const { open, left } = setup(2);
      expect(() => open({ before })).toThrow('cut-off date is not set');
      expect(finishPass(open({ mode: 'dry', before }))).toMatchObject({ removed: 2 });
      expect(left()).toBe(2);
    },
  );

  it.each(['25.12.2026', '2026-02-30', '2026-13-01', '2026-12-25T00:00', 'вчера', '0'])(
    'неверная дата %j — отказ и в пробном проходе',
    (before) => {
      const { open, left } = setup(1);
      for (const mode of ['dry', 'on'] as const)
        expect(() => open({ mode, before })).toThrow('cut-off date is not valid');
      expect(left()).toBe(1);
    },
  );

  it('с другой датой проход и счёт начинаются заново, общий предел помнит удалённое', () => {
    const { database, open } = setup(4);
    expire(database, 4, '2026-12-03T00:00:00.000Z');
    expect(open({ before: '2026-12-02', perDay: 2 }).step()).toMatchObject({ removed: 2 });
    const step = finishPass(open({ before: '2026-12-04' }));
    expect(step).toMatchObject({ expired: 2, removed: 2, removedTotal: 4 });
    expect(step.breakdown?.byDay).toMatchObject({
      '2026-12-01': { removed: 1 },
      '2026-12-03': { removed: 1 },
    });
  });

  it('счёт по дням снятия и площадкам одинаков в dry и on; hh.ru и оставленные в него не входят', () => {
    const { database, open } = setup(9, (n) => `https://${n === 9 ? 'hh.ru' : 'example.com'}/${n}`);
    for (const n of [6, 7, 8, 9]) expire(database, n, '2026-12-03T10:00:00.000Z');
    database.prepare('INSERT INTO applications (cluster_id) VALUES (?)').run(`cluster-${idOf(8)}`);
    const dry = finishPass(open({ mode: 'dry', windowRows: 2 }));
    expect(dry).toMatchObject({ removed: 7, unchecked: 1, referenced: 1 });
    expect(dry.breakdown).toEqual({
      byPlatform: { 'ats-test': 7 },
      byDay: {
        '2026-12-01': { removed: 5, examples: expect.any(Array) },
        '2026-12-03': {
          removed: 2,
          examples: [
            `${idOf(6)} снята 2026-12-03T10:00:00.000Z ${SOURCE}`,
            `${idOf(7)} снята 2026-12-03T10:00:00.000Z ${SOURCE}`,
          ],
        },
      },
    });
    expect(dry.breakdown?.byDay['2026-12-01']?.examples).toHaveLength(3);
    expect(finishPass(open({ windowRows: 2 })).breakdown).toEqual(dry.breakdown);
  });

  it('пробный проход считает всё, предел суток его не держит', () => {
    const { open, left } = setup(3);
    const dry = open({ mode: 'dry', perDay: 0 });
    expect(dry.restMs()).toBe(0);
    expect(finishPass(dry)).toMatchObject({ expired: 3, removed: 3, distrusted: 0 });
    expect(left()).toBe(3);
  });

  it('сбой посреди порции откатывает её целиком: записи, место и счёт суток', () => {
    const { database, open, left } = setup(5);
    database.exec(
      `CREATE TRIGGER fail BEFORE DELETE ON vacancy_pool WHEN old.id = '${idOf(3)}'
       BEGIN SELECT raise(ABORT, 'сбой'); END`,
    );
    expect(() => open().step()).toThrow('сбой');
    expect(left()).toBe(5);
    expect(database.prepare('SELECT count(*) AS n FROM vacancy_pool_gone').get()).toEqual({ n: 0 });
    database.exec('DROP TRIGGER fail');
    expect(finishPass(open())).toMatchObject({ expired: 5, removed: 5 });
  });

  it('вернувшуюся между чтением и записью не удаляет', () => {
    const { database, open, left } = setup(2);
    const step = open({
      beforeRemove: () =>
        database.prepare('UPDATE vacancy_pool SET expired_at = NULL WHERE id = ?').run(idOf(1)),
    }).step();
    expect(step.removed + step.changed).toBe(2);
    expect(step.changed).toBe(1);
    expect(left()).toBe(1);
  });

  it('осиротевшие склейки убирает свой шаг, склейка из отклика остаётся с записью', () => {
    const { store, database, open } = setup(2);
    store.saveClusters([1, 2].map((n) => cardOf(vacancy(n))));
    database.prepare('INSERT INTO applications (cluster_id) VALUES (?)').run(`cluster-${idOf(1)}`);
    expect(finishPass(open())).toMatchObject({ referenced: 1, removed: 1 });
    while (!store.removeOrphanClustersStep(10).passFinished);
    expect(database.prepare('SELECT id FROM vacancy_clusters').all()).toEqual([
      { id: `cluster-${idOf(1)}` },
    ]);
    expect(store.getVacancyIncludingExpired(idOf(1))?.description).toContain('long text');
    expect(store.getVacancyIncludingExpired(idOf(2))?.title).toBe('Engineer 2');
  });

  it.each([
    [200, { large: 0, removed: 1 }],
    [201, { large: 1, removed: 0 }],
  ])('карточка из %i участников', (members, expected) => {
    const { database, open, left } = setup(1);
    const add = database.prepare(
      "INSERT INTO vacancy_cluster_keys (kind, key, cluster_id) VALUES ('member', ?, 'cluster-big')",
    );
    add.run(idOf(1));
    // Половина участников по алфавиту до адресов, половина после; адреса участниками не считаются.
    for (let n = 1; n < members; n += 1) add.run(`${n % 2 ? 'ats' : 'src'}-other:${n}`);
    for (let n = 0; n < members; n += 1) add.run(`https://example.com/big/${n}`);
    expect(finishPass(open({ mode: 'dry' }))).toMatchObject(expected);
    expect(finishPass(open())).toMatchObject(expected);
    expect(left()).toBe(expected.large);
  });

  it('отклики без ссылки на вакансию: dry называет число, on отказывает без решения', () => {
    const { database, open, left } = setup(1);
    database.exec('INSERT INTO applications (cluster_id) VALUES (NULL), (NULL)');
    expect(finishPass(open({ mode: 'dry' }))).toMatchObject({ unlinkedApplications: 2 });
    expect(() => open().step()).toThrow('applications without cluster_id: 2');
    expect(() => open({ acceptedUnlinked: 1 }).step()).toThrow('cluster_id: 2');
    expect(left()).toBe(1);
    expect(finishPass(open({ acceptedUnlinked: 2 }))).toMatchObject({ removed: 1 });
  });

  it('50 примеров взяты по всему проходу', () => {
    const { open } = setup(430);
    const { examples, removed } = finishPass(open({ mode: 'dry' }));
    expect(removed).toBe(430);
    expect(examples).toHaveLength(50);
    expect(new Set(examples).size).toBe(50);
    const numbers = examples.map((text) => Number(/:(\d+) /u.exec(text)?.[1]));
    const inPart = (from: number) => numbers.filter((n) => n > from && n <= from + 86).length;
    for (const from of [0, 86, 172, 258, 344]) expect(inPart(from)).toBeGreaterThanOrEqual(7);
  });

  it('не начинает, пока узкая таблица или ключи склеек не заполнены', () => {
    const { database, open, left } = setup(2);
    database.exec('UPDATE cluster_keys_backfill_state SET completed = 0');
    expect(() => open({ mode: 'dry' }).step()).toThrow('cluster keys');
    expect(() => open().step()).toThrow('cluster keys');
    expect(left()).toBe(2);
  });

  it.each([
    [undefined, 0],
    ['', 0],
    ['0', 0],
    ['5000', 5_000],
    ['-1', 0],
    ['1.5', 0],
    ['много', 0],
  ])('предел %s → %i', (value, expected) => expect(expiredPurgeLimit(value)).toBe(expected));
});
