// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LANDING_STATS_SNAPSHOT, type LandingStats } from '../../../shared/landingStats';
import { LandingPage } from './LandingPage';

const STATS: LandingStats = {
  ...LANDING_STATS_SNAPSHOT,
  reach: { companies: 1, sources: 10, newToday: 3 },
  feed: Array.from({ length: 12 }, (_, index) => ({
    title: `Бухгалтер ${index}`,
    salary: '120 000 — 140 000 ₽ в месяц',
    meta: 'Офис · Москва · Сбер',
    href: `/vacancies/job/accountant-${index}`,
  })),
};

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  document.documentElement.removeAttribute('data-oq-signed-in');
  vi.unstubAllGlobals();
});

async function render(onNavigate = vi.fn()) {
  await act(async () => root.render(<LandingPage onNavigate={onNavigate} stats={STATS} />));
  return onNavigate;
}

const fitButton = (index: number) => container.querySelectorAll<HTMLButtonElement>('.fit')[index]!;

describe('B887: «Узнать совпадение» в ленте первого экрана', () => {
  it(
    'гостю открывает окно с этой вакансией и возвращает фокус на кнопку',
    { timeout: 20_000 },
    async () => {
      await render();
      const second = fitButton(1);
      second.focus();
      await act(async () => second.click());
      const dialog = await vi.waitFor(
        () => {
          const found = document.querySelector('[role="dialog"]');
          expect(found).not.toBeNull();
          return found!;
        },
        { timeout: 15_000 },
      );
      expect(dialog.textContent).toContain('Бухгалтер 1');
      await vi.waitFor(
        async () => {
          await act(async () => {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          });
          expect(document.querySelector('[role="dialog"]')).toBeNull();
        },
        { timeout: 15_000 },
      );
      expect(document.activeElement).toBe(second);
    },
  );

  it('вошедшему окно не нужно: сразу к вакансии', async () => {
    document.documentElement.setAttribute('data-oq-signed-in', '');
    const onNavigate = await render();
    await act(async () => fitButton(0).click());
    expect(onNavigate).toHaveBeenCalledWith('/vacancies/job/accountant-0');
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});
