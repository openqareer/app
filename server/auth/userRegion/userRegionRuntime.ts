import { DatabaseSync } from 'node:sqlite';
import type { FastifyRequest } from 'fastify';
import { usersDatabasePathOf } from '../../data/databaseOwners';
import type { CandidateStore } from '../../data/candidateStore';
import { createUserRegionService } from './userRegionService';
import { ensureUserRegionSchema, SqliteUserRegionStore } from './userRegionStore';
import { profileCountryOf, signalsFromRequest, type IpCountryResolver } from './userRegionSignals';

export interface UserRegionRuntimeDeps {
  readonly config: { readonly databasePath: string; readonly usersDatabasePath?: string };
  readonly candidateStore: Pick<CandidateStore, 'getSnapshot'>;
  /** Страна по IP из локальной базы; по умолчанию признака нет. */
  readonly ipCountryOf?: IpCountryResolver;
}

export interface RegionTrigger {
  readonly candidateId: string | null | undefined;
  readonly email?: string | null;
  /** После импорта резюме считаем сразу, не дожидаясь суток. */
  readonly force?: boolean;
}

function profileLocationOf(deps: UserRegionRuntimeDeps, candidateId: string): string | null {
  try {
    return deps.candidateStore.getSnapshot(candidateId).resume?.draft?.candidate.contact?.location ?? null;
  } catch {
    return null;
  }
}

/**
 * B861: считает регион после регистрации, входа и импорта резюме. Ничего не бросает и ничего не
 * возвращает вызывающему: на ответ пользователю расчёт не влияет. Соединение короткое.
 */
export async function evaluateUserRegionFor(
  deps: UserRegionRuntimeDeps,
  request: Pick<FastifyRequest, 'headers' | 'ip' | 'log'> | null,
  trigger: RegionTrigger,
): Promise<void> {
  try {
    await evaluateSafely(deps, request, trigger);
  } catch {
    /* расчёт региона не должен ничего ломать; подробности уже в журнале */
  }
}

async function evaluateSafely(
  deps: UserRegionRuntimeDeps,
  request: Pick<FastifyRequest, 'headers' | 'ip' | 'log'> | null,
  trigger: RegionTrigger,
): Promise<void> {
  if (!trigger.candidateId) return;
  let database: DatabaseSync | null = null;
  try {
    database = new DatabaseSync(usersDatabasePathOf(deps.config));
    database.exec('PRAGMA foreign_keys = ON;');
    ensureUserRegionSchema(database);
    const store = new SqliteUserRegionStore(database);
    const service = createUserRegionService({
      store,
      onError: (error) => request?.log.warn({ err: error }, 'user-region-evaluation-failed'),
    });
    if (!service.due(trigger.candidateId, undefined, trigger.force)) return;
    const acceptLanguage = request?.headers['accept-language'];
    const base = signalsFromRequest({
      acceptLanguage: typeof acceptLanguage === 'string' ? acceptLanguage : null,
      ip: request?.ip ?? null,
      email: trigger.email ?? null,
      ipCountryOf: deps.ipCountryOf,
    });
    const profileCountry = profileCountryOf(profileLocationOf(deps, trigger.candidateId));
    await service.evaluate(trigger.candidateId, { ...base, profileCountry }, undefined, { force: trigger.force });
  } catch (error) {
    request?.log.warn({ err: error }, 'user-region-evaluation-failed');
  } finally {
    try {
      database?.close();
    } catch {
      /* соединение уже закрыто */
    }
  }
}
