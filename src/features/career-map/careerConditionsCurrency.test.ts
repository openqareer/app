import { describe, expect, it } from 'vitest';
import {
  decisionProfileToSearchConditions,
  searchConditionsToDecisionProfile,
} from './careerConditionsStorage';

describe('B935: «Деньги от» — сумма вместе с валютой', () => {
  it('прежняя сумма без валюты читается рублями', () => {
    const draft = decisionProfileToSearchConditions({ salaryFloor: 250_000 });
    expect(draft.salaryFrom.currency).toBe('RUB');
  });

  it('пишет валюту из черновика, а не оставляет прежнюю', () => {
    const profile = { salaryFloor: 250_000, salaryCurrency: 'RUB' };
    const draft = decisionProfileToSearchConditions(profile);
    const next = searchConditionsToDecisionProfile(
      { ...draft, salaryFrom: { ...draft.salaryFrom, amountRubles: 3_000, currency: 'USD' } },
      profile,
    );
    expect(next).toMatchObject({ salaryFloor: 3_000, salaryCurrency: 'USD' });
  });

  it('обратное преобразование возвращает ту же валюту', () => {
    const profile = { salaryFloor: 3_000, salaryCurrency: 'EUR' };
    const draft = decisionProfileToSearchConditions(profile);
    expect(searchConditionsToDecisionProfile(draft, profile).salaryCurrency).toBe('EUR');
  });
});
