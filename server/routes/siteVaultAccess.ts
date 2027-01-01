import { DatabaseSync } from 'node:sqlite';
import type { FastifyRequest } from 'fastify';
import { hashToken } from '../auth/authCoreUtils';
import { PostgresSiteVaultKeyRows } from '../auth/postgres/postgresSiteVaultKeyRows';
import { SiteVaultKeyStore } from '../auth/siteVaultKeys';
import { SqliteSiteVaultKeyRows } from '../auth/sqliteSiteVaultKeyRows';
import { userDirectoryFor } from '../auth/userDirectory';
import { usersPostgresPoolFor } from '../data/postgres/usersPostgresPool';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import type { RouteDeps } from './deps';
import { extractSessionToken } from './helpers';

type Deps = Pick<RouteDeps, 'config'>;
const stores = new WeakMap<RouteDeps['config'], SiteVaultKeyStore>();

/** Одно хранилище на конфигурацию. Почта для кодов не настроена — ключей нет и стирать нечего. */
export function siteVaultKeysFor({ config }: Deps): SiteVaultKeyStore | undefined {
  if (!config.candidateMail) return undefined;
  const existing = stores.get(config);
  if (existing) return existing;
  const pool = usersPostgresPoolFor(config);
  const rows = pool ? new PostgresSiteVaultKeyRows(pool) : new SqliteSiteVaultKeyRows(config.databasePath);
  const store = new SiteVaultKeyStore(rows, config.dataEncryptionKey);
  stores.set(config, store);
  return store;
}

export async function closeSiteVaultKeysFor({ config }: Deps): Promise<void> {
  const store = stores.get(config);
  stores.delete(config);
  await store?.close();
}

/**
 * Явные действия человека. Зовутся маршрутами до удаления сессий: после него устройство уже не узнать.
 * В самой службе входа этого нет: она снимает сессию и сама, например перед вторым фактором.
 * Сбой здесь выход и отзыв не останавливает: без сессии оставшийся ключ никто не получит.
 */
async function forget(deps: Deps, request: FastifyRequest, erase: (keys: SiteVaultKeyStore, tokenHash: string) => Promise<void>): Promise<void> {
  try {
    const keys = siteVaultKeysFor(deps);
    if (keys) await erase(keys, hashToken(extractSessionToken(request, deps.config)));
  } catch (error) {
    request.log.error({ errorName: error instanceof Error ? error.name : 'UnknownError' }, 'site-vault-keys-not-erased');
  }
}

export const forgetVaultsOfThisDevice = (deps: Deps, request: FastifyRequest): Promise<void> =>
  forget(deps, request, (keys, tokenHash) => keys.forgetThisDevice(tokenHash));

export const forgetVaultsOfOtherDevices = (deps: Deps, request: FastifyRequest): Promise<void> =>
  forget(deps, request, (keys, tokenHash) => keys.forgetOtherDevices(tokenHash));

export const forgetVaultsOfDevice = (deps: Deps, request: FastifyRequest, sessionId: string): Promise<void> =>
  forget(deps, request, (keys, tokenHash) => keys.forgetDevice(tokenHash, sessionId));

async function userIdOf({ config }: Deps, candidateId: string): Promise<string | undefined> {
  const database = new DatabaseSync(config.databasePath, { readOnly: true });
  try {
    applySqliteBusyTimeout(database);
    return (await userDirectoryFor(config, database).usersOfCandidates([candidateId])).get(candidateId)?.userId;
  } finally {
    database.close();
  }
}

export const forgetVaultsOfCandidate = (deps: Deps, request: FastifyRequest, candidateId: string): Promise<void> =>
  forget(deps, request, async (keys) => {
    const userId = await userIdOf(deps, candidateId);
    if (userId) await keys.forgetUser(userId);
  });
