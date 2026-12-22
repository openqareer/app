import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { CatalogRuSummaryStore } from '../seo/catalogRuSummaryStore';
import { createFirstWindowMarks } from './catalogFirstWindowMarks';
import { createCatalogTextRecords } from './catalogTextRecord';
import { withoutClosedRows } from './closedRows';
import type { MatchedVacancyItem } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy, mergeVacancyIntoCluster } from './vacancyDeduplicator';

const GONE_AT = '2026-12-10T00:00:00.000Z';

const text = (mark: string, repeats: number) =>
  `${mark}: обязанности и требования к кандидату на эту должность. `.repeat(repeats);

function vacancy(source: string, description: string, fullDescription?: string): UnifiedVacancy {
  const url = `https://example.com/${source}`;
  return {
    id: `${source}:1`,
    fingerprint: 'f1',
    title: 'Аналитик',
    company: 'Ромашка',
    location: 'Москва',
    description,
    ...(fullDescription ? { fullDescription } : {}),
    requiredSkills: [],
    isRemote: false,
    url,
    publishedAt: '2026-12-01T00:00:00.000Z',
    status: 'active',
    provenance: {
      sourceType: 'json_api',
      sourceId: source,
      sourceName: source,
      externalId: '1',
      sourceUrl: url,
      observedAt: '2026-12-01T00:00:00.000Z',
    },
  };
}

const founder = vacancy('src-test-a', text('Основатель', 8));
const second = vacancy('src-test-b', text('Вторая', 2), text('Вторая', 6));
const fullest = vacancy('src-test-c', text('Полная', 2), text('Полная', 20));
const CARD = `cluster-${founder.id}`;

let directory = '';
let store: SqliteVacancyPoolStore;
let database: DatabaseSync;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'text-record-'));
  const databasePath = join(directory, 'pool.db');
  store = new SqliteVacancyPoolStore({ databasePath });
  database = new DatabaseSync(databasePath);
});

afterEach(() => {
  database.close();
  store.close();
  rmSync(directory, { recursive: true, force: true });
});

function seed(members: readonly UnifiedVacancy[]): void {
  const [first, ...rest] = members;
  const cluster = createClusterFromVacancy(first!);
  for (const member of rest) mergeVacancyIntoCluster(cluster, member);
  for (const member of members) store.replaceSourceSlice(member.provenance.sourceId, [member]);
  store.saveClusters([cluster]);
}

const records = () => createCatalogTextRecords(database, store, { closeDead: true });

const card = () =>
  database
    .prepare(
      `SELECT entry_key, path, summary, source_url, source_name FROM catalog_entries
        WHERE cluster_id = ?`,
    )
    .get(CARD) as Record<string, string>;

const pointsTo = (record: UnifiedVacancy) => ({
  summary: (record.fullDescription ?? record.description).slice(0, 300),
  source_url: record.url,
  source_name: record.provenance.sourceName,
});

/** Чистка B878 уносит строки пула целиком. */
function purge(id: string): void {
  database.prepare('DELETE FROM vacancy_pool_index WHERE id = ?').run(id);
  database.prepare('DELETE FROM vacancy_pool WHERE id = ?').run(id);
}

