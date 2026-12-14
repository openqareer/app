// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../kit/testDom';
import { nodeByCode } from '../routes';
import { ProfessionScreen } from './ProfessionScreen';

const sample = vi.hoisted(() => ({ size: 0 }));
vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ search: '', navigate: () => undefined }),
}));
vi.mock('../today/useLoad', () => ({
  useLoad: () => ({
    state: 'ready',
    retry: () => undefined,
    data: {
      path: { state: 'too_few', target: 'Сомелье', sampleSize: sample.size, threshold: 20 },
    },
  }),
}));

let view: Mounted | null = null;
afterEach(() => view?.unmount());

const links = (size: number) => {
  sample.size = size;
  view = mount(<ProfessionScreen node={nodeByCode('s11')!} />);
  return [...view.container.querySelectorAll('a')].map((link) => [
    link.textContent,
    link.getAttribute('href'),
  ]);
};

const CHANGE = ['Сменить профессию', '/app/profile/status?status=changing_profession'];

describe('S11: мало вакансий', () => {
  it('есть немного вакансий — похожая роль и «Сменить профессию»', () => {
    expect(links(4)).toEqual([['Выбрать похожую роль', '/app/career/roles'], CHANGE]);
  });

  it('вакансий нет — одна «Сменить профессию»', () => {
    expect(links(0)).toEqual([CHANGE]);
  });
});
