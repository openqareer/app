import { describe, expect, it } from 'vitest';
import { supportedCountryCodes } from '../taxData';
import { calculateAnnualPayroll, calculateSalaryPayroll } from './index';
import { brazilMonthlyIrrf, frenchTaxAfterDecote } from './westernPayroll';

/**
 * US, single filer, 2026: cumulative amounts of the published tax rate schedule
 * (IRS Publication 505, Schedule X: 5,800 $ at 50,400 $ and 17,966 $ at 105,700 $
 * of taxable income), standard deduction 16,100 $; FICA from Tax Topics 751 and 560.
 */
describe('US federal tax and FICA 2026', () => {
  it.each([
    [66_500, 5_800, 5_087.25, 55_612.75],
    [121_800, 17_966, 9_317.7, 94_516.3],
    [250_000, 51_304, 15_514, 183_182],
  ] as const)('gross %s $ → tax %s $, FICA %s $, take-home %s $', (gross, tax, fica, net) => {
    const payroll = calculateSalaryPayroll('US', gross);
    expect(payroll.incomeTax.amount).toBe(tax);
    expect(payroll.employeeContributions.total).toBe(fica);
    expect(payroll.netAnnualIncome).toBe(net);
  });
});

/**
 * Brazil: the worked examples of Receita Federal for Lei 15.270/2025
 * (gov.br/receitafederal → tabelas → exemplos de aplicação, 04.03.2026).
 * The examples state their own INSS, so it is an input here.
 */
describe('Brazil IRRF matches the official examples', () => {
  it.each([
    [3_036, 257.73, 0],
    [4_000, 373.41, 0],
    [5_000, 509.6, 0],
    [6_000, 649.6, 382.88],
    [7_607.2, 0, 1_016.27],
  ] as const)('pay %s R$ with INSS %s R$ → IRRF %s R$', (pay, inss, irrf) => {
    expect(brazilMonthlyIrrf(pay, inss)).toBe(irrf);
  });

  it('applies the 2026 INSS table by slices and stops at the ceiling', () => {
    expect(calculateSalaryPayroll('BR', 6_000 * 12).employeeContributions.total / 12).toBeCloseTo(
      641.51,
      1,
    );
    expect(calculateSalaryPayroll('BR', 20_000 * 12).employeeContributions.total / 12).toBeCloseTo(
      988.09,
      1,
    );
  });
});

/** France: the examples of service-public.fr (F1419, F34328, F1989), one tax share. */
describe('France income tax matches service-public', () => {
  it('taxes 30 000 € of taxable income at 2 103,99 €', () => {
    expect(calculateSalaryPayroll('FR', 40_000, { taxableIncome: 30_000 }).incomeTax.amount).toBe(
      2_103.99,
    );
  });

  it('applies the décote to a gross tax of 1 400 €', () => {
    expect(frenchTaxAfterDecote(1_400)).toBe(1_136.5);
  });

  it('charges CET only on pay above the monthly ceiling', () => {
    const cet = (monthly: number) =>
      calculateSalaryPayroll('FR', monthly * 12).employeeContributions.items.find(
        ({ name }) => name === 'CET',
      )?.amount;
    expect(cet(4_005)).toBe(0);
    expect(cet(5_000)).toBe(84);
  });
});

/** Spain: at the DA 61 limit the low-pay deduction cancels the whole tax. */
describe('Spain IRPF and social security 2026', () => {
  it('takes no IRPF at 17 094 € and 6,50 % of contributions', () => {
    const payroll = calculateSalaryPayroll('ES', 17_094);
    expect(payroll.employeeContributions.total).toBeCloseTo(1_111.11, 1);
    expect(payroll.incomeTax.amount).toBeCloseTo(0, 1);
    expect(payroll.netAnnualIncome).toBeCloseTo(15_982.89, 1);
  });

  it('adds the solidarity contribution above the maximum base', () => {
    const payroll = calculateSalaryPayroll('ES', 8_000 * 12);
    // 6,5 % от 5 101,20 плюс 0,19/0,21/0,24 % от превышения по ступеням.
    expect(payroll.employeeContributions.total / 12).toBeCloseTo(
      5_101.2 * 0.065 + 510.12 * 0.0019 + 2_040.48 * 0.0021 + 348.2 * 0.0024,
      1,
    );
  });
});

describe('западные шкалы только в калькуляторе', () => {
  it.each(['US', 'ES', 'BR', 'FR'])('%s: «Переезд» и кабинет эту страну не считают', (code) => {
    expect(supportedCountryCodes).not.toContain(code);
    expect(() => calculateAnnualPayroll(code, 60_000)).toThrow('Страна не поддерживается');
  });
});
