// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { systemLanguagesHeader } from './systemLanguages';

const bridge = vi.hoisted(() => ({ desktop: true, invoke: vi.fn() }));
vi.mock('../../services/desktop/desktopBridge', () => ({
  isTauriEnvironment: () => bridge.desktop,
  invokeDesktopCommand: bridge.invoke,
}));

describe('B845: языки системы при регистрации из .app', () => {
  beforeEach(() => {
    bridge.desktop = true;
    bridge.invoke.mockReset();
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['kk-Cyrl']);
  });
  afterEach(() => vi.restoreAllMocks());

  it('передаёт весь список по порядку', async () => {
    bridge.invoke.mockResolvedValue(['kk-KZ', 'ru-KZ', 'en-KZ']);
    expect(await systemLanguagesHeader()).toEqual({
      'X-OpenQareer-Languages': 'kk-KZ,ru-KZ,en-KZ',
    });
  });

  it('прежнее приложение без команды и Windows — языки WebView', async () => {
    bridge.invoke.mockRejectedValue(new Error('unknown command'));
    expect(await systemLanguagesHeader()).toEqual({ 'X-OpenQareer-Languages': 'kk-Cyrl' });
    bridge.invoke.mockResolvedValue([]);
    expect(await systemLanguagesHeader()).toEqual({ 'X-OpenQareer-Languages': 'kk-Cyrl' });
  });

  it('первым идёт язык окна: на нём человек регистрируется', async () => {
    document.documentElement.lang = 'ru';
    bridge.invoke.mockResolvedValue(['en-US', 'ru-RU']);
    expect(await systemLanguagesHeader()).toEqual({
      'X-OpenQareer-Languages': 'ru,en-US,ru-RU',
    });
    document.documentElement.removeAttribute('lang');
  });

  it('в браузере заголовка нет', async () => {
    bridge.desktop = false;
    expect(await systemLanguagesHeader()).toEqual({});
    expect(bridge.invoke).not.toHaveBeenCalled();
  });
});
