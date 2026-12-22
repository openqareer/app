import { describe, expect, it } from 'vitest';
import { LOCALIZED_TOOL_PATHS, localizeAppTarget, splitAppPath } from './appLanguagePath';
import { SITE_LANGUAGES } from './siteLanguages';

describe('B919: адреса инструментов на языках', () => {
  it('префикс языка снимается у инструмента и у входа', () => {
    expect(splitAppPath('/de/tools/salary-calculator')).toEqual({
      language: 'de',
      path: '/tools/salary-calculator',
    });
    expect(splitAppPath('/pt-br/signup')).toEqual({ language: 'pt-br', path: '/signup' });
    expect(splitAppPath('/tools/salary-calculator')).toEqual({
      language: 'ru',
      path: '/tools/salary-calculator',
    });
    expect(splitAppPath('/de/about')).toEqual({ language: 'ru', path: '/de/about' });
  });

  it('ссылка на инструмент и на вход остаётся на своём языке', () => {
    expect(localizeAppTarget('/tools/salary-calculator?mode=net', 'fr')).toBe(
      '/fr/tools/salary-calculator?mode=net',
    );
    expect(localizeAppTarget('/signup?from=calc', 'es')).toBe('/es/signup?from=calc');
    expect(localizeAppTarget('/vacancies', 'es')).toBe('/vacancies');
    expect(localizeAppTarget('/tools/salary-calculator', 'ru')).toBe('/tools/salary-calculator');
  });

  it('инструмент, открытый приложением, есть в списке переведённых страниц каждого языка', () => {
    for (const language of SITE_LANGUAGES) {
      for (const path of LOCALIZED_TOOL_PATHS) {
        expect(language.translatedPaths).toContain(path);
      }
    }
  });
});
