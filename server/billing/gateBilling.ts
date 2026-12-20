import type { RouteDeps } from '../routes/deps';
import type { LadderRepository } from './ladderRepository';
import type { ConsultationRepository } from './consultationRepository';
import { lookupAccount } from './accountContext';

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

export function gateAccess(deps: GateDeps, candidateId: string, place: string, log?: GateLog): GateAccess {
  const repository = deps.config?.billingEnforcement === true ? deps.billingRepository : undefined;
  if (!repository) return { kind: 'open' };
  if (deps.config?.usersDatabase?.kind !== 'postgres') return { kind: 'ready', billing: repository };
  const found = lookupAccount(candidateId);
  if (found.kind === 'miss') {
    log?.warn({ place }, 'tariff-account-unavailable');
    return { kind: 'unavailable' };
  }
  return { kind: 'ready', billing: repository.withAccount(found.account) };
}
