import { describe, expect, it, vi } from 'vitest';
import { createTranslator, withTranslator } from '../../../shared/i18n/t';
import { openPage } from './pageHref';

describe('B874: переход с главной на другом языке', () => {
  const german = <T>(run: () => T) => withTranslator(createTranslator('de', {}), run);

  it.each(['/reset-password', '/verify-email', '/signup?from=home'])(
    '%s открывает приложение: оно добавит язык страницы',
    (path) => {
      const inApp = vi.fn();
      german(() => openPage(path, inApp));
      expect(inApp).toHaveBeenCalledWith(path);
    },
  );

  it('кабинет грузится заново, со словарём аккаунта', () => {
    const inApp = vi.fn();
    const assign = vi.fn();
    vi.stubGlobal('window', { location: { assign } });
    german(() => openPage('/app', inApp));
    expect(assign).toHaveBeenCalledWith('/app');
    expect(inApp).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
