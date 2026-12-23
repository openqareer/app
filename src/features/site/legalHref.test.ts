// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { legalHref } from './legalHref';

const shell = vi.hoisted(() => ({ desktop: false }));
vi.mock('../../services/desktop/desktopBridge', () => ({
  isTauriEnvironment: () => shell.desktop,
}));

beforeEach(() => {
  shell.desktop = false;
  document.documentElement.lang = 'ru';
});

describe('B874: ссылка на правовой документ', () => {
  it('на сайте относительная, на языке страницы', () => {
    expect(legalHref('terms')).toBe('/legal/terms');
    document.documentElement.lang = 'de';
    expect(legalHref('terms')).toBe('/en/legal/terms');
  });

  // Относительный адрес в окне приложения — `tauri://…`, в браузер системы он не открывается.
  it('в приложении ведёт на сайт, чтобы открыться в браузере системы', () => {
    shell.desktop = true;
    expect(legalHref('privacy')).toBe('https://openqareer.com/legal/privacy');
    document.documentElement.lang = 'pt-BR';
    expect(legalHref('consent')).toBe('https://openqareer.com/en/legal/consent');
  });
});
