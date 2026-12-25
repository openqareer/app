import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MIGRATION_23, VACANCY_POOL_INDEX_TABLE } from '../../data/sqliteSchema';
import { BulkChannelUnavailable, type BulkLlmClient } from '../../providers/bulkLlmClient';
import { createBulkLlmRuntime } from '../../providers/bulkLlmRuntime';
import { SemanticBackfill } from './semanticBackfill';
import { BULK_MODEL_EXCLUDED_SOURCE_PREFIXES } from '../freehire/paidProcessingGate';
import { BulkTitleParser, TitleModelStep, type ModelTitleParser } from './modelTitleParser';

function database(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(MIGRATION_23);
  db.exec(VACANCY_POOL_INDEX_TABLE);
  return db;
}

function addVacancy(db: DatabaseSync, id: string, title: string): void {
  db.prepare(
    'INSERT INTO vacancy_pool (id, source_id, published_at, stored_at, payload) VALUES (?, ?, ?, ?, ?)',
  ).run(id, 'src', '2026-09-26', '2026-09-26', JSON.stringify({ id, title }));
  db.prepare(
    `INSERT INTO vacancy_pool_index
      (id, source_id, published_ms, observed_ms, is_active, is_remote, url, search_text, expired)
     VALUES (?, 'src', 1, 1, 1, 1, 'https://example.test', ?, 0)`,
  ).run(id, title.toLowerCase());
}

const NOW = Date.parse('2026-11-04T12:00:00Z');
const MINUTE = 60_000;
const answer = (titleKey: string) => ({ titleKey, functions: ['data'], levelRank: 0 }) as const;

function fakeClient(content: (input: string) => unknown) {
  const complete = vi.fn(async (request: { input: string }) => ({
    content: JSON.stringify(content(request.input)),
    model: 'z-ai/glm-5.3-flash',
    provider: 'Novita',
    usage: { cost: 0, promptTokens: 0, cachedTokens: 0, completionTokens: 0 },
  }));
  return { client: { complete } as unknown as BulkLlmClient, complete };
}

describe('BulkTitleParser', () => {
  it('sends the title-parse call and returns the answering model', async () => {
    const { client, complete } = fakeClient(() => ({ items: [answer('cto'), answer('alien')] }));
    const parser = new BulkTitleParser(client, () => NOW);

    const out = await parser.parse([{ titleKey: 'cto', sampleTitle: 'CTO' }]);

    expect(out).toEqual({ model: 'z-ai/glm-5.3-flash', results: [answer('cto')] });
    expect(complete.mock.calls[0]?.[0]).toMatchObject({
      task: 'title-parse',
      runId: 'title-parse:2026-11-04',
      dataClass: 'public',
      maxTokens: 4096,
      input: JSON.stringify([{ titleKey: 'cto', sampleTitle: 'CTO' }]),
    });
  });

  it('accepts an answer only with a decodable record; an unknown roleId is dropped', async () => {
    const { client, complete } = fakeClient(() => ({
      items: [{ titleKey: 'k', functions: ['eng'], levelRank: 1, roleId: 'made.up.role' }],
    }));
    const out = await new BulkTitleParser(client).parse([{ titleKey: 'k', sampleTitle: 'Lead' }]);
    expect(out.results).toEqual([{ titleKey: 'k', functions: ['eng'], levelRank: 1 }]);
    const accept = (complete.mock.calls[0]?.[0] as unknown as { accept: (c: string) => boolean })
      .accept;
    expect(accept('{broken')).toBe(false);
    expect(accept('{"items":[{"titleKey":"k","functions":["invented"],"levelRank":2}]}')).toBe(
      false,
    );
    expect(accept('{"items":[{"titleKey":"k","functions":["data"],"levelRank":null}]}')).toBe(true);
  });
});

