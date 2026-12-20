import { AsyncLocalStorage } from 'node:async_hooks';
import type { FastifyInstance } from 'fastify';
import type { CandidateAccount } from './candidateAccount';

/**
 * Аккаунт кандидата для синхронных ворот тарифа при хранилище пользователей в PostgreSQL.
 * Читается один раз на запрос в `authenticateCandidate` и лежит в держателе запроса вместе с `candidateId`:
 * ворота берут только аккаунт того кандидата, о котором спрашивают, чужой id — промах.
 */
export type AccountReader = (candidateId: string, now: string) => Promise<CandidateAccount | null>;

interface Holder {
  readonly read: AccountReader | undefined;
  readonly accounts: Map<string, CandidateAccount | null>;
  closed: boolean;
}

const storage = new AsyncLocalStorage<Holder>();

const newHolder = (read: AccountReader | undefined): Holder => ({ read, accounts: new Map(), closed: false });

/**
 * onRequest создаёт держатель через `storage.run(holder, done)`: значение доходит до обработчика;
 * onResponse закрывает его, фон, запущенный из запроса, держателя больше не видит. Наполняет держатель `warmAccount`.
 */
export function registerAccountContext(app: FastifyInstance, readerOf: () => AccountReader | undefined): void {
  app.addHook('onRequest', (_request, _reply, done) => storage.run(newHolder(readerOf()), done));
  app.addHook('onResponse', async () => {
    const holder = storage.getStore();
    if (!holder) return;
    holder.closed = true;
    holder.accounts.clear();
  });
}

/** Читает аккаунт кандидата в держатель запроса (один раз на кандидата); без держателя или чтеца ничего не делает. */
export async function warmAccount(candidateId: string): Promise<void> {
  const holder = storage.getStore();
  if (!holder?.read || holder.closed || holder.accounts.has(candidateId)) return;
  try {
    holder.accounts.set(candidateId, await holder.read(candidateId, new Date().toISOString()));
  } catch {
    // Хранилище недоступно: аккаунта в держателе нет, ворота ответят «недоступно» (503), а не 500 на всех маршрутах.
  }
}

/**
 * Запрос сам меняет тариф (оплата, отмена, промокод, смена админом): следующие ворота перечитают аккаунт.
 * Контракт: код, который меняет тариф и потом зовёт ворота в том же запросе, вызывает это и `warmAccount`.
 * Сейчас такие маршруты ворота после смены не зовут.
 */
export function forgetAccounts(): void {
  storage.getStore()?.accounts.clear();
}

export type AccountLookup =
  | { readonly kind: 'hit'; readonly account: CandidateAccount | null }
  | { readonly kind: 'miss' };

/** Аккаунт именно этого кандидата из держателя; чужой id, закрытый держатель и пустой держатель — промах. */
export function lookupAccount(candidateId: string): AccountLookup {
  const holder = storage.getStore();
  if (!holder || holder.closed || !holder.accounts.has(candidateId)) return { kind: 'miss' };
  return { kind: 'hit', account: holder.accounts.get(candidateId) ?? null };
}

/** Фоновый вход: свежий держатель и свежее чтение; контекст запроса, из которого фон запущен, не наследуется. */
export async function runWithAccount<T>(
  read: AccountReader | undefined,
  candidateId: string,
  run: () => Promise<T> | T,
): Promise<T> {
  const holder = newHolder(read);
  return storage.run(holder, async () => {
    // Чтение упало: аккаунта в держателе нет, ворота ответят «недоступно», фон пропустит проход.
    if (read) await read(candidateId, new Date().toISOString()).then((found) => holder.accounts.set(candidateId, found), () => undefined);
    try {
      return await run();
    } finally {
      holder.closed = true;
      holder.accounts.clear();
    }
  });
}
