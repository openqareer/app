import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SMM_ROLE_PROMPT } from '../server/smm/smmRolePrompt';
import { TARIFF_GRID, tierPrice } from '../src/features/b640/account/tariffGrid';
import { CANT_FIND_A_JOB } from './guides/cantFindAJob';

const OLD_PRICES = /3 990|9 900|39 900/;

describe('B799: старые цены тарифов нигде не остались', () => {
  it('гид не называет сумм: цены будут разными по регионам', () => {
    const text = JSON.stringify(CANT_FIND_A_JOB);
    expect(text).toContain('Free бесплатно и без срока.');
    expect(text).not.toMatch(/тарифы от \d/);
  });

  it('роль SMM берёт цены из сетки и не обещает автоотклики', () => {
    for (const tier of TARIFF_GRID) expect(SMM_ROLE_PROMPT).toContain(tierPrice(tier));
    expect(SMM_ROLE_PROMPT).not.toMatch(OLD_PRICES);
    expect(SMM_ROLE_PROMPT).not.toContain('откликается за вас');
  });

  it('картинка для соцсетей без сумм', () => {
    expect(readFileSync('scripts/og-images.mjs', 'utf8')).not.toContain('₽');
  });
});
