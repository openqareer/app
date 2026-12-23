import { describe, expect, it } from 'vitest';
import { computeRulesFingerprint, rulesFingerprintFiles } from './rulesFingerprintBuild.mjs';

describe('отпечаток правил разметки (B901)', () => {
  it('держится на исходниках правил и их зависимостях, а не на номере выпуска', async () => {
    const files = await rulesFingerprintFiles();
    expect(files).toContain('server/vacancies/titleParse/rulesParse.ts');
    expect(files).toContain('server/vacancies/titleParse/semanticBackfill.ts');
    expect(files.some((file) => file.includes('shared/roleTaxonomy'))).toBe(true);
    expect(files.some((file) => file.includes('node_modules'))).toBe(false);
  }, 60_000);

  it('два подсчёта подряд дают одно значение из 16 шестнадцатеричных знаков', async () => {
    const [a, b] = [await computeRulesFingerprint(), await computeRulesFingerprint()];
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{16}$/);
  }, 60_000);
});