describe('B891: у склейки нет живой основной вакансии, а другая жива', () => {
  it('снятие основателя переносит выжимку и ссылку на живую, адрес прежний', () => {
    seed([founder, second]);
    const step = records();
    // Адрес в списках мог быть построен по прежнему названию: замена его не пересчитывает.
    database.prepare('UPDATE catalog_entries SET path = ?').run('/vacancies/job/prezhnij-adres');
    const before = card();

    store.markExpired([founder.id], GONE_AT);
    step.step();

    expect(card()).toMatchObject({
      ...pointsTo(second),
      entry_key: before.entry_key,
      path: before.path,
    });
    expect(store.getCluster(CARD)?.textRecordId).toBe(second.id);
  });

  it('удаление чисткой тоже переносит', () => {
    seed([founder, second]);
    const step = records();

    purge(founder.id);
    step.step();

    expect(card()).toMatchObject(pointsTo(second));
  });

  it('снятые до появления таблицы находит обход каталога', () => {
    seed([founder, second]);
    store.markExpired([founder.id], GONE_AT);

    const tally = records().step();

    expect(tally).toMatchObject({ replaced: 1, passFinished: true });
    expect(card()).toMatchObject(pointsTo(second));
  });

  it('из живых берётся самый полный текст, а когда снят и он — следующий', () => {
    seed([founder, second, fullest]);
    const step = records();

    store.markExpired([founder.id], GONE_AT);
    step.step();
    expect(store.getCluster(CARD)?.textRecordId).toBe(fullest.id);

    store.markExpired([fullest.id], GONE_AT);
    step.step();
    expect(card()).toMatchObject(pointsTo(second));
    expect(store.getCluster(CARD)?.textRecordId).toBe(second.id);
  });

  it('живой основатель остаётся на месте', () => {
    seed([founder, fullest]);
    const step = records();
    const before = card();

    store.markExpired([fullest.id], GONE_AT);

    expect(step.step().replaced).toBe(0);
    expect(card()).toEqual(before);
  });

  it('сняты все вакансии склейки — карточка закрывается', () => {
    seed([founder, second]);
    const step = records();

    store.markExpired([founder.id, second.id], GONE_AT);

    expect(step.step()).toMatchObject({ replaced: 0, closed: 1 });
    expect(card()).toBeUndefined();
    expect(store.getCluster(CARD)).toBeUndefined();
  });

  it('без флага закрытия карточка остаётся, а замена идёт', () => {
    seed([founder, second]);
    const step = createCatalogTextRecords(database, store);

    store.markExpired([founder.id], GONE_AT);
    expect(step.step()).toMatchObject({ replaced: 1, closed: 0 });

    store.markExpired([second.id], GONE_AT);
    expect(step.step()).toMatchObject({ closed: 0 });
    expect(store.getCluster(CARD)).toBeDefined();
  });

  it('вычищенная чисткой вакансия — тоже снятая', () => {
    seed([founder]);
    const step = records();
    database
      .prepare(
        `INSERT INTO vacancy_pool_gone (id, expired_at, first_seen_ms, record) VALUES (?, ?, 0, '{}')`,
      )
      .run(founder.id, GONE_AT);

    purge(founder.id);

    expect(step.step().closed).toBe(1);
    expect(card()).toBeUndefined();
  });

  it('участник без записи в пуле снятия не доказывает: карточка остаётся', () => {
    seed([founder, second]);
    const step = records();
    const before = card();
    purge(second.id);

    store.markExpired([founder.id], GONE_AT);

    expect(step.step()).toMatchObject({ replaced: 0, closed: 0 });
    expect(card()).toEqual(before);
  });

  it('неактивная, но не снятая запись снятия не доказывает', () => {
    seed([founder]);
    const step = records();

    database.prepare('UPDATE vacancy_pool_index SET is_active = 0 WHERE id = ?').run(founder.id);

    expect(step.step().closed).toBe(0);
    expect(card()).toBeDefined();
  });

  it('лента работодателя показывала запись после снятия — карточка остаётся', () => {
    const listed = vacancy('ats-greenhouse-acme', text('Лента', 8));
    seed([listed]);
    const step = records();

    // Лента читала запись 01.12, а снята она числом раньше.
    store.markExpired([listed.id], '2026-11-20T00:00:00.000Z');

    expect(step.step().closed).toBe(0);
    expect(store.getCluster(`cluster-${listed.id}`)).toBeDefined();
  });

  it('снята после последнего показа лентой — карточка закрывается', () => {
    const listed = vacancy('ats-greenhouse-acme', text('Лента', 8));
    seed([listed]);
    const step = records();

    store.markExpired([listed.id], new Date(Date.now() + 1_000).toISOString());

    expect(step.step().closed).toBe(1);
    expect(store.getCluster(`cluster-${listed.id}`)).toBeUndefined();
  });

  it('занятая база не откладывает замену до следующего круга', () => {
    seed([founder, second]);
    let busy = true;
    const step = createCatalogTextRecords(database, {
      deleteCluster: (id) => store.deleteCluster(id),
      retargetClusterText: (cluster) => {
        if (busy) {
          throw Object.assign(new Error('database is locked'), {
            code: 'ERR_SQLITE_ERROR',
            errcode: 5,
          });
        }
        store.retargetClusterText(cluster);
      },
    });
    step.step();
    store.markExpired([founder.id], GONE_AT);
    expect(() => step.step()).toThrow('database is locked');

    busy = false;

    expect(step.step().replaced).toBe(1);
    expect(card()).toMatchObject(pointsTo(second));
  });

  it('отметка «только выдержка» уходит, когда у живой вакансии полный текст', () => {
    const stub = vacancy('src-test-a', 'about us we serve food and show up every day');
    seed([stub, second]);
    createFirstWindowMarks(database).step(1_000);
    expect([...store.catalogClustersWithoutText([CARD])]).toEqual([CARD]);
    const step = records();

    store.markExpired([stub.id], GONE_AT);
    step.step();

    expect(store.catalogClustersWithoutText([CARD]).size).toBe(0);
  });

  it('русская сводка пишется по тексту живой вакансии, а не по обрывку', () => {
    seed([founder, second]);
    const step = records();
    store.markExpired([founder.id], GONE_AT);
    step.step();

    const summaries = new CatalogRuSummaryStore(database);
    const source = summaries.sourceText({ clusterId: CARD, snippet: 'обрывок' });

    expect(source).toBe(second.fullDescription?.trim());
  });

  it('снятый основатель не убирает строку из подборки, пока жива заменившая', () => {
    seed([founder, second]);
    const step = records();
    store.markExpired([founder.id], GONE_AT);
    step.step();
    // Площадки основателя в склейке уже нет: у строки один источник.
    const stored = store.getCluster(CARD)!;
    const row = {
      cluster: { ...stored, sources: [second.provenance] },
    } as unknown as MatchedVacancyItem;

    expect(withoutClosedRows([row], new Set([founder.id]))).toHaveLength(1);
    expect(withoutClosedRows([row], new Set([second.id]))).toHaveLength(0);
  });
});
