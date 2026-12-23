// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const dictionary = vi.hoisted(() => ({ activate: vi.fn(), load: vi.fn() }));
vi.mock('./activateDictionary', () => ({ activateDictionary: dictionary.activate }));
vi.mock('./dictionaries', () => ({ DICTIONARIES: { en: dictionary.load, de: dictionary.load } }));

const shell = vi.hoisted(() => ({ bridge: vi.fn(), core: vi.fn() }));
vi.mock('../../services/desktop/desktopBridge', () => ({
  isTauriEnvironment: () => true,
  invokeDesktopCommand: shell.bridge,
}));
vi.mock('@tauri-apps/api/core', () => ({ invoke: shell.core }));

const never = () => new Promise<never>(() => {});
const after = <T>(ms: number, value: T) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));
const mount = vi.fn();
let startup: typeof import('./desktopStartup');
let language: typeof import('./interfaceLanguage');

/** Команды оболочки: ответы по именам, `never` — зависшая. */
function answers(commands: Readonly<Record<string, () => Promise<unknown>>>) {
  const run = async (command: string) => commands[command]?.();
  shell.bridge.mockImplementation(run);
  shell.core.mockImplementation(run);
}

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();
  window.localStorage.clear();
  document.documentElement.lang = 'ru';
  dictionary.load.mockResolvedValue({ messages: {} });
  startup = await import('./desktopStartup');
  language = await import('./interfaceLanguage');
  // Отдельные куски грузятся заранее: их настоящую загрузку подменные часы не двигают.
  await import('./activateDictionary');
  await import('./dictionaries');
  await import('@tauri-apps/api/core');
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('B874: окно приложения открывается, что бы ни ответила оболочка', () => {
  it.each([
    ['system_languages', { system_languages: never, read_session_token: async () => null }],
    ['read_session_token', { read_session_token: never, system_languages: async () => ['de-DE'] }],
  ])('зависла %s: окно открыто через 1,5 с и один раз', async (_name, commands) => {
    answers(commands);
    void startup.openDesktopWindow(mount);
    await vi.advanceTimersByTimeAsync(startup.DESKTOP_START_LIMIT_MS - 100);
    expect(mount).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(100);
    expect(mount).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(mount).toHaveBeenCalledTimes(1);
  });

  it('языки системы пришли после предела: нарисованное не меняется', async () => {
    answers({
      read_session_token: async () => null,
      system_languages: () => after(5_000, ['de-DE']),
    });
    void startup.openDesktopWindow(mount);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(mount).toHaveBeenCalledTimes(1);
    expect(dictionary.activate).not.toHaveBeenCalled();
    expect(language.rememberedLanguage()).toBe('ru');
  });

  it('словарь догрузился после предела: экран не становится наполовину английским', async () => {
    window.localStorage.setItem(language.INTERFACE_LANGUAGE_KEY, 'en');
    answers({ read_session_token: async () => 'token' });
    dictionary.load.mockReturnValue(after(5_000, { messages: {} }));
    void startup.openDesktopWindow(mount);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(mount).toHaveBeenCalledTimes(1);
    expect(dictionary.activate).not.toHaveBeenCalled();
    expect(document.documentElement.lang).toBe('ru');
    // Аккаунт на английском перезагрузит окно один раз, как при обычном входе.
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });
    expect(language.syncInterfaceLanguage('en')).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('словарь не отвечает вовсе: окно открыто на русском', async () => {
    window.localStorage.setItem(language.INTERFACE_LANGUAGE_KEY, 'en');
    answers({ read_session_token: async () => 'token' });
    dictionary.load.mockReturnValue(never());
    void startup.openDesktopWindow(mount);
    await vi.advanceTimersByTimeAsync(startup.DESKTOP_START_LIMIT_MS);
    expect(mount).toHaveBeenCalledTimes(1);
    expect(document.documentElement.lang).toBe('ru');
  });

  it('оболочка ответила сразу: окно открыто без ожидания и на языке системы', async () => {
    answers({ read_session_token: async () => null, system_languages: async () => ['de-DE'] });
    void startup.openDesktopWindow(mount);
    await vi.advanceTimersByTimeAsync(50);
    expect(mount).toHaveBeenCalledTimes(1);
    expect(document.documentElement.lang).toBe('de');
  });
});
