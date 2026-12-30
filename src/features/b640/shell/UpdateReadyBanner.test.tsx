// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

const updater = vi.hoisted(() => ({
  status: { state: 'idle', info: {} } as { state: string; info?: object; errorMessage?: string; isTextUnsaved?: boolean },
  onRestart: vi.fn(),
}));
vi.mock('../../appUpdate/useDesktopUpdater', () => ({
  desktopUpdater: {
    subscribe: () => () => undefined,
    getStatus: () => updater.status,
    actions: { onRestart: updater.onRestart },
  },
}));

import { UpdateReadyBanner } from './UpdateReadyBanner';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => vi.clearAllMocks());

function shown(status: typeof updater.status, node = 'v01'): HTMLElement {
  updater.status = { info: {}, ...status };
  const box = document.createElement('div');
  act(() => createRoot(box).render(<UpdateReadyBanner node={node} />));
  return box;
}

describe('B987: полоса обновления', () => {
  it('без скачанной версии её нет: на сайте обновлений не бывает', () => {
    expect(shown({ state: 'idle' }).childElementCount).toBe(0);
    expect(shown({ state: 'downloading' }).childElementCount).toBe(0);
  });

  it('о скачанной версии говорит значок: полосы нет', () => {
    expect(shown({ state: 'ready' }).childElementCount).toBe(0);
    expect(shown({ state: 'restarting' }).childElementCount).toBe(0);
    expect(shown({ state: 'error', errorMessage: 'Загрузка прервалась' }).childElementCount).toBe(0);
  });

  it('на «Сегодня» то же говорит плашка: второй полосы нет', () => {
    expect(shown({ state: 'busy_sending' }, 's03').childElementCount).toBe(0);
  });

  it('ждёт отправку без кнопки, сбой показывает с кнопкой и на «Приложении»', () => {
    const waiting = shown({ state: 'busy_sending' });
    expect(waiting.textContent).toBe('Перезапустим, когда закончится отправка');
    expect(waiting.querySelector('button')).toBeNull();
    const failed = shown({ state: 'ready', errorMessage: 'Перезапустить не получилось' }, 'n06');
    expect(failed.querySelector('[role=alert]')?.textContent).toContain('Перезапустить не получилось');
    expect(failed.querySelector('button')?.textContent).toBe('Перезапустить');
    const unsaved = shown({ state: 'ready', errorMessage: 'Есть несохранённый текст', isTextUnsaved: true });
    expect(unsaved.querySelector('button')?.textContent).toBe('Перезапустить без сохранения');
  });
});
