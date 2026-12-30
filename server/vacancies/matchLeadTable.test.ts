import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MIGRATION_35,
  VACANCY_CLUSTER_INPUT_TABLE,
  VACANCY_POOL_INDEX_TABLE,
} from '../data/sqliteSchema';
import { backfillMatchFactsBatch, ensureMatchFacts } from './matchFactsTable';
import { nextLeadRows, scheduleMatchLead } from './matchLeadSchedule';
import { backfillMatchLeadBatch, ensureMatchLead, isMatchLeadReady } from './matchLeadTable';
import { buildSemanticMatchQuery, type SemanticMatchQueryInput } from './semanticMatchQuery';
import { rewriteSemanticAll } from './titleParse/semanticRewrite';

/**
 * B702/B940 (прод 30.12): общая подборка на 16 ролей читала 700–860 МБ и шла 35 с. Узкая таблица
 * руководящих вакансий отдаёт тот же набор в том же порядке.
 */
const PLACES = [
  'Москва',
  'Moscow, Russia',
  'Remote - US',
  'Berlin / Москва (hybrid)',
  'Dubai; UAE',
  null,
];
const SCOPES = [null, 'global', 'US', 'RU,EU'];
const FUNCTIONS = ['ops', 'eng', 'consulting', 'sales', 'finance'];
const TITLES = ['head of delivery', 'ai consultant', 'marketing lead', 'director'];
const LEVELS = [0, 1, 2, 3, 4, null];
const ROWS = 900;

let database: DatabaseSync;

beforeEach(() => {
  database = new DatabaseSync(':memory:');
  database.exec(MIGRATION_35);
  database.exec(VACANCY_POOL_INDEX_TABLE);
  database.exec(VACANCY_CLUSTER_INPUT_TABLE);
  ensureMatchFacts(database);
});

function addSemantic(id: string, code: string, level: number | null, title: string, ms: number) {
  database
    .prepare(
      `INSERT INTO vacancy_semantic (id, function_code, level_rank, title_key, published_ms, is_remote)
       VALUES (?,?,?,?,?,0)`,
    )
    .run(id, code, level, title, ms);
}

function seed(index: number): void {
  const id = `v${index}`;
  // Дат меньше, чем вакансий: порядок при равной дате тоже сверяется.
  const ms = 1_000 + ((index * 7) % 50);
  const level = LEVELS[index % LEVELS.length]!;
  const title = TITLES[(index >> 1) % TITLES.length]!;
  database
    .prepare(
      `INSERT INTO vacancy_pool_index
       (id, source_id, published_ms, observed_ms, is_active, is_remote, url, search_text, expired)
       VALUES (?,?,?,?,?,?,?,?,?)`,
    )
    .run(
      id,
      'src',
      ms,
      ms,
      index % 11 ? 1 : 0,
      index % 3 ? 0 : 1,
      `https://x/${id}`,
      id,
      index % 13 ? 0 : 1,
    );
  database.prepare('INSERT INTO vacancy_cluster_input (id, cluster_json) VALUES (?, ?)').run(
    id,
    JSON.stringify({
      id,
      location: PLACES[index % PLACES.length] ?? undefined,
      remoteScope: SCOPES[index % SCOPES.length] ?? undefined,
    }),
  );
  addSemantic(id, FUNCTIONS[index % FUNCTIONS.length]!, level, title, ms);
  if (index % 4 === 0)
    addSemantic(id, FUNCTIONS[(index + 1) % FUNCTIONS.length]!, level, title, ms);
}

const seedAll = (from = 0, to = ROWS) => {
  for (let index = from; index < to; index += 1) seed(index);
};

function backfillAll(rows = 70): void {
  while (!backfillMatchFactsBatch(database, rows).completed) {
    /* до конца пула */
  }
  ensureMatchLead(database);
  while (!backfillMatchLeadBatch(database, rows).completed) {
    /* до конца разбора */
  }
}

const vp: SemanticMatchQueryInput = {
  functionCodes: ['ops', 'eng', 'consulting'],
  levelRank: 3,
  levelFloorRank: 2,
  window: { fromMs: 0, toMs: 5_000 },
  preferRemote: true,
  limit: 4_000,
  geography: { cityNames: ['Москва', 'Moscow'], remote: true, remoteAreas: ['RU'] },
};
const CASES: ReadonlyArray<readonly [string, SemanticMatchQueryInput]> = [
  ['руководитель', vp],
  ['руководитель без географии, малый предел', { ...vp, geography: undefined, limit: 25 }],
  ['свой порог у функции', { ...vp, levelRank: 4, functionLevelFloors: { ops: 2, eng: 3 } }],
  [
    'руководитель с названной ролью специалиста',
    { ...vp, geography: undefined, functionSpecialistTitles: { consulting: ['ai consultant'] } },
  ],
  [
    'названная роль и малый предел',
    {
      ...vp,
      geography: undefined,
      limit: 30,
      functionSpecialistTitles: { consulting: ['ai consultant'], eng: ['ai consultant'] },
    },
  ],
  ['без предпочтения удалёнки', { ...vp, preferRemote: false, limit: 40 }],
  ['только места', { ...vp, projection: 'places' }],
  [
    'названная роль с географией',
    { ...vp, functionSpecialistTitles: { consulting: ['ai consultant'] } },
  ],
  ['другой список исключённых функций', { ...vp, functionCodes: ['ops', 'sales'] }],
  ['с грейдом', { ...vp, gradeRange: { min: 12, max: 14 } }],
  ['неизвестный уровень', { ...vp, levelRank: null }],
  ['уровень ниже таблицы', { ...vp, levelRank: 2, levelFloorRank: 1 }],
];

