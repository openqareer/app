import type { FastifyBaseLogger } from 'fastify';
import type { ServerConfig } from '../config';
import { createPgNodePool } from '../data/postgres/pgNodePool';
import { DEFAULT_PG_LIMITS, type PgPool, type PgSession } from '../data/postgres/pgPool';
import { notifyOwner } from '../notifications/ownerTelegram';
import { migrateMailSchema } from './mailSchema';
import { MailSeal } from './mailSeal';
import type { CandidateMailStore } from './mailStore';
import { forwardDue, type ForwardDeps } from './mailForward';
import { PostgresMailStore } from './postgresMailStore';
import { SqliteMailStore } from './sqliteMailStore';

const SWEEP_EVERY_MS = 30_000;
const TROUBLE_AFTER_MS = 10 * 60_000;
const ALERT_REPEAT_MS = 6 * 60 * 60_000;
const CONNECTIONS = 4;
const ALERT = 'Письма кандидатам openqareer задерживаются больше 10 минут: приёмник не отвечает или не может передать их серверу.';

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
  readonly alert: (text: string) => Promise<unknown>;
  readonly log: Pick<FastifyBaseLogger, 'error'>;
}

/** Один проход: пересылка, стирание просроченного, сообщение о задержке. Процессов может быть два. */
export async function sweepMail(deps: SweepDeps, clock: () => Date): Promise<void> {
  const failed = (step: string) => (error: unknown) =>
    deps.log.error({ step, errorName: error instanceof Error ? error.name : 'UnknownError' }, 'candidate-mail-sweep-failed');
  await forwardDue({ ...deps, onError: failed('forward') }, clock).catch(failed('forward'));
  const now = clock();
  await deps.store.expire(now).catch(failed('expire'));
  const since = new Date(now.getTime() - TROUBLE_AFTER_MS);
  const limits = { silentSince: since, waitingSince: since, alertedBefore: new Date(now.getTime() - ALERT_REPEAT_MS) };
  await deps.store
    .claimAlert(now, limits)
    .then((mine) => (mine ? deps.alert(ALERT) : undefined))
    .catch(failed('alert'));
}

/** Возвращает остановку. Проходы не накладываются: следующий ждёт окончания прежнего. */
export function startMailSweep(config: ServerConfig, deps: Omit<SweepDeps, 'alert'>): () => void {
  let timer: NodeJS.Timeout | undefined;
  let stopped = false;
  const run = async (): Promise<void> => {
    await sweepMail({ ...deps, alert: (text) => notifyOwner(config, text) }, () => new Date());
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
