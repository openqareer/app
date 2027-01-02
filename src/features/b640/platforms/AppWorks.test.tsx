// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../kit/testDom';
import { AppWorks } from './AppWorks';

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  vi.restoreAllMocks();
});

const MAC = ['Скачать для macOS', '/downloads/openqareer-macos.dmg'];
const WINDOWS = ['Скачать для Windows', '/downloads/openqareer-windows.exe'];

it.each([
  ['Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', [WINDOWS, MAC]],
  ['Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', [MAC, WINDOWS]],
  ['телефон', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', [MAC, WINDOWS]],
])('%s: залита одна кнопка, своей системы', (_system, agent, expected) => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(agent);
  view = mount(<AppWorks platform="hh" />);
  const links = [...view.container.querySelectorAll('a')];
  expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual(expected);
  expect(links.map((link) => link.classList.contains('is-primary'))).toEqual([true, false]);
});
