import { describe, expect, it } from 'vitest';
import { messages as portuguese } from '../../../shared/i18n/catalogs/pt-BR';
import { createTranslator, withTranslator } from '../../../shared/i18n/t';
import { dictionaryDiffersFromAddress } from './addressLanguage';

const withCabinetDictionary = <T>(read: () => T): T =>
  withTranslator(createTranslator('pt-BR', portuguese), read);

describe('B874: словарь публичной страницы', () => {
  it('русский словарь на русском адресе — свой', () => {
    expect(dictionaryDiffersFromAddress('/tariffs')).toBe(false);
  });

  it('словарь кабинета на русском адресе — чужой', () => {
    expect(withCabinetDictionary(() => dictionaryDiffersFromAddress('/tariffs'))).toBe(true);
    expect(withCabinetDictionary(() => dictionaryDiffersFromAddress('/?utm_source=x'))).toBe(true);
  });

  it('на адресе того же языка — свой', () => {
    expect(withCabinetDictionary(() => dictionaryDiffersFromAddress('/pt-br/tariffs'))).toBe(false);
  });
});
