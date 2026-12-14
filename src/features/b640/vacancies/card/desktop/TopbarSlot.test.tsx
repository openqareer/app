// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { mount, type Mounted } from '../../../kit/testDom';
import { ScreenActive } from '../../../kit/screenActive';
import { TopbarSlot } from './TopbarSlot';

let view: Mounted | null = null;
afterEach(() => view?.unmount());

function render(active: boolean) {
  view = mount(
    <>
      <header className="topbar">
        <div className="mob-acts" />
      </header>
      <main>
        <ScreenActive.Provider value={active}>
          <TopbarSlot>
            <button type="button">Сохранить</button>
          </TopbarSlot>
        </ScreenActive.Provider>
      </main>
    </>,
  );
  return {
    top: view.container.querySelector('.mob-acts')?.textContent,
    body: view.container.querySelector('main')?.textContent,
  };
}

describe('TopbarSlot', () => {
  it('действия открытого экрана стоят в шапке', () => {
    expect(render(true)).toEqual({ top: 'Сохранить', body: '' });
  });

  it('скрытый экран шапку не занимает', () => {
    expect(render(false)).toEqual({ top: '', body: '' });
  });
});
