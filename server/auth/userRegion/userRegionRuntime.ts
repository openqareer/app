import { DatabaseSync } from 'node:sqlite';
import type { FastifyRequest } from 'fastify';
import { usersDatabasePathOf } from '../../data/databaseOwners';
import type { CandidateStore } from '../../data/candidateStore';
import { currentIpCountryResolver } from './ipCountrySchedule';
import { createUserRegionService } from './userRegionService';
import { ensureUserRegionSchema, SqliteUserRegionStore } from './userRegionStore';
import { createCities } from '../../vacancies/vacancyCountry/cityCountry';
import { sqliteCities } from '../../vacancies/vacancyCountry/sqliteCities';
import { profileCountryOf, signalsFromRequest, type IpCountryResolver } from './userRegionSignals';

export interface UserRegionRuntimeDeps {
  readonly config: { readonly databasePath: string; readonly usersDatabasePath?: string };
  readonly candidateStore: Pick<CandidateStore, 'getSnapshot'>;
  /** Страна по IP из локальной базы; по умолчанию признака нет. */
  readonly ipCountryOf?: IpCountryResolver;
  /** Пул вакансий: валюты по id выбранных кластеров, отдельным запросом без JOIN через границу баз. */
  readonly multiSourceEngine?: { salaryCurrenciesOfClusters(clusterIds: readonly string[]): Record<string, number> };
}

const SELECTED_CLUSTERS_LIMIT = 200;

function openReadOnly(path: string): DatabaseSync | null {
  try {
    return new DatabaseSync(path, { readOnly: true });
  } catch {
    return null; // базы с городами нет: останутся названия стран
  }
}

function selectedClusterIds(database: DatabaseSync, candidateId: string): string[] {
  const ids = new Set<string>();
  for (const table of ['applications', 'vacancy_applications']) {
    try {
      const rows = database
        .prepare(`SELECT cluster_id FROM ${table} WHERE candidate_id = ? AND cluster_id IS NOT NULL LIMIT ?`)
        .all(candidateId, SELECTED_CLUSTERS_LIMIT) as Array<{ cluster_id: string }>;
      for (const row of rows) ids.add(row.cluster_id);
    } catch {
      /* таблицы может не быть в этой базе */
    }
  }
  return [...ids];
}

function vacancyCurrencies(
  deps: UserRegionRuntimeDeps,
  database: DatabaseSync,
  candidateId: string,
): Record<string, number> {
  const ids = selectedClusterIds(database, candidateId);
  if (!deps.multiSourceEngine || ids.length === 0) return {};
  try {
    return deps.multiSourceEngine.salaryCurrenciesOfClusters(ids);
  } catch {
    return {};
  }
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

/** Вызов после выдачи сессии: ждать не нужно, ошибок наружу нет. */
export function evaluateRegionAfterSignIn(
  deps: UserRegionRuntimeDeps,
  request: Pick<FastifyRequest, 'headers' | 'ip' | 'log'>,
  principal: { readonly candidate?: { readonly id?: string } | null; readonly email?: string | null },
  fallbackEmail?: string,
): void {
  void evaluateUserRegionFor(deps, request, {
    candidateId: principal.candidate?.id,
    email: principal.email ?? fallbackEmail,
  });
}

async function evaluateSafely(
  deps: UserRegionRuntimeDeps,
  request: Pick<FastifyRequest, 'headers' | 'ip' | 'log'> | null,
  trigger: RegionTrigger,
): Promise<void> {
  if (!trigger.candidateId) return;
  let database: DatabaseSync | null = null;
  let citiesDatabase: DatabaseSync | null = null;
  try {
    const usersPath = usersDatabasePathOf(deps.config);
    database = new DatabaseSync(usersPath);
    database.exec('PRAGMA foreign_keys = ON;');
    const hasCandidates = database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'candidates'").get();
    if (!hasCandidates) return; // таблицы кандидатов в этой базе нет: считать не для кого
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
      ipCountryOf: deps.ipCountryOf ?? currentIpCountryResolver(),
    });
    // Таблицу городов пишет обслуживание в основную базу; если пользователи в другой, читаем её оттуда.
    if (usersPath !== deps.config.databasePath) citiesDatabase = openReadOnly(deps.config.databasePath);
    const profileCountry = profileCountryOf(
      profileLocationOf(deps, trigger.candidateId),
      createCities(sqliteCities(citiesDatabase ?? database)),
    );
    await service.evaluate(
      trigger.candidateId,
      { ...base, profileCountry, vacancyCurrencies: vacancyCurrencies(deps, database, trigger.candidateId) },
      undefined,
      { force: trigger.force },
    );
  } catch (error) {
    request?.log.warn({ err: error }, 'user-region-evaluation-failed');
  } finally {
    for (const connection of [database, citiesDatabase]) {
      try {
        connection?.close();
      } catch {
        /* соединение уже закрыто */
      }
    }
  }
}
