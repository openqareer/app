// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RESUME_WAIT_MS, useResumeWait } from './useResumeWait';

type Gate = Parameters<typeof useResumeWait>[0];

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('B955: ждём ответа о резюме недолго; новая проверка ждёт снова', () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  let waits = false;
  function Harness({ gate }: { readonly gate: Gate }) {
    waits = useResumeWait(gate);
    return null;
  }
  const root = createRoot(document.createElement('div'));
  const show = (gate: Gate) => act(() => root.render(<Harness gate={gate} />));
  show('checking');
  expect(waits).toBe(true);
  act(() => vi.advanceTimersByTime(RESUME_WAIT_MS));
  expect(waits).toBe(false);
  show('changed');
  expect(waits).toBe(false);
  show('checking');
  expect(waits).toBe(true);
  show('failed');
  expect(waits).toBe(false);
  act(() => root.unmount());
});
