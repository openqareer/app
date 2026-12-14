// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount } from '../../kit/testDom';
import { ToastHost, useToast } from '../../kit/Toast';
import * as api from '../../messages/contactMessageApi';
import { usePeopleDraft } from './usePeopleDraft';

vi.mock('../../messages/contactMessageApi', () => ({ unmarkB640ContactMessageSent: vi.fn() }));

let state: ReturnType<typeof usePeopleDraft>;
function Probe() {
  state = usePeopleDraft();
  return null;
}
let view: ReturnType<typeof mount>;

afterEach(() => {
  act(() => useToast().hide());
  view.unmount();
  vi.clearAllMocks();
});

const sent = () => {
  view = mount(
    <>
      <Probe />
      <ToastHost />
    </>,
  );
  act(() =>
    state.draft.onSent('p1', '2026-12-14T00:00:00.000Z', { id: 'm1', name: 'Денис Лавров' }),
  );
};

const undo = async () => {
  click(view.container.querySelector('.va-undo'));
  await act(async () => void (await Promise.resolve()));
};

describe('usePeopleDraft: тост после «Я написал»', () => {
  it('называет адресата, «Отменить» снимает отметку и снова открывает черновик', async () => {
    vi.mocked(api.unmarkB640ContactMessageSent).mockResolvedValue(undefined);
    sent();
    expect(view.container.textContent).toContain('Отмечено: письмо Денису отправлено');
    expect(state.draft.sent.has('p1')).toBe(true);

    await undo();

    expect(api.unmarkB640ContactMessageSent).toHaveBeenCalledWith('m1');
    expect(state.draft.sent.has('p1')).toBe(false);
    expect(state.draft.openId).toBe('p1');
  });

  it('сервер отказал — отметка остаётся, об этом сказано', async () => {
    vi.mocked(api.unmarkB640ContactMessageSent).mockRejectedValue(new Error('late'));
    sent();

    await undo();

    expect(state.draft.sent.has('p1')).toBe(true);
    expect(view.container.textContent).toContain('Отметку не удалось отменить.');
  });
});
