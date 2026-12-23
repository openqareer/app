// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { ScreenActive } from '../../kit/screenActive';
import { FilterSheet, type FilterSheetProps } from './FilterSheet';
import { EMPTY_FILTERS, FILTER_KINDS } from './filterModel';
import type { FilterOptions } from './filterOptions';

vi.mock('../../shell/ShellContext', () => ({
  useShell: () => ({ navigate: vi.fn() }),
}));

const hh = vi.hoisted(() => ({ offered: true }));
vi.mock('../../profile/hhOffer', () => ({ useHhOffered: () => hh.offered }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const OPTIONS = Object.fromEntries(FILTER_KINDS.map((entry) => [entry.kind, []])) as unknown as FilterOptions;

function props(onClose: () => void, open: boolean): FilterSheetProps {
  return {
    open,
    shown: 12,
    sort: { key: 'fit', dir: 'desc' } as FilterSheetProps['sort'],
    onSort: vi.fn(),
    onClose,
    onReset: vi.fn(),
    onSetSort: vi.fn(),
    loaded: { items: [], complete: true },
    hiddenMuted: false,
    onMuteHidden: vi.fn(),
    filters: EMPTY_FILTERS,
    options: OPTIONS,
    currency: 'RUB' as FilterSheetProps['currency'],
    onChange: vi.fn(),
    onCurrency: vi.fn(),
    showHidden: false,
    onShowHidden: vi.fn(),
  };
}

const host = document.createElement('div');
afterEach(() => host.replaceChildren());

describe('лист фильтров на 390 (v08, M9-3)', () => {
  it('список ушёл под другой экран («Назад», «Сегодня»): лист закрывается и не висит над страницей', () => {
    host.className = 'b640';
    document.body.appendChild(host);
    const root = createRoot(host);
    const onClose = vi.fn();
    const render = (active: boolean, open: boolean) =>
      act(() =>
        root.render(
          <ScreenActive.Provider value={active}>
            <FilterSheet {...props(onClose, open)} />
          </ScreenActive.Provider>,
        ),
      );
    render(true, true);
    expect(host.querySelector('.vt-sheet[role="dialog"]')).not.toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    render(false, true);
    expect(host.querySelector('.vt-sheet')).toBeNull();
    expect(host.querySelector('.backdrop')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  });
});

describe('B845: «Где работать» в фильтрах там, где hh.ru не предлагают', () => {
  // Плитки стоят в широком листе: без matchMedia jsdom рисует узкую раскладку без них.
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  });
  afterEach(() => {
    hh.offered = true;
    vi.unstubAllGlobals();
  });
  const tiles = (filters: FilterSheetProps['filters']) => {
    host.className = 'b640';
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(<FilterSheet {...props(vi.fn(), true)} filters={filters} />));
    const names = [...host.querySelectorAll('.vw-tile-t')].map((node) => node.textContent);
    const text = host.textContent ?? '';
    act(() => root.unmount());
    return { names, russiaRemote: text.includes('Из России') };
  };

  it('предлагает hh.ru — все три плитки и «Из России»', () => {
    expect(tiles(EMPTY_FILTERS)).toEqual({
      names: ['В России', 'Удалённо', 'За рубежом'],
      russiaRemote: true,
    });
  });

  it('не предлагает — только «Удалённо», выбранное остаётся', () => {
    hh.offered = false;
    expect(tiles(EMPTY_FILTERS)).toEqual({ names: ['Удалённо'], russiaRemote: false });
    expect(tiles({ ...EMPTY_FILTERS, where: ['ru'], remoteFrom: 'ru' })).toEqual({
      names: ['В России', 'Удалённо'],
      russiaRemote: true,
    });
  });
});
