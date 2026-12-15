import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPgNodePool } from './pgNodePool';
import {
  DEFAULT_PG_LIMITS,
  PgCommitOutcomeUnknownError,
  PgDeadlineError,
  PgSqlError,
  PgTransactionRolledBackError,
  uniqueViolationOf,
  type PgPool,
  type PgPoolOptions,
} from './pgPool';
import { startTcpProxy, type TcpProxy } from './tcpProxy';

/**
 * Сравнение драйверов на настоящем PostgreSQL (B859). Без `OQ_TEST_POSTGRES_URL` набор пропущен:
 * в CI он идёт против сервера PostgreSQL 16 (service container). Локально PGlite годится только
 * для быстрой проверки SQL, но не для таймаутов и обрывов.
 */
const URL_UNDER_TEST = process.env.OQ_TEST_POSTGRES_URL;

type Make = (options: PgPoolOptions) => Promise<PgPool>;
// Драйвер выбран по сравнению в CI (описание PR #1908): postgres.js при обрыве во время COMMIT
// сообщал об успехе, у pg все проверки ниже проходят. Остаётся один адаптер.
const DRIVERS: ReadonlyArray<readonly [string, Make]> = [['pg 8.23', async (o) => createPgNodePool(o)]];

const baseOptions = (urls: readonly string[], patch: Partial<PgPoolOptions> = {}): PgPoolOptions => ({
  ...DEFAULT_PG_LIMITS,
  urls,
  max: 1,
  connectTimeoutMs: 2_000,
  statementTimeoutMs: 800,
  lockTimeoutMs: 600,
  idleInTransactionTimeoutMs: 800,
  queryDeadlineMs: 1_500,
  ...patch,
});

