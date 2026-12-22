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

// Выше блока про страницу: его последний тест оставляет jsdom без localStorage.
describe('B845: язык, пока почта не подтверждена', () => {
  const replace = vi.fn();
  beforeEach(() => vi.stubGlobal('location', { reload, replace }));
  const unverified = (interfaceLanguage?: 'ru' | 'en' | 'pt-BR') => ({
    interfaceLanguage,
    emailVerified: false,
  });

  it('с /en/signup код вводят по-английски, даже когда язык аккаунта не записан', () => {
    module.markLoadedLanguage('en');
    expect(module.syncSessionLanguage('en', unverified())).toBe(false);
    expect(replace).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('с русского адреса аккаунт на другом языке уходит на свою страницу подтверждения', () => {
    expect(module.syncSessionLanguage('ru', unverified('pt-BR'))).toBe(true);
    expect(replace).toHaveBeenCalledWith('/pt-br/verify-email');
  });

  it('русский аккаунт остаётся на русском адресе', () => {
    expect(module.syncSessionLanguage('ru', unverified('ru'))).toBe(false);
    expect(module.syncSessionLanguage('ru', unverified())).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });

  it('в .app языковых адресов нет: переход не нужен', () => {
    vi.stubGlobal('__TAURI_INTERNALS__', {});
    expect(module.syncSessionLanguage('ru', unverified('en'))).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });

  it('после подтверждения язык снова берётся из аккаунта', () => {
    module.markLoadedLanguage('en');
    expect(module.syncSessionLanguage('en', { emailVerified: true })).toBe(true);
    expect(replace).toHaveBeenCalledWith('/app');
  });
});

describe('B874: вошедший на публичной странице другого языка', () => {
  const replace = vi.fn();
  beforeEach(() => vi.stubGlobal('location', { reload, replace }));

  it('остаётся на странице: язык держит её адрес, а не аккаунт', () => {
    module.markLoadedLanguage('de');
    expect(module.syncSessionLanguage('de', { emailVerified: true }, '/tariffs')).toBe(false);
    expect(replace).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('со страницы входа по-прежнему уходит в кабинет', () => {
    module.markLoadedLanguage('de');
    expect(module.syncSessionLanguage('de', { emailVerified: true }, '/login')).toBe(true);
    expect(replace).toHaveBeenCalledWith('/app');
  });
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
