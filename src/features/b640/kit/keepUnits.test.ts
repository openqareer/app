import { describe, expect, it } from 'vitest';
import { keepUnits } from './keepUnits';

describe('keepUnits', () => {
  it('держит число рядом с единицей, остальное переносится как раньше', () => {
    expect(keepUnits('Снизила расходы на 28 %, за 5 минут, 1,2 млн операций, 2 500 000 ₽')).toBe(
      'Снизила расходы на 28\u00a0%, за 5\u00a0минут, 1,2\u00a0млн операций, 2\u00a0500\u00a0000\u00a0₽',
    );
    expect(keepUnits('в 2024, потом 3. Дальше')).toBe('в 2024, потом 3. Дальше');
  });
});
