// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../../shared/i18n/t';
import type { B640Node } from '../routes';
import { mount, type Mounted } from '../kit/testDom';
import { SourcesScreen } from './SourcesScreen';

const read = vi.hoisted(() => vi.fn());

vi.mock('../shell/ShellContext', async (original) => ({
  ...(await original<object>()),
  useShell: () => ({ navigate: vi.fn(), search: '' }),
}));
vi.mock('../kit', async (original) => ({
  ...(await original<object>()),
  Link: (props: { readonly children?: React.ReactNode }) => <span>{props.children}</span>,
}));
vi.mock('../today/useLoad', () => ({ useLoad: read }));

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  setTranslatorSource(null);
});

function sources(hh: Record<string, unknown>) {
  read.mockReturnValue({
    state: 'ready',
    retry: vi.fn(),
    data: {
      connections: [
        { platform: 'linkedin', status: 'disconnected' },
        { platform: 'hh', status: 'disconnected', ...hh },
      ],
      rows: [],
    },
  });
  act(() => {
    view = mount(<SourcesScreen node={{ code: 'p04', section: 'profile' } as B640Node} />);
  });
  return [...view!.container.querySelectorAll('.src-title')].map((title) => title.textContent);
}

describe('B845: hh.ru в источниках профиля', () => {
  it('не предлагается, когда сервер это сказал', () => {
    setTranslatorSource(() => createTranslator('en'));

    expect(sources({ offered: false })).not.toContain('hh.ru');
  });

  it('остаётся, когда сервер ничего не сказал', () => {
    setTranslatorSource(() => createTranslator('en'));

    expect(sources({})).toContain('hh.ru');
  });

  it('при русском интерфейсе остаётся всегда', () => {
    expect(sources({ offered: false })).toContain('hh.ru');
  });
});