function answer(input: SemanticMatchQueryInput, lead: boolean): string[] {
  const { sql, params } = buildSemanticMatchQuery({ ...input, facts: true, lead });
  return (database.prepare(sql).all(...params) as { payload: string }[]).map((row) => row.payload);
}

const reads = (input: SemanticMatchQueryInput): boolean =>
  buildSemanticMatchQuery({ ...input, facts: true, lead: true }).sql.includes('vacancy_match_lead');

function expectSameAnswers(): void {
  for (const [name, input] of CASES) {
    const before = answer(input, false);
    expect(before.length, name).toBeGreaterThan(0);
    expect(answer(input, true), name).toEqual(before);
  }
}

/** Таблица после триггеров равна таблице, собранной заново. */
function expectFresh(): void {
  const read = () => database.prepare('SELECT * FROM vacancy_match_lead').all();
  const kept = read();
  database.exec(
    'DELETE FROM vacancy_match_lead; UPDATE vacancy_match_lead_state SET last_rowid = 0, completed = 0, end_rowid = (SELECT max(rowid) FROM vacancy_semantic)',
  );
  while (!backfillMatchLeadBatch(database, 500).completed) {
    /* до конца разбора */
  }
  expect(kept).toEqual(read());
}

describe('таблица руководящих вакансий (B702)', () => {
  it('отдаёт те же строки в том же порядке, что прежний запрос', () => {
    seedAll();
    database.exec(
      "INSERT INTO vacancy_grade VALUES ('director', 15, 17), ('head of delivery', 13, 14)",
    );
    backfillAll();
    expectSameAnswers();
  });

  it('читает из таблицы только руководителю; ниже её ступени остаётся прежний запрос', () => {
    expect(reads(vp)).toBe(true);
    expect(reads({ ...vp, levelRank: null })).toBe(false);
    expect(reads({ ...vp, levelRank: 2 })).toBe(false);
    expect(reads({ ...vp, functionLevelFloors: { eng: 1 } })).toBe(false);
  });

  it('отбор руководителю не читает разбор и факты', () => {
    seedAll();
    backfillAll();
    const { sql, params } = buildSemanticMatchQuery({ ...vp, facts: true, lead: true });
    const plan = (
      database.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...params) as { detail: string }[]
    )
      .map((row) => row.detail)
      .join('\n');
    expect(plan).toContain('SEARCH s USING PRIMARY KEY (function_code=?)');
    expect(plan).not.toMatch(/vacancy_semantic|vacancy_match_facts|vacancy_pool_index/u);
  });

  it('до конца заполнения не объявляется готовой', () => {
    seedAll();
    expect(isMatchLeadReady(database)).toBe(false);
    ensureMatchLead(database);
    backfillMatchLeadBatch(database, 50);
    expect(isMatchLeadReady(database)).toBe(false);
    backfillAll();
    expect(isMatchLeadReady(database)).toBe(true);
  });

  it('переразметка названий не отодвигает конец заполнения', () => {
    seedAll(0, 300);
    ensureMatchLead(database);
    const { last } = database.prepare('SELECT max(rowid) AS last FROM vacancy_semantic').get() as {
      last: number;
    };
    rewriteSemanticAll(database, 'director', { functions: ['ops'], levelRank: 3 });
    seedAll(300, 600);
    backfillMatchLeadBatch(database, last);
    expect(backfillMatchLeadBatch(database, 1).completed).toBe(true);
    backfillAll();
    expectSameAnswers();
    expectFresh();
  });

  it('держится за записями, пришедшими во время заполнения и после', () => {
    seedAll(0, 400);
    ensureMatchLead(database);
    backfillMatchLeadBatch(database, 200);
    seedAll(400, ROWS);
    database.exec("UPDATE vacancy_pool_index SET expired = 1 WHERE id IN ('v2', 'v303', 'v604')");
    database.exec(
      "UPDATE vacancy_pool_index SET published_ms = 4000, is_remote = 1 WHERE id = 'v3'",
    );
    database.exec("UPDATE vacancy_semantic SET published_ms = 4000 WHERE id IN ('v3', 'v8')");
    database.exec(
      `UPDATE vacancy_cluster_input SET cluster_json = '{"id":"v9","location":"Москва"}' WHERE id = 'v9'`,
    );
    backfillAll();
    expectSameAnswers();
    expectFresh();
  });

  it('новый разбор названия добавляет строку, убирает её и меняет функции', () => {
    seedAll(0, 60);
    backfillAll();
    const codes = (id: string) =>
      database
        .prepare(
          'SELECT function_code AS code, level_rank AS level FROM vacancy_match_lead WHERE id = ?',
        )
        .all(id);
    addSemantic('v1', 'finance', 1, 'one of a kind', 1_500);
    expect(codes('v1')).toEqual([]);
    rewriteSemanticAll(database, 'one of a kind', { functions: ['ops', 'sales'], levelRank: 3 });
    expect(codes('v1')).toEqual([
      { code: 'ops', level: 3 },
      { code: 'sales', level: 3 },
    ]);
    rewriteSemanticAll(database, 'one of a kind', { functions: ['ops'], levelRank: null });
    expect(codes('v1')).toEqual([{ code: 'ops', level: null }]);
    rewriteSemanticAll(database, 'one of a kind', { functions: ['ops'], levelRank: 0 });
    expect(codes('v1')).toEqual([]);
    expectFresh();
  });

  it('исключённая функция ниже ступени таблицы тоже отсекает вакансию', () => {
    seedAll(0, 60);
    backfillAll();
    const id = 'v3';
    addSemantic(id, 'ops', 3, 'director', 1_500);
    const shown = () =>
      answer({ ...vp, geography: undefined }, true)
        .join()
        .includes(`"id":"${id}"`);
    expect(shown()).toBe(false);
    database.exec(`DELETE FROM vacancy_semantic WHERE id = '${id}' AND function_code = 'sales'`);
    expect(shown()).toBe(true);
    addSemantic(id, 'finance', 0, 'accountant', 1_500);
    expect(shown()).toBe(false);
    expect(answer(vp, true)).toEqual(answer(vp, false));
    expectFresh();
  });

  it('REPLACE в разборе не оставляет прежней строки', () => {
    seedAll(0, 60);
    backfillAll();
    database.exec(
      `INSERT OR REPLACE INTO vacancy_semantic
       SELECT id, function_code, 0, title_key, published_ms, is_remote FROM vacancy_semantic WHERE id = 'v2'`,
    );
    expect(
      database.prepare("SELECT 1 FROM vacancy_match_lead WHERE id = 'v2'").get(),
    ).toBeUndefined();
    expectFresh();
  });

  it.each(['vacancy_pool_index', 'vacancy_semantic'])(
    'чистка снятых убирает строку: удаление из %s',
    (table) => {
      seedAll(0, 60);
      backfillAll();
      const count = () =>
        (
          database
            .prepare("SELECT count(*) AS n FROM vacancy_match_lead WHERE id IN ('v2', 'v3', 'v4')")
            .get() as { n: number }
        ).n;
      expect(count()).toBeGreaterThan(0);
      database.exec(`DELETE FROM ${table} WHERE id IN ('v2', 'v3', 'v4')`);
      expect(count()).toBe(0);
      expectFresh();
    },
  );

  it('окно порции подстраивается под 100 мс замка', () => {
    expect(nextLeadRows(1_000, 150)).toBe(500);
    expect(nextLeadRows(100, 900)).toBe(100);
    expect(nextLeadRows(1_000, 20)).toBe(1_250);
    expect(nextLeadRows(4_000, 1)).toBe(4_000);
    expect(nextLeadRows(1_000, 70)).toBe(1_000);
  });

  it('обслуживание ждёт, пока занято, и потом доводит таблицу до конца', () => {
    vi.useFakeTimers();
    try {
      seedAll();
      while (!backfillMatchFactsBatch(database, 500).completed) {
        /* до конца пула */
      }
      let reason: string | undefined = 'heavy-read';
      const log = { info: vi.fn(), error: vi.fn() };
      const stop = scheduleMatchLead(database, log, () => reason);
      vi.advanceTimersByTime(5 * 60_000);
      expect(isMatchLeadReady(database)).toBe(false);
      reason = undefined;
      vi.advanceTimersByTime(60_000);
      expect(isMatchLeadReady(database)).toBe(true);
      expect(log.error).not.toHaveBeenCalled();
      stop();
      expectSameAnswers();
    } finally {
      vi.useRealTimers();
    }
  });

  it('пять отказов записи подряд останавливают заполнение', () => {
    vi.useFakeTimers();
    try {
      const log = { info: vi.fn(), error: vi.fn() };
      const stop = scheduleMatchLead(database, log, () => {
        throw new Error('disk I/O error');
      });
      vi.advanceTimersByTime(24 * 60 * 60_000);
      expect(log.error).toHaveBeenCalledTimes(5);
      expect(log.error.mock.lastCall?.[0]).toMatchObject({ failures: 5, stopped: true });
      expect(isMatchLeadReady(database)).toBe(false);
      stop();
    } finally {
      vi.useRealTimers();
    }
  });
});
