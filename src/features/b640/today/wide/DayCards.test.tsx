// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { mount, type Mounted } from '../../kit/testDom';
import { ShellProvider } from '../../shell/ShellContext';
import type { TodayDay } from '../useTodayDay';
import { TodoCard } from './DayCards';
import type { WideRow } from './wideModel';

const SHELL = { navigate: () => undefined } as never;
const row = (key: string): WideRow => ({
  key,
  title: key,
  sub: '',
  label: 'Открыть',
  path: '/app',
});
const day = (queued: number, queueTotal: number) =>
  ({
    snapshot: { queue: Array.from({ length: queued }, () => ({})), queueTotal },
    queueRemainderLoading: false,
    queueRemainderFailed: false,
  }) as unknown as TodayDay;

let mounted: Mounted | null = null;

function renderCard(rows: readonly WideRow[], today: TodayDay): string {
  mounted = mount(
    <ShellProvider value={SHELL}>
      <TodoCard rows={rows} today={today} />
    </ShellProvider>,
  );
  return mounted.container.textContent ?? '';
}

afterEach(() => mounted?.unmount());

describe('«Показано N из M дел» на «Сегодня»', () => {
  it('считает и отклики, которые ждут отправки, вместе с делами очереди', () => {
    // Главное дело и одна строка из очереди, ещё три строки — отклики на отправку.
    const text = renderCard(['queue', 'a', 'b', 'c'].map(row), day(2, 4));

    expect(text).toContain('Показано 5 из 7 дел');
    expect(text).toContain('Показать ещё 2');
  });

  it('без таких откликов счёт идёт по очереди', () => {
    expect(renderCard(['x', 'y'].map(row), day(3, 17))).toContain('Показано 3 из 17 дел');
  });
});
