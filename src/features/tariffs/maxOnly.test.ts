import { describe, expect, it } from 'vitest';
import { TARIFF_GRID } from '../b640/account/tariffGrid';
import { COMPARISON_STEPS, TARIFF_LEVELS } from './tariffsData';

/** LinkedIn только на Max; автоотклики не обещаем до запуска (владелец, 22.12). */
describe('LinkedIn только на Max, автоотклики не обещаны', () => {
  it('карточки тарифов ниже Max не обещают ни LinkedIn-услуг, ни автооткликов', () => {
    for (const level of TARIFF_LEVELS.filter((item) => item.id === 'go' || item.id === 'pro')) {
      const text = [level.sub, level.promise, ...level.vol, ...level.auto].join(' ');
      expect(text).not.toMatch(/LinkedIn|Автоотклик/u);
    }
    const max = TARIFF_LEVELS.find((item) => item.id === 'max')!;
    expect(max.vol).toContain('Ведение аккаунта и оптимизация профиля LinkedIn');
    expect(max.vol.join(' ')).not.toMatch(/Автоотклик|скоро/iu);
  });

  it('таблица сравнения и сетка кабинета относят их к Max', () => {
    const steps = COMPARISON_STEPS.filter((step) => /LinkedIn|Автоотклик/u.test(step.title));
    expect(steps.map((step) => step.tierIndex)).toEqual([3]);
    expect(
      TARIFF_GRID.map((tier) => tier.rows.find((item) => item.label === 'LinkedIn')?.value),
    ).toEqual(['нет', 'нет', 'нет', 'есть']);
    expect(JSON.stringify(TARIFF_GRID)).not.toMatch(/автоотклик|скоро/iu);
  });
});
