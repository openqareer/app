import { describe, expect, it } from 'vitest';
import { authLanguageForHtmlLang, localizeAuthTarget, splitAuthPath } from './authLanguagePath';

describe('authLanguagePath', () => {
  it('reads the English prefix of the four auth pages', () => {
    expect(splitAuthPath('/en/login')).toEqual({ language: 'en', path: '/login' });
    expect(splitAuthPath('/en/verify-email/')).toEqual({ language: 'en', path: '/verify-email' });
    expect(splitAuthPath('/en/reset-password')).toEqual({
      language: 'en',
      path: '/reset-password',
    });
  });

  it('reads the German prefix of the auth pages', () => {
    expect(splitAuthPath('/de/signup')).toEqual({ language: 'de', path: '/signup' });
    expect(splitAuthPath('/de/tariffs')).toEqual({ language: 'ru', path: '/de/tariffs' });
    expect(localizeAuthTarget('/login?next=%2Fapp', 'de')).toBe('/de/login?next=%2Fapp');
  });

  it('reads the pt-br prefix and matches the page language of pt-BR', () => {
    expect(splitAuthPath('/pt-br/verify-email')).toEqual({
      language: 'pt-br',
      path: '/verify-email',
    });
    expect(authLanguageForHtmlLang('pt-BR')).toBe('pt-br');
    expect(authLanguageForHtmlLang('ru')).toBeUndefined();
  });

  it('leaves Russian and other English addresses alone', () => {
    expect(splitAuthPath('/login')).toEqual({ language: 'ru', path: '/login' });
    expect(splitAuthPath('/en/tariffs')).toEqual({ language: 'ru', path: '/en/tariffs' });
    expect(splitAuthPath('/en/')).toEqual({ language: 'ru', path: '/en/' });
  });

  it('keeps the flow in English and the query string intact', () => {
    expect(localizeAuthTarget('/signup', 'en')).toBe('/en/signup');
    expect(localizeAuthTarget('/login?next=%2Fapp', 'en')).toBe('/en/login?next=%2Fapp');
    expect(localizeAuthTarget('/app', 'en')).toBe('/app');
    expect(localizeAuthTarget('/login', 'ru')).toBe('/login');
  });
});

describe('authHrefFor', () => {
  it('sends translated languages to their own auth and leaves the rest on the Russian pages', async () => {
    const { authHrefFor } = await import('./authLanguagePath');
    expect(authHrefFor('/signup', 'en')).toBe('/en/signup');
    expect(authHrefFor('/login', 'fr')).toBe('/fr/login');
    expect(authHrefFor('/signup', 'pt-br')).toBe('/pt-br/signup');
    expect(authHrefFor('/login', 'it')).toBe('/login');
    expect(authHrefFor('/login', 'de')).toBe('/de/login');
  });
});
