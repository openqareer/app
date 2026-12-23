// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CoachApiError } from '../../coach/apiClient';
import { click, mount, type Mounted } from '../kit/testDom';

/** B870: отклик ушёл, а запись о нём не прошла — повторить и сказать, не отправляя снова. */
const card = {
  id: 'a1',
  version: 4,
  stage: 'archived',
  appliedAt: null as string | null,
  reachedStages: ['saved', 'archived'],
};
const listApplications = vi.fn(async () => [card]);
const patchApplication = vi.fn(async () => undefined);
vi.mock('../../applications/applicationsApi', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  listApplications,
  patchApplication,
}));
vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ path: '/', navigate: () => undefined }),
  useScreenChrome: () => undefined,
}));

const { deliverMark, useKeptMark, UnsavedMark } = await import('./markSent');
const { markApplied } = await import('./SendStep');

const offline = () => new CoachApiError('нет сети', 'network', true);
const noPause = async () => undefined;

describe('запись об отправленном отклике (B870)', () => {
  it('повторяет запись после сбоя', async () => {
    const write = vi.fn().mockRejectedValueOnce(offline()).mockResolvedValue(undefined);
    await deliverMark(write, noPause);
    expect(write).toHaveBeenCalledTimes(2);
  });

  it('сдаётся после трёх попыток и не повторяет окончательный отказ', async () => {
    const failing = vi.fn().mockRejectedValue(offline());
    await expect(deliverMark(failing, noPause)).rejects.toThrow('нет сети');
    expect(failing).toHaveBeenCalledTimes(3);

    const refused = vi.fn().mockRejectedValue(new CoachApiError('нет', 'bad_request', false));
    await expect(deliverMark(refused, noPause)).rejects.toThrow('нет');
    expect(refused).toHaveBeenCalledTimes(1);
  });

  it('повтор, не нашедший закрытую строку очереди, значит: записано с первого раза', async () => {
    const write = vi
      .fn()
      .mockRejectedValueOnce(offline())
      .mockRejectedValue(new CoachApiError('нет', 'manual_application_not_found', false));
    await expect(deliverMark(write, noPause)).resolves.toBeUndefined();
  });

  it('отклик без ссылки поднимает неотправленную карточку из архива', async () => {
    const head = { title: 't', company: 'c', url: undefined } as never;
    await markApplied({ vacancyId: 'v', head, sourceType: 'hh', applicationId: 'a1' });
    expect(patchApplication).toHaveBeenCalledWith('a1', { expectedVersion: 4, stage: 'applied' });

    patchApplication.mockClear();
    listApplications.mockResolvedValueOnce([{ ...card, appliedAt: '2026-10-01T00:00:00.000Z' }]);
    await markApplied({ vacancyId: 'v', head, sourceType: 'hh', applicationId: 'a1' });
    expect(patchApplication).not.toHaveBeenCalled();
  });
});

describe('окончательная неудача записи (B870)', () => {
  let view: Mounted | undefined;
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    view?.unmount();
    vi.useRealTimers();
  });

  it('показывает фразу и повторяет только запись', async () => {
    const write = vi.fn().mockRejectedValue(offline());
    let run: () => Promise<void> = noPause;
    function Step() {
      const kept = useKeptMark(write);
      run = kept.run;
      return <UnsavedMark mark={kept} />;
    }
    view = mount(<Step />);
    expect(view.container.textContent).toBe('');

    await act(async () => {
      const done = run().catch(() => undefined);
      await vi.runAllTimersAsync();
      await done;
    });
    expect(view.container.textContent).toContain('Отметка не сохранилась. Повторите.');

    write.mockResolvedValue(undefined);
    const retry = view.container.querySelector('button')!;
    await act(async () => click(retry));
    expect(view.container.textContent).toBe('');
  });
});
