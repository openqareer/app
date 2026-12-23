// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../kit/testDom';
import { NotFound } from './NotFound';

vi.mock('./Link', () => ({
  Link: ({ to, children }: { to: string; children: unknown }) => (
    <a href={to}>{children as never}</a>
  ),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let view: Mounted | null = null;
afterEach(() => {
  act(() => view?.unmount());
  view = null;
});

describe('NotFound', () => {
  it('B845: вкладка браузера называет ненайденную страницу, а не прежнюю', () => {
    document.title = 'Какую работу выбрать · OpenQareer';
    act(() => {
      view = mount(<NotFound />);
    });
    expect(view!.container.querySelector('h2')!.textContent).toBe('Такой страницы нет');
    expect(document.title).toBe('Такой страницы нет · OpenQareer');
  });
});
