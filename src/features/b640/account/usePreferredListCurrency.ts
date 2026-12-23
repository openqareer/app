import { useEffect, useState } from 'react';
import type { MoneyCurrency } from '../vacancies/format';
import { fallbackCurrency } from './fallbackCurrency';
import { usePreferredMoneyCurrency } from './usePreferredMoneyCurrency';

/** B593: список открывается в валюте из «Приложения»; кандидат может сменить её на месте. */
export function usePreferredListCurrency() {
  const state = useState<MoneyCurrency>(fallbackCurrency);
  const preferred = usePreferredMoneyCurrency();
  const setCurrency = state[1];
  useEffect(() => {
    if (preferred) setCurrency(preferred);
  }, [preferred, setCurrency]);
  return state;
}
