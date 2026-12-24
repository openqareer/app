import { describe, expect, it } from 'vitest';
import { addressNamesAnother, brandOf, sharesBrand } from './brandNames';

describe('names of a network and its points', () => {
  it('takes one leading word, two when the first one is common or short', () => {
    expect(
      [
        'The Learning Experience - Coppell',
        "PJ's Algiers",
        'American Heartland',
        '1-Tom-Plumber',
      ].map(brandOf),
    ).toEqual(['learning', 'pjs', 'american heartland', '1 tom']);
  });

  it('knows a point of the network and not a client of an agency', () => {
    expect(sharesBrand('SERVPRO of Ventura', 'Servpro', 'servpro-careers')).toBe(true);
    expect(sharesBrand('Palm Beach Tan - Allen', 'Palm Beach Tan - Westminster', 'pbt')).toBe(true);
    expect(sharesBrand('Acme Foods', 'StaffCo Recruiting', 'staffco')).toBe(false);
    expect(sharesBrand('Nashville Swim Academy', 'Nashville Staffing', 'nstaff')).toBe(false);
  });
});

describe('an address that reads as another name', () => {
  it('is seen only when nothing of the company is in it', () => {
    const another = (provider: string, slug: string, name: string): boolean =>
      addressNamesAnother(provider, slug, name);
    expect(another('gupy', 'feelalive', 'Cena5')).toBe(true);
    expect(another('talentlyft', 'recrutia', 'Ecovis Hrvatska')).toBe(true);
    expect(another('gupy', 'snackcontent', 'BIOSPHERA.NTWK')).toBe(true);
    expect(another('jazzhr', 'mcateepsychology', 'McAtee Psychology')).toBe(false);
    expect(another('jazzhr', 'jfmd', 'Jewish Federation of Detroit')).toBe(false);
    expect(another('adp', 'fffc11a4-15e2-4352-9bb1-740f6990775a', 'Blackwood')).toBe(false);
    expect(another('hrmos', 'melonbooks', '株式会社メロンブックス')).toBe(false);
  });
});
