import { describe, expect, it } from 'vitest';
import { calculateRoleWageFork } from './careerWageFork';

const rates = { date: '2026-12-01', rubPerUnit: { USD: 80 } };
const input = { sampleSize: 20, minSalary: 240_000, maxSalary: 400_000 };

describe('B935: вилка роли в выбранной валюте', () => {
  it('рубли остаются как были', () => {
    expect(calculateRoleWageFork(input, { currency: 'RUB', rates }).display).toBe(
      calculateRoleWageFork(input).display,
    );
  });

  it('в долларах показывает пересчитанную вилку с «≈»', () => {
    const fork = calculateRoleWageFork(input, { currency: 'USD', rates });
    expect(fork.display).toContain('$');
    expect(fork.display).toContain('≈');
    expect(fork.display).not.toContain('₽');
  });

  it('без курса — рубли, чужую цифру не выдумываем', () => {
    expect(calculateRoleWageFork(input, { currency: 'USD' }).display).toContain('₽');
  });
});
