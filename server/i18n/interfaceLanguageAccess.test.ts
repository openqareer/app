import { describe, expect, it } from 'vitest';
import { accountInterfaceLanguage } from './interfaceLanguageAccess';

const config = { englishUsernames: ['*'], cabinetB640Usernames: ['*'] };
const account = (interfaceLanguage: 'ru' | 'en' | 'de' | 'pt-BR' | null) => ({
  username: 'anna',
  interfaceLanguage,
});

describe('B874: язык аккаунта, пока кабинет выпущен на двух языках', () => {
  it('выпущенный язык остаётся как выбран', () => {
    expect(accountInterfaceLanguage(config, account('ru'))).toBe('ru');
    expect(accountInterfaceLanguage(config, account('en'))).toBe('en');
    expect(accountInterfaceLanguage(config, account(null))).toBe('ru');
  });

  it('вместо выбранного раньше невыпущенного показывается английский', () => {
    expect(accountInterfaceLanguage(config, account('de'))).toBe('en');
    expect(accountInterfaceLanguage(config, account('pt-BR'))).toBe('en');
  });
});

describe('B845: аккаунту, названному по имени, открыты все языки кабинета', () => {
  const named = { englishUsernames: ['anna', '*'], cabinetB640Usernames: ['*'] };

  it('выбранный язык действует, остальные получают прежнее правило', () => {
    expect(accountInterfaceLanguage(named, account('de'))).toBe('de');
    expect(accountInterfaceLanguage(named, account('pt-BR'))).toBe('pt-BR');
    expect(accountInterfaceLanguage(named, { username: 'boris', interfaceLanguage: 'de' })).toBe(
      'en',
    );
  });
});
