import { useEffect, useState } from 'react';
import type { CurrencyRates } from '../../../shared/currencyRates';
import type { RelocationRates } from '../../../shared/countryFit/relocationEstimate';
import { apiFetch } from '../coach/apiClient';

async function readPublicRates(): Promise<CurrencyRates | undefined> {
  try {
    const response = await apiFetch('/api/v1/public/currency-rates');
    if (!response.ok) return undefined;
    const body = (await response.json()) as { readonly data?: CurrencyRates | null };
    return body.data?.rubPerUnit ? body.data : undefined;
  } catch {
    // Без курса карточка честно говорит, что пересчёта нет; сервер пишет причину сам.
    return undefined;
  }
}

/** Курс для пересчёта суммы читателя; на странице без пересчёта запроса нет. */
export function useRelocationRates(converts: boolean): RelocationRates {
  const [rates, setRates] = useState<RelocationRates>(converts ? 'loading' : undefined);
  useEffect(() => {
    if (!converts) return undefined;
    let alive = true;
    void readPublicRates().then((next) => {
      if (alive) setRates(next);
    });
    return () => {
      alive = false;
    };
  }, [converts]);
  return rates;
}
