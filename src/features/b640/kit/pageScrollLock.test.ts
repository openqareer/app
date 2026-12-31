// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { holdPageScroll } from './pageScrollLock';

const root = document.documentElement;
afterEach(() => root.removeAttribute('style'));

it('вложенное окно закрылось — страница ещё стоит, закрылись все — прежние стили', () => {
  root.style.overflow = 'clip';
  const outer = holdPageScroll();
  const inner = holdPageScroll();
  expect(root.style.overflow).toBe('hidden');
  inner();
  inner();
  expect(root.style.overflow).toBe('hidden');
  outer();
  expect(root.style.overflow).toBe('clip');
});
