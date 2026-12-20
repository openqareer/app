// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const dictionary = vi.hoisted(() => ({ activateDictionary: vi.fn() }));
vi.mock('./activateDictionary', () => dictionary);

const reload = vi.fn();
let module: typeof import('./interfaceLanguage');

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();
  window.localStorage.clear();
  document.documentElement.lang = 'ru';
  vi.stubGlobal('location', { reload });
  module = await import('./interfaceLanguage');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('B845: язык страницы', () => {
  it('русский не ждёт и не грузит словарь', () => {
    expect(module.prepareInterfaceLanguage()).toBeNull();
    expect(module.syncInterfaceLanguage(undefined)).toBe(false);
    expect(dictionary.activateDictionary).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
    expect(document.documentElement.lang).toBe('ru');
  });

  it('язык аккаунта, известный до кабинета, включается без перезагрузки', async () => {
    expect(module.syncInterfaceLanguage('en')).toBe(false);
    await module.prepareInterfaceLanguage();
    expect(dictionary.activateDictionary).toHaveBeenCalledOnce();
    expect(document.documentElement.lang).toBe('en');
    expect(module.syncInterfaceLanguage('en')).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it('другой язык при загруженном кабинете перезагружает страницу', () => {
    module.prepareInterfaceLanguage();
    expect(module.syncInterfaceLanguage('en')).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('страница входа на английском: русский аккаунт уходит в кабинет, а не остаётся с английским словарём', async () => {
    const replace = vi.fn();
    vi.stubGlobal('location', { reload, replace });
    await module.prepareInterfaceLanguage();
    module.markLoadedLanguage('en');
    expect(module.syncInterfaceLanguage(undefined, '/app')).toBe(true);
    expect(replace).toHaveBeenCalledWith('/app');
    expect(reload).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(module.INTERFACE_LANGUAGE_KEY)).toBeNull();
  });

  it('страница входа на английском: английский аккаунт остаётся без перезагрузки', () => {
    module.markLoadedLanguage('en');
    expect(module.syncInterfaceLanguage('en', '/app')).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it('аккаунт без выбора возвращает устройство на русский', async () => {
    window.localStorage.setItem(module.INTERFACE_LANGUAGE_KEY, 'en');
    await module.prepareInterfaceLanguage();
    expect(module.syncInterfaceLanguage(undefined)).toBe(true);
    expect(window.localStorage.getItem(module.INTERFACE_LANGUAGE_KEY)).toBeNull();
  });

  it('выход стирает подсказку и страницу не перезагружает', async () => {
    module.syncInterfaceLanguage('en');
    await module.prepareInterfaceLanguage();
    module.forgetInterfaceLanguage();
    expect(window.localStorage.getItem(module.INTERFACE_LANGUAGE_KEY)).toBeNull();
    expect(reload).not.toHaveBeenCalled();
  });

  it('не загрузился словарь — остаётся русский текст, без повторных перезагрузок', async () => {
    dictionary.activateDictionary.mockImplementationOnce(() => {
      throw new Error('сеть');
    });
    module.syncInterfaceLanguage('en');
    await module.prepareInterfaceLanguage();
    expect(document.documentElement.lang).toBe('ru');
    expect(module.syncInterfaceLanguage('en')).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it('закрытое хранилище не зацикливает перезагрузку', () => {
    module.prepareInterfaceLanguage();
    vi.stubGlobal('localStorage', undefined);
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(module.syncInterfaceLanguage('en')).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
