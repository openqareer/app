// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../kit/testDom';
import { nodeByCode } from '../routes';
import Section from './index';

vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ search: '', openConsultant: () => undefined }),
  useScreenChrome: () => undefined,
}));
vi.mock('../kit/useB640Title', () => ({ useB640Title: () => undefined }));
vi.mock('../today/useLoad', () => ({
  useLoad: () => ({ state: 'loading', retry: () => undefined }),
}));

let view: Mounted | null = null;
afterEach(() => view?.unmount());

describe('B839: прежние адреса «Карьеры»', () => {
  it.each(['s11', 's12'])('%s рисует ту же страницу, что /app/career (узел s09)', (code) => {
    view = mount(<Section node={nodeByCode(code)!} params={{}} />);

    const page = view.container.querySelector('.cr-page');
    expect(page?.getAttribute('data-b640-node')).toBe('s09');
    expect(window.location.pathname).toBe('/app/career');
  });
});
