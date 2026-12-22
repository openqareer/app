// @vitest-environment jsdom
import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '../../kit/testDom';
import type { EasyApplyReport } from './easyApplyDesktop';
import { stopSentWatch, useSentWatch, watchUntilSent } from './sentWatch';

const desktop = vi.hoisted(() => ({ checkEasyApplySent: vi.fn() }));
vi.mock('./easyApplyDesktop', () => desktop);

const report = (outcome: EasyApplyReport['outcome']): EasyApplyReport => ({
  outcome,
  failureCode: null,
  missing: 0,
});

async function watch(answers: EasyApplyReport['outcome'][], signal = new AbortController().signal) {
  const onSent = vi.fn();
  const check = vi.fn(async () => report(answers.shift() ?? 'ready'));
  await watchUntilSent({ check, onSent, signal, pause: async () => undefined, attempts: 5 });
  return { onSent, check };
}

describe('B868: отправка, нажатая в самой форме LinkedIn', () => {
  it('увидев отправку, отмечает отклик один раз и перестаёт смотреть', async () => {
    const { onSent, check } = await watch(['ready', 'ready', 'sent']);
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(check).toHaveBeenCalledTimes(3);
  });

  it('окно закрыли без отправки — ничего не отмечает', async () => {
    const { onSent, check } = await watch(['ready', 'failed']);
    expect(onSent).not.toHaveBeenCalled();
    expect(check).toHaveBeenCalledTimes(2);
  });

  it('смотрит не бесконечно', async () => {
    expect((await watch([])).check).toHaveBeenCalledTimes(5);
  });

  it('кабинет ушёл со страницы — не смотрит', async () => {
    const left = new AbortController();
    left.abort();
    expect((await watch(['sent'], left.signal)).check).not.toHaveBeenCalled();
  });
});

describe('B868: наблюдение переживает уход с экрана', () => {
  interface ScreenProps {
    readonly job: string;
    readonly active: boolean;
    readonly onSent: () => void;
  }
  function Screen({ job, active, onSent }: ScreenProps) {
    useSentWatch(job, active, onSent);
    return null;
  }
  const open = (job: string, active: boolean, onSent: () => void) =>
    mount(createElement(Screen, { job, active, onSent }));
  const later = () => act(async () => vi.advanceTimersByTimeAsync(2_000));

  beforeEach(() => {
    vi.useFakeTimers();
    desktop.checkEasyApplySent.mockReset().mockResolvedValue(report('ready'));
  });
  afterEach(() => {
    stopSentWatch();
    vi.useRealTimers();
  });

  it('человек ушёл с отклика и отправил в окне LinkedIn — отклик отмечен', async () => {
    const onSent = vi.fn();
    const screen = await open('1', true, onSent);
    screen.unmount();
    desktop.checkEasyApplySent.mockResolvedValue(report('sent'));
    await later();
    expect(onSent).toHaveBeenCalledTimes(1);
  });

  it('вернулся на тот же отклик — отметку получает открытый экран, и один раз', async () => {
    const before = vi.fn();
    const now = vi.fn();
    (await open('1', true, before)).unmount();
    const screen = await open('1', false, now);
    desktop.checkEasyApplySent.mockResolvedValue(report('sent'));
    await later();
    expect(before).not.toHaveBeenCalled();
    expect(now).toHaveBeenCalledTimes(1);
    screen.unmount();
  });

  it('открыл другую вакансию — первую не бросает и вторую не отмечает', async () => {
    const first = vi.fn();
    const other = vi.fn();
    (await open('1', true, first)).unmount();
    const screen = await open('2', false, other);
    desktop.checkEasyApplySent.mockResolvedValue(report('sent'));
    await later();
    expect(first).toHaveBeenCalledTimes(1);
    expect(other).not.toHaveBeenCalled();
    screen.unmount();
  });

  it('новое заполнение прежнее наблюдение прекращает', async () => {
    const onSent = vi.fn();
    const screen = await open('1', true, onSent);
    stopSentWatch();
    desktop.checkEasyApplySent.mockResolvedValue(report('sent'));
    await later();
    expect(onSent).not.toHaveBeenCalled();
    screen.unmount();
  });
});
