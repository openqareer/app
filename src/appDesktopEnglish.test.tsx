// @vitest-environment jsdom
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { prepareDesktopSignInLanguage } from './features/i18n/interfaceLanguage';

vi.mock('./services/desktop/desktopBridge', () => ({
  isTauriEnvironment: () => true,
  invokeDesktopCommand: async (command: string) =>
    command === 'system_languages' ? ['en-US'] : undefined,
}));
vi.mock('@tauri-apps/api/core', () => ({ invoke: async () => null }));
vi.mock('@tauri-apps/api/event', () => ({ listen: async () => () => undefined }));

const network = vi.fn();

// Как в main.tsx: модули уже загружены, словарь выбирается перед первой отрисовкой.
beforeAll(async () => {
  vi.stubGlobal('fetch', network);
  await prepareDesktopSignInLanguage(false);
});

let root: Root | undefined;

beforeEach(() => {
  window.localStorage.setItem('oq_interface_language', 'en');
});

afterEach(() => {
  root?.unmount();
  document.body.innerHTML = '';
  window.localStorage.clear();
});

const CYRILLIC = /[а-яё]/iu;

function russianOnScreen(): string[] {
  const found = new Set<string>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent?.trim() ?? '';
    if (CYRILLIC.test(text)) found.add(text);
  }
  for (const element of document.body.querySelectorAll(
    '[aria-label],[placeholder],[title],[alt]',
  )) {
    for (const name of ['aria-label', 'placeholder', 'title', 'alt']) {
      const value = element.getAttribute(name) ?? '';
      if (CYRILLIC.test(value)) found.add(`${name}: ${value}`);
    }
  }
  return [...found];
}

function open(path: string) {
  window.history.pushState(null, '', path);
  const container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  root.render(<App />);
}

const waitFor = (check: () => void, timeout: number) => vi.waitFor(check, { timeout });

const signedOut = () => network.mockImplementation(async () => new Response('{}', { status: 401 }));

const hasPassword = () =>
  waitFor(() => expect(document.querySelector('input[type="password"]')).not.toBeNull(), 15_000);

describe('B874: экраны приложения на английском без русских строк', () => {
  it.each(['/login', '/signup'])(
    '%s',
    async (path) => {
      signedOut();
      open(path);
      await hasPassword();
      expect(russianOnScreen()).toEqual([]);
      expect(document.body.textContent).not.toMatch(/₽|ruble|russia/iu);
      // Из окна приложения открываются только полные адреса: относительный — это `tauri://`.
      for (const link of document.body.querySelectorAll('a[target="_blank"]')) {
        expect(link.getAttribute('href')).toMatch(/^https:\/\/openqareer\.com\/en\/legal\//u);
      }
    },
    30_000,
  );

  it('восстановление пароля', async () => {
    signedOut();
    open('/login');
    await hasPassword();
    [...document.querySelectorAll('button')]
      .find((button) => /forgot/iu.test(button.textContent ?? ''))
      ?.click();
    await waitFor(() => expect(window.location.pathname).toBe('/reset-password'), 15_000);
    await waitFor(
      () => expect(document.querySelector('input[type="password"]')).toBeNull(),
      15_000,
    );
    await waitFor(
      () => expect(document.querySelector('input[type="email"]')).not.toBeNull(),
      15_000,
    );
    expect(russianOnScreen()).toEqual([]);
  }, 30_000);

  it('проверка входа', async () => {
    window.localStorage.setItem('openqareer_session_token', 'test-token');
    network.mockImplementation(() => new Promise(() => undefined));
    open('/app');
    await waitFor(
      () => expect(document.querySelector('[aria-busy="true"]')).not.toBeNull(),
      15_000,
    );
    await new Promise((resolve) => setTimeout(resolve, 4_500));
    expect(russianOnScreen()).toEqual([]);
  }, 30_000);

  it('сервер не отвечает', async () => {
    window.localStorage.setItem('openqareer_session_token', 'test-token');
    network.mockImplementation(async () => {
      throw new TypeError('offline');
    });
    open('/app');
    await waitFor(
      () => expect(document.querySelector('[role="alert"] button')).not.toBeNull(),
      20_000,
    );
    expect(russianOnScreen()).toEqual([]);
  }, 40_000);

  it('русский интерфейс за окном входа выглядит как раньше', async () => {
    window.localStorage.removeItem('oq_interface_language');
    signedOut();
    open('/login');
    await hasPassword();
    await waitFor(() => expect(russianOnScreen().join(' ')).toContain('Вакансии'), 15_000);
  }, 30_000);
});
