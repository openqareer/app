import type { FastifyRequest } from 'fastify';
import { currentIpCountryResolver } from '../auth/userRegion/ipCountrySchedule';
import { currencyForCountry } from './countryMoneyCurrency';
import { SqliteAppPreferencesStore } from './sqliteAppPreferencesStore';

/**
 * B880: при самостоятельной регистрации один раз запоминаем валюту страны. Страна и IP живут
 * только в памяти этого вызова; любая ошибка гасится, регистрация не ломается. Синхронно —
 * первое открытие кабинета уже видит валюту.
 */
export function rememberRegistrationCurrency(
  databasePath: string,
  request: Pick<FastifyRequest, 'ip' | 'log'>,
  candidateId: string | null | undefined,
): void {
  if (!candidateId) return;
  try {
    const currency = currencyForCountry(currentIpCountryResolver()?.(request.ip));
    if (!currency) return;
    const store = new SqliteAppPreferencesStore({ databasePath });
    try {
      store.setDefaultMoneyCurrency(candidateId, currency, new Date().toISOString());
    } finally {
      store.close();
    }
  } catch (error) {
    request.log.warn(
      { errorName: error instanceof Error ? error.name : 'UnknownError' },
      'registration-currency-failed',
    );
  }
}
