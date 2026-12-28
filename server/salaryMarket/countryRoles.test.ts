import { describe, expect, it } from 'vitest';
import type { SalaryMarketSnapshot } from '../../shared/salaryMarketSnapshot';
import { usRoleOf } from './countryRoles';

const group = (sampleSize: number, currency = 'USD', period = 'year') => ({
  currency,
  period,
  taxBasis: 'unknown' as const,
  sampleSize,
  lower: { p25: 1, p50: 2, p75: 3, p90: 4 },
  upper: { p25: 5, p50: 6, p75: 7, p90: 8 },
});
const snapshot = (slices: unknown[]) =>
  ({
    role: 'product-manager',
    updatedAt: '2026-12-25T00:00:00Z',
    profession: { kind: 'b267', roleId: 'product.pm.ic' },
    countrySlices: slices,
  }) as unknown as SalaryMarketSnapshot;

describe('usRoleOf', () => {
  it('берёт только доллары США за год от 20 вилок', () => {
    const value = usRoleOf(
      snapshot([
        {
          country: 'US',
          grade: 'all',
          groups: [group(50, 'EUR'), group(30), group(90, 'USD', 'hour')],
        },
        { country: 'US', grade: 'senior', groups: [group(19)] },
        { country: 'DE', grade: 'junior', groups: [group(80)] },
      ]),
    );
    expect(value?.figures.map((row) => [row.grade, row.sampleSize])).toEqual([['all', 30]]);
  });
  it('нет профессии без общей цифры по США', () => {
    expect(usRoleOf(snapshot([{ country: 'US', grade: 'all', groups: [group(19)] }]))).toBeNull();
    expect(usRoleOf(snapshot([]))).toBeNull();
  });
});
