// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../kit/testDom';
import { DeleteResponse } from './DeleteResponse';
import { application } from './model/testApplication';

const remove = vi.hoisted(() => vi.fn());
vi.mock('../../applications/applicationsApi', () => ({ deleteApplication: remove }));

let view: Mounted | null = null;

afterEach(() => {
  view?.unmount();
  view = null;
  remove.mockReset();
});

const manual = application({
  clusterId: null,
  stage: 'offer',
  vacancy: { title: 'Product Manager', company: 'Snowflake', url: '', source: 'other' },
});

async function render(item = manual) {
  const onDeleted = vi.fn();
  await act(async () => {
    view = mount(
      <div className="b640">
        <DeleteResponse application={item} onDeleted={onDeleted} />
      </div>,
    );
  });
  return { root: view!.container, onDeleted };
}

async function press(root: HTMLElement, scope: string, label: string) {
  const button = [...root.querySelectorAll<HTMLButtonElement>(`${scope} button`)].find(
    (item) => item.textContent === label,
  );
  await act(async () => button!.click());
}

describe('DeleteResponse (B943)', () => {
  it('спрашивает подтверждение и удаляет', async () => {
    remove.mockResolvedValue(undefined);
    const { root, onDeleted } = await render();

    await press(root, '', 'Удалить');
    expect(root.querySelector('[role="dialog"]')?.textContent).toContain(
      '«Product Manager · Snowflake» и вся его история исчезнут навсегда.',
    );
    expect(remove).not.toHaveBeenCalled();
    await press(root, '[role="dialog"]', 'Удалить');

    expect(remove).toHaveBeenCalledWith('a1');
    expect(onDeleted).toHaveBeenCalledWith('a1');
  });

  it('«Отмена» ничего не удаляет', async () => {
    const { root } = await render();

    await press(root, '', 'Удалить');
    await press(root, '[role="dialog"]', 'Отмена');

    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(remove).not.toHaveBeenCalled();
  });

  it('сбой остаётся в окне словами, отклик на месте', async () => {
    remove.mockRejectedValue(new Error('offline'));
    const { root, onDeleted } = await render();

    await press(root, '', 'Удалить');
    await press(root, '[role="dialog"]', 'Удалить');

    expect(root.querySelector('[role="dialog"]')?.textContent).toContain('Не получилось удалить. Повторите.');
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('у отправленного отклика кнопки нет', async () => {
    const { root } = await render(application());

    expect(root.querySelector('button')).toBeNull();
  });
});
