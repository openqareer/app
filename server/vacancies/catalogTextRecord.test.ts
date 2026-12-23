import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { CatalogRuSummaryStore } from '../seo/catalogRuSummaryStore';
import { createFirstWindowMarks } from './catalogFirstWindowMarks';
import { createCatalogTextRecords, createTextRecordReport } from './catalogTextRecord';
import { withoutClosedRows } from './closedRows';
import { createDeadCardCloser } from './deadCardCloser';
import type { LinkProbeOutcome } from './linkLivenessProbe';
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

const records = () => createCatalogTextRecords(database, store);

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

  it('сняты все вакансии склейки — проход только отмечает, карточка на месте', () => {
    seed([founder, second]);
    const step = records();

    store.markExpired([founder.id, second.id], GONE_AT);

    expect(step.step()).toMatchObject({ replaced: 0, dead: 1 });
    expect(card()).toBeDefined();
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

    expect(step.step().dead).toBe(1);
  });

  it('участник без записи в пуле снятия не доказывает: карточка остаётся', () => {
    seed([founder, second]);
    const step = records();
    const before = card();
    purge(second.id);

    store.markExpired([founder.id], GONE_AT);

    expect(step.step()).toMatchObject({ replaced: 0, dead: 0 });
    expect(card()).toEqual(before);
  });

  it('неактивная, но не снятая запись снятия не доказывает', () => {
    seed([founder]);
    const step = records();

    database.prepare('UPDATE vacancy_pool_index SET is_active = 0 WHERE id = ?').run(founder.id);

    expect(step.step().dead).toBe(0);
  });

  it('лента работодателя показывала запись после снятия — карточка остаётся', () => {
    const listed = vacancy('ats-greenhouse-acme', text('Лента', 8));
    seed([listed]);
    const step = records();

    // Лента читала запись 01.12, а снята она числом раньше.
    store.markExpired([listed.id], '2026-11-20T00:00:00.000Z');

    expect(step.step().dead).toBe(0);
  });

  it('снята после последнего показа лентой — склейка отмечается', () => {
    const listed = vacancy('ats-greenhouse-acme', text('Лента', 8));
    seed([listed]);
    const step = records();

    store.markExpired([listed.id], new Date(Date.now() + 1_000).toISOString());

    expect(step.step().dead).toBe(1);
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

describe('B891: карточка без живых вакансий закрывается только после ответа «нет»', () => {
  const NO: LinkProbeOutcome = { status: 404 };

  /** Склейка из двух снятых вакансий, отмеченная проходом. */
  function deadCard(): void {
    seed([founder, second]);
    const step = records();
    store.markExpired([founder.id, second.id], GONE_AT);
    step.step();
  }

  function closer(answer: (url: string) => LinkProbeOutcome = () => NO, now = () => 0) {
    const asked: string[] = [];
    const step = createDeadCardCloser(
      database,
      store,
      async (url) => {
        asked.push(url);
        return answer(url);
      },
      { now, pause: async () => void asked.push('пауза') },
    );
    return { asked, step: () => step.step() };
  }

  it('все страницы склейки отвечают 404 — закрывается; перед каждым запросом пауза', async () => {
    deadCard();
    const { asked, step } = closer();

    expect(await step()).toBe('closed');

    expect(asked).toEqual(['пауза', founder.url, 'пауза', second.url]);
    expect(card()).toBeUndefined();
    expect(store.getCluster(CARD)).toBeUndefined();
    expect(await step()).toBe('idle');
  });

  it.each([{ status: 200 }, { status: 429 }, { error: 'timeout' }])(
    'ответ %o хотя бы одной страницы не подтверждает: карточка остаётся',
    async (other) => {
      deadCard();
      const { step } = closer((url) => (url === second.url ? other : NO));

      expect(await step()).toBe('kept');

      expect(store.getCluster(CARD)).toBeDefined();
    },
  );

  it('неподтверждённую спрашивают снова через сутки, а не сразу', async () => {
    deadCard();
    let time = 0;
    const { asked, step } = closer(
      () => ({ status: 429 }),
      () => time,
    );
    await step();

    expect(await step()).toBe('idle');
    time = 86_400_001;
    expect(await step()).toBe('kept');

    expect(asked.filter((entry) => entry !== 'пауза')).toHaveLength(2);
  });

  it('ожившая, пока спрашивали страницы, не закрывается', async () => {
    deadCard();
    const { step } = closer(() => {
      store.reinstateExpired([founder.id]);
      return NO;
    });

    expect(await step()).toBe('kept');

    expect(store.getCluster(CARD)).toBeDefined();
  });

  it('ожившую до проверки не спрашивают вовсе', async () => {
    deadCard();
    store.reinstateExpired([second.id]);
    const { asked, step } = closer();

    expect(await step()).toBe('kept');
    expect(await step()).toBe('idle');
    expect(asked).toEqual([]);
  });
});

describe('B891: выжимка карточки, чей текст пришёл после сведения', () => {
  const bare = vacancy('src-test-a', '');
  const arrived = { ...bare, fullDescription: text('Пришедшая', 8) };
  const receive = () => store.replaceSourceSlice(bare.provenance.sourceId, [arrived]);

  it('круг по каталогу берёт живую запись Oracle с пустой выжимкой и текстом в пуле', () => {
    const oracle = vacancy('ats-oracle-test', '');
    const full = { ...oracle, fullDescription: text('Пришедшая', 8) };
    seed([oracle]);
    store.replaceSourceSlice(oracle.provenance.sourceId, [full]);
    const summaryOf = () =>
      database.prepare('SELECT summary FROM catalog_entries').get() as { summary: string };
    expect(summaryOf().summary).toBe('');

    expect(records().step()).toMatchObject({ replaced: 1 });

    expect(summaryOf().summary).toBe(full.fullDescription.slice(0, 300));
  });

  it('остальные площадки круг не переписывает: пустых выжимок там сотни тысяч', () => {
    seed([bare]);
    receive();

    expect(records().step()).toMatchObject({ replaced: 0 });
    expect(card().summary).toBe('');
  });

  const queued = () => database.prepare('SELECT cluster_id FROM catalog_text_record_dirty').all();

  it('пришедший текст сразу даёт выжимку и не занимает срочную очередь', () => {
    seed([bare]);
    records().step();
    receive();

    store.textArrived(arrived.id);

    expect(card().summary).toBe(arrived.fullDescription.slice(0, 300));
    expect(queued()).toEqual([]);
  });

  it('текст участника, чью запись карточка не показывает, выжимку не подменяет', () => {
    const silent = vacancy('src-test-b', '');
    seed([bare, silent]);
    records().step();
    const spoken = { ...silent, fullDescription: text('Чужая', 8) };
    store.replaceSourceSlice(silent.provenance.sourceId, [spoken]);

    store.textArrived(spoken.id);

    expect(card().summary).toBe('');
    expect(queued()).toEqual([]);
  });

  it('без текста в пуле карточка не переписывается, и уже заполненная тоже', () => {
    seed([bare]);
    records().step();
    store.textArrived(bare.id);
    expect(card().summary).toBe('');
    receive();
    store.textArrived(arrived.id);
    store.replaceSourceSlice(bare.provenance.sourceId, [
      { ...bare, fullDescription: text('Другая', 8) },
    ]);

    store.textArrived(bare.id);

    expect(card().summary).toBe(arrived.fullDescription.slice(0, 300));
  });
});

describe('B891: замены — сначала видимые карточки, и это видно в журнале', () => {
  const other: UnifiedVacancy = {
    ...vacancy('src-test-x', text('Другая', 8)),
    title: 'Бухгалтер',
    company: 'Лютик',
    fingerprint: 'f2',
  };

  it('карточку первой страницы чинит первый же шаг: круг по каталогу до неё ещё не дошёл', () => {
    seed([other]);
    seed([founder, second]);
    const steps = createCatalogTextRecords(database, store, { windowRows: 1 });
    store.markExpired([founder.id], GONE_AT);
    // Снятое до появления триггеров: срочная очередь о нём не знает.
    database.exec('DELETE FROM catalog_text_record_dirty');

    const tally = steps.step();

    expect(tally).toMatchObject({ replaced: 1 });
    expect(tally.replaceMs).toBeGreaterThan(0);
    expect(card()).toMatchObject(pointsTo(second));
  });

  it('строка в журнале — раз в полчаса и при остановке, с ценой одной замены', () => {
    const lines: Record<string, unknown>[] = [];
    let at = 0;
    const report = createTextRecordReport({ info: (fields) => lines.push(fields) }, () => at);
    const tally = {
      checked: 5,
      swept: 4,
      more: true,
      replaced: 2,
      dead: 1,
      replaceMs: 30,
      maxReplaceMs: 20,
      passFinished: false,
    };

    report.add(tally);
    at = 29 * 60_000;
    report.add(tally);
    expect(lines).toEqual([]);

    at = 30 * 60_000;
    report.add(tally);
    expect(lines).toEqual([
      {
        checked: 15,
        swept: 12,
        slices: 3,
        replaced: 6,
        dead: 3,
        msPerReplaced: 15,
        maxReplaceMs: 20,
        passFinished: false,
      },
    ]);

    report.flush();
    expect(lines).toHaveLength(2);
  });
});

describe('B891: шаг делит время между очередью замен и кругом по каталогу', () => {
  const BUDGET_MS = 150;
  const WRITE_MS = 40;
  const indices = (count: number) => Array.from({ length: count }, (_, index) => index);

  /** Живая запись Oracle с пустой выжимкой и текстом в пуле: работа только для круга. */
  function seedBare(index: number): void {
    const stub = { ...vacancy(`ats-oracle-s${index}`, ''), title: `Бухгалтер ${index}` };
    seed([stub]);
    store.replaceSourceSlice(stub.provenance.sourceId, [
      { ...stub, fullDescription: text('Пришедшая', 8) },
    ]);
  }

  /** Две вакансии склейки; снятие основателя ставит карточку в срочную очередь. */
  function seedReplaceable(index: number): string {
    const title = `Аналитик ${index}`;
    const first = { ...vacancy(`src-test-q${index}`, text('Основатель', 8)), title };
    seed([first, { ...vacancy(`src-test-r${index}`, text('Вторая', 6)), title }]);
    return first.id;
  }

  /** Часы идут только во время записи карточки. */
  function timedRecords(windowRows?: number) {
    let clock = 0;
    const written: string[] = [];
    const steps = createCatalogTextRecords(
      database,
      {
        deleteCluster: (id) => store.deleteCluster(id),
        retargetClusterText: (cluster) => {
          clock += WRITE_MS;
          written.push(cluster.id);
          store.retargetClusterText(cluster);
        },
      },
      { now: () => clock, budgetMs: BUDGET_MS, windowRows },
    );
    const step = () => {
      const from = clock;
      written.length = 0;
      const { passFinished, more, swept: passed } = steps.step();
      return {
        passFinished,
        more,
        passed,
        written: [...written],
        elapsed: clock - from,
        swept: written.filter((id) => id.startsWith('cluster-ats-oracle')).length,
        queued: written.filter((id) => id.startsWith('cluster-src-test')).length,
      };
    };
    return step;
  }

  it('при непустой очереди круг берёт за шаг больше одной карточки, предел шага цел', () => {
    indices(4).forEach(seedBare);
    const founders = indices(8).map(seedReplaceable);
    const step = timedRecords();
    store.markExpired(founders, GONE_AT);

    const { swept, queued, elapsed } = step();

    expect(swept).toBeGreaterThan(1);
    expect(queued).toBeGreaterThan(1);
    expect(elapsed).toBeLessThanOrEqual(BUDGET_MS + WRITE_MS);
  });

  it('пустая очередь отдаёт всё время кругу: он читает следующие окна, пока есть время', () => {
    indices(6).forEach(seedBare);

    const { swept, elapsed } = timedRecords(1)();

    expect(swept).toBe(4);
    expect(elapsed).toBeLessThanOrEqual(BUDGET_MS + WRITE_MS);
  });

  it('по нескольким окнам круг идёт подряд: каждую карточку один раз и до конца', () => {
    indices(6).forEach(seedBare);
    const step = timedRecords(1);

    const first = step();
    const second = step();

    const written = [...first.written, ...second.written];
    expect(written).toHaveLength(6);
    expect(new Set(written).size).toBe(6);
    expect([first.passFinished, second.passFinished]).toEqual([false, true]);
  });

  it('доля говорит, осталась ли работа: круг не окончен или очередь не пуста', () => {
    const founders = indices(6).map(seedReplaceable);
    const step = timedRecords(1);
    // Круг идёт по окну в одну строку, пока не кончится каталог.
    expect(step()).toMatchObject({ more: false, passFinished: true, passed: 6 });
    store.markExpired(founders, GONE_AT);

    expect(step()).toMatchObject({ more: true, passed: 0 });
    expect(step()).toMatchObject({ more: false });
  });

  it('круг на суточной паузе отдаёт всё время очереди', () => {
    const founders = indices(6).map(seedReplaceable);
    const step = timedRecords();
    step();
    store.markExpired(founders, GONE_AT);

    const { queued, elapsed } = step();

    expect(queued).toBe(4);
    expect(elapsed).toBeLessThanOrEqual(BUDGET_MS + WRITE_MS);
  });
});