describe('TitleModelStep (B267 S4)', () => {
  it('queues only uncertain rules parses and rewrites semantic rows with the model parse', async () => {
    const db = database();
    addVacancy(db, 'exact', 'Chief Technology Officer');
    addVacancy(db, 'unknown', 'Wibble Specialist');
    new SemanticBackfill(db).step(100);
    const parser: ModelTitleParser = {
      parse: async (items) => ({
        model: 'test-model',
        results: items.map((item) => answer(item.titleKey)),
      }),
    };
    const step = new TitleModelStep(db, parser, { dailyCalls: 10, maxWaitMs: 0 });

    const report = await step.run();

    expect(report).toMatchObject({ batches: 1, parsed: 1, refused: 0, frozen: 0 });
    expect(
      db
        .prepare("SELECT parsed_by FROM title_parse WHERE title_key = 'chief technology officer'")
        .get(),
    ).toEqual({ parsed_by: 'rules' });
    expect(
      db
        .prepare("SELECT parsed_by, model FROM title_parse WHERE title_key = 'wibble specialist'")
        .get(),
    ).toEqual({ parsed_by: 'model', model: 'test-model' });
    expect(
      db
        .prepare(
          "SELECT id, function_code, level_rank FROM vacancy_semantic WHERE title_key = 'wibble specialist'",
        )
        .all(),
    ).toEqual([{ id: 'unknown', function_code: 'data', level_rank: 0 }]);
  });

  const missing: ModelTitleParser = {
    // отказ: ответ успешный, но названия в нём нет
    parse: async () => ({ model: 'test-model', results: [answer('other title')] }),
  };

  it('freezes a key after three refused responses', async () => {
    const db = database();
    addVacancy(db, 'unknown', 'Wibble Specialist');
    new SemanticBackfill(db).step(100);
    const step = new TitleModelStep(db, missing, { dailyCalls: 10, maxBatches: 1, maxWaitMs: 0 });

    await step.run();
    await step.run();
    const third = await step.run();
    const fourth = await step.run();

    expect(third).toMatchObject({ refused: 1, frozen: 1 });
    expect(fourth).toMatchObject({ batches: 0, parsed: 0 });
  });

  it('stops at the UTC daily call cap and reports it once', async () => {
    const db = database();
    addVacancy(db, 'one', 'Wibble Specialist');
    addVacancy(db, 'two', 'Zibble Manager');
    new SemanticBackfill(db).step(100);
    const step = new TitleModelStep(db, missing, {
      dailyCalls: 1,
      maxBatches: 3,
      maxWaitMs: 0,
      now: () => Date.parse('2026-09-26T12:00:00Z'),
    });

    const first = await step.run();
    const second = await step.run();

    expect(first).toMatchObject({ batches: 1, callsToday: 1, dailyCapReached: true });
    expect(second).toMatchObject({ batches: 0, callsToday: 1, dailyCapReached: false });
  });
});

