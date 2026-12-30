// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppUpdateStatusData } from '../../appUpdate/appUpdateTypes';

type Status = Pick<AppUpdateStatusData, 'state' | 'errorMessage' | 'isTextUnsaved'> & {
  readonly info?: { readonly progressPercent?: number };
};
const updater = vi.hoisted(() => ({
  status: { state: 'idle', info: {} } as unknown,
  actions: { onInstall: vi.fn(), onRestart: vi.fn(), onRetryNow: vi.fn() },
}));
vi.mock('../../appUpdate/useDesktopUpdater', () => ({
  desktopUpdater: {
    subscribe: () => () => undefined,
    getStatus: () => updater.status,
    actions: updater.actions,
  },
}));

import { UpdatePlate } from './UpdatePlate';
import { UpdateRailButton } from './UpdateRailButton';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => vi.clearAllMocks());

function shown(status: Status, node = <UpdateRailButton />): HTMLElement {
  updater.status = { info: {}, ...status };
  const box = document.createElement('div');
  act(() => createRoot(box).render(node));
  return box;
}
const press = (box: HTMLElement) => act(() => box.querySelector('button')!.click());

describe('B987: значок обновления в рейке', () => {
  it('обновления нет — нет и значка', () => {
    expect(shown({ state: 'idle' }).childElementCount).toBe(0);
  });

  it('доступно: видно и без автообновления, нажатие загружает', () => {
    const box = shown({ state: 'available' });
    expect(box.querySelector('button')?.getAttribute('aria-label')).toBe(
      'Доступна новая версия. Нажмите, чтобы загрузить',
    );
    expect(box.querySelector('[role=tooltip]')?.textContent).toBe('Доступна новая версия');
    press(box);
    expect(updater.actions.onInstall).toHaveBeenCalledTimes(1);
  });

  it('загрузка: кольцо и проценты, нажатие ничего не начинает', () => {
    const box = shown({ state: 'downloading', info: { progressPercent: 62 } });
    expect(box.querySelector('.upd-ring .on')?.getAttribute('stroke-dasharray')).toBe('74.0 119.4');
    expect(box.querySelector('[role=tooltip]')?.textContent).toBe('Загружается: 62 %');
    press(box);
    for (const action of Object.values(updater.actions)) expect(action).not.toHaveBeenCalled();
  });

  it('готово: нажатие перезапускает; сбой загрузки: нажатие повторяет', () => {
    press(shown({ state: 'ready' }));
    expect(updater.actions.onRestart).toHaveBeenCalledTimes(1);
    const failed = shown({ state: 'error' });
    expect(failed.querySelector('button')?.className).toBe('upd is-error');
    press(failed);
    expect(updater.actions.onRetryNow).toHaveBeenCalledTimes(1);
  });

  it('есть несохранённый текст: значок его не выбрасывает, решает кнопка с подписью', () => {
    press(shown({ state: 'ready', errorMessage: 'Есть несохранённый текст', isTextUnsaved: true }));
    press(shown({ state: 'restarting' }));
    press(shown({ state: 'busy_sending' }));
    expect(updater.actions.onRestart).not.toHaveBeenCalled();
  });
});

describe('B987: плашка обновления на «Сегодня»', () => {
  it('четыре состояния макета a06–a09', () => {
    const text = (status: Status) => shown(status, <UpdatePlate />).textContent;
    expect(text({ state: 'idle' })).toBe('');
    expect(text({ state: 'available' })).toBe('Доступно обновлениеЗагрузить');
    expect(text({ state: 'downloading', info: { progressPercent: 62 } })).toBe('Загружаем обновление · 62 %');
    expect(text({ state: 'ready' })).toBe('Обновление готовоПерезапустить');
    expect(text({ state: 'error' })).toBe('Не удалось загрузить обновлениеПовторить');
  });

  it('ожидание отправки и отказ перезапуска', () => {
    expect(shown({ state: 'busy_sending' }, <UpdatePlate />).textContent).toBe(
      'Перезапустим, когда закончится отправка',
    );
    const unsaved = shown(
      { state: 'ready', errorMessage: 'Есть несохранённый текст', isTextUnsaved: true },
      <UpdatePlate />,
    );
    expect(unsaved.textContent).toBe('Есть несохранённый текстПерезапустить без сохранения');
    press(unsaved);
    expect(updater.actions.onRestart).toHaveBeenCalledTimes(1);
  });
});
