import { describe, expect, it } from 'vitest';
import { localizeAuthTarget, splitAuthPath } from './authLanguagePath';

describe('authLanguagePath', () => {
  it('reads the English prefix of the four auth pages', () => {
    expect(splitAuthPath('/en/login')).toEqual({ language: 'en', path: '/login' });
    expect(splitAuthPath('/en/verify-email/')).toEqual({ language: 'en', path: '/verify-email' });
    expect(splitAuthPath('/en/reset-password')).toEqual({
      language: 'en',
      path: '/reset-password',
    });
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
  it('sends English pages to English auth and leaves other languages on the Russian pages', async () => {
    const { authHrefFor } = await import('./authLanguagePath');
    expect(authHrefFor('/signup', 'en')).toBe('/en/signup');
    expect(authHrefFor('/login', 'de')).toBe('/login');
  });
});
