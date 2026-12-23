// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const cabinet = vi.hoisted(() => ({ loadCabinetB640: vi.fn(() => Promise.resolve({})) }));
vi.mock('./features/b640/loadCabinetB640', () => cabinet);

/** Предзагрузка кабинета идёт при исполнении модуля приложения и тянет словарь аккаунта. */
async function openApp(address: string, accountLanguage?: string): Promise<boolean> {
  window.localStorage.setItem('oq_cabinet_b640', '1');
  if (accountLanguage) window.localStorage.setItem('oq_interface_language', accountLanguage);
  window.history.replaceState(null, '', address);
  await import('./App');
  return cabinet.loadCabinetB640.mock.calls.length > 0;
}

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  window.localStorage.clear();
});

describe('B874: на публичной странице язык задаёт только адрес', () => {
  it.each(['/', '/faq', '/login', '/de/faq'])(
    'аккаунт на другом языке не тянет свой словарь на %s',
    async (address) => {
      expect(await openApp(address, 'en')).toBe(false);
    },
  );

  it('на странице с префиксом языка кабинет не предзагружается и у русского аккаунта', async () => {
    expect(await openApp('/de/faq')).toBe(false);
  });

  it('в кабинете словарь аккаунта грузится сразу', async () => {
    expect(await openApp('/app/vacancies', 'en')).toBe(true);
  });

  it('русский аккаунт на русской странице предзагружает кабинет, как раньше', async () => {
    expect(await openApp('/')).toBe(true);
  });
});