describe.skipIf(!URL_UNDER_TEST)('драйверы PostgreSQL на настоящем сервере', () => {
  const url = URL_UNDER_TEST!;
  const table = `drv_${randomBytes(4).toString('hex')}`;
  let admin: PgPool;

  beforeAll(async () => {
    admin = await createPgNodePool(baseOptions([url], { max: 2, statementTimeoutMs: 5_000, queryDeadlineMs: 6_000 }));
    await admin.query(`CREATE TABLE ${table} (id INT PRIMARY KEY, v TEXT)`);
  });
  afterAll(async () => {
    await admin.query(`DROP TABLE IF EXISTS ${table}`);
    await admin.end();
  });

  describe.each(DRIVERS)('%s', (_name, make) => {
    const pools: PgPool[] = [];
    const proxies: TcpProxy[] = [];
    const open = async (urls: readonly string[], patch?: Partial<PgPoolOptions>) => {
      const pool = await make(baseOptions(urls, patch));
      pools.push(pool);
      return pool;
    };
    const through = async () => {
      const target = new URL(url);
      const proxy = await startTcpProxy(target.hostname, Number(target.port || 5432));
      proxies.push(proxy);
      const proxied = new URL(url);
      proxied.hostname = '127.0.0.1';
      proxied.port = String(proxy.port);
      return { proxy, url: proxied.toString() };
    };
    afterAll(async () => {
      await Promise.allSettled(pools.map((pool) => pool.end()));
      await Promise.allSettled(proxies.map((proxy) => proxy.kill()));
    });
    const pid = async (pool: PgPool) => (await pool.query<{ pid: number }>('SELECT pg_backend_pid() AS pid'))[0]!.pid;
    const id = () => Math.floor(Math.random() * 1_000_000_000);

    it('транзакция: commit фиксирует, ошибка откатывает', async () => {
      const pool = await open([url]);
      const a = id();
      await pool.transaction(async (tx) => {
        await tx.query(`INSERT INTO ${table} VALUES ($1, 'a')`, [a]);
      });
      const b = id();
      await expect(
        pool.transaction(async (tx) => {
          await tx.query(`INSERT INTO ${table} VALUES ($1, 'b')`, [b]);
          throw new Error('boom');
        }),
      ).rejects.toThrow('boom');
      const rows = await pool.query(`SELECT id FROM ${table} WHERE id IN ($1, $2)`, [a, b]);
      expect(rows.map((r) => (r as { id: number }).id)).toEqual([a]);
    });

    it('тело проглотило ошибку SQL: COMMIT вернул ROLLBACK, это ошибка, запись не сохранена', async () => {
      const pool = await open([url]);
      const a = id();
      await pool.query(`INSERT INTO ${table} VALUES ($1, 'first')`, [a]);
      const error = await pool
        .transaction(async (tx) => {
          await tx.query(`INSERT INTO ${table} VALUES ($1, 'ok')`, [id()]);
          await tx.query(`INSERT INTO ${table} VALUES ($1, 'dup')`, [a]).catch(() => undefined);
          return 'вернули результат как будто всё хорошо';
        })
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(PgTransactionRolledBackError);
      const rows = await pool.query(`SELECT v FROM ${table} WHERE id = $1`, [a]);
      expect(rows).toEqual([{ v: 'first' }]);
    });

    it('нарушение уникальности — PgSqlError 23505 с именем ограничения', async () => {
      const pool = await open([url]);
      const a = id();
      await pool.query(`INSERT INTO ${table} VALUES ($1, 'x')`, [a]);
      const error = await pool.query(`INSERT INTO ${table} VALUES ($1, 'y')`, [a]).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(PgSqlError);
      expect(uniqueViolationOf(error)?.constraint).toBe(`${table}_pkey`);
    });

    it('statement_timeout сервера обрывает запрос, соединение после этого живо', async () => {
      const pool = await open([url]);
      const started = Date.now();
      const error = await pool.query('SELECT pg_sleep(10)').catch((e: unknown) => e);
      expect(error).toBeInstanceOf(PgSqlError);
      expect((error as PgSqlError).code).toBe('57014');
      expect(Date.now() - started).toBeLessThan(2_500);
      expect(await pid(pool)).toBeGreaterThan(0);
    });

    it('lock_timeout: ожидание чужой блокировки обрывается', async () => {
      const pool = await open([url], { max: 2, idleInTransactionTimeoutMs: 10_000 });
      const a = id();
      await pool.query(`INSERT INTO ${table} VALUES ($1, 'l')`, [a]);
      let release!: () => void;
      const hold = new Promise<void>((resolve) => (release = resolve));
      const holder = pool.transaction(async (tx) => {
        await tx.query(`UPDATE ${table} SET v = 'held' WHERE id = $1`, [a]);
        await hold;
      });
      await new Promise((resolve) => setTimeout(resolve, 200));
      const error = await pool.query(`UPDATE ${table} SET v = 'late' WHERE id = $1`, [a]).catch((e: unknown) => e);
      release();
      await holder.catch(() => undefined);
      expect((error as PgSqlError).code).toBe('55P03');
    });

    it('зависший запрос (сеть молчит): срок клиента, соединение уничтожено, не вернулось в пул', async () => {
      const { proxy, url: proxied } = await through();
      const pool = await open([proxied], { statementTimeoutMs: 20_000 });
      const before = await pid(pool);
      proxy.blackhole();
      const started = Date.now();
      const error = await pool.query('SELECT 1').catch((e: unknown) => e);
      expect(error).toBeInstanceOf(PgDeadlineError);
      expect(Date.now() - started).toBeLessThan(4_000);
      // Новое соединение (через второй прокси) — другой процесс сервера, не прежний.
      const second = await through();
      const next = await open([second.url]);
      expect(await pid(next)).not.toBe(before);
    });

    it('обрыв во время COMMIT: исход неизвестен, повтор не делается, пул продолжает работать', async () => {
      const { proxy, url: proxied } = await through();
      const pool = await open([proxied]);
      const a = id();
      proxy.dropClientAfterNextCommit();
      const error = await pool
        .transaction(async (tx) => {
          await tx.query(`INSERT INTO ${table} VALUES ($1, 'c')`, [a]);
        })
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(PgCommitOutcomeUnknownError);
      const rows = await admin.query(`SELECT count(*)::int AS n FROM ${table} WHERE id = $1`, [a]);
      expect((rows[0] as { n: number }).n).toBeLessThanOrEqual(1);
      const again = await through();
      const healthy = await open([again.url]);
      expect(await pid(healthy)).toBeGreaterThan(0);
    });

    it('переключение основного: первый узел упал, запрос уходит на второй', async () => {
      const first = await through();
      const pool = await open([first.url, url], { connectTimeoutMs: 1_500 });
      const a = await pid(pool);
      await first.proxy.kill();
      let worked = false;
      for (let attempt = 0; attempt < 3 && !worked; attempt += 1) {
        worked = await pid(pool).then(
          (b) => b !== a,
          () => false,
        );
      }
      expect(worked).toBe(true);
    });

    it('недоступный узел не вешает запрос', async () => {
      const dead = new URL(url);
      dead.port = '1';
      const pool = await open([dead.toString()], { connectTimeoutMs: 1_000 });
      const started = Date.now();
      await expect(pool.query('SELECT 1')).rejects.toBeDefined();
      expect(Date.now() - started).toBeLessThan(4_000);
    });

    it('idle_in_transaction_session_timeout: забытая транзакция не держит соединение', async () => {
      const pool = await open([url]);
      const error = await pool
        .transaction(async (tx) => {
          await tx.query('SELECT 1');
          await new Promise((resolve) => setTimeout(resolve, 1_800));
          await tx.query('SELECT 2');
        })
        .catch((e: unknown) => e);
      expect(error).toBeDefined();
      const fresh = await open([url]);
      expect(await pid(fresh)).toBeGreaterThan(0);
    });
  });
});

describe('без флага PostgreSQL драйверы не загружаются', () => {
  it('в обычном коде запуска нет статического импорта драйверов', async () => {
    const { readFileSync } = await import('node:fs');
    for (const file of ['server/index.ts', 'server/app.ts', 'server/auth/authService.ts', 'server/auth/authServiceCore.ts']) {
      const source = readFileSync(file, 'utf8');
      expect(source).not.toMatch(/from ['"](pg|postgres|postgres-3)['"]/u);
      expect(source).not.toMatch(/data\/postgres\/(pgNodePool|postgresJsPool)/u);
    }
  });
});
