import type { FastifyBaseLogger } from 'fastify';
import type { ServerConfig } from '../config';
import { createPgNodePool } from '../data/postgres/pgNodePool';
import { DEFAULT_PG_LIMITS, type PgPool, type PgSession } from '../data/postgres/pgPool';
import { migrateMailSchema } from './mailSchema';
import { MailSeal } from './mailSeal';
import type { CandidateMailStore } from './mailStore';
import { forwardDue, type ForwardDeps } from './mailForward';
import type { MailProbe } from './mailProbe';
import { PostgresMailStore } from './postgresMailStore';
import { SqliteMailStore } from './sqliteMailStore';

const SWEEP_EVERY_MS = 30_000;
const CONNECTIONS = 4;

/** Соединение и схема — при первом обращении: база писем не задерживает запуск сервера. */
function deferredPool(urls: readonly string[]): PgPool {
  let ready: Promise<PgPool> | null = null;
  const open = (): Promise<PgPool> => {
    ready ??= (async () => {
      const pool = createPgNodePool({ ...DEFAULT_PG_LIMITS, max: CONNECTIONS, urls, applicationName: 'openqareer-mail' });
      try {
        await migrateMailSchema(pool);
        return pool;
      } catch (error) {
        await pool.end();
        throw error;
      }
    })().catch((error: unknown) => {
      ready = null; // Один сбой соединения не выключает письма до перезапуска.
      throw error;
    });
    return ready;
  };
  return {
    query: async (text, params) => (await open()).query(text, params),
    transaction: async <T>(body: (tx: PgSession) => Promise<T>) => (await open()).transaction(body),
    end: async () => {
      if (ready) await (await ready).end();
    },
  };
}

export function candidateMailStoreFor(config: ServerConfig): CandidateMailStore | undefined {
  if (!config.candidateMail) return undefined;
  const { storage } = config.candidateMail;
  const seal = new MailSeal(config.dataEncryptionKey);
  return storage.kind === 'sqlite' ? new SqliteMailStore(storage.path, seal) : new PostgresMailStore(deferredPool(storage.urls), seal);
}

export interface SweepDeps extends Omit<ForwardDeps, 'onError'> {
  readonly log: Pick<FastifyBaseLogger, 'error'>;
  /** Не задано — проверочное письмо не отправляется. */
  readonly probe?: MailProbe;
}

/** Один проход: пересылка и стирание просроченного. Процессов может быть два. */
export async function sweepMail(deps: SweepDeps, clock: () => Date): Promise<void> {
  const failed = (step: string) => (error: unknown) =>
    deps.log.error({ step, errorName: error instanceof Error ? error.name : 'UnknownError' }, 'candidate-mail-sweep-failed');
  await forwardDue({ ...deps, onError: failed('forward') }, clock).catch(failed('forward'));
  await deps.store.expire(clock()).catch(failed('expire'));
  await deps.probe?.(clock()).catch(failed('probe'));
}

/** Возвращает остановку. Проходы не накладываются: следующий ждёт окончания прежнего. */
export function startMailSweep(deps: SweepDeps): () => void {
  let timer: NodeJS.Timeout | undefined;
  let stopped = false;
  const run = async (): Promise<void> => {
    await sweepMail(deps, () => new Date());
    plan();
  };
  const plan = (): void => {
    if (stopped) return;
    timer = setTimeout(() => void run(), SWEEP_EVERY_MS);
    timer.unref();
  };
  plan();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
