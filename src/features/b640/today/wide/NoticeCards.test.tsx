// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../../kit/testDom';
import { ShellProvider } from '../../shell/ShellContext';
import { DebriefCard } from './NoticeCards';

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  vi.restoreAllMocks();
});

const DATA = {
  responseId: 'r1',
  employer: 'Арка Холдинг',
  role: 'Руководитель платформы',
  when: '9 ноября',
  waiting: 0,
  nearest: null,
};

it.each([
  ['Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', ['Загрузить запись', 'Своими словами']],
  [
    'Mac',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    ['Загрузить запись', 'Своими словами', 'Записать в приложении'],
  ],
])('после интервью на %s: способы разбора', (_system, agent, expected) => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(agent);
  view = mount(
    <ShellProvider value={{ navigate: () => undefined } as never}>
      <DebriefCard data={DATA} next={null} />
    </ShellProvider>,
  );
  const links = [...view.container.querySelectorAll('a')];
  expect(links.map((link) => link.textContent)).toEqual(expected);
  expect(view.container.querySelector('.td-app') === null).toBe(expected.length === 2);
});
