import { describe, expect, it, vi } from 'vitest';
import type { EasyApplyReport } from './easyApplyDesktop';
import { watchUntilSent } from './sentWatch';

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
