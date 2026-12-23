import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../../../shared/i18n/t';
import { loadOffers } from './offersApi';

vi.mock('../../../applications/applicationsApi', () => ({
  listApplicationOffers: async () => [],
  listApplicationsPool: async () => ({ items: [] }),
}));
vi.mock('../../../coach/apiClient', () => ({
  apiFetch: async () => undefined,
  readData: async () => ({}),
  readDataArray: async () => [],
}));
vi.mock('../../../coach/coachApi', () => ({ getCurrencyRates: async () => null }));
const profile = vi.hoisted(() => ({ salaryCurrency: undefined as string | undefined }));
vi.mock('../../../coach/decisionProfileApi', () => ({
  getDecisionProfile: async () => ({ salaryFloor: 300_000, ...profile }),
}));

describe('B845: планка кандидата на «Офферах»', () => {
  afterEach(() => {
    setTranslatorSource(null);
    profile.salaryCurrency = undefined;
  });
  const floor = async () => {
    const translator = createTranslator('en');
    setTranslatorSource(() => translator);
    return (await loadOffers(new AbortController().signal)).floor;
  };

  it('сохранённая без валюты — рубли на любом языке', async () => {
    expect(await floor()).toEqual({ amount: 300_000, currency: 'RUB' });
  });

  it('названную валюту не меняет', async () => {
    profile.salaryCurrency = 'EUR';
    expect(await floor()).toEqual({ amount: 300_000, currency: 'EUR' });
  });
});
