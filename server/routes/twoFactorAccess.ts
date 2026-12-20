import type { FastifyReply, FastifyRequest } from 'fastify';
import { PostgresTwoFactorPersistence } from '../auth/postgres/postgresTwoFactorPersistence';
import { usersPostgresPoolFor } from '../data/postgres/usersPostgresPool';
import { SqliteTwoFactorPersistence } from '../auth/sqliteTwoFactorPersistence';
import { TwoFactorStore } from '../auth/twoFactorStore';
import type { RouteDeps } from './deps';

const stores = new WeakMap<RouteDeps['config'], TwoFactorStore>();

/** Одно хранилище на конфигурацию приложения; закрывается вместе с ним. */
export function twoFactorStoreFor(deps: Pick<RouteDeps, 'config'>): TwoFactorStore {
  const existing = stores.get(deps.config);
  if (existing) return existing;
  const pool = usersPostgresPoolFor(deps.config);
  const storage = pool
    ? new PostgresTwoFactorPersistence(pool)
    : new SqliteTwoFactorPersistence(deps.config.databasePath);
  const store = new TwoFactorStore(storage, deps.config.dataEncryptionKey);
  stores.set(deps.config, store);
  return store;
}

export async function closeTwoFactorStoreFor(deps: Pick<RouteDeps, 'config'>): Promise<void> {
  const store = stores.get(deps.config);
  stores.delete(deps.config);
  await store?.close();
}

/**
 * B401: пароль верный, но у пользователя включена защита — выданная сессия снимается, вместо неё
 * вызов на код и `true`: ответ уже отправлен. Без защиты `false`, и вход идёт ровно как раньше.
 * Возвращать `reply` отсюда нельзя: он thenable, и `await` дал бы вызывающему `undefined`.
 */
export async function twoFactorLoginGate(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
  authenticated: { readonly principal: { readonly userId: string }; readonly sessionToken: string },
  clientDeviceId: string | null,
): Promise<boolean> {
  const store = twoFactorStoreFor(deps);
  if (!(await store.isEnabled(authenticated.principal.userId))) return false;
  await deps.authService.logout(authenticated.sessionToken);
  const challenge = await store.createChallenge(
    authenticated.principal.userId,
    clientDeviceId,
    new Date(),
  );
  reply.send({
    data: { twoFactorRequired: true, challenge },
    meta: { requestId: request.id },
  });
  return true;
}