describe('TitleModelStep: отбор названий без прохода по всей таблице (B901)', () => {
  const silent: ModelTitleParser = { parse: async () => ({ model: 'm', results: [] }) };

  function addTitle(db: DatabaseSync, key: string, priority: number): void {
    db.prepare(
      `INSERT INTO title_parse (title_key, sample_title, functions, level_rank, parsed_by,
         taxonomy_version, priority, parsed_at) VALUES (?, ?, '["other"]', NULL, 'rules', 1, ?, 1)`,
    ).run(key, key, priority);
    addSemantic(db, key, key);
  }

  function addSemantic(db: DatabaseSync, id: string, key: string): void {
    db.prepare(
      `INSERT INTO vacancy_semantic (id, function_code, level_rank, title_key, published_ms, is_remote)
       VALUES (?, 'other', NULL, ?, 1, 1)`,
    ).run(id, key);
  }

  const queued = (db: DatabaseSync) =>
    db
      .prepare('SELECT title_key FROM title_parse_model_queue ORDER BY title_key')
      .all()
      .map((row) => row.title_key);

  it('шлёт только годные незамороженные названия в порядке приоритета', async () => {
    const db = database();
    const sent: string[] = [];
    const step = new TitleModelStep(
      db,
      {
        parse: async (items) => {
          sent.push(...items.map((item) => item.titleKey));
          return { model: 'm', results: items.map((item) => answer(item.titleKey)) };
        },
      },
      { dailyCalls: 10, maxBatches: 1, maxWaitMs: 0 },
    );
    addTitle(db, 'low', 1);
    addTitle(db, 'high', 9);
    addTitle(db, 'frozen', 9);
    addTitle(db, 'certain', 9);
    const enqueue = db.prepare(
      'INSERT INTO title_parse_model_queue (title_key, eligible, failures, frozen) VALUES (?, ?, 0, ?)',
    );
    enqueue.run('low', 1, 0);
    enqueue.run('high', 1, 0);
    enqueue.run('frozen', 1, 1);
    enqueue.run('certain', 0, 0);

    await step.run();

    expect(sent).toEqual(['high', 'low']);
  });

  it('берёт пачку со стороны очереди, а не проходом по title_parse', async () => {
    const db = database();
    const step = new TitleModelStep(db, silent, { dailyCalls: 10 });
    const prepare = vi.spyOn(db, 'prepare');

    await step.run();

    const batchSql = prepare.mock.calls.map(([sql]) => sql).find((sql) => sql.includes('LIMIT 40'));
    const plan = db.prepare(`EXPLAIN QUERY PLAN ${batchSql}`).all() as { detail: string }[];
    expect(plan.map((row) => row.detail).join('; ')).toContain('title_parse_model_ready');
    expect(plan.map((row) => row.detail).join('; ')).not.toContain('title_parse_queue');
  });

  it('пополняет очередь окнами по rowid и со временем обходит все названия по кругу', async () => {
    const db = database();
    const step = new TitleModelStep(db, silent, { dailyCalls: 10, seedWindow: 2 });
    for (const key of ['a', 'b', 'c', 'd', 'e']) addTitle(db, key, 0);

    await step.run();
    expect(queued(db)).toEqual(['a', 'b']);
    await step.run();
    await step.run();
    expect(queued(db)).toEqual(['a', 'b', 'c', 'd', 'e']);

    db.prepare("DELETE FROM title_parse_model_queue WHERE title_key = 'a'").run();
    await step.run();
    expect(queued(db)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('добавляет не больше 500 за проход и не теряет остаток окна', async () => {
    const db = database();
    // Без вызовов модели: пустой ответ поставил бы шаг на паузу.
    const step = new TitleModelStep(db, silent, { dailyCalls: 0 });
    for (let index = 0; index < 1_200; index += 1) addTitle(db, `t${index}`, 0);

    await step.run();
    expect(queued(db)).toHaveLength(500);
    await step.run();
    await step.run();
    expect(queued(db)).toHaveLength(1_200);
  });

  it('продолжает обход после перезапуска и начинает заново, когда отметка дальше конца таблицы', async () => {
    const db = database();
    const restart = () => new TitleModelStep(db, silent, { dailyCalls: 10, seedWindow: 2 });
    restart(); // конструктор создаёт таблицы разбора
    for (const key of ['a', 'b', 'c', 'd']) addTitle(db, key, 0);

    await restart().run();
    await restart().run();
    expect(queued(db)).toEqual(['a', 'b', 'c', 'd']);

    db.exec('DELETE FROM title_parse_model_queue; DELETE FROM title_parse');
    addTitle(db, 'z', 0);
    await restart().run();
    expect(queued(db)).toEqual(['z']);
  });

  describe('медленный обход ловит то, что мимо отметки', () => {
    const sweep = async (db: DatabaseSync, step: TitleModelStep) => {
      // Два прохода: дойти до конца таблицы и начать круг заново.
      await step.run();
      await step.run();
      return queued(db);
    };

    it('название записано раньше своей строки в vacancy_semantic', async () => {
      const db = database();
      const step = new TitleModelStep(db, silent, { dailyCalls: 10 });
      addTitle(db, 'early', 0);
      db.exec('DELETE FROM vacancy_semantic');
      await step.run();
      expect(queued(db)).toEqual([]);

      addSemantic(db, 'v1', 'early');
      expect(await sweep(db, step)).toEqual(['early']);
    });

    it('parsed_by вернулся в rules обновлением, rowid прежний', async () => {
      const db = database();
      const step = new TitleModelStep(db, silent, { dailyCalls: 10 });
      addTitle(db, 'back', 0);
      db.exec("UPDATE title_parse SET parsed_by = 'model'");
      await step.run();
      expect(queued(db)).toEqual([]);

      db.exec("UPDATE title_parse SET parsed_by = 'rules'");
      expect(await sweep(db, step)).toEqual(['back']);
    });

    it('сначала только исключённые вакансии, потом обычная', async () => {
      const db = database();
      const step = new TitleModelStep(db, silent, { dailyCalls: 10 });
      addTitle(db, 'mixed', 0);
      db.exec('DELETE FROM vacancy_semantic');
      addSemantic(db, `${BULK_MODEL_EXCLUDED_SOURCE_PREFIXES[0]}1`, 'mixed');
      await step.run();
      expect(queued(db)).toEqual([]);

      addSemantic(db, 'plain', 'mixed');
      expect(await sweep(db, step)).toEqual(['mixed']);
    });
  });

  it.each([
    ['мало годных: от очереди', 1_000, 'title_parse_model_ready'],
    ['много годных: по приоритету', 10, 'title_parse_queue'],
  ])('отдаёт тот же список, что прежний отбор; %s', async (_name, queueFirstLimit, index) => {
    const db = database();
    const sent: string[] = [];
    const step = new TitleModelStep(
      db,
      {
        parse: async (items) => {
          sent.push(...items.map((item) => item.titleKey));
          return { model: 'm', results: [] };
        },
      },
      { dailyCalls: 10, maxBatches: 1, maxWaitMs: 0, queueFirstLimit },
    );
    const enqueue = db.prepare(
      'INSERT INTO title_parse_model_queue (title_key, eligible, failures, frozen) VALUES (?, ?, 0, ?)',
    );
    for (let index = 0; index < 300; index += 1) {
      const key = `k${(index * 37) % 300}`;
      addTitle(db, key, index % 5);
      enqueue.run(key, index % 4 === 0 ? 0 : 1, index % 7 === 0 ? 1 : 0);
    }
    db.exec("UPDATE title_parse SET parsed_by = 'model' WHERE title_key IN ('k1', 'k2', 'k3')");
    const before = db
      .prepare(
        `SELECT p.title_key AS titleKey FROM title_parse p INDEXED BY title_parse_queue
         JOIN title_parse_model_queue q ON q.title_key = p.title_key
         WHERE p.parsed_by = 'rules' AND q.eligible = 1 AND q.frozen = 0
         ORDER BY p.priority DESC, p.title_key LIMIT 40`,
      )
      .all()
      .map((row) => row.titleKey);

    const prepare = vi.spyOn(db, 'prepare');
    await step.run();
    const batchSql = prepare.mock.calls.map(([sql]) => sql).find((sql) => sql.includes('LIMIT 40'));
    const plan = db.prepare(`EXPLAIN QUERY PLAN ${batchSql}`).all() as { detail: string }[];
    expect(plan[0]!.detail).toContain(index);

    expect(before).toHaveLength(40);
    expect(sent).toEqual(before);
  });
});

describe('TitleModelStep through the bulk channel', () => {
  const dirs: string[] = [];
  afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

  it('writes the spend row and stores the answering model, not a chain label', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'title-bulk-'));
    dirs.push(dir);
    const transport = vi.fn(async (_url: string, init?: RequestInit) => {
      const model = (JSON.parse(String(init?.body)) as { model: string }).model;
      return Response.json({
        model,
        provider: 'Novita',
        choices: [
          { message: { content: JSON.stringify({ items: [answer('wibble specialist')] }) } },
        ],
        usage: { cost: 0.001, prompt_tokens: 5, completion_tokens: 5 },
      });
    });
    const runtime = createBulkLlmRuntime({
      databasePath: join(dir, 'app.db'),
      env: {
        OPENQAREER_OPENROUTER_API_KEY: 'secret',
        OPENQAREER_BULK_LLM_ENABLED: 'true',
        OPENQAREER_BULK_LLM_RUN_USD: '0.1',
        OPENQAREER_BULK_LLM_DAY_USD: '0.1',
        OPENQAREER_BULK_LLM_TOTAL_USD: '0.1',
        OPENQAREER_BULK_LLM_REQUEST_USD: '0.06',
      },
      transport: transport as unknown as typeof fetch,
      delay: async () => undefined,
    });
    const db = database();
    addVacancy(db, 'a', 'Wibble Specialist');
    new SemanticBackfill(db).step(100);
    const step = new TitleModelStep(db, new BulkTitleParser(runtime.client!), { maxWaitMs: 0 });

    const report = await step.run();

    const spend = runtime.ledger.db
      .prepare("SELECT model, provider, status FROM bulk_llm_spend WHERE task = 'title-parse'")
      .all();
    runtime.close();
    expect(report).toMatchObject({ parsed: 1, titles: 1 });
    expect(spend).toHaveLength(1);
    expect(spend[0]).toMatchObject({ model: 'deepseek/deepseek-v4-flash', provider: 'Novita' });
    expect(
      db.prepare("SELECT model FROM title_parse WHERE title_key = 'wibble specialist'").get(),
    ).toEqual({ model: 'deepseek/deepseek-v4-flash' });
  });

  it.each([
    new BulkChannelUnavailable('all stages cooled'),
    new Error('Bulk budget exceeded'),
    new Error('Bulk answer rejected'),
  ])('a channel failure (%s) leaves failures and frozen alone', async (error) => {
    const db = database();
    addVacancy(db, 'a', 'Wibble Specialist');
    new SemanticBackfill(db).step(100);
    const client = {
      complete: vi.fn(async () => Promise.reject(error)),
    } as unknown as BulkLlmClient;
    const step = new TitleModelStep(db, new BulkTitleParser(client), { maxWaitMs: 0 });

    const report = await step.run();

    expect(report.failedCall).toBe(true);
    const row = db
      .prepare(
        "SELECT failures, frozen, last_failure FROM title_parse_model_queue WHERE title_key = 'wibble specialist'",
      )
      .get() as { failures: number; frozen: number; last_failure: string };
    expect(row).toMatchObject({ failures: 0, frozen: 0 });
    expect(row.last_failure).toMatch(/^call:/);
  });
});

