import type { RouteDeps } from '../routes/deps';
import type { LadderRepository } from './ladderRepository';
import type { ConsultationRepository } from './consultationRepository';
import { lookupAccount, runWithAccount, type AccountReader } from './accountContext';
import type { CandidateAccount } from './candidateAccount';

type GateDeps = Partial<Pick<RouteDeps, 'config' | 'billingRepository'>>;

export interface GateBilling {
  readonly ladder: LadderRepository;
  readonly consultation: ConsultationRepository;
}

/**
 * Ворота тарифа:
 * - `open` — биллинг выключен или счётчиков нет;
 * - `ready` — квоты, лестница и консультации на аккаунте (SQLite напрямую или значением из PostgreSQL);
 * - `unavailable` — хранилище пользователей в PostgreSQL, а аккаунта в контексте нет. Это НЕ Free: платящий
 *   потерял бы оплаченное. Запрос отвечает 503, фон пропускает проход и повторит его в следующий раз.
 */
export type GateAccess =
  | { readonly kind: 'open' }
  | { readonly kind: 'ready'; readonly billing: GateBilling }
  | { readonly kind: 'unavailable' };

export interface GateLog {
  readonly warn: (fields: object, message: string) => void;
}

const boundOf = new WeakMap<CandidateAccount, GateBilling>();

/** Один набор репозиториев на аккаунт: горячие циклы (страница подбора) не создают их на каждую вакансию. */
function boundBilling(repository: NonNullable<GateDeps['billingRepository']>, account: CandidateAccount | null): GateBilling {
  if (!account) return repository.withAccount(null);
  const known = boundOf.get(account);
  if (known) return known;
  const created = repository.withAccount(account);
  boundOf.set(account, created);
  return created;
}

/** Чтец аккаунта для держателя запроса и фона: только при PostgreSQL; без хранилища денег — ошибка, то есть промах, не Free. */
export function accountReaderFor(deps: Partial<Pick<RouteDeps, 'config' | 'billingStore'>>): AccountReader | undefined {
  if (deps.config?.usersDatabase?.kind !== 'postgres') return undefined;
  return async (candidateId, now) => {
    if (!deps.billingStore) throw new Error('billing_store_missing');
    return deps.billingStore.accountOfCandidate(candidateId, now);
  };
}

/** Фоновый вход (выживает после ответа, свип, очередь): свежий держатель и свежее чтение, не контекст запроса. */
export function inBackground<T>(
  deps: Partial<Pick<RouteDeps, 'config' | 'billingStore'>>,
  candidateId: string,
  run: () => Promise<T> | T,
): Promise<T> {
  return runWithAccount(accountReaderFor(deps), candidateId, run);
}

export function gateAccess(deps: GateDeps, candidateId: string, place: string, log?: GateLog): GateAccess {
  const repository = deps.config?.billingEnforcement === true ? deps.billingRepository : undefined;
  if (!repository) return { kind: 'open' };
  if (deps.config?.usersDatabase?.kind !== 'postgres') return { kind: 'ready', billing: repository };
  const found = lookupAccount(candidateId);
  if (found.kind === 'miss') {
    log?.warn({ place }, 'tariff-account-unavailable');
    return { kind: 'unavailable' };
  }
  return { kind: 'ready', billing: boundBilling(repository, found.account) };
}
