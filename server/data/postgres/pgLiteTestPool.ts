import type { PGlite } from '@electric-sql/pglite';
import { PgSqlError, type PgParam, type PgPool, type PgSession } from './pgPool';

interface LiteError {
  readonly code?: string;
  readonly constraint?: string;
  readonly message?: string;
}

function normalize(error: unknown): unknown {
  const e = error as LiteError;
  if (typeof e?.code === 'string' && /^[0-9A-Z]{5}$/u.test(e.code)) {
    return new PgSqlError(e.message ?? 'postgres error', e.code, e.constraint ?? null, { cause: error });
  }
  return error;
}

/**
 * PostgreSQL в процессе (PGlite) только для быстрой локальной проверки SQL хранилищ. Сроки,
 * обрывы и параллельные соединения он не проверяет — это делает набор на настоящем сервере в CI.
 */
export function createPgLiteTestPool(db: PGlite): PgPool {
  const sessionOn = (runner: Pick<PGlite, 'query'>): PgSession => ({
    async query<T extends object>(text: string, params: readonly PgParam[] = []): Promise<readonly T[]> {
      try {
        return (await runner.query<T>(text, [...params])).rows;
      } catch (error) {
        throw normalize(error);
      }
    },
  });
  return {
    query: (text, params) => sessionOn(db).query(text, params),
    async transaction<T>(body: (tx: PgSession) => Promise<T>): Promise<T> {
      try {
        return await db.transaction((tx) => body(sessionOn(tx)));
      } catch (error) {
        throw normalize(error);
      }
    },
    end: async () => undefined,
  };
}
