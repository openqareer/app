// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const dictionary = vi.hoisted(() => ({ activateDictionary: vi.fn() }));
vi.mock('./activateDictionary', () => dictionary);

const shell = vi.hoisted(() => ({
  desktop: true,
  languages: ['ru-RU'] as string[],
  invoke: vi.fn(),
}));
vi.mock('../../services/desktop/desktopBridge', () => ({
  isTauriEnvironment: () => shell.desktop,
  invokeDesktopCommand: shell.invoke,
}));

const reload = vi.fn();
let module: typeof import('./interfaceLanguage');

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();
  window.localStorage.clear();
  document.documentElement.lang = 'ru';
  shell.desktop = true;
  shell.invoke.mockImplementation(async (command: string) =>
    command === 'system_languages' ? shell.languages : undefined,
  );
  vi.stubGlobal('location', { reload });
  module = await import('./interfaceLanguage');
});
afterEach(() => vi.unstubAllGlobals());

const shellLanguages = () =>
  shell.invoke.mock.calls
    .filter(([command]) => command === 'set_shell_language')
    .map(([, args]) => (args as { language: string }).language);

describe('B874: приложение до входа говорит на языке системы', () => {
  it('для немецкой системы — по-английски, и трей получает тот же язык', async () => {
    shell.languages = ['de-DE'];
    await module.prepareDesktopSignInLanguage(false);
    expect(dictionary.activateDictionary).toHaveBeenCalledWith('en', expect.anything());
    expect(document.documentElement.lang).toBe('en');
    expect(shellLanguages()).toEqual(['en']);
  });

  it('русский в списке раньше английского — по-русски', async () => {
    shell.languages = ['kk-KZ', 'ru-RU', 'en-US'];
    await module.prepareDesktopSignInLanguage(false);
    expect(dictionary.activateDictionary).not.toHaveBeenCalled();
    expect(shellLanguages()).toEqual(['ru']);
  });

  it('с сохранённым входом остаётся язык аккаунта', async () => {
    shell.languages = ['ru-RU'];
    window.localStorage.setItem(module.INTERFACE_LANGUAGE_KEY, 'en');
    await module.prepareDesktopSignInLanguage(true);
    expect(dictionary.activateDictionary).toHaveBeenCalledWith('en', expect.anything());
    expect(shellLanguages()).toEqual(['en']);
  });

  it('выход из русского аккаунта на английской системе перезагружает окно по-английски', async () => {
    shell.languages = ['en-US'];
    module.forgetInterfaceLanguage();
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(module.rememberedLanguage()).toBe('en');
  });

  it('выход на русской системе окно не перезагружает', async () => {
    shell.languages = ['ru-RU'];
    module.forgetInterfaceLanguage();
    await vi.waitFor(() => expect(shellLanguages()).toEqual(['ru']));
    expect(reload).not.toHaveBeenCalled();
  });

  it('в браузере выход просто забывает язык', () => {
    shell.desktop = false;
    window.localStorage.setItem(module.INTERFACE_LANGUAGE_KEY, 'en');
    module.forgetInterfaceLanguage();
    expect(module.rememberedLanguage()).toBe('ru');
    expect(shell.invoke).not.toHaveBeenCalled();
  });
});

describe('B874: страница «Войти в приложение» говорит на языке браузера', () => {
  beforeEach(() => {
    shell.desktop = false;
  });

  it('для немецкого браузера — по-английски, и русский аккаунт страницу не перезагружает', async () => {
    await module.prepareAppSignInLanguage(['de-DE']);
    expect(dictionary.activateDictionary).toHaveBeenCalledWith('en', expect.anything());
    expect(module.syncSessionLanguage('ru', { interfaceLanguage: 'ru' })).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it('для русского браузера ничего не грузит', async () => {
    await module.prepareAppSignInLanguage(['ru']);
    expect(dictionary.activateDictionary).not.toHaveBeenCalled();
  });
});
