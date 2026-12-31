import type { SqliteCapabilityConsentStore } from '../auth/capabilityConsentStore';

/**
 * Редакции согласия, где кандидат поручил создавать аккаунты и получать за него письма. Пока такой
 * редакции нет, список пуст: адрес никому не выдаётся и письма не принимаются даже с включённой настройкой.
 */
const ACCOUNT_MANDATES: readonly string[] = [];

export function hasAccountMandate(
  store: Pick<SqliteCapabilityConsentStore, 'hasConsentVersion'> | undefined,
  candidateId: string,
): boolean {
  return ACCOUNT_MANDATES.some((version) => store?.hasConsentVersion(candidateId, 'actions_on_behalf', version) ?? false);
}
