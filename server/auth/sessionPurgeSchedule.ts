import type { DatabaseSync } from 'node:sqlite';
import type { PgPool } from '../data/postgres/pgPool';
import { errorCodeOf } from './authErrorLog';
import { purgeExpiredSessions, type SessionDeletionLog } from './sessionRepository';

const FIRST_RUN_DELAY_MS = 60_000;
const PURGE_EVERY_MS = 60 * 60_000;

/** Удаляет истёкшие сессии и возвращает их число. */
export type SessionPurge = (now: Date) => Promise<number> | number;

export const sqliteSessionPurge =
  (database: DatabaseSync): SessionPurge =>
  (now) =>
    purgeExpiredSessions(database, now);

/** То же на PostgreSQL (флаг `OPENQAREER_USERS_DB`): без уборки сессии с IP жили бы до чьего-то нового входа. */
export const postgresSessionPurge =
  (pool: PgPool): SessionPurge =>
  async (now) =>
    (await pool.query('DELETE FROM sessions WHERE expires_at <= $1 RETURNING token_hash', [now.toISOString()])).length;

/** B843: без новых входов истёкшие сессии (а с ними IP) иначе лежали бы в базе. */
export function scheduleSessionPurge(
  purge: SessionPurge,
  log: SessionDeletionLog & { error(fields: Record<string, unknown>, message: string): void },
): () => void {
  const run = async () => {
    try {
      const deleted = await purge(new Date());
      if (deleted > 0) log.info({ reason: 'expired', deleted }, 'auth-sessions-deleted');
    } catch (error) {
      log.error({ errorName: errorCodeOf(error) }, 'session-purge-failed');
    }
  };
  const first = setTimeout(() => void run(), FIRST_RUN_DELAY_MS);
  const repeat = setInterval(() => void run(), PURGE_EVERY_MS);
  first.unref();
  repeat.unref();
  return () => {
    clearTimeout(first);
    clearInterval(repeat);
  };
}
