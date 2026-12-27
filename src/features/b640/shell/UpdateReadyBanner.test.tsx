// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

const updater = vi.hoisted(() => ({
  status: { state: 'idle' } as { state: string; errorMessage?: string; isTextUnsaved?: boolean },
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
  updater.status = status;
  const box = document.createElement('div');
  act(() => createRoot(box).render(<UpdateReadyBanner node={node} />));
  return box;
}

describe('B987: полоса обновления', () => {
  it('без скачанной версии её нет: на сайте обновлений не бывает', () => {
    expect(shown({ state: 'idle' }).childElementCount).toBe(0);
    expect(shown({ state: 'downloading' }).childElementCount).toBe(0);
  });

  it('скачано: строка и «Перезапустить», на «Приложении» своя строка', () => {
    const box = shown({ state: 'ready' });
    expect(box.textContent).toBe('Обновление готовоПерезапустить');
    act(() => box.querySelector('button')!.click());
    expect(updater.onRestart).toHaveBeenCalledTimes(1);
    expect(shown({ state: 'ready' }, 'n06').childElementCount).toBe(0);
  });

  it('перезапуск начался: строка на месте, кнопка второй раз не нажимается', () => {
    expect(shown({ state: 'restarting' }).querySelector('button')?.disabled).toBe(true);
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
