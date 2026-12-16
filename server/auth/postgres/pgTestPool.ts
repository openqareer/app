import { randomBytes } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { createPgLiteTestPool } from '../../data/postgres/pgLiteTestPool';
import { createPgNodePool } from '../../data/postgres/pgNodePool';
import { DEFAULT_PG_LIMITS, type PgPool } from '../../data/postgres/pgPool';
import { migrateAccountSchemaPg } from './pgAccountSchema';

/** Пул для проверок на PostgreSQL: в CI настоящий сервер (`OQ_TEST_POSTGRES_URL`), локально PGlite. */
/** Пулы одного теста: 3 соединения на пул, закрываются в `afterEach` (иначе 53300 в CI). */
const CONNECTIONS_PER_TEST_POOL = 3;
const URL_UNDER_TEST = process.env.OQ_TEST_POSTGRES_URL;
const pools: PgPool[] = [];
let lite: Promise<PGlite> | null = null;

export async function freshPgPool(): Promise<PgPool> {
  const schema = `t_${randomBytes(5).toString('hex')}`;
  if (!URL_UNDER_TEST) {
    lite ??= PGlite.create();
    const db = await lite;
    await db.exec(`CREATE SCHEMA ${schema}; SET search_path TO ${schema};`);
    const pool = createPgLiteTestPool(db);
    await migrateAccountSchemaPg(pool);
    return pool;
  }
  const admin = createPgNodePool({ ...DEFAULT_PG_LIMITS, urls: [URL_UNDER_TEST], max: 1 });
  await admin.query(`CREATE SCHEMA ${schema}`);
  await admin.end();
  const url = new URL(URL_UNDER_TEST);
  url.searchParams.set('options', `-c search_path=${schema}`);
  const pool = createPgNodePool({ ...DEFAULT_PG_LIMITS, urls: [url.toString()], max: CONNECTIONS_PER_TEST_POOL });
  pools.push(pool);
  await migrateAccountSchemaPg(pool);
  return pool;
}

export async function closePgTestPools(): Promise<void> {
  await Promise.allSettled(pools.splice(0).map((pool) => pool.end()));
}

export async function closePgLite(): Promise<void> {
  if (lite) await (await lite).close();
  lite = null;
}
