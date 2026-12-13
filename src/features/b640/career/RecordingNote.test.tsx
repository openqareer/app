// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { RecordingNote } from './RecordingNote';

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  vi.useRealTimers();
});

describe('B851: идущая запись ответа', () => {
  it('считает время и останавливает запись', () => {
    vi.useFakeTimers();
    const onStop = vi.fn();
    view = mount(<RecordingNote onStop={onStop} />);
    expect(view.container.textContent).toContain('Запись · 0:00');
    expect(view.container.textContent).toContain('Говорите, текст появится в поле');
    act(() => vi.advanceTimersByTime(62_000));
    expect(view.container.textContent).toContain('Запись · 1:02');
    click(view.container.querySelector('button'));
    expect(onStop).toHaveBeenCalledOnce();
  });
});
