import { describe, expect, it } from 'vitest';
import { judgeBoardLink, type BoardLinkFacts } from './boardLinkRules';

const facts = (over: Partial<BoardLinkFacts>): BoardLinkFacts => ({
  companyKey: 'red-gold',
  companyName: 'Red Gold',
  holderName: 'Red Gold',
  provider: 'ukg',
  slug: 'recruiting2.ultipro.com/red1012redgo/d4cc',
  otherCompanies: 0,
  ...over,
});
const verdict = (over: Partial<BoardLinkFacts>): string => {
  const result = judgeBoardLink(facts(over));
  return result.kind ?? result.refusal;
};

describe('judgeBoardLink', () => {
  it('links the same employer when the names agree without punctuation and case', () => {
    expect(verdict({})).toBe('same_company');
    expect(verdict({ companyName: 'RED-GOLD', holderName: 'Red Gold.' })).toBe('same_company');
    expect(verdict({ companyName: '株式会社ミライロ', holderName: '株式会社ミライロ' })).toBe(
      'same_company',
    );
  });

  it('leaves a different name without a link, a legal suffix included', () => {
    expect(verdict({ holderName: 'Red Gold LLC' })).toBe('name_differs');
    expect(verdict({ holderName: null })).toBe('name_differs');
  });

  it('calls a board of several companies shared even when one name agrees', () => {
    expect(verdict({ slug: 'pjs-coffee-careers', otherCompanies: 51 })).toBe('network');
  });

  it('keeps the owner of a board named after it when another card also points there', () => {
    expect(
      verdict({
        companyName: 'Audi Reno Tahoe',
        holderName: 'Audi Reno Tahoe',
        slug: 'audirenotahoe',
        otherCompanies: 1,
      }),
    ).toBe('same_company');
  });

  it('takes a shared board for a network only when the brand shows, not for an agency', () => {
    const point = {
      companyName: 'Acme Foods',
      holderName: 'StaffCo',
      slug: 'staffco',
      provider: 'jazzhr',
      otherCompanies: 40,
      fromCard: true,
    };
    expect(verdict(point)).toBe('network_unproven');
    expect(verdict({ ...point, holderName: null })).toBe('network_unproven');
    expect(verdict({ ...point, oneBrand: true })).toBe('network');
    expect(verdict({ ...point, companyName: 'StaffCo Reno' })).toBe('network');
  });

  it('does not tie a Cyrillic name to a Latin namesake', () => {
    const ares = { companyKey: 'ares', companyName: 'АРЕС', holderName: 'АРЕС', slug: 'ares' };
    expect(verdict({ ...ares, provider: 'gupy' })).toBe('name_differs');
    expect(verdict({ ...ares, provider: 'huntflow' })).toBe('same_company');
  });

  it('leaves a board whose address reads as another name', () => {
    const cena = { companyName: 'Cena5', holderName: 'Cena5', provider: 'gupy' };
    expect(verdict({ ...cena, slug: 'feelalive' })).toBe('address_differs');
    expect(verdict({ ...cena, slug: 'cena5' })).toBe('same_company');
  });

  it('refuses names that name nobody', () => {
    for (const name of [
      '15403',
      '8ee69cf8-3d18-461b-8a69-39b06976274f:19000101_000001',
      '8a7883c68cf53477018cff22de690ffb',
      'Confidential',
      'Empresa no Segmento Jurídico',
    ])
      expect(verdict({ companyName: name, holderName: name })).toBe('name_unusable');
  });

  it('refuses test boards and boards that hide the employer', () => {
    expect(verdict({ slug: 'leverdemo-8' })).toBe('test_board');
    expect(verdict({ slug: 'rewegroupsandbox' })).toBe('test_board');
    expect(verdict({ slug: 'acme-test' })).toBe('test_board');
    expect(verdict({ slug: 'contest-factory' })).toBe('same_company');
    expect(verdict({ slug: 'confidencial100' })).toBe('board_anonymous');
  });

  it('needs the board address to agree when the name is only a slug', () => {
    const name = 'anytimefitness-ocilla';
    const slugName = { companyKey: name, companyName: name, holderName: name };
    expect(verdict({ ...slugName, slug: 'maludagroup' })).toBe('name_differs');
    expect(verdict({ ...slugName, slug: name })).toBe('same_company');
  });
});
