// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastHost } from '../kit/Toast';
import { OwnRole } from './OwnRole';

const addOwnRole = vi.fn(async (_title: string) => undefined);
const removeOwnRole = vi.fn(async (_title: string) => undefined);
vi.mock('./careerApi', () => ({
  addOwnRole: (title: string) => addOwnRole(title),
  removeOwnRole: (title: string) => removeOwnRole(title),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.clearAllMocks();
});

const button = (text: string) =>
  [...host.querySelectorAll('button')].find((node) => node.textContent === text)!;

async function addRole(title: string): Promise<void> {
  act(() => button('Назвать роль').click());
  const input = host.querySelector('input')!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, title);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => button('Добавить роль').click());
}

describe('OwnRole', () => {
  it('announces the added role and removes it on «Отменить»', async () => {
    const onAdded = vi.fn();
    act(() =>
      root.render(
        <>
          <OwnRole onAdded={onAdded} label="Назвать роль" />
          <ToastHost />
        </>,
      ),
    );

    await addRole('Директор по развитию');

    expect(host.querySelector('.va-snack')?.textContent).toContain(
      'Роль «Директор по развитию» добавлена в поиск',
    );
    await act(async () => button('Отменить').click());
    expect(removeOwnRole).toHaveBeenCalledWith('Директор по развитию');
    expect(onAdded).toHaveBeenCalledTimes(2);
  });
});
