import { describe, expect, it } from 'vitest';
import { CABINET_LANGUAGES } from './language';
import { inLanguage } from './modelLanguage';

describe('B845: язык ответа модели', () => {
  it('у каждого языка кабинета своё название', () => {
    const names = CABINET_LANGUAGES.map(inLanguage);
    expect(new Set(names).size).toBe(CABINET_LANGUAGES.length);
    expect(inLanguage('de')).toBe('по-немецки');
  });
});
