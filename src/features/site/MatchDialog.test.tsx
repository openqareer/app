// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LandingFeedRow } from '../../../shared/landingStats';
import { LEGAL_PACK_VERSION_ID } from '../../../shared/legalRegistry';
import type { AuthUser } from '../coach/coachApi';

const api = vi.hoisted(() => ({ login: vi.fn(), register: vi.fn() }));
vi.mock('../coach/coachApi', async (original) => ({
  ...(await original<typeof import('../coach/coachApi')>()),
  login: api.login,
  register: api.register,
}));

import MatchDialog from './MatchDialog';

const JOB: LandingFeedRow = {
  title: 'eDiscovery Project Manager',
  salary: '103 800 — 218 100 $ в год',
  meta: 'Удалённо · США · CACI International Inc',
  href: '/vacancies/job/ediscovery-project-manager-at-caci-1',
};
const USER = { id: 'u1', role: 'candidate', emailVerified: true } as unknown as AuthUser;

let container: HTMLDivElement;
let root: Root;
let opener: HTMLButtonElement;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  opener = document.createElement('button');
  document.body.append(opener, container);
  root = createRoot(container);
  api.login.mockReset();
  api.register.mockReset();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  opener.remove();
});

function open(onClose = vi.fn(), onNavigate = vi.fn(), onSessionChange = vi.fn()) {
  opener.focus();
  act(() =>
    root.render(
      <MatchDialog
        job={JOB}
        opener={opener}
        onClose={onClose}
        onNavigate={onNavigate}
        onSessionChange={onSessionChange}
      />,
    ),
  );
  return { onClose, onNavigate, onSessionChange };
}

const byText = (selector: string, text: string) =>
  [...container.querySelectorAll<HTMLElement>(selector)].find((item) => item.textContent === text)!;

function type(id: string, value: string) {
  const input = container.querySelector<HTMLInputElement>(`#${id}`)!;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

function check(id: string) {
  act(() => container.querySelector<HTMLInputElement>(`#${id}`)!.click());
}

async function submit() {
  await act(async () => {
    container
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
}

describe('B887: окно входа над первым экраном', () => {
  it('слева вакансия, справа форма; поля «Имя» нет, процент не выдуман', () => {
    open();
    const dialog = container.querySelector('[role="dialog"]')!;
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.textContent).toContain(JOB.title);
    expect(dialog.textContent).toContain('103\u00a0800–218\u00a0100 $ в год');
    expect(dialog.textContent).toContain('Узнайте свой процент');
    expect(container.querySelectorAll('input[type="text"], input[type="password"]')).toHaveLength(
      2,
    );
    expect(container.querySelector('input[name="name"]')).toBeNull();
    expect(dialog.querySelector('.mq-big')!.textContent).toBe('Вы подходите на?%');
    // Both consents stay separate and unticked, as in the registration page.
    const boxes = container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    expect(boxes).toHaveLength(2);
    expect([...boxes].every((box) => !box.checked)).toBe(true);
    expect(container.querySelector('a[href$="/legal/consent"]')).not.toBeNull();
    expect(container.querySelector('a[href$="/legal/terms"]')).not.toBeNull();
  });

  it('фокус уходит в форму, Escape закрывает, фокус возвращается на кнопку', () => {
    const { onClose } = open();
    expect(document.activeElement).toBe(container.querySelector('#mq-email'));
    expect(document.documentElement.classList.contains('mq-lock')).toBe(true);
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
    expect(document.activeElement).toBe(opener);
    expect(document.documentElement.classList.contains('mq-lock')).toBe(false);
    root = createRoot(container);
  });

  it('Tab не выходит из окна: с последнего элемента на первый и обратно', () => {
    open();
    const items = [...container.querySelectorAll<HTMLElement>('button,input,a[href]')];
    const first = items[0]!;
    const last = items[items.length - 1]!;
    last.focus();
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    });
    expect(document.activeElement).toBe(first);
    act(() => {
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }),
      );
    });
    expect(document.activeElement).toBe(last);
  });

  it('пустая регистрация показывает ошибки и ничего не отправляет', async () => {
    open();
    await submit();
    expect(api.register).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Укажите корректный email');
    expect(container.textContent).toContain('Длина пароля — от 8 символов');
    expect(container.querySelector('#mq-email')!.getAttribute('aria-invalid')).toBe('true');
    type('mq-email', 'maria@example.com');
    type('mq-password', 'long-enough-1');
    await submit();
    expect(api.register).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Без согласия на обработку персональных данных');
  });

  it('регистрация с обоими согласиями шлёт версию документов и ведёт к вакансии', async () => {
    api.register.mockResolvedValue(USER);
    const { onNavigate, onSessionChange } = open();
    type('mq-email', 'maria@example.com');
    type('mq-password', 'long-enough-1');
    check('signup-consent');
    check('signup-legal');
    await submit();
    expect(api.register).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'maria@example.com',
        displayName: 'maria',
        legalConsent: { versionId: LEGAL_PACK_VERSION_ID },
      }),
    );
    expect(onSessionChange).toHaveBeenCalledWith(USER);
    expect(onNavigate).toHaveBeenCalledWith(JOB.href);
  });

  it('вход: ошибка сервера видна, успех ведёт к этой вакансии', async () => {
    const { onNavigate } = open();
    act(() => byText('button', 'Войти').click());
    expect(container.textContent).toContain('Войдите, чтобы узнать процент');
    expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
    await submit();
    expect(container.textContent).toContain('Укажите email или логин');
    expect(container.textContent).toContain('Введите пароль');
    type('mq-login', 'maria');
    api.login.mockRejectedValueOnce(new Error('network'));
    type('mq-login-password', 'secret-1234');
    await submit();
    expect(container.querySelector('.e.is-global')!.textContent).toContain('Не удалось войти');
    api.login.mockResolvedValueOnce(USER);
    await submit();
    expect(onNavigate).toHaveBeenCalledWith(JOB.href);
  });

  it('пароль можно показать, окно переключается обратно на регистрацию', () => {
    open();
    const eye = container.querySelector<HTMLButtonElement>('.eye')!;
    expect(container.querySelector('#mq-password')!.getAttribute('type')).toBe('password');
    act(() => eye.click());
    expect(container.querySelector('#mq-password')!.getAttribute('type')).toBe('text');
    act(() => byText('button', 'Войти').click());
    act(() => byText('button', 'Зарегистрироваться').click());
    expect(container.textContent).toContain('Создайте аккаунт и загрузите резюме');
  });
});
