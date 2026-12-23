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
  it.each([
    ['de-DE', 'de'],
    ['es-419', 'es'],
    ['fr-CA', 'fr'],
    ['pt-PT', 'pt-BR'],
    ['en-GB', 'en'],
    ['ja-JP', 'en'],
  ])('система %s — окно на %s, трей по-английски', async (system, language) => {
    shell.languages = [system];
    await module.prepareDesktopSignInLanguage(false);
    expect(dictionary.activateDictionary).toHaveBeenCalledWith(language, expect.anything());
    expect(document.documentElement.lang).toBe(language);
    expect(shellLanguages()).toEqual(['en']);
  });

  it('русский в любом месте списка — по-русски, как `/` на сайте', async () => {
    shell.languages = ['en-US', 'ru-RU'];
    await module.prepareDesktopSignInLanguage(false);
    expect(dictionary.activateDictionary).not.toHaveBeenCalled();
    expect(shellLanguages()).toEqual(['ru']);
  });

  it('пока почта не подтверждена, окно держит свой язык, а не язык аккаунта', async () => {
    shell.languages = ['de-DE'];
    await module.prepareDesktopSignInLanguage(false);
    const session = { interfaceLanguage: 'en', emailVerified: false } as const;
    expect(module.syncSessionLanguage('ru', session)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    expect(module.rememberedLanguage()).toBe('de');
  });

  it('после подтверждения почты окно переходит на язык аккаунта', async () => {
    shell.languages = ['de-DE'];
    await module.prepareDesktopSignInLanguage(false);
    module.markLoadedLanguage('de');
    const session = { interfaceLanguage: 'en', emailVerified: true } as const;
    expect(module.syncSessionLanguage('ru', session)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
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

  it('для немецкого браузера — по-немецки, и русский аккаунт страницу не перезагружает', async () => {
    await module.prepareAppSignInLanguage(['de-DE']);
    expect(dictionary.activateDictionary).toHaveBeenCalledWith('de', expect.anything());
    expect(module.syncSessionLanguage('ru', { interfaceLanguage: 'ru' })).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it('когда в списке есть русский, ничего не грузит', async () => {
    await module.prepareAppSignInLanguage(['en-US', 'ru']);
    expect(dictionary.activateDictionary).not.toHaveBeenCalled();
  });
});
