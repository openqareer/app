// @vitest-environment jsdom
import { act, useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { KeptScreen } from './KeptScreen';

vi.mock('./ShellContext', async () => {
  const { createContext } = await import('react');
  return { ShellContext: createContext(null), useShell: () => null };
});

// Прод 30.12: «Карьера» → «Вакансии» — «Все фильтры» не открывались. Лист и окна ищут корень
// кабинета при монтировании, а загруженный экран монтировался раньше, чем вставал в страницу.
it('экран уже стоит в кабинете, когда срабатывают его эффекты', async () => {
  let root: Element | null | undefined;
  function Screen() {
    const anchor = useRef<HTMLSpanElement>(null);
    useLayoutEffect(() => {
      root = anchor.current?.closest('.b640');
    }, []);
    return <span ref={anchor} />;
  }
  const page = createRoot(document.createElement('div'));
  await act(async () =>
    page.render(
      <div className="b640">
        <KeptScreen active>
          <Screen />
        </KeptScreen>
      </div>,
    ),
  );
  expect(root?.className).toBe('b640');
  await act(async () => page.unmount());
});