describe('partial batch timer', () => {
  function setup(count: number) {
    const db = database();
    for (let index = 0; index < count; index += 1) {
      // digits would be stripped from the title key: spell the index with letters
      const word = [...String(index)].map((digit) => 'abcdefghij'[Number(digit)]).join('');
      addVacancy(db, `v${index}`, `Wibble ${word} Specialist`);
    }
    new SemanticBackfill(db).step(1_000);
    const sizes: number[] = [];
    const parser: ModelTitleParser = {
      parse: async (items) => {
        sizes.push(items.length);
        return { model: 'm', results: items.map((item) => answer(item.titleKey)) };
      },
    };
    const clock = { now: NOW };
    const make = () =>
      new TitleModelStep(db, parser, { maxBatches: 5, dailyCalls: 100, now: () => clock.now });
    return { db, sizes, clock, make };
  }

  it('holds 5 titles, then sends them after 30 minutes', async () => {
    const { sizes, clock, make } = setup(5);
    const step = make();

    const first = await step.run();
    clock.now += 29 * MINUTE;
    const second = await step.run();
    clock.now += MINUTE;
    const third = await step.run();

    expect(first).toMatchObject({ batches: 0, heldPartial: 5, titles: 0 });
    expect(second).toMatchObject({ batches: 0, heldPartial: 5 });
    expect(third).toMatchObject({ batches: 1, titles: 5, heldPartial: 0 });
    expect(sizes).toEqual([5]);
  });

  it('sends 40 titles at once', async () => {
    const { sizes, make } = setup(40);
    const report = await make().run();
    expect(sizes).toEqual([40]);
    expect(report).toMatchObject({ batches: 1, titles: 40, heldPartial: 0 });
  });

  it('a restart resets the wait', async () => {
    const { sizes, clock, make } = setup(5);
    await make().run();
    clock.now += 29 * MINUTE;
    const restarted = make();
    await restarted.run();
    clock.now += 2 * MINUTE;
    const held = await restarted.run();
    expect(sizes).toEqual([]);
    expect(held).toMatchObject({ batches: 0, heldPartial: 5 });
    clock.now += 30 * MINUTE;
    await restarted.run();
    expect(sizes).toEqual([5]);
  });

  it('the wait restarts after a partial batch is sent', async () => {
    const { db, sizes, clock, make } = setup(5);
    const step = make();
    await step.run();
    clock.now += 30 * MINUTE;
    await step.run();
    addVacancy(db, 'late', 'Zibble Manager');
    new SemanticBackfill(db).step(100);
    // B901: новое название попадает в очередь на ближайшем пополнении (раз в пять минут).
    clock.now += 5 * MINUTE;
    await step.run();
    expect(sizes).toEqual([5]);
    clock.now += 30 * MINUTE;
    await step.run();
    expect(sizes).toEqual([5, 1]);
  });
});
