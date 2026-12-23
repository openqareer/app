// @vitest-environment jsdom
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import App from './App';
import { prepareAppSignInLanguage } from './features/i18n/interfaceLanguage';

// Как в main.tsx: /app-sign-in в браузере берёт язык браузера, а не адреса.
beforeAll(async () => {
  // Гостю сервер отвечает пустой сессией, а не 401.
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('{"data":null}', { status: 200 })),
  );
  await prepareAppSignInLanguage(['de-DE']);
});

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.innerHTML = '';
});

const PAGE = `/app-sign-in?challenge=${'C'.repeat(43)}&state=${'s'.repeat(22)}`;

function open() {
  window.history.pushState(null, '', PAGE);
  const container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  root.render(<App />);
}

const loginForm = () =>
  vi.waitFor(() => expect(document.querySelector('input[type="password"]')).not.toBeNull(), {
    timeout: 15_000,
  });

describe('B874: «Войти в приложение» в браузере гостя', () => {
  it('ведёт на форму входа, а не на «Такой страницы нет», и помнит, куда вернуться', async () => {
    open();

    await loginForm();
    expect(window.location.pathname).toBe('/login');
    expect(window.location.search).toContain('from=app-sign-in');
  }, 30_000);

  it('для немецкого браузера без русских строк, ссылки шапки ведут на /de', async () => {
    open();

    await loginForm();
    // Русское название языка в шапке значило бы русскую шапку вокруг немецкой формы.
    expect(document.body.textContent).not.toMatch(/[а-яё]/iu);
    expect(document.querySelector('a[href="/de/tariffs"]')).not.toBeNull();
  }, 30_000);
});
