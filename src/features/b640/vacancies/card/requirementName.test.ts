import { afterEach, describe, expect, it } from 'vitest';
import type { InterfaceLanguage } from '../../../../../shared/i18n/language';
import { createTranslator, setTranslatorSource } from '../../../../../shared/i18n/t';
import { requirementName } from './requirementName';

const speak = (language: InterfaceLanguage) => {
  const translator = createTranslator(language);
  setTranslatorSource(() => translator);
};
afterEach(() => setTranslatorSource(null));

const years = {
  label: 'Опыт 15+ лет в закупках',
  text: '15+ years experience in procurement.',
};

describe('B845: имя требования на языке кабинета', () => {
  it('русский кабинет: короткое русское название, как раньше', () => {
    expect(requirementName(years)).toBe('Опыт 15+ лет в закупках');
  });

  it.each(['en', 'de', 'es', 'fr', 'pt-BR'] as const)(
    '%s: у нерусской вакансии — её слова, а не русский пересказ',
    (language) => {
      speak(language);
      expect(requirementName(years)).toBe('15+ years experience in procurement');
    },
  );

  it('название без русских букв остаётся коротким', () => {
    speak('en');
    expect(requirementName({ label: 'SAP Ariba', text: 'Hands-on SAP Ariba.' })).toBe('SAP Ariba');
  });

  it('русская вакансия: перевода нет, остаётся её короткое название', () => {
    speak('en');
    expect(requirementName({ label: 'Найм', text: 'Найм руководителей' })).toBe('Найм');
  });

  it('названия нет — полный текст', () => {
    speak('en');
    expect(requirementName({ text: 'Lead a team.' })).toBe('Lead a team.');
  });
});
